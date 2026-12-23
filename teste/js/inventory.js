"use strict";
/* Arsenal: armas, armaduras e itens personalizados */
/* ==========================================================================
   Arsenal: armas, armaduras e itens personalizados.
   - Mestre cria na aba Campanha (vai junto no arquivo da campanha e pode ser exportado à parte).
   - Jogador importa o arquivo (de itens ou da campanha), escolhe e põe na ficha; também pode criar os seus.
   ========================================================================== */
const ARS_KEY = 'gurps3e.arsenal.v1';
const ARS_KIND = { arma: 'Corpo a corpo', distancia: 'Longo alcance', armadura: 'Armadura', item: 'Item' };
const ARS_RTYPES = [['perf', 'Perfuração'], ['cont', 'Contusão'], ['corte', 'Corte'], ['fogo', 'Fogo'], ['esp.', 'Especial']];
/* Alcance digitado: "ST×10" (multiplica a ST), "ST+5" ou só metros ("150"). Qualquer outra coisa vira nulo. */
function arsRange(v) {
    if (Array.isArray(v))
        return (['x', '+'].includes(v[0]) && isFinite(+v[1])) ? [v[0], +v[1]] : null;
    v = String(v ?? '').trim().replace(/\s+/g, '').replace(/(\d)\.(?=\d{3}(?:\D|$))/g, '$1').replace(/,/g, '.');
    if (!v)
        return null;
    let m = v.match(/^ST[x×*]([\d.]+)$/i) || v.match(/^([\d.]+)[x×*]ST$/i);
    if (m && isFinite(+m[1]))
        return ['x', +m[1]];
    m = v.match(/^ST([+\-−])([\d.]+)$/i);
    if (m && isFinite(+m[2]))
        return ['+', (m[1] === '+' ? 1 : -1) * +m[2]];
    return /^\d+(\.\d+)?$/.test(v) ? v : null;
}
const arsRangeTxt = r => !r ? '—' : Array.isArray(r) ? (r[0] === 'x' ? 'ST×' + String(r[1]).replace('.', ',') : 'ST' + (r[1] >= 0 ? '+' : '−') + Math.abs(r[1])) : r + ' m';
const arsRDmg = it => it.fd ? it.fd : (it.b === 'BAL' ? 'BAL' : 'GdP') + (it.m ? (it.m > 0 ? '+' : '') + it.m : '');
const ARS_LOCS = [['corpo', 'Corpo todo (todas as partes)']].concat(DB.armorLocations.map(L => [L.k, L.n]));
const ARS_TYPES = [['corte', 'Corte'], ['perf', 'Perfuração'], ['cont', 'Contusão']];
let ARS_DRAFT = { ficha: 'arma', camp: 'arma' };
const ARS_RDRAFT = {};
function arsLocal() { try {
    return JSON.parse(localStorage.getItem(ARS_KEY)) || [];
}
catch (e) {
    return [];
} }
function arsSaveLocal(L) { try {
    localStorage.setItem(ARS_KEY, JSON.stringify(L));
}
catch (e) {
    toast('O navegador bloqueou o salvamento dos itens.');
} }
function arsCampaign() { return (campaignProfile && Array.isArray(campaignProfile.arsenal)) ? campaignProfile.arsenal : []; }
function arsMaster() { const P = masterProfile(); if (!Array.isArray(P.arsenal))
    P.arsenal = []; return P.arsenal; }
