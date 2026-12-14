# Nortear no GitHub Pages

[Site oficial](https://arthof09-ai.github.io/nortear-site/) · [Personalizado](https://arthof09-ai.github.io/nortear-site/#custom) · [Chrome em produção](https://github.com/arthof09-ai/nortear-site/actions/runs/49352524157)

O Chrome acessou o site sem sessão. As margens medidas no navegador são as mesmas no menu e nas cinco seções. A diferença máxima entre os lados foi de 0,016 px. As larguras são simulações de tela no Chrome.

| Largura | Esquerda | Direita | Capturas | Medidas |
|---|---:|---:|---|---|
| 360 px | 19.80 px | 19.81 px | [Início](inicio-360.png) · [Frota](frota-360.png) · [Planos](plano-360.png) | [JSON](margens-360.json) |
| 768 px | 49.92 px | 49.92 px | [Início](inicio-768.png) · [Frota](frota-768.png) · [Planos](plano-768.png) | [JSON](margens-768.json) |
| 801 px | 52.06 px | 52.08 px | [Início](inicio-801.png) · [Frota](frota-801.png) · [Planos](plano-801.png) | [JSON](margens-801.json) |
| 1440 px | 93.59 px | 93.61 px | [Início](inicio-1440.png) · [Frota](frota-1440.png) · [Planos](plano-1440.png) | [JSON](margens-1440.json) |

O clique na página 5 do PDF abriu o Personalizado. A franquia de 1.500 km retornou R$ 6.900. Ao digitar 3.250 km, o teste encontrou as duas sugestões e selecionou 3.500 km por R$ 14.700.

A [Viagem Particular](viagem.png) recebeu HTTP 200 do Worker com apenas o total. O link do WhatsApp incluiu os dados da viagem e o total, sem envio. Duas consultas com os mesmos nomes de locais públicos retornaram R$ 57 e R$ 56 em execuções distintas. A causa da variação não foi isolada.

A verificação local cobriu 24 larguras de 320 a 1.920 px, menu, frota, cinco planos, 16 degraus, nove estimativas, WhatsApp e formulário com envio interceptado. Os cinco testes do servidor passaram.
