"""Percorre o link real do próprio PDF no leitor nativo do Chrome."""
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from functools import partial
from pathlib import Path
from threading import Thread
from cotacoes import verificar_rotas
verificar_rotas()
from playwright.sync_api import sync_playwright

SITE = 'https://arthof09-ai.github.io/nortear-site/#custom'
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
    from urllib.parse import urlsplit, parse_qs
    # Abrir a URL de conversa não envia mensagem.
    pdf = ctx.new_page()
    pdf.goto(f'http://127.0.0.1:{server.server_port}/Nortear-HForte.pdf#page=5&zoom=80')
    pdf.wait_for_timeout(3500)
    requests = []
    def whatsapp(request):
        target = urlsplit(request.url)
        if request.is_navigation_request() and target.hostname in {'wa.me','api.whatsapp.com','www.whatsapp.com'}:
            requests.append(target)
    ctx.on('request', whatsapp)
    pdf.mouse.click(680, 912)
    for _ in range(60):
        if requests:
            break
        pdf.wait_for_timeout(200)
    assert requests and requests[0].hostname == 'wa.me'
    assert requests[0].path == '/5581999712755'
    assert 'H.Forte' in parse_qs(requests[0].query)['text'][0]
    print('Botão do PDF acionou wa.me com o número e a mensagem da H.Forte.')
    pdf.wait_for_timeout(4000)
    print('Domínios de navegação do WhatsApp:', [url.hostname for url in requests])
    for page in ctx.pages:
        if urlsplit(page.url).hostname in {'wa.me','api.whatsapp.com','www.whatsapp.com'}:
            page.screenshot(path=folder / 'whatsapp.png')
            print('Página externa:',page.title()[:55])
    browser.close()
    server.shutdown()
