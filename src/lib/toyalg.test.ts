import { describe, expect, it } from 'vitest';
import { OTIMO, phi } from './toy';
import { equilibrado, frankWolfe, sumt } from './toyalg';

describe('Frank-Wolfe na rede pequena', () => {
  const passos = frankWolfe([4, 0], 400);
  it('o custo nunca sobe e a folga sempre cobre o erro', () => {
    for (let k = 1; k < passos.length; k++) expect(passos[k].phi).toBeLessThanOrEqual(passos[k - 1].phi + 1e-12);
    for (const p of passos) expect(p.folga).toBeGreaterThanOrEqual(p.phi - OTIMO.phi - 1e-9);
  });
  it('chega perto do ótimo, mas devagar', () => {
    expect(passos[400].phi - OTIMO.phi).toBeLessThan(1e-3);
    console.log('FW erro em k = 1, 5, 20, 100, 400:', [1, 5, 20, 100, 400].map(k => (passos[k].phi - OTIMO.phi).toExponential(2)).join('  '),
      '| primeiro passo: rota', passos[0].rota, 'λ', passos[0].passo.toFixed(3), 'marg', passos[0].marg.map(v => v.toFixed(3)).join(' '));
  });
});

describe('SUMT na rede pequena', () => {
  const passos = sumt([3.2, 0.4], 7);
  it('cada subproblema respeita a cota μ·n e o último está no ótimo', () => {
    for (const p of passos) expect(p.phi - OTIMO.phi).toBeLessThanOrEqual(p.cota + 1e-9);
    expect(passos.at(-1)!.phi).toBeCloseTo(OTIMO.phi, 5);
    console.log('SUMT:', passos.map(p => `μ=${p.mu.toExponential(1)} newton=${p.caminho.length - 1} erro=${(p.phi - OTIMO.phi).toExponential(1)}`).join(' | '));
  });
});

describe('mínima utilização máxima na rede pequena', () => {
  it('fica acima do ótimo', () => {
    const e = equilibrado();
    expect(e.alfa).toBeCloseTo(4 / 19, 10);
    expect(e.phi).toBeGreaterThan(OTIMO.phi);
    expect(e.phi).toBeCloseTo(phi(e.x[0], e.x[1]), 12);
    console.log('PL1 toy: phi', e.phi.toFixed(4), 'excesso', ((e.phi / OTIMO.phi - 1) * 100).toFixed(1) + '%');
  });
});
