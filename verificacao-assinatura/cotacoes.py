"""Confere o preço que o passageiro vê e a mensagem pronta, sem enviá-la."""
from datetime import date, timedelta
from pathlib import Path
from urllib.parse import urlsplit, parse_qs
from playwright.sync_api import sync_playwright


def verificar_rotas():
    out = Path("capturas")
    out.mkdir(exist_ok=True)
    with sync_playwright() as pw:
        browser = pw.chromium.launch(channel="chrome")
        page = browser.new_page(viewport={"width": 390, "height": 900},
                                locale="pt-BR", timezone_id="America/Recife",
                                reduced_motion="reduce")
        page.goto("https://arthof09-ai.github.io/nortear-site/#planos")
        page.locator("#particular summary").click()
        form = page.locator("#trip")
        form.locator("[name=date]").fill((date.today()+timedelta(days=7)).isoformat())
        form.locator("[name=time]").fill("10:30")
        form.locator("select").select_option("1")
        for name, destination in [("hotel","Mar Hotel Conventions, Recife"), ("caruaru","Caruaru, Pernambuco")]:
            for start, end in [("Hotel Atlante Plaza, Recife", destination),
                               ("Atlante Plaza, Recife", "Mar Hotel, Recife" if name=="hotel" else "Caruaru")]:
                form.locator("[name=pickup]").fill(start)
                form.locator("[name=dropoff]").fill(end)
                with page.expect_response(lambda r: r.url.endswith("/api/viagem") and r.request.method=="POST") as info:
                    form.locator("button").click()
                response = info.value
                page.locator("#trip-feedback:is(.trip-quote,.trip-error)").wait_for()
                if not response.ok:
                    print("Consulta indisponível", name, response.status, response.json().get("error"), flush=True)
                    page.wait_for_timeout(1800)
                    continue
                price = response.json()
                assert list(price) == ["total"]
                shown = page.locator("#trip-feedback strong").inner_text().replace("\xa0"," ")
                link = urlsplit(page.locator("#trip-feedback a").get_attribute("href"))
                assert link.netloc=="wa.me" and link.path=="/5581999712755"
                msg = parse_qs(link.query)["text"][0].replace("\xa0"," ")
                assert start in msg and end in msg
                assert msg.splitlines()[-1] == "Valor total: "+shown
                assert shown=="R$ "+f'{price["total"]:,}'.replace(",",".")
                print("Prova",start,"->",end,shown,"tela e WhatsApp iguais",flush=True)
                page.locator("#particular").screenshot(path=out/f"cotacao-{name}.png")
                page.wait_for_timeout(1400)
                break
        browser.close()
