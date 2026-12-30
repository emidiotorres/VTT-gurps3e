"use strict";
/* Mesa de jogo: combate, mágicas, bestiário, tabuleiro e visual da mesa */
/* ==========================================================================
   MESA DE JOGO — jogador e mestre em uma tela
   ========================================================================== */
const rT = (label, nh, who) => nh === null || nh === undefined || !Number.isFinite(+nh) ? '' : ` data-roll="test" data-l="${esc(label)}" data-n="${+nh}"${who ? ` data-who="${esc(who)}"` : ''}`;
const rD = (label, e, t, who) => ` data-roll="dmg" data-l="${esc(label)}" data-e="${esc(e)}" data-t="${esc(t || '')}"${who ? ` data-who="${esc(who)}"` : ''}`;
const MESA_CONDS = [['Atordoado', 'neg'], ['Caído', 'neg'], ['Agarrado', 'neg'], ['Sangrando', 'neg'], ['Cego', 'neg'], ['Inconsciente', 'neg'], ['Abençoado', 'pos'], ['Inspirado', 'pos']];
function mesaState() { const D = campoDoJogador() ? treino() : sessionState; return D.mesa = Object.assign({ mode: 'jogador', turn: null, filter: '' }, D.mesa || {}); }
function pvNote(cur, max, ht) {
    if (cur <= -5 * ht)
        return 'Morte automática.';
    if (cur <= -ht)
        return 'Teste de HT para não morrer (de novo a cada −5 PV).';
    if (cur <= 0)
        return 'Teste de HT a cada turno para não desmaiar.';
    if (cur <= 3)
        return 'Deslocamento e Esquiva pela metade.';
    return '';
}
function pfNote(cur) { if (cur <= 1)
    return 'Desfalecido: sem atividade física até descansar.'; if (cur <= 3)
    return 'Deslocamento pela metade.'; return ''; }
function trackerHtml(kind, cur, max, scope, id, note) {
    const pct = max > 0 ? Math.max(0, Math.min(100, cur / max * 100)) : 0;
    const lvl = cur <= 0 ? 'zero' : pct <= 34 ? 'low' : pct <= 67 ? 'mid' : 'ok';
    return `<div class="tracker ${kind} res-${kind}"><span class="lab"><i>${kind === 'pv' ? '♥' : '✺'}</i>${kind === 'pv' ? 'Pontos de Vida' : 'Fadiga'}</span><span></span>
    <span class="val">${cur}<small> / ${max}</small></span>
    <div class="bar"><span class="fill ${lvl}" style="width:${pct}%"></span></div>
    <div class="btns">${[-5, -1, 1, 5].map(n => `<button type="button" data-mact="res" data-k="${kind}" data-n="${n}" data-scope="${scope}" data-id="${id}">${n > 0 ? '+' : '−'}${Math.abs(n)}</button>`).join('')}<button type="button" data-mact="resfull" data-k="${kind}" data-scope="${scope}" data-id="${id}" title="Voltar ao máximo">máx</button></div>
    ${note ? `<div class="note">⚠ ${esc(note)}</div>` : ''}</div>`;
}
function condsHtml(t, scope, id) {
    const on = new Set(t.entries.map(e => e.text));
    const extra = t.entries.filter(e => !MESA_CONDS.some(c => c[0] === e.text));
    return `<div class="m-conds">${MESA_CONDS.map(([c, p]) => `<button type="button" class="${on.has(c) ? 'on' : ''} ${p}" data-mact="cond" data-c="${c}" data-p="${p}" data-scope="${scope}" data-id="${id}" aria-pressed="${on.has(c)}">${c}</button>`).join('')}
    ${extra.map(e => `<button type="button" class="on ${e.pol === 'pos' ? 'pos' : ''}" data-mact="conddel" data-eid="${e.id}" data-scope="${scope}" data-id="${id}" title="Clique para remover">${esc(e.text)} ✕</button>`).join('')}
    <button type="button" data-mact="condadd" data-scope="${scope}" data-id="${id}">+ outra</button></div>`;
}
function defsHtml(o, who, compact) {
    const parryN = o.bestParry ? o.bestParry.n : '';
    return `<div class="m-defs">
    <button type="button" class="m-def rollable"${rT('Esquiva', o.esquiva, who)}><span>Esquiva</span><b>${o.esquiva}</b>${compact ? '' : `<small>${o.enc ? 'carga ' + CoreEngine.ENC[o.enc].n.toLowerCase() : 'sem carga'}</small>`}</button>
    ${o.bestParry ? `<button type="button" class="m-def rollable"${rT('Aparar (' + parryN + ')', o.bestParry.v, who)}><span>Aparar</span><b>${o.bestParry.v}</b>${compact ? '' : `<small>${esc(parryN)}</small>`}</button>` : `<div class="m-def"><span>Aparar</span><b>—</b></div>`}
    ${o.block !== null && o.block !== undefined ? `<button type="button" class="m-def rollable"${rT('Bloqueio', o.block, who)}><span>Bloqueio</span><b>${o.block}</b>${compact ? '' : `<small>${esc(o.shield.n)}</small>`}</button>` : `<div class="m-def"><span>Bloqueio</span><b>—</b></div>`}
    ${compact ? '' : `<div class="m-armor"><span>DP <b>${o.dpTotal}</b></span><span>RD <b>${o.armor.tronco.rdTotal}</b></span></div>`}</div>`;
}
function attacksHtml(o, who, limit) {
    const rows = [];
    o.weapons.forEach(x => {
        if (x.ranged)
            rows.push({ n: x.def.n, sub: `½D ${x.half} · máx ${x.max}`, nh: x.nh, dmg: [{ e: x.dmg, t: x.def.t }] });
        else
            rows.push({ n: x.def.n, sub: x.modes.map(m => m.t + ' alc. ' + m.r).join(' · ') + (x.parry != null ? ` · aparar ${x.parry}` : ''), nh: x.nh, dmg: x.modes.map(m => ({ e: m.dmg, t: m.t })) });
    });
    o.unarmed.forEach(u => rows.push({ n: u.n, sub: 'desarmado', nh: u.nh, dmg: [{ e: u.dmg, t: u.t }] }));
    const list = limit ? rows.slice(0, limit) : rows;
    return `<table class="atk"><tbody>${list.map(r => `<tr><td class="an">${esc(r.n)}<small>${esc(r.sub)}</small></td>
      <td>${r.nh != null ? `<button type="button" class="pill"${rT('Ataque: ' + r.n, r.nh, who)} title="Rolar ataque">NH <b>${r.nh}</b></button>` : '—'}</td>
      <td style="text-align:right">${r.dmg.map(d => `<button type="button" class="pill dmg-p"${rD('Dano: ' + r.n, d.e, d.t, who)} title="Rolar dano">${esc(d.t)} <b>${esc(d.e)}</b></button>`).join('')}</td></tr>`).join('') || '<tr><td class="empty">Sem ataques.</td></tr>'}</tbody></table>`;
}
function heroHtml(sheet, v, extra) {
    const m = sheet.meta || {};
    return `<div class="hero"><div class="portrait">${portraitHtml(sheet, false)}</div>
    <div><h2>${esc(sheetName(sheet))}</h2><p>${[m.jogador && 'Jogador: ' + m.jogador, raceName(v), m.idade && m.idade + ' anos'].filter(Boolean).map(esc).join(' · ')}</p></div>${extra || ''}</div>`;
}
function attrsHtml(o, who) {
    return `<div class="m-attrs">${['ST', 'DX', 'IQ', 'HT'].map(k => `<button type="button" class="m-attr rollable"${rT(k, o.final[k], who)} title="Testar ${k}"><span>${k}</span><b>${o.final[k]}</b></button>`).join('')}</div>`;
}
function renderMesa() {
    const root = $('mesaView');
    if (!root)
        return;
    const M = mesaState();
    const head = `<div class="mesa-head"><h2>${emTreino() ? 'Campo de treino' : 'Mesa de Jogo'}</h2>
    <div class="seg" role="tablist" aria-label="Quem está jogando">
      <button type="button" role="tab" aria-selected="${M.mode === 'jogador'}" data-mact="mode" data-m="jogador">✦ Jogador</button>
      <button type="button" role="tab" aria-selected="${M.mode === 'mestre'}" data-mact="mode" data-m="mestre">⚜ Mestre</button>
      <button type="button" role="tab" aria-selected="${M.mode === 'mapa'}" data-mact="mode" data-m="mapa">⬢ Tabuleiro</button></div>
    <div class="sess-io"><button type="button" class="btn" data-mact="sexport" title="Salva PV, PF, condições e anotações num arquivo">📤 Exportar mesa</button><button type="button" class="btn" data-mact="simport">📥 Importar mesa</button></div></div>`;
    root.innerHTML = head + (M.mode === 'mapa' ? mesaMap() : M.mode === 'mestre' ? mesaMaster() : mesaPlayer());
    const hold = $('mesaDice');
    if (hold)
        hold.appendChild(TRAY);
    const f = root.querySelector('[data-mfilter]');
    if (f && f.value)
        f.dispatchEvent(new Event('input', { bubbles: true }));
}
function mesaPlayer() {
    const P = sessionState.player, sh = playerSheet();
    const dice = `<div class="dice-col"><div class="mcard dice-panel"><h3>Dados <small>3d6 contra o NH</small></h3><div id="mesaDice"></div></div></div>`;
    if (!sh)
        return `<div class="mesa"><div class="mcard m-empty" style="grid-column:span 2"><b>Escolha um personagem</b>Use a ficha aberta no criador ou importe o JSON do seu personagem.<p><button type="button" class="btn primary" data-mact="psrc">Usar a ficha aberta</button> <button type="button" class="btn" data-mact="pimport">📥 Importar ficha</button></p></div>${dice}</div>`;
    const v = sheetView(sh), o = v.out, st = v.st, t = playerTrack();
    if (t.pv === null)
        t.pv = o.pv;
    if (t.pf === null)
        t.pf = o.pf;
    const skills = o.skills.filter(s => !st.skills.some(x => x.id === s.id && x.native));
    const sk = skills.map(s => `<button type="button" class="m-skill rollable"${rT(s.name, s.nh)} data-name="${esc(norm(s.name))}"><span>${esc(s.name)}<small>${esc(s.label || '')}</small></span><b>${s.nhText ?? s.nh}</b></button>`).join('');
    const sp = o.spells.map(s => `<button type="button" class="m-skill rollable" data-mact2="cast" data-sid="${esc(s.id)}" data-name="${esc(norm(s.name))}" title="${esc(s.sp ? `${s.sp.c} · custo ${s.sp.cost.replace(/#/g, '')} · tempo ${s.sp.t} · duração ${s.sp.d}` : '')}"><span>${esc(s.name)}<small>${esc(s.sp ? s.sp.cost.replace(/#/g, '') + ' PF · ' + s.sp.t : '')}</small></span><b>${s.cast ?? s.nh}</b></button>`).join('');
    const adv = traitNames(v, 'adv'), dis = traitNames(v, 'dis'), qk = st.quirks.filter(q => q.trim());
    return `<div class="mesa">
    <div>
      <div class="mcard">${heroHtml(st, v)}${attrsHtml(o)}
        <div class="m-sub"><button type="button" class="rollable"${rT('Vontade', o.vontade)}>Vontade<b>${o.vontade}</b></button><button type="button" class="rollable"${rT('Visão', o.visao)}>Visão<b>${o.visao}</b></button><button type="button" class="rollable"${rT('Audição', o.audicao)}>Audição<b>${o.audicao}</b></button></div>
        <div class="m-facts"><span>Vel. <b>${o.speed.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</b></span><span>Desl. <b>${o.move}</b></span><span>GDP <b>${Dice.fmt(o.dmg.gdp)}</b></span><span>BAL <b>${Dice.fmt(o.dmg.bal)}</b></span><span>Carga <b>${fmtKg(o.weight)} kg</b></span></div>
        <div class="m-facts"><button type="button" class="btn ghost" data-mact="psrc" style="min-height:28px;font-size:12px">Usar a ficha aberta</button><button type="button" class="btn ghost" data-mact="pimport" style="min-height:28px;font-size:12px">Trocar ficha</button><button type="button" class="btn ghost" data-mact2="print1" style="min-height:28px;font-size:12px">🖨 Ficha de 1 página</button></div></div>
      <div class="mcard"><h3>Recursos</h3>${trackerHtml('pv', t.pv, o.pv, 'p', 'me', pvNote(t.pv, o.pv, o.final.HT))}${trackerHtml('pf', t.pf, o.pf, 'p', 'me', pfNote(t.pf))}</div>
      <div class="mcard"><h3>Condições</h3>${condsHtml(t, 'p', 'me')}</div>
      ${evolutionHtml(sh)}
    </div>
    <div>
      <div class="mcard"><h3>Defesas <small>clique para rolar</small></h3>${defsHtml(o)}</div>
      <div class="mcard"><h3>Ataques <small>NH rola o ataque, o dano rola o dano</small></h3>${attacksHtml(o)}</div>
      <div class="mcard"><h3>Perícias <small>${skills.length}</small></h3><input type="search" class="m-filter" data-mfilter="1" placeholder="Filtrar perícias e mágicas…" value="${esc(mesaState().filter)}"><div class="m-list" data-mlist="1">${sk || '<p class="empty">Nenhuma perícia.</p>'}</div>
        ${sp ? `<h3 style="margin-top:14px">Mágicas <small>${o.magery ? 'AM ' + o.magery + ' · ' : ''}clique para lançar e gastar PF</small></h3><div class="m-list" data-mlist="1">${sp}</div>` : ''}</div>
      <div class="mcard"><h3>Traços</h3><div class="m-traits">${adv.length ? `<b>Vantagens:</b> ${esc(adv.join(', '))}<br>` : ''}${dis.length ? `<b>Desvantagens:</b> ${esc(dis.join(', '))}<br>` : ''}${qk.length ? `<b>Peculiaridades:</b> ${esc(qk.join('; '))}` : ''}</div></div>
      <div class="mcard"><h3>Anotações da sessão</h3><textarea class="m-notes" data-mnote="p" data-id="me" placeholder="Pistas, nomes, o que fazer no próximo turno…">${esc(t.notes || '')}</textarea></div>
    </div>
    ${dice}</div>`;
}
function mesaRefresh() { saveSession(); renderMesa(); }
document.addEventListener('click', ev => {
    const b = ev.target.closest('[data-mact]');
    if (!b || !$('mesaView').contains(b))
        return;
    const a = b.dataset.mact, scope = b.dataset.scope, id = b.dataset.id, S = sessionState, M = mesaState();
    const t = scope ? trackFor(scope, id) : null;
    switch (a) {
        case 'mode':
            M.mode = b.dataset.m;
            break;
        case 'res': {
            const k = b.dataset.k;
            t[k] = (t[k] ?? maxFor(scope, id, k)) + (+b.dataset.n);
            t.updated = Date.now();
            break;
        }
        case 'resfull': {
            const k = b.dataset.k;
            t[k] = maxFor(scope, id, k);
            t.updated = Date.now();
            break;
        }
        case 'cond': {
            const c = b.dataset.c, ex = t.entries.find(e => e.text === c);
            if (ex)
                t.entries = t.entries.filter(e => e !== ex);
            else
                t.entries.push({ id: uid(), kind: b.dataset.p === 'pos' ? 'efeito' : 'condicao', pol: b.dataset.p, text: c, note: '' });
            break;
        }
        case 'conddel':
            t.entries = t.entries.filter(e => e.id !== b.dataset.eid);
            break;
        case 'condadd': {
            const inp = b.parentElement.querySelector('input.cond-new');
            if (!inp) {
                b.insertAdjacentHTML('beforebegin', '<input type="text" class="cond-new" placeholder="Ex.: Envenenado, −2 DX">');
                const n = b.parentElement.querySelector('input.cond-new');
                n.focus();
                n.addEventListener('keydown', e => { if (e.key === 'Enter')
                    b.click(); });
                b.textContent = 'Adicionar';
                return;
            }
            const txt = inp.value.trim();
            if (!txt) {
                inp.focus();
                return;
            }
            t.entries.push({ id: uid(), kind: 'condicao', pol: 'neg', text: txt, note: '' });
            break;
        }
        case 'psrc':
            S.player.source = 'current';
            S.player.sheet = null;
            break;
        case 'pimport':
            pickFiles(false, async (files) => { await importPlayer(files[0]); renderMesa(); });
            return;
        case 'mimport':
            pickFiles(true, async (files) => { await importMaster(files); renderMesa(); });
            return;
        case 'madd': {
            const data = JSON.parse(JSON.stringify(characterState));
            campo().chars.push({ id: uid(), sheet: data, track: newTrack(sheetName(data), data.meta.jogador), addedAt: Date.now() });
            toast(`${sheetName(data)} entrou na mesa.`);
            break;
        }
        case 'consult': {
            const c = campo().chars.find(x => x.id === id);
            if (c)
                openSheetDialog(c.sheet);
            return;
        }
        case 'out': {
            const c = campo().chars.find(x => x.id === id);
            if (c.reserva) {
                delete c.reserva;
                c.track.out = false;
                break;
            }
            c.track.out = !c.track.out;
            break;
        }
        case 'mremove': {
            const c = campo().chars.find(x => x.id === id);
            if (!armed(b, 'Confirmar remoção'))
                return;
            campo().chars = campo().chars.filter(x => x.id !== id);
            break;
        }
        case 'turn':
            M.turn = id;
            break;
        // @ts-expect-error initOrder não usa este argumento: chamada mantida igual à do site.
        case 'next': {
            const o = initOrder(campo().chars);
            if (!o.length)
                return;
            const i = o.findIndex(x => x.c.id === M.turn);
            M.turn = o[(i + 1) % o.length].c.id;
            break;
        }
        case 'endturn':
            M.turn = null;
            break;
        case 'sexport':
            S.mode = M.mode;
            exportSession();
            return;
        case 'simport':
            pickFiles(false, async (files) => { await importSession(files[0]); if (S.mode === 'jogador' || S.mode === 'mestre')
                mesaState().mode = S.mode; mesaRefresh(); });
            return;
        default: return;
    }
    mesaRefresh();
});
document.addEventListener('input', ev => {
    const el = ev.target;
    if (!$('mesaView').contains(el))
        return;
    if (el.dataset.mnote === 'master') {
        sessionState.master.notes = el.value;
        saveSession();
    }
    else if (el.dataset.mnote === 'p') {
        playerTrack().notes = el.value;
        saveSession();
    }
    else if (el.dataset.mfilter) {
        const q = norm(el.value.trim());
        mesaState().filter = el.value;
        document.querySelectorAll('#mesaView [data-mlist] .m-skill').forEach(b => { b.hidden = q && !(b.dataset.name || '').includes(q); });
    }
});
/* ---------- Troca de visão (inclui a Mesa) ---------- */
const _setView = setView;
// @ts-expect-error A função original é trocada de propósito por uma versão ampliada.
setView = function (view) {
    if (view === 'mesa') {
        document.body.dataset.view = 'mesa';
        document.querySelectorAll('[data-view-btn]').forEach(b => b.setAttribute('aria-selected', String(b.dataset.viewBtn === 'mesa')));
        renderMesa();
        window.scrollTo({ top: 0 });
        return;
    }
    _setView(view);
};
updatePortrait();
/* ==========================================================================
   Mágicas com PF, bestiário, evolução e ficha de 1 página.
   bestiário, evolução, ficha de 1 página e mapa de batalha.
   Regras: Módulo Básico 3e (págs. 95–110, 127 e 201–203) e Magia (págs. 6–10).
   ========================================================================== */
/* ---------- Combatentes (PCs, inimigos do bestiário e alvo genérico) ---------- */
function mesaNpcs() { const M = campo(); if (!Array.isArray(M.npcs))
    M.npcs = []; return M.npcs; }
function trackFor(scope, id) {
    if (scope === 'n') {
        const n = mesaNpcs().find(x => x.id === id);
        return n ? n.track : null;
    }
    return scope === 'p' ? playerTrack() : (campo().chars.find(c => c.id === id) || {}).track;
}
function maxFor(scope, id, kind) {
    if (scope === 'n') {
        const n = mesaNpcs().find(x => x.id === id);
        return n ? (kind === 'pv' ? n.pvMax : n.pfMax) : 0;
    }
    const sh = scope === 'p' ? playerSheet() : (campo().chars.find(c => c.id === id) || {}).sheet;
    const o = sheetView(sh).out;
    return kind === 'pv' ? o.pv : o.pf;
}
function attacksOf(o) {
    const out = [];
    o.weapons.forEach(x => out.push(x.ranged ? { n: x.def.n, nh: x.nh, ranged: true, modes: [{ e: x.dmg, t: x.def.t }] } : { n: x.def.n, nh: x.nh, modes: x.modes.map(m => ({ e: m.dmg, t: m.t })) }));
    o.unarmed.forEach(u => out.push({ n: u.n, nh: u.nh, unarmed: true, modes: [{ e: u.dmg, t: u.t }] }));
    return out.filter(a => a.nh != null);
}
function cbFromSheet(sheet, scope, id, track) {
    const v = sheetView(sheet), o = v.out, st = v.st;
    if (track.pv === null)
        track.pv = o.pv;
    if (track.pf === null)
        track.pf = o.pf;
    return { key: scope + ':' + id, scope, id, kind: 'pc', name: sheetName(sheet), foto: st.meta.foto, track,
        pvMax: o.pv, pfMax: o.pf, ht: o.final.HT, dx: o.final.DX, speed: o.speed, move: o.move,
        defs: { esquiva: o.esquiva, aparar: o.bestParry ? o.bestParry.v : null, bloqueio: o.block ?? null },
        rd: loc => loc ? (o.armor[loc] ? o.armor[loc].rdTotal : 0) : 0,
        hipo: (st.advantages || []).some(a => a.k === 'hipoalgia'), attacks: attacksOf(o) };
}
/* Espaço ocupado em hexes, lido da nota do bestiário ("Tamanho 2 hex", "Tamanho 4-6 hex", "2 hexágonos").
   Numa faixa vale o menor número; "<1 hex" ocupa 1 hex no tabuleiro. O Mestre pode mudar no tabuleiro. */
const HEX_MAX = 91; // até 5 anéis em volta do hex central (11 hexes de largura)
function hexOf(note) {
    const m = /Tamanho\s+(<\s*1|\d+)/i.exec(note || '') || /(\d+)\s*hex(?:ágono)?s?\b/i.exec(note || '');
    const n = m && /^\d+$/.test(m[1]) ? +m[1] : 1;
    return Math.max(1, Math.min(HEX_MAX, n || 1));
}
function cbFromNpc(n) {
    if (!(n.hex >= 1))
        n.hex = hexOf(n.note);
    return { hex: n.hex, key: 'n:' + n.id, scope: 'n', id: n.id, kind: 'npc', name: n.name, foto: null, track: n.track, pvMax: n.pvMax, pfMax: n.pfMax, ht: n.HT, dx: n.DX,
        speed: n.speed, move: n.move, defs: { esquiva: n.esquiva, aparar: n.aparar ?? null, bloqueio: n.bloqueio ?? null }, rd: () => n.rd || 0, hipo: false,
        attacks: (n.attacks || []).map(a => ({ n: a.n, nh: a.nh, modes: [{ e: a.e, t: a.t }] })), npc: n };
}
function combatants(includePlayer) {
    const S = sessionState, list = [];
    if (includePlayer) {
        const sh = playerSheet();
        if (sh)
            list.push(cbFromSheet(sh, 'p', 'me', playerTrack()));
    }
    else
        campo().chars.filter(c => !c.reserva).forEach(c => { try {
            list.push(cbFromSheet(c.sheet, 'm', c.id, c.track));
        }
        catch (e) { } });
    mesaNpcs().forEach(n => list.push(cbFromNpc(n)));
    return list;
}
function initOrder() {
    return combatants(campoDoJogador()).filter(x => !(x.npc && x.npc.parado)).filter(x => !x.track.out).map(x => ({ c: { id: x.key }, name: x.name, sp: x.speed, dx: x.dx, kind: x.kind }))
        .sort((a, b) => b.sp - a.sp || b.dx - a.dx);
}
/* ---------- Bestiário (animais do MB, pág. 141–145; humanoides são modelos prontos; GURPS Bestiary a partir da v1.16; GURPS Fantasy Bestiary depois) ---------- */
const BESTIARY = [
    { k: 'bandido', name: 'Bandido', src: 'Modelo pronto', book: 'mb', cat: 'Humanoides', hab: [], ST: 11, DX: 11, IQ: 9, HT: 11, speed: 5.5, move: 5, esquiva: 9, aparar: 10, bloqueio: 10, rd: 2,
        attacks: [{ n: 'Gládio (corte)', nh: 13, e: '1D+1', t: 'corte' }, { n: 'Gládio (ponta)', nh: 13, e: '1D-1', t: 'perf' }], note: 'Loriga de couro e escudo pequeno.' },
    { k: 'guarda', name: 'Guarda da cidade', src: 'Modelo pronto', book: 'mb', cat: 'Humanoides', hab: [], ST: 12, DX: 11, IQ: 10, HT: 12, speed: 5.75, move: 5, esquiva: 10, aparar: 11, bloqueio: 12, rd: 4,
        attacks: [{ n: 'Lança (2 mãos)', nh: 13, e: '1D+1', t: 'perf' }, { n: 'Maça pequena', nh: 12, e: '1D+4', t: 'cont' }], note: 'Cota de malha e escudo médio.' },
    { k: 'orc', name: 'Orc guerreiro', src: 'Modelo pronto', book: 'mb', cat: 'Humanoides', hab: [], ST: 13, DX: 11, IQ: 8, HT: 12, speed: 5.75, move: 5, esquiva: 9, aparar: 10, bloqueio: 10, rd: 1,
        attacks: [{ n: 'Machado', nh: 13, e: '2D+1', t: 'corte' }, { n: 'Soco', nh: 11, e: '1D-1', t: 'cont' }], note: 'Laudel e escudo médio. Feroz, odeia elfos.' },
    { k: 'goblin', name: 'Goblin', src: 'Modelo pronto', book: 'mb', cat: 'Humanoides', hab: [], ST: 8, DX: 12, IQ: 9, HT: 10, speed: 5.5, move: 5, esquiva: 6, aparar: 7, bloqueio: null, rd: 1,
        attacks: [{ n: 'Lança', nh: 13, e: '1D-1', t: 'perf' }, { n: 'Funda', nh: 12, e: '1D-2', t: 'cont' }], note: 'Covarde em pequeno número; ataca em bando.' },
    { k: 'lobo', name: 'Lobo', src: 'MB, pág. 145', book: 'mb', cat: 'Animais selvagens', hab: [], ST: 9, DX: 14, IQ: 5, HT: 12, speed: 9, move: 9, esquiva: 8, aparar: null, bloqueio: null, rd: 1,
        attacks: [{ n: 'Mordida', nh: 14, e: '1D-2', t: 'corte' }], note: 'Caça em bando. DP 1, RD 1.' },
    { k: 'urso', name: 'Urso pardo', src: 'MB, pág. 142', book: 'mb', cat: 'Animais selvagens', hab: [], ST: 15, DX: 13, IQ: 5, HT: 14, pv: 16, speed: 7, move: 7, esquiva: 7, aparar: null, bloqueio: null, rd: 1,
        attacks: [{ n: 'Mordida', nh: 13, e: '1D', t: 'corte' }, { n: 'Garras', nh: 13, e: '1D', t: 'cont' }], note: 'DP 1, RD 1. 90–180 kg.' },
    { k: 'javali', name: 'Javali', src: 'MB, pág. 145', book: 'mb', cat: 'Animais selvagens', hab: [], ST: 22, DX: 14, IQ: 6, HT: 15, pv: 22, speed: 8, move: 8, esquiva: 9, aparar: null, bloqueio: null, rd: 2,
        attacks: [{ n: 'Presas', nh: 14, e: '1D+1', t: 'corte' }, { n: 'Atropelar', nh: 14, e: '1D-1', t: 'cont' }], note: 'DP 1, RD 2. Tenta derrubar com encontrão.' },
    { k: 'leao', name: 'Leão', src: 'MB, pág. 144', book: 'mb', cat: 'Animais selvagens', hab: [], ST: 26, DX: 13, IQ: 4, HT: 15, pv: 18, speed: 10, move: 10, esquiva: 7, aparar: null, bloqueio: null, rd: 1,
        attacks: [{ n: 'Mordida e garras', nh: 13, e: '2D-2', t: 'corte' }], note: 'DP 1, RD 1. 2 hexágonos.' },
    /* ----- GURPS Bestiary (3ª ed., 2000). Atributos na média da faixa do livro; DP, alcance, tamanho e peso na nota. ----- */
    { k: 'b_agropelter', name: 'Agropelter', src: 'Bestiary, pág. 58', book: 'bestiary', cat: 'Lendários', hab: ["Floresta"], ST: 7, DX: 14, IQ: 5, HT: 14, pv: 8, speed: 10, move: 10, esquiva: 7, aparar: null, bloqueio: null, rd: 0,
        attacks: [{ n: 'Ataque natural', nh: 14, e: '1D-4', t: 'cont' }], note: 'DP 0, RD 0. Alcance R, C. Tamanho 1 hex. Tem regras especiais no livro.' },
    { k: 'b_alligator', name: 'Aligátor', src: 'Bestiary, pág. 6', book: 'bestiary', cat: 'Animais selvagens', hab: ["Água doce", "Pântano"], ST: 21, DX: 12, IQ: 3, HT: 12, pv: 23, speed: 7, move: 7, esquiva: 6, aparar: null, bloqueio: null, rd: 4,
        attacks: [{ n: 'Ataque natural', nh: 12, e: '1D+1', t: 'corte' }], note: 'DP 3, RD 4. Alcance C. Tamanho 4-6 hex. 318–680 kg. Tem regras especiais no livro.' },
    { k: 'b_allosaurus', name: 'Alossauro', src: 'Bestiary, pág. 46', book: 'bestiary', cat: 'Pré-históricos', hab: ["Floresta", "Planície"], ST: 88, DX: 14, IQ: 3, HT: 14, pv: 45, speed: 11, move: 11, esquiva: 7, aparar: null, bloqueio: null, rd: 2,
        attacks: [{ n: 'Ataque natural', nh: 14, e: '4D', t: 'perf' }], note: 'DP 2, RD 2. Alcance C, 1. Tamanho 12+ hex. Tem regras especiais no livro.' },
    { k: 'b_andrewsarchus', name: 'Andrewsarchus', src: 'Bestiary, pág. 46', book: 'bestiary', cat: 'Pré-históricos', hab: ["Floresta", "Selva", "Planície"], ST: 50, DX: 11, IQ: 3, HT: 13, pv: 54, speed: 7, move: 7, esquiva: 5, aparar: null, bloqueio: null, rd: 2,
        attacks: [{ n: 'Ataque natural', nh: 11, e: '2D+2', t: 'perf' }], note: 'DP 2, RD 2. Alcance C, 1. Tamanho 6+ hex.' },
    { k: 'b_ankylosaurus', name: 'Anquilossauro', src: 'Bestiary, pág. 46', book: 'bestiary', cat: 'Pré-históricos', hab: ["Floresta", "Montanha", "Pântano"], ST: 45, DX: 11, IQ: 3, HT: 15, pv: 42, speed: 6, move: 6, esquiva: 0, aparar: null, bloqueio: null, rd: 6,
        attacks: [{ n: 'Ataque natural', nh: 11, e: '3D', t: 'cont' }], note: 'DP 4, RD 6. Alcance 1, 2. Tamanho 20+ hex.' },
    { k: 'b_ant_giant', name: 'Formiga gigante', src: 'Bestiary, pág. 65', book: 'bestiary', cat: 'Especulativos', hab: ["Floresta", "Selva", "Planície"], ST: 9, DX: 12, IQ: 2, HT: 12, speed: 6, move: 6, esquiva: 6, aparar: null, bloqueio: null, rd: 2,
        attacks: [{ n: 'Ataque natural', nh: 12, e: '1D-2', t: 'cont' }], note: 'DP 2, RD 2. Alcance C. Tamanho 2 hex. Tem regras especiais no livro.' },
    { k: 'b_antelope', name: 'Antílope', src: 'Bestiary, pág. 6', book: 'bestiary', cat: 'Animais selvagens', hab: ["Deserto", "Floresta", "Selva", "Montanha", "Planície", "Pântano"], ST: 18, DX: 15, IQ: 4, HT: 16, speed: 18, move: 18, esquiva: 9, aparar: null, bloqueio: null, rd: 0,
        attacks: [{ n: 'Ataque natural', nh: 15, e: '1D+1', t: 'perf' }], note: 'DP 0, RD 0. Alcance C. Tamanho 2 hex. Tem regras especiais no livro.' },
    { k: 'b_apatosaurus', name: 'Apatossauro', src: 'Bestiary, pág. 47', book: 'bestiary', cat: 'Pré-históricos', hab: ["Floresta", "Planície"], ST: 300, DX: 9, IQ: 3, HT: 17, pv: 100, speed: 5, move: 5, esquiva: 0, aparar: null, bloqueio: null, rd: 3,
        attacks: [{ n: 'Ataque natural', nh: 9, e: '4D', t: 'cont' }], note: 'DP 2, RD 3. Alcance 1-8. Tamanho 30-40+ hex.' },
    { k: 'b_archaeopteryx', name: 'Arqueópterix', src: 'Bestiary, pág. 47', book: 'bestiary', cat: 'Pré-históricos', hab: ["Floresta", "Planície"], ST: 2, DX: 12, IQ: 3, HT: 12, pv: 2, speed: 10, move: 10, esquiva: 6, aparar: null, bloqueio: null, rd: 0,
        attacks: [{ n: 'Ataque natural', nh: 12, e: '1D-5', t: 'corte' }], note: 'DP 0, RD 0. Alcance C. Tamanho <1 hex. Tem regras especiais no livro.' },
    { k: 'b_armadillo', name: 'Tatu', src: 'Bestiary, pág. 6', book: 'bestiary', cat: 'Animais selvagens', hab: ["Deserto", "Floresta", "Planície", "Pântano"], ST: 3, DX: 9, IQ: 3, HT: 14, pv: 4, speed: 8, move: 8, esquiva: 6, aparar: null, bloqueio: null, rd: 1,
        attacks: [{ n: 'Ataque natural', nh: 9, e: '1D-4', t: 'corte' }], note: 'DP 2, RD 1. Alcance C. Tamanho <1 hex.' },
    { k: 'b_aurochs', name: 'Auroque', src: 'Bestiary, pág. 47', book: 'bestiary', cat: 'Pré-históricos', hab: ["Floresta", "Planície"], ST: 54, DX: 9, IQ: 4, HT: 14, speed: 8, move: 8, esquiva: 4, aparar: null, bloqueio: null, rd: 1,
        attacks: [{ n: 'Ataque natural', nh: 9, e: '1D+2', t: 'perf' }], note: 'DP 1, RD 1. Alcance C. Tamanho 3 hex. 454–1134 kg. Tem regras especiais no livro.' },
    { k: 'b_baboon', name: 'Babuíno', src: 'Bestiary, pág. 7', book: 'bestiary', cat: 'Animais selvagens', hab: ["Floresta", "Selva", "Planície"], ST: 10, DX: 14, IQ: 6, HT: 16, pv: 9, speed: 12, move: 12, esquiva: 7, aparar: null, bloqueio: null, rd: 0,
        attacks: [{ n: 'Ataque natural', nh: 14, e: '1D-2', t: 'corte' }], note: 'DP 0, RD 0. Alcance C. Tamanho 1 hex.' },
    { k: 'b_badger', name: 'Texugo', src: 'Bestiary, pág. 7', book: 'bestiary', cat: 'Animais selvagens', hab: ["Deserto", "Floresta", "Montanha", "Planície"], ST: 6, DX: 13, IQ: 4, HT: 16, pv: 9, speed: 6, move: 6, esquiva: 6, aparar: null, bloqueio: null, rd: 1,
        attacks: [{ n: 'Ataque natural', nh: 13, e: '1D-3', t: 'corte' }], note: 'DP 1, RD 1. Alcance C. Tamanho <1 hex.' },
    { k: 'b_bandicoot', name: 'Bandicoot', src: 'Bestiary, pág. 7', book: 'bestiary', cat: 'Animais selvagens', hab: ["Deserto", "Floresta"], ST: 4, DX: 16, IQ: 3, HT: 14, pv: 4, speed: 15, move: 15, esquiva: 7, aparar: null, bloqueio: null, rd: 0,
        attacks: [{ n: 'Ataque natural', nh: 16, e: '1D-4', t: 'corte' }], note: 'DP 0, RD 0. Alcance C. Tamanho <1 hex.' },
    { k: 'b_barracuda_great', name: 'Barracuda-grande', src: 'Bestiary, pág. 8', book: 'bestiary', cat: 'Animais selvagens', hab: ["Mar"], ST: 18, DX: 15, IQ: 3, HT: 12, pv: 18, speed: 12, move: 12, esquiva: 7, aparar: null, bloqueio: null, rd: 1,
        attacks: [{ n: 'Ataque natural', nh: 15, e: '1D', t: 'corte' }], note: 'DP 1, RD 1. Alcance C. Tamanho 3 hex.' },
    { k: 'b_bat', name: 'Morcego', src: 'Bestiary, pág. 8', book: 'bestiary', cat: 'Animais selvagens', hab: ["Floresta", "Selva", "Pântano", "Subterrâneo"], ST: 2, DX: 13, IQ: 4, HT: 13, pv: 2, speed: 12, move: 12, esquiva: 6, aparar: null, bloqueio: null, rd: 0,
        attacks: [{ n: 'Ataque natural', nh: 13, e: '1D-5', t: 'corte' }], note: 'DP 0, RD 0. Alcance C. Tamanho <1 hex.' },
    { k: 'b_bear_black', name: 'Urso-negro', src: 'Bestiary, pág. 8', book: 'bestiary', cat: 'Animais selvagens', hab: ["Floresta"], ST: 16, DX: 13, IQ: 5, HT: 14, pv: 16, speed: 7, move: 7, esquiva: 6, aparar: null, bloqueio: null, rd: 2,
        attacks: [{ n: 'Ataque natural', nh: 13, e: '1D', t: 'cont' }], note: 'DP 1, RD 2. Alcance C. Tamanho 2 hex. Tem regras especiais no livro.' },
    { k: 'b_bear_brown', name: 'Urso-pardo', src: 'Bestiary, pág. 8', book: 'bestiary', cat: 'Animais selvagens', hab: ["Floresta", "Pântano"], ST: 17, DX: 13, IQ: 5, HT: 14, pv: 18, speed: 7, move: 7, esquiva: 6, aparar: null, bloqueio: null, rd: 2,
        attacks: [{ n: 'Ataque natural', nh: 13, e: '1D', t: 'cont' }], note: 'DP 1, RD 2. Alcance C. Tamanho 2 hex. Tem regras especiais no livro.' },
    { k: 'b_bear_grizzly', name: 'Urso-cinzento (grizzly)', src: 'Bestiary, pág. 8', book: 'bestiary', cat: 'Animais selvagens', hab: ["Floresta"], ST: 25, DX: 13, IQ: 5, HT: 14, pv: 20, speed: 8, move: 8, esquiva: 6, aparar: null, bloqueio: null, rd: 2,
        attacks: [{ n: 'Ataque natural', nh: 13, e: '1D+2', t: 'cont' }], note: 'DP 1, RD 2. Alcance C, 1. Tamanho 2 hex. Tem regras especiais no livro.' },
    { k: 'b_bear_kodiak', name: 'Urso-de-kodiak', src: 'Bestiary, pág. 8', book: 'bestiary', cat: 'Animais selvagens', hab: ["Floresta", "Montanha"], ST: 30, DX: 13, IQ: 5, HT: 15, pv: 22, speed: 7, move: 7, esquiva: 6, aparar: null, bloqueio: null, rd: 2,
        attacks: [{ n: 'Ataque natural', nh: 13, e: '2D-2', t: 'cont' }], note: 'DP 1, RD 2. Alcance C, 1. Tamanho 3 hex. 363–680 kg. Tem regras especiais no livro.' },
    { k: 'b_bear_sun', name: 'Urso-malaio', src: 'Bestiary, pág. 8', book: 'bestiary', cat: 'Animais selvagens', hab: ["Floresta", "Montanha"], ST: 14, DX: 13, IQ: 5, HT: 12, speed: 7, move: 7, esquiva: 6, aparar: null, bloqueio: null, rd: 2,
        attacks: [{ n: 'Ataque natural', nh: 13, e: '1D-1', t: 'cont' }], note: 'DP 1, RD 2. Alcance C, 1. Tamanho 2 hex. 181–454 kg. Tem regras especiais no livro.' },
    { k: 'b_beaver', name: 'Castor', src: 'Bestiary, pág. 9', book: 'bestiary', cat: 'Animais selvagens', hab: ["Floresta", "Água doce"], ST: 2, DX: 12, IQ: 4, HT: 12, pv: 4, speed: 6, move: 6, esquiva: 7, aparar: null, bloqueio: null, rd: 1,
        attacks: [{ n: 'Ataque natural', nh: 12, e: '1D-2', t: 'cont' }], note: 'DP 1, RD 1. Alcance C. Tamanho <1 hex.' },
    { k: 'b_bison', name: 'Bisão', src: 'Bestiary, pág. 9', book: 'bestiary', cat: 'Animais selvagens', hab: ["Planície"], ST: 59, DX: 10, IQ: 4, HT: 15, pv: 22, speed: 13, move: 13, esquiva: 6, aparar: null, bloqueio: null, rd: 2,
        attacks: [{ n: 'Ataque natural', nh: 10, e: '1D', t: 'perf' }], note: 'DP 1, RD 2. Alcance C. Tamanho 3-4 hex. 0–1 kg. Tem regras especiais no livro.' },
    { k: 'b_brontothere', name: 'Brontotério', src: 'Bestiary, pág. 48', book: 'bestiary', cat: 'Pré-históricos', hab: ["Planície"], ST: 250, DX: 10, IQ: 3, HT: 17, pv: 62, speed: 9, move: 9, esquiva: 5, aparar: null, bloqueio: null, rd: 3,
        attacks: [{ n: 'Ataque natural', nh: 10, e: '3D', t: 'cont' }], note: 'DP 2, RD 3. Alcance C. Tamanho 15 hex. Tem regras especiais no livro.' },
    { k: 'b_camel', name: 'Camelo', src: 'Bestiary, pág. 38', book: 'bestiary', cat: 'Domésticos', hab: ["Doméstico", "Deserto", "Planície"], ST: 50, DX: 9, IQ: 4, HT: 14, speed: 6, move: 6, esquiva: 4, aparar: null, bloqueio: null, rd: 1,
        attacks: [{ n: 'Ataque natural', nh: 9, e: '1D+1', t: 'cont' }], note: 'DP 1, RD 1. Alcance C. Tamanho 3 hex. Tem regras especiais no livro.' },
    { k: 'b_cape_hunting_dog', name: 'Mabeco', src: 'Bestiary, pág. 10', book: 'bestiary', cat: 'Animais selvagens', hab: ["Montanha", "Planície"], ST: 5, DX: 13, IQ: 5, HT: 11, speed: 10, move: 10, esquiva: 6, aparar: null, bloqueio: null, rd: 1,
        attacks: [{ n: 'Ataque natural', nh: 13, e: '1D-3', t: 'corte' }], note: 'DP 1, RD 1. Alcance C. Tamanho 1 hex.' },
    { k: 'b_caribou', name: 'Caribu', src: 'Bestiary, pág. 10', book: 'bestiary', cat: 'Animais selvagens', hab: ["Ártico", "Planície"], ST: 22, DX: 15, IQ: 4, HT: 14, speed: 12, move: 12, esquiva: 7, aparar: null, bloqueio: null, rd: 2,
        attacks: [{ n: 'Ataque natural', nh: 15, e: '1D+1', t: 'perf' }], note: 'DP 1, RD 2. Alcance C. Tamanho 3 hex. 227–318 kg. Tem regras especiais no livro.' },
    { k: 'b_cat', name: 'Gato', src: 'Bestiary, pág. 39', book: 'bestiary', cat: 'Domésticos', hab: ["Doméstico"], ST: 3, DX: 14, IQ: 5, HT: 13, pv: 2, speed: 15, move: 15, esquiva: 7, aparar: null, bloqueio: null, rd: 0,
        attacks: [{ n: 'Ataque natural', nh: 14, e: '1D-4', t: 'corte' }], note: 'DP 0, RD 0. Alcance C. Tamanho <1 hex.' },
    { k: 'b_cattle', name: 'Gado bovino', src: 'Bestiary, pág. 39', book: 'bestiary', cat: 'Domésticos', hab: ["Doméstico"], ST: 60, DX: 8, IQ: 4, HT: 16, speed: 8, move: 8, esquiva: 4, aparar: null, bloqueio: null, rd: 0,
        attacks: [{ n: 'Ataque natural', nh: 8, e: '1D+1', t: 'perf' }], note: 'DP 0, RD 0. Alcance C. Tamanho 3 hex. Tem regras especiais no livro.' },
    { k: 'b_cave_bear', name: 'Urso-das-cavernas', src: 'Bestiary, pág. 48', book: 'bestiary', cat: 'Pré-históricos', hab: ["Montanha", "Planície"], ST: 30, DX: 12, IQ: 5, HT: 14, pv: 27, speed: 7, move: 7, esquiva: 6, aparar: null, bloqueio: null, rd: 2,
        attacks: [{ n: 'Ataque natural', nh: 12, e: '2D-2', t: 'cont' }], note: 'DP 1, RD 2. Alcance C, 1. Tamanho 3 hex. Tem regras especiais no livro.' },
    { k: 'b_cave_lion', name: 'Leão-das-cavernas', src: 'Bestiary, pág. 48', book: 'bestiary', cat: 'Pré-históricos', hab: ["Montanha", "Planície"], ST: 38, DX: 12, IQ: 4, HT: 15, pv: 27, speed: 9, move: 9, esquiva: 6, aparar: null, bloqueio: null, rd: 2,
        attacks: [{ n: 'Ataque natural', nh: 12, e: '2D', t: 'corte' }], note: 'DP 2, RD 2. Alcance C. Tamanho 2-4 hex. 227–318 kg.' },
    { k: 'b_centipede_giant', name: 'Centopeia gigante', src: 'Bestiary, pág. 66', book: 'bestiary', cat: 'Especulativos', hab: ["Floresta", "Selva", "Pântano", "Subterrâneo"], ST: 45, DX: 14, IQ: 2, HT: 15, pv: 30, speed: 6, move: 6, esquiva: 5, aparar: null, bloqueio: null, rd: 2,
        attacks: [{ n: 'Especial (ver livro)', nh: 14, e: '—', t: '' }], note: 'DP 1, RD 2. Alcance C. Tamanho 5-8 hex. Ataque especial: veja o livro.' },
    { k: 'b_ceratosaurus', name: 'Ceratossauro', src: 'Bestiary, pág. 48', book: 'bestiary', cat: 'Pré-históricos', hab: ["Floresta", "Planície"], ST: 58, DX: 14, IQ: 3, HT: 13, pv: 36, speed: 10, move: 10, esquiva: 7, aparar: null, bloqueio: null, rd: 2,
        attacks: [{ n: 'Ataque natural', nh: 14, e: '3D-1', t: 'perf' }], note: 'DP 2, RD 2. Alcance C, 1. Tamanho 9+ hex. Tem regras especiais no livro.' },
    { k: 'b_cheetah', name: 'Guepardo', src: 'Bestiary, pág. 10', book: 'bestiary', cat: 'Animais selvagens', hab: ["Deserto", "Planície"], ST: 18, DX: 14, IQ: 4, HT: 14, speed: 30, move: 30, esquiva: 10, aparar: null, bloqueio: null, rd: 0,
        attacks: [{ n: 'Ataque natural', nh: 14, e: '1D', t: 'corte' }], note: 'DP 0, RD 0. Alcance C. Tamanho 2 hex. 50–73 kg.' },
    { k: 'b_chicken', name: 'Galinha', src: 'Bestiary, pág. 40', book: 'bestiary', cat: 'Domésticos', hab: ["Doméstico"], ST: 2, DX: 13, IQ: 4, HT: 12, pv: 2, speed: 7, move: 7, esquiva: 6, aparar: null, bloqueio: null, rd: 0,
        attacks: [{ n: 'Ataque natural', nh: 13, e: '1D-5', t: 'perf' }], note: 'DP 0, RD 0. Alcance C. Tamanho <1 hex. Tem regras especiais no livro.' },
    { k: 'b_chimpanzee', name: 'Chimpanzé', src: 'Bestiary, pág. 10', book: 'bestiary', cat: 'Animais selvagens', hab: ["Selva"], ST: 16, DX: 14, IQ: 6, HT: 13, speed: 7, move: 7, esquiva: 7, aparar: null, bloqueio: null, rd: 0,
        attacks: [{ n: 'Ataque natural', nh: 14, e: '1D-1', t: 'corte' }], note: 'DP 0, RD 0. Alcance C. Tamanho 1 hex.' },
    { k: 'b_coyote', name: 'Coiote', src: 'Bestiary, pág. 11', book: 'bestiary', cat: 'Animais selvagens', hab: ["Deserto", "Floresta", "Montanha", "Planície", "Pântano"], ST: 5, DX: 14, IQ: 6, HT: 14, pv: 9, speed: 9, move: 9, esquiva: 7, aparar: null, bloqueio: null, rd: 1,
        attacks: [{ n: 'Ataque natural', nh: 14, e: '1D-3', t: 'corte' }], note: 'DP 1, RD 1. Alcance C. Tamanho 1 hex.' },
    { k: 'b_crocodile', name: 'Crocodilo', src: 'Bestiary, pág. 11', book: 'bestiary', cat: 'Animais selvagens', hab: ["Água doce", "Pântano", "Mar"], ST: 24, DX: 14, IQ: 3, HT: 13, pv: 27, speed: 8, move: 8, esquiva: 7, aparar: null, bloqueio: null, rd: 4,
        attacks: [{ n: 'Ataque natural', nh: 14, e: '1D+2', t: 'corte' }], note: 'DP 3, RD 4. Alcance C. Tamanho 5-7 hex. 408–907 kg. Tem regras especiais no livro.' },
    { k: 'b_crocodile_giant', name: 'Crocodilo gigante', src: 'Bestiary, pág. 48', book: 'bestiary', cat: 'Pré-históricos', hab: ["Água doce"], ST: 53, DX: 13, IQ: 3, HT: 14, pv: 45, speed: 8, move: 8, esquiva: 6, aparar: null, bloqueio: null, rd: 4,
        attacks: [{ n: 'Ataque natural', nh: 13, e: '3D+2', t: 'corte' }], note: 'DP 3, RD 4. Alcance C, 1. Tamanho 14-17 hex. Tem regras especiais no livro.' },
    { k: 'b_deer', name: 'Cervo', src: 'Bestiary, pág. 11', book: 'bestiary', cat: 'Animais selvagens', hab: ["Floresta"], ST: 10, DX: 15, IQ: 4, HT: 13, pv: 7, speed: 9, move: 9, esquiva: 7, aparar: null, bloqueio: null, rd: 0,
        attacks: [{ n: 'Ataque natural', nh: 15, e: '1D', t: 'perf' }], note: 'DP 0, RD 0. Alcance C. Tamanho 2 hex. Tem regras especiais no livro.' },
    { k: 'b_deinonychus', name: 'Deinonico', src: 'Bestiary, pág. 49', book: 'bestiary', cat: 'Pré-históricos', hab: ["Floresta", "Planície"], ST: 16, DX: 16, IQ: 4, HT: 13, speed: 13, move: 13, esquiva: 8, aparar: null, bloqueio: null, rd: 1,
        attacks: [{ n: 'Ataque natural', nh: 16, e: '1D+2', t: 'perf' }], note: 'DP 1, RD 1. Alcance C, 1, 2. Tamanho 2-3 hex. Tem regras especiais no livro.' },
    { k: 'b_dhole', name: 'Cão-selvagem-asiático (dhole)', src: 'Bestiary, pág. 66', book: 'bestiary', cat: 'Especulativos', hab: ["Selva", "Planície"], ST: 5, DX: 13, IQ: 5, HT: 15, pv: 8, speed: 8, move: 8, esquiva: 6, aparar: null, bloqueio: null, rd: 1,
        attacks: [{ n: 'Ataque natural', nh: 13, e: '1D-3', t: 'corte' }], note: 'DP 1, RD 1. Alcance C. Tamanho 1 hex.' },
    { k: 'b_diatryma', name: 'Diatryma', src: 'Bestiary, pág. 49', book: 'bestiary', cat: 'Pré-históricos', hab: ["Planície"], ST: 34, DX: 14, IQ: 3, HT: 16, pv: 27, speed: 14, move: 14, esquiva: 7, aparar: null, bloqueio: null, rd: 1,
        attacks: [{ n: 'Ataque natural', nh: 14, e: '2D+1', t: 'perf' }], note: 'DP 1, RD 1. Alcance C, 1. Tamanho 1 hex. 227–318 kg. Tem regras especiais no livro.' },
    { k: 'b_didi', name: 'Didi', src: 'Bestiary, pág. 58', book: 'bestiary', cat: 'Lendários', hab: ["Selva"], ST: 18, DX: 14, IQ: 6, HT: 13, pv: 16, speed: 8, move: 8, esquiva: 7, aparar: null, bloqueio: null, rd: 1,
        attacks: [{ n: 'Ataque natural', nh: 14, e: '1D', t: 'corte' }], note: 'DP 1, RD 1. Alcance C, 1. Tamanho 1 hex. Tem regras especiais no livro.' },
    { k: 'b_dilophosaurus', name: 'Dilofossauro', src: 'Bestiary, pág. 49', book: 'bestiary', cat: 'Pré-históricos', hab: ["Floresta"], ST: 58, DX: 14, IQ: 3, HT: 14, pv: 45, speed: 12, move: 12, esquiva: 7, aparar: null, bloqueio: null, rd: 2,
        attacks: [{ n: 'Ataque natural', nh: 14, e: '2D+2', t: 'perf' }], note: 'DP 2, RD 2. Alcance C, 1. Tamanho 9+ hex. Tem regras especiais no livro.' },
    { k: 'b_dimetrodon', name: 'Dimetrodonte', src: 'Bestiary, pág. 49', book: 'bestiary', cat: 'Pré-históricos', hab: ["Deserto", "Pântano"], ST: 18, DX: 10, IQ: 3, HT: 16, pv: 18, speed: 7, move: 7, esquiva: 5, aparar: null, bloqueio: null, rd: 2,
        attacks: [{ n: 'Ataque natural', nh: 10, e: '1D+1', t: 'corte' }], note: 'DP 1, RD 2. Alcance C. Tamanho 4 hex.' },
    { k: 'b_dingo', name: 'Dingo', src: 'Bestiary, pág. 11', book: 'bestiary', cat: 'Animais selvagens', hab: ["Planície"], ST: 8, DX: 13, IQ: 5, HT: 11, speed: 10, move: 10, esquiva: 6, aparar: null, bloqueio: null, rd: 1,
        attacks: [{ n: 'Ataque natural', nh: 13, e: '1D-3', t: 'corte' }], note: 'DP 1, RD 1. Alcance C. Tamanho 1 hex.' },
    { k: 'b_dinohyus', name: 'Dinohyus', src: 'Bestiary, pág. 50', book: 'bestiary', cat: 'Pré-históricos', hab: ["Floresta", "Planície"], ST: 45, DX: 12, IQ: 3, HT: 15, pv: 50, speed: 8, move: 8, esquiva: 6, aparar: null, bloqueio: null, rd: 3,
        attacks: [{ n: 'Ataque natural', nh: 12, e: '2D+1', t: 'corte' }], note: 'DP 2, RD 3. Alcance C. Tamanho 4 hex. Tem regras especiais no livro.' },
    { k: 'b_dire_wolf', name: 'Lobo-terrível', src: 'Bestiary, pág. 50', book: 'bestiary', cat: 'Pré-históricos', hab: ["Ártico", "Floresta", "Montanha", "Planície"], ST: 14, DX: 12, IQ: 4, HT: 15, speed: 7, move: 7, esquiva: 6, aparar: null, bloqueio: null, rd: 1,
        attacks: [{ n: 'Ataque natural', nh: 12, e: '1D', t: 'corte' }], note: 'DP 1, RD 1. Alcance C. Tamanho 1 hex.' },
    { k: 'b_dodo', name: 'Dodô', src: 'Bestiary, pág. 12', book: 'bestiary', cat: 'Animais selvagens', hab: ["Planície"], ST: 6, DX: 12, IQ: 3, HT: 14, pv: 7, speed: 6, move: 6, esquiva: 5, aparar: null, bloqueio: null, rd: 0,
        attacks: [{ n: 'Especial (ver livro)', nh: 12, e: '—', t: '' }], note: 'DP 0, RD 0. Alcance C. Tamanho <1 hex. Ataque especial: veja o livro.' },
    { k: 'b_doedicurus', name: 'Doedicurus (gliptodonte)', src: 'Bestiary, pág. 50', book: 'bestiary', cat: 'Pré-históricos', hab: ["Floresta"], ST: 30, DX: 9, IQ: 3, HT: 17, pv: 28, speed: 3, move: 3, esquiva: 4, aparar: null, bloqueio: null, rd: 7,
        attacks: [{ n: 'Ataque natural', nh: 9, e: '2D-2', t: 'perf' }], note: 'DP 4, RD 7. Alcance 1. Tamanho 11 hex.' },
    { k: 'b_dog', name: 'Cão', src: 'Bestiary, pág. 39', book: 'bestiary', cat: 'Domésticos', hab: ["Doméstico"], ST: 6, DX: 12, IQ: 5, HT: 14, pv: 8, speed: 8, move: 8, esquiva: 6, aparar: null, bloqueio: null, rd: 0,
        attacks: [{ n: 'Especial (ver livro)', nh: 12, e: '—', t: '' }], note: 'DP 0, RD 0. Alcance C. Tamanho <1 a 2 hex. 2–68 kg. Ataque especial: veja o livro.' },
    { k: 'b_dolphin', name: 'Golfinho', src: 'Bestiary, pág. 12', book: 'bestiary', cat: 'Animais selvagens', hab: ["Água doce", "Mar"], ST: 18, DX: 12, IQ: 8, HT: 13, speed: 12, move: 12, esquiva: 7, aparar: null, bloqueio: null, rd: 0,
        attacks: [{ n: 'Ataque natural', nh: 12, e: '1D', t: 'cont' }], note: 'DP 0, RD 0. Alcance C. Tamanho 2-3 hex. 45–136 kg. Tem regras especiais no livro.' },
    { k: 'b_donkey', name: 'Burro', src: 'Bestiary, pág. 39', book: 'bestiary', cat: 'Domésticos', hab: ["Doméstico", "Planície"], ST: 25, DX: 10, IQ: 4, HT: 12, speed: 10, move: 10, esquiva: 6, aparar: null, bloqueio: null, rd: 1,
        attacks: [{ n: 'Ataque natural', nh: 10, e: '1D-1', t: 'cont' }], note: 'DP 1, RD 1. Alcance C, 1. Tamanho 2 hex. Tem regras especiais no livro.' },
    { k: 'b_dragonfly_giant_adult', name: 'Libélula gigante (adulta)', src: 'Bestiary, pág. 66', book: 'bestiary', cat: 'Especulativos', hab: ["Pântano"], ST: 18, DX: 15, IQ: 2, HT: 13, speed: 20, move: 20, esquiva: 10, aparar: null, bloqueio: null, rd: 2,
        attacks: [{ n: 'Ataque natural', nh: 15, e: '1D', t: 'corte' }], note: 'DP 1, RD 2. Alcance C. Tamanho 2 hex.' },
    { k: 'b_dragonfly_giant_larva', name: 'Libélula gigante (larva)', src: 'Bestiary, pág. 66', book: 'bestiary', cat: 'Especulativos', hab: ["Pântano"], ST: 14, DX: 16, IQ: 2, HT: 12, speed: 6, move: 6, esquiva: 8, aparar: null, bloqueio: null, rd: 2,
        attacks: [{ n: 'Ataque natural', nh: 16, e: '1D', t: 'perf' }], note: 'DP 1, RD 2. Alcance C, 1. Tamanho 2 hex.' },
    { k: 'b_duck', name: 'Pato', src: 'Bestiary, pág. 40', book: 'bestiary', cat: 'Domésticos', hab: ["Doméstico", "Água doce"], ST: 2, DX: 14, IQ: 4, HT: 14, pv: 2, speed: 11, move: 11, esquiva: 7, aparar: null, bloqueio: null, rd: 0,
        attacks: [{ n: 'Ataque natural', nh: 14, e: '1D-5', t: 'cont' }], note: 'DP 0, RD 0. Alcance C. Tamanho <1 hex. Tem regras especiais no livro.' },
    { k: 'b_eagle', name: 'Águia', src: 'Bestiary, pág. 12', book: 'bestiary', cat: 'Animais selvagens', hab: ["Floresta"], ST: 4, DX: 12, IQ: 4, HT: 13, pv: 4, speed: 12, move: 12, esquiva: 9, aparar: null, bloqueio: null, rd: 0,
        attacks: [{ n: 'Ataque natural', nh: 12, e: '1D', t: 'corte' }], note: 'DP 0, RD 0. Alcance C. Tamanho <1 hex. Tem regras especiais no livro.' },
    { k: 'b_eland', name: 'Elande', src: 'Bestiary, pág. 13', book: 'bestiary', cat: 'Animais selvagens', hab: ["Planície"], ST: 36, DX: 14, IQ: 4, HT: 14, speed: 16, move: 16, esquiva: 8, aparar: null, bloqueio: null, rd: 0,
        attacks: [{ n: 'Ataque natural', nh: 14, e: '1D+2', t: 'perf' }], note: 'DP 0, RD 0. Alcance C. Tamanho 3-4 hex. 680–907 kg. Tem regras especiais no livro.' },
    { k: 'b_elasmotherium', name: 'Elasmotério', src: 'Bestiary, pág. 50', book: 'bestiary', cat: 'Pré-históricos', hab: ["Planície"], ST: 300, DX: 9, IQ: 4, HT: 17, pv: 68, speed: 10, move: 10, esquiva: 5, aparar: null, bloqueio: null, rd: 4,
        attacks: [{ n: 'Ataque natural', nh: 9, e: '3D+2', t: 'cont' }], note: 'DP 3, RD 4. Alcance C, 1, 2. Tamanho 13 hex.' },
    { k: 'b_electric_eel', name: 'Poraquê (enguia-elétrica)', src: 'Bestiary, pág. 13', book: 'bestiary', cat: 'Animais selvagens', hab: ["Água doce"], ST: 6, DX: 9, IQ: 3, HT: 12, pv: 7, speed: 7, move: 7, esquiva: 4, aparar: null, bloqueio: null, rd: 0,
        attacks: [{ n: 'Ataque natural', nh: 9, e: '1D', t: '' }], note: 'DP 0, RD 0. Alcance C, 1. Tamanho 2-3 hex. Tem regras especiais no livro.' },
    { k: 'b_electric_ray', name: 'Raia-elétrica', src: 'Bestiary, pág. 13', book: 'bestiary', cat: 'Animais selvagens', hab: ["Mar"], ST: 5, DX: 12, IQ: 3, HT: 14, speed: 8, move: 8, esquiva: 6, aparar: null, bloqueio: null, rd: 0,
        attacks: [{ n: 'Especial (ver livro)', nh: 12, e: '—', t: '' }], note: 'DP 0, RD 0. Alcance C, 1-3. Tamanho 1-2 hex. Ataque especial: veja o livro.' },
    { k: 'b_elephant', name: 'Elefante', src: 'Bestiary, pág. 13', book: 'bestiary', cat: 'Animais selvagens', hab: ["Selva", "Planície"], ST: 275, DX: 12, IQ: 6, HT: 17, pv: 45, speed: 8, move: 8, esquiva: 0, aparar: null, bloqueio: null, rd: 4,
        attacks: [{ n: 'Ataque natural', nh: 12, e: '3D', t: 'cont' }], note: 'DP 3, RD 4. Alcance C, 1, 2. Tamanho 10+ hex. Tem regras especiais no livro.' },
    { k: 'b_emu', name: 'Emu', src: 'Bestiary, pág. 14', book: 'bestiary', cat: 'Animais selvagens', hab: ["Planície"], ST: 11, DX: 12, IQ: 3, HT: 15, pv: 8, speed: 15, move: 15, esquiva: 6, aparar: null, bloqueio: null, rd: 0,
        attacks: [{ n: 'Ataque natural', nh: 12, e: '1D+2', t: 'corte' }], note: 'DP 0, RD 0. Alcance C. Tamanho 1 hex. 41–54 kg.' },
    { k: 'b_falcon', name: 'Falcão', src: 'Bestiary, pág. 14', book: 'bestiary', cat: 'Animais selvagens', hab: ["Ártico", "Floresta", "Montanha", "Planície"], ST: 2, DX: 15, IQ: 4, HT: 12, pv: 4, speed: 13, move: 13, esquiva: 10, aparar: null, bloqueio: null, rd: 0,
        attacks: [{ n: 'Ataque natural', nh: 15, e: '1D-2', t: 'corte' }], note: 'DP 0, RD 0. Alcance C. Tamanho <1 hex.' },
    { k: 'b_ferret', name: 'Furão', src: 'Bestiary, pág. 14', book: 'bestiary', cat: 'Animais selvagens', hab: ["Floresta", "Planície"], ST: 1, DX: 15, IQ: 5, HT: 12, pv: 4, speed: 9, move: 9, esquiva: 7, aparar: null, bloqueio: null, rd: 0,
        attacks: [{ n: 'Ataque natural', nh: 15, e: '1D-4', t: 'cont' }], note: 'DP 0, RD 0. Alcance C. Tamanho <1 hex.' },
    { k: 'b_flamingo', name: 'Flamingo', src: 'Bestiary, pág. 14', book: 'bestiary', cat: 'Animais selvagens', hab: ["Água doce", "Montanha", "Pântano"], ST: 4, DX: 14, IQ: 4, HT: 12, pv: 4, speed: 10, move: 10, esquiva: 7, aparar: null, bloqueio: null, rd: 0,
        attacks: [{ n: 'Ataque natural', nh: 14, e: '1D-5', t: 'cont' }], note: 'DP 0, RD 0. Alcance C. Tamanho 1 hex. Tem regras especiais no livro.' },
    { k: 'b_flying_snake', name: 'Serpente-voadora', src: 'Bestiary, pág. 14', book: 'bestiary', cat: 'Animais selvagens', hab: ["Selva"], ST: 1, DX: 15, IQ: 3, HT: 12, pv: 3, speed: 10, move: 10, esquiva: 7, aparar: null, bloqueio: null, rd: 0,
        attacks: [{ n: 'Ataque natural', nh: 15, e: '1D-5', t: 'cont' }], note: 'DP 0, RD 0. Alcance C. Tamanho 2 hex.' },
    { k: 'b_flying_turtle', name: 'Tartaruga-voadora', src: 'Bestiary, pág. 67', book: 'bestiary', cat: 'Especulativos', hab: ["Deserto", "Floresta", "Planície"], ST: 1, DX: 15, IQ: 4, HT: 11, pv: 4, speed: 20, move: 20, esquiva: 10, aparar: null, bloqueio: null, rd: 4,
        attacks: [{ n: 'Ataque natural', nh: 15, e: '1D-2', t: 'perf' }], note: 'DP 3, RD 4. Alcance C. Tamanho <1 hex. Tem regras especiais no livro.' },
    { k: 'b_fox', name: 'Raposa', src: 'Bestiary, pág. 15', book: 'bestiary', cat: 'Animais selvagens', hab: ["Deserto", "Floresta", "Montanha", "Planície"], ST: 4, DX: 14, IQ: 5, HT: 12, pv: 6, speed: 10, move: 10, esquiva: 7, aparar: null, bloqueio: null, rd: 1,
        attacks: [{ n: 'Ataque natural', nh: 14, e: '1D-4', t: 'corte' }], note: 'DP 1, RD 1. Alcance C. Tamanho 1 hex.' },
    { k: 'b_frog', name: 'Sapo', src: 'Bestiary, pág. 15', book: 'bestiary', cat: 'Animais selvagens', hab: ["Deserto", "Floresta", "Montanha", "Pântano", "Subterrâneo"], ST: 1, DX: 12, IQ: 3, HT: 11, pv: 2, speed: 2, move: 2, esquiva: 6, aparar: null, bloqueio: null, rd: 0,
        attacks: [{ n: 'Especial (ver livro)', nh: 12, e: '—', t: '' }], note: 'DP 0, RD 0. Alcance C. Tamanho <1 hex. Ataque especial: veja o livro.' },
    { k: 'b_gibbon', name: 'Gibão', src: 'Bestiary, pág. 15', book: 'bestiary', cat: 'Animais selvagens', hab: ["Selva", "Montanha"], ST: 3, DX: 15, IQ: 6, HT: 13, pv: 3, speed: 7, move: 7, esquiva: 8, aparar: null, bloqueio: null, rd: 1,
        attacks: [{ n: 'Ataque natural', nh: 15, e: '1D-4', t: 'corte' }], note: 'DP 0, RD 1. Alcance C. Tamanho 1 hex. Tem regras especiais no livro.' },
    { k: 'b_gila_monster', name: 'Monstro-de-gila', src: 'Bestiary, pág. 16', book: 'bestiary', cat: 'Animais selvagens', hab: ["Deserto"], ST: 2, DX: 13, IQ: 3, HT: 13, pv: 3, speed: 1, move: 1, esquiva: 6, aparar: null, bloqueio: null, rd: 1,
        attacks: [{ n: 'Especial (ver livro)', nh: 13, e: '—', t: '' }], note: 'DP 2, RD 1. Alcance C. Tamanho <1 hex. Ataque especial: veja o livro.' },
    { k: 'b_giraffe', name: 'Girafa', src: 'Bestiary, pág. 16', book: 'bestiary', cat: 'Animais selvagens', hab: ["Planície"], ST: 55, DX: 11, IQ: 4, HT: 14, pv: 35, speed: 8, move: 8, esquiva: 7, aparar: null, bloqueio: null, rd: 1,
        attacks: [{ n: 'Ataque natural', nh: 11, e: '2D', t: 'cont' }], note: 'DP 1, RD 1. Alcance 1, 2. Tamanho 4 hex. 680–1905 kg. Tem regras especiais no livro.' },
    { k: 'b_glashan', name: 'Glashan', src: 'Bestiary, pág. 58', book: 'bestiary', cat: 'Lendários', hab: ["Floresta"], ST: 13, DX: 12, IQ: 7, HT: 14, speed: 7, move: 7, esquiva: 6, aparar: null, bloqueio: null, rd: 0,
        attacks: [{ n: 'Especial (ver livro)', nh: 12, e: '—', t: '' }], note: 'DP 1, RD 0. Alcance C. Tamanho 1 hex. Ataque especial: veja o livro.' },
    { k: 'b_goat', name: 'Cabra', src: 'Bestiary, pág. 40', book: 'bestiary', cat: 'Domésticos', hab: ["Doméstico"], ST: 10, DX: 13, IQ: 4, HT: 15, pv: 8, speed: 9, move: 9, esquiva: 6, aparar: null, bloqueio: null, rd: 0,
        attacks: [{ n: 'Especial (ver livro)', nh: 13, e: '—', t: '' }], note: 'DP 1, RD 0. Alcance C. Tamanho 1 hex. Ataque especial: veja o livro.' },
    { k: 'b_goose', name: 'Ganso', src: 'Bestiary, pág. 40', book: 'bestiary', cat: 'Domésticos', hab: ["Doméstico", "Água doce"], ST: 2, DX: 14, IQ: 4, HT: 14, pv: 4, speed: 8, move: 8, esquiva: 7, aparar: null, bloqueio: null, rd: 0,
        attacks: [{ n: 'Ataque natural', nh: 14, e: '1D-4', t: 'cont' }], note: 'DP 0, RD 0. Alcance C. Tamanho <1 hex. Tem regras especiais no livro.' },
    { k: 'b_gorilla', name: 'Gorila', src: 'Bestiary, pág. 16', book: 'bestiary', cat: 'Animais selvagens', hab: ["Selva", "Montanha"], ST: 22, DX: 13, IQ: 6, HT: 14, pv: 18, speed: 7, move: 7, esquiva: 6, aparar: null, bloqueio: null, rd: 1,
        attacks: [{ n: 'Ataque natural', nh: 13, e: '1D', t: 'corte' }], note: 'DP 1, RD 1. Alcance C, 1. Tamanho 1 hex. Tem regras especiais no livro.' },
    { k: 'b_gumberoo', name: 'Gumberoo', src: 'Bestiary, pág. 59', book: 'bestiary', cat: 'Lendários', hab: ["Floresta"], ST: 42, DX: 13, IQ: 4, HT: 16, pv: 27, speed: 8, move: 8, esquiva: 6, aparar: null, bloqueio: null, rd: 7,
        attacks: [{ n: 'Ataque natural', nh: 13, e: '2D+2', t: 'corte' }], note: 'DP 4, RD 7. Alcance C. Tamanho 2 hex. 318–408 kg. Tem regras especiais no livro.' },
    { k: 'b_hadrosaur', name: 'Hadrossauro (bico-de-pato)', src: 'Bestiary, pág. 51', book: 'bestiary', cat: 'Pré-históricos', hab: ["Floresta"], ST: 40, DX: 14, IQ: 3, HT: 15, pv: 30, speed: 11, move: 11, esquiva: 7, aparar: null, bloqueio: null, rd: 1,
        attacks: [{ n: 'Ataque natural', nh: 14, e: '2D', t: 'cont' }], note: 'DP 1, RD 1. Alcance –. Tamanho 16-20+ hex.' },
    { k: 'b_hippopotamus', name: 'Hipopótamo', src: 'Bestiary, pág. 17', book: 'bestiary', cat: 'Animais selvagens', hab: ["Água doce"], ST: 112, DX: 8, IQ: 4, HT: 16, pv: 36, speed: 4, move: 4, esquiva: 4, aparar: null, bloqueio: null, rd: 3,
        attacks: [{ n: 'Ataque natural', nh: 8, e: '5D', t: 'cont' }], note: 'DP 2, RD 3. Alcance C. Tamanho 10 hex.' },
    { k: 'b_horse_cavalry', name: 'Cavalo de cavalaria', src: 'Bestiary, pág. 40', book: 'bestiary', cat: 'Domésticos', hab: ["Doméstico"], ST: 36, DX: 12, IQ: 4, HT: 12, pv: 28, speed: 16, move: 16, esquiva: 8, aparar: null, bloqueio: null, rd: 0,
        attacks: [{ n: 'Ataque natural', nh: 12, e: '1D+2', t: 'cont' }], note: 'DP 0, RD 0. Alcance C, 1. Tamanho 3 hex. 408–635 kg. Tem regras especiais no livro.' },
    { k: 'b_horse_draft', name: 'Cavalo de tração', src: 'Bestiary, pág. 40', book: 'bestiary', cat: 'Domésticos', hab: ["Doméstico"], ST: 60, DX: 10, IQ: 4, HT: 12, pv: 28, speed: 12, move: 12, esquiva: 6, aparar: null, bloqueio: null, rd: 0,
        attacks: [{ n: 'Ataque natural', nh: 10, e: '1D+2', t: 'cont' }], note: 'DP 0, RD 0. Alcance C, 1. Tamanho 3 hex. 408–635 kg. Tem regras especiais no livro.' },
    { k: 'b_horse_heavy_war', name: 'Cavalo de guerra pesado', src: 'Bestiary, pág. 40', book: 'bestiary', cat: 'Domésticos', hab: ["Doméstico"], ST: 45, DX: 10, IQ: 4, HT: 12, pv: 28, speed: 14, move: 14, esquiva: 7, aparar: null, bloqueio: null, rd: 0,
        attacks: [{ n: 'Ataque natural', nh: 10, e: '1D+2', t: 'cont' }], note: 'DP 0, RD 0. Alcance C, 1. Tamanho 3 hex. 408–635 kg. Tem regras especiais no livro.' },
    { k: 'b_horse_pony', name: 'Pônei', src: 'Bestiary, pág. 40', book: 'bestiary', cat: 'Domésticos', hab: ["Doméstico"], ST: 27, DX: 10, IQ: 4, HT: 12, pv: 18, speed: 13, move: 13, esquiva: 6, aparar: null, bloqueio: null, rd: 0,
        attacks: [{ n: 'Ataque natural', nh: 10, e: '1D-2', t: 'cont' }], note: 'DP 0, RD 0. Alcance C, 1. Tamanho 2 hex. 408–635 kg. Tem regras especiais no livro.' },
    { k: 'b_horse_race', name: 'Cavalo de corrida', src: 'Bestiary, pág. 41', book: 'bestiary', cat: 'Domésticos', hab: ["Doméstico"], ST: 29, DX: 10, IQ: 4, HT: 9, pv: 22, speed: 18, move: 18, esquiva: 9, aparar: null, bloqueio: null, rd: 0,
        attacks: [{ n: 'Ataque natural', nh: 10, e: '1D', t: 'cont' }], note: 'DP 0, RD 0. Alcance C, 1. Tamanho 3 hex. 408–635 kg. Tem regras especiais no livro.' },
    { k: 'b_horse_saddle', name: 'Cavalo de sela', src: 'Bestiary, pág. 41', book: 'bestiary', cat: 'Domésticos', hab: ["Doméstico", "Planície"], ST: 32, DX: 10, IQ: 4, HT: 10, pv: 22, speed: 16, move: 16, esquiva: 6, aparar: null, bloqueio: null, rd: 0,
        attacks: [{ n: 'Ataque natural', nh: 10, e: '1D', t: 'cont' }], note: 'DP 0, RD 0. Alcance C, 1. Tamanho 3 hex. 363–635 kg. Tem regras especiais no livro.' },
    { k: 'b_hyaenodon', name: 'Hienodonte', src: 'Bestiary, pág. 51', book: 'bestiary', cat: 'Pré-históricos', hab: ["Floresta", "Planície"], ST: 20, DX: 12, IQ: 3, HT: 14, speed: 7, move: 7, esquiva: 6, aparar: null, bloqueio: null, rd: 1,
        attacks: [{ n: 'Ataque natural', nh: 12, e: '1D+1', t: 'corte' }], note: 'DP 1, RD 1. Alcance C. Tamanho 2 hex.' },
    { k: 'b_hyena_brown', name: 'Hiena-marrom', src: 'Bestiary, pág. 17', book: 'bestiary', cat: 'Animais selvagens', hab: ["Deserto"], ST: 10, DX: 14, IQ: 5, HT: 12, pv: 11, speed: 14, move: 14, esquiva: 7, aparar: null, bloqueio: null, rd: 1,
        attacks: [{ n: 'Ataque natural', nh: 14, e: '1D-1', t: 'corte' }], note: 'DP 1, RD 1. Alcance C. Tamanho 1 hex.' },
    { k: 'b_hyena_spotted', name: 'Hiena-malhada', src: 'Bestiary, pág. 17', book: 'bestiary', cat: 'Animais selvagens', hab: ["Deserto", "Floresta"], ST: 16, DX: 12, IQ: 4, HT: 12, pv: 16, speed: 18, move: 18, esquiva: 8, aparar: null, bloqueio: null, rd: 1,
        attacks: [{ n: 'Ataque natural', nh: 12, e: '1D+1', t: 'corte' }], note: 'DP 1, RD 1. Alcance C. Tamanho 2 hex.' },
    { k: 'b_hyena_striped', name: 'Hiena-listrada', src: 'Bestiary, pág. 17', book: 'bestiary', cat: 'Animais selvagens', hab: ["Deserto", "Floresta", "Selva", "Planície"], ST: 12, DX: 13, IQ: 4, HT: 12, pv: 13, speed: 14, move: 14, esquiva: 7, aparar: null, bloqueio: null, rd: 1,
        attacks: [{ n: 'Ataque natural', nh: 13, e: '1D', t: 'corte' }], note: 'DP 1, RD 1. Alcance C. Tamanho 1-2 hex.' },
    { k: 'b_iguanodon', name: 'Iguanodonte', src: 'Bestiary, pág. 51', book: 'bestiary', cat: 'Pré-históricos', hab: ["Deserto", "Floresta", "Planície", "Pântano"], ST: 40, DX: 14, IQ: 3, HT: 15, pv: 35, speed: 10, move: 10, esquiva: 7, aparar: null, bloqueio: null, rd: 2,
        attacks: [{ n: 'Ataque natural', nh: 14, e: '2D+1', t: 'perf' }], note: 'DP 1, RD 2. Alcance C, 1. Tamanho 17-22 hex. Tem regras especiais no livro.' },
    { k: 'b_irish_elk', name: 'Alce-irlandês (megalócero)', src: 'Bestiary, pág. 52', book: 'bestiary', cat: 'Pré-históricos', hab: ["Planície", "Pântano"], ST: 27, DX: 12, IQ: 4, HT: 14, speed: 10, move: 10, esquiva: 6, aparar: null, bloqueio: null, rd: 1,
        attacks: [{ n: 'Ataque natural', nh: 12, e: '1D+2', t: 'perf' }], note: 'DP 1, RD 1. Alcance C. Tamanho 3 hex. 318–454 kg. Tem regras especiais no livro.' },
    { k: 'b_jackal', name: 'Chacal', src: 'Bestiary, pág. 18', book: 'bestiary', cat: 'Animais selvagens', hab: ["Deserto", "Floresta", "Selva", "Planície"], ST: 4, DX: 14, IQ: 5, HT: 12, pv: 6, speed: 9, move: 9, esquiva: 7, aparar: null, bloqueio: null, rd: 0,
        attacks: [{ n: 'Ataque natural', nh: 14, e: '1D-3', t: 'corte' }], note: 'DP 0, RD 0. Alcance C. Tamanho 1 hex.' },
    { k: 'b_jackalope', name: 'Jackalope (lebre-com-chifres)', src: 'Bestiary, pág. 59', book: 'bestiary', cat: 'Lendários', hab: ["Planície"], ST: 2, DX: 14, IQ: 3, HT: 15, pv: 3, speed: 14, move: 14, esquiva: 7, aparar: null, bloqueio: null, rd: 0,
        attacks: [{ n: 'Ataque natural', nh: 14, e: '1D-5', t: 'perf' }], note: 'DP 0, RD 0. Alcance C. Tamanho <1 hex. Tem regras especiais no livro.' },
    { k: 'b_jaguar', name: 'Onça-pintada', src: 'Bestiary, pág. 18', book: 'bestiary', cat: 'Animais selvagens', hab: ["Deserto", "Selva", "Montanha", "Planície"], ST: 26, DX: 14, IQ: 4, HT: 15, pv: 18, speed: 10, move: 10, esquiva: 7, aparar: null, bloqueio: null, rd: 1,
        attacks: [{ n: 'Ataque natural', nh: 14, e: '1D+2', t: 'corte' }], note: 'DP 1, RD 1. Alcance C. Tamanho 2 hex.' },
    { k: 'b_jellyfish', name: 'Água-viva', src: 'Bestiary, pág. 18', book: 'bestiary', cat: 'Animais selvagens', hab: ["Mar"], ST: 1, DX: 9, IQ: 2, HT: 15, pv: 5, speed: 3, move: 3, esquiva: 0, aparar: null, bloqueio: null, rd: 0,
        attacks: [{ n: 'Especial (ver livro)', nh: 9, e: '—', t: '' }], note: 'DP 0, RD 0. Alcance C. Tamanho <1 a 3 hex. 0–1 kg. Ataque especial: veja o livro.' },
    { k: 'b_kangaroo', name: 'Canguru', src: 'Bestiary, pág. 18', book: 'bestiary', cat: 'Animais selvagens', hab: ["Deserto", "Floresta", "Montanha", "Planície"], ST: 11, DX: 15, IQ: 4, HT: 14, speed: 15, move: 15, esquiva: 7, aparar: null, bloqueio: null, rd: 1,
        attacks: [{ n: 'Ataque natural', nh: 15, e: '1D+1', t: 'corte' }], note: 'DP 1, RD 1. Alcance C. Tamanho 2 hex. 45–79 kg.' },
    { k: 'b_kangaroo_carnivorous', name: 'Canguru carnívoro', src: 'Bestiary, pág. 52', book: 'bestiary', cat: 'Pré-históricos', hab: ["Deserto", "Floresta", "Montanha", "Planície"], ST: 11, DX: 15, IQ: 4, HT: 14, speed: 15, move: 15, esquiva: 7, aparar: null, bloqueio: null, rd: 1,
        attacks: [{ n: 'Ataque natural', nh: 15, e: '1D+1', t: 'corte' }], note: 'DP 1, RD 1. Alcance C. Tamanho 2 hex. Tem regras especiais no livro.' },
    { k: 'b_koala', name: 'Coala', src: 'Bestiary, pág. 19', book: 'bestiary', cat: 'Animais selvagens', hab: ["Floresta"], ST: 5, DX: 12, IQ: 4, HT: 9, pv: 6, speed: 5, move: 5, esquiva: 5, aparar: null, bloqueio: null, rd: 0,
        attacks: [{ n: 'Ataque natural', nh: 12, e: '1D-4', t: 'corte' }], note: 'DP 0, RD 0. Alcance C. Tamanho <1 hex.' },
    { k: 'b_komodo_dragon', name: 'Dragão-de-komodo', src: 'Bestiary, pág. 19', book: 'bestiary', cat: 'Animais selvagens', hab: ["Selva"], ST: 18, DX: 14, IQ: 3, HT: 16, pv: 18, speed: 9, move: 9, esquiva: 7, aparar: null, bloqueio: null, rd: 2,
        attacks: [{ n: 'Ataque natural', nh: 14, e: '1D', t: 'corte' }], note: 'DP 1, RD 2. Alcance C. Tamanho 4 hex. 91–136 kg.' },
    { k: 'b_leech', name: 'Sanguessuga', src: 'Bestiary, pág. 19', book: 'bestiary', cat: 'Animais selvagens', hab: ["Água doce", "Pântano"], ST: 1, DX: 1, IQ: 2, HT: 15, pv: 1, speed: 0, move: 0, esquiva: 0, aparar: null, bloqueio: null, rd: 0,
        attacks: [{ n: 'Especial (ver livro)', nh: 1, e: '—', t: '' }], note: 'DP 0, RD 0. Alcance C. Tamanho <1 hex. Ataque especial: veja o livro.' },
    { k: 'b_leopard', name: 'Leopardo', src: 'Bestiary, pág. 20', book: 'bestiary', cat: 'Animais selvagens', hab: ["Deserto", "Floresta", "Selva", "Montanha", "Planície"], ST: 22, DX: 14, IQ: 5, HT: 15, pv: 16, speed: 9, move: 9, esquiva: 7, aparar: null, bloqueio: null, rd: 1,
        attacks: [{ n: 'Ataque natural', nh: 14, e: '1D+1', t: 'corte' }], note: 'DP 1, RD 1. Alcance C. Tamanho 2 hex.' },
    { k: 'b_lion', name: 'Leão', src: 'Bestiary, pág. 20', book: 'bestiary', cat: 'Animais selvagens', hab: ["Deserto", "Selva", "Montanha", "Planície"], ST: 27, DX: 13, IQ: 4, HT: 15, pv: 18, speed: 10, move: 10, esquiva: 6, aparar: null, bloqueio: null, rd: 1,
        attacks: [{ n: 'Ataque natural', nh: 13, e: '2D-2', t: 'corte' }], note: 'DP 1, RD 1. Alcance C. Tamanho 2 hex.' },
    { k: 'b_llama', name: 'Lhama', src: 'Bestiary, pág. 41', book: 'bestiary', cat: 'Domésticos', hab: ["Doméstico", "Montanha"], ST: 18, DX: 11, IQ: 4, HT: 14, speed: 13, move: 13, esquiva: 6, aparar: null, bloqueio: null, rd: 1,
        attacks: [{ n: 'Especial (ver livro)', nh: 11, e: '—', t: '' }], note: 'DP 2, RD 1. Alcance –. Tamanho 2 hex. Ataque especial: veja o livro.' },
    { k: 'b_lynx', name: 'Lince', src: 'Bestiary, pág. 20', book: 'bestiary', cat: 'Animais selvagens', hab: ["Floresta"], ST: 5, DX: 15, IQ: 4, HT: 14, pv: 8, speed: 10, move: 10, esquiva: 7, aparar: null, bloqueio: null, rd: 0,
        attacks: [{ n: 'Ataque natural', nh: 15, e: '1D-3', t: 'corte' }], note: 'DP 0, RD 0. Alcance C. Tamanho 1 hex.' },
    { k: 'b_mammoth', name: 'Mamute', src: 'Bestiary, pág. 52', book: 'bestiary', cat: 'Pré-históricos', hab: ["Ártico", "Floresta", "Planície"], ST: 325, DX: 12, IQ: 4, HT: 17, pv: 45, speed: 8, move: 8, esquiva: 0, aparar: null, bloqueio: null, rd: 2,
        attacks: [{ n: 'Ataque natural', nh: 12, e: '3D', t: 'cont' }], note: 'DP 1, RD 2. Alcance C, 1, 2. Tamanho 13+ hex. Tem regras especiais no livro.' },
    { k: 'b_mantis_giant', name: 'Louva-a-deus gigante', src: 'Bestiary, pág. 67', book: 'bestiary', cat: 'Especulativos', hab: ["Floresta", "Selva", "Pântano"], ST: 33, DX: 15, IQ: 2, HT: 15, pv: 18, speed: 5, move: 5, esquiva: 7, aparar: null, bloqueio: null, rd: 3,
        attacks: [{ n: 'Ataque natural', nh: 15, e: '2D-1', t: 'corte' }], note: 'DP 3, RD 3. Alcance C, 1. Tamanho 3 hex. Tem regras especiais no livro.' },
    { k: 'b_marmoset', name: 'Sagui', src: 'Bestiary, pág. 20', book: 'bestiary', cat: 'Animais selvagens', hab: ["Selva"], ST: 1, DX: 16, IQ: 6, HT: 13, pv: 2, speed: 9, move: 9, esquiva: 8, aparar: null, bloqueio: null, rd: 0,
        attacks: [{ n: 'Ataque natural', nh: 16, e: '1D-4', t: 'corte' }], note: 'DP 0, RD 0. Alcance C. Tamanho <1 hex.' },
    { k: 'b_mastodon', name: 'Mastodonte', src: 'Bestiary, pág. 52', book: 'bestiary', cat: 'Pré-históricos', hab: ["Floresta"], ST: 188, DX: 12, IQ: 4, HT: 17, pv: 35, speed: 8, move: 8, esquiva: 0, aparar: null, bloqueio: null, rd: 2,
        attacks: [{ n: 'Ataque natural', nh: 12, e: '3D', t: 'cont' }], note: 'DP 2, RD 2. Alcance C, 1, 2. Tamanho 10 hex. Tem regras especiais no livro.' },
    { k: 'b_meerkat', name: 'Suricato', src: 'Bestiary, pág. 21', book: 'bestiary', cat: 'Animais selvagens', hab: ["Deserto", "Planície"], ST: 2, DX: 14, IQ: 5, HT: 14, pv: 2, speed: 10, move: 10, esquiva: 7, aparar: null, bloqueio: null, rd: 0,
        attacks: [{ n: 'Ataque natural', nh: 14, e: '1D-5', t: 'corte' }], note: 'DP 0, RD 0. Alcance C. Tamanho <1 hex.' },
    { k: 'b_megatherium', name: 'Megatério', src: 'Bestiary, pág. 53', book: 'bestiary', cat: 'Pré-históricos', hab: ["Deserto", "Floresta", "Planície"], ST: 90, DX: 9, IQ: 3, HT: 16, pv: 55, speed: 3, move: 3, esquiva: 4, aparar: null, bloqueio: null, rd: 1,
        attacks: [{ n: 'Ataque natural', nh: 9, e: '3D', t: 'corte' }], note: 'DP 1, RD 1. Alcance C, 1, 2. Tamanho 13 hex. Tem regras especiais no livro.' },
    { k: 'b_mngwa', name: 'Mngwa', src: 'Bestiary, pág. 60', book: 'bestiary', cat: 'Lendários', hab: ["Selva"], ST: 24, DX: 14, IQ: 5, HT: 15, pv: 18, speed: 10, move: 10, esquiva: 7, aparar: null, bloqueio: null, rd: 1,
        attacks: [{ n: 'Ataque natural', nh: 14, e: '1D+2', t: 'corte' }], note: 'DP 1, RD 1. Alcance C. Tamanho 2 hex. 91–136 kg.' },
    { k: 'b_mokole_mbembe', name: 'Mokele-mbembe', src: 'Bestiary, pág. 60', book: 'bestiary', cat: 'Lendários', hab: ["Selva", "Pântano"], ST: 225, DX: 11, IQ: 3, HT: 16, pv: 42, speed: 5, move: 5, esquiva: 5, aparar: null, bloqueio: null, rd: 2,
        attacks: [{ n: 'Ataque natural', nh: 11, e: '2D', t: 'cont' }], note: 'DP 2, RD 2. Alcance C, 1. Tamanho 10 hex. 544 kg. Tem regras especiais no livro.' },
    { k: 'b_mongoose', name: 'Mangusto', src: 'Bestiary, pág. 21', book: 'bestiary', cat: 'Animais selvagens', hab: ["Deserto", "Floresta"], ST: 1, DX: 16, IQ: 4, HT: 15, pv: 4, speed: 10, move: 10, esquiva: 8, aparar: null, bloqueio: null, rd: 0,
        attacks: [{ n: 'Ataque natural', nh: 16, e: '1D-4', t: 'cont' }], note: 'DP 0, RD 0. Alcance C. Tamanho <1 hex.' },
    { k: 'b_monitor_lizard', name: 'Varano', src: 'Bestiary, pág. 21', book: 'bestiary', cat: 'Animais selvagens', hab: ["Deserto", "Água doce", "Selva", "Pântano"], ST: 6, DX: 13, IQ: 3, HT: 13, speed: 7, move: 7, esquiva: 6, aparar: null, bloqueio: null, rd: 2,
        attacks: [{ n: 'Ataque natural', nh: 13, e: '1D-3', t: 'corte' }], note: 'DP 1, RD 2. Alcance C. Tamanho 2-3 hex.' },
    { k: 'b_monkey_new_world', name: 'Macaco do Novo Mundo', src: 'Bestiary, pág. 21', book: 'bestiary', cat: 'Animais selvagens', hab: ["Selva"], ST: 2, DX: 15, IQ: 6, HT: 13, pv: 2, speed: 8, move: 8, esquiva: 7, aparar: null, bloqueio: null, rd: 0,
        attacks: [{ n: 'Ataque natural', nh: 15, e: '1D-5', t: 'cont' }], note: 'DP 0, RD 0. Alcance C. Tamanho <1 hex.' },
    { k: 'b_monkey_old_world', name: 'Macaco do Velho Mundo', src: 'Bestiary, pág. 22', book: 'bestiary', cat: 'Animais selvagens', hab: ["Selva"], ST: 3, DX: 15, IQ: 6, HT: 13, pv: 4, speed: 8, move: 8, esquiva: 7, aparar: null, bloqueio: null, rd: 0,
        attacks: [{ n: 'Ataque natural', nh: 15, e: '1D-4', t: 'cont' }], note: 'DP 0, RD 0. Alcance C. Tamanho <1 a 1 hex.' },
    { k: 'b_moose', name: 'Alce', src: 'Bestiary, pág. 22', book: 'bestiary', cat: 'Animais selvagens', hab: ["Floresta", "Montanha", "Planície", "Pântano"], ST: 45, DX: 13, IQ: 4, HT: 15, pv: 18, speed: 12, move: 12, esquiva: 6, aparar: null, bloqueio: null, rd: 2,
        attacks: [{ n: 'Ataque natural', nh: 13, e: '1D+2', t: 'cont' }], note: 'DP 1, RD 2. Alcance C. Tamanho 3 hex. Tem regras especiais no livro.' },
    { k: 'b_moray_eel', name: 'Moreia', src: 'Bestiary, pág. 22', book: 'bestiary', cat: 'Animais selvagens', hab: ["Mar"], ST: 10, DX: 12, IQ: 3, HT: 14, speed: 5, move: 5, esquiva: 6, aparar: null, bloqueio: null, rd: 0,
        attacks: [{ n: 'Especial (ver livro)', nh: 12, e: '—', t: '' }], note: 'DP 0, RD 0. Alcance C. Tamanho <1 a 3 hex. Ataque especial: veja o livro.' },
    { k: 'b_mule', name: 'Mula', src: 'Bestiary, pág. 41', book: 'bestiary', cat: 'Domésticos', hab: ["Doméstico"], ST: 35, DX: 10, IQ: 4, HT: 13, speed: 8, move: 8, esquiva: 5, aparar: null, bloqueio: null, rd: 0,
        attacks: [{ n: 'Ataque natural', nh: 10, e: '1D', t: 'cont' }], note: 'DP 0, RD 0. Alcance C, 1. Tamanho 2 hex. 363–635 kg. Tem regras especiais no livro.' },
    { k: 'b_nandi_bear', name: 'Urso-de-nandi', src: 'Bestiary, pág. 60', book: 'bestiary', cat: 'Lendários', hab: ["Pântano"], ST: 36, DX: 14, IQ: 5, HT: 15, pv: 27, speed: 8, move: 8, esquiva: 7, aparar: null, bloqueio: null, rd: 2,
        attacks: [{ n: 'Ataque natural', nh: 14, e: '2D', t: 'corte' }], note: 'DP 2, RD 2. Alcance C, 1. Tamanho 2 hex.' },
    { k: 'b_ocelot', name: 'Jaguatirica', src: 'Bestiary, pág. 22', book: 'bestiary', cat: 'Animais selvagens', hab: ["Deserto", "Floresta", "Selva", "Pântano"], ST: 4, DX: 14, IQ: 4, HT: 14, pv: 9, speed: 10, move: 10, esquiva: 7, aparar: null, bloqueio: null, rd: 1,
        attacks: [{ n: 'Ataque natural', nh: 14, e: '1D-3', t: 'corte' }], note: 'DP 1, RD 1. Alcance C. Tamanho 1 hex.' },
    { k: 'b_octofly', name: 'Octomosca', src: 'Bestiary, pág. 67', book: 'bestiary', cat: 'Especulativos', hab: ["Deserto", "Selva", "Planície", "Pântano"], ST: 9, DX: 13, IQ: 4, HT: 12, pv: 18, speed: 5, move: 5, esquiva: 6, aparar: null, bloqueio: null, rd: 3,
        attacks: [{ n: 'Especial (ver livro)', nh: 13, e: '—', t: '' }], note: 'DP 2, RD 3. Alcance C. Tamanho 2 hex. Ataque especial: veja o livro.' },
    { k: 'b_octopus_giant', name: 'Polvo gigante', src: 'Bestiary, pág. 61', book: 'bestiary', cat: 'Lendários', hab: ["Mar"], ST: 11, DX: 14, IQ: 4, HT: 12, pv: 22, speed: 9, move: 9, esquiva: 7, aparar: null, bloqueio: null, rd: 1,
        attacks: [{ n: 'Ataque natural', nh: 14, e: '1D+2', t: 'corte' }], note: 'DP 1, RD 1. Alcance C, 1, 2. Tamanho 1-7 hex. 45–136 kg. Tem regras especiais no livro.' },
    { k: 'b_orangutan', name: 'Orangotango', src: 'Bestiary, pág. 23', book: 'bestiary', cat: 'Animais selvagens', hab: ["Selva", "Montanha"], ST: 18, DX: 14, IQ: 6, HT: 14, pv: 15, speed: 4, move: 4, esquiva: 6, aparar: null, bloqueio: null, rd: 1,
        attacks: [{ n: 'Ataque natural', nh: 14, e: '1D', t: 'corte' }], note: 'DP 0, RD 1. Alcance C, 1. Tamanho 1 hex. 75–100 kg. Tem regras especiais no livro.' },
    { k: 'b_orca', name: 'Orca', src: 'Bestiary, pág. 23', book: 'bestiary', cat: 'Animais selvagens', hab: ["Mar"], ST: 55, DX: 13, IQ: 8, HT: 15, pv: 25, speed: 15, move: 15, esquiva: 7, aparar: null, bloqueio: null, rd: 1,
        attacks: [{ n: 'Ataque natural', nh: 13, e: '2D+2', t: 'corte' }], note: 'DP 0, RD 1. Alcance C. Tamanho 19-28 hex. 0–5 kg.' },
    { k: 'b_ostrich', name: 'Avestruz', src: 'Bestiary, pág. 23', book: 'bestiary', cat: 'Animais selvagens', hab: ["Deserto", "Planície"], ST: 22, DX: 15, IQ: 3, HT: 15, pv: 16, speed: 15, move: 15, esquiva: 7, aparar: null, bloqueio: null, rd: 0,
        attacks: [{ n: 'Ataque natural', nh: 15, e: '1D+1', t: 'perf' }], note: 'DP 0, RD 0. Alcance C, 1. Tamanho 1 hex. 113–204 kg.' },
    { k: 'b_otter', name: 'Lontra', src: 'Bestiary, pág. 23', book: 'bestiary', cat: 'Animais selvagens', hab: ["Água doce", "Mar"], ST: 4, DX: 14, IQ: 4, HT: 11, pv: 6, speed: 6, move: 6, esquiva: 7, aparar: null, bloqueio: null, rd: 0,
        attacks: [{ n: 'Ataque natural', nh: 14, e: '1D-3', t: 'corte' }], note: 'DP 0, RD 0. Alcance C. Tamanho 1 hex. Tem regras especiais no livro.' },
    { k: 'b_owl', name: 'Coruja', src: 'Bestiary, pág. 24', book: 'bestiary', cat: 'Animais selvagens', hab: ["Deserto", "Floresta", "Montanha", "Planície"], ST: 2, DX: 14, IQ: 4, HT: 12, pv: 6, speed: 17, move: 17, esquiva: 10, aparar: null, bloqueio: null, rd: 0,
        attacks: [{ n: 'Ataque natural', nh: 14, e: '1D-3', t: 'corte' }], note: 'DP 0, RD 0. Alcance C. Tamanho 1 hex.' },
    { k: 'b_panda_giant', name: 'Panda-gigante', src: 'Bestiary, pág. 24', book: 'bestiary', cat: 'Animais selvagens', hab: ["Floresta"], ST: 15, DX: 13, IQ: 5, HT: 14, pv: 15, speed: 7, move: 7, esquiva: 6, aparar: null, bloqueio: null, rd: 2,
        attacks: [{ n: 'Ataque natural', nh: 13, e: '1D-1', t: 'cont' }], note: 'DP 1, RD 2. Alcance C, 1. Tamanho 2 hex. Tem regras especiais no livro.' },
    { k: 'b_pangolin', name: 'Pangolim', src: 'Bestiary, pág. 24', book: 'bestiary', cat: 'Animais selvagens', hab: ["Selva"], ST: 5, DX: 12, IQ: 3, HT: 12, pv: 4, speed: 3, move: 3, esquiva: 6, aparar: null, bloqueio: null, rd: 3,
        attacks: [{ n: 'Ataque natural', nh: 12, e: '1D-4', t: 'corte' }], note: 'DP 2, RD 3. Alcance C, 1. Tamanho 1 hex.' },
    { k: 'b_parrot', name: 'Papagaio', src: 'Bestiary, pág. 24', book: 'bestiary', cat: 'Animais selvagens', hab: ["Selva", "Planície"], ST: 2, DX: 14, IQ: 5, HT: 13, pv: 2, speed: 6, move: 6, esquiva: 9, aparar: null, bloqueio: null, rd: 0,
        attacks: [{ n: 'Ataque natural', nh: 14, e: '1D-5', t: 'cont' }], note: 'DP 0, RD 0. Alcance C. Tamanho <1 hex. Tem regras especiais no livro.' },
    { k: 'b_peccary', name: 'Cateto (pecari)', src: 'Bestiary, pág. 25', book: 'bestiary', cat: 'Animais selvagens', hab: ["Deserto", "Floresta", "Selva"], ST: 8, DX: 14, IQ: 6, HT: 11, speed: 8, move: 8, esquiva: 7, aparar: null, bloqueio: null, rd: 1,
        attacks: [{ n: 'Ataque natural', nh: 14, e: '1D-3', t: 'corte' }], note: 'DP 1, RD 1. Alcance C. Tamanho 1 hex.' },
    { k: 'b_penguin', name: 'Pinguim', src: 'Bestiary, pág. 25', book: 'bestiary', cat: 'Animais selvagens', hab: ["Ártico", "Mar"], ST: 2, DX: 10, IQ: 3, HT: 11, pv: 4, speed: 5, move: 5, esquiva: 6, aparar: null, bloqueio: null, rd: 1,
        attacks: [{ n: 'Ataque natural', nh: 10, e: '1D-4', t: 'perf' }], note: 'DP 1, RD 1. Alcance C. Tamanho <1 hex.' },
    { k: 'b_pig', name: 'Porco', src: 'Bestiary, pág. 41', book: 'bestiary', cat: 'Domésticos', hab: ["Doméstico"], ST: 15, DX: 11, IQ: 6, HT: 15, pv: 12, speed: 7, move: 7, esquiva: 5, aparar: null, bloqueio: null, rd: 1,
        attacks: [{ n: 'Ataque natural', nh: 11, e: '1D-1', t: 'cont' }], note: 'DP 1, RD 1. Alcance –. Tamanho 1-2 hex. Tem regras especiais no livro.' },
    { k: 'b_piranha', name: 'Piranha', src: 'Bestiary, pág. 26', book: 'bestiary', cat: 'Animais selvagens', hab: ["Água doce"], ST: 2, DX: 13, IQ: 3, HT: 13, pv: 3, speed: 7, move: 7, esquiva: 6, aparar: null, bloqueio: null, rd: 0,
        attacks: [{ n: 'Ataque natural', nh: 13, e: '1D-5', t: 'corte' }], note: 'DP 0, RD 0. Alcance C. Tamanho <1 hex.' },
    { k: 'b_platypus', name: 'Ornitorrinco', src: 'Bestiary, pág. 26', book: 'bestiary', cat: 'Animais selvagens', hab: ["Floresta", "Água doce"], ST: 2, DX: 13, IQ: 3, HT: 14, pv: 4, speed: 6, move: 6, esquiva: 4, aparar: null, bloqueio: null, rd: 0,
        attacks: [{ n: 'Ataque natural', nh: 13, e: '1D-4', t: 'corte' }], note: 'DP 0, RD 0. Alcance C. Tamanho <1 hex. Tem regras especiais no livro.' },
    { k: 'b_plesiosaur', name: 'Plesiossauro', src: 'Bestiary, pág. 53', book: 'bestiary', cat: 'Pré-históricos', hab: ["Mar"], ST: 20, DX: 14, IQ: 3, HT: 14, pv: 18, speed: 7, move: 7, esquiva: 7, aparar: null, bloqueio: null, rd: 1,
        attacks: [{ n: 'Ataque natural', nh: 14, e: '1D+1', t: 'perf' }], note: 'DP 1, RD 1. Alcance . Tamanho 2-16 hex. Tem regras especiais no livro.' },
    { k: 'b_poisonous_fish', name: 'Peixe venenoso', src: 'Bestiary, pág. 27', book: 'bestiary', cat: 'Animais selvagens', hab: ["Mar"], ST: 1, DX: 12, IQ: 2, HT: 15, pv: 5, speed: 14, move: 14, esquiva: 8, aparar: null, bloqueio: null, rd: 0,
        attacks: [{ n: 'Especial (ver livro)', nh: 12, e: '—', t: '' }], note: 'DP 0, RD 0. Alcance C. Tamanho <1 hex. 0–1 kg. Ataque especial: veja o livro.' },
    { k: 'b_polar_bear', name: 'Urso-polar', src: 'Bestiary, pág. 27', book: 'bestiary', cat: 'Animais selvagens', hab: ["Ártico"], ST: 30, DX: 13, IQ: 5, HT: 15, pv: 21, speed: 7, move: 7, esquiva: 6, aparar: null, bloqueio: null, rd: 2,
        attacks: [{ n: 'Ataque natural', nh: 13, e: '2D-2', t: 'cont' }], note: 'DP 1, RD 2. Alcance C, 1. Tamanho 3 hex. Tem regras especiais no livro.' },
    { k: 'b_porcupine', name: 'Porco-espinho', src: 'Bestiary, pág. 27', book: 'bestiary', cat: 'Animais selvagens', hab: ["Floresta"], ST: 2, DX: 10, IQ: 3, HT: 13, pv: 4, speed: 2, move: 2, esquiva: 5, aparar: null, bloqueio: null, rd: 2,
        attacks: [{ n: 'Especial (ver livro)', nh: 10, e: '—', t: '' }], note: 'DP 3, RD 2. Alcance C. Tamanho <1 hex. Ataque especial: veja o livro.' },
    { k: 'b_pterodactylus', name: 'Pterodáctilo', src: 'Bestiary, pág. 53', book: 'bestiary', cat: 'Pré-históricos', hab: ["Floresta", "Montanha", "Planície"], ST: 5, DX: 13, IQ: 3, HT: 14, pv: 5, speed: 12, move: 12, esquiva: 6, aparar: null, bloqueio: null, rd: 0,
        attacks: [{ n: 'Ataque natural', nh: 13, e: '1D-1', t: 'corte' }], note: 'DP 0, RD 0. Alcance C. Tamanho 1-3 hex. Tem regras especiais no livro.' },
    { k: 'b_puffin', name: 'Papagaio-do-mar', src: 'Bestiary, pág. 28', book: 'bestiary', cat: 'Animais selvagens', hab: ["Ártico"], ST: 1, DX: 10, IQ: 3, HT: 14, pv: 8, speed: 10, move: 10, esquiva: 7, aparar: null, bloqueio: null, rd: 0,
        attacks: [{ n: 'Ataque natural', nh: 10, e: '1D-4', t: 'corte' }], note: 'DP 0, RD 0. Alcance C. Tamanho <1 hex.' },
    { k: 'b_puma', name: 'Puma', src: 'Bestiary, pág. 28', book: 'bestiary', cat: 'Animais selvagens', hab: ["Deserto", "Floresta", "Selva", "Montanha", "Planície", "Pântano"], ST: 15, DX: 14, IQ: 5, HT: 15, pv: 16, speed: 10, move: 10, esquiva: 7, aparar: null, bloqueio: null, rd: 1,
        attacks: [{ n: 'Ataque natural', nh: 14, e: '1D', t: 'corte' }], note: 'DP 1, RD 1. Alcance C. Tamanho 2 hex.' },
    { k: 'b_quetzalcoatlus', name: 'Quetzalcoatlus', src: 'Bestiary, pág. 54', book: 'bestiary', cat: 'Pré-históricos', hab: ["Floresta", "Planície", "Pântano"], ST: 8, DX: 14, IQ: 3, HT: 12, speed: 12, move: 12, esquiva: 7, aparar: null, bloqueio: null, rd: 0,
        attacks: [{ n: 'Ataque natural', nh: 14, e: '1D', t: 'corte' }], note: 'DP 0, RD 0. Alcance C, 1. Tamanho 15 hex. Tem regras especiais no livro.' },
    { k: 'b_rabbit', name: 'Coelho', src: 'Bestiary, pág. 28', book: 'bestiary', cat: 'Animais selvagens', hab: ["Ártico", "Floresta", "Planície"], ST: 2, DX: 14, IQ: 3, HT: 14, pv: 3, speed: 14, move: 14, esquiva: 7, aparar: null, bloqueio: null, rd: 0,
        attacks: [{ n: 'Ataque natural', nh: 14, e: '1D-5', t: 'corte' }], note: 'DP 0, RD 0. Alcance C. Tamanho <1 hex.' },
    { k: 'b_raccoon', name: 'Guaxinim', src: 'Bestiary, pág. 28', book: 'bestiary', cat: 'Animais selvagens', hab: ["Floresta", "Planície"], ST: 4, DX: 14, IQ: 6, HT: 14, pv: 6, speed: 6, move: 6, esquiva: 7, aparar: null, bloqueio: null, rd: 1,
        attacks: [{ n: 'Ataque natural', nh: 14, e: '1D-4', t: 'corte' }], note: 'DP 1, RD 1. Alcance C. Tamanho <1 hex.' },
    { k: 'b_raccoon_dog', name: 'Cão-guaxinim', src: 'Bestiary, pág. 29', book: 'bestiary', cat: 'Animais selvagens', hab: ["Floresta"], ST: 3, DX: 11, IQ: 5, HT: 13, pv: 3, speed: 6, move: 6, esquiva: 6, aparar: null, bloqueio: null, rd: 1,
        attacks: [{ n: 'Ataque natural', nh: 11, e: '1D-3', t: 'corte' }], note: 'DP 1, RD 1. Alcance C. Tamanho <1 hex.' },
    { k: 'b_rat_giant', name: 'Rato gigante', src: 'Bestiary, pág. 68', book: 'bestiary', cat: 'Especulativos', hab: ["Floresta", "Planície", "Pântano", "Subterrâneo"], ST: 9, DX: 13, IQ: 4, HT: 17, pv: 9, speed: 7, move: 7, esquiva: 6, aparar: null, bloqueio: null, rd: 1,
        attacks: [{ n: 'Ataque natural', nh: 13, e: '1D-2', t: 'corte' }], note: 'DP 1, RD 1. Alcance C. Tamanho 1 hex.' },
    { k: 'b_rhinoceros', name: 'Rinoceronte', src: 'Bestiary, pág. 29', book: 'bestiary', cat: 'Animais selvagens', hab: ["Planície"], ST: 138, DX: 9, IQ: 4, HT: 17, pv: 45, speed: 14, move: 14, esquiva: 7, aparar: null, bloqueio: null, rd: 3,
        attacks: [{ n: 'Ataque natural', nh: 9, e: '2D+1', t: 'cont' }], note: 'DP 2, RD 3. Alcance C. Tamanho 10 hex. Tem regras especiais no livro.' },
    { k: 'b_sabertooth', name: 'Tigre-dentes-de-sabre (smilodonte)', src: 'Bestiary, pág. 54', book: 'bestiary', cat: 'Pré-históricos', hab: ["Deserto", "Floresta", "Planície"], ST: 29, DX: 12, IQ: 4, HT: 14, pv: 22, speed: 8, move: 8, esquiva: 6, aparar: null, bloqueio: null, rd: 1,
        attacks: [{ n: 'Ataque natural', nh: 12, e: '2D+1', t: 'perf' }], note: 'DP 1, RD 1. Alcance C. Tamanho 2 hex.' },
    { k: 'b_sasquatch', name: 'Sasquatch', src: 'Bestiary, pág. 61', book: 'bestiary', cat: 'Lendários', hab: ["Montanha"], ST: 16, DX: 12, IQ: 8, HT: 12, pv: 16, speed: 6, move: 6, esquiva: 6, aparar: null, bloqueio: null, rd: 1,
        attacks: [{ n: 'Especial (ver livro)', nh: 12, e: '—', t: '' }], note: 'DP 1, RD 1. Alcance C. Tamanho 1 hex. 272–408 kg. Ataque especial: veja o livro.' },
    { k: 'b_scimitar_cat', name: 'Gato-de-cimitarra (homotério)', src: 'Bestiary, pág. 54', book: 'bestiary', cat: 'Pré-históricos', hab: ["Floresta", "Planície"], ST: 25, DX: 13, IQ: 4, HT: 15, pv: 22, speed: 9, move: 9, esquiva: 6, aparar: null, bloqueio: null, rd: 2,
        attacks: [{ n: 'Ataque natural', nh: 13, e: '1D+2', t: 'corte' }], note: 'DP 2, RD 2. Alcance C. Tamanho 2-3 hex.' },
    { k: 'b_scorpion_giant', name: 'Escorpião gigante', src: 'Bestiary, pág. 68', book: 'bestiary', cat: 'Especulativos', hab: ["Deserto", "Floresta", "Subterrâneo"], ST: 13, DX: 15, IQ: 2, HT: 14, speed: 8, move: 8, esquiva: 7, aparar: null, bloqueio: null, rd: 4,
        attacks: [{ n: 'Especial (ver livro)', nh: 15, e: '—', t: '' }], note: 'DP 3, RD 4. Alcance C, 1. Tamanho 2 hex. Ataque especial: veja o livro.' },
    { k: 'b_sea_lion', name: 'Leão-marinho', src: 'Bestiary, pág. 25', book: 'bestiary', cat: 'Animais selvagens', hab: ["Mar"], ST: 14, DX: 12, IQ: 6, HT: 14, speed: 14, move: 14, esquiva: 7, aparar: null, bloqueio: null, rd: 1,
        attacks: [{ n: 'Ataque natural', nh: 12, e: '1D-2', t: 'corte' }], note: 'DP 0, RD 1. Alcance C. Tamanho 2-3 hex. Tem regras especiais no livro.' },
    { k: 'b_sea_turtle', name: 'Tartaruga-marinha', src: 'Bestiary, pág. 30', book: 'bestiary', cat: 'Animais selvagens', hab: ["Mar"], ST: 22, DX: 12, IQ: 3, HT: 12, pv: 22, speed: 12, move: 12, esquiva: 6, aparar: null, bloqueio: null, rd: 4,
        attacks: [{ n: 'Ataque natural', nh: 12, e: '1D-4', t: '' }], note: 'DP 2, RD 4. Alcance C. Tamanho 1-3 hex. 9–680 kg. Tem regras especiais no livro.' },
    { k: 'b_seal', name: 'Foca', src: 'Bestiary, pág. 25', book: 'bestiary', cat: 'Animais selvagens', hab: ["Água doce", "Mar"], ST: 18, DX: 12, IQ: 5, HT: 14, pv: 24, speed: 6, move: 6, esquiva: 6, aparar: null, bloqueio: null, rd: 1,
        attacks: [{ n: 'Ataque natural', nh: 12, e: '1D-3', t: 'corte' }], note: 'DP 0, RD 1. Alcance C. Tamanho 1-3 hex. Tem regras especiais no livro.' },
    { k: 'b_shagamaw', name: 'Shagamaw', src: 'Bestiary, pág. 62', book: 'bestiary', cat: 'Lendários', hab: ["Floresta"], ST: 14, DX: 15, IQ: 4, HT: 11, speed: 11, move: 11, esquiva: 7, aparar: null, bloqueio: null, rd: 0,
        attacks: [{ n: 'Especial (ver livro)', nh: 15, e: '—', t: '' }], note: 'DP 0, RD 0. Alcance –. Tamanho 1 hex. 68–91 kg. Ataque especial: veja o livro.' },
    { k: 'b_shark_great_white', name: 'Tubarão-branco', src: 'Bestiary, pág. 30', book: 'bestiary', cat: 'Animais selvagens', hab: ["Mar"], ST: 45, DX: 12, IQ: 3, HT: 12, pv: 40, speed: 9, move: 9, esquiva: 6, aparar: null, bloqueio: null, rd: 1,
        attacks: [{ n: 'Ataque natural', nh: 12, e: '2D+1', t: 'corte' }], note: 'DP 1, RD 1. Alcance C. Tamanho 5-10 hex.' },
    { k: 'b_shark_med_fw', name: 'Tubarão médio (e de água doce)', src: 'Bestiary, pág. 30', book: 'bestiary', cat: 'Animais selvagens', hab: ["Mar"], ST: 27, DX: 13, IQ: 3, HT: 12, pv: 22, speed: 9, move: 9, esquiva: 6, aparar: null, bloqueio: null, rd: 1,
        attacks: [{ n: 'Ataque natural', nh: 13, e: '2D-2', t: 'corte' }], note: 'DP 1, RD 1. Alcance C. Tamanho 3-5 hex.' },
    { k: 'b_sheep', name: 'Ovelha', src: 'Bestiary, pág. 42', book: 'bestiary', cat: 'Domésticos', hab: ["Doméstico"], ST: 12, DX: 13, IQ: 4, HT: 15, pv: 7, speed: 8, move: 8, esquiva: 6, aparar: null, bloqueio: null, rd: 1,
        attacks: [{ n: 'Ataque natural', nh: 13, e: '1D-3', t: 'cont' }], note: 'DP 2, RD 1. Alcance C. Tamanho 1 hex.' },
    { k: 'b_skunk', name: 'Gambá (cangambá)', src: 'Bestiary, pág. 31', book: 'bestiary', cat: 'Animais selvagens', hab: ["Deserto", "Floresta", "Planície"], ST: 4, DX: 14, IQ: 4, HT: 12, pv: 4, speed: 3, move: 3, esquiva: 5, aparar: null, bloqueio: null, rd: 0,
        attacks: [{ n: 'Especial (ver livro)', nh: 14, e: '—', t: '' }], note: 'DP 0, RD 0. Alcance R, C. Tamanho <1 hex. Ataque especial: veja o livro.' },
    { k: 'b_sloth', name: 'Preguiça', src: 'Bestiary, pág. 31', book: 'bestiary', cat: 'Animais selvagens', hab: ["Floresta", "Selva"], ST: 8, DX: 11, IQ: 5, HT: 13, pv: 10, speed: 9, move: 9, esquiva: 7, aparar: null, bloqueio: null, rd: 1,
        attacks: [{ n: 'Ataque natural', nh: 11, e: '1D+1', t: 'corte' }], note: 'DP 1, RD 1. Alcance C. Tamanho 1 hex.' },
    { k: 'b_snake_constrictor', name: 'Serpente constritora', src: 'Bestiary, pág. 32', book: 'bestiary', cat: 'Animais selvagens', hab: ["Água doce", "Selva", "Planície", "Pântano"], ST: 18, DX: 13, IQ: 3, HT: 15, pv: 22, speed: 3, move: 3, esquiva: 6, aparar: null, bloqueio: null, rd: 0,
        attacks: [{ n: 'Especial (ver livro)', nh: 13, e: '—', t: '' }], note: 'DP 0, RD 0. Alcance C. Tamanho 5-11 hex. Ataque especial: veja o livro.' },
    { k: 'b_snake_poisonous', name: 'Serpente venenosa', src: 'Bestiary, pág. 32', book: 'bestiary', cat: 'Animais selvagens', hab: ["Deserto", "Floresta"], ST: 8, DX: 13, IQ: 3, HT: 15, pv: 11, speed: 3, move: 3, esquiva: 6, aparar: null, bloqueio: null, rd: 0,
        attacks: [{ n: 'Especial (ver livro)', nh: 13, e: '—', t: '' }], note: 'DP 0, RD 0. Alcance C. Tamanho <1 a 4 hex. Ataque especial: veja o livro.' },
    { k: 'b_snolligoster', name: 'Snolligoster', src: 'Bestiary, pág. 62', book: 'bestiary', cat: 'Lendários', hab: ["Água doce", "Pântano"], ST: 16, DX: 13, IQ: 3, HT: 13, pv: 16, speed: 4, move: 4, esquiva: 6, aparar: null, bloqueio: null, rd: 2,
        attacks: [{ n: 'Ataque natural', nh: 13, e: '1D+2', t: 'perf' }], note: 'DP 2, RD 2. Alcance C. Tamanho 3 hex. Tem regras especiais no livro.' },
    { k: 'b_spider', name: 'Aranha', src: 'Bestiary, pág. 33', book: 'bestiary', cat: 'Animais selvagens', hab: ["Deserto", "Floresta", "Montanha", "Subterrâneo"], ST: 1, DX: 13, IQ: 2, HT: 13, pv: 1, speed: 2, move: 2, esquiva: 2, aparar: null, bloqueio: null, rd: 0,
        attacks: [{ n: 'Especial (ver livro)', nh: 13, e: '—', t: '' }], note: 'DP 0, RD 0. Alcance C. Tamanho <1 hex. Ataque especial: veja o livro.' },
    { k: 'b_spider_giant', name: 'Aranha gigante', src: 'Bestiary, pág. 68', book: 'bestiary', cat: 'Especulativos', hab: ["Floresta", "Selva", "Pântano", "Subterrâneo"], ST: 26, DX: 15, IQ: 2, HT: 14, pv: 22, speed: 8, move: 8, esquiva: 7, aparar: null, bloqueio: null, rd: 2,
        attacks: [{ n: 'Especial (ver livro)', nh: 15, e: '—', t: '' }], note: 'DP 2, RD 2. Alcance C. Tamanho 1-7 hex. Ataque especial: veja o livro.' },
    { k: 'b_squid', name: 'Lula', src: 'Bestiary, pág. 33', book: 'bestiary', cat: 'Animais selvagens', hab: ["Mar"], ST: 2, DX: 14, IQ: 4, HT: 14, pv: 3, speed: 25, move: 25, esquiva: 10, aparar: null, bloqueio: null, rd: 0,
        attacks: [{ n: 'Especial (ver livro)', nh: 14, e: '—', t: '' }], note: 'DP 0, RD 0. Alcance *. Tamanho <1 hex. Ataque especial: veja o livro.' },
    { k: 'b_squid_giant', name: 'Lula gigante', src: 'Bestiary, pág. 33', book: 'bestiary', cat: 'Animais selvagens', hab: ["Mar"], ST: 60, DX: 13, IQ: 4, HT: 15, pv: 125, speed: 15, move: 15, esquiva: 7, aparar: null, bloqueio: null, rd: 0,
        attacks: [{ n: 'Ataque natural', nh: 13, e: '1D-3', t: 'corte' }], note: 'DP 0, RD 0. Alcance C, 1-20. Tamanho 40-250 hex. Tem regras especiais no livro.' },
    { k: 'b_stegosaurus', name: 'Estegossauro', src: 'Bestiary, pág. 55', book: 'bestiary', cat: 'Pré-históricos', hab: ["Floresta", "Planície", "Pântano"], ST: 62, DX: 9, IQ: 3, HT: 15, pv: 58, speed: 4, move: 4, esquiva: 4, aparar: null, bloqueio: null, rd: 4,
        attacks: [{ n: 'Ataque natural', nh: 9, e: '4D', t: 'perf' }], note: 'DP 2, RD 4. Alcance 1, 2. Tamanho 12+ hex. Tem regras especiais no livro.' },
    { k: 'b_stingray', name: 'Arraia', src: 'Bestiary, pág. 34', book: 'bestiary', cat: 'Animais selvagens', hab: ["Mar"], ST: 6, DX: 13, IQ: 3, HT: 14, pv: 12, speed: 3, move: 3, esquiva: 6, aparar: null, bloqueio: null, rd: 0,
        attacks: [{ n: 'Especial (ver livro)', nh: 13, e: '—', t: '' }], note: 'DP 0, RD 0. Alcance C, 1. Tamanho 1-19 hex. Ataque especial: veja o livro.' },
    { k: 'b_strong_toad', name: 'Sapo-forte', src: 'Bestiary, pág. 63', book: 'bestiary', cat: 'Lendários', hab: ["Pântano"], ST: 2, DX: 8, IQ: 3, HT: 12, pv: 3, speed: 1, move: 1, esquiva: 4, aparar: null, bloqueio: null, rd: 8,
        attacks: [{ n: 'Especial (ver livro)', nh: 8, e: '—', t: '' }], note: 'DP 3, RD 8. Alcance R. Tamanho <1 hex. Ataque especial: veja o livro.' },
    { k: 'b_swamp_ghost', name: 'Fantasma-do-pântano', src: 'Bestiary, pág. 69', book: 'bestiary', cat: 'Especulativos', hab: ["Pântano"], ST: 18, DX: 14, IQ: 5, HT: 14, speed: 10, move: 10, esquiva: 7, aparar: null, bloqueio: null, rd: 1,
        attacks: [{ n: 'Ataque natural', nh: 14, e: '1D', t: 'corte' }], note: 'DP 1, RD 1. Alcance C. Tamanho 2 hex. Tem regras especiais no livro.' },
    { k: 'b_tapir', name: 'Anta', src: 'Bestiary, pág. 34', book: 'bestiary', cat: 'Animais selvagens', hab: ["Selva"], ST: 24, DX: 10, IQ: 4, HT: 12, pv: 22, speed: 5, move: 5, esquiva: 5, aparar: null, bloqueio: null, rd: 1,
        attacks: [{ n: 'Ataque natural', nh: 10, e: '1D-1', t: 'cont' }], note: 'DP 1, RD 1. Alcance C. Tamanho 2 hex.' },
    { k: 'b_tarantula', name: 'Tarântula', src: 'Bestiary, pág. 34', book: 'bestiary', cat: 'Animais selvagens', hab: ["Deserto", "Floresta", "Selva", "Montanha", "Planície"], ST: 1, DX: 12, IQ: 2, HT: 13, pv: 1, speed: 3, move: 3, esquiva: 7, aparar: null, bloqueio: null, rd: 0,
        attacks: [{ n: 'Especial (ver livro)', nh: 12, e: '—', t: '' }], note: 'DP 0, RD 0. Alcance C. Tamanho <1 hex. Ataque especial: veja o livro.' },
    { k: 'b_tasmanian_devil', name: 'Diabo-da-tasmânia', src: 'Bestiary, pág. 35', book: 'bestiary', cat: 'Animais selvagens', hab: ["Floresta", "Montanha"], ST: 5, DX: 13, IQ: 4, HT: 15, pv: 9, speed: 4, move: 4, esquiva: 6, aparar: null, bloqueio: null, rd: 0,
        attacks: [{ n: 'Ataque natural', nh: 13, e: '1D-2', t: 'corte' }], note: 'DP 0, RD 0. Alcance C. Tamanho 1 hex.' },
    { k: 'b_tazelwurm', name: 'Tazelwurm', src: 'Bestiary, pág. 63', book: 'bestiary', cat: 'Lendários', hab: ["Montanha"], ST: 1, DX: 13, IQ: 3, HT: 14, pv: 4, speed: 18, move: 18, esquiva: 9, aparar: null, bloqueio: null, rd: 0,
        attacks: [{ n: 'Especial (ver livro)', nh: 13, e: '—', t: '' }], note: 'DP 0, RD 0. Alcance C. Tamanho <1 hex. Ataque especial: veja o livro.' },
    { k: 'b_terror_cat', name: 'Gato-do-terror', src: 'Bestiary, pág. 55', book: 'bestiary', cat: 'Pré-históricos', hab: ["Planície"], ST: 13, DX: 12, IQ: 4, HT: 15, pv: 18, speed: 6, move: 6, esquiva: 6, aparar: null, bloqueio: null, rd: 2,
        attacks: [{ n: 'Ataque natural', nh: 12, e: '1D+2', t: 'perf' }], note: 'DP 1, RD 2. Alcance C. Tamanho 1-2 hex.' },
    { k: 'b_tiger', name: 'Tigre', src: 'Bestiary, pág. 35', book: 'bestiary', cat: 'Animais selvagens', hab: ["Floresta"], ST: 38, DX: 14, IQ: 4, HT: 15, pv: 22, speed: 10, move: 10, esquiva: 7, aparar: null, bloqueio: null, rd: 1,
        attacks: [{ n: 'Ataque natural', nh: 14, e: '2D', t: 'corte' }], note: 'DP 1, RD 1. Alcance C. Tamanho 2 hex.' },
    { k: 'b_tortoise_giant', name: 'Jabuti gigante', src: 'Bestiary, pág. 36', book: 'bestiary', cat: 'Animais selvagens', hab: ["Planície"], ST: 20, DX: 7, IQ: 3, HT: 11, pv: 15, speed: 0, move: 0, esquiva: 0, aparar: null, bloqueio: null, rd: 5,
        attacks: [{ n: 'Ataque natural', nh: 7, e: '1D-2', t: 'corte' }], note: 'DP 2, RD 5. Alcance C. Tamanho 1-2 hex. Tem regras especiais no livro.' },
    { k: 'b_triceratops', name: 'Tricerátops', src: 'Bestiary, pág. 55', book: 'bestiary', cat: 'Pré-históricos', hab: ["Planície"], ST: 200, DX: 12, IQ: 3, HT: 17, pv: 62, speed: 10, move: 10, esquiva: 6, aparar: null, bloqueio: null, rd: 2,
        attacks: [{ n: 'Ataque natural', nh: 12, e: '5D', t: 'perf' }], note: 'DP 2, RD 2. Alcance C. Tamanho 15+ hex. Tem regras especiais no livro.' },
    { k: 'b_tripodero', name: 'Tripodero', src: 'Bestiary, pág. 64', book: 'bestiary', cat: 'Lendários', hab: ["Deserto", "Floresta"], ST: 11, DX: 14, IQ: 4, HT: 12, speed: 12, move: 12, esquiva: 7, aparar: null, bloqueio: null, rd: 1,
        attacks: [{ n: 'Ataque natural', nh: 14, e: '1D+1', t: 'cont' }], note: 'DP 1, RD 1. Alcance R, C. Tamanho 3 hex. Tem regras especiais no livro.' },
    { k: 'b_tyrannosaurus', name: 'Tiranossauro', src: 'Bestiary, pág. 56', book: 'bestiary', cat: 'Pré-históricos', hab: ["Floresta", "Planície"], ST: 125, DX: 14, IQ: 3, HT: 15, pv: 65, speed: 17, move: 17, esquiva: 7, aparar: null, bloqueio: null, rd: 3,
        attacks: [{ n: 'Ataque natural', nh: 14, e: '5D+2', t: 'perf' }], note: 'DP 2, RD 3. Alcance C, 1, 2. Tamanho 13+ hex.' },
    { k: 'b_velociraptor', name: 'Velocirraptor', src: 'Bestiary, pág. 56', book: 'bestiary', cat: 'Pré-históricos', hab: ["Floresta", "Planície"], ST: 8, DX: 15, IQ: 4, HT: 12, pv: 6, speed: 15, move: 15, esquiva: 7, aparar: null, bloqueio: null, rd: 1,
        attacks: [{ n: 'Ataque natural', nh: 15, e: '1D-1', t: 'perf' }], note: 'DP 0, RD 1. Alcance C, 1. Tamanho 1-2 hex.' },
    { k: 'b_venus_flytrap_giant', name: 'Dioneia gigante', src: 'Bestiary, pág. 69', book: 'bestiary', cat: 'Especulativos', hab: ["Pântano"], ST: 18, DX: 14, IQ: 1, HT: 10, pv: 20, speed: 0, move: 0, esquiva: 0, aparar: null, bloqueio: null, rd: 4,
        attacks: [{ n: 'Especial (ver livro)', nh: 14, e: '—', t: '' }], note: 'DP 0, RD 4. Alcance C, 1-3. Tamanho 1 hex. Ataque especial: veja o livro.' },
    { k: 'b_vulture', name: 'Abutre', src: 'Bestiary, pág. 36', book: 'bestiary', cat: 'Animais selvagens', hab: ["Deserto"], ST: 4, DX: 13, IQ: 4, HT: 13, pv: 5, speed: 7, move: 7, esquiva: 7, aparar: null, bloqueio: null, rd: 0,
        attacks: [{ n: 'Ataque natural', nh: 13, e: '1D-4', t: 'corte' }], note: 'DP 0, RD 0. Alcance C. Tamanho 1 hex. Tem regras especiais no livro.' },
    { k: 'b_walrus', name: 'Morsa', src: 'Bestiary, pág. 25', book: 'bestiary', cat: 'Animais selvagens', hab: ["Ártico", "Mar"], ST: 32, DX: 10, IQ: 5, HT: 14, pv: 20, speed: 6, move: 6, esquiva: 5, aparar: null, bloqueio: null, rd: 2,
        attacks: [{ n: 'Ataque natural', nh: 10, e: '1D+1', t: 'perf' }], note: 'DP 1, RD 2. Alcance C. Tamanho 3 hex. 91–352 kg. Tem regras especiais no livro.' },
    { k: 'b_water_buffalo', name: 'Búfalo-asiático', src: 'Bestiary, pág. 42', book: 'bestiary', cat: 'Domésticos', hab: ["Doméstico"], ST: 62, DX: 9, IQ: 4, HT: 14, speed: 7, move: 7, esquiva: 4, aparar: null, bloqueio: null, rd: 1,
        attacks: [{ n: 'Ataque natural', nh: 9, e: '1D+2', t: 'perf' }], note: 'DP 1, RD 1. Alcance C. Tamanho 3 hex. 680–907 kg. Tem regras especiais no livro.' },
    { k: 'b_whale', name: 'Baleia', src: 'Bestiary, pág. 37', book: 'bestiary', cat: 'Animais selvagens', hab: ["Água doce", "Mar"], ST: 100, DX: 13, IQ: 8, HT: 14, pv: 45, speed: 10, move: 10, esquiva: 7, aparar: null, bloqueio: null, rd: 10,
        attacks: [{ n: 'Especial (ver livro)', nh: 13, e: '—', t: '' }], note: 'DP 4, RD 10. Alcance C, 1-7. Tamanho 3-35 hex. Ataque especial: veja o livro.' },
    { k: 'b_whirling_whimpus', name: 'Whirling Whimpus', src: 'Bestiary, pág. 64', book: 'bestiary', cat: 'Lendários', hab: ["Floresta"], ST: 16, DX: 14, IQ: 3, HT: 14, speed: 0, move: 0, esquiva: 0, aparar: null, bloqueio: null, rd: 1,
        attacks: [{ n: 'Ataque natural', nh: 14, e: '3D', t: 'cont' }], note: 'DP 7, RD 1. Alcance C, 1. Tamanho 1 hex. Tem regras especiais no livro.' },
    { k: 'b_wild_boar', name: 'Javali', src: 'Bestiary, pág. 37', book: 'bestiary', cat: 'Animais selvagens', hab: ["Floresta"], ST: 22, DX: 14, IQ: 6, HT: 15, pv: 22, speed: 8, move: 8, esquiva: 7, aparar: null, bloqueio: null, rd: 2,
        attacks: [{ n: 'Ataque natural', nh: 14, e: '1D+1', t: 'corte' }], note: 'DP 1, RD 2. Alcance C. Tamanho 2 hex. 91–181 kg. Tem regras especiais no livro.' },
    { k: 'b_wisent', name: 'Bisão-europeu', src: 'Bestiary, pág. 57', book: 'bestiary', cat: 'Lendários', hab: ["Floresta", "Planície"], ST: 59, DX: 10, IQ: 4, HT: 15, pv: 22, speed: 13, move: 13, esquiva: 6, aparar: null, bloqueio: null, rd: 2,
        attacks: [{ n: 'Ataque natural', nh: 10, e: '1D', t: 'perf' }], note: 'DP 1, RD 2. Alcance C. Tamanho 3-4 hex. 454–1361 kg. Tem regras especiais no livro.' },
    { k: 'b_wolf', name: 'Lobo', src: 'Bestiary, pág. 38', book: 'bestiary', cat: 'Animais selvagens', hab: ["Ártico", "Floresta", "Montanha", "Planície"], ST: 9, DX: 14, IQ: 5, HT: 12, speed: 9, move: 9, esquiva: 7, aparar: null, bloqueio: null, rd: 1,
        attacks: [{ n: 'Ataque natural', nh: 14, e: '1D-2', t: 'corte' }], note: 'DP 1, RD 1. Alcance C. Tamanho 1 hex.' },
    { k: 'b_wolverine', name: 'Carcaju', src: 'Bestiary, pág. 38', book: 'bestiary', cat: 'Animais selvagens', hab: ["Ártico", "Floresta", "Montanha"], ST: 11, DX: 12, IQ: 5, HT: 11, speed: 8, move: 8, esquiva: 6, aparar: null, bloqueio: null, rd: 2,
        attacks: [{ n: 'Ataque natural', nh: 12, e: '1D-2', t: 'corte' }], note: 'DP 1, RD 2. Alcance C. Tamanho 1 hex.' },
    { k: 'b_wolverine_pleistocene', name: 'Carcaju do Pleistoceno', src: 'Bestiary, pág. 57', book: 'bestiary', cat: 'Lendários', hab: ["Ártico", "Floresta", "Montanha"], ST: 14, DX: 12, IQ: 5, HT: 13, speed: 8, move: 8, esquiva: 6, aparar: null, bloqueio: null, rd: 2,
        attacks: [{ n: 'Ataque natural', nh: 12, e: '1D-1', t: 'corte' }], note: 'DP 2, RD 2. Alcance C. Tamanho 1 hex.' },
    { k: 'b_woolly_rhinoceros', name: 'Rinoceronte-lanudo', src: 'Bestiary, pág. 57', book: 'bestiary', cat: 'Lendários', hab: ["Ártico"], ST: 135, DX: 11, IQ: 4, HT: 17, pv: 44, speed: 13, move: 13, esquiva: 6, aparar: null, bloqueio: null, rd: 3,
        attacks: [{ n: 'Ataque natural', nh: 11, e: '2D+1', t: 'cont' }], note: 'DP 3, RD 3. Alcance C, 1. Tamanho 10 hex. Tem regras especiais no livro.' },
    { k: 'b_yeti', name: 'Yeti', src: 'Bestiary, pág. 65', book: 'bestiary', cat: 'Especulativos', hab: ["Ártico", "Montanha"], ST: 18, DX: 12, IQ: 8, HT: 10, pv: 20, speed: 7, move: 7, esquiva: 7, aparar: null, bloqueio: null, rd: 3,
        attacks: [{ n: 'Ataque natural', nh: 12, e: '3D', t: 'cont' }], note: 'DP 2, RD 3. Alcance C. Tamanho 1 hex.' },
    /* ----- GURPS Fantasy Bestiary (3ª ed.). Atributos na média da faixa do livro; DP, alcance, tamanho, peso e origem na nota. A pág. 72 falta no PDF escaneado: Spoilers e Strix vêm da tabela do fim do livro. ----- */
    { k: 'fb_afanc', name: 'Afanc', src: 'Fantasy Bestiary, pág. 6', book: 'fantasy_bestiary', cat: 'Criaturas fantásticas', hab: ["Água doce"], ST: 90, DX: 9, IQ: 3, HT: 14, pv: 85, speed: 3, move: 3, esquiva: 4, aparar: null, bloqueio: null, rd: 5,
        attacks: [{ n: 'Ataque natural', nh: 9, e: '4D+2', t: 'corte' }], note: 'DP 3, RD 5. Alcance C-2. Tamanho 40 hex. 48 t. Origem: mito e lenda (Galês).' },
    { k: 'fb_ahuizotl', name: 'Ahuizotl', src: 'Fantasy Bestiary, pág. 6', book: 'fantasy_bestiary', cat: 'Criaturas fantásticas', hab: ["Selva", "Água doce"], ST: 16, DX: 16, IQ: 7, HT: 15, speed: 8, move: 8, esquiva: 9, aparar: null, bloqueio: null, rd: 3,
        attacks: [{ n: 'Ataque natural', nh: 16, e: '1D', t: 'corte' }], note: 'DP 2, RD 3. Alcance C,1. Tamanho 1 hex. 64 kg. Origem: mito e lenda (Asteca). Tem regras especiais no livro.' },
    { k: 'fb_aigamuxa', name: 'Aigamuxa', src: 'Fantasy Bestiary, pág. 7', book: 'fantasy_bestiary', cat: 'Criaturas fantásticas', hab: ["Selva"], ST: 45, DX: 12, IQ: 6, HT: 12, pv: 40, speed: 5, move: 5, esquiva: 6, aparar: null, bloqueio: null, rd: 2,
        attacks: [{ n: 'Ataque natural', nh: 12, e: '5D', t: 'cont' }], note: 'DP 1, RD 2. Alcance C-2. Tamanho 1 hex. 454 kg. Origem: mito e lenda (Khoikhoi).' },
    { k: 'fb_al', name: 'Al', src: 'Fantasy Bestiary, pág. 7', book: 'fantasy_bestiary', cat: 'Criaturas fantásticas', hab: ["Água doce"], ST: 45, DX: 13, IQ: 3, HT: 14, pv: 60, speed: 7, move: 7, esquiva: 7, aparar: null, bloqueio: null, rd: 4,
        attacks: [{ n: 'Ataque natural', nh: 13, e: '3D+1', t: 'perf' }], note: 'DP 2, RD 4. Alcance C. Tamanho 2 hex. 408 kg. Origem: mito e lenda (Armênia). Tem regras especiais no livro.' },
    { k: 'fb_amarok', name: 'Amarok', src: 'Fantasy Bestiary, pág. 7', book: 'fantasy_bestiary', cat: 'Criaturas fantásticas', hab: ["Ártico", "Planície"], ST: 38, DX: 12, IQ: 5, HT: 13, pv: 45, speed: 9, move: 9, esquiva: 7, aparar: null, bloqueio: null, rd: 2,
        attacks: [{ n: 'Ataque natural', nh: 12, e: '2D', t: 'corte' }], note: 'DP 2, RD 2. Alcance C. Tamanho 3 hex. 544 kg. Origem: mito e lenda (Esquimó).' },
    { k: 'fb_amikiri', name: 'Amikiri', src: 'Fantasy Bestiary, pág. 8', book: 'fantasy_bestiary', cat: 'Criaturas fantásticas', hab: [], ST: 8, DX: 14, IQ: 5, HT: 14, pv: 6, speed: 8, move: 8, esquiva: 8, aparar: null, bloqueio: null, rd: 5,
        attacks: [{ n: 'Ataque natural', nh: 14, e: '1D-3', t: 'corte' }], note: 'DP 4, RD 5. Alcance C. Tamanho 1 hex. 11 kg. Origem: mito e lenda (Japão). Tem regras especiais no livro.' },
    { k: 'fb_ammit', name: 'Ammit', src: 'Fantasy Bestiary, pág. 8', book: 'fantasy_bestiary', cat: 'Criaturas fantásticas', hab: ["Água doce"], ST: 80, DX: 12, IQ: 4, HT: 16, pv: 25, speed: 5, move: 5, esquiva: 4, aparar: null, bloqueio: null, rd: 3,
        attacks: [{ n: 'Ataque natural', nh: 12, e: '4D', t: 'corte' }], note: 'DP 2, RD 3. Alcance C. Tamanho 6 hex. 1–2 t. Origem: mito e lenda (Egito).' },
    { k: 'fb_ant_lion_giant', name: 'Formiga-leão gigante', src: 'Fantasy Bestiary, pág. 8', book: 'fantasy_bestiary', cat: 'Criaturas fantásticas', hab: ["Deserto", "Planície"], ST: 30, DX: 13, IQ: 3, HT: 16, speed: 5, move: 5, esquiva: 6, aparar: null, bloqueio: null, rd: 3,
        attacks: [{ n: 'Ataque natural', nh: 13, e: '1D+2', t: 'corte' }], note: 'DP 3, RD 3. Alcance C. Tamanho 3 hex. 136 kg. Origem: criação de fantasia.' },
    { k: 'fb_apophis', name: 'Apophis', src: 'Fantasy Bestiary, pág. 9', book: 'fantasy_bestiary', cat: 'Criaturas fantásticas', hab: ["Água doce"], ST: 12, DX: 11, IQ: 6, HT: 15, pv: 24, speed: 5, move: 5, esquiva: 7, aparar: null, bloqueio: null, rd: 2,
        attacks: [{ n: 'Ataque natural', nh: 11, e: '1D+2', t: 'corte' }], note: 'DP 1, RD 2. Alcance C,1. Tamanho 7 hex. 227 kg. Origem: mito e lenda (Egito). Tem regras especiais no livro.' },
    { k: 'fb_arctic_mole', name: 'Toupeira ártica', src: 'Fantasy Bestiary, pág. 10', book: 'fantasy_bestiary', cat: 'Criaturas fantásticas', hab: ["Ártico"], ST: 50, DX: 8, IQ: 3, HT: 15, pv: 30, speed: 3, move: 3, esquiva: 4, aparar: null, bloqueio: null, rd: 2,
        attacks: [{ n: 'Ataque natural', nh: 8, e: '2D', t: 'corte' }], note: 'DP 3, RD 2. Alcance C. Tamanho 4 hex. 1–2 t. Origem: mito e lenda (China).' },
    { k: 'fb_aspidochelone', name: 'Aspidochelone', src: 'Fantasy Bestiary, pág. 10', book: 'fantasy_bestiary', cat: 'Criaturas fantásticas', hab: ["Mar"], ST: 300, DX: 8, IQ: 5, HT: 17, pv: 300, speed: 5, move: 5, esquiva: 0, aparar: null, bloqueio: null, rd: 7,
        attacks: [{ n: 'Especial (ver livro)', nh: 8, e: '—', t: '' }], note: 'DP 4, RD 7. Alcance C. Tamanho 50+ hex. 70 t. Origem: mito e lenda (Europa). Ataque especial: veja o livro.' },
    { k: 'fb_assassin_bug_giant', name: 'Percevejo-assassino gigante', src: 'Fantasy Bestiary, pág. 10', book: 'fantasy_bestiary', cat: 'Criaturas fantásticas', hab: ["Floresta", "Selva", "Planície"], ST: 16, DX: 14, IQ: 3, HT: 12, speed: 9, move: 9, esquiva: 7, aparar: null, bloqueio: null, rd: 2,
        attacks: [{ n: 'Especial (ver livro)', nh: 14, e: '—', t: '' }], note: 'DP 2, RD 2. Alcance C. Tamanho 1 hex. 57 kg. Origem: criação de fantasia. Ataque especial: veja o livro.' },
    { k: 'fb_atdlit', name: 'Atdlit', src: 'Fantasy Bestiary, pág. 10', book: 'fantasy_bestiary', cat: 'Criaturas fantásticas', hab: ["Ártico", "Subterrâneo"], ST: 25, DX: 12, IQ: 4, HT: 12, pv: 25, speed: 6, move: 6, esquiva: 7, aparar: null, bloqueio: null, rd: 2,
        attacks: [{ n: 'Ataque natural', nh: 12, e: '5D', t: 'cont' }], note: 'DP 2, RD 2. Alcance C-2. Tamanho 1 hex. 272 kg. Origem: mito e lenda (Esquimó). Tem regras especiais no livro.' },
    { k: 'fb_athol', name: 'Athol', src: 'Fantasy Bestiary, pág. 11', book: 'fantasy_bestiary', cat: 'Criaturas fantásticas', hab: ["Subterrâneo", "Selva"], ST: 9, DX: 13, IQ: 4, HT: 13, speed: 14, move: 14, esquiva: 7, aparar: null, bloqueio: null, rd: 1,
        attacks: [{ n: 'Ataque natural', nh: 13, e: '1D-1', t: 'corte' }], note: 'DP 2, RD 1. Alcance C. Tamanho 1 hex. 39–57 kg. Origem: mito e lenda (Indonésia). Tem regras especiais no livro.' },
    { k: 'fb_basilisk', name: 'Basilisco', src: 'Fantasy Bestiary, pág. 11', book: 'fantasy_bestiary', cat: 'Criaturas fantásticas', hab: ["Deserto"], ST: 3, DX: 12, IQ: 3, HT: 12, pv: 4, speed: 4, move: 4, esquiva: 7, aparar: null, bloqueio: null, rd: 0,
        attacks: [{ n: 'Especial (ver livro)', nh: 12, e: '—', t: '' }], note: 'DP 1, RD 0. Alcance R. Tamanho 1 hex. 0–1 kg. Origem: mito e lenda (Europa). Ataque especial: veja o livro.' },
    { k: 'fb_big_owl', name: 'Grande Coruja', src: 'Fantasy Bestiary, pág. 12', book: 'fantasy_bestiary', cat: 'Criaturas fantásticas', hab: ["Montanha", "Deserto", "Planície"], ST: 100, DX: 13, IQ: 8, HT: 13, pv: 80, speed: 12, move: 12, esquiva: 7, aparar: null, bloqueio: null, rd: 5,
        attacks: [{ n: 'Ataque natural', nh: 13, e: '5D', t: 'perf' }], note: 'DP 3, RD 5. Alcance R, C, 1. Tamanho 7 hex. 907 kg. Origem: mito e lenda (Apache). Tem regras especiais no livro.' },
    { k: 'fb_bird_bear', name: 'Ave-urso', src: 'Fantasy Bestiary, pág. 12', book: 'fantasy_bestiary', cat: 'Criaturas fantásticas', hab: ["Ártico", "Montanha", "Planície"], ST: 30, DX: 13, IQ: 5, HT: 15, pv: 25, speed: 10, move: 10, esquiva: 7, aparar: null, bloqueio: null, rd: 2,
        attacks: [{ n: 'Ataque natural', nh: 13, e: '1D+2', t: 'corte' }], note: 'DP 2, RD 2. Alcance C,1. Tamanho 3 hex. 680 kg. Origem: mito e lenda (Islândia). Tem regras especiais no livro.' },
    { k: 'fb_bloodbeast', name: 'Fera de sangue', src: 'Fantasy Bestiary, pág. 12', book: 'fantasy_bestiary', cat: 'Criaturas fantásticas', hab: ["Montanha", "Floresta", "Pântano"], ST: 33, DX: 14, IQ: 4, HT: 13, pv: 20, speed: 8, move: 8, esquiva: 7, aparar: null, bloqueio: null, rd: 2,
        attacks: [{ n: 'Ataque natural', nh: 14, e: '2D-1', t: 'corte' }], note: 'DP 2, RD 2. Alcance C,1. Tamanho 1 hex. 318–363 kg. Origem: criação de fantasia. Tem regras especiais no livro.' },
    { k: 'fb_boar_war', name: 'Javali de guerra', src: 'Fantasy Bestiary, pág. 13', book: 'fantasy_bestiary', cat: 'Criaturas fantásticas', hab: ["Deserto"], ST: 32, DX: 12, IQ: 6, HT: 15, pv: 28, speed: 12, move: 12, esquiva: 6, aparar: null, bloqueio: null, rd: 2,
        attacks: [{ n: 'Ataque natural', nh: 12, e: '2D-1', t: 'corte' }], note: 'DP 1, RD 2. Alcance C. Tamanho 2 hex  DX: 12. 318–408 kg. Origem: criação de fantasia. Tem regras especiais no livro.' },
    { k: 'fb_bombardier_beetle_giant', name: 'Besouro-bombardeiro gigante', src: 'Fantasy Bestiary, pág. 13', book: 'fantasy_bestiary', cat: 'Criaturas fantásticas', hab: ["Floresta", "Selva", "Pântano", "Planície"], ST: 14, DX: 11, IQ: 2, HT: 12, speed: 8, move: 8, esquiva: 5, aparar: null, bloqueio: null, rd: 5,
        attacks: [{ n: 'Especial (ver livro)', nh: 11, e: '—', t: '' }], note: 'DP 3, RD 5. Alcance R. Tamanho 2 hex. 91–136 kg. Origem: criação de fantasia. Ataque especial: veja o livro.' },
    { k: 'fb_boobrie', name: 'Boobrie', src: 'Fantasy Bestiary, pág. 13', book: 'fantasy_bestiary', cat: 'Criaturas fantásticas', hab: ["Água doce", "Planície", "Montanha", "Pântano"], ST: 38, DX: 14, IQ: 5, HT: 15, pv: 25, speed: 16, move: 16, esquiva: 8, aparar: null, bloqueio: null, rd: 1,
        attacks: [{ n: 'Ataque natural', nh: 14, e: '2D', t: 'perf' }], note: 'DP 2, RD 1. Alcance C,1. Tamanho 3 hex. 91–136 kg. Origem: mito e lenda (Escócia). Tem regras especiais no livro.' },
    { k: 'fb_bunyip', name: 'Bunyip', src: 'Fantasy Bestiary, pág. 13', book: 'fantasy_bestiary', cat: 'Criaturas fantásticas', hab: ["Água doce"], ST: 30, DX: 11, IQ: 5, HT: 15, speed: 8, move: 8, esquiva: 6, aparar: null, bloqueio: null, rd: 2,
        attacks: [{ n: 'Ataque natural', nh: 11, e: '1D+2', t: 'corte' }], note: 'DP 1, RD 2. Alcance C. Tamanho 3 hex. 408 kg. Origem: mito e lenda (Aborígene australiano). Tem regras especiais no livro.' },
    { k: 'fb_cactus_cat', name: 'Gato-cacto', src: 'Fantasy Bestiary, pág. 14', book: 'fantasy_bestiary', cat: 'Criaturas fantásticas', hab: ["Deserto", "Montanha"], ST: 22, DX: 14, IQ: 5, HT: 16, speed: 9, move: 9, esquiva: 8, aparar: null, bloqueio: null, rd: 1,
        attacks: [{ n: 'Ataque natural', nh: 14, e: '1D+1', t: 'corte' }], note: 'DP 1, RD 1. Alcance C,1. Tamanho 1-2 hex. 82–136 kg. Origem: mito e lenda (EUA).' },
    { k: 'fb_calchona', name: 'Calchona', src: 'Fantasy Bestiary, pág. 14', book: 'fantasy_bestiary', cat: 'Criaturas fantásticas', hab: ["Montanha"], ST: 14, DX: 12, IQ: 5, HT: 13, speed: 9, move: 9, esquiva: 6, aparar: null, bloqueio: null, rd: 2,
        attacks: [{ n: 'Ataque natural', nh: 12, e: '1D-1', t: 'corte' }], note: 'DP 1, RD 2. Alcance C. Tamanho 2 hex. 68–113 kg. Origem: mito e lenda (indígenas sul-americanos).' },
    { k: 'fb_campchurch', name: 'Campchurch', src: 'Fantasy Bestiary, pág. 15', book: 'fantasy_bestiary', cat: 'Criaturas fantásticas', hab: ["Mar"], ST: 36, DX: 9, IQ: 6, HT: 14, speed: 12, move: 12, esquiva: 6, aparar: null, bloqueio: null, rd: 0,
        attacks: [{ n: 'Ataque natural', nh: 9, e: '2D', t: 'perf' }], note: 'DP 0, RD 0. Alcance C. Tamanho 3 hex. 2–1 t. Origem: mito e lenda (Europa). Tem regras especiais no livro.' },
    { k: 'fb_catoblepas', name: 'Catoblepas', src: 'Fantasy Bestiary, pág. 15', book: 'fantasy_bestiary', cat: 'Criaturas fantásticas', hab: ["Pântano", "Selva", "Água doce"], ST: 35, DX: 10, IQ: 4, HT: 13, pv: 18, speed: 9, move: 9, esquiva: 5, aparar: null, bloqueio: null, rd: 3,
        attacks: [{ n: 'Especial (ver livro)', nh: 10, e: '—', t: '' }], note: 'DP 3, RD 3. Alcance R. Tamanho 3 hex. Ataque especial: veja o livro.' },
    { k: 'fb_caustigus', name: 'Caustigus', src: 'Fantasy Bestiary, pág. 15', book: 'fantasy_bestiary', cat: 'Criaturas fantásticas', hab: ["Pântano"], ST: 15, DX: 14, IQ: 10, HT: 16, speed: 4, move: 4, esquiva: 4, aparar: null, bloqueio: null, rd: 2,
        attacks: [{ n: 'Especial (ver livro)', nh: 14, e: '—', t: '' }], note: 'DP 2, RD 2. Alcance C-2. Tamanho 1 hex. 91 kg. Origem: criação de fantasia (Yrth). Ataque especial: veja o livro.' },
    { k: 'fb_ccoa', name: 'Ccoa', src: 'Fantasy Bestiary, pág. 16', book: 'fantasy_bestiary', cat: 'Criaturas fantásticas', hab: ["Montanha"], ST: 6, DX: 14, IQ: 15, HT: 16, pv: 7, speed: 10, move: 10, esquiva: 8, aparar: null, bloqueio: null, rd: 0,
        attacks: [{ n: 'Especial (ver livro)', nh: 14, e: '—', t: '' }], note: 'DP 0, RD 0. Alcance R,C. Tamanho <1 hex. 14 kg. Origem: mito e lenda (indígenas sul-americanos). Ataque especial: veja o livro.' },
    { k: 'fb_cerastes', name: 'Cerastes', src: 'Fantasy Bestiary, pág. 16', book: 'fantasy_bestiary', cat: 'Criaturas fantásticas', hab: ["Deserto", "Planície"], ST: 16, DX: 14, IQ: 4, HT: 14, speed: 4, move: 4, esquiva: 8, aparar: null, bloqueio: null, rd: 1,
        attacks: [{ n: 'Ataque natural', nh: 14, e: '1D+1', t: 'cont' }], note: 'DP 1, RD 1. Alcance C,1*. Tamanho 3 hex. 45 kg. Origem: mito e lenda (Europa). Tem regras especiais no livro.' },
    { k: 'fb_cerberus', name: 'Cérbero', src: 'Fantasy Bestiary, pág. 17', book: 'fantasy_bestiary', cat: 'Criaturas fantásticas', hab: [], ST: 26, DX: 12, IQ: 5, HT: 14, pv: 25, speed: 9, move: 9, esquiva: 7, aparar: null, bloqueio: null, rd: 4,
        attacks: [{ n: 'Ataque natural', nh: 12, e: '1D+2', t: 'perf' }], note: 'DP 3, RD 4. Alcance C,1. Tamanho 2 hex. 136 kg. Origem: mito e lenda (Grécia). Tem regras especiais no livro.' },
    { k: 'fb_charadrius', name: 'Charadrius', src: 'Fantasy Bestiary, pág. 17', book: 'fantasy_bestiary', cat: 'Criaturas fantásticas', hab: ["Pântano", "Planície", "Floresta"], ST: 4, DX: 12, IQ: 5, HT: 14, pv: 3, speed: 14, move: 14, esquiva: 6, aparar: null, bloqueio: null, rd: 0,
        attacks: [{ n: 'Especial (ver livro)', nh: 12, e: '—', t: '' }], note: 'DP 0, RD 0. Tamanho 1 hex. 14 kg. Origem: mito e lenda (Europa). Ataque especial: veja o livro.' },
    { k: 'fb_chemosit', name: 'Chemosit', src: 'Fantasy Bestiary, pág. 18', book: 'fantasy_bestiary', cat: 'Criaturas fantásticas', hab: ["Selva"], ST: 32, DX: 15, IQ: 5, HT: 15, pv: 22, speed: 9, move: 9, esquiva: 6, aparar: null, bloqueio: null, rd: 1,
        attacks: [{ n: 'Ataque natural', nh: 15, e: '2D-1', t: 'corte' }], note: 'DP 1, RD 1. Alcance C. Tamanho 2 hex. 68–113 kg. Origem: mito e lenda (África).' },
    { k: 'fb_chiang_liang', name: 'Chiang-liang', src: 'Fantasy Bestiary, pág. 18', book: 'fantasy_bestiary', cat: 'Criaturas fantásticas', hab: ["Selva"], ST: 14, DX: 13, IQ: 4, HT: 13, speed: 10, move: 10, esquiva: 6, aparar: null, bloqueio: null, rd: 1,
        attacks: [{ n: 'Especial (ver livro)', nh: 13, e: '—', t: '' }], note: 'DP 1, RD 1. Alcance C. Tamanho 2 hex. 91–136 kg. Origem: mito e lenda (China). Ataque especial: veja o livro.' },
    { k: 'fb_chimera', name: 'Quimera', src: 'Fantasy Bestiary, pág. 18', book: 'fantasy_bestiary', cat: 'Criaturas fantásticas', hab: ["Montanha", "Pântano"], ST: 40, DX: 14, IQ: 5, HT: 15, pv: 32, speed: 10, move: 10, esquiva: 7, aparar: null, bloqueio: null, rd: 2,
        attacks: [{ n: 'Ataque natural', nh: 14, e: '2D+1', t: 'corte' }], note: 'DP 1, RD 2. Alcance R,C,1. Tamanho 2 hex. 726–907 kg. Origem: mito e lenda (Grécia).' },
    { k: 'fb_chnoubis', name: 'Chnoubis', src: 'Fantasy Bestiary, pág. 18', book: 'fantasy_bestiary', cat: 'Criaturas fantásticas', hab: ["Deserto", "Montanha", "Planície"], ST: 32, DX: 14, IQ: 5, HT: 14, pv: 28, speed: 4, move: 4, esquiva: 8, aparar: null, bloqueio: null, rd: 2,
        attacks: [{ n: 'Ataque natural', nh: 14, e: '2D-1', t: 'corte' }], note: 'DP 2, RD 2. Alcance C. Tamanho 8 hex. 136–181 kg. Origem: mito e lenda (Egito). Tem regras especiais no livro.' },
    { k: 'fb_chonchon', name: 'Chonchon', src: 'Fantasy Bestiary, pág. 19', book: 'fantasy_bestiary', cat: 'Criaturas fantásticas', hab: [], ST: 16, DX: 12, IQ: 4, HT: 14, speed: 12, move: 12, esquiva: 6, aparar: null, bloqueio: null, rd: 2,
        attacks: [{ n: 'Ataque natural', nh: 12, e: '1D', t: 'corte' }], note: 'DP 2, RD 2. Alcance C. Tamanho 1 hex. 14 kg. Origem: mito e lenda (indígenas sul-americanos). Tem regras especiais no livro.' },
    { k: 'fb_cockatrice', name: 'Cocatriz', src: 'Fantasy Bestiary, pág. 19', book: 'fantasy_bestiary', cat: 'Criaturas fantásticas', hab: ["Deserto"], ST: 3, DX: 12, IQ: 3, HT: 12, pv: 4, speed: 4, move: 4, esquiva: 7, aparar: null, bloqueio: null, rd: 0,
        attacks: [{ n: 'Especial (ver livro)', nh: 12, e: '—', t: '' }], note: 'DP 1, RD 0. Alcance R. Tamanho 1 hex. 0–1 kg. Origem: mito e lenda (Europa). Ataque especial: veja o livro.' },
    { k: 'fb_crab_giant', name: 'Caranguejo gigante', src: 'Fantasy Bestiary, pág. 20', book: 'fantasy_bestiary', cat: 'Criaturas fantásticas', hab: ["Mar"], ST: 21, DX: 11, IQ: 3, HT: 16, speed: 3, move: 3, esquiva: 5, aparar: null, bloqueio: null, rd: 4,
        attacks: [{ n: 'Especial (ver livro)', nh: 11, e: '—', t: '' }], note: 'DP 3, RD 4. Alcance C,1. Tamanho 7 hex. 1 t. Origem: criação de fantasia. Ataque especial: veja o livro.' },
    { k: 'fb_crocotta', name: 'Crocotta', src: 'Fantasy Bestiary, pág. 20', book: 'fantasy_bestiary', cat: 'Criaturas fantásticas', hab: ["Planície", "Montanha", "Floresta"], ST: 14, DX: 12, IQ: 5, HT: 12, speed: 9, move: 9, esquiva: 6, aparar: null, bloqueio: null, rd: 1,
        attacks: [{ n: 'Ataque natural', nh: 12, e: '1D-1', t: 'corte' }], note: 'DP 1, RD 1. Alcance C. Tamanho 1 hex. 68–91 kg. Origem: mito e lenda (Europa).' },
    { k: 'fb_cushna', name: 'Cushna', src: 'Fantasy Bestiary, pág. 20', book: 'fantasy_bestiary', cat: 'Criaturas fantásticas', hab: ["Planície", "Floresta", "Selva"], ST: 32, DX: 10, IQ: 4, HT: 10, pv: 25, speed: 8, move: 8, esquiva: 0, aparar: null, bloqueio: null, rd: 1,
        attacks: [{ n: 'Ataque natural', nh: 10, e: '2D-1', t: 'corte' }], note: 'DP 1, RD 1. Alcance RC. Tamanho 2 hex. 113–136 kg. Origem: mito e lenda (Índia). Tem regras especiais no livro.' },
    { k: 'fb_dajoji', name: 'Dajoji', src: 'Fantasy Bestiary, pág. 21', book: 'fantasy_bestiary', cat: 'Criaturas fantásticas', hab: [], ST: 40, DX: 14, IQ: 12, HT: 14, pv: 35, speed: 20, move: 20, esquiva: 10, aparar: null, bloqueio: null, rd: 3,
        attacks: [{ n: 'Ataque natural', nh: 14, e: '2D+2', t: 'corte' }], note: 'DP 2, RD 3. Alcance C,1. Tamanho 3 hex. 363–454 kg. Origem: mito e lenda (Iroqueses). Tem regras especiais no livro.' },
    { k: 'fb_delgeth', name: 'Delgeth', src: 'Fantasy Bestiary, pág. 21', book: 'fantasy_bestiary', cat: 'Criaturas fantásticas', hab: ["Planície", "Montanha"], ST: 36, DX: 13, IQ: 4, HT: 18, speed: 18, move: 18, esquiva: 10, aparar: null, bloqueio: null, rd: 2,
        attacks: [{ n: 'Ataque natural', nh: 13, e: '2D', t: 'corte' }], note: 'DP 2, RD 2. Alcance C. Tamanho 4 hex. 544 kg. Origem: mito e lenda (indígenas norte-americanos). Tem regras especiais no livro.' },
    { k: 'fb_dingonek', name: 'Dingonek', src: 'Fantasy Bestiary, pág. 21', book: 'fantasy_bestiary', cat: 'Criaturas fantásticas', hab: ["Água doce"], ST: 48, DX: 12, IQ: 3, HT: 15, pv: 32, speed: 7, move: 7, esquiva: 6, aparar: null, bloqueio: null, rd: 5,
        attacks: [{ n: 'Ataque natural', nh: 12, e: '2D+2', t: 'perf' }], note: 'DP 3, RD 5. Alcance C. Tamanho 4-5 hex. 1–1 t. Origem: mito e lenda (África). Tem regras especiais no livro.' },
    { k: 'fb_djun', name: 'Djun', src: 'Fantasy Bestiary, pág. 21', book: 'fantasy_bestiary', cat: 'Criaturas fantásticas', hab: ["Água doce"], ST: 45, DX: 15, IQ: 4, HT: 14, pv: 38, speed: 5, move: 5, esquiva: 8, aparar: null, bloqueio: null, rd: 2,
        attacks: [{ n: 'Ataque natural', nh: 15, e: '2D+2', t: '' }], note: 'DP 2, RD 2. Alcance C-10. Tamanho 4 hex. 1 t. Origem: mito e lenda (África). Tem regras especiais no livro.' },
    { k: 'fb_dread_stalker', name: 'Espreitador terrível', src: 'Fantasy Bestiary, pág. 22', book: 'fantasy_bestiary', cat: 'Criaturas fantásticas', hab: ["Subterrâneo"], ST: 22, DX: 13, IQ: 4, HT: 16, speed: 8, move: 8, esquiva: 7, aparar: null, bloqueio: null, rd: 1,
        attacks: [{ n: 'Ataque natural', nh: 13, e: '1D+1', t: 'corte' }], note: 'DP 1, RD 1. Alcance C. Tamanho 1 hex. 113 kg. Origem: criação de fantasia.' },
    { k: 'fb_dundubhis', name: 'Dundubhis', src: 'Fantasy Bestiary, pág. 22', book: 'fantasy_bestiary', cat: 'Criaturas fantásticas', hab: ["Selva", "Planície", "Pântano"], ST: 200, DX: 9, IQ: 4, HT: 15, pv: 80, speed: 7, move: 7, esquiva: 0, aparar: null, bloqueio: null, rd: 4,
        attacks: [{ n: 'Ataque natural', nh: 9, e: '2D+1', t: 'cont' }], note: 'DP 3, RD 4. Alcance C. Tamanho 10 hex. 4 t. Origem: mito e lenda (Índia). Tem regras especiais no livro.' },
    { k: 'fb_eagle_giant', name: 'Águia gigante', src: 'Fantasy Bestiary, pág. 22', book: 'fantasy_bestiary', cat: 'Criaturas fantásticas', hab: ["Montanha"], ST: 14, DX: 12, IQ: 5, HT: 13, speed: 14, move: 14, esquiva: 7, aparar: null, bloqueio: null, rd: 1,
        attacks: [{ n: 'Ataque natural', nh: 12, e: '2D-1', t: 'perf' }], note: 'DP 1, RD 1. Alcance C. Tamanho 1 hex. 68–79 kg. Origem: criação de fantasia. Tem regras especiais no livro.' },
    { k: 'fb_echidna_giant', name: 'Equidna gigante', src: 'Fantasy Bestiary, pág. 22', book: 'fantasy_bestiary', cat: 'Criaturas fantásticas', hab: ["Floresta", "Planície", "Selva", "Montanha"], ST: 27, DX: 10, IQ: 4, HT: 15, pv: 32, speed: 4, move: 4, esquiva: 5, aparar: null, bloqueio: null, rd: 5,
        attacks: [{ n: 'Ataque natural', nh: 10, e: '1D+2', t: 'corte' }], note: 'DP 4, RD 5. Alcance C. Tamanho 3 hex. 4–1 t. Origem: criação de fantasia. Tem regras especiais no livro.' },
    { k: 'fb_eer_moonan', name: 'Eer-moonan', src: 'Fantasy Bestiary, pág. 23', book: 'fantasy_bestiary', cat: 'Criaturas fantásticas', hab: ["Planície", "Deserto"], ST: 16, DX: 14, IQ: 5, HT: 14, speed: 7, move: 7, esquiva: 8, aparar: null, bloqueio: null, rd: 2,
        attacks: [{ n: 'Ataque natural', nh: 14, e: '1D', t: 'perf' }], note: 'DP 1, RD 2. Alcance C. Tamanho 2 hex. 113 kg. Origem: mito e lenda (Aborígene australiano).' },
    { k: 'fb_eurynomus', name: 'Eurínomo', src: 'Fantasy Bestiary, pág. 23', book: 'fantasy_bestiary', cat: 'Criaturas fantásticas', hab: [], ST: 26, DX: 12, IQ: 5, HT: 15, pv: 25, speed: 7, move: 7, esquiva: 7, aparar: null, bloqueio: null, rd: 7,
        attacks: [{ n: 'Ataque natural', nh: 12, e: '2D+1', t: 'corte' }], note: 'DP 4, RD 7. Alcance C,1. Tamanho 1 hex. 136–181 kg. Origem: mito e lenda (Grécia). Tem regras especiais no livro.' },
    { k: 'fb_fartalis', name: 'Fartalis', src: 'Fantasy Bestiary, pág. 24', book: 'fantasy_bestiary', cat: 'Criaturas fantásticas', hab: ["Deserto"], ST: 20, DX: 14, IQ: 5, HT: 16, speed: 10, move: 10, esquiva: 8, aparar: null, bloqueio: null, rd: 2,
        attacks: [{ n: 'Ataque natural', nh: 14, e: '1D+1', t: 'corte' }], note: 'DP 1, RD 2. Alcance R,C. Tamanho 2 hex. 68–91 kg. Origem: mito e lenda (Arábia). Tem regras especiais no livro.' },
    { k: 'fb_fideal', name: 'Fideal', src: 'Fantasy Bestiary, pág. 24', book: 'fantasy_bestiary', cat: 'Criaturas fantásticas', hab: ["Água doce"], ST: 16, DX: 12, IQ: 2, HT: 14, speed: 1, move: 1, esquiva: 0, aparar: null, bloqueio: null, rd: 2,
        attacks: [{ n: 'Especial (ver livro)', nh: 12, e: '—', t: '' }], note: 'DP 0, RD 2. Alcance C,1. Tamanho 2 hex. 68 kg. Origem: mito e lenda (Celta). Ataque especial: veja o livro.' },
    { k: 'fb_filsar', name: 'Filsar', src: 'Fantasy Bestiary, pág. 24', book: 'fantasy_bestiary', cat: 'Criaturas fantásticas', hab: [], ST: 18, DX: 13, IQ: 6, HT: 13, pv: 16, speed: 14, move: 14, esquiva: 8, aparar: null, bloqueio: null, rd: 1,
        attacks: [{ n: 'Ataque natural', nh: 13, e: '1D', t: 'corte' }], note: 'DP 1, RD 1. Alcance C,1. Tamanho 1 hex. 91–136 kg. Origem: mito e lenda (Arábia). Tem regras especiais no livro.' },
    { k: 'fb_flash_bear', name: 'Urso-relâmpago', src: 'Fantasy Bestiary, pág. 25', book: 'fantasy_bestiary', cat: 'Criaturas fantásticas', hab: ["Subterrâneo"], ST: 16, DX: 12, IQ: 4, HT: 14, speed: 7, move: 7, esquiva: 6, aparar: null, bloqueio: null, rd: 1,
        attacks: [{ n: 'Ataque natural', nh: 12, e: '1D', t: 'corte' }], note: 'DP 1, RD 1. Alcance RC. Tamanho 1 hex. 91–113 kg. Origem: criação de fantasia.' },
    { k: 'fb_fossa_giant', name: 'Fossa gigante', src: 'Fantasy Bestiary, pág. 25', book: 'fantasy_bestiary', cat: 'Criaturas fantásticas', hab: ["Selva"], ST: 18, DX: 14, IQ: 4, HT: 15, pv: 16, speed: 10, move: 10, esquiva: 7, aparar: null, bloqueio: null, rd: 2,
        attacks: [{ n: 'Ataque natural', nh: 14, e: '1D+1', t: 'corte' }], note: 'DP 2, RD 2. Alcance C. Tamanho 2 hex. 45–91 kg. Origem: criação de fantasia.' },
    { k: 'fb_fury_beast', name: 'Fera da fúria', src: 'Fantasy Bestiary, pág. 25', book: 'fantasy_bestiary', cat: 'Criaturas fantásticas', hab: ["Floresta", "Planície", "Montanha"], ST: 3, DX: 12, IQ: 4, HT: 14, pv: 3, speed: 7, move: 7, esquiva: 6, aparar: null, bloqueio: null, rd: 0,
        attacks: [{ n: 'Especial (ver livro)', nh: 12, e: '—', t: '' }], note: 'DP 0, RD 0. Alcance R. Tamanho <1 hex. 5 kg. Origem: criação de fantasia. Ataque especial: veja o livro.' },
    { k: 'fb_gam', name: 'Gam', src: 'Fantasy Bestiary, pág. 25', book: 'fantasy_bestiary', cat: 'Criaturas fantásticas', hab: ["Floresta", "Montanha", "Água doce"], ST: 110, DX: 14, IQ: 4, HT: 14, pv: 55, speed: 8, move: 8, esquiva: 7, aparar: null, bloqueio: null, rd: 3,
        attacks: [{ n: 'Ataque natural', nh: 14, e: '5D', t: 'perf' }], note: 'DP 2, RD 3. Alcance C-6. Tamanho 10 hex. 680–907 kg. Origem: mito e lenda (Nórdica).' },
    { k: 'fb_ghormuha', name: 'Ghormuha', src: 'Fantasy Bestiary, pág. 26', book: 'fantasy_bestiary', cat: 'Criaturas fantásticas', hab: ["Água doce"], ST: 38, DX: 10, IQ: 5, HT: 15, speed: 7, move: 7, esquiva: 5, aparar: null, bloqueio: null, rd: 1,
        attacks: [{ n: 'Ataque natural', nh: 10, e: '1D', t: 'cont' }], note: 'DP 1, RD 1. Alcance C. Tamanho 1 hex. 136–181 kg. Origem: mito e lenda (Índia).' },
    { k: 'fb_girtab', name: 'Girtab', src: 'Fantasy Bestiary, pág. 26', book: 'fantasy_bestiary', cat: 'Criaturas fantásticas', hab: ["Deserto", "Planície"], ST: 40, DX: 15, IQ: 9, HT: 14, pv: 40, speed: 9, move: 9, esquiva: 8, aparar: null, bloqueio: null, rd: 6,
        attacks: [{ n: 'Especial (ver livro)', nh: 15, e: '—', t: '' }], note: 'DP 5, RD 6. Alcance C-2. Tamanho 8 hex. 14 t. Origem: mito e lenda (Acádia). Ataque especial: veja o livro.' },
    { k: 'fb_girtabs_children', name: 'Filhos de Girtab', src: 'Fantasy Bestiary, pág. 26', book: 'fantasy_bestiary', cat: 'Criaturas fantásticas', hab: ["Deserto", "Planície"], ST: 13, DX: 15, IQ: 2, HT: 14, speed: 8, move: 8, esquiva: 7, aparar: null, bloqueio: null, rd: 4,
        attacks: [{ n: 'Especial (ver livro)', nh: 15, e: '—', t: '' }], note: 'DP 3, RD 4. Alcance C,1. Tamanho 2 hex. 34–45 kg. Origem: mito e lenda (Acádia). Ataque especial: veja o livro.' },
    { k: 'fb_gladius', name: 'Gladius', src: 'Fantasy Bestiary, pág. 27', book: 'fantasy_bestiary', cat: 'Criaturas fantásticas', hab: ["Mar"], ST: 35, DX: 10, IQ: 3, HT: 15, pv: 21, speed: 25, move: 25, esquiva: 7, aparar: null, bloqueio: null, rd: 0,
        attacks: [{ n: 'Ataque natural', nh: 10, e: '10D', t: 'perf' }], note: 'DP 0, RD 0. Alcance C. Tamanho 3 hex. 181–318 kg. Origem: mito e lenda (Europa). Tem regras especiais no livro.' },
    { k: 'fb_goin', name: 'Goin', src: 'Fantasy Bestiary, pág. 27', book: 'fantasy_bestiary', cat: 'Criaturas fantásticas', hab: ["Pântano", "Selva", "Água doce"], ST: 18, DX: 12, IQ: 4, HT: 15, speed: 12, move: 12, esquiva: 7, aparar: null, bloqueio: null, rd: 4,
        attacks: [{ n: 'Ataque natural', nh: 12, e: '1D', t: 'perf' }], note: 'DP 3, RD 4. Alcance C,1. Tamanho 2 hex. 113–136 kg. Origem: mito e lenda (Aborígene australiano). Tem regras especiais no livro.' },
    { k: 'fb_gryllus', name: 'Gryllus', src: 'Fantasy Bestiary, pág. 27', book: 'fantasy_bestiary', cat: 'Criaturas fantásticas', hab: ["Montanha", "Deserto", "Floresta", "Planície", "Subterrâneo"], ST: 32, DX: 13, IQ: 4, HT: 15, pv: 30, speed: 7, move: 7, esquiva: 7, aparar: null, bloqueio: null, rd: 2,
        attacks: [{ n: 'Ataque natural', nh: 13, e: '2D', t: '' }], note: 'DP 2, RD 2. Alcance C. Tamanho 1 hexvaria. 68–113 kg. Origem: mito e lenda (Europa). Tem regras especiais no livro.' },
    { k: 'fb_gryphon', name: 'Grifo', src: 'Fantasy Bestiary, pág. 28', book: 'fantasy_bestiary', cat: 'Criaturas fantásticas', hab: ["Montanha", "Floresta"], ST: 32, DX: 14, IQ: 5, HT: 15, pv: 22, speed: 15, move: 15, esquiva: 7, aparar: null, bloqueio: null, rd: 1,
        attacks: [{ n: 'Ataque natural', nh: 14, e: '2D-1', t: 'corte' }], note: 'DP 1, RD 1. Alcance C. Tamanho 2 hex. 227–272 kg. Origem: mito e lenda (Europa). Tem regras especiais no livro.' },
    { k: 'fb_gullet_snake', name: 'Cobra-goela', src: 'Fantasy Bestiary, pág. 28', book: 'fantasy_bestiary', cat: 'Criaturas fantásticas', hab: ["Deserto", "Planície", "Floresta"], ST: 5, DX: 13, IQ: 3, HT: 12, pv: 5, speed: 3, move: 3, esquiva: 7, aparar: null, bloqueio: null, rd: 0,
        attacks: [{ n: 'Ataque natural', nh: 13, e: '1D-4', t: 'cont' }, { n: 'Ataque natural', nh: 13, e: '1D-3', t: 'corte' }], note: 'DP 0, RD 0. Alcance C. Tamanho <1 hex. 1 kg.' },
    { k: 'fb_hamadryas', name: 'Hamadryas', src: 'Fantasy Bestiary, pág. 29', book: 'fantasy_bestiary', cat: 'Criaturas fantásticas', hab: ["Planície", "Floresta"], ST: 18, DX: 14, IQ: 6, HT: 16, speed: 9, move: 9, esquiva: 9, aparar: null, bloqueio: null, rd: 2,
        attacks: [{ n: 'Ataque natural', nh: 14, e: '1D', t: 'corte' }], note: 'DP 2, RD 2. Alcance C. Tamanho 1 hex. 113–136 kg. Origem: criação de fantasia.' },
    { k: 'fb_halulu', name: 'Halulu', src: 'Fantasy Bestiary, pág. 29', book: 'fantasy_bestiary', cat: 'Criaturas fantásticas', hab: ["Ilha", "Mar"], ST: 28, DX: 12, IQ: 4, HT: 13, pv: 18, speed: 12, move: 12, esquiva: 7, aparar: null, bloqueio: null, rd: 1,
        attacks: [{ n: 'Ataque natural', nh: 12, e: '1D+1', t: 'perf' }], note: 'DP 1, RD 1. Alcance C,1. Tamanho 1 hex. 68 kg. Origem: mito e lenda (Havaí). Tem regras especiais no livro.' },
    { k: 'fb_harpy', name: 'Harpia', src: 'Fantasy Bestiary, pág. 29', book: 'fantasy_bestiary', cat: 'Criaturas fantásticas', hab: ["Floresta", "Montanha"], ST: 14, DX: 14, IQ: 5, HT: 14, speed: 20, move: 20, esquiva: 10, aparar: null, bloqueio: null, rd: 1,
        attacks: [{ n: 'Ataque natural', nh: 14, e: '1D', t: 'corte' }], note: 'DP 1, RD 1. Alcance C. Tamanho 1 hex. 45–91 kg. Origem: mito e lenda (Grécia). Tem regras especiais no livro.' },
    { k: 'fb_hercinia', name: 'Hercinia', src: 'Fantasy Bestiary, pág. 30', book: 'fantasy_bestiary', cat: 'Criaturas fantásticas', hab: ["Floresta"], ST: 3, DX: 14, IQ: 5, HT: 14, pv: 3, speed: 12, move: 12, esquiva: 7, aparar: null, bloqueio: null, rd: 0,
        attacks: [{ n: 'Ataque natural', nh: 14, e: '1D-4', t: 'cont' }], note: 'DP 0, RD 0. Alcance C. Tamanho <1 hex. 0–1 kg. Origem: mito e lenda (Europa).' },
    { k: 'fb_hide', name: 'Hide', src: 'Fantasy Bestiary, pág. 30', book: 'fantasy_bestiary', cat: 'Criaturas fantásticas', hab: ["Mar"], ST: 16, DX: 10, IQ: 3, HT: 16, pv: 18, speed: 2, move: 2, esquiva: 5, aparar: null, bloqueio: null, rd: 2,
        attacks: [{ n: 'Especial (ver livro)', nh: 10, e: '—', t: '' }], note: 'DP 1, RD 2. Alcance C. Tamanho 19 hex. 68–91 kg. Origem: mito e lenda (indígenas sul-americanos). Ataque especial: veja o livro.' },
    { k: 'fb_hippogriff', name: 'Hipogrifo', src: 'Fantasy Bestiary, pág. 30', book: 'fantasy_bestiary', cat: 'Criaturas fantásticas', hab: ["Montanha"], ST: 36, DX: 14, IQ: 4, HT: 15, pv: 22, speed: 15, move: 15, esquiva: 7, aparar: null, bloqueio: null, rd: 1,
        attacks: [{ n: 'Ataque natural', nh: 14, e: '1D+2', t: 'cont' }], note: 'DP 1, RD 1. Alcance C. Tamanho 3 hex. 272–318 kg. Origem: criação de fantasia.' },
    { k: 'fb_hirudo', name: 'Hirudo', src: 'Fantasy Bestiary, pág. 31', book: 'fantasy_bestiary', cat: 'Criaturas fantásticas', hab: ["Pântano"], ST: 18, DX: 10, IQ: 2, HT: 15, speed: 3, move: 3, esquiva: 4, aparar: null, bloqueio: null, rd: 1,
        attacks: [{ n: 'Especial (ver livro)', nh: 10, e: '—', t: '' }], note: 'DP 1, RD 1. Alcance C,1. Tamanho 2-4 hex. 68–113 kg. Origem: criação de fantasia. Ataque especial: veja o livro.' },
    { k: 'fb_hodag', name: 'Hodag', src: 'Fantasy Bestiary, pág. 31', book: 'fantasy_bestiary', cat: 'Criaturas fantásticas', hab: ["Pântano", "Floresta"], ST: 45, DX: 12, IQ: 4, HT: 15, pv: 25, speed: 9, move: 9, esquiva: 6, aparar: null, bloqueio: null, rd: 2,
        attacks: [{ n: 'Ataque natural', nh: 12, e: '2D+1', t: 'corte' }], note: 'DP 2, RD 2. Alcance C. Tamanho 3 hex. 454–544 kg. Origem: mito e lenda (EUA).' },
    { k: 'fb_honey_badger_giant', name: 'Texugo-do-mel gigante', src: 'Fantasy Bestiary, pág. 32', book: 'fantasy_bestiary', cat: 'Criaturas fantásticas', hab: ["Selva"], ST: 18, DX: 12, IQ: 4, HT: 16, pv: 22, speed: 6, move: 6, esquiva: 6, aparar: null, bloqueio: null, rd: 4,
        attacks: [{ n: 'Ataque natural', nh: 12, e: '1D', t: 'corte' }], note: 'DP 2, RD 4. Alcance C. Tamanho 2 hex. 54–77 kg. Origem: criação de fantasia.' },
    { k: 'fb_hoop_snake', name: 'Cobra-arco', src: 'Fantasy Bestiary, pág. 32', book: 'fantasy_bestiary', cat: 'Criaturas fantásticas', hab: ["Planície", "Deserto"], ST: 15, DX: 14, IQ: 3, HT: 14, pv: 18, speed: 30, move: 30, esquiva: 8, aparar: null, bloqueio: null, rd: 0,
        attacks: [{ n: 'Ataque natural', nh: 14, e: '4D', t: '' }], note: 'DP 0, RD 0. Alcance C,1. Tamanho 2 hex. 9 kg. Origem: mito e lenda (universal). Tem regras especiais no livro.' },
    { k: 'fb_horses_flesh_eating', name: 'Cavalos carnívoros', src: 'Fantasy Bestiary, pág. 32', book: 'fantasy_bestiary', cat: 'Criaturas fantásticas', hab: ["Planície", "Montanha"], ST: 45, DX: 10, IQ: 4, HT: 14, pv: 18, speed: 16, move: 16, esquiva: 8, aparar: null, bloqueio: null, rd: 0,
        attacks: [{ n: 'Ataque natural', nh: 10, e: '2D+1', t: 'corte' }], note: 'DP 0, RD 0. Alcance C,1. Tamanho 3 hex. 544–680 kg. Origem: mito e lenda (Grécia). Tem regras especiais no livro.' },
    { k: 'fb_hsing_hsing', name: 'Hsing-hsing', src: 'Fantasy Bestiary, pág. 32', book: 'fantasy_bestiary', cat: 'Criaturas fantásticas', hab: ["Selva", "Montanha", "Floresta"], ST: 15, DX: 13, IQ: 6, HT: 13, speed: 8, move: 8, esquiva: 6, aparar: null, bloqueio: null, rd: 1,
        attacks: [{ n: 'Especial (ver livro)', nh: 13, e: '—', t: '' }], note: 'DP 1, RD 1. Alcance C,1. Tamanho 1 hex. 113–204 kg. Origem: mito e lenda (China). Ataque especial: veja o livro.' },
    { k: 'fb_hua_hu_tiao', name: 'Hua-hu Tiao', src: 'Fantasy Bestiary, pág. 33', book: 'fantasy_bestiary', cat: 'Criaturas fantásticas', hab: ["Selva"], ST: 250, DX: 12, IQ: 6, HT: 17, pv: 45, speed: 18, move: 18, esquiva: 0, aparar: null, bloqueio: null, rd: 2,
        attacks: [{ n: 'Ataque natural', nh: 12, e: '3D', t: 'cont' }], note: 'DP 1, RD 2. Alcance C,1. Tamanho 10+ hex. 5–8 t. Origem: mito e lenda (China).' },
    { k: 'fb_hui', name: 'Hui', src: 'Fantasy Bestiary, pág. 33', book: 'fantasy_bestiary', cat: 'Criaturas fantásticas', hab: ["Montanha"], ST: 18, DX: 12, IQ: 5, HT: 12, speed: 12, move: 12, esquiva: 6, aparar: null, bloqueio: null, rd: 1,
        attacks: [{ n: 'Ataque natural', nh: 12, e: '1D', t: 'corte' }], note: 'DP 1, RD 1. Alcance C. Tamanho 1 hex. 68–91 kg. Origem: mito e lenda (China).' },
    { k: 'fb_humbaba', name: 'Humbaba', src: 'Fantasy Bestiary, pág. 34', book: 'fantasy_bestiary', cat: 'Criaturas fantásticas', hab: ["Montanha"], ST: 30, DX: 13, IQ: 6, HT: 15, pv: 35, speed: 5, move: 5, esquiva: 6, aparar: null, bloqueio: null, rd: 3,
        attacks: [{ n: 'Ataque natural', nh: 13, e: '1D+2', t: 'corte' }], note: 'DP 3, RD 3. Alcance C-2. Tamanho 1 hex. 544 kg. Origem: mito e lenda (Assíria). Tem regras especiais no livro.' },
    { k: 'fb_hydra', name: 'Hidra', src: 'Fantasy Bestiary, pág. 34', book: 'fantasy_bestiary', cat: 'Criaturas fantásticas', hab: ["Pântano"], ST: 22, DX: 12, IQ: 3, HT: 16, pv: 27, speed: 7, move: 7, esquiva: 6, aparar: null, bloqueio: null, rd: 3,
        attacks: [{ n: 'Ataque natural', nh: 12, e: '1D+1', t: 'perf' }], note: 'DP 2, RD 3. Alcance C,1. Tamanho 3 hex. 272–363 kg. Origem: mito e lenda (Grécia). Tem regras especiais no livro.' },
    { k: 'fb_hydrus', name: 'Hydrus', src: 'Fantasy Bestiary, pág. 34', book: 'fantasy_bestiary', cat: 'Criaturas fantásticas', hab: ["Planície", "Pântano"], ST: 18, DX: 14, IQ: 5, HT: 14, pv: 20, speed: 8, move: 8, esquiva: 8, aparar: null, bloqueio: null, rd: 2,
        attacks: [{ n: 'Ataque natural', nh: 14, e: '1D', t: 'corte' }], note: 'DP 2, RD 2. Alcance C. Tamanho 2 hex. 54 kg. Origem: mito e lenda (Europa). Tem regras especiais no livro.' },
    { k: 'fb_hystrix', name: 'Hystrix', src: 'Fantasy Bestiary, pág. 35', book: 'fantasy_bestiary', cat: 'Criaturas fantásticas', hab: ["Floresta"], ST: 9, DX: 12, IQ: 3, HT: 14, speed: 3, move: 3, esquiva: 6, aparar: null, bloqueio: null, rd: 2,
        attacks: [{ n: 'Especial (ver livro)', nh: 12, e: '—', t: '' }], note: 'DP 3, RD 2. Alcance R,C. Tamanho 2 hex. 36–45 kg. Origem: criação de fantasia. Ataque especial: veja o livro.' },
    { k: 'fb_ice_covered_bear', name: 'Urso coberto de gelo', src: 'Fantasy Bestiary, pág. 35', book: 'fantasy_bestiary', cat: 'Criaturas fantásticas', hab: ["Ártico"], ST: 42, DX: 12, IQ: 5, HT: 14, pv: 35, speed: 7, move: 7, esquiva: 7, aparar: null, bloqueio: null, rd: 4,
        attacks: [{ n: 'Ataque natural', nh: 12, e: '2D+1', t: 'corte' }], note: 'DP 3, RD 4. Alcance C,1. Tamanho 3 hex. 635–726 kg. Origem: mito e lenda (Esquimó). Tem regras especiais no livro.' },
    { k: 'fb_iemisch', name: 'Iemisch', src: 'Fantasy Bestiary, pág. 35', book: 'fantasy_bestiary', cat: 'Criaturas fantásticas', hab: ["Água doce", "Selva"], ST: 17, DX: 13, IQ: 5, HT: 15, pv: 18, speed: 8, move: 8, esquiva: 6, aparar: null, bloqueio: null, rd: 1,
        attacks: [{ n: 'Ataque natural', nh: 13, e: '1D', t: 'corte' }], note: 'DP 1, RD 1. Alcance C. Tamanho 2 hex. 91–113 kg. Origem: mito e lenda (indígenas sul-americanos). Tem regras especiais no livro.' },
    { k: 'fb_ikonkola', name: 'Ikonkola', src: 'Fantasy Bestiary, pág. 36', book: 'fantasy_bestiary', cat: 'Criaturas fantásticas', hab: ["Selva"], ST: 28, DX: 15, IQ: 3, HT: 14, pv: 40, speed: 10, move: 10, esquiva: 8, aparar: null, bloqueio: null, rd: 1,
        attacks: [{ n: 'Ataque natural', nh: 15, e: '1D+2', t: 'perf' }], note: 'DP 1, RD 1. Alcance C-2. Tamanho 20 hex. 136 kg. Origem: mito e lenda (África). Tem regras especiais no livro.' },
    { k: 'fb_jaculus', name: 'Jaculus', src: 'Fantasy Bestiary, pág. 36', book: 'fantasy_bestiary', cat: 'Criaturas fantásticas', hab: ["Floresta", "Selva"], ST: 3, DX: 14, IQ: 3, HT: 13, pv: 3, speed: 15, move: 15, esquiva: 7, aparar: null, bloqueio: null, rd: 0,
        attacks: [{ n: 'Especial (ver livro)', nh: 14, e: '—', t: '' }], note: 'DP 0, RD 0. Alcance C. Tamanho <1 hex. 0–1 kg. Origem: mito e lenda (Europa). Ataque especial: veja o livro.' },
    { k: 'fb_jezenky', name: 'Jezenky', src: 'Fantasy Bestiary, pág. 36', book: 'fantasy_bestiary', cat: 'Criaturas fantásticas', hab: ["Floresta", "Montanha"], ST: 30, DX: 14, IQ: 10, HT: 14, pv: 30, speed: 15, move: 15, esquiva: 8, aparar: null, bloqueio: null, rd: 3,
        attacks: [{ n: 'Ataque natural', nh: 14, e: '2D-1', t: 'corte' }], note: 'DP 2, RD 3. Alcance C. Tamanho 2 hex. 318 kg. Origem: mito e lenda (Tchéquia). Tem regras especiais no livro.' },
    { k: 'fb_kaliya', name: 'Kaliya', src: 'Fantasy Bestiary, pág. 36', book: 'fantasy_bestiary', cat: 'Criaturas fantásticas', hab: ["Água doce"], ST: 25, DX: 13, IQ: 4, HT: 13, pv: 20, speed: 5, move: 5, esquiva: 7, aparar: null, bloqueio: null, rd: 3,
        attacks: [{ n: 'Ataque natural', nh: 13, e: '1D', t: 'cont' }], note: 'DP 2, RD 3. Alcance C,1. Tamanho 6 hex. 272 kg. Origem: mito e lenda (Índia). Tem regras especiais no livro.' },
    { k: 'fb_kaushal', name: 'Kaushal', src: 'Fantasy Bestiary, pág. 36', book: 'fantasy_bestiary', cat: 'Criaturas fantásticas', hab: ["Deserto", "Montanha"], ST: 28, DX: 12, IQ: 5, HT: 15, pv: 20, speed: 9, move: 9, esquiva: 7, aparar: null, bloqueio: null, rd: 2,
        attacks: [{ n: 'Ataque natural', nh: 12, e: '1D+2', t: 'corte' }], note: 'DP 1, RD 2. Alcance C, 1. Tamanho 2 hexcs. 454 kg. Origem: mito e lenda (Arábia). Tem regras especiais no livro.' },
    { k: 'fb_kekeko', name: 'Kekeko', src: 'Fantasy Bestiary, pág. 37', book: 'fantasy_bestiary', cat: 'Criaturas fantásticas', hab: ["Selva", "Floresta"], ST: 4, DX: 13, IQ: 15, HT: 15, pv: 4, speed: 14, move: 14, esquiva: 7, aparar: null, bloqueio: null, rd: 0,
        attacks: [{ n: 'Especial (ver livro)', nh: 13, e: '—', t: '' }], note: 'DP 0, RD 0. Tamanho <1 hex. 2 kg. Origem: mito e lenda (Indonésia). Ataque especial: veja o livro.' },
    { k: 'fb_kelpie', name: 'Kelpie', src: 'Fantasy Bestiary, pág. 37', book: 'fantasy_bestiary', cat: 'Criaturas fantásticas', hab: ["Água doce"], ST: 54, DX: 13, IQ: 8, HT: 17, pv: 27, speed: 12, move: 12, esquiva: 6, aparar: null, bloqueio: null, rd: 2,
        attacks: [{ n: 'Especial (ver livro)', nh: 13, e: '—', t: '' }], note: 'DP 2, RD 2. Alcance R,C,1. Tamanho 3 hex. 454–544 kg. Origem: mito e lenda (Celta). Ataque especial: veja o livro.' },
    { k: 'fb_kilin', name: 'Kilin', src: 'Fantasy Bestiary, pág. 38', book: 'fantasy_bestiary', cat: 'Criaturas fantásticas', hab: ["Qualquer lugar"], ST: 15, DX: 16, IQ: 19, HT: 17, speed: 18, move: 18, esquiva: 9, aparar: null, bloqueio: null, rd: 0,
        attacks: [{ n: 'Ataque natural', nh: 16, e: '1D-1', t: 'cont' }], note: 'DP 0, RD 0. Alcance C. Tamanho 2 hex. 136 kg. Origem: mito e lenda (China).' },
    { k: 'fb_konoba', name: 'Konoba', src: 'Fantasy Bestiary, pág. 38', book: 'fantasy_bestiary', cat: 'Criaturas fantásticas', hab: ["Planície", "Deserto"], ST: 27, DX: 14, IQ: 4, HT: 13, pv: 22, speed: 25, move: 25, esquiva: 7, aparar: null, bloqueio: null, rd: 1,
        attacks: [{ n: 'Ataque natural', nh: 14, e: '2D+1', t: 'perf' }], note: 'DP 1, RD 1. Alcance C. Tamanho 2 hex. 68–91 kg. Origem: mito e lenda (África). Tem regras especiais no livro.' },
    { k: 'fb_kraken', name: 'Kraken', src: 'Fantasy Bestiary, pág. 38', book: 'fantasy_bestiary', cat: 'Criaturas fantásticas', hab: ["Mar"], ST: 14, DX: 13, IQ: 3, HT: 15, pv: 110, speed: 10, move: 10, esquiva: 6, aparar: null, bloqueio: null, rd: 2,
        attacks: [{ n: 'Especial (ver livro)', nh: 13, e: '—', t: '' }], note: 'DP 3, RD 2. Alcance C-70. Tamanho 30-1,000 hex. Origem: mito e lenda (Europa). Ataque especial: veja o livro.' },
    { k: 'fb_ku_ilio_loa', name: 'Ku-ilio-loa', src: 'Fantasy Bestiary, pág. 39', book: 'fantasy_bestiary', cat: 'Criaturas fantásticas', hab: ["Montanha", "Selva"], ST: 45, DX: 13, IQ: 6, HT: 13, pv: 40, speed: 10, move: 10, esquiva: 7, aparar: null, bloqueio: null, rd: 4,
        attacks: [{ n: 'Ataque natural', nh: 13, e: '2D+1', t: 'corte' }], note: 'DP 2, RD 4. Alcance C,1. Tamanho varia. Origem: mito e lenda (Havaí). Tem regras especiais no livro.' },
    { k: 'fb_kuchedra', name: 'Kuchedra', src: 'Fantasy Bestiary, pág. 39', book: 'fantasy_bestiary', cat: 'Criaturas fantásticas', hab: ["Montanha"], ST: 120, DX: 13, IQ: 7, HT: 14, pv: 90, speed: 4, move: 4, esquiva: 6, aparar: null, bloqueio: null, rd: 7,
        attacks: [{ n: 'Ataque natural', nh: 13, e: '6D', t: 'perf' }], note: 'DP 4, RD 7. Alcance R,C-2. Tamanho 24 hex. 30 t. Origem: mito e lenda (Albânia). Tem regras especiais no livro.' },
    { k: 'fb_kugdlugiak', name: 'Kugdlugiak', src: 'Fantasy Bestiary, pág. 40', book: 'fantasy_bestiary', cat: 'Criaturas fantásticas', hab: ["Ártico"], ST: 70, DX: 12, IQ: 3, HT: 13, pv: 50, speed: 10, move: 10, esquiva: 6, aparar: null, bloqueio: null, rd: 4,
        attacks: [{ n: 'Ataque natural', nh: 12, e: '3D+2', t: 'cont' }], note: 'DP 3, RD 4. Alcance C. Tamanho 10-15 hex. 5 t. Origem: mito e lenda (Esquimó).' },
    { k: 'fb_lamia', name: 'Lâmia', src: 'Fantasy Bestiary, pág. 40', book: 'fantasy_bestiary', cat: 'Criaturas fantásticas', hab: ["Deserto", "Subterrâneo"], ST: 14, DX: 13, IQ: 7, HT: 12, speed: 4, move: 4, esquiva: 6, aparar: null, bloqueio: null, rd: 2,
        attacks: [{ n: 'Especial (ver livro)', nh: 13, e: '—', t: '' }], note: 'DP 1, RD 2. Alcance C. Tamanho 2 hex. 68–136 kg. Origem: mito e lenda (Grécia). Ataque especial: veja o livro.' },
    { k: 'fb_la_velue', name: 'La Velue', src: 'Fantasy Bestiary, pág. 40', book: 'fantasy_bestiary', cat: 'Criaturas fantásticas', hab: ["Floresta"], ST: 80, DX: 9, IQ: 4, HT: 15, pv: 25, speed: 7, move: 7, esquiva: 4, aparar: null, bloqueio: null, rd: 4,
        attacks: [{ n: 'Ataque natural', nh: 9, e: '1D', t: 'corte' }], note: 'DP 3, RD 4. Alcance R,C,1. Tamanho 3 hex. 14 t. Origem: mito e lenda (França). Tem regras especiais no livro.' },
    { k: 'fb_lau', name: 'Lau', src: 'Fantasy Bestiary, pág. 41', book: 'fantasy_bestiary', cat: 'Criaturas fantásticas', hab: ["Selva"], ST: 21, DX: 13, IQ: 6, HT: 17, speed: 7, move: 7, esquiva: 7, aparar: null, bloqueio: null, rd: 2,
        attacks: [{ n: 'Ataque natural', nh: 13, e: '1D+1', t: 'corte' }], note: 'DP 1, RD 2. Alcance C,1. Tamanho 2 hex. 136 kg. Origem: mito e lenda (Andamão).' },
    { k: 'fb_leontophontes', name: 'Leontophontes', src: 'Fantasy Bestiary, pág. 41', book: 'fantasy_bestiary', cat: 'Criaturas fantásticas', hab: ["Planície", "Deserto"], ST: 3, DX: 11, IQ: 4, HT: 13, pv: 2, speed: 9, move: 9, esquiva: 5, aparar: null, bloqueio: null, rd: 1,
        attacks: [{ n: 'Especial (ver livro)', nh: 11, e: '—', t: '' }], note: 'DP 1, RD 1. Tamanho <1 hex. 2–4 kg. Origem: mito e lenda (Europa). Ataque especial: veja o livro.' },
    { k: 'fb_lesovik', name: 'Lesovik', src: 'Fantasy Bestiary, pág. 42', book: 'fantasy_bestiary', cat: 'Criaturas fantásticas', hab: ["Floresta", "Montanha", "Selva"], ST: 20, DX: 13, IQ: 9, HT: 14, pv: 19, speed: 7, move: 7, esquiva: 7, aparar: null, bloqueio: null, rd: 2,
        attacks: [{ n: 'Ataque natural', nh: 13, e: '1D+1', t: 'corte' }], note: 'DP 1, RD 2. Alcance C,1. Tamanho 1 hex. 363–454 kg. Origem: mito e lenda (Rússia).' },
    { k: 'fb_leucrocotta', name: 'Leucrocotta', src: 'Fantasy Bestiary, pág. 42', book: 'fantasy_bestiary', cat: 'Criaturas fantásticas', hab: ["Selva"], ST: 22, DX: 14, IQ: 4, HT: 13, pv: 20, speed: 16, move: 16, esquiva: 8, aparar: null, bloqueio: null, rd: 1,
        attacks: [{ n: 'Ataque natural', nh: 14, e: '1D+2', t: 'corte' }], note: 'DP 1, RD 1. Alcance C. Tamanho 2 hex. 318 kg. Origem: mito e lenda (Europa). Tem regras especiais no livro.' },
    { k: 'fb_leviathan', name: 'Leviatã', src: 'Fantasy Bestiary, pág. 42', book: 'fantasy_bestiary', cat: 'Criaturas fantásticas', hab: ["Mar"], ST: 0, DX: 10, IQ: 4, HT: 15, pv: 200, speed: 20, move: 20, esquiva: 0, aparar: null, bloqueio: null, rd: 10,
        attacks: [{ n: 'Ataque natural', nh: 10, e: '25D', t: 'corte' }], note: 'DP 5, RD 10. Alcance C. Tamanho Vast. Origem: mito e lenda (Hebraica). Tem regras especiais no livro.' },
    { k: 'fb_lilim', name: 'Lilim', src: 'Fantasy Bestiary, pág. 43', book: 'fantasy_bestiary', cat: 'Criaturas fantásticas', hab: ["Deserto", "Planície"], ST: 13, DX: 13, IQ: 5, HT: 12, speed: 10, move: 10, esquiva: 7, aparar: null, bloqueio: null, rd: 1,
        attacks: [{ n: 'Ataque natural', nh: 13, e: '1D-1', t: 'corte' }], note: 'DP 1, RD 1. Alcance C,1. Tamanho 1 hex. 82–91 kg. Origem: mito e lenda (Hebraica).' },
    { k: 'fb_lucsa', name: 'Lucsa', src: 'Fantasy Bestiary, pág. 43', book: 'fantasy_bestiary', cat: 'Criaturas fantásticas', hab: ["Mar", "Água doce", "Pântano"], ST: 16, DX: 14, IQ: 3, HT: 12, pv: 32, speed: 4, move: 4, esquiva: 7, aparar: null, bloqueio: null, rd: 1,
        attacks: [{ n: 'Ataque natural', nh: 14, e: '2D', t: 'corte' }], note: 'DP 1, RD 1. Alcance 2. Tamanho 1-7 hex. 45–227 kg. Origem: mito e lenda (Bahamas). Tem regras especiais no livro.' },
    { k: 'fb_makara_elephant', name: 'Makara-elefante', src: 'Fantasy Bestiary, pág. 43', book: 'fantasy_bestiary', cat: 'Criaturas fantásticas', hab: ["Mar"], ST: 90, DX: 12, IQ: 6, HT: 17, pv: 45, speed: 8, move: 8, esquiva: 6, aparar: null, bloqueio: null, rd: 2,
        attacks: [{ n: 'Ataque natural', nh: 12, e: '1D+1', t: 'cont' }], note: 'DP 1, RD 2. Alcance C. Tamanho 7 hex. 1–3 t. Origem: mito e lenda (Índia). Tem regras especiais no livro.' },
    { k: 'fb_makara_goat_capricorn', name: 'Makara-cabra (Capricórnio)', src: 'Fantasy Bestiary, pág. 43', book: 'fantasy_bestiary', cat: 'Criaturas fantásticas', hab: ["Mar"], ST: 12, DX: 12, IQ: 4, HT: 15, pv: 10, speed: 9, move: 9, esquiva: 6, aparar: null, bloqueio: null, rd: 0,
        attacks: [{ n: 'Ataque natural', nh: 12, e: '1D-2', t: 'cont' }], note: 'DP 1, RD 0. Alcance C. Tamanho 1-2 hex. 23–181 kg. Origem: mito e lenda (Europa). Tem regras especiais no livro.' },
    { k: 'fb_makara_horse_hippocampus', name: 'Makara-cavalo (Hipocampo)', src: 'Fantasy Bestiary, pág. 43', book: 'fantasy_bestiary', cat: 'Criaturas fantásticas', hab: ["Mar"], ST: 36, DX: 9, IQ: 6, HT: 14, speed: 12, move: 12, esquiva: 6, aparar: null, bloqueio: null, rd: 0,
        attacks: [{ n: 'Ataque natural', nh: 9, e: '1D', t: 'cont' }], note: 'DP 0, RD 0. Alcance C. Tamanho 3 hex. 4–1 t. Origem: mito e lenda (Europa). Tem regras especiais no livro.' },
    { k: 'fb_makara_tiger', name: 'Makara-tigre', src: 'Fantasy Bestiary, pág. 43', book: 'fantasy_bestiary', cat: 'Criaturas fantásticas', hab: ["Mar"], ST: 29, DX: 14, IQ: 6, HT: 15, pv: 28, speed: 10, move: 10, esquiva: 7, aparar: null, bloqueio: null, rd: 1,
        attacks: [{ n: 'Ataque natural', nh: 14, e: '2D-1', t: 'corte' }], note: 'DP 1, RD 1. Alcance C. Tamanho 2 hex. 136–227 kg. Origem: mito e lenda (Índia). Tem regras especiais no livro.' },
    { k: 'fb_manticore', name: 'Mantícora', src: 'Fantasy Bestiary, pág. 44', book: 'fantasy_bestiary', cat: 'Criaturas fantásticas', hab: ["Deserto", "Montanha", "Floresta", "Selva"], ST: 22, DX: 15, IQ: 10, HT: 14, pv: 18, speed: 7, move: 7, esquiva: 7, aparar: null, bloqueio: null, rd: 2,
        attacks: [{ n: 'Especial (ver livro)', nh: 15, e: '—', t: '' }], note: 'DP 0, RD 2. Alcance C,1. Tamanho 2 hex. 181–272 kg. Origem: mito e lenda (Europa). Ataque especial: veja o livro.' },
    { k: 'fb_mantis_giant', name: 'Louva-a-deus gigante', src: 'Fantasy Bestiary, pág. 44', book: 'fantasy_bestiary', cat: 'Criaturas fantásticas', hab: ["Floresta", "Selva", "Pântano"], ST: 33, DX: 15, IQ: 2, HT: 15, pv: 18, speed: 5, move: 5, esquiva: 7, aparar: null, bloqueio: null, rd: 3,
        attacks: [{ n: 'Ataque natural', nh: 15, e: '2D-1', t: 'corte' }], note: 'DP 3, RD 3. Alcance C,1. Tamanho 3 hex. 181–272 kg. Origem: criação de fantasia. Tem regras especiais no livro.' },
    { k: 'fb_marool', name: 'Marool', src: 'Fantasy Bestiary, pág. 44', book: 'fantasy_bestiary', cat: 'Criaturas fantásticas', hab: ["Mar"], ST: 20, DX: 14, IQ: 3, HT: 18, speed: 6, move: 6, esquiva: 0, aparar: null, bloqueio: null, rd: 2,
        attacks: [{ n: 'Ataque natural', nh: 14, e: '1D+1', t: 'corte' }], note: 'DP 1, RD 2. Alcance C,1. Tamanho 1 hex. 113 kg. Origem: mito e lenda (Celta). Tem regras especiais no livro.' },
    { k: 'fb_medusa', name: 'Medusa', src: 'Fantasy Bestiary, pág. 45', book: 'fantasy_bestiary', cat: 'Criaturas fantásticas', hab: ["Subterrâneo"], ST: 11, DX: 12, IQ: 10, HT: 13, speed: 6, move: 6, esquiva: 6, aparar: null, bloqueio: null, rd: 5,
        attacks: [{ n: 'Ataque natural', nh: 12, e: '1D-2', t: 'corte' }], note: 'DP 3, RD 5. Alcance R,C. Tamanho 1 hex. 64 kg. Origem: mito e lenda (Grécia). Tem regras especiais no livro.' },
    { k: 'fb_mermecoleon', name: 'Mermecoleon', src: 'Fantasy Bestiary, pág. 45', book: 'fantasy_bestiary', cat: 'Criaturas fantásticas', hab: ["Deserto"], ST: 33, DX: 12, IQ: 4, HT: 15, pv: 25, speed: 8, move: 8, esquiva: 6, aparar: null, bloqueio: null, rd: 2,
        attacks: [{ n: 'Ataque natural', nh: 12, e: '2D-1', t: 'corte' }], note: 'DP 2, RD 2. Alcance C. Tamanho 2 hex. 136–227 kg. Origem: mito e lenda (Europa).' },
    { k: 'fb_mermex', name: 'Mermex', src: 'Fantasy Bestiary, pág. 46', book: 'fantasy_bestiary', cat: 'Criaturas fantásticas', hab: ["Deserto", "Planície"], ST: 14, DX: 12, IQ: 3, HT: 15, pv: 18, speed: 7, move: 7, esquiva: 7, aparar: null, bloqueio: null, rd: 2,
        attacks: [{ n: 'Ataque natural', nh: 12, e: '1D+1', t: 'corte' }], note: 'DP 2, RD 2. Alcance C. Tamanho 2. hex. 23–34 kg. Origem: mito e lenda (Europa). Tem regras especiais no livro.' },
    { k: 'fb_mormo', name: 'Mormo', src: 'Fantasy Bestiary, pág. 46', book: 'fantasy_bestiary', cat: 'Criaturas fantásticas', hab: ["Floresta", "Planície"], ST: 14, DX: 14, IQ: 5, HT: 14, speed: 7, move: 7, esquiva: 8, aparar: null, bloqueio: null, rd: 2,
        attacks: [{ n: 'Ataque natural', nh: 14, e: '1D-1', t: 'corte' }], note: 'DP 1, RD 2. Alcance C. Tamanho 2 hex. 91 kg. Origem: mito e lenda (Grécia). Tem regras especiais no livro.' },
    { k: 'fb_nashlah', name: 'Nashlah', src: 'Fantasy Bestiary, pág. 46', book: 'fantasy_bestiary', cat: 'Criaturas fantásticas', hab: ["Água doce"], ST: 110, DX: 11, IQ: 4, HT: 14, pv: 70, speed: 3, move: 3, esquiva: 0, aparar: null, bloqueio: null, rd: 7,
        attacks: [{ n: 'Ataque natural', nh: 11, e: '5D', t: 'corte' }], note: 'DP 3, RD 7. Alcance C,1. Tamanho 20 hex. 30 t. Origem: mito e lenda (indígenas norte-americanos). Tem regras especiais no livro.' },
    { k: 'fb_nemean_lion', name: 'Leão de Nemeia', src: 'Fantasy Bestiary, pág. 47', book: 'fantasy_bestiary', cat: 'Criaturas fantásticas', hab: ["Planície", "Selva"], ST: 36, DX: 13, IQ: 4, HT: 16, pv: 30, speed: 10, move: 10, esquiva: 7, aparar: null, bloqueio: null, rd: 0,
        attacks: [{ n: 'Ataque natural', nh: 13, e: '2D', t: 'corte' }], note: 'DP 2, RD 0. Alcance C,1. Tamanho 2 hex. 318 kg. Origem: mito e lenda (Grécia). Tem regras especiais no livro.' },
    { k: 'fb_nhang', name: 'Nhang', src: 'Fantasy Bestiary, pág. 47', book: 'fantasy_bestiary', cat: 'Criaturas fantásticas', hab: ["Água doce"], ST: 23, DX: 13, IQ: 3, HT: 15, speed: 12, move: 12, esquiva: 0, aparar: null, bloqueio: null, rd: 3,
        attacks: [{ n: 'Ataque natural', nh: 13, e: '1D+1', t: 'corte' }], note: 'DP 2, RD 3. Alcance C. Tamanho 2 hex. 136–181 kg. Origem: mito e lenda (Armênia). Tem regras especiais no livro.' },
    { k: 'fb_nuckelavee', name: 'Nuckelavee', src: 'Fantasy Bestiary, pág. 47', book: 'fantasy_bestiary', cat: 'Criaturas fantásticas', hab: ["Mar"], ST: 32, DX: 12, IQ: 4, HT: 14, pv: 50, speed: 7, move: 7, esquiva: 7, aparar: null, bloqueio: null, rd: 1,
        attacks: [{ n: 'Ataque natural', nh: 12, e: '2D-1', t: 'corte' }], note: 'DP 1, RD 1. Alcance C-2. Tamanho 3 hex. 454 kg. Origem: mito e lenda (Celta).' },
    { k: 'fb_nuddu_waighi', name: 'Nuddu-waighi', src: 'Fantasy Bestiary, pág. 47', book: 'fantasy_bestiary', cat: 'Criaturas fantásticas', hab: ["Floresta", "Selva", "Planície"], ST: 12, DX: 13, IQ: 4, HT: 13, speed: 12, move: 12, esquiva: 6, aparar: null, bloqueio: null, rd: 1,
        attacks: [{ n: 'Ataque natural', nh: 13, e: '1D-1', t: 'corte' }], note: 'DP 1, RD 1. Alcance C. Tamanho 1 hex. 23 kg. Origem: mito e lenda (Aborígene australiano). Tem regras especiais no livro.' },
    { k: 'fb_nulu_yoon_du', name: 'Nulu-yoon-du', src: 'Fantasy Bestiary, pág. 48', book: 'fantasy_bestiary', cat: 'Criaturas fantásticas', hab: ["Planície"], ST: 12, DX: 13, IQ: 6, HT: 15, speed: 7, move: 7, esquiva: 7, aparar: null, bloqueio: null, rd: 0,
        attacks: [{ n: 'Ataque natural', nh: 13, e: '1D+2', t: 'cont' }], note: 'DP 0, RD 0. Alcance C,1. Tamanho 1 hex. 73 kg. Origem: mito e lenda (Aborígene australiano). Tem regras especiais no livro.' },
    { k: 'fb_nuye', name: 'Nuye', src: 'Fantasy Bestiary, pág. 48', book: 'fantasy_bestiary', cat: 'Criaturas fantásticas', hab: ["Floresta", "Montanha"], ST: 22, DX: 13, IQ: 4, HT: 16, speed: 12, move: 12, esquiva: 7, aparar: null, bloqueio: null, rd: 1,
        attacks: [{ n: 'Ataque natural', nh: 13, e: '1D+1', t: 'corte' }], note: 'DP 1, RD 1. Alcance C,1. Tamanho 2 hex. 136–181 kg. Origem: mito e lenda (Japão).' },
    { k: 'fb_nyah_gwaheh_strong', name: 'Nyah-gwaheh (forma forte)', src: 'Fantasy Bestiary, pág. 48', book: 'fantasy_bestiary', cat: 'Criaturas fantásticas', hab: ["Floresta"], ST: 50, DX: 14, IQ: 5, HT: 14, pv: 40, speed: 8, move: 8, esquiva: 8, aparar: null, bloqueio: null, rd: 4,
        attacks: [{ n: 'Ataque natural', nh: 14, e: '2D+2', t: 'perf' }], note: 'DP 3, RD 4. Alcance C,1. Tamanho 5 hex. 1089–1361 kg. Origem: mito e lenda (Iroqueses).' },
    { k: 'fb_nyah_gwaheh_weak', name: 'Nyah-gwaheh (forma fraca, fugindo)', src: 'Fantasy Bestiary, pág. 48', book: 'fantasy_bestiary', cat: 'Criaturas fantásticas', hab: ["Floresta"], ST: 30, DX: 12, IQ: 5, HT: 14, pv: 30, speed: 7, move: 7, esquiva: 7, aparar: null, bloqueio: null, rd: 2,
        attacks: [{ n: 'Ataque natural', nh: 12, e: '1D+2', t: 'corte' }], note: 'DP 1, RD 2. Alcance C,1. Tamanho 3 hex. 726–907 kg. Origem: mito e lenda (Iroqueses).' },
    { k: 'fb_orthus', name: 'Orthus', src: 'Fantasy Bestiary, pág. 49', book: 'fantasy_bestiary', cat: 'Criaturas fantásticas', hab: [], ST: 16, DX: 12, IQ: 6, HT: 18, speed: 8, move: 8, esquiva: 7, aparar: null, bloqueio: null, rd: 2,
        attacks: [{ n: 'Ataque natural', nh: 12, e: '1D', t: 'corte' }], note: 'DP 2, RD 2. Alcance 1. Tamanho 2 hex. 100 kg. Origem: mito e lenda (Grécia).' },
    { k: 'fb_otoroshi', name: 'Otoroshi', src: 'Fantasy Bestiary, pág. 49', book: 'fantasy_bestiary', cat: 'Criaturas fantásticas', hab: [], ST: 35, DX: 15, IQ: 5, HT: 14, pv: 30, speed: 9, move: 9, esquiva: 9, aparar: null, bloqueio: null, rd: 5,
        attacks: [{ n: 'Ataque natural', nh: 15, e: '2D-1', t: 'perf' }], note: 'DP 3, RD 5. Alcance C. Tamanho 2 hex. 181 kg. Origem: mito e lenda (Japão).' },
    { k: 'fb_ovinnik', name: 'Ovinnik', src: 'Fantasy Bestiary, pág. 49', book: 'fantasy_bestiary', cat: 'Criaturas fantásticas', hab: [], ST: 12, DX: 16, IQ: 7, HT: 14, pv: 40, speed: 10, move: 10, esquiva: 9, aparar: null, bloqueio: null, rd: 0,
        attacks: [{ n: 'Ataque natural', nh: 16, e: '1D-1', t: 'corte' }], note: 'DP 0, RD 0. Alcance R,C. Tamanho <1 hex. 14–18 kg. Origem: mito e lenda (Rússia). Tem regras especiais no livro.' },
    { k: 'fb_paluc_cat', name: 'Gato Paluc', src: 'Fantasy Bestiary, pág. 50', book: 'fantasy_bestiary', cat: 'Criaturas fantásticas', hab: ["Floresta"], ST: 23, DX: 14, IQ: 5, HT: 15, pv: 20, speed: 9, move: 9, esquiva: 8, aparar: null, bloqueio: null, rd: 3,
        attacks: [{ n: 'Ataque natural', nh: 14, e: '1D+1', t: 'corte' }], note: 'DP 2, RD 3. Alcance C. Tamanho 2 hex. 181 kg. Origem: mito e lenda (Celta).' },
    { k: 'fb_panchajana', name: 'Panchajana', src: 'Fantasy Bestiary, pág. 50', book: 'fantasy_bestiary', cat: 'Criaturas fantásticas', hab: ["Mar"], ST: 27, DX: 13, IQ: 7, HT: 16, pv: 25, speed: 6, move: 6, esquiva: 7, aparar: null, bloqueio: null, rd: 6,
        attacks: [{ n: 'Ataque natural', nh: 13, e: '1D+2', t: 'corte' }], note: 'DP 3, RD 6. Alcance C-2. Tamanho 1 hex. 113 kg. Origem: mito e lenda (Índia). Tem regras especiais no livro.' },
    { k: 'fb_panther', name: 'Pantera (lendária)', src: 'Fantasy Bestiary, pág. 51', book: 'fantasy_bestiary', cat: 'Criaturas fantásticas', hab: ["Floresta", "Montanha", "Deserto", "Planície"], ST: 22, DX: 14, IQ: 5, HT: 15, pv: 16, speed: 9, move: 9, esquiva: 7, aparar: null, bloqueio: null, rd: 1,
        attacks: [{ n: 'Ataque natural', nh: 14, e: '1D+1', t: 'corte' }], note: 'DP 1, RD 1. Alcance C. Tamanho 2 hex. 82–109 kg. Origem: mito e lenda (Europa).' },
    { k: 'fb_parandrus', name: 'Parandrus', src: 'Fantasy Bestiary, pág. 51', book: 'fantasy_bestiary', cat: 'Criaturas fantásticas', hab: ["Planície", "Selva"], ST: 60, DX: 9, IQ: 4, HT: 18, speed: 8, move: 8, esquiva: 4, aparar: null, bloqueio: null, rd: 3,
        attacks: [{ n: 'Ataque natural', nh: 9, e: '1D+2', t: '' }], note: 'DP 2, RD 3. Alcance C. Tamanho 3 hex. 680 kg. Origem: mito e lenda (Europa). Tem regras especiais no livro.' },
    { k: 'fb_paraspider', name: 'Paraspider', src: 'Fantasy Bestiary, pág. 51', book: 'fantasy_bestiary', cat: 'Criaturas fantásticas', hab: ["Montanha"], ST: 0, DX: 0, IQ: 0, HT: 1, speed: 6, move: 6, esquiva: 0, aparar: null, bloqueio: null, rd: 0,
        attacks: [{ n: 'Ataque natural', nh: 10, e: '1D', t: '' }], note: 'DP 0, RD 0. Alcance C. Tamanho <1 hex. 1 kg. Origem: criação de fantasia. Tem regras especiais no livro.' },
    { k: 'fb_pazuzu', name: 'Pazuzu', src: 'Fantasy Bestiary, pág. 51', book: 'fantasy_bestiary', cat: 'Criaturas fantásticas', hab: ["Montanha", "Deserto"], ST: 68, DX: 13, IQ: 6, HT: 12, pv: 55, speed: 20, move: 20, esquiva: 10, aparar: null, bloqueio: null, rd: 4,
        attacks: [{ n: 'Ataque natural', nh: 13, e: '3D', t: 'corte' }], note: 'DP 3, RD 4. Alcance C,1. Tamanho 4 hex. 408–590 kg. Origem: mito e lenda (Suméria). Tem regras especiais no livro.' },
    { k: 'fb_pegasus', name: 'Pégaso', src: 'Fantasy Bestiary, pág. 52', book: 'fantasy_bestiary', cat: 'Criaturas fantásticas', hab: ["Montanha"], ST: 40, DX: 14, IQ: 7, HT: 15, speed: 20, move: 20, esquiva: 10, aparar: null, bloqueio: null, rd: 1,
        attacks: [{ n: 'Especial (ver livro)', nh: 14, e: '—', t: '' }], note: 'DP 1, RD 1. Tamanho 3 hex. 499 kg. Origem: mito e lenda (Grécia). Ataque especial: veja o livro.' },
    { k: 'fb_pellucidus', name: 'Pellucidus', src: 'Fantasy Bestiary, pág. 52', book: 'fantasy_bestiary', cat: 'Criaturas fantásticas', hab: ["Subterrâneo", "Água doce"], ST: 11, DX: 13, IQ: 3, HT: 16, speed: 6, move: 6, esquiva: 6, aparar: null, bloqueio: null, rd: 6,
        attacks: [{ n: 'Ataque natural', nh: 13, e: '1D-1', t: 'cont' }], note: 'DP 4, RD 6. Alcance C,1. Tamanho 2 hex. 23–68 kg. Origem: criação de fantasia. Tem regras especiais no livro.' },
    { k: 'fb_peripatus_giant', name: 'Peripato gigante', src: 'Fantasy Bestiary, pág. 52', book: 'fantasy_bestiary', cat: 'Criaturas fantásticas', hab: ["Selva"], ST: 15, DX: 12, IQ: 2, HT: 16, speed: 3, move: 3, esquiva: 6, aparar: null, bloqueio: null, rd: 1,
        attacks: [{ n: 'Especial (ver livro)', nh: 12, e: '—', t: '' }], note: 'DP 1, RD 1. Alcance R,C. Tamanho 1-2 hex. 27–54 kg. Origem: criação de fantasia. Ataque especial: veja o livro.' },
    { k: 'fb_peryton', name: 'Peryton', src: 'Fantasy Bestiary, pág. 53', book: 'fantasy_bestiary', cat: 'Criaturas fantásticas', hab: ["Floresta", "Montanha", "Planície"], ST: 13, DX: 14, IQ: 4, HT: 14, speed: 20, move: 20, esquiva: 10, aparar: null, bloqueio: null, rd: 1,
        attacks: [{ n: 'Ataque natural', nh: 14, e: '1D+1', t: 'perf' }], note: 'DP 1, RD 1. Alcance C. Tamanho 2 hex. 68–113 kg. Origem: mito e lenda (Europa). Tem regras especiais no livro.' },
    { k: 'fb_physeter', name: 'Physeter', src: 'Fantasy Bestiary, pág. 53', book: 'fantasy_bestiary', cat: 'Criaturas fantásticas', hab: ["Mar"], ST: 75, DX: 8, IQ: 4, HT: 13, pv: 50, speed: 10, move: 10, esquiva: 0, aparar: null, bloqueio: null, rd: 3,
        attacks: [{ n: 'Ataque natural', nh: 8, e: '3D+2', t: 'corte' }], note: 'DP 2, RD 3. Alcance R,C. Tamanho 20-30 hex. 70 t. Origem: mito e lenda (Europa).' },
    { k: 'fb_plat_eye', name: 'Plat-eye', src: 'Fantasy Bestiary, pág. 54', book: 'fantasy_bestiary', cat: 'Criaturas fantásticas', hab: [], ST: 0, DX: 12, IQ: 7, HT: 1, speed: 7, move: 7, esquiva: 0, aparar: null, bloqueio: null, rd: 0,
        attacks: [{ n: 'Ataque natural', nh: 12, e: '3D', t: '' }], note: 'DP 0, RD 0. Alcance R,C. Tamanho 1-2 haxes. 0 kg. Origem: mito e lenda (EUA). Tem regras especiais no livro.' },
    { k: 'fb_poh', name: 'Poh', src: 'Fantasy Bestiary, pág. 54', book: 'fantasy_bestiary', cat: 'Criaturas fantásticas', hab: ["Planície"], ST: 55, DX: 13, IQ: 5, HT: 16, pv: 25, speed: 15, move: 15, esquiva: 8, aparar: null, bloqueio: null, rd: 1,
        attacks: [{ n: 'Ataque natural', nh: 13, e: '3D', t: 'corte' }], note: 'DP 1, RD 1. Alcance C,1. Tamanho 3 hex. 0–0 kg. Origem: mito e lenda (China). Tem regras especiais no livro.' },
    { k: 'fb_pong', name: 'Pong', src: 'Fantasy Bestiary, pág. 54', book: 'fantasy_bestiary', cat: 'Criaturas fantásticas', hab: ["Ilha"], ST: 20, DX: 12, IQ: 8, HT: 13, pv: 25, speed: 18, move: 18, esquiva: 9, aparar: null, bloqueio: null, rd: 2,
        attacks: [{ n: 'Ataque natural', nh: 12, e: '2D-1', t: 'perf' }], note: 'DP 2, RD 2. Alcance C. Tamanho 2 hex. 227–272 kg. Origem: mito e lenda (China).' },
    { k: 'fb_pooka', name: 'Pooka', src: 'Fantasy Bestiary, pág. 55', book: 'fantasy_bestiary', cat: 'Criaturas fantásticas', hab: [], ST: 35, DX: 11, IQ: 10, HT: 17, pv: 23, speed: 17, move: 17, esquiva: 8, aparar: null, bloqueio: null, rd: 3,
        attacks: [{ n: 'Ataque natural', nh: 11, e: '1D+2', t: 'cont' }], note: 'DP 3, RD 3. Alcance C. Tamanho varia. Origem: mito e lenda (Irlanda).' },
    { k: 'fb_poreskoro', name: 'Poreskoro', src: 'Fantasy Bestiary, pág. 55', book: 'fantasy_bestiary', cat: 'Criaturas fantásticas', hab: ["Floresta", "Montanha"], ST: 12, DX: 13, IQ: 5, HT: 12, speed: 9, move: 9, esquiva: 7, aparar: null, bloqueio: null, rd: 1,
        attacks: [{ n: 'Ataque natural', nh: 13, e: '1D-1', t: 'corte' }], note: 'DP 1, RD 1. Alcance R,C,1. Tamanho 1 hex. 27–36 kg. Origem: mito e lenda (Cigana). Tem regras especiais no livro.' },
    { k: 'fb_pretkin', name: 'Pretkin', src: 'Fantasy Bestiary, pág. 56', book: 'fantasy_bestiary', cat: 'Criaturas fantásticas', hab: ["Pântano", "Selva"], ST: 2, DX: 14, IQ: 4, HT: 12, pv: 2, speed: 1, move: 1, esquiva: 0, aparar: null, bloqueio: null, rd: 0,
        attacks: [{ n: 'Especial (ver livro)', nh: 14, e: '—', t: '' }], note: 'DP 0, RD 0. Alcance C. Tamanho <1 hex. 0 kg. Origem: criação de fantasia. Ataque especial: veja o livro.' },
    { k: 'fb_qata', name: 'Qata', src: 'Fantasy Bestiary, pág. 56', book: 'fantasy_bestiary', cat: 'Criaturas fantásticas', hab: ["Montanha", "Planície"], ST: 20, DX: 14, IQ: 4, HT: 15, speed: 25, move: 25, esquiva: 10, aparar: null, bloqueio: null, rd: 1,
        attacks: [{ n: 'Ataque natural', nh: 14, e: '1D+2', t: 'perf' }], note: 'DP 1, RD 1. Alcance C. Tamanho 2 hex. 91–181 kg. Origem: mito e lenda (Arábia). Tem regras especiais no livro.' },
    { k: 'fb_qiqirn', name: 'Qiqirn', src: 'Fantasy Bestiary, pág. 56', book: 'fantasy_bestiary', cat: 'Criaturas fantásticas', hab: ["Ártico", "Montanha"], ST: 27, DX: 12, IQ: 5, HT: 15, pv: 25, speed: 8, move: 8, esquiva: 6, aparar: null, bloqueio: null, rd: 1,
        attacks: [{ n: 'Ataque natural', nh: 12, e: '1D+2', t: 'corte' }], note: 'DP 1, RD 1. Alcance R,C. Tamanho 2 hex. 159 kg. Origem: mito e lenda (Esquimó). Tem regras especiais no livro.' },
    { k: 'fb_quiver_beast', name: 'Fera-aljava', src: 'Fantasy Bestiary, pág. 57', book: 'fantasy_bestiary', cat: 'Criaturas fantásticas', hab: ["Planície", "Deserto", "Subterrâneo"], ST: 32, DX: 13, IQ: 5, HT: 14, pv: 18, speed: 9, move: 9, esquiva: 6, aparar: null, bloqueio: null, rd: 1,
        attacks: [{ n: 'Ataque natural', nh: 13, e: '2D-1', t: 'perf' }], note: 'DP 1, RD 1. Alcance C. Tamanho 2 hex. 159 kg. Origem: criação de fantasia.' },
    { k: 'fb_rat_giant', name: 'Rato gigante', src: 'Fantasy Bestiary, pág. 57', book: 'fantasy_bestiary', cat: 'Criaturas fantásticas', hab: ["Subterrâneo", "Floresta", "Planície", "Deserto"], ST: 9, DX: 13, IQ: 4, HT: 17, pv: 9, speed: 7, move: 7, esquiva: 6, aparar: null, bloqueio: null, rd: 1,
        attacks: [{ n: 'Ataque natural', nh: 13, e: '1D-2', t: 'corte' }], note: 'DP 1, RD 1. Alcance C. Tamanho 1 hex. 45–91 kg. Origem: criação de fantasia. Tem regras especiais no livro.' },
    { k: 'fb_ravener', name: 'Devorador', src: 'Fantasy Bestiary, pág. 57', book: 'fantasy_bestiary', cat: 'Criaturas fantásticas', hab: ["Montanha", "Planície"], ST: 33, DX: 15, IQ: 6, HT: 16, pv: 27, speed: 10, move: 10, esquiva: 8, aparar: null, bloqueio: null, rd: 2,
        attacks: [{ n: 'Ataque natural', nh: 15, e: '2D', t: 'corte' }], note: 'DP 2, RD 2. Alcance C,1. Tamanho 2 hex. 680 kg. Origem: criação de fantasia. Tem regras especiais no livro.' },
    { k: 'fb_reek', name: 'Reek', src: 'Fantasy Bestiary, pág. 58', book: 'fantasy_bestiary', cat: 'Criaturas fantásticas', hab: ["Subterrâneo"], ST: 0, DX: 0, IQ: 0, HT: 12, speed: 1, move: 1, esquiva: 0, aparar: null, bloqueio: null, rd: 0,
        attacks: [{ n: 'Especial (ver livro)', nh: 10, e: '—', t: '' }], note: 'DP 0, RD 0. Alcance C. Tamanho 1 hex. 9–31 kg. Origem: criação de fantasia. Ataque especial: veja o livro.' },
    { k: 'fb_reeks_magical', name: 'Reeks mágicos', src: 'Fantasy Bestiary, pág. 58', book: 'fantasy_bestiary', cat: 'Criaturas fantásticas', hab: ["Subterrâneo", "Floresta", "Selva"], ST: 0, DX: 0, IQ: 0, HT: 12, speed: 1, move: 1, esquiva: 0, aparar: null, bloqueio: null, rd: 0,
        attacks: [{ n: 'Especial (ver livro)', nh: 10, e: '—', t: '' }], note: 'DP 0, RD 0. Alcance C. Tamanho 1 hex. 9–27 kg. Origem: criação de fantasia. Ataque especial: veja o livro.' },
    { k: 'fb_remora', name: 'Remora', src: 'Fantasy Bestiary, pág. 59', book: 'fantasy_bestiary', cat: 'Criaturas fantásticas', hab: ["Mar"], ST: 2, DX: 12, IQ: 3, HT: 12, pv: 4, speed: 10, move: 10, esquiva: 6, aparar: null, bloqueio: null, rd: 0,
        attacks: [{ n: 'Especial (ver livro)', nh: 12, e: '—', t: '' }], note: 'DP 0, RD 0. Alcance C. Tamanho <1 hex. 0 kg. Origem: mito e lenda (Europa). Ataque especial: veja o livro.' },
    { k: 'fb_robber_fly_giant', name: 'Mosca-assassina gigante', src: 'Fantasy Bestiary, pág. 59', book: 'fantasy_bestiary', cat: 'Criaturas fantásticas', hab: ["Floresta"], ST: 25, DX: 14, IQ: 2, HT: 17, speed: 15, move: 15, esquiva: 8, aparar: null, bloqueio: null, rd: 2,
        attacks: [{ n: 'Ataque natural', nh: 14, e: '1D+2', t: 'corte' }], note: 'DP 2, RD 2. Alcance C. Tamanho 2 hex. 68 kg. Origem: criação de fantasia.' },
    { k: 'fb_roc', name: 'Roca', src: 'Fantasy Bestiary, pág. 60', book: 'fantasy_bestiary', cat: 'Criaturas fantásticas', hab: ["Ilha"], ST: 1000, DX: 13, IQ: 5, HT: 16, pv: 500, speed: 25, move: 25, esquiva: 0, aparar: null, bloqueio: null, rd: 3,
        attacks: [{ n: 'Ataque natural', nh: 13, e: '50D', t: '' }], note: 'DP 3, RD 3. Alcance C-10. Tamanho 30 hex 2,000. 4–5 t. Origem: mito e lenda (Arábia).' },
    { k: 'fb_rogo_tumo', name: 'Rogo-tumo', src: 'Fantasy Bestiary, pág. 60', book: 'fantasy_bestiary', cat: 'Criaturas fantásticas', hab: ["Mar"], ST: 18, DX: 14, IQ: 4, HT: 14, pv: 32, speed: 9, move: 9, esquiva: 7, aparar: null, bloqueio: null, rd: 1,
        attacks: [{ n: 'Ataque natural', nh: 14, e: '1D+1', t: 'corte' }], note: 'DP 1, RD 1. Alcance C-4. Tamanho 7-19 hex,  plus tentacles. 231 kg. Origem: mito e lenda (Polinésia). Tem regras especiais no livro.' },
    { k: 'fb_rolling_rock', name: 'Pedra rolante', src: 'Fantasy Bestiary, pág. 60', book: 'fantasy_bestiary', cat: 'Criaturas fantásticas', hab: ["Montanha", "Deserto"], ST: 50, DX: 10, IQ: 3, HT: 14, pv: 20, speed: 5, move: 5, esquiva: 5, aparar: null, bloqueio: null, rd: 6,
        attacks: [{ n: 'Ataque natural', nh: 10, e: '1D+1', t: 'cont' }], note: 'DP 2, RD 6. Alcance C. Tamanho 2-10 hex. 1–5 t.' },
    { k: 'fb_rumtifusel', name: 'Rumtifusel', src: 'Fantasy Bestiary, pág. 61', book: 'fantasy_bestiary', cat: 'Criaturas fantásticas', hab: ["Floresta"], ST: 18, DX: 15, IQ: 5, HT: 14, speed: 1, move: 1, esquiva: 7, aparar: null, bloqueio: null, rd: 2,
        attacks: [{ n: 'Especial (ver livro)', nh: 15, e: '—', t: '' }], note: 'DP 1, RD 2. Alcance C. Tamanho 2 hex. 113 kg. Origem: mito e lenda (americana). Ataque especial: veja o livro.' },
    { k: 'fb_sag', name: 'Sag', src: 'Fantasy Bestiary, pág. 61', book: 'fantasy_bestiary', cat: 'Criaturas fantásticas', hab: ["Deserto", "Montanha"], ST: 27, DX: 14, IQ: 5, HT: 14, pv: 25, speed: 15, move: 15, esquiva: 8, aparar: null, bloqueio: null, rd: 1,
        attacks: [{ n: 'Ataque natural', nh: 14, e: '1D+2', t: 'corte' }], note: 'DP 1, RD 1. Alcance R,C,1. Tamanho 2 hex. 181–272 kg. Origem: mito e lenda (Egito). Tem regras especiais no livro.' },
    { k: 'fb_salamander', name: 'Salamandra', src: 'Fantasy Bestiary, pág. 61', book: 'fantasy_bestiary', cat: 'Criaturas fantásticas', hab: [], ST: 4, DX: 13, IQ: 4, HT: 13, pv: 4, speed: 7, move: 7, esquiva: 6, aparar: null, bloqueio: null, rd: 0,
        attacks: [{ n: 'Especial (ver livro)', nh: 13, e: '—', t: '' }], note: 'DP 0, RD 0. Alcance C. Tamanho <1 hex. 5–11 kg. Origem: mito e lenda (Europa). Ataque especial: veja o livro.' },
    { k: 'fb_samhainach', name: 'Samhainach', src: 'Fantasy Bestiary, pág. 62', book: 'fantasy_bestiary', cat: 'Criaturas fantásticas', hab: [], ST: 18, DX: 15, IQ: 7, HT: 15, speed: 6, move: 6, esquiva: 8, aparar: null, bloqueio: null, rd: 4,
        attacks: [{ n: 'Ataque natural', nh: 15, e: '1D', t: 'corte' }], note: 'DP 3, RD 4. Alcance 1,C. Tamanho 1 hex. 91 kg. Origem: mito e lenda (Irlanda). Tem regras especiais no livro.' },
    { k: 'fb_santer', name: 'Santer', src: 'Fantasy Bestiary, pág. 62', book: 'fantasy_bestiary', cat: 'Criaturas fantásticas', hab: ["Floresta", "Pântano"], ST: 30, DX: 12, IQ: 5, HT: 12, pv: 28, speed: 11, move: 11, esquiva: 7, aparar: null, bloqueio: null, rd: 2,
        attacks: [{ n: 'Ataque natural', nh: 12, e: '3D+1', t: 'cont' }], note: 'DP 2, RD 2. Alcance 1-3. Tamanho 3 hex. 181 kg. Origem: mito e lenda (americana).' },
    { k: 'fb_sasabonsam', name: 'Sasabonsam', src: 'Fantasy Bestiary, pág. 62', book: 'fantasy_bestiary', cat: 'Criaturas fantásticas', hab: ["Selva", "Floresta"], ST: 35, DX: 15, IQ: 5, HT: 14, pv: 35, speed: 6, move: 6, esquiva: 8, aparar: null, bloqueio: null, rd: 3,
        attacks: [{ n: 'Ataque natural', nh: 15, e: '2D', t: 'perf' }], note: 'DP 2, RD 3. Alcance C-2. Tamanho 1 hexvaria. 136 kg. Origem: mito e lenda (África). Tem regras especiais no livro.' },
    { k: 'fb_scitalis', name: 'Scitalis', src: 'Fantasy Bestiary, pág. 63', book: 'fantasy_bestiary', cat: 'Criaturas fantásticas', hab: ["Floresta", "Planície", "Montanha"], ST: 6, DX: 13, IQ: 3, HT: 13, pv: 7, speed: 4, move: 4, esquiva: 7, aparar: null, bloqueio: null, rd: 0,
        attacks: [{ n: 'Especial (ver livro)', nh: 13, e: '—', t: '' }], note: 'DP 0, RD 0. Alcance C,1. Tamanho 1 hex. 1 kg. Origem: mito e lenda (Europa). Ataque especial: veja o livro.' },
    { k: 'fb_scolopendra', name: 'Scolopendra', src: 'Fantasy Bestiary, pág. 63', book: 'fantasy_bestiary', cat: 'Criaturas fantásticas', hab: ["Mar"], ST: 1, DX: 11, IQ: 2, HT: 15, pv: 2, speed: 2, move: 2, esquiva: 0, aparar: null, bloqueio: null, rd: 0,
        attacks: [{ n: 'Especial (ver livro)', nh: 11, e: '—', t: '' }], note: 'DP 0, RD 0. Alcance C. Tamanho <1 hex. 0 kg. Origem: mito e lenda (Europa). Ataque especial: veja o livro.' },
    { k: 'fb_scylla', name: 'Cila', src: 'Fantasy Bestiary, pág. 63', book: 'fantasy_bestiary', cat: 'Criaturas fantásticas', hab: ["Mar"], ST: 65, DX: 15, IQ: 6, HT: 17, pv: 240, speed: 0, move: 0, esquiva: 7, aparar: null, bloqueio: null, rd: 6,
        attacks: [{ n: 'Ataque natural', nh: 15, e: '3D', t: 'perf' }], note: 'DP 4, RD 6. Alcance C-12. Tamanho 13 hex. 3 t. Origem: mito e lenda (Grécia). Tem regras especiais no livro.' },
    { k: 'fb_sea_serpent', name: 'Serpente marinha', src: 'Fantasy Bestiary, pág. 64', book: 'fantasy_bestiary', cat: 'Criaturas fantásticas', hab: ["Mar", "Água doce"], ST: 112, DX: 13, IQ: 3, HT: 16, pv: 58, speed: 8, move: 8, esquiva: 6, aparar: null, bloqueio: null, rd: 3,
        attacks: [{ n: 'Especial (ver livro)', nh: 13, e: '—', t: '' }], note: 'DP 2, RD 3. Alcance C-8. Tamanho 10+ hex. 4 t. Origem: mito e lenda (universal). Ataque especial: veja o livro.' },
    { k: 'fb_senmurv', name: 'Senmurv', src: 'Fantasy Bestiary, pág. 64', book: 'fantasy_bestiary', cat: 'Criaturas fantásticas', hab: ["Montanha", "Floresta"], ST: 18, DX: 12, IQ: 13, HT: 15, speed: 14, move: 14, esquiva: 7, aparar: null, bloqueio: null, rd: 1,
        attacks: [{ n: 'Ataque natural', nh: 12, e: '1D', t: 'corte' }], note: 'DP 1, RD 1. Alcance C. Tamanho 2 hex. 54–64 kg. Origem: mito e lenda (Rússia).' },
    { k: 'fb_shadow_wolf', name: 'Lobo das sombras', src: 'Fantasy Bestiary, pág. 65', book: 'fantasy_bestiary', cat: 'Criaturas fantásticas', hab: [], ST: 20, DX: 14, IQ: 7, HT: 12, speed: 9, move: 9, esquiva: 7, aparar: null, bloqueio: null, rd: 2,
        attacks: [{ n: 'Ataque natural', nh: 14, e: '1D+2', t: 'perf' }], note: 'DP 2, RD 2. Alcance C. Tamanho 1 hex. 45–68 kg. Origem: criação de fantasia. Tem regras especiais no livro.' },
    { k: 'fb_shamir', name: 'Shamir', src: 'Fantasy Bestiary, pág. 65', book: 'fantasy_bestiary', cat: 'Criaturas fantásticas', hab: [], ST: 0, DX: 0, IQ: 2, HT: 13, pv: 2, speed: 0, move: 0, esquiva: 0, aparar: null, bloqueio: null, rd: 0,
        attacks: [{ n: 'Especial (ver livro)', nh: 10, e: '—', t: '' }], note: 'DP 0, RD 0. Alcance C. Tamanho <1 hex. Origem: mito e lenda (Hebraica). Ataque especial: veja o livro.' },
    { k: 'fb_shika', name: 'Shika', src: 'Fantasy Bestiary, pág. 66', book: 'fantasy_bestiary', cat: 'Criaturas fantásticas', hab: ["Montanha", "Floresta"], ST: 4, DX: 12, IQ: 3, HT: 16, pv: 4, speed: 12, move: 12, esquiva: 7, aparar: null, bloqueio: null, rd: 0,
        attacks: [{ n: 'Ataque natural', nh: 12, e: '1D-4', t: 'corte' }], note: 'DP 0, RD 0. Alcance R, C. Tamanho <1 hex. 7–9 kg. Origem: criação de fantasia.' },
    { k: 'fb_shrew_giant', name: 'Musaranho gigante', src: 'Fantasy Bestiary, pág. 66', book: 'fantasy_bestiary', cat: 'Criaturas fantásticas', hab: ["Floresta", "Selva"], ST: 36, DX: 16, IQ: 4, HT: 12, pv: 18, speed: 14, move: 14, esquiva: 8, aparar: null, bloqueio: null, rd: 1,
        attacks: [{ n: 'Ataque natural', nh: 16, e: '2D', t: 'corte' }], note: 'DP 1, RD 1. Alcance C. Tamanho 1 hex. 45–73 kg. Origem: criação de fantasia. Tem regras especiais no livro.' },
    { k: 'fb_simurgh', name: 'Simurgh', src: 'Fantasy Bestiary, pág. 67', book: 'fantasy_bestiary', cat: 'Criaturas fantásticas', hab: ["Montanha"], ST: 80, DX: 15, IQ: 15, HT: 15, pv: 40, speed: 18, move: 18, esquiva: 10, aparar: null, bloqueio: null, rd: 2,
        attacks: [{ n: 'Ataque natural', nh: 15, e: '4D', t: 'perf' }], note: 'DP 2, RD 2. Alcance C,1. Tamanho 8 hex. 544 kg. Origem: mito e lenda (Pérsia).' },
    { k: 'fb_siren', name: 'Sereia', src: 'Fantasy Bestiary, pág. 67', book: 'fantasy_bestiary', cat: 'Criaturas fantásticas', hab: ["Ilha", "Mar"], ST: 16, DX: 12, IQ: 5, HT: 16, speed: 10, move: 10, esquiva: 6, aparar: null, bloqueio: null, rd: 1,
        attacks: [{ n: 'Ataque natural', nh: 12, e: '1D', t: 'corte' }], note: 'DP 1, RD 1. Alcance 1. Tamanho 1 hex. 45 kg. Origem: mito e lenda (Grécia). Tem regras especiais no livro.' },
    { k: 'fb_sirrush', name: 'Sirrush', src: 'Fantasy Bestiary, pág. 68', book: 'fantasy_bestiary', cat: 'Criaturas fantásticas', hab: [], ST: 45, DX: 12, IQ: 3, HT: 17, pv: 52, speed: 8, move: 8, esquiva: 7, aparar: null, bloqueio: null, rd: 3,
        attacks: [{ n: 'Ataque natural', nh: 12, e: '2D+1', t: 'perf' }], note: 'DP 2, RD 3. Alcance C,1. Tamanho 3 hex. 454–544 kg. Origem: mito e lenda (Babilônia).' },
    { k: 'fb_siwanis', name: 'Siwanis', src: 'Fantasy Bestiary, pág. 68', book: 'fantasy_bestiary', cat: 'Criaturas fantásticas', hab: ["Montanha", "Floresta"], ST: 55, DX: 10, IQ: 5, HT: 15, speed: 10, move: 10, esquiva: 5, aparar: null, bloqueio: null, rd: 6,
        attacks: [{ n: 'Ataque natural', nh: 10, e: '2D+2', t: 'corte' }], note: 'DP 4, RD 6. Alcance C,1. Tamanho 3 hex. 454–544 kg. Origem: mito e lenda (Arábia). Tem regras especiais no livro.' },
    { k: 'fb_skoffin', name: 'Skoffin', src: 'Fantasy Bestiary, pág. 69', book: 'fantasy_bestiary', cat: 'Criaturas fantásticas', hab: ["Ártico", "Montanha"], ST: 6, DX: 14, IQ: 6, HT: 15, pv: 7, speed: 8, move: 8, esquiva: 8, aparar: null, bloqueio: null, rd: 3,
        attacks: [{ n: 'Especial (ver livro)', nh: 14, e: '—', t: '' }], note: 'DP 2, RD 3. Alcance R,C,1. Tamanho 1 hex. 11 kg. Origem: mito e lenda (Islândia). Ataque especial: veja o livro.' },
    { k: 'fb_sliver_cat', name: 'Sliver Cat', src: 'Fantasy Bestiary, pág. 69', book: 'fantasy_bestiary', cat: 'Criaturas fantásticas', hab: ["Floresta", "Montanha"], ST: 23, DX: 14, IQ: 5, HT: 13, pv: 18, speed: 7, move: 7, esquiva: 8, aparar: null, bloqueio: null, rd: 3,
        attacks: [{ n: 'Ataque natural', nh: 14, e: '4D', t: 'cont' }], note: 'DP 2, RD 3. Alcance 3. Tamanho 2 hexcs. 91–136 kg. Origem: mito e lenda (EUA). Tem regras especiais no livro.' },
    { k: 'fb_snapping_turtle_giant', name: 'Tartaruga-mordedora gigante', src: 'Fantasy Bestiary, pág. 70', book: 'fantasy_bestiary', cat: 'Criaturas fantásticas', hab: ["Água doce"], ST: 25, DX: 11, IQ: 3, HT: 16, pv: 22, speed: 7, move: 7, esquiva: 5, aparar: null, bloqueio: null, rd: 6,
        attacks: [{ n: 'Ataque natural', nh: 11, e: '1D+2', t: 'corte' }], note: 'DP 4, RD 6. Alcance C. Tamanho 2 hex. 227–363 kg. Origem: criação de fantasia. Tem regras especiais no livro.' },
    { k: 'fb_snow_snake', name: 'Cobra da neve', src: 'Fantasy Bestiary, pág. 70', book: 'fantasy_bestiary', cat: 'Criaturas fantásticas', hab: ["Ártico"], ST: 12, DX: 14, IQ: 4, HT: 15, pv: 9, speed: 5, move: 5, esquiva: 7, aparar: null, bloqueio: null, rd: 1,
        attacks: [{ n: 'Ataque natural', nh: 14, e: '3D+1', t: '' }], note: 'DP 1, RD 1. Alcance C,1. Tamanho 2 hex. 9 kg. Origem: mito e lenda (Canadá). Tem regras especiais no livro.' },
    { k: 'fb_snow_wasset', name: 'Wasset da neve', src: 'Fantasy Bestiary, pág. 70', book: 'fantasy_bestiary', cat: 'Criaturas fantásticas', hab: ["Ártico"], ST: 16, DX: 12, IQ: 4, HT: 14, speed: 3, move: 3, esquiva: 6, aparar: null, bloqueio: null, rd: 2,
        attacks: [{ n: 'Ataque natural', nh: 12, e: '1D', t: 'corte' }], note: 'DP 1, RD 2. Alcance C. Tamanho 2 hex. 91–136 kg. Origem: mito e lenda (Canadá).' },
    { k: 'fb_sphinx', name: 'Esfinge', src: 'Fantasy Bestiary, pág. 70', book: 'fantasy_bestiary', cat: 'Criaturas fantásticas', hab: ["Deserto", "Montanha"], ST: 26, DX: 13, IQ: 12, HT: 14, pv: 22, speed: 8, move: 8, esquiva: 6, aparar: null, bloqueio: null, rd: 1,
        attacks: [{ n: 'Ataque natural', nh: 13, e: '1D+2', t: 'corte' }], note: 'DP 1, RD 1. Alcance R,C. Tamanho 2 hex. 272 kg. Origem: mito e lenda (Grécia).' },
    { k: 'fb_spiders_giant', name: 'Aranhas gigantes', src: 'Fantasy Bestiary, pág. 71', book: 'fantasy_bestiary', cat: 'Criaturas fantásticas', hab: ["Qualquer lugar"], ST: 26, DX: 15, IQ: 6, HT: 14, pv: 22, speed: 8, move: 8, esquiva: 7, aparar: null, bloqueio: null, rd: 3,
        attacks: [{ n: 'Especial (ver livro)', nh: 15, e: '—', t: '' }], note: 'DP 2, RD 3. Alcance R,C. Tamanho 1-7 hex. 113–318 kg. Origem: mito e lenda (universal). Ataque especial: veja o livro.' },
    { k: 'fb_stymphalids', name: 'Aves do Estínfalo', src: 'Fantasy Bestiary, pág. 73', book: 'fantasy_bestiary', cat: 'Criaturas fantásticas', hab: ["Pântano"], ST: 6, DX: 13, IQ: 5, HT: 14, pv: 5, speed: 12, move: 12, esquiva: 0, aparar: null, bloqueio: null, rd: 3,
        attacks: [{ n: 'Ataque natural', nh: 13, e: '1D-3', t: 'corte' }], note: 'DP 2, RD 3. Alcance R,C. Tamanho 1 hex. 11 kg. Origem: mito e lenda (Grécia). Tem regras especiais no livro.' },
    { k: 'fb_su', name: 'Su', src: 'Fantasy Bestiary, pág. 73', book: 'fantasy_bestiary', cat: 'Criaturas fantásticas', hab: ["Planície", "Montanha"], ST: 22, DX: 14, IQ: 4, HT: 12, pv: 23, speed: 10, move: 10, esquiva: 7, aparar: null, bloqueio: null, rd: 1,
        attacks: [{ n: 'Ataque natural', nh: 14, e: '1D+1', t: 'corte' }], note: 'DP 1, RD 1. Alcance C. Tamanho 2 hex. 136–181 kg. Origem: mito e lenda (Europa).' },
    { k: 'fb_taddarita', name: 'Taddarita', src: 'Fantasy Bestiary, pág. 73', book: 'fantasy_bestiary', cat: 'Criaturas fantásticas', hab: ["Subterrâneo", "Floresta", "Montanha"], ST: 2, DX: 13, IQ: 8, HT: 13, pv: 2, speed: 12, move: 12, esquiva: 6, aparar: null, bloqueio: null, rd: 0,
        attacks: [{ n: 'Especial (ver livro)', nh: 13, e: '—', t: '' }], note: 'DP 0, RD 0. Alcance R. Tamanho <1 hex. Origem: mito e lenda (Sicília). Ataque especial: veja o livro.' },
    { k: 'fb_taltos_horse', name: 'Cavalo táltos', src: 'Fantasy Bestiary, pág. 74', book: 'fantasy_bestiary', cat: 'Criaturas fantásticas', hab: ["Planície", "Montanha"], ST: 32, DX: 9, IQ: 15, HT: 15, speed: 12, move: 12, esquiva: 6, aparar: null, bloqueio: null, rd: 0,
        attacks: [{ n: 'Especial (ver livro)', nh: 9, e: '—', t: '' }], note: 'DP 0, RD 0. Alcance C,1. Tamanho 3 hex. 454–590 kg. Origem: mito e lenda (Hungria). Ataque especial: veja o livro.' },
    { k: 'fb_taniwha', name: 'Taniwha', src: 'Fantasy Bestiary, pág. 74', book: 'fantasy_bestiary', cat: 'Criaturas fantásticas', hab: ["Selva", "Floresta", "Água doce", "Mar"], ST: 55, DX: 12, IQ: 3, HT: 13, pv: 55, speed: 8, move: 8, esquiva: 6, aparar: null, bloqueio: null, rd: 4,
        attacks: [{ n: 'Ataque natural', nh: 12, e: '3D-1', t: 'perf' }], note: 'DP 3, RD 4. Alcance C,1. Tamanho 15-20 hex. 2 t. Origem: mito e lenda (Maori).' },
    { k: 'fb_tarantula', name: 'Tarântula', src: 'Fantasy Bestiary, pág. 75', book: 'fantasy_bestiary', cat: 'Criaturas fantásticas', hab: ["Planície", "Deserto"], ST: 1, DX: 12, IQ: 2, HT: 13, pv: 1, speed: 3, move: 3, esquiva: 7, aparar: null, bloqueio: null, rd: 0,
        attacks: [{ n: 'Especial (ver livro)', nh: 12, e: '—', t: '' }], note: 'DP 0, RD 0. Alcance C. Tamanho <1 hex. 0 kg. Origem: mito e lenda (Itália). Ataque especial: veja o livro.' },
    { k: 'fb_tazelwurm', name: 'Tazelwurm', src: 'Fantasy Bestiary, pág. 75', book: 'fantasy_bestiary', cat: 'Criaturas fantásticas', hab: ["Montanha"], ST: 0, DX: 13, IQ: 3, HT: 14, pv: 4, speed: 18, move: 18, esquiva: 9, aparar: null, bloqueio: null, rd: 0,
        attacks: [{ n: 'Especial (ver livro)', nh: 13, e: '—', t: '' }], note: 'DP 0, RD 0. Alcance C. Tamanho <1 hex. 0 kg. Origem: mito e lenda (Suíça). Ataque especial: veja o livro.' },
    { k: 'fb_tengo', name: 'Tengo', src: 'Fantasy Bestiary, pág. 75', book: 'fantasy_bestiary', cat: 'Criaturas fantásticas', hab: ["Selva", "Montanha"], ST: 40, DX: 14, IQ: 4, HT: 14, pv: 48, speed: 8, move: 8, esquiva: 8, aparar: null, bloqueio: null, rd: 2,
        attacks: [{ n: 'Ataque natural', nh: 14, e: '2D', t: 'corte' }], note: 'DP 1, RD 2. Alcance C,1. Tamanho 2 hex. 544 kg. Origem: mito e lenda (Japão). Tem regras especiais no livro.' },
    { k: 'fb_thunder_sheep', name: 'Ovelha-trovão', src: 'Fantasy Bestiary, pág. 76', book: 'fantasy_bestiary', cat: 'Criaturas fantásticas', hab: [], ST: 18, DX: 13, IQ: 5, HT: 15, pv: 8, speed: 8, move: 8, esquiva: 6, aparar: null, bloqueio: null, rd: 1,
        attacks: [{ n: 'Especial (ver livro)', nh: 13, e: '—', t: '' }], note: 'DP 2, RD 1. Alcance C. Tamanho 1 hex. 45–113 kg. Origem: mito e lenda (China). Ataque especial: veja o livro.' },
    { k: 'fb_tommoraki', name: 'Tommoraki', src: 'Fantasy Bestiary, pág. 76', book: 'fantasy_bestiary', cat: 'Criaturas fantásticas', hab: ["Floresta"], ST: 20, DX: 12, IQ: 9, HT: 12, pv: 25, speed: 10, move: 10, esquiva: 6, aparar: null, bloqueio: null, rd: 3,
        attacks: [{ n: 'Ataque natural', nh: 12, e: '1D', t: 'corte' }], note: 'DP 2, RD 3. Alcance R,C. Tamanho 2 hex. 50 kg. Origem: mito e lenda (Japão). Tem regras especiais no livro.' },
    { k: 'fb_tunguru', name: 'Tunguru', src: 'Fantasy Bestiary, pág. 77', book: 'fantasy_bestiary', cat: 'Criaturas fantásticas', hab: ["Água doce", "Selva"], ST: 45, DX: 12, IQ: 4, HT: 13, pv: 30, speed: 5, move: 5, esquiva: 6, aparar: null, bloqueio: null, rd: 2,
        attacks: [{ n: 'Especial (ver livro)', nh: 12, e: '—', t: '' }], note: 'DP 2, RD 2. Alcance C. Tamanho 20-40 hex. 408–680 kg. Origem: mito e lenda (indígenas sul-americanos). Ataque especial: veja o livro.' },
    { k: 'fb_unicorn_fantasy', name: 'Unicórnio (fantasia)', src: 'Fantasy Bestiary, pág. 77', book: 'fantasy_bestiary', cat: 'Criaturas fantásticas', hab: ["Floresta", "Montanha"], ST: 38, DX: 15, IQ: 10, HT: 16, speed: 18, move: 18, esquiva: 10, aparar: null, bloqueio: null, rd: 1,
        attacks: [{ n: 'Ataque natural', nh: 15, e: '2D+1', t: 'perf' }], note: 'DP 1, RD 1. Alcance C. Tamanho 3 hex. 363–544 kg. Origem: criação de fantasia. Tem regras especiais no livro.' },
    { k: 'fb_unicorn_medieval', name: 'Unicórnio (medieval)', src: 'Fantasy Bestiary, pág. 77', book: 'fantasy_bestiary', cat: 'Criaturas fantásticas', hab: ["Floresta", "Deserto", "Montanha"], ST: 28, DX: 15, IQ: 5, HT: 15, speed: 18, move: 18, esquiva: 10, aparar: null, bloqueio: null, rd: 1,
        attacks: [{ n: 'Ataque natural', nh: 15, e: '2D+1', t: 'perf' }], note: 'DP 1, RD 1. Alcance C. Tamanho 3 hex. 363–544 kg. Origem: mito e lenda (Europa). Tem regras especiais no livro.' },
    { k: 'fb_unktehi', name: 'Unktehi', src: 'Fantasy Bestiary, pág. 78', book: 'fantasy_bestiary', cat: 'Criaturas fantásticas', hab: ["Água doce"], ST: 100, DX: 12, IQ: 4, HT: 13, pv: 50, speed: 9, move: 9, esquiva: 6, aparar: null, bloqueio: null, rd: 2,
        attacks: [{ n: 'Ataque natural', nh: 12, e: '3D+2', t: 'cont' }], note: 'DP 2, RD 2. Alcance C-6. Tamanho 80 hex. 125 t. Origem: mito e lenda (indígenas norte-americanos). Tem regras especiais no livro.' },
    { k: 'fb_vasa_mortis', name: 'Vasa Mortis', src: 'Fantasy Bestiary, pág. 78', book: 'fantasy_bestiary', cat: 'Criaturas fantásticas', hab: ["Pântano", "Planície"], ST: 105, DX: 12, IQ: 4, HT: 16, pv: 65, speed: 7, move: 7, esquiva: 6, aparar: null, bloqueio: null, rd: 2,
        attacks: [{ n: 'Ataque natural', nh: 12, e: '3D-1', t: 'corte' }], note: 'DP 2, RD 2. Alcance 1. Tamanho 10 hex. 1–2 t. Origem: mito e lenda (Anglo-saxã). Tem regras especiais no livro.' },
    { k: 'fb_vodyanye', name: 'Vodyanye', src: 'Fantasy Bestiary, pág. 79', book: 'fantasy_bestiary', cat: 'Criaturas fantásticas', hab: ["Água doce"], ST: 14, DX: 12, IQ: 5, HT: 16, speed: 6, move: 6, esquiva: 7, aparar: null, bloqueio: null, rd: 1,
        attacks: [{ n: 'Especial (ver livro)', nh: 12, e: '—', t: '' }], note: 'DP 1, RD 1. Alcance C,1. Tamanho 1 hex. 68–91 kg. Origem: mito e lenda (Rússia). Ataque especial: veja o livro.' },
    { k: 'fb_waira', name: 'Waira', src: 'Fantasy Bestiary, pág. 79', book: 'fantasy_bestiary', cat: 'Criaturas fantásticas', hab: ["Floresta", "Selva"], ST: 20, DX: 12, IQ: 4, HT: 15, speed: 7, move: 7, esquiva: 7, aparar: null, bloqueio: null, rd: 4,
        attacks: [{ n: 'Ataque natural', nh: 12, e: '1D', t: 'perf' }], note: 'DP 2, RD 4. Alcance C,1. Tamanho 2 hex. 91 kg. Origem: mito e lenda (Japão). Tem regras especiais no livro.' },
    { k: 'fb_wasp_giant', name: 'Vespa gigante', src: 'Fantasy Bestiary, pág. 80', book: 'fantasy_bestiary', cat: 'Criaturas fantásticas', hab: ["Floresta", "Planície"], ST: 14, DX: 14, IQ: 2, HT: 11, speed: 14, move: 14, esquiva: 7, aparar: null, bloqueio: null, rd: 3,
        attacks: [{ n: 'Especial (ver livro)', nh: 14, e: '—', t: '' }], note: 'DP 3, RD 3. Alcance C. Tamanho 2 hex. 27–39 kg. Origem: criação de fantasia. Ataque especial: veja o livro.' },
    { k: 'fb_water_bug_giant', name: 'Barata-d’água gigante', src: 'Fantasy Bestiary, pág. 80', book: 'fantasy_bestiary', cat: 'Criaturas fantásticas', hab: ["Água doce"], ST: 16, DX: 14, IQ: 3, HT: 13, speed: 5, move: 5, esquiva: 7, aparar: null, bloqueio: null, rd: 4,
        attacks: [{ n: 'Ataque natural', nh: 14, e: '1D', t: 'perf' }], note: 'DP 3, RD 4. Alcance C. Tamanho 2 hex. 57–68 kg. Origem: criação de fantasia.' },
    { k: 'fb_water_leaper', name: 'Saltador-d’água', src: 'Fantasy Bestiary, pág. 80', book: 'fantasy_bestiary', cat: 'Criaturas fantásticas', hab: ["Água doce"], ST: 48, DX: 12, IQ: 4, HT: 13, pv: 38, speed: 15, move: 15, esquiva: 8, aparar: null, bloqueio: null, rd: 2,
        attacks: [{ n: 'Ataque natural', nh: 12, e: '2D+2', t: 'corte' }], note: 'DP 1, RD 2. Alcance C. Tamanho 2-3 hex. 272–318 kg. Origem: mito e lenda (Galês).' },
    { k: 'fb_water_tiger_giant_dragonfly_larva', name: 'Tigre-d’água (larva de libélula gigante)', src: 'Fantasy Bestiary, pág. 80', book: 'fantasy_bestiary', cat: 'Criaturas fantásticas', hab: ["Água doce"], ST: 14, DX: 16, IQ: 2, HT: 12, speed: 6, move: 6, esquiva: 8, aparar: null, bloqueio: null, rd: 2,
        attacks: [{ n: 'Ataque natural', nh: 16, e: '1D', t: 'perf' }], note: 'DP 1, RD 2. Alcance C,1. Tamanho 2 hexcs. 27–57 kg. Origem: criação de fantasia. Tem regras especiais no livro.' },
    { k: 'fb_weasel_giant', name: 'Doninha gigante', src: 'Fantasy Bestiary, pág. 81', book: 'fantasy_bestiary', cat: 'Criaturas fantásticas', hab: ["Floresta", "Água doce", "Planície"], ST: 25, DX: 14, IQ: 4, HT: 18, speed: 10, move: 10, esquiva: 7, aparar: null, bloqueio: null, rd: 1,
        attacks: [{ n: 'Ataque natural', nh: 14, e: '1D+1', t: 'corte' }], note: 'DP 1, RD 1. Alcance C. Tamanho 2 hex. 318–680 kg. Origem: criação de fantasia.' },
    { k: 'fb_white_lasher', name: 'Açoitador branco', src: 'Fantasy Bestiary, pág. 81', book: 'fantasy_bestiary', cat: 'Criaturas fantásticas', hab: ["Ártico", "Floresta"], ST: 16, DX: 12, IQ: 4, HT: 14, speed: 7, move: 7, esquiva: 6, aparar: null, bloqueio: null, rd: 2,
        attacks: [{ n: 'Especial (ver livro)', nh: 12, e: '—', t: '' }], note: 'DP 1, RD 2. Alcance R,C. Tamanho 2 hex. 45–57 kg. Origem: criação de fantasia. Ataque especial: veja o livro.' },
    { k: 'fb_wolpertinger', name: 'Wolpertinger', src: 'Fantasy Bestiary, pág. 81', book: 'fantasy_bestiary', cat: 'Criaturas fantásticas', hab: ["Montanha", "Floresta"], ST: 6, DX: 14, IQ: 5, HT: 14, pv: 6, speed: 18, move: 18, esquiva: 10, aparar: null, bloqueio: null, rd: 2,
        attacks: [{ n: 'Ataque natural', nh: 14, e: '1D', t: 'perf' }], note: 'DP 1, RD 2. Alcance C. Tamanho 1 hex. 14 kg. Origem: mito e lenda (Alemanha).' },
    { k: 'fb_wu_kung_ching', name: 'Wu Kung Ching', src: 'Fantasy Bestiary, pág. 82', book: 'fantasy_bestiary', cat: 'Criaturas fantásticas', hab: ["Floresta", "Selva", "Pântano"], ST: 25, DX: 13, IQ: 7, HT: 15, pv: 25, speed: 8, move: 8, esquiva: 7, aparar: null, bloqueio: null, rd: 2,
        attacks: [{ n: 'Ataque natural', nh: 13, e: '1D+1', t: 'perf' }], note: 'DP 2, RD 2. Alcance R,C. Tamanho 4 hex. 272 kg. Origem: mito e lenda (China). Tem regras especiais no livro.' },
    { k: 'fb_yale', name: 'Yale', src: 'Fantasy Bestiary, pág. 82', book: 'fantasy_bestiary', cat: 'Criaturas fantásticas', hab: ["Planície", "Montanha", "Deserto"], ST: 14, DX: 14, IQ: 4, HT: 14, speed: 12, move: 12, esquiva: 7, aparar: null, bloqueio: null, rd: 0,
        attacks: [{ n: 'Ataque natural', nh: 14, e: '1D+1', t: 'perf' }], note: 'DP 0, RD 0. Alcance C,1. Tamanho 2 hex. 363–862 kg. Origem: mito e lenda (Europa). Tem regras especiais no livro.' },
    { k: 'fb_zombie_gerbils', name: 'Gerbos zumbis', src: 'Fantasy Bestiary, pág. 82', book: 'fantasy_bestiary', cat: 'Criaturas fantásticas', hab: ["Qualquer lugar"], ST: 1, DX: 12, IQ: 2, HT: 14, pv: 2, speed: 4, move: 4, esquiva: 6, aparar: null, bloqueio: null, rd: 0,
        attacks: [{ n: 'Ataque natural', nh: 12, e: '1D', t: '' }], note: 'DP 0, RD 0. Alcance C. Tamanho <1 hex. 1 kg. Origem: criação de fantasia. Tem regras especiais no livro.' },
    { k: 'fb_hatchling_dragon', name: 'Dragão filhote', src: 'Fantasy Bestiary, pág. 83', book: 'fantasy_bestiary', cat: 'Dragões', hab: ["Montanha"], ST: 12, DX: 9, IQ: 10, HT: 12, speed: 8, move: 8, esquiva: 4, aparar: null, bloqueio: null, rd: 1,
        attacks: [{ n: 'Ataque natural', nh: 9, e: '1D-1', t: 'corte' }], note: 'DP 1, RD 1. Alcance R,C  Move on the ground is 4. Tamanho 2 hexcs. 68–91 kg. Tem regras especiais no livro.' },
    { k: 'fb_young_dragon_20_years_old', name: 'Dragão jovem (20 anos)', src: 'Fantasy Bestiary, pág. 84', book: 'fantasy_bestiary', cat: 'Dragões', hab: ["Montanha"], ST: 20, DX: 11, IQ: 11, HT: 15, pv: 20, speed: 10, move: 10, esquiva: 5, aparar: null, bloqueio: null, rd: 2,
        attacks: [{ n: 'Ataque natural', nh: 11, e: '1D+1', t: 'corte' }], note: 'DP 1, RD 2. Alcance R,C,1  Move on the ground is 5. Likely to know at least one non-dragon languzge. Tamanho 4 hex. 227–363 kg. Tem regras especiais no livro.' },
    { k: 'fb_adolescent_dragon_100_years_old', name: 'Dragão adolescente (100 anos)', src: 'Fantasy Bestiary, pág. 84', book: 'fantasy_bestiary', cat: 'Dragões', hab: ["Montanha"], ST: 32, DX: 12, IQ: 12, HT: 15, pv: 32, speed: 12, move: 12, esquiva: 6, aparar: null, bloqueio: null, rd: 3,
        attacks: [{ n: 'Ataque natural', nh: 12, e: '2D', t: 'corte' }], note: 'DP 2, RD 3. Alcance R,C,1  Move on the ground is 6.  Likely to know several languages and 1d spells at level. Tamanho 4 hexcs. 363–721 kg. Tem regras especiais no livro.' },
    { k: 'fb_young_adult_dragon_200_years_old', name: 'Dragão adulto jovem (200 anos)', src: 'Fantasy Bestiary, pág. 84', book: 'fantasy_bestiary', cat: 'Dragões', hab: ["Montanha"], ST: 45, DX: 13, IQ: 13, HT: 15, pv: 48, speed: 14, move: 14, esquiva: 6, aparar: null, bloqueio: null, rd: 4,
        attacks: [{ n: 'Ataque natural', nh: 13, e: '2D+1', t: 'corte' }], note: 'DP 3, RD 4. Alcance R,C,1  Move on the ground is 6.  Likely to know several languages and 2d spells at level. Tamanho 10 hex. 454–1 kg. Tem regras especiais no livro.' },
    { k: 'fb_adult_dragon_300_years_old', name: 'Dragão adulto (300 anos)', src: 'Fantasy Bestiary, pág. 84', book: 'fantasy_bestiary', cat: 'Dragões', hab: ["Montanha"], ST: 55, DX: 14, IQ: 14, HT: 15, pv: 62, speed: 18, move: 18, esquiva: 6, aparar: null, bloqueio: null, rd: 6,
        attacks: [{ n: 'Ataque natural', nh: 14, e: '3D', t: 'perf' }], note: 'DP 4, RD 6. Alcance R,C-2  Move on the ground is 6. Likely to know many languages and 4d spells at level 21+. Tamanho 10 hex. 680–1134 kg. Tem regras especiais no livro.' },
    { k: 'fb_old_adult_500_years_old', name: 'Dragão adulto velho (500 anos)', src: 'Fantasy Bestiary, pág. 84', book: 'fantasy_bestiary', cat: 'Dragões', hab: ["Montanha"], ST: 65, DX: 14, IQ: 15, HT: 15, pv: 80, speed: 22, move: 22, esquiva: 6, aparar: null, bloqueio: null, rd: 6,
        attacks: [{ n: 'Ataque natural', nh: 14, e: '3D+1', t: 'perf' }], note: 'DP 4, RD 6. Alcance R,C-2  Move on the ground is 6.  Likely to know all modern languages and 2dx5 spells at. Tamanho 12 hex. 1134–1361 kg. Tem regras especiais no livro.' },
    { k: 'fb_monstrous_dragon_1_000_years_old', name: 'Dragão monstruoso (1.000 anos)', src: 'Fantasy Bestiary, pág. 84', book: 'fantasy_bestiary', cat: 'Dragões', hab: ["Montanha"], ST: 70, DX: 14, IQ: 16, HT: 15, pv: 90, speed: 26, move: 26, esquiva: 6, aparar: null, bloqueio: null, rd: 7,
        attacks: [{ n: 'Ataque natural', nh: 14, e: '3D+1', t: 'perf' }], note: 'DP 4, RD 7. Alcance R,C-2  Move on the ground is 6.  Likely to know all languages and 2dx10 spells at level. Tamanho 14+ hex. 1361 kg. Tem regras especiais no livro.' },
    { k: 'fb_aitvaras', name: 'Aitvaras', src: 'Fantasy Bestiary, pág. 86', book: 'fantasy_bestiary', cat: 'Dragões', hab: ["Floresta"], ST: 4, DX: 16, IQ: 10, HT: 12, pv: 5, speed: 16, move: 16, esquiva: 8, aparar: null, bloqueio: null, rd: 1,
        attacks: [{ n: 'Ataque natural', nh: 16, e: '1D-4', t: 'cont' }], note: 'DP 1, RD 1. Alcance C. Tamanho <1 hex. 2–5 kg. Origem: mito e lenda (Lituânia). Tem regras especiais no livro.' },
    { k: 'fb_ajatar', name: 'Ajatar', src: 'Fantasy Bestiary, pág. 86', book: 'fantasy_bestiary', cat: 'Dragões', hab: ["Floresta", "Pântano"], ST: 35, DX: 14, IQ: 10, HT: 12, pv: 35, speed: 4, move: 4, esquiva: 8, aparar: null, bloqueio: null, rd: 4,
        attacks: [{ n: 'Ataque natural', nh: 14, e: '2D-1', t: '' }], note: 'DP 3, RD 4. Alcance R,C,1. Tamanho 6 hex. 272 kg. Origem: mito e lenda (Finlândia). Tem regras especiais no livro.' },
    { k: 'fb_azhi_dahaka', name: 'Azhi Dahaka', src: 'Fantasy Bestiary, pág. 86', book: 'fantasy_bestiary', cat: 'Dragões', hab: ["Montanha"], ST: 100, DX: 14, IQ: 8, HT: 14, pv: 90, speed: 26, move: 26, esquiva: 6, aparar: null, bloqueio: null, rd: 7,
        attacks: [{ n: 'Ataque natural', nh: 14, e: '4D+1', t: 'perf' }], note: 'DP 4, RD 7. Alcance R,C-2. Tamanho 18 hex. 1814 kg. Origem: mito e lenda (Pérsia). Tem regras especiais no livro.' },
    { k: 'fb_gandarewa', name: 'Gandarewa', src: 'Fantasy Bestiary, pág. 87', book: 'fantasy_bestiary', cat: 'Dragões', hab: ["Pântano"], ST: 150, DX: 14, IQ: 16, HT: 15, pv: 110, speed: 14, move: 14, esquiva: 6, aparar: null, bloqueio: null, rd: 7,
        attacks: [{ n: 'Ataque natural', nh: 14, e: '6D+1', t: 'perf' }], note: 'DP 4, RD 7. Alcance R,C-2. Tamanho 20+ hex. 25–30 t. Origem: mito e lenda (Pérsia). Tem regras especiais no livro.' },
    { k: 'fb_bena', name: 'Bena', src: 'Fantasy Bestiary, pág. 87', book: 'fantasy_bestiary', cat: 'Dragões', hab: ["Água doce", "Mar"], ST: 32, DX: 14, IQ: 5, HT: 15, pv: 32, speed: 10, move: 10, esquiva: 6, aparar: null, bloqueio: null, rd: 3,
        attacks: [{ n: 'Ataque natural', nh: 14, e: '2D-1', t: 'corte' }], note: 'DP 2, RD 3. Alcance R,C,1. Tamanho 7 hexcs. 5–7 t. Origem: mito e lenda (Malaia).' },
    { k: 'fb_herren_surge', name: 'Herren-Surge', src: 'Fantasy Bestiary, pág. 87', book: 'fantasy_bestiary', cat: 'Dragões', hab: ["Montanha"], ST: 45, DX: 12, IQ: 3, HT: 14, pv: 35, speed: 4, move: 4, esquiva: 6, aparar: null, bloqueio: null, rd: 1,
        attacks: [{ n: 'Ataque natural', nh: 12, e: '2D', t: '' }], note: 'DP 1, RD 1. Alcance C,1-6. Tamanho 10 hex. 1 t. Origem: mito e lenda (Basca). Tem regras especiais no livro.' },
    { k: 'fb_kakutan', name: 'Kakutan', src: 'Fantasy Bestiary, pág. 88', book: 'fantasy_bestiary', cat: 'Dragões', hab: ["Montanha", "Planície"], ST: 45, DX: 13, IQ: 13, HT: 15, pv: 20, speed: 14, move: 14, esquiva: 7, aparar: null, bloqueio: null, rd: 2,
        attacks: [{ n: 'Ataque natural', nh: 13, e: '2D+1', t: 'corte' }], note: 'DP 2, RD 2. Alcance R,C,1. Tamanho 3 hex. 363–680 kg. Origem: mito e lenda (China). Tem regras especiais no livro.' },
    { k: 'fb_ladon', name: 'Ladon', src: 'Fantasy Bestiary, pág. 88', book: 'fantasy_bestiary', cat: 'Dragões', hab: ["Montanha"], ST: 40, DX: 12, IQ: 12, HT: 15, pv: 40, speed: 5, move: 5, esquiva: 6, aparar: null, bloqueio: null, rd: 3,
        attacks: [{ n: 'Ataque natural', nh: 12, e: '2D', t: 'corte' }], note: 'DP 2, RD 3. Alcance R,C,1. Tamanho 10 hex. 1 t. Origem: mito e lenda (Grécia). Tem regras especiais no livro.' },
    { k: 'fb_lotan', name: 'Lotan', src: 'Fantasy Bestiary, pág. 89', book: 'fantasy_bestiary', cat: 'Dragões', hab: ["Montanha"], ST: 32, DX: 12, IQ: 4, HT: 15, pv: 32, speed: 5, move: 5, esquiva: 6, aparar: null, bloqueio: null, rd: 3,
        attacks: [{ n: 'Ataque natural', nh: 12, e: '2D-1', t: 'corte' }], note: 'DP 2, RD 3. Alcance R,C,1. Tamanho 4 hex. 181–363 kg. Origem: mito e lenda (Canaã).' },
    { k: 'fb_kioh_lung_young_dragon', name: 'Kioh-Lung (dragão jovem)', src: 'Fantasy Bestiary, pág. 89', book: 'fantasy_bestiary', cat: 'Dragões', hab: ["Floresta"], ST: 20, DX: 12, IQ: 16, HT: 15, pv: 40, speed: 16, move: 16, esquiva: 7, aparar: null, bloqueio: null, rd: 4,
        attacks: [{ n: 'Ataque natural', nh: 12, e: '2D', t: 'corte' }], note: 'DP 3, RD 4. Alcance C. Tamanho 6 hex. 4–1 t. Origem: mito e lenda (China).' },
    { k: 'fb_li_ying_lung_earth_dragon', name: 'Li Ying Lung (dragão da terra)', src: 'Fantasy Bestiary, pág. 89', book: 'fantasy_bestiary', cat: 'Dragões', hab: ["Deserto", "Montanha"], ST: 80, DX: 14, IQ: 16, HT: 15, pv: 80, speed: 8, move: 8, esquiva: 6, aparar: null, bloqueio: null, rd: 6,
        attacks: [{ n: 'Ataque natural', nh: 14, e: '4D', t: 'corte' }], note: 'DP 4, RD 6. Alcance C,1. Tamanho 6 hex. 1–2 t. Origem: mito e lenda (China).' },
    { k: 'fb_ying_lung_wang_sea_dragon', name: 'Ying Lung Wang (dragão do mar)', src: 'Fantasy Bestiary, pág. 89', book: 'fantasy_bestiary', cat: 'Dragões', hab: ["Mar"], ST: 90, DX: 12, IQ: 18, HT: 15, pv: 90, speed: 6, move: 6, esquiva: 6, aparar: null, bloqueio: null, rd: 10,
        attacks: [{ n: 'Ataque natural', nh: 12, e: '5D', t: 'corte' }], note: 'DP 10, RD 10. Alcance C,1. Tamanho 60+ hex. 100 t. Origem: mito e lenda (China).' },
    { k: 'fb_pan_ying_lung_cloud_dragon', name: 'P’an Ying Lung (dragão das nuvens)', src: 'Fantasy Bestiary, pág. 89', book: 'fantasy_bestiary', cat: 'Dragões', hab: ["Pântano"], ST: 55, DX: 20, IQ: 18, HT: 15, pv: 70, speed: 16, move: 16, esquiva: 7, aparar: null, bloqueio: null, rd: 4,
        attacks: [{ n: 'Ataque natural', nh: 20, e: '3D-1', t: 'corte' }], note: 'DP 3, RD 4. Alcance C-2. Tamanho 18 hex. 1–2 t. Origem: mito e lenda (China).' },
    { k: 'fb_shen_ying_lung_river_dragon', name: 'Shen Ying Lung (dragão dos rios)', src: 'Fantasy Bestiary, pág. 89', book: 'fantasy_bestiary', cat: 'Dragões', hab: ["Qualquer lugar"], ST: 60, DX: 15, IQ: 20, HT: 15, pv: 75, speed: 22, move: 22, esquiva: 6, aparar: null, bloqueio: null, rd: 6,
        attacks: [{ n: 'Ataque natural', nh: 15, e: '3D', t: 'corte' }], note: 'DP 4, RD 6. Alcance C-2. Tamanho 16 hex. 10 t. Origem: mito e lenda (China).' },
    { k: 'fb_mashenomak', name: 'Mashenomak', src: 'Fantasy Bestiary, pág. 91', book: 'fantasy_bestiary', cat: 'Dragões', hab: ["Mar", "Floresta"], ST: 62, DX: 14, IQ: 5, HT: 15, pv: 45, speed: 8, move: 8, esquiva: 7, aparar: null, bloqueio: null, rd: 2,
        attacks: [{ n: 'Ataque natural', nh: 14, e: '3D', t: 'perf' }], note: 'DP 1, RD 2. Alcance R,C-2. Tamanho 12 hex. 10 t. Origem: mito e lenda (Algonquinos).' },
    { k: 'fb_moghur', name: 'Moghur', src: 'Fantasy Bestiary, pág. 91', book: 'fantasy_bestiary', cat: 'Dragões', hab: ["Montanha", "Planície"], ST: 52, DX: 14, IQ: 3, HT: 15, pv: 80, speed: 22, move: 22, esquiva: 6, aparar: null, bloqueio: null, rd: 6,
        attacks: [{ n: 'Ataque natural', nh: 14, e: '3D', t: 'perf' }], note: 'DP 4, RD 6. Alcance R,C-2. Tamanho 12 hex. 0–227 kg. Origem: mito e lenda (Mongólia). Tem regras especiais no livro.' },
    { k: 'fb_mulala', name: 'Mulala', src: 'Fantasy Bestiary, pág. 91', book: 'fantasy_bestiary', cat: 'Dragões', hab: ["Selva", "Montanha"], ST: 25, DX: 14, IQ: 4, HT: 15, pv: 20, speed: 6, move: 6, esquiva: 5, aparar: null, bloqueio: null, rd: 2,
        attacks: [{ n: 'Ataque natural', nh: 14, e: '1D+2', t: 'corte' }], note: 'DP 1, RD 2. Alcance Cl. Tamanho 6 hex. 340 kg. Origem: mito e lenda (África). Tem regras especiais no livro.' },
    { k: 'fb_mushussu', name: 'Mushussu', src: 'Fantasy Bestiary, pág. 91', book: 'fantasy_bestiary', cat: 'Dragões', hab: ["Montanha", "Deserto"], ST: 60, DX: 14, IQ: 3, HT: 15, pv: 25, speed: 8, move: 8, esquiva: 8, aparar: null, bloqueio: null, rd: 6,
        attacks: [{ n: 'Ataque natural', nh: 14, e: '2D+2', t: 'corte' }], note: 'DP 4, RD 6. Alcance R,C.1. Tamanho 4 hex. 680–1134 kg. Origem: mito e lenda (Babilônia). Tem regras especiais no livro.' },
    { k: 'fb_palraujuk', name: 'Palraujuk', src: 'Fantasy Bestiary, pág. 92', book: 'fantasy_bestiary', cat: 'Dragões', hab: ["Ártico"], ST: 55, DX: 14, IQ: 9, HT: 15, pv: 62, speed: 6, move: 6, esquiva: 6, aparar: null, bloqueio: null, rd: 5,
        attacks: [{ n: 'Ataque natural', nh: 14, e: '2D+2', t: 'perf' }], note: 'DP 3, RD 5. Alcance R,C-2. Tamanho 10 hex. 8–10 t. Origem: mito e lenda (Esquimó). Tem regras especiais no livro.' },
    { k: 'fb_peist', name: 'Peist', src: 'Fantasy Bestiary, pág. 92', book: 'fantasy_bestiary', cat: 'Dragões', hab: ["Água doce"], ST: 45, DX: 13, IQ: 8, HT: 15, pv: 48, speed: 10, move: 10, esquiva: 7, aparar: null, bloqueio: null, rd: 4,
        attacks: [{ n: 'Ataque natural', nh: 13, e: '2D+1', t: 'corte' }], note: 'DP 3, RD 4. Alcance R,C,1. Tamanho 7 hex. 7 t. Origem: mito e lenda (Irlanda). Tem regras especiais no livro.' },
    { k: 'fb_petty_drake', name: 'Draco menor', src: 'Fantasy Bestiary, pág. 92', book: 'fantasy_bestiary', cat: 'Dragões', hab: ["Montanha", "Deserto"], ST: 4, DX: 15, IQ: 6, HT: 14, pv: 6, speed: 16, move: 16, esquiva: 8, aparar: null, bloqueio: null, rd: 1,
        attacks: [{ n: 'Ataque natural', nh: 15, e: '1D-4', t: 'corte' }], note: 'DP 1, RD 1. Alcance C,1. Tamanho <1 hex. 0–18 kg. Origem: criação de fantasia. Tem regras especiais no livro.' },
    { k: 'fb_piasa', name: 'Piasa', src: 'Fantasy Bestiary, pág. 92', book: 'fantasy_bestiary', cat: 'Dragões', hab: ["Água doce"], ST: 50, DX: 13, IQ: 4, HT: 15, pv: 55, speed: 6, move: 6, esquiva: 7, aparar: null, bloqueio: null, rd: 4,
        attacks: [{ n: 'Ataque natural', nh: 13, e: '3D-1', t: 'perf' }], note: 'DP 3, RD 4. Alcance R,C-2. Tamanho 10 hex. 499–635 kg. Origem: mito e lenda (indígenas norte-americanos). Tem regras especiais no livro.' },
    { k: 'fb_rahab', name: 'Rahab', src: 'Fantasy Bestiary, pág. 93', book: 'fantasy_bestiary', cat: 'Dragões', hab: ["Montanha", "Deserto", "Pântano"], ST: 60, DX: 14, IQ: 14, HT: 15, pv: 62, speed: 18, move: 18, esquiva: 6, aparar: null, bloqueio: null, rd: 7,
        attacks: [{ n: 'Ataque natural', nh: 14, e: '2D+2', t: 'perf' }], note: 'DP 4, RD 7. Alcance R,C-2. Tamanho 10 hex. 680–1134 kg. Origem: mito e lenda (Hebraica). Tem regras especiais no livro.' },
    { k: 'fb_shan', name: 'Shan', src: 'Fantasy Bestiary, pág. 93', book: 'fantasy_bestiary', cat: 'Dragões', hab: ["Montanha", "Planície"], ST: 22, DX: 12, IQ: 12, HT: 14, pv: 20, speed: 5, move: 5, esquiva: 6, aparar: null, bloqueio: null, rd: 1,
        attacks: [{ n: 'Ataque natural', nh: 12, e: '1D+1', t: 'corte' }], note: 'DP 1, RD 1. Alcance C,1. Tamanho 6 hex. 272 kg. Origem: mito e lenda (China).' },
    { k: 'fb_tarasque', name: 'Tarasque', src: 'Fantasy Bestiary, pág. 93', book: 'fantasy_bestiary', cat: 'Dragões', hab: ["Água doce"], ST: 75, DX: 14, IQ: 5, HT: 15, pv: 100, speed: 7, move: 7, esquiva: 7, aparar: null, bloqueio: null, rd: 4,
        attacks: [{ n: 'Ataque natural', nh: 14, e: '3D+1', t: 'perf' }], note: 'DP 4, RD 4. Alcance C-2. Tamanho 16 hex. 15 t. Origem: mito e lenda (Europa). Tem regras especiais no livro.' },
    { k: 'fb_thuban', name: 'Thu’ban', src: 'Fantasy Bestiary, pág. 93', book: 'fantasy_bestiary', cat: 'Dragões', hab: ["Deserto", "Montanha"], ST: 132, DX: 14, IQ: 7, HT: 15, pv: 110, speed: 8, move: 8, esquiva: 4, aparar: null, bloqueio: null, rd: 7,
        attacks: [{ n: 'Ataque natural', nh: 14, e: '6D', t: 'perf' }], note: 'DP 5, RD 7. Alcance R,C-2. Tamanho 40 hex. 30 t. Origem: mito e lenda (Arábia). Tem regras especiais no livro.' },
    { k: 'fb_vritra', name: 'Vritra', src: 'Fantasy Bestiary, pág. 94', book: 'fantasy_bestiary', cat: 'Dragões', hab: ["Montanha"], ST: 80, DX: 13, IQ: 13, HT: 14, pv: 90, speed: 18, move: 18, esquiva: 6, aparar: null, bloqueio: null, rd: 6,
        attacks: [{ n: 'Ataque natural', nh: 13, e: '4D', t: 'perf' }], note: 'DP 3, RD 6. Alcance R,C-2. Tamanho 16 hex. 1361 kg. Origem: mito e lenda (Índia). Tem regras especiais no livro.' },
    { k: 'fb_wyvern', name: 'Serpe (wyvern)', src: 'Fantasy Bestiary, pág. 94', book: 'fantasy_bestiary', cat: 'Dragões', hab: ["Montanha", "Deserto", "Floresta"], ST: 25, DX: 14, IQ: 6, HT: 14, pv: 27, speed: 20, move: 20, esquiva: 10, aparar: null, bloqueio: null, rd: 3,
        attacks: [{ n: 'Especial (ver livro)', nh: 14, e: '—', t: '' }], note: 'DP 2, RD 3. Alcance C-2. Tamanho 10 hex. 363–454 kg. Origem: mito e lenda (Europa). Ataque especial: veja o livro.' },
    { k: 'fb_bloodvines', name: 'Vinhas de sangue', src: 'Fantasy Bestiary, pág. 95', book: 'fantasy_bestiary', cat: 'Plantas fantásticas', hab: ["Floresta", "Selva"], ST: 14, DX: 11, IQ: 1, HT: 13, pv: 15, speed: 0, move: 0, esquiva: 0, aparar: null, bloqueio: null, rd: 1,
        attacks: [{ n: 'Ataque natural', nh: 11, e: '1D', t: 'perf' }], note: 'DP 0, RD 1. Alcance C1. Tamanho 2-3 hex. 5–9 kg. Origem: criação de fantasia.' },
    { k: 'fb_calabash', name: 'Cabaça', src: 'Fantasy Bestiary, pág. 95', book: 'fantasy_bestiary', cat: 'Plantas fantásticas', hab: ["Selva", "Floresta"], ST: 0, DX: 0, IQ: 0, HT: 1, speed: 0, move: 0, esquiva: 0, aparar: null, bloqueio: null, rd: 0,
        attacks: [{ n: 'Especial (ver livro)', nh: 10, e: '—', t: '' }], note: 'DP 0, RD 0. Tamanho <1 hex. 2 kg. Origem: mito e lenda (África e Oriente). Planta sem atributos de combate. Ataque especial: veja o livro.' },
    { k: 'fb_devilbush', name: 'Arbusto-do-diabo', src: 'Fantasy Bestiary, pág. 96', book: 'fantasy_bestiary', cat: 'Plantas fantásticas', hab: ["Floresta", "Planície", "Selva", "Montanha"], ST: 10, DX: 12, IQ: 1, HT: 14, pv: 35, speed: 0, move: 0, esquiva: 0, aparar: null, bloqueio: null, rd: 3,
        attacks: [{ n: 'Especial (ver livro)', nh: 12, e: '—', t: '' }], note: 'DP 0, RD 3. Alcance C,1. Tamanho 7-19 hexcs. 91 kg. Origem: criação de fantasia. Ataque especial: veja o livro.' },
    { k: 'fb_drop_weeds', name: 'Ervas-que-caem', src: 'Fantasy Bestiary, pág. 96', book: 'fantasy_bestiary', cat: 'Plantas fantásticas', hab: ["Planície", "Montanha", "Selva"], ST: 0, DX: 0, IQ: 1, HT: 1, speed: 0, move: 0, esquiva: 0, aparar: null, bloqueio: null, rd: 0,
        attacks: [{ n: 'Especial (ver livro)', nh: 10, e: '—', t: '' }], note: 'DP 0, RD 0. Alcance *. Tamanho 50-500 hex. Origem: criação de fantasia. Planta sem atributos de combate. Ataque especial: veja o livro.' },
    { k: 'fb_dry_grass', name: 'Capim seco', src: 'Fantasy Bestiary, pág. 97', book: 'fantasy_bestiary', cat: 'Plantas fantásticas', hab: ["Planície", "Deserto"], ST: 0, DX: 0, IQ: 1, HT: 10, speed: 0, move: 0, esquiva: 0, aparar: null, bloqueio: null, rd: 0,
        attacks: [{ n: 'Ataque natural', nh: 10, e: '1D-1', t: '' }], note: 'DP 0, RD 0. Alcance C. Tamanho 50-100 hex. Origem: criação de fantasia. Planta sem atributos de combate.' },
    { k: 'fb_fairy_thorn', name: 'Espinheiro das fadas', src: 'Fantasy Bestiary, pág. 97', book: 'fantasy_bestiary', cat: 'Plantas fantásticas', hab: ["Floresta"], ST: 18, DX: 14, IQ: 7, HT: 14, pv: 32, speed: 0, move: 0, esquiva: 0, aparar: null, bloqueio: null, rd: 3,
        attacks: [{ n: 'Especial (ver livro)', nh: 14, e: '—', t: '' }], note: 'DP 2, RD 3. Alcance R. Tamanho 1-3 hex. 363–454 kg. Origem: mito e lenda (Irlanda). Ataque especial: veja o livro.' },
    { k: 'fb_fear_gortach', name: 'Fear Gortach', src: 'Fantasy Bestiary, pág. 98', book: 'fantasy_bestiary', cat: 'Plantas fantásticas', hab: ["Planície", "Montanha"], ST: 0, DX: 0, IQ: 1, HT: 1, speed: 0, move: 0, esquiva: 0, aparar: null, bloqueio: null, rd: 0,
        attacks: [{ n: 'Especial (ver livro)', nh: 10, e: '—', t: '' }], note: 'DP 0, RD 0. Alcance C. Tamanho 3-50 hex. Origem: mito e lenda (Irlanda). Planta sem atributos de combate. Ataque especial: veja o livro.' },
    { k: 'fb_healing_grass', name: 'Erva curativa', src: 'Fantasy Bestiary, pág. 98', book: 'fantasy_bestiary', cat: 'Plantas fantásticas', hab: ["Floresta", "Planície"], ST: 0, DX: 0, IQ: 1, HT: 1, speed: 0, move: 0, esquiva: 0, aparar: null, bloqueio: null, rd: 0,
        attacks: [{ n: 'Especial (ver livro)', nh: 10, e: '—', t: '' }], note: 'DP 0, RD 0. Tamanho 1-10 hex. Origem: mito e lenda (Hungria). Planta sem atributos de combate. Ataque especial: veja o livro.' },
    { k: 'fb_herecine', name: 'Herecine', src: 'Fantasy Bestiary, pág. 98', book: 'fantasy_bestiary', cat: 'Plantas fantásticas', hab: ["Planície", "Água doce"], ST: 14, DX: 0, IQ: 11, HT: 13, pv: 45, speed: 0, move: 0, esquiva: 0, aparar: null, bloqueio: null, rd: 3,
        attacks: [{ n: 'Ataque natural', nh: 10, e: '1D', t: 'cont' }], note: 'DP 0, RD 3. Alcance C. Tamanho 7 hex. 64 kg. Origem: mito e lenda (Europa).' },
    { k: 'fb_hitobana', name: 'Hitobana', src: 'Fantasy Bestiary, pág. 98', book: 'fantasy_bestiary', cat: 'Plantas fantásticas', hab: ["Floresta"], ST: 0, DX: 0, IQ: 1, HT: 1, speed: 0, move: 0, esquiva: 0, aparar: null, bloqueio: null, rd: 0,
        attacks: [{ n: 'Especial (ver livro)', nh: 10, e: '—', t: '' }], note: 'DP 0, RD 0. Tamanho <1 hex. Origem: mito e lenda (Japão). Planta sem atributos de combate. Ataque especial: veja o livro.' },
    { k: 'fb_lotus', name: 'Lótus', src: 'Fantasy Bestiary, pág. 98', book: 'fantasy_bestiary', cat: 'Plantas fantásticas', hab: ["Deserto", "Planície"], ST: 0, DX: 0, IQ: 0, HT: 1, speed: 0, move: 0, esquiva: 0, aparar: null, bloqueio: null, rd: 0,
        attacks: [{ n: 'Especial (ver livro)', nh: 10, e: '—', t: '' }], note: 'DP 0, RD 0. Tamanho <1 hex. 0 kg. Origem: mito e lenda (Grécia). Planta sem atributos de combate. Ataque especial: veja o livro.' },
    { k: 'fb_mandrake', name: 'Mandrágora', src: 'Fantasy Bestiary, pág. 99', book: 'fantasy_bestiary', cat: 'Plantas fantásticas', hab: ["Floresta", "Planície"], ST: 0, DX: 0, IQ: 0, HT: 1, speed: 0, move: 0, esquiva: 0, aparar: null, bloqueio: null, rd: 0,
        attacks: [{ n: 'Especial (ver livro)', nh: 10, e: '—', t: '' }], note: 'DP 0, RD 0. Tamanho <1 hex. 0 kg. Origem: mito e lenda (Europa). Planta sem atributos de combate. Ataque especial: veja o livro.' },
    { k: 'fb_moly', name: 'Moly', src: 'Fantasy Bestiary, pág. 99', book: 'fantasy_bestiary', cat: 'Plantas fantásticas', hab: ["Planície", "Floresta", "Pântano"], ST: 0, DX: 0, IQ: 0, HT: 1, speed: 0, move: 0, esquiva: 0, aparar: null, bloqueio: null, rd: 0,
        attacks: [{ n: 'Especial (ver livro)', nh: 10, e: '—', t: '' }], note: 'DP 0, RD 0. Tamanho <1 hex. 0 kg. Origem: mito e lenda (Grécia). Planta sem atributos de combate. Ataque especial: veja o livro.' },
    { k: 'fb_mushroom_ogre', name: 'Ogro-cogumelo', src: 'Fantasy Bestiary, pág. 100', book: 'fantasy_bestiary', cat: 'Plantas fantásticas', hab: ["Floresta", "Selva", "Pântano"], ST: 40, DX: 12, IQ: 2, HT: 17, pv: 38, speed: 5, move: 5, esquiva: 6, aparar: null, bloqueio: null, rd: 0,
        attacks: [{ n: 'Ataque natural', nh: 12, e: '2D+2', t: 'cont' }], note: 'DP 0, RD 0. Alcance C. Tamanho 7 hex. 136 kg. Origem: mito e lenda (Japão).' },
    { k: 'fb_peridexion_tree', name: 'Árvore peridexion', src: 'Fantasy Bestiary, pág. 100', book: 'fantasy_bestiary', cat: 'Plantas fantásticas', hab: ["Floresta"], ST: 0, DX: 0, IQ: 0, HT: 1, speed: 0, move: 0, esquiva: 0, aparar: null, bloqueio: null, rd: 4,
        attacks: [{ n: 'Especial (ver livro)', nh: 10, e: '—', t: '' }], note: 'DP 0, RD 4. Tamanho 1-7 hex. 45–907 kg. Origem: mito e lenda (Europa). Planta sem atributos de combate. Ataque especial: veja o livro.' },
    { k: 'fb_pohutukawa', name: 'Pohutukawa', src: 'Fantasy Bestiary, pág. 100', book: 'fantasy_bestiary', cat: 'Plantas fantásticas', hab: ["Floresta", "Selva", "Montanha"], ST: 50, DX: 11, IQ: 12, HT: 13, pv: 75, speed: 0, move: 0, esquiva: 0, aparar: null, bloqueio: null, rd: 6,
        attacks: [{ n: 'Ataque natural', nh: 11, e: '8D-1', t: 'cont' }], note: 'DP 3, RD 6. Alcance C-2. Tamanho 1 hex. 1134 kg. Origem: mito e lenda (Maori).' },
    { k: 'fb_puff_weed', name: 'Erva-sopro', src: 'Fantasy Bestiary, pág. 101', book: 'fantasy_bestiary', cat: 'Plantas fantásticas', hab: ["Deserto", "Planície"], ST: 0, DX: 0, IQ: 1, HT: 8, speed: 0, move: 0, esquiva: 0, aparar: null, bloqueio: null, rd: 0,
        attacks: [{ n: 'Especial (ver livro)', nh: 10, e: '—', t: '' }], note: 'DP 0, RD 0. Alcance C,1. Tamanho 7 hexcs. 2–11 kg. Origem: criação de fantasia. Planta sem atributos de combate. Ataque especial: veja o livro.' },
    { k: 'fb_sky_high_tree', name: 'Árvore que toca o céu', src: 'Fantasy Bestiary, pág. 101', book: 'fantasy_bestiary', cat: 'Plantas fantásticas', hab: ["Qualquer lugar"], ST: 0, DX: 0, IQ: 1, HT: 17, pv: 5000, speed: 0, move: 0, esquiva: 0, aparar: null, bloqueio: null, rd: 7,
        attacks: [{ n: 'Especial (ver livro)', nh: 10, e: '—', t: '' }], note: 'DP 3, RD 7. Tamanho Vast. Origem: mito e lenda (Hungria). Planta sem atributos de combate. Ataque especial: veja o livro.' },
    { k: 'fb_tangle_weeds', name: 'Ervas-enredadeiras', src: 'Fantasy Bestiary, pág. 101', book: 'fantasy_bestiary', cat: 'Plantas fantásticas', hab: ["Floresta", "Planície"], ST: 13, DX: 12, IQ: 0, HT: 14, pv: 27, speed: 0, move: 0, esquiva: 0, aparar: null, bloqueio: null, rd: 1,
        attacks: [{ n: 'Especial (ver livro)', nh: 12, e: '—', t: '' }], note: 'DP 0, RD 1. Alcance C,1. Tamanho 1 hex. 7–11 kg. Origem: criação de fantasia. Ataque especial: veja o livro.' },
    { k: 'fb_amphisbaena', name: 'Anfisbena', src: 'Fantasy Bestiary, pág. 103', book: 'fantasy_bestiary', cat: 'Criaturas fantásticas', hab: ["Subterrâneo", "Deserto", "Floresta", "Selva"], ST: 2, DX: 13, IQ: 4, HT: 15, pv: 3, speed: 4, move: 4, esquiva: 7, aparar: null, bloqueio: null, rd: 0,
        attacks: [{ n: 'Especial (ver livro)', nh: 13, e: '—', t: '' }], note: 'DP 0, RD 0. Alcance C, 1. Tamanho <1 hex. 1–3 kg. Origem: mito e lenda (Europa). Ataque especial: veja o livro.' },
    { k: 'fb_hemorrhosis', name: 'Hemorróis', src: 'Fantasy Bestiary, pág. 103', book: 'fantasy_bestiary', cat: 'Criaturas fantásticas', hab: [], ST: 3, DX: 13, IQ: 3, HT: 14, pv: 4, speed: 3, move: 3, esquiva: 7, aparar: null, bloqueio: null, rd: 0,
        attacks: [{ n: 'Especial (ver livro)', nh: 13, e: '—', t: '' }], note: 'DP 0, RD 0. Alcance C. Tamanho .<1 hex. 1–2 kg. Ataque especial: veja o livro.' },
    { k: 'fb_morou_ngou', name: 'Morou-Ngou', src: 'Fantasy Bestiary, pág. 46', book: 'fantasy_bestiary', cat: 'Criaturas fantásticas', hab: ["Água doce"], ST: 32, DX: 14, IQ: 4, HT: 14, pv: 22, speed: 9, move: 9, esquiva: 7, aparar: null, bloqueio: null, rd: 1,
        attacks: [{ n: 'Ataque natural', nh: 14, e: '2D-1', t: 'corte' }], note: 'DP 1, RD 1. Alcance C. Tamanho 3 hex. 181–227 kg. Origem: mito e lenda (África). Tem regras especiais no livro.' },
    { k: 'fb_spoilers', name: 'Spoilers', src: 'Fantasy Bestiary, pág. 72', book: 'fantasy_bestiary', cat: 'Criaturas fantásticas', hab: [], ST: 2, DX: 14, IQ: 5, HT: 16, pv: 2, speed: 7, move: 7, esquiva: 7, aparar: null, bloqueio: null, rd: 0,
        attacks: [{ n: 'Ataque natural', nh: 14, e: '1D', t: 'cont' }], note: 'DP 0, RD 0. Alcance C. Tamanho <1 hex. Tem regras especiais no livro.' },
    { k: 'fb_strix', name: 'Estrige', src: 'Fantasy Bestiary, pág. 72', book: 'fantasy_bestiary', cat: 'Criaturas fantásticas', hab: [], ST: 4, DX: 17, IQ: 4, HT: 12, pv: 4, speed: 12, move: 12, esquiva: 8, aparar: null, bloqueio: null, rd: 0,
        attacks: [{ n: 'Ataque natural', nh: 17, e: '1D-3', t: 'perf' }], note: 'DP 2, RD 0. Alcance C. Tamanho <1 hex. Origem: mito e lenda (Roma).' }
];
function addNpc(tpl, count) {
    const list = mesaNpcs(), base = tpl.name;
    const same = list.filter(n => n.base === base).length;
    for (let i = 0; i < count; i++) {
        const pv = tpl.pv || tpl.HT;
        list.push({ id: uid(), base, name: count > 1 || same ? `${base} ${same + i + 1}` : base, src: tpl.src, ST: tpl.ST, DX: tpl.DX, IQ: tpl.IQ, HT: tpl.HT,
            pvMax: pv, pfMax: tpl.ST, speed: tpl.speed, move: tpl.move, esquiva: tpl.esquiva, aparar: tpl.aparar, bloqueio: tpl.bloqueio, rd: tpl.rd,
            attacks: JSON.parse(JSON.stringify(tpl.attacks)), note: tpl.note || '', hex: tpl.hex || hexOf(tpl.note), track: { pv, pf: tpl.ST, entries: [], notes: '', out: false } });
    }
}
let CB = {};
/* ---------- Mágicas: gasto de PF (Magia, págs. 6–9) ---------- */
function spellBaseCost(s) { const m = /(\d+)/.exec(String(s.sp && s.sp.cost || '')); return m ? +m[1] : 1; }
function openCast(sid) {
    const sh = playerSheet();
    if (!sh)
        return;
    const v = sheetView(sh), s = v.out.spells.find(x => x.id === sid);
    if (!s)
        return;
    const nh = s.cast ?? s.nh, red = nh >= 15 ? Math.floor((nh - 10) / 5) : 0;
    CB.cast = { sid, name: s.name, nh, red, base: spellBaseCost(s), payHT: false, info: s.sp };
    renderCast();
    $('castTray').appendChild(TRAY);
    const d = $('castDialog');
    if (d.showModal)
        d.showModal();
    else
        d.setAttribute('open', '');
}
function renderCast() {
    const c = CB.cast, final = Math.max(0, c.base - c.red), t = playerTrack();
    $('castBody').innerHTML = `<h3>${esc(c.name)}</h3>
    <p class="hint">${esc(c.info ? `${c.info.c} · custo ${c.info.cost.replace(/#/g, '')} · tempo ${c.info.t} · duração ${c.info.d} · Magia/Grimório pág. ${c.info.pg}` : '')}</p>
    <div class="cb-grid"><label>Energia da mágica<input type="number" min="0" data-cast="base" value="${c.base}"></label>
      <label>NH para lançar<input type="number" data-cast="nh" value="${c.nh}"></label></div>
    <div class="cb-sum"><span>Redução por NH ${c.nh}</span><b>−${c.red}</b><small>NH 15+ reduz 1; 20+ reduz 2…</small><span>Custo final</span><b>${final}</b><small>de ${c.payHT ? 'PV' : 'PF'} · você tem ${c.payHT ? t.pv : t.pf}</small></div>
    <label class="chk"><input type="checkbox" data-cast="payHT" ${c.payHT ? 'checked' : ''}> Pagar com PV (HT) em vez de Fadiga</label>
    <p class="hint">Sucesso: paga o custo. Sucesso decisivo: não gasta nada. Falha: perde 1 ponto. Falha crítica: paga o custo e o Mestre aplica um choque de retorno.</p>
    <div class="cb-actions"><button type="button" class="btn primary" data-castact="go">✦ Lançar (rolar ${c.nh})</button>${MagiaMapa.temMira(c.info) ? '<button type="button" class="btn" data-mg="dialogo">Escolher o alvo no Tabuleiro</button>' : ''}<button type="button" class="btn ghost" data-castact="close">Fechar</button></div>
    <div id="castOut">${c.out || ''}</div>`;
}
document.addEventListener('input', e => {
    const el = e.target;
    if (!el.dataset || !el.dataset.cast)
        return;
    const c = CB.cast;
    if (el.dataset.cast === 'payHT')
        c.payHT = el.checked;
    else {
        c[el.dataset.cast] = Math.max(0, +el.value || 0);
        if (el.dataset.cast === 'nh')
            c.red = c.nh >= 15 ? Math.floor((c.nh - 10) / 5) : 0;
    }
    const keepFocus = el.dataset.cast;
    renderCast();
    const f = document.querySelector(`[data-cast="${keepFocus}"]`);
    if (f && f.type === 'number') {
        f.focus();
        const L = f.value.length;
        try {
            f.setSelectionRange(L, L);
        }
        catch (x) { }
    }
});
document.addEventListener('click', e => {
    const b = e.target.closest('[data-castact]');
    if (!b)
        return;
    const d = $('castDialog');
    if (b.dataset.castact === 'close') {
        if (d.close)
            d.close();
        else {
            d.removeAttribute('open');
            renderMesa();
        }
        return;
    }
    const c = CB.cast, final = Math.max(0, c.base - c.red), t = playerTrack();
    const r = DiceTray.test('Mágica: ' + c.name, c.nh);
    let spent = r.cls === 'crit-ok' ? 0 : r.cls === 'ok' ? final : r.cls === 'crit-fail' ? final : (final > 0 ? 1 : 0);
    const key = c.payHT ? 'pv' : 'pf';
    t[key] = (t[key] ?? maxFor('p', 'me', key)) - spent;
    t.updated = Date.now();
    saveSession();
    if (typeof MesaViva !== 'undefined' && MesaViva)
        MesaViva.enviarMeu(); // na mesa ao vivo, o Mestre fica com a PF nova
    c.out = `<div class="cast-res ${r.cls}"><b>${r.r}</b> ${esc(r.txt)} · gastou <b>${spent}</b> ${key.toUpperCase()} · agora ${t[key]} ${key.toUpperCase()}${r.cls === 'crit-fail' ? '<br>Choque de retorno: o Mestre decide (Magia, pág. 6).' : ''}</div>`;
    renderCast();
});
/* ---------- Evolução do personagem ---------- */
function evoList(sh) { if (!Array.isArray(sh.evolucao))
    sh.evolucao = []; return sh.evolucao; }
function evolutionHtml(sh) {
    const L = evoList(sh), tot = L.reduce((a, x) => a + (+x.pts || 0), 0);
    return `<div class="mcard"><h3>Evolução <small>${tot} pts ganhos</small></h3>
    <div class="evo-add"><input type="text" data-evo="sess" placeholder="Sessão" style="width:80px"><input type="number" data-evo="pts" placeholder="Pts" style="width:64px"><input type="text" data-evo="note" placeholder="Por quê? (ex.: salvou a vila)"><button type="button" class="btn" data-mact2="evoadd">Registrar</button></div>
    <ol class="evo">${L.slice().reverse().map(x => `<li><b>${x.pts > 0 ? '+' : ''}${x.pts}</b><span>${esc(x.sess ? 'Sessão ' + x.sess + ': ' : '')}${esc(x.note || '')}</span><time>${esc(x.date || '')}</time><button type="button" class="x" data-mact2="evodel" data-i="${x.id}" aria-label="Apagar">×</button></li>`).join('') || '<li class="empty">Nenhum ponto registrado. Os pontos entram no total da ficha para você gastar.</li>'}</ol></div>`;
}
/* ---------- Ficha de 1 página para imprimir (preto e branco) ---------- */
let ONE_PAGE = false;
function onePageHtml(sh) {
    const v = sheetView(sh), o = v.out, st = v.st, m = st.meta;
    const atk = attacksOf(o).map(a => `<tr><td>${esc(a.n)}</td><td>${a.nh}</td><td>${a.modes.map(x => esc(x.e + ' ' + x.t)).join(', ')}</td></tr>`).join('');
    const sk = o.skills.map(s => `<span>${esc(s.name)} <b>${s.nhText ?? s.nh}</b></span>`).join('');
    const sp = o.spells.map(s => `<span>${esc(s.name)} <b>${s.nh}</b></span>`).join('');
    return `<div class="op">
    <header>${m.foto ? `<img src="${esc(m.foto)}" alt="">` : ''}<div><h1>${esc(sheetName(st))}</h1><p>${[m.jogador && 'Jogador: ' + m.jogador, raceName(v), m.idade && m.idade + ' anos', fmtPts(o.points.spent) + ' pts'].filter(Boolean).map(esc).join(' · ')}</p></div></header>
    <div class="op-row">${['ST', 'DX', 'IQ', 'HT'].map(k => `<div><span>${k}</span><b>${o.final[k]}</b></div>`).join('')}<div><span>PV</span><b>${o.pv}</b><i>atual: ____</i></div><div><span>PF</span><b>${o.pf}</b><i>atual: ____</i></div></div>
    <div class="op-row">${[['Vontade', o.vontade], ['Visão', o.visao], ['Velocidade', o.speed.toLocaleString('pt-BR')], ['Deslocamento', o.move], ['GDP', Dice.fmt(o.dmg.gdp)], ['BAL', Dice.fmt(o.dmg.bal)]].map(([a, b]) => `<div><span>${a}</span><b>${b}</b></div>`).join('')}</div>
    <div class="op-row">${[['Esquiva', o.esquiva], ['Aparar', o.bestParry ? o.bestParry.v : '—'], ['Bloqueio', o.block ?? '—'], ['DP', o.dpTotal], ['RD tronco', o.armor.tronco.rdTotal]].map(([a, b]) => `<div><span>${a}</span><b>${b}</b></div>`).join('')}</div>
    <table><thead><tr><th>Ataque</th><th>NH</th><th>Dano</th></tr></thead><tbody>${atk}</tbody></table>
    <h2>Perícias</h2><div class="op-list">${sk}</div>
    ${o.cyber && o.cyber.list.length ? `<h2>Cyberware</h2><div class="op-list">${o.cyber.list.map(r => `<span>${esc(r.def.n)}</span>`).join('')}</div>` : ''}
    ${o.powers && o.powers.list.length ? `<h2>${o.powers.list.some(r => r.sup) ? 'Poderes' : 'Poderes psíquicos'}</h2><div class="op-list">${o.powers.list.map(r => `<span>${esc(powerLabel(r))}</span>`).join('')}</div>` : ''}
    ${sp ? `<h2>Mágicas</h2><div class="op-list">${sp}</div>` : ''}
    <h2>Traços</h2><p>${esc(traitNames(v, 'adv').join(', '))}${traitNames(v, 'dis').length ? ' · <i>' + esc(traitNames(v, 'dis').join(', ')) + '</i>' : ''}${st.quirks.filter(q => q.trim()).length ? ' · ' + esc(st.quirks.filter(q => q.trim()).join('; ')) : ''}</p>
    <h2>Equipamento</h2><p>${esc(st.items.map(i => i.name + (i.qty > 1 ? ' ×' + i.qty : '')).join(', ') || '—')} · Armadura: ${esc(DB.armorLocations.map(L => o.armor[L.k].n).filter(n => n && n !== 'Nenhuma').join(', ') || '—')}${o.shield.dp ? ' · ' + esc(o.shield.n) : ''}</p>
    <h2>Anotações</h2><div class="op-notes"></div></div>`;
}
const _buildPrint = buildPrintSheet;
// @ts-expect-error A função original é trocada de propósito por uma versão ampliada.
buildPrintSheet = function () { if (ONE_PAGE) {
    $('printSheet').innerHTML = onePageHtml(playerSheet() || characterState);
}
else
    _buildPrint(); };
function printOnePage() { ONE_PAGE = true; buildPrintSheet(); window.print(); setTimeout(() => { ONE_PAGE = false; }, 500); }
window.addEventListener('afterprint', () => { ONE_PAGE = false; });
/* ---------- Mestre: cartões com inimigos e bestiário ---------- */
function npcCardHtml(n, M) {
    const t = n.track, who = n.name, key = 'n:' + n.id;
    return `<article class="mcard gm-card npc ${t.out ? 'out' : ''} ${M.turn === key ? 'turn' : ''}">
    <div class="hero"><div class="portrait"><div class="portrait-inner"><div class="ph"><b>${esc(initials(n.name))}</b></div></div></div>
      <div><h2>${esc(n.name)}</h2><p>${esc(n.src || '')}${n.note ? ' · ' + esc(n.note) : ''}</p></div>
      <div class="init"><span>Vel.</span><b>${String(n.speed).replace('.', ',')}</b></div></div>
    <div class="m-attrs">${['ST', 'DX', 'IQ', 'HT'].map(k => `<button type="button" class="m-attr rollable"${rT(k, n[k], who)}><span>${k}</span><b>${n[k]}</b></button>`).join('')}</div>
    ${trackerHtml('pv', t.pv, n.pvMax, 'n', n.id, pvNote(t.pv, n.pvMax, n.HT))}
    <div class="m-defs"><button type="button" class="m-def rollable"${rT('Esquiva', n.esquiva, who)}><span>Esquiva</span><b>${n.esquiva}</b></button>
      ${n.aparar != null ? `<button type="button" class="m-def rollable"${rT('Aparar', n.aparar, who)}><span>Aparar</span><b>${n.aparar}</b></button>` : '<div class="m-def"><span>Aparar</span><b>—</b></div>'}
      ${n.bloqueio != null ? `<button type="button" class="m-def rollable"${rT('Bloqueio', n.bloqueio, who)}><span>Bloqueio</span><b>${n.bloqueio}</b></button>` : '<div class="m-def"><span>RD</span><b>' + (n.rd || 0) + '</b></div>'}</div>
    <table class="atk"><tbody>${n.attacks.map(a => `<tr><td class="an">${esc(a.n)}</td><td><button type="button" class="pill"${rT('Ataque: ' + a.n, a.nh, who)}>NH <b>${a.nh}</b></button></td><td style="text-align:right"><button type="button" class="pill dmg-p"${rD('Dano: ' + a.n, a.e, a.t, who)}>${esc(a.t)} <b>${esc(a.e)}</b></button></td></tr>`).join('')}</tbody></table>
    ${condsHtml(t, 'n', n.id)}
    <div class="gm-foot">
      <button type="button" class="btn ghost" data-mact2="npcout" data-id="${n.id}">${t.out ? 'Voltar ao combate' : 'Fora do combate'}</button>
      <button type="button" class="btn ghost" data-mact2="npcdel" data-id="${n.id}">Remover</button></div></article>`;
}
const BEST_F = { q: '', book: '', cat: '', hab: '' };
function bestListHtml() {
    const q = BEST_F.q.trim().toLowerCase();
    const list = BESTIARY.filter(b => (!q || b.name.toLowerCase().includes(q)) && (!BEST_F.book || b.book === BEST_F.book) && (!BEST_F.cat || b.cat === BEST_F.cat) && (!BEST_F.hab || (b.hab || []).includes(BEST_F.hab))).sort((a, b) => a.name.localeCompare(b.name, 'pt'));
    return `<p class="best-count">${list.length} de ${BESTIARY.length} criaturas</p><div class="best">${list.map(b => `<div class="best-row"><span><b>${esc(b.name)}</b><small>${esc(b.src)} · ST ${b.ST} DX ${b.DX} HT ${b.HT}${b.pv ? ' · PV ' + b.pv : ''} · Desl. ${b.move} · RD ${b.rd} · ${esc(b.attacks[0].n)} ${esc(b.attacks[0].e)}${b.hab && b.hab.length ? ` <i>· ${esc(b.hab.join(', '))}</i>` : ''}</small>${b.note ? `<small>${esc(b.note)}</small>` : ''}</span>
      <span class="best-btns">${[1, 3].map(n => `<button type="button" class="pill" data-mact2="npcadd" data-k="${b.k}" data-n="${n}">+${n}</button>`).join('')}<button type="button" class="pill" data-bx="modelo" data-k="${b.k}" title="Criar um NPC da campanha a partir desta criatura">NPC</button></span></div>`).join('') || '<p class="empty">Nenhuma criatura com esses filtros.</p>'}</div>`;
}
document.addEventListener('input', e => { const f = e.target.closest('[data-bestf]'); if (!f)
    return; BEST_F[f.dataset.bestf] = f.value; const box = document.getElementById('bestList'); if (box)
    box.innerHTML = bestListHtml(); });
document.addEventListener('change', e => { const f = e.target.closest('select[data-bestf]'); if (!f)
    return; BEST_F[f.dataset.bestf] = f.value; const box = document.getElementById('bestList'); if (box)
    box.innerHTML = bestListHtml(); });
function bestiaryHtml() {
    return `<div class="mcard"><h3>Bestiário <small>clique para pôr na mesa</small></h3>
    <div class="best-filt"><input type="search" data-bestf="q" placeholder="Buscar criatura" value="${esc(BEST_F.q)}" aria-label="Buscar criatura">
      <select data-bestf="book" aria-label="Livro"><option value="">Todos os livros</option>${[['mb', 'Módulo Básico'], ['bestiary', 'GURPS Bestiary'], ['fantasy_bestiary', 'GURPS Fantasy Bestiary']].map(([v, l]) => `<option value="${v}" ${BEST_F.book === v ? 'selected' : ''}>${l}</option>`).join('')}</select>
      <select data-bestf="cat" aria-label="Tipo"><option value="">Todos os tipos</option>${[...new Set(BESTIARY.map(b => b.cat))].map(c => `<option ${BEST_F.cat === c ? 'selected' : ''}>${esc(c)}</option>`).join('')}</select>
      <select data-bestf="hab" aria-label="Habitat"><option value="">Todo habitat</option>${[...new Set(BESTIARY.flatMap(b => b.hab || []))].sort().map(h => `<option ${BEST_F.hab === h ? 'selected' : ''}>${esc(h)}</option>`).join('')}</select></div>
    <div id="bestList">${bestListHtml()}</div>
    <details class="pc-more"><summary>Criar inimigo próprio</summary>
      <div class="cb-grid npc-form">${[['name', 'Nome', 'text', 'Capanga'], ['ST', 'ST', 'number', 10], ['DX', 'DX', 'number', 10], ['IQ', 'IQ', 'number', 10], ['HT', 'HT', 'number', 10], ['speed', 'Velocidade', 'number', 5], ['esquiva', 'Esquiva', 'number', 7], ['aparar', 'Aparar', 'number', ''], ['bloqueio', 'Bloqueio', 'number', ''], ['rd', 'RD', 'number', 0], ['an', 'Ataque', 'text', 'Espada'], ['anh', 'NH do ataque', 'number', 12], ['ae', 'Dano', 'text', '1D+1'], ['at', 'Tipo', 'text', 'corte']].map(([k, l, t, v]) => `<label>${l}<input type="${t}" data-npcf="${k}" value="${v}"></label>`).join('')}</div>
      <button type="button" class="btn" data-mact2="npccustom">Adicionar à mesa</button></details></div>`;
}
function mesaMaster() {
    const S = sessionState, M = mesaState(), chars = campo().chars, npcs = mesaNpcs();
    const order = initOrder();
    if (M.turn && !order.some(x => x.c.id === M.turn))
        M.turn = order.length ? order[0].c.id : null;
    const cards = chars.map(c => {
        let v;
        try {
            v = sheetView(c.sheet);
        }
        catch (e) {
            return '';
        }
        const o = v.out, t = c.track, who = sheetName(c.sheet), key = 'm:' + c.id;
        if (t.pv === null)
            t.pv = o.pv;
        if (t.pf === null)
            t.pf = o.pf;
        const top = o.skills.filter(s => !(s.def && s.def.lang)).sort((a, b) => (b.nh || 0) - (a.nh || 0)).slice(0, 6);
        return `<article class="mcard gm-card ${t.out ? 'out' : ''} ${M.turn === key ? 'turn' : ''}">
      ${heroHtml(v.st, v, `<div class="init"><span>Vel.</span><b>${o.speed.toLocaleString('pt-BR', { maximumFractionDigits: 2 })}</b></div>`)}
      ${attrsHtml(o, who)}
      ${trackerHtml('pv', t.pv, o.pv, 'm', c.id, pvNote(t.pv, o.pv, o.final.HT))}${trackerHtml('pf', t.pf, o.pf, 'm', c.id, pfNote(t.pf))}
      ${defsHtml(o, who, true)}
      <div style="margin-top:8px">${attacksHtml(o, who, 3)}</div>
      <details class="pc-more"><summary>Perícias e mágicas</summary><div class="m-list">${top.concat(o.spells.slice(0, 6)).map(s => `<button type="button" class="m-skill rollable"${rT(s.name, s.cast ?? s.nh, who)}><span>${esc(s.name)}</span><b>${s.cast ?? s.nhText ?? s.nh}</b></button>`).join('')}</div></details>
      ${condsHtml(t, 'm', c.id)}
      <div class="gm-foot"><button type="button" class="btn" data-mact="consult" data-id="${c.id}">📖 Ficha</button>
        <button type="button" class="btn ghost" data-mact="out" data-id="${c.id}">${c.reserva ? 'Trazer ao tabuleiro' : t.out ? 'Voltar ao combate' : 'Fora do combate'}</button>
        <button type="button" class="btn ghost" data-mact="mremove" data-id="${c.id}">Remover</button></div></article>`;
    }).join('') + npcs.map(n => npcCardHtml(n, M)).join('');
    return `<div class="mesa gm">
    <div>
      <div class="gm-bar"><button type="button" class="btn primary" data-mact="mimport">📥 Importar fichas (JSON)</button><button type="button" class="btn" data-mact="madd">＋ Adicionar a ficha aberta</button>
        ${npcs.length ? '<button type="button" class="btn ghost" data-mact2="npcclear">Limpar inimigos</button>' : ''}</div>
      <div class="gm-grid">${cards || '<div class="mcard m-empty" style="grid-column:1/-1"><b>Nenhum combatente na mesa</b>Importe as fichas dos jogadores ou tire inimigos do bestiário ao lado.</div>'}</div>
    </div>
    <div class="dice-col">
      <div class="mcard"><h3>Ordem de ação <small>Velocidade, depois DX</small></h3>
        <ol class="order">${order.map(x => `<li class="${M.turn === x.c.id ? 'turn' : ''} ${x.kind === 'npc' ? 'npc' : ''}" data-mact="turn" data-id="${esc(x.c.id)}"><span>${esc(x.name)}</span><small>${String(x.sp).replace('.', ',')}</small></li>`).join('') || '<li class="empty">Ninguém em combate.</li>'}</ol>
        <div class="m-facts"><button type="button" class="btn" data-mact="next">Próximo turno ▸</button><button type="button" class="btn ghost" data-mact="endturn">Encerrar combate</button></div></div>
      <div class="mcard dice-panel"><h3>Dados</h3><div id="mesaDice"></div></div>
      ${bestiaryHtml()}
      <div class="mcard"><h3>Notas do Mestre</h3><textarea class="m-notes" data-mnote="master" rows="4" placeholder="NPCs, segredos, ganchos…">${esc(S.master.notes || '')}</textarea></div>
    </div></div>`;
}
/* ---------- Tabuleiro (mapa hexagonal com tokens) — protótipo v1.15 ---------- */
/* Hexágonos de lado plano, colunas ímpares deslocadas (odd-q). 1 hex = 1 m (MB, ed. brasileira). */
const TT = {
    SQ3: Math.sqrt(3),
    RANGE: [[2, 0], [3, -1], [4.5, -2], [7, -3], [9, -4], [13.5, -5], [20, -6], [30, -7], [45, -8], [70, -9], [90, -10], [135, -11], [200, -12], [300, -13], [450, -14], [700, -15], [1000, -16]],
    st() {
        const M = mesaState();
        M.map = Object.assign({ cols: 22, rows: 16, size: 30, zoom: 1, bg: null, grid: .55, tool: 'mover', sel: null, tokens: {} }, M.map || {});
        if (!M.map.tokens || typeof M.map.tokens !== 'object')
            M.map.tokens = {};
        return M.map;
    },
    h(s) { return this.SQ3 * s; },
    center(c, r, s) { const h = this.h(s); return { x: s + c * 1.5 * s, y: h / 2 + r * h + (c & 1 ? h / 2 : 0) }; },
    toAxial(c, r) { return { q: c, r: r - (c - (c & 1)) / 2 }; },
    dist(a, b) { const A = this.toAxial(a.c, a.r), B = this.toAxial(b.c, b.r), dq = A.q - B.q, dr = A.r - B.r; return (Math.abs(dq) + Math.abs(dr) + Math.abs(dq + dr)) / 2; },
    /* Hexes ocupados por uma criatura de n hexes: o hex do token e os vizinhos em espiral
       (2 = dupla, 3 = triângulo, 7 = flor, 19 = dois anéis…). */
    foot(p, n) {
        n = Math.max(1, Math.min(HEX_MAX, Math.round(n) || 1));
        const A = this.toAxial(p.c, p.r), out = [{ c: p.c, r: p.r }];
        const add = (q, r) => { if (out.length < n)
            out.push({ c: q, r: r + (q - (q & 1)) / 2 }); };
        const W = [[-1, 1], [-1, 0], [0, -1], [1, -1], [1, 0], [0, 1]];
        for (let k = 1; out.length < n; k++) {
            let q = A.q + k, r = A.r;
            for (const [dq, dr] of W)
                for (let i = 0; i < k; i++) {
                    add(q, r);
                    q += dq;
                    r += dr;
                }
        }
        return out;
    },
    hexOf(x, G) { const p = G.tokens[x.key]; return Math.max(1, Math.min(HEX_MAX, (p && p.hx) || x.hex || 1)); },
    inside(cells, G) { return cells.every(h => h.c >= 0 && h.c < G.cols && h.r >= 0 && h.r < G.rows); },
    /* empurra o token para dentro do mapa quando parte da criatura fica de fora */
    fit(p, n, G) {
        p = this.clamp(p, G);
        for (let i = 0; i < 4; i++) {
            const cells = this.foot(p, n);
            if (this.inside(cells, G))
                break;
            const cs = cells.map(h => h.c), rs = cells.map(h => h.r);
            const dc = Math.min(0, G.cols - 1 - Math.max(...cs)) || Math.max(0, -Math.min(...cs));
            const dr = Math.min(0, G.rows - 1 - Math.max(...rs)) || Math.max(0, -Math.min(...rs));
            p = this.clamp({ c: p.c + dc, r: p.r + dr }, G);
        }
        return p;
    },
    occ(G, list, skip) { const u = new Set(); list.forEach(x => { if (x.key !== skip && G.tokens[x.key])
        this.foot(G.tokens[x.key], this.hexOf(x, G)).forEach(h => u.add(h.c + ',' + h.r)); }); return u; },
    /* distância entre criaturas: do hex mais próximo de uma ao mais próximo da outra */
    gap(pa, na, pb, nb) { const A = this.foot(pa, na), B = this.foot(pb, nb); let d = Infinity; A.forEach(a => B.forEach(b => { const v = this.dist(a, b); if (v < d)
        d = v; })); return d; },
    center2(p, n, s) { const cells = this.foot(p, n), pts = cells.map(h => this.center(h.c, h.r, s)); return { x: pts.reduce((a, b) => a + b.x, 0) / pts.length, y: pts.reduce((a, b) => a + b.y, 0) / pts.length }; },
    hexD(h, s) { const { x, y } = this.center(h.c, h.r, s), k = this.h(s); return `M${(x - s).toFixed(1)} ${y.toFixed(1)}L${(x - s / 2).toFixed(1)} ${(y - k / 2).toFixed(1)}L${(x + s / 2).toFixed(1)} ${(y - k / 2).toFixed(1)}L${(x + s).toFixed(1)} ${y.toFixed(1)}L${(x + s / 2).toFixed(1)} ${(y + k / 2).toFixed(1)}L${(x - s / 2).toFixed(1)} ${(y + k / 2).toFixed(1)}Z`; },
    pick(x, y, s) {
        const h = this.h(s), px = x - s, py = y - h / 2;
        let q = (2 / 3 * px) / s, r = (-1 / 3 * px + this.SQ3 / 3 * py) / s, z = -q - r;
        let rq = Math.round(q), rr = Math.round(r), rz = Math.round(z);
        const dq = Math.abs(rq - q), dr = Math.abs(rr - r), dz = Math.abs(rz - z);
        if (dq > dr && dq > dz)
            rq = -rr - rz;
        else if (dr > dz)
            rr = -rq - rz;
        return { c: rq, r: rr + (rq - (rq & 1)) / 2 };
    },
    clamp(p, G) { return { c: Math.max(0, Math.min(G.cols - 1, p.c)), r: Math.max(0, Math.min(G.rows - 1, p.r)) }; },
    rangeMod(m) { const row = this.RANGE.find(([d]) => m <= d); return row ? row[1] : -16 - Math.ceil(Math.log10(m / 1000) * 6); },
    fmtMod(n) { return n > 0 ? '+' + n : n === 0 ? '0' : '−' + Math.abs(n); },
    list() {
        const S = sessionState, out = [];
        campo().chars.filter(c => !c.reserva).forEach(c => { try {
            out.push(cbFromSheet(c.sheet, 'm', c.id, c.track));
        }
        catch (e) { } });
        if (!campo().chars.length && papel !== 'mestre') {
            const sh = playerSheet();
            if (sh) {
                try {
                    out.push(cbFromSheet(sh, 'p', 'me', playerTrack()));
                }
                catch (e) { }
            }
        }
        mesaNpcs().forEach(n => out.push(cbFromNpc(n)));
        return out;
    },
    place(G, list) {
        // criaturas grandes precisam caber no mapa: aumenta a grade se for preciso
        const big = Math.max(1, ...list.map(x => this.hexOf(x, G))), ring = this.foot({ c: 0, r: 0 }, big).reduce((m, h) => Math.max(m, Math.abs(h.c)), 0);
        if (2 * ring + 3 > G.cols)
            G.cols = Math.min(80, 2 * ring + 3);
        if (2 * ring + 3 > G.rows)
            G.rows = Math.min(60, 2 * ring + 3);
        const used = new Set();
        list.forEach(x => { const p = G.tokens[x.key]; if (p)
            this.foot(p, this.hexOf(x, G)).forEach(h => used.add(h.c + ',' + h.r)); });
        const free = (p, n) => { const cells = this.foot(p, n); return this.inside(cells, G) && cells.every(h => !used.has(h.c + ',' + h.r)) ? cells : null; };
        list.forEach(x => {
            if (G.tokens[x.key])
                return;
            const npc = x.kind === 'npc', n = this.hexOf(x, G);
            let got = null;
            for (let i = 0; i < G.cols * G.rows && !got; i++) {
                const k = Math.max(1, Math.floor((G.rows - 1) / 2)), col = Math.floor(i / k) * 2; // um hex de folga entre tokens
                const c = npc ? G.cols - 2 - col : 1 + col, r = 1 + (i % k) * 2;
                if (c < 0 || c >= G.cols)
                    break;
                if (free({ c, r }, n))
                    got = { c, r };
            }
            for (let i = 0; i < G.cols * G.rows && !got; i++) { // sem espaço no padrão: qualquer lugar livre
                const c = npc ? G.cols - 1 - Math.floor(i / G.rows) : Math.floor(i / G.rows), r = i % G.rows;
                if (free({ c, r }, n))
                    got = { c, r };
            }
            got = got || this.fit({ c: Math.floor(G.cols / 2), r: Math.floor(G.rows / 2) }, n, G);
            G.tokens[x.key] = got;
            this.foot(got, n).forEach(h => used.add(h.c + ',' + h.r));
        });
        const keys = new Set(list.map(x => x.key));
        Object.keys(G.tokens).forEach(k => { if (!keys.has(k))
            delete G.tokens[k]; });
        if (G.sel && !keys.has(G.sel))
            G.sel = null;
    },
    gridPath(G) {
        const s = G.size, h = this.h(s), d = [];
        for (let c = 0; c < G.cols; c++)
            for (let r = 0; r < G.rows; r++) {
                const { x, y } = this.center(c, r, s);
                d.push(`M${(x - s).toFixed(1)} ${y.toFixed(1)}L${(x - s / 2).toFixed(1)} ${(y - h / 2).toFixed(1)}L${(x + s / 2).toFixed(1)} ${(y - h / 2).toFixed(1)}L${(x + s).toFixed(1)} ${y.toFixed(1)}L${(x + s / 2).toFixed(1)} ${(y + h / 2).toFixed(1)}L${(x - s / 2).toFixed(1)} ${(y + h / 2).toFixed(1)}Z`);
            }
        return d.join('');
    },
    size(G) { return { w: Math.ceil(G.size * (1.5 * G.cols + .5)), h: Math.ceil(this.h(G.size) * (G.rows + .5)) }; }
};
function mesaMap() {
    const G = TT.st(), M = mesaState(), list = TT.list();
    TT.place(G, list);
    const dim = TT.size(G), tk1 = Math.round(G.size * 1.45);
    const sel = list.find(x => x.key === G.sel);
    const order = initOrder();
    const foots = list.map(x => { const n = TT.hexOf(x, G); return n > 1 ? `<path d="${TT.foot(G.tokens[x.key], n).map(h => TT.hexD(h, G.size)).join('')}" class="tt-foot ${x.kind === 'npc' ? 'npc' : ''}"/>` : ''; }).join('');
    const tokens = [...list].sort((a, b) => TT.hexOf(b, G) - TT.hexOf(a, G)).map(x => {
        const p = G.tokens[x.key], n = TT.hexOf(x, G), { x: cx, y: cy } = TT.center2(p, n, G.size), tk = n > 1 ? Math.round(G.size * 1.3 * Math.sqrt(n)) : tk1;
        const pct = x.pvMax > 0 ? Math.max(0, Math.min(100, (x.track.pv ?? x.pvMax) / x.pvMax * 100)) : 0;
        return `<div class="token ${x.kind === 'npc' ? 'npc' : ''} ${G.sel === x.key ? 'sel' : ''} ${M.turn === x.key ? 'turn' : ''} ${x.track.out ? 'out' : ''}" data-tk="${esc(x.key)}"
      style="left:${cx.toFixed(1)}px;top:${cy.toFixed(1)}px;width:${tk}px;height:${tk}px;margin:${-tk / 2}px 0 0 ${-tk / 2}px" title="${esc(x.name)} · Desl. ${x.move}${n > 1 ? ` · ${n} hexes` : ''}">
      ${x.foto ? `<img src="${esc(x.foto)}" alt="">` : `<span${n > 1 ? ` style="font-size:${Math.round(Math.min(48, 14 * Math.sqrt(n)))}px"` : ''}>${esc(initials(x.name))}</span>`}<em>${esc(x.name)}</em><div class="tbar"><i style="width:${pct}%;${pct <= 34 ? 'background:#e53935' : pct <= 67 ? 'background:#f2b233' : ''}"></i></div></div>`;
    }).join('');
    const selCard = sel ? (() => {
        const p = G.tokens[sel.key];
        const sn = TT.hexOf(sel, G);
        const others = list.filter(x => x.key !== sel.key).map(x => { const d = TT.gap(p, sn, G.tokens[x.key], TT.hexOf(x, G)); return { x, d }; }).sort((a, b) => a.d - b.d);
        return `<div class="mcard tt-sel"><h3>${esc(sel.name)} <small>${sel.kind === 'npc' ? 'inimigo' : 'personagem'} · Desl. ${sel.move} · Vel. ${String(sel.speed).replace('.', ',')}</small></h3>
      ${trackerHtml('pv', sel.track.pv ?? sel.pvMax, sel.pvMax, sel.scope, sel.id, pvNote(sel.track.pv ?? sel.pvMax, sel.pvMax, sel.ht))}
      <div class="tt-size" title="Espaço que a criatura ocupa no tabuleiro (vem do livro; dá para ajustar)">Ocupa <span class="stepper sm"><button type="button" data-tt="hex" data-v="-1" aria-label="Ocupar menos hexes">−</button><output>${sn}</output><button type="button" data-tt="hex" data-v="1" aria-label="Ocupar mais hexes">+</button></span> hex${sn > 1 ? 'es' : ''}</div>
      <div class="tt-defs"><span>Esquiva <b>${sel.defs.esquiva ?? '—'}</b></span><span>Aparar <b>${sel.defs.aparar ?? '—'}</b></span><span>Bloqueio <b>${sel.defs.bloqueio ?? '—'}</b></span></div>
      ${others.length ? `<h4>Distâncias</h4><ul class="tt-dist">${others.map(({ x, d }) => `<li><span>${esc(x.name)}</span><b>${d} hex</b><small title="Modificador de distância (MB, pág. 201)">${d <= 1 ? 'corpo a corpo' : 'dist. ' + TT.fmtMod(TT.rangeMod(d))}</small></li>`).join('')}</ul>` : ''}
    </div>`;
    })() : `<div class="mcard tt-sel m-empty"><b>Clique num token</b>para ver PV, defesas e a distância até os outros.</div>`;
    return `<div class="mesa tt">
    <div class="tt-main">
      <div class="tt-bar">
        <div class="seg" role="group" aria-label="Ferramenta">
          <button type="button" aria-pressed="${G.tool === 'mover'}" data-tt="tool" data-v="mover" title="Arraste tokens; arraste o fundo para rolar o mapa">✋ Mover</button>
          <button type="button" aria-pressed="${G.tool === 'regua'}" data-tt="tool" data-v="regua" title="Arraste no mapa para medir">📏 Régua</button></div>
        <span class="tt-zoom"><button type="button" class="btn ghost" data-tt="zoom" data-v="-1" aria-label="Diminuir zoom">−</button><b>${Math.round(G.zoom * 100)}%</b><button type="button" class="btn ghost" data-tt="zoom" data-v="1" aria-label="Aumentar zoom">+</button></span>
        <button type="button" class="btn" data-tt="bg">🖼 ${G.bg ? 'Trocar' : 'Pôr'} imagem de fundo</button>
        ${G.bg ? '<button type="button" class="btn ghost" data-tt="bgdel">Tirar imagem</button>' : ''}
        <details class="tt-cfg"><summary>⚙ Grade</summary><div class="tt-pop">
          <label>Tamanho do hex <input type="range" min="16" max="70" value="${G.size}" data-ttcfg="size"></label>
          <label>Colunas <input type="number" min="5" max="80" value="${G.cols}" data-ttcfg="cols"></label>
          <label>Linhas <input type="number" min="5" max="60" value="${G.rows}" data-ttcfg="rows"></label>
          <label>Opacidade da grade <input type="range" min="0" max="1" step=".05" value="${G.grid}" data-ttcfg="grid"></label>
          <button type="button" class="btn ghost" data-tt="reset">Reposicionar todos</button></div></details>
      </div>
      <div class="map-wrap" id="ttWrap">
        <div class="map ${G.tool === 'regua' ? 'ruler' : ''}" id="ttMap" style="width:${dim.w}px;height:${dim.h}px;transform:scale(${G.zoom})">
          ${G.bg ? `<img class="tt-bg" src="${esc(G.bg)}" alt="" style="width:${dim.w}px;height:${dim.h}px">` : ''}
          <svg width="${dim.w}" height="${dim.h}" aria-hidden="true"><path d="${TT.gridPath(G)}" fill="${G.bg ? 'none' : 'rgba(80,110,70,.18)'}" stroke="rgba(255,255,255,${G.grid})" stroke-width="1"/>${foots}
            <path id="ttHi" fill="rgba(255,215,0,.28)" stroke="#ffd700" stroke-width="2"/><line id="ttLine" stroke="#ffd700" stroke-width="3" stroke-dasharray="8 6" stroke-linecap="round"/></svg>
          ${tokens}
          <div class="drag-tip" id="ttTip" hidden></div>
        </div>
      </div>
      <p class="hint tt-hint">1 hex = 1 m. Criaturas grandes ocupam vários hexes, como no livro (ajuste em "Ocupa" ao clicar no token). Arraste um token para movê-lo: a etiqueta mostra os hexes andados contra o Deslocamento. Com a Régua, a etiqueta mostra também o modificador de distância para ataques à distância (MB, pág. 201).${list.length ? '' : ' <b>Ainda não há ninguém na mesa:</b> adicione fichas ou inimigos na aba Mestre, ou escolha um personagem na aba Jogador.'}</p>
    </div>
    <div class="dice-col">
      ${selCard}
      <div class="mcard"><h3>Ordem de ação <small>Velocidade, depois DX</small></h3>
        <ol class="order">${order.map(x => `<li class="${M.turn === x.c.id ? 'turn' : ''} ${x.kind === 'npc' ? 'npc' : ''}" data-mact="turn" data-id="${esc(x.c.id)}"><span>${esc(x.name)}</span><small>${String(x.sp).replace('.', ',')}</small></li>`).join('') || '<li class="empty">Ninguém em combate.</li>'}</ol>
        <div class="m-facts"><button type="button" class="btn" data-mact="next">Próximo turno ▸</button><button type="button" class="btn ghost" data-mact="endturn">Encerrar combate</button></div></div>
      <div class="mcard dice-panel"><h3>Dados</h3><div id="mesaDice"></div></div>
    </div></div>`;
}
function ttRender() { const w = $('ttWrap'), sx = w ? w.scrollLeft : 0, sy = w ? w.scrollTop : 0; mesaRefresh(); const n = $('ttWrap'); if (n) {
    n.scrollLeft = sx;
    n.scrollTop = sy;
} }
function ttImage(file) {
    const rd = new FileReader();
    rd.onload = () => {
        const img = new Image();
        img.onload = () => {
            const k = Math.min(1, 1800 / Math.max(img.width, img.height)), c = document.createElement('canvas');
            c.width = Math.round(img.width * k);
            c.height = Math.round(img.height * k);
            c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
            const G = TT.st();
            G.bg = c.toDataURL('image/jpeg', .8);
            // ajusta a grade para cobrir a imagem com o tamanho de hex atual
            G.cols = Math.max(5, Math.min(80, Math.round((c.width / G.size - .5) / 1.5)));
            G.rows = Math.max(5, Math.min(60, Math.round(c.height / TT.h(G.size) - .5)));
            ttRender();
            toast('Imagem no fundo. Ajuste o tamanho do hex em "Grade" para alinhar.');
        };
        img.src = rd.result;
    };
    rd.readAsDataURL(file);
}
document.addEventListener('click', e => {
    const b = e.target.closest('[data-tt]');
    if (!b || !$('mesaView').contains(b))
        return;
    const G = TT.st();
    switch (b.dataset.tt) {
        case 'tool':
            G.tool = b.dataset.v;
            break;
        case 'zoom':
            G.zoom = Math.max(.4, Math.min(2.5, Math.round((G.zoom + (+b.dataset.v) * .2) * 10) / 10));
            break;
        case 'bg': {
            const inp = document.createElement('input');
            inp.type = 'file';
            inp.accept = 'image/*';
            inp.onchange = () => { if (inp.files[0])
                ttImage(inp.files[0]); };
            inp.click();
            return;
        }
        case 'bgdel':
            G.bg = null;
            break;
        case 'reset':
            G.tokens = {};
            break;
        case 'hex': { // muda quantos hexes o token selecionado ocupa
            const x = TT.list().find(y => y.key === G.sel), p = x && G.tokens[x.key];
            if (!p)
                return;
            const steps = [1, 2, 3, 4, 5, 6, 7, 10, 12, 14, 16, 19, 24, 30, 37, 44, 51, 61, 75, 91], cur = TT.hexOf(x, G);
            const n = +b.dataset.v > 0 ? (steps.find(v => v > cur) || HEX_MAX) : ([...steps].reverse().find(v => v < cur) || 1);
            if (x.npc) {
                x.npc.hex = n;
                delete p.hx;
            }
            else
                p.hx = n;
            G.tokens[x.key] = Object.assign(p, TT.fit(p, n, G));
            break;
        }
        default: return;
    }
    ttRender();
});
document.addEventListener('change', e => {
    const el = e.target;
    if (!el.dataset || !el.dataset.ttcfg)
        return;
    const G = TT.st(), k = el.dataset.ttcfg, v = +el.value;
    if (k === 'size')
        G.size = Math.max(16, Math.min(70, v));
    else if (k === 'cols')
        G.cols = Math.max(5, Math.min(80, Math.round(v) || G.cols));
    else if (k === 'rows')
        G.rows = Math.max(5, Math.min(60, Math.round(v) || G.rows));
    else if (k === 'grid')
        G.grid = Math.max(0, Math.min(1, v));
    const L = TT.list();
    Object.keys(G.tokens).forEach(t => { const x = L.find(y => y.key === t); G.tokens[t] = Object.assign(G.tokens[t], TT.fit(G.tokens[t], x ? TT.hexOf(x, G) : 1, G)); });
    ttRender();
});
(function () {
    let drag = null;
    const local = (ev, map) => { const R = map.getBoundingClientRect(), z = TT.st().zoom; return { x: (ev.clientX - R.left) / z, y: (ev.clientY - R.top) / z }; };
    const hexPath = (p, s, n) => TT.foot(p, n || 1).map(h => TT.hexD(h, s)).join('');
    function show(from, to, label, bad, n) {
        const G = TT.st(), a = TT.center(from.c, from.r, G.size), b = TT.center(to.c, to.r, G.size);
        const ln = $('ttLine'), hi = $('ttHi'), tip = $('ttTip');
        ln.setAttribute('x1', a.x);
        ln.setAttribute('y1', a.y);
        ln.setAttribute('x2', b.x);
        ln.setAttribute('y2', b.y);
        ln.setAttribute('stroke', bad ? '#ff5a4e' : '#ffd700');
        hi.setAttribute('d', hexPath(to, G.size, n));
        hi.setAttribute('stroke', bad ? '#ff5a4e' : '#ffd700');
        tip.hidden = false;
        tip.textContent = label;
        tip.style.left = b.x + 'px';
        tip.style.top = (b.y + G.size * .95) + 'px';
        tip.style.background = bad ? '#9b1c14e6' : '';
    }
    function clear() { const ln = $('ttLine'), hi = $('ttHi'), tip = $('ttTip'); if (ln)
        ['x1', 'y1', 'x2', 'y2'].forEach(k => ln.setAttribute(k, 0)); if (hi)
        hi.setAttribute('d', ''); if (tip)
        tip.hidden = true; }
    document.addEventListener('pointerdown', ev => {
        const map = ev.target.closest && ev.target.closest('#ttMap');
        if (!map || ev.button > 0)
            return;
        const G = TT.st(), at = local(ev, map), tokEl = ev.target.closest('.token');
        if (tokEl && G.tool === 'mover') {
            const key = tokEl.dataset.tk, L = TT.list(), x = L.find(y => y.key === key), p = G.tokens[key], n = x ? TT.hexOf(x, G) : 1;
            // o ponteiro "segura" a criatura onde clicou: guardamos a distância até o centro do hex do token
            const a = TT.center(p.c, p.r, G.size);
            drag = { kind: 'tok', key, el: tokEl, n, L, from: { c: p.c, r: p.r }, to: { c: p.c, r: p.r }, move: x ? x.move : 0, name: x ? x.name : '', moved: false, l0: tokEl.style.left, t0: tokEl.style.top, sx: ev.clientX, sy: ev.clientY,
                off: { x: at.x - a.x, y: at.y - a.y }, el0: { x: parseFloat(tokEl.style.left) - at.x, y: parseFloat(tokEl.style.top) - at.y } };
            tokEl.classList.add('dragging');
        }
        else if (G.tool === 'regua' || tokEl) {
            const from = tokEl ? G.tokens[tokEl.dataset.tk] : TT.clamp(TT.pick(at.x, at.y, G.size), G);
            drag = { kind: 'ruler', from, to: from };
            show(from, from, '0 hex', false);
        }
        else {
            const w = $('ttWrap');
            drag = { kind: 'pan', sx: ev.clientX, sy: ev.clientY, l: w.scrollLeft, t: w.scrollTop, moved: false };
        }
        map.setPointerCapture && map.setPointerCapture(ev.pointerId);
        ev.preventDefault();
    });
    document.addEventListener('pointermove', ev => {
        if (!drag)
            return;
        const map = $('ttMap');
        if (!map) {
            drag = null;
            return;
        }
        const G = TT.st(), at = local(ev, map);
        if (drag.kind === 'pan') {
            const w = $('ttWrap');
            w.scrollLeft = drag.l - (ev.clientX - drag.sx);
            w.scrollTop = drag.t - (ev.clientY - drag.sy);
            drag.moved = true;
            return;
        }
        if (drag.kind === 'tok') {
            const to = TT.fit(TT.pick(at.x - drag.off.x, at.y - drag.off.y, G.size), drag.n, G);
            drag.to = to;
            const d = TT.dist(drag.from, to);
            if (Math.abs(ev.clientX - drag.sx) + Math.abs(ev.clientY - drag.sy) > 4)
                drag.moved = true;
            drag.el.style.left = (at.x + drag.el0.x) + 'px';
            drag.el.style.top = (at.y + drag.el0.y) + 'px';
            const busy = TT.occ(G, drag.L, drag.key), hit = TT.foot(to, drag.n).some(h => busy.has(h.c + ',' + h.r));
            const bad = d > drag.move || hit;
            show(drag.from, to, hit ? 'espaço ocupado' : d ? `${d} hex · Desl. ${drag.move}${d > drag.move ? ' (passou!)' : ''}` : 'sem mover', bad, drag.n);
            return;
        }
        const to = TT.clamp(TT.pick(at.x, at.y, G.size), G);
        drag.to = to;
        const d = TT.dist(drag.from, to);
        show(drag.from, to, d <= 1 ? `${d} hex · corpo a corpo` : `${d} hex · dist. ${TT.fmtMod(TT.rangeMod(d))}`, false);
    });
    const end = () => {
        if (!drag)
            return;
        const G = TT.st(), d = drag;
        drag = null;
        if (d.kind === 'tok') {
            if (!d.moved) {
                G.sel = G.sel === d.key ? null : d.key;
                ttRender();
                return;
            }
            const used = TT.occ(G, d.L, d.key), busy = TT.foot(d.to, d.n).some(h => used.has(h.c + ',' + h.r));
            if (busy)
                toast(d.n > 1 ? 'Não cabe aí: a criatura encostaria em outro token. Arraste para outro lugar.' : 'Esse hex já está ocupado. Arraste para outro.');
            else {
                G.tokens[d.key] = Object.assign(G.tokens[d.key], d.to);
                G.sel = d.key;
            }
            ttRender();
        }
        else if (d.kind === 'ruler')
            setTimeout(clear, 1600);
    };
    document.addEventListener('pointerup', end);
    // interrompido (ligação, gesto do sistema, segundo dedo): o token volta e nada muda
    document.addEventListener('pointercancel', () => {
        if (!drag)
            return;
        const d = drag;
        drag = null;
        clear();
        if (d.kind === 'tok') {
            d.el.classList.remove('dragging');
            d.el.style.left = d.l0;
            d.el.style.top = d.t0;
        }
    });
})();
/* ---------- Ações novas da Mesa ---------- */
document.addEventListener('click', e => {
    const b = e.target.closest('[data-mact2]');
    if (!b)
        return;
    const a = b.dataset.mact2, S = sessionState;
    switch (a) {
        case 'cast':
            openCast(b.dataset.sid);
            return;
        case 'npcadd':
            addNpc(BESTIARY.find(x => x.k === b.dataset.k), +b.dataset.n);
            toast('Inimigo(s) na mesa e na ordem de ação.');
            break;
        case 'npccustom': {
            const f = k => { const el = document.querySelector(`[data-npcf="${k}"]`); return el ? el.value : ''; }, num = k => f(k) === '' ? null : +f(k);
            addNpc({ name: f('name') || 'Inimigo', src: 'Personalizado', ST: num('ST') || 10, DX: num('DX') || 10, IQ: num('IQ') || 10, HT: num('HT') || 10, speed: num('speed') || 5, move: Math.floor(num('speed') || 5),
                esquiva: num('esquiva') || 5, aparar: num('aparar'), bloqueio: num('bloqueio'), rd: num('rd') || 0, attacks: [{ n: f('an') || 'Ataque', nh: num('anh') || 10, e: f('ae') || '1D', t: f('at') || 'cont' }] }, 1);
            break;
        }
        case 'npcdel':
            campo().npcs = mesaNpcs().filter(n => n.id !== b.dataset.id);
            break;
        case 'npcout': {
            const n = mesaNpcs().find(x => x.id === b.dataset.id);
            n.track.out = !n.track.out;
            break;
        }
        case 'npcclear':
            if (!armed(b, 'Confirmar: tirar todos'))
                return;
            campo().npcs = [];
            break;
        case 'evoadd': {
            const sh = playerSheet();
            if (!sh)
                return;
            const g = k => document.querySelector(`[data-evo="${k}"]`).value;
            const pts = parseInt(g('pts'), 10);
            if (!Number.isFinite(pts) || !pts) {
                toast('Informe quantos pontos o personagem ganhou.');
                return;
            }
            evoList(sh).push({ id: uid(), sess: g('sess'), pts, note: g('note'), date: new Date().toLocaleDateString('pt-BR') });
            sh.campaign = sh.campaign || {};
            sh.campaign.points = (+sh.campaign.points || 100) + pts;
            if (sh === characterState) {
                saveLocal(false);
                updateCharacterSheet();
            }
            toast(`${pts > 0 ? '+' : ''}${pts} pontos no total da ficha. Gaste na aba Ficha.`);
            break;
        }
        case 'evodel': {
            const sh = playerSheet(), L = evoList(sh), x = L.find(y => y.id === b.dataset.i);
            if (!x || !armed(b, '?'))
                return;
            sh.evolucao = L.filter(y => y !== x);
            sh.campaign.points = (+sh.campaign.points || 100) - x.pts;
            if (sh === characterState) {
                saveLocal(false);
                updateCharacterSheet();
            }
            break;
        }
        case 'print1':
            printOnePage();
            return;
        default: return;
    }
    mesaRefresh();
});
['castDialog'].forEach(id => $(id).addEventListener('close', () => { $('diceHolder').appendChild(TRAY); if (document.body.dataset.view === 'mesa')
    renderMesa(); }));
window.addEventListener('beforeprint', () => { if (ONE_PAGE)
    $('printSheet').innerHTML = onePageHtml(playerSheet() || characterState); });
/* trocar de ficha na visão do jogador zera PV/PF do acompanhamento quando o personagem muda */
const _importPlayer = importPlayer;
// @ts-expect-error A função original é trocada de propósito por uma versão ampliada.
importPlayer = async function (file) {
    const before = sheetName(playerSheet());
    await _importPlayer(file);
    const now = sheetName(playerSheet()), t = sessionState.player.track;
    if (t && now !== before) {
        t.pv = null;
        t.pf = null;
        t.charName = now;
        saveSession();
    }
};
/* Impressão: alguns visualizadores (ex.: a prévia de arquivos do Claude) bloqueiam window.print().
   Quando a janela de impressão não abre, baixamos a ficha como HTML que imprime sozinho ao abrir. */
function printableDownload(name) {
    /* o CSS agora fica em arquivos (css/): lemos as regras das folhas de estilo da página.
       As que o navegador não deixa ler (fontes do Google; arquivos abertos direto do computador) ficam de fora. */
    const css = [...document.styleSheets].map(sh => { try {
        return [...sh.cssRules].map(r => r.cssText).join('\n');
    }
    catch (e) {
        return '';
    } }).join('\n');
    const html = `<!DOCTYPE html><html lang="pt-BR"><head><meta charset="utf-8"><title>${esc(name)}</title>
<style>${css}
body{ background:#fff !important; color:#000; margin:0; padding:0; } *{ box-sizing:border-box; } html,body,#printSheet,.op{ width:auto !important; min-width:0 !important; max-width:100% !important; } @page{ size:A4; margin:10mm; } #printSheet{ display:block !important; } .op{ display:block; color:#000; font:10pt/1.3 Georgia,serif; max-width:100%; margin:0; box-sizing:border-box; }
.op h1{ font-size:18pt; margin:0; } .op h2{ font-size:10.5pt; margin:8px 0 3px; border-bottom:1px solid #000; text-transform:uppercase; }
.op header{ display:flex; gap:12px; align-items:center; border-bottom:2px solid #000; padding-bottom:6px; margin-bottom:6px; } .op header img{ width:64px; height:80px; object-fit:cover; filter:grayscale(1); }
.op-row{ display:flex; border:1px solid #000; margin-bottom:4px; } .op-row > div{ flex:1; text-align:center; border-right:1px solid #000; padding:2px; } .op-row span{ display:block; font-size:7.5pt; text-transform:uppercase; } .op-row b{ font-size:13pt; } .op-row i{ display:block; font-size:7.5pt; }
.op table{ width:100%; border-collapse:collapse; font-size:9pt; } .op th,.op td{ border:1px solid #000; padding:1px 4px; text-align:left; }
.op-list{ columns:3; column-gap:14px; font-size:8.8pt; } .op-list span{ display:block; } .op-list b{ float:right; } .op p{ margin:0; font-size:9pt; } .op-notes{ height:28mm; border:1px solid #000; }
</style></head><body>${$('printSheet').outerHTML}<script>window.onload=function(){setTimeout(function(){window.print();},300);};<\/script></body></html>`;
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([html], { type: 'text/html' }));
    a.download = norm(name).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') + '.html';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    toast('A impressão foi bloqueada aqui. Baixei a ficha: abra o arquivo e ele abre a impressão sozinho.');
}
function safePrint(name) {
    const t = performance.now();
    let fired = false;
    const on = () => { fired = true; };
    window.addEventListener('beforeprint', on, { once: true });
    try {
        window.print();
    }
    catch (e) { }
    setTimeout(() => { window.removeEventListener('beforeprint', on); if (!fired && performance.now() - t < 1500)
        printableDownload(name); }, 50);
}
// @ts-expect-error A função original é trocada de propósito por uma versão ampliada.
printOnePage = function () { ONE_PAGE = true; $('printSheet').innerHTML = onePageHtml(playerSheet() || characterState); safePrint('Ficha 1 página - ' + sheetName(playerSheet() || characterState)); setTimeout(() => { ONE_PAGE = false; }, 500); };
(function () {
    const b = $('btnPrint');
    if (!b)
        return;
    const nb = b.cloneNode(true);
    b.replaceWith(nb);
    nb.addEventListener('click', () => { buildPrintSheet(); safePrint('Ficha - ' + sheetName(characterState)); });
})();
/* Limpar o histórico de rolagens */
(function () {
    const ul = $('rollHist');
    if (!ul)
        return;
    ul.insertAdjacentHTML('beforebegin', '<div class="hist-head"><span>Histórico</span><button type="button" class="hist-clear" data-hist-clear="1">🗑 Limpar histórico</button></div>');
    document.addEventListener('click', e => {
        const b = e.target.closest('[data-hist-clear]');
        if (!b)
            return;
        if (!DiceTray.hist.length) {
            toast('O histórico já está vazio.');
            return;
        }
        if (!armed(b, 'Clique de novo para limpar'))
            return;
        DiceTray.hist = [];
        DiceTray.saveHist();
        DiceTray.renderHist();
        toast('Histórico de rolagens apagado.');
    });
})();
/* ==========================================================================
   Visual ilustrado da Mesa do jogador: moldura, retrato, anel de pontos,
   ícones nos atributos, escudos nas defesas e cards com botão Rolar.
   ========================================================================== */
const ICO = {
    ST: '<path d="M14 44c-2-8 0-16 6-21l6-6c2-2 5-2 7 0l1 3-6 5 3 3c4-3 10-3 14 1 5 5 5 13 0 18-4 4-10 5-15 3"/><path d="M14 44c6 3 14 3 20 0"/><path d="M27 22c2 4 2 9 0 12"/>',
    DX: '<path d="M10 46C18 30 30 16 52 10c-4 8-10 13-17 16 5 0 9-1 12-3-4 7-11 12-20 13 4 1 8 0 11-1-6 6-15 9-24 8"/><path d="M10 46l20-18"/>',
    IQ: '<path d="M6 32c7-10 16-15 26-15s19 5 26 15c-7 10-16 15-26 15S13 42 6 32z"/><circle cx="32" cy="32" r="8"/><circle cx="32" cy="32" r="3" class="fill"/><path d="M32 8v5M18 11l3 4M46 11l-3 4"/>',
    HT: '<path d="M32 54C16 42 8 33 8 23c0-7 5-12 12-12 5 0 9 3 12 7 3-4 7-7 12-7 7 0 12 5 12 12 0 10-8 19-24 31z"/><path d="M16 30h9l3-6 5 12 3-6h12"/>',
    esquiva: '<path d="M22 12l10 4 6 10 8 2"/><circle cx="20" cy="10" r="4"/><path d="M32 16l-6 14 10 8-4 14"/><path d="M26 30l-12 4-4 8"/><path d="M4 22h10M2 30h8M6 38h6"/>',
    aparar: '<path d="M10 10l30 30M54 10L24 40"/><path d="M36 44l8-8M28 36l-8 8"/><path d="M40 40l8 8M24 40l-8 8"/><path d="M10 10l-2-4 4 2M54 10l2-4-4 2"/>',
    bloqueio: '<path d="M32 6l20 7v16c0 13-9 22-20 28C21 51 12 42 12 29V13z"/><path d="M32 14v36M20 26h24"/>',
    sword: '<path d="M50 6l8 0 0 8-30 30-8-8z"/><path d="M16 36l12 12M12 44l8 8M18 50l-8 8-4-4 8-8"/>',
    bow: '<path d="M14 6c22 6 34 22 40 44"/><path d="M14 6l40 44"/><path d="M10 54l34-34M38 18l8-2-2 8"/>',
    fist: '<path d="M18 26c0-4 3-6 6-6s5 2 5 5v-3c0-3 2-5 5-5s5 2 5 5v2c0-3 2-4 5-4s5 2 5 5v14c0 8-6 15-14 15h-4c-8 0-13-6-13-14z"/><path d="M18 30c-4 0-6 3-6 6s3 6 7 6"/>',
    shield: '<path d="M32 6l20 7v16c0 13-9 22-20 28C21 51 12 42 12 29V13z"/><circle cx="32" cy="28" r="7"/>',
    book: '<path d="M8 12c8-3 16-3 24 2 8-5 16-5 24-2v38c-8-3-16-3-24 2-8-5-16-5-24-2z"/><path d="M32 14v38"/>',
    d6: '<path d="M32 4l24 12v28L32 60 8 44V16z"/><path d="M8 16l24 12 24-12M32 28v32"/><circle cx="32" cy="16" r="2.5" class="fill"/><circle cx="20" cy="36" r="2.5" class="fill"/><circle cx="44" cy="32" r="2.5" class="fill"/><circle cx="48" cy="42" r="2.5" class="fill"/>'
};
const ico = (k, cls) => `<svg class="ico ${cls || ''}" viewBox="0 0 64 64" aria-hidden="true">${ICO[k] || ''}</svg>`;
const DIFF = { F: ['Fácil', 'f'], M: ['Média', 'm'], D: ['Difícil', 'd'], MD: ['Muito difícil', 'md'] };
const DMG_T = t => /corte/.test(t) ? ['Corte', 'cut'] : /perf/.test(t) ? ['Perfuração', 'imp'] : /cont/.test(t) ? ['Contusão', 'cr'] : [t || '—', 'cr'];
const ATTR_N = { ST: 'Força', DX: 'Destreza', IQ: 'Inteligência', HT: 'Vitalidade' };
const nf = n => Number(n).toLocaleString('pt-BR', { maximumFractionDigits: 2 });
function vxRing(spent, total) {
    const r = 52, C = 2 * Math.PI * r, pct = total > 0 ? Math.max(0, Math.min(1, spent / total)) : 0, left = total - spent;
    const ticks = Array.from({ length: 36 }, (_, i) => { const a = i / 36 * Math.PI * 2; return `<line x1="${70 + 62 * Math.cos(a)}" y1="${70 + 62 * Math.sin(a)}" x2="${70 + (i % 9 ? 65 : 68) * Math.cos(a)}" y2="${70 + (i % 9 ? 65 : 68) * Math.sin(a)}"/>`; }).join('');
    return `<div class="vx-ring" title="Pontos gastos na ficha"><svg viewBox="0 0 140 140" aria-hidden="true"><g class="ticks">${ticks}</g>
      <circle cx="70" cy="70" r="${r}" class="track"/><circle cx="70" cy="70" r="${r}" class="prog" stroke-dasharray="${C}" stroke-dashoffset="${C * (1 - pct)}" transform="rotate(-90 70 70)"/>
      <circle cx="70" cy="70" r="44" class="inner"/></svg>
    <div class="vx-ring-txt"><b>${fmtPts(spent)} / ${total}</b><span>pts</span><small>${left >= 0 ? fmtPts(left) + ' disponíveis' : fmtPts(-left) + ' acima do total'}</small></div></div>`;
}
function vxRes(kind, cur, max, note) {
    const pct = max > 0 ? Math.max(0, Math.min(100, cur / max * 100)) : 0;
    return `<div class="vx-res ${kind}"><div class="vx-res-head">${kind === 'pv' ? '<i>♥</i>Pontos de Vida' : '<i>🔥</i>Fadiga'}</div>
    <div class="vx-res-val"><b>${cur} / ${max}</b> ${kind.toUpperCase()}</div>
    <div class="vx-bar"><span style="width:${pct}%"></span></div>
    <div class="vx-res-btns">${[-5, -1, 1, 5].map(n => `<button type="button" data-mact="res" data-k="${kind}" data-n="${n}" data-scope="p" data-id="me">${n > 0 ? '+' : '−'}${Math.abs(n)}</button>`).join('')}<button type="button" data-mact="resfull" data-k="${kind}" data-scope="p" data-id="me">máx</button></div>
    ${note ? `<p class="vx-note">⚠ ${esc(note)}</p>` : ''}</div>`;
}
const vxRoll = (attrs, label) => `<button type="button" class="vx-roll"${attrs}>${ico('d6')}${esc(label || 'Rolar')}</button>`;
function vxTraits(v) {
    const out = [];
    [['adv', v.out.effState.advantages], ['dis', v.out.effState.disadvantages]].forEach(([kind, list]) => list.forEach(t => {
        const d = findTrait(t.k, kind);
        let n = d ? d.n : t.n;
        if (d && d.opts)
            n += ' (' + d.opts[t.opt || 0].l + ')';
        if (d && (d.lv || d.am))
            n += ' ' + (t.lv || 1);
        let c = 0;
        try {
            c = CoreEngine.traitCost(d, t);
        }
        catch (e) { }
        out.push({ n, c, kind });
    }));
    v.st.quirks.filter(q => q.trim()).forEach(q => out.push({ n: q, c: -1, kind: 'quirk' }));
    return out;
}
// @ts-expect-error A função original é trocada de propósito por uma versão ampliada.
mesaPlayer = function () {
    const sh = playerSheet();
    if (!sh)
        return `<div class="vx"><div class="vx-frame vx-empty"><b>Escolha um personagem</b><p>Use a ficha aberta no criador ou importe o JSON do seu personagem.</p><p><button type="button" class="btn primary" data-mact="psrc">Usar a ficha aberta</button> <button type="button" class="btn" data-mact="pimport">📥 Importar ficha</button></p></div></div>`;
    const v = sheetView(sh), o = v.out, st = v.st, m = st.meta || {}, t = playerTrack();
    if (t.pv === null)
        t.pv = o.pv;
    if (t.pf === null)
        t.pf = o.pf;
    const editable = sh === characterState;
    const sub = [m.aparencia].filter(Boolean)[0] || '';
    const quote = (m.historia || '').split(/(?<=[.!?])\s/)[0];
    const hero = `<section class="vx-frame vx-hero">
      <span class="orn tl"></span><span class="orn tr"></span><span class="orn bl"></span><span class="orn br"></span>
      <div class="vx-portrait">${portraitHtml(sh, editable)}<span class="pd t"></span><span class="pd b"></span><span class="pd l"></span><span class="pd r"></span></div>
      <div class="vx-id"><h2>${esc(sheetName(sh))}</h2>${sub ? `<p class="vx-sub">${esc(sub)}</p>` : ''}
        <div class="vx-chips"><span class="chip gold">${esc(raceName(v) || 'Humano')}</span>${m.idade ? `<span>Idade: <b>${esc(m.idade)} anos</b></span>` : ''}${m.jogador ? `<span>Jogador: <b>${esc(m.jogador)}</b></span>` : ''}</div>
        ${quote ? `<p class="vx-quote">“${esc(quote)}”</p>` : ''}
        <div class="vx-tools"><button type="button" class="btn ghost" data-mact="psrc">Usar a ficha aberta</button><button type="button" class="btn ghost" data-mact="pimport">Trocar ficha</button><button type="button" class="btn ghost" data-mact2="print1">🖨 Ficha de 1 página</button></div></div>
      <div class="vx-pts"><h4>Pontos de Personagem</h4>${vxRing(o.points.spent, st.campaign.points)}</div>
      <div class="vx-resbox">${vxRes('pv', t.pv, o.pv, pvNote(t.pv, o.pv, o.final.HT))}${vxRes('pf', t.pf, o.pf, pfNote(t.pf))}</div>
    </section>`;
    const attrs = `<section class="vx-card"><h3>Atributos básicos</h3>
      <div class="vx-attrs">${['ST', 'DX', 'IQ', 'HT'].map(k => `<button type="button" class="vx-attr"${rT(ATTR_N[k], o.final[k])} title="Testar ${ATTR_N[k]}"><i class="ab">${k}</i><span>${ATTR_N[k]}</span><b>${o.final[k]}</b><small>Custo ${fmtPts(o.attrCost ? o.attrCost[k] : 0)}</small></button>`).join('')}</div>
      <dl class="vx-kv">
        <button type="button"${rT('Vontade', o.vontade)}><dt>Vontade</dt><dd>${o.vontade}</dd></button>
        <button type="button"${rT('Visão', o.visao)}><dt>Visão</dt><dd>${o.visao}</dd></button>
        <button type="button"${rT('Audição', o.audicao)}><dt>Audição</dt><dd>${o.audicao}</dd></button>
        <div><dt>Velocidade básica</dt><dd>${nf(o.speed)}</dd></div>
        <div><dt>Deslocamento</dt><dd>${o.move}</dd></div>
        <div><dt>Dano GDP / BAL</dt><dd>${Dice.fmt(o.dmg.gdp)} / ${Dice.fmt(o.dmg.bal)}</dd></div>
        <div><dt>Carga</dt><dd>${fmtKg(o.weight)} kg</dd></div>
        <div><dt>DP / RD tronco</dt><dd>${o.dpTotal} / ${o.armor.tronco.rdTotal}</dd></div></dl></section>`;
    const defs = [['esquiva', 'Esquiva', o.esquiva], ['aparar', 'Aparar', o.bestParry ? o.bestParry.v : null], ['bloqueio', 'Bloqueio', o.block ?? null]];
    const defense = `<section class="vx-card"><h3>Defesas ativas</h3><div class="vx-shields">${defs.map(([k, n, val]) => `<div class="vx-shield ${val === null ? 'off' : ''}">
      <svg class="sh-bg" viewBox="0 0 100 120" aria-hidden="true"><path d="M50 4l42 14v34c0 30-20 52-42 64C28 104 8 82 8 52V18z"/><path class="in" d="M50 12l34 11v29c0 25-16 43-34 54C32 95 16 77 16 52V23z"/></svg>
      ${ico(k)}<span>${n}</span><b>${val ?? '—'}</b>${val !== null ? `<button type="button" class="vx-roll sm"${rT(n, val)}>${ico('d6')}Testar</button>` : ''}</div>`).join('')}</div>
      ${o.bestParry ? `<p class="vx-hint">Aparar com ${esc(o.bestParry.n)}.</p>` : ''}</section>`;
    const wcards = o.weapons.filter(w => w.nh !== null && w.nh !== undefined).map(w => {
        const d = w.def;
        if (w.ranged) {
            const [tn, tc] = DMG_T(d.t);
            return `<article class="vx-weapon">${ico('bow', 'w')}<div class="vx-w-main"><h4>${esc(d.n)}</h4><p>NH ${w.nh} · Prec ${esc(String(d.prec ?? 0))} · ½D ${esc(String(w.half))} · máx ${esc(String(w.max))}${d.cdt ? ' · CdT ' + esc(d.cdt) : ''}${d.tiros ? ' · tiros ' + esc(d.tiros) : ''}${d.rec ? ' · Rec ' + esc(d.rec) : ''}</p>
        <div class="vx-mode"><span class="tag ${tc}">${tn}</span><span class="dm"><b>${esc(w.dmg)}</b></span><span class="vx-btns">${vxRoll(rT('Ataque: ' + d.n, w.nh), 'Atacar ' + w.nh)}${vxRoll(rD('Dano: ' + d.n, w.dmg, d.t), 'Dano')}</span></div></div></article>`;
        }
        return `<article class="vx-weapon">${ico('sword', 'w')}<div class="vx-w-main"><h4>${esc(d.n)}</h4><p>NH ${w.nh}${w.parry !== null ? ' · Aparar ' + w.parry : ''}</p>
      ${w.modes.map(md => { const [tn, tc] = DMG_T(md.t); return `<div class="vx-mode"><span class="tag ${tc}">${tn}</span><span class="dm"><b>${esc(md.dmg)}</b>${md.r ? `<small>alc. ${esc(String(md.r))}</small>` : ''}</span><span class="vx-btns">${vxRoll(rT('Ataque: ' + d.n, w.nh), 'Atacar ' + w.nh)}${vxRoll(rD('Dano: ' + d.n, md.dmg, md.t), 'Dano')}</span></div>`; }).join('')}</div></article>`;
    }).join('');
    const shieldCard = o.shield && o.shield.dp ? `<article class="vx-weapon">${ico('shield', 'w')}<div class="vx-w-main"><h4>${esc(o.shield.n)}</h4><p>DP ${o.shield.dp}</p></div>${o.block != null ? vxRoll(rT('Bloqueio', o.block), 'Bloquear ' + o.block) : ''}</article>` : '';
    const unarmed = `<details class="vx-more"><summary>${ico('fist', 'mini')} Desarmado (${o.unarmed.map(u => u.n).join(', ')})</summary>${o.unarmed.map(u => { const [tn, tc] = DMG_T(u.t); return `<div class="vx-mode"><b class="un">${esc(u.n)}</b><span class="tag ${tc}">${tn}</span><span class="dm"><b>${esc(u.dmg)}</b></span><span class="vx-btns">${vxRoll(rT('Ataque: ' + u.n, u.nh), 'Atacar ' + u.nh)}${vxRoll(rD('Dano: ' + u.n, u.dmg, u.t), 'Dano')}</span></div>`; }).join('')}</details>`;
    const combat = `<section class="vx-card"><h3>Combate e armas</h3><div class="vx-weapons">${wcards || '<p class="vx-hint">Nenhuma arma.</p>'}${shieldCard}</div>${unarmed}</section>`;
    const traits = vxTraits(v);
    const traitCard = `<section class="vx-card"><h3>Vantagens e desvantagens</h3><div class="vx-traits">${traits.map(x => `<div class="vx-trait ${x.c < 0 ? 'neg' : 'pos'}"><span>${esc(x.n)}</span><em>${x.c > 0 ? '+' : ''}${fmtPts(x.c).replace('−', '-')} pts</em></div>`).join('') || '<p class="vx-hint">Nenhum traço.</p>'}</div></section>`;
    const skills = o.skills.filter(s => !st.skills.some(x => x.id === s.id && x.native));
    const skillRow = s => { const df = s.def && DIFF[s.def.d]; return `<div class="vx-skill" data-vname="${esc(norm(s.name))}"><div><b>${esc(s.name)}</b>${df ? `<span class="diff ${df[1]}">${df[0]}</span>` : ''}<small>NH ${s.nhText ?? s.nh} [${fmtPts(s.points)} pts] · ${esc(s.label || '')}</small></div>${vxRoll(rT(s.name, s.nh))}</div>`; };
    const spellRow = s => { const vh = s.sp && s.sp.vh; return `<div class="vx-skill spell" data-vname="${esc(norm(s.name))}"><div><b>${esc(s.name)}</b><span class="diff ${vh ? 'md' : 'd'}">${vh ? 'Muito difícil' : 'Difícil'}</span><small>NH ${s.cast ?? s.nh} [${fmtPts(s.points || 0)} pts]${s.sp ? ' · ' + esc(s.sp.cost.replace(/#/g, '')) + ' PF · ' + esc(s.sp.t) : ''}</small></div><button type="button" class="vx-roll" data-mact2="cast" data-sid="${esc(s.id)}">${ico('book')}Lançar</button></div>`; };
    const skillCard = `<section class="vx-card"><h3>Perícias <small>${skills.length}</small></h3>
      <input type="search" class="vx-filter" data-vfilter="1" placeholder="Filtrar perícias e mágicas…">
      <div class="vx-skills">${skills.sort((a, b) => (b.nh || 0) - (a.nh || 0)).map(skillRow).join('') || '<p class="vx-hint">Nenhuma perícia.</p>'}</div>
      ${o.spells.length ? `<h3 class="sub">Mágicas <small>${o.magery ? 'AM ' + o.magery + ' · ' : ''}Lançar gasta PF</small></h3><div class="vx-skills">${o.spells.map(spellRow).join('')}</div>` : ''}</section>`;
    const conds = `<section class="vx-card"><h3>Condições</h3>${condsHtml(t, 'p', 'me')}</section>`;
    const dice = `<section class="vx-card vx-dice"><h3>Dados <small>3d6 contra o NH</small></h3><div id="mesaDice"></div></section>`;
    const notes = `<section class="vx-card"><h3>Anotações da sessão</h3><textarea class="m-notes" data-mnote="p" data-id="me" placeholder="Pistas, nomes, o que fazer no próximo turno…">${esc(t.notes || '')}</textarea></section>`;
    return `<div class="vx">${hero}
    <div class="vx-cols">
      <div>${attrs}${defense}${conds}</div>
      <div>${combat}${traitCard}${evolutionHtml(sh).replace('class="mcard"', 'class="vx-card"')}</div>
      <div>${dice}${skillCard}${notes}</div>
    </div></div>`;
};
document.addEventListener('input', e => {
    const el = e.target;
    if (!el.dataset || !el.dataset.vfilter)
        return;
    const q = norm(el.value.trim());
    document.querySelectorAll('#mesaView .vx-skill').forEach(r => { r.hidden = q && !(r.dataset.vname || '').includes(q); });
});
$('photoInput').addEventListener('change', () => setTimeout(() => { if (document.body.dataset.view === 'mesa')
    renderMesa(); }, 700));
