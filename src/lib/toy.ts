// A rede pequena dos capítulos de modelo, convexidade e algoritmos.
// A envia 4 unidades para B por três rotas: direta (1 enlace), por C (2 enlaces) e por D (2 enlaces).
// Exemplo criado para este site; não vem da pesquisa.
export const DEMANDA = 4;
export const CAP = { direto: 5, viaC: 8, viaD: 6 };

export interface Arco { id: string; de: string; para: string; cap: number; rota: 0 | 1 | 2 }
export const ARCOS: Arco[] = [
  { id: 'AB', de: 'A', para: 'B', cap: CAP.direto, rota: 0 },
  { id: 'AC', de: 'A', para: 'C', cap: CAP.viaC, rota: 1 },
  { id: 'CB', de: 'C', para: 'B', cap: CAP.viaC, rota: 1 },
  { id: 'AD', de: 'A', para: 'D', cap: CAP.viaD, rota: 2 },
  { id: 'DB', de: 'D', para: 'B', cap: CAP.viaD, rota: 2 },
];

/** Fluxo em cada rota a partir das duas escolhas livres (direto e por C); o resto vai por D. */
export function rotas(direto: number, viaC: number): [number, number, number] {
  return [direto, viaC, DEMANDA - direto - viaC];
}
const fila = (f: number, c: number) => (f >= c ? Infinity : f / (c - f));

/** Soma das filas dos cinco enlaces. */
export function phi(direto: number, viaC: number): number {
  const [a, b, c] = rotas(direto, viaC);
  return fila(a, CAP.direto) + 2 * fila(b, CAP.viaC) + 2 * fila(c, CAP.viaD);
}

/** Custo marginal de cada rota: soma de c/(c − f)² nos enlaces da rota. */
export function marginais(direto: number, viaC: number): [number, number, number] {
  const [a, b, c] = rotas(direto, viaC);
  return [CAP.direto / (CAP.direto - a) ** 2, (2 * CAP.viaC) / (CAP.viaC - b) ** 2, (2 * CAP.viaD) / (CAP.viaD - c) ** 2];
}

/**
 * Ótimo: as rotas usadas têm o mesmo custo marginal λ. Para cada λ o fluxo de cada rota
 * sai em fórmula fechada; uma bisseção acha o λ em que os fluxos somam a demanda.
 */
export function otimo(): { direto: number; viaC: number; viaD: number; phi: number } {
  const fluxos = (l: number) => [
    Math.max(0, CAP.direto - Math.sqrt(CAP.direto / l)),
    Math.max(0, CAP.viaC - Math.sqrt((2 * CAP.viaC) / l)),
    Math.max(0, CAP.viaD - Math.sqrt((2 * CAP.viaD) / l)),
  ];
  let lo = 1e-6, hi = 1e6;
  for (let i = 0; i < 200; i++) {
    const meio = Math.sqrt(lo * hi);
    if (fluxos(meio).reduce((s, x) => s + x, 0) < DEMANDA) lo = meio; else hi = meio;
  }
  const [a, b, c] = fluxos(hi);
  return { direto: a, viaC: b, viaD: c, phi: phi(a, b) };
}
export const OTIMO = otimo();
