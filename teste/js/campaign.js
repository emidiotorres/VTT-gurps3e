"use strict";
/* Campanha: perfil do Mestre e livros permitidos */
/* ==========================================================================
   CONFIGURAÇÃO DA CAMPANHA (perfil do Mestre) e LIVROS DA CAMPANHA
   O perfil é um arquivo JSON à parte. Ele só define parâmetros e restrições;
   não muda fórmulas nem apaga nada da ficha.
   ========================================================================== */
const CAMPAIGN_KEY = 'gurps3e.campaign.v1';
const BOOKS = [
    { k: 'basico', n: 'GURPS Módulo Básico (3ª edição)', d: 'Referência principal: atributos, vantagens, desvantagens, perícias, armas e armaduras.', fixed: true },
    { k: 'magia', n: 'GURPS Magia', d: 'Mágicas do Magia, Aptidão Mágica com limitações, Abençoado e Licantropia.' },
    { k: 'grimorio', n: 'GURPS Grimório', d: 'Complemento do Magia: 410 mágicas novas.', requires: 'magia' },
    { k: 'racas', n: 'Raças não-humanas', d: 'Raças do Magia (págs. 97–99) e, com o Fantasy, Centauros, Gigantes, Ogros e Vampiros.' },
    { k: 'fantasy', n: 'GURPS Fantasy', d: 'Yrth: raças novas, perícias artesanais, esgrima de Araterre e regras da campanha em Yrth.' },
    { k: 'artes_marciais', n: 'GURPS Artes Marciais', d: 'Perícias, vantagens e desvantagens de artes marciais, manobras e regras cinematográficas.' },
    { k: 'psiquismo', n: 'GURPS Psiquismo', d: 'Os nove Poderes psíquicos com Potência, ampliações e limitações, perícias psíquicas e vantagens e desvantagens de psis.' },
    { k: 'supers', n: 'GURPS Supers', d: 'Super-poderes com Potência, CN e perícia M/MD, ampliações e limitações, super-vantagens, super-desvantagens, ST Ampliada e as vantagens e desvantagens novas.' },
    { k: 'cyberpunk', n: 'GURPS Cyberpunk', d: 'Cyberware com custo em dinheiro e em pontos, grupos liberados pelo Mestre, vantagens, desvantagens e perícias novas (Hacking, Cyberdeck, Produção de Vídeo).' },
    { k: 'viagem_espacial', n: 'GURPS Viagem Espacial', d: 'Vantagens e desvantagens de gravidade e aceleração, Planetologia e Exoesqueleto, NT e Legalidade da campanha, armas de feixe, de agulhas e armaduras de NT 7 a 11 liberadas pelo Mestre.' },
    { k: 'ultra_tech', n: 'GURPS Ultra-Tech', d: 'Catálogo de armas de feixe, de fogo, pesadas e de mão, armaduras, materiais high-tech, defletores e cortinas de força, e biônicos, tudo em grupos que o Mestre libera; NT e Legalidade de cada item.' },
    { k: 'fantasy_folk', n: 'GURPS Fantasy Folk', d: 'Raças de fantasia: 21 raças novas, as versões revistas das raças do Magia e do Fantasy, e as vantagens e desvantagens raciais do livro.' }
];
const BOOK_SHORT = { basico: 'MB', magia: 'Magia', grimorio: 'Grimório', racas: 'Raças', fantasy: 'Fantasy', artes_marciais: 'Artes Marciais', psiquismo: 'Psiquismo', supers: 'Supers', cyberpunk: 'Cyberpunk', viagem_espacial: 'Viagem Espacial', ultra_tech: 'Ultra-Tech', fantasy_folk: 'Fantasy Folk' };
function bookOf(def) { if (!def)
    return 'basico'; if (def.src)
    return def.src === 'GR' ? 'grimorio' : def.src === 'MG' ? 'magia' : def.src === 'Fantasy' ? 'fantasy' : 'magia'; return def.plugin ? def.plugin.split('|')[0] : 'basico'; }
