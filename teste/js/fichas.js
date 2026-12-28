"use strict";
/* Fichas ligadas: onde cada ficha da campanha aparece.
   Uma ficha é um NPC da campanha ("npc:<id>") ou o personagem de um jogador ("pj:u:<conta>", ou "pj:c:<id na mesa>" quando veio por arquivo).
   Mapas, sessões e handouts guardam a lista "fichas"; a Biblioteca guarda a ficha na entrada. Nada disso vai aos jogadores. */
const Fichas = (function () {
    const P = () => masterProfile(), chars = () => sessionState.master.chars;
    const BF = () => typeof Biblioteca !== 'undefined' && Biblioteca ? Biblioteca.fichas : null;
    const chaveDoPj = c => 'pj:' + (c.membro ? 'u:' + c.membro : 'c:' + c.id);
    const chaveDe = c => c.npc ? 'npc:' + c.npc : chaveDoPj(c);
    function todas() {
        const out = (P().npcs || []).map(n => ({ k: 'npc:' + n.id, nome: n.nome, tipo: 'NPC', sheet: n.sheet, npc: n }));
        chars().filter(c => !c.npc).forEach(c => { const k = chaveDoPj(c); if (!out.some(f => f.k === k))
            out.push({ k, nome: sheetName(c.sheet), tipo: 'PJ', sheet: c.sheet }); });
        return out;
    }
    const achar = (k) => todas().find(f => f.k === k) || null;
    /* onde dá para pôr uma ficha */
    const ALVOS = {
        mapas: { n: 'Mapas', um: 'mapa', vazio: 'Guarde mapas em Campanha › Mapas.', lista: () => P().mapas || [], nome: m => m.nome || 'Mapa' },
        sessoes: { n: 'Sessões', um: 'sessão', vazio: 'Crie sessões em Campanha › Sessões.', lista: () => [...(P().sessoes || [])].sort((a, b) => b.n - a.n), nome: s => `Sessão ${s.n}${s.titulo ? ' · ' + s.titulo : ''}` },
        handouts: { n: 'Handouts', um: 'handout', vazio: 'Crie cartas e bilhetes em Campanha › Handouts.', lista: () => P().handouts || [], nome: h => (h.nome || h.titulo || 'Handout sem nome').trim() }
    };
    const deX = (x) => Array.isArray(x.fichas) ? x.fichas : (x.fichas = []);
    const item = (t, id) => ALVOS[t].lista().find(x => x.id === id) || null;
    function soltarTudo(k) { Object.values(ALVOS).forEach(A => A.lista().forEach(x => { if (Array.isArray(x.fichas))
        x.fichas = x.fichas.filter(y => y !== k); })); if (BF())
        BF().soltar(k); }
    /* ---------- A janela de uma ficha ---------- */
    const dlg = document.createElement('dialog');
    dlg.id = 'fichaDialog';
    dlg.setAttribute('aria-label', 'Onde a ficha aparece');
    document.body.appendChild(dlg);
    const aberta = () => !!dlg.open, fechar = () => { if (aberta())
        dlg.close(); };
    let vendo = null, nova = false;
    const chip = (txt, abrir, tirar) => `<span class="fi-chip">${abrir ? `<button type="button" ${abrir}>${txt}</button>` : `<b>${txt}</b>`}<button type="button" ${tirar} aria-label="Tirar a ligação">×</button></span>`;
    function linha(t, k) {
        const A = ALVOS[t], L = A.lista(), com = L.filter(x => deX(x).includes(k)), sem = L.filter(x => !deX(x).includes(k));
        return `<section><h3>${A.n}</h3>${L.length ? `<div class="fi-chips">${com.map(x => chip(esc(A.nome(x)), `data-fi="ir" data-t="${t}" data-id="${esc(x.id)}"`, `data-fi="tirar" data-t="${t}" data-id="${esc(x.id)}" data-k="${esc(k)}"`)).join('')}
      ${sem.length ? `<select data-fipor="${t}" aria-label="Ligar a: ${A.um}"><option value="">＋ Ligar a ${A.um === 'sessão' ? 'uma' : 'um'} ${A.um}</option>${sem.map(x => `<option value="${esc(x.id)}">${esc(A.nome(x))}</option>`).join('')}</select>` : ''}</div>` : `<p class="hint">${A.vazio}</p>`}</section>`;
    }
    function pintar() {
        const f = vendo && achar(vendo);
        if (!f) {
            fechar();
            return;
        }
        let info = '';
        try {
            const v = sheetView(f.sheet), o = v.out;
            info = [raceName(v), `ST ${o.final.ST} DX ${o.final.DX} IQ ${o.final.IQ} HT ${o.final.HT}`, `PV ${o.pv}`].filter(Boolean).join(' · ');
        }
        catch (e) { }
        const k = esc(f.k), e = BF() ? BF().entrada(f.k) : null, livres = BF() && !e ? BF().livres() : [], n = chars().filter(c => c.npc && 'npc:' + c.npc === f.k).length;
        dlg.innerHTML = `<div class="dlg-head"><h2 tabindex="-1" autofocus>${esc(f.nome)}</h2><button type="button" class="x" data-fi="fechar" aria-label="Fechar">×</button></div><div class="cl-body">
      <p class="fi-info">${f.tipo === 'NPC' ? 'NPC da campanha' : 'Personagem de jogador'}${info ? ' · ' + esc(info) : ''}</p>${nova ? '<p class="hint">Ficha guardada. Escolha onde ela aparece, ou faça isso depois no botão “Ligações”.</p>' : ''}
      <div class="cl-row"><button type="button" class="btn" data-fi="ver" data-k="${k}">📖 Ver a ficha</button>${f.npc ? `<button type="button" class="btn" data-fi="editar" data-k="${k}">✎ Editar</button><button type="button" class="btn" data-fi="mesa" data-k="${k}">🎲 Levar à mesa${n ? ` (${n} lá)` : ''}</button>` : ''}</div>
      ${BF() ? `<section><h3>Biblioteca e família</h3><div class="fi-chips">${e ? chip(esc(e.nome), `data-fi="entrada" data-id="${esc(e.id)}"`, `data-fi="tirarentrada" data-k="${k}"`) + `<button type="button" class="btn ghost sm" data-bi="teia" data-id="${esc(e.id)}">🕸 Teia</button><button type="button" class="btn ghost sm" data-bi="arvore" data-id="${esc(e.id)}">🌳 Família</button>`
            : `<button type="button" class="btn sm" data-fi="criar" data-k="${k}">＋ Criar a entrada</button>${livres.length ? `<select data-fipor="entrada" aria-label="Ligar a uma entrada que já existe"><option value="">Ligar a uma que já existe</option>${livres.map(x => `<option value="${esc(x.id)}">${esc(x.nome)}</option>`).join('')}</select>` : ''}`}</div>
        ${e && e.citada.length ? `<p class="hint">Na ficha dos jogadores: ${e.citada.join(', ')}</p>` : ''}</section>` : ''}
      ${Object.keys(ALVOS).map(t => linha(t, f.k)).join('')}</div>`;
    }
    function abrir(k, acabou = false) { if (papel === 'jogador' || !achar(k))
        return; vendo = k; nova = acabou; pintar(); if (!aberta()) {
        if (dlg.showModal)
            dlg.showModal();
        else
            dlg.setAttribute('open', '');
    } dlg.scrollTop = 0; }
    /* ---------- Do outro lado: quem aparece num mapa, numa sessão ou num handout ---------- */
    const foraDaMesa = (L) => { const la = new Set(chars().filter(c => c.npc).map(c => 'npc:' + c.npc)); return L.filter(k => k.startsWith('npc:') && !la.has(k)); };
    function quemHtml(t, x, rot) {
        const F = todas(), L = deX(x).map(k => F.find(f => f.k === k)).filter(Boolean), sem = F.filter(f => !deX(x).includes(f.k)), falta = t === 'handouts' ? [] : foraDaMesa(L.map(f => f.k));
        if (!F.length)
            return '';
        return `<div class="fi-quem"><span>${rot}</span><div class="fi-chips">${L.map(f => chip(esc(f.nome), `data-fi="abrir" data-k="${esc(f.k)}"`, `data-fi="tirar" data-t="${t}" data-id="${esc(x.id)}" data-k="${esc(f.k)}"`)).join('')}
      ${sem.length ? `<select data-fiquem="${t}" data-id="${esc(x.id)}" aria-label="${rot}: acrescentar"><option value="">＋ NPC ou personagem</option>${sem.map(f => `<option value="${esc(f.k)}">${esc(f.nome)}${f.tipo === 'PJ' ? ' (jogador)' : ''}</option>`).join('')}</select>` : ''}
      ${falta.length ? `<button type="button" class="btn sm" data-fi="levar" data-t="${t}" data-id="${esc(x.id)}">🎲 Levar ${falta.length === 1 ? 'o NPC' : `os ${falta.length} NPCs`} à mesa</button>` : ''}</div></div>`;
    }
    const botao = (k, cl = 'btn ghost') => `<button type="button" class="${cl}" data-fi="abrir" data-k="${esc(k)}">🔗 Ligações</button>`;
    const _rs = renderSession;
    // @ts-expect-error A função original é trocada de propósito por uma versão ampliada.
    renderSession = function () {
        _rs();
        if (papel === 'jogador')
            return;
        const root = $('sessionView');
        root.querySelectorAll('.npc-camp [data-npc="editar"]').forEach(b => b.insertAdjacentHTML('beforebegin', botao('npc:' + b.dataset.id)));
        root.querySelectorAll('[data-ctl="pcver"]').forEach(b => { const c = chars().find(x => x.id === b.dataset.id); if (c)
            b.insertAdjacentHTML('afterend', botao(chaveDe(c))); });
        root.querySelectorAll('.map-row').forEach(r => { const m = item('mapas', r.querySelector('[data-mapnome]').dataset.mapnome); if (m)
            r.insertAdjacentHTML('beforeend', quemHtml('mapas', m, 'Quem está aqui')); });
        const on = root.querySelector('.ctl-hist button.on'), sub = root.querySelector('.ctl-sub'), s = on && item('sessoes', on.dataset.id);
        if (s && sub && ['resumo', 'preparar', undefined].includes(sessionState.master.csub))
            sub.insertAdjacentHTML('beforeend', quemHtml('sessoes', s, 'Quem aparece'));
        const h = root.querySelector('.ho-previa [data-ho="entregar"]'), form = root.querySelector('.ho-form'), hd = h && item('handouts', h.dataset.id);
        if (hd && form)
            form.insertAdjacentHTML('beforeend', quemHtml('handouts', hd, 'De quem fala ou de quem é'));
    };
    const _rm = renderMesa;
    // @ts-expect-error A função original é trocada de propósito por uma versão ampliada.
    renderMesa = function () {
        _rm();
        if (papel !== 'mestre' || document.body.dataset.tv === '1')
            return;
        const root = $('mesaView'), G = TT.st();
        root.querySelectorAll('.mc-mest [data-npc="mesa"]').forEach(b => b.insertAdjacentHTML('beforebegin', `<button type="button" class="btn ghost sm" data-fi="abrir" data-k="npc:${esc(b.dataset.id)}" aria-label="Ligações" title="Ligações">🔗</button>`));
        const card = root.querySelector('.tt-sel:not(.m-empty)'), c = card && chars().find(x => 'm:' + x.id === G.sel);
        if (c && achar(chaveDe(c)))
            card.insertAdjacentHTML('beforeend', `<div class="cl-row"><button type="button" class="btn sm" data-fi="ver" data-k="${esc(chaveDe(c))}">📖 Ficha</button>${botao(chaveDe(c), 'btn ghost sm')}</div>`);
        const mapa = G.campMap && item('mapas', G.campMap), lista = root.querySelector('.mc-mapas');
        if (mapa && lista)
            lista.insertAdjacentHTML('beforeend', quemHtml('mapas', mapa, 'Quem está em ' + esc(mapa.nome)));
    };
    /* a ficha do NPC mudou na Campanha: a entrada da Biblioteca e as cópias que estão na mesa acompanham (PV, PF e condições ficam) */
    function npcSalvo(n, antes) {
        if (!antes)
            return;
        if (BF())
            BF().renomear('npc:' + n.id, antes.nome, n.nome);
        chars().filter(c => c.npc === n.id).forEach(c => { c.sheet = JSON.parse(JSON.stringify(n.sheet)); c.track.charName = n.nome; });
        saveSession();
    }
    const repintar = () => { saveSession(); if (aberta())
        pintar(); const v = document.body.dataset.view; if (v === 'sessao')
        renderSession();
    else if (v === 'mesa')
        renderMesa(); };
    document.addEventListener('click', ev => {
        const b = ev.target.closest('[data-fi]');
        if (!b || papel === 'jogador')
            return;
        const a = b.dataset.fi, k = b.dataset.k, id = b.dataset.id, f = k ? achar(k) : null;
        if (a === 'fechar')
            fechar();
        else if (a === 'abrir')
            abrir(k);
        else if (a === 'ver') {
            if (f)
                openSheetDialog(f.sheet);
        }
        else if (a === 'editar' || a === 'mesa') {
            if (!f || !f.npc)
                return;
            if (a === 'mesa') {
                npcNaMesa(f.npc);
                toast(`${f.nome} entrou na mesa.`);
                repintar();
                return;
            }
            fechar();
            document.querySelectorAll('#bibDialog[open],#teiaDialog[open]').forEach(d => d.close());
            const t = document.createElement('button');
            t.dataset.npc = 'editar';
            t.dataset.id = f.npc.id;
            t.hidden = true;
            document.body.appendChild(t);
            t.click();
            t.remove();
        }
        else if (a === 'criar') {
            if (f && BF()) {
                BF().criar(f);
                toast(`${f.nome} está na Biblioteca. Só você vê, até revelar.`);
                repintar();
            }
        }
        else if (a === 'entrada') {
            if (BF())
                BF().abrir(id);
        }
        else if (a === 'tirarentrada') {
            if (BF()) {
                BF().soltar(k);
                repintar();
            }
        }
        else if (a === 'tirar') {
            const x = item(b.dataset.t, id);
            if (x) {
                x.fichas = deX(x).filter(y => y !== k);
                repintar();
            }
        }
        else if (a === 'levar') {
            const x = item(b.dataset.t, id);
            if (!x)
                return;
            const L = foraDaMesa(deX(x)).map(y => achar(y)).filter(Boolean);
            L.forEach(y => npcNaMesa(y.npc));
            toast(L.length === 1 ? `${L[0].nome} entrou na mesa.` : `${L.length} NPCs entraram na mesa.`);
            repintar();
        }
        else if (a === 'ir') {
            const M = sessionState.master;
            fechar();
            document.querySelectorAll('#bibDialog[open],#teiaDialog[open]').forEach(d => d.close());
            M.ctab = b.dataset.t;
            if (b.dataset.t === 'sessoes')
                M.csel = id;
            setView('sessao');
            if (b.dataset.t === 'handouts') {
                const e = document.querySelector(`#sessionView [data-ho="editar"][data-id="${CSS.escape(id)}"]`);
                if (e && !e.closest('.ho-on'))
                    e.click();
            }
            const i = document.querySelector(`#sessionView [data-mapnome="${CSS.escape(id)}"]`);
            if (i)
                i.scrollIntoView({ block: 'center' });
        }
    });
    document.addEventListener('change', ev => {
        const el = ev.target, d = el.dataset || {};
        if (papel === 'jogador' || !el.value)
            return;
        if (d.fipor === 'entrada') {
            if (BF() && vendo) {
                BF().ligar(el.value, vendo);
                repintar();
            }
        }
        else if (d.fipor) {
            const x = item(d.fipor, el.value);
            if (x && vendo && !deX(x).includes(vendo)) {
                deX(x).push(vendo);
                repintar();
            }
        }
        else if (d.fiquem) {
            const x = item(d.fiquem, d.id);
            if (x && !deX(x).includes(el.value)) {
                deX(x).push(el.value);
                repintar();
            }
        }
    });
    dlg.addEventListener('close', () => { if (aberta())
        return; vendo = null; nova = false; dlg.innerHTML = ''; });
    return { todas, achar, abrir, npcSalvo, soltarTudo };
})();
