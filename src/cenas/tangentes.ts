// Aproximação por tangentes (o modelo linear PL2): a curva da fila fica acima de todas as suas
// tangentes, então o maior valor entre K tangentes é uma versão "em retas" da curva.
// Os pontos de tangência seguem a pesquisa: 1 − u em progressão geométrica, de u = 0 a u = 0,99.
import type { Cena, FabricaDeCena } from '../motor';
import { pct } from '../lib/fmt';
import { attrs, svg } from '../lib/svg';

interface Estado { K?: number }
const OPCOES = [4, 8, 16, 32];
// Abilene, carga 0,7 (tabela pl2_varredura da pesquisa): excesso da solução e folga do limite inferior
const PESQUISA: Record<number, [string, string]> = { 4: ['8,1%', '43,3%'], 8: ['1,6%', '8,8%'], 16: ['0,36%', '1,9%'], 32: ['0,05%', '0,56%'] };

const G = { x0: 80, x1: 770, y0: 500, y1: 60 };
const U_MAX = 0.93, Y_MAX = 12;
const gx = (u: number) => G.x0 + (u / U_MAX) * (G.x1 - G.x0);
const gy = (n: number) => G.y0 - (n / Y_MAX) * (G.y0 - G.y1);

export function pontosDeTangencia(K: number): number[] {
  return Array.from({ length: K }, (_, j) => 1 - Math.pow(0.01, j / (K - 1)));
}
/** Valor da aproximação em u: a maior das K tangentes. */
export function porRetas(u: number, K: number): number {
  return Math.max(...pontosDeTangencia(K).map(t => u / (1 - t) ** 2 - t ** 2 / (1 - t) ** 2));
}

export const cenaTangentes: FabricaDeCena = (el): Cena => {
  const raiz = document.createElement('div');
  raiz.className = 'cena cena-fila';
  raiz.innerHTML = `
    <div class="aviso-palco" aria-live="polite"></div>
    <div class="desenho"></div>
    <div class="controles"><span style="color:var(--palco-suave)">Número de tangentes</span>
      <div class="botoes">${OPCOES.map(k => `<button type="button" data-k="${k}">${k}</button>`).join('')}</div></div>`;
  el.appendChild(raiz);
  const aviso = raiz.querySelector<HTMLElement>('.aviso-palco')!;
  const s = svg('svg', { viewBox: '0 0 800 560', role: 'img', 'aria-label': 'Curva da fila e sua aproximação por tangentes' }, raiz.querySelector('.desenho')!);
  svg('defs', {}, s).innerHTML = `<clipPath id="area-tg"><rect x="${G.x0}" y="${G.y1}" width="${G.x1 - G.x0}" height="${G.y0 - G.y1}"/></clipPath>`;
  for (const n of [0, 3, 6, 9, 12]) {
    svg('line', { x1: G.x0, y1: gy(n), x2: G.x1, y2: gy(n), class: 'eixo', 'stroke-dasharray': n ? '2 6' : '' }, s);
    svg('text', { x: G.x0 - 10, y: gy(n) + 4, 'text-anchor': 'end', class: 'rotulo-eixo' }, s).textContent = String(n);
  }
  for (const u of [0, 0.25, 0.5, 0.75, 0.9]) svg('text', { x: gx(u), y: G.y0 + 22, 'text-anchor': 'middle', class: 'rotulo-eixo' }, s).textContent = pct(u);
  svg('text', { x: G.x1, y: G.y0 + 44, 'text-anchor': 'end', class: 'rotulo-eixo' }, s).textContent = 'uso do enlace';
  const area = svg('g', { 'clip-path': 'url(#area-tg)' }, s);
  const erro = svg('path', { fill: '#f4b23e', opacity: 0.22 }, area);
  const retas = svg('g', {}, area);
  const quebrada = svg('path', { fill: 'none', stroke: '#f4b23e', 'stroke-width': 3.5, 'stroke-linejoin': 'round' }, area);
  let dCurva = '';
  for (let i = 0; i <= 200; i++) { const u = (i / 200) * U_MAX; dCurva += `${i ? 'L' : 'M'}${gx(u).toFixed(1)},${gy(u / (1 - u)).toFixed(1)}`; }
  svg('path', { d: dCurva, fill: 'none', stroke: '#e8edf7', 'stroke-width': 2.5 }, area);
  const pontos = svg('g', {}, area);
  svg('line', { x1: G.x0 + 24, y1: G.y1 + 20, x2: G.x0 + 64, y2: G.y1 + 20, stroke: '#e8edf7', 'stroke-width': 2.5 }, s);
  svg('text', { x: G.x0 + 74, y: G.y1 + 25, 'font-size': 15 }, s).textContent = 'fila verdadeira: f / (c − f)';
  svg('line', { x1: G.x0 + 24, y1: G.y1 + 48, x2: G.x0 + 64, y2: G.y1 + 48, stroke: '#f4b23e', 'stroke-width': 3.5 }, s);
  svg('text', { x: G.x0 + 74, y: G.y1 + 53, 'font-size': 15, style: 'fill:#f4b23e' }, s).textContent = 'aproximação por retas, usada no modelo linear';

  function desenha(K: number) {
    const ts = pontosDeTangencia(K);
    retas.replaceChildren(); pontos.replaceChildren();
    for (const t of ts) {
      const incl = 1 / (1 - t) ** 2, corte = -(t ** 2) / (1 - t) ** 2;
      svg('line', { x1: gx(0), y1: gy(corte), x2: gx(U_MAX), y2: gy(incl * U_MAX + corte), stroke: '#f4b23e', 'stroke-width': 1, opacity: 0.35 }, retas);
      if (t <= U_MAX) svg('circle', { cx: gx(t), cy: gy(t / (1 - t)), r: 4.5, fill: '#0b1428', stroke: '#f4b23e', 'stroke-width': 2 }, pontos);
    }
    let d = '', volta = '';
    for (let i = 0; i <= 300; i++) {
      const u = (i / 300) * U_MAX;
      d += `${i ? 'L' : 'M'}${gx(u).toFixed(1)},${gy(porRetas(u, K)).toFixed(1)}`;
      volta = `L${gx(u).toFixed(1)},${gy(Math.min(u / (1 - u), Y_MAX + 1)).toFixed(1)}` + volta;
    }
    attrs(quebrada, { d });
    attrs(erro, { d: d + volta + 'Z' });
    const [excesso, folga] = PESQUISA[K];
    aviso.innerHTML = `<strong class="leitura">${K} tangentes</strong>Na Abilene (carga 0,7), a solução do modelo linear ficou ${excesso} acima do ótimo, e o valor do modelo, ${folga} abaixo.`;
    raiz.querySelectorAll<HTMLButtonElement>('.botoes button').forEach(b => b.setAttribute('aria-pressed', String(+b.dataset.k! === K)));
  }
  raiz.querySelector('.botoes')!.addEventListener('click', e => {
    const b = (e.target as HTMLElement).closest('button');
    if (b) desenha(+b.dataset.k!);
  });
  return { atualiza(estado: Estado) { desenha(estado.K ?? 4); }, destroi() {} };
};
