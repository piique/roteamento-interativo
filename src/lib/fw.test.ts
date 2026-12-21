import { describe, expect, it } from 'vitest';
import { REDES } from './rede';
import { FrankWolfe } from './fw';

// Confere o Frank-Wolfe do navegador com os ótimos Φ* publicados na pesquisa (Tabela 7).
describe('Frank-Wolfe nas redes reais', () => {
  for (const id of ['abilene', 'geant', 'germany50']) for (const carga of ['0.5', '0.7', '0.9']) {
    it(`${id}, carga ${carga}: parte de um ponto viável e desce em direção ao Φ* da pesquisa`, () => {
      const rede = REDES[id], otimo = rede.cargas[carga].phiOtimo;
      const t0 = performance.now();
      const fw = new FrankWolfe(rede, carga);
      const phi0 = fw.phi;
      expect(Math.max(...fw.util())).toBeLessThan(1);
      expect(fw.residuo()).toBeLessThan(1e-9);
      const N = carga === '0.9' ? 3000 : 600, LIMITE = carga === '0.9' ? 0.05 : 0.01;
      let anterior = fw.phi;
      for (let k = 0; k < N; k++) {
        fw.passo();
        expect(fw.phi).toBeLessThanOrEqual(anterior * (1 + 1e-12));
        anterior = fw.phi;
        // a folga de dualidade cerca o ótimo: Φ − folga ≤ Φ* ≤ Φ
        expect(fw.phi).toBeGreaterThanOrEqual(otimo * (1 - 1e-9));
        expect(fw.phi - fw.folga).toBeLessThanOrEqual(otimo * (1 + 1e-9));
      }
      expect(fw.residuo()).toBeLessThan(1e-9);
      const erro = fw.phi / otimo - 1;
      expect(erro).toBeLessThan(LIMITE);
      console.log(`${id} ${carga}: inicial ${fw.iteracoesIniciais} it, Φ0 ${phi0.toFixed(2)}, erro após ${N}: ${(erro * 100).toFixed(3)}%, ${((performance.now() - t0) / (N + fw.iteracoesIniciais)).toFixed(3)} ms/it`);
    });
  }
});
