# Planos em tablets

Verifiquei a grade no Chromium com a fonte do site carregada, de 701 a 800 px, em incrementos de 1 px. Em todas as larguras testadas, os valores couberam nas respectivas colunas em uma linha. Mantive a grade original.

## 701 px
![Tabela de planos em 701 px](grade-701.png)

## 750 px
![Tabela de planos em 750 px](grade-750.png)

## 768 px
![Tabela de planos em 768 px](grade-768.png)

## 800 px
![Tabela de planos em 800 px](grade-800.png)

## Acesso a partir da proposta

O link [Personalizado](https://nortear-executivo.grupoiacompartilhado.chatgpt.site/#custom) abre o cartão com o campo de quilômetros. A verificação local no Chromium incluiu os cinco planos do PDF, o piso, a franquia acima do piso, a escolha entre os degraus vizinhos e a posição do campo. Capturas da cópia local em [celular](personalizado/plano-360.png), [tablet](personalizado/plano-768.png) e [computador](personalizado/plano-1440.png).

Para validar a publicação, execute `python verificacao-assinatura/producao.py` com Playwright e Chrome instalados. O teste consulta o endereço público em três larguras, pede uma cotação entre pontos públicos de Recife e valida a mensagem de confirmação sem enviá-la. As capturas vão para `capturas/`. Apenas uma execução com resposta real do servidor comprova a cotação.

[Resultado e capturas em produção de 14/12/2026](producao/README.md)
