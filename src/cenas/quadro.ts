// Cena mais simples: um quadro com conteúdo fixo (uma fórmula, um esquema).
import type { Cena, FabricaDeCena } from '../motor';

export const cenaQuadro: FabricaDeCena = (el): Cena => {
  const raiz = document.createElement('div');
  raiz.className = 'cena cena-quadro';
  el.appendChild(raiz);
  return {
    atualiza(estado: { html?: string }) { raiz.innerHTML = estado.html ?? ''; },
    destroi() {},
  };
};
