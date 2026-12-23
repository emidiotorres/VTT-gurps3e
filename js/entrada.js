"use strict";
/* Entrada do jogador na mesa: o jogador monta a ficha, envia ao Mestre, o Mestre aprova e a ficha vai para a mesa.
   Envio:    fica na própria ficha, em characterState.envio = { c: campanha, em: quando, h: resumo do conteúdo }.
   Resposta: fica na campanha do Mestre, em masterProfile().fichas[jogador] = { em, s: 'ok' | 'volta', nota, nome };
             o jogador recebe junto com as regras (convite.js). "em" igual ao do envio = resposta para aquele envio.
   Na mesa vale a cópia aprovada: o que o jogador mudar depois só entra com um novo envio. */
const Entrada = (function () {
    if (typeof Nuvem === 'undefined' || !Nuvem)
        return null;
    const MV = () => (typeof MesaViva !== 'undefined' && MesaViva) || null;
    const cj = () => Nuvem.campanhaJogador;
    /* resumo do que o jogador escreve na ficha. Ficam de fora o que a campanha preenche sozinha e os campos vazios;
       as chaves vão em ordem porque o banco devolve o JSON em outra ordem */
    function resumo(st) {
        const limpo = v => {
            if (Array.isArray(v))
                return v.length ? v.map(limpo) : undefined;
            if (v && typeof v === 'object') {
                const o = {};
                Object.keys(v).sort().forEach(k => { const x = limpo(v[k]); if (x !== undefined)
                    o[k] = x; });
                return Object.keys(o).length ? o : undefined;
            }
            return v === null || v === '' ? undefined : v;
        };
        const c = Object.assign({}, st);
        ['envio', 'campaign', 'plugins', 'premios', 'app', 'version'].forEach(k => delete c[k]);
        const s = JSON.stringify(limpo(c)) || '';
        let h = 0;
        for (let i = 0; i < s.length; i++)
            h = (h * 31 + s.charCodeAt(i)) | 0;
        return String(h);
    }
    /* ================= Jogador ================= */
    let enviando = false;
    function estado() {
        const j = cj();
        if (!j || papel !== 'jogador')
            return null;
        if (Cloud.ligada() !== j.ficha)
            return 'outra';
        const e = characterState.envio, r = j.resp;
        if (!e || e.c !== j.id)
            return 'montando';
        const mudou = resumo(characterState) !== e.h;
        if (!r || r.em !== e.em)
            return mudou ? 'enviada-mudou' : 'enviada';
        return r.s === 'volta' ? 'volta' : mudou ? 'mudou' : 'aprovada';
    }
    async function enviar() {
        const j = cj();
        if (!j || enviando)
            return false;
        if (Cloud.ligada() !== j.ficha) {
            toast('Abra a ficha desta mesa antes de enviar.');
            return false;
        }
        if (!(characterState.meta.nome || '').trim()) {
            setView('ficha');
            toast('Dê um nome ao personagem antes de enviar.');
            $('nome').focus();
            return false;
        }
        enviando = true;
        pintarJogador();
        const antes = characterState.envio;
        characterState.envio = { c: j.id, em: new Date().toISOString(), h: resumo(characterState) };
        saveLocal(false);
        let ok = false;
        for (let i = 0; i < 12 && !ok; i++) { // se já havia um envio automático em andamento, espera e manda de novo
            ok = await Cloud.push() && !(Cloud.link && Cloud.link.dirty);
            if (!ok) {
                if (Cloud.ligada() !== j.ficha)
                    break;
                await new Promise(r => setTimeout(r, 500));
            }
        }
        enviando = false;
        if (!ok) {
            if (antes)
                characterState.envio = antes;
            else
                delete characterState.envio;
            saveLocal(false);
            pintarJogador();
            toast('Não consegui enviar agora. Confira a internet e tente de novo.');
            return false;
        }
        if (MV())
            MV().avisar('ficha');
        pintarJogador();
        toast('Ficha enviada. O Mestre já pode aprovar.');
        return true;
    }
    function importar() {
        pickFiles(false, async (files) => {
            let d;
            try {
                d = JSON.parse(await files[0].text());
                if (!d.attrs || !d.meta)
                    throw 0;
            }
            catch (e) {
                toast('Esse arquivo não é uma ficha exportada por este criador.');
                return;
            }
            if ((characterState.meta.nome || '').trim() && !confirm(`Trocar o conteúdo da ficha desta mesa (${characterState.meta.nome}) pelo do arquivo?`))
                return;
            delete d.app;
            characterState = migrate(d);
            await usarAberta();
            toast(`Ficha de ${characterState.meta.nome || 'personagem'} importada. Confira e envie ao Mestre.`);
        });
    }
    // a ficha aberta passa a ser a desta mesa
    async function usarAberta() {
        delete characterState.envio;
        if (campaignProfile)
            applyProfile(campaignProfile);
        const p = Cloud.adotar(cj().ficha);
        renderStatic();
        updateCharacterSheet();
        saveLocal(false);
        await p;
        pintarJogador();
    }
    function respondeu(r) {
        if (r)
            toast(r.s === 'ok' ? 'O Mestre aprovou a sua ficha. Você está na mesa!' : 'O Mestre devolveu a sua ficha. Veja o recado no alto.');
        pintarJogador();
    }
    const bt = (a, txt, cls) => `<button type="button" class="btn ${cls || 'ghost'}" data-en="${a}"${enviando && a === 'enviar' ? ' disabled' : ''}>${enviando && a === 'enviar' ? 'Enviando…' : txt}</button>`;
    function barraHtml(tela) {
        const e = estado(), j = cj();
        if (!e)
            return '';
        const na = `<b>✦ ${esc(j.nome || 'Mesa')}</b> · `, ficha = tela === 'ficha', temNome = !!(characterState.meta.nome || '').trim();
        const ir = ficha ? bt('mesa', 'Ir para a mesa') : bt('ficha', '📜 Abrir a ficha');
        let txt, btns;
        if (e === 'outra') {
            txt = 'A ficha aberta não é a desta mesa.';
            btns = bt('voltar', 'Abrir a ficha da mesa', 'primary') + bt('usar', 'Usar esta na mesa');
        }
        else if (e === 'montando') {
            txt = ficha ? 'Monte o seu personagem e envie ao Mestre. Ele aprova e você entra na mesa.' : 'Falta a sua ficha para você entrar em jogo.';
            btns = ficha ? bt('enviar', '📤 Enviar ao Mestre', 'primary') + bt('importar', '📥 Importar JSON') : bt('ficha', '📜 Montar a ficha', temNome ? '' : 'primary') + (temNome ? bt('enviar', '📤 Enviar ao Mestre', 'primary') : '');
        }
        else if (e === 'enviada') {
            txt = 'Ficha enviada. Esperando o Mestre aprovar.';
            btns = ir;
        }
        else if (e === 'enviada-mudou') {
            txt = 'A ficha foi enviada, mas você mudou algo depois.';
            btns = bt('enviar', '📤 Enviar de novo', 'primary') + ir;
        }
        else if (e === 'volta') {
            txt = `O Mestre devolveu a ficha${j.resp.nota ? `: <q>${esc(j.resp.nota)}</q>` : ' para você ajustar.'}`;
            btns = bt('enviar', '📤 Enviar de novo', 'primary') + (ficha ? bt('importar', '📥 Importar JSON') : ir);
        }
        else if (e === 'mudou') {
            txt = 'Você mudou a ficha. Envie para o Mestre atualizar na mesa.';
            btns = bt('enviar', '📤 Enviar a mudança', 'primary') + ir;
        }
        else {
            if (!ficha)
                return '';
            txt = 'Ficha aprovada. Você está na mesa.';
            btns = bt('mesa', 'Ir para a mesa', 'primary');
        }
        return `<span>${na}${txt}</span><span class="npc-bar-btns">${btns}</span>`;
    }
    function pintarJogador() {
        let b = $('entradaBar');
        if (!b) {
            b = document.createElement('div');
            b.id = 'entradaBar';
            b.className = 'npc-bar en-bar';
            b.setAttribute('role', 'status');
            $('npcBar').insertAdjacentElement('afterend', b);
        }
        const h = barraHtml('ficha');
        if (b._h !== h) {
            b._h = h;
            b.innerHTML = h;
        }
        b.hidden = !h;
        if (document.body.dataset.view === 'mesa')
            faixaMesa(barraHtml('mesa'));
    }
    function faixaMesa(h) {
        const root = $('mesaView'), head = root.querySelector('.mesa-head');
        let el = $('entradaMesa');
        if (!h || !head) {
            if (el)
                el.remove();
            return;
        }
        if (!el) {
            el = document.createElement('div');
            el.id = 'entradaMesa';
            el.className = 'npc-bar en-bar na-mesa';
            el.setAttribute('role', 'status');
            head.insertAdjacentElement('afterend', el);
        }
        if (el._h !== h) {
            el._h = h;
            el.innerHTML = h;
        }
    }
    /* ================= Mestre ================= */
    const respostas = () => { const P = masterProfile(); if (!P.fichas || typeof P.fichas !== 'object' || Array.isArray(P.fichas))
        P.fichas = {}; return P.fichas; };
    const envioDe = m => { const e = m.ficha && m.ficha.dados && m.ficha.dados.envio; return e && e.c === Nuvem.campanhaMestre ? e : null; };
    const pendente = m => { const e = envioDe(m), r = (masterProfile().fichas || {})[m.user_id]; return !!e && !(r && r.em === e.em); };
    const naMesa = m => sessionState.master.chars.some(x => x.membro === m.user_id);
    const pendentes = () => Nuvem.membros.filter(pendente);
    let devolvendo = null, avisados = new Set();
    function info(m) {
        try {
            const v = sheetView(m.ficha.dados), o = v.out, lim = masterProfile().points + evoList(v.st).reduce((a, x) => a + (+x.pts || 0), 0);
            return [raceName(v), `ST ${o.final.ST} DX ${o.final.DX} IQ ${o.final.IQ} HT ${o.final.HT}`].filter(Boolean).map(esc).join(' · ') + ` · <span class="${o.points.spent > lim ? 'en-acima' : ''}">${esc(fmtPts(o.points.spent))} de ${esc(fmtPts(lim))} pontos</span>`;
        }
        catch (e) {
            return '';
        }
    }
    const bm = (a, u, txt, cls) => `<button type="button" class="btn ${cls}" data-en="${a}" data-u="${esc(u)}">${txt}</button>`;
    function linha(m, on, haQuanto) {
        const nm = m.ficha ? (m.ficha.nome || 'Personagem ainda sem nome') : 'Ficha apagada', p = pendente(m), u = m.user_id, r = (masterProfile().fichas || {})[u], mesa = naMesa(m);
        const st = p ? `<b class="en-pend">${mesa ? 'mandou mudanças para aprovar' : 'esperando a sua aprovação'}</b>` : mesa ? '<span class="nv-on">na mesa</span>' : r && r.s === 'ok' ? 'aprovada' : r && r.s === 'volta' ? 'devolvida, ajustando' : 'montando a ficha';
        const btns = !m.ficha ? '' : (p ? bm('aprovar', u, '✓ Aprovar', 'primary') + bm('devolver', u, 'Devolver', 'ghost') : !mesa && envioDe(m) && r && r.s === 'ok' ? bm('levar', u, '🎲 Levar à mesa', '') : '')
            + `<button type="button" class="btn ghost" data-nv="ver" data-u="${esc(u)}">📖 Ver ficha</button>`;
        return `<div class="ars-row${p ? ' en-row' : ''}"><span class="ars-k pc">PJ</span><div><b>${esc(nm)}</b><small>${m.nome ? 'Jogador: ' + esc(m.nome) + ' · ' : ''}${st}${on.has(u) ? ' · <span class="nv-on">● online</span>' : ' · ' + esc(haQuanto(m.visto_em))}</small>${p ? `<small>${info(m)}</small>` : ''}</div>
      <span class="ars-btns">${btns}<button type="button" class="btn ghost" data-nv="tirar" data-u="${esc(u)}">Tirar</button></span>
      ${devolvendo === u && p ? `<form class="en-nota" data-enform="${esc(u)}"><input data-ennota maxlength="300" placeholder="O que ele precisa ajustar?" aria-label="Recado para o jogador"><button class="btn primary">Devolver ao jogador</button></form>` : ''}</div>`;
    }
    const membrosHtml = (L, on, haQuanto) => `<div class="ars-lib">${[...L].sort((a, b) => pendente(b) - pendente(a)).map(m => linha(m, on, haQuanto)).join('')}</div>`;
    async function responder(u, s, nota) {
        const m = Nuvem.membros.find(x => x.user_id === u), e = m && envioDe(m);
        if (!e)
            return;
        respostas()[u] = { em: e.em, s, nota: nota || '', nome: m.ficha.nome || '' };
        devolvendo = null;
        if (s === 'ok')
            Nuvem.levarAMesa(u);
        else {
            saveSession();
            toast('Ficha devolvida ao jogador.');
        }
        if (document.body.dataset.view === 'mesa')
            renderMesa();
        Nuvem.presenca(new Set());
        if (await Nuvem.enviarJa() && MV())
            MV().avisar('resposta');
    }
    // chegou ficha nova: avisa uma vez, em qualquer tela
    function chegaram() {
        const L = pendentes(), novas = L.filter(m => !avisados.has(m.user_id + envioDe(m).em));
        novas.forEach(m => avisados.add(m.user_id + envioDe(m).em));
        if (novas.length)
            toast(novas.length === 1 ? `${novas[0].ficha.nome || 'Um personagem'} chegou para você aprovar.` : `${novas.length} fichas chegaram para você aprovar.`);
    }
    function faixaMestre() {
        const L = pendentes();
        if (!L.length)
            return '';
        if (L.length > 1)
            return `<span><b>📜 ${L.length} fichas para aprovar:</b> ${L.map(m => esc(m.ficha.nome || 'sem nome')).join(', ')}</span><span class="npc-bar-btns"><button type="button" class="btn primary" data-nv="jogadores">Ver e aprovar</button></span>`;
        const m = L[0], u = m.user_id;
        return `<span><b>📜 ${esc(m.ficha.nome || 'Personagem')}</b>${m.nome ? ', de ' + esc(m.nome) + ',' : ''} ${naMesa(m) ? 'mandou mudanças para você aprovar.' : 'espera a sua aprovação.'}<br><small>${info(m)}</small></span>
      <span class="npc-bar-btns">${bm('aprovar', u, '✓ Aprovar', 'primary')}<button type="button" class="btn" data-nv="ver" data-u="${esc(u)}">📖 Ver ficha</button><button type="button" class="btn ghost" data-nv="jogadores">Devolver…</button></span>`;
    }
    function pintarMestre() {
        if (papel !== 'mestre' || document.body.dataset.tv === '1')
            return;
        const n = pendentes().length, b = $('enJogadores');
        if (b)
            b.innerHTML = Nuvem.membros.length ? `👥 Jogadores${n ? ` <i class="en-n">${n}</i>` : ''}` : '👥 Convidar jogadores';
        if (document.body.dataset.view === 'mesa')
            faixaMesa(faixaMestre());
    }
    /* ---------- Ganchos ---------- */
    const _rm = renderMesa;
    // @ts-expect-error A função original é trocada de propósito por uma versão ampliada.
    renderMesa = function () {
        _rm();
        if (document.body.dataset.tv === '1')
            return;
        if (papel === 'mestre') {
            const h2 = document.querySelector('#mesaView .mesa-head h2');
            if (h2)
                h2.insertAdjacentHTML('afterend', '<button type="button" class="btn primary en-jogadores" id="enJogadores" data-nv="jogadores"></button>');
            pintarMestre();
        }
        else
            pintarJogador();
    };
    let espera = null;
    const _ucs = updateCharacterSheet;
    // @ts-expect-error A função original é trocada de propósito por uma versão ampliada.
    updateCharacterSheet = function () { const r = _ucs.apply(this, arguments); clearTimeout(espera); espera = setTimeout(pintarJogador, 250); return r; };
    const _sv = setView;
    // @ts-expect-error A função original é trocada de propósito por uma versão ampliada.
    setView = function (v) { _sv(v); pintarJogador(); };
    Cloud.onUser(() => setTimeout(pintarJogador, 0));
    document.querySelectorAll('[data-papel-card]').forEach(c => c.addEventListener('click', () => setTimeout(pintarJogador, 0)));
    // voltar para a aba confere o que chegou enquanto ela estava parada (o celular corta a conexão ao vivo)
    document.addEventListener('visibilitychange', () => {
        if (document.visibilityState !== 'visible')
            return;
        if (papel === 'mestre' && Nuvem.campanhaMestre)
            Nuvem.carregarMembros();
        else if (cj())
            Nuvem.atualizarRegras().then(pintarJogador);
    });
    document.addEventListener('click', ev => {
        const b = ev.target.closest('[data-en]');
        if (!b)
            return;
        const a = b.dataset.en, u = b.dataset.u;
        if (a === 'enviar')
            enviar();
        else if (a === 'importar')
            importar();
        else if (a === 'ficha')
            setView('ficha');
        else if (a === 'mesa') {
            mesaState().mode = 'mapa';
            saveSession();
            setView('mesa');
        }
        else if (a === 'voltar')
            Cloud.openRow(cj().ficha).then(pintarJogador);
        else if (a === 'usar') {
            if (armed(b, 'Confirmar: trocar a ficha da mesa'))
                usarAberta();
        }
        else if (a === 'aprovar')
            responder(u, 'ok');
        else if (a === 'levar')
            Nuvem.levarAMesa(u);
        else if (a === 'devolver') {
            devolvendo = devolvendo === u ? null : u;
            Nuvem.presenca(new Set());
            const f = document.querySelector('dialog[open] [data-ennota]') || document.querySelector('[data-ennota]');
            if (f)
                f.focus();
        }
    });
    document.addEventListener('submit', ev => {
        const f = ev.target.closest('[data-enform]');
        if (!f)
            return;
        ev.preventDefault();
        const n = f.querySelector('[data-ennota]').value.trim();
        document.activeElement.blur();
        responder(f.dataset.enform, 'volta', n);
    });
    pintarJogador();
    return { enviar, estado, respondeu, membrosHtml, chegaram, pintarMestre, pintarJogador };
})();
