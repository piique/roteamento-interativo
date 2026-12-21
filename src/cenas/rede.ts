// Cena da rede real. O mapa fica deitado no chão e cada sentido de cada enlace é um cabo:
// a espessura mostra a capacidade e a cor mostra o uso. Na entrada de cada cabo, uma pilha
// de cubos mostra o número médio de pacotes na fila, u / (1 − u): um cubo, um pacote.
// O 3D existe para isso: a fila vira uma pilha que dá para contar.
// Sem WebGL, a mesma informação aparece em um mapa plano (SVG), com a espessura no
// lugar da altura.
import {
  AmbientLight, BoxGeometry, Color, CylinderGeometry, DirectionalLight, GridHelper, InstancedMesh, Matrix4,
  Mesh, MeshLambertMaterial, PerspectiveCamera, Scene, SphereGeometry, Vector3, WebGLRenderer,
} from 'three';
import type { Cena, Contexto, FabricaDeCena } from '../motor';
import { REDES, fila, somaDasFilas, utilCaminhoMaisCurto, type Rede } from '../lib/rede';
import { corUso, corUsoCss } from '../lib/cor';
import { num, pct } from '../lib/fmt';
import { NOMES } from '../dados/nomes';

type Modo = 'vazia' | 'curto' | 'otimo';
interface Estado { rede?: string; carga?: string; modo?: Modo; alternar?: boolean }
interface Vista { define(util: number[] | null, animar: boolean): void; destroi(): void }

const FILA_MAX = 9.5; // limite da espessura no mapa plano
const CUBO = 0.03; // lado do cubo que representa 1 pacote, em unidades do mapa
const PILHA_MAX = 15; // a pilha para de crescer aqui; acima da capacidade ela fica cheia e pisca
const NEUTRO: [number, number, number] = [86, 108, 158];

/** Longitude e latitude viram x (leste) e z (sul), com o mapa cabendo em 2 unidades. */
function projeta(rede: Rede): { x: number; z: number }[] {
  const lat0 = rede.nos.reduce((s, n) => s + n.lat, 0) / rede.nos.length;
  const k = Math.cos((lat0 * Math.PI) / 180);
  const xs = rede.nos.map(n => n.lon * k), ys = rede.nos.map(n => n.lat);
  const cx = (Math.min(...xs) + Math.max(...xs)) / 2, cy = (Math.min(...ys) + Math.max(...ys)) / 2;
  const s = 2 / Math.max(Math.max(...xs) - Math.min(...xs), (Math.max(...ys) - Math.min(...ys)) * 1.5);
  return rede.nos.map((_, i) => ({ x: (xs[i] - cx) * s, z: -(ys[i] - cy) * s }));
}

function temWebGL(): boolean {
  if (new URLSearchParams(location.search).get('webgl') === '0') return false;
  try {
    const c = document.createElement('canvas');
    return !!(c.getContext('webgl2') || c.getContext('webgl'));
  } catch { return false; }
}

