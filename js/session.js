"use strict";
/* Estado da sessão, leitura das fichas, consulta rápida, aba Campanha e troca de abas */
/* ==========================================================================
   ACOMPANHAMENTO DE SESSÃO
   Camada independente: lê as fichas (JSON do criador) só para consulta e
   guarda os dados da sessão em outra chave do navegador. A ficha original
   nunca é alterada por aqui.
   ========================================================================== */
const SESSION_KEY = 'gurps3e.session.v1';
function newTrack(name, player) { return { charName: name || '', player: player || '', pv: null, pf: null, entries: [], notes: '', inventory: [], diary: [], updated: Date.now() }; }
function defaultSession() { return { version: 1, mode: 'menu', master: { chars: [], notes: '', log: [] }, player: { source: 'current', sheet: null, track: null, tab: 'recursos' } }; }
let sessionState;
try {
    sessionState = Object.assign(defaultSession(), JSON.parse(localStorage.getItem(SESSION_KEY)) || {});
}
catch (e) {
    sessionState = defaultSession();
}
let sessTimer = null;
function saveSession() { clearTimeout(sessTimer); sessTimer = setTimeout(() => { try {
    localStorage.setItem(SESSION_KEY, JSON.stringify(sessionState));
}
catch (e) {
    toast('O navegador bloqueou o salvamento da sessão. Use Exportar sessão.');
} }, 300); }
/* ---------- Leitura das fichas (somente consulta) ---------- */
function validateSheet(data) {
    if (!data || typeof data !== 'object')
        return 'O arquivo não contém um objeto JSON.';
    if (data.app === 'gurps3e-session')
        return 'Este arquivo é de acompanhamento de sessão, não uma ficha. Use “Importar sessão”.';
    if (!data.attrs || !data.meta)
        return 'Este JSON não é uma ficha exportada pelo criador (faltam atributos ou identificação).';
    for (const k of ['ST', 'DX', 'IQ', 'HT'])
        if (!Number.isFinite(+data.attrs[k]))
            return `A ficha está incompleta: o atributo ${k} não é um número.`;
    return null;
}
// @ts-expect-error A função original é trocada de propósito por uma versão ampliada.
if (typeof validateSheet === 'function') {
    const _vs = validateSheet;
    validateSheet = function (data) { registerCustomWeapons(data); return _vs(data); };
}
function sheetView(sheet) {
    const st = migrate(JSON.parse(JSON.stringify(sheet)));
    const out = CoreEngine.compute(st);
    if (derived)
        CoreEngine.camp = characterState.campaign;
    return { st, out };
}
function sheetName(sheet) { return (sheet && sheet.meta && sheet.meta.nome) || 'Personagem sem nome'; }
function raceName(v) { return v.out.race && v.out.race.def && v.out.race.def.k !== 'humano' ? v.out.race.def.n : (v.st.meta.raca || ''); }
function traitNames(v, kind) {
    const list = (kind === 'adv' ? v.out.effState.advantages : v.out.effState.disadvantages);
    return list.map(t => { const d = findTrait(t.k, kind); let n = d ? d.n : t.n; if (d && d.opts)
        n += ' (' + d.opts[t.opt || 0].l + ')'; if (d && (d.lv || d.am))
        n += ' ' + (t.lv || 1); return n; });
}
function readFile(file) { return new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = () => rej(r.error); r.readAsText(file); }); }
/* ---------- Componentes compartilhados ---------- */
function combatHtml(v) {
    const o = v.out;
    const w = o.weapons.map(x => x.ranged
        ? `<tr><td>${esc(x.def.n)}</td><td>${esc(x.dmg)} ${esc(x.def.t)}</td><td>${x.nh ?? '—'}</td><td>½D ${x.half}, máx ${x.max}</td><td>—</td></tr>`
        : `<tr><td>${esc(x.def.n)}</td><td>${x.modes.map(m => esc(m.dmg + ' ' + m.t)).join('<br>')}</td><td>${x.nh ?? '—'}</td><td>${x.modes.map(m => esc(m.r)).join(', ')}</td><td>${x.parry ?? '—'}</td></tr>`).join('');
    const un = o.unarmed.map(u => `<tr><td>${esc(u.n)}</td><td>${esc(u.dmg)} ${u.t}</td><td>${u.nh}</td><td>C</td><td>${u.n === 'Soco' && o.handParry !== null ? o.handParry : '—'}</td></tr>`).join('');
    return `<div class="def-row"><div><span>Esquiva</span><b>${o.esquiva}</b></div><div><span>Aparar</span><b>${o.bestParry ? o.bestParry.v : '—'}</b></div><div><span>Bloqueio</span><b>${o.block ?? '—'}</b></div><div><span>DP</span><b>${o.dpTotal}</b></div><div><span>RD tronco</span><b>${o.armor.tronco.rdTotal}</b></div></div>
    <div class="scroll"><table><thead><tr><th>Ataque</th><th>Dano</th><th>NH</th><th>Alcance</th><th>Aparar</th></tr></thead><tbody>${w}${un}</tbody></table></div>
    <p class="hint">Dano básico GDP ${Dice.fmt(o.dmg.gdp)}, BAL ${Dice.fmt(o.dmg.bal)}. Carga: ${CoreEngine.ENC[o.enc].n.toLowerCase()} (${fmtKg(o.weight)} kg).</p>`;
}
/* ---------- Consulta rápida (diálogo) ---------- */
function openSheetDialog(sheet, title) {
    const v = sheetView(sheet), o = v.out, st = v.st, m = st.meta;
    const tabs = {
        id: `<dl class="kv"><dt>Personagem</dt><dd>${esc(sheetName(st))}</dd>${m.jogador ? `<dt>Jogador</dt><dd>${esc(m.jogador)}</dd>` : ''}${raceName(v) ? `<dt>Raça</dt><dd>${esc(raceName(v))}</dd>` : ''}${m.idade ? `<dt>Idade</dt><dd>${esc(m.idade)}</dd>` : ''}${m.altura ? `<dt>Altura</dt><dd>${esc(m.altura)}</dd>` : ''}${m.peso ? `<dt>Peso</dt><dd>${esc(m.peso)}</dd>` : ''}${m.aparencia ? `<dt>Aparência</dt><dd>${esc(m.aparencia)}</dd>` : ''}<dt>Pontos</dt><dd>${fmtPts(o.points.spent)} de ${st.campaign.points}</dd></dl>${m.historia ? `<p class="story">${esc(m.historia)}</p>` : ''}`,
        attr: `<div class="mini-attrs">${['ST', 'DX', 'IQ', 'HT'].map(k => `<div><span>${k}</span><b>${o.final[k]}</b></div>`).join('')}</div>
      <dl class="kv"><dt>Pontos de Vida</dt><dd>${o.pv}</dd><dt>Fadiga</dt><dd>${o.pf}</dd><dt>Velocidade Básica</dt><dd>${o.speed.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</dd><dt>Deslocamento</dt><dd>${o.move}</dd><dt>Vontade</dt><dd>${o.vontade}</dd><dt>Visão / Audição / Olfato</dt><dd>${o.visao} / ${o.audicao} / ${o.olfato}</dd><dt>Defesa Passiva</dt><dd>${o.dpTotal}</dd></dl>`,
        comb: combatHtml(v) + `<div class="scroll"><table><thead><tr><th>Local</th><th>Peça</th><th>DP</th><th>RD</th></tr></thead><tbody>${DB.armorLocations.map(L => `<tr><td>${L.n}</td><td>${esc(o.armor[L.k].n)}</td><td>${o.armor[L.k].dp}</td><td>${o.armor[L.k].rdTotal}</td></tr>`).join('')}<tr><td>Escudo</td><td>${esc(o.shield.n)}</td><td>${o.shield.dp}</td><td></td></tr></tbody></table></div>`,
        pericias: `<h4>Perícias</h4><ul class="cols">${o.skills.map(s => `<li>${esc(s.name)} <b>${s.nhText ?? s.nh}</b></li>`).join('') || '<li>—</li>'}</ul>
      ${o.maneuvers && o.maneuvers.length ? `<h4>Manobras</h4><ul class="cols">${(st.maneuvers || []).map((x, i) => `<li>${esc(x.n || 'Manobra')} <b>${o.maneuvers[i].nh ?? '—'}</b></li>`).join('')}</ul>` : ''}
      <h4>Vantagens</h4><p>${esc(traitNames(v, 'adv').join(', ') || '—')}</p><h4>Desvantagens</h4><p>${esc(traitNames(v, 'dis').concat(st.quirks.filter(q => q.trim())).join(', ') || '—')}</p>
      ${o.cyber && o.cyber.list.length ? `<h4>Cyberware</h4><ul class="cols">${o.cyber.list.map(r => `<li>${esc(r.def.n)}</li>`).join('')}</ul>` : ''}
      ${o.powers && o.powers.list.length ? `<h4>${o.powers.list.some(r => r.sup) ? 'Poderes' : 'Poderes psíquicos'}</h4><ul class="cols">${o.powers.list.map(r => `<li>${esc(powerLabel(r))}</li>`).join('')}</ul>` : ''}
      ${o.spells.length ? `<h4>Mágicas</h4><ul class="cols">${o.spells.map(s => `<li>${esc(s.name)} <b>${s.nh}</b></li>`).join('')}</ul>` : ''}`,
        equip: `<div class="scroll"><table><thead><tr><th>Item</th><th>Qtd</th><th>kg</th></tr></thead><tbody>${st.items.map(it => `<tr><td>${esc(it.name || '—')}</td><td>${it.qty}</td><td>${fmtKg(+it.kg || 0)}</td></tr>`).join('') || '<tr><td colspan="3">—</td></tr>'}</tbody></table></div><p class="hint">Recursos ${fmtMoney(o.money)}, gasto ${fmtMoney(o.cost)}.</p>`
    };
    const labels = { id: 'Identificação', attr: 'Atributos e capacidades', comb: 'Combate', pericias: 'Perícias e habilidades', equip: 'Equipamentos' };
    const dlg = $('sheetDialog');
    dlg.innerHTML = `<div class="dlg-head"><h2>${esc(title || sheetName(st))}</h2><button type="button" class="x" data-sact="dlgclose" aria-label="Fechar">×</button></div>
    <div class="dlg-tabs" role="tablist">${Object.keys(tabs).map((k, i) => `<button type="button" role="tab" aria-selected="${i === 0}" data-sact="dlgtab" data-t="${k}">${labels[k]}</button>`).join('')}</div>
    ${Object.entries(tabs).map(([k, h], i) => `<div class="dlg-panel" data-panel="${k}" ${i ? 'hidden' : ''}>${h}</div>`).join('')}
    <p class="hint">Somente consulta: esta janela não altera a ficha.</p>`;
    if (dlg.showModal)
        dlg.showModal();
    else
        dlg.setAttribute('open', '');
}
/* ---------- Aba Campanha: só as configurações do Mestre ---------- */
function renderSession() {
    $('sessionView').innerHTML = `<div class="sess-head"><h2>Configurações da Campanha</h2>
      <span class="hint">Regras, livros e limites da mesa. Exporte o arquivo e envie aos jogadores: eles importam em “Configurações de jogo” na ficha.</span></div>
    <div class="p-panel camp-panel">${renderProfileEditor()}</div>`;
}
/* ---------- Ficha do jogador na Mesa ---------- */
function playerSheet() { const P = sessionState.player; return P.source === 'current' ? characterState : P.sheet; }
/* ---------- Campo do Jogador ----------
   O Jogador nunca usa sessionState.master nem sessionState.mesa: são do Mestre, que pode estar neste mesmo navegador.
   O campo dele fica em sessionState.treino { npcs, mesa, track }. Sem a mesa de um Mestre, é o campo de treino (treino.ts). */
