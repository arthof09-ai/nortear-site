# Cotação da Viagem Particular

A interface de `assinatura` é publicada na raiz de `main` pelo GitHub Pages. O Worker serve a API com CORS para a origem do Pages. A navegação comum no endereço antigo redireciona para a página oficial.

Com Node 22 ou mais recente, execute `node servidor-assinatura/build.mjs`. Publique o módulo gerado em `dist/server/index.js` e configure o segredo `TARIFA_PARTICULAR_CENTAVOS` no ambiente do Worker. Não inclua o valor no código ou nos arquivos públicos.

O formulário envia os dois endereços em JSON para `POST /api/viagem`. As consultas usam Photon e Nominatim para geocodificação no Brasil e OSRM para o caminho de carro. As instâncias públicas têm limites de uso e não oferecem garantia de disponibilidade. Para atendimento em escala, use instâncias contratadas ou próprias. Não há armazenamento de endereços ou de cotações pela aplicação. O navegador recebe apenas o total em reais inteiros ou um código de erro.

Para executar os testes locais com provedores simulados, use `node --test servidor-assinatura/viagem.test.mjs`.

## Sugestões de endereço

A busca incremental usa o Photon com dados do OpenStreetMap. A [política do Nominatim público](https://operations.osmfoundation.org/policies/nominatim/) proíbe seu uso para autocompletar. Esse serviço permanece como contingência para endereços digitados manualmente na hora de calcular.

O navegador aguarda 450 milissegundos a partir do terceiro caractere. Os campos compartilham o intervalo de 1,1 segundo e cancelam consultas obsoletas. O Worker também restringe a busca a uma por segundo por instância. A busca considera até vinte candidatos do mapa e devolve no máximo três endereços distintos por proximidade à referência central do Recife. Bairro, número e código postal dependem dos dados disponíveis.

Configure também o segredo independente e aleatório `CHAVE_ENDERECOS` no Worker. Preserve essa chave nas atualizações para manter válidos os pontos já selecionados. A resposta de `POST /api/enderecos` inclui o endereço e um identificador criptografado com AES-GCM. Na cotação o Worker valida que cada ponto corresponde ao texto selecionado. Editar um endereço descarta apenas a seleção daquele campo. Os identificadores ficam fora do WhatsApp.

## Nomes sem complemento

A consulta por nome exato e a primeira sugestão compartilham a mesma referência geográfica no servidor. O índice de sedes municipais do Nordeste aceita nomes com ou sem acentos e com UF ou estado por extenso. Entre homônimos, vale a proximidade de Recife, salvo quando o usuário indica o estado. A fonte e a licença estão em `municipios.mjs`. Porto de Galinhas e o Hotel Atlante Plaza em Boa Viagem usam pontos de referência do OpenStreetMap. Endereços mais específicos continuam nos provedores habituais. O roteiro rodoviário continua sendo consultado a cada cotação.