// ------------------------------------------------------------------ vista 3D
function vista3d(el: HTMLElement, rede: Rede, ctx: Contexto): Vista {
  const pos = projeta(rede);
  const m = rede.cap.length;
  const cenario = new Scene();
  const camera = new PerspectiveCamera(32, 1, 0.1, 50);
  const render = new WebGLRenderer({ antialias: true, alpha: true });
  render.setPixelRatio(Math.min(devicePixelRatio, 2));
  const tela = render.domElement;
  tela.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;touch-action:pan-y;cursor:grab';
  tela.setAttribute('role', 'img');
  tela.setAttribute('aria-label', `Mapa em 3D da rede ${rede.nome}. Em cada enlace, uma pilha de cubos mostra os pacotes na fila.`);
  el.appendChild(tela);

  cenario.add(new AmbientLight(0xffffff, 0.7));
  const sol = new DirectionalLight(0xffffff, 1.0);
  sol.position.set(-1.5, 3, 2);
  cenario.add(sol);
  const grade = new GridHelper(6, 48, 0x2a3a5e, 0x1b2947);
  grade.position.y = -0.002;
  cenario.add(grade);

  // nós
  const geoNo = new CylinderGeometry(0.03, 0.03, 0.016, 28);
  const matNo = new MeshLambertMaterial({ color: 0xe8edf7 });
  for (const p of pos) {
    const no = new Mesh(geoNo, matNo);
    no.position.set(p.x, 0.008, p.z);
    cenario.add(no);
  }

  // Cada sentido de cada enlace é um cabo (a espessura mostra a capacidade), deslocado
  // para um lado do eixo. Perto da entrada do cabo fica a pilha de pacotes em espera.
  const geoCabo = new CylinderGeometry(1, 1, 1, 14).rotateZ(Math.PI / 2);
  const arcos = Array.from({ length: m }, (_, a) => {
    const u = pos[rede.cauda[a]], v = pos[rede.cabeca[a]];
    const dx = v.x - u.x, dz = v.z - u.z, comp = Math.hypot(dx, dz);
    const r = 0.004 + 0.008 * rede.cap[a];
    const desvio = r + 0.004;
    const nx = -dz / comp, nz = dx / comp, dirX = dx / comp, dirZ = dz / comp;
    const mat = new MeshLambertMaterial({ color: 0xffffff, emissive: 0x000000 });
    const malha = new Mesh(geoCabo, mat);
    malha.position.set((u.x + v.x) / 2 + nx * desvio, r, (u.z + v.z) / 2 + nz * desvio);
    malha.rotation.y = -Math.atan2(dz, dx);
    malha.scale.set(Math.max(0.01, comp - 0.07), r, r);
    cenario.add(malha);
    const s0 = Math.min(0.15, comp * 0.3), lado = desvio + r + CUBO / 2 + 0.004;
    return {
      mat, comp, r, dirX, dirZ, ox: u.x + nx * desvio, oz: u.z + nz * desvio,
      px: u.x + nx * lado + dirX * s0, pz: u.z + nz * lado + dirZ * s0,
      cor: new Color(), corAlvo: new Color(), uso: 0, acima: false, n: 0, nAlvo: 0,
    };
  });

  // pilhas: cada cubo é um pacote na fila do enlace
  const cubos = new InstancedMesh(new BoxGeometry(CUBO, CUBO, CUBO), new MeshLambertMaterial({ color: 0xffffff }), m * PILHA_MAX);
  const corCubo = new Color();
  for (let i = 0; i < m * PILHA_MAX; i++) cubos.setColorAt(i, corCubo.setRGB(1, 1, 1));
  cenario.add(cubos);

  // pacotes em trânsito: bolinhas que andam pelo cabo, mais lentas onde há congestionamento
  const POR_ARCO = 6;
  const pacotes = new InstancedMesh(new SphereGeometry(0.008, 10, 8), new MeshLambertMaterial({ color: 0xffffff, emissive: 0x99a8c8 }), m * POR_ARCO);
  const fase = Float32Array.from({ length: m * POR_ARCO }, (_, i) => ((i % POR_ARCO) + ((i * 0.618) % 1) * 0.6) / POR_ARCO);
  const matriz = new Matrix4();
  cenario.add(pacotes);

  // rótulos (HTML por cima do canvas): nomes dos nós e avisos de enlace estourado
  const camada = document.createElement('div');
  camada.className = 'rotulos-rede';
  el.appendChild(camada);
  const mostraRotulos = rede.nos.length <= 24;
  const rotulos = rede.nos.map(n => {
    const d = document.createElement('span');
    d.textContent = mostraRotulos ? NOMES[n.id] ?? '' : '';
    camada.appendChild(d);
    return d;
  });
  let estouros: { arco: number; el: HTMLElement }[] = [];

  // câmera: órbita em torno do centro; arrastar gira
  let az = 0.32, elev = 0.6, raio = 3;
  let arrastando = false, px = 0, py = 0, mexeu = false;
  tela.addEventListener('pointerdown', e => { arrastando = true; px = e.clientX; py = e.clientY; tela.setPointerCapture(e.pointerId); tela.style.cursor = 'grabbing'; });
  tela.addEventListener('pointermove', e => {
    if (!arrastando) return;
    az -= (e.clientX - px) * 0.006;
    elev = Math.max(0.2, Math.min(1.35, elev + (e.clientY - py) * 0.005));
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
    const meioFovX = Math.atan(Math.tan((camera.fov * Math.PI) / 360) * camera.aspect);
    raio = Math.max(2.0, 1.02 / Math.tan(meioFovX) + 0.35);
    camera.updateProjectionMatrix();
  });
  observa.observe(el);

  const alvo = new Vector3(0, 0.16, 0);
  const ponto = new Vector3();
  let quadro = 0, antes = performance.now(), t = 0, vazia = true;
  const naTela = (e: HTMLElement, x: number, y: number, z: number, ancora: string) => {
    ponto.set(x, y, z).project(camera);
    e.style.transform = `translate(${((ponto.x + 1) / 2) * larg}px, ${((1 - ponto.y) / 2) * alt}px) ${ancora}`;
  };

  function laco(agora: number) {
    quadro = requestAnimationFrame(laco);
    const dt = Math.min(0.05, (agora - antes) / 1000);
    antes = agora; t += dt;
    const k = ctx.reduzMovimento ? 1 : 1 - Math.exp(-dt * 4);
    const pulso = ctx.reduzMovimento ? 0.7 : 0.5 + 0.5 * Math.sin(t * 5);
    let i = 0, c = 0;
    for (let a = 0; a < m; a++) {
      const arco = arcos[a];
      arco.n += (arco.nAlvo - arco.n) * k;
      arco.cor.lerp(arco.corAlvo, k);
      arco.mat.color.copy(arco.cor);
      arco.mat.emissive.copy(arco.cor).multiplyScalar(arco.acima ? 0.2 + 0.4 * pulso : 0.22);

      corCubo.copy(arco.cor).multiplyScalar(arco.acima ? 0.75 + 0.45 * pulso : 1);
      for (let j = 0; j < PILHA_MAX; j++, c++) {
        const q = Math.max(0, Math.min(1, arco.n - j));
        if (q < 0.03) { matriz.makeScale(0, 0, 0); cubos.setMatrixAt(c, matriz); continue; }
        const e = 0.3 + 0.7 * q; // o cubo do topo cresce conforme a fila aumenta
        matriz.makeScale(e, e, e).setPosition(arco.px, CUBO / 2 + j * CUBO * 1.32, arco.pz);
        cubos.setMatrixAt(c, matriz);
        cubos.setColorAt(c, corCubo);
      }

      const ativos = vazia ? 0 : Math.max(1, Math.round(Math.min(arco.uso, 1) * POR_ARCO));
      const vel = ctx.reduzMovimento ? 0 : (0.32 * (1 - Math.min(arco.uso, 0.94)) + 0.012) / arco.comp;
      for (let j = 0; j < POR_ARCO; j++, i++) {
        if (j >= ativos) { matriz.makeScale(0, 0, 0); pacotes.setMatrixAt(i, matriz); continue; }
        fase[i] = (fase[i] + vel * dt) % 1;
        const s = 0.035 + fase[i] * (arco.comp - 0.07);
        matriz.makeTranslation(arco.ox + arco.dirX * s, arco.r * 2 + 0.006, arco.oz + arco.dirZ * s);
        pacotes.setMatrixAt(i, matriz);
      }
    }
    cubos.instanceMatrix.needsUpdate = true;
    if (cubos.instanceColor) cubos.instanceColor.needsUpdate = true;
    pacotes.instanceMatrix.needsUpdate = true;

    const balanco = ctx.reduzMovimento || mexeu ? 0 : 0.16 * Math.sin(t * 0.22);
    const a2 = az + balanco;
    camera.position.set(alvo.x + raio * Math.sin(a2) * Math.cos(elev), alvo.y + raio * Math.sin(elev), alvo.z + raio * Math.cos(a2) * Math.cos(elev));
    camera.lookAt(alvo);
    render.render(cenario, camera);

    if (mostraRotulos) pos.forEach((p, n) => naTela(rotulos[n], p.x, 0.02, p.z, 'translate(-50%, 0.55em)'));
    for (const e of estouros) {
      const arco = arcos[e.arco];
      naTela(e.el, arco.px, CUBO * 1.32 * Math.min(arco.n, PILHA_MAX) + 0.02, arco.pz, 'translate(-50%, -120%)');
    }
  }
  quadro = requestAnimationFrame(laco);

  return {
    define(util, animar) {
      vazia = util === null;
      for (const e of estouros) e.el.remove();
      estouros = [];
      arcos.forEach((a, i) => {
        const u = util ? util[i] : 0;
        a.uso = u; a.acima = u >= 1;
        a.nAlvo = util ? (u >= 1 ? PILHA_MAX : Math.min(fila(u), PILHA_MAX - 3)) : 0;
        const [r, g, b] = util ? corUso(u) : NEUTRO;
        a.corAlvo.setRGB(r / 255, g / 255, b / 255);
        if (!animar) { a.n = a.nAlvo; a.cor.copy(a.corAlvo); }
        if (u >= 1) {
          const d = document.createElement('span');
          d.className = 'estouro';
          d.textContent = `${num(u, 1)}× a capacidade`;
          camada.appendChild(d);
          estouros.push({ arco: i, el: d });
        }
      });
    },
    destroi() {
      cancelAnimationFrame(quadro);
      observa.disconnect();
      cenario.traverse(o => { const g = (o as Mesh).geometry; if (g) g.dispose(); });
      render.dispose();
      render.forceContextLoss();
    },
  };
}

