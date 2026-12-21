// Cena da rede real, desenhada como um mapa de trânsito, que todo mundo já sabe ler:
// cada enlace é uma via de mão dupla; verde flui, amarelo está lento, vermelho engarrafou.
// Os pontos são os pacotes: a quantidade em cada pista segue o número de pacotes do modelo,
// u / (1 − u), e eles andam mais devagar quanto mais cheia a pista.
// Sem WebGL, o mesmo mapa aparece plano, em SVG, sem os pontos.
import {
  AmbientLight, BoxGeometry, BufferGeometry, Color, CylinderGeometry, DirectionalLight, InstancedMesh, LineBasicMaterial, LineLoop,
  Matrix4, Mesh, MeshBasicMaterial, MeshLambertMaterial, PerspectiveCamera, Scene, Shape, SRGBColorSpace, ShapeGeometry, SphereGeometry, Vector2,
  Vector3, WebGLRenderer,
} from 'three';
import type { Cena, Contexto, FabricaDeCena } from '../motor';
import { REDES, fila, somaDasFilas, utilCaminhoMaisCurto, type Rede } from '../lib/rede';
import { FrankWolfe } from '../lib/fw';
import { corUso, corUsoCss } from '../lib/cor';
import { num, pct } from '../lib/fmt';
import { NOMES } from '../dados/nomes';
import { CONTORNOS } from '../dados/contornos';

type Modo = 'vazia' | 'curto' | 'pl1' | 'otimo' | 'vivo';
interface Estado { rede?: string; carga?: string; modo?: Modo; alternar?: boolean; modos?: Modo[]; escolher?: boolean | 'rede' }
const LEGENDA_USO = (em3d: boolean) => `<span><i class="via livre"></i>Livre</span><span><i class="via lento"></i>Lento</span><span><i class="via parado"></i>Engarrafado</span>${em3d ? '<span><i class="pacote"></i>Pacotes</span>' : ''}`;
interface Vista { define(util: number[] | null, animar: boolean): void; destroi(): void }

const FILA_MAX = 9.5; // limite da espessura no mapa plano
const NEUTRO: [number, number, number] = [96, 120, 172];

// Na GÉANT, dois nós ficam muito longe dos outros (Nova York e Israel). No mapa eles são
// desenhados mais perto da Europa, para o resto da rede não virar um borrão. Só o desenho muda.
const NO_MAPA: Record<string, { lon: number; lat: number }> = { 'ny1.ny': { lon: -22, lat: 47 }, 'il1.il': { lon: 30, lat: 35.5 } };
const nosNoMapa = (rede: Rede) => rede.nos.map(n => ({ ...n, ...NO_MAPA[n.id] }));

