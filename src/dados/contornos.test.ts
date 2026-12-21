import { describe, expect, it } from 'vitest';
import { REDES } from '../lib/rede';
import { CONTORNOS } from './contornos';

// O contorno é um desenho simplificado, mas nenhuma cidade da rede pode cair fora dele.
// Exceção: Nova York e Israel, na GÉANT, que ficam fora da Europa (e são desenhados deslocados).
const FORA_DO_MAPA = new Set(['ny1.ny', 'il1.il']);
function dentro(pol: [number, number][], x: number, y: number): boolean {
  let d = false;
  for (let i = 0, j = pol.length - 1; i < pol.length; j = i++) {
    const [xi, yi] = pol[i], [xj, yj] = pol[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) d = !d;
  }
  return d;
}
describe('contornos dos mapas', () => {
  for (const id of Object.keys(CONTORNOS)) it(`todos os nós da rede ${id} ficam dentro do contorno`, () => {
    const fora = REDES[id].nos.filter(n => !FORA_DO_MAPA.has(n.id) && !CONTORNOS[id].some(pol => dentro(pol, n.lon, n.lat))).map(n => `${n.id} (${n.lon}, ${n.lat})`);
    expect(fora).toEqual([]);
  });
});
