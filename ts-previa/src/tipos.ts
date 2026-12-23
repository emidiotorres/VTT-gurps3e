/** Tipos do jogo. O TypeScript confere estes nomes antes de o site ir ao ar. */
export type Atributo = 'ST' | 'DX' | 'IQ' | 'HT';
export type TipoPericia = 'F' | 'M';
export type Dificuldade = 'F' | 'M' | 'D' | 'MD';
export type Local = 'cabeca' | 'tronco' | 'bracos' | 'maos' | 'pernas' | 'pes';
export type TipoDano = 'corte' | 'cont' | 'perf';
export type Tela = 'inicio' | 'ficha' | 'mesa';

export interface Dano { dados: number; mod: number }
export interface Pericia { nome: string; tipo: TipoPericia; dif: Dificuldade; base: Atributo; nivel: number }
export interface Traco { nome: string; custo: number; nota?: string }
export interface Protecao { nome: string; rd: number; dp: number }
export interface Ataque { rotulo: string; base: 'GDP' | 'BAL'; mod: number; tipo: TipoDano }
export interface Arma { nome: string; pericia: string; ataques: Ataque[]; nhFixo?: number }

export interface Personagem {
  nome: string; raca: string; idade: number; pontos: number;
  aparencia: string;
  atributos: Record<Atributo, number>;
  pericias: Pericia[];
  vantagens: Traco[];
  desvantagens: Traco[];
  peculiaridades: string[];
  armadura: Record<Local, Protecao>;
  escudo: { nome: string; dp: number };
  armas: Arma[];
  pesoKg: number;
  reflexos: boolean;
}

export interface Derivados {
  pv: number; pf: number; velocidade: number; deslocamento: number; carga: string;
  esquiva: number; aparar: number; bloqueio: number;
  gdp: Dano; bal: Dano; gastos: number;
}

export interface Rolagem { faces: number[]; total: number; titulo: string; detalhe: string; tom: 'bom' | 'mau' | 'neutro' }
