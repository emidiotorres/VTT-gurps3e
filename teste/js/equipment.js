"use strict";
/* Equipamento: armas, armaduras, carga, livros ativos e qualidade das armas */
const EquipmentEngine = {
    armorPiece(loc, idx) { const a = DB.armor[loc][idx || 0] || DB.armor[loc][0]; return { n: a[0], dp: a[1], rd: a[2], cost: a[3], kg: a[4], obs: a[5] || '' }; },
    compute(S, out) {
        const r = { weight: 0, cost: 0, armor: {} }, R = out.race;
        const hl = S.campaign.hitLocation !== false;
        const torso = this.armorPiece('tronco', S.armor.tronco);
        for (const L of DB.armorLocations) {
            const p = hl || L.k === 'tronco' ? this.armorPiece(L.k, S.armor[L.k]) : Object.assign({}, torso, { cost: 0, kg: 0, n: '(tronco protege tudo)' });
            const nat = R.fx.rd + (hl && L.k === 'cabeca' ? R.fx.rdHead : 0);
            r.armor[L.k] = Object.assign({}, p, { rdTotal: p.rd + out.rijeza + nat, rdRace: nat });
            r.weight += p.kg;
            r.cost += p.cost;
        }
        r.armorDP = r.armor.tronco.dp;
        const sh = DB.shields[S.shield || 0];
        r.shield = { n: sh[0], dp: sh[1], cost: sh[2], kg: sh[3], rdpv: sh[4], skill: sh[5] };
        r.shieldDP = sh[1];
        r.weight += sh[3];
        r.cost += sh[2];
        r.weapons = S.weapons.map(w => {
            const def = findWeapon(w.k);
            if (!def)
                return null;
            const q = Math.max(1, +w.qty || 1);
            const ql = weaponQuality(def, w.q);
            const unit = Math.round(def.$ * ql.mult);
            r.weight += def.kg * q;
            r.cost += unit * q;
            return { id: w.id, def, qty: q, ranged: !!def.tr, ql, unit };
        }).filter(Boolean);
        for (const it of S.items) {
            const q = Math.max(0, +it.qty || 0);
            r.cost += (+it.cost || 0) * q;
            if (it.carried !== false)
                r.weight += (+it.kg || 0) * q;
        }
        r.weight = Math.round(r.weight * 100) / 100;
        return r;
    },
    weaponNH(S, out, group, groups) {
        const learned = SkillsEngine.nhFor(out, group);
        if (learned !== null)
            return { nh: learned, def: false };
        const g = groups[group];
        if (!g || g.def === null || S.campaign.useDefaults === false)
            return { nh: null, def: true };
        return { nh: S.attrs.DX + g.def + RaceEngine.skillBonus(out.race, group), def: true };
    },
    damage(out, b, m, max, dd) {
        if (!b)
            return '—';
        const b0 = b === 'GDP' ? out.dmg.gdp : out.dmg.bal, base = dd ? { d: b0.d + dd, m: b0.m } : b0;
        return Dice.fmt(Dice.cap(Dice.add(base, m || 0), max));
    },
    range(spec, st, nh, mult) {
        if (!spec)
            return '—';
        const k = mult || 1;
        if (typeof spec === 'string') {
            const v = Function('return ' + spec.replace(/ST/g, '(' + st + ')').replace(/NH/g, '(' + (nh || 0) + ')'))() * k;
            return Math.floor(v) + ' m';
        }
        const v = (spec[0] === 'x' ? st * spec[1] : st + spec[1]) * k;
        return (Math.round(v * 10) / 10).toLocaleString('pt-BR') + ' m';
    },
    defenses(S, out) {
        const ref = out.reflexos, dp = out.dpTotal;
        out.parries = [];
        for (const w of out.weapons) {
            const d = w.def;
            if (w.ranged) {
                const s = this.weaponNH(S, out, d.g, DB.rangedGroups);
                w.nh = s.nh;
                w.isDefault = s.def;
                w.dmg = d.fd || this.damage(out, d.b, d.m + (w.ql ? w.ql.dmg : 0));
                w.half = this.range(d.half, S.attrs.ST, s.nh, w.ql ? w.ql.range : 1);
                w.max = this.range(d.max, S.attrs.ST, s.nh, w.ql ? w.ql.range : 1);
                continue;
            }
            const s = this.weaponNH(S, out, d.g, DB.meleeGroups);
            w.nh = s.nh;
            w.isDefault = s.def;
            const qd = w.ql ? w.ql.dmg : 0;
            w.modes = d.modes.map(m => { if (m.fd)
                return { t: m.t, r: m.r, base: 'fixo', dmg: m.fd, max: null }; const mm = (m.m || 0) + qd; return { t: m.t, r: m.r, base: m.b + (m.dd ? '+' + m.dd + 'D' : '') + (mm > 0 ? '+' + mm : mm < 0 ? mm : ''), dmg: this.damage(out, m.b, mm, m.max, m.dd), max: m.max }; });
            const frac = (findSkill(d.g) || {}).parry23 ? 2 / 3 : 1 / 2;
            w.parry = (d.noParry || s.nh === null) ? null : Math.floor(s.nh * frac) + ref + dp;
            w.stLow = d.st && S.attrs.ST < d.st;
            if (w.parry !== null)
                out.parries.push({ n: d.n, v: w.parry });
        }
        out.unarmed = [];
        const karate = SkillsEngine.nhFor(out, 'Caratê'), briga = SkillsEngine.nhFor(out, 'Briga'), judo = SkillsEngine.nhFor(out, 'Judô');
        const boxe = SkillsEngine.nhFor(out, 'Boxe');
        const kb = karate !== null ? Math.floor(karate / 5) : 0;
        const pb = Math.max(kb, boxe !== null ? Math.floor(boxe / 5) : 0);
        const punchNH = Math.max(S.attrs.DX, briga || 0, karate || 0, boxe || 0);
        out.unarmed.push({ n: 'Soco', nh: punchNH, dmg: Dice.fmt(Dice.add(out.dmg.gdp, -2 + pb)), t: 'cont' });
        if (CoreEngine.hasTrait(S, 'mao_ferro'))
            out.unarmed.push({ n: 'Soco (Mão de Ferro)', nh: punchNH, dmg: Dice.fmt(Dice.add(out.dmg.gdp, kb)), t: 'cont' });
        out.unarmed.push({ n: 'Chute', nh: Math.max(S.attrs.DX - 2, karate !== null ? karate - 2 : -99), dmg: Dice.fmt(Dice.add(out.dmg.gdp, kb)), t: 'cont' });
        const handParry = Math.max(briga || 0, judo || 0, karate || 0);
        out.handParry = handParry ? Math.floor(handParry * 2 / 3) + ref + dp : null;
        if (out.handParry !== null)
            out.parries.push({ n: 'Mãos limpas', v: out.handParry });
        out.bestParry = out.parries.length ? out.parries.reduce((a, b) => b.v > a.v ? b : a) : null;
        out.block = null;
        if (out.shield.dp > 0) {
            const learned = SkillsEngine.nhFor(out, out.shield.skill);
            const nh = learned !== null ? learned : (S.campaign.useDefaults === false ? null : S.attrs.DX - 4);
            out.blockNH = nh;
            out.blockDefault = learned === null;
            out.block = nh === null ? null : Math.floor(nh / 2) + ref + dp;
        }
    }
};
/* Suplementos. Grimório é complemento do Magia: só liga com o Magia ligado. */
const PluginsManager = {
    registry: [
        { k: 'basico', n: 'Módulo Básico 3e', fixed: true, ready: true },
        { k: 'magia', n: 'GURPS Magia', ready: true },
        { k: 'grimorio', n: 'GURPS Grimório', ready: true, requires: 'magia' },
        { k: 'racas', n: 'Raças', ready: true },
        { k: 'fantasy', n: 'GURPS Fantasy', ready: true },
        { k: 'artes_marciais', n: 'GURPS Artes Marciais', ready: true },
        { k: 'psiquismo', n: 'GURPS Psiquismo', ready: true },
        { k: 'supers', n: 'GURPS Supers', ready: true },
        { k: 'cyberpunk', n: 'GURPS Cyberpunk', ready: true },
        { k: 'viagem_espacial', n: 'GURPS Viagem Espacial', ready: true },
        { k: 'ultra_tech', n: 'GURPS Ultra-Tech', ready: true },
        { k: 'fantasy_folk', n: 'GURPS Fantasy Folk', ready: true }
    ],
    isActive(state, k) { if (k && k.includes('|'))
        return k.split('|').some(x => this.isActive(state, x)); const p = this.registry.find(x => x.k === k); if (!p)
        return false; if (p.fixed)
        return true; return !!(p.ready && state.plugins[k] && (!p.requires || this.isActive(state, p.requires))); }
};
const norm = (s) => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
function findTrait(k, kind) {
    if (kind !== 'dis') {
        const a = DB.advantages.find(x => x.k === k);
        if (a)
            return a;
    }
    if (kind !== 'adv') {
        const d = DB.disadvantages.find(x => x.k === k);
        if (d)
            return d;
    }
    return null;
}
function findSkill(n) { return DB.skills.find(s => s.n === n) || null; }
function findWeapon(k) { return DB.melee.find(w => w.k === k) || DB.ranged.find(w => w.k === k) || null; }
/* ---------- Qualidade das armas (Módulo Básico, pág. 74) ---------- */
const WQ_LABEL = { barata: 'Barata', boa: 'Boa (padrão)', superior: 'Qualidade superior', altissima: 'Altíssima qualidade' };
const WQ_SHORT = { barata: 'barata', boa: '', superior: 'qualidade superior', altissima: 'altíssima qualidade' };
const WQ_BLADES = ['Espadas de Lâmina Larga', 'Espadas Curtas', 'Espadas de Duas Mãos', 'Faca', 'Esgrima', 'Adaga de Esgrima'];
function weaponKind(d) {
    if (d.nt)
        return 'semregra';
    if (!d.modes)
        return (d.g === 'Arco' || d.g === 'Besta') ? 'arco'
            : (d.t === 'corte' || d.t === 'perf') ? 'cortante' : 'semregra';
    if (WQ_BLADES.includes(d.g))
        return 'lamina';
    return d.modes.some(m => m.t === 'corte' || m.t === 'perf') ? 'cortante' : 'contusao';
}
const WQ_OPTIONS = {
    lamina: ['barata', 'boa', 'superior', 'altissima'],
    cortante: ['boa', 'superior'],
    contusao: ['boa', 'superior'],
    arco: ['boa', 'superior'],
    semregra: ['boa']
};
function weaponQuality(d, q) {
    const kind = weaponKind(d), options = WQ_OPTIONS[kind] || ['boa'];
    let qq = options.includes(q) ? q : 'boa';
    const r = { q: qq, kind, options, mult: 1, multTxt: '', dmg: 0, range: 1, nota: '', short: WQ_SHORT[qq] };
    if (qq === 'boa') {
        r.nota = kind === 'lamina' ? 'Preço de tabela. Chance de quebrar ao aparar uma arma muito pesada: 1/3.' : '';
        return r;
    }
    if (qq === 'barata') {
        r.mult = 0.4;
        r.multTxt = '40%';
        r.nota = 'Bronze ou aço de baixa qualidade. Chance de quebrar ao aparar uma arma muito pesada: 2/3, e quebra com mais facilidade numa falha crítica.';
        return r;
    }
    if (qq === 'superior') {
        if (kind === 'lamina') {
            r.mult = 4;
            r.multTxt = '4×';
            r.dmg = 1;
            r.nota = '+1 de dano básico. Mantém o fio muito melhor. Chance de quebrar ao aparar uma arma muito pesada: 1/6.';
        }
        else if (kind === 'cortante') {
            r.mult = 10;
            r.multTxt = '10×';
            r.dmg = 1;
            r.nota = '+1 de dano básico. Incomum: o armeiro precisa usar o aço das espadas, por isso custa 10 vezes o preço de tabela.';
        }
        else if (kind === 'contusao') {
            r.mult = 3;
            r.multTxt = '3×';
            r.nota = 'Mais resistente, mas sem dano extra: armas de contusão de qualidade superior não ganham dano.';
        }
        else if (kind === 'arco') {
            r.mult = 4;
            r.multTxt = '4×';
            r.range = 1.2;
            r.nota = 'Alcance 20% maior (½D e Máx já incluem o aumento). Sem dano extra.';
        }
        return r;
    }
    if (qq === 'altissima') {
        r.mult = 20;
        r.multTxt = '20× ou mais';
        r.dmg = 2;
        r.nota = '+2 de dano básico. Nunca quebra ao aparar. Raríssima: não é em todo lugar que se encontra uma à venda, e o mestre pode exigir uma busca.';
        return r;
    }
    return r;
}
