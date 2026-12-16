from playwright.sync_api import sync_playwright
from pathlib import Path
import os
Path('capturas').mkdir(exist_ok=True)
import time, json
from hashlib import sha256

# Endereço decodificado do QR das placas.
def verificar_links():
    url = 'https://arthof09-ai.github.io/nortear-site/links/'
    instagram = 'https://www.instagram.com/nortearexecutivo'
    checks = []
    with sync_playwright() as pw:
        browser = pw.chromium.launch(channel='chrome')
        for width,height in [(320,568),(390,844),(768,1024),(1440,900),(844,390)]:
            page = browser.new_page(viewport=dict(width=width,height=height),has_touch=True,
                                    java_script_enabled=False,locale='pt-BR')
            for _ in range(6):
                r = page.goto(url)
                if r.ok:
                    break
                time.sleep(6)
            assert r.status == 200 and page.url == url
            page.evaluate("document.fonts.ready")
            link = page.get_by_role("link")
            assert link.count() == 1 and link.inner_text() == "Instagram"
            assert link.get_attribute("href") == instagram
            assert not page.get_by_text("Avalie no Google").is_visible()
            assert page.evaluate("document.documentElement.scrollWidth<=innerWidth && document.documentElement.scrollHeight<=innerHeight")
            logo = page.locator(".simbolo").bounding_box()
            ratio = round(logo['width']/logo['height'],3)
            assert ratio == 0.985
            page.screenshot(path=f"capturas/links-{width}.png")
            checks.append(dict(url=page.url,http=r.status,sha256=sha256(r.body()).hexdigest(),
                               tela=[width,height],simbolo=ratio,destino=instagram))
            page.route("https://www.instagram.com/**",lambda route:route.fulfill(body="OK"))
            link.tap()
            page.wait_for_url(instagram)
            page.close()
        browser.close()
    Path("capturas/links.json").write_text(json.dumps(checks,indent=2))
    print(checks)

if not os.getenv("LOCAL"):
    verificar_links()

with sync_playwright() as pw:
 b=pw.chromium.launch(**(dict(executable_path='/usr/bin/chromium',args=['--no-sandbox']) if os.getenv('LOCAL') else dict(channel='chrome')))
 for w in [360,768,1440]:
  p=b.new_page(viewport=dict(width=w,height=900),reduced_motion='reduce')
  assert p.goto(os.getenv('LOCAL','https://arthof09-ai.github.io/nortear-site/')).ok
  p.evaluate("document.fonts.ready")
  h=p.locator('#inicio h1')
  assert h.evaluate("e=>e.lastChild.nodeValue==='Nosso cuidado.' && getComputedStyle(e).color==='rgb(255, 255, 255)'")
  h.screenshot(path=f'capturas/titulo-{w}.png')
  print(w,'OK')
  p.close()
import hashlib
from urllib.parse import urljoin
with sync_playwright() as pw:
    b = pw.chromium.launch(**(dict(executable_path='/usr/bin/chromium',args=['--no-sandbox']) if os.getenv('LOCAL') else dict(channel='chrome')))
    for width in [360,768,1440]:
        p = b.new_page(viewport=dict(width=width,height=920), reduced_motion="reduce")
        assert p.goto(os.getenv("LOCAL","https://arthof09-ai.github.io/nortear-site/?marca=v4")).ok
        p.evaluate('document.fonts.ready')
        logos = p.locator(".brand img")
        assert logos.count()==2
        for j in range(2):
            assert logos.nth(j).get_attribute("src")=="marca-v4-ajustada.svg"
            assert logos.nth(j).evaluate("i=>i.complete && i.naturalWidth>0")
            p.locator(".brand").nth(j).screenshot(path=f"capturas/marca-{width}-{j}.png")
        assert p.locator('link[type="image/svg+xml"]').get_attribute("href")=="favicon-v4-ajustada.svg"
        if width==360:
            for src, checksum in [
                ("marca-v4-ajustada.svg","212c36e28c05ecc2ac503b95d1ba97e9778351ab46e32726bde4c7f945bbfd9c"),
                ("favicon-v4-ajustada.svg","1f992a73cf4f375dd7e9acda66773bbca754fd4622c0c939822c28e1e72c7ac7")]:
                r=p.request.get(urljoin(p.url,src))
                assert r.ok and hashlib.sha256(r.body()).hexdigest()==checksum
        print("Marca e ícone conferidos",width)
        p.close()
    b.close()

# Confere a galeria, imagens de compartilhamento e atalhos públicos.
from runpy import run_path
run_path(str(Path(__file__).with_name("galeria.py")))