function arsAll() {
    const seen = new Set(), out = [];
    [['Campanha', arsCampaign()], ['Mestre', (sessionState.master.config && sessionState.master.config.arsenal) || []], ['Meus itens', arsLocal()]].forEach(([src, L]) => L.forEach(it => { if (seen.has(it.id))
        return; seen.add(it.id); out.push(Object.assign({ src }, it)); }));
    return out;
}
const fmtMoney2 = n => '$' + Math.round(+n || 0).toLocaleString('pt-BR');
function arsSummary(it) {
    if (it.kind === 'arma')
        return (it.modes || []).map(m => `${(ARS_TYPES.find(t => t[0] === m.t) || [0, m.t])[1].toLowerCase()} ${m.b}${m.x > 1 ? '×' + m.x : ''}${m.m ? (m.m > 0 ? '+' : '') + m.m : ''}`).join(' / ') + ` · ${it.g}${it.kg ? ' · ' + fmtKg(it.kg) + ' kg' : ''}`;
    if (it.kind === 'distancia')
        return `${arsRDmg(it)} ${(ARS_RTYPES.find(t => t[0] === it.t) || [0, it.t || ''])[1].toLowerCase()} · TR ${it.tr ?? '—'} · Prec ${it.prec ?? 0} · ½D ${arsRangeTxt(it.half)} · Máx ${arsRangeTxt(it.max)}${it.cdt ? ' · CdT ' + it.cdt : ''}${it.tiros ? ' · tiros ' + it.tiros : ''}${it.rec ? ' · Rec ' + it.rec : ''} · ${it.g}${it.kg ? ' · ' + fmtKg(it.kg) + ' kg' : ''}`;
    if (it.kind === 'armadura')
        return `${(ARS_LOCS.find(l => l[0] === it.loc) || [0, it.loc])[1]} · DP ${it.dp} · RD ${it.rd}${it.kg ? ' · ' + fmtKg(it.kg) + ' kg' : ''}`;
    return `${it.kg ? fmtKg(it.kg) + ' kg' : 'sem peso'}${it.$ ? ' · ' + fmtMoney2(it.$) : ''}`;
}
/* ---------- Formulário (o mesmo na Ficha e na Campanha) ---------- */
function arsFormHtml(ctx) {
    const k = ARS_DRAFT[ctx], f = (n, l, t, v, extra) => `<label>${l}<input type="${t}" data-arsf="${n}" value="${esc(v ?? '')}" ${extra || ''}></label>`;
    const skills = Object.keys(DB.meleeGroups || {}).sort((a, b) => a.localeCompare(b, 'pt-BR'));
    let body = '';
    if (k === 'arma')
        body = `<div class="ars-grid">${f('n', 'Nome', 'text', '', 'placeholder="Ex.: Machado “Filhão”"')}
      <label>Perícia usada<select data-arsf="g">${skills.map(s => `<option>${esc(s)}</option>`).join('')}</select></label>
      ${f('kg', 'Peso (kg)', 'number', 0, 'step="0.1" min="0"')}${f('$', 'Preço ($)', 'number', 0, 'min="0"')}${f('st', 'ST mínima', 'number', '', 'min="0"')}</div>
    <div class="ars-modes"><span class="hd">Tipo</span><span class="hd">Base</span><span class="hd">×</span><span class="hd">Bônus</span><span class="hd">Alcance</span>
      ${[0, 1, 2].map(i => `<span class="gl">Golpe ${i + 1}${i ? ' (opcional)' : ''}</span>
        <select data-arsm="${i}" data-k="t">${i ? '<option value="">—</option>' : ''}${ARS_TYPES.map(([v, l]) => `<option value="${v}">${l}</option>`).join('')}</select>
        <select data-arsm="${i}" data-k="b"><option value="BAL">BAL</option><option value="GDP">GdP</option></select>
        <select data-arsm="${i}" data-k="x"><option value="1">×1</option><option value="2">×2</option><option value="3">×3</option></select>
        <input type="number" data-arsm="${i}" data-k="m" value="0" step="1">
        <input type="text" data-arsm="${i}" data-k="r" value="1" placeholder="1">`).join('')}</div>`;
    else if (k === 'distancia') {
        const rg = Object.keys(DB.rangedGroups || {}).sort((a, b) => a.localeCompare(b, 'pt-BR'));
        body = `<div class="ars-grid">${f('n', 'Nome', 'text', '', 'placeholder="Ex.: Arco élfico de teixo"')}
      <label>Perícia usada<select data-arsf="g">${rg.map(s => `<option ${s === 'Arco' ? 'selected' : ''}>${esc(s)}</option>`).join('')}</select></label>
      ${f('kg', 'Peso (kg)', 'number', 0, 'step="0.1" min="0"')}${f('$', 'Preço ($)', 'number', 0, 'min="0"')}${f('st', 'ST mínima', 'number', '', 'min="0"')}</div>
    <div class="ars-grid ars-ranged">
      <label>Dano<select data-arsf="dm"><option value="GDP">Pela ST: GdP</option><option value="BAL">Pela ST: BAL</option><option value="fixo">Fixo (armas de fogo, feixe…)</option></select></label>
      ${f('m', 'Bônus no dano', 'number', 0, 'step="1"')}${f('fd', 'Dano fixo', 'text', '', 'placeholder="Ex.: 3D+2"')}
      <label>Tipo de dano<select data-arsf="t">${ARS_RTYPES.map(([v, l]) => `<option value="${v}">${l}</option>`).join('')}</select></label>
      ${f('tr', 'TR', 'number', 12, 'min="0"')}${f('prec', 'Prec', 'number', 1, 'min="0"')}
      ${f('half', '½D', 'text', 'ST×10', 'placeholder="ST×10 ou 150"')}${f('max', 'Máx', 'text', 'ST×15', 'placeholder="ST×15 ou 300"')}
      ${f('cdt', 'CdT', 'text', '1', 'placeholder="1"')}${f('tiros', 'Tiros', 'text', '', 'placeholder="Ex.: 1 ou 30/C"')}${f('rec', 'Rec', 'text', '', 'placeholder="Ex.: −1"')}</div>
    <p class="hint">Dano pela ST: GdP + bônus (arcos, bestas, arremesso). Dano fixo: escreva os dados, como 2D+1. ½D e Máx: “ST×10” para alcance pela ST, “ST+5” para somar, ou só os metros (“150”) para armas de fogo e de feixe. Deixe ½D vazio se a arma não tiver.</p>`;
    }
    else if (k === 'armadura')
        body = `<div class="ars-grid">${f('n', 'Nome', 'text', '', 'placeholder="Ex.: Placas élficas"')}
      <label>Onde protege<select data-arsf="loc">${ARS_LOCS.map(([v, l]) => `<option value="${v}">${l}</option>`).join('')}</select></label>
      ${f('dp', 'DP', 'number', 1, 'min="0"')}${f('rd', 'RD', 'number', 1, 'min="0"')}${f('kg', 'Peso total (kg)', 'number', 0, 'step="0.1" min="0"')}${f('$', 'Preço ($)', 'number', 0, 'min="0"')}</div>`;
    else
        body = `<div class="ars-grid">${f('n', 'Nome', 'text', '', 'placeholder="Ex.: Corda encantada"')}${f('kg', 'Peso (kg)', 'number', 0, 'step="0.1" min="0"')}${f('$', 'Preço ($)', 'number', 0, 'min="0"')}</div>`;
    return `<div class="ars-form" data-arsctx="${ctx}">
    <div class="ars-kinds">${Object.entries(ARS_KIND).map(([v, l]) => `<button type="button" class="pill ${k === v ? 'on' : ''}" data-ars="kind" data-ctx="${ctx}" data-v="${v}">${l}</button>`).join('')}</div>
    ${body}<label class="ars-obs">Descrição e efeitos<textarea data-arsf="obs" rows="2" placeholder="Poderes mágicos, regras especiais, de onde veio…"></textarea></label>
    <div class="ars-actions"><button type="button" class="btn primary" data-ars="save" data-ctx="${ctx}">${ctx === 'camp' ? 'Salvar no arsenal da campanha' : 'Criar e pôr na ficha'}</button></div></div>`;
}
function arsReadForm(ctx) {
    const box = document.querySelector(`.ars-form[data-arsctx="${ctx}"]`);
    if (!box)
        return null;
    const g = n => { const el = box.querySelector(`[data-arsf="${n}"]`); return el ? el.value.trim() : ''; }, num = n => Math.max(0, parseFloat(g(n).replace(',', '.')) || 0);
    const kind = ARS_DRAFT[ctx], name = g('n');
    if (!name) {
        toast('Dê um nome ao item.');
        const el = box.querySelector('[data-arsf="n"]');
        if (el)
            el.focus();
        return null;
    }
    const it = { id: 'ars-' + uid(), kind, n: name, kg: num('kg'), $: num('$'), obs: g('obs') };
    if (kind === 'arma') {
        it.g = g('g');
        it.st = g('st') ? num('st') : undefined;
        it.modes = [0, 1, 2].map(i => { const v = k => (box.querySelector(`[data-arsm="${i}"][data-k="${k}"]`) || {}).value || ''; return { t: v('t'), b: v('b') || 'BAL', x: +v('x') || 1, m: parseInt(v('m'), 10) || 0, r: v('r') || '1' }; }).filter(m => m.t);
        if (!it.modes.length) {
            toast('Escolha o tipo de dano do golpe 1.');
            return null;
        }
    }
    else if (kind === 'distancia') {
        it.g = g('g');
        it.st = g('st') ? num('st') : undefined;
        it.t = g('t') || 'perf';
        const dm = g('dm');
        if (dm === 'fixo') {
            it.fd = g('fd');
            if (!/^\d+\s*D/i.test(it.fd)) {
                toast('Escreva o dano fixo com dados, como 2D+1.');
                return null;
            }
            it.b = null;
            it.m = 0;
        }
        else {
            it.b = dm === 'BAL' ? 'BAL' : 'GDP';
            it.m = parseInt(g('m'), 10) || 0;
        }
        it.tr = g('tr') ? num('tr') : '—';
        it.prec = num('prec');
        for (const key of ['half', 'max']) {
            const raw = g(key);
            it[key] = arsRange(raw);
            if (raw && !it[key]) {
                toast(`Não entendi o alcance “${raw}”. Use ST×10, ST+5 ou só os metros.`);
                return null;
            }
        }
        it.cdt = g('cdt');
        it.tiros = g('tiros');
        it.rec = g('rec');
    }
    else if (kind === 'armadura') {
        it.loc = g('loc') || 'corpo';
        it.dp = num('dp');
        it.rd = num('rd');
    }
    return it;
}
/* ---------- Pôr na ficha / tirar da ficha ---------- */
function arsAddToSheet(it) {
    const S = characterState;
    if (it.kind === 'arma') {
        S.weapons.push({ id: uid(), k: 'c_' + it.id.replace(/[^a-z0-9_-]/gi, ''), qty: 1, q: 'boa', ars: it.id,
            def: { n: it.n, g: it.g, modes: it.modes.map(m => ({ t: m.t, b: m.b, m: m.m, x: m.x, r: m.r })), kg: +it.kg || 0, $: +it.$ || 0, st: it.st, obs: it.obs || '' } });
    }
    else if (it.kind === 'distancia') {
        S.weapons.push({ id: uid(), k: 'c_' + it.id.replace(/[^a-z0-9_-]/gi, ''), qty: 1, q: 'boa', ars: it.id,
            def: { n: it.n, g: it.g, t: it.t || 'perf', b: it.fd ? null : (it.b === 'BAL' ? 'BAL' : 'GDP'), m: +it.m || 0, fd: it.fd || undefined, tr: it.tr || '—', prec: +it.prec || 0,
                half: arsRange(it.half), max: arsRange(it.max), cdt: String(it.cdt || ''), tiros: String(it.tiros || ''), rec: String(it.rec || ''), kg: +it.kg || 0, $: +it.$ || 0, st: it.st, obs: it.obs || '' } });
    }
    else if (it.kind === 'armadura') {
        const locs = it.loc === 'corpo' ? DB.armorLocations.map(L => L.k) : [it.loc];
        S.customArmor = S.customArmor || {};
        locs.forEach(L => { S.customArmor[L] = { n: it.n, dp: +it.dp || 0, rd: +it.rd || 0, kg: (+it.kg || 0) / locs.length, cost: (+it.$ || 0) / locs.length, obs: it.obs || '', ars: it.id }; });
        delete S.armorKg;
        delete S.armorNames;
    }
    else {
        S.items.push({ id: uid(), name: it.n + (it.obs ? ' (' + it.obs + ')' : ''), qty: 1, kg: +it.kg || 0, cost: +it.$ || 0, carried: true, ars: it.id });
    }
    saveLocal(false);
    renderArmorSelects();
    if (typeof renderItems === 'function')
        renderItems();
    updateCharacterSheet();
    toast(`${it.n} entrou na ficha.`);
}
function arsOnSheet() {
    const S = characterState, out = [];
    S.weapons.filter(w => w.def).forEach(w => out.push({ kind: w.def.tr ? 'distancia' : 'arma', n: w.def.n, ref: 'w:' + w.id }));
    const seen = {};
    Object.entries(S.customArmor || {}).forEach(([L, a]) => { const key = a.ars || a.n; if (!seen[key]) {
        seen[key] = { kind: 'armadura', n: a.n, ref: 'a:' + key, locs: [] };
        out.push(seen[key]);
    } seen[key].locs.push((DB.armorLocations.find(x => x.k === L) || {}).n || L); });
    S.items.filter(i => i.ars).forEach(i => out.push({ kind: 'item', n: i.name, ref: 'i:' + i.id }));
    return out;
}
function arsRemoveFromSheet(ref) {
    const S = characterState, [t, id] = [ref.slice(0, 1), ref.slice(2)];
    if (t === 'w')
        S.weapons = S.weapons.filter(w => w.id !== id);
    else if (t === 'i')
        S.items = S.items.filter(i => i.id !== id);
    else if (t === 'a')
        Object.keys(S.customArmor || {}).forEach(L => { const a = S.customArmor[L]; if ((a.ars || a.n) === id)
            delete S.customArmor[L]; });
    saveLocal(false);
    renderArmorSelects();
    if (typeof renderItems === 'function')
        renderItems();
    updateCharacterSheet();
}
/* ---------- Arquivo de itens (lê o arquivo da campanha e os arquivos de itens antigos) ---------- */
async function arsReadFile(file) {
    const d = JSON.parse(await readFile(file));
    const items = Array.isArray(d) ? d : Array.isArray(d.items) ? d.items : Array.isArray(d.arsenal) ? d.arsenal : null;
    if (!items)
        throw new Error('Esse arquivo não tem itens personalizados. Use o arquivo de itens ou o da campanha exportados pelo mestre.');
    return items.filter(x => x && x.id && x.n && ARS_KIND[x.kind]);
}
function arsMerge(target, items) { let n = 0; items.forEach(it => { const i = target.findIndex(x => x.id === it.id); if (i >= 0)
    target[i] = it;
else {
    target.push(it);
    n++;
} }); return n; }
/* ---------- Painel na aba Ficha ---------- */
function arsLibHtml(list, ctx) {
    if (!list.length)
        return `<p class="hint">${ctx === 'camp' ? 'Nenhum item no arsenal ainda. Crie abaixo.' : 'Nenhum item disponível. Importe o arquivo do mestre ou crie o seu abaixo.'}</p>`;
    return `<div class="ars-lib">${list.map(it => `<div class="ars-row"><span class="ars-k ${it.kind}">${ARS_KIND[it.kind]}</span>
      <div><b>${esc(it.n)}</b><small>${esc(arsSummary(it))}${it.src && ctx !== 'camp' ? ' · ' + esc(it.src) : ''}</small>${it.obs ? `<em>${esc(it.obs)}</em>` : ''}</div>
      <span class="ars-btns">${ctx === 'camp' ? '' : `<button type="button" class="btn" data-ars="add" data-id="${esc(it.id)}">＋ Pôr na ficha</button>`}
        ${ctx === 'camp' || it.src === 'Meus itens' ? `<button type="button" class="btn ghost" data-ars="del" data-ctx="${ctx}" data-id="${esc(it.id)}">Apagar</button>` : ''}</span></div>`).join('')}</div>`;
}
function renderArsPanel() {
    let sec = $('arsPanel');
    if (!sec) {
        const anchor = $('h-weap') && $('h-weap').closest('section');
        if (!anchor)
            return;
        anchor.insertAdjacentHTML('afterend', `<section class="block" id="arsPanel" aria-labelledby="h-ars"><header><h2 id="h-ars">Armas, armaduras e itens personalizados</h2>
      <span class="sum"><button type="button" class="btn ghost" data-ars="import" data-ctx="ficha">📥 Importar itens</button></span></header>
      <div id="arsOnSheet"></div><h3>Disponíveis</h3><div id="arsLib"></div>
      <details class="ars-new"><summary>Criar um item próprio</summary><div id="arsFormFicha">${arsFormHtml('ficha')}</div></details></section>`);
        sec = $('arsPanel');
    }
    const on = arsOnSheet();
    $('arsOnSheet').innerHTML = on.length ? `<h3>Na ficha</h3><div class="ars-lib">${on.map(x => `<div class="ars-row"><span class="ars-k ${x.kind}">${ARS_KIND[x.kind]}</span><div><b>${esc(x.n)}</b>${x.locs ? `<small>${esc(x.locs.join(', '))}</small>` : ''}</div><span class="ars-btns"><button type="button" class="btn ghost" data-ars="rm" data-ref="${esc(x.ref)}">Tirar da ficha</button></span></div>`).join('')}</div>` : '';
    $('arsLib').innerHTML = arsLibHtml(arsAll(), 'ficha');
}
const _ucs = updateCharacterSheet;
// @ts-expect-error A função original é trocada de propósito por uma versão ampliada.
updateCharacterSheet = function () { _ucs(); try {
    renderArsPanel();
}
catch (e) {
    console.error(e);
} };
/* ---------- Aba Campanha (mestre) ---------- */
const _renderSessionArs = renderSession;
// @ts-expect-error A função original é trocada de propósito por uma versão ampliada.
renderSession = function () {
    _renderSessionArs();
    const P = masterProfile();
    $('sessionView').insertAdjacentHTML('beforeend', `<section class="block pf-sec ars-camp"><header><h2>Arsenal da campanha</h2>
      <span class="sum"><button type="button" class="btn ghost" data-ars="import" data-ctx="camp">📥 Importar itens</button></span></header>
    <p class="hint">Armas, armaduras e itens criados por você. Eles vão junto no arquivo da campanha (“Exportar Configurações”), num arquivo só. Arquivos de itens antigos continuam abrindo em “Importar itens”. O jogador importa o arquivo na aba Ficha, em Armas, armaduras e itens personalizados.</p>
    <div id="arsCampLib">${arsLibHtml(arsMaster().map(x => Object.assign({ src: 'Campanha' }, x)), 'camp')}</div>
    <h3>Criar item</h3><div id="arsFormCamp">${arsFormHtml('camp')}</div></section>`);
};
/* ---------- Eventos ---------- */
document.addEventListener('click', e => {
    const b = e.target.closest('[data-ars]');
    if (!b)
        return;
    const a = b.dataset.ars, ctx = b.dataset.ctx;
    if (a === 'kind') {
        ARS_DRAFT[ctx] = b.dataset.v;
        const box = $(ctx === 'camp' ? 'arsFormCamp' : 'arsFormFicha');
        if (box)
            box.innerHTML = arsFormHtml(ctx);
        return;
    }
    if (a === 'save') {
        const it = arsReadForm(ctx);
        if (!it)
            return;
        if (ctx === 'camp') {
            arsMaster().push(it);
            saveSession();
            toast(`${it.n} salvo no arsenal da campanha.`);
            renderSession();
        }
        else {
            const L = arsLocal();
            L.push(it);
            arsSaveLocal(L);
            arsAddToSheet(it);
            $('arsFormFicha').innerHTML = arsFormHtml('ficha');
        }
        return;
    }
    if (a === 'add') {
        const it = arsAll().find(x => x.id === b.dataset.id);
        if (it)
            arsAddToSheet(it);
        return;
    }
    if (a === 'rm') {
        arsRemoveFromSheet(b.dataset.ref);
        return;
    }
    if (a === 'del') {
        if (!armed(b, 'Confirmar'))
            return;
        if (ctx === 'camp') {
            const P = masterProfile();
            P.arsenal = arsMaster().filter(x => x.id !== b.dataset.id);
            saveSession();
            renderSession();
        }
        else {
            arsSaveLocal(arsLocal().filter(x => x.id !== b.dataset.id));
            renderArsPanel();
        }
        return;
    }
    if (a === 'import') {
        pickFiles(false, async (files) => {
            try {
                const items = await arsReadFile(files[0]);
                if (ctx === 'camp') {
                    const n = arsMerge(arsMaster(), items);
                    saveSession();
                    renderSession();
                    toast(`${items.length} item(ns) no arsenal (${n} novo[s]).`);
                }
                else {
                    const L = arsLocal(), n = arsMerge(L, items);
                    arsSaveLocal(L);
                    renderArsPanel();
                    toast(`${items.length} item(ns) disponível(is) (${n} novo[s]). Clique em Pôr na ficha.`);
                }
            }
            catch (err) {
                toast(err.message && !/JSON/.test(err.message) ? err.message : 'O arquivo não é um JSON válido.');
            }
        });
    }
});
/* armadura personalizada no seletor da aba Ficha */
const _ras = renderArmorSelects;
// @ts-expect-error A função original é trocada de propósito por uma versão ampliada.
renderArmorSelects = function () {
    _ras();
    const C = characterState.customArmor || {};
    Object.entries(C).forEach(([L, a]) => {
        const sel = $('ar-' + L);
        if (!sel)
            return;
        sel.insertAdjacentHTML('afterbegin', `<option value="custom" selected>★ ${esc(a.n)} (personalizada, ${fmtKg(a.kg)} kg)</option>`);
        sel.value = 'custom';
    });
};
document.addEventListener('change', e => {
    const el = e.target;
    if (!el.dataset || el.dataset.armor === undefined)
        return;
    const S = characterState, L = el.dataset.armor;
    if (el.value === 'custom') {
        e.stopImmediatePropagation();
        return;
    }
    if (S.customArmor && S.customArmor[L]) {
        delete S.customArmor[L];
        setTimeout(() => { renderArmorSelects(); updateCharacterSheet(); }, 0);
    }
}, true);
try {
    renderArmorSelects();
    renderArsPanel();
}
catch (e) { }