function bookLabel(def) { const p = def && def.plugin ? def.plugin.split('|') : null; return p ? p.map(x => BOOK_SHORT[x]).join(' / ') : (def && def.src ? (def.src === 'GR' ? 'Grimório' : def.src === 'MG' ? 'Magia' : def.src) : 'MB'); }
function newProfile() {
    return { app: 'gurps3e-campaign', id: 'camp-' + Date.now().toString(36) + '-' + uid(), version: 1, updated: new Date().toISOString(),
        name: '', gm: '', description: '', setting: '', system: 'GURPS 3ª edição',
        points: 100, disLimit: -40, quirkLimit: 5, nhCap: 0, attrMax: 0, wealth: 1000, restrictions: '',
        advMode: 'forbid', advList: [], disMode: 'forbid', disList: [], skillForbid: [], spellForbid: [], weaponForbid: [],
        rules: {}, houseRules: '', creationGuide: '', equipmentNotes: '', magicNotes: '', extraInfo: '',
        books: { basico: true, magia: false, grimorio: false, racas: false, fantasy: false, artes_marciais: false, psiquismo: false, supers: false, cyberpunk: false, viagem_espacial: false, ultra_tech: false, fantasy_folk: false }, customBooks: [], races: null };
}
let campaignProfile = null;
try {
    campaignProfile = JSON.parse(localStorage.getItem(CAMPAIGN_KEY)) || null;
}
catch (e) {
    campaignProfile = null;
}
function saveProfile() { try {
    if (campaignProfile)
        localStorage.setItem(CAMPAIGN_KEY, JSON.stringify(campaignProfile));
    else
        localStorage.removeItem(CAMPAIGN_KEY);
}
catch (e) {
    toast('O navegador bloqueou o salvamento das configurações da campanha.');
} }
/* ---------- Regras de bloqueio (usadas pela ficha) ---------- */
function bookAllowed(k) { if (!campaignProfile || !k)
    return true; return k.split('|').some(b => b === 'basico' || campaignProfile.books[b]); }
