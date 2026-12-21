// Capítulos 11 e 12: o tema hoje (três artigos recentes), fecho, referências e créditos.
// Os resumos dos artigos foram escritos a partir dos abstracts publicados; os diagramas são
// desenhos próprios da ideia geral, e não reproduções de figuras dos artigos.
import type { Tela } from '../motor';

const PESQUISA_URL = 'https://github.com/piique/roteamento-minimo-atraso';
const PESQUISA = `<a href="${PESQUISA_URL}" target="_blank" rel="noopener">Almeida e Valverde (2026)</a>`;
const doi = (d: string, texto = `doi.org/${d}`) => `<a href="https://doi.org/${d}" target="_blank" rel="noopener">${texto}</a>`;
const FU = '10.1109/INFOCOM53939.2023.10229039', XU = '10.1145/3603269.3604857', LIU = '10.1145/3709372';

const fluxo = (titulo: string, passos: [string, string][], rodape = '') => `
  <div class="fluxo" role="img" aria-label="${titulo}: ${passos.map(p => p[0]).join(', depois ')}">
    <p class="fluxo-titulo">${titulo}</p>
    ${passos.map(([nome, detalhe], i) => `${i ? '<span class="seta" aria-hidden="true">↓</span>' : ''}<div class="caixa"><strong>${nome}</strong><small>${detalhe}</small></div>`).join('')}
    ${rodape ? `<p class="fluxo-volta">${rodape}</p>` : ''}
  </div>`;

const artigo = (autores: string, titulo: string, onde: string, d: string) => `
  <p class="ficha"><strong>${autores}</strong><br><i>${titulo}</i><br>${onde}<br>${doi(d)}</p>`;

const htmlLinha = `
  <div class="fluxo">
    <div class="caixa"><strong>1973</strong><small>Fratta, Gerla e Kleinrock formulam o roteamento de mínimo atraso e propõem o desvio de fluxo.</small></div>
    <span class="seta" aria-hidden="true">↓</span>
    <div class="caixa"><strong>O problema não mudou</strong><small>Decidir por onde o tráfego passa continua sendo o problema central da engenharia de tráfego.</small></div>
    <span class="seta" aria-hidden="true">↓</span>
    <div class="caixa"><strong>2023 a 2025</strong><small>Redes muito maiores, funções de atraso desconhecidas e pouco tempo para decidir. Três artigos, nas próximas telas.</small></div>
  </div>`;

const htmlLigacoes = `
  <table class="resumo">
    <thead><tr><th></th><th>O que tem de novo</th><th>O que já vimos aqui</th></tr></thead>
    <tbody>
      <tr><th>Fu e Modiano<br>2023</th><td>A função de atraso não é conhecida: é aprendida observando as filas.</td><td>Mesmo objetivo (mínimo atraso), descida pelo gradiente e a convexidade como garantia.</td></tr>
      <tr><th>Xu e colegas<br>2023</th><td>Redes neurais e GPU para decidir rápido em redes com mais de 1.700 nós.</td><td>Mesmas decisões (quanto tráfego em cada caminho) e as mesmas restrições de capacidade.</td></tr>
      <tr><th>Liu e colegas<br>2025</th><td>Uma rede neural escolhe quais fluxos vale a pena refinar.</td><td>O refino é programação linear, e um dos indicadores é o uso do enlace mais cheio.</td></tr>
    </tbody>
  </table>
  <p class="classe">Só o primeiro minimiza o atraso. Os outros dois tratam de problemas vizinhos de engenharia de tráfego.</p>`;

const htmlEsquema = `
  <div class="esquema" role="img" aria-label="Problema, modelo, método e solução">
    <div class="caixa"><strong>Problema</strong><small>O tráfego se acumula no caminho mais curto</small></div>
    <span class="seta" aria-hidden="true">→</span>
    <div class="caixa"><strong>Modelo</strong><small>Variáveis, soma das filas, restrições</small></div>
    <span class="seta" aria-hidden="true">→</span>
    <div class="caixa"><strong>Método</strong><small>Frank-Wolfe, SUMT ou Simplex</small></div>
    <span class="seta" aria-hidden="true">→</span>
    <div class="caixa"><strong>Solução</strong><small>Quanto tráfego mandar por cada enlace</small></div>
  </div>
  <p class="classe">Otimizar é isso: transformar congestionamento em modelo e achar o melhor caminho.</p>`;