/** Devolve a função que leva longitude e latitude a x (leste) e z (sul), com a rede cabendo em 2 unidades. */
function projecao(rede: Rede): (lon: number, lat: number) => { x: number; z: number } {
  const nos = nosNoMapa(rede);
  const lat0 = nos.reduce((s, n) => s + n.lat, 0) / nos.length;
  const k = Math.cos((lat0 * Math.PI) / 180);
  const xs = nos.map(n => n.lon * k), ys = nos.map(n => n.lat);
  const cx = (Math.min(...xs) + Math.max(...xs)) / 2, cy = (Math.min(...ys) + Math.max(...ys)) / 2;
  const s = 2 / Math.max(Math.max(...xs) - Math.min(...xs), (Math.max(...ys) - Math.min(...ys)) * 1.5);
  return (lon, lat) => ({ x: (lon * k - cx) * s, z: -(lat - cy) * s });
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
  const proj = projecao(rede);
  const pos = nosNoMapa(rede).map(n => proj(n.lon, n.lat));
  const m = rede.cap.length;
  const cenario = new Scene();
  const camera = new PerspectiveCamera(30, 1, 0.1, 50);
  const render = new WebGLRenderer({ antialias: true, alpha: true });
  render.setPixelRatio(Math.min(devicePixelRatio, 2));
  const tela = render.domElement;
  tela.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;touch-action:pan-y;cursor:grab';
  tela.setAttribute('role', 'img');
  tela.setAttribute('aria-label', `Mapa de trânsito da rede ${rede.nome}: vias verdes fluem, amarelas estão lentas e vermelhas estão engarrafadas.`);
  el.appendChild(tela);

  cenario.add(new AmbientLight(0xffffff, 1.9));
  const sol = new DirectionalLight(0xffffff, 0.9);
  sol.position.set(-1, 3, 1.5);
  cenario.add(sol);

  // contorno do território, para o desenho ser lido como um mapa
  const contorno = CONTORNOS[rede.id];
  if (contorno) {
    const forma = new Shape(contorno.map(([lon, lat]) => { const p = proj(lon, lat); return new Vector2(p.x, -p.z); }));
    const chao = new Mesh(new ShapeGeometry(forma).rotateX(-Math.PI / 2), new MeshBasicMaterial({ color: 0x17274c }));
    chao.position.y = -0.004;
    cenario.add(chao);
    const borda = new LineLoop(
      new BufferGeometry().setFromPoints(contorno.map(([lon, lat]) => { const p = proj(lon, lat); return new Vector3(p.x, -0.003, p.z); })),
      new LineBasicMaterial({ color: 0x3a5088 }),
    );
    cenario.add(borda);
  }

  // nós
  const geoNo = new CylinderGeometry(0.03, 0.03, 0.012, 28);
  const matNo = new MeshLambertMaterial({ color: 0xffffff });
  for (const p of pos) {
    const no = new Mesh(geoNo, matNo);
    no.position.set(p.x, 0.006, p.z);
    cenario.add(no);
  }

  // Cada enlace é uma via de mão dupla: uma pista por sentido. A largura da pista mostra
  // a capacidade; a cor, o trânsito (verde, amarelo, vermelho), como em um aplicativo de mapas.
  const geoPista = new BoxGeometry(1, 1, 1).translate(0, 0.5, 0);
  const arcos = Array.from({ length: m }, (_, a) => {
    const u = pos[rede.cauda[a]], v = pos[rede.cabeca[a]];
    const dx = v.x - u.x, dz = v.z - u.z, comp = Math.hypot(dx, dz);
    const largura = 0.014 + 0.016 * rede.cap[a];
    const desvio = largura / 2 + 0.0025;
    const nx = -dz / comp, nz = dx / comp;
    const mat = new MeshBasicMaterial({ color: 0xffffff });
    const malha = new Mesh(geoPista, mat);
    malha.position.set((u.x + v.x) / 2 + nx * desvio, 0, (u.z + v.z) / 2 + nz * desvio);
    malha.rotation.y = -Math.atan2(dz, dx);
    malha.scale.set(Math.max(0.01, comp - 0.05), 0.004, largura);
    cenario.add(malha);
    return {
      mat, comp, dirX: dx / comp, dirZ: dz / comp, ox: u.x + nx * desvio, oz: u.z + nz * desvio,
      mx: (u.x + v.x) / 2, mz: (u.z + v.z) / 2,
      cor: new Color(), corAlvo: new Color(), uso: 0, acima: false, pontos: 0, vel: 0,
    };
  });

  // Os pontos são os pacotes. A quantidade em cada pista acompanha o número de pacotes
  // do modelo, u / (1 − u), e a velocidade cai com o uso: pista cheia, pontos colados e parados.
  const PONTOS_MAX = 64;
  const pontos = new InstancedMesh(new SphereGeometry(0.0062, 8, 6), new MeshBasicMaterial({ color: 0xffffff }), m * PONTOS_MAX);
  const deriva = new Float32Array(m);
  const matriz = new Matrix4();
  cenario.add(pontos);

  // rótulos (HTML por cima do canvas): nomes dos nós e avisos de engarrafamento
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
  let avisos: { arco: number; el: HTMLElement }[] = [];

  // câmera: quase de cima, como quem olha um mapa; arrastar gira
  let az = 0, elev = 0.98, raio = 3;
  let arrastando = false, px = 0, py = 0, mexeu = false;
  tela.addEventListener('pointerdown', e => { arrastando = true; px = e.clientX; py = e.clientY; tela.setPointerCapture(e.pointerId); tela.style.cursor = 'grabbing'; });
  tela.addEventListener('pointermove', e => {
    if (!arrastando) return;
    az -= (e.clientX - px) * 0.006;
    elev = Math.max(0.3, Math.min(1.45, elev + (e.clientY - py) * 0.005));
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
    const meioFovX = Math.atan(Math.tan(meioFovY) * camera.aspect);
    raio = Math.max(1.34 / Math.tan(meioFovX), 0.9 / Math.tan(meioFovY));
    camera.updateProjectionMatrix();
  });
  observa.observe(el);

  const alvo = new Vector3(0, 0, 0.06);
  const ponto = new Vector3();
  let quadro = 0, antes = performance.now(), t = 0;
  const naTela = (e: HTMLElement, x: number, y: number, z: number, ancora: string) => {
    ponto.set(x, y, z).project(camera);
    e.style.transform = `translate(${((ponto.x + 1) / 2) * larg}px, ${((1 - ponto.y) / 2) * alt}px) ${ancora}`;
  };

  function laco(agora: number) {
    quadro = requestAnimationFrame(laco);
    const dt = Math.min(0.05, (agora - antes) / 1000);
    antes = agora; t += dt;
    const k = ctx.reduzMovimento ? 1 : 1 - Math.exp(-dt * 4);
    const pulso = ctx.reduzMovimento ? 1 : 0.8 + 0.2 * Math.sin(t * 5);
    let i = 0;
    for (let a = 0; a < m; a++) {
      const arco = arcos[a];
      arco.cor.lerp(arco.corAlvo, k);
      arco.mat.color.copy(arco.cor).multiplyScalar(arco.acima ? pulso : 1);
      if (!ctx.reduzMovimento) deriva[a] = (deriva[a] + (arco.vel / arco.comp) * dt) % 1;
      const util = arco.comp - 0.07;
      for (let j = 0; j < PONTOS_MAX; j++, i++) {
        if (j >= arco.pontos) { matriz.makeScale(0, 0, 0); pontos.setMatrixAt(i, matriz); continue; }
        const s = 0.035 + ((j / arco.pontos + deriva[a]) % 1) * util;
        matriz.makeTranslation(arco.ox + arco.dirX * s, 0.011, arco.oz + arco.dirZ * s);
        pontos.setMatrixAt(i, matriz);
      }
    }
    pontos.instanceMatrix.needsUpdate = true;

    const balanco = ctx.reduzMovimento || mexeu ? 0 : 0.07 * Math.sin(t * 0.22);
    const a2 = az + balanco;
    camera.position.set(alvo.x + raio * Math.sin(a2) * Math.cos(elev), alvo.y + raio * Math.sin(elev), alvo.z + raio * Math.cos(a2) * Math.cos(elev));
    camera.lookAt(alvo);
    render.render(cenario, camera);

    if (mostraRotulos) pos.forEach((p, n) => naTela(rotulos[n], p.x, 0.01, p.z, 'translate(-50%, 0.6em)'));
    // numa via que corre de norte a sul, o aviso vai ao lado dela; assim ele não cobre o nome do nó de cima
    for (const e of avisos) {
      const i = e.arco, dx = pos[rede.cabeca[i]].x - pos[rede.cauda[i]].x, dz = pos[rede.cabeca[i]].z - pos[rede.cauda[i]].z;
      naTela(e.el, arcos[i].mx, 0.02, arcos[i].mz, Math.abs(dz) > Math.abs(dx) ? 'translate(0.9em, -50%)' : 'translate(-50%, -150%)');
    }
  }
  quadro = requestAnimationFrame(laco);

  return {
    define(util, animar) {
      for (const e of avisos) e.el.remove();
      avisos = [];
      const vistos = new Set<string>();
      arcos.forEach((a, i) => {
        const u = util ? util[i] : 0;
        a.uso = u; a.acima = u >= 1;
        // pontos por unidade de comprimento: poucos na pista livre, colados na pista cheia
        const densidade = !util ? 0 : u >= 1 ? 62 : 5 + 40 * (Math.min(fila(u), 9) / 9);
        a.pontos = util ? Math.max(1, Math.min(PONTOS_MAX, Math.round(densidade * a.comp))) : 0;
        a.vel = u >= 1 ? 0.004 : 0.3 * (1 - u) ** 1.5 + 0.01;
        const [r, g, b] = util ? corUso(u) : NEUTRO;
        a.corAlvo.setRGB(r / 255, g / 255, b / 255, SRGBColorSpace);
        if (!animar) a.cor.copy(a.corAlvo);
      });
      // um aviso por enlace engarrafado (o sentido mais carregado)
      const ordem = arcos.map((_, i) => i).filter(i => arcos[i].acima).sort((x, y) => arcos[y].uso - arcos[x].uso);
      for (const i of ordem) {
        const chave = [rede.cauda[i], rede.cabeca[i]].sort().join('-');
        if (vistos.has(chave)) continue;
        vistos.add(chave);
        const d = document.createElement('span');
        d.className = 'estouro';
        d.textContent = 'Engarrafado';
        camada.appendChild(d);
        avisos.push({ arco: i, el: d });
      }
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
  const proj = projecao(rede);
  const pos = nosNoMapa(rede).map(n => proj(n.lon, n.lat)).map(p => ({ x: 400 + p.x * 330, y: 270 + p.z * 330 }));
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
const ROTULO_MODO: Record<string, string> = { curto: 'Caminho mais curto', pl1: 'Equilibrar o uso', otimo: 'Mínimo atraso' };
const nomeDoNo = (rede: Rede, i: number) => (rede.id === 'germany50' ? rede.nos[i].id : NOMES[rede.nos[i].id] ?? '');

export const cenaRede: FabricaDeCena = (el, ctx): Cena => {
  const raiz = document.createElement('div');
  raiz.className = 'cena cena-rede';
  raiz.innerHTML = `
    <div class="mapa"></div>
    <div class="aviso-palco" aria-live="polite"></div>
    <div class="controles">
      <div class="grupos">
        <div class="botoes" data-grupo="rede" role="group" aria-label="Rede">
          ${Object.values(REDES).map(r => `<button type="button" data-v="${r.id}">${r.nome}</button>`).join('')}
        </div>
        <div class="botoes" data-grupo="carga" role="group" aria-label="Carga">
          ${['0.5', '0.7', '0.9'].map(c => `<button type="button" data-v="${c}">Carga ${c.replace('.', ',')}</button>`).join('')}
        </div>
        <div class="botoes" data-grupo="modo" role="group" aria-label="Roteamento mostrado"></div>
        <div class="botoes" data-grupo="vivo"><button type="button" data-v="rodar">Rodar o Frank-Wolfe</button></div>
      </div>
      <div class="legenda"></div>
    </div>`;
  el.appendChild(raiz);
  const mapa = raiz.querySelector<HTMLElement>('.mapa')!;
  const aviso = raiz.querySelector<HTMLElement>('.aviso-palco')!;
  const grupo = (g: string) => raiz.querySelector<HTMLElement>(`[data-grupo="${g}"]`)!;
  const legenda = raiz.querySelector<HTMLElement>('.legenda')!;
  const botaoVivo = grupo('vivo').querySelector('button')!;
  const em3d = temWebGL();

  let vista: Vista | null = null;
  let idRede = '', carga = '0.5', modo: Modo = 'vazia';
  let fw: FrankWolfe | null = null, quadro = 0, rodando = false;
  const curto = new Map<string, number[]>();

  function trocaRede(id: string) {
    if (id === idRede) return false;
    vista?.destroi();
    mapa.replaceChildren();
    idRede = id;
    vista = em3d ? vista3d(mapa, REDES[idRede], ctx) : vista2d(mapa, REDES[idRede]);
    return true;
  }
  function para() { rodando = false; cancelAnimationFrame(quadro); botaoVivo.textContent = 'Rodar o Frank-Wolfe'; }

  function marca() {
    const marcaGrupo = (g: string, v: string) => grupo(g).querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.v === v)));
    marcaGrupo('rede', idRede); marcaGrupo('carga', carga); marcaGrupo('modo', modo);
  }

  function pintaVivo() {
    const rede = REDES[idRede], otimo = rede.cargas[carga].phiOtimo;
    if (!fw) fw = new FrankWolfe(rede, carga);
    vista!.define(fw.util(), false);
    const erro = fw.phi / otimo - 1;
    const falta = erro < 0.0001 ? 'menos de 0,01%' : erro < 0.01 ? `${num(erro * 100, 2)}%` : `${num(erro * 100, 0)}%`;
    aviso.innerHTML = `<strong class="leitura">Iteração ${fw.k.toLocaleString('pt-BR')}: soma das filas ${num(fw.phi)}</strong>O ótimo calculado na pesquisa é ${num(otimo)}. Falta ${falta}.`;
    legenda.innerHTML = LEGENDA_USO(em3d);
  }

  function roda() {
    if (rodando) { para(); return; }
    const rede = REDES[idRede];
    if (!fw || fw.folga <= 1e-4 * fw.phi || fw.k >= 20000) fw = new FrankWolfe(rede, carga);
    rodando = true;
    botaoVivo.textContent = 'Pausar';
    // O cálculo inteiro leva menos de um segundo nas redes menores. Para dar tempo de ver, o ritmo
    // segue o relógio: começa em poucas iterações por segundo e acelera aos poucos.
    const k0 = fw.k, inicio = performance.now();
    const t0k = Math.log(Math.max(1, k0)) * 0.75; // retoma no ritmo em que estava ao pausar
    const anda = () => {
      if (!rodando || !fw) return;
      const t = (performance.now() - inicio) / 1000;
      const alvo = k0 === 0 ? 8 * t + Math.exp(t / 0.75) - 1 : Math.exp((t0k + t) / 0.75);
      const t0 = performance.now();
      while (fw.k < alvo && performance.now() - t0 < 12 && fw.folga > 1e-4 * fw.phi && fw.k < 20000) fw.passo();
      pintaVivo();
      if (fw.folga <= 1e-4 * fw.phi || fw.k >= 20000) {
        para();
        botaoVivo.textContent = 'Rodar de novo';
        aviso.innerHTML += fw.k >= 20000 ? ' Parou no limite de 20.000 iterações.' : ' Parou: a folga chegou a 0,01%.';
        return;
      }
      quadro = requestAnimationFrame(anda);
    };
    anda();
  }

  function pinta(animar: boolean) {
    const rede = REDES[idRede], dados = rede.cargas[carga];
    marca();
    if (modo === 'vivo') { pintaVivo(); return; }
    let util: number[] | null = null;
    if (modo === 'curto') {
      const chave = `${idRede}/${carga}`;
      if (!curto.has(chave)) curto.set(chave, utilCaminhoMaisCurto(rede, carga));
      util = curto.get(chave)!;
    } else if (modo === 'pl1') util = dados.utilPl1;
    else if (modo === 'otimo') util = dados.utilOtimo;
    vista!.define(util, animar);

    legenda.innerHTML = util ? LEGENDA_USO(em3d) : `<span>Largura da via: capacidade do enlace</span>`;
    if (!util) {
      aviso.innerHTML = `<strong>${rede.nome}</strong>${rede.nos.length} nós ligados por ${rede.cap.length / 2} enlaces de mão dupla`;
      return;
    }
    const pior = util.indexOf(Math.max(...util));
    const maior = util[pior];
    if (maior >= 1) {
      const de = nomeDoNo(rede, rede.cauda[pior]), ate = nomeDoNo(rede, rede.cabeca[pior]);
      const qual = de && ate ? `A via ${de}–${ate}` : "A via mais carregada";
      const quantas = new Set(util.flatMap((u, a) => (u >= 1 ? [[rede.cauda[a], rede.cabeca[a]].sort().join('-')] : []))).size;
      aviso.innerHTML = `<strong class="perigo">Engarrafou${quantas > 1 ? ` em ${quantas} vias` : ''}</strong>${qual} recebe ${num(maior, 1)} vezes mais tráfego do que suporta. A fila ali cresce sem parar.`;
      return;
    }
    const soma = somaDasFilas(util), excesso = soma / dados.phiOtimo - 1;
    const comparacao = modo === 'otimo' ? ' É o mínimo possível.' : ` São ${num(excesso * 100, 0)}% acima do mínimo possível.`;
    const titulo = modo === 'pl1' ? 'Uso equilibrado' : 'Tudo fluindo';
    aviso.innerHTML = `<strong class="fluindo">${titulo}</strong>Nenhuma via passa de ${pct(maior)} da capacidade. Soma das filas: ${num(soma)} pacotes.${comparacao}`;
  }

  raiz.querySelector('.grupos')!.addEventListener('click', e => {
    const b = (e.target as HTMLElement).closest('button');
    if (!b) return;
    const g = (b.parentElement as HTMLElement).dataset.grupo!, v = b.dataset.v!;
    if (g === 'vivo') { roda(); return; }
    para(); fw = null;
    let animar = !ctx.reduzMovimento;
    if (g === 'rede') { if (trocaRede(v)) animar = false; }
    else if (g === 'carga') carga = v;
    else modo = v as Modo;
    pinta(animar);
  });

  return {
    atualiza(estado: Estado, animar) {
      para(); fw = null;
      carga = estado.carga ?? '0.5';
      modo = estado.modo ?? 'vazia';
      if (trocaRede(estado.rede ?? 'abilene')) animar = false;
      const modos = estado.modos ?? (estado.alternar ? ['curto', 'otimo'] : []);
      grupo('modo').innerHTML = modos.map(m => `<button type="button" data-v="${m}">${ROTULO_MODO[m]}</button>`).join('');
      grupo('modo').hidden = !modos.length;
      grupo('rede').hidden = !estado.escolher;
      grupo('carga').hidden = estado.escolher !== true;
      grupo('vivo').hidden = modo !== 'vivo';
      pinta(animar);
    },
    destroi() { para(); vista?.destroi(); },
  };
};
