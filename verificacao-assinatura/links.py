"""Teste da página das placas no Chrome, sem sessão e sem JavaScript."""
import json
import os
import time
from hashlib import sha256
from pathlib import Path
from urllib.parse import urljoin
from playwright.sync_api import sync_playwright

URL = urljoin(os.getenv("LOCAL", "https://arthof09-ai.github.io/nortear-site/"), "links/")
INSTAGRAM = "https://www.instagram.com/nortearexecutivo"
LOGO = "212c36e28c05ecc2ac503b95d1ba97e9778351ab46e32726bde4c7f945bbfd9c"
TELAS = [(390,844), (320,480), (320,568), (360,640), (428,705), (375,667), (393,720), (412,915),
         (430,932), (768,1024), (844,390), (568,320), (1024,768), (1440,900)]
out = Path("capturas")
out.mkdir(exist_ok=True)


def conferir():
    checks = []
    with sync_playwright() as pw:
        browser = pw.chromium.launch(**(
            dict(executable_path="/usr/bin/chromium", args=["--no-sandbox"])
            if os.getenv("LOCAL") else dict(channel="chrome")
        ))
        for w, h in TELAS:
            page = browser.new_page(viewport=dict(width=w,height=h),has_touch=True,
                                    java_script_enabled=False, locale="pt-BR",
                                    device_scale_factor=3 if w==390 else 1, is_mobile=w<1000)
            for _ in range(6):
                r = page.goto(URL)
                if r.ok and page.locator(".viagem img").count():
                    break
                time.sleep(5)
            assert r.status == 200 and page.url == URL
            digest = sha256(r.body()).hexdigest()
            page.evaluate("document.fonts.ready")
            assert page.evaluate("Array.from(document.images).every(i=>i.complete && i.naturalWidth>0)")
            logo = page.locator(".simbolo")
            assert logo.get_attribute("src") == "../marca-v4-ajustada.svg"
            if w == 390:
                resource = page.request.get(urljoin(URL, logo.get_attribute("src")))
                assert resource.ok and sha256(resource.body()).hexdigest() == LOGO
            link = page.get_by_role("link")
            assert link.count() == 1 and link.inner_text().splitlines() == ["Instagram", "@nortearexecutivo"]
            assert link.get_attribute("href") == INSTAGRAM
            assert not page.get_by_text("Avalie no Google").is_visible()
            assert page.evaluate("document.documentElement.scrollWidth<=innerWidth && document.documentElement.scrollHeight<=innerHeight")
            box = link.bounding_box()
            assert box["height"] >= 48 and box["y"]+box["height"]<=h
            centers = []
            for obj in [logo, page.locator("h1"), page.locator("h2"), link]:
                rect = obj.bounding_box()
                centers.append(round(rect["x"]+rect["width"]/2,2))
            assert max(centers)-min(centers)<0.1, centers
            if w<h:
                assert abs(centers[0]-w/2)<0.1
            page.screenshot(path=out/f"links-{w}.png")
            page.keyboard.press("Tab")
            assert link.evaluate("a=>document.activeElement===a")
            page.route("https://www.instagram.com/**",lambda route:route.fulfill(body="OK"))
            link.tap()
            page.wait_for_url(INSTAGRAM,timeout=6000)
            checks.append(dict(tela=[w,h],eixos=centers,http=r.status,sha256=digest))
            print("Links OK",w,h,centers,flush=True)
            page.close()
        browser.close()
    (out/"links.json").write_text(json.dumps(checks,indent=2))


if __name__ == "__main__":
    conferir()
