// Capítulos 1 a 4: abertura, o problema, a fila e o exemplo dos dois enlaces.
import type { Tela } from '../motor';

const PESQUISA = '<a href="https://github.com/piique/roteamento-minimo-atraso" target="_blank" rel="noopener">Almeida e Valverde (2026)</a>';
const SNDLIB = '<a href="https://sndlib.put.poznan.pl/" target="_blank" rel="noopener">SNDlib</a>';
const FGK = '<a href="https://doi.org/10.1002/net.3230030202" target="_blank" rel="noopener">Fratta, Gerla e Kleinrock (1973)</a>';
const frac = (a: string, b: string) => `<span class="frac"><span>${a}</span><span>${b}</span></span>`;
const FONTE_REDE = `Rede e demandas: Abilene, da ${SNDLIB}. Roteamento de mínimo atraso: resultado de ${PESQUISA}. Caminho mais curto: cálculo deste site.`;

export const parte1: Tela[] = [
  // ------------------------------------------------------------ 1. Abertura
  {
    cap: 'Abertura',
    titulo: 'O caminho mais curto nem sempre é o mais rápido',
    cena: 'rede', estado: { modo: 'curto', alternar: true },
    texto: `
      <p>Por que a chamada de vídeo trava no horário de pico? Na internet, como no trânsito, quando todo mundo escolhe o caminho mais curto, ele congestiona.</p>
      <p>Esta apresentação mostra como decidir por onde mandar o tráfego de uma rede para que o atraso seja o menor possível. O nome disso é <strong>roteamento de mínimo atraso</strong>.</p>
      <p>O mapa ao lado se lê como um aplicativo de trânsito: via verde flui, via vermelha engarrafou. Troque o roteamento nos botões e veja a diferença.</p>
      <p>Avance com <strong>Próximo</strong> ou com as setas do teclado.</p>
      <p>Pedro Henrique Vilaça Valverde<br>Engenharia de Computação, PUC Minas</p>`,
    fonte: FONTE_REDE,
  },

  // ------------------------------------------------------------ 2. O problema
  {
    cap: 'O problema',
    titulo: 'Uma rede é como um mapa de ruas',
    cena: 'rede', estado: { modo: 'vazia' },
    texto: `
      <p>Esta é a Abilene, uma rede acadêmica dos Estados Unidos: 12 nós ligados por 15 enlaces.</p>
      <p>Cada enlace tem uma <strong>capacidade</strong>, o máximo de tráfego que ele consegue transportar. No desenho, a largura da via mostra a capacidade.</p>
      <p>Quase todos comportam 9.920 Mbit/s. Um deles, entre Atlanta e Indianápolis, só 2.480.</p>
      <p>Cada enlace funciona nos dois sentidos, como uma rua de mão dupla: uma pista para cada sentido.</p>`,
    fonte: `Rede Abilene, instância da ${SNDLIB} (Orlowski et al., 2010).`,
  },
  {
    cap: 'O problema',
    titulo: 'Todo mundo pelo caminho mais curto',
    cena: 'rede', estado: { modo: 'curto' },
    texto: `
      <p>Cada par de cidades tem uma <strong>demanda</strong>: quanto tráfego uma envia para a outra. Aqui são 132 pares.</p>
      <p>Se cada par manda tudo pelo caminho com menos saltos, o tráfego se acumula em poucos enlaces.</p>
      <p>Os pontos brancos são os pacotes. Na via livre eles passam rápido e espaçados. Na via cheia eles se amontoam e quase param: é a <strong>fila</strong>.</p>
      <p>Onde chega mais tráfego do que a capacidade, a fila cresce sem parar.</p>
      <p class="nota">As demandas são as medidas na Abilene, todas reduzidas na mesma proporção para caberem na rede (a carga 0,5 da pesquisa).</p>`,
    fonte: FONTE_REDE,
  },
  {
    cap: 'O problema',
    titulo: 'A mesma demanda, dividida de outro jeito',
    cena: 'rede', estado: { modo: 'otimo', alternar: true },
    texto: `
      <p>A rede é a mesma e a demanda também. Só mudou a decisão: <strong>quanto tráfego mandar por cada caminho</strong>.</p>
      <p>Parte do tráfego agora faz um caminho mais longo. Em troca, nenhum enlace passa de 53% de uso e o mapa fica todo verde.</p>
      <p>A soma das filas fica em 11,84 pacotes. É o menor valor possível para esta rede com esta demanda.</p>
      <p>Compare os dois roteamentos nos botões.</p>`,
    fonte: FONTE_REDE,
  },
  {
    cap: 'O problema',
    titulo: 'O problema, em uma frase',
    cena: 'rede', estado: { modo: 'otimo' },
    texto: `
      <p>Dadas a capacidade de cada enlace e a demanda entre cada par de nós, decidir quanto tráfego passa por cada enlace para que o <strong>atraso médio</strong> dos pacotes seja mínimo.</p>
      <p>A formulação clássica é de Fratta, Gerla e Kleinrock, de 1973, quando a internet nascia.</p>
      <p>Para resolver, primeiro é preciso medir o congestionamento. É o próximo capítulo.</p>`,
    fonte: `${FGK}, <i>Networks</i>, v. 3, n. 2. ${FONTE_REDE}`,
  },

  // ------------------------------------------------------------ 3. A fila
  {
    cap: 'A fila',
    titulo: 'Cada enlace é uma fila',
    cena: 'fila', estado: { uso: 0.5 },
    texto: `
      <p>Os pacotes chegam a um enlace e esperam a vez de serem transmitidos.</p>
      <p>No modelo de Kleinrock, o número médio de pacotes no enlace, esperando ou em transmissão, é</p>
      <p><span class="mat">N = ${frac('f', 'c − f')}</span></p>
      <p>em que <span class="mat">f</span> é o fluxo que passa pelo enlace e <span class="mat">c</span> é a capacidade.</p>
      <p>Com metade da capacidade em uso, há em média 1 pacote no enlace. Mexa no controle e veja o que acontece.</p>`,
    fonte: `Fila M/M/1 em cada enlace: ${PESQUISA}, Seção 3.2; ${FGK}.`,
  },
  {
    cap: 'A fila',
    titulo: 'Perto da capacidade, a fila explode',
    cena: 'fila', estado: { uso: 0.9 },
    texto: `
      <p>Com 90% da capacidade em uso, são 9 pacotes. Com 95%, 19.</p>
      <p>O motivo está no denominador: <span class="mat">c − f</span> é a capacidade que sobra. Quando ela chega perto de zero, a fila cresce sem limite.</p>
      <p>Por isso concentrar tráfego custa caro. Os últimos 10% de um enlace pesam muito mais do que os primeiros.</p>`,
    fonte: `${PESQUISA}, Seção 3.2.`,
  },
  {
    cap: 'A fila',
    titulo: 'Nove é o número de pacotes, não o atraso',
    cena: 'fila', estado: { uso: 0.9, atraso: true },
    texto: `
      <p>De 50% para 90% de uso, o número de pacotes no enlace vai de 1 para 9.</p>
      <p>O <strong>atraso de cada pacote</strong> nesse enlace é outra conta: <span class="mat">${frac('1', 'c − f')}</span>. De 50% para 90%, ele cresce 5 vezes, e não 9.</p>
      <p>As duas curvas disparam no mesmo ponto, mas medem coisas diferentes: uma conta pacotes, a outra mede tempo.</p>`,
    fonte: `${PESQUISA}, Seção 3.2.`,
  },
  {
    cap: 'A fila',
    titulo: 'Da fila de um enlace ao atraso da rede',
    cena: 'quadro',
    estado: {
      html: `
        <div class="passo"><span class="formula mat">Φ = <span class="reto">Σ</span> ${frac('f<sub>a</sub>', 'c<sub>a</sub> − f<sub>a</sub>')}</span><small>soma das filas de todos os enlaces <span class="mat">a</span>:<br>o número médio de pacotes na rede</small></div>
        <div class="seta" aria-hidden="true">↓</div>
        <div class="passo"><span class="formula mat"><span class="reto">atraso médio</span> = ${frac('Φ', '<span class="reto">tráfego total</span>')}</span><small>fórmula de Little: o tráfego total que entra na rede<br>não depende do roteamento</small></div>`,
    },
    texto: `
      <p>Somando as filas de todos os enlaces, temos o número médio de pacotes na rede inteira.</p>
      <p>Pela fórmula de Little, o atraso médio de um pacote é essa soma dividida pelo tráfego total que entra na rede. Esse total é fixo: não depende de como roteamos.</p>
      <p>Logo, <strong>minimizar o atraso médio é minimizar a soma das filas</strong>.</p>
      <p class="nota">Isto é um modelo de congestionamento: trata cada enlace como uma fila independente. Ele mostra bem onde a rede congestiona, mas não é a previsão exata do atraso de uma rede real.</p>`,
    fonte: `${PESQUISA}, Seção 3.2; ${FGK}.`,
  },

  // ------------------------------------------------------------ 4. Dois enlaces
  {
    cap: 'Dois enlaces',
    titulo: 'O menor exemplo possível',
    cena: 'dois', estado: { x: 6 },
    texto: `
      <p>Dois enlaces em paralelo ligam A a B. Um tem capacidade 10, o outro tem capacidade 5. É preciso enviar 6 unidades de tráfego.</p>
      <p>A escolha que parece óbvia é mandar tudo pelo enlace maior: cabe com folga.</p>
      <p>A soma das filas fica em 1,50.</p>`,
    fonte: `Exemplo didático da apresentação de ${PESQUISA}. As contas são refeitas aqui, no navegador.`,
  },
  {
    cap: 'Dois enlaces',
    titulo: 'Igualar o uso já melhora',
    cena: 'dois', estado: { x: 4 },
    texto: `
      <p>Com 4 unidades pelo enlace maior e 2 pelo menor, os dois ficam com 40% de uso.</p>
      <p>A soma das filas cai para 1,33.</p>
      <p>Equilibrar o uso dos enlaces é uma regra comum na prática. Mas ainda não é o melhor que dá para fazer.</p>`,
    fonte: `Exemplo didático da apresentação de ${PESQUISA}.`,
  },
  {
    cap: 'Dois enlaces',
    titulo: 'O ótimo está em outra divisão',
    cena: 'dois', estado: { x: 4.7279, curva: true },
    texto: `
      <p>Com cerca de 4,73 pelo enlace maior e 1,27 pelo menor, a soma das filas chega a 1,24. É o mínimo.</p>
      <p>A curva mostra a soma das filas para cada divisão possível. Ela tem um único vale.</p>
      <p>Arraste o controle e tente achar uma divisão melhor.</p>`,
    fonte: `Exemplo didático da apresentação de ${PESQUISA}.`,
  },
  {
    cap: 'Dois enlaces',
    titulo: 'Por que o ótimo fica justamente ali',
    cena: 'dois', estado: { x: 4.7279, curva: true, marginal: true },
    texto: `
      <p>Em cada enlace, mandar um pouco mais de tráfego aumenta a fila a uma taxa de <span class="mat">${frac('c', '(c − f)²')}</span>. É o <strong>custo marginal</strong> do enlace.</p>
      <p>Enquanto um enlace tem custo marginal menor que o outro, vale a pena passar tráfego para ele.</p>
      <p>No ótimo, os dois custos se igualam (0,36) e não há mais troca que ajude.</p>
      <p>Guarde esta ideia: os algoritmos dos próximos capítulos usam o custo marginal como o "comprimento" de cada enlace.</p>`,
    fonte: `Condição de otimalidade pelos atrasos marginais: ${PESQUISA}, Seção 3.3 (caracterização de Gallager, 1977).`,
  },
];
