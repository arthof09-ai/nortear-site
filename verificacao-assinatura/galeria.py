"""Teste visual da vitrine no GitHub Pages e na cópia local."""
from pathlib import Path
import os
from hashlib import sha256
from urllib.parse import urljoin
from playwright.sync_api import sync_playwright

base = os.getenv("LOCAL", "https://arthof09-ai.github.io/nortear-site/")
out = Path("capturas")
out.mkdir(exist_ok=True)
cars = ("GWM Ora 05 cinza", "GWM Ora 05 branco", "GWM Ora 05 preto", "BYD Dolphin preto")
paths = ("ora-05-cinza.webp", "ora-05-branco.webp", "ora-05-preto.webp", "dolphin-gs-preto.webp")
logo = "marca-v4-ajustada.svg"
asset = "nortear-compartilhar-v4.png"
with sync_playwright() as pw:
    options = dict(executable_path="/usr/bin/chromium", args=["--no-sandbox"]) if os.getenv("LOCAL") else dict(channel="chrome")
    browser = pw.chromium.launch(**options)
    for w in (360, 390, 768, 1024, 1440):
        p = browser.new_page(viewport=dict(width=w, height=920), has_touch=True, reduced_motion="reduce")
        p.set_default_timeout(8000)
        response = p.goto(base)
        assert response.status == 200
        print("HTML", w, sha256(response.body()).hexdigest(), flush=True)
        p.evaluate("document.fonts.ready")
        assert p.locator(".brand img").evaluate_all("els=>els.map(e=>e.getAttribute('src'))") == [logo,logo]
        assert p.locator('link[type="image/svg+xml"]').get_attribute("href") == "favicon-v4-ajustada.svg"
        assert p.locator('meta[property="og:image"]').get_attribute("content") == "https://arthof09-ai.github.io/nortear-site/"+asset
        if w==390:
            for file in (logo, asset, "favicon-v4-ajustada.svg","nortear-v4-32.png","nortear-v4-180.png", *paths):
                res = p.request.get(urljoin(base, file))
                assert res.ok
                print(file, sha256(res.body()).hexdigest(), flush=True)
        assert p.locator(".experience figcaption").inner_text() == "Imagem ilustrativa"
        p.locator(".experience img").evaluate("img=>{img.loading='eager';return img.decode()}")
        p.locator(".experience").screenshot(path=out/f"atendimento-{w}.png")
        for i, model in enumerate(cars):
            p.locator("#models button").nth(i).tap()
            p.locator("#vehicle").evaluate("img=>{img.loading='eager';return img.decode()}")
            assert p.locator("#vehicle").get_attribute("alt") == model
            assert p.locator("#vehicle").get_attribute("src").split("?")[0] == paths[i]
            assert p.evaluate("document.documentElement.scrollWidth<=innerWidth")
            p.locator(".garage").screenshot(path=out/f"frota-{w}-{i}.png")
        p.locator(".controls button").last.tap()
        assert p.locator("#vehicle").get_attribute("alt")==cars[0]
        print("OK", response.url, response.status, w, "selo, marca, ícone, partilha e galeria", flush=True)
        p.close()
    p = browser.new_page(viewport=dict(width=390,height=844))
    for file, section in (("quem-somos","servico"),("contato","contato"),("planos","planos"),("frota","frota")):
        p.goto(base+file+".html", wait_until="commit")
        p.wait_for_url(base+"#"+section)
        assert p.locator("header .brand img").get_attribute("src") == logo
    print("OK rotas", flush=True)
    browser.close()