function campaignBlock(kind, key) {
    const P = campaignProfile;
    if (!P)
        return null;
    const name = P.name || 'da campanha';
    if (kind === 'adv' || kind === 'dis') {
        const def = findTrait(key, kind);
        if (!def)
            return null;
        if (def.plugin && !bookAllowed(def.plugin))
            return `${bookLabel(def)} não está liberado na campanha ${name}`;
        const mode = kind === 'adv' ? P.advMode : P.disMode, list = kind === 'adv' ? P.advList : P.disList;
        if (mode === 'allow' && list.length && !list.includes(key))
            return `fora da lista permitida pela campanha ${name}`;
        if (mode === 'forbid' && list.includes(key))
            return `proibida pela campanha ${name}`;
    }
    else if (kind === 'skill') {
        const def = findSkill(key);
        if (def && def.plugin && !bookAllowed(def.plugin))
            return `${bookLabel(def)} não está liberado na campanha ${name}`;
        if (P.skillForbid.includes(key))
            return `proibida pela campanha ${name}`;
    }
    else if (kind === 'spell') {
        const sp = findSpell(key);
        if (sp && !bookAllowed(bookOf(sp)))
            return `${sp.src === 'GR' ? 'Grimório' : 'Magia'} não está liberado na campanha ${name}`;
        if (P.spellForbid.includes(key))
            return `proibida pela campanha ${name}`;
    }
    else if (kind === 'weapon') {
        const w = findWeapon(key);
        if (w && w.plugin && !bookAllowed(w.plugin))
            return `${bookLabel(w)} não está liberado na campanha ${name}`;
        if (P.weaponForbid.includes(key))
            return `proibida pela campanha ${name}`;
    }
    return null;
}
/* Itens que já estão na ficha e deixaram de ser permitidos (não são removidos) */
function campaignWarnings() {
    const P = campaignProfile, S = characterState;
    if (!P)
        return [];
    const w = [];
    for (const [kind, list] of [['adv', S.advantages], ['dis', S.disadvantages]])
        for (const t of list) {
            const r = t.k !== 'custom' && campaignBlock(kind, t.k);
            if (r)
                w.push(`${findTrait(t.k).n}: ${r}`);
        }
    for (const s of S.skills) {
        if (s.native)
            continue;
        const r = campaignBlock('skill', s.n);
        if (r)
            w.push(`${s.n}: ${r}`);
    }
    for (const s of S.spells) {
        const r = campaignBlock('spell', s.n);
        if (r)
            w.push(`${s.n}: ${r}`);
    }
    for (const x of S.weapons) {
        const r = campaignBlock('weapon', x.k);
        if (r)
            w.push(`${(findWeapon(x.k) || {}).n}: ${r}`);
    }
    const rd = DB.races.find(r => r.k === S.race.k);
    if (rd && rd.k !== 'humano' && (!P.books.racas || (rd.plugin && !bookAllowed(rd.plugin)) || (Array.isArray(P.races) && !P.races.includes(rd.k))))
        w.push(`Raça ${rd.n}: não permitida na campanha`);
    if (P.attrMax > 0) {
        const o = derived;
        if (o)
            for (const k of ['ST', 'DX', 'IQ', 'HT'])
                if (o.final[k] > P.attrMax)
                    w.push(`${k} ${o.final[k]}: acima do máximo de ${P.attrMax} da campanha`);
    }
    w.push(...techWarnings(S));
    return w;
}
/* ---------- Aplicação na ficha ---------- */
function applyProfile(P) {
    const S = characterState, c = S.campaign;
    ['points', 'disLimit', 'quirkLimit', 'nhCap', 'wealth'].forEach(k => { if (Number.isFinite(+P[k]))
        c[k] = +P[k]; });
    Object.assign(c, P.rules || {});
    if (Array.isArray(P.races))
        c.races = P.races.slice();
    c.profileId = P.id;
    const kept = [];
    for (const b of BOOKS) {
        if (b.fixed)
            continue;
        if (P.books[b.k])
            S.plugins[b.k] = true;
        else if (S.plugins[b.k]) {
            const has = (b.k === 'magia' && S.spells.length) || (b.k === 'grimorio' && S.spells.some(x => (findSpell(x.n) || {}).src === 'GR')) || (b.k === 'racas' && S.race.k !== 'humano')
                || [...S.advantages, ...S.disadvantages, ...S.skills].some(t => { const d = findTrait(t.k) || findSkill(t.n); return d && d.plugin && d.plugin.split('|').includes(b.k); })
                || (b.k === 'artes_marciais' && (S.maneuvers || []).length) || (b.k === 'psiquismo' && (S.powers || []).some(p => findPsiPower(p.k))) || (b.k === 'supers' && (S.powers || []).some(p => !findPsiPower(p.k))) || (b.k === 'cyberpunk' && (S.cyber || []).some(c => onlyBook(cyberBooks(findCyber(c.k)), 'cyberpunk', S))) || (b.k === 'viagem_espacial' && bookInUse(S, 'viagem_espacial')) || (b.k === 'ultra_tech' && bookInUse(S, 'ultra_tech')) || (b.k === 'fantasy_folk' && (DB.races.find(r => r.k === S.race.k) || {}).plugin === 'fantasy_folk');
            if (has)
                kept.push(b.n);
            else
                S.plugins[b.k] = false;
        }
    }
    if (!S.plugins.magia)
        S.plugins.grimorio = false;
    return kept;
}
/* ---------- Banner na ficha ---------- */
function renderCampaignBanner() {
    const el = $('campaignBanner');
    if (!el)
        return;
    const P = campaignProfile;
    if (!P) {
        el.hidden = true;
        return;
    }
    const w = campaignWarnings();
    el.hidden = false;
    el.innerHTML = `<div class="cb-inner"><span class="cb-seal" aria-hidden="true">⚜</span>
    <div><b>Campanha: ${esc(P.name || 'sem nome')}</b>${P.gm ? ` <span class="cb-gm">Mestre: ${esc(P.gm)}</span>` : ''} <span class="cb-ver">v${P.version}</span>
      <div class="cb-books">Livros: ${BOOKS.filter(b => b.fixed || P.books[b.k]).map(b => esc(BOOK_SHORT[b.k])).join(', ')}${P.customBooks.length ? ', ' + P.customBooks.map(b => esc(b.name)).join(', ') : ''}. ${P.points} pontos, desvantagens até ${P.disLimit}.</div>
      ${w.length ? `<details class="cb-warn" open><summary>${w.length} item(ns) da ficha fora das regras da campanha</summary><ul>${w.map(x => `<li>${esc(x)}</li>`).join('')}</ul><p class="hint">Nada foi removido: ajuste a ficha ou combine com o Mestre.</p></details>` : ''}</div>
    <div class="cb-act"><button type="button" class="btn" data-cact="viewdoc">📜 Ver regras da campanha</button></div></div>`;
}
/* ---------- Documento de consulta (jogador) ---------- */
function profileDocHtml(P) {
    const names = (list, kind) => list.map(k => kind === 'adv' || kind === 'dis' ? (findTrait(k, kind) || {}).n || k : kind === 'weapon' ? (findWeapon(k) || {}).n || k : k);
    const dc = defaultState().campaign, rv = k => (P.rules && P.rules[k] !== undefined) ? P.rules[k] : dc[k];
    const live = g => !g.plugin || g.plugin === 'racas' ? (g.plugin !== 'racas' || P.books.racas) : P.books[g.plugin];
    const optRules = OPT_RULES.filter(live).flatMap(g => g.items.filter(it => it.k && !it.sel && !it.races && !it.consult && rv(it.k)).map(it => `${it.l} (${g.g})`));
    const selRules = OPT_RULES.filter(live).flatMap(g => g.items.filter(it => it.sel && rv(it.k)).map(it => `${it.l}: ${(it.sel.find(s => s[0] === rv(it.k)) || [, rv(it.k)])[1]}`));
    const sec = (title, tag, body) => body ? `<section class="doc-sec"><h3>${title}${tag ? ` <span class="tag tag-${tag}">${{ oficial: 'Regra oficial', opcional: 'Regra opcional', casa: 'Regra da casa', restricao: 'Restrição da campanha' }[tag]}</span>` : ''}</h3>${body}</section>` : '';
    const para = t => t ? `<p class="doc-text">${esc(t)}</p>` : '';
    const list = (label, arr) => arr.length ? `<p><i>${label}:</i> ${esc(arr.join(', '))}</p>` : '';
    return `<div class="camp-doc">
    <header class="doc-head"><span class="doc-seal" aria-hidden="true">⚜</span><div><h2>${esc(P.name || 'Campanha sem nome')}</h2>
      <p>${[P.gm && 'Mestre: ' + P.gm, P.setting && 'Cenário: ' + P.setting, P.system].filter(Boolean).map(esc).join(' | ')}</p>
      <p class="doc-ver">Versão ${P.version}, atualizada em ${new Date(P.updated).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })}</p></div></header>
    ${para(P.description)}
    ${sec('Livros e suplementos', '', `<ul>${BOOKS.filter(b => b.fixed || P.books[b.k]).map(b => `<li><b>${esc(b.n)}</b>: ${esc(b.d)}</li>`).join('')}${P.customBooks.map(b => `<li><b>${esc(b.name)}</b> <span class="tag tag-casa">referência do Mestre</span>${b.desc ? ': ' + esc(b.desc) : ''}</li>`).join('')}</ul>`)}
    ${sec('Regras oficiais', 'oficial', '<p>Valem as regras do Módulo Básico e dos livros liberados acima, com as fórmulas da ficha.</p>')}
    ${sec('Criação de personagens', 'restricao', `<p>${P.points} pontos iniciais; desvantagens até ${P.disLimit}; até ${P.quirkLimit} peculiaridades; recursos iniciais $${(+P.wealth).toLocaleString('pt-BR')}${P.nhCap ? `; NH máximo ${P.nhCap}` : ''}${P.attrMax ? `; atributos até ${P.attrMax}` : ''}.</p>${para(P.restrictions)}${para(P.creationGuide)}`)}
    ${sec('Vantagens', 'restricao', P.advList.length ? list(P.advMode === 'allow' ? 'Somente estas são permitidas' : 'Proibidas', names(P.advList, 'adv')) : '<p>Todas as vantagens dos livros liberados.</p>')}
    ${sec('Desvantagens', 'restricao', P.disList.length ? list(P.disMode === 'allow' ? 'Somente estas são permitidas' : 'Proibidas', names(P.disList, 'dis')) : '<p>Todas as desvantagens dos livros liberados.</p>')}
    ${sec('Perícias, mágicas e equipamentos', 'restricao', (list('Perícias proibidas', P.skillForbid) + list('Mágicas proibidas', P.spellForbid) + list('Armas proibidas', names(P.weaponForbid, 'weapon')) + para(P.equipmentNotes)) || '<p>Sem restrições além dos livros liberados.</p>')}
    ${sec('Regras opcionais em uso', 'opcional', optRules.length || selRules.length ? `<ul>${optRules.concat(selRules).map(r => `<li>${esc(r)}</li>`).join('')}</ul>` : '<p>Nenhuma regra opcional ligada; vale o padrão dos livros.</p>')}
    ${sec('Regras da casa', 'casa', para(P.houseRules))}
    ${sec('Magia e habilidades especiais', 'casa', para(P.magicNotes))}
    ${sec('Informações para os jogadores', '', para(P.extraInfo))}
    <p class="hint">As fórmulas e regras oficiais do GURPS 3ª edição não mudam: estes itens funcionam como parâmetros e avisos adicionais.</p></div>`;
}
function openProfileDoc() {
    const dlg = $('sheetDialog');
    dlg.innerHTML = `<div class="dlg-head"><h2>Regras da campanha</h2><button type="button" class="x" data-sact="dlgclose" aria-label="Fechar">×</button></div><div class="dlg-panel">${profileDocHtml(campaignProfile)}</div>`;
    if (dlg.showModal)
        dlg.showModal();
    else
        dlg.setAttribute('open', '');
}
/* ---------- Importação (jogador) ---------- */
function validateProfile(d) {
    if (!d || typeof d !== 'object')
        return 'O arquivo não contém um objeto JSON.';
    if (d.app === 'gurps3e-session')
        return 'Este arquivo é de acompanhamento de sessão, não de configuração da campanha.';
    if (d.attrs && d.meta)
        return 'Este arquivo é uma ficha de personagem, não a configuração da campanha.';
    if (d.app !== 'gurps3e-campaign' || !d.id || !d.books)
        return 'Este JSON não é uma configuração de campanha exportada por este criador.';
    return null;
}
async function importProfile(file) {
    try {
        const d = JSON.parse(await readFile(file));
        const err = validateProfile(d);
        if (err) {
            alert(err);
            return;
        }
        const P = Object.assign(newProfile(), d);
        if (campaignProfile) {
            const msg = campaignProfile.id === P.id
                ? `As configurações de “${campaignProfile.name}” (versão ${campaignProfile.version}) serão atualizadas para a versão ${P.version}. A ficha, o inventário e o acompanhamento não serão apagados.`
                : `Já existe a campanha “${campaignProfile.name}”. Substituir pelas configurações de “${P.name}”? A ficha não será apagada.`;
            if (!confirm(msg))
                return;
        }
        campaignProfile = P;
        saveProfile();
        const kept = applyProfile(P);
        renderStatic();
        updateCharacterSheet();
        if (document.body.dataset.view === 'sessao')
            renderSession();
        toast(`Campanha ${P.name || ''} carregada.` + (kept.length ? ` Mantive ${kept.join(', ')} porque a ficha já usa conteúdo deles.` : ''));
    }
    catch (e) {
        alert('O arquivo não é um JSON válido.');
    }
}
function removeProfile() {
    if (!campaignProfile || !confirm(`Desvincular a ficha da campanha “${campaignProfile.name}”? As restrições deixam de valer; nada da ficha é apagado.`))
        return;
    campaignProfile = null;
    saveProfile();
    delete characterState.campaign.profileId;
    renderStatic();
    updateCharacterSheet();
    if (document.body.dataset.view === 'sessao')
        renderSession();
}
/* ---------- Editor do Mestre ---------- */
function masterProfile() { const M = sessionState.master; if (!M.config)
    M.config = newProfile(); return M.config; }
