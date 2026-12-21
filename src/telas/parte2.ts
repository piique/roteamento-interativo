// Capítulos 5 e 6: o modelo de otimização e a convexidade.
import type { Tela } from '../motor';
import { OTIMO } from '../lib/toy';

const PESQUISA = '<a href="https://github.com/piique/roteamento-minimo-atraso" target="_blank" rel="noopener">Almeida e Valverde (2026)</a>';
const frac = (a: string, b: string) => `<span class="frac"><span>${a}</span><span>${b}</span></span>`;
const FONTE_TOY = `Rede pequena criada para este site. Formulação: ${PESQUISA}, Seções 3.1 e 3.2.`;
const X_OTIMO: [number, number] = [OTIMO.direto, OTIMO.viaC];

export const parte2: Tela[] = [
  // ------------------------------------------------------------ 5. O modelo
  {
    cap: 'O modelo',
    titulo: 'Do problema ao modelo',
    cena: 'modelo', estado: { foco: 'rede', x: [4, 0] },
    texto: `
      <p>Em otimização, um problema vira um <strong>modelo</strong> com três partes: as variáveis de decisão, a função objetivo e as restrições.</p>
      <p>Para montar cada parte, usamos uma rede pequena. O nó A precisa enviar 4 unidades de tráfego ao nó B, e há três rotas: a direta, a que passa por C e a que passa por D.</p>
      <p>A rota direta é a mais curta, mas o enlace dela é o de menor capacidade. Com tudo por ela, a soma das filas é 4.</p>
      <p>Mexa nos controles para dividir o tráfego de outro jeito.</p>`,
    fonte: FONTE_TOY,
  },
  {
    cap: 'O modelo',
    titulo: 'Variáveis de decisão: o que podemos escolher',
    cena: 'modelo', estado: { foco: 'variaveis', x: [2, 1] },
    texto: `
      <p>A decisão é quanto tráfego passa por cada enlace. Cada enlace ganha uma variável: <span class="mat">x<sub>AB</sub></span> é o fluxo no enlace de A para B, e assim por diante.</p>
      <p>Nesta rede são 5 variáveis.</p>
      <p>Em uma rede real, com tráfego para vários destinos, há uma variável para cada enlace e cada destino: <span class="mat">x<sub>a</sub><sup>t</sup></span> é o fluxo no enlace <span class="mat">a</span> que vai para o destino <span class="mat">t</span>. Na Abilene, isso dá 360 variáveis.</p>`,
    fonte: `${FONTE_TOY} Número de variáveis da Abilene: Tabela 1 da pesquisa.`,
  },
  {
    cap: 'O modelo',
    titulo: 'Função objetivo: o que queremos minimizar',
    cena: 'modelo', estado: { foco: 'objetivo', x: [2, 1] },
    texto: `
      <p>O objetivo é o do capítulo 3: a <strong>soma das filas</strong> de todos os enlaces, que é proporcional ao atraso médio.</p>
      <p><span class="mat">minimizar Φ = <span class="reto">Σ</span> ${frac('f<sub>a</sub>', 'c<sub>a</sub> − f<sub>a</sub>')}</span></p>
      <p>O número ao lado de cada enlace é a fila dele, e o total aparece em cima. O fluxo <span class="mat">f<sub>a</sub></span> de um enlace é a soma das variáveis daquele enlace, para todos os destinos.</p>
      <p>Como <span class="mat">f<sub>a</sub></span> aparece no denominador, a função <strong>não é linear</strong>.</p>`,
    fonte: FONTE_TOY,
  },
  {
    cap: 'O modelo',
    titulo: 'Restrições: o que precisa ser respeitado',
    cena: 'modelo', estado: { foco: 'restricoes', x: [2, 1] },
    texto: `
      <p><strong>Conservação de fluxo.</strong> Nenhum nó cria nem perde tráfego: o que entra em C sai de C, e o que sai de A é exatamente a demanda.</p>
      <p><strong>Capacidade.</strong> O fluxo de cada enlace fica abaixo da capacidade dele.</p>
      <p><strong>Não negatividade.</strong> Nenhuma variável é negativa.</p>
      <p>Todas são restrições lineares. Na Abilene, a conservação sozinha soma 132 equações.</p>`,
    fonte: `${FONTE_TOY} Número de equações da Abilene: Tabela 1 da pesquisa.`,
  },
  {
    cap: 'O modelo',
    titulo: 'O modelo completo',
    cena: 'quadro',
    estado: {
      html: `
        <div class="modelo-completo">
          <div><h2>Variáveis de decisão</h2>
            <span class="mat">x<sub>a</sub><sup>t</sup> ≥ 0</span>
            <p>fluxo no enlace <i>a</i> com destino ao nó <i>t</i></p></div>
          <div><h2>Função objetivo</h2>
            <span class="mat">min Φ = <span class="reto">Σ</span><sub>a</sub> ${frac('f<sub>a</sub>', 'c<sub>a</sub> − f<sub>a</sub>')}</span>
            <p>soma das filas, proporcional ao atraso médio; <i>f<sub>a</sub></i> = <span style="font-style:normal">Σ</span><sub>t</sub> <i>x<sub>a</sub><sup>t</sup></i></p></div>
          <div><h2>Restrições</h2>
            <span class="mat"><span class="reto">sai − entra = demanda</span></span>
            <p>em cada nó, para cada destino (conservação)</p>
            <span class="mat">f<sub>a</sub> &lt; c<sub>a</sub></span>
            <p>em cada enlace (capacidade)</p></div>
        </div>
        <p class="classe">Objetivo não linear e restrições lineares: é um problema de <strong>programação não linear</strong>.</p>`,
    },
    texto: `
      <p>Este é o modelo de Fratta, Gerla e Kleinrock, na forma usada na pesquisa.</p>
      <p>Ele é um problema de <strong>fluxo multiproduto</strong>: vários tráfegos, cada um com seu destino, disputam a capacidade dos mesmos enlaces.</p>
      <p>Falta saber se dá para resolver bem. A resposta depende do formato da função objetivo, e é o assunto do próximo capítulo.</p>`,
    fonte: `${PESQUISA}, Seção 3, equações (1) a (4); <a href="https://doi.org/10.1002/net.3230030202" target="_blank" rel="noopener">Fratta, Gerla e Kleinrock (1973)</a>.`,
  },

  // ------------------------------------------------------------ 6. Convexidade
  {
    cap: 'Convexidade',
    titulo: 'Cada divisão do tráfego é um ponto',
    cena: 'superficie', estado: { relevo: false, x: [4, 0] },
    texto: `
      <p>Na rede pequena, a conservação de fluxo deixa só duas escolhas livres: quanto vai pela rota direta e quanto vai por C. O resto vai por D.</p>
      <p>Por isso todas as divisões possíveis cabem em um triângulo. Cada canto é "tudo por uma rota só", e cada ponto de dentro é uma mistura das três.</p>
      <p>O ponto azul é a divisão atual. Mexa nos controles e veja o ponto andar.</p>`,
    fonte: 'Rede pequena criada para este site.',
  },
  {
    cap: 'Convexidade',
    titulo: 'O custo vira relevo',
    cena: 'superficie', estado: { relevo: true, x: [4, 0] },
    texto: `
      <p>Agora a altura de cada ponto é a soma das filas daquela divisão.</p>
      <p>Os cantos ficam no alto: concentrar tudo em uma rota custa caro. No meio do triângulo há um vale.</p>
      <p>Arraste a figura para girar e use os controles para andar com o ponto azul pelo relevo.</p>`,
    fonte: 'Rede pequena criada para este site.',
  },
  {
    cap: 'Convexidade',
    titulo: 'Um único vale',
    cena: 'superficie', estado: { relevo: true, x: X_OTIMO, otimo: true, bolinhas: true },
    texto: `
      <p>Solte bolinhas em vários pontos. Todas descem para o mesmo lugar: 1,54 pela rota direta, 1,81 por C e 0,64 por D, com soma das filas de 1,27.</p>
      <p>Isso acontece porque a função é <strong>convexa</strong>: em forma de tigela, sem morros no meio do caminho.</p>
      <p>A consequência é a mais importante do problema: <strong>todo ótimo local é global</strong>. Quem só sabe descer chega ao melhor ponto.</p>`,
    fonte: `Convexidade do problema: ${PESQUISA}, Proposição 1. Exemplo e contas deste site.`,
  },
  {
    cap: 'Convexidade',
    titulo: 'Por que a função é convexa',
    cena: 'superficie', estado: { relevo: true, x: X_OTIMO, otimo: true },
    texto: `
      <p>A fila de um enlace, <span class="mat">${frac('f', 'c − f')}</span>, é a curva do capítulo 3: ela sempre entorta para cima. Em termos de cálculo, a segunda derivada <span class="mat">${frac('2c', '(c − f)³')}</span> é positiva.</p>
      <p>A soma de funções convexas é convexa. Então a soma das filas também é.</p>
      <p>As restrições são lineares, e por isso a região viável é convexa: aqui, o triângulo.</p>
      <p>Função convexa em região convexa: um vale só.</p>`,
    fonte: `${PESQUISA}, Seção 3.3, Proposição 1 e equação (5).`,
  },
  {
    cap: 'Convexidade',
    titulo: 'E se não fosse convexo?',
    cena: 'superficie', estado: { relevo: true, x: X_OTIMO, comparar: true, bolinhas: true, falsa: true },
    texto: `
      <p>Esta superfície é inventada, só para comparar. Ela tem vários vales.</p>
      <p>Solte as bolinhas: cada uma para no vale mais próximo, e não dá para saber, lá de dentro, se existe outro mais fundo.</p>
      <p>Em problemas assim é comum recorrer a heurísticas, sem garantia de achar o melhor. No roteamento de mínimo atraso não precisa: os métodos dos próximos capítulos chegam ao ótimo.</p>
      <p>Volte ao custo real no botão e solte as bolinhas de novo.</p>`,
    fonte: `Superfície de comparação inventada para este site. Garantias do problema real: ${PESQUISA}, Proposição 1.`,
  },
];
