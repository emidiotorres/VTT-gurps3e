"use strict";
/* Mesa ao vivo: o tabuleiro aparece igual para o Mestre e para os jogadores, pelo Realtime do Supabase.
   O navegador do Mestre manda na mesa: os jogadores mandam pedidos (mover o próprio token, PV, PF e condições
   do próprio personagem), o Mestre confere, aplica e repassa o estado a todos. Se o Mestre sair, a mesa fica parada.
   Inimigos e NPCs chegam aos jogadores só com o PV em palavras. Tokens escondidos pelo Mestre não são enviados.
   ?tv=1 abre a "tela da TV": só o mapa, sem botões, para mesas presenciais. No mesmo navegador do Mestre ela recebe o mapa
   direto da aba dele (BroadcastChannel), sem conta e sem internet; em outro aparelho, pela nuvem. A TV só mostra: não grava nada. */
const MesaViva = (function () {
    if (typeof Nuvem === 'undefined' || !Nuvem)
        return null;
    const TV = new URLSearchParams(location.search).get('tv') === '1';
    let canal = null, alvoAtual = null, conectado = false, erro = null, presentes = {};
    let ultimo = null, fundoEnviado = undefined, fotosEnviadas = null, bancoTimer = null, envioTimer = null, bancoAt = 0;
    let rvVisto = null, rvTimer = null, rvAt = 0;
    const HO = () => typeof Handouts !== 'undefined' ? Handouts : null; // vem depois (handouts.ts)
    const BI = () => typeof Biblioteca !== 'undefined' ? Biblioteca : null; // idem (biblioteca.ts)
    const EN = () => typeof Entregas !== 'undefined' ? Entregas : null; // idem (entregas.ts)
    const SO = () => typeof Sons !== 'undefined' ? Sons : null; // idem (sons.ts)
    const EF = () => typeof Efeitos !== 'undefined' ? Efeitos : null;
    let snap = null, fundo = null, fundoId = null, fotos = {}, rolagens = [], escondido = false, sel = null, zoom = 1;
    const user = () => Cloud.user;
    /* ---------- Tela da TV no mesmo navegador ---------- */
    const perto = typeof BroadcastChannel !== 'undefined' ? new BroadcastChannel('gurps3e.tv:' + location.pathname) : null;
    let pertoAt = 0, tvAt = 0, pertoFundo = undefined, pertoFotos = null, pertoUltimo = null, pertoTimer = null; // pertoAt: na TV, última resposta do Mestre; tvAt: no Mestre, último sinal da TV
    const VALE = 75000; // abas escondidas podem ter o relógio atrasado em até um minuto
    const mestrePerto = () => TV && Date.now() - pertoAt < VALE, tvPerto = () => !TV && papel === 'mestre' && Date.now() - tvAt < VALE;
    function mandarPerto(m) { try {
        perto.postMessage(m);
    }
    catch (e) { } }
    function enviarPerto(forcar) {
        if (!perto || !tvPerto())
            return;
        const { estado, fotos: fts } = montarEstado(), j = JSON.stringify(estado), fj = JSON.stringify(fts), m = { t: 'estado', estado };
        if (forcar || estado.mapa.fundo !== pertoFundo) {
            m.bg = TT.st().bg || null;
            pertoFundo = estado.mapa.fundo;
        }
        if (forcar || fj !== pertoFotos) {
            m.fotos = fts;
            pertoFotos = fj;
        }
        if (!forcar && j === pertoUltimo && !('bg' in m) && !m.fotos)
            return;
        pertoUltimo = j;
        estado.t = Date.now();
        mandarPerto(m);
    }
    if (perto)
        perto.onmessage = ({ data: m }) => {
            if (!m)
                return;
            if (TV) {
                if (m.t === 'ola') {
                    mandarPerto({ t: 'oi' });
                    return;
                } // o Mestre abriu ou recarregou a página
                if (!['estado', 'aqui', 'som'].includes(m.t))
                    return;
                pertoAt = Date.now();
                if (m.t === 'som') {
                    if (SO())
                        SO().efeitoDaMesa(m.p);
                    return;
                }
                if (m.t !== 'estado')
                    return;
                if ('bg' in m) {
                    fundo = m.bg;
                    fundoId = m.estado.mapa.fundo;
                }
                if (m.fotos)
                    fotos = m.fotos;
                snap = null;
                receberEstado(m.estado);
            }
            else if (papel === 'mestre') {
                const antes = tvPerto();
                if (m.t === 'tchau') {
                    tvAt = 0;
                }
                else if (m.t === 'oi' || m.t === 'viva') {
                    tvAt = Date.now();
                    if (m.t === 'oi' || !antes)
                        enviarPerto(true);
                    else
                        mandarPerto({ t: 'aqui' });
                }
                else
                    return;
                if (antes !== tvPerto()) {
                    pintar();
                    if (SO())
                        SO().atualizar();
                }
            }
        };
    const nomeMeu = () => alvoAtual && alvoAtual.como === 'mestre' ? (masterProfile().gm || 'Mestre') : alvoAtual && alvoAtual.como === 'tv' ? 'Tela da TV' : sheetName(characterState);
    /* ---------- PV em palavras (decisão do Daniel, limites do GURPS 3e) ---------- */
    function palavraPV(pv, max, ht, fora, conds) {
        if ((conds || []).includes('Inconsciente') || fora)
            return 'Caído';
        if (pv <= -5 * (ht || max))
            return 'Morto';
        if (pv <= -max)
            return 'Morrendo';
        if (pv <= 0)
            return 'Quase caindo';
        if (pv <= max / 3)
            return 'Muito ferido';
        if (pv < max)
            return 'Ferido';
        return 'Ileso';
    }
    const COR_PALAVRA = { 'Ileso': 'ok', 'Ferido': 'mid', 'Muito ferido': 'low', 'Quase caindo': 'zero', 'Morrendo': 'zero', 'Caído': 'zero', 'Morto': 'zero' };
    /* ---------- Quem conecta e como ---------- */
    function alvo() {
        if (!user())
            return null;
        const m = Nuvem.campanhaMestre, j = Nuvem.campanhaJogador;
        if (TV)
            return m ? { id: m, como: 'tv' } : j ? { id: j.id, como: 'tv' } : null;
        if (papel === 'mestre' && m)
            return { id: m, como: 'mestre' };
        if (papel === 'jogador' && j && !(typeof Treino !== 'undefined' && Treino.sozinho))
            return { id: j.id, como: 'jogador' };
        return null;
    }
    async function desligar() {
        const c = canal;
        canal = null;
        conectado = false;
        presentes = {};
        if (!mestrePerto()) {
            snap = null;
            fundo = null;
            fundoId = null;
        }
        ultimo = null;
        fundoEnviado = undefined;
        fotosEnviadas = null;
        if (SO())
            SO().atualizar();
        if (c) {
            try {
                const sb = await Cloud.client();
                await sb.removeChannel(c);
            }
            catch (e) { }
        }
    }
    let geracao = 0, tentativas = 0;
    async function religar() {
        const a = alvo();
        if ((a ? a.id + a.como : '') === (alvoAtual ? alvoAtual.id + alvoAtual.como : ''))
            return; // já está assim (ou indo)
        const g = ++geracao;
        alvoAtual = a;
        erro = null;
        await desligar();
        if (g !== geracao)
            return;
        pintar();
        if (!a)
            return;
        try {
            const sb = await Cloud.client();
            try {
                if (sb.realtime && sb.realtime.setAuth)
                    await sb.realtime.setAuth();
            }
            catch (e) { }
            if (g !== geracao)
                return;
            const ch = sb.channel('mesa:' + a.id, { config: { private: true, broadcast: { self: false }, presence: { key: user().id + (a.como === 'tv' ? ':tv' : '') } } });
            canal = ch;
            ch.on('broadcast', { event: 'estado' }, ({ payload }) => { if (a.como !== 'mestre' && !mestrePerto())
                receberEstado(payload); })
                .on('broadcast', { event: 'fundo' }, () => { if (a.como !== 'mestre' && !mestrePerto())
                buscarFundo(); })
                .on('broadcast', { event: 'pedido' }, ({ payload }) => { if (a.como === 'mestre')
                aplicarPedido(payload); })
                .on('broadcast', { event: 'oi' }, () => { if (a.como === 'mestre')
                enviarEstado(true); })
                .on('broadcast', { event: 'ficha' }, () => { if (a.como === 'mestre')
                Nuvem.carregarMembros(); }) // um jogador enviou a ficha
                .on('broadcast', { event: 'resposta' }, () => { if (a.como === 'jogador')
                Nuvem.atualizarRegras(); }) // o Mestre aprovou ou devolveu
                .on('broadcast', { event: 'handout' }, ({ payload }) => { if (HO())
                HO().chegou(payload, a.como); }) // o Mestre mostrou ou recolheu um handout
                .on('broadcast', { event: 'bib' }, ({ payload }) => { if (BI())
                BI().chegou(payload, a.como); }) // o Mestre revelou ou escondeu uma entrada da Biblioteca
                .on('broadcast', { event: 'mundo' }, ({ payload }) => { if (EN())
                EN().chegou(payload, a.como); }) // mapa do mundo, calendário, mural ou livro mostrado ou escondido
                .on('broadcast', { event: 'mural' }, ({ payload }) => { if (EN())
                EN().doGrupo(payload, a.como); }) // alguém mexeu num mural aberto ao grupo
                .on('broadcast', { event: 'som' }, ({ payload }) => { if (SO() && a.como !== 'mestre' && !mestrePerto())
                SO().efeitoDaMesa(payload); }) // efeito de uma vez só; o ambiente vai no estado
                .on('broadcast', { event: 'rolagem' }, ({ payload }) => novaRolagem(payload, false))
                .on('presence', { event: 'sync' }, () => { presentes = ch.presenceState(); pintar(); if (SO())
                SO().atualizar(); if (a.como === 'mestre')
                Nuvem.presenca(online()); })
                .subscribe(async (status) => {
                if (canal !== ch)
                    return;
                if (status === 'SUBSCRIBED') {
                    conectado = true;
                    erro = null;
                    tentativas = 0;
                    try {
                        await ch.track({ uid: user().id, nome: nomeMeu(), papel: a.como, t: Date.now() });
                    }
                    catch (e) { }
                    if (a.como === 'mestre') {
                        enviarEstado(true);
                        gravarBanco(true);
                    }
                    else {
                        if (!mestrePerto())
                            await carregarDoBanco();
                        ch.send({ type: 'broadcast', event: 'oi', payload: {} });
                        if (HO())
                            HO().carregar();
                        if (BI())
                            BI().carregar();
                    }
                }
                else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT' || status === 'CLOSED') {
                    conectado = false;
                    erro = status === 'CLOSED' ? null : 'Não consegui entrar na mesa ao vivo. Confira a internet; se continuar, peça ao Mestre para conferir o convite.';
                    if (erro && tentativas < 3) {
                        tentativas++;
                        setTimeout(() => { if (canal === ch) {
                            alvoAtual = null;
                            religar();
                        } }, 4000 * tentativas);
                    }
                }
                pintar();
            });
        }
        catch (e) {
            erro = 'Sem conexão com a nuvem agora.';
            pintar();
        }
    }
    function online() {
        const s = new Set();
        Object.values(presentes).forEach(L => (L || []).forEach(p => { if (p.papel !== 'tv')
            s.add(p.uid); }));
        return s;
    }
    const pessoas = () => { const out = []; Object.values(presentes).forEach(L => (L || []).forEach(p => out.push(p))); return out; };
    const mestreOn = () => mestrePerto() || pessoas().some(p => p.papel === 'mestre');
    /* ================= Mestre: monta e envia o estado ================= */
    let bgVisto = null, bgId = null;
    function idDoFundo(bg) {
        if (!bg)
            return null;
        if (bg === bgVisto)
            return bgId;
        let h = bg.length;
        for (let i = 0; i < bg.length; i += 499)
            h = (h * 31 + bg.charCodeAt(i)) | 0;
        bgVisto = bg;
        bgId = 'f' + (h >>> 0).toString(36);
        return bgId;
    }
    /* personagem fora do mapa (campo limpo): o jogador continua vendo e mudando o próprio PV, PF e condições */
    function guardado(c) {
        try {
            const x = cbFromSheet(c.sheet, 'm', c.id, c.track);
            return { key: x.key, dono: c.membro, pv: x.track.pv ?? x.pvMax, pvMax: x.pvMax, pf: x.track.pf ?? x.pfMax, pfMax: x.pfMax, conds: (x.track.entries || []).map(e => e.text) };
        }
        catch (e) {
            return null;
        }
    }
    function montarEstado() {
        const G = TT.st(), M = mesaState(), list = TT.list().filter(x => x.scope !== 'p');
        TT.place(G, list);
        const chars = sessionState.master.chars, out = [], fts = {};
        list.forEach(x => {
            const p = G.tokens[x.key];
            if (!p || p.oculto)
                return;
            const c = x.scope === 'm' ? chars.find(y => y.id === x.id) : null, npc = x.kind === 'npc' || !!(c && c.npc);
            if (npc && EF() && EF().escondidoNaNevoa(G, p, TT.hexOf(x, G)))
                return; // inimigo na névoa: os jogadores não sabem que está lá
            const pv = x.track.pv ?? x.pvMax, conds = (x.track.entries || []).map(e => e.text);
            const t = { key: x.key, nome: x.name, ini: initials(x.name), npc, hx: TT.hexOf(x, G), c: p.c, r: p.r, dono: (c && c.membro) || null, fora: !!x.track.out, desl: x.move,
                palavra: palavraPV(pv, x.pvMax, x.ht, x.track.out, conds), conds };
            if (!npc) {
                Object.assign(t, { pv, pvMax: x.pvMax, pf: x.track.pf ?? x.pfMax, pfMax: x.pfMax, conds });
                if (x.foto)
                    fts[x.key] = x.foto;
            }
            out.push(t);
        });
        const vis = new Set(out.map(t => t.key));
        return { estado: Object.assign({ campanha: masterProfile().name || '', mapa: { cols: G.cols, rows: G.rows, size: G.size, grid: G.grid, fundo: idDoFundo(G.bg) },
                vez: vis.has(M.turn) ? M.turn : null, ordem: initOrder().filter(o => vis.has(o.c.id)).map(o => ({ key: o.c.id, nome: o.name })), tokens: out,
                guardados: chars.filter(c => c.reserva && c.membro).map(guardado).filter(Boolean),
                rv: Nuvem.versaoRegras ? Nuvem.versaoRegras() : null }, EF() ? EF().estado(G) : {}, SO() ? SO().paraMesa() : {}), fotos: fts };
    }
    function enviarEstado(forcar) {
        if (!canal || !conectado || !alvoAtual || alvoAtual.como !== 'mestre')
            return;
        const { estado, fotos: fts } = montarEstado(), j = JSON.stringify(estado);
        const mudouFundo = estado.mapa.fundo !== fundoEnviado, fj = JSON.stringify(fts), mudouFotos = fj !== fotosEnviadas;
        if (!forcar && j === ultimo && !mudouFundo && !mudouFotos)
            return;
        ultimo = j;
        estado.t = Date.now();
        canal.send({ type: 'broadcast', event: 'estado', payload: estado });
        if (mudouFundo || mudouFotos) {
            fundoEnviado = estado.mapa.fundo;
            fotosEnviadas = fj;
            gravarBanco(true, true, estado, fts);
        }
        else
            gravarBanco(false);
    }
    /* guarda o estado na tabela mesas (no máximo a cada 2 s), para quem entra no meio ou recarrega */
    async function gravarBanco(agora, comFundo, estado, fts) {
        clearTimeout(bancoTimer);
        if (!agora && Date.now() - bancoAt < 2000) {
            bancoTimer = setTimeout(() => gravarBanco(true), 2000);
            return;
        }
        if (!alvoAtual || alvoAtual.como !== 'mestre')
            return;
        bancoAt = Date.now();
        const id = alvoAtual.id, e = estado || Object.assign(montarEstado().estado, { t: Date.now() });
        const row = { campanha_id: id, estado: e, atualizado_em: new Date().toISOString() };
        if (comFundo) {
            row.fundo = TT.st().bg || null;
            row.fotos = fts || montarEstado().fotos;
        }
        try {
            const sb = await Cloud.client(), { error } = await sb.from('mesas').upsert(row, { onConflict: 'campanha_id' });
            if (!error && comFundo && canal)
                canal.send({ type: 'broadcast', event: 'fundo', payload: { id: e.mapa.fundo } });
        }
        catch (err) { }
    }
    /* pedidos dos jogadores: só valem para o token do próprio jogador */
    function aplicarPedido(p) {
        if (!p || !p.uid || !p.key)
            return;
        const G = TT.st(), fora = sessionState.master.chars.find(y => y.reserva && y.membro === p.uid);
        const x = TT.list().find(y => y.key === p.key) || (fora && p.t !== 'mover' ? [cbFromSheet(fora.sheet, 'm', fora.id, fora.track)].find(y => y.key === p.key) : null);
        if (!x || x.scope !== 'm')
            return;
        const c = sessionState.master.chars.find(y => y.id === x.id);
        if (!c || c.membro !== p.uid)
            return;
        if (p.t === 'mover') {
            const n = TT.hexOf(x, G), to = TT.fit({ c: Math.round(+p.c) || 0, r: Math.round(+p.r) || 0 }, n, G);
            const used = TT.occ(G, TT.list(), x.key);
            if (TT.foot(to, n).some(h => used.has(h.c + ',' + h.r))) {
                enviarEstado(true);
                return;
            }
            G.tokens[x.key] = Object.assign(G.tokens[x.key] || {}, to);
        }
        else if (p.t === 'ficha') {
            const t = c.track, lim = (v, max) => Math.max(-10 * max, Math.min(max, Math.round(+v)));
            if (Number.isFinite(+p.pv))
                t.pv = lim(p.pv, x.pvMax);
            if (Number.isFinite(+p.pf) && x.pfMax)
                t.pf = lim(p.pf, x.pfMax);
            if (Array.isArray(p.conds)) {
                const velhas = t.entries || [];
                t.entries = p.conds.slice(0, 20).map(k => {
                    const txt = String(k.text || '').slice(0, 60);
                    const v = velhas.find(e => e.text === txt);
                    return v || { id: uid(), kind: k.pol === 'pos' ? 'efeito' : 'condicao', pol: k.pol === 'pos' ? 'pos' : 'neg', text: txt, note: '' };
                }).filter(e => e.text);
            }
            t.updated = Date.now();
        }
        else if (p.t === 'area') {
            if (!EF() || !EF().pedidoArea(p, G)) {
                enviarEstado(true);
                return;
            }
        }
        else
            return;
        const arrastando = document.querySelector('#ttMap .token.dragging');
        if (document.body.dataset.view === 'mesa' && !arrastando) {
            if (mesaState().mode === 'mapa')
                ttRender();
            else
                mesaRefresh();
        }
        else
            saveSession();
    }
    /* ================= Jogador e TV: recebem o estado ================= */
    function receberEstado(e) {
        if (!e || !e.mapa)
            return;
        if (snap && e.t && snap.t && e.t < snap.t)
            return;
        snap = e;
        if (e.mapa.fundo !== fundoId && !mestrePerto())
            buscarFundo();
        // o Mestre mudou a campanha (regras ou recompensas): busca de novo, no máximo a cada 15 s
        if (e.rv && e.rv !== rvVisto && alvoAtual && alvoAtual.como === 'jogador') {
            rvVisto = e.rv;
            clearTimeout(rvTimer);
            rvTimer = setTimeout(() => Nuvem.atualizarRegras(), Date.now() - rvAt > 15000 ? 300 : 15000);
            rvAt = Date.now();
        }
        if (SO())
            SO().atualizar();
        sincronizarMeu();
        redesenhar();
    }
    async function carregarDoBanco() {
        try {
            const sb = await Cloud.client(), { data } = await sb.from('mesas').select('estado,fundo,fotos').eq('campanha_id', alvoAtual.id).maybeSingle();
            if (mestrePerto())
                return;
            if (!data) {
                redesenhar();
                return;
            }
            fundo = data.fundo;
            fotos = data.fotos || {};
            fundoId = data.estado && data.estado.mapa ? data.estado.mapa.fundo : null;
            if (!snap || (data.estado && data.estado.t >= (snap.t || 0)))
                snap = data.estado && data.estado.mapa ? data.estado : snap;
            if (SO())
                SO().atualizar();
            sincronizarMeu();
            redesenhar();
        }
        catch (e) { }
    }
    async function buscarFundo() {
        if (!alvoAtual)
            return;
        try {
            const sb = await Cloud.client(), { data } = await sb.from('mesas').select('estado,fundo,fotos').eq('campanha_id', alvoAtual.id).maybeSingle();
            if (!data || mestrePerto())
                return;
            fundo = data.fundo;
            fotos = data.fotos || {};
            fundoId = data.estado && data.estado.mapa ? data.estado.mapa.fundo : null;
            redesenhar();
        }
        catch (e) { }
    }
    const meu = () => snap && user() ? snap.tokens.concat(snap.guardados || []).find(t => t.dono === user().id) : null;
    /* o PV, PF e as condições que o Mestre tem são os que valem: a guia Jogador mostra os mesmos */
    function sincronizarMeu() {
        const m = meu();
        if (!m || !alvoAtual || alvoAtual.como !== 'jogador' || !playerSheet())
            return false;
        const t = playerTrack(), antes = JSON.stringify([t.pv, t.pf, (t.entries || []).map(e => e.text)]);
        t.pv = m.pv;
        t.pf = m.pf;
        const velhas = t.entries || [];
        t.entries = (m.conds || []).map(txt => velhas.find(e => e.text === txt) || { id: uid(), kind: 'condicao', pol: MESA_CONDS.some(c => c[0] === txt && c[1] === 'pos') ? 'pos' : 'neg', text: txt, note: '' });
        return antes !== JSON.stringify([t.pv, t.pf, t.entries.map(e => e.text)]);
    }
    function pedir(p) { if (canal && conectado)
        canal.send({ type: 'broadcast', event: 'pedido', payload: Object.assign({ uid: user().id }, p) }); }
    /* PV, PF e condições do meu personagem, como estão aqui, para o Mestre */
    function enviarMeu() { const m = meu(); if (!m || alvoAtual.como !== 'jogador')
        return; const t = playerTrack(); pedir({ t: 'ficha', key: m.key, pv: t.pv, pf: t.pf, conds: (t.entries || []).map(e => ({ text: e.text, pol: e.pol })) }); }
    // a guia Jogador continua igual: depois de cada mudança no PV, PF ou condições, o pedido vai para o Mestre
    document.addEventListener('click', ev => {
        if (!alvoAtual || alvoAtual.como !== 'jogador')
            return;
        const b = ev.target.closest('#mesaView [data-mact]');
        if (!b || b.dataset.scope !== 'p')
            return;
        if (!['res', 'resfull', 'cond', 'conddel', 'condadd'].includes(b.dataset.mact))
            return;
        const m = meu();
        if (!m)
            return;
        setTimeout(enviarMeu, 0);
    }, true); // captura: a Mesa redesenha no clique e o botão sai da página
    /* ---------- Tabuleiro ao vivo (jogador e TV) ---------- */
    function tabuleiroVivo() {
        if (TV && !snap && !alvoAtual)
            return `<div class="mv-tv-espera"><b>Esperando a mesa do Mestre…</b><p>Neste computador: deixe aberta a outra aba, com o papel de Mestre.</p><p>Em outro aparelho: entre na sua conta, abra a campanha da nuvem e toque em “Tela da TV”.</p></div>`;
        if (!snap)
            return `<div class="mesa"><div class="mcard m-empty" style="grid-column:1/-1"><b>${conectado ? 'Esperando o Mestre abrir a mesa' : 'Conectando à mesa ao vivo…'}</b>${conectado && !mestreOn() ? 'O Mestre não está conectado. A mesa aparece quando ele entrar.' : ''}</div></div>`;
        const s = snap, G = { cols: s.mapa.cols, rows: s.mapa.rows, size: s.mapa.size, grid: s.mapa.grid, tokens: {} };
        s.tokens.forEach(t => { G.tokens[t.key] = { c: t.c, r: t.r, hx: t.hx || 1 }; });
        const dim = TT.size(G), tk1 = Math.round(G.size * 1.45), m = meu(), uidMeu = user() ? user().id : null;
        if (TV) {
            const k = Math.min((innerWidth - 16) / dim.w, (innerHeight - 70) / dim.h);
            zoom = Math.max(.3, Math.min(3, Math.floor(k * 20) / 20));
        }
        if (sel && !G.tokens[sel])
            sel = null;
        const selT = s.tokens.find(t => t.key === (sel || (m && m.key)));
        const tokens = [...s.tokens].sort((a, b) => b.hx - a.hx).map(t => {
            const n = t.hx || 1, { x: cx, y: cy } = TT.center2(t, n, G.size), tk = n > 1 ? Math.round(G.size * 1.3 * Math.sqrt(n)) : tk1;
            const foto = fotos[t.key], cor = t.npc ? COR_PALAVRA[t.palavra] : null;
            const pct = !t.npc && t.pvMax > 0 ? Math.max(0, Math.min(100, t.pv / t.pvMax * 100)) : 0;
            return `<div class="token ${t.npc ? 'npc' : ''} ${t.dono && t.dono === uidMeu ? 'meu' : ''} ${selT && selT.key === t.key ? 'sel' : ''} ${s.vez === t.key ? 'turn' : ''} ${t.fora ? 'out' : ''}" data-mvtk="${esc(t.key)}"
        style="left:${cx.toFixed(1)}px;top:${cy.toFixed(1)}px;width:${tk}px;height:${tk}px;margin:${-tk / 2}px 0 0 ${-tk / 2}px" title="${esc(t.nome)} · ${esc(t.npc ? t.palavra : `PV ${t.pv}/${t.pvMax}`)}">
        ${foto ? `<img src="${esc(foto)}" alt="">` : `<span>${esc(t.ini)}</span>`}<em>${esc(t.nome)}</em>${EF() ? EF().icones(t.conds) : ''}
        ${t.npc ? `<b class="mv-pal ${cor}">${esc(t.palavra)}</b>` : `<div class="tbar"><i style="width:${pct}%;${pct <= 34 ? 'background:#e53935' : pct <= 67 ? 'background:#f2b233' : ''}"></i></div>`}</div>`;
        }).join('');
        const foots = s.tokens.filter(t => t.hx > 1).map(t => `<path d="${TT.foot(t, t.hx).map(h => TT.hexD(h, G.size)).join('')}" class="tt-foot ${t.npc ? 'npc' : ''}"/>`).join('');
        const vez = s.ordem.find(o => o.key === s.vez);
        const ef = EF() && !TV ? EF().barraJogador(s, uidMeu) : { sw: '', opts: '' };
        const mapa = `<div class="map-wrap" id="mvWrap"><div class="map ${EF() && ['area', 'regua'].includes(EF().jogFerr) ? 'ef-pintando' : ''}" id="mvMap" style="width:${dim.w}px;height:${dim.h}px;transform:scale(${zoom})">
        ${fundo && fundoId === s.mapa.fundo ? `<img class="tt-bg" src="${esc(fundo)}" alt="" style="width:${dim.w}px;height:${dim.h}px">` : ''}
        <svg width="${dim.w}" height="${dim.h}" aria-hidden="true"><path d="${TT.gridPath(G)}" fill="${s.mapa.fundo ? 'none' : 'rgba(80,110,70,.18)'}" stroke="rgba(255,255,255,${G.grid})" stroke-width="1"/>${foots}${EF() ? EF().svgJogador(s, G) : ''}
          <path id="mvHi" fill="rgba(255,215,0,.28)" stroke="#ffd700" stroke-width="2"/></svg>${tokens}<div class="drag-tip" id="mvTip" hidden></div></div></div>`;
        if (TV)
            return `<div class="mv-tv-wrap">${mapa}<div class="mv-tv-vez">${vez ? `Vez de <b>${esc(vez.nome)}</b>` : esc(s.campanha || '')}</div></div>`;
        const ordem = `<div class="mcard"><h3>Ordem de ação</h3><ol class="order">${s.ordem.map(o => `<li class="${s.vez === o.key ? 'turn' : ''} ${(s.tokens.find(t => t.key === o.key) || {}).npc ? 'npc' : ''}"><span>${esc(o.nome)}</span></li>`).join('') || '<li class="empty">Ninguém em combate.</li>'}</ol></div>`;
        const card = selT ? (() => {
            const others = s.tokens.filter(t => t.key !== selT.key).map(t => ({ t, d: TT.gap(selT, selT.hx || 1, t, t.hx || 1) })).sort((a, b) => a.d - b.d);
            return `<div class="mcard tt-sel"><h3>${esc(selT.nome)} <small>${selT.npc ? 'inimigo' : selT.dono === uidMeu ? 'seu personagem' : 'personagem'} · Desl. ${selT.desl}</small></h3>
        ${selT.npc ? `<p class="mv-estado"><b class="mv-pal ${COR_PALAVRA[selT.palavra]}">${esc(selT.palavra)}</b></p>` : `<p class="mv-estado">PV <b>${selT.pv}</b> / ${selT.pvMax}${selT.pfMax ? ` · PF <b>${selT.pf}</b> / ${selT.pfMax}` : ''}${(selT.conds || []).length ? ' · ' + esc(selT.conds.join(', ')) : ''}</p>`}
        ${selT.dono === uidMeu ? '<p class="hint">Arraste o seu token para mover. O PV, a PF e as condições mudam na guia Personagem.</p>' : ''}
        ${others.length ? `<h4>Distâncias</h4><ul class="tt-dist">${others.map(({ t, d }) => `<li><span>${esc(t.nome)}</span><b>${d} hex</b><small>${d <= 1 ? 'corpo a corpo' : 'dist. ' + TT.fmtMod(TT.rangeMod(d))}</small></li>`).join('')}</ul>` : ''}</div>`;
        })() : '<div class="mcard tt-sel m-empty"><b>Clique num token</b>para ver o estado e as distâncias.</div>';
        return `<div class="mesa tt mv-board"><div class="tt-main">
        <div class="tt-bar">${m ? ef.sw : ''}<span class="mv-vez">${vez ? `Vez de <b>${esc(vez.nome)}</b>` : 'Fora de combate'}</span>
          <span class="tt-zoom"><button type="button" class="btn ghost" data-mv="zoom" data-v="-1" aria-label="Diminuir zoom">−</button><b>${Math.round(zoom * 100)}%</b><button type="button" class="btn ghost" data-mv="zoom" data-v="1" aria-label="Aumentar zoom">+</button></span></div>
        ${m ? ef.opts : ''}${mapa}
        <p class="hint tt-hint">Mesa ao vivo de ${esc(s.campanha || 'campanha')}. ${m && !G.tokens[m.key] ? 'O Mestre limpou o campo: o seu personagem está guardado, com o PV e as condições.' : m ? 'Arraste o seu token para mover; o Mestre vê na hora.' : 'O seu personagem aparece aqui quando o Mestre aprovar a sua ficha.'} Os inimigos mostram o estado em palavras.</p></div>
      <div class="dice-col">${card}${ordem}<div class="mcard dice-panel"><h3>Dados <small>todos veem as suas rolagens</small></h3><div id="mesaDice"></div></div>${rolagensHtml()}</div></div>`;
    }
    // arrastar o próprio token
    (function () {
        let d = null;
        const local = (ev, map) => { const R = map.getBoundingClientRect(); return { x: (ev.clientX - R.left) / zoom, y: (ev.clientY - R.top) / zoom }; };
        document.addEventListener('pointerdown', ev => {
            const map = ev.target.closest && ev.target.closest('#mvMap');
            if (!map || ev.button > 0 || TV)
                return;
            const el = ev.target.closest('[data-mvtk]');
            if (!el)
                return;
            const t = snap && snap.tokens.find(x => x.key === el.dataset.mvtk);
            if (!t)
                return;
            const mine = t.dono && user() && t.dono === user().id;
            d = { t, el, mine, sx: ev.clientX, sy: ev.clientY, moved: false, to: { c: t.c, r: t.r }, at0: local(ev, map), l0: parseFloat(el.style.left), t0: parseFloat(el.style.top) };
            if (mine) {
                el.classList.add('dragging');
                map.setPointerCapture && map.setPointerCapture(ev.pointerId);
                ev.preventDefault();
            }
        });
        document.addEventListener('pointermove', ev => {
            if (!d || !d.mine)
                return;
            const map = $('mvMap');
            if (!map) {
                d = null;
                return;
            }
            const at = local(ev, map), s = snap.mapa, G = { cols: s.cols, rows: s.rows, size: s.size };
            if (Math.abs(ev.clientX - d.sx) + Math.abs(ev.clientY - d.sy) > 4)
                d.moved = true;
            d.el.style.left = (d.l0 + at.x - d.at0.x) + 'px';
            d.el.style.top = (d.t0 + at.y - d.at0.y) + 'px';
            const a0 = TT.center(d.t.c, d.t.r, s.size);
            d.to = TT.fit(TT.pick(a0.x + at.x - d.at0.x, a0.y + at.y - d.at0.y, s.size), d.t.hx || 1, G);
            const dist = TT.dist(d.t, d.to), hi = $('mvHi'), tip = $('mvTip'), b = TT.center(d.to.c, d.to.r, s.size), bad = dist > d.t.desl;
            if (hi) {
                hi.setAttribute('d', TT.foot(d.to, d.t.hx || 1).map(h => TT.hexD(h, s.size)).join(''));
                hi.setAttribute('stroke', bad ? '#ff5a4e' : '#ffd700');
            }
            if (tip) {
                tip.hidden = false;
                tip.textContent = dist ? `${dist} hex · Desl. ${d.t.desl}${bad ? ' (passou!)' : ''}` : 'sem mover';
                tip.style.left = b.x + 'px';
                tip.style.top = (b.y + s.size * .95) + 'px';
            }
        });
        const fim = () => {
            if (!d)
                return;
            const x = d;
            d = null;
            if (!x.moved) {
                sel = sel === x.t.key ? null : x.t.key;
                redesenhar();
                return;
            }
            if (x.to.c !== x.t.c || x.to.r !== x.t.r) {
                pedir({ t: 'mover', key: x.t.key, c: x.to.c, r: x.to.r });
                x.t.c = x.to.c;
                x.t.r = x.to.r;
            }
            redesenhar();
        };
        document.addEventListener('pointerup', fim);
        document.addEventListener('pointercancel', () => { if (d) {
            d = null;
            redesenhar();
        } }); // interrompido: o token volta
    })();
    /* ---------- Rolagens: as dos jogadores aparecem para todos; o Mestre pode rolar escondido ---------- */
    function novaRolagem(r, minha) {
        if (!r || r.r === undefined)
            return;
        rolagens.unshift({ nome: String(r.nome || '').slice(0, 60), what: String(r.what || '').slice(0, 160), r: r.r, v: String(r.v || '').slice(0, 40), cls: /^[a-z-]*$/.test(r.cls || '') ? r.cls : '', t: r.t || Date.now(), minha: !!minha, esc: !!r.esc });
        rolagens = rolagens.slice(0, 30);
        const el = $('mvRolagens');
        if (el)
            el.outerHTML = rolagensHtml();
        const b = $('mvUltima');
        if (b)
            b.innerHTML = ultimaHtml();
        if (!minha && document.body.dataset.view !== 'mesa')
            toast(`${r.nome}: ${r.what} = ${r.r}${r.v ? ' · ' + r.v : ''}`);
    }
    const linhaRol = h => `<li><b>${esc(String(h.r))}</b><span>${h.minha ? '' : `<i>${esc(h.nome)}</i> · `}${esc(h.what)}${h.esc ? ' 🔒' : ''}</span>${h.v ? `<em class="${esc(h.cls)}">${esc(h.v)}</em>` : ''}<time>${new Date(h.t).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}</time></li>`;
    const rolagensHtml = () => `<div class="mcard" id="mvRolagens"><h3>Rolagens da mesa</h3>${rolagens.length ? `<ul class="history">${rolagens.slice(0, 12).map(linhaRol).join('')}</ul>` : '<p class="hint">Nenhuma rolagem ainda.</p>'}</div>`;
    const ultimaHtml = () => { const h = rolagens.find(x => !x.minha); return h ? `Última: <b>${esc(h.nome)}</b> · ${esc(h.what)} = <b>${esc(String(h.r))}</b>${h.v ? ' · ' + esc(h.v) : ''}` : ''; };
    const _rev = DiceTray.reveal.bind(DiceTray);
    DiceTray.reveal = function (html, entry) {
        _rev(html, entry);
        if (!alvoAtual || alvoAtual.como === 'tv' || !entry)
            return;
        const segredo = alvoAtual.como === 'mestre' && escondido, nome = nomeMeu();
        const r = { nome, what: entry.what, r: entry.r, v: entry.v, cls: entry.cls, t: entry.t || Date.now(), esc: segredo };
        setTimeout(() => novaRolagem(r, true), 1150);
        if (!segredo && canal && conectado)
            setTimeout(() => canal.send({ type: 'broadcast', event: 'rolagem', payload: r }), 1150); // junto com o fim da animação
    };
    /* ---------- Barra "ao vivo" no topo da Mesa ---------- */
    function barraHtml() {
        const a = alvoAtual;
        if (TV || (!a && papel !== 'mestre'))
            return '';
        const btTV = '<button type="button" class="btn ghost sm" data-mv="tv" title="Abre uma aba só com o mapa, para pôr na TV">📺 Tela da TV</button>';
        const fim = papel === 'mestre' && (masterProfile().sessoes || []).some(s => s.status === 'andamento') ? '<button type="button" class="btn ghost sm" data-ctl="fechar">Encerrar sessão</button>' : '';
        if (!a)
            return `<div class="mv-barra" id="mvBarra"><span class="mv-st"><b>Mesa neste computador</b> · ${tvPerto() ? 'a tela da TV está aberta' : 'para jogar pela internet, use Convidar jogadores'}</span><span class="mv-acoes">${SO() ? SO().barra() : ''}${fim}${btTV}</span></div>`;
        const gente = pessoas().filter(p => p.papel !== 'tv' && !(user() && p.uid === user().id)), nomes = [...new Set(gente.map(p => p.nome))];
        const st = erro ? `<span class="mv-dot off"></span> ${esc(erro)}` : !conectado ? '<span class="mv-dot wait"></span> Conectando à mesa ao vivo…'
            : a.como === 'mestre' ? `<span class="mv-dot"></span> <b>Mesa ao vivo</b> · ${nomes.length ? 'na mesa: ' + esc(nomes.join(', ')) : 'nenhum jogador conectado ainda'}`
                : mestreOn() ? `<span class="mv-dot"></span> <b>Ao vivo</b> em ${esc((Nuvem.campanhaJogador || {}).nome || 'campanha')} · ${esc(nomes.join(', '))}`
                    : `<span class="mv-dot wait"></span> <b>O Mestre não está conectado.</b> A mesa volta quando ele entrar.`;
        return `<div class="mv-barra" id="mvBarra"><span class="mv-st">${st}</span><span class="mv-ult" id="mvUltima">${ultimaHtml()}</span>
      <span class="mv-acoes">${SO() ? SO().barra() : ''}${a.como === 'mestre' ? `<label class="mv-esc" title="As suas rolagens não aparecem para os jogadores"><input type="checkbox" data-mv="esc" ${escondido ? 'checked' : ''}> 🔒 Rolar escondido</label>` : ''}
        ${fim}${btTV}</span></div>`;
    }
    function pintar() {
        const b = $('mvBarra'), h = barraHtml();
        if (b) {
            if (h)
                b.outerHTML = h;
            else
                b.remove();
        }
        else if (h && document.body.dataset.view === 'mesa') {
            const head = document.querySelector('#mesaView .mesa-head');
            if (head)
                head.insertAdjacentHTML('afterend', h);
        }
        if (alvoAtual && alvoAtual.como !== 'mestre' && document.body.dataset.view === 'mesa' && mesaState().mode === 'mapa' && !snap)
            redesenhar();
        if (typeof BarraLateral !== 'undefined')
            BarraLateral.sincronizar();
    }
    function redesenhar() {
        if (document.body.dataset.view !== 'mesa')
            return;
        const M = mesaState();
        if (M.mode === 'mapa') {
            const w = $('mvWrap'), sx = w ? w.scrollLeft : 0, sy = w ? w.scrollTop : 0;
            renderMesa();
            const n = $('mvWrap');
            if (n) {
                n.scrollLeft = sx;
                n.scrollTop = sy;
            }
        }
        else if (M.mode === 'jogador' && alvoAtual && alvoAtual.como === 'jogador') {
            const f = document.activeElement;
            if (!(f && $('mesaView').contains(f) && /TEXTAREA|INPUT/.test(f.tagName)))
                renderMesa();
        }
    }
    /* ---------- Ganchos na Mesa ---------- */
    const _mm = mesaMap;
    // @ts-expect-error A função original é trocada de propósito por uma versão ampliada.
    mesaMap = function () {
        if (TV || (alvoAtual && alvoAtual.como !== 'mestre'))
            return tabuleiroVivo();
        const h = _mm();
        if (!alvoAtual)
            return h;
        // Mestre: esconder o token selecionado dos jogadores
        const G = TT.st(), p = G.sel && G.tokens[G.sel];
        if (!p)
            return h;
        return h.replace('<div class="tt-size"', `<button type="button" class="btn ghost sm mv-ocultar" data-mv="oculto">${p.oculto ? '👁 Mostrar aos jogadores' : '🙈 Esconder dos jogadores'}</button><div class="tt-size"`);
    };
    const _rm = renderMesa;
    // @ts-expect-error A função original é trocada de propósito por uma versão ampliada.
    renderMesa = function () {
        if (TV)
            mesaState().mode = 'mapa';
        religar();
        _rm();
        const head = document.querySelector('#mesaView .mesa-head'), h = barraHtml();
        if (head && h)
            head.insertAdjacentHTML('afterend', h);
        if (alvoAtual && alvoAtual.como === 'mestre') {
            const G = TT.st();
            document.querySelectorAll('#ttMap .token').forEach(el => { const p = G.tokens[el.dataset.tk]; if (p && p.oculto)
                el.classList.add('oculto'); });
        }
    };
    document.addEventListener('click', ev => {
        const b = ev.target.closest('[data-mv]');
        if (!b)
            return;
        const a = b.dataset.mv;
        if (a === 'zoom') {
            zoom = Math.max(.4, Math.min(2.5, Math.round((zoom + (+b.dataset.v) * .2) * 10) / 10));
            redesenhar();
        }
        else if (a === 'tv') {
            const w = window.open(location.pathname + '?tv=1', 'gurps3e-tv'); // sempre a mesma aba: clicar de novo volta a ela
            if (w) {
                try {
                    w.focus();
                }
                catch (e) { }
            }
            else
                toast('O navegador bloqueou a tela da TV. Permita as janelas (pop-ups) deste site e clique de novo.');
        }
        else if (a === 'cheia') {
            if (document.fullscreenElement)
                document.exitFullscreen();
            else
                document.documentElement.requestFullscreen().catch(() => toast('Aperte F11 para a tela cheia.'));
        }
        else if (a === 'oculto') {
            const G = TT.st(), p = G.sel && G.tokens[G.sel];
            if (!p)
                return;
            p.oculto = !p.oculto;
            ttRender();
            toast(p.oculto ? 'Escondido: os jogadores não veem este token.' : 'Os jogadores voltaram a ver este token.');
        }
    });
    document.addEventListener('change', ev => { if (ev.target.dataset && ev.target.dataset.mv === 'esc')
        escondido = ev.target.checked; });
    /* toda mudança da sessão do Mestre vira um envio (se algo que os jogadores veem mudou) */
    const _ss = saveSession;
    // @ts-expect-error A função original é trocada de propósito por uma versão ampliada.
    saveSession = function () { if (TV)
        return; _ss(); if (tvPerto()) {
        clearTimeout(pertoTimer);
        pertoTimer = setTimeout(() => enviarPerto(), 120);
    } if (alvoAtual && alvoAtual.como === 'mestre') {
        clearTimeout(envioTimer);
        envioTimer = setTimeout(() => enviarEstado(false), 120);
    } };
    Cloud.onUser(() => setTimeout(religar, 0));
    // trocar de papel no Início muda o jeito de conectar
    document.querySelectorAll('[data-papel-card]').forEach(c => c.addEventListener('click', () => setTimeout(religar, 0)));
    if (TV) {
        document.body.dataset.tv = '1';
        window.addEventListener('resize', () => { clearTimeout(envioTimer); envioTimer = setTimeout(redesenhar, 150); });
        setTimeout(() => { mesaState().mode = 'mapa'; document.body.dataset.view = 'mesa'; renderMesa(); }, 0);
        const cheia = document.createElement('button');
        cheia.type = 'button';
        cheia.id = 'tvCheia';
        cheia.className = 'btn';
        cheia.dataset.mv = 'cheia';
        cheia.textContent = 'Tela cheia';
        document.body.appendChild(cheia);
        document.addEventListener('fullscreenchange', () => { cheia.hidden = !!document.fullscreenElement; });
        mandarPerto({ t: 'oi' });
        setInterval(() => mandarPerto({ t: snap && mestrePerto() ? 'viva' : 'oi' }), 4000);
        addEventListener('pagehide', () => mandarPerto({ t: 'tchau' }));
        if (Cloud.hasSession())
            Cloud.client().catch(() => { });
    }
    else {
        mandarPerto({ t: 'ola' });
        setInterval(() => { if (tvAt && !tvPerto()) {
            tvAt = 0;
            pintar();
        } }, 15000);
    }
    if (Cloud.user)
        setTimeout(religar, 0);
    return { religar, mandar(evento, payload) { if (evento === 'som' && tvPerto())
            mandarPerto({ t: 'som', p: payload }); if (!canal || !conectado)
            return false; canal.send({ type: 'broadcast', event: evento, payload }); return true; }, avisar(evento) {
            if (!canal || !conectado)
                return;
            canal.send({ type: 'broadcast', event: evento, payload: { uid: user().id } });
            canal.track({ uid: user().id, nome: nomeMeu(), papel: alvoAtual.como, t: Date.now() });
        } /* o nome do personagem pode ter mudado */, online, mestreOn, enviar: () => { enviarPerto(); enviarEstado(false); }, tvPerto, temTV: () => tvPerto() || pessoas().some(p => p.papel === 'tv'), get como() { return alvoAtual ? alvoAtual.como : null; }, palavraPV, redesenhar, enviarMeu, get conectado() { return conectado; }, get snap() { return snap; }, get zoom() { return zoom; }, porZoom(z) { zoom = z; },
        pedirArea(p) { const m = meu(); if (m)
            pedir(Object.assign({ t: 'area', key: m.key }, p)); } };
})();
