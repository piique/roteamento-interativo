// Frank-Wolfe (desvio de fluxo) nas redes reais, rodando no navegador.
// É uma versão em TypeScript de codigo/frank_wolfe.py, da pesquisa de Almeida e Valverde (2026):
// comprimentos = derivadas, caminhos mínimos por destino (tudo-ou-nada), busca linear exata
// e folga de dualidade. Os testes comparam o resultado com os ótimos publicados na pesquisa.
//
// Diferença para a pesquisa: lá o ponto de partida é a solução do modelo linear (PL1), obtida
// com o Simplex. Aqui não há Simplex no navegador, então o ponto de partida vem do próprio
// desvio de fluxo aplicado a uma rede com capacidades ampliadas, que vão sendo reduzidas até
// as verdadeiras (a ideia da fase inicial de Fratta, Gerla e Kleinrock, 1973).
import type { Rede } from './rede';

export interface EstadoFW { k: number; phi: number; folga: number; util: number[] }

export class FrankWolfe {
  readonly m: number;
  readonly n: number;
  readonly destinos: number[];
  private readonly entram: number[][];
  private readonly demanda: Float64Array[]; // por destino: quanto cada nó envia a ele
  private X: Float64Array[];                // fluxo por destino e por arco
  private Y: Float64Array[];
  f: Float64Array;
  k = 0;
  phi = Infinity;
  folga = Infinity;
  /** Iterações gastas para achar o ponto de partida viável. */
  iteracoesIniciais = 0;

  constructor(readonly rede: Rede, carga: string) {
    const n = (this.n = rede.nos.length), m = (this.m = rede.cap.length);
    const fator = rede.cargas[carga].fatorDemanda;
    this.destinos = [...new Set(rede.demandas.map(d => d[1]))].sort((a, b) => a - b);
    const indice = new Map(this.destinos.map((t, i) => [t, i]));
    this.demanda = this.destinos.map(() => new Float64Array(n));
    for (const [s, t, v] of rede.demandas) this.demanda[indice.get(t)!][s] += v * fator;
    this.entram = Array.from({ length: n }, () => []);
    for (let a = 0; a < m; a++) this.entram[rede.cabeca[a]].push(a);
    this.X = this.destinos.map(() => new Float64Array(m));
    this.Y = this.destinos.map(() => new Float64Array(m));
    this.f = new Float64Array(m);
    this.inicia();
  }

  /** Roteamento tudo-ou-nada: cada demanda inteira pelo caminho mínimo com os comprimentos dados. Preenche Y e devolve o fluxo total. */
  private tudoOuNada(comp: Float64Array): Float64Array {
    const { n, m, rede } = this;
    const y = new Float64Array(m);
    const dist = new Float64Array(n), prox = new Int32Array(n), feito = new Uint8Array(n), ordem = new Int32Array(n);
    const carga = new Float64Array(n);
    this.destinos.forEach((t, i) => {
      // Dijkstra a partir do destino, no grafo invertido (versão densa: as redes têm no máximo 50 nós)
      dist.fill(Infinity); prox.fill(-1); feito.fill(0);
      dist[t] = 0;
      let q = 0;
      for (;;) {
        let v = -1, melhor = Infinity;
        for (let u = 0; u < n; u++) if (!feito[u] && dist[u] < melhor) { melhor = dist[u]; v = u; }
        if (v < 0) break;
        feito[v] = 1; ordem[q++] = v;
        for (const a of this.entram[v]) {
          const u = rede.cauda[a], d = melhor + comp[a];
          if (d < dist[u]) { dist[u] = d; prox[u] = a; }
        }
      }
      // do nó mais distante para o mais próximo: cada um repassa ao seguinte tudo o que recebeu
      const Yt = this.Y[i];
      Yt.fill(0);
      carga.set(this.demanda[i]);
      for (let j = q - 1; j > 0; j--) {
        const u = ordem[j], a = prox[u];
        if (carga[u] === 0) continue;
        Yt[a] = carga[u]; y[a] += carga[u];
        carga[rede.cabeca[a]] += carga[u];
      }
    });
    return y;
  }

