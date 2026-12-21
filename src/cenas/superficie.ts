// A superfície do custo. Cada ponto do triângulo é um jeito de dividir as 4 unidades entre as
// três rotas (os cantos são "tudo por uma rota só"); a altura é a soma das filas.
// É aqui que o 3D faz diferença: a convexidade vira um vale único, que dá para ver e testar
// soltando bolinhas. Sem WebGL, o mesmo relevo aparece visto de cima, em cores.
import {
  AmbientLight, BufferAttribute, BufferGeometry, Color, DirectionalLight, DoubleSide, InstancedMesh, LineBasicMaterial, LineLoop,
  LineSegments, Matrix4, Mesh, MeshBasicMaterial, MeshLambertMaterial, PerspectiveCamera, SRGBColorSpace, Scene, SphereGeometry,
  Vector3, WebGLRenderer,
} from 'three';
import type { Cena, Contexto, FabricaDeCena } from '../motor';
import { DEMANDA, OTIMO, phi } from '../lib/toy';
import { corUso } from '../lib/cor';
import { num } from '../lib/fmt';
import { svg, transicao } from '../lib/svg';
import { passoMorroAbaixo, type Funcao } from './descida';

interface Estado { relevo?: boolean; x?: [number, number]; otimo?: boolean; bolinhas?: boolean; comparar?: boolean; falsa?: boolean; soltaSozinho?: boolean }

const CANTOS: [number, number][] = [[0, -1.0], [-0.98, 0.7], [0.98, 0.7]]; // direto, por C, por D (x, z)
const NOMES_CANTOS = ['tudo direto', 'tudo por C', 'tudo por D'];
const noPlano = (b0: number, b1: number) => {
  const b2 = 1 - b0 - b1;
  return { x: b0 * CANTOS[0][0] + b1 * CANTOS[1][0] + b2 * CANTOS[2][0], z: b0 * CANTOS[0][1] + b1 * CANTOS[1][1] + b2 * CANTOS[2][1] };
};

const real: Funcao = (b0, b1) => phi(DEMANDA * b0, DEMANDA * b1);
/** Superfície inventada, com vários vales, só para comparar com a real. */
const falsa: Funcao = (b0, b1) => 2.5 + 0.75 * Math.sin(9 * b0 + 0.6) * Math.cos(8.5 * b1 - 0.4) + 1.6 * ((b0 - 0.3) ** 2 + (b1 - 0.35) ** 2);
const FAIXA = { real: [OTIMO.phi, 4], falsa: [1.6, 4] } as const;
const ALTURA = 0.95;

function altura(f: Funcao, faixa: readonly [number, number], b0: number, b1: number) {
  return Math.max(0, Math.min(1.15, (f(b0, b1) - faixa[0]) / (faixa[1] - faixa[0])));
}

function temWebGL(): boolean {
  if (new URLSearchParams(location.search).get('webgl') === '0') return false;
  try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch { return false; }
}

interface Vista {
  desenha(e: { f: Funcao; faixa: readonly [number, number]; relevo: number; ponto: [number, number]; otimo: boolean; bolinhas: [number, number][]; ehReal: boolean }): void;
  destroi(): void;
}

