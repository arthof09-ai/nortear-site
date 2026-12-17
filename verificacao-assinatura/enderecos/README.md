# Viagem Particular · seleção de endereços

[Site público](https://arthof09-ai.github.io/nortear-site/#planos)

Os dois campos oferecem até três resultados distintos do Photon, ordenados pela proximidade ao centro do Recife entre os resultados correspondentes. A seleção preenche o endereço e vincula a cotação ao ponto do mapa. Para consultar outro número ou completar a rua, edite o campo. Isso invalida apenas o ponto editado.

O navegador aguarda uma pausa de 450 milissegundos, compartilha o limite entre os dois campos e tenta novamente uma vez em caso de resposta 429 ou 503. Os mapas são externos e podem ficar indisponíveis. É possível seguir manualmente.

A verificação local com respostas simuladas incluiu toque, teclado, cancelamento, edição de uma seleção, indisponibilidade do mapa e cotação manual em 360, 768 e 1.440 pixels. O teste do servidor simulou candidatos fora de ordem e conferiu o reaproveitamento dos pontos e a recusa de alterações no endereço. As verificações de regressão cobriram 24 larguras.

## Teste público

O [Chrome no GitHub Actions](https://github.com/arthof09-ai/nortear-site/actions/runs/49363467496) carregou o GitHub Pages sem login, digitou Rua da Aurora e Avenida Boa Viag e obteve três resultados em cada campo. O teste selecionou as vias por toque e repetiu a cotação com os mesmos pontos. Ambas retornaram R$ 28. O WhatsApp recebeu os endereços no texto de confirmação sem enviar mensagem. O teste de preenchimento manual também passou. Em execuções anteriores houve indisponibilidade intermitente do serviço de busca.

[Celular](campos-390.png) · [Tablet](campos-768.png) · [Computador](campos-1440.png) · [Cotação](pontos.png)

![Embarque e desembarque no site publicado](campos-390.png)
