// Convergência medida na pesquisa (Abilene, carga 0,7): erro relativo do objetivo a cada iteração,
// em escalas logarítmicas. Desenho próprio a partir dos históricos publicados pelos autores.
import type { Cena, FabricaDeCena } from '../motor';
import dados from '../dados/convergencia.json';
import { svg } from '../lib/svg';

interface Estado { series?: 'fw' | 'ambos' }
const G = { x0: 96, x1: 770, y0: 492, y1: 40 };
const LX = [0, 4.4], LY = [-9.4, 1]; // log10 das iterações e do erro
const gx = (k: number) => G.x0 + ((Math.log10(k) - LX[0]) / (LX[1] - LX[0])) * (G.x1 - G.x0);
const gy = (e: number) => G.y0 - ((Math.log10(Math.max(e, 1e-12)) - LY[0]) / (LY[1] - LY[0])) * (G.y0 - G.y1);
const EXP: Record<string, string> = { '0': '1', '-2': '10⁻²', '-4': '10⁻⁴', '-6': '10⁻⁶', '-8': '10⁻⁸' };

export const cenaConvergencia: FabricaDeCena = (el): Cena => {
  const raiz = document.createElement('div');
  raiz.className = 'cena cena-fila';
  raiz.innerHTML = `<div class="aviso-palco" aria-live="polite"></div><div class="desenho"></div>`;
  el.appendChild(raiz);
  const aviso = raiz.querySelector<HTMLElement>('.aviso-palco')!;
  const s = svg('svg', { viewBox: '0 0 800 560', role: 'img', 'aria-label': 'Erro em função do número de iterações, para Frank-Wolfe e SUMT, na rede Abilene' }, raiz.querySelector('.desenho')!);
  for (const [e, rot] of Object.entries(EXP)) {
    svg('line', { x1: G.x0, y1: gy(10 ** +e), x2: G.x1, y2: gy(10 ** +e), class: 'eixo', 'stroke-dasharray': '2 6' }, s);
    svg('text', { x: G.x0 - 10, y: gy(10 ** +e) + 5, 'text-anchor': 'end', class: 'rotulo-eixo' }, s).textContent = rot;
  }
  for (const [k, rot] of [[1, '1'], [10, '10'], [100, '100'], [1000, '1.000'], [10000, '10.000']] as const) {
    svg('line', { x1: gx(k), y1: G.y0, x2: gx(k), y2: G.y1, class: 'eixo', 'stroke-dasharray': '2 6' }, s);
    svg('text', { x: gx(k), y: G.y0 + 22, 'text-anchor': 'middle', class: 'rotulo-eixo' }, s).textContent = rot;
  }
  svg('text', { x: G.x1, y: G.y0 + 46, 'text-anchor': 'end', class: 'rotulo-eixo' }, s).textContent = 'iterações (escala logarítmica)';
  svg('text', { x: G.x0 - 60, y: G.y1 - 14, class: 'rotulo-eixo' }, s).textContent = 'distância relativa ao ótimo';

  const serie = (pts: number[][], cor: string, nome: string, lado: 'acima' | 'esquerda') => {
    const g = svg('g', {}, s);
    svg('path', { d: pts.map((p, i) => `${i ? 'L' : 'M'}${gx(p[0]).toFixed(1)},${gy(p[1]).toFixed(1)}`).join(''), fill: 'none', stroke: cor, 'stroke-width': 3, 'stroke-linejoin': 'round' }, g);
    const fim = pts[pts.length - 1];
    svg('circle', { cx: gx(fim[0]), cy: gy(fim[1]), r: 7, fill: cor, stroke: '#0b1428', 'stroke-width': 2.5 }, g);
    const t = svg('text', lado === 'acima'
      ? { x: gx(fim[0]) + 6, y: gy(fim[1]) + 36, 'text-anchor': 'end', 'font-size': 16, style: `fill:${cor}` }
      : { x: gx(fim[0]) + 16, y: gy(fim[1]) + 5, 'text-anchor': 'start', 'font-size': 16, style: `fill:${cor}` }, g);
    t.textContent = `${nome}: ${fim[0].toLocaleString('pt-BR')} iterações`;
    return g;
  };
  serie(dados.fw, '#f4b23e', 'Frank-Wolfe', 'acima');
  const sumt = serie(dados.sumt, '#6fe3d2', 'SUMT', 'esquerda');

  return {
    atualiza(estado: Estado) {
      const ambos = estado.series === 'ambos';
      sumt.style.display = ambos ? '' : 'none';
      aviso.innerHTML = ambos
        ? `<strong>Mesma rede, mesma carga</strong>O Frank-Wolfe desce em linha reta neste gráfico. O SUMT desce em degraus, um por valor de μ.`
        : `<strong>Abilene, carga 0,7</strong>Cada casa decimal a mais custa ao Frank-Wolfe cerca de dez vezes mais iterações.`;
    },
    destroi() {},
  };
};
