// As bolinhas da cena de convexidade precisam mesmo chegar ao ótimo, de qualquer ponto de partida.
import { describe, expect, it } from 'vitest';
import { DEMANDA, OTIMO, phi } from '../lib/toy';
import { passoMorroAbaixo } from './descida';

describe('descida das bolinhas', () => {
  it('de nove pontos espalhados, todas chegam ao mesmo vale', () => {
    const f = (b0: number, b1: number) => phi(DEMANDA * b0, DEMANDA * b1);
    let maxPassos = 0;
    for (let i = 0; i < 9; i++) {
      const a = ((i * 0.618034 + 0.11) % 1) * 0.9 + 0.03, b = ((i * 0.754878 + 0.37) % 1) * 0.9 + 0.03;
      const p = (a + b > 0.97 ? [0.97 - a, 0.97 - b] : [a, b]).map(v => Math.max(0.02, v)) as [number, number];
      let n = 0;
      while (passoMorroAbaixo(f, p) && n < 100000) n++;
      maxPassos = Math.max(maxPassos, n);
      expect(f(p[0], p[1])).toBeCloseTo(OTIMO.phi, 3);
    }
    expect(maxPassos).toBeLessThan(1500); // a 4 passos por quadro, a animação dura poucos segundos
  });
});
