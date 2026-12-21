// O menor exemplo: dois enlaces em paralelo (capacidades 10 e 5) e 6 unidades de tráfego.
// O controle escolhe quanto vai pelo enlace maior; o resto vai pelo menor.
import type { Cena, FabricaDeCena } from '../motor';
import { corUsoCss } from '../lib/cor';
import { num, pct } from '../lib/fmt';
import { attrs, svg, transicao } from '../lib/svg';

interface Estado { x?: number; curva?: boolean; marginal?: boolean }

export const C1 = 10, C2 = 5, DEMANDA = 6;
export const soma = (x: number) => x / (C1 - x) + (DEMANDA - x) / (C2 - (DEMANDA - x));
/** Divisão ótima: iguala os custos marginais c/(c − f)² dos dois enlaces. */
export const X_OTIMO = (C1 + Math.SQRT2 * (DEMANDA - C2)) / (1 + Math.SQRT2);
const X_MIN = 3, X_MAX = 6;

const L = 800, A = 560;
const G = { x0: 80, x1: 770, y0: 505, y1: 320, s0: 1.15, s1: 2.0 };
const gx = (x: number) => G.x0 + ((x - X_MIN) / (X_MAX - X_MIN)) * (G.x1 - G.x0);
const gy = (v: number) => G.y0 - ((Math.min(v, G.s1) - G.s0) / (G.s1 - G.s0)) * (G.y0 - G.y1);

