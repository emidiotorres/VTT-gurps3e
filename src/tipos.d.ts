/* Tipos do VTT GURPS 3e. Este arquivo só existe para o verificador: não gera nenhum código. */

/* ---------- Regras: o que entra (a ficha) ---------- */
type Atributo = 'ST' | 'DX' | 'IQ' | 'HT';
type Atributos = Record<Atributo, number>;
type TipoPericia = 'F' | 'M';
type Dificuldade = 'F' | 'M' | 'D' | 'MD';
type Local = 'cabeca' | 'tronco' | 'bracos' | 'pernas' | 'maos' | 'pes';
type TipoTraco = 'adv' | 'dis';

/** Dano em dados: d dados de seis faces, mais m. */
interface Dado { d: number; m: number }

/** Vantagem ou desvantagem marcada na ficha. */
interface TracoNaFicha {
  id: string; k: string; opt?: number; lv?: number; type?: number; cost?: number; note?: string; n?: string;
  racial?: boolean; campaignDis?: boolean; school?: string; cnh?: number; cfr?: number; crl?: number;
}
/** Vantagem ou desvantagem do livro. */
interface TracoDoLivro {
  k: string; n: string; c?: number; lv?: number; max?: number; v?: [number, number];
  opts?: { l: string; c: number; mult?: number }[];
  types?: { a: number; b: number; school?: boolean; [x: string]: any }[];
  am?: boolean; contact?: boolean; dyn?: 'lit' | 'illit'; psiSide?: number; sup?: boolean; plugin?: string; [x: string]: any;
}
interface PericiaNaFicha {
  id: string; n: string; t: TipoPericia; d: Dificuldade; base: string; i: number; spec?: string;
  lang?: boolean; native?: boolean; offhand?: boolean; custom?: boolean; racialGrant?: boolean; grantI?: number;
}
interface PericiaDoLivro {
  k: string; n: string; t: TipoPericia; d: Dificuldade; base: string; spec: boolean; lang: boolean; parry23: boolean;
  offhand: boolean; cine: boolean; plugin: string | null; psi?: string; pre?: string | null; pg?: number;
}
interface ManobraNaFicha { id: string; n?: string; base: string; pen: number; lv: number; d: 'M' | 'D'; max?: string }
interface MagicaNaFicha { id: string; n: string; i: number; spec?: string }
interface ArmaNaFicha { id: string; k: string; q?: string; qty?: number; [x: string]: any }
interface ItemNaFicha { id: string; name: string; qty: number; kg: number; cost: number; carried?: boolean; [x: string]: any }
interface PoderNaFicha { id: string; k: string; lv: number; mods: any[]; sk?: number; custom?: { n?: string; cn?: number; t?: string } }
interface CyberNaFicha { id: string; k: string; lv: number; perm: boolean; opt?: number; m?: number; p?: number; note?: string }
interface RacaNaFicha { k: string; off: string[]; gm: number }

interface Campanha { points: number; disLimit: number; quirkLimit: number; nhCap: number; wealth: number; races: string[] | null; [regra: string]: any }

interface Ficha {
  version: number;
  meta: { nome: string; jogador: string; raca: string; idade: string; altura: string; peso: string; aparencia: string; historia: string; foto?: string; [x: string]: any };
  campaign: Campanha;
  attrs: Atributos;
  advantages: TracoNaFicha[]; disadvantages: TracoNaFicha[]; quirks: string[];
  skills: PericiaNaFicha[]; maneuvers?: ManobraNaFicha[]; spells: MagicaNaFicha[];
  armor: Record<Local, number>; shield: number; weapons: ArmaNaFicha[]; items: ItemNaFicha[];
  powers?: PoderNaFicha[]; cyber?: CyberNaFicha[];
  race: RacaNaFicha; plugins: Record<string, boolean>;
  [extra: string]: any;
}

/* ---------- Regras: o que sai (a ficha calculada) ---------- */
interface PericiaCalculada {
  id: string; base: string; name: string; points: number; nh: number; nhText?: string; rel: number; bonus: number; rbonus: number;
  label: string; capped: boolean; racial: boolean; over: boolean; def: (Partial<PericiaDoLivro> & { lang?: boolean }) | null;
}
interface ManobraCalculada { id: string; points: number; nh: number | null; base: number | null }
interface MagicaCalculada {
  id: string; name: string; points: number; nh: number; missing: string[]; unsure: string[]; sp?: MagicaDoLivro; d?: Dificuldade;
  am?: number; base?: number; rel?: number; cast?: number | null; doubled?: boolean; over?: boolean;
}
interface PecaDeArmadura { n: string; dp: number; rd: number; cost: number; kg: number; obs: string; rdTotal?: number; rdRace?: number }
interface QualidadeDaArma { q: string; kind: string; options: string[]; mult: number; multTxt: string; dmg: number; range: number; nota: string; short: string }
interface ArmaCalculada {
  id: string; def: any; qty: number; ranged: boolean; ql: QualidadeDaArma; unit: number;
  nh?: number | null; isDefault?: boolean; dmg?: string; half?: string; max?: string; parry?: number | null; stLow?: boolean; modes?: any[];
}
interface EfeitosDeRaca {
  pf: number; pv: number; rd: number; rdHead: number; move: number; audicao: number; dp: number; stMult: number; enc: number[] | null;
  skills: { names: string[]; v: number }[]; grants: { n: string; rel: number; spec?: string }[]; limit: any; langCap: boolean;
}
interface RacaAplicada {
  def: any; attrMods: Atributos; adv: TracoNaFicha[]; dis: TracoNaFicha[]; quirks: { id: string; text: string }[];
  fx: EfeitosDeRaca; comps: any[]; specials: any[]; total: number; lump: number;
}
interface EquipamentoCalculado {
  weight: number; cost: number; armor: Record<Local, PecaDeArmadura>; armorDP: number;
  shield: { n: string; dp: number; cost: number; kg: number; rdpv: string; skill: string }; shieldDP: number; weapons: ArmaCalculada[];
}
interface Pontos {
  attrs: number; adv: number; dis: number; quirks: number; quirkCount: number; skills: number; spells: number; powers: number; cyber: number; race: number;
  spent?: number; left?: number; disForLimit?: number; disOver?: boolean; quirkOver?: boolean;
}
interface FichaCalculada extends EquipamentoCalculado {
  race: RacaAplicada; final: Atributos; effState: Ficha; attrCost: Atributos;
  reflexos: number; pv: number; pf: number; vontade: number; visao: number; audicao: number; olfato: number; rijeza: number;
  speed: number; dmg: { gdp: Dado; bal: Dado }; magery: number; amType: number; amSchool: string | null; meBonus: number;
  skills: PericiaCalculada[]; maneuvers: ManobraCalculada[]; spells: MagicaCalculada[]; powers: any; cyber: any;
  corridaBonus: number; moveBase: number; move: number; enc: number; overLimit: boolean; encTable: { n: string; kg: number; i: number; move: number }[];
  dpTotal: number; esquiva: number; literate: boolean; points: Pontos; racialAM: number; wealthMult: number; money: number; moneyLeft: number;
  parries: { n: string; v: number }[]; unarmed: { n: string; nh: number; dmg: string; t: string }[]; handParry: number | null;
  bestParry: { n: string; v: number } | null; block: number | null; blockNH?: number | null; blockDefault?: boolean;
}

