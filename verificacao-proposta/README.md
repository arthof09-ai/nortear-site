# Proposta da H.Forte · conferência de 14/12/2026

O PDF usa links URI comuns. A calculadora abre no navegador, pois a execução de JavaScript em formulários PDF varia entre leitores. Os números e endereços do rodapé também ficam legíveis na impressão. A abertura dos aplicativos depende do leitor e das preferências do aparelho.

- PDF.js 4.10.38 em Chromium, em [390 px com toque](pdfjs-390.png) e [1.280 px com mouse](pdfjs-1280.png). Nas duas larguras os 12 links foram ativados. A navegação foi interceptada para comparar os destinos sem enviar mensagens. Os cinco rodapés abrem e-mail e WhatsApp. O fecho leva ao WhatsApp com texto preenchido e a linha após a tabela aponta para o [Personalizado](https://arthof09-ai.github.io/nortear-site/#custom).
- [PDFium 153](pdfium.png). Renderização e verificação das 12 áreas de toque. O endereço retornado pelo centro de cada anotação corresponde ao destino esperado.
- Poppler. Revisão visual das cinco páginas. Tabela restrita às cinco linhas de 1.500 a 3.500 km, sem detalhamento da progressão. A página 4 traz a única menção ao IPCA em texto corrido. Não há script de formulário embutido.
- [Teste do destino no Chrome em produção](https://github.com/arthof09-ai/nortear-site/actions/runs/49352524157). Abertura do cartão, opções vizinhas e resultado de 3.500 km em quatro larguras.

## Do documento ao cálculo

No [teste de ponta a ponta em Chrome](https://github.com/arthof09-ai/nortear-site/actions/runs/49352524157), um clique no link da página 5 abriu o cartão Personalizado no endereço público, sem autenticação. Ao informar 1.500 km, o leitor recebeu R$ 4,60/km e R$ 6.900/mês.

[Documento aberto no Chrome](chrome-pdf.png) · [Resultado da calculadora publicada](chrome-calculadora.png)