function chipPicker(field, kind, label, items) {
    const P = masterProfile(), list = P[field];
    const nameOf = k => (items.find(i => i.k === k) || {}).n || k;
    return `<div class="picker"><label>${label}</label>
    <div class="pick-add"><input list="dl-${field}" data-pinput="${field}" placeholder="Digite e escolha da lista" aria-label="${label}"><button type="button" class="btn" data-cact="pickadd" data-field="${field}">Adicionar</button></div>
    <datalist id="dl-${field}">${items.map(i => `<option value="${esc(i.n)}">`).join('')}</datalist>
    <div class="chips">${list.map(k => `<span class="chip neg">${esc(nameOf(k))}<button type="button" data-cact="pickdel" data-field="${field}" data-k="${esc(k)}" aria-label="Remover ${esc(nameOf(k))}">×</button></span>`).join('') || '<span class="empty">Nenhum item.</span>'}</div></div>`;
}
const PICK_SOURCES = {
    advList: () => DB.advantages.map(a => ({ k: a.k, n: a.n + ' (' + bookLabel(a) + ')' })),
    disList: () => DB.disadvantages.map(a => ({ k: a.k, n: a.n + ' (' + bookLabel(a) + ')' })),
    skillForbid: () => DB.skills.map(s => ({ k: s.n, n: s.n })),
    spellForbid: () => DB.spells.map(s => ({ k: s.n, n: s.n })),
    weaponForbid: () => DB.melee.concat(DB.ranged).map(w => ({ k: w.k, n: w.n + ' (' + bookLabel(w) + ')' }))
};
function renderProfileEditor() {
    const P = masterProfile(), f = (k, l, type, extra) => `<label class="pf-field"><span>${l}</span>${type === 'area' ? `<textarea data-pf="${k}" rows="3">${esc(P[k] || '')}</textarea>` : `<input type="${type || 'text'}" data-pf="${k}" value="${esc(P[k])}" ${extra || ''}>`}</label>`;
    const rulesHtml = OPT_RULES.map(g => `<div class="pf-rgroup"><h4>${esc(g.g)}</h4>${g.items.filter(it => it.k && !it.races && !it.consult).map(it => it.sel
        ? `<label class="opt-sel">${esc(it.l)}<select data-prule="${it.k}">${it.sel.map(([v, l]) => `<option value="${v}" ${(P.rules[it.k] ?? defaultState().campaign[it.k]) === v ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select></label>`
        : `<label class="opt"><input type="checkbox" data-prule="${it.k}" ${(P.rules[it.k] ?? defaultState().campaign[it.k]) ? 'checked' : ''}><span>${esc(it.l)}</span><small>${esc(it.d)}</small></label>`).join('')}</div>`).join('');
    const allow = Array.isArray(P.races) ? P.races : DB.races.map(r => r.k);
    return `<div class="pf-wrap">
    <div class="pf-bar"><span class="hint">As alterações ficam salvas neste navegador. Versão atual: <b>${P.version}</b>, atualizada em ${new Date(P.updated).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })}.</span>
      <button type="button" class="btn primary" data-cact="export">📤 Exportar Configurações</button>
      <button type="button" class="btn ghost" data-cact="fromsheet">Copiar das Configurações de jogo da ficha aberta</button>
      <button type="button" class="btn ghost" data-cact="newprofile">Nova campanha</button></div>
    <section class="block pf-sec cc-sec"><header><h2>🔒 Campanha completa (só do Mestre)</h2></header>
      <p class="hint">“Exportar Configurações”, acima, é o arquivo dos jogadores: regras, livros, limites e itens. Este aqui leva <b>tudo</b>: NPCs, ligações, sessões, mapas, Biblioteca, fichas e o tabuleiro. <b>Ele tem os seus segredos: não envie aos jogadores.</b> A lixeira, o histórico e os sons que você adicionou ficam só neste navegador.</p>
      <div class="cc-btns"><button type="button" class="btn" data-cc="exportar">📤 Exportar campanha completa</button><button type="button" class="btn ghost" data-cc="importar">📥 Importar campanha completa</button></div>
      <p class="hint">Importar substitui a campanha aberta. Antes de trocar, o site mostra o que há no arquivo.</p></section>
    <section class="block pf-sec"><header><h2>Identificação da campanha</h2></header><div class="pf-grid">
      ${f('name', 'Nome da campanha')}${f('gm', 'Nome do Mestre')}${f('setting', 'Cenário ou ambientação')}${f('system', 'Sistema e edição')}</div>${f('description', 'Descrição da campanha', 'area')}</section>
    <section class="block pf-sec"><header><h2>Livros e Suplementos da Campanha</h2></header>
      <div class="books">${BOOKS.map(b => `<label class="book ${P.books[b.k] || b.fixed ? 'on' : ''}"><input type="checkbox" data-pbook="${b.k}" ${P.books[b.k] || b.fixed ? 'checked' : ''} ${b.fixed || (b.requires && !P.books[b.requires]) ? 'disabled' : ''}>
        <span><b>${esc(b.n)}</b>${b.fixed ? ' <span class="tag tag-oficial">referência principal</span>' : ''}${b.requires && !P.books[b.requires] ? ' <span class="tag">requer o Magia</span>' : ''}<small>${esc(b.d)}</small></span></label>`).join('')}</div>
      <h4>Referências personalizadas</h4><p class="hint">Livros que não estão no sistema entram só como referência para os jogadores; nenhum conteúdo é criado a partir deles.</p>
      <div class="cbooks">${P.customBooks.map((b, i) => `<div class="cbook"><input type="text" data-cbook="${i}" data-f="name" value="${esc(b.name)}" placeholder="Nome do livro" aria-label="Nome do livro"><input type="text" data-cbook="${i}" data-f="desc" value="${esc(b.desc)}" placeholder="Descrição ou uso na campanha" aria-label="Descrição"><button type="button" class="x" data-cact="cbookdel" data-i="${i}" aria-label="Remover referência">×</button></div>`).join('')}</div>
      <button type="button" class="btn ghost" data-cact="cbookadd">Adicionar referência</button>
      ${P.books.racas ? `<h4>Raças permitidas</h4><div class="race-allow">${DB.races.filter(r => r.k !== 'humano' && (!r.plugin || P.books[r.plugin]) && !(r.hideIf && P.books[r.hideIf])).map(r => `<label><input type="checkbox" data-prace="${r.k}" ${allow.includes(r.k) ? 'checked' : ''}>${esc(r.n)}</label>`).join('')}</div>` : ''}</section>
    <section class="block pf-sec"><header><h2>Criação de personagens</h2></header><div class="pf-grid">
      ${f('points', 'Pontuação inicial', 'number', 'step="5"')}${f('disLimit', 'Limite de desvantagens', 'number', 'step="5"')}${f('quirkLimit', 'Máximo de peculiaridades', 'number', 'min="0"')}${f('nhCap', 'NH máximo (0 = sem limite)', 'number', 'min="0"')}${f('attrMax', 'Atributo máximo (0 = sem limite)', 'number', 'min="0"')}${f('wealth', 'Recursos iniciais ($)', 'number', 'step="50"')}</div>
      ${f('restrictions', 'Limites ou restrições de características', 'area')}
      <div class="pf-grid2"><div><label class="pf-field"><span>Vantagens</span><select data-pf="advMode"><option value="forbid" ${P.advMode === 'forbid' ? 'selected' : ''}>Todas, exceto as listadas</option><option value="allow" ${P.advMode === 'allow' ? 'selected' : ''}>Somente as listadas</option></select></label>${chipPicker('advList', 'adv', 'Lista de vantagens', PICK_SOURCES.advList())}</div>
        <div><label class="pf-field"><span>Desvantagens</span><select data-pf="disMode"><option value="forbid" ${P.disMode === 'forbid' ? 'selected' : ''}>Todas, exceto as listadas</option><option value="allow" ${P.disMode === 'allow' ? 'selected' : ''}>Somente as listadas</option></select></label>${chipPicker('disList', 'dis', 'Lista de desvantagens', PICK_SOURCES.disList())}</div>
        <div>${chipPicker('skillForbid', 'skill', 'Perícias restritas', PICK_SOURCES.skillForbid())}</div>
        <div>${P.books.magia ? chipPicker('spellForbid', 'spell', 'Mágicas proibidas', PICK_SOURCES.spellForbid()) : '<p class="hint">Libere o GURPS Magia para restringir mágicas.</p>'}</div></div>
      ${f('creationGuide', 'Orientações para a criação de personagens', 'area')}</section>
    <section class="block pf-sec"><header><h2>Configurações de jogo</h2></header>
      <p class="hint">Regras opcionais dos livros. Os jogadores recebem estas escolhas nas Configurações de jogo da ficha.</p><div class="pf-rules">${rulesHtml}</div>
      ${f('houseRules', 'Regras da casa (House Rules)', 'area')}
      <div class="pf-grid2"><div>${chipPicker('weaponForbid', 'weapon', 'Armas proibidas', PICK_SOURCES.weaponForbid())}${f('equipmentNotes', 'Restrições de equipamentos', 'area')}</div>
        <div>${f('magicNotes', 'Orientações sobre magia e habilidades especiais', 'area')}${f('extraInfo', 'Informações adicionais para os jogadores', 'area')}</div></div></section>
  </div>`;
}
/* O que os jogadores recebem (arquivo exportado ou campanha na nuvem): só as configurações e o arsenal.
   É uma lista do que pode sair: NPCs, mapas, sessões, handouts e qualquer campo novo ficam só com o Mestre. */
const camposDosJogadores = () => [...Object.keys(newProfile()), 'arsenal'];
function profileForPlayers(P) {
    const dc = defaultState().campaign;
    OPT_RULES.forEach(g => g.items.forEach(it => { if (it.k && !it.races && !it.consult && P.rules[it.k] === undefined)
        P.rules[it.k] = dc[it.k]; }));
    const out = JSON.parse(JSON.stringify(Object.fromEntries(camposDosJogadores().filter(k => P[k] !== undefined).map(k => [k, P[k]]))));
    return out;
}
function exportProfile() {
    const P = masterProfile();
    if (!P.name.trim()) {
        toast('Dê um nome à campanha antes de exportar.');
        const el = document.querySelector('[data-pf="name"]');
        if (el)
            el.focus();
        return;
    }
    P.version = (P.version || 0) + (P._exported ? 1 : 0);
    P._exported = true;
    P.updated = new Date().toISOString();
    const out = profileForPlayers(P);
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify(out, null, 2)], { type: 'application/json' }));
    a.download = `campanha-${norm(P.name).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}-v${P.version}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    saveSession();
    rerenderSession();
    toast(`Configurações exportadas (versão ${P.version}). Envie o arquivo aos jogadores.`);
}
/* a campanha que estava aberta sai da frente. Se ela está na nuvem, a cópia de lá fica como está: a ligação é desfeita antes */
async function novaCampanha() {
    const nv = (typeof Nuvem !== 'undefined' && Nuvem) || null, naNuvem = !!(nv && nv.campanhaMestre), antes = masterProfile();
    if (!confirm('Começar uma configuração de campanha nova? A atual será substituída neste navegador' + (naNuvem ? '. A cópia dela na nuvem continua guardada.' : ' (exporte antes se quiser guardá-la).')))
        return;
    if (nv) {
        let ok = false;
        try {
            ok = await nv.antesDeTrocar(false);
        }
        catch (e) { }
        if (masterProfile() !== antes)
            return; // veio outra versão da nuvem enquanto enviava: a pessoa decide de novo
        if (!ok && !confirm('As últimas mudanças desta campanha não chegaram à nuvem e vão se perder. Começar a nova mesmo assim?'))
            return;
    }
    sessionState.master.config = newProfile();
    if (nv)
        nv.trocou(false);
    rerenderSession();
}
/* ---------- Eventos ---------- */
document.addEventListener('click', ev => {
    const b = ev.target.closest('[data-cact]');
    if (!b)
        return;
    const a = b.dataset.cact;
    if (a === 'viewdoc') {
        openProfileDoc();
        return;
    }
    if (a === 'import') {
        pickFiles(false, files => importProfile(files[0]));
        return;
    }
    if (a === 'unlink') {
        removeProfile();
        return;
    }
    const P = masterProfile();
    switch (a) {
        case 'export':
            exportProfile();
            return;
        case 'newprofile':
            novaCampanha();
            return;
        case 'fromsheet': {
            const c = characterState.campaign;
            ['points', 'disLimit', 'quirkLimit', 'nhCap', 'wealth'].forEach(k => P[k] = c[k]);
            OPT_RULES.forEach(g => g.items.forEach(it => { if (it.k && !it.races && !it.consult)
                P.rules[it.k] = c[it.k]; }));
            if (Array.isArray(c.races))
                P.races = c.races.slice();
            BOOKS.forEach(bk => { if (!bk.fixed)
                P.books[bk.k] = !!characterState.plugins[bk.k]; });
            toast('Copiei pontos, limites, regras opcionais e livros da ficha aberta.');
            break;
        }
        case 'pickadd': {
            const field = b.dataset.field, inp = document.querySelector(`[data-pinput="${field}"]`), val = (inp.value || '').trim();
            const it = PICK_SOURCES[field]().find(i => i.n === val || i.k === val);
            if (!it) {
                toast('Escolha um item da lista sugerida.');
                return;
            }
            if (!P[field].includes(it.k))
                P[field].push(it.k);
            break;
        }
        case 'pickdel':
            P[b.dataset.field] = P[b.dataset.field].filter(k => k !== b.dataset.k);
            break;
        case 'cbookadd':
            P.customBooks.push({ name: '', desc: '' });
            break;
        case 'cbookdel':
            P.customBooks.splice(+b.dataset.i, 1);
            break;
        default: return;
    }
    P.updated = new Date().toISOString();
    rerenderSession();
});
document.addEventListener('input', ev => {
    const el = ev.target, d = el.dataset;
    if (d.pf === undefined && d.prule === undefined && d.pbook === undefined && d.cbook === undefined && d.prace === undefined)
        return;
    const P = masterProfile();
    if (d.pf !== undefined)
        P[d.pf] = el.type === 'number' ? (parseFloat(el.value) || 0) : el.value;
    else if (d.prule !== undefined)
        P.rules[d.prule] = el.type === 'checkbox' ? el.checked : el.value;
    else if (d.cbook !== undefined)
        P.customBooks[+d.cbook][d.f] = el.value;
    else if (d.pbook !== undefined) {
        P.books[d.pbook] = el.checked;
        if (d.pbook === 'magia' && !el.checked)
            P.books.grimorio = false;
        P.updated = new Date().toISOString();
        rerenderSession();
        return;
    }
    else if (d.prace !== undefined) {
        const all = Array.isArray(P.races) ? P.races : DB.races.map(r => r.k);
        P.races = el.checked ? [...new Set(all.concat(d.prace))] : all.filter(k => k !== d.prace);
    }
    P.updated = new Date().toISOString();
    saveSession();
});
