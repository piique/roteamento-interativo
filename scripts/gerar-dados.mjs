// Lê as instâncias da SNDlib (dados/sndlib) e os resultados da pesquisa (dados/pesquisa)
// e grava src/dados/redes.json, o arquivo enxuto que o site carrega.
// As convenções de leitura são as de codigo/rede.py do repositório da pesquisa:
// cada enlace vira dois arcos com a capacidade total; a capacidade é a pré-instalada,
// quando positiva, ou a do primeiro módulo; tudo é dividido pela maior capacidade.
import { readFileSync, writeFileSync } from 'node:fs';

const raiz = new URL('..', import.meta.url).pathname;
const REDES = [
  { id: 'abilene', nome: 'Abilene', descricao: 'backbone acadêmico dos Estados Unidos' },
  { id: 'geant', nome: 'GÉANT', descricao: 'backbone acadêmico europeu' },
  { id: 'germany50', nome: 'Germany50', descricao: 'rede nacional alemã' },
];

function lerSndlib(texto) {
  let secao = null;
  const nos = [], enlaces = [], demandas = [];
  for (const linha of texto.split('\n')) {
    const s = linha.trim();
    if (!s || s.startsWith('#') || s.startsWith('?')) continue;
    const sec = s.match(/^(NODES|LINKS|DEMANDS|ADMISSIBLE_PATHS|META)\s*\(\s*$/);
    if (sec) { secao = sec[1]; continue; }
    if (s === ')') { secao = null; continue; }
    if (secao === 'NODES') {
      const g = s.match(/^(\S+)\s*\(\s*(\S+)\s+(\S+)\s*\)/);
      nos.push({ id: g[1], lon: +g[2], lat: +g[3] });
    } else if (secao === 'LINKS') {
      const g = s.match(/^(\S+)\s*\(\s*(\S+)\s+(\S+)\s*\)\s*(\S+)\s+(\S+)\s+(\S+)\s+(\S+)\s*\(([^)]*)\)/);
      const pre = +g[4];
      const modulos = g[8].trim().split(/\s+/).map(Number);
      enlaces.push({ a: g[2], b: g[3], cap: pre > 0 ? pre : modulos[0] });
    } else if (secao === 'DEMANDS') {
      const g = s.match(/^(\S+)\s*\(\s*(\S+)\s+(\S+)\s*\)\s*(\S+)\s+(\S+)/);
      demandas.push({ s: g[2], t: g[3], v: +g[5] });
    }
  }
  return { nos, enlaces, demandas };
}

const arred = (x, casas = 6) => +x.toFixed(casas);
const saida = {};
for (const r of REDES) {
  const bruto = lerSndlib(readFileSync(`${raiz}dados/sndlib/${r.id}.txt`, 'utf8'));
  const res = JSON.parse(readFileSync(`${raiz}dados/pesquisa/${r.id}.json`, 'utf8'));
  const idx = new Map(bruto.nos.map((n, i) => [n.id, i]));
  const escala = Math.max(...bruto.enlaces.map(e => e.cap));
  const cauda = [], cabeca = [], cap = [];
  for (const e of bruto.enlaces) {
    for (const [u, v] of [[idx.get(e.a), idx.get(e.b)], [idx.get(e.b), idx.get(e.a)]]) {
      cauda.push(u); cabeca.push(v); cap.push(arred(e.cap / escala));
    }
  }
  const mapa = new Map();
  for (const d of bruto.demandas) {
    const s = idx.get(d.s), t = idx.get(d.t);
    if (s === t) continue;
    const k = `${s},${t}`;
    mapa.set(k, (mapa.get(k) ?? 0) + d.v / escala);
  }
  const demandas = [...mapa].map(([k, v]) => [...k.split(',').map(Number), v]);
  if (cap.length !== res.arcos || bruto.nos.length !== res.nos) throw new Error(`tamanho diferente em ${r.id}`);
  const cargas = {};
  for (const [rho, c] of Object.entries(res.cargas)) {
    cargas[rho] = {
      fatorDemanda: c.fator_demanda,
      phiOtimo: c.referencia.objetivo,
      utilOtimo: c.referencia.utilizacao.map(u => arred(u)),
      phiPl1: c.phi_da_solucao_pl1,
      utilPl1: c.utilizacao_pl1.map(u => arred(u)),
    };
  }
  saida[r.id] = {
    ...r, escala, alfa0: res.pl1.alfa_dados_originais,
    nos: bruto.nos.map(n => ({ id: n.id, lon: n.lon, lat: n.lat })),
    cauda, cabeca, cap, demandas, cargas,
  };
  console.log(r.id, bruto.nos.length, 'nós', cap.length, 'arcos', demandas.length, 'pares');
}
writeFileSync(`${raiz}src/dados/redes.json`, JSON.stringify(saida));

// Históricos de convergência (Abilene, carga 0,7): erro relativo (Φ − Φ*) / Φ* por iteração.
// O do Frank-Wolfe tem 18 mil linhas; ficam cerca de 160 pontos, espaçados em escala logarítmica.
{
  const ref = JSON.parse(readFileSync(`${raiz}dados/pesquisa/abilene.json`, 'utf8')).cargas['0.7'].referencia.objetivo;
  const ler = nome => readFileSync(`${raiz}dados/pesquisa/historicos/abilene_rho0.7_${nome}.csv`, 'utf8').trim().split('\n').slice(1)
    .map(l => l.split(',')).map(c => [+c[0], (+c[2] - ref) / ref]);
  const fw = ler('fw'), sumt = ler('sumt');
  const escolhidos = new Set([fw.length - 1]);
  for (let i = 0; i <= 160; i++) escolhidos.add(Math.round(Math.pow(fw.length - 1, i / 160)));
  const curto = [...escolhidos].sort((a, b) => a - b).map(i => fw[i]).filter(p => p[0] >= 1);
  const fmt = p => [p[0], +p[1].toExponential(3)];
  writeFileSync(`${raiz}src/dados/convergencia.json`, JSON.stringify({ rede: 'Abilene', carga: 0.7, fw: curto.map(fmt), sumt: sumt.filter(p => p[0] >= 1).map(fmt) }));
  console.log('convergência:', curto.length, 'pontos FW,', sumt.length - 1, 'pontos SUMT; último erro FW', fw.at(-1)[1].toExponential(2), 'SUMT', sumt.at(-1)[1].toExponential(2));
}