export const cenaDois: FabricaDeCena = (el, ctx): Cena => {
  const raiz = document.createElement('div');
  raiz.className = 'cena cena-dois';
  raiz.innerHTML = `
    <div class="aviso-palco" aria-live="polite"></div>
    <div class="desenho"></div>
    <div class="controles">
      <label>Fluxo no enlace maior <input type="range" min="${X_MIN}" max="${X_MAX}" step="0.01" aria-label="Fluxo no enlace maior"></label>
      <div class="botoes">
        <button type="button" data-x="6">Tudo no maior</button>
        <button type="button" data-x="4">Uso igual</button>
        <button type="button" data-x="${X_OTIMO}">Ótimo</button>
      </div>
    </div>`;
  el.appendChild(raiz);
  const aviso = raiz.querySelector<HTMLElement>('.aviso-palco')!;
  const controle = raiz.querySelector<HTMLInputElement>('input')!;
  const s = svg('svg', { viewBox: `0 0 ${L} ${A}`, role: 'img', 'aria-label': 'Dois enlaces em paralelo entre A e B e a soma das filas para cada divisão do tráfego' }, raiz.querySelector('.desenho')!);

  // os dois enlaces: o tubo de fora é a capacidade; o preenchimento é o fluxo
  const xa = 90, xb = 710, y1 = 105, y2 = 215;
  const tubos = [{ y: y1, cap: C1, esp: 44 }, { y: y2, cap: C2, esp: 22 }].map(t => {
    svg('line', { x1: xa, y1: t.y, x2: xb, y2: t.y, stroke: '#22335a', 'stroke-width': t.esp, 'stroke-linecap': 'round' }, s);
    const fluxo = svg('line', { x1: xa, y1: t.y, x2: xb, y2: t.y, 'stroke-linecap': 'round' }, s);
    const rot = svg('text', { x: 400, y: t.y - t.esp / 2 - 10, 'text-anchor': 'middle', 'font-size': 16 }, s);
    return { ...t, fluxo, rot };
  });
  for (const [x, nome] of [[xa, 'A'], [xb, 'B']] as const) {
    svg('line', { x1: x, y1: y1, x2: x, y2: y2, stroke: '#e8edf7', 'stroke-width': 3 }, s);
    svg('circle', { cx: x, cy: (y1 + y2) / 2, r: 26, fill: '#e8edf7' }, s);
    svg('text', { x, y: (y1 + y2) / 2 + 7, 'text-anchor': 'middle', 'font-size': 22, 'font-weight': 700, style: 'fill:#0b1428' }, s).textContent = nome;
  }

  // gráfico da soma das filas
  const grafico = svg('g', {}, s);
  for (const v of [1.2, 1.4, 1.6, 1.8, 2.0]) {
    svg('line', { x1: G.x0, y1: gy(v), x2: G.x1, y2: gy(v), class: 'eixo', 'stroke-dasharray': '2 6' }, grafico);
    svg('text', { x: G.x0 - 10, y: gy(v) + 4, 'text-anchor': 'end', class: 'rotulo-eixo' }, grafico).textContent = num(v, 1);
  }
  for (const x of [3, 4, 5, 6]) svg('text', { x: gx(x), y: G.y0 + 22, 'text-anchor': 'middle', class: 'rotulo-eixo' }, grafico).textContent = String(x);
  svg('text', { x: G.x1, y: G.y0 + 44, 'text-anchor': 'end', class: 'rotulo-eixo' }, grafico).textContent = 'fluxo no enlace maior (o resto vai pelo menor)';
  svg('text', { x: G.x0, y: G.y1 - 12, class: 'rotulo-eixo' }, grafico).textContent = 'soma das filas';
  let d = '';
  for (let i = 0; i <= 140; i++) { const x = X_MIN + (i / 140) * (X_MAX - X_MIN); d += `${i ? 'L' : 'M'}${gx(x).toFixed(1)},${gy(soma(x)).toFixed(1)}`; }
  svg('path', { d, fill: 'none', stroke: '#e8edf7', 'stroke-width': 3.5 }, grafico);
  for (const x of [6, 4, X_OTIMO]) svg('circle', { cx: gx(x), cy: gy(soma(x)), r: 4.5, fill: '#0b1428', stroke: '#9aa8c4', 'stroke-width': 2 }, grafico);
  const guia = svg('line', { class: 'eixo', 'stroke-dasharray': '3 4' }, grafico);
  const ponto = svg('circle', { r: 9, fill: '#7ea2ff', stroke: '#0b1428', 'stroke-width': 3 }, grafico);

  let x = 6, comMarginal = false, cancela = () => {};

  function desenha() {
    const fluxos = [x, DEMANDA - x];
    tubos.forEach((t, i) => {
      const f = fluxos[i], u = f / t.cap, n = f / (t.cap - f);
      attrs(t.fluxo, { stroke: corUsoCss(u), 'stroke-width': Math.max(0, t.esp * u), opacity: f > 0.005 ? 1 : 0 });
      const marginal = comMarginal ? `, custo marginal ${num(t.cap / (t.cap - f) ** 2)}` : '';
      t.rot.textContent = comMarginal
        ? `capacidade ${t.cap}, fluxo ${num(f)}, fila ${num(n)}${marginal}`
        : `capacidade ${t.cap}, fluxo ${num(f)}, uso ${pct(u)}, fila ${num(n)}`;
    });
    attrs(ponto, { cx: gx(x), cy: gy(soma(x)) });
    attrs(guia, { x1: gx(x), y1: G.y0, x2: gx(x), y2: gy(soma(x)) });
    controle.value = String(x);
    const dif = soma(x) - soma(X_OTIMO);
    aviso.innerHTML = `<strong class="leitura">Soma das filas: ${num(soma(x))}</strong>` +
      (dif < 0.0005 ? 'É o mínimo possível para esta demanda.' : `${num((dif / soma(X_OTIMO)) * 100, 1)}% acima do mínimo`);
    raiz.querySelectorAll<HTMLButtonElement>('.botoes button').forEach(b => b.setAttribute('aria-pressed', String(Math.abs(+b.dataset.x! - x) < 0.006)));
  }

  function vaiPara(alvo: number, animar: boolean) {
    cancela();
    if (!animar) { x = alvo; desenha(); return; }
    cancela = transicao(x, alvo, 900, v => { x = v; desenha(); });
  }
  controle.addEventListener('input', () => { cancela(); x = +controle.value; desenha(); });
  raiz.querySelector('.botoes')!.addEventListener('click', e => {
    const b = (e.target as HTMLElement).closest('button');
    if (b) vaiPara(+b.dataset.x!, !ctx.reduzMovimento);
  });

  return {
    atualiza(estado: Estado, animar) {
      comMarginal = !!estado.marginal;
      grafico.style.display = estado.curva ? '' : 'none';
      vaiPara(estado.x ?? 6, animar);
    },
    destroi() { cancela(); },
  };
};
