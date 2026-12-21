// Capítulos 7 a 9: Frank-Wolfe, SUMT e Simplex.
import type { Tela } from '../motor';
import { REDES } from '../lib/rede';
import { equilibrado } from '../lib/toyalg';
import { num } from '../lib/fmt';

const PESQUISA = '<a href="https://github.com/piique/roteamento-minimo-atraso" target="_blank" rel="noopener">Almeida e Valverde (2026)</a>';
const doi = (d: string, texto: string) => `<a href="https://doi.org/${d}" target="_blank" rel="noopener">${texto}</a>`;
const frac = (a: string, b: string) => `<span class="frac"><span>${a}</span><span>${b}</span></span>`;
const TOY = 'Rede pequena e contas deste site.';
const EQ = equilibrado();

// Excesso de atraso da solução de mínima utilização máxima, nas nove instâncias (Tabela 7 da pesquisa).
const barras = Object.values(REDES).flatMap(r => ['0.5', '0.7', '0.9'].map(rho => {
  const c = r.cargas[rho];
  return { nome: r.nome, rho: rho.replace('.', ','), excesso: c.phiPl1 / c.phiOtimo - 1 };
}));
const htmlBarras = `
  <div class="barras">
    ${barras.map(b => `<div class="linha"><span class="quem">${b.nome}, carga ${b.rho}</span><span class="trilho"><i style="width:${(b.excesso / 3.7) * 100}%"></i></span><span class="valor">+${num(b.excesso * 100, 0)}%</span></div>`).join('')}
  </div>
  <p class="classe">Soma das filas da solução que só equilibra o uso, em relação ao ótimo.</p>`;

const htmlResumo = `
  <table class="resumo">
    <thead><tr><th></th><th>Frank-Wolfe</th><th>SUMT</th><th>Simplex</th></tr></thead>
    <tbody>
      <tr><th>Resolve</th><td>o modelo não linear</td><td>o modelo não linear</td><td>a versão em retas (8 tangentes)</td></tr>
      <tr><th>Ideia</th><td>mirar no caminho mínimo e andar um pouco</td><td>barreira nas bordas e método de Newton</td><td>andar pelos vértices da região viável</td></tr>
      <tr><th>Cada iteração</th><td>caminhos mínimos: barata</td><td>um sistema linear: cara</td><td>uma troca de base</td></tr>
      <tr><th>Iterações</th><td>782 a 20.000</td><td>42 a 76</td><td>311 a 85.049</td></tr>
      <tr><th>Tempo</th><td>0,75 a 9,4 s</td><td>0,03 a 0,45 s</td><td>0,04 a 49,6 s</td></tr>
      <tr><th>Resultado</th><td>erro de 6×10⁻⁵ a 6×10⁻⁴</td><td>erro abaixo de 10⁻⁸</td><td>1,3% a 6,0% acima do ótimo</td></tr>
    </tbody>
  </table>
  <p class="classe">Nove instâncias: Abilene, GÉANT e Germany50, com cargas 0,5, 0,7 e 0,9.</p>`;