// ------------------------------------------------------------------ vista 3D
function vista3d(el: HTMLElement, ctx: Contexto): Vista {
  const N = 48;
  const cenario = new Scene();
  const camera = new PerspectiveCamera(30, 1, 0.1, 50);
  const render = new WebGLRenderer({ antialias: true, alpha: true });
  render.setPixelRatio(Math.min(devicePixelRatio, 2));
  const tela = render.domElement;
  tela.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;touch-action:pan-y;cursor:grab';
  tela.setAttribute('role', 'img');
  tela.setAttribute('aria-label', 'Superfície em 3D da soma das filas para cada divisão do tráfego entre as três rotas');
  el.appendChild(tela);
  cenario.add(new AmbientLight(0xffffff, 1.5));
  const sol = new DirectionalLight(0xffffff, 1.6);
  sol.position.set(-1.2, 2.5, 1.8);
  cenario.add(sol);

  // malha triangular
  const indice: number[][] = [];
  const bary: [number, number][] = [];
  for (let i = 0; i <= N; i++) { indice.push([]); for (let j = 0; i + j <= N; j++) { indice[i].push(bary.length); bary.push([i / N, j / N]); } }
  const faces: number[] = [];
  for (let i = 0; i < N; i++) for (let j = 0; i + j < N; j++) {
    faces.push(indice[i][j], indice[i + 1][j], indice[i][j + 1]);
    if (i + j < N - 1) faces.push(indice[i + 1][j], indice[i + 1][j + 1], indice[i][j + 1]);
  }
  const posicoes = new Float32Array(bary.length * 3), cores = new Float32Array(bary.length * 3);
  const geo = new BufferGeometry();
  geo.setAttribute('position', new BufferAttribute(posicoes, 3));
  geo.setAttribute('color', new BufferAttribute(cores, 3));
  geo.setIndex(faces);
  cenario.add(new Mesh(geo, new MeshLambertMaterial({ vertexColors: true, side: DoubleSide })));

  // linhas de grade sobre a superfície, para o relevo ser legível
  const pares: number[] = [];
  const P = 6;
  for (let i = 0; i <= N; i++) for (let j = 0; i + j <= N; j++) {
    if (i % P === 0 && i + j < N) pares.push(indice[i][j], indice[i][j + 1]);
    if (j % P === 0 && i + j < N) pares.push(indice[i][j], indice[i + 1][j]);
    if ((i + j) % P === 0 && i > 0) pares.push(indice[i][j], indice[i - 1][j + 1]);
  }
  const posGrade = new Float32Array(pares.length * 3);
  const geoGrade = new BufferGeometry();
  geoGrade.setAttribute('position', new BufferAttribute(posGrade, 3));
  cenario.add(new LineSegments(geoGrade, new LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.22 })));
  cenario.add(new LineLoop(
    new BufferGeometry().setFromPoints(CANTOS.map(c => new Vector3(c[0], -0.002, c[1]))),
    new LineBasicMaterial({ color: 0x4a62a0 }),
  ));

  // hastes nos cantos, ligando o relevo ao triângulo do chão
  const posHastes = new Float32Array(18);
  const geoHastes = new BufferGeometry();
  geoHastes.setAttribute('position', new BufferAttribute(posHastes, 3));
  cenario.add(new LineSegments(geoHastes, new LineBasicMaterial({ color: 0x4a62a0 })));

  const marcador = new Mesh(new SphereGeometry(0.035, 24, 16), new MeshBasicMaterial({ color: 0x7ea2ff }));
  const haste = new LineSegments(new BufferGeometry().setFromPoints([new Vector3(), new Vector3()]), new LineBasicMaterial({ color: 0x7ea2ff }));
  const marcaOtimo = new Mesh(new SphereGeometry(0.022, 20, 12), new MeshBasicMaterial({ color: 0xffffff }));
  const bolas = new InstancedMesh(new SphereGeometry(0.03, 16, 12), new MeshLambertMaterial({ color: 0xffd27a, emissive: 0x7a5a10 }), 12);
  cenario.add(marcador, haste, marcaOtimo, bolas);

  const camada = document.createElement('div');
  camada.className = 'rotulos-rede';
  el.appendChild(camada);
  const rotulo = (texto: string, classe = '') => { const d = document.createElement('span'); d.textContent = texto; d.className = classe; camada.appendChild(d); return d; };
  const rotCantos = NOMES_CANTOS.map(n => rotulo(n));
  const rotPonto = rotulo('', 'etiqueta'), rotOtimo = rotulo('', 'etiqueta clara');

  let az = 0.55, elev = 0.52, raio = 4;
  let arrastando = false, px = 0, py = 0, mexeu = false;
  tela.addEventListener('pointerdown', e => { arrastando = true; px = e.clientX; py = e.clientY; tela.setPointerCapture(e.pointerId); tela.style.cursor = 'grabbing'; });
  tela.addEventListener('pointermove', e => {
    if (!arrastando) return;
    az -= (e.clientX - px) * 0.006;
    elev = Math.max(0.12, Math.min(1.45, elev + (e.clientY - py) * 0.005));
    px = e.clientX; py = e.clientY; mexeu = true;
  });
  const solta = () => { arrastando = false; tela.style.cursor = 'grab'; };
  tela.addEventListener('pointerup', solta);
  tela.addEventListener('pointercancel', solta);

  let larg = 1, alt = 1;
  const observa = new ResizeObserver(() => {
    larg = el.clientWidth; alt = el.clientHeight;
    if (!larg || !alt) return;
    render.setSize(larg, alt, false);
    camera.aspect = larg / alt;
    const meioFovY = (camera.fov * Math.PI) / 360;
    raio = Math.max(1.3 / Math.tan(Math.atan(Math.tan(meioFovY) * camera.aspect)), 1.32 / Math.tan(meioFovY));
    camera.updateProjectionMatrix();
  });
  observa.observe(el);

  const alvo = new Vector3(0, 0.14, 0.22), v = new Vector3(), cor = new Color(), matriz = new Matrix4();
  let atual: Parameters<Vista['desenha']>[0] | null = null;
  let quadro = 0, t = 0, antes = performance.now();
  const naTela = (e: HTMLElement, x: number, y: number, z: number, ancora: string) => {
    v.set(x, y, z).project(camera);
    e.style.transform = `translate(${((v.x + 1) / 2) * larg}px, ${((1 - v.y) / 2) * alt}px) ${ancora}`;
  };

  function laco(agora: number) {
    quadro = requestAnimationFrame(laco);
    t += Math.min(0.05, (agora - antes) / 1000); antes = agora;
    if (!atual) return;
    const { f, faixa, relevo, ponto, otimo, bolinhas, ehReal } = atual;
    const y = (b0: number, b1: number) => relevo * ALTURA * altura(f, faixa, b0, b1);
    bary.forEach(([b0, b1], k) => {
      const p = noPlano(b0, b1), h = altura(f, faixa, b0, b1);
      posicoes[3 * k] = p.x; posicoes[3 * k + 1] = relevo * ALTURA * h; posicoes[3 * k + 2] = p.z;
      const [r, g, b] = corUso(0.4 + 0.58 * Math.min(1, h) * (0.25 + 0.75 * relevo));
      cor.setRGB(r / 255, g / 255, b / 255, SRGBColorSpace);
      cores[3 * k] = cor.r; cores[3 * k + 1] = cor.g; cores[3 * k + 2] = cor.b;
    });
    pares.forEach((k, n) => { posGrade[3 * n] = posicoes[3 * k]; posGrade[3 * n + 1] = posicoes[3 * k + 1] + 0.004; posGrade[3 * n + 2] = posicoes[3 * k + 2]; });
    geo.attributes.position.needsUpdate = true; geo.attributes.color.needsUpdate = true; geoGrade.attributes.position.needsUpdate = true;
    geo.computeVertexNormals();

    [[1, 0], [0, 1], [0, 0]].forEach(([b0, b1], i) => {
      posHastes.set([CANTOS[i][0], 0, CANTOS[i][1], CANTOS[i][0], y(b0, b1), CANTOS[i][1]], i * 6);
    });
    geoHastes.attributes.position.needsUpdate = true;

    const pp = noPlano(ponto[0], ponto[1]), yp = y(ponto[0], ponto[1]);
    marcador.position.set(pp.x, yp + 0.03, pp.z);
    haste.geometry.setFromPoints([new Vector3(pp.x, 0, pp.z), new Vector3(pp.x, yp, pp.z)]);
    marcador.visible = haste.visible = ehReal;
    const po = noPlano(OTIMO.direto / DEMANDA, OTIMO.viaC / DEMANDA);
    marcaOtimo.position.set(po.x, 0.02, po.z);
    marcaOtimo.visible = otimo && ehReal;
    for (let i = 0; i < 12; i++) {
      const b = bolinhas[i];
      if (!b) { matriz.makeScale(0, 0, 0); bolas.setMatrixAt(i, matriz); continue; }
      const p = noPlano(b[0], b[1]);
      matriz.makeTranslation(p.x, y(b[0], b[1]) + 0.03, p.z);
      bolas.setMatrixAt(i, matriz);
    }
    bolas.instanceMatrix.needsUpdate = true;

    const a2 = az + (ctx.reduzMovimento || mexeu ? 0 : 0.22 * Math.sin(t * 0.2));
    camera.position.set(alvo.x + raio * Math.sin(a2) * Math.cos(elev), alvo.y + raio * Math.sin(elev), alvo.z + raio * Math.cos(a2) * Math.cos(elev));
    camera.lookAt(alvo);
    render.render(cenario, camera);

    CANTOS.forEach((c, i) => naTela(rotCantos[i], c[0] * 1.06, 0, c[1] * 1.06, 'translate(-50%, 0.3em)'));
    rotPonto.hidden = !ehReal; rotOtimo.hidden = !(otimo && ehReal);
    rotPonto.textContent = num(f(ponto[0], ponto[1]));
    naTela(rotPonto, pp.x, yp + 0.07, pp.z, 'translate(-50%, -130%)');
    rotOtimo.textContent = `ótimo: ${num(OTIMO.phi)}`;
    naTela(rotOtimo, po.x, 0, po.z, 'translate(-50%, 0.6em)');
  }
  quadro = requestAnimationFrame(laco);

  return {
    desenha(e) { atual = e; },
    destroi() {
      cancelAnimationFrame(quadro); observa.disconnect();
      cenario.traverse(o => { const g = (o as Mesh).geometry; if (g) g.dispose(); });
      render.dispose(); render.forceContextLoss();
    },
  };
}