const ref = (texto: string, d?: string, url?: string) =>
  `<li>${texto}${d ? ` DOI: ${doi(d, d)}.` : ''}${url ? ` <a href="${url}" target="_blank" rel="noopener">${url.replace('https://', '')}</a>` : ''}</li>`;
const htmlReferencias = `
  <div class="referencias">
    <h2>Pesquisa em que este site se baseia</h2>
    <ul>${ref('ALMEIDA, G. B.; VALVERDE, P. H. V. <i>Roteamento de mínimo atraso em redes de comunicação por Programação Linear e Não Linear</i>: Frank-Wolfe, SUMT e Simplex comparados em instâncias da SNDlib. Otimização de Sistemas, PUC Minas, 2026/2. Artigo, código, dados e resultados:', undefined, PESQUISA_URL)}</ul>
    <h2>Três artigos recentes</h2>
    <ul>
      ${ref('FU, X.; MODIANO, E. A learning approach to minimum delay routing in stochastic queueing networks. In: <i>IEEE INFOCOM 2023</i>. IEEE, 2023.', FU)}
      ${ref('XU, Z.; YAN, F. Y.; SINGH, R.; CHIU, J. T.; RUSH, A. M.; YU, M. Teal: learning-accelerated optimization of WAN traffic engineering. In: <i>ACM SIGCOMM 2023</i>, p. 378-393. ACM, 2023.', XU)}
      ${ref('LIU, C.; DENG, H.; AGGARWAL, V.; YANG, Y.; XU, M. Shooting large-scale traffic engineering by combining deep learning and optimization approach. <i>Proceedings of the ACM on Networking</i>, v. 3, n. CoNEXT1, p. 1-21, 2025.', LIU)}
    </ul>
    <h2>Trabalhos clássicos e dados</h2>
    <ul>
      ${ref('FRATTA, L.; GERLA, M.; KLEINROCK, L. The flow deviation method: an approach to store-and-forward communication network design. <i>Networks</i>, v. 3, n. 2, p. 97-133, 1973.', '10.1002/net.3230030202')}
      ${ref('FRANK, M.; WOLFE, P. An algorithm for quadratic programming. <i>Naval Research Logistics Quarterly</i>, v. 3, n. 1-2, p. 95-110, 1956.', '10.1002/nav.3800030109')}
      ${ref('FIACCO, A. V.; McCORMICK, G. P. The sequential unconstrained minimization technique for nonlinear programing, a primal-dual method. <i>Management Science</i>, v. 10, n. 2, p. 360-366, 1964.', '10.1287/mnsc.10.2.360')}
      ${ref('ORLOWSKI, S.; WESSÄLY, R.; PIÓRO, M.; TOMASZEWSKI, A. SNDlib 1.0: Survivable Network Design Library. <i>Networks</i>, v. 55, n. 3, p. 276-286, 2010.', '10.1002/net.20371', 'https://sndlib.put.poznan.pl/')}
    </ul>
  </div>`;

const htmlCreditos = `
  <div class="referencias creditos">
    <h2>Quem fez</h2>
    <p>Site de Pedro Henrique Vilaça Valverde, aluno de Engenharia de Computação da PUC Minas, para a disciplina Otimização de Sistemas (2026/2).</p>
    <h2>De onde vem o conteúdo</h2>
    <p>Os resultados, as tabelas, os históricos de convergência e o exemplo dos dois enlaces são da pesquisa de Gabriel Batista de Almeida e Pedro Henrique Vilaça Valverde, citada em cada tela em que aparece. As redes são da SNDlib.</p>
    <p>A rede pequena de três rotas, o roteamento pelo caminho mais curto e os desenhos foram feitos para este site, e estão marcados assim.</p>
    <h2>Uso de inteligência artificial</h2>
    <p>O site foi construído com auxílio de IA (Claude, da Anthropic): programação, desenhos e redação inicial dos textos. O conteúdo foi revisado por Pedro Henrique Vilaça Valverde, que responde por ele. Os números são conferidos por testes automáticos com os resultados publicados da pesquisa.</p>
  </div>`;

