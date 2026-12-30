"use strict";
/* Magia: escolas, pré-requisitos e mágicas */
/* ==========================================================================
   MAGIA (GURPS Magia + GURPS Grimório) — banco, escolas e pré-requisitos
   ========================================================================== */
const SCHOOL_MAP = {
    'Qbr.-Cons.': ['Quebrar & Consertar'], 'Qbr-Cons': ['Quebrar & Consertar'], 'Conec./Meta.': ['Meta-Mágica', 'Conexão'],
    'Cura/Necro.': ['Cura', 'Necromancia'], 'Mente/Corpo': ['Mente', 'Corpo'], 'Mente/Som': ['Mente', 'Som'],
    'Som/Recon.': ['Som', 'Reconhecimento'], 'Terra/Recon.': ['Terra', 'Reconhecimento'], 'Terra/Ar': ['Terra', 'Ar'],
    'Água/Mov.': ['Água', 'Movimentação'], 'Ar/Água': ['Ar', 'Água'], 'Clima (Ar)': ['Ar', 'Clima'], 'Clima (Água)': ['Água', 'Clima'],
    'Eletricidade (Ar)': ['Ar', 'Eletricidade'], 'Gelo (Água)': ['Água', 'Gelo'], 'Ácido(Água)': ['Água', 'Ácido'], '4 Diferentes': ['Elementais']
};
const SCHOOLS = ['Água', 'Alimentos', 'Animais', 'Ar', 'Comunicação', 'Corpo', 'Cura', 'Encantamento', 'Fogo', 'Ilusão & Criação', 'Luz & Trevas',
    'Mente', 'Meta-Mágica', 'Movimentação', 'Necromancia', 'Plantas', 'Proteção', 'Quebrar & Consertar', 'Reconhecimento', 'Som', 'Terra', 'Tecnológica', 'Acesso'];
