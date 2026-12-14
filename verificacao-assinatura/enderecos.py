"""Chrome sem sessão. Apenas vias públicas, sem envio de mensagem."""
from pathlib import Path
from playwright.sync_api import sync_playwright
from urllib.parse import parse_qs, urlsplit

out = Path("capturas")
out.mkdir(exist_ok=True)
with sync_playwright() as pw:
    browser = pw.chromium.launch(channel="chrome")
    page = browser.new_page(viewport={"width":390,"height":900}, has_touch=True,
                            reduced_motion="reduce", locale="pt-BR")
    def report(response):
        if response.url.endswith('/api/enderecos'):
            print("Busca HTTP",response.status,flush=True)

    page.on("response",report)
    page.on("pageerror",lambda e:print("Erro",e,flush=True))
    page.goto("https://arthof09-ai.github.io/nortear-site/#planos")
    page.locator("#particular summary").click()
    form = page.locator("#trip")
    addresses = []
    for field, prefix in [("pickup","Rua da Auro"), ("dropoff","Avenida Boa Via")]:
        box = form.locator(f"[name={field}]")
        print("Campo",box.get_attribute("role"),flush=True)
        box.tap()
        with page.expect_response(lambda r:r.url.endswith("/api/enderecos")) as search:
            box.press_sequentially(prefix,delay=75)
        if not search.value.ok:
            print("Mapa indisponível",search.value.json().get("error"),flush=True)
        options = form.locator(f"#{field}-choices [role=option]")
        try:
            options.first.wait_for(timeout=13000)
        except Exception:
            print("Aviso",form.inner_text(),flush=True)
            page.screenshot(path=out/"diagnostico.png")
            raise
        assert 1 <= options.count() <= 3
        print(field,options.all_inner_texts(),flush=True)
        for width, height in [(390,900),(768,1024),(1440,900)]:
            page.set_viewport_size({"width":width,"height":height})
            form.evaluate("el=>el.scrollIntoView({block:'center',behavior:'instant'})")
            page.wait_for_timeout(250)
            page.screenshot(path=out/f"{field}-{width}.png")
            assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")
        page.set_viewport_size({"width":390,"height":900})
        option=options.filter(has_text="Recife").filter(has_text=prefix).first
        street=option.locator("strong").inner_text()
        option.tap(timeout=5000)
        assert street in box.input_value() and "Recife" in box.input_value()
        addresses.append(box.input_value())
    form.locator("[name=date]").fill("2031-03-18")
    form.locator("[name=time]").fill("10:30")
    totals = []
    for _ in range(2):
        with page.expect_response(lambda r:r.url.endswith("/api/viagem") and r.request.method=="POST") as event:
            form.locator("button").click()
        res=event.value
        assert res.ok, res.status
        body=res.request.post_data_json
        assert body.get("pickupPin") and body.get("dropoffPin")
        assert list(res.json())==["total"]
        totals.append(res.json()["total"])
        page.locator(".trip-quote").wait_for()
        message=parse_qs(urlsplit(page.locator(".trip-quote a").get_attribute("href")).query)["text"][0]
        assert all(address in message for address in addresses)
        assert all(body[k] not in message for k in ("pickupPin","dropoffPin")) and "km" not in message
        page.wait_for_timeout(1300)
    page.locator("#particular").screenshot(path=out/"pontos.png")
    print("Totais em reais",totals)
    assert totals[0]==totals[1]
    browser.close()
