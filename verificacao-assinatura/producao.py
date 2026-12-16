"""Verifica a publicação oficial sem enviar formulários ou mensagens a terceiros."""
from pathlib import Path
from urllib.parse import parse_qs, urlsplit

from playwright.sync_api import sync_playwright

SITE = "https://arthof09-ai.github.io/nortear-site"
out = Path("capturas")
out.mkdir(exist_ok=True)


def testar(browser):
    for width, height in [(360, 800), (768, 1024), (801, 1024), (1440, 900)]:
        page = browser.new_page(viewport={"width": width, "height": height},
                                locale="pt-BR", timezone_id="America/Recife",
                                reduced_motion="reduce")
        response = page.goto(SITE + "/#custom", wait_until="load")
        assert response.ok and page.url == SITE + "/#custom", response.status
        page.evaluate("document.fonts.ready")
        field = page.locator("#custom[open] #km")
        field.wait_for(timeout=10000)
        assert field.bounding_box()["y"] < height
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
        field.fill("3250")
        assert page.locator("#result button").all_inner_texts() == ["3.000 quilômetros", "3.500 quilômetros"]
        page.locator("#result button").last.click()
        assert "14.700" in page.inner_text("#result")
        page.screenshot(path=out / f"plano-{width}.png")
        print("Personalizado OK", width, flush=True)
        terms = page.locator(".terms")
        terms.locator("summary").click()
        copy = " ".join(terms.inner_text().split())
        assert ("cada minuto de espera consome 400 metros" in copy or "400 metros por minuto de espera" in copy) and "10 minutos" in copy
        assert "10 quilômetros" in copy and "500 m" not in copy and " km" not in copy
        assert "Renovação integral da franquia" in copy and "todos os quilômetros contratados" in copy
        assert "pelo uso real" in copy and "saldo" not in copy and "não passam" not in copy
        terms.screenshot(path=out / f"espera-{width}.png")
        terms.locator("summary").click()
        margins = page.locator(".wrap").evaluate_all("""nodes => nodes.map(node => {
          const r = node.getBoundingClientRect();
          return [node.closest("section")?.id || "menu",r.left,document.documentElement.clientWidth-r.right]
        })""")
        import json
        (out / f"margens-{width}.json").write_text(json.dumps(margins))
        print(width, margins)
        for anchor in ["inicio", "frota"]:
            page.locator("#"+anchor).evaluate("n=>n.scrollIntoView({behavior:'instant'})")
            page.wait_for_timeout(350)
            page.screenshot(path=out / f"{anchor}-{width}.png")
        assert all(abs(a-b)<1 for _,a,b in margins)
        if width != 1440:
            page.close()
    page.locator("#particular summary").click()
    form = page.locator("#trip")
    vals = {"pickup": "Marco Zero, Recife", "dropoff": "Shopping Recife, Recife",
            "date": "2031-03-18", "time": "10:30"}
    for key, value in vals.items():
        form.locator(f"[name={key}]").fill(value)
    form.locator("select").select_option("2")
    with page.expect_response(lambda r: r.url.endswith("/api/viagem") and r.request.method == "POST") as event:
        form.locator("button").click()
    response = event.value
    page.locator("#trip-feedback:is(.trip-quote,.trip-error)").wait_for()
    page.locator("#particular").screenshot(path=out / "viagem.png")
    assert response.status == 200, ("Resposta do servidor", response.status)
    result = response.json()
    assert set(result) == {"total"} and type(result["total"]) is int and result["total"] > 0
    link = urlsplit(page.locator("#trip-feedback a").get_attribute("href"))
    assert (link.scheme, link.netloc, link.path) == ("https", "wa.me", "/5581999712755")
    message = parse_qs(link.query)["text"][0].replace("\xa0", " ")
    for value in [vals["pickup"], vals["dropoff"], "18/03/2031", vals["time"], "Pessoas: 2",
                  "R$ " + str(result["total"])]:
        assert value in message
    assert "km" not in (message + page.inner_text("#particular")).lower()
    print("Produção: HTTP 200, somente total, R$", result["total"], "e WhatsApp preenchido.")


if __name__ == "__main__":
    from locais import conferir
    conferir()
    from cotacoes import verificar_rotas
    verificar_rotas()
    with sync_playwright() as pw:
        browser = pw.chromium.launch(channel="chrome")
        try:
            testar(browser)
        finally:
            browser.close()
