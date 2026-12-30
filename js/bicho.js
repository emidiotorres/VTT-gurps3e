"use strict";
/* Inimigo do bestiário que vira NPC da campanha, com ficha e ligações.
   A ficha guarda os números da criatura em "bicho" (PV, deslocamento, defesas, RD e ataques do livro). Eles valem no lugar dos calculados,
   porque a conta da ficha é feita para gente e daria outro resultado. O Mestre muda os números na Ficha ou os larga para usar a conta normal. */
const Bicho = (function () {
    const n0 = (v, d = 0) => v === '' || v === null || v === undefined || !Number.isFinite(+v) ? d : +v, ouNada = v => v === '' || v === null || v === undefined || !Number.isFinite(+v) ? null : +v;
    const _c = CoreEngine.compute;
    CoreEngine.compute = function (st) {
        const o = _c.call(CoreEngine, st), b = st && st.bicho;
        if (!b)
            return o;
        o.pv = n0(b.pv, o.pv);
        o.pf = n0(b.pf, o.pf);
        o.speed = n0(b.speed, o.speed);
        o.move = n0(b.move, o.move);
        o.moveBase = o.move;
        o.esquiva = n0(b.esquiva, o.esquiva);
        o.bestParry = ouNada(b.aparar) === null ? null : { v: +b.aparar, n: 'da criatura' };
        o.block = ouNada(b.bloqueio);
        Object.values(o.armor).forEach(p => { p.rdTotal = n0(p.rdTotal) + n0(b.rd); });
        o.unarmed = (b.attacks || []).map(a => ({ n: a.n || 'Ataque', nh: n0(a.nh, 10), dmg: a.e || '1D', t: a.t || 'cont' }));
        o.handParry = null;
        return o;
    };
    const _cb = cbFromSheet;
    // @ts-expect-error A função original é trocada de propósito por uma versão ampliada.
    cbFromSheet = function (sheet, scope, id, track) { const c = _cb(sheet, scope, id, track); if (sheet && sheet.bicho) {
        c.hex = Math.max(1, n0(sheet.bicho.hex, 1));
        c.attacks.forEach(a => { a.unarmed = false; });
    } return c; };
    /* ---------- Criar o NPC ---------- */
    function ficha(x, nome) {
        const s = defaultState();
        Object.assign(s.meta, { nome, jogador: 'NPC', raca: x.base || x.name, historia: [x.note, x.src].filter(Boolean).join('\n') });
        s.attrs = { ST: x.ST, DX: x.DX, IQ: x.IQ, HT: x.HT };
        s.skills = [];
        s.armor = { cabeca: 0, tronco: 0, bracos: 0, pernas: 0, maos: 0, pes: 0 };
        s.bicho = { pv: x.pvMax || x.pv || x.HT, pf: x.pfMax || x.ST, speed: x.speed, move: x.move, esquiva: x.esquiva, aparar: x.aparar ?? null, bloqueio: x.bloqueio ?? null, rd: x.rd || 0, hex: x.hex || hexOf(x.note), attacks: JSON.parse(JSON.stringify(x.attacks || [])), de: x.base || x.name, src: x.src || '' };
        return s;
    }
    function criar(x, nome) { const P = masterProfile(); if (!Array.isArray(P.npcs))
        P.npcs = []; let nm = nome, i = 2; while (P.npcs.some(n => n.nome === nm))
        nm = `${nome} ${i++}`; const st = ficha(x, nm); comFichaDeNpc(st, () => { }); /* livros e regras da campanha */ /* livros e regras da campanha */ const n = { id: uid(), nome: nm, sheet: st, updated: new Date().toISOString() }; P.npcs.push(n); return n; }
    const mostrar = n => { if (typeof Fichas !== 'undefined' && Fichas)
        Fichas.abrir('npc:' + n.id, true); };
    function doModelo(k) { const b = BESTIARY.find(x => x.k === k); if (!b)
        return; const n = criar(b, b.name); saveSession(); if (document.body.dataset.view === 'mesa')
        renderMesa();
    else
        renderSession(); toast(`${n.nome} agora é um NPC da campanha.`); mostrar(n); }
    function daMesa(id) {
        const x = mesaNpcs().find(n => n.id === id);
        if (!x)
            return;
        const n = criar(x, x.name), S = sessionState, vez = mesaState().turn === 'n:' + id, de = 'n:' + id, c = { id: uid(), sheet: JSON.parse(JSON.stringify(n.sheet)), track: Object.assign(newTrack(n.nome, 'NPC'), x.track), addedAt: Date.now(), npc: n.id }, para = 'm:' + c.id, G = TT.st();
        S.master.chars.push(c);
        S.master.npcs = mesaNpcs().filter(y => y !== x);
        if (G.tokens[de]) {
            G.tokens[para] = G.tokens[de];
            delete G.tokens[de];
        }
        if (G.sel === de)
            G.sel = para;
        if (vez)
            mesaState().turn = para;
        saveSession();
        renderMesa();
        toast(`${n.nome} agora é um NPC da campanha e continua na mesa.`);
        mostrar(n);
    }
    /* ---------- Escolher no bestiário, pela Campanha ---------- */
    const J = Entregas.janela('bichoDialog', 'Bestiário');
    let q = '';
    const lista = () => { const k = norm(q).trim(), L = BESTIARY.filter(b => !k || norm(b.name + ' ' + b.cat).includes(k)).sort((a, b) => a.name.localeCompare(b.name, 'pt')); return `<p class="hint">${L.length} criatura${L.length === 1 ? '' : 's'}${L.length > 60 ? '. Mostrando as 60 primeiras.' : ''}</p><ul class="mu-lista">${L.slice(0, 60).map(b => `<li><span><b>${esc(b.name)}</b><br><small>${esc(b.src)} · ST ${b.ST} DX ${b.DX} HT ${b.HT} · ${esc(b.cat)}</small></span><button type="button" class="btn sm" data-bx="modelo" data-k="${esc(b.k)}">Criar NPC</button></li>`).join('')}</ul>`; };
    const escolher = () => { q = ''; J.abrir(`${Entregas.cab('NPC a partir do bestiário', 'data-bx="fechar"')}<div class="cl-body mu-form"><input type="search" id="bxBusca" placeholder="Buscar criatura ou tipo" aria-label="Buscar criatura"><div id="bxLista">${lista()}</div></div>`); $('bxBusca').focus(); };
    const _rs = renderSession;
    // @ts-expect-error A função original é trocada de propósito por uma versão ampliada.
    renderSession = function () { _rs(); if (papel === 'jogador')
        return; const b = document.querySelector('#sessionView .npc-camp [data-npc="novo"]'); if (b)
        b.insertAdjacentHTML('afterend', ' <button type="button" class="btn" data-bx="escolher">🐉 Do bestiário</button>'); };
    const _rm = renderMesa;
    // @ts-expect-error A função original é trocada de propósito por uma versão ampliada.
    renderMesa = function () {
        _rm();
        if (papel === 'jogador' || document.body.dataset.tv === '1')
            return;
        const root = $('mesaView'), G = TT.st();
        root.querySelectorAll('[data-mact2="npcdel"]').forEach(b => b.insertAdjacentHTML('beforebegin', `<button type="button" class="btn ghost" data-bx="mesa" data-id="${esc(b.dataset.id)}">⚜ Virar NPC</button>`));
        const card = root.querySelector('.tt-sel:not(.m-empty)');
        if (card && G.sel && G.sel.startsWith('n:'))
            card.insertAdjacentHTML('beforeend', `<div class="cl-row"><button type="button" class="btn sm" data-bx="mesa" data-id="${esc(G.sel.slice(2))}">⚜ Transformar em NPC</button></div>`);
    };
    /* ---------- Os números da criatura, na Ficha ---------- */
    const caixa = document.createElement('section');
    caixa.id = 'bichoBox';
    caixa.className = 'block bx-ficha';
    caixa.hidden = true;
    $('npcBar').insertAdjacentElement('afterend', caixa);
    const CAMPOS = [['pv', 'PV'], ['pf', 'PF'], ['speed', 'Velocidade'], ['move', 'Deslocamento'], ['esquiva', 'Esquiva'], ['aparar', 'Aparar'], ['bloqueio', 'Bloqueio'], ['rd', 'RD'], ['hex', 'Tamanho em hexes']];
    function pintar() {
        const b = characterState.bicho;
        caixa.hidden = !b;
        if (!b) {
            caixa.innerHTML = '';
            return;
        }
        caixa.innerHTML = `<header><h2>Números da criatura</h2></header><p class="hint">Vieram de ${esc(b.de)}${b.src ? ` (${esc(b.src)})` : ''} e valem no lugar da conta da ficha. Vantagens, armas e o resto você preenche normalmente.</p>
      <div class="mu-form"><div class="bx-nums">${CAMPOS.map(([k, n]) => `<label>${n}<input type="number" step="any" data-bxf="${k}" value="${b[k] ?? ''}"></label>`).join('')}</div>
      <h3>Ataques</h3>${b.attacks.map((a, i) => `<div class="bx-golpe"><label>Nome<input data-bxa="n" data-i="${i}" value="${esc(a.n)}" maxlength="60"></label><label>NH<input type="number" data-bxa="nh" data-i="${i}" value="${a.nh}"></label><label>Dano<input data-bxa="e" data-i="${i}" value="${esc(a.e)}" maxlength="20"></label><label>Tipo<input data-bxa="t" data-i="${i}" value="${esc(a.t)}" maxlength="20"></label><button type="button" class="bi-mini" data-bx="tirar" data-i="${i}" aria-label="Tirar o ataque ${esc(a.n)}">×</button></div>`).join('')}
      <div class="cl-row"><button type="button" class="btn sm" data-bx="golpe">＋ Ataque</button><button type="button" class="btn ghost sm" data-bx="largar">Usar a conta da ficha</button></div></div>`;
    }
    const _rst = renderStatic;
    // @ts-expect-error A função original é trocada de propósito por uma versão ampliada.
    renderStatic = function () { _rst(); pintar(); };
    const mudou = () => { updateCharacterSheet(); saveLocal(false); };
    document.addEventListener('click', ev => {
        const b = ev.target.closest('[data-bx]');
        if (!b)
            return;
        const a = b.dataset.bx, d = characterState.bicho;
        if (a === 'fechar')
            J.fechar();
        else if (a === 'golpe' && d) {
            d.attacks.push({ n: 'Ataque', nh: 10, e: '1D', t: 'cont' });
            pintar();
            mudou();
        }
        else if (a === 'tirar' && d) {
            d.attacks.splice(+b.dataset.i, 1);
            pintar();
            mudou();
        }
        else if (a === 'largar' && d) {
            if (!armed(b, 'Largar os números?'))
                return;
            delete characterState.bicho;
            pintar();
            mudou();
        }
        else if (papel === 'jogador')
            return;
        else if (a === 'escolher')
            escolher();
        else if (a === 'modelo') {
            J.fechar();
            doModelo(b.dataset.k);
        }
        else if (a === 'mesa')
            daMesa(b.dataset.id);
    });
    document.addEventListener('input', ev => {
        const el = ev.target, x = el.dataset || {}, d = characterState.bicho;
        if (el.id === 'bxBusca') {
            q = el.value;
            $('bxLista').innerHTML = lista();
            return;
        }
        if (!d || !(x.bxf || x.bxa))
            return;
        if (x.bxf)
            d[x.bxf] = ouNada(el.value);
        else if (d.attacks[+x.i])
            d.attacks[+x.i][x.bxa] = x.bxa === 'nh' ? n0(el.value, 10) : el.value;
        mudou();
    });
    if (characterState.bicho) {
        pintar();
        updateCharacterSheet();
    }
    return { criar };
})();
