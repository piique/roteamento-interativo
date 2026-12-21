// Frank-Wolfe e SUMT na rede pequena de três rotas, passo a passo, para as animações.
// Seguem os mesmos passos do código da pesquisa (codigo/frank_wolfe.py e codigo/sumt.py),
// em versão reduzida: aqui o "caminho mínimo" é só escolher a rota de menor custo marginal.
import { CAP, DEMANDA, marginais, phi } from './toy';

export type Ponto = [number, number]; // fluxo pela rota direta e pela rota por C

// ------------------------------------------------------------------ Frank-Wolfe
export interface PassoFW {
  x: Ponto;            // ponto atual
  phi: number;
  marg: [number, number, number]; // custo marginal de cada rota (os "comprimentos")
  rota: 0 | 1 | 2;     // rota de menor custo marginal
  alvo: Ponto;         // o canto "tudo por essa rota"
  folga: number;       // garante que Φ(x) − Φ* ≤ folga
  passo: number;       // λ da busca linear
}

const CANTO: Ponto[] = [[DEMANDA, 0], [0, DEMANDA], [0, 0]];

export function frankWolfe(x0: Ponto, iteracoes: number): PassoFW[] {
  const passos: PassoFW[] = [];
  let x: Ponto = [x0[0], x0[1]];
  for (let k = 0; k <= iteracoes; k++) {
    const m = marginais(x[0], x[1]);
    const rota = m.indexOf(Math.min(...m)) as 0 | 1 | 2;
    const alvo = CANTO[rota];
    const fluxos = [x[0], x[1], DEMANDA - x[0] - x[1]];
    const y = [0, 0, 0]; y[rota] = DEMANDA;
    const folga = m.reduce((s, mi, i) => s + mi * (fluxos[i] - y[i]), 0);
    // busca linear exata: Φ é convexa no segmento, então basta achar onde a derivada zera
    const no = (l: number): Ponto => [x[0] + l * (alvo[0] - x[0]), x[1] + l * (alvo[1] - x[1])];
    const deriv = (l: number) => { const p = no(l), mm = marginais(p[0], p[1]); return mm.reduce((s, mi, i) => s + mi * (y[i] - fluxos[i]), 0); };
    let lo = 0, hi = 1;
    if (deriv(1) <= 0) lo = 1;
    else for (let i = 0; i < 60; i++) { const meio = (lo + hi) / 2; if (deriv(meio) < 0) lo = meio; else hi = meio; }
    passos.push({ x, phi: phi(x[0], x[1]), marg: m, rota, alvo, folga, passo: lo });
    x = no(lo);
  }
  return passos;
}

// ------------------------------------------------------------------ SUMT (barreira logarítmica)
const N_VAR = 5; // uma variável por enlace

/** Função de barreira: Φ − μ · Σ ln x, com um termo por enlace (as rotas por C e por D têm dois). */
export function barreira(x: Ponto, mu: number): number {
  const x3 = DEMANDA - x[0] - x[1];
  if (x[0] <= 0 || x[1] <= 0 || x3 <= 0) return Infinity;
  return phi(x[0], x[1]) - mu * (Math.log(x[0]) + 2 * Math.log(x[1]) + 2 * Math.log(x3));
}

export interface PassoSUMT {
  mu: number;
  caminho: Ponto[];  // pontos do método de Newton dentro deste subproblema (começa onde o anterior parou)
  x: Ponto;          // mínimo da função de barreira para este μ
  phi: number;
  cota: number;      // μ · n: garante que Φ(x) − Φ* ≤ cota
}

function newton(x0: Ponto, mu: number): Ponto[] {
  const caminho: Ponto[] = [x0];
  let x = x0;
  for (let it = 0; it < 50; it++) {
    const x3 = DEMANDA - x[0] - x[1];
    const m = marginais(x[0], x[1]);
    const h = [(2 * CAP.direto) / (CAP.direto - x[0]) ** 3, (4 * CAP.viaC) / (CAP.viaC - x[1]) ** 3, (4 * CAP.viaD) / (CAP.viaD - x3) ** 3];
    const g0 = m[0] - m[2] - mu * (1 / x[0] - 2 / x3), g1 = m[1] - m[2] - mu * (2 / x[1] - 2 / x3);
    const a = h[0] + h[2] + mu * (1 / x[0] ** 2 + 2 / x3 ** 2), b = h[2] + mu * (2 / x3 ** 2), d = h[1] + h[2] + mu * (2 / x[1] ** 2 + 2 / x3 ** 2);
    const det = a * d - b * b;
    const p0 = -(d * g0 - b * g1) / det, p1 = -(a * g1 - b * g0) / det;
    const decremento = -(g0 * p0 + g1 * p1);
    if (decremento / 2 < 1e-12) break;
    // busca linear com recuo: fica dentro do triângulo e exige decréscimo (regra de Armijo)
    let t = 1;
    const atual = barreira(x, mu);
    while (t > 1e-12 && !(barreira([x[0] + t * p0, x[1] + t * p1], mu) <= atual - 1e-4 * t * decremento)) t /= 2;
    x = [x[0] + t * p0, x[1] + t * p1];
    caminho.push(x);
  }
  return caminho;
}

export function sumt(x0: Ponto, subproblemas: number): PassoSUMT[] {
  const passos: PassoSUMT[] = [];
  let mu = phi(x0[0], x0[1]) / N_VAR, x = x0;
  for (let k = 0; k < subproblemas; k++) {
    const caminho = newton(x, mu);
    x = caminho[caminho.length - 1];
    passos.push({ mu, caminho, x, phi: phi(x[0], x[1]), cota: mu * N_VAR });
    mu /= 10;
  }
  return passos;
}

// ------------------------------------------------------------------ mínima utilização máxima (PL1)
/** Na rede pequena, a menor utilização máxima vem de dividir o tráfego na proporção das capacidades. */
export function equilibrado(): { x: Ponto; alfa: number; phi: number } {
  const soma = CAP.direto + CAP.viaC + CAP.viaD;
  const x: Ponto = [(DEMANDA * CAP.direto) / soma, (DEMANDA * CAP.viaC) / soma];
  return { x, alfa: DEMANDA / soma, phi: phi(x[0], x[1]) };
}
