// Confere os dados embutidos no site com os números publicados na pesquisa
// (Almeida e Valverde, 2026, Tabelas 1 e 7) e as contas do exemplo dos dois enlaces.
import { describe, expect, it } from 'vitest';
import { REDES, somaDasFilas, utilCaminhoMaisCurto } from './rede';
import { soma, X_OTIMO } from '../cenas/dois';

describe('dados das redes', () => {
  it('tamanhos da Tabela 1', () => {
    expect([REDES.abilene.nos.length, REDES.abilene.cap.length, REDES.abilene.demandas.length]).toEqual([12, 30, 132]);
    expect([REDES.geant.nos.length, REDES.geant.cap.length, REDES.geant.demandas.length]).toEqual([22, 72, 462]);
    expect([REDES.germany50.nos.length, REDES.germany50.cap.length, REDES.germany50.demandas.length]).toEqual([50, 176, 662]);
  });
  it('a soma das filas recalculada das utilizações bate com o Φ* da Tabela 7', () => {
    const tabela7: Record<string, Record<string, number>> = {
      abilene: { '0.5': 11.838247, '0.7': 22.59684, '0.9': 53.091868 },
      geant: { '0.5': 11.316304, '0.7': 20.003895, '0.9': 45.822018 },
      germany50: { '0.5': 37.250168, '0.7': 64.229412, '0.9': 116.937917 },
    };
    for (const [id, cargas] of Object.entries(tabela7)) {
      for (const [rho, phi] of Object.entries(cargas)) {
        expect(somaDasFilas(REDES[id].cargas[rho].utilOtimo)).toBeCloseTo(phi, 3);
        expect(REDES[id].cargas[rho].phiOtimo).toBeCloseTo(phi, 5);
      }
    }
  });
  it('equilibrar o uso (PL1) fica de 64% a 360% acima do ótimo', () => {
    const excessos = Object.values(REDES).flatMap(r => Object.values(r.cargas).map(c => c.phiPl1 / c.phiOtimo - 1));
    expect(Math.min(...excessos)).toBeCloseTo(0.636, 3);
    expect(Math.max(...excessos)).toBeCloseTo(3.605, 3);
  });
  it('na Abilene com carga 0,5 o caminho mais curto estoura a capacidade e o ótimo fica em 53%', () => {
    const curto = utilCaminhoMaisCurto(REDES.abilene, '0.5');
    expect(curto.filter(u => u >= 1).length).toBeGreaterThan(0);
    expect(Math.max(...REDES.abilene.cargas['0.5'].utilOtimo)).toBeCloseTo(0.5307, 4);
  });
});

describe('dois enlaces', () => {
  it('1,50, 1,33 e 1,24', () => {
    expect(soma(6)).toBeCloseTo(1.5, 10);
    expect(soma(4)).toBeCloseTo(4 / 3, 10);
    expect(X_OTIMO).toBeCloseTo(4.7279, 4);
    expect(soma(X_OTIMO)).toBeCloseTo(1.238, 3);
  });
  it('no ótimo os custos marginais se igualam', () => {
    const f2 = 6 - X_OTIMO;
    expect(10 / (10 - X_OTIMO) ** 2).toBeCloseTo(5 / (5 - f2) ** 2, 10);
    expect(10 / (10 - X_OTIMO) ** 2).toBeCloseTo(0.36, 2);
  });
});