export const parte5: Tela[] = [
  // ------------------------------------------------------------ 11. Hoje
  {
    cap: 'Hoje',
    titulo: 'Cinquenta anos depois, o mesmo problema',
    cena: 'quadro', estado: { html: htmlLinha },
    texto: `
      <p>O modelo deste site é de 1973. O problema que ele descreve continua em aberto na prática, porque as condições mudaram.</p>
      <p>As redes de longa distância das nuvens cresceram a ponto de os otimizadores comerciais terem dificuldade de resolver o roteamento a tempo.</p>
      <p>Em redes reais, a curva de atraso de cada enlace nem sempre é conhecida.</p>
      <p>As próximas três telas apresentam três artigos recentes, de conferências e periódicos da IEEE e da ACM, que atacam esses pontos.</p>`,
    fonte: `${PESQUISA}, Seção 1; resumo de ${doi(XU, 'Xu et al. (2023)')}; resumo de ${doi(FU, 'Fu e Modiano (2023)')}.`,
  },
  {
    cap: 'Hoje',
    titulo: 'Mínimo atraso sem conhecer a curva',
    cena: 'quadro', estado: { html: fluxo('A ideia, em um ciclo', [
      ['Observar as filas', 'Medir o tamanho das filas da rede por um tempo'],
      ['Estimar o atraso e sua inclinação', 'Das medidas sai uma estimativa do gradiente'],
      ['Ajustar o roteamento', 'Um passo de descida pelo gradiente'],
    ], 'e repetir') },
    texto: `
      ${artigo('Xinzhe Fu e Eytan Modiano', 'A Learning Approach to Minimum Delay Routing in Stochastic Queueing Networks', 'IEEE INFOCOM 2023', FU)}
      <p>Neste site a curva de cada enlace é dada: <span class="mat">f/(c − f)</span>. Os autores partem do caso em que <strong>ninguém conhece essa função</strong>.</p>
      <p>O algoritmo observa as filas, estima para que lado o atraso diminui e ajusta o roteamento aos poucos.</p>
      <p>Eles provam que o método chega ao melhor roteamento fixo quando a função de atraso é convexa. É a mesma propriedade do capítulo 6.</p>
      <p>Nas simulações do artigo, o método teve atraso menor que políticas conhecidas, inclusive dinâmicas.</p>`,
    fonte: `Resumo do artigo, conferido na página da IEEE em 20/12/2026. Diagrama próprio.`,
  },
  {
    cap: 'Hoje',
    titulo: 'Roteamento na escala das nuvens',
    cena: 'quadro', estado: { html: fluxo('As três etapas do Teal', [
      ['Rede neural em grafos', 'Lê a topologia e os fluxos e extrai características de cada fluxo'],
      ['Aprendizado por reforço', 'Um agente por demanda decide a divisão do tráfego, todos em paralelo'],
      ['Ajuste fino por otimização', 'O método ADMM reduz violações, como enlaces acima da capacidade'],
    ], 'tudo em placas de vídeo (GPU)') },
    texto: `
      ${artigo('Zhiying Xu, Francis Y. Yan, Rachee Singh, Justin T. Chiu, Alexander M. Rush e Minlan Yu', 'Teal: Learning-Accelerated Optimization of WAN Traffic Engineering', 'ACM SIGCOMM 2023, p. 378-393', XU)}
      <p>O problema aqui é a <strong>escala</strong>: resolver a engenharia de tráfego de uma rede de nuvem dentro do tempo disponível.</p>
      <p>Os autores avaliam o método com matrizes de tráfego da rede de longa distância da Microsoft. Em uma topologia com mais de 1.700 nós, ele gera alocações próximas do ótimo, várias ordens de grandeza mais rápido que o otimizador de produção.</p>
      <p>Contra outros métodos de aceleração, atende de 6% a 32% mais demanda e é de 197 a 625 vezes mais rápido.</p>
      <p class="nota">A maior rede deste site tem 50 nós. O objetivo do Teal é a engenharia de tráfego em geral, e não o atraso de Kleinrock.</p>`,
    fonte: `Resumo do artigo (registro público do Semantic Scholar, conferido em 20/12/2026). Diagrama próprio.`,
  },
  {
    cap: 'Hoje',
    titulo: 'Aprendizado profundo com programação linear',
    cena: 'quadro', estado: { html: fluxo('As duas fases do LO-TE', [
      ['Solução inicial', 'Um roteamento de partida, obtido rapidamente'],
      ['Escolha dos fluxos', 'Uma rede de atenção em grafos aponta quais fluxos precisam de refino'],
      ['Refino por programação linear', 'Só esses fluxos são reotimizados'],
    ]) },
    texto: `
      ${artigo('Chenyi Liu, Haotian Deng, Vaneet Aggarwal, Yuan Yang e Mingwei Xu', 'Shooting Large-scale Traffic Engineering by Combining Deep Learning and Optimization Approach', 'Proceedings of the ACM on Networking, v. 3, CoNEXT1, 2025', LIU)}
      <p>Os autores partem de um dilema: os métodos de otimização são precisos mas lentos em redes grandes, e os de aprendizado de máquina são rápidos mas pouco confiáveis fora do cenário em que foram treinados.</p>
      <p>A proposta, LO-TE, <strong>junta os dois</strong>. A rede neural não decide o roteamento: ela escolhe onde a programação linear deve trabalhar.</p>
      <p>O artigo relata de 12 a 188 vezes mais velocidade que os métodos tradicionais em redes grandes, com diferença média abaixo de 6% para o ótimo.</p>`,
    fonte: `Resumo do artigo (registro público da Crossref, conferido em 20/12/2026). Diagrama próprio.`,
  },
  {
    cap: 'Hoje',
    titulo: 'O que liga os três a este site',
    cena: 'quadro', estado: { html: htmlLigacoes },
    texto: `
      <p>Nenhum dos três abandona a otimização. O aprendizado de máquina entra para <strong>estimar o que não se conhece</strong> ou para <strong>ganhar tempo</strong>, e a otimização continua dando a direção e a garantia.</p>
      <p>Os conceitos são os deste site: variáveis de fluxo, restrições de capacidade, gradiente, convexidade, programação linear.</p>
      <p>É o engenheiro de computação quem programa o cálculo dessas rotas.</p>`,
    fonte: `Resumos dos três artigos: ${doi(FU, 'Fu e Modiano (2023)')}, ${doi(XU, 'Xu et al. (2023)')}, ${doi(LIU, 'Liu et al. (2025)')}.`,
  },

  // ------------------------------------------------------------ 12. Fecho
  {
    cap: 'Fecho',
    titulo: 'Do congestionamento à solução',
    cena: 'quadro', estado: { html: htmlEsquema },
    texto: `
      <p>O caminho mais curto nem sempre é o mais rápido, porque a fila de um enlace cresce muito depressa quando ele enche.</p>
      <p>Medir isso com a soma das filas transforma o problema em um modelo de programação não linear convexa, em que todo ótimo local é global.</p>
      <p>Frank-Wolfe e SUMT chegam a esse ótimo. O Simplex resolve uma versão em retas, e só equilibrar o uso deixou a soma das filas de 64% a 360% acima do ótimo nas redes testadas.</p>
      <p class="nota">A fórmula de Kleinrock é um modelo de congestionamento, com cada enlace tratado como uma fila independente. Ela não é a previsão exata do atraso de uma rede real.</p>`,
    fonte: `${PESQUISA}, Seções 3 a 6 e Tabela 7.`,
  },
  {
    cap: 'Fecho',
    titulo: 'Referências',
    cena: 'quadro', estado: { html: htmlReferencias },
    texto: `
      <p>Toda afirmação deste site vem de uma destas fontes ou de uma conta feita aqui e identificada como tal.</p>
      <p>Os links levam à página de cada trabalho na editora. Alguns exigem assinatura para o texto completo; os resumos são abertos.</p>
      <p>O artigo da pesquisa, o código dos algoritmos, os dados e os resultados brutos estão no repositório público dos autores.</p>`,
    fonte: `Dados bibliográficos conferidos na Crossref em 20/12/2026.`,
  },
  {
    cap: 'Fecho',
    titulo: 'Créditos e transparência',
    cena: 'quadro', estado: { html: htmlCreditos },
    texto: `
      <p>O código deste site é aberto, sob licença MIT:<br><a href="https://github.com/piique/roteamento-interativo" target="_blank" rel="noopener">github.com/piique/roteamento-interativo</a></p>
      <p>A página inteira é um arquivo só. Para usar sem internet, <a href="./index.html" download="roteamento-interativo.html">baixe o arquivo</a> e abra no navegador.</p>
      <p>Encontrou um erro? Abra uma <i>issue</i> no repositório.</p>
      <p>Obrigado!</p>`,
    fonte: `Pesquisa original: ${PESQUISA}. Instâncias: <a href="https://sndlib.put.poznan.pl/" target="_blank" rel="noopener">SNDlib</a>.`,
  },
];
