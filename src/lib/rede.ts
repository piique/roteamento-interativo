// Estruturas da rede e o roteamento "tudo pelo caminho mais curto".
// Mesmas convenções do código da pesquisa (codigo/rede.py): arcos direcionados,
// capacidades e demandas divididas pela maior capacidade da rede.
import bruto from '../dados/redes.json';

export interface Carga {
  fatorDemanda: number;
  phiOtimo: number;
  utilOtimo: number[];
  phiPl1: number;
  utilPl1: number[];
}
export interface Rede {
  id: string;
  nome: string;
  descricao: string;
  escala: number;
  alfa0: number;
  nos: { id: string; lon: number; lat: number }[];
  cauda: number[];
  cabeca: number[];
  cap: number[];
  demandas: [number, number, number][]; // origem, destino, valor
  cargas: Record<string, Carga>;
}

export const REDES = bruto as unknown as Record<string, Rede>;

/** Número médio de pacotes em um enlace com utilização u (fila M/M/1): u / (1 − u). */
export function fila(u: number): number {
  return u >= 1 ? Infinity : u / (1 - u);
}

/** Soma das filas de todos os arcos; infinita se algum arco está na capacidade ou acima. */
export function somaDasFilas(util: number[]): number {
  let s = 0;
  for (const u of util) s += fila(u);
  return s;
}

/**
 * Manda cada demanda inteira pelo caminho com menos saltos e devolve a utilização de cada arco.
 * Não respeita a capacidade: é o que acontece quando ninguém olha o congestionamento.
 */
export function utilCaminhoMaisCurto(rede: Rede, carga: string): number[] {
  const n = rede.nos.length, m = rede.cap.length;
  const fator = rede.cargas[carga].fatorDemanda;
  const entram: number[][] = Array.from({ length: n }, () => []);
  for (let a = 0; a < m; a++) entram[rede.cabeca[a]].push(a);
  const f = new Array<number>(m).fill(0);
  const destinos = [...new Set(rede.demandas.map(d => d[1]))];
  for (const t of destinos) {
    // busca em largura a partir do destino, no grafo invertido
    const dist = new Array<number>(n).fill(Infinity);
    const proximo = new Array<number>(n).fill(-1);
    dist[t] = 0;
    const filaNos = [t];
    for (let i = 0; i < filaNos.length; i++) {
      const v = filaNos[i];
      for (const a of entram[v]) {
        const u = rede.cauda[a];
        if (dist[u] === Infinity) { dist[u] = dist[v] + 1; proximo[u] = a; filaNos.push(u); }
      }
    }
    for (const [s, destino, valor] of rede.demandas) {
      if (destino !== t) continue;
      for (let u = s; u !== t;) { const a = proximo[u]; f[a] += valor * fator; u = rede.cabeca[a]; }
    }
  }
  return f.map((x, a) => x / rede.cap[a]);
}
