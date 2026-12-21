// Um enlace como fila: N = f / (c − f), em função do uso u = f / c.
// Em cima, os pacotes no enlace; embaixo, a curva. O controle muda o uso.
import type { Cena, FabricaDeCena } from '../motor';
import { corUsoCss } from '../lib/cor';
import { num, pct } from '../lib/fmt';
import { attrs, svg, transicao } from '../lib/svg';

interface Estado { uso?: number; atraso?: boolean }

const L = 800, A = 560;
const G = { x0: 80, x1: 770, y0: 500, y1: 150 }; // área do gráfico
const Y_MAX = 20, U_MAX = 0.95;
const gx = (u: number) => G.x0 + u * (G.x1 - G.x0);
const gy = (n: number) => G.y0 - (Math.min(n, Y_MAX) / Y_MAX) * (G.y0 - G.y1);

function curva(f: (u: number) => number): string {
  let d = '';
  for (let i = 0; i <= 190; i++) {
    const u = (i / 190) * U_MAX;
    d += `${i ? 'L' : 'M'}${gx(u).toFixed(1)},${gy(f(u)).toFixed(1)}`;
  }
  return d;
}

export const cenaFila: FabricaDeCena = (el, ctx): Cena => {
  const raiz = document.createElement('div');
  raiz.className = 'cena cena-fila';
  raiz.innerHTML = `
    <div class="aviso-palco" aria-live="polite"></div>
    <div class="desenho"></div>
    <div class="controles">
      <label>Uso do enlace <input type="range" min="0" max="95" step="1" aria-label="Uso do enlace, em porcentagem"></label>
      <div class="botoes"><button type="button" data-uso="50">50%</button><button type="button" data-uso="90">90%</button></div>
    </div>`;
  el.appendChild(raiz);
  const aviso = raiz.querySelector<HTMLElement>('.aviso-palco')!;
  const controle = raiz.querySelector<HTMLInputElement>('input')!;

  const s = svg('svg', { viewBox: `0 0 ${L} ${A}`, role: 'img', 'aria-label': 'Pacotes no enlace e curva do número de pacotes em função do uso' }, raiz.querySelector('.desenho')!);

  // o enlace e sua fila
  const yFila = 60;
  svg('line', { x1: 60, y1: yFila + 22, x2: 770, y2: yFila + 22, class: 'eixo' }, s);
  svg('rect', { x: 668, y: yFila - 22, width: 92, height: 40, rx: 8, fill: 'none', stroke: '#9aa8c4', 'stroke-width': 1.5 }, s);
  const rotEnlace = svg('text', { x: 714, y: yFila + 3, 'text-anchor': 'middle', 'font-size': 14 }, s);
  rotEnlace.textContent = 'enlace';
  const pacotes = Array.from({ length: 20 }, (_, i) => svg('rect', { x: 632 - i * 30, y: yFila - 14, width: 24, height: 24, rx: 5 }, s));
  const seta = svg('text', { x: 60, y: yFila + 3, 'font-size': 14, class: 'rotulo-eixo' }, s);
  seta.textContent = 'pacotes chegando →';

  // gráfico
  for (const n of [0, 5, 10, 15, 20]) {
    svg('line', { x1: G.x0, y1: gy(n), x2: G.x1, y2: gy(n), class: 'eixo', 'stroke-dasharray': n ? '2 6' : '' }, s);
    svg('text', { x: G.x0 - 10, y: gy(n) + 4, 'text-anchor': 'end', class: 'rotulo-eixo' }, s).textContent = String(n);
  }
  for (const u of [0, 0.25, 0.5, 0.75, 0.9]) {
    svg('text', { x: gx(u), y: G.y0 + 22, 'text-anchor': 'middle', class: 'rotulo-eixo' }, s).textContent = pct(u);
  }
  svg('line', { x1: gx(1), y1: G.y1 - 10, x2: gx(1), y2: G.y0, stroke: '#ef4565', 'stroke-width': 1.5, 'stroke-dasharray': '5 5' }, s);
  svg('text', { x: gx(1) - 6, y: G.y1 - 16, 'text-anchor': 'end', 'font-size': 13, fill: '#ff8da1', style: 'fill:#ff8da1' }, s).textContent = 'capacidade';
  svg('text', { x: G.x1, y: G.y0 + 44, 'text-anchor': 'end', class: 'rotulo-eixo' }, s).textContent = 'uso do enlace (fluxo ÷ capacidade)';

  const curvaAtraso = svg('path', { d: curva(u => 1 / (1 - u)), fill: 'none', stroke: '#7ea2ff', 'stroke-width': 3, 'stroke-dasharray': '7 6' }, s);
  svg('path', { d: curva(u => u / (1 - u)), fill: 'none', stroke: '#e8edf7', 'stroke-width': 3.5 }, s);
  // legenda das curvas
  svg('line', { x1: G.x0 + 24, y1: G.y1 + 26, x2: G.x0 + 64, y2: G.y1 + 26, stroke: '#e8edf7', 'stroke-width': 3.5 }, s);
  svg('text', { x: G.x0 + 74, y: G.y1 + 31, 'font-size': 15 }, s).textContent = 'pacotes no enlace';
  const rotAtraso = svg('g', {}, s);
  svg('line', { x1: G.x0 + 24, y1: G.y1 + 54, x2: G.x0 + 64, y2: G.y1 + 54, stroke: '#7ea2ff', 'stroke-width': 3, 'stroke-dasharray': '7 6' }, rotAtraso);
  svg('text', { x: G.x0 + 74, y: G.y1 + 59, 'font-size': 15, style: 'fill:#7ea2ff' }, rotAtraso).textContent = 'atraso de cada pacote, em vezes o do enlace vazio';
  const guia = svg('line', { class: 'eixo', 'stroke-dasharray': '3 4' }, s);
  const pontoAtraso = svg('circle', { r: 7, fill: '#0b1428', stroke: '#7ea2ff', 'stroke-width': 3 }, s);
  const ponto = svg('circle', { r: 9, stroke: '#0b1428', 'stroke-width': 3 }, s);

  let uso = 0.5, comAtraso = false, cancela = () => {};

  function desenha() {
    const n = uso / (1 - uso);
    const cor = corUsoCss(uso);
    pacotes.forEach((p, i) => {
      const quanto = Math.max(0, Math.min(1, n - i));
      attrs(p, { fill: cor, opacity: quanto.toFixed(3) });
    });
    attrs(ponto, { cx: gx(uso), cy: gy(n), fill: cor });
    attrs(guia, { x1: gx(uso), y1: G.y0, x2: gx(uso), y2: gy(comAtraso ? Math.max(n, 1 / (1 - uso)) : n) });
    attrs(pontoAtraso, { cx: gx(uso), cy: gy(1 / (1 - uso)) });
    for (const e of [curvaAtraso, rotAtraso, pontoAtraso]) e.style.display = comAtraso ? '' : 'none';
    controle.value = String(Math.round(uso * 100));
    const pac = `${num(n)} ${Math.abs(n - 1) < 0.005 ? 'pacote' : 'pacotes'}`;
    aviso.innerHTML = `<strong class="leitura">${pac}</strong>no enlace, em média, com ${pct(uso)} da capacidade em uso` +
      (comAtraso ? `<br><span style="color:#7ea2ff">Atraso de cada pacote: ${num(1 / (1 - uso), 1)} vezes o do enlace vazio</span>` : '');
    raiz.querySelectorAll<HTMLButtonElement>('.botoes button').forEach(b => b.setAttribute('aria-pressed', String(+b.dataset.uso! === Math.round(uso * 100))));
  }

  function vaiPara(alvo: number, animar: boolean) {
    cancela();
    if (!animar) { uso = alvo; desenha(); return; }
    cancela = transicao(uso, alvo, 900, v => { uso = v; desenha(); });
  }
  controle.addEventListener('input', () => { cancela(); uso = +controle.value / 100; desenha(); });
  raiz.querySelector('.botoes')!.addEventListener('click', e => {
    const b = (e.target as HTMLElement).closest('button');
    if (b) vaiPara(+b.dataset.uso! / 100, !ctx.reduzMovimento);
  });

  return {
    atualiza(estado: Estado, animar) {
      comAtraso = !!estado.atraso;
      vaiPara(estado.uso ?? 0.5, animar);
    },
    destroi() { cancela(); },
  };
};