function campoDoJogador() { return typeof papel !== 'undefined' && papel === 'jogador' && document.body.dataset.tv !== '1'; }
function treino() {
    const S = sessionState;
    if (!S.treino || typeof S.treino !== 'object')
        S.treino = {};
    const T = S.treino;
    T.chars = [];
    if (!Array.isArray(T.npcs))
        T.npcs = [];
    return T;
}
/** Treinando: papel de Jogador e fora da mesa ao vivo. */
function emTreino() { return campoDoJogador() && !(typeof MesaViva !== 'undefined' && MesaViva && MesaViva.como === 'jogador'); }
/** Quem está em campo: o do Jogador ou o do Mestre. */
function campo() { return campoDoJogador() ? treino() : sessionState.master; }
/* PV, PF e condições do treino são à parte dos da mesa ao vivo. Trocou de personagem, recomeça cheio (as anotações ficam). */
function trackDeTreino(sh) {
    const T = treino(), nome = sheetName(sh), velho = T.track || sessionState.player.track;
    if (!T.track || T.track.charName !== nome) {
        T.track = newTrack(nome, sh && sh.meta ? sh.meta.jogador : '');
        if (velho)
            T.track.notes = velho.notes || '';
    }
    return T.track;
}
function playerTrack() {
    if (emTreino())
        return trackDeTreino(playerSheet());
    const P = sessionState.player, sh = playerSheet();
    if (!P.track)
        P.track = newTrack(sheetName(sh), sh && sh.meta ? sh.meta.jogador : '');
    return P.track;
}
function rerenderSession() {
    const a = document.activeElement, d = a && a.dataset ? Object.assign({}, a.dataset) : null;
    renderSession();
    saveSession();
    if (!d)
        return;
    try {
        const sel = Object.entries(d).map(([k, v]) => `[data-${k.replace(/[A-Z]/g, m => '-' + m.toLowerCase())}="${CSS.escape(v)}"]`).join('');
        const el = sel && document.querySelector('#sessionView ' + sel);
        if (el)
            el.focus();
    }
    catch (e) { }
}
/* ---------- Eventos: janela de consulta rápida da ficha ---------- */
document.addEventListener('click', ev => {
    const b = ev.target.closest('[data-sact]');
    if (!b)
        return;
    const d = $('sheetDialog');
    if (b.dataset.sact === 'dlgclose') {
        if (d.close)
            d.close();
        else
            d.removeAttribute('open');
    }
    else if (b.dataset.sact === 'dlgtab') {
        d.querySelectorAll('[data-sact="dlgtab"]').forEach(x => x.setAttribute('aria-selected', String(x === b)));
        d.querySelectorAll('.dlg-panel').forEach(p => p.hidden = p.dataset.panel !== b.dataset.t);
    }
});
/* ---------- Arquivos ---------- */
function pickFiles(multi, cb, aceita = 'application/json,.json') {
    const inp = document.createElement('input');
    inp.type = 'file';
    inp.accept = aceita;
    inp.multiple = !!multi;
    inp.onchange = () => { if (inp.files.length)
        cb([...inp.files]); };
    inp.click();
}
async function importMaster(files) {
    const ok = [], bad = [];
    for (const f of files) {
        try {
            const data = JSON.parse(await readFile(f));
            const err = validateSheet(data);
            if (err) {
                bad.push(`${f.name}: ${err}`);
                continue;
            }
            delete data.app;
            sessionState.master.chars.push({ id: uid(), sheet: data, track: newTrack(sheetName(data), data.meta.jogador), addedAt: Date.now() });
            ok.push(sheetName(data));
        }
        catch (e) {
            bad.push(`${f.name}: o arquivo não é um JSON válido.`);
        }
    }
    rerenderSession();
    if (ok.length)
        toast(`Importado(s): ${ok.join(', ')}.`);
    if (bad.length)
        alert('Alguns arquivos não foram importados:\n\n' + bad.join('\n'));
}
async function importPlayer(file) {
    try {
        const data = JSON.parse(await readFile(file));
        const err = validateSheet(data);
        if (err) {
            alert(err);
            return;
        }
        const P = sessionState.player, t = P.track;
        if (t && t.charName && t.charName !== sheetName(data) && !confirm(`O acompanhamento atual é de “${t.charName}”. Usar a ficha de “${sheetName(data)}” mantendo esses dados? (Cancele para não trocar.)`))
            return;
        delete data.app;
        P.source = 'import';
        P.sheet = data;
        if (t)
            t.charName = sheetName(data);
        rerenderSession();
        toast(`Ficha de ${sheetName(data)} carregada para a sessão.`);
    }
    catch (e) {
        alert('O arquivo não é um JSON válido.');
    }
}
function exportSession() {
    const S = sessionState, kind = S.mode === 'jogador' ? 'jogador' : 'mestre';
    const payload = kind === 'jogador'
        ? { app: 'gurps3e-session', version: 1, kind, exported: new Date().toISOString(), character: sheetName(playerSheet()), sheet: S.player.source === 'import' ? S.player.sheet : JSON.parse(JSON.stringify(characterState)), track: playerTrack() }
        : { app: 'gurps3e-session', version: 1, kind, exported: new Date().toISOString(), master: S.master };
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' }));
    const slug = norm(kind === 'jogador' ? payload.character : 'campanha').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'sessao';
    a.download = `sessao-${slug}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    toast('Acompanhamento exportado. A ficha original não foi incluída nem alterada' + (kind === 'jogador' ? ' (vai apenas uma cópia para identificação).' : '.'));
}
async function importSession(file) {
    try {
        const data = JSON.parse(await readFile(file));
        if (!data || data.app !== 'gurps3e-session') {
            alert(data && data.attrs ? 'Este arquivo é uma ficha de personagem. No Modo Mestre use “Importar fichas”; no Modo Jogador, “Importar minha ficha”.' : 'Este arquivo não é um acompanhamento de sessão exportado por este criador.');
            return;
        }
        const S = sessionState;
        if (data.kind === 'jogador') {
            if (!data.track) {
                alert('O arquivo de sessão está incompleto (sem dados de acompanhamento).');
                return;
            }
            const cur = emTreino() ? treino().track : S.player.track;
            if (cur && (cur.entries.length || cur.inventory.length || cur.diary.length) && !confirm(`Substituir o acompanhamento atual pelo de “${data.character || data.track.charName}”?`))
                return;
            if (emTreino())
                treino().track = data.track;
            else
                S.player.track = data.track;
            S.player.sheet = data.sheet || null;
            S.player.source = data.sheet ? 'import' : 'current';
            S.mode = 'jogador';
        }
        else {
            if (!data.master || !Array.isArray(data.master.chars)) {
                alert('O arquivo de sessão do Mestre está incompleto.');
                return;
            }
            if (S.master.chars.length && !confirm('Substituir a campanha atual do Modo Mestre pela do arquivo?'))
                return;
            S.master = Object.assign({ chars: [], notes: '', log: [] }, data.master);
            S.mode = 'mestre';
        }
        rerenderSession();
        toast('Sessão importada. Você pode continuar de onde parou.');
    }
    catch (e) {
        alert('O arquivo não é um JSON válido.');
    }
}
/* ---------- Troca entre Ficha e Sessão ---------- */
function setView(view) {
    document.body.dataset.view = view;
    document.querySelectorAll('[data-view-btn]').forEach(b => b.setAttribute('aria-selected', String(b.dataset.viewBtn === view)));
    if (view === 'sessao')
        renderSession();
    window.scrollTo({ top: 0 });
}
document.querySelectorAll('[data-view-btn]').forEach(b => b.addEventListener('click', () => setView(b.dataset.viewBtn)));
/* Confirmação dentro da página: alguns navegadores e visualizadores bloqueiam confirm()/prompt(),
   e aí o botão parece não fazer nada. 1º clique arma o botão, 2º clique (em até 4 s) confirma. */
function armed(b, label) {
    if (b.dataset.armed === '1') {
        delete b.dataset.armed;
        return true;
    }
    document.querySelectorAll('[data-armed="1"]').forEach(x => { x.dataset.armed = ''; if (x._txt)
        x.innerHTML = x._txt; });
    b._txt = b.innerHTML;
    b.dataset.armed = '1';
    b.innerHTML = label || 'Clique de novo para confirmar';
    clearTimeout(b._tm);
    b._tm = setTimeout(() => { if (b.dataset.armed === '1') {
        b.dataset.armed = '';
        b.innerHTML = b._txt;
    } }, 4000);
    return false;
}
(function () {
    const nc = window.confirm.bind(window), np = window.prompt.bind(window);
    window.confirm = msg => { const t = performance.now(), r = nc(msg); return r || performance.now() - t < 40; };
    window.prompt = (msg, def) => { const t = performance.now(), r = np(msg, def); return r === null && performance.now() - t < 40 ? '__blocked__' : r; };
})();
