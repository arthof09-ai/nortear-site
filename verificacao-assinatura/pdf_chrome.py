"""Percorre o link real do próprio PDF no leitor nativo do Chrome."""
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from functools import partial
from pathlib import Path
from threading import Thread
from playwright.sync_api import sync_playwright

SITE = 'https://nortear-executivo.grupoiacompartilhado.chatgpt.site/#custom'
folder = Path('capturas')
folder.mkdir(exist_ok=True)
handler = partial(SimpleHTTPRequestHandler, directory='qa/proposta-hforte')
with ThreadingHTTPServer(('127.0.0.1', 0), handler) as server, sync_playwright() as pw:
    Thread(target=server.serve_forever, daemon=True).start()
    browser = pw.chromium.launch(channel='chrome')
    ctx = browser.new_context(viewport={'width': 1280, 'height': 1060}, locale='pt-BR')
    pdf = ctx.new_page()
    pdf.goto(f'http://127.0.0.1:{server.server_port}/Nortear-HForte.pdf#page=5&zoom=80')
    # O leitor nativo tem sua própria superfície, fora do DOM da página.
    pdf.wait_for_timeout(3500)
    pdf.screenshot(path=folder / 'chrome-pdf.png')
    pdf.mouse.click(944, 604)
    for _ in range(50):
        dest = next((t for t in ctx.pages if t.url == SITE), None)
        if dest:
            break
        pdf.wait_for_timeout(250)
    assert dest, 'O clique no PDF não abriu a calculadora'
    dest.locator('#custom[open] input').fill('1500')
    assert '6.900' in dest.inner_text('#result')
    dest.evaluate('document.fonts.ready')
    dest.screenshot(path=folder / 'chrome-calculadora.png')
    print('PDF no Chrome: toque no link da página 5 abriu o Personalizado em produção e retornou R$ 6.900.')
    browser.close()
    server.shutdown()
