"use strict";
/* Ficha do personagem: estado, telas, salvar/abrir e impressão */
/* ==========================================================================
   ESTADO, INTERFACE E PERSISTÊNCIA
   ========================================================================== */
const STORAGE_KEY = 'gurps3e.character.v1';
const uid = () => Math.random().toString(36).slice(2, 10);
const $ = (id) => document.getElementById(id);
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmtPts = (n) => { const neg = n < 0, a = Math.abs(n), i = Math.floor(a), h = a - i >= 0.5; return (neg ? '−' : '') + (i === 0 && h ? '' : i) + (h ? '½' : ''); };
const fmtSigned = (n) => (n > 0 ? '+' : '') + fmtPts(n);
const fmtMoney = (n) => (n < 0 ? '−$' : '$') + Math.abs(Math.round(n)).toLocaleString('pt-BR');
const fmtKg = (n) => (Math.round(n * 100) / 100).toLocaleString('pt-BR');
const MAX_SKILL_STEP = 40;
/* o Mestre está criando ou editando um NPC na Ficha (ver papel.ts) */
const editandoNpc = () => { try {
    return !!localStorage.getItem('gurps3e.npc.edicao');
}
catch (e) {
    return false;
} };
function defaultState() {
    return {
        version: 1,
        meta: { nome: '', jogador: '', raca: 'Humano', idade: '', altura: '', peso: '', aparencia: '', historia: '' },
        campaign: { points: 100, disLimit: -40, quirkLimit: 5, nhCap: 0, wealth: 1000, freeSpells: false,
            literate: false, useDefaults: true, hitLocation: true, shieldDamage: false, ignoreEnc: false, campaignDis: false,
            mana: 'normal', magiaDireta: true, illiterateMage: true, amLimits: true, coldIron: false, lycan: true, clerical: true,
            racialBuyoff: true, koboldLimits: true, dwarfEnc: 'kg', races: null,
            amCinematic: false, amAttrLimit: false,
            psiUnusual: '0', psiCap: '0', psiDouble: '0', psiMax25: false, psiSideFx: true,
            supUnusual: '0', supSt: true,
            cyberPay: 'both', cyberRarity: '0', cyb_membros: false, cyb_armas: false, cyb_corpo: false, cyb_olhos: false, cyb_ouvidos: false, cyb_comunicacao: false, cyb_chips: false,
            tl: '0', lcMin: '0', ve_armas: false, ve_armas_mao: false, ve_armaduras: false,
            ut_feixe: false, ut_fogo: false, ut_pesadas: false, ut_mao: false, ut_armaduras: false, ut_defesas: false,
            yrthStatus: false, yrthWealth: false, yrthMartial: false, yrthClericato: false, yrthIntolerance: false, yrthCodes: false, yrthDuty: false, yrthLegal: false, yrthTL: false },
        attrs: { ST: 10, DX: 10, IQ: 10, HT: 10 },
        advantages: [], disadvantages: [], quirks: [],
        skills: [{ id: uid(), n: 'Língua', spec: 'Português (materna)', t: 'M', d: 'M', base: 'IQ', lang: true, native: true, i: 0 }],
        armor: { cabeca: 0, tronco: 1, bracos: 0, pernas: 0, maos: 0, pes: 2 },
        shield: 0, weapons: [], items: [], spells: [],
        race: { k: 'humano', off: [], gm: 0 },
        plugins: { magia: false, grimorio: false, racas: false, fantasy: false, artes_marciais: false, psiquismo: false, supers: false, cyberpunk: false, viagem_espacial: false, ultra_tech: false, fantasy_folk: false }
    };
}
function migrate(s) {
    const d = defaultState();
    if (!s || typeof s !== 'object')
        return d;
    const out = Object.assign(d, s);
    out.meta = Object.assign(defaultState().meta, s.meta || {});
    out.campaign = Object.assign(defaultState().campaign, s.campaign || {});
    out.attrs = Object.assign(defaultState().attrs, s.attrs || {});
    out.armor = Object.assign({ cabeca: 0, tronco: 0, bracos: 0, pernas: 0, maos: 0, pes: 0 }, s.armor || {});
    for (const k of ['advantages', 'disadvantages', 'quirks', 'skills', 'weapons', 'items', 'spells'])
        if (!Array.isArray(out[k]))
            out[k] = [];
    out.race = Object.assign({ k: 'humano', off: [], gm: 0 }, s.race || {});
    out.plugins = Object.assign(defaultState().plugins, s.plugins || {});
    out.advantages.forEach(a => { if (a.k === 'aptidao_magica' && a.lv === undefined) {
        a.lv = (a.opt || 0) + 1;
        a.type = 0;
    } });
    out.spells.forEach(x => { x.id = x.id || uid(); if (!Number.isFinite(x.i))
        x.i = 1; });
    out.maneuvers = Array.isArray(s.maneuvers) ? s.maneuvers : [];
    out.powers = Array.isArray(s.powers) ? s.powers.filter(p => p && (findPsiPower(p.k) || findSuperPower(p.k) || p.k === 'custom')).map(p => {
        const o = { id: p.id || uid(), k: p.k, lv: Math.max(1, parseInt(p.lv, 10) || 1), mods: Array.isArray(p.mods) ? p.mods : [] };
        if (!findPsiPower(p.k))
            o.sk = Number.isFinite(+p.sk) ? Math.max(-1, Math.round(+p.sk)) : -1;
        if (p.k === 'custom') {
            const c = p.custom || {};
            o.custom = { n: String(c.n || ''), cn: Math.max(0, Number(c.cn) || 0), t: ['M', 'F', 'V'].includes(c.t) ? c.t : 'M' };
        }
        return o;
    }) : [];
    out.cyber = Array.isArray(s.cyber) ? s.cyber.filter(c => c && findCyber(c.k)).map(c => {
        const o = { id: c.id || uid(), k: c.k, lv: Math.max(1, parseInt(c.lv, 10) || 1), perm: c.perm !== false };
        if (Number.isFinite(+c.opt))
            o.opt = +c.opt;
        if (c.m !== undefined && c.m !== '')
            o.m = +c.m || 0;
        if (c.p !== undefined && c.p !== '')
            o.p = +c.p || 0;
        if (c.note)
            o.note = String(c.note);
        return o;
    }) : [];
    out.skills.forEach(x => { x.id = x.id || uid(); if (!Number.isFinite(x.i))
        x.i = 1; });
    out.advantages.concat(out.disadvantages, out.weapons, out.items).forEach(x => { x.id = x.id || uid(); });
    out.weapons.forEach(w => { const def = findWeapon(w.k); w.q = def ? weaponQuality(def, w.q).q : 'boa'; });
    return out;
}
/* ==========================================================================
   Itens personalizados vindos de fichas antigas (ex.: armas mágicas e armadura élfica).
   - Arma: entrada em S.weapons com "def" próprio ({n, g, modes:[{t,b,m,r,x}], kg, $}); x multiplica o dano básico (BAL×2).
   - Armadura: S.armorKg substitui o peso total da armadura; S.armorNames troca o nome das peças.
   ========================================================================== */
