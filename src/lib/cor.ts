// Escala de cor da utilização de um enlace: livre (verde-água), atenção (âmbar), saturado (vermelho).
const PARADAS: [number, [number, number, number]][] = [
  [0.0, [43, 196, 176]],
  [0.45, [43, 196, 176]],
  [0.72, [244, 178, 62]],
  [0.95, [239, 69, 101]],
  [1.0, [239, 69, 101]],
];

export function corUso(u: number): [number, number, number] {
  const x = Math.max(0, Math.min(1, u));
  for (let i = 1; i < PARADAS.length; i++) {
    const [x1, c1] = PARADAS[i];
    const [x0, c0] = PARADAS[i - 1];
    if (x <= x1) {
      const t = x1 === x0 ? 0 : (x - x0) / (x1 - x0);
      return [0, 1, 2].map(k => Math.round(c0[k] + (c1[k] - c0[k]) * t)) as [number, number, number];
    }
  }
  return PARADAS[PARADAS.length - 1][1];
}
export function corUsoCss(u: number): string {
  const [r, g, b] = corUso(u);
  return `rgb(${r} ${g} ${b})`;
}
