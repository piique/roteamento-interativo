// Atalhos para montar SVG e para animar um número de um valor a outro.
const NS = 'http://www.w3.org/2000/svg';
export function svg<K extends keyof SVGElementTagNameMap>(tag: K, attrs: Record<string, string | number> = {}, pai?: Element): SVGElementTagNameMap[K] {
  const e = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, String(v));
  pai?.appendChild(e);
  return e;
}
export function attrs(e: Element, a: Record<string, string | number>) {
  for (const [k, v] of Object.entries(a)) e.setAttribute(k, String(v));
}
/** Leva um valor de `de` até `para` em `ms`, chamando `passo` a cada quadro. Devolve como cancelar. */
export function transicao(de: number, para: number, ms: number, passo: (v: number) => void): () => void {
  let quadro = 0;
  const t0 = performance.now();
  const anda = (agora: number) => {
    const t = Math.min(1, (agora - t0) / ms);
    const suave = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
    passo(de + (para - de) * suave);
    if (t < 1) quadro = requestAnimationFrame(anda);
  };
  quadro = requestAnimationFrame(anda);
  return () => cancelAnimationFrame(quadro);
}
