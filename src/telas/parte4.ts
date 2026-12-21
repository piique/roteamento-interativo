// Capítulo 10: as três redes reais da pesquisa.
import type { Tela } from '../motor';

const PESQUISA = '<a href="https://github.com/piique/roteamento-minimo-atraso" target="_blank" rel="noopener">Almeida e Valverde (2026)</a>';
const SNDLIB = '<a href="https://sndlib.put.poznan.pl/" target="_blank" rel="noopener">SNDlib</a>';
const CURTO = 'O roteamento pelo caminho mais curto (menos saltos) é uma conta deste site.';

export const parte4: Tela[] = [
  {
    cap: 'Redes reais',
    titulo: 'Três redes de verdade',
    cena: 'rede', estado: { rede: 'geant', modo: 'vazia', escolher: 'rede' },
    texto: `
      <p>A pesquisa testou os métodos em três redes de uma biblioteca pública de instâncias, a SNDlib. Troque de rede nos botões.</p>
      <p><strong>Abilene</strong>: rede acadêmica dos Estados Unidos. 12 nós, 15 enlaces, 132 pares com demanda.</p>
      <p><strong>GÉANT</strong>: rede acadêmica europeia. 22 nós, 36 enlaces, 462 pares.</p>
      <p><strong>Germany50</strong>: uma rede nacional alemã. 50 nós, 88 enlaces, 662 pares.</p>
      <p>Na Abilene e na GÉANT, o tráfego entre os pares foi medido na rede real.</p>
      <p class="nota">No mapa da GÉANT, Nova York e Israel aparecem mais perto da Europa do que estão, para a rede caber na tela.</p>`,
    fonte: `Instâncias da ${SNDLIB} (Orlowski et al., 2010). Tamanhos: ${PESQUISA}, Seção 5.1, Tabela 1.`,
  },
  {
    cap: 'Redes reais',
    titulo: 'Três níveis de carga',
    cena: 'rede', estado: { rede: 'abilene', carga: '0.5', modo: 'pl1', escolher: true },
    texto: `
      <p>Para comparar redes diferentes, a pesquisa ajustou a demanda de cada uma para três níveis de <strong>carga</strong>: 0,5, 0,7 e 0,9.</p>
      <p>A carga diz o quanto a rede está perto do limite. Com carga 0,9, o melhor equilíbrio possível ainda deixa o enlace mais cheio com 90% de uso. Passou de 1, a demanda não cabe.</p>
      <p>O mapa mostra esse roteamento equilibrado. Troque a carga e veja as vias mudarem de cor.</p>
      <p class="nota">As demandas originais da biblioteca são muito maiores que as capacidades. Todas foram multiplicadas pelo mesmo fator, de modo que as proporções entre os pares se mantêm.</p>`,
    fonte: `Calibração da carga: ${PESQUISA}, Seção 5.1.`,
  },
  {
    cap: 'Redes reais',
    titulo: 'Três jeitos de rotear',
    cena: 'rede', estado: { rede: 'geant', carga: '0.7', modo: 'curto', escolher: true, modos: ['curto', 'pl1', 'otimo'] },
    texto: `
      <p>Agora o mapa é seu. Escolha a rede, a carga e o roteamento:</p>
      <p><strong>Caminho mais curto</strong>: cada par manda tudo pelo caminho com menos saltos, sem olhar o congestionamento.</p>
      <p><strong>Equilibrar o uso</strong>: o modelo linear que minimiza o uso do enlace mais cheio.</p>
      <p><strong>Mínimo atraso</strong>: o ótimo do modelo não linear, a menor soma das filas possível.</p>
      <p>Na GÉANT com carga 0,7, o caminho mais curto engarrafa duas vias. Os outros dois cabem na rede, mas com filas bem diferentes: 38,35 contra 20,00 pacotes.</p>`,
    fonte: `Roteamentos equilibrado e ótimo: ${PESQUISA}, Tabela 7 e resultados publicados no repositório. ${CURTO}`,
  },
  {
    cap: 'Redes reais',
    titulo: 'Equilibrar não é o mesmo que minimizar o atraso',
    cena: 'rede', estado: { rede: 'germany50', carga: '0.9', modo: 'pl1', escolher: true, modos: ['curto', 'pl1', 'otimo'] },
    texto: `
      <p>Germany50 com carga 0,9. O roteamento equilibrado cumpre o que promete: nenhuma via passa de 90%.</p>
      <p>Mas 47 das 176 pistas ficam exatamente nesses 90%, e cada uma carrega uma fila de 9 pacotes. A soma chega a 538, contra 117 do mínimo atraso: <strong>360% a mais</strong>.</p>
      <p>Troque para <strong>Mínimo atraso</strong>. O enlace mais cheio continua em 90%, mas quase todos os outros ficam bem abaixo.</p>
      <p>Com carga 0,5 acontece algo curioso nesta rede: até o caminho mais curto (48,55) dá menos fila que o equilibrado (78,35). O modelo que só olha o pior enlace não se importa com os demais.</p>`,
    fonte: `${PESQUISA}, Seção 6.3, Tabela 7 e Figura 2. ${CURTO}`,
  },
  {
    cap: 'Redes reais',
    titulo: 'O Frank-Wolfe, rodando agora',
    cena: 'rede', estado: { rede: 'abilene', carga: '0.7', modo: 'vivo', escolher: true },
    texto: `
      <p>Aperte <strong>Rodar o Frank-Wolfe</strong>. O algoritmo do capítulo 7 roda no seu navegador, na rede e na carga escolhidas.</p>
      <p>O aviso compara, a cada instante, a soma das filas com o ótimo publicado na pesquisa.</p>
      <p>Repare nos dois ritmos. As primeiras iterações tiram quase todo o excesso. Depois o método passa milhares de iterações disputando os últimos décimos de ponto percentual: é a convergência lenta que o gráfico mostrou.</p>
      <p>Com carga 0,9 ele demora bem mais, e na Abilene e na GÉANT para no limite de 20.000 iterações, como na pesquisa.</p>
      <p class="nota">O ponto de partida aqui não é o da pesquisa, que parte da solução do modelo linear. Por isso o número de iterações não é igual ao das tabelas. O critério de parada é o mesmo: folga de 0,01%.</p>`,
    fonte: `Algoritmo reescrito a partir do código da pesquisa (${PESQUISA}, Seção 4.1) e conferido, por testes automáticos, com os ótimos da Tabela 7.`,
  },
];