export const parte3: Tela[] = [
  // ------------------------------------------------------------ 7. Frank-Wolfe
  {
    cap: 'Frank-Wolfe',
    titulo: 'Descer usando só caminhos mínimos',
    cena: 'superficie', estado: { relevo: true, otimo: true, fw: { k: 0 } },
    texto: `
      <p>O método que Fratta, Gerla e Kleinrock propuseram em 1973, o desvio de fluxo, é o algoritmo de <strong>Frank-Wolfe</strong> aplicado ao roteamento.</p>
      <p>Ele precisa de um ponto de partida viável. Aqui começamos no pior canto: tudo pela rota direta, com soma das filas igual a 4.</p>
      <p>Cada iteração tem três passos. As próximas telas mostram um de cada vez.</p>`,
    fonte: `${PESQUISA}, Seção 4.1; ${doi('10.1002/nav.3800030109', 'Frank e Wolfe (1956)')}; ${doi('10.1002/net.3230030202', 'Fratta, Gerla e Kleinrock (1973)')}. ${TOY}`,
  },
  {
    cap: 'Frank-Wolfe',
    titulo: 'Passo 1: medir o custo marginal',
    cena: 'superficie', estado: { relevo: true, otimo: true, fw: { k: 0, fase: 'custos' } },
    texto: `
      <p>No ponto atual, calcula-se o custo marginal de cada enlace, <span class="mat">${frac('c', '(c − f)²')}</span>. É a mesma conta do exemplo dos dois enlaces.</p>
      <p>Esses valores passam a ser o <strong>comprimento</strong> de cada enlace. Um enlace congestionado fica "longo"; um enlace folgado fica "curto".</p>
      <p>Com tudo na rota direta, ela está cara (5,00). As outras duas estão vazias e baratas.</p>`,
    fonte: `${PESQUISA}, Seção 4.1. ${TOY}`,
  },
  {
    cap: 'Frank-Wolfe',
    titulo: 'Passo 2: achar o caminho mínimo',
    cena: 'superficie', estado: { relevo: true, otimo: true, fw: { k: 0, fase: 'alvo' } },
    texto: `
      <p>Com esses comprimentos, o caminho mínimo de A até B é a rota por C.</p>
      <p>O método imagina mandar <strong>tudo</strong> por esse caminho. No triângulo, isso é um canto, e ele vira o alvo.</p>
      <p>Em uma rede real, este passo é um cálculo de caminhos mínimos (algoritmo de Dijkstra) para cada destino. É um problema linear, e por isso a iteração é barata.</p>`,
    fonte: `${PESQUISA}, Seção 4.1. ${TOY}`,
  },
  {
    cap: 'Frank-Wolfe',
    titulo: 'Passo 3: andar até o melhor ponto do caminho',
    cena: 'superficie', estado: { relevo: true, otimo: true, fw: { k: 1 } },
    texto: `
      <p>O método não vai até o canto. Ele procura, no segmento entre o ponto atual e o alvo, o ponto de menor custo. É a <strong>busca linear</strong>.</p>
      <p>Aqui o melhor ponto fica com 1,77 pela rota direta e 2,23 por C. A soma das filas caiu de 4 para 1,32 em uma iteração.</p>
      <p>Todo ponto visitado respeita as restrições: o método nunca sai do triângulo.</p>`,
    fonte: `${PESQUISA}, Seção 4.1. ${TOY}`,
  },
  {
    cap: 'Frank-Wolfe',
    titulo: 'Repetir até a folga ficar pequena',
    cena: 'superficie', estado: { relevo: true, otimo: true, fw: { k: 2 }, passos: true },
    texto: `
      <p>No novo ponto, os custos marginais mudaram e a rota mais barata passou a ser a que vai por D. Novo alvo, nova busca linear.</p>
      <p>Avance com <strong>Próximo passo</strong>. O caminho faz um zigue-zague, porque o método só sabe apontar para cantos.</p>
      <p>A cada iteração ele também calcula uma <strong>folga</strong>: um limite para o quanto ainda falta até o ótimo. Ela serve de critério de parada e de certificado da resposta.</p>`,
    fonte: `Folga de dualidade: ${PESQUISA}, Seção 3.3, equação (7). ${TOY}`,
  },
  {
    cap: 'Frank-Wolfe',
    titulo: 'Na rede real, o zigue-zague custa caro',
    cena: 'convergencia', estado: { series: 'fw' },
    texto: `
      <p>Na rede pequena, três ou quatro iterações bastam. Na Abilene, com carga 0,7, foram <strong>18.188</strong> até a folga chegar a 0,01%.</p>
      <p>O erro cai na proporção de <span class="mat">1/k</span>, em que <span class="mat">k</span> é o número de iterações. No gráfico, isso é a reta descendo. Cada casa decimal a mais pede cerca de dez vezes mais iterações.</p>
      <p>A lentidão vem do zigue-zague entre vértices, e piora com a carga: perto da capacidade, a curva da fila fica muito mais fechada.</p>
      <p>Em compensação, cada iteração é barata: 0,33 milissegundo na Abilene.</p>`,
    fonte: `Dados e medições: ${PESQUISA}, Seção 6.1, Tabelas 2 e 3 e Figura 1. Gráfico redesenhado a partir dos históricos publicados pelos autores.`,
  },

  // ------------------------------------------------------------ 8. SUMT
  {
    cap: 'SUMT',
    titulo: 'Outra ideia: uma barreira nas bordas',
    cena: 'superficie', estado: { relevo: true, otimo: true, sumt: { k: -1 } },
    texto: `
      <p>O SUMT, de Fiacco e McCormick (1964), resolve o mesmo problema de outro jeito. O nome vem do inglês: técnica de minimização irrestrita sequencial.</p>
      <p>Em vez de tratar a restrição "nenhum fluxo negativo" como restrição, ele a coloca dentro do objetivo, como uma <strong>barreira</strong>:</p>
      <p><span class="mat">B = Φ − μ <span class="reto">Σ ln</span> x</span></p>
      <p>Quando um fluxo <span class="mat">x</span> chega perto de zero, <span class="mat">−ln x</span> dispara. O parâmetro <span class="mat">μ</span> controla o peso da barreira.</p>
      <p class="nota">O artigo de 1964 usa outra barreira, a inversa. A pesquisa adota a logarítmica, que segue o mesmo esquema.</p>`,
    fonte: `${PESQUISA}, Seção 4.2, equação (11); ${doi('10.1287/mnsc.10.2.360', 'Fiacco e McCormick (1964)')}. ${TOY}`,
  },
  {
    cap: 'SUMT',
    titulo: 'A barreira muda o relevo',
    cena: 'superficie', estado: { relevo: true, otimo: true, sumt: { k: 0 } },
    texto: `
      <p>Com <span class="mat">μ</span> grande, as bordas do triângulo viram paredes e o fundo do vale fica longe delas.</p>
      <p>O SUMT procura o fundo desse relevo modificado com o <strong>método de Newton</strong>, que usa também a curvatura (a segunda derivada) e por isso dá passos longos e certeiros.</p>
      <p>O preço: cada passo de Newton exige resolver um sistema linear.</p>`,
    fonte: `${PESQUISA}, Seção 4.2. ${TOY}`,
  },
  {
    cap: 'SUMT',
    titulo: 'Diminuir a barreira e repetir',
    cena: 'superficie', estado: { relevo: true, otimo: true, sumt: { k: 1 }, passos: true },
    texto: `
      <p>Achado o fundo, divide-se <span class="mat">μ</span> por 10 e resolve-se de novo, partindo de onde o anterior parou. As paredes recuam e o fundo se aproxima do ótimo verdadeiro.</p>
      <p>Avance com <strong>Próximo passo</strong> e acompanhe a garantia: a distância até o ótimo é no máximo <span class="mat">μ</span> vezes o número de variáveis. A cada subproblema ela cai dez vezes.</p>
      <p>Nesta rede pequena o ótimo usa as três rotas. Em redes reais, muitos fluxos são zero no ótimo, e é a barreira que impede o método de atravessar a borda.</p>`,
    fonte: `Cota do erro: ${PESQUISA}, Seção 4.2, equação (12). ${TOY}`,
  },
  {
    cap: 'SUMT',
    titulo: 'Poucos passos, cada um mais caro',
    cena: 'convergencia', estado: { series: 'ambos' },
    texto: `
      <p>Na mesma instância da Abilene, o SUMT chegou a um erro cerca de 50 mil vezes menor em <strong>73 iterações</strong>, contra 18.188 do Frank-Wolfe.</p>
      <p>Cada iteração dele custa mais, e a diferença cresce com a rede: na Germany50, cerca de 9,5 ms contra 1 ms.</p>
      <p>No total, o SUMT foi o mais rápido e o mais preciso nas nove instâncias da pesquisa: de 0,03 a 0,45 segundo.</p>
      <p class="nota">Ele tem seu ponto fraco: com <span class="mat">μ</span> muito pequeno, as contas perdem precisão numérica, e a implementação precisa de cuidados extras.</p>`,
    fonte: `${PESQUISA}, Seções 6.1 e 6.4, Tabelas 2 e 9 e Figura 1. Gráfico redesenhado a partir dos históricos publicados pelos autores.`,
  },

  // ------------------------------------------------------------ 9. Simplex
  {
    cap: 'Simplex',
    titulo: 'E o Simplex?',
    cena: 'superficie', estado: { relevo: true, otimo: true, x: EQ.x },
    texto: `
      <p>O Simplex resolve problemas <strong>lineares</strong>, e o nosso objetivo não é linear. Para usá-lo, é preciso trocar o modelo por um parecido que seja linear.</p>
      <p>O modelo linear mais usado em engenharia de tráfego minimiza o uso do enlace mais carregado, ou seja, procura <strong>equilibrar o uso</strong>.</p>
      <p>Na rede pequena, isso dá 1,05 pela rota direta, 1,68 por C e 1,26 por D: todos os enlaces com 21% de uso. É o ponto azul.</p>
      <p>A soma das filas ali é 1,33, contra 1,27 do ótimo. Perto, mas não igual.</p>`,
    fonte: `Modelo de mínima utilização máxima: ${PESQUISA}, Seção 3.4. ${TOY}`,
  },
  {
    cap: 'Simplex',
    titulo: 'Nas redes reais, só equilibrar o uso sai caro',
    cena: 'quadro', estado: { html: htmlBarras },
    texto: `
      <p>Na pesquisa, a solução que só equilibra o uso foi avaliada pela soma das filas, nas três redes reais e em três níveis de carga.</p>
      <p>Ela ficou de <strong>64% a 360% acima do ótimo</strong>. A diferença cresce com a carga e com o tamanho da rede.</p>
      <p>O motivo: esse modelo só enxerga o enlace mais carregado. Ele deixa muitos outros no mesmo teto, e todos pagam fila alta. Na Abilene com carga 0,9, 12 dos 30 sentidos de enlace ficam com 90% de uso.</p>`,
    fonte: `${PESQUISA}, Seção 6.3, Tabela 7 e Figura 2.`,
  },
  {
    cap: 'Simplex',
    titulo: 'Uma troca melhor: aproximar a curva por retas',
    cena: 'tangentes', estado: { K: 4 },
    texto: `
      <p>A curva da fila é convexa, então fica sempre acima de qualquer reta tangente a ela.</p>
      <p>Escolhidas algumas tangentes, o custo de cada enlace passa a ser "o maior valor entre elas". Isso se escreve só com restrições lineares, e o modelo vira um problema que o Simplex resolve.</p>
      <p>Com 4 tangentes, a aproximação ainda é grosseira: a área amarela é o que o modelo linear deixa de enxergar.</p>`,
    fonte: `Aproximação por tangentes: ${PESQUISA}, Seção 3.5 e Apêndice B.`,
  },
  {
    cap: 'Simplex',
    titulo: 'Mais tangentes, menos erro',
    cena: 'tangentes', estado: { K: 8 },
    texto: `
      <p>Troque o número de tangentes nos botões. As retas se acumulam perto da capacidade, onde a curva dobra mais.</p>
      <p>Na pesquisa, com 8 tangentes, a solução do modelo linear ficou de 1,3% a 6,0% acima do ótimo. Com 32, de 0,05% a 0,32%.</p>
      <p>O valor do modelo linear é sempre menor ou igual ao ótimo verdadeiro. Ele serve como um <strong>limite inferior</strong>: uma garantia de que ninguém faz melhor do que aquilo.</p>
      <p>O preço é o tamanho: cada tangente acrescenta uma restrição por enlace.</p>`,
    fonte: `${PESQUISA}, Seções 3.5 e 6.3, Proposição 2, Tabela 7 e Tabela 11 (Apêndice B).`,
  },
  {
    cap: 'Simplex',
    titulo: 'Três métodos, um problema',
    cena: 'quadro', estado: { html: htmlResumo },
    texto: `
      <p>O Simplex implementado na pesquisa chegou aos mesmos ótimos dos solvers profissionais, mas foi de 6 a 60 vezes mais lento que o HiGHS e só resolveu a rede maior com um recurso numérico (uma pequena perturbação nos dados) para não ficar preso em um mesmo vértice.</p>
      <p>Os três métodos respondem à mesma pergunta por caminhos diferentes. Os dois primeiros resolvem o problema verdadeiro, sem heurística. O terceiro resolve uma aproximação e, em troca, pode usar qualquer solver linear.</p>`,
    fonte: `${PESQUISA}, Seções 6.1 a 6.3, Tabelas 2, 4 e 7.`,
  },
];