// ------------------------------------------------------------------ vista 2D (sem WebGL): o relevo visto de cima
function vista2d(el: HTMLElement): Vista {
  const N = 26;
  const s = svg('svg', { viewBox: '0 0 800 560', role: 'img', 'aria-label': 'Mapa de cores da soma das filas para cada divisão do tráfego' }, el);
  const tx = (b0: number, b1: number) => { const p = noPlano(b0, b1); return [400 + p.x * 270, 300 + p.z * 240] as const; };
  const celulas: { e: SVGPolygonElement; c: [number, number] }[] = [];
  for (let i = 0; i < N; i++) for (let j = 0; i + j < N; j++) {
    const tri = (a: [number, number], b: [number, number], c: [number, number]) => {
      const pts = [a, b, c].map(p => tx(p[0] / N, p[1] / N).join(',')).join(' ');
      celulas.push({ e: svg('polygon', { points: pts, 'stroke-width': 0.6 }, s), c: [(a[0] + b[0] + c[0]) / (3 * N), (a[1] + b[1] + c[1]) / (3 * N)] });
    };
    tri([i, j], [i + 1, j], [i, j + 1]);
    if (i + j < N - 1) tri([i + 1, j], [i + 1, j + 1], [i, j + 1]);
  }
  NOMES_CANTOS.forEach((n, i) => {
    const [x, y] = [400 + CANTOS[i][0] * 270, 300 + CANTOS[i][1] * 240];
    svg('text', { x, y: i === 0 ? y - 12 : y + 26, 'text-anchor': 'middle', 'font-size': 16 }, s).textContent = n;
  });
  const marcaOtimo = svg('circle', { r: 6, fill: '#fff', stroke: '#0b1428', 'stroke-width': 2 }, s);
  const marcador = svg('circle', { r: 10, fill: '#7ea2ff', stroke: '#0b1428', 'stroke-width': 3 }, s);
  const bolas = Array.from({ length: 12 }, () => svg('circle', { r: 7, fill: '#ffd27a', stroke: '#0b1428', 'stroke-width': 2 }, s));
  return {
    desenha({ f, faixa, relevo, ponto, otimo, bolinhas, ehReal }) {
      for (const c of celulas) {
        const [r, g, b] = corUso(0.4 + 0.58 * Math.min(1, altura(f, faixa, c.c[0], c.c[1])) * (0.25 + 0.75 * relevo));
        c.e.setAttribute('fill', `rgb(${r} ${g} ${b})`); c.e.setAttribute('stroke', `rgb(${r} ${g} ${b})`);
      }
      const [mx, my] = tx(ponto[0], ponto[1]);
      marcador.setAttribute('cx', String(mx)); marcador.setAttribute('cy', String(my)); marcador.style.display = ehReal ? '' : 'none';
      const [ox, oy] = tx(OTIMO.direto / DEMANDA, OTIMO.viaC / DEMANDA);
      marcaOtimo.setAttribute('cx', String(ox)); marcaOtimo.setAttribute('cy', String(oy)); marcaOtimo.style.display = otimo && ehReal ? '' : 'none';
      bolas.forEach((b, i) => {
        const p = bolinhas[i];
        b.style.display = p ? '' : 'none';
        if (p) { const [x, y] = tx(p[0], p[1]); b.setAttribute('cx', String(x)); b.setAttribute('cy', String(y)); }
      });
    },
    destroi() {},
  };
}

