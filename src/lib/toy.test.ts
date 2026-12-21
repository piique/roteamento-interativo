import { describe, expect, it } from 'vitest';
import { DEMANDA, OTIMO, marginais, phi } from './toy';

describe('rede pequena (três rotas)', () => {
  it('os cantos: tudo direto 4, tudo por C 2, tudo por D 4', () => {
    expect(phi(4, 0)).toBeCloseTo(4, 10);
    expect(phi(0, 4)).toBeCloseTo(2, 10);
    expect(phi(0, 0)).toBeCloseTo(4, 10);
  });
  it('o ótimo da bisseção bate com uma busca em grade e iguala os custos marginais', () => {
    let melhor = Infinity;
    for (let i = 0; i <= 400; i++) for (let j = 0; i + j <= 400; j++) melhor = Math.min(melhor, phi((DEMANDA * i) / 400, (DEMANDA * j) / 400));
    expect(OTIMO.phi).toBeLessThanOrEqual(melhor + 1e-9);
    expect(OTIMO.phi).toBeCloseTo(melhor, 3);
    expect(OTIMO.direto + OTIMO.viaC + OTIMO.viaD).toBeCloseTo(DEMANDA, 9);
    const m = marginais(OTIMO.direto, OTIMO.viaC);
    expect(m[0]).toBeCloseTo(m[1], 6);
    expect(m[1]).toBeCloseTo(m[2], 6);
  });
});