const CUSTOM_W = {};
const _findWeapon = findWeapon;
// @ts-expect-error A função original é trocada de propósito por uma versão ampliada.
findWeapon = function (k) { return CUSTOM_W[k] || _findWeapon(k); };
function registerCustomWeapons(S) {
    (S && S.weapons || []).forEach(w => { if (w.def && w.k) {
        if (w.def.tr) {
            w.def.half = arsRange(w.def.half);
            w.def.max = arsRange(w.def.max);
        }
        w.def.k = w.k;
        w.def.custom = true;
        if (w.def.$ === undefined)
            w.def.$ = 0;
        if (w.def.kg === undefined)
            w.def.kg = 0;
        CUSTOM_W[w.k] = w.def;
    } });
}
const _coreCompute = CoreEngine.compute.bind(CoreEngine);
CoreEngine.compute = function (state) {
    registerCustomWeapons(state);
    const out = _coreCompute(state);
    (out.weapons || []).forEach(w => {
        if (!w.def || !w.def.custom || w.ranged || !w.modes)
            return;
        w.modes.forEach((md, i) => {
            const src = w.def.modes[i];
            if (!src || !(src.x > 1))
                return;
            const b = src.b === 'GDP' ? out.dmg.gdp : out.dmg.bal;
            md.dmg = Dice.fmt({ d: b.d * src.x, m: b.m * src.x + (src.m || 0) });
        });
    });
    if (state.armorNames && out.armor)
        Object.entries(state.armorNames).forEach(([L, n]) => { if (out.armor[L])
            out.armor[L].n = n; });
    return out;
};
let ARS_CUR = null;
const _armorPiece = EquipmentEngine.armorPiece.bind(EquipmentEngine);
EquipmentEngine.armorPiece = function (loc, idx) {
    const c = ARS_CUR && ARS_CUR.customArmor && ARS_CUR.customArmor[loc];
    return c ? { n: c.n, dp: +c.dp || 0, rd: +c.rd || 0, cost: +c.cost || 0, kg: +c.kg || 0, obs: c.obs || '' } : _armorPiece(loc, idx);
};
const _eqCompute = EquipmentEngine.compute.bind(EquipmentEngine);
EquipmentEngine.compute = function (S, out) {
    ARS_CUR = S;
    let r;
    try {
        r = _eqCompute(S, out);
    }
    finally {
        ARS_CUR = null;
    }
    if (Number.isFinite(+S.armorKg) && S.armorKg !== null && S.armorKg !== '') {
        const armorKg = DB.armorLocations.reduce((t, L) => t + (r.armor[L.k] ? +r.armor[L.k].kg || 0 : 0), 0);
        r.weight += +S.armorKg - armorKg;
    }
    return r;
};
for (const fn of ['updateCharacterSheet', 'renderStatic', 'renderArmorSelects']) {
    const f0 = window[fn];
    if (typeof f0 === 'function')
        window[fn] = function () { applyDupNames(); return f0.apply(this, arguments); };
}
/* Ultra-Tech: material das armaduras medievais e defletores/cortinas */
const _eqCompute2 = EquipmentEngine.compute.bind(EquipmentEngine);
EquipmentEngine.compute = function (S, out) {
    const r = _eqCompute2(S, out);
    const ut = PluginsManager.isActive(S, 'ultra_tech');
    const m = ut && S.armorMat && DB.armorMats[S.armorMat];
    if (m)
        for (const L of DB.armorLocations) {
            const a = DB.armor[L.k][S.armor[L.k] || 0], p = r.armor[L.k];
            if (!p || (S.customArmor && S.customArmor[L.k]) || !matApplies(m, a) || p.n !== a[0])
                continue;
            const dc = p.cost * (m.cost - 1), dk = p.kg * (m.kg - 1);
            p.rd += m.rd;
            p.rdTotal += m.rd;
            p.cost += dc;
            p.kg += dk;
            r.cost += dc;
            r.weight += dk;
            p.n += ' (' + m.n.replace(/ \(NT\d+\)$/, '') + ')';
        }
    const f = ut ? DB.fields[S.field || 0] : null;
    if (f && (S.field || 0) > 0) {
        for (const L of DB.armorLocations) {
            const p = r.armor[L.k];
            if (!p)
                continue;
            if (f[1])
                p.dp = Math.max(p.dp, f[1]);
            if (f[2]) {
                p.rdTotal += f[2];
                p.rdField = f[2];
            }
        }
        r.armorDP = r.armor.tronco.dp;
        r.cost += f[3];
        r.weight += f[4];
        r.field = { n: f[0], dp: f[1], rd: f[2] };
    }
    r.weight = Math.round(r.weight * 100) / 100;
    return r;
};
/* a importação valida as armas pelo banco: registra as personalizadas antes */
/* (a envoltória do validateSheet foi para session.js, logo depois da função) */
let characterState;
try {
    characterState = migrate(JSON.parse(localStorage.getItem(STORAGE_KEY)));
}
catch (e) {
    characterState = defaultState();
}
let derived = null;
/* ---------- Persistência ---------- */
let saveTimer = null;
function saveLocal(showToast) {
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(characterState));
        if (showToast)
            toast('Ficha salva neste navegador.');
        return true;
    }
    catch (e) {
        if (showToast)
            toast('O navegador bloqueou o salvamento local. Use Exportar JSON para guardar a ficha.');
        return false;
    }
}
function scheduleSave() { clearTimeout(saveTimer); saveTimer = setTimeout(() => saveLocal(false), 400); }
let toastTimer = null;
/* com uma janela modal aberta, o aviso vira popover para ficar por cima dela */
function toast(msg) {
    const t = $('toast');
    t.textContent = msg;
    t.removeAttribute('popover');
    if (t.showPopover && document.querySelector('dialog:modal')) {
        t.setAttribute('popover', 'manual');
        t.showPopover();
    }
    t.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { t.removeAttribute('popover'); t.classList.remove('show'); }, 2600);
}
/* ---------- Foco preservado entre re-renderizações ---------- */
function withFocus(fn) {
    const a = document.activeElement, key = a && a.dataset ? a.dataset.fk : null;
    fn();
    if (key) {
        const el = document.querySelector('[data-fk="' + key + '"]');
        if (el)
            el.focus();
    }
}
/* ---------- Renderização ---------- */
const ATTR_INFO = { ST: 'Força', DX: 'Destreza', IQ: 'Inteligência', HT: 'Vitalidade' };
function renderAttributes() {
    $('attrs').innerHTML = Object.keys(ATTR_INFO).map(k => `
    <div class="attr">
      <span class="abbr">${k}</span><span class="full">${ATTR_INFO[k]}<br><span id="ar-mod-${k}"></span></span>
      <span class="stepper">
        <button type="button" data-act="attr-dec" data-k="${k}" data-fk="attr-dec-${k}" aria-label="Diminuir ${ATTR_INFO[k]}">−</button>
        <input type="number" inputmode="numeric" min="1" max="${PluginsManager.isActive(characterState, 'supers') ? 300 : 40}" data-attr="${k}" data-fk="attr-${k}" aria-label="${ATTR_INFO[k]} (valor final)" value="${characterState.attrs[k]}">
        <button type="button" data-act="attr-inc" data-k="${k}" data-fk="attr-inc-${k}" aria-label="Aumentar ${ATTR_INFO[k]}">+</button>
      </span>
      <span class="cost"><b id="ac-${k}">0</b> pts</span>
    </div>`).join('');
}
function amControl(def, t, kind) {
    if (characterState.campaign.amLimits === false)
        t.type = 0;
    const tp = def.types[t.type || 0] || def.types[0];
    return `<span style="display:flex;flex-direction:column;gap:4px;align-items:flex-end">
    <select data-amtype="${t.id}" data-fk="amt-${t.id}" aria-label="Tipo de Aptidão Mágica">${def.types.filter((x, i) => i === 0 || characterState.campaign.amLimits !== false).map((x, i) => `<option value="${i}" ${i === (t.type || 0) ? 'selected' : ''}>${esc(x.l)} (${x.a}/${x.b})</option>`).join('')}</select>
    ${tp.school ? `<select data-amschool="${t.id}" aria-label="Escola da Aptidão">${SCHOOLS.map(sc => `<option ${t.school === sc ? 'selected' : ''}>${esc(sc)}</option>`).join('')}</select>` : ''}
    <span class="stepper sm"><button type="button" data-act="tlv-dec" data-id="${t.id}" data-kind="${kind}" data-fk="tlvd-${t.id}" aria-label="Menos um nível">−</button><output>${t.lv || 1}</output><button type="button" data-act="tlv-inc" data-id="${t.id}" data-kind="${kind}" data-fk="tlvi-${t.id}" aria-label="Mais um nível">+</button></span></span>`;
}
function traitControl(def, t, kind) {
    if (def && def.am)
        return amControl(def, t, kind);
    if (!def)
        return `<input type="number" class="inline-select" style="width:64px" data-tcost="${t.id}" data-kind="${kind}" value="${t.cost}" aria-label="Custo">`;
    if (def.contact) {
        const sel = (f, list, v) => `<select data-tcon="${t.id}" data-kind="${kind}" data-f="${f}" aria-label="${esc(def.n)}">${list.map((l, i) => `<option value="${i}" ${i === v ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select>`;
        return `<span style="display:flex;flex-direction:column;gap:4px;align-items:flex-end">${sel('nh', ['NH 12 (5)', 'NH 15 (10)', 'NH 18 (15)', 'NH 21 (20)'], t.cnh || 0)}${sel('fr', ['Quase sempre (15) ×3', 'Muito frequente (12) ×2', 'Frequente (9) ×1', 'Raro (6) ×½'], t.cfr === undefined ? 2 : t.cfr)}${sel('rl', ['Totalmente confiável ×3', 'Normalmente confiável ×2', 'Meio confiável ×1', 'Não confiável ×½'], t.crl === undefined ? 2 : t.crl)}</span>`;
    }
    if (def.opts) {
        const yl = def.optsYrth && characterState.campaign.yrthLegal ? def.optsYrth : null;
        return `<select data-topt="${t.id}" data-kind="${kind}" data-fk="topt-${t.id}" aria-label="Nível de ${esc(def.n)}">${def.opts.map((o, i) => `<option value="${i}" ${i === (t.opt || 0) ? 'selected' : ''}>${esc(yl ? yl[i] : o.l)} (${o.c})</option>`).join('')}</select>`;
    }
    if (def.k === 'clericato' && characterState.campaign.yrthClericato)
        return '<span class="hint">Yrth: 5</span>';
    if (def.lv)
        return `<span class="stepper sm"><button type="button" data-act="tlv-dec" data-id="${t.id}" data-kind="${kind}" data-fk="tlvd-${t.id}" aria-label="Menos um nível">−</button><output>${t.lv || 1}</output><button type="button" data-act="tlv-inc" data-id="${t.id}" data-kind="${kind}" data-fk="tlvi-${t.id}" aria-label="Mais um nível">+</button></span>`;
    if (def.v)
        return `<input type="number" class="inline-select" style="width:64px" data-tcost="${t.id}" data-kind="${kind}" min="${def.v[0]}" max="${def.v[1]}" value="${t.cost}" aria-label="Custo de ${esc(def.n)}">`;
    return '<span></span>';
}
function racialTraitRows(kind) {
    const R = RaceEngine.effective(characterState);
    return R.comps.filter(x => x.c.kind === kind).map(({ c, v, on }) => {
        const def = findTrait(c.k, kind);
        let name = def ? def.n : c.k;
        if (def && def.opts)
            name += ' (' + def.opts[c.opt || 0].l + ')';
        if (def && (def.lv || def.am))
            name += ' ' + (c.lv || 1);
        const btn = on ? (kind === 'dis' ? 'Recomprar' : 'Remover') : 'Restaurar';
        const what = on ? (kind === 'dis' ? `Recomprar ${name}: custa ${fmtPts(-v)} pts` : `Remover ${name}: devolve ${fmtPts(v)} pts`) : `Restaurar ${name}`;
        return `<div class="row trait racial ${on ? '' : 'off'}">
      <div class="name"><strong>${esc(name)}</strong> <span class="racial-chip">racial: ${esc(R.def.n)}</span>${c.note ? `<small>${esc(c.note)}</small>` : ''}${c.optional ? '<small>Opcional no livro</small>' : ''}</div>
      ${characterState.campaign.racialBuyoff !== false || c.optional ? `<button class="mini" type="button" data-act="race-toggle" data-id="${c.optional ? '+' + c.id : c.id}" data-fk="rt-${c.id}" aria-label="${esc(what)}">${btn}</button>` : '<span></span>'}
      <span class="pts">${on ? fmtPts(v) : '0'}</span><span></span></div>`;
    }).join('');
}
function renderTraits(kind) {
    const list = kind === 'adv' ? characterState.advantages : characterState.disadvantages;
    const el = $(kind === 'adv' ? 'advList' : 'disList');
    const racial = racialTraitRows(kind);
    if (!list.length) {
        el.innerHTML = racial + (racial ? '' : `<p class="empty">Nenhuma ${kind === 'adv' ? 'vantagem' : 'desvantagem'} ainda. Use a busca acima.</p>`);
        return;
    }
    el.innerHTML = racial + list.map(t => {
        const def = findTrait(t.k, kind);
        let name = def ? def.n : t.n;
        if (def && def.am && derived && derived.racialAM)
            name += ' (níveis além do racial)';
        const note = def ? [def.note, def.plugin ? 'Fonte: ' + bookLabel(def) + '.' : ''].filter(Boolean).join(' ') : 'Item personalizado';
        return `<div class="row trait">
      <div class="name"><strong>${esc(name)}</strong>${note ? `<small>${esc(note)}</small>` : ''}
        <input type="text" data-tnote="${t.id}" data-kind="${kind}" placeholder="Detalhe (opcional)" value="${esc(t.note || '')}" aria-label="Detalhe de ${esc(name)}">${typeof Biblioteca !== 'undefined' && Biblioteca ? Biblioteca.botaoDoTraco(t) : ''}
        ${kind === 'dis' && characterState.campaign.campaignDis ? `<label class="chk"><input type="checkbox" data-cdis="${t.id}" ${t.campaignDis ? 'checked' : ''}> Obrigatória da campanha (fora do teto)</label>` : ''}</div>
      ${traitControl(def, t, kind)}
      <span class="pts" id="tc-${t.id}"></span>
      <button class="x" type="button" data-act="trait-del" data-id="${t.id}" data-kind="${kind}" aria-label="Remover ${esc(name)}">×</button>
    </div>`;
    }).join('');
}
function renderQuirks() {
    const q = characterState.quirks;
    const R = RaceEngine.effective(characterState);
    const racial = R.comps.filter(x => x.c.kind === 'quirk').map(({ c, on }) => `<div class="quirk racial ${on ? '' : 'off'}">
      <span>${esc(c.text)} <span class="racial-chip">racial</span></span>
      ${characterState.campaign.racialBuyoff !== false ? `<button class="mini" type="button" data-act="race-toggle" data-id="${c.id}" aria-label="${on ? 'Remover' : 'Restaurar'} peculiaridade racial">${on ? 'Remover' : 'Restaurar'}</button>` : '<span></span>'}</div>`).join('');
    $('quirkList').innerHTML = racial + (q.length ? q.map((v, i) => `<div class="quirk">
      <input type="text" data-quirk="${i}" data-fk="quirk-${i}" value="${esc(v)}" placeholder="Ex.: coleciona moedas antigas" aria-label="Peculiaridade ${i + 1}">
      <button class="x" type="button" data-act="quirk-del" data-i="${i}" aria-label="Remover peculiaridade ${i + 1}">×</button></div>`).join('')
        : (racial ? '' : '<p class="empty">Peculiaridades são traços menores que valem −1 ponto cada.</p>'));
}
const DIF_LABEL = { F: 'Fácil', M: 'Média', D: 'Difícil', MD: 'Muito Difícil' };
const ntName = n => characterState.campaign.yrthTL && PluginsManager.isActive(characterState, 'fantasy') ? n.replace('/NT', ' (NT 3)') : n;
function renderSkills() {
    const el = $('skillList');
    if (!characterState.skills.length) {
        el.innerHTML = '<p class="empty">Nenhuma perícia ainda. Use a busca acima.</p>';
        return;
    }
    el.innerHTML = characterState.skills.map(s => {
        const sdef = findSkill(s.n);
        const typeTxt = (sdef && sdef.plugin ? bookLabel(sdef) + '. ' : '') + (s.offhand ? '2 pontos por nível; cada nível tira 1 do redutor −4 da mão inábil para a arma indicada (Fantasy, pág. 63)' : (s.t === 'F' ? 'Física' : 'Mental') + '/' + DIF_LABEL[s.d] + ', base ' + s.base);
        const needSpec = !!((findSkill(s.n) || {}).spec || s.lang);
        let extra = '';
        if (s.custom) {
            extra = `<span style="display:flex;gap:6px;margin-top:4px;flex-wrap:wrap">
        <select data-sk-t="${s.id}" aria-label="Tipo">${['F', 'M'].map(v => `<option value="${v}" ${s.t === v ? 'selected' : ''}>${v === 'F' ? 'Física' : 'Mental'}</option>`).join('')}</select>
        <select data-sk-d="${s.id}" aria-label="Dificuldade">${['F', 'M', 'D', 'MD'].map(v => `<option value="${v}" ${s.d === v ? 'selected' : ''}>${DIF_LABEL[v]}</option>`).join('')}</select>
        <select data-sk-b="${s.id}" aria-label="Atributo base">${['DX', 'IQ', 'HT', 'ST'].map(v => `<option ${s.base === v ? 'selected' : ''}>${v}</option>`).join('')}</select></span>`;
        }
        else if (s.lang && !s.native) {
            extra = `<span style="display:block;margin-top:4px"><select data-sk-d="${s.id}" aria-label="Dificuldade do idioma">${['F', 'M', 'D', 'MD'].map(v => `<option value="${v}" ${s.d === v ? 'selected' : ''}>${DIF_LABEL[v]}</option>`).join('')}</select></span>`;
        }
        return `<div class="row skill ${s.racialGrant ? 'racial' : ''}">
      <div class="name"><strong>${esc(ntName(s.n))}</strong>${s.racialGrant ? ' <span class="racial-chip">racial</span>' : ''}<small>${s.native ? 'Língua materna: NH = IQ sem custo' : esc(typeTxt)}${s.racialGrant ? '. O nível racial é gratuito; pague só o que subir acima dele.' : ''}</small>
        ${needSpec ? `<input type="text" data-sk-spec="${s.id}" placeholder="${s.lang ? 'Qual idioma?' : s.offhand ? 'Qual arma?' : 'Especialização'}" value="${esc(s.spec || '')}" aria-label="Especialização de ${esc(s.n)}">` : ''}${extra}</div>
      <span class="lvl" id="sl-${s.id}"></span>
      <span class="stepper sm"><button type="button" data-act="sk-dec" data-id="${s.id}" data-fk="skd-${s.id}" aria-label="Menos pontos em ${esc(s.n)}">−</button><output id="sp-${s.id}"></output><button type="button" data-act="sk-inc" data-id="${s.id}" data-fk="ski-${s.id}" aria-label="Mais pontos em ${esc(s.n)}">+</button></span>
      <span class="nh" id="sn-${s.id}" title="Nível de habilidade"></span>
      ${s.racialGrant ? '<span></span>' : `<button class="x" type="button" data-act="sk-del" data-id="${s.id}" aria-label="Remover ${esc(s.n)}">×</button>`}
    </div>`;
    }).join('');
}
/* ---------- Configurações de jogo (regras opcionais e decisões do GM) ---------- */
const OPT_RULES = [
    { g: 'Módulo Básico', items: [
            { k: 'literate', l: 'Campanha alfabetizada', d: 'Alfabetização passa a custar 0 e Analfabetismo −10. Desligado (padrão medieval): Alfabetização 10, Analfabetismo 0. MB, pág. 21.' },
            { k: 'useDefaults', l: 'Usar níveis pré-definidos', d: 'Armas e escudo sem perícia usam o nível pré-definido (ex.: DX−5). O GM pode mudar ou proibir. MB, pág. 44.' },
            { k: 'hitLocation', l: 'Ponto de Impacto (armadura por local)', d: 'Desligado: a proteção do tronco vale para todos os ataques. MB, pág. 210.' },
            { k: 'shieldDamage', l: 'Dano sofrido pelo escudo', d: 'Mostra RD/PV do escudo na ficha. Regra opcional, MB, pág. 120.' },
            { k: 'ignoreEnc', l: 'Não usar regras de carga', d: 'Simplificação para campanhas que não querem controlar peso. MB, pág. 76.' },
            { k: 'campaignDis', l: 'Desvantagens obrigatórias da campanha fora do teto', d: 'Permite marcar desvantagens que todos os PCs têm (ex.: Dever à Agência); elas contam pontos, mas não entram no teto. MB, pág. 26.' }
        ] },
    { g: 'Magia', plugin: 'magia', items: [
            { k: 'mana', sel: [['nula', 'Nula'], ['baixa', 'Baixa (−5, só magos)'], ['normal', 'Normal (só magos)'], ['alta', 'Alta (qualquer um)'], ['muito_alta', 'Muito alta (qualquer um)']], l: 'Nível de mana da campanha', d: 'Define quem realiza mágicas e com que redutor. Magia, pág. 6.' },
            { k: 'magiaDireta', l: 'Mágica de projétil ou jato acerta sem segundo teste', d: 'Regra da casa: passou no teste da mágica, ela acerta. O alvo ainda pode se defender. Desligado, vale o livro: depois da mágica, um teste de Arremesso de Mágica (projétil) ou de Jato Mágico (jato) para acertar. Magia, pág. 94.' },
            { k: 'illiterateMage', l: 'Mago analfabeto paga o dobro', d: 'Mágicas que exigem AM 2+ ou IQ 13+ custam o dobro (mínimo 2) para quem não é alfabetizado. Magia, pág. 92.' },
            { k: 'amLimits', l: 'Permitir limitações da Aptidão Mágica', d: 'Uma Única Escola, Solitária, Sol, Estrelas e Lua. Magia, pág. 93.' },
            { k: 'coldIron', l: 'Ferro frio', d: 'Magos não usam armadura nem carregam equipamento de ferro; a ficha avisa. Regra opcional, Magia, pág. 94.' },
            { k: 'freeSpells', l: 'Liberar mágicas sem pré-requisitos', d: 'Exceção concedida pelo GM; a ficha continua mostrando o que falta.' },
            { k: 'lycan', l: 'Permitir Licantropos', d: 'Magia, pág. 100.' },
            { k: 'clerical', l: 'Permitir magia clerical (Abençoado)', d: 'O GM decide se clérigos têm poderes no mundo. Magia, págs. 84–85.' }
        ] },
    { g: 'Raças', plugin: 'racas', items: [
            { k: 'racialBuyoff', l: 'Permitir remover ou recomprar traços raciais', d: '“Se o GM permitir”. Magia, pág. 97.' },
            { k: 'koboldLimits', l: 'Limites sugeridos para Kobolds', d: 'IQ e ST compradas até 10. Magia, pág. 99.' },
            { k: 'dwarfEnc', sel: [['kg', '2,5/5/10/15 × ST em kg (Fantasy, pág. 120)'], ['literal', '5/10/20/30 × ST (texto do Magia)'], ['humana', 'Igual à humana']], l: 'Carga de Anões e Gnomos', d: 'O Fantasy confirma a escala em kg; o Magia traz os números em libras. Magia, págs. 97–98.' },
            { k: 'races', races: true, l: 'Raças permitidas na campanha', d: 'O GM decide quantos não-humanos aceita. Magia, pág. 97; Fantasy, pág. 119.' }
        ] },
    { g: 'Artes Marciais', plugin: 'artes_marciais', items: [
            { k: 'amCinematic', l: 'Campanha cinematográfica', d: 'Libera as vantagens e perícias cinematográficas. As perícias exigem Treinado por um Mestre ou Mestre de Armas. Artes Marciais, págs. 19 e 27–40.' },
            { k: 'amAttrLimit', l: 'Limites da campanha realista', d: 'Avisa quando os atributos passam de 100 pontos ou de 15. Artes Marciais, pág. 18.' }
        ] },
    { g: 'Psiquismo', plugin: 'psiquismo', items: [
            { k: 'psiUnusual', sel: [['0', 'Todo mundo tem poderes (0)'], ['25', 'Muito comuns: todo mundo conhece um psi (25)'], ['50', 'Comuns (50)'], ['100', 'Difundidos: um ou dois por cidade (100)'], ['150', 'Raros: uma dúzia por país (150)'], ['200', 'Muito raros: os PCs e um ou dois grupos (200)'], ['250', 'Incrivelmente raros: só os PCs (250)']], l: 'Antecedentes Incomuns para ter poderes psi', d: 'Custo somado automaticamente a quem tem algum poder. Psiquismo, pág. 96.' },
            { k: 'psiCap', sel: [['0', 'Sem teto'], ['5', '5'], ['10', '10'], ['15', '15'], ['20', '20']], l: 'Teto de Potência', d: 'Potência Limitada. Psiquismo, págs. 89 e 91.' },
            { k: 'psiDouble', sel: [['0', 'Não dobra'], ['10', 'Acima de 10'], ['12', 'Acima de 12'], ['15', 'Acima de 15'], ['20', 'Acima de 20']], l: 'Custo dobrado de Potência', d: 'Cada nível acima do limite custa o dobro. Psiquismo, pág. 89.' },
            { k: 'psiMax25', l: 'Potência e NH até 25 na criação', d: 'Sugestão para campanhas de psis poderosos. Psiquismo, pág. 87.' },
            { k: 'psiSideFx', l: 'Efeitos colaterais fora do teto de desvantagens', d: 'Até −5 em efeitos especiais e −15 em inconvenientes não contam no teto. Psiquismo, pág. 88.' }
        ] },
    { g: 'Supers', plugin: 'supers', intro: 'O Supers sugere 100 pontos de desvantagens (pág. 15); se quiser, ajuste o limite em Criação de personagens. Os valores pré-definidos de perícias usam atributos até 20 (pág. 26).', items: [
            { k: 'supUnusual', sel: [['0', 'Todo mundo tem super-poderes (0)'], ['25', 'Muito comuns: todo mundo conhece um super (25)'], ['50', 'Comuns: dá para ver um na mercearia (50)'], ['100', 'Espalhados: um ou dois por cidade grande (100)'], ['150', 'Raros: um punhado por país (150)'], ['200', 'Muito raros: os PCs e um ou outro grupo (200)'], ['250', 'Incrivelmente raros: só os PCs (250)']], l: 'Antecedentes Incomuns para ter super-habilidades', d: 'Somado a quem tem super-poder, super-vantagem ou super-desvantagem. Supers, pág. 11.' },
            { k: 'supSt', l: 'ST Ampliada', d: 'ST acima de 15 custa +10 por ponto até 23, +5 até 30 e +½ depois (ST 250 = 285). A Fadiga não acompanha: some +1 por 5 pontos gastos em ST Ampliada (use Fadiga Extra). Supers, pág. 39.' }
        ] },
    { g: 'Cyberware (Cyberpunk e Ultra-Tech)', plugin: 'cyberpunk|ultra_tech', intro: 'Os biônicos do Ultra-Tech (págs. 104–110) entram nos mesmos grupos; os itens dos dois livros aparecem uma vez. Alfabetização: o Cyberpunk (pág. 19) sugere campanhas em que ler é raro e Alfabetização vale 10 pontos. Isso é a opção “Campanha alfabetizada” das regras gerais (MB, pág. 21): deixe desligada para esse caso. Cada grupo de cyberware fica bloqueado até o Mestre liberar.', items: [
            { k: 'cyberPay', sel: [['both', 'Pontos e dinheiro'], ['money', 'Só dinheiro'], ['points', 'Só pontos'], ['session', 'Pontos só pelo que fica mais de uma sessão; dinheiro sempre']], l: 'Como se paga o cyberware', d: 'O livro sugere cobrar os dois; o Mestre decide. Cyberpunk, pág. 30.' },
            { k: 'cyberRarity', sel: [['0', 'Comum (0)'], ['10', 'Incomum (10)'], ['15', 'Raro (15)'], ['25', 'Muito raro (25)'], ['40', 'Experimental (40)']], l: 'Antecedentes Incomuns pela raridade do cyberware', d: 'Somado a quem tem algum implante. Cyberpunk, pág. 19.' },
            { k: 'cyb_membros', l: 'Liberar: Ciber-membros (pág. 32)', d: 'Grupo de cyberware disponível para os jogadores.' },
            { k: 'cyb_armas', l: 'Liberar: Armas e acessórios (págs. 32–33)', d: 'Grupo de cyberware disponível para os jogadores.' },
            { k: 'cyb_corpo', l: 'Liberar: Melhorias corporais (págs. 34–35)', d: 'Grupo de cyberware disponível para os jogadores.' },
            { k: 'cyb_olhos', l: 'Liberar: Olhos biônicos (págs. 35–36)', d: 'Grupo de cyberware disponível para os jogadores.' },
            { k: 'cyb_ouvidos', l: 'Liberar: Ouvidos e sentidos (págs. 36–37)', d: 'Grupo de cyberware disponível para os jogadores.' },
            { k: 'cyb_comunicacao', l: 'Liberar: Comunicação (págs. 37–38)', d: 'Grupo de cyberware disponível para os jogadores.' },
            { k: 'cyb_chips', l: 'Liberar: Chips e implantes neurais (págs. 38–41)', d: 'Grupo de cyberware disponível para os jogadores.' }
        ] },
    { g: 'Tecnologia e legalidade', plugin: 'cyberpunk|viagem_espacial|ultra_tech', intro: 'Vale para o Cyberpunk, o Viagem Espacial e o Ultra-Tech. O Ultra-Tech lembra que o custo cai à metade um NT depois da criação do item e de novo no NT seguinte (pág. 119). A ficha avisa, na seção de armas, sobre equipamento acima do NT, abaixo da Classe de Legalidade ou de grupo não liberado.', items: [
            { k: 'tl', sel: [['0', 'Não definido'], ['5', 'NT 5'], ['6', 'NT 6'], ['7', 'NT 7'], ['8', 'NT 8'], ['9', 'NT 9'], ['10', 'NT 10'], ['11', 'NT 11'], ['12', 'NT 12']], l: 'NT da campanha', d: 'Itens com NT maior geram aviso. Primitivismo baixa o NT do personagem 1 nível por nível de desvantagem. Viagem Espacial, pág. 33.' },
            { k: 'lcMin', sel: [['0', 'Sem controle'], ['1', 'CL 1 ou mais'], ['2', 'CL 2 ou mais'], ['3', 'CL 3 ou mais'], ['4', 'CL 4 ou mais'], ['5', 'CL 5 ou mais'], ['6', 'CL 6 (só o liberado)']], l: 'Classe de Legalidade permitida', d: 'Itens com CL menor que esta são ilegais no lugar da aventura (0 é o mais restrito, 6 o mais livre). Viagem Espacial, pág. 54.' }
        ] },
    { g: 'Viagem Espacial', plugin: 'viagem_espacial', intro: 'Cada grupo do catálogo do livro fica bloqueado até o Mestre liberar. Em gravidade diferente da natal valem Tolerância-G Ampliada e Intolerância-G (pág. 33).', items: [
            { k: 've_armas', l: 'Liberar: Armas de longo alcance (pág. 55)', d: 'Feixe iônico, disruptores, lasers, agulhas, paralisantes, granadas de gás, aranha e armas de tripé.' },
            { k: 've_armas_mao', l: 'Liberar: Armas de mão (pág. 55)', d: 'Espada de luz, chicotes nevrálgicos e vibrolâminas.' },
            { k: 've_armaduras', l: 'Liberar: Armaduras (págs. 61–63)', d: 'Kevlar, monocris, vaporizante, reflec, trajes e armaduras de combate, autopropelida e traje cibernético.' }
        ] },
    { g: 'Ultra-Tech', plugin: 'ultra_tech', intro: 'Cada grupo do catálogo fica bloqueado até o Mestre liberar. Itens que também estão no Viagem Espacial usam os valores do Ultra-Tech e abrem com o grupo de qualquer um dos dois livros.', items: [
            { k: 'ut_feixe', l: 'Liberar: Armas de feixe (págs. 124–125)', d: 'Feixe iônico, elétrons, pulsars, desintegradores, eletrolasers, lança-chamas, plasma e fusão, feixes de força, lasers, grasers, raios X, disruptores, nevrálgicas, sônicas e taquiônicas.' },
            { k: 'ut_fogo', l: 'Liberar: Armas de fogo (pág. 126)', d: 'Lança-granadas, girofoguetes, armespertas, armas químicas, magnéticas, de agulhas e aranhas.' },
            { k: 'ut_pesadas', l: 'Liberar: Armas pesadas (págs. 124–126)', d: 'Mísseis, morteiro e armas de tripé (Artilharia).' },
            { k: 'ut_mao', l: 'Liberar: Armas de mão (pág. 126)', d: 'Espada de força, monofio, chicotes nevrálgicos, lâmina sônica, bastão atordoador e vibrolâminas.' },
            { k: 'ut_armaduras', l: 'Liberar: Armaduras (pág. 119)', d: 'Monocris, vaporizante, reflec, retrorrefletora, refletiva, tecido energizado, trajes e armaduras de combate e material high-tech das peças medievais.' },
            { k: 'ut_defesas', l: 'Liberar: Defletores e cortinas de força (pág. 119)', d: 'Cinto defletor, cortinas de força e blindagem supercondutora de calor.' }
        ] },
    { g: 'Campanha em Yrth (Fantasy)', plugin: 'fantasy', intro: 'Padrões do Fantasy que a ficha já usa: 100 pontos, $1000 iniciais, personagens analfabetos (deixe “Campanha alfabetizada” desligada) e mana normal na maior parte de Yrth. Fantasy, págs. 11 e 111.', items: [
            { k: 'yrthStatus', l: 'Status inicial até 3', d: 'PCs não começam com Status acima de 3, salvo circunstâncias especiais. Fantasy, pág. 114.' },
            { k: 'yrthWealth', l: 'Riqueza compatível com o Status', d: 'A ficha avisa quando Status e Riqueza não combinam (nobres ricos, cavaleiros confortáveis ou ricos, Status negativo com pobreza). Fantasy, pág. 114.' },
            { k: 'yrthMartial', l: 'Judô e Caratê só em Sahud', d: 'Bloqueia essas perícias; o GM pode proibi-las numa campanha clássica. Fantasy, pág. 113.' },
            { k: 'yrthClericato', l: 'Clericato custa 5 pontos', d: 'Prelados pagam os bônus extras como Status. Fantasy, pág. 112.' },
            { k: 'yrthIntolerance', l: 'Intolerância religiosa e racial graduadas', d: 'Religiosa de −1 a −5; racial −10 para todas as raças, −1 a −5 para uma. Fantasy, pág. 113.' },
            { k: 'yrthCodes', l: 'Códigos de Honra de Yrth', d: 'Código dos Cavaleiros (−15) e Código da Profissão (−5). Fantasy, págs. 112 e 117.' },
            { k: 'yrthDuty', l: 'Deveres feudais', d: 'Nobre −5 ou −10; cavaleiro −15. Fantasy, pág. 112.' },
            { k: 'yrthLegal', l: 'Poderes Legais de Yrth', d: '5 para origem aristocrática, 10 para guardas e cavaleiros de ordens, 15 para Miquelitas e cavaleiros de um nobre. Fantasy, pág. 112.' },
            { k: 'yrthTL', l: 'Nível tecnológico 3', d: 'Perícias com NT aparecem como NT 3. Fantasy, pág. 11.' },
            { consult: 'types', l: 'Tipos de personagem (consulta)' },
            { consult: 'langs', l: 'Línguas de Yrth (consulta)' }
        ] }
];
function renderSettings() {
    const S = characterState, c = S.campaign;
    const locked = !!(campaignProfile && c.profileId === campaignProfile.id);
    document.querySelectorAll('[data-camp]').forEach(el => { el.disabled = locked; });
    const head = editandoNpc()
        ? `<div class="camp-link"><span>⚜ O NPC segue as configurações da campanha <b>${esc((campaignProfile || {}).name || 'sem nome')}</b>: pontos, limites, livros e regras. Para mudar, use Campanha › Configurações.</span>
        <button type="button" class="btn" data-cact="viewdoc">📜 Ver regras</button></div>`
        : campaignProfile
            ? `<div class="camp-link"><span>⚜ Configurações definidas pela campanha <b>${esc(campaignProfile.name || '')}</b> (versão ${campaignProfile.version}). Para mudar, peça ao Mestre uma versão nova.</span>
        <button type="button" class="btn" data-cact="viewdoc">📜 Ver regras</button><button type="button" class="btn ghost" data-cact="import">Importar versão atualizada</button><button type="button" class="btn ghost" data-cact="unlink">Desvincular</button></div>`
            : `<div class="camp-link"><span>Recebeu um arquivo do Mestre? Ele preenche estas configurações e os livros da campanha.</span><button type="button" class="btn" data-cact="import">📥 Importar Configurações da Campanha</button></div>`;
    $('optRules').innerHTML = head + `<fieldset class="opt-fs" ${locked ? 'disabled' : ''}>` + '<div class="opt-groups">' + OPT_RULES.map(g => {
        const active = !g.plugin || PluginsManager.isActive(S, g.plugin);
        const plugName = (g.plugin || '').split('|').map(x => ({ magia: 'GURPS Magia', racas: 'Raças', fantasy: 'GURPS Fantasy', artes_marciais: 'GURPS Artes Marciais', psiquismo: 'GURPS Psiquismo', supers: 'GURPS Supers', cyberpunk: 'GURPS Cyberpunk', viagem_espacial: 'GURPS Viagem Espacial', ultra_tech: 'GURPS Ultra-Tech', fantasy_folk: 'GURPS Fantasy Folk' })[x]).join(' ou ');
        return `<div class="opt-group ${g.plugin === 'fantasy' ? 'opt-wide' : ''}"><h3>${esc(g.g)}</h3>${!active ? `<p class="hint">Ligue o suplemento ${esc(plugName)} para ajustar estas regras.</p>` : (g.intro ? `<p class="hint">${esc(g.intro)}</p>` : '') + (g.plugin === 'fantasy' ? '<div class="opt-items">' : '') + g.items.map((it, idx) => (g.plugin === 'fantasy' && it.consult && !g.items[idx - 1].consult ? '</div>' : '') + (() => {
            if (it.consult === 'types')
                return `<details class="consult"><summary>${esc(it.l)}</summary><p class="hint">Sugestões do livro, sem custo nem efeito na ficha. Fantasy, págs. 116–119.</p>${DB.fantasyTypes.map(t => `<div class="ctype"><b>${esc(t.n)}</b><span><i>Vantagens:</i> ${esc(t.a)}.</span><span><i>Desvantagens:</i> ${esc(t.d)}.</span><span><i>Perícias:</i> ${esc(t.s)}.</span></div>`).join('')}</details>`;
            if (it.consult === 'langs')
                return `<details class="consult"><summary>${esc(it.l)}</summary><p class="hint">Para consulta: o idioma continua sendo digitado na perícia Língua. Fantasy, pág. 11.</p><table><thead><tr><th>Língua</th><th>Dificuldade</th><th>Observação</th></tr></thead><tbody>${DB.yrthLanguages.map(l => `<tr><td>${esc(l.n)}</td><td>${esc(l.d)}</td><td>${esc(l.o)}</td></tr>`).join('')}</tbody></table></details>`;
            if (it.sel)
                return `<label class="opt-sel">${esc(it.l)}<select data-optsel="${it.k}">${it.sel.map(([v, l]) => `<option value="${v}" ${c[it.k] === v ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select><small>${esc(it.d)}</small></label>`;
            if (it.races) {
                const allow = Array.isArray(c.races) ? c.races : DB.races.map(r => r.k);
                return `<div class="opt-sel">${esc(it.l)}<div class="race-allow">${DB.races.filter(r => r.k !== 'humano' && (!r.plugin || PluginsManager.isActive(S, r.plugin)) && !(r.hideIf && PluginsManager.isActive(S, r.hideIf))).map(r => `<label><input type="checkbox" data-raceallow="${r.k}" ${allow.includes(r.k) ? 'checked' : ''}>${esc(r.n)}</label>`).join('')}</div><small>${esc(it.d)}</small></div>`;
            }
            return `<label class="opt"><input type="checkbox" data-opt="${it.k}" ${c[it.k] !== false && c[it.k] ? 'checked' : ''}><span>${esc(it.l)}</span><small>${esc(it.d)}</small></label>`;
        })()).join('')}</div>`;
    }).join('') + '</div></fieldset>';
}
/* ---------- Poderes (GURPS Psiquismo e GURPS Supers) ---------- */
function renderPowers() {
    const S = characterState, psiOn = PluginsManager.isActive(S, 'psiquismo'), supOn = PluginsManager.isActive(S, 'supers'), on = psiOn || supOn;
    const box = $('powBlock');
    if (!box)
        return;
    box.hidden = !on;
    if (!on)
        return;
    S.powers = S.powers || [];
    setText('h-pow', psiOn && !supOn ? 'Poderes psíquicos' : supOn && !psiOn ? 'Super-poderes' : 'Poderes');
    const has = k => S.powers.some(x => x.k === k);
    $('powSel').innerHTML = (psiOn ? `<optgroup label="Psiquismo">${DB.psiPowers.map(p => `<option value="${p.k}" ${has(p.k) ? 'disabled' : ''}>${esc(p.n)} (${p.c}/nível)</option>`).join('')}</optgroup>` : '')
        + (supOn ? `<optgroup label="Supers">${DB.superPowers.map(p => `<option value="${p.k}" ${has(p.k) ? 'disabled' : ''}>${esc(p.n)} (${p.t === 'F' ? 'físico' : 'mental'}, CN ${p.first ? p.first + ' + ' + p.cn : p.cn})</option>`).join('')}<option value="custom">Outro poder ou vantagem com modificadores…</option></optgroup>` : '');
    $('psiModList').innerHTML = DB.psiMods.map(([n, p]) => `<option value="${esc(n)} ${p > 0 ? '+' : '−'}${Math.abs(p)}%"></option>`).join('');
    $('supModList').innerHTML = DB.supMods.map(([n, p]) => `<option value="${esc(n)} ${p > 0 ? '+' : '−'}${Math.abs(p)}%"></option>`).join('');
    $('powHint').textContent = 'Custo = Potência × custo por nível, com ampliações e limitações somadas (desconto máximo −75%, arredonde para cima).'
        + (psiOn ? ' As perícias psíquicas (Mental/Difícil) entram na seção Perícias e só aparecem para quem tem o Poder. Psiquismo, págs. 6–8 e 27–30.' : '')
        + (supOn ? ' Super-poderes: a perícia usa a coluna M/MD (atributo−4 = ½ ponto, atributo = 8, depois +4 por nível), com IQ nos mentais e DX nos físicos; os modificadores não mudam o custo da perícia. Sem perícia, o poder só funciona onde o livro dá pré-definido. Supers, págs. 27–33 e 55. “Outro poder” serve para poderes do livro fora da lista e para super-vantagens com ampliações (use “vantagem, sem perícia” com o custo da vantagem como CN).' : '');
    $('powList').innerHTML = S.powers.length ? S.powers.map(pw => {
        const def = powerDef(pw);
        if (!def)
            return '';
        const sup = !!def.sup, c = pw.custom || {};
        const head = def.custom
            ? `<span class="pow-custom"><input type="text" data-pwc="${pw.id}" data-f="n" value="${esc(c.n || '')}" placeholder="Nome do poder ou da vantagem" aria-label="Nome do poder">
          <label>CN <input type="number" min="0" step="1" data-pwc="${pw.id}" data-f="cn" value="${Number(c.cn) || 0}" style="width:60px" aria-label="Custo por nível"></label>
          <select data-pwc="${pw.id}" data-f="t" aria-label="Tipo"><option value="M" ${def.t === 'M' ? 'selected' : ''}>Mental (IQ)</option><option value="F" ${def.t === 'F' ? 'selected' : ''}>Físico (DX)</option><option value="V" ${def.t === 'V' ? 'selected' : ''}>Vantagem, sem perícia</option></select></span>`
            : `<b>${esc(def.n)}</b> <small>${sup ? `CN ${def.first ? def.first + ' no 1º nível, ' + def.cn + ' nos demais' : def.cn}, ${def.t === 'F' ? 'físico' : 'mental'}, ${esc(def.a)}; Supers, pág. ${def.pg}` : `${def.c} pts/nível, pág. ${def.pg}`}</small>`;
        return `<div class="row pow">
      <div class="name">${head}
        <div class="pow-mods">${(pw.mods || []).map((m, i) => `<span class="pow-mod"><input type="text" list="${sup ? 'supModList' : 'psiModList'}" data-pwmod="${pw.id}" data-i="${i}" data-f="n" value="${esc(m.n || '')}" placeholder="Ampliação ou limitação" aria-label="Ampliação ou limitação">
          <input type="number" step="5" data-pwmod="${pw.id}" data-i="${i}" data-f="p" value="${Number(m.p) || 0}" style="width:64px" aria-label="Porcentagem">%
          <button class="x" type="button" data-act="pw-moddel" data-id="${pw.id}" data-i="${i}" aria-label="Remover modificador">×</button></span>`).join('')}
          <button class="btn ghost sm" type="button" data-act="pw-modadd" data-id="${pw.id}">+ ampliação/limitação</button></div>
        ${sup && def.t !== 'V' ? `<div class="pow-sk">Perícia (M/MD, ${def.t === 'F' ? 'DX' : 'IQ'}): <span class="stepper sm" title="Nível da perícia"><button type="button" data-act="pw-skdec" data-id="${pw.id}" aria-label="Menos um nível de perícia">−</button><output id="pwk-${pw.id}"></output><button type="button" data-act="pw-skinc" data-id="${pw.id}" aria-label="Mais um nível de perícia">+</button></span></div>` : ''}
        <div class="pow-skills" id="pws-${pw.id}"></div>
        <div class="warn-line" id="pww-${pw.id}"></div></div>
      <span class="stepper sm" title="Potência"><button type="button" data-act="pw-dec" data-id="${pw.id}" aria-label="Menos Potência">−</button><output id="pwl-${pw.id}">${pw.lv || 1}</output><button type="button" data-act="pw-inc" data-id="${pw.id}" aria-label="Mais Potência">+</button></span>
      <span class="nh" id="pwp-${pw.id}" title="Custo em pontos"></span>
      <button class="x" type="button" data-act="pw-del" data-id="${pw.id}" aria-label="Remover ${esc(def.n)}">×</button></div>`;
    }).join('')
        : '<p class="empty">Nenhum poder. Escolha um poder acima; a Potência começa em 1.</p>';
}
function updatePowers(o) {
    const S = characterState, on = PluginsManager.isActive(S, 'psiquismo') || PluginsManager.isActive(S, 'supers');
    $('lgPowWrap').hidden = !on;
    setText('lgPow', fmtPts(o.points.powers));
    setText('sumPowers', fmtPts(o.points.powers));
    if (!on)
        return;
    for (const r of o.powers.list) {
        setText('pwl-' + r.id, r.lv);
        setText('pwp-' + r.id, fmtPts(r.points) + (r.pct ? ` (${r.pct > 0 ? '+' : '−'}${Math.abs(r.pct)}%)` : ''));
        const sk = $('pws-' + r.id);
        if (sk && !r.sup)
            sk.textContent = r.skills.length ? 'Perícias: ' + r.skills.map(s => `${s.name} ${s.nh}`).join(', ') : 'Latente: nenhuma perícia deste poder na ficha.';
        else if (sk) {
            setText('pwk-' + r.id, r.skill ? r.skill.label : '');
            sk.textContent = !r.skill ? `Potência ${fmtPts(r.powerPts)} pts.`
                : r.skill.nh === null ? `${powerLabel(r)}: sem perícia (Potência ${fmtPts(r.powerPts)} pts).`
                    : `${powerLabel(r)}: Potência ${fmtPts(r.powerPts)} + perícia ${fmtPts(r.skill.points)} pts.`;
            const kd = document.querySelector(`[data-act="pw-skdec"][data-id="${r.id}"]`);
            if (kd)
                kd.disabled = r.skill && r.skill.i < 0;
        }
        setText('pww-' + r.id, r.warn.join('. '));
        const dec = document.querySelector(`[data-act="pw-dec"][data-id="${r.id}"]`);
        if (dec)
            dec.disabled = r.lv <= 1;
    }
    const box = $('powList');
    if (box && o.powers.unusual) {
        let el = $('powUnusual');
        if (!el) {
            el = document.createElement('p');
            el.id = 'powUnusual';
            el.className = 'hint';
            box.after(el);
        }
        el.textContent = [o.powers.unusualPsi ? `Antecedentes Incomuns pela raridade dos psis: ${o.powers.unusualPsi} pontos (Psiquismo, pág. 96)` : '', o.powers.unusualSup ? `Antecedentes Incomuns pela raridade dos supers: ${o.powers.unusualSup} pontos (Supers, pág. 11)` : ''].filter(Boolean).join('. ') + '. Já somados no total.';
    }
    else {
        const el = $('powUnusual');
        if (el)
            el.remove();
    }
}
function cyberBooks(d) { return !d ? '' : d.src === 'ultra_tech' ? 'ultra_tech' : d.ut ? 'cyberpunk|ultra_tech' : 'cyberpunk'; }
function cyberAvail(d) { return PluginsManager.isActive(characterState, cyberBooks(d)); }
function cyberSrc(d) { const a = []; if (d.src !== 'ultra_tech')
    a.push('Cyberpunk, pág. ' + d.pg); if (d.ut || d.src === 'ultra_tech')
    a.push('Ultra-Tech, pág. ' + (d.ut || d.pg) + (d.utop ? ' (operação $' + d.utop + ' à parte)' : '')); return a.join('; '); }
/* ---------- Cyberware (GURPS Cyberpunk e Ultra-Tech) ---------- */
function renderCyber() {
    const S = characterState, on = PluginsManager.isActive(S, 'cyberpunk|ultra_tech');
    const box = $('cybBlock');
    if (!box)
        return;
    box.hidden = !on;
    if (!on)
        return;
    S.cyber = S.cyber || [];
    const open = Object.keys(DB.cyberCats).filter(c => S.campaign['cyb_' + c]);
    $('cybSel').innerHTML = open.length ? open.map(c => `<optgroup label="${esc(DB.cyberCats[c])}">${DB.cyberware.filter(x => x.cat === c && cyberAvail(x)).map(x => `<option value="${x.k}">${esc(x.n)}</option>`).join('')}</optgroup>`).join('') : '<option value="">Nenhum grupo liberado pelo Mestre</option>';
    $('cybSel').disabled = !open.length;
    document.querySelector('[data-act="cy-add"]').disabled = !open.length;
    const mode = S.campaign.cyberPay || 'both';
    $('cybList').innerHTML = S.cyber.length ? S.cyber.map(c => {
        const d = findCyber(c.k);
        if (!d)
            return '';
        const lvl = d.mL || d.pL || d.pip;
        return `<div class="row pow">
      <div class="name"><b>${esc(d.n)}</b> <small>${esc(DB.cyberCats[d.cat])}; ${esc(cyberSrc(d))}</small>
        ${d.note ? `<div class="hint">${esc(d.note)}</div>` : ''}
        <div class="pow-sk">${d.opts ? `<select data-cyb="${c.id}" data-f="opt" aria-label="Opção">${d.opts.map((o, i) => `<option value="${i}" ${i === (c.opt || 0) ? 'selected' : ''}>${esc(o.l)} ($${o.m.toLocaleString('pt-BR')}, ${o.p} pts)</option>`).join('')}</select>` : ''}
          ${d.var ? `<label>$ <input type="number" step="500" data-cyb="${c.id}" data-f="m" value="${Number.isFinite(+c.m) ? +c.m : d.m0}" style="width:96px" aria-label="Custo em dinheiro"></label><label>pts <input type="number" data-cyb="${c.id}" data-f="p" value="${Number.isFinite(+c.p) ? +c.p : d.p0}" style="width:60px" aria-label="Custo em pontos"></label>` : ''}
          ${lvl ? `<span>${esc(d.lvl || 'nível')}:</span><span class="stepper sm"><button type="button" data-act="cy-dec" data-id="${c.id}" aria-label="Menos">−</button><output id="cyl-${c.id}">${c.lv || 1}</output><button type="button" data-act="cy-inc" data-id="${c.id}" aria-label="Mais">+</button></span>` : ''}
          ${mode === 'session' ? `<label class="opt-inline"><input type="checkbox" data-cyb="${c.id}" data-f="perm" ${c.perm !== false ? 'checked' : ''}> fica mais de uma sessão</label>` : ''}</div></div>
      <span class="nh" id="cym-${c.id}" title="Dinheiro"></span>
      <span class="nh" id="cyp-${c.id}" title="Pontos"></span>
      <button class="x" type="button" data-act="cy-del" data-id="${c.id}" aria-label="Remover ${esc(d.n)}">×</button></div>`;
    }).join('')
        : `<p class="empty">${open.length ? 'Nenhum implante. Escolha um acima.' : 'O Mestre ainda não liberou nenhum grupo de cyberware (Configurações de jogo, grupo Cyberware).'}</p>`;
}
function updateCyber(o) {
    const on = PluginsManager.isActive(characterState, 'cyberpunk|ultra_tech');
    $('lgCybWrap').hidden = !on;
    setText('lgCyb', fmtPts(o.points.cyber));
    setText('sumCyb', fmtPts(o.points.cyber));
    setText('sumCybMoney', fmtMoney(o.cyber.money));
    if (!on)
        return;
    for (const r of o.cyber.list) {
        setText('cym-' + r.id, fmtMoney(r.money));
        setText('cyp-' + r.id, fmtPts(r.pts) + ' pts');
        setText('cyl-' + r.id, r.lv);
    }
    const box = $('cybList');
    if (box && o.cyber.rarity) {
        let el = $('cybRarity');
        if (!el) {
            el = document.createElement('p');
            el.id = 'cybRarity';
            el.className = 'hint';
            box.after(el);
        }
        el.textContent = `Antecedentes Incomuns pela raridade do cyberware: ${o.cyber.rarity} pontos (já somados). Cyberpunk, pág. 19.`;
    }
    else {
        const el = $('cybRarity');
        if (el)
            el.remove();
    }
}
/* ---------- Manobras (Artes Marciais, pág. 42) ---------- */
function renderManeuvers() {
    const S = characterState, on = PluginsManager.isActive(S, 'artes_marciais');
    const box = $('manBlock');
    if (!box)
        return;
    box.hidden = !on;
    if (!on)
        return;
    S.maneuvers = S.maneuvers || [];
    const opts = ['DX'].concat(S.skills.filter(x => !x.native && !x.offhand).map(x => x.n));
    $('manList').innerHTML = S.maneuvers.length ? S.maneuvers.map(m => `<div class="row man">
      <div class="name"><input type="text" data-man="${m.id}" data-f="n" value="${esc(m.n)}" placeholder="Nome da manobra (ex.: Chute)" aria-label="Nome da manobra">
        <span class="man-def">
          <select data-man="${m.id}" data-f="d" aria-label="Dificuldade"><option value="M" ${m.d === 'M' ? 'selected' : ''}>Média</option><option value="D" ${m.d !== 'M' ? 'selected' : ''}>Difícil</option></select>
          <select data-man="${m.id}" data-f="base" aria-label="Perícia de base">${[...new Set(opts.concat(m.base))].map(o => `<option ${o === m.base ? 'selected' : ''}>${esc(o)}</option>`).join('')}</select>
          <input type="number" data-man="${m.id}" data-f="pen" value="${+m.pen || 0}" style="width:56px" aria-label="Redutor do pré-definido" title="Redutor do valor pré-definido (ex.: −2 para Chute = Caratê−2)">
          <input type="text" data-man="${m.id}" data-f="max" value="${esc(m.max || '')}" placeholder="Limite (opcional)" aria-label="Limite"></span></div>
      <span class="stepper sm"><button type="button" data-act="man-dec" data-id="${m.id}" aria-label="Menos um nível">−</button><output id="mp-${m.id}"></output><button type="button" data-act="man-inc" data-id="${m.id}" aria-label="Mais um nível">+</button></span>
      <span class="nh" id="mn-${m.id}"></span>
      <button class="x" type="button" data-act="man-del" data-id="${m.id}" aria-label="Remover manobra">×</button></div>`).join('')
        : '<p class="empty">Nenhuma manobra. Informe nome, dificuldade e o pré-definido que o livro dá (ex.: Chute, Difícil, Caratê −2).</p>';
}
/* ---------- Raça ---------- */
function renderRace() {
    const S = characterState, on = PluginsManager.isActive(S, 'racas');
    $('raceBlock').hidden = !on;
    const f = $('racaField');
    if (on) {
        f.innerHTML = `<label for="raca">Raça</label><select id="raca" data-race="1" style="width:100%;min-height:32px;border:0;border-bottom:1px solid var(--line-strong);background:transparent">${RaceEngine.allowed(S).map(r => `<option value="${r.k}" ${r.k === S.race.k ? 'selected' : ''}>${esc(r.n)}</option>`).join('')}</select>`;
    }
    else if (!f.querySelector('input')) {
        f.innerHTML = '<label for="raca">Raça</label><input id="raca" data-meta="raca" autocomplete="off">';
        $('raca').value = S.meta.raca || '';
    }
    if (!on)
        return;
    const R = RaceEngine.effective(S), d = R.def;
    const attrComps = R.comps.filter(x => x.c.kind === 'attr');
    const buy = S.campaign.racialBuyoff !== false;
    const row = (id, on, label, v, fixed) => `<label class="rc ${on ? '' : 'off'}"><input type="checkbox" data-racetoggle="${id}" ${on ? 'checked' : ''} ${fixed && !buy ? 'disabled' : ''}><span>${label}</span><span class="v">${v}</span></label>`;
    $('raceBody').innerHTML = d.k === 'humano' ? '<p class="empty">Humano: sem modificadores raciais. Escolha outra raça no cabeçalho ou aqui.</p>' + raceSelectHtml() : `
    ${raceSelectHtml()}
    <p class="hint">Custo no livro: <b>${fmtPts(d.cost)}</b> pts (${d.src || 'Magia'}, pág. ${d.pg}). Bônus de atributo mudam o valor final, não o custo do atributo. Desvantagens raciais não contam no teto de ${S.campaign.disLimit}.</p>
    <div class="race-comps">
      <h3>Atributos</h3>${attrComps.map(({ c, v, on }) => row(c.id, on, `${c.attr} ${c.mod > 0 ? '+' : ''}${c.mod}`, fmtPts(on ? v : 0), true)).join('') || '<p class="empty">Nenhum.</p>'}
      <h3>Efeitos aplicados na ficha</h3>${R.specials.map(({ s, on }) => row(s.id, on, esc(s.label), '')).join('') || '<p class="empty">Nenhum.</p>'}
      ${R.lump < 0 ? '<p class="hint">Esta raça foi precificada pelo GURPS Fantasy Folk: pela tabela humana os atributos raciais custariam mais que o total do livro, por isso “Outros traços raciais” fica negativo. Remover um atributo racial devolve o valor da tabela humana; confirme o valor com o GM.</p>' : ''}
      <p class="hint">Vantagens, desvantagens e peculiaridades raciais aparecem em verde nas listas da coluna ao lado, onde podem ser removidas ou recompradas.</p>
    </div>
    <div class="race-total">
      <span>Outros traços raciais (fora do Módulo Básico) <b>${fmtPts(R.lump)}</b></span>
      <span class="field" style="display:flex;gap:6px;align-items:center"><label for="raceGm" style="margin:0">Ajuste do GM</label><input id="raceGm" type="number" data-racegm="1" value="${+S.race.gm || 0}" style="width:64px"></span>
      <span>Total da raça <b>${fmtPts(R.total)}</b></span>
    </div>
    ${d.notes ? `<p class="hint">${esc(d.notes)}</p>` : ''}
    <p class="hint">Desligar um efeito sem custo próprio no Módulo Básico não devolve pontos sozinho: use o ajuste do GM.</p>`;
}
function raceSelectHtml() {
    const S = characterState;
    return `<div class="race-head"><select data-race="1" aria-label="Escolher raça">${RaceEngine.allowed(S).map(r => `<option value="${r.k}" ${r.k === S.race.k ? 'selected' : ''}>${esc(r.n)} (${fmtPts(r.cost)})</option>`).join('')}</select></div>`;
}
function setRace(k) {
    const S = characterState;
    if (S.race.k === k)
        return;
    S.race = { k, off: [], gm: 0 };
    const R = RaceEngine.effective(S);
    S.meta.raca = R.def.n;
    /* conflitos: traços do jogador que a raça já dá */
    const dup = S.advantages.filter(a => R.adv.some(r => r.k === a.k) && !findTrait(a.k, 'adv').am);
    if (dup.length) {
        S.advantages = S.advantages.filter(a => !dup.includes(a));
        toast('Removido da lista do jogador porque já vem da raça: ' + dup.map(a => findTrait(a.k).n).join(', ') + '.');
    }
    clampAttrs();
    RaceEngine.sync(S);
    renderStatic();
}
function clampAttrs() {
    const S = characterState, R = RaceEngine.effective(S);
    for (const [k, v] of Object.entries(R.fx.limit))
        if (S.attrs[k] > v)
            S.attrs[k] = v;
}
/* ---------- Grimório ---------- */
function renderSpells() {
    const S = characterState, on = PluginsManager.isActive(S, 'magia');
    $('spellBlock').hidden = !on;
    if (!on)
        return;
    const el = $('spellList');
    if (!S.spells.length) {
        el.innerHTML = '<p class="empty">Nenhuma mágica ainda. Busque pelo nome ou pela escola (ex.: “Fogo”).</p>';
        return;
    }
    el.innerHTML = S.spells.map(x => {
        const sp = findSpell(x.n);
        const h = v => esc(String(v).replace(/#/g, ''));
        const meta = sp ? `${h(sp.e)}, ${h(sp.c)}. Tempo ${h(sp.t)}, duração ${h(sp.d)}, custo ${h(sp.cost)}. ${sp.src === 'GR' ? 'Grimório' : 'Magia'}, pág. ${sp.pg}` : '';
        return `<div class="row spell">
      <div class="name"><strong>${esc(x.n)}${sp && sp.vh ? ' *' : ''}</strong>
        ${sp && sp.spec ? `<input type="text" data-spspec="${x.id}" value="${esc(x.spec || '')}" placeholder="${sp.tags[0] === 'Elementais' ? 'Elemento (Terra, Ar, Fogo, Água)' : 'Especificar'}" aria-label="Especificação">` : ''}
        <span class="meta">${meta}</span><span class="meta">Pré-requisitos: ${esc(sp ? sp.pre.replace(/#/g, '') : '—')}</span>
        <span class="warn" id="spw-${x.id}"></span><span class="unsure" id="spu-${x.id}"></span></div>
      <span class="stepper sm"><button type="button" data-act="sp-dec" data-id="${x.id}" data-fk="spd-${x.id}" aria-label="Menos pontos">−</button><output id="spp-${x.id}"></output><button type="button" data-act="sp-inc" data-id="${x.id}" data-fk="spi-${x.id}" aria-label="Mais pontos">+</button></span>
      <span class="nh" id="spn-${x.id}"></span>
      <button class="x" type="button" data-act="sp-del" data-id="${x.id}" aria-label="Remover ${esc(x.n)}">×</button></div>`;
    }).join('');
}
function spellAvailable(sp) {
    const S = characterState;
    return sp.src === 'MG' || PluginsManager.isActive(S, 'grimorio');
}
function canLearn(sp) {
    const S = characterState;
    if (S.spells.some(x => findSpell(x.n) === sp) && !sp.spec)
        return { ok: false, missing: ['Já está no grimório'] };
    if (CoreEngine.hasTrait(derived.effState, 'abascanto'))
        return { ok: false, missing: ['Abascanto impede aprender mágicas'] };
    const C = MagicEngine.ctx(S, derived);
    const r = MagicEngine.check(sp, C);
    if (!r.ok && S.campaign.freeSpells)
        return { ok: true, missing: r.missing, freed: true };
    return r;
}
/* ---------- Tecnologia: NT, Legalidade e grupos liberados (Viagem Espacial, págs. 33 e 54) ---------- */
function lockOpen(S, plugin, lock) {
    if (!lock)
        return true;
    const ps = (plugin || '').split('|'), ls = lock.split('|');
    return ls.some((l, i) => S.campaign[l] && (ls.length === 1 || !ps[i] || PluginsManager.isActive(S, ps[i])));
}
function techAvail(w) { const S = characterState; return (!w.plugin || PluginsManager.isActive(S, w.plugin)) && !(w.hideIf && PluginsManager.isActive(S, w.hideIf)) && lockOpen(S, w.plugin, w.lock); }
/* Itens com uma versão de cada livro: com os dois ligados, o nome ganha (VE) ou (UT). */
function applyDupNames() {
    const both = PluginsManager.isActive(characterState, 'viagem_espacial') && PluginsManager.isActive(characterState, 'ultra_tech');
    for (const w of DB.ranged.concat(DB.melee))
        if (w.dup) {
            if (w.n0 === undefined)
                w.n0 = w.n;
            w.n = w.n0 + (both ? ' (' + w.dup + ')' : '');
        }
    for (const L of DB.armorLocations)
        for (const a of DB.armor[L.k])
            if (a[10]) {
                if (a[11] === undefined)
                    a[11] = a[0];
                a[0] = a[11] + (both ? ' (' + a[10] + ')' : '');
            }
}
function armorAvail(a) { const S = characterState; return (!a[6] || PluginsManager.isActive(S, a[6])) && lockOpen(S, a[6], a[7]); }
function onlyBook(plugin, k, S) { if (!plugin)
    return false; const ps = plugin.split('|'); return ps.includes(k) && !ps.some(p => p !== k && PluginsManager.isActive(S, p)); }
function bookInUse(S, k) {
    return S.weapons.some(w => onlyBook((findWeapon(w.k) || {}).plugin, k, S)) || DB.armorLocations.some(L => onlyBook((DB.armor[L.k][S.armor[L.k] || 0] || [])[6], k, S))
        || (k === 'ultra_tech' && ((S.field || 0) > 0 || !!S.armorMat || (S.cyber || []).some(c => onlyBook(cyberBooks(findCyber(c.k)), k, S))));
}
const TECH_LOCK_N = { ve_armas: 'Armas de longo alcance (Viagem Espacial)', ve_armas_mao: 'Armas de mão (Viagem Espacial)', ve_armaduras: 'Armaduras (Viagem Espacial)',
    ut_feixe: 'Armas de feixe (Ultra-Tech)', ut_fogo: 'Armas de fogo (Ultra-Tech)', ut_pesadas: 'Armas pesadas (Ultra-Tech)', ut_mao: 'Armas de mão (Ultra-Tech)', ut_armaduras: 'Armaduras (Ultra-Tech)', ut_defesas: 'Defletores e cortinas (Ultra-Tech)' };
function techWarnings(S) {
    const c = S.campaign, tl = parseInt(c.tl, 10) || 0, lcMin = parseInt(c.lcMin, 10) || 0, prim = CoreEngine.traitLevel(S, 'primitivismo');
    const items = S.weapons.map(x => findWeapon(x.k)).filter(Boolean).map(d => ({ n: d.n, nt: d.nt, lc: d.lc, lock: d.lock, plugin: d.plugin }));
    if (PluginsManager.isActive(S, 'ultra_tech')) {
        const f = DB.fields[S.field || 0];
        if ((S.field || 0) > 0 && f)
            items.push({ n: f[0], nt: f[6], lc: f[5], lock: 'ut_defesas', plugin: 'ultra_tech' });
        const m = S.armorMat && DB.armorMats[S.armorMat];
        if (m)
            items.push({ n: 'Material ' + m.n, nt: m.nt, lc: m.lc, lock: 'ut_armaduras', plugin: 'ultra_tech' });
        for (const c of (S.cyber || [])) {
            const d = findCyber(c.k);
            if (d && d.nt)
                items.push({ n: d.n, nt: d.nt, lc: d.lc });
        }
    }
    const seen = new Set();
    for (const L of DB.armorLocations) {
        const a = DB.armor[L.k][S.armor[L.k] || 0];
        if (a && a[6] && !seen.has(a[0])) {
            seen.add(a[0]);
            items.push({ n: a[0], nt: a[8], lc: a[9], lock: a[7], plugin: a[6] });
        }
    }
    const w = [];
    for (const it of items) {
        if (it.nt && tl && it.nt > tl)
            w.push(`${it.n}: NT ${it.nt}, acima do NT ${tl} da campanha`);
        else if (it.nt && tl && prim && it.nt > tl - prim)
            w.push(`${it.n}: NT ${it.nt}, acima do NT do personagem (${tl - prim}, por Primitivismo)`);
        if (lcMin && Number.isFinite(it.lc) && it.lc !== null && it.lc < lcMin)
            w.push(`${it.n}: Classe de Legalidade ${it.lc}, abaixo do mínimo ${lcMin} da campanha`);
        if (it.lock && !lockOpen(S, it.plugin, it.lock))
            w.push(`${it.n}: o grupo ${it.lock.split('|').map(l => TECH_LOCK_N[l] || l).join(' ou ')} não foi liberado pelo Mestre`);
    }
    return w;
}
function renderArmorSelects() {
    $('armorGrid').innerHTML = '<span class="hd">Local</span><span class="hd">Peça</span><span class="hd n">DP</span><span class="hd n">RD</span>' +
        DB.armorLocations.filter(L => characterState.campaign.hitLocation !== false || L.k === 'tronco').map(L => `<label for="ar-${L.k}">${L.n}</label>
      <select id="ar-${L.k}" data-armor="${L.k}">${DB.armor[L.k].map((a, i) => (a[6] && !armorAvail(a) && i !== (characterState.armor[L.k] || 0)) ? '' : `<option value="${i}" ${i === (characterState.armor[L.k] || 0) ? 'selected' : ''}>${esc(a[0])}${i ? ` ($${a[3].toLocaleString('pt-BR')}, ${fmtKg(a[4])} kg)` : ''}</option>`).join('')}</select>
      <span class="n" id="adp-${L.k}"></span><span class="n" id="ard-${L.k}"></span>`).join('');
    $('shieldGrid').innerHTML = `<label for="shieldSel">Escudo</label>
    <select id="shieldSel" data-shield>${DB.shields.map((s, i) => (s[6] && !PluginsManager.isActive(characterState, s[6]) && i !== (characterState.shield || 0)) ? '' : `<option value="${i}" ${i === (characterState.shield || 0) ? 'selected' : ''}>${esc(s[0])}${i > 1 ? ` ($${s[2].toLocaleString('pt-BR')}, ${fmtKg(s[3])} kg)` : ''}</option>`).join('')}</select>
    <span class="n" id="sdp"></span><span class="n" title="RD/PV do escudo">${characterState.campaign.shieldDamage ? esc(DB.shields[characterState.shield || 0][4] || '') : ''}</span>`;
    if (PluginsManager.isActive(characterState, 'ultra_tech')) {
        const S = characterState, fOpen = !!S.campaign.ut_defesas, mOpen = !!S.campaign.ut_armaduras, fi = S.field || 0, mi = S.armorMat || '';
        $('shieldGrid').insertAdjacentHTML('beforeend', `<label for="fieldSel" style="grid-column:1 / -1;margin-top:6px">Defletor ou cortina de força</label>
      <select id="fieldSel" data-field style="grid-column:1 / -1">${DB.fields.map((f, i) => (i && !fOpen && i !== fi) ? '' : `<option value="${i}" ${i === fi ? 'selected' : ''}>${esc(f[0])}${i ? ` ($${f[3].toLocaleString('pt-BR')}, ${fmtKg(f[4])} kg)` : ''}</option>`).join('')}</select>
      <label for="matSel" style="grid-column:1 / -1;margin-top:6px">Material high-tech das peças medievais</label>
      <select id="matSel" data-armormat style="grid-column:1 / -1"><option value="">Comum</option>${Object.entries(DB.armorMats).map(([k, m]) => (!mOpen && k !== mi) ? '' : `<option value="${k}" ${k === mi ? 'selected' : ''}>${esc(m.n)}: RD +${m.rd}${m.cost !== 1 ? ', custo ×' + m.cost : ''}${m.kg !== 1 ? ', peso ×' + m.kg : ''}</option>`).join('')}</select>
      ${fi ? `<p class="hint" style="grid-column:1 / -1;margin:0">${esc(DB.fields[fi][7])}</p>` : ''}${mi ? `<p class="hint" style="grid-column:1 / -1;margin:0">${DB.armorMats[mi].plate ? 'Só peças de placas (não malha).' : 'Peças de placas ou de malha.'} Ultra-Tech, pág. 74.</p>` : ''}`);
    }
    if (characterState.campaign.hitLocation === false)
        $('armorGrid').insertAdjacentHTML('beforeend', '<span></span><p class="hint" style="grid-column:2 / -1;margin:0">Sem Ponto de Impacto: a proteção do tronco vale para o corpo todo.</p>');
}
function renderItems() {
    const el = $('itemList');
    el.innerHTML = characterState.items.map(it => `<div class="item">
    <input type="checkbox" data-item="${it.id}" data-f="carried" ${it.carried !== false ? 'checked' : ''} aria-label="Carregando ${esc(it.name)}">
    <input type="text" data-item="${it.id}" data-f="name" value="${esc(it.name)}" placeholder="Nome do item" aria-label="Item">
    <input type="number" data-item="${it.id}" data-f="qty" value="${esc(it.qty)}" min="0" aria-label="Quantidade">
    <input type="number" data-item="${it.id}" data-f="kg" value="${esc(it.kg)}" min="0" step="0.1" aria-label="Peso em kg">
    <input type="number" data-item="${it.id}" data-f="cost" value="${esc(it.cost)}" min="0" aria-label="Custo em $">
    <button class="x" type="button" data-act="item-del" data-id="${it.id}" aria-label="Remover item">×</button></div>`).join('') || '<p class="empty">Mochila, corda, tochas, rações: liste aqui o que o personagem leva.</p>';
}
function renderPlugins() {
    const S = characterState;
    $('plugins').innerHTML = PluginsManager.registry.map(p => {
        const outCamp = !p.fixed && typeof bookAllowed === 'function' && !bookAllowed(p.k);
        const blocked = !p.ready || p.fixed || (p.requires && !PluginsManager.isActive(S, p.requires)) || (outCamp && !S.plugins[p.k]);
        const checked = p.fixed || PluginsManager.isActive(S, p.k);
        return `<label class="plugin ${p.ready && !(p.requires && !PluginsManager.isActive(S, p.requires)) ? '' : 'off'}">
      <input type="checkbox" ${checked ? 'checked' : ''} ${blocked ? 'disabled' : ''} data-plugin="${p.k}">${esc(p.n)}${!p.ready ? ' <small>em breve</small>' : outCamp ? ' <small>fora da campanha</small>' : (p.requires && !PluginsManager.isActive(S, p.requires) ? ' <small>requer o Magia</small>' : '')}</label>`;
    }).join('');
}
function togglePlugin(k, on) {
    const S = characterState;
    if (!on) {
        if (k === 'magia' && S.spells.length) {
            toast('Remova as mágicas do grimório antes de desligar o Magia.');
            renderPlugins();
            return;
        }
        if (k === 'grimorio' && S.spells.some(x => (findSpell(x.n) || {}).src === 'GR')) {
            toast('Há mágicas do Grimório na ficha. Remova-as antes de desligar.');
            renderPlugins();
            return;
        }
        if (k === 'fantasy' && ((DB.races.find(r => r.k === S.race.k) || {}).plugin === 'fantasy' || S.weapons.some(w => (findWeapon(w.k) || {}).plugin === 'fantasy') || (DB.shields[S.shield || 0][6] === 'fantasy'))) {
            toast('Há raça, arma ou capa do Fantasy na ficha. Remova antes de desligar.');
            renderPlugins();
            return;
        }
        if (k === 'fantasy_folk' && (DB.races.find(r => r.k === S.race.k) || {}).plugin === 'fantasy_folk') {
            toast('Há raça do Fantasy Folk na ficha. Troque a raça antes de desligar.');
            renderPlugins();
            return;
        }
        if (k === 'racas' && S.race.k !== 'humano') {
            toast('Volte a raça para Humano antes de desligar as raças.');
            renderPlugins();
            return;
        }
        const plug = [...S.advantages, ...S.disadvantages, ...S.skills].filter(t => { const d = findTrait(t.k) || findSkill(t.n); return d && d.plugin && d.plugin.split('|').includes(k) && !d.plugin.split('|').some(x => x !== k && PluginsManager.isActive(S, x)); });
        if (k === 'artes_marciais' && (S.maneuvers || []).length)
            plug.push(1);
        if (k === 'psiquismo' && (S.powers || []).some(p => findPsiPower(p.k)))
            plug.push(1);
        if (k === 'supers' && (S.powers || []).some(p => !findPsiPower(p.k)))
            plug.push(1);
        if (k === 'cyberpunk' && (S.cyber || []).some(c => onlyBook(cyberBooks(findCyber(c.k)), 'cyberpunk', S)))
            plug.push(1);
        if ((k === 'viagem_espacial' || k === 'ultra_tech') && bookInUse(S, k))
            plug.push(1);
        if (plug.length) {
            toast('Há itens desse suplemento na ficha. Remova-os antes de desligar.');
            renderPlugins();
            return;
        }
    }
    S.plugins[k] = on;
    if (k === 'magia' && !on)
        S.plugins.grimorio = false;
    renderStatic();
    updateCharacterSheet();
}
function renderStatic() {
    for (const el of document.querySelectorAll('[data-meta]'))
        el.value = characterState.meta[el.dataset.meta] || '';
    for (const el of document.querySelectorAll('[data-camp]'))
        el.value = characterState.campaign[el.dataset.camp];
    renderSettings();
    renderPlugins();
    renderRace();
    renderAttributes();
    renderTraits('adv');
    renderTraits('dis');
    renderQuirks();
    renderSkills();
    renderManeuvers();
    renderPowers();
    renderCyber();
    renderSpells();
    renderArmorSelects();
    renderItems();
}
/* ---------- Atualização reativa ---------- */
function setText(id, v) { const el = $(id); if (el)
    el.textContent = v; }
function updateCharacterSheet() {
    const S = characterState, o = derived = CoreEngine.compute(S);
    const R = o.race;
    for (const k of ['ST', 'DX', 'IQ', 'HT']) {
        setText('ac-' + k, fmtPts(o.attrCost[k]));
        const inp = document.querySelector(`[data-attr="${k}"]`);
        if (inp && document.activeElement !== inp)
            inp.value = o.final[k];
        const mod = R.attrMods[k], el = $('ar-mod-' + k);
        if (el)
            el.innerHTML = mod ? `<span class="racial-chip" title="Bônus racial: não muda o custo">${mod > 0 ? '+' : ''}${mod} racial</span>` : '';
        const row = inp && inp.closest('.attr');
        if (row)
            row.classList.toggle('has-race', !!mod);
    }
    const rm = (v) => v ? ` <span class="race-mark">(${v > 0 ? '+' : ''}${v} racial)</span>` : '';
    setText('sumAttrs', fmtPts(o.points.attrs));
    $('oPV').innerHTML = o.pv + rm(R.fx.pv);
    $('oPF').innerHTML = o.pf + rm(R.fx.pf);
    setText('oSpeed', o.speed.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }));
    $('oMove').innerHTML = o.move + (o.enc ? ` (${o.moveBase})` : '') + rm(R.fx.move);
    setText('oWill', o.vontade);
    setText('oVis', o.visao);
    $('oAud').innerHTML = o.audicao + rm(R.fx.audicao);
    setText('oOlf', o.olfato);
    setText('oGDP', Dice.fmt(o.dmg.gdp));
    setText('oBAL', Dice.fmt(o.dmg.bal));
    setText('moveHint', o.corridaBonus ? `Corrida soma ${o.corridaBonus.toLocaleString('pt-BR', { maximumFractionDigits: 3 })} à Velocidade para o Deslocamento.` : (o.enc ? 'O número entre parênteses é o Deslocamento sem carga.' : ''));
    /* Defesas */
    setText('oDP', o.dpTotal);
    setText('oDodge', o.esquiva);
    setText('oDodgeN', o.enc ? `carga ${CoreEngine.ENC[o.enc].n.toLowerCase()}` : '');
    setText('oParry', o.bestParry ? o.bestParry.v : '—');
    setText('oParryN', o.bestParry ? o.bestParry.n : 'sem arma de mão');
    setText('oBlock', o.block !== null ? o.block : '—');
    setText('oBlockN', o.block !== null ? (o.blockDefault ? 'NH pré-definido' : o.shield.skill) : 'sem escudo');
    /* Carga */
    setText('oWeight', fmtKg(o.weight));
    $('encBody').innerHTML = (R.fx.enc ? `<tr><td colspan="4"><span class="racial-chip">racial</span> faixas de carga ampliadas pela raça</td></tr>` : '') + o.encTable.map(e => `<tr class="${e.i === o.enc ? 'current' : ''}"><td>${e.n} (${e.i})</td><td class="num">${fmtKg(e.kg)}</td><td class="num">${e.move}</td><td class="num">${e.move + o.dpTotal + o.reflexos}</td></tr>`).join('');
    if (S.campaign.ignoreEnc)
        $('encBody').insertAdjacentHTML('afterbegin', '<tr><td colspan="4">Regras de carga desligadas nas Configurações de jogo: o personagem é tratado sem carga.</td></tr>');
    const iw = $('ironWarn');
    const metal = /cota|escamas|placa|corselete|bra[cç]ais|caneleiras|manoplas|escarpins|celada|elmo|camal|a[cç]o|m1935|m1\b/i;
    const iron = S.campaign.coldIron && o.magery ? DB.armorLocations.map(L => o.armor[L.k].n).filter(n => metal.test(n)) : [];
    iw.hidden = !iron.length;
    if (iron.length)
        iw.textContent = `Ferro frio: magos não podem usar ${iron.join(', ')}.`;
    const ew = $('encWarn');
    ew.hidden = !o.overLimit;
    if (o.overLimit)
        ew.textContent = `O peso passa de 10 × ST (${S.attrs.ST * 10} kg). O personagem não consegue se mover com essa carga.`;
    /* Traços */
    for (const kind of ['adv', 'dis']) {
        const list = kind === 'adv' ? S.advantages : S.disadvantages;
        for (const t of list)
            setText('tc-' + t.id, fmtPts(CoreEngine.traitCost(findTrait(t.k, kind), t, t.k === 'aptidao_magica' ? o.racialAM : 0)));
    }
    setText('sumAdv', fmtPts(o.points.adv));
    setText('sumDis', fmtPts(o.points.dis));
    setText('disCap', S.campaign.disLimit);
    const dw = $('disWarn');
    dw.hidden = !o.points.disOver;
    if (o.points.disOver)
        dw.textContent = `As desvantagens que contam no teto somam ${o.points.disForLimit}, além do teto de ${S.campaign.disLimit} da campanha.`;
    setText('quirkCap', S.campaign.quirkLimit);
    const yw = $('yrthWarn');
    if (yw) {
        let msg = '';
        if (S.campaign.yrthWealth && PluginsManager.isActive(S, 'fantasy')) {
            const st = CoreEngine.traitLevel(o.effState, 'status') - CoreEngine.traitLevel(o.effState, 'status_neg'), m = o.wealthMult;
            if (st >= 4 && m < 5)
                msg = `Status ${st}: em Yrth, nobres costumam ser Ricos ou Muito Ricos.`;
            else if ((st === 2 || st === 3) && m < 2)
                msg = `Status ${st}: cavaleiros costumam ter Riqueza Confortável ou Rica.`;
            else if (st === 1 && (m < 1 || m > 2))
                msg = 'Status 1: em Yrth, costuma vir com Riqueza Média ou Confortável.';
            else if (st < 0 && m >= 1)
                msg = `Status ${st}: em Yrth, Status negativo costuma vir com um nível de Pobreza.`;
            if (msg)
                msg += ' Explique a diferença no histórico (Fantasy, pág. 114).';
        }
        if (S.campaign.amAttrLimit && PluginsManager.isActive(S, 'artes_marciais')) {
            const hi = ['ST', 'DX', 'IQ', 'HT'].filter(k => o.final[k] > 15);
            const am = [];
            if (o.points.attrs > 100)
                am.push(`os atributos somam ${fmtPts(o.points.attrs)} pontos (limite sugerido: 100)`);
            if (hi.length)
                am.push(`${hi.join(', ')} acima de 15`);
            if (am.length)
                msg = (msg ? msg + ' ' : '') + 'Campanha realista: ' + am.join('; ') + ' (Artes Marciais, pág. 18).';
        }
        yw.hidden = !msg;
        yw.textContent = msg;
    }
    const qw = $('quirkWarn');
    qw.hidden = !o.points.quirkOver;
    if (o.points.quirkOver)
        qw.textContent = `São ${o.points.quirkCount} peculiaridades; a campanha permite até ${S.campaign.quirkLimit}.`;
    /* Perícias */
    for (const s of o.skills) {
        setText('sp-' + s.id, fmtPts(s.points));
        const sl = $('sl-' + s.id);
        if (sl)
            sl.innerHTML = esc(s.label) + (s.bonus ? ` ${fmtSigned(s.bonus)}` : '') + (s.rbonus ? ` <span class="race-mark">${fmtSigned(s.rbonus)} racial</span>` : '') + (s.capped ? ' <span class="race-mark">(limite racial: IQ)</span>' : '');
        const n = $('sn-' + s.id);
        if (n) {
            n.textContent = s.nhText !== undefined ? s.nhText : s.nh;
            n.classList.toggle('warn', s.over);
            n.title = s.over ? `Acima do NH máximo da campanha (${S.campaign.nhCap})` : 'Nível de habilidade';
        }
        const dec = document.querySelector(`[data-act="sk-dec"][data-id="${s.id}"]`);
        const src = S.skills.find(x => x.id === s.id);
        if (dec && src)
            dec.disabled = (src.i || 0) <= (src.racialGrant ? src.grantI : 0);
    }
    setText('sumSkills', fmtPts(o.points.skills));
    updatePowers(o);
    updateCyber(o);
    for (const m of o.maneuvers || []) {
        setText('mp-' + m.id, fmtPts(m.points));
        const src = (S.maneuvers || []).find(x => x.id === m.id);
        setText('mn-' + m.id, m.nh === null ? '—' : m.nh);
        const n = $('mn-' + m.id);
        if (n)
            n.title = m.nh === null ? 'A perícia de base não está na ficha' : `Pré-definido ${m.base + (+src.pen || 0)} + ${src.lv || 0} nível(is)`;
    }
    /* Armadura e armas */
    for (const L of DB.armorLocations) {
        setText('adp-' + L.k, o.armor[L.k].dp);
        const a = $('ard-' + L.k);
        if (a) {
            a.textContent = o.armor[L.k].rdTotal;
            a.style.color = o.armor[L.k].rdRace ? 'var(--race)' : '';
            a.title = o.armor[L.k].rdRace ? `Inclui RD racial ${o.armor[L.k].rdRace}` : '';
        }
    }
    setText('sdp', o.shield.dp);
    renderWeapons(o);
    $('unarmedBody').innerHTML = o.unarmed.map(u => `<tr><td>${u.n}</td><td class="num">${u.nh}</td><td>${u.dmg} ${u.t}</td></tr>`).join('') +
        (o.handParry !== null ? `<tr><td>Aparar com as mãos</td><td class="num">${o.handParry}</td><td>2/3 do NH</td></tr>` : '');
    setText('oMoney', fmtMoney(o.money));
    setText('oCost', fmtMoney(o.cost));
    const ml = $('oMoneyLeft');
    ml.textContent = fmtMoney(o.moneyLeft);
    ml.classList.toggle('neg', o.moneyLeft < 0);
    /* Raça e Grimório */
    setText('sumRace', fmtPts(o.points.race));
    setText('sumSpells', fmtPts(o.points.spells));
    if (PluginsManager.isActive(S, 'magia')) {
        const def = findTrait('aptidao_magica'), t = def.types[o.amType] || def.types[0];
        $('amBox').innerHTML = o.magery ? `<span>Aptidão Mágica <b>${o.magery}</b>${o.racialAM ? ` <span class="race-mark">(${o.racialAM} racial)</span>` : ''}${o.amType ? ' (' + esc(t.l) + (t.school && o.amSchool ? ': ' + esc(o.amSchool) : '') + ')' : ''}</span>
      <span>NH básico de mágica (1 ponto) <b>${o.final.IQ + o.magery + o.meBonus - 2}</b></span>${o.meBonus ? `<span>Memória Eidética +${o.meBonus}</span>` : ''}`
            : `<span>Sem Aptidão Mágica: o personagem aprende mágicas sem bônus e só as realiza onde o mana é alto.</span>`;
        const mana = MagicEngine.MANA[S.campaign.mana || 'normal'];
        $('amBox').insertAdjacentHTML('beforeend', `<span>Mana da campanha: <b>${esc(mana.l)}</b></span>${!o.literate && S.campaign.illiterateMage !== false ? '<span>Analfabeto: mágicas avançadas custam o dobro</span>' : ''}`);
        for (const sp of o.spells) {
            setText('spp-' + sp.id, fmtPts(sp.points));
            const n = $('spn-' + sp.id);
            if (n) {
                n.textContent = sp.nh;
                n.classList.toggle('warn', sp.over || sp.missing.length > 0);
            }
            setText('spw-' + sp.id, sp.missing.length ? 'Pré-requisito em falta: ' + sp.missing.join('; ') : '');
            const notes = [];
            if (sp.cast === null)
                notes.push(S.campaign.mana === 'nula' ? 'Mana nula: ninguém realiza mágicas' : 'Não realiza com este nível de mana (só magos)');
            else if (sp.cast !== sp.nh)
                notes.push(`Realiza com NH ${sp.cast} (mana baixa, −5)`);
            if (sp.doubled)
                notes.push('Custo dobrado: mago analfabeto');
            if (sp.unsure && sp.unsure.length)
                notes.push('Conferir com o GM: ' + sp.unsure.join('; '));
            setText('spu-' + sp.id, notes.join('. '));
            const src = S.spells.find(x => x.id === sp.id), dec = document.querySelector(`[data-act="sp-dec"][data-id="${sp.id}"]`);
            if (dec && src)
                dec.disabled = src.i <= 0;
        }
    }
    $('lgSpellsWrap').hidden = !PluginsManager.isActive(S, 'magia');
    setText('lgSpells', fmtPts(o.points.spells));
    $('lgRaceWrap').hidden = !PluginsManager.isActive(S, 'racas');
    setText('lgRace', fmtPts(o.points.race));
    /* Placar */
    setText('lgSpent', fmtPts(o.points.spent));
    setText('lgTotal', S.campaign.points);
    setText('lgAttrs', fmtPts(o.points.attrs));
    setText('lgAdv', fmtPts(o.points.adv));
    setText('lgDis', fmtPts(o.points.dis));
    setText('lgQuirk', fmtPts(o.points.quirks));
    setText('lgSkills', fmtPts(o.points.skills));
    setText('lgLeft', fmtPts(o.points.left));
    $('lgDisWrap').classList.toggle('warn', o.points.disOver);
    $('lgQuirkWrap').classList.toggle('warn', o.points.quirkOver);
    $('lgLeftWrap').classList.toggle('neg', o.points.left < 0);
    document.title = (S.meta.nome ? S.meta.nome + ' | ' : '') + 'GURPS 3e Character Creator';
    if (typeof renderCampaignBanner === 'function')
        renderCampaignBanner();
    scheduleSave();
}
function renderWeapons(o) {
    const el = $('weaponList');
    const tw = $('techWarn');
    if (tw) {
        const t = techWarnings(characterState);
        tw.hidden = !t.length;
        tw.innerHTML = t.length ? '<b>Equipamento fora das regras de tecnologia:</b><ul>' + t.map(x => '<li>' + esc(x) + '</li>').join('') + '</ul>' : '';
    }
    if (!o.weapons.length) {
        el.innerHTML = '<p class="empty">Nenhuma arma. O dano é calculado com a ST atual.</p>';
        return;
    }
    el.innerHTML = o.weapons.map(w => {
        const d = w.def;
        const nh = w.nh === null ? '—' : w.nh;
        const nhTxt = `${esc(d.g)} ${nh}${w.isDefault && w.nh !== null ? ' (pré-definido)' : ''}${w.nh === null ? ' (sem pré-definido)' : ''}`;
        const st = d.st ? `ST mín. ${d.st}` : '';
        const qsel = w.ql.options.length > 1
            ? `<label class="qlab">Qualidade <select data-wq="${w.id}" aria-label="Qualidade de ${esc(d.n)}">${w.ql.options.map(k => `<option value="${k}" ${w.ql.q === k ? 'selected' : ''}>${WQ_LABEL[k]}</option>`).join('')}</select></label>`
            : `<span class="qlab">${d.nt ? `Equipamento de NT ${d.nt}: preço único, sem variação de qualidade.` : 'Qualidade boa: o Módulo Básico não prevê outra para esta arma.'}</span>`;
        let body;
        if (w.ranged) {
            const fire = d.cdt || d.tiros || d.rec;
            body = `<table><thead><tr><th>Dano</th><th class="num">TR</th><th class="num">Prec</th><th class="num">½D</th><th class="num">Máx</th>${fire ? '<th class="num">CdT</th><th class="num">Tiros</th><th class="num">Rec</th>' : ''}</tr></thead>
        <tbody><tr><td>${esc(w.dmg)} ${esc(d.t)}</td><td class="num">${esc(String(d.tr))}</td><td class="num">${esc(String(d.prec))}</td><td class="num">${w.half}</td><td class="num">${w.max}</td>${fire ? `<td class="num">${esc(d.cdt || '—')}</td><td class="num">${esc(d.tiros || '—')}</td><td class="num">${esc(d.rec || '—')}</td>` : ''}</tr></tbody></table>`;
        }
        else {
            body = `<table><thead><tr><th>Ataque</th><th>Dano</th><th class="num">Alcance</th></tr></thead><tbody>${w.modes.map(m => `<tr><td>${esc(m.base)}</td><td>${esc(m.dmg)} ${esc(m.t)}${m.max ? ` <span class="meta">(máx. ${m.max})</span>` : ''}</td><td class="num">${esc(m.r)}</td></tr>`).join('')}</tbody></table>`;
        }
        return `<div class="weapon">
      <div class="top"><strong>${esc(d.n)}</strong>
        <span>${w.ranged ? '' : `Aparar <b>${w.parry === null ? '—' : w.parry}</b>`}
        <button class="x" type="button" data-act="weap-del" data-id="${w.id}" aria-label="Remover ${esc(d.n)}">×</button></span></div>
      <div class="meta">${nhTxt}. ${fmtMoney(w.unit)}${w.ql.multTxt ? ` <span class="qmult">(${w.ql.multTxt} da tabela)</span>` : ''}, ${fmtKg(d.kg)} kg${st ? '. ' + st : ''}${w.stLow ? ' <span class="warn">(ST insuficiente)</span>' : ''}${d.obs ? '. ' + esc(d.obs) : ''}</div>
      <div class="wq">${qsel}${w.ql.options.length > 1 && w.ql.nota ? `<span class="qnote">${esc(w.ql.nota)}</span>` : ''}</div>
      ${body}</div>`;
    }).join('');
}
/* ---------- Busca com autocompletar ---------- */
const SEARCH = {
    adv: { input: 'sAdv', list: 'rAdv', source: () => DB.advantages.filter(a => (!a.plugin || PluginsManager.isActive(characterState, a.plugin)) && (!a.rule || characterState.campaign[a.rule] !== false)).map(a => ({ key: a.k, label: a.n, info: costInfo(a) })), custom: true },
    dis: { input: 'sDis', list: 'rDis', source: () => DB.disadvantages.filter(a => !a.plugin || PluginsManager.isActive(characterState, a.plugin)).map(a => ({ key: a.k, label: a.n, info: costInfo(a) })), custom: true },
    skill: { input: 'sSkill', list: 'rSkill', source: () => DB.skills.filter(x => (!x.plugin || PluginsManager.isActive(characterState, x.plugin)) && (!x.cine || characterState.campaign.amCinematic) && (!x.psi || (characterState.powers || []).some(p => p.k === x.psi))).map(s => ({ key: s.n, label: s.n, info: (s.t === 'F' ? 'F' : 'M') + '/' + s.d + (s.base === 'HT' ? ', HT' : '') + ' (' + bookLabel(s) + ')' })), custom: true },
    spell: { input: 'sSpell', list: 'rSpell', limit: 20, source: () => DB.spells.filter(spellAvailable).map(sp => {
            const r = canLearn(sp);
            return { key: sp.n, label: sp.n + (sp.vh ? ' *' : ''), sub: `${sp.e}, ${sp.c}, ${sp.src === 'GR' ? 'Grimório' : 'Magia'} p. ${sp.pg}`, info: r.ok ? (r.freed ? 'liberada pelo GM' : '') : 'Falta: ' + r.missing.join('; '), blocked: !r.ok, missing: r.missing, search: sp.n + ' ' + sp.e };
        }), custom: false },
    weapon: { input: 'sWeap', list: 'rWeap', source: () => DB.melee.filter(techAvail).map(w => ({ key: w.k, label: w.n, info: w.g + ' (' + bookLabel(w) + (w.nt ? ', NT ' + w.nt : '') + ')' })).concat(DB.ranged.filter(techAvail).map(w => ({ key: w.k, label: w.n, info: w.g + ', distância (' + bookLabel(w) + (w.nt ? ', NT ' + w.nt : '') + ')' }))), custom: false }
};
function costInfo(a) {
    if (a.am)
        return '15 + 10/nível';
    if (a.contact)
        return '5 a 180';
    if (a.opts)
        return a.opts.map(o => o.c).join('/');
    if (a.lv)
        return a.lv + '/nível';
    if (a.v)
        return 'variável';
    return String(a.c);
}
function setupSearch(kind) {
    const cfg = SEARCH[kind], inp = $(cfg.input), ul = $(cfg.list);
    let items = [], sel = 0;
    const close = () => { ul.hidden = true; inp.setAttribute('aria-expanded', 'false'); };
    const draw = () => {
        const q = norm(inp.value.trim());
        if (!q) {
            close();
            return;
        }
        items = cfg.source().map(x => { const r = x.key !== '__custom' && typeof campaignBlock === 'function' && campaignBlock(kind, x.key); return r ? Object.assign({}, x, { blocked: true, missing: [r], info: 'Bloqueada: ' + r }) : x; })
            .filter(x => norm(x.search || x.label).includes(q) || norm(x.sub || x.info).includes(q))
            .map((x, i) => ({ x, i, r: (norm(x.label).startsWith(q) ? 0 : 2) + (x.blocked ? 1 : 0) }))
            .sort((a, b) => a.r - b.r || a.i - b.i).map(o => o.x).slice(0, cfg.limit || 12);
        if (cfg.custom)
            items.push({ key: '__custom', label: `Adicionar “${inp.value.trim()}” como personalizado`, info: '' });
        sel = 0;
        ul.innerHTML = items.map((x, i) => `<li role="option" id="${cfg.list}-${i}" aria-selected="${i === sel}" ${x.blocked ? 'aria-disabled="true" class="blocked"' : ''} data-i="${i}"><span class="lbl">${esc(x.label)}${x.sub ? `<em>${esc(x.sub)}</em>` : ''}</span><small>${esc(x.info)}</small></li>`).join('')
            || '<li aria-disabled="true">Nada encontrado com esse nome.</li>';
        ul.hidden = false;
        inp.setAttribute('aria-expanded', 'true');
    };
    const pick = i => {
        const it = items[i];
        if (!it)
            return;
        if (it.blocked) {
            toast('Ainda não dá para comprar ' + it.label.replace(' *', '') + '. Falta: ' + it.missing.join('; ') + '.');
            return;
        }
        addFromSearch(kind, it, inp.value.trim());
        inp.value = '';
        close();
        inp.focus();
    };
    inp.addEventListener('input', draw);
    inp.addEventListener('focus', () => { if (inp.value)
        draw(); });
    inp.addEventListener('keydown', e => {
        if (ul.hidden)
            return;
        if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
            e.preventDefault();
            sel = (sel + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length;
            [...ul.children].forEach((li, i) => li.setAttribute('aria-selected', i === sel));
            inp.setAttribute('aria-activedescendant', cfg.list + '-' + sel);
        }
        else if (e.key === 'Enter') {
            e.preventDefault();
            pick(sel);
        }
        else if (e.key === 'Escape')
            close();
    });
    ul.addEventListener('mousedown', e => { const li = e.target.closest('li[data-i]'); if (li) {
        e.preventDefault();
        pick(+li.dataset.i);
    } });
    inp.addEventListener('blur', () => setTimeout(close, 120));
}
function addFromSearch(kind, it, text) {
    const S = characterState;
    const blockMsg = it.key !== '__custom' && campaignBlock(kind, it.key);
    if (blockMsg) {
        toast(`${it.label}: ${blockMsg}.`);
        return;
    }
    if (kind === 'adv' || kind === 'dis') {
        const list = kind === 'adv' ? S.advantages : S.disadvantages;
        if (it.key === '__custom') {
            list.push({ id: uid(), k: 'custom', n: text, cost: kind === 'adv' ? 5 : -5, note: '' });
        }
        else {
            const def = findTrait(it.key, kind);
            if (!def.v && list.some(t => t.k === def.k)) {
                toast(`${def.n} já está na ficha.`);
                return;
            }
            const R = derived.race;
            if (!def.am && (R.adv.concat(R.dis)).some(t => t.k === def.k)) {
                toast(`${def.n} já vem da raça. Remova o traço racial se quiser trocar o nível.`);
                return;
            }
            const eff = derived.effState;
            if (def.k === 'aptidao_magica' && CoreEngine.hasTrait(eff, 'abascanto')) {
                toast('Aptidão Mágica não pode ser combinada com Abascanto (Magia, pág. 92).');
                return;
            }
            if (def.k === 'abascanto' && CoreEngine.hasTrait(eff, 'aptidao_magica')) {
                toast('Abascanto não pode ser combinado com Aptidão Mágica (Magia, pág. 92).');
                return;
            }
            if (def.k === 'facilidade_linguas' && R.fx.langCap) {
                toast(`${R.def.n} não pode ter Facilidade para Línguas.`);
                return;
            }
            if (def.k === 'aptidao_magica' && R.adv.some(t => t.k === 'aptidao_magica') && derived.racialAM >= 3) {
                toast('A Aptidão Mágica já está no máximo (3).');
                return;
            }
            list.push({ id: uid(), k: def.k, opt: 0, lv: 1, type: 0, school: SCHOOLS[0], cost: def.c, note: '' });
        }
        renderTraits(kind);
    }
    else if (kind === 'skill') {
        if (it.key === '__custom') {
            S.skills.push({ id: uid(), n: text, t: 'M', d: 'M', base: 'IQ', i: 1, custom: true });
        }
        else {
            const d = findSkill(it.key);
            if (!d.spec && !d.lang && S.skills.some(s => s.n === d.n)) {
                toast(`${d.n} já está na ficha.`);
                return;
            }
            if (d.cine && !(CoreEngine.hasTrait(derived.effState, 'treinado_mestre') || CoreEngine.hasTrait(derived.effState, 'mestre_armas'))) {
                toast(`${d.n} é cinematográfica: exige Treinado por um Mestre ou Mestre de Armas (Artes Marciais, pág. 27).`);
                return;
            }
            if (S.campaign.yrthMartial && PluginsManager.isActive(S, 'fantasy') && (d.n === 'Judô' || d.n === 'Caratê')) {
                toast(`Em Yrth, ${d.n} só é ensinado em Sahud. Desligue a regra nas Configurações de jogo para um personagem de Sahud.`);
                return;
            }
            S.skills.push({ id: uid(), n: d.n, t: d.t, d: d.d, base: d.base, lang: d.lang, offhand: d.offhand || undefined, spec: (d.spec || d.lang) ? '' : undefined, i: d.offhand ? 1 : 1 });
        }
        renderSkills();
    }
    else if (kind === 'spell') {
        const sp = findSpell(it.key);
        S.spells.push({ id: uid(), n: sp.n, spec: '', i: 1 });
        renderSpells();
    }
    else if (kind === 'weapon') {
        S.weapons.push({ id: uid(), k: it.key, qty: 1, q: 'boa' });
    }
    updateCharacterSheet();
}
/* ---------- Eventos (delegação) ---------- */
function findIn(kind, id) { return (kind === 'adv' ? characterState.advantages : characterState.disadvantages).find(t => t.id === id); }
document.addEventListener('click', e => {
    const b = e.target.closest('[data-act]');
    if (!b)
        return;
    const S = characterState, act = b.dataset.act, id = b.dataset.id, kind = b.dataset.kind;
    switch (act) {
        case 'attr-inc':
        case 'attr-dec': {
            const k = b.dataset.k, lim = RaceEngine.effective(S).fx.limit[k] || 40;
            const nv = S.attrs[k] + (act === 'attr-inc' ? 1 : -1);
            if (nv > lim) {
                toast(`A raça limita ${k} comprada a ${lim}.`);
                return;
            }
            S.attrs[k] = Math.min(lim, Math.max(1, nv));
            updateCharacterSheet();
            return;
        }
        case 'tlv-inc':
        case 'tlv-dec': {
            const t = findIn(kind, id), def = findTrait(t.k, kind);
            let max = def.am ? 3 - (derived.racialAM || 0) : (def.max || 20);
            if (t.k === 'status' && S.campaign.yrthStatus) {
                max = 3;
                if ((t.lv || 1) >= 3 && act === 'tlv-inc')
                    toast('Em Yrth, PCs começam com Status até 3 (Fantasy, pág. 114).');
            }
            t.lv = Math.min(max, Math.max(1, (t.lv || 1) + (act === 'tlv-inc' ? 1 : -1)));
            withFocus(() => renderTraits(kind));
            break;
        }
        case 'trait-del': {
            const list = kind === 'adv' ? S.advantages : S.disadvantages;
            list.splice(list.findIndex(t => t.id === id), 1);
            renderTraits(kind);
            break;
        }
        case 'sk-inc':
        case 'sk-dec': {
            const s = S.skills.find(x => x.id === id);
            s.i = Math.min(s.offhand ? 4 : MAX_SKILL_STEP, Math.max(s.racialGrant ? s.grantI : 0, (s.i || 0) + (act === 'sk-inc' ? 1 : -1)));
            break;
        }
        case 'sp-inc':
        case 'sp-dec': {
            const x = S.spells.find(y => y.id === id);
            x.i = Math.min(MAX_SKILL_STEP, Math.max(0, x.i + (act === 'sp-inc' ? 1 : -1)));
            break;
        }
        case 'sp-del':
            S.spells.splice(S.spells.findIndex(x => x.id === id), 1);
            renderSpells();
            break;
        case 'race-toggle':
            toggleRaceComp(id);
            return;
        case 'man-inc':
        case 'man-dec': {
            const m = S.maneuvers.find(x => x.id === id);
            m.lv = Math.max(0, (m.lv || 0) + (act === 'man-inc' ? 1 : -1));
            break;
        }
        case 'cy-add': {
            const k = $('cybSel').value;
            if (!k)
                return;
            S.cyber = S.cyber || [];
            S.cyber.push({ id: uid(), k, lv: 1, perm: true });
            renderCyber();
            break;
        }
        case 'cy-inc':
        case 'cy-dec': {
            const c = S.cyber.find(x => x.id === id);
            c.lv = Math.max(1, (c.lv || 1) + (act === 'cy-inc' ? 1 : -1));
            break;
        }
        case 'cy-del':
            S.cyber.splice(S.cyber.findIndex(x => x.id === id), 1);
            renderCyber();
            break;
        case 'pw-add': {
            const k = $('powSel').value;
            if (!k || (k !== 'custom' && S.powers.some(x => x.k === k)))
                return;
            if (findPsiPower(k) && k !== 'antipsi' && S.powers.some(x => x.k === 'antipsi'))
                toast('Quem tem Antipsi não pode ter outros poderes (Psiquismo, pág. 6).');
            if (k === 'antipsi' && S.powers.length)
                toast('Antipsi não pode ser combinado com outros poderes (Psiquismo, pág. 6).');
            const np = { id: uid(), k, lv: 1, mods: [] };
            if (!findPsiPower(k))
                np.sk = -1;
            if (k === 'custom')
                np.custom = { n: '', cn: 5, t: 'M' };
            S.powers.push(np);
            renderPowers();
            break;
        }
        case 'pw-skinc':
        case 'pw-skdec': {
            const pw = S.powers.find(x => x.id === id);
            pw.sk = Math.min(MAX_SKILL_STEP, Math.max(-1, (Number.isFinite(+pw.sk) ? +pw.sk : -1) + (act === 'pw-skinc' ? 1 : -1)));
            break;
        }
        case 'pw-inc':
        case 'pw-dec': {
            const pw = S.powers.find(x => x.id === id);
            pw.lv = Math.max(1, (pw.lv || 1) + (act === 'pw-inc' ? 1 : -1));
            break;
        }
        case 'pw-del':
            S.powers.splice(S.powers.findIndex(x => x.id === id), 1);
            renderPowers();
            break;
        case 'pw-modadd': {
            const pw = S.powers.find(x => x.id === id);
            pw.mods = pw.mods || [];
            pw.mods.push({ n: '', p: 0 });
            renderPowers();
            break;
        }
        case 'pw-moddel': {
            const pw = S.powers.find(x => x.id === id);
            pw.mods.splice(+b.dataset.i, 1);
            renderPowers();
            break;
        }
        case 'man-del':
            S.maneuvers.splice(S.maneuvers.findIndex(x => x.id === id), 1);
            renderManeuvers();
            break;
        case 'man-add':
            S.maneuvers = S.maneuvers || [];
            S.maneuvers.push({ id: uid(), n: '', d: 'D', base: (S.skills.find(x => ['Caratê', 'Judô', 'Briga', 'Boxe', 'Luta Livre'].includes(x.n)) || { n: 'DX' }).n, pen: -2, lv: 1, max: '' });
            renderManeuvers();
            break;
        case 'sk-del':
            S.skills.splice(S.skills.findIndex(x => x.id === id), 1);
            renderSkills();
            break;
        case 'quirk-del':
            S.quirks.splice(+b.dataset.i, 1);
            renderQuirks();
            break;
        case 'weap-del':
            S.weapons.splice(S.weapons.findIndex(x => x.id === id), 1);
            break;
        case 'item-del':
            S.items.splice(S.items.findIndex(x => x.id === id), 1);
            renderItems();
            break;
        default: return;
    }
    updateCharacterSheet();
});
document.addEventListener('input', e => {
    const el = e.target, S = characterState, d = el.dataset;
    if (d.meta !== undefined) {
        S.meta[d.meta] = el.value;
    }
    else if (d.camp !== undefined) {
        const v = parseFloat(el.value);
        if (Number.isFinite(v))
            S.campaign[d.camp] = v;
    }
    else if (d.attr !== undefined) {
        const v = parseInt(el.value, 10), R = RaceEngine.effective(S);
        if (Number.isFinite(v))
            S.attrs[d.attr] = Math.min(R.fx.limit[d.attr] || (PluginsManager.isActive(S, 'supers') ? 300 : 40), Math.max(1, v - R.attrMods[d.attr]));
    }
    else if (d.racegm !== undefined) {
        S.race.gm = parseFloat(el.value) || 0;
    }
    else if (d.cyb !== undefined) {
        const c = S.cyber.find(x => x.id === d.cyb);
        if (d.f === 'perm')
            c.perm = el.checked;
        else if (d.f === 'opt')
            c.opt = +el.value;
        else
            c[d.f] = parseFloat(el.value) || 0;
    }
    else if (d.pwc !== undefined) {
        const pw = S.powers.find(x => x.id === d.pwc);
        pw.custom = pw.custom || { n: '', cn: 0, t: 'M' };
        pw.custom[d.f] = d.f === 'cn' ? Math.max(0, parseFloat(el.value) || 0) : el.value;
        if (d.f === 't')
            renderPowers();
    }
    else if (d.pwmod !== undefined) {
        const pw = S.powers.find(x => x.id === d.pwmod), m = pw.mods[+d.i];
        if (d.f === 'p')
            m.p = parseFloat(el.value) || 0;
        else {
            m.n = el.value;
            const hit = (findPsiPower(pw.k) ? DB.psiMods : DB.supMods).find(([n, p]) => el.value === `${n} ${p > 0 ? '+' : '−'}${Math.abs(p)}%`);
            if (hit) {
                m.n = hit[0];
                m.p = hit[1];
                el.value = hit[0];
                const pi = document.querySelector(`[data-pwmod="${pw.id}"][data-i="${d.i}"][data-f="p"]`);
                if (pi)
                    pi.value = hit[1];
            }
        }
    }
    else if (d.man !== undefined) {
        const m = S.maneuvers.find(x => x.id === d.man);
        m[d.f] = d.f === 'pen' ? (parseInt(el.value, 10) || 0) : el.value;
    }
    else if (d.spspec !== undefined) {
        S.spells.find(x => x.id === d.spspec).spec = el.value;
    }
    else if (d.tnote !== undefined) {
        findIn(d.kind, d.tnote).note = el.value;
    }
    else if (d.tcost !== undefined) {
        const v = parseFloat(el.value);
        if (Number.isFinite(v))
            findIn(d.kind, d.tcost).cost = v;
    }
    else if (d.quirk !== undefined) {
        S.quirks[+d.quirk] = el.value;
    }
    else if (d.skSpec !== undefined) {
        S.skills.find(x => x.id === d.skSpec).spec = el.value;
    }
    else if (d.item !== undefined) {
        const it = S.items.find(x => x.id === d.item);
        if (d.f === 'carried')
            it.carried = el.checked;
        else if (d.f === 'name')
            it.name = el.value;
        else
            it[d.f] = parseFloat(el.value) || 0;
    }
    else
        return;
    updateCharacterSheet();
});
document.addEventListener('change', e => {
    const el = e.target, S = characterState, d = el.dataset;
    if (d.topt !== undefined) {
        findIn(d.kind, d.topt).opt = +el.value;
    }
    else if (d.tcon !== undefined) {
        findIn(d.kind, d.tcon)['c' + d.f] = +el.value;
    }
    else if (d.armor !== undefined) {
        S.armor[d.armor] = +el.value;
    }
    else if (d.shield !== undefined) {
        S.shield = +el.value;
    }
    else if (d.field !== undefined) {
        S.field = +el.value;
        renderArmorSelects();
    }
    else if (d.armormat !== undefined) {
        S.armorMat = el.value;
        renderArmorSelects();
    }
    else if (d.wq !== undefined) {
        const w = S.weapons.find(x => x.id === d.wq);
        if (w)
            w.q = el.value;
    }
    else if (d.skT !== undefined) {
        const s = S.skills.find(x => x.id === d.skT);
        s.t = el.value;
        if (s.t === 'F' && s.base === 'IQ')
            s.base = 'DX';
        if (s.t === 'M' && s.base === 'DX')
            s.base = 'IQ';
        withFocus(renderSkills);
    }
    else if (d.skD !== undefined) {
        S.skills.find(x => x.id === d.skD).d = el.value;
        withFocus(renderSkills);
    }
    else if (d.skB !== undefined) {
        S.skills.find(x => x.id === d.skB).base = el.value;
        withFocus(renderSkills);
    }
    else if (d.attr !== undefined) {
        el.value = derived.final[d.attr];
    }
    else if (d.race !== undefined) {
        setRace(el.value);
    }
    else if (d.racetoggle !== undefined) {
        toggleRaceComp(d.racetoggle);
        return;
    }
    else if (d.plugin !== undefined) {
        togglePlugin(d.plugin, el.checked);
        return;
    }
    else if (d.amtype !== undefined) {
        const t = S.advantages.find(x => x.id === d.amtype);
        t.type = +el.value;
        if (!t.school)
            t.school = SCHOOLS[0];
        withFocus(() => renderTraits('adv'));
    }
    else if (d.amschool !== undefined) {
        S.advantages.find(x => x.id === d.amschool).school = el.value;
    }
    else if (d.opt !== undefined) {
        S.campaign[d.opt] = el.checked;
        if (d.opt === 'koboldLimits')
            clampAttrs();
        renderStatic();
    }
    else if (d.optsel !== undefined) {
        S.campaign[d.optsel] = el.value;
        renderStatic();
    }
    else if (d.raceallow !== undefined) {
        const all = Array.isArray(S.campaign.races) ? S.campaign.races : DB.races.map(r => r.k);
        S.campaign.races = el.checked ? [...new Set(all.concat(d.raceallow))] : all.filter(k => k !== d.raceallow);
        renderRace();
    }
    else if (d.cdis !== undefined) {
        findIn('dis', d.cdis).campaignDis = el.checked;
    }
    else
        return;
    updateCharacterSheet();
});
function toggleRaceComp(id) {
    const S = characterState, off = S.race.off;
    const i = off.indexOf(id);
    if (i >= 0)
        off.splice(i, 1);
    else
        off.push(id);
    clampAttrs();
    RaceEngine.sync(S);
    withFocus(() => { renderRace(); renderTraits('adv'); renderTraits('dis'); renderQuirks(); renderSkills(); });
    updateCharacterSheet();
}
$('addQuirk').addEventListener('click', () => {
    characterState.quirks.push('');
    renderQuirks();
    const last = document.querySelector(`[data-quirk="${characterState.quirks.length - 1}"]`);
    if (last)
        last.focus();
    updateCharacterSheet();
});
$('addItem').addEventListener('click', () => {
    const it = { id: uid(), name: '', qty: 1, kg: 0, cost: 0, carried: true };
    characterState.items.push(it);
    renderItems();
    const el = document.querySelector(`[data-item="${it.id}"][data-f="name"]`);
    if (el)
        el.focus();
    updateCharacterSheet();
});
/* Abas no celular */
document.querySelectorAll('.tabs button').forEach(btn => btn.addEventListener('click', () => {
    document.querySelectorAll('.tabs button').forEach(b => b.setAttribute('aria-selected', String(b === btn)));
    document.querySelectorAll('main .col').forEach(c => c.classList.toggle('active', c.id === 'tab-' + btn.dataset.tab));
    const top = document.querySelector('main').getBoundingClientRect().top + window.scrollY - document.querySelector('.ledger').offsetHeight;
    if (window.scrollY > top)
        window.scrollTo({ top });
}));
/* Ações do cabeçalho */
$('btnSave').addEventListener('click', () => saveLocal(true));
$('btnExport').addEventListener('click', () => {
    const data = JSON.stringify(Object.assign({ app: 'gurps3e-character-creator' }, characterState), null, 2);
    const blob = new Blob([data], { type: 'application/json' });
    const a = document.createElement('a');
    const slug = norm(characterState.meta.nome || 'personagem').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'personagem';
    a.href = URL.createObjectURL(blob);
    a.download = slug + '.gurps3e.json';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    toast('Arquivo JSON exportado.');
});
$('btnImport').addEventListener('click', () => $('fileImport').click());
$('fileImport').addEventListener('change', e => {
    const f = e.target.files[0];
    if (!f)
        return;
    const r = new FileReader();
    r.onload = () => {
        try {
            const data = JSON.parse(r.result);
            if (!data.attrs || !data.meta)
                throw new Error('formato');
            characterState = migrate(data);
            regrasNoNpc();
            renderStatic();
            updateCharacterSheet();
            saveLocal(false);
            toast(`Ficha de ${characterState.meta.nome || 'personagem'} importada.`);
        }
        catch (err) {
            toast('Esse arquivo não é uma ficha exportada por este criador.');
        }
        e.target.value = '';
    };
    r.readAsText(f);
});
$('btnNew').addEventListener('click', () => {
    if (!confirm('Começar uma ficha nova? A ficha atual será apagada deste navegador. Exporte antes se quiser guardá-la.'))
        return;
    characterState = defaultState();
    if (editandoNpc())
        characterState.meta.jogador = 'NPC';
    regrasNoNpc();
    renderStatic();
    updateCharacterSheet();
    saveLocal(false);
    toast('Ficha nova criada.');
});
$('btnPrint').addEventListener('click', () => { buildPrintSheet(); window.print(); });
window.addEventListener('beforeprint', buildPrintSheet);
/* ==========================================================================
   MOTOR DE IMPRESSÃO: ficha clássica em 2 páginas A4
   ========================================================================== */
function buildPrintSheet() {
    const S = characterState, o = derived || CoreEngine.compute(S);
    const M = S.meta, row = (a) => `<tr>${a.map((c, i) => `<td${i ? ' class="num"' : ''}>${c}</td>`).join('')}</tr>`;
    const traitRows = (list, kind) => list.length ? list.map(t => {
        const def = findTrait(t.k, kind);
        let n = def ? def.n : t.n;
        if (def && def.opts)
            n += ' (' + def.opts[t.opt || 0].l + ')';
        if (def && def.lv)
            n += ' ' + (t.lv || 1);
        const html = esc(n) + (t.note ? ' — ' + esc(t.note) : '');
        return `<tr><td>${html}</td><td class="num">${fmtPts(CoreEngine.traitCost(def, t))}</td></tr>`;
    }).join('') : '<tr><td colspan="2">—</td></tr>';
    const quirks = S.quirks.filter(q => q.trim());
    const racialRows = kind => o.race.comps.filter(x => x.c.kind === kind && x.on).map(({ c, v }) => {
        const def = findTrait(c.k, kind);
        let n = def ? def.n : c.k;
        if (def && def.opts)
            n += ' (' + def.opts[c.opt || 0].l + ')';
        if (def && (def.lv || def.am))
            n += ' ' + (c.lv || 1);
        return `<tr><td>${esc(n)} (racial)</td><td class="num">${fmtPts(v)}*</td></tr>`;
    }).join('');
    const head = (title) => `<div class="ps-head"><h1>${esc(M.nome || 'Personagem sem nome')}</h1>
    <div class="meta">${title}<br>Jogador: ${esc(M.jogador || '—')} | Raça: ${esc(M.raca || '—')} | Idade: ${esc(M.idade || '—')}<br>
    ${fmtPts(o.points.spent)} de ${S.campaign.points} pontos</div></div>`;
    const page1 = `<div class="ps-page">${head('GURPS 3ª edição, Módulo Básico')}
    <div class="ps-grid">
      <div>
        <div class="ps-box"><h2>Atributos</h2><div class="ps-attrs">
          ${['ST', 'DX', 'IQ', 'HT'].map(k => `<div><span>${k}</span><b>${o.final[k]}</b><span>[${fmtPts(o.attrCost[k])}]${o.race.attrMods[k] ? ` (${o.race.attrMods[k] > 0 ? '+' : ''}${o.race.attrMods[k]} racial)` : ''}</span></div>`).join('')}</div></div>
        ${o.race.def.k !== 'humano' ? `<div class="ps-box"><h2>Raça: ${esc(o.race.def.n)} [${fmtPts(o.points.race)}]</h2>
          <div style="font-size:8.5pt">${o.race.specials.filter(x => x.on).map(x => esc(x.s.label)).join('; ')}</div></div>` : ''}
        <div class="ps-box"><h2>Características secundárias</h2><table>
          ${row(['Pontos de Vida', o.pv])}${row(['Fadiga', o.pf])}
          ${row(['Velocidade Básica', o.speed.toLocaleString('pt-BR', { minimumFractionDigits: 2 })])}${row(['Deslocamento', o.move])}
          ${row(['Vontade', o.vontade])}${row(['Visão / Audição / Olfato', o.visao + ' / ' + o.audicao + ' / ' + o.olfato])}
          ${row(['Dano GDP / BAL', Dice.fmt(o.dmg.gdp) + ' / ' + Dice.fmt(o.dmg.bal)])}</table></div>
        <div class="ps-box"><h2>Defesas ativas</h2><div class="ps-defs">
          <div><span>Esquiva</span><b>${o.esquiva}</b></div>
          <div><span>Aparar</span><b>${o.bestParry ? o.bestParry.v : '—'}</b><span>${o.bestParry ? esc(o.bestParry.n) : ''}</span></div>
          <div><span>Bloqueio</span><b>${o.block !== null ? o.block : '—'}</b></div>
          <div><span>DP total</span><b>${o.dpTotal}</b></div></div></div>
        <div class="ps-box"><h2>Carga (${fmtKg(o.weight)} kg)</h2><table><thead><tr><th>Nível</th><th class="num">Até kg</th><th class="num">Desloc.</th><th class="num">Esquiva</th></tr></thead><tbody>
          ${o.encTable.map(e => `<tr class="${e.i === o.enc ? 'ps-cur' : ''}"><td>${e.n}</td><td class="num">${fmtKg(e.kg)}</td><td class="num">${e.move}</td><td class="num">${e.move + o.dpTotal + o.reflexos}</td></tr>`).join('')}</tbody></table></div>

      </div>
      <div>
        <div class="ps-box"><h2>Vantagens</h2><table>${racialRows('adv')}${traitRows(S.advantages, 'adv')}</table></div>
        <div class="ps-box"><h2>Desvantagens</h2><table>${racialRows('dis')}${traitRows(S.disadvantages, 'dis')}</table></div>
        <div class="ps-box"><h2>Peculiaridades</h2><table>${o.race.quirks.map(q => `<tr><td>${esc(q.text)} (racial)</td><td class="num">−1*</td></tr>`).join('')}${quirks.length ? quirks.map(q => `<tr><td>${esc(q)}</td><td class="num">−1</td></tr>`).join('') : (o.race.quirks.length ? '' : '<tr><td>—</td></tr>')}</table></div>
        ${o.cyber && o.cyber.list.length ? `<div class="ps-box"><h2>Cyberware</h2><table>${o.cyber.list.map(r => row([`${esc(r.def.n)}${r.def.mL || r.def.pL || r.def.pip ? ' ' + r.lv : ''}`, fmtMoney(r.money), fmtPts(r.pts)])).join('')}${o.cyber.rarity ? row(['Antecedentes Incomuns (cyberware)', '', fmtPts(o.cyber.rarity)]) : ''}</table></div>` : ''}
        ${o.powers.list.length ? `<div class="ps-box"><h2>${o.powers.list.some(r => r.sup) ? 'Poderes' : 'Poderes psíquicos'}</h2><table>${o.powers.list.map(r => { const pw = S.powers.find(x => x.id === r.id) || {}, md = (pw.mods || []).filter(m => m.n); return row([`${esc(powerLabel(r))}${md.length ? ' (' + esc(md.map(m => `${m.n} ${m.p > 0 ? '+' : ''}${m.p}%`).join(', ')) + ')' : ''}`, fmtPts(r.points)]); }).join('')}${o.powers.unusualPsi ? row(['Antecedentes Incomuns (psi)', fmtPts(o.powers.unusualPsi)]) : ''}${o.powers.unusualSup ? row(['Antecedentes Incomuns (supers)', fmtPts(o.powers.unusualSup)]) : ''}</table></div>` : ''}
        <div class="ps-box"><h2>Descrição</h2><table>${row(['Altura', esc(M.altura || '—')])}${row(['Peso', esc(M.peso || '—')])}${row(['Aparência', esc(M.aparencia || '—')])}</table>
          <div class="ps-notes">${esc(M.historia || '')}</div></div>
        <div class="ps-box"><h2>Resumo de pontos</h2><table>
          ${row(['Atributos', fmtPts(o.points.attrs)])}${row(['Vantagens', fmtPts(o.points.adv)])}${row(['Desvantagens', fmtPts(o.points.dis)])}
          ${row(['Peculiaridades', fmtPts(o.points.quirks)])}${row(['Perícias', fmtPts(o.points.skills)])}
          ${PluginsManager.isActive(S, 'magia') ? row(['Magias', fmtPts(o.points.spells)]) : ''}${PluginsManager.isActive(S, 'psiquismo') || PluginsManager.isActive(S, 'supers') ? row(['Poderes', fmtPts(o.points.powers)]) : ''}${PluginsManager.isActive(S, 'cyberpunk') ? row(['Cyberware', fmtPts(o.points.cyber)]) : ''}${o.race.def.k !== 'humano' ? row(['Raça (* incluídos)', fmtPts(o.points.race)]) : ''}</table>
          <div class="ps-total"><span>Total gasto: <b>${fmtPts(o.points.spent)}</b></span><span>Não gastos: <b>${fmtPts(o.points.left)}</b></span></div></div>
      </div>
    </div></div>`;
    const skillRows = o.skills.length ? o.skills.map(s => {
        const src = S.skills.find(x => x.id === s.id);
        return `<tr><td>${esc(s.name)}</td><td>${src.native ? 'materna' : (src.t + '/' + src.d)}</td><td>${s.label}</td><td class="num">${fmtPts(s.points)}</td><td class="num"><b>${s.nh}</b></td></tr>`;
    }).join('') : '<tr><td colspan="5">—</td></tr>';
    const melee = o.weapons.filter(w => !w.ranged), ranged = o.weapons.filter(w => w.ranged);
    const page2 = `<div class="ps-page">${head('Perícias, equipamento e combate')}
    <div class="ps-box"><h2>Perícias</h2><table><thead><tr><th>Perícia</th><th>Tipo</th><th>Nível</th><th class="num">Pontos</th><th class="num">NH</th></tr></thead><tbody>${skillRows}</tbody></table></div>
    <div class="ps-grid">
      <div class="ps-box"><h2>Armadura</h2><table><thead><tr><th>Local</th><th>Peça</th><th class="num">DP</th><th class="num">RD</th></tr></thead><tbody>
        ${DB.armorLocations.map(L => `<tr><td>${L.n}</td><td>${esc(o.armor[L.k].n)}</td><td class="num">${o.armor[L.k].dp}</td><td class="num">${o.armor[L.k].rdTotal}</td></tr>`).join('')}
        <tr><td>Escudo</td><td>${esc(o.shield.n)}</td><td class="num">${o.shield.dp}</td><td class="num">${esc(o.shield.rdpv || '')}</td></tr></tbody></table></div>
      <div class="ps-box"><h2>Combate desarmado</h2><table><thead><tr><th>Ataque</th><th class="num">NH</th><th>Dano</th></tr></thead><tbody>
        ${o.unarmed.map(u => `<tr><td>${u.n}</td><td class="num">${u.nh}</td><td>${u.dmg} ${u.t}</td></tr>`).join('')}
        ${o.handParry !== null ? `<tr><td>Aparar com as mãos</td><td class="num">${o.handParry}</td><td></td></tr>` : ''}</tbody></table></div>
    </div>
    <div class="ps-box"><h2>Armas de mão</h2><table><thead><tr><th>Arma</th><th>Dano</th><th>Alcance</th><th class="num">NH</th><th class="num">Aparar</th><th class="num">kg</th></tr></thead><tbody>
      ${melee.length ? melee.map(w => `<tr><td>${esc(w.def.n)}${w.ql.short ? ' <i>(' + esc(w.ql.short) + ')</i>' : ''}</td><td>${w.modes.map(m => esc(m.dmg + ' ' + m.t)).join('<br>')}</td><td>${w.modes.map(m => esc(m.r)).join('<br>')}</td><td class="num">${w.nh === null ? '—' : w.nh}</td><td class="num">${w.parry === null ? '—' : w.parry}</td><td class="num">${fmtKg(w.def.kg)}</td></tr>`).join('') : '<tr><td colspan="6">—</td></tr>'}</tbody></table></div>
    <div class="ps-box"><h2>Armas de longo alcance</h2><table><thead><tr><th>Arma</th><th>Dano</th><th class="num">TR</th><th class="num">Prec</th><th class="num">½D</th><th class="num">Máx</th><th class="num">NH</th></tr></thead><tbody>
      ${ranged.length ? ranged.map(w => `<tr><td>${esc(w.def.n)}${w.ql.short ? ' <i>(' + esc(w.ql.short) + ')</i>' : ''}</td><td>${esc(w.dmg + ' ' + w.def.t)}</td><td class="num">${w.def.tr}</td><td class="num">${w.def.prec}</td><td class="num">${w.half}</td><td class="num">${w.max}</td><td class="num">${w.nh === null ? '—' : w.nh}</td></tr>`).join('') : '<tr><td colspan="7">—</td></tr>'}</tbody></table></div>
    <div class="ps-box"><h2>Equipamentos</h2><table><thead><tr><th>Item</th><th class="num">Qtd</th><th class="num">kg</th><th class="num">$</th></tr></thead><tbody>
      ${S.items.length ? S.items.map(it => `<tr><td>${esc(it.name || '—')}${it.carried === false ? ' (guardado)' : ''}</td><td class="num">${it.qty}</td><td class="num">${fmtKg(+it.kg || 0)}</td><td class="num">${fmtMoney((+it.cost || 0) * (+it.qty || 0))}</td></tr>`).join('') : '<tr><td colspan="4">—</td></tr>'}</tbody></table>
      <div class="ps-total"><span>Recursos: ${fmtMoney(o.money)}</span><span>Gasto: ${fmtMoney(o.cost)}</span><span>Sobra: ${fmtMoney(o.moneyLeft)}</span></div></div>
  </div>`;
    const page3 = o.spells.length ? `<div class="ps-page">${head('Grimório')}
    <div class="ps-box"><h2>Aptidão Mágica ${o.magery}. NH básico (1 ponto): ${o.final.IQ + o.magery + o.meBonus - 2}</h2>
    <table><thead><tr><th>Mágica</th><th>Escola</th><th>Classe</th><th>Tempo</th><th>Duração</th><th>Custo</th><th class="num">Pág.</th><th class="num">Pts</th><th class="num">NH</th></tr></thead><tbody>
    ${o.spells.map(x => x.sp ? `<tr><td>${esc(x.name)}${x.sp.vh ? ' *' : ''}</td><td>${esc(x.sp.e)}</td><td>${esc(x.sp.c)}</td><td>${esc(x.sp.t.replace(/#/g, ''))}</td><td>${esc(x.sp.d.replace(/#/g, ''))}</td><td>${esc(x.sp.cost.replace(/#/g, ''))}</td><td class="num">${x.sp.src === 'GR' ? 'G' : 'M'}${x.sp.pg}</td><td class="num">${fmtPts(x.points)}</td><td class="num"><b>${x.nh}</b></td></tr>` : '').join('')}
    </tbody></table><p style="font-size:8pt;margin:3pt 0 0">Pág.: M = GURPS Magia, G = GURPS Grimório. * Mágica Muito Difícil.</p></div></div>` : '';
    $('printSheet').innerHTML = page1 + page2 + page3;
}
/* ---------- Inicialização ---------- */
['adv', 'dis', 'skill', 'spell', 'weapon'].forEach(setupSearch);
RaceEngine.sync(characterState);
derived = CoreEngine.compute(characterState);
renderStatic();
updateCharacterSheet();