// ------------------------------------------------------------------ vista 2D (sem WebGL)
function vista2d(el: HTMLElement, rede: Rede): Vista {
  const pos = projeta(rede).map(p => ({ x: 400 + p.x * 330, y: 270 + p.z * 330 }));
  const NS = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', '0 0 800 540');
  svg.setAttribute('role', 'img');
  svg.setAttribute('aria-label', `Mapa da rede ${rede.nome}. A espessura de cada enlace mostra a fila.`);
  const linhas = rede.cap.map((_, a) => {
    const u = pos[rede.cauda[a]], v = pos[rede.cabeca[a]];
    const dx = v.x - u.x, dy = v.y - u.y, c = Math.hypot(dx, dy);
    const l = document.createElementNS(NS, 'line');
    l.dataset.nx = String(-dy / c); l.dataset.ny = String(dx / c);
    l.dataset.x1 = String(u.x); l.dataset.y1 = String(u.y); l.dataset.x2 = String(v.x); l.dataset.y2 = String(v.y);
    l.setAttribute('stroke-linecap', 'round');
    svg.appendChild(l);
    return l;
  });
  pos.forEach((p, i) => {
    const c = document.createElementNS(NS, 'circle');
    c.setAttribute('cx', String(p.x)); c.setAttribute('cy', String(p.y)); c.setAttribute('r', '6'); c.setAttribute('fill', '#e8edf7');
    svg.appendChild(c);
    if (rede.nos.length <= 24 && NOMES[rede.nos[i].id]) {
      const t = document.createElementNS(NS, 'text');
      t.setAttribute('x', String(p.x)); t.setAttribute('y', String(p.y + 22)); t.setAttribute('text-anchor', 'middle'); t.setAttribute('font-size', '13');
      t.textContent = NOMES[rede.nos[i].id];
      svg.appendChild(t);
    }
  });
  el.appendChild(svg);
  return {
    define(util) {
      linhas.forEach((l, a) => {
        const u = util ? util[a] : 0;
        const esp = util ? 2 + 12 * (Math.min(fila(u), FILA_MAX) / FILA_MAX) : 1 + 3 * rede.cap[a];
        const d = esp / 2 + 1.5;
        const { nx, ny, x1, y1, x2, y2 } = l.dataset as Record<string, string>;
        l.setAttribute('x1', String(+x1 + +nx * d)); l.setAttribute('y1', String(+y1 + +ny * d));
        l.setAttribute('x2', String(+x2 + +nx * d)); l.setAttribute('y2', String(+y2 + +ny * d));
        l.setAttribute('stroke-width', String(esp));
        l.setAttribute('stroke', util ? corUsoCss(u) : `rgb(${NEUTRO.join(' ')})`);
        if (u >= 1) l.setAttribute('stroke-dasharray', '2 7'); else l.removeAttribute('stroke-dasharray');
      });
    },
    destroi() {},
  };
}

