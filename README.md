# Roteamento de mínimo atraso, interativo

Apresentação web interativa sobre roteamento de mínimo atraso em redes: por que o caminho mais
curto nem sempre é o mais rápido, como isso vira um modelo de otimização e como ele é resolvido.
Feita para projetar em sala e para estudar sozinho, uma tela curta de cada vez.

**Abrir o site:** https://roteamento.pedrovilaca.dev/

## O que tem aqui

São 51 telas em 12 capítulos. O lado esquerdo de cada tela é uma demonstração; o direito, o texto
e a fonte de cada afirmação.

| Capítulo | Conteúdo |
|----------|----------|
| 1. Abertura | O tema em uma imagem: a rede Abilene desenhada como um mapa de trânsito |
| 2. O problema | Capacidade, demanda, o que acontece no caminho mais curto e o que muda no mínimo atraso |
| 3. A fila | Por que congestionar custa caro: a curva `f/(c − f)` e o que ela mede |
| 4. Dois enlaces | O exemplo mais simples: três divisões, três somas de filas, e o custo marginal |
| 5. O modelo | Variáveis de decisão, função objetivo e restrições em uma rede pequena |
| 6. Convexidade | A superfície do custo em 3D e por que todo ótimo local é global |
| 7. Frank-Wolfe | O desvio de fluxo passo a passo e a convergência lenta |
| 8. SUMT | A barreira logarítmica, o método de Newton e os degraus de convergência |
| 9. Simplex | Equilibrar o uso, aproximar a curva por tangentes e o que se perde ao linearizar |
| 10. Redes reais | Abilene, GÉANT e Germany50 com três cargas e três roteamentos; Frank-Wolfe rodando no navegador |
| 11. Hoje | Três artigos recentes da IEEE e da ACM, explicados em linguagem simples |
| 12. Fecho | Resumo, referências, créditos e declaração de uso de IA |

## Como usar

- **Próximo** e **Anterior**, ou as teclas `→` e `←`. No celular, dá para arrastar o texto.
- **Passar sozinho** avança as telas no tempo de leitura de cada uma, bom para projetar.
- A faixa de **capítulos** no alto pula direto para um assunto.
- O endereço muda a cada tela. `#42` abre na tela 42 e `#c7` abre no capítulo 7.
- Os mapas e a superfície giram quando arrastados. Sem WebGL, ou com `?webgl=0` antes do `#`,
  aparecem versões planas dos mesmos desenhos.
- Com a opção "reduzir movimento" do sistema ligada, as animações são desligadas.

## Como abrir sem internet

O site inteiro é um único arquivo. Abra https://roteamento.pedrovilaca.dev/, salve a página
(`Ctrl+S`, ou o link "baixe o arquivo" na última tela) e abra o arquivo salvo no navegador.

Quem baixar o código (botão **Code**, opção **Download ZIP**) precisa gerar esse arquivo uma vez,
com o Node.js instalado:

```bash
npm install
npm run build    # gera dist/index.html, que abre direto do disco
```

## Para desenvolver

```bash
npm install
npm run dev      # abre em http://localhost:5173
npm test         # confere os números do site com os da pesquisa
npm run dados    # regenera src/dados/ a partir de dados/
```

## Estrutura

```
index.html            esqueleto da página
src/motor.ts          telas, capítulos, teclado, endereço, "passar sozinho"
src/telas/            textos das telas, um arquivo por grupo de capítulos
src/cenas/            demonstrações (mapa da rede, fila, superfície 3D, gráficos)
src/lib/              contas: filas, rede pequena, Frank-Wolfe, SUMT, e os testes
dados/                cópias sem alteração das instâncias da SNDlib e dos resultados da pesquisa
scripts/              conversão de dados/ para o formato usado pelo site
```

Feito com Vite, TypeScript e Three.js, sem framework.

## De onde vêm os números

Os resultados, as tabelas, os históricos de convergência e o exemplo dos dois enlaces vêm da
pesquisa de Gabriel Batista de Almeida e Pedro Henrique Vilaça Valverde, *Roteamento de mínimo
atraso em redes de comunicação por Programação Linear e Não Linear: Frank-Wolfe, SUMT e Simplex
comparados em instâncias da SNDlib* (Otimização de Sistemas, PUC Minas, 2026/2):
https://github.com/piique/roteamento-minimo-atraso

As redes são instâncias da SNDlib (Orlowski et al., 2010, DOI 10.1002/net.20371). A pasta `dados/`
guarda cópias sem alteração das instâncias e dos resultados brutos usados pelo site (repositório
da pesquisa, commit `810c692`).

Três coisas foram feitas para o site e estão identificadas nas telas: a rede pequena de três
rotas, o roteamento pelo caminho com menos saltos e o Frank-Wolfe que roda no navegador. Este
último foi reescrito a partir do código da pesquisa; os testes verificam que, nas nove instâncias,
ele cerca os ótimos publicados e para nas mesmas condições.

As referências completas, com DOI, estão na penúltima tela do site.

## Uso de inteligência artificial

O site foi construído com auxílio de IA (Claude, da Anthropic): programação, desenhos e redação
inicial dos textos. O conteúdo foi revisado por Pedro Henrique Vilaça Valverde, que responde por
ele.

## Como contribuir

Correções e melhorias são bem-vindas. Abra uma *issue* descrevendo o problema ou a ideia, ou
envie um *pull request*.

## Licença

Código sob licença [MIT](LICENSE). A pasta `dados/` não é coberta por ela: as instâncias são da
SNDlib e os resultados são da pesquisa citada acima.

Como citar:

> Roteamento de mínimo atraso, interativo, de Pedro Vilaça. https://github.com/piique/roteamento-interativo