/* ---------- Magia ---------- */
interface MagicaDoLivro {
  n: string; vh: boolean; c: any; e: string; tags: string[]; t: any; d: any; cost: any; pre: any; pg: any; src: any; spec: boolean; key: string;
}
interface ContextoDeMagia { state: Ficha; out: FichaCalculada; known: Map<string, { d: MagicaDoLivro; inst: MagicaNaFicha }>; schoolCount: Record<string, number>; magery: number }
/** ok = null quer dizer "não dá para conferir sozinho". */
interface Requisito { ok: boolean | null; label: string }
interface MotorDeMagia {
  parse(pre: string): string[][][];
  ctx(state: Ficha, out: FichaCalculada): ContextoDeMagia;
  atom(a: string, C: ContextoDeMagia): Requisito;
  check(sp: MagicaDoLivro, C: ContextoDeMagia): { ok: boolean; missing: string[]; unsure: string[]; freed?: boolean };
  amFor?(sp: MagicaDoLivro, inst: MagicaNaFicha, out: FichaCalculada): number;
  isAdvanced?(sp: MagicaDoLivro, depth?: number): boolean;
  MANA?: Record<string, { l: string; mod: number | null; all: boolean }>;
  evaluateAll?(state: Ficha, out: FichaCalculada): MagicaCalculada[];
}

/* ---------- Banco de dados (pasta data/) ---------- */
interface BancoDeDados {
  advantages: TracoDoLivro[]; disadvantages: TracoDoLivro[]; skillsRaw: string[]; skills: PericiaDoLivro[]; spellsRaw: any[][]; spells: MagicaDoLivro[];
  [lista: string]: any;
}

/* ---------- Campanha ---------- */
/** Regra opcional do Mestre: caixa de marcar, lista de escolha (sel), raças ou texto de consulta. */
interface RegraOpcional { k?: string; l?: string; d?: string; sel?: string[][]; races?: any; consult?: any; [x: string]: any }
interface GrupoDeRegras { g: string; plugin?: string; items: RegraOpcional[]; [x: string]: any }

/** Recompensa de um personagem numa sessão encerrada. */
interface Recompensa { pts?: number | string; itens?: string; [x: string]: any }

/** Item do arsenal: arma, armadura, mágica ou objeto criado pelo Mestre. */
interface ItemDoArsenal { id: string; kind: string; n: string; kg: number; $: number; obs: string; [campo: string]: any }

/* ---------- Tela ---------- */
/** Efeitos visuais (effects.ts completa este objeto depois de criá-lo). */
interface EfeitosVisuais { readonly mode: string; [x: string]: any }
/** Elemento da página: campo, botão ou janela. */
interface Campo extends HTMLElement { value?: any; checked?: boolean; files?: FileList; disabled?: boolean; type?: string; showModal?(): void; close?(): void; [x: string]: any }

interface EventTarget { closest?(seletor: string): any; matches?: any; value?: any; checked?: any; files?: any; [x: string]: any }
interface Window { GURPS_DADOS?: any; supabase?: any }

/* ---------- Gerador de personagens (gerador.ts e magos.ts) ---------- */
/** d = descrição curta; escolas ('*' = qualquer); quantas = peso da quantidade de mágicas; so = NH alvo de quem tem uma mágica só. */
interface PlanoDeMago {
  d: string; escolas: string[]; quantas: number; assina: string[][]; uma?: boolean; so?: number; raso?: boolean; sorteia?: number; amMax?: number;
  sobe?: number; min?: number; tec?: boolean; idade?: [number, number]; quer?: string[];
}
interface TipoDoGerador {
  n: string; g: 'medieval' | 'moderno' | 'mago'; at: [number, number, number, number]; tem?: string[]; adv: string[]; dis: string[]; disCerta?: string[];
  pf: string[]; po: string[]; armas: string[][]; escudo?: number; arm: number; itens?: [string, number, number][]; letrado?: boolean; fogo?: boolean; livro?: string; mago?: PlanoDeMago;
}
