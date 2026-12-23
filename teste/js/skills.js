"use strict";
/* Perícias e manobras (SkillsEngine, ManeuverEngine) */
const SkillsEngine = {
    OFFSET: { F: 1, M: 2, D: 3, MD: 4 },
    costAt(type, diff, i) {
        if (i < 0)
            return 0;
        if (i <= 3)
            return [0.5, 1, 2, 4][i];
        if (type === 'F')
            return 8 * (i - 3);
        if (diff === 'MD')
            return 4 * (i - 2);
        return 2 * (i - 1);
    },
    bonus(S, s, R) {
        let b = 0;
        const lv = k => CoreEngine.traitLevel(S, k);
        if (s.lang)
            b += lv('facilidade_linguas');
        if (s.n === 'Canto' || s.n === 'Instrumento Musical')
            b += lv('talento_musical');
        if (s.n === 'Sacar Rápido' && CoreEngine.hasTrait(S, 'reflexos'))
            b += 1;
        return b;
    },
    evaluate(S, s, R) {
        const attr = S.attrs[s.base] || 10;
        const bonus = this.bonus(S, s, R), rbonus = R ? RaceEngine.skillBonus(R, s.n) : 0;
        let points, rel;
        if (s.offhand) {
            const lv = Math.min(4, s.i || 0);
            return { id: s.id, base: s.n, name: s.n + (s.spec ? ' (' + s.spec + ')' : ''), points: 2 * lv, nh: lv - 4, nhText: lv >= 4 ? '0' : '−' + (4 - lv),
                rel: 0, bonus: 0, rbonus: 0, label: 'mão inábil', capped: false, racial: false, over: false, def: findSkill(s.n) };
        }
        if (s.native) {
            points = s.i || 0;
            rel = s.i || 0;
        }
        else {
            rel = s.i - this.OFFSET[s.d];
            points = this.costAt(s.t, s.d, s.i) - (s.racialGrant ? this.costAt(s.t, s.d, s.grantI) : 0);
        }
        let nh = attr + rel + bonus + rbonus;
        let capped = false;
        if (R && R.fx.langCap && s.lang && !s.native && nh > S.attrs.IQ) {
            nh = S.attrs.IQ;
            capped = true;
        }
        const label = s.base + (rel > 0 ? '+' + rel : rel < 0 ? String(rel) : '');
        const cap = S.campaign.nhCap;
        return { id: s.id, base: s.n, name: s.n + (s.spec ? ' (' + s.spec + ')' : ''), points: Math.max(0, points), nh, rel, bonus, rbonus, label, capped,
            racial: !!s.racialGrant, over: cap > 0 && nh > cap, def: findSkill(s.n) || (s.lang ? { lang: true } : null) };
    },
    nhFor(out, name) {
        const list = out.skills.filter(s => s.base === name);
        return list.length ? Math.max(...list.map(s => s.nh)) : null;
    }
};
/* Manobras de Artes Marciais (pág. 42): níveis acima do valor pré-definido */
const ManeuverEngine = {
    COST: { M: [0, 0.5, 1, 2, 4], D: [0, 1, 2, 4, 6] },
    costAt(d, lv) { const t = this.COST[d] || this.COST.D; return lv <= 4 ? t[Math.max(0, lv)] : t[4] + 2 * (lv - 4); },
    evaluate(S, m, out) {
        const base = m.base === 'DX' ? S.attrs.DX : SkillsEngine.nhFor(out, m.base);
        const nh = base === null || base === undefined ? null : base + (+m.pen || 0) + (m.lv || 0);
        return { id: m.id, points: this.costAt(m.d, m.lv || 0), nh, base };
    }
};