const ELEMENTS = ['Terra', 'Ar', 'Fogo', 'Água'];
const spellKey = (s) => norm(s).replace(/\*/g, '').replace(/\/nt\b/g, '').replace(/#/g, '').replace(/\s+/g, ' ').trim();
DB.spells = DB.spellsRaw.map(r => {
    const [raw, c, e, t, d, cost, pre, pg, src] = r;
    const n = raw.replace(/\*/g, '').replace(/\s+/g, ' ').trim();
    const tags = SCHOOL_MAP[e] || [e];
    return { n, vh: raw.includes('*'), c, e: e.replace('Qbr-Cons', 'Qbr.-Cons.'), tags, t, d, cost, pre, pg, src,
        spec: /\((tipo|forma|animal|atributo)\)/i.test(n), key: spellKey(n) };
});
const SPELL_INDEX = new Map(DB.spells.map(s => [s.key, s]));
function findSpell(n) { return SPELL_INDEX.get(spellKey(n)) || null; }
function spellTags(sp, inst) {
    if (sp.tags[0] === 'Elementais') {
        const el = ELEMENTS.find(x => inst && norm(inst.spec || '').includes(norm(x)));
        return el ? [el, 'Elementais'] : ['Elementais'];
    }
    return sp.tags;
}
/* ---------- Resolução de nomes citados nos pré-requisitos ---------- */
const STOP = new Set(['de', 'da', 'do', 'das', 'dos', 'o', 'a', 'e', 'p', 'para', 'em', 'com', 'c']);
const toks = (s) => norm(s).replace(/[()"“”]/g, ' ').replace(/[\/]/g, ' ').split(/[\s-]+/).filter(w => w && !STOP.has(w.replace(/\.$/, '')));
const sing = (w) => w.replace(/\.$/, '').replace(/(oes|aes)$/, 'ao').replace(/s$/, '');
function tokMatch(a, b) {
    const ab = a.endsWith('.');
    a = a.replace(/\.$/, '');
    if (ab || a.length >= 5 && b.startsWith(a))
        return b.startsWith(a);
    return sing(a) === sing(b);
}
const PRE_ALIAS = {
    'contra-magica': 'Contra-Mágicas', 'convocar espirito': 'Convocar Espírito', 'convocacao de espiritos': 'Convocar Espírito',
    'convocar espiritos': 'Convocar Espírito', 'prosses. de anim.': 'Possessão de Animais', 'conv. animais': 'Convocação de Animais',
    'reduzir o peso': 'Reduzir Peso', 'subjulgar': 'Subjulgar (Charm)', 'mefo': 'Medo', 'ancantar': 'Encantar', 'dexteza': 'Destreza',
    'triar terra': 'Criar Terra', 'jato de fogo': 'Jato de Chamas', 'possessao de maquinas': 'Possessão de Máquina/NT',
    'controle de maquinas': 'Controle de Máquina/NT', 'controle de maq': 'Controle de Máquina/NT', 'contr mag.': 'Controle de Máquina/NT',
    'passag. int.': 'Passageiro Interno', 'passag. da alma': 'Passageiro da Alma', 'cont.portal': 'Controlar Portal', 'telep.': 'Teleporte',
    'viag.temp.': 'Viagem no Tempo', 'trans. plano': 'Transferir de Plano', 'viag. no tempo': 'Viagem no Tempo', 'transf. de plano': 'Transferir de Plano',
    'transf. plano': 'Transferir de Plano', 'conv. ext-dimens.': 'Convocação Extra-Dimensional', 'proj. da mente': 'Projeção da Mente',
    'cura prof.': 'Cura Profunda', 'cura superf.': 'Cura Superficial', 'conse.': 'Consertar', 'criar obj.': 'Criar Objeto', 'criar objetos': 'Criar Objeto',
    'olho mag.': 'Olho Mágico', 'audicao rem.': 'Audição Remota', 'ilus. simp.': 'Ilusão Simples', 'paral. membros': 'Paralisar Membros',
    'mold.terra': 'Moldar Terra', 'mold.plantas': 'Moldar Plantas', 'escudo anti-magia': 'Escudo Anti-Mágicas', 'escudo anti-magicas': 'Escudo Anti-Mágicas',
    'anular magia': 'Anulação de Magia', 'anular magica': 'Anulação de Magia', 'anulacao de mag.': 'Anulação de Magia', 'controle de pessoas': 'Controle de Pessoas',
    'identificar pontos fracos': 'Detectar Pontos Fracos', 'percepcao da emocoes': 'Percepção de Emoção', 'percepcao de emocoes': 'Percepção de Emoção',
    'percepcao de emocao': 'Percepção de Emoção', 'esconder trilha': 'Esconder Rastros', 'andar no ar': 'Andar no Ar', 'nó': 'Nós', 'no': 'Nós',
    'destruir agua': 'Dissipar Água', 'purificacao de agua': 'Purificar Água', 'purificar alimento': 'Purificar Alimentos',
    'preservar alimentos': 'Preservar Alimento', 'testar alimentos': 'Testar Alimento', 'alterar a face': 'Alterar Feições', 'crescer': 'Aumentar',
    'jato de agua': 'Jato de Água', 'resistencia a dor': 'Imunidade a Dor', 'vigor': 'Vigor', 'adivinhacao (cristalomancia)': 'Adivinhação',
    'controlar (animal)': 'Controlar (animal)', 'metamorfose (forma)': 'Metamorfose (Forma)', 'metamorfosear para aquela forma': 'Metamorfose (Forma)',
    'voo do falcao': 'Voo do Falcão', 'vôo do falcao': 'Voo do Falcão', 'pane': 'Pane/NT', 'roubar energia': 'Roubar Energia/NT',
    'localizar energia': 'Localizar Energia/NT', 'localizar maquina': 'Localizar Máquina/NT', 'localizar combustivel': 'Localizar Combustível/NT',
    'purificar combustivel': 'Purificar Combustível/NT', 'testar combustivel': 'Testar Combustível/NT', 'criar combustivel': 'Criar Combustível/NT',
    'identificar funcao': 'Identificar Função/NT', 'convocar maquina': 'Convocar Máquina/NT', 'controle de maquina': 'Controle de Máquina/NT',
    'conduzir energia': 'Conduzir Energia/NT', 'convocar elemental': 'Convocar Elemental (Tipo)', 'controle de elemental': 'Controle de Elemental (Tipo)',
    'animar obj': 'Animar Objeto', 'controle de aracnideos': 'Controlar (animal)', 'sono tranquilo': 'Sono Tranquilo', 'salto': 'Salto',
    'escamotear informacao': 'Escamotear Informação', 'moldar ar': 'Moldar Ar (Semear Ventos)', 'metamorfose': 'Metamorfose (Forma)',
    'retornar projetil': 'Devolver Projétil', 'odor': 'Odor (Gerar Odor)', 'atordoar': 'Atordoamento', 'engelar': 'Enregelar',
    'ilusao perfeira': 'Ilusão Perfeita', 'destr. agua': 'Dissipar Água', 'deteccao de vida': 'Percepção de Vida',
    'metamorfosear outros': 'Metamorfosear Outros (Forma)', 'chuva de granizo': 'Granizo', 'ouvido aguc.': 'Audição Aguçada',
    'visao aguc.': 'Visão Aguçada', 'ouvido agucado': 'Audição Aguçada', 'esconder objeto': 'Esconder Objeto', 'percepcao de observ.': 'Percepção de Observação', 'agua para vinho': 'Água para Vinho'
};
const REF_MEMO = new Map(), PRE_MEMO = new Map(); // os textos dos livros não mudam: cada um é lido uma vez só
function resolveSpellRef(text) { if (!REF_MEMO.has(text))
    REF_MEMO.set(text, lerSpellRef(text)); return REF_MEMO.get(text); }
function lerSpellRef(text) {
    const t = text.replace(/#/g, '').trim();
    const al = PRE_ALIAS[norm(t)];
    if (al)
        return findSpell(al);
    const direct = findSpell(t);
    if (direct)
        return direct;
    const a = toks(t);
    if (!a.length)
        return null;
    let best = null;
    for (const s of DB.spells) {
        const b = toks(s.n.replace(/\/NT/, ''));
        if (b.length !== a.length)
            continue;
        if (a.every((w, i) => tokMatch(w, b[i]))) {
            best = s;
            break;
        }
    }
    return best;
}
/* Escola citada em "N mágicas de X" */
const SCHOOL_ALIAS = [
    [/^agua/, 'Água'], [/^planta/, 'Plantas'], [/^fogo/, 'Fogo'], [/^terra/, 'Terra'], [/^ar\b/, 'Ar'], [/^som/, 'Som'],
    [/^(luz|l&t|l & t)/, 'Luz & Trevas'], [/^mente/, 'Mente'], [/^corpo/, 'Corpo'], [/^cura/, 'Cura'], [/^necro/, 'Necromancia'],
    [/^movim/, 'Movimentação'], [/^reconh/, 'Reconhecimento'], [/^tecno/, 'Tecnológica'], [/^protec/, 'Proteção'], [/^anima/, 'Animais'],
    [/^acido/, 'Ácido'], [/^gelo/, 'Gelo'], [/^(gbr|qbr|quebrar)/, 'Quebrar & Consertar'], [/^alimento/, 'Alimentos'], [/^ilus/, 'Ilusão & Criação'],
    [/^comunica/, 'Comunicação'], [/^meta/, 'Meta-Mágica'], [/^encant/, 'Encantamento'], [/^acesso/, 'Acesso']
];
const NAME_GROUPS = [
    [/^localiz/, s => /^localiz/.test(norm(s.n))], [/^controle de animais|^contr\.?\s*\(ani/, s => s.tags.includes('Animais') && /^contro/.test(norm(s.n))],
    [/^controle \(tipo\)|^controle\b/, s => /^contro/.test(norm(s.n))], [/^radiacao/, s => /radia/.test(norm(s.n))],
    [/^(visao\/ouvido\/olfato|quaisquer de atrofiar)/, s => /(agucad|atrofiar)/.test(norm(s.n))],
    [/^metam\.?\s*outr/, s => /^metamorfosear outros/.test(norm(s.n))], [/morfose/, s => /morfose/.test(norm(s.n))],
    [/^metamo/, s => /^metamorf/.test(norm(s.n))], [/^(de )?criar/, s => /^criar/.test(norm(s.n))], [/^(de )?moldar/, s => /^moldar/.test(norm(s.n))],
    [/^transmuta/, s => /( p\/ | para )/.test(s.n.toLowerCase())], [/^"?andar pela"?/, s => /^andar pel/.test(norm(s.n))],
    [/^encantamentos? de armas/, s => s.tags.includes('Encantamento') && /arma|espada|lamina|precis|pujan|velocidade|denominar|sacar|cornuc/.test(norm(s.n))],
    [/^elementais/, s => ELEMENTS.some(e => s.tags.includes(e))]
];
/* ---------- Avaliador de pré-requisitos ---------- */
const MagicEngine = {
    /* Devolve uma árvore: [ [ [atom,...] (E), ... ] (OU) , ... ] (E entre vírgulas) */
    parse(pre) {
        let s = String(pre || '').replace(/#/g, '').replace(/\s+/g, ' ').trim();
        if (!s || /^nenhum/i.test(s))
            return [];
        s = s.replace(/(\d+)\s*m[aá]g\.?\s*cada de ([^,]+), ([^,]+?) e (.+)$/i, '$1 mág. de $2, $1 mág. de $3, $1 mág. de $4');
        s = s.replace(/\b(AM\d)\+\s+/g, '$1 e ').replace(/\bAM\+/g, 'AM e ')
            .replace('Loucura Sugestão', 'Loucura e Sugestão').replace('Olho Mág. Audição Rem. Vozes', 'Olho Mág., Audição Rem., Vozes')
            .replace('Criar Terra e Água', 'Criar Terra e Criar Água').replace('e destr. Água', 'e Dissipar Água').replace('Terra ou Fogo', 'Terra ou 4 Mág. de Fogo')
            .replace('Localizar Alimento ou Ar', 'Localizar Alimento ou Localizar Ar').replace(/outras (\d+) M[aá]g/i, '$1 outras Mág')
            .replace(/\+(\d+) outras/, '$1 outras').replace(/(^|,\s*)(inclusive|incluindo)\s+/gi, '$1');
        return s.split(/\s*,\s*/).map(clause => clause.split(/\s+ou\s+/i).map(alt => alt.split(/\s+e\s+(?=[A-ZÁÉÍÓÚÂÊÔÃÕ0-9"])|\s+\+\s*|\s*\+\s+/).map(x => x.trim()).filter(Boolean)));
    },
    ctx(state, out) {
        const known = new Map();
        for (const sp of state.spells) {
            const d = findSpell(sp.n);
            if (d)
                known.set(d.key, { d, inst: sp });
        }
        const schoolCount = {};
        for (const { d, inst } of known.values())
            for (const t of spellTags(d, inst))
                schoolCount[t] = (schoolCount[t] || 0) + 1;
        return { state, out, known, schoolCount, magery: out.magery || 0 };
    },
    atom(a, C) {
        const t = a.trim(), n = norm(t);
        let m;
        if ((m = /^am\s*(\d)?\+?$/.exec(n)))
            return { ok: C.magery >= (+m[1] || 1), label: 'Aptidão Mágica ' + (m[1] || 1) };
        if ((m = /^(iq|dx|ht|st)\s*(\d+)\+?$/.exec(n))) {
            const k = m[1].toUpperCase();
            return { ok: C.out.final[k] >= +m[2], label: `${k} ${m[2]}+` };
        }
        if ((m = /^\(dx\+iq\):?\s*(\d+)\+?$/.exec(n)))
            return { ok: C.out.final.DX + C.out.final.IQ >= +m[1], label: `DX+IQ ${m[1]}+` };
        if ((m = /^(nao|sem)\s+(\w+)/.exec(n)) || /- cegueira$/.test(n)) {
            const w = m ? m[2] : 'cego';
            const key = /cego|cegueira/.test(w) ? 'cegueira' : /surdo/.test(w) ? 'surdez' : /anosmia/.test(w) ? 'disosmia' : null;
            return { ok: key ? !CoreEngine.hasTrait(C.out.effState, key) : true, label: t };
        }
        if ((m = /^(vantagem|vant\.)\s+(.+)$/.exec(n))) {
            const want = m[2].replace(/c\//, 'com');
            const has = C.out.effState.advantages.some(x => { const d = findTrait(x.k, 'adv'); return d && norm(d.n).startsWith(want.slice(0, 8)); });
            return { ok: has, label: 'Vantagem ' + t.replace(/^(vantagem|vant\.)\s+/i, '') };
        }
        if (/^alfabetiza/.test(n)) {
            return { ok: CoreEngine.isLiterate(C.out.effState), label: 'Alfabetizado' };
        }
        if ((m = /^(\d+) idiomas c\/ nh\s*(\d+)\+?$/.exec(n))) {
            const c = C.out.skills.filter(s => s.def && s.def.lang && s.nh >= +m[2]).length;
            return { ok: c >= +m[1], label: t };
        }
        if ((m = /^ciencia das runas\s*(\d+)\+?$/.exec(n)))
            return { ok: null, label: t };
        /* "N mágicas de X" */
        if (/^todas mag\.? mold\.? elem/.test(n)) {
            const ok = ['Moldar Terra', 'Moldar Ar (Semear Ventos)', 'Moldar Fogo', 'Moldar Água'].every(x => C.known.has(spellKey(x)));
            return { ok, label: 'todas as mágicas Moldar elementais' };
        }
        if ((m = /^(\d+)\s+(outras\s+)?(m[aá]gicas?|m[aá]g\.?|mag\.?|encantamentos?)?\s*(.*)$/.exec(n)) && !/^\d+\s*$/.test(n)) {
            const N = +m[1];
            let rest = m[4].replace(/^(de|da|do|dos|das)\s+/, '').trim();
            let inc = null;
            const im = /\s+(inc\.|inclusive|incluindo)\s+(.+)$/.exec(rest);
            if (im) {
                inc = im[2];
                rest = rest.slice(0, im.index).trim();
            }
            let res;
            const known = [...C.known.values()];
            if (m[3] && /^encantamento/.test(m[3]))
                rest = 'encantamentos ' + rest;
            if (!rest || /^(outras|mag|quaisquer|mag\.)$/.test(rest))
                res = { ok: known.length >= N + (m[2] ? 1 : 0) - (m[2] ? 1 : 0), label: `${N} mágicas quaisquer` };
            else if ((m = /^(\d+)\s+(escolas|esc\.)/.exec(rest))) {
                const M = +m[1], schools = Object.entries(C.schoolCount).filter(([k, v]) => SCHOOLS.includes(k) && v >= N).length;
                res = { ok: schools >= M, label: `${N} mágica(s) em ${M} escolas diferentes` };
            }
            else if (/^cada (dos 4 )?elem/.test(rest)) {
                res = { ok: ELEMENTS.every(e => (C.schoolCount[e] || 0) >= N), label: `${N} mágica(s) de cada elemento` };
            }
            else {
                const grp = NAME_GROUPS.find(([re]) => re.test(rest));
                const sc = !grp && SCHOOL_ALIAS.find(([re]) => re.test(rest));
                if (sc)
                    res = { ok: (C.schoolCount[sc[1]] || 0) >= N, label: `${N} mágicas de ${sc[1]}` };
                else if (grp)
                    res = { ok: known.filter(k => grp[1](k.d)).length >= N, label: `${N} mágicas: ${t.replace(/^\d+\s+\S+\s*/, '')}` };
                else
                    res = { ok: null, label: t };
            }
            if (inc) {
                const r2 = this.atom(inc, C);
                res = { ok: res.ok === false || r2.ok === false ? false : (res.ok && r2.ok) ? true : null, label: res.label + ' incluindo ' + r2.label };
            }
            return res;
        }
        if (/^outra m[aá]gica$/.test(n))
            return { ok: C.known.size >= 1, label: 'outra mágica' };
        /* Perícia citada com nível */
        /* Nome de mágica (inclusive listas com "/") */
        const opts = /\//.test(t) && !/\/nt\b/i.test(t) && !/\bp\//i.test(t) ? t.split('/') : [t];
        const found = opts.map(o => resolveSpellRef(o)).filter(Boolean);
        if (found.length) {
            const has = found.find(sp => C.known.has(sp.key));
            return has ? { ok: true, label: has.n } : { ok: false, label: found.map(sp => sp.n).join(' ou ') };
        }
        /* Vantagem com o mesmo nome (ex.: Empatia) */
        const adv = DB.advantages.find(x => norm(x.n) === n);
        if (adv)
            return { ok: CoreEngine.hasTrait(C.out.effState, adv.k), label: 'Vantagem ' + adv.n };
        return { ok: null, label: t };
    },
    /* Resultado: ok (true/false), faltando (lista legível), incertos */
    check(sp, C) {
        let tree = PRE_MEMO.get(sp.pre);
        if (!tree)
            PRE_MEMO.set(sp.pre, tree = this.parse(sp.pre));
        const missing = [], unsure = [];
        let ok = true;
        for (const clause of tree) {
            const alts = clause.map(alt => alt.map(a => this.atom(a, C)));
            const altOk = alts.map(r => r.every(x => x.ok !== false));
            if (!altOk.some(Boolean)) {
                ok = false;
                missing.push(alts.map(r => r.filter(x => x.ok === false).map(x => x.label).join(' e ')).join(' ou '));
            }
            for (const r of alts)
                for (const x of r)
                    if (x.ok === null)
                        unsure.push(x.label);
        }
        return { ok, missing, unsure };
    }
};
/* NH e custo das mágicas (Mental/Difícil; Muito Difícil quando marcada com *) */
MagicEngine.amFor = function (sp, inst, out) {
    if (!out.magery)
        return 0;
    const def = findTrait('aptidao_magica'), t = def.types[out.amType] || def.types[0];
    if (t.school && out.amSchool && !spellTags(sp, inst).includes(out.amSchool) && sp.n !== 'Recuperação de Força')
        return out.racialAM || 0;
    return out.magery;
};
/* Mágica "avançada": exige AM 2+ ou IQ 13+ em todos os caminhos de algum pré-requisito (Magia, pág. 92) */
const ADV_MEMO = new Map();
MagicEngine.isAdvanced = function (sp, depth) {
    if (ADV_MEMO.has(sp.key))
        return ADV_MEMO.get(sp.key);
    if ((depth || 0) > 12)
        return false;
    ADV_MEMO.set(sp.key, false);
    const adv = a => {
        const n = norm(a.trim());
        let m;
        if ((m = /^am\s*(\d)/.exec(n)))
            return +m[1] >= 2;
        if ((m = /^iq\s*(\d+)/.exec(n)))
            return +m[1] >= 13;
        const ref = resolveSpellRef(a);
        return ref ? this.isAdvanced(ref, (depth || 0) + 1) : false;
    };
    const r = this.parse(sp.pre).some(clause => clause.every(alt => alt.some(adv)));
    ADV_MEMO.set(sp.key, r);
    return r;
};
MagicEngine.MANA = { nula: { l: 'Nula', mod: null, all: false }, baixa: { l: 'Baixa', mod: -5, all: false }, normal: { l: 'Normal', mod: 0, all: false }, alta: { l: 'Alta', mod: 0, all: true }, muito_alta: { l: 'Muito alta', mod: 0, all: true } };
MagicEngine.evaluateAll = function (state, out) {
    if (!state.spells.length)
        return [];
    const C = this.ctx(state, out);
    return state.spells.map(inst => {
        const sp = findSpell(inst.n);
        if (!sp)
            return { id: inst.id, name: inst.n, points: 0, nh: 0, missing: ['Mágica não encontrada no banco'], unsure: [] };
        const d = sp.vh ? 'MD' : 'D', am = this.amFor(sp, inst, out);
        const base = out.final.IQ + am + out.meBonus;
        const rel = inst.i - SkillsEngine.OFFSET[d];
        const chk = this.check(sp, C);
        const cap = state.campaign.nhCap;
        const nh = base + rel;
        let points = SkillsEngine.costAt('M', d, inst.i), doubled = false;
        if (state.campaign.illiterateMage !== false && !out.literate && this.isAdvanced(sp)) {
            points = Math.max(2, points * 2);
            doubled = true;
        }
        const mana = this.MANA[state.campaign.mana || 'normal'] || this.MANA.normal;
        const cast = mana.mod === null || (!mana.all && !out.magery) ? null : nh + mana.mod;
        return { id: inst.id, sp, name: sp.n + (inst.spec ? ' (' + inst.spec + ')' : ''), d, am, base, rel, nh, cast, doubled,
            points, missing: chk.ok ? [] : chk.missing, unsure: chk.unsure, over: cap > 0 && nh > cap };
    });
};
