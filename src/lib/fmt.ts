// Números no padrão brasileiro (vírgula decimal).
export function num(x: number, casas = 2): string {
  return x.toLocaleString('pt-BR', { minimumFractionDigits: casas, maximumFractionDigits: casas });
}
export function pct(x: number, casas = 0): string {
  return num(x * 100, casas) + '%';
}
