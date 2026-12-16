"""Prova ao vivo no formulário público, sem abrir ou enviar WhatsApp."""
from datetime import date, timedelta
from pathlib import Path
from urllib.parse import urlsplit, parse_qs
from playwright.sync_api import sync_playwright


def verificar_rotas():
    out = Path("capturas")
    out.mkdir(exist_ok=True)
    with sync_playwright() as pw:
        browser = pw.chromium.launch(channel="chrome")
        page = browser.new_page(viewport={"width":390,"height":900}, has_touch=True,
                                locale="pt-BR", timezone_id="America/Recife",
                                reduced_motion="reduce")
        page.goto("https://arthof09-ai.github.io/nortear-site/#planos")
        page.locator("#particular summary").click()
        form = page.locator("#trip")
        form.locator("[name=date]").fill((date.today()+timedelta(days=7)).isoformat())
        form.locator("[name=time]").fill("10:30")
        form.locator("select").select_option("1")

        def preencher(field, text, region, name, select=False):
            box = form.locator(f"[name={field}]")
            box.fill("")
            box.press_sequentially(text,delay=28)
            opt = form.locator(f"#{field}-choices [role=option]").first
            opt.wait_for(timeout=12000)
            label = opt.inner_text().replace("\n",", ")
            assert text in label and region in label, label
            print("Primeira opção",text,"->",label,flush=True)
            page.locator("#particular").screenshot(path=out/f"busca-{name}.png")
            if select:
                opt.tap()
            else:
                box.press("Escape")
                assert box.input_value() == text

        def cotar(name, selected=False):
            for _ in range(3):
                with page.expect_response(lambda r:r.url.endswith("/api/viagem") and r.request.method=="POST") as info:
                    form.locator("button").click()
                response = info.value
                page.locator("#trip-feedback:is(.trip-quote,.trip-error)").wait_for()
                if response.ok: break
                print("Nova tentativa", name,response.status,flush=True)
                page.wait_for_timeout(2300)
            assert response.ok
            payload = response.request.post_data_json
            assert all(bool(payload.get(k)) == selected for k in ("pickupPin","dropoffPin"))
            price = response.json()
            assert list(price) == ["total"]
            shown = page.locator("#trip-feedback strong").inner_text().replace("\xa0"," ")
            link = urlsplit(page.locator("#trip-feedback a").get_attribute("href"))
            assert link.netloc=="wa.me" and link.path=="/5581999712755"
            msg = parse_qs(link.query)["text"][0].replace("\xa0"," ")
            start, end = payload["pickup"], payload["dropoff"]
            assert start in msg and end in msg
            assert msg.splitlines()[-1] == "Valor total: "+shown
            assert "km" not in msg.lower()
            assert shown=="R$ "+f'{price["total"]:,}'.replace(",",".")
            print("Prova",start,"->",end,shown,"tela e WhatsApp iguais",flush=True)
            page.locator("#particular").screenshot(path=out/f"cotacao-{name}.png")
            page.wait_for_timeout(1400)
            return shown

        preencher("pickup","Atlante Plaza","Recife","origem")
        results = {}
        for name,destination,region in [
            ("caruaru","Caruaru","Pernambuco"),
            ("joao-pessoa","João Pessoa","Paraíba"),
            ("gravata","Gravatá","Pernambuco"),
            ("porto","Porto de Galinhas","Ipojuca"),
            ("olinda","Olinda","Pernambuco"),
        ]:
            preencher("dropoff",destination,region,name)
            results[name] = cotar(name)
        preencher("pickup","Atlante Plaza","Recife","hotel-selecionado",True)
        preencher("dropoff","João Pessoa","Paraíba","cidade-selecionada",True)
        assert cotar("selecionados",True) == results["joao-pessoa"]
        browser.close()
