"use strict";
/* Banco de dados: monta o DB a partir dos arquivos de data/ (perícias, poderes, cyberware, armaduras, magias) */
/* ==========================================================================
   BANCO DE DADOS DO MÓDULO BÁSICO (GURPS 3ª edição, ed. brasileira)
   Fonte: PDF do Módulo Básico (prevalece) + planilha da mesa como complemento.
   ========================================================================== */
/* const DB = {} fica em app.js. As listas vêm dos arquivos de data/ (advantages, disadvantages, skills, spells,
   equipment, powers, cyberware e fantasy .json); os comentários abaixo explicam o formato de cada uma. */

/* Vantagens. c = custo fixo | lv = custo por nível (max) | opts = níveis/opções | v = custo variável [min,max] */

/* Desvantagens (custos negativos). */

/* Perícias: "Nome|Tipo|Dificuldade|flags". Tipo F=Física M=Mental. Dif F,M,D,MD.
   flags: HT = baseada em HT; * = exige especialização; L = língua; P = apara 2/3. */
DB.skills = DB.skillsRaw.map((s): PericiaDoLivro => {
  const [n,t,d,f=''] = s.split('|') as [string, TipoPericia, Dificuldade, string?];
  return { k: n, n, t, d, base: f.includes('HT') ? 'HT' : (t === 'F' ? 'DX' : 'IQ'),
           spec: f.includes('*'), lang: f.includes('L'), parry23: f.includes('P'), offhand: f.includes('O'), cine: /C/.test(f.split('@')[0]),
           plugin: (f.match(/@(\w+)/g) || []).map(x => x.slice(1)).join('|') || null };
});

/* ==========================================================================
   GURPS Psiquismo: os nove Poderes (pág. 6) e as perícias de cada um (págs. 10–27).
   Todas as perícias psíquicas são Mental/Difícil, baseadas em IQ, e só podem ser
   aprendidas por quem tem pelo menos 1 nível no Poder (pág. 6). pre = pré-requisito.
   ========================================================================== */
/* Ampliações e limitações (págs. 27–30). Somam-se antes de aplicar; desconto máximo −75%. */
DB.psiPowers.forEach(P => P.skills.forEach(([n, pre, spec]) => {
  DB.skills.push({ k:n, n, t:'M', d:'D', base:'IQ', spec:!!spec, lang:false, parry23:false, offhand:false, cine:false, plugin:'psiquismo', psi:P.k, pre:pre || null, pg:P.pg });
}));
function findPsiPower(k: string): any { return DB.psiPowers.find(p => p.k === k) || null; }
/* GURPS Supers: super-poderes (págs. 55–65). Custo = Potência × CN (Morfose: 40 no 1º nível, 3 nos demais).
   A perícia de cada poder usa a coluna M/MD (pág. 28), com IQ nos poderes mentais e DX nos físicos. */
