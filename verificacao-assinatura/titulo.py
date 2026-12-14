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
