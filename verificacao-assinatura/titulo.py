from playwright.sync_api import sync_playwright
from pathlib import Path
import os
Path('capturas').mkdir(exist_ok=True)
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
            assert logos.nth(j).get_attribute("src")=="norte.svg?v=4ajustada"
            assert logos.nth(j).evaluate("i=>i.complete && i.naturalWidth>0")
            p.locator(".brand").nth(j).screenshot(path=f"capturas/marca-{width}-{j}.png")
        assert p.locator('link[rel=icon]').get_attribute("href")=="icone-v4.svg"
        if width==360:
            for src, checksum in [
                ("norte.svg?v=4ajustada","0c35ca3d93a25b350c61f50f15d18228501617a51b4234307051d5b1ec41dcde"),
                ("icone-v4.svg","19580d110d8df294b85f16b2ed51b316e7a48ed0d6d37794aaca317fe14c8e99")]:
                r=p.request.get(urljoin(p.url,src))
                assert r.ok and hashlib.sha256(r.body()).hexdigest()==checksum
        print("Marca e ícone conferidos",width)
        p.close()
    b.close()