// ------------------------------------------------------------------ a cena
export const cenaSuperficie: FabricaDeCena = (el, ctx): Cena => {
  const raiz = document.createElement('div');
  raiz.className = 'cena cena-rede cena-superficie';
  raiz.innerHTML = `
    <div class="mapa"></div>
    <div class="aviso-palco" aria-live="polite"></div>
    <div class="controles">
      <label class="deslizante">Rota direta <input type="range" data-i="0" min="0" max="${DEMANDA}" step="0.01" aria-label="Fluxo pela rota direta"></label>
      <label class="deslizante">Rota por C <input type="range" data-i="1" min="0" max="${DEMANDA}" step="0.01" aria-label="Fluxo pela rota que passa por C"></label>
      <div class="botoes">
        <button type="button" data-acao="soltar">Soltar bolinhas</button>
        <button type="button" data-acao="real">Custo real</button>
        <button type="button" data-acao="falsa">E se não fosse convexo?</button>
      </div>
    </div>`;
  el.appendChild(raiz);
  const aviso = raiz.querySelector<HTMLElement>('.aviso-palco')!;
  const controles = [...raiz.querySelectorAll<HTMLInputElement>('input')];
  const botao = (a: string) => raiz.querySelector<HTMLButtonElement>(`[data-acao="${a}"]`)!;
  const vista = temWebGL() ? vista3d(raiz.querySelector<HTMLElement>('.mapa')!, ctx) : vista2d(raiz.querySelector<HTMLElement>('.mapa')!);

  let x: [number, number] = [4, 0], relevo = 0, ehReal = true, mostraOtimo = false;
  let bolinhas: [number, number][] = [];
  let cancelaX = () => {}, cancelaRelevo = () => {}, quadroBolas = 0;

  function pinta() {
    const f = ehReal ? real : falsa;
    vista.desenha({ f, faixa: ehReal ? FAIXA.real : FAIXA.falsa, relevo, ponto: [x[0] / DEMANDA, x[1] / DEMANDA], otimo: mostraOtimo, bolinhas, ehReal });
    controles[0].value = String(x[0]); controles[1].value = String(x[1]);
    aviso.innerHTML = ehReal
      ? `<strong class="leitura">Soma das filas: ${num(phi(x[0], x[1]))}</strong>Direto ${num(x[0])}, por C ${num(x[1])}, por D ${num(DEMANDA - x[0] - x[1])}`
      : `<strong class="perigo">Superfície inventada</strong>Só para comparar: com vários vales, cada bolinha para em um lugar diferente.`;
    botao('real').setAttribute('aria-pressed', String(ehReal)); botao('falsa').setAttribute('aria-pressed', String(!ehReal));
  }

  function soltar() {
    cancelAnimationFrame(quadroBolas);
    bolinhas = Array.from({ length: 9 }, (_, i) => {
      // pontos espalhados pelo triângulo, sempre os mesmos (sem sorteio)
      const a = ((i * 0.618034 + 0.11) % 1) * 0.9 + 0.03, b = ((i * 0.754878 + 0.37) % 1) * 0.9 + 0.03;
      return (a + b > 0.97 ? [0.97 - a, 0.97 - b] : [a, b]).map(v => Math.max(0.02, v)) as [number, number];
    });
    const f = ehReal ? real : falsa;
    const anda = () => {
      let andando = false;
      const passos = ctx.reduzMovimento ? 20000 : 4;
      for (const b of bolinhas) for (let k = 0; k < passos; k++) { if (!passoMorroAbaixo(f, b)) break; andando = true; }
      pinta();
      if (andando && !ctx.reduzMovimento) quadroBolas = requestAnimationFrame(anda);
    };
    anda();
  }

  function defineFuncao(novaEhReal: boolean, animar: boolean) {
    if (novaEhReal === ehReal) return;
    cancelAnimationFrame(quadroBolas); bolinhas = [];
    ehReal = novaEhReal;
    cancelaRelevo();
    if (animar) { relevo = 0; cancelaRelevo = transicao(0, 1, 900, v => { relevo = v; pinta(); }); } else pinta();
  }

  controles.forEach(c => c.addEventListener('input', () => {
    cancelaX();
    const i = +c.dataset.i!;
    x[i] = Math.min(+c.value, DEMANDA);
    x[1 - i] = Math.min(x[1 - i], DEMANDA - x[i]);
    pinta();
  }));
  raiz.querySelector('.botoes')!.addEventListener('click', e => {
    const b = (e.target as HTMLElement).closest('button');
    if (!b) return;
    if (b.dataset.acao === 'soltar') soltar();
    else defineFuncao(b.dataset.acao === 'real', !ctx.reduzMovimento);
  });

  return {
    atualiza(estado: Estado, animar) {
      mostraOtimo = !!estado.otimo;
      botao('soltar').hidden = !estado.bolinhas;
      botao('real').hidden = botao('falsa').hidden = !estado.comparar;
      raiz.querySelectorAll<HTMLElement>('.deslizante').forEach(d => (d.hidden = !!estado.comparar));
      cancelAnimationFrame(quadroBolas); bolinhas = [];
      const alvoReal = !estado.falsa;
      if (alvoReal !== ehReal) { ehReal = alvoReal; relevo = 0; }
      const alvoRelevo = estado.relevo ? 1 : 0;
      cancelaRelevo();
      if (animar && alvoRelevo !== relevo) cancelaRelevo = transicao(relevo, alvoRelevo, 1100, v => { relevo = v; pinta(); });
      else relevo = alvoRelevo;
      cancelaX();
      const alvo = estado.x ?? x, de: [number, number] = [x[0], x[1]];
      if (animar && estado.x) cancelaX = transicao(0, 1, 900, t => { x = [de[0] + (alvo[0] - de[0]) * t, de[1] + (alvo[1] - de[1]) * t]; pinta(); });
      else x = [alvo[0], alvo[1]];
      pinta();
      if (estado.bolinhas && estado.soltaSozinho !== false && !ctx.reduzMovimento) setTimeout(() => { if (botao('soltar').isConnected && !botao('soltar').hidden) soltar(); }, 1300);
    },
    destroi() { cancelaX(); cancelaRelevo(); cancelAnimationFrame(quadroBolas); vista.destroi(); },
  };
};
