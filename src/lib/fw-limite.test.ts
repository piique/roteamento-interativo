import { it, expect } from 'vitest';
import { REDES } from './rede';
import { FrankWolfe } from './fw';
// Quantas iterações o Frank-Wolfe do site leva até a folga de 0,01% (limite de 20.000, como na pesquisa).
it('iterações até a parada, por instância', () => {
  for (const id of ['abilene', 'geant', 'germany50']) for (const carga of ['0.5', '0.7', '0.9']) {
    const fw = new FrankWolfe(REDES[id], carga);
    const t0 = performance.now();
    while (fw.folga > 1e-4 * fw.phi && fw.k < 20000) fw.passo();
    console.log(id, carga, 'parou em', fw.k, 'erro', (fw.phi / REDES[id].cargas[carga].phiOtimo - 1).toExponential(2), ((performance.now() - t0) / 1000).toFixed(1) + 's');
    expect(fw.phi).toBeGreaterThanOrEqual(REDES[id].cargas[carga].phiOtimo * (1 - 1e-9));
    // como na Tabela 2 da pesquisa: só a Abilene e a GÉANT com carga 0,9 esgotam as 20.000 iterações
    expect(fw.k >= 20000).toBe(carga === '0.9' && id !== 'germany50');
  }
}, 300000);
