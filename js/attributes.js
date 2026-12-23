"use strict";
/* Motor de regras: atributos, pontos e características derivadas (CoreEngine) */
/* ==========================================================================
   MOTOR DE REGRAS (CoreEngine, SkillsEngine, EquipmentEngine, PluginsManager)
   ========================================================================== */
const Dice = {
    parse(s) { const m = /^(\d+)D([+-]\d+)?$/i.exec(String(s).replace(/\s/g, '')); return m ? { d: +m[1], m: +(m[2] || 0) } : { d: 0, m: 0 }; },
    fmt(o) { if (!o || o.d <= 0)
        return o && o.m > 0 ? String(o.m) : '0'; return o.d + 'D' + (o.m > 0 ? '+' + o.m : o.m < 0 ? String(o.m) : ''); },
    add(o, n) { return { d: o.d, m: o.m + n }; },
    avg(o) { return o.d * 3.5 + o.m; },
    cap(o, max) { if (!max)
        return o; const c = Dice.parse(max); return Dice.avg(o) > Dice.avg(c) ? c : o; }
};
const CoreEngine = {
    ATTR_TABLE: { 1: -80, 2: -70, 3: -60, 4: -50, 5: -40, 6: -30, 7: -20, 8: -15, 9: -10, 10: 0, 11: 10, 12: 20, 13: 30, 14: 45, 15: 60, 16: 80, 17: 100, 18: 125, 19: 150, 20: 175 },
    attrCost(v) { v = Math.max(1, Math.round(v)); return v <= 20 ? this.ATTR_TABLE[v] : 175 + 25 * (v - 20); },
    /* ST Ampliada (Supers, pág. 39): 60 para ST 15, +10/ponto até 23, +5 até 30, +½ depois. */
    supStCost(v) { v = Math.max(1, Math.round(v)); if (v <= 15)
        return this.ATTR_TABLE[v]; return 60 + 10 * (Math.min(v, 23) - 15) + 5 * Math.max(0, Math.min(v, 30) - 23) + 0.5 * Math.max(0, v - 30); },
    LOW_DMG: { 5: ['1D-5', '1D-5'], 6: ['1D-4', '1D-4'], 7: ['1D-3', '1D-3'], 8: ['1D-3', '1D-2'], 9: ['1D-2', '1D-1'], 10: ['1D-2', '1D'] },
    step(i) { return { d: 1 + Math.floor((i + 1) / 4), m: ((i + 1) % 4 + 4) % 4 - 1 }; },
    basicDamage(st) {
        if (st <= 4)
            return { gdp: { d: 0, m: 0 }, bal: { d: 0, m: 0 } };
        if (st <= 10) {
            const r = this.LOW_DMG[st];
            return { gdp: Dice.parse(r[0]), bal: Dice.parse(r[1]) };
        }
        return { gdp: this.step(Math.floor((st - 11) / 2) - 1), bal: this.step(st - 10) };
    },
    ENC: [{ n: 'Nenhuma', f: 1 }, { n: 'Leve', f: 2 }, { n: 'Média', f: 3 }, { n: 'Pesada', f: 6 }, { n: 'Muito pesada', f: 10 }],
    amCost(def, type, lv) { if (lv <= 0)
        return 0; const t = def.types[type || 0] || def.types[0]; return t.a + t.b * (lv - 1); },
    /* racialLv: nível de AM que já vem da raça (o jogador paga só a diferença) */
    camp: {},
    traitCost(def, inst, racialLv) {
        if (!def)
            return Number(inst.cost) || 0;
        if (def.dyn === 'lit')
            return this.camp.literate ? 0 : 10;
        if (def.dyn === 'illit')
            return this.camp.literate ? -10 : 0;
        if (def.k === 'clericato' && this.camp.yrthClericato)
            return 5;
        if (def.am) {
            const r = racialLv || 0, ty = this.camp.amLimits === false ? 0 : inst.type;
            return this.amCost(def, ty, r + (inst.lv || 1)) - this.amCost(def, 0, r);
        }
        if (def.contact) {
            const b = [5, 10, 15, 20][inst.cnh || 0] || 5, f = [3, 2, 1, .5], fr = f[inst.cfr === undefined ? 2 : inst.cfr], rl = f[inst.crl === undefined ? 2 : inst.crl];
            return Math.ceil(b * fr * rl - 1e-9);
        }
        if (def.opts) {
            const o = def.opts[inst.opt || 0] || def.opts[0];
            return o.c;
        }
        if (def.lv)
            return def.lv * (inst.lv || 1);
        if (def.v)
            return Number.isFinite(+inst.cost) ? +inst.cost : def.c;
        return def.c;
    },
    traitLevel(state, key) {
        const list = state.advantages.concat(state.disadvantages).filter(a => a.k === key);
        if (!list.length)
            return 0;
        const def = findTrait(key);
        if (def && (def.lv || def.am))
            return list.reduce((t, a) => t + (a.lv || 1), 0);
        if (def && def.opts)
            return (list[0].opt || 0) + 1;
        return 1;
    },
    hasTrait(state, key) { return this.traitLevel(state, key) > 0; },
    isLiterate(S) { return this.camp.literate ? !this.hasTrait(S, 'analfabetismo') : this.hasTrait(S, 'alfabetizacao'); },
    compute(state) {
        this.camp = state.campaign;
        const out = {};
        const R = out.race = RaceEngine.effective(state);
        const final = {};
        for (const k of ['ST', 'DX', 'IQ', 'HT'])
            final[k] = state.attrs[k] + R.attrMods[k];
        final.ST *= R.fx.stMult;
        out.final = final;
        const S = out.effState = Object.assign({}, state, { attrs: final, advantages: R.adv.concat(state.advantages), disadvantages: R.dis.concat(state.disadvantages) });
        const A = final;
        out.attrCost = {};
        let attrTotal = 0;
        const supSt = PluginsManager.isActive(state, 'supers') && state.campaign.supSt !== false;
        for (const k of ['ST', 'DX', 'IQ', 'HT']) {
            out.attrCost[k] = k === 'ST' && supSt ? this.supStCost(state.attrs[k]) : this.attrCost(state.attrs[k]);
            attrTotal += out.attrCost[k];
        }
        const lvl = (k) => this.traitLevel(S, k);
        out.reflexos = this.hasTrait(S, 'reflexos') ? 1 : 0;
        out.pv = A.HT + R.fx.pv;
        out.pf = A.ST + R.fx.pf;
        out.vontade = A.IQ + lvl('forca_vontade') - lvl('vontade_fraca');
        const pront = lvl('prontidao');
        out.visao = A.IQ + pront + lvl('visao');
        out.audicao = A.IQ + pront + lvl('ouvido') + R.fx.audicao;
        out.olfato = A.IQ + pront + lvl('olfato');
        out.rijeza = this.hasTrait(S, 'rijeza') ? lvl('rijeza') : 0;
        out.speed = (A.DX + A.HT) / 4;
        out.dmg = this.basicDamage(A.ST);
        /* Magia: nível e tipo da Aptidão */
        const amInst = S.advantages.filter(a => a.k === 'aptidao_magica');
        out.magery = amInst.reduce((t, a) => t + (a.lv || 1), 0);
        const amPlayer = state.advantages.find(a => a.k === 'aptidao_magica');
        out.amType = amPlayer && state.campaign.amLimits !== false ? (amPlayer.type || 0) : 0;
        out.amSchool = amPlayer ? amPlayer.school : null;
        const me = S.advantages.find(a => a.k === 'memoria');
        out.meBonus = me ? (me.opt || 0) + 1 : 0;
        out.skills = state.skills.map(s => SkillsEngine.evaluate(S, s, R));
        out.maneuvers = (state.maneuvers || []).map(m => ManeuverEngine.evaluate(S, m, out));
        const skillTotal = out.skills.reduce((t, s) => t + s.points, 0) + out.maneuvers.reduce((t, m) => t + m.points, 0);
        const corrida = out.skills.find(s => s.base === 'Corrida');
        out.corridaBonus = corrida ? corrida.nh / 8 : 0;
        out.moveBase = Math.max(0, Math.floor(out.speed + out.corridaBonus) + R.fx.move);
        const eq = EquipmentEngine.compute(S, out);
        Object.assign(out, eq);
        const mult = R.fx.enc || this.ENC.map(e => e.f);
        let enc = mult.findIndex(f => out.weight <= A.ST * f);
        out.overLimit = enc === -1;
        if (enc === -1)
            enc = 4;
        if (state.campaign.ignoreEnc) {
            enc = 0;
            out.overLimit = false;
        }
        out.enc = enc;
        out.encTable = this.ENC.map((e, i) => ({ n: e.n, kg: Math.round(A.ST * mult[i] * 10) / 10, i, move: Math.max(0, out.moveBase - i) }));
        out.move = Math.max(0, out.moveBase - enc);
        out.dpTotal = out.armorDP + out.shieldDP + R.fx.dp;
        out.esquiva = out.move + out.dpTotal + out.reflexos;
        EquipmentEngine.defenses(S, out);
        /* Grimório */
        out.literate = this.isLiterate(S); /* precisa vir antes das mágicas (custo dobrado do mago analfabeto) */
        out.spells = MagicEngine.evaluateAll(state, out);
        const spellTotal = out.spells.reduce((t, s) => t + s.points, 0);
        out.powers = PsiEngine.evaluate(state, out);
        out.cyber = CyberEngine.evaluate(state);
        const powerTotal = out.powers.total;
        /* Pontos (traços do jogador; os raciais estão no total da raça) */
        const racialAM = R.adv.filter(a => a.k === 'aptidao_magica').reduce((t, a) => t + (a.lv || 1), 0);
        const advTotal = state.advantages.reduce((t, a) => t + this.traitCost(findTrait(a.k, 'adv'), a, a.k === 'aptidao_magica' ? racialAM : 0), 0);
        const disTotal = state.disadvantages.reduce((t, a) => t + this.traitCost(findTrait(a.k, 'dis'), a), 0);
        const quirks = state.quirks.filter(q => q.trim() !== '').length;
        out.points = { attrs: attrTotal, adv: advTotal, dis: disTotal, quirks: -quirks, quirkCount: quirks, skills: skillTotal, spells: spellTotal, powers: powerTotal, cyber: out.cyber.total, race: R.total };
        out.points.spent = attrTotal + advTotal + disTotal - quirks + skillTotal + spellTotal + powerTotal + out.cyber.total + R.total;
        out.points.left = state.campaign.points - out.points.spent;
        const sideOut = {}; /* efeitos colaterais psíquicos fora do teto, até −5 e −15 (Psiquismo, pág. 88) */
        out.points.disForLimit = state.disadvantages.filter(a => !(state.campaign.campaignDis && a.campaignDis)).reduce((t, a) => {
            const def = findTrait(a.k, 'dis'), c = this.traitCost(def, a);
            if (def && def.psiSide && state.campaign.psiSideFx !== false) {
                const used = sideOut[a.k] || 0, free = Math.max(0, def.psiSide - used), ex = Math.min(free, -c);
                sideOut[a.k] = used + ex;
                return t + c + ex;
            }
            return t + c;
        }, 0);
        out.points.disOver = out.points.disForLimit < state.campaign.disLimit;
        out.literate = this.isLiterate(S);
        out.points.quirkOver = quirks > state.campaign.quirkLimit;
        out.racialAM = racialAM;
        let wmult = 1;
        for (const t of S.advantages.concat(S.disadvantages)) {
            const d = findTrait(t.k);
            if (d && d.opts && d.opts[t.opt || 0] && d.opts[t.opt || 0].mult !== undefined)
                wmult = d.opts[t.opt || 0].mult;
        }
        out.wealthMult = wmult;
        out.money = state.campaign.wealth * wmult;
        out.cost += out.cyber.money;
        out.moneyLeft = out.money - out.cost;
        return out;
    }
};
