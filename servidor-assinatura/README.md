# Cotação da Viagem Particular

A interface de `assinatura` é publicada na raiz de `main` pelo GitHub Pages. O Worker serve a API com CORS para a origem do Pages. A navegação comum no endereço antigo redireciona para a página oficial.

Com Node 22 ou mais recente, execute `node servidor-assinatura/build.mjs`. Publique o módulo gerado em `dist/server/index.js` e configure o segredo `TARIFA_PARTICULAR_CENTAVOS` no ambiente do Worker. Não inclua o valor no código ou nos arquivos públicos.

O formulário envia os dois endereços em JSON para `POST /api/viagem`. As consultas usam Photon e Nominatim para geocodificação no Brasil e OSRM para o caminho de carro. As instâncias públicas têm limites de uso e não oferecem garantia de disponibilidade. Para atendimento em escala, use instâncias contratadas ou próprias. Não há armazenamento de endereços ou de cotações pela aplicação. O navegador recebe apenas o total em reais inteiros ou um código de erro.

Para executar os testes locais com provedores simulados, use `node --test servidor-assinatura/viagem.test.mjs`.