// ------------------------------------------------------------------ a cena
export const cenaRede: FabricaDeCena = (el, ctx): Cena => {
  const raiz = document.createElement('div');
  raiz.className = 'cena cena-rede';
  raiz.innerHTML = `
    <div class="mapa"></div>
    <div class="aviso-palco" aria-live="polite"></div>
    <div class="controles">
      <div class="botoes" role="group" aria-label="Roteamento mostrado">
        <button type="button" data-modo="curto">Caminho mais curto</button>
        <button type="button" data-modo="otimo">Mínimo atraso</button>
      </div>
      <div class="legenda"></div>
    </div>`;
  el.appendChild(raiz);
  const mapa = raiz.querySelector<HTMLElement>('.mapa')!;
  const aviso = raiz.querySelector<HTMLElement>('.aviso-palco')!;
  const botoes = raiz.querySelector<HTMLElement>('.botoes')!;
  const legenda = raiz.querySelector<HTMLElement>('.legenda')!;
  const em3d = temWebGL();

  let vista: Vista | null = null;
  let idRede = '', carga = '0.5';
  const curto = new Map<string, number[]>();

  function pinta(modo: Modo, animar: boolean) {
    const rede = REDES[idRede];
    let util: number[] | null = null;
    if (modo === 'curto') {
      const chave = `${idRede}/${carga}`;
      if (!curto.has(chave)) curto.set(chave, utilCaminhoMaisCurto(rede, carga));
      util = curto.get(chave)!;
    } else if (modo === 'otimo') util = rede.cargas[carga].utilOtimo;
    vista!.define(util, animar);

    botoes.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.modo === modo)));
        legenda.innerHTML = util
      ? `<span>${em3d ? '<i class="cubo"></i> 1 cubo = 1 pacote na fila do enlace' : 'Espessura: pacotes na fila'}</span><span>Cor: uso do enlace <i class="escala"></i></span>`
      : `<span>Espessura: capacidade do enlace</span>`;
    if (!util) {
      aviso.innerHTML = `<strong>${rede.nome}</strong>${rede.nos.length} nós e ${rede.cap.length / 2} enlaces, cada um com dois sentidos`;
      return;
    }
    const acima = new Set<string>();
    util.forEach((u, a) => { if (u >= 1) acima.add([rede.cauda[a], rede.cabeca[a]].sort().join('-')); });
    const maior = Math.max(...util);
    if (acima.size) {
      aviso.innerHTML = `<strong class="perigo">Fila sem limite</strong>${acima.size} ${acima.size === 1 ? 'enlace recebe' : 'enlaces recebem'} mais tráfego do que a capacidade. O mais carregado recebe ${num(maior, 1)} vezes o que suporta.`;
    } else {
      aviso.innerHTML = `<strong class="leitura">${num(somaDasFilas(util))} pacotes</strong>é a soma das filas. O enlace mais usado está com ${pct(maior)} da capacidade.`;
    }
  }

  botoes.addEventListener('click', e => {
    const b = (e.target as HTMLElement).closest('button');
    if (b) pinta(b.dataset.modo as Modo, !ctx.reduzMovimento);
  });

  return {
    atualiza(estado: Estado, animar) {
      const novaRede = estado.rede ?? 'abilene';
      carga = estado.carga ?? '0.5';
      if (novaRede !== idRede) {
        vista?.destroi();
        mapa.replaceChildren();
        idRede = novaRede;
        vista = em3d ? vista3d(mapa, REDES[idRede], ctx) : vista2d(mapa, REDES[idRede]);
        animar = false;
      }
      botoes.hidden = !estado.alternar;
      pinta(estado.modo ?? 'vazia', animar);
    },
    destroi() { vista?.destroi(); },
  };
};
