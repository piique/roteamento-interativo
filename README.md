# Roteamento de mínimo atraso, interativo

Apresentação web interativa sobre roteamento de mínimo atraso em redes: por que o caminho mais
curto nem sempre é o mais rápido, como isso vira um modelo de otimização e como ele é resolvido.

**Abrir o site:** https://roteamento.pedrovilaca.dev/

Em construção. Por enquanto estão prontos os capítulos 1 a 10 (abertura, o problema, a fila, o
exemplo dos dois enlaces, o modelo, a convexidade, Frank-Wolfe, SUMT, Simplex e as redes reais).

## Como rodar

```bash
npm install
npm run dev      # abre em http://localhost:5173
npm test         # confere os números do site com os da pesquisa
npm run build    # gera dist/index.html, um arquivo único que abre sem internet
```

## Créditos

Os resultados, os dados e o exemplo didático vêm da pesquisa de Gabriel Batista de Almeida e
Pedro Henrique Vilaça Valverde, *Roteamento de mínimo atraso em redes de comunicação por
Programação Linear e Não Linear* (PUC Minas, 2026):
https://github.com/piique/roteamento-minimo-atraso

As redes são instâncias da SNDlib (Orlowski et al., 2010, DOI 10.1002/net.20371). A pasta `dados/`
guarda cópias sem alteração das instâncias e dos resultados brutos usados pelo site
(repositório da pesquisa, commit `810c692`).

Site feito por Pedro Henrique Vilaça Valverde com auxílio de IA (Claude, da Anthropic).

## Licença

Código sob licença [MIT](LICENSE). A pasta `dados/` não é coberta por ela: as instâncias são da
SNDlib e os resultados são da pesquisa citada acima.
