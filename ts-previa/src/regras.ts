import type { Atributo, Dano, Derivados, Personagem, Pericia, Rolagem } from './tipos.js';

const CUSTO: Record<number, number> = { 1: -80, 2: -70, 3: -60, 4: -50, 5: -40, 6: -30, 7: -20, 8: -15, 9: -10, 10: 0, 11: 10, 12: 20, 13: 30, 14: 45, 15: 60, 16: 80, 17: 100, 18: 125, 19: 150, 20: 175 };
const DANO_BAIXO: Record<number, [number, number]> = { 5: [-5, -5], 6: [-4, -4], 7: [-3, -3], 8: [-3, -2], 9: [-2, -1], 10: [-2, 0] };
const CARGA: readonly (readonly [string, number])[] = [['nenhuma', 1], ['leve', 2], ['média', 3], ['pesada', 6], ['muito pesada', 10]];
const AJUSTE = { F: 1, M: 2, D: 3, MD: 4 } as const;

export const custoAtributo = (v: number): number => CUSTO[v] ?? 175 + 25 * (v - 20);

function passo(i: number): Dano {
  return { dados: 1 + Math.floor((i + 1) / 4), mod: (((i + 1) % 4) + 4) % 4 - 1 };
}
export function danoBasico(st: number): { gdp: Dano; bal: Dano } {
  const baixo = DANO_BAIXO[st];
  if (baixo) return { gdp: { dados: 1, mod: baixo[0] }, bal: { dados: 1, mod: baixo[1] } };
  return { gdp: passo(Math.floor((st - 11) / 2) - 1), bal: passo(st - 10) };
}
export const somar = (d: Dano, n: number): Dano => ({ dados: d.dados, mod: d.mod + n });
export const escreverDano = (d: Dano): string => `${d.dados}D${d.mod > 0 ? '+' + d.mod : d.mod < 0 ? '−' + -d.mod : ''}`;

export function custoPericia(p: Pericia): number {
  if (p.nivel <= 3) return [0.5, 1, 2, 4][p.nivel] ?? 0;
  if (p.tipo === 'F') return 8 * (p.nivel - 3);
  return p.dif === 'MD' ? 4 * (p.nivel - 2) : 2 * (p.nivel - 1);
}
export const nh = (h: Personagem, p: Pericia): number => h.atributos[p.base] + p.nivel - AJUSTE[p.dif];
export function nhPorNome(h: Personagem, nome: string): number {
  const p = h.pericias.find(x => x.nome === nome);
  return p ? nh(h, p) : 0;
}

export function derivar(h: Personagem): Derivados {
  const a = h.atributos;
  const velocidade = (a.DX + a.HT) / 4;
  const achada = CARGA.findIndex(([, f]) => h.pesoKg <= a.ST * f);
  const nivel = achada < 0 ? 4 : achada;
  const deslocamento = Math.max(0, Math.floor(velocidade + nhPorNome(h, 'Corrida') / 8) - nivel);
  const dp = h.armadura.tronco.dp + h.escudo.dp;
  const reflexos = h.reflexos ? 1 : 0;
  const defesa = (n: number): number => Math.floor(n / 2) + dp + reflexos;
  const soma = (l: { custo: number }[]): number => l.reduce((t, x) => t + x.custo, 0);
  const gastos = (Object.keys(a) as Atributo[]).reduce((t, k) => t + custoAtributo(a[k]), 0)
    + soma(h.vantagens) + soma(h.desvantagens) - h.peculiaridades.length
    + h.pericias.reduce((t, p) => t + custoPericia(p), 0);
  return {
    pv: a.HT, pf: a.ST, velocidade, deslocamento, carga: CARGA[nivel]?.[0] ?? '',
    esquiva: deslocamento + dp + reflexos,
    aparar: defesa(nhPorNome(h, 'Espadas de Lâmina Larga')), bloqueio: defesa(nhPorNome(h, 'Escudo')),
    ...danoBasico(a.ST), gastos,
  };
}

/** Chance (%) de sucesso em 3D: 3 e 4 sempre passam, 17 e 18 sempre falham. */
export function chance(alvo: number): number {
  const limite = Math.min(16, Math.max(4, alvo));
  let bons = 0;
  for (let i = 1; i <= 6; i++) for (let j = 1; j <= 6; j++) for (let k = 1; k <= 6; k++) if (i + j + k <= limite) bons++;
  return Math.round((bons / 216) * 100);
}
export const lancar = (n: number): number[] => Array.from({ length: n }, () => 1 + Math.floor(Math.random() * 6));
const total = (f: number[]): number => f.reduce((a, b) => a + b, 0);

export function testar(nome: string, alvo: number): Rolagem & { passou: boolean } {
  const faces = lancar(3), t = total(faces);
  const passou = t <= 4 || (t < 17 && t <= alvo);
  const critico = passou ? t <= 4 || (t === 5 && alvo >= 15) || (t === 6 && alvo >= 16)
                         : t === 18 || (t === 17 && alvo < 16) || t >= alvo + 10;
  const margem = Math.abs(alvo - t);
  const texto = (passou ? 'Sucesso' : 'Falha') + (critico ? (passou ? ' decisivo' : ' crítica') : ` por ${margem}`);
  return { faces, total: t, passou, titulo: `${t} em ${nome}`, detalhe: `${texto}. Precisava de ${alvo} ou menos.`, tom: passou ? 'bom' : 'mau' };
}
export function rolarDano(nome: string, d: Dano, tipo: string): Rolagem {
  const faces = lancar(d.dados), t = Math.max(tipo === 'cont' ? 0 : 1, total(faces) + d.mod);
  return { faces, total: t, titulo: `${t} de dano (${tipo})`, detalhe: `${nome}: ${escreverDano(d)}.`, tom: 'neutro' };
}