  /** Uma iteração com as capacidades dadas. Devolve o custo e a folga no ponto de onde ela partiu. */
  private itera(cap: ArrayLike<number>): { phi: number; folga: number } {
    const { m, f } = this;
    const g = new Float64Array(m);
    let phi = 0;
    for (let a = 0; a < m; a++) { const r = cap[a] - f[a]; phi += f[a] / r; g[a] = cap[a] / (r * r); }
    const y = this.tudoOuNada(g);
    let folga = 0;
    const d = new Float64Array(m);
    for (let a = 0; a < m; a++) { d[a] = y[a] - f[a]; folga -= g[a] * d[a]; }
    const passo = buscaLinear(f, d, cap);
    if (passo > 0) {
      for (let i = 0; i < this.X.length; i++) { const X = this.X[i], Y = this.Y[i]; for (let a = 0; a < m; a++) X[a] += passo * (Y[a] - X[a]); }
      for (let a = 0; a < m; a++) f[a] += passo * d[a];
    }
    return { phi, folga };
  }

  private utilMax(): number {
    let u = 0;
    for (let a = 0; a < this.m; a++) u = Math.max(u, this.f[a] / this.rede.cap[a]);
    return u;
  }

  /** Ponto de partida: caminho com menos saltos e, se ele não couber na rede, desvio de fluxo com capacidades ampliadas. */
  private inicia() {
    const { m, rede } = this;
    this.f = this.tudoOuNada(new Float64Array(m).fill(1));
    this.X = this.Y.map(Y => Y.slice());
    const ampliada = new Float64Array(m);
    while (this.utilMax() >= 0.97 && this.iteracoesIniciais < 5000) {
      const s = this.utilMax() * 1.05;
      for (let a = 0; a < m; a++) ampliada[a] = rede.cap[a] * s;
      this.itera(ampliada);
      this.iteracoesIniciais++;
    }
    if (this.utilMax() >= 1) throw new Error('não foi possível achar um ponto de partida viável');
    this.mede();
  }

  private mede() {
    const { m, f, rede } = this;
    const g = new Float64Array(m);
    let phi = 0;
    for (let a = 0; a < m; a++) { const r = rede.cap[a] - f[a]; phi += f[a] / r; g[a] = rede.cap[a] / (r * r); }
    const y = this.tudoOuNada(g);
    let folga = 0;
    for (let a = 0; a < m; a++) folga += g[a] * (f[a] - y[a]);
    this.phi = phi; this.folga = folga;
  }

  /** Faz uma iteração do Frank-Wolfe na rede verdadeira e atualiza phi e folga para o novo ponto. */
  passo() {
    this.itera(this.rede.cap);
    this.k++;
    this.mede();
  }

  util(): number[] { return Array.from(this.f, (x, a) => x / this.rede.cap[a]); }

  /** Maior violação da conservação de fluxo (deve ser zero a menos de arredondamento). */
  residuo(): number {
    const { n, m, rede } = this;
    let pior = 0;
    this.destinos.forEach((t, i) => {
      const saldo = new Float64Array(n);
      for (let a = 0; a < m; a++) { saldo[rede.cauda[a]] += this.X[i][a]; saldo[rede.cabeca[a]] -= this.X[i][a]; }
      for (let v = 0; v < n; v++) if (v !== t) pior = Math.max(pior, Math.abs(saldo[v] - this.demanda[i][v]));
    });
    return pior;
  }
}

/** Minimiza Φ(f + λ d) em [0, min(1, λ da capacidade)): raiz da derivada, por Newton com salvaguarda de bisseção. */
export function buscaLinear(f: ArrayLike<number>, d: ArrayLike<number>, c: ArrayLike<number>): number {
  const m = f.length;
  let lCap = Infinity;
  for (let a = 0; a < m; a++) if (d[a] > 0) lCap = Math.min(lCap, (c[a] - f[a]) / d[a]);
  const derivadas = (l: number): [number, number] => {
    let h1 = 0, h2 = 0;
    for (let a = 0; a < m; a++) { const r = c[a] - f[a] - l * d[a]; h1 += (c[a] * d[a]) / (r * r); h2 += (2 * c[a] * d[a] * d[a]) / (r * r * r); }
    return [h1, h2];
  };
  const h0 = derivadas(0)[0];
  if (h0 >= 0) return 0;
  let lo = 0, hi = lCap;
  if (lCap > 1) { if (derivadas(1)[0] <= 0) return 1; hi = 1; }
  let l = (lo + hi) / 2;
  for (let i = 0; i < 100; i++) {
    const [h1, h2] = derivadas(l);
    if (Math.abs(h1) <= 1e-12 * Math.abs(h0)) break;
    if (h1 > 0) hi = l; else lo = l;
    if (hi - lo <= 1e-15 * Math.max(1, hi)) break;
    const novo = h2 > 0 ? l - h1 / h2 : NaN;
    l = Number.isFinite(novo) && novo > lo && novo < hi ? novo : (lo + hi) / 2;
  }
  return l;
}
