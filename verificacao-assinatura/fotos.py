from pathlib import Path
from playwright.sync_api import sync_playwright
import os
out=Path("capturas")
out.mkdir(exist_ok=True)
with sync_playwright() as pw:
    browser=pw.chromium.launch(**(dict(executable_path='/usr/bin/chromium',args=['--no-sandbox']) if os.getenv('LOCAL') else dict(channel='chrome')))
    for w,h in [(360,800),(768,1024),(1440,900),(1024,768)]:
        p=browser.new_page(viewport=dict(width=w,height=h),reduced_motion='reduce')
        url=os.getenv('LOCAL','https://arthof09-ai.github.io/nortear-site/')
        assert p.goto(url).ok
        p.evaluate('document.fonts.ready')
        p.evaluate("Promise.all([...document.images].map(i=>{i.loading='eager';return i.decode()}))")
        assert p.evaluate("document.documentElement.scrollWidth<=innerWidth")
        for name,sel in [('inicio','#inicio'),('servico','.experience'),('frota','#frota')]:
            p.locator(sel).evaluate("e=>e.scrollIntoView({block:'"+('center' if name=='servico' else 'start')+"',behavior:'instant'})")
            p.wait_for_timeout(200)
            p.screenshot(path=out/f'{name}-{w}.png')
        for idx,name in enumerate(['ora-05','yuan-pro','aion-y','dolphin-gs']):
            p.locator('#models button').nth(idx).click()
            p.locator('#vehicle').evaluate('e=>e.decode()')
            assert name+'-azul.webp' in p.locator('#vehicle').get_attribute('src')
            p.locator('.garage').screenshot(path=out/f'{name}-{w}.png')
        assert p.evaluate("performance.getEntriesByType('resource').filter(r=>r.name.includes('-azul.webp')).length>=6")
        print(w,'OK')
        p.close()
