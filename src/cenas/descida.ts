// Descida usada pelas bolinhas da cena de convexidade (separada da cena para poder ser testada).
export type Funcao = (b0: number, b1: number) => number; // b0, b1: frações da demanda pela rota direta e por C

/** Desce o morro a partir de (b0, b1), um passo curto por vez, sem sair do triângulo. */
export function passoMorroAbaixo(f: Funcao, p: [number, number]): boolean {
  const h = 1e-4;
  const g0 = (f(Math.min(1, p[0] + h), p[1]) - f(Math.max(0, p[0] - h), p[1])) / (2 * h);
  const g1 = (f(p[0], Math.min(1, p[1] + h)) - f(p[0], Math.max(0, p[1] - h))) / (2 * h);
  const norma = Math.hypot(g0, g1);
  const passo = Math.min(0.006, 0.02 * norma);
  if (passo < 2e-5) return false;
  let b0 = Math.max(0, p[0] - (g0 / norma) * passo), b1 = Math.max(0, p[1] - (g1 / norma) * passo);
  const excesso = b0 + b1 - 1;
  if (excesso > 0) { b0 -= excesso / 2; b1 -= excesso / 2; b0 = Math.max(0, b0); b1 = Math.max(0, Math.min(1 - b0, b1)); }
  const andou = Math.hypot(b0 - p[0], b1 - p[1]);
  p[0] = b0; p[1] = b1;
  return andou > 1e-5;
}