/* Ampliações e limitações do Supers (págs. 49–54). As de valor variável entram com −10%: ajuste a porcentagem conforme o livro. */
function findSuperPower(k: string): any { return DB.superPowers.find(p => p.k === k) || null; }
function powerDef(pw: PoderNaFicha | null): any {
  if (!pw) return null;
  if (pw.k === 'custom') { const c = pw.custom || {}; return { k:'custom', n:(c.n || '').trim() || 'Poder personalizado', cn:Math.max(0, Number(c.cn) || 0), t:['M','F','V'].includes(c.t) ? c.t : 'M', a:'', pg:33, custom:true, sup:true }; }
  const p = findPsiPower(pw.k); if (p) return p;
  const s = findSuperPower(pw.k); return s ? Object.assign({ sup:true }, s) : null;
}
function powerLabel(r: any): string {
  if (!r.sup) return `${r.def.n} ${r.lv}`;
  return r.skill && r.skill.nh !== null ? `${r.def.n}-${r.skill.nh} (${r.lv})` : `${r.def.n} (${r.lv})`;
}
const PsiEngine = {
  modPct(pw: PoderNaFicha): number { const t = (pw.mods || []).reduce((a, m) => a + (Number(m.p) || 0), 0); return Math.max(-75, t); },
  baseCost(def: any, lv: number, camp: Campanha): number {
    if (def.sup) return def.first ? def.first + def.cn * (lv - 1) : def.cn * lv;
    const T = parseInt(camp.psiDouble, 10) || 0;
    if (T > 0 && lv > T) return def.c * T + 2 * def.c * (lv - T);
    return def.c * lv;
  },
  cost(pw: PoderNaFicha, camp: Campanha): number { const def = powerDef(pw); if (!def) return 0; const b = this.baseCost(def, Math.max(1, pw.lv || 1), camp); return Math.ceil(b * (1 + this.modPct(pw) / 100) - 1e-9); },
  /* Perícia do super-poder: passo i como nas perícias (0 = atributo−4, ½ ponto; 4 = atributo, 8 pontos). */
  skill(pw: PoderNaFicha, def: any, attrs: Atributos) {
    if (!def.sup || def.t === 'V') return null;
    const i = Number.isFinite(+pw.sk) ? Math.round(+pw.sk) : -1, attr = def.t === 'F' ? 'DX' : 'IQ';
    if (i < 0) return { i, attr, points:0, nh:null, label:'—' };
    const rel = i - 4;
    return { i, attr, points: SkillsEngine.costAt('M', 'MD', i), nh: (attrs[attr] || 10) + rel, label: attr + (rel > 0 ? '+' + rel : rel < 0 ? String(rel) : '') };
  },
  evaluate(state: Ficha, out: FichaCalculada) {
    const camp = state.campaign, psiOn = PluginsManager.isActive(state, 'psiquismo'), supOn = PluginsManager.isActive(state, 'supers');
    const list = (state.powers || []).filter(pw => { const d = powerDef(pw); return d && (d.sup ? supOn : psiOn); });
    const attrs = out.final || state.attrs;
    const res = list.map(pw => {
      const def = powerDef(pw), lv = Math.max(1, pw.lv || 1), warn = [];
      let skills = [], sk = null;
      if (!def.sup) {
        const cap = parseInt(camp.psiCap, 10) || 0;
        if (cap > 0 && lv > cap) warn.push(`Potência acima do teto da campanha (${cap})`);
        if (camp.psiMax25 && lv > 25) warn.push('Potência acima de 25 na criação (pág. 87)');
        if (pw.k !== 'antipsi' && list.some(x => x.k === 'antipsi')) warn.push('Quem tem Antipsi não pode ter outros poderes (pág. 6)');
        skills = (out.skills || []).filter(s => s.def && s.def.psi === pw.k);
        if (camp.psiMax25) skills.forEach(s => { if (s.nh > 25) warn.push(`${s.name} acima de NH 25 na criação (pág. 87)`); });
      } else {
        sk = this.skill(pw, def, attrs);
        if (sk && sk.nh !== null && camp.nhCap > 0 && sk.nh > camp.nhCap) warn.push(`NH acima do máximo da campanha (${camp.nhCap})`);
        if (def.custom && !def.cn) warn.push('Informe o custo por nível (CN)');
      }
      const powerPts = this.cost(pw, camp);
      return { id: pw.id, def, lv, pct: this.modPct(pw), powerPts, points: powerPts + (sk ? sk.points : 0), skill: sk, skills, warn, sup: !!def.sup };
    });
    const unusualPsi = res.some(r => !r.sup) ? (parseInt(camp.psiUnusual, 10) || 0) : 0;
    const supTrait = supOn && state.advantages.concat(state.disadvantages).some(a => { const d = findTrait(a.k); return d && d.sup && !a.racial; });
    const unusualSup = (res.some(r => r.sup) || supTrait) ? (parseInt(camp.supUnusual, 10) || 0) : 0;
    return { list: res, unusual: unusualPsi + unusualSup, unusualPsi, unusualSup, total: res.reduce((t, r) => t + r.points, 0) + unusualPsi + unusualSup };
  }
};

