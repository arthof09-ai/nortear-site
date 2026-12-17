from playwright.sync_api import sync_playwright
from pathlib import Path
import os
Path('capturas').mkdir(exist_ok=True)
from links import conferir

conferir()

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
