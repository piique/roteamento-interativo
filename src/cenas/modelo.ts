// A rede pequena (A envia 4 unidades a B por três rotas) como apoio ao capítulo do modelo.
// O "foco" escolhe o que os rótulos mostram: capacidades, variáveis, parcelas do objetivo
// ou restrições. Os dois controles são as duas escolhas livres; o resto vai por D.
import type { Cena, FabricaDeCena } from '../motor';
import { ARCOS, DEMANDA, OTIMO, phi, rotas } from '../lib/toy';
import { corUsoCss } from '../lib/cor';
import { num } from '../lib/fmt';
import { attrs, svg, transicao } from '../lib/svg';

type Foco = 'rede' | 'variaveis' | 'objetivo' | 'restricoes';
interface Estado { foco?: Foco; x?: [number, number] }

const NO: Record<string, { x: number; y: number }> = {
  A: { x: 110, y: 290 }, B: { x: 690, y: 290 }, C: { x: 400, y: 120 }, D: { x: 400, y: 460 },
};
const sub = (t: string) => `<tspan dy="5" font-size="0.72em">${t}</tspan><tspan dy="-5"></tspan>`;

export const cenaModelo: FabricaDeCena = (el, ctx): Cena => {
  const raiz = document.createElement('div');
  raiz.className = 'cena cena-modelo';
  raiz.innerHTML = `
    <div class="aviso-palco" aria-live="polite"></div>
    <div class="desenho"></div>
    <div class="controles">
      <label>Rota direta <input type="range" data-i="0" min="0" max="${DEMANDA}" step="0.01" aria-label="Fluxo pela rota direta"></label>
      <label>Rota por C <input type="range" data-i="1" min="0" max="${DEMANDA}" step="0.01" aria-label="Fluxo pela rota que passa por C"></label>
      <div class="botoes"><button type="button" data-p="4,0">Tudo direto</button><button type="button" data-p="${OTIMO.direto},${OTIMO.viaC}">Ótimo</button></div>
    </div>`;
  el.appendChild(raiz);
  const aviso = raiz.querySelector<HTMLElement>('.aviso-palco')!;
  const controles = [...raiz.querySelectorAll<HTMLInputElement>('input')];
  const s = svg('svg', { viewBox: '0 0 800 560', role: 'img', 'aria-label': 'Rede pequena: A envia tráfego a B por uma rota direta, uma por C e uma por D' }, raiz.querySelector('.desenho')!);
  svg('defs', {}, s).innerHTML = '<marker id="ponta" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M0,0 L10,5 L0,10 z" fill="#e8edf7"/></marker>';

  const arcos = ARCOS.map(a => {
    const u = NO[a.de], v = NO[a.para];
    const dx = v.x - u.x, dy = v.y - u.y, c = Math.hypot(dx, dy), ux = dx / c, uy = dy / c;
    const p = { x1: u.x + ux * 40, y1: u.y + uy * 40, x2: v.x - ux * 46, y2: v.y - uy * 46 };
    svg('line', { ...p, stroke: '#22335a', 'stroke-width': 6 + a.cap * 2.6, 'stroke-linecap': 'round' }, s);
    const fluxo = svg('line', { ...p, 'stroke-linecap': 'round' }, s);
    svg('line', { ...p, stroke: '#e8edf7', 'stroke-width': 1.5, 'marker-end': 'url(#ponta)', opacity: 0.55 }, s);
    // rótulo ao lado do arco, do lado de fora do desenho
    const fora = a.id === 'AB' ? -1 : (u.y + v.y) / 2 < 290 ? -1 : 1;
    let nx = -uy, ny = ux;
    if (ny * fora < 0) { nx = -nx; ny = -ny; }
    const dist = 16 + a.cap * 1.3 + 12;
    const rot = svg('text', { x: (u.x + v.x) / 2 + nx * dist, y: (u.y + v.y) / 2 + ny * dist + 6, 'text-anchor': 'middle', 'font-size': 19 }, s);
    return { ...a, fluxo, rot };
  });
  const nos = Object.entries(NO).map(([nome, p]) => {
    svg('circle', { cx: p.x, cy: p.y, r: 30, fill: '#e8edf7' }, s);
    svg('text', { x: p.x, y: p.y + 8, 'text-anchor': 'middle', 'font-size': 24, 'font-weight': 700, style: 'fill:#0b1428' }, s).textContent = nome;
    const nota = svg('text', { x: p.x, y: nome === 'D' ? p.y + 58 : p.y - 44, 'text-anchor': nome === 'A' ? 'start' : nome === 'B' ? 'end' : 'middle', 'font-size': 17, style: 'fill:#7ea2ff' }, s);
    if (nome === 'A') attrs(nota, { x: p.x - 60 }); if (nome === 'B') attrs(nota, { x: p.x + 60 });
    return { nome, nota };
  });

  let x: [number, number] = [4, 0], foco: Foco = 'rede', cancela = () => {};

  function desenha() {
    const r = rotas(x[0], x[1]);
    arcos.forEach(a => {
      const f = r[a.rota], u = f / a.cap;
      attrs(a.fluxo, { stroke: corUsoCss(u), 'stroke-width': Math.max(0, (6 + a.cap * 2.6) * u), opacity: f > 0.005 ? 1 : 0 });
      const nome = `x${sub(a.id)}`;
      a.rot.innerHTML =
        foco === 'rede' ? `capacidade ${a.cap}` :
        foco === 'variaveis' ? `${nome} = ${num(f)}` :
        foco === 'objetivo' ? `${num(f / (a.cap - f))}` :
        `${num(f)} &lt; ${a.cap}`;
      a.rot.style.fill = foco === 'variaveis' ? '#ffd27a' : foco === 'objetivo' ? corUsoCss(u) : '';
    });
    for (const n of nos) {
      n.nota.textContent = foco !== 'restricoes' ? (n.nome === 'A' ? 'envia 4' : n.nome === 'B' ? 'recebe 4' : '') :
        n.nome === 'A' ? `em A: sai ${num(r[0])} + ${num(r[1])} + ${num(r[2])} = 4` :
        n.nome === 'B' ? 'chega 4' :
        `entra ${num(r[n.nome === 'C' ? 1 : 2])} = sai ${num(r[n.nome === 'C' ? 1 : 2])}`;
    }
    // a conta do nó A é comprida: vai para o canto, longe das linhas, em vez de ficar sobre o enlace A–C
    const notaA = nos.find(n => n.nome === 'A')!.nota;
    attrs(notaA, foco === 'restricoes' ? { x: 24, y: 34 } : { x: NO.A.x - 60, y: NO.A.y - 44 });
    controles[0].value = String(x[0]); controles[1].value = String(x[1]);
    const total = phi(x[0], x[1]);
    aviso.innerHTML = foco === 'objetivo' || foco === 'rede'
      ? `<strong class="leitura">Soma das filas: ${num(total)}</strong>Direto ${num(r[0])}, por C ${num(r[1])}, por D ${num(r[2])}`
      : foco === 'variaveis'
        ? `<strong>5 variáveis de decisão</strong>Uma para cada enlace: quanto tráfego passa por ele`
        : `<strong>Restrições</strong>Em cada nó, o que entra é igual ao que sai. Em cada enlace, o fluxo fica abaixo da capacidade.`;
    raiz.querySelectorAll<HTMLButtonElement>('.botoes button').forEach(b => {
      const [p0, p1] = b.dataset.p!.split(',').map(Number);
      b.setAttribute('aria-pressed', String(Math.abs(p0 - x[0]) + Math.abs(p1 - x[1]) < 0.012));
    });
  }

  function vaiPara(alvo: [number, number], animar: boolean) {
    cancela();
    const de: [number, number] = [x[0], x[1]];
    if (!animar) { x = alvo; desenha(); return; }
    cancela = transicao(0, 1, 900, t => { x = [de[0] + (alvo[0] - de[0]) * t, de[1] + (alvo[1] - de[1]) * t]; desenha(); });
  }
  controles.forEach(c => c.addEventListener('input', () => {
    cancela();
    const i = +c.dataset.i!;
    const v = Math.min(+c.value, DEMANDA);
    x[i] = v;
    x[1 - i] = Math.min(x[1 - i], DEMANDA - v); // os dois juntos não passam da demanda
    desenha();
  }));
  raiz.querySelector('.botoes')!.addEventListener('click', e => {
    const b = (e.target as HTMLElement).closest('button');
    if (b) vaiPara(b.dataset.p!.split(',').map(Number) as [number, number], !ctx.reduzMovimento);
  });

  return {
    atualiza(estado: Estado, animar) {
      foco = estado.foco ?? 'rede';
      if (estado.x) vaiPara(estado.x, animar); else desenha();
    },
    destroi() { cancela(); },
  };
};