/* GURPS Cyberpunk: cyberware (págs. 30–41). m0/mL = dinheiro fixo/por nível; p0/pL = pontos fixos/por nível. */
function findCyber(k: string): any { return DB.cyberware.find(c => c.k === k) || null; }
const CyberEngine = {
  pipMoney(n: number): number { let t = 0; for (let i = 1; i <= n; i++) t += i <= 8 ? 2000 : i <= 20 ? 5000 : 10000; return t; },
  base(c: CyberNaFicha): { money: number; pts: number } { const def = findCyber(c.k); if (!def) return { money:0, pts:0 };
    const lv = def.mL || def.pL || def.pip ? Math.max(1, c.lv || 1) : 1;
    if (def.opts) { const o = def.opts[c.opt || 0] || def.opts[0]; return { money:o.m, pts:o.p }; }
    if (def.var) return { money: Number.isFinite(+c.m) ? +c.m : def.m0, pts: Number.isFinite(+c.p) ? +c.p : def.p0 };
    if (def.pip) return { money: this.pipMoney(lv), pts: lv };
    return { money: def.m0 + def.mL * lv, pts: def.p0 + def.pL * lv };
  },
  evaluate(state: Ficha) {
    const on = PluginsManager.isActive(state, 'cyberpunk|ultra_tech'), camp = state.campaign, mode = camp.cyberPay || 'both';
    if (!on) return { list: [], money: 0, pts: 0, rarity: 0, total: 0 };
    const list = (state.cyber || []).filter(c => findCyber(c.k)).map(c => {
      const def = findCyber(c.k), b = this.base(c);
      const payPts = mode === 'both' || mode === 'points' || (mode === 'session' && c.perm !== false);
      const payMoney = mode !== 'points';
      return { id: c.id, def, lv: Math.max(1, c.lv || 1), money: payMoney ? b.money : 0, pts: payPts ? b.pts : 0, baseMoney: b.money, basePts: b.pts };
    });
    const rarity = list.length ? (parseInt(camp.cyberRarity, 10) || 0) : 0;
    const pts = list.reduce((t, r) => t + r.pts, 0);
    return { list, money: list.reduce((t, r) => t + r.money, 0), pts, rarity, total: pts + rarity };
  }
};

/* Armas de mão. Modo: t tipo, b base (GDP/BAL), m modificador, r alcance.
   g = grupo/perícia, def = nível pré-definido (relativo a DX; null = sem pré-definido). */

/* Armas de longo alcance. half/max: ['x',k] = ST×k | ['+',k] = ST+k | texto. */

/* Armaduras por local: [nome, DP, RD, custo $, peso kg, observação] */

/* Viagem Espacial e Ultra-Tech: [nome, DP, RD, custo, peso, obs, livro(s), liberação, NT, CL, versão VE/UT]. A ordem não muda: a ficha guarda o índice. */


/* Ultra-Tech: defletores, cortinas de força e camadas (págs. 77–78). [nome, DP, RD extra, custo, peso, CL, NT, obs] */
/* Armaduras medievais em material high-tech (Ultra-Tech, pág. 74, pelo texto; a tabela da pág. 119 traz pesos menores). */
const MAT_PLATE = /placa|corselete|braçais|caneleiras|elmo|celada|manoplas|escarpins|escamas/i, MAT_MAIL = /cota|camal/i;
function matApplies(m: any, a: any): boolean { return !!(a && !a[6] && a[1] > 0 && (MAT_PLATE.test(a[0]) || (!m.plate && MAT_MAIL.test(a[0])))); }

/* Escudos: [nome, DP, custo, peso, RD/PV, perícia] */
/* ==========================================================================
   GURPS FANTASY — listas de consulta (Tipos de Personagem e Línguas de Yrth)
   Resumo das sugestões do livro (Fantasy, págs. 11 e 116–119).
   ========================================================================== */
