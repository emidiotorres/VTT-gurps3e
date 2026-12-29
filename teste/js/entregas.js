"use strict";
/* Entregas do mundo: mapa do mundo, calendário, mural e livro mostrados aos jogadores.
   Usa a mesma tabela "entregas" dos handouts (supabase/handouts.sql), com um prefixo por tipo: "atl:", "cal:", "mur:" e "lvr:".
   Quem chama diz o que é público em "conteudo()"; aqui só se grava, atualiza, recolhe e abre. Quem não recebeu não consegue ler a linha. */
const Entregas = (function () {
    if (typeof Nuvem === 'undefined' || !Nuvem)
        return null;
    const TV = new URLSearchParams(location.search).get('tv') === '1', LIMITE = 1400000;
    const TIPOS = {}, HO = () => (typeof Handouts !== 'undefined' && Handouts) || null, MV = () => (typeof MesaViva !== 'undefined' && MesaViva) || null;
    const sb = () => Cloud.client();
    const erroDe = x => HO() && HO().semTabela(x) ? 'Falta rodar o arquivo supabase/handouts.sql no Supabase para mostrar aos jogadores.' : 'Não consegui agora: ' + ((x && x.message) || 'sem conexão');
    /* ---------- Janelas ---------- */
    function janela(id, rotulo) {
        const d = document.createElement('dialog');
        d.id = id;
        d.className = 'mu-dlg';
        d.setAttribute('aria-label', rotulo);
        document.body.appendChild(d);
        const aberta = () => !!d.open;
        return { d, aberta, abrir(html) { d.innerHTML = html; if (!aberta()) {
                if (d.showModal)
                    d.showModal();
                else
                    d.setAttribute('open', '');
            } d.scrollTop = 0; }, fechar() { if (aberta())
                d.close(); } };
    }
    const cab = (t, attr = 'data-en="fechar"') => `<div class="dlg-head"><h2 tabindex="-1" autofocus>${t}</h2><button type="button" class="x" ${attr} aria-label="Fechar">×</button></div>`;
    /* ================= Mestre ================= */
    const J = janela('entregaDialog', 'Mostrar aos jogadores');
    let alvo = null, depois = null;
    const revelada = (d) => d && d.rev && d.rev.c === Nuvem.campanhaMestre ? d.rev : null;
    function situacao(d) { const r = revelada(d); return r ? `<span class="nv-on">${r.para ? `mostrado a ${r.para.length} jogador${r.para.length === 1 ? '' : 'es'}` : 'mostrado a todos'}</span>` : 'só você vê'; }
    async function gravar(a, para) {
        const camp = Nuvem.campanhaMestre, em = Date.now(), conteudo = Object.assign({ nome: a.nome }, a.conteudo());
        if (JSON.stringify(conteudo).length > LIMITE)
            throw new Error('ficou grande demais para enviar. Use uma imagem menor.');
        const c = await sb(), r = await c.from('entregas').upsert({ campanha_id: camp, handout: a.pre + ':' + a.id, para, conteudo, atualizado_em: new Date(em).toISOString() }, { onConflict: 'campanha_id,handout' }).select('id').single();
        if (r.error)
            throw r.error;
        a.dono.rev = { c: camp, id: r.data.id, para, em };
        saveSession();
        return r.data.id;
    }
    async function mostrar(a, aoFim = null) {
        alvo = a;
        depois = aoFim;
        if (!Nuvem.campanhaMestre) {
            J.abrir(`${cab('Mostrar aos jogadores')}<div class="cl-body"><p>Para os jogadores verem, a campanha precisa estar na nuvem.</p><p class="hint">Entre na sua conta e salve a campanha em Campanha › Personagens e NPCs.</p></div>`);
            return;
        }
        J.abrir(`${cab('Mostrar aos jogadores')}<div class="cl-body"><p class="hint">Carregando os jogadores…</p></div>`);
        await Nuvem.carregarMembros();
        if (!J.aberta() || alvo !== a)
            return;
        const r = revelada(a.dono), todos = !r || !r.para, on = MV() ? MV().online() : new Set();
        J.abrir(`${cab('Mostrar aos jogadores')}<div class="cl-body"><p><b>${esc(a.nome)}</b></p>${a.aviso ? `<p class="hint">${a.aviso}</p>` : ''}
      <label class="ctl-ck"><input type="checkbox" id="enTodos" ${todos ? 'checked' : ''}> <span>Todos da campanha, também quem entrar depois</span></label>
      ${(Nuvem.membros || []).map(m => `<div class="ho-quem"><label class="ctl-ck"><input type="checkbox" data-enpara="${esc(m.user_id)}" ${todos || r.para.includes(m.user_id) ? 'checked' : ''} ${todos ? 'disabled' : ''}> <span><b>${esc((m.ficha && m.ficha.nome) || m.nome || 'Jogador')}</b><small>${m.nome ? esc(m.nome) : ''}${on.has(m.user_id) ? ' · <span class="nv-on">● online</span>' : ''}</small></span></label></div>`).join('') || '<p class="hint">Ninguém entrou na campanha ainda.</p>'}
      <label class="ctl-ck"><input type="checkbox" id="enAbrir" ${r ? '' : 'checked'}> <span>Abrir agora na tela deles</span></label>
      <div class="cl-row"><button type="button" class="btn primary" data-en="mandar">👁 ${r ? 'Atualizar para eles' : 'Mostrar'}</button>${r ? '<button type="button" class="btn ghost" data-en="recolher">Esconder de novo</button>' : ''}</div></div>`);
    }
    async function mandar(b) {
        const a = alvo;
        if (!a)
            return;
        const para = $('enTodos').checked ? null : [...J.d.querySelectorAll('[data-enpara]:checked')].map(x => x.dataset.enpara), ab = $('enAbrir').checked;
        if (para && !para.length) {
            toast('Escolha pelo menos um jogador.');
            return;
        }
        b.disabled = true;
        try {
            const id = await gravar(a, para), vivo = MV() && MV().mandar('mundo', { id, abrir: ab });
            J.fechar();
            if (depois)
                depois();
            toast(vivo ? 'Mostrado aos jogadores.' : 'Mostrado. Eles veem quando entrarem na mesa.');
        }
        catch (x) {
            b.disabled = false;
            toast(erroDe(x));
        }
    }
    async function recolher(a) {
        const r = revelada(a.dono);
        if (!r) {
            a.dono.rev = null;
            return true;
        }
        clearTimeout(filas.get(r.id));
        try {
            const c = await sb(), d = await c.from('entregas').delete().eq('id', r.id);
            if (d.error)
                throw d.error;
        }
        catch (x) {
            toast(erroDe(x));
            return false;
        }
        a.dono.rev = null;
        saveSession();
        if (MV())
            MV().mandar('mundo', { id: r.id, fim: true });
        return true;
    }
    /* o que já foi mostrado acompanha as mudanças sozinho, com uma pausa para não gravar a cada toque */
    const filas = new Map();
    function atualizar(a, espera = 1500) {
        const r = revelada(a.dono);
        if (!r)
            return;
        clearTimeout(filas.get(r.id));
        filas.set(r.id, setTimeout(async () => { if (!revelada(a.dono))
            return; try {
            const id = await gravar(a, a.dono.rev.para);
            if (MV())
                MV().mandar('mundo', { id, quieto: true });
        }
        catch (x) {
            toast(erroDe(x));
        } }, espera));
    }
    /* ================= Jogador ================= */
    const VISTOS = 'gurps3e.mundo.vistos';
    let linhas = [], linhasDe = null;
    const vistos = () => { try {
        return JSON.parse(localStorage.getItem(VISTOS)) || {};
    }
    catch (e) {
        return {};
    } };
    const minha = () => { const j = Nuvem.campanhaJogador; return j ? j.id : null; };
    async function carregar() {
        const id = minha();
        if (TV)
            return;
        if (!id) {
            const tinha = linhas.length;
            linhas = [];
            linhasDe = null;
            if (tinha)
                repintar();
            return;
        }
        try {
            const c = await sb(), r = await c.from('entregas').select('id,handout,atualizado_em,nome:conteudo->>nome').eq('campanha_id', id).order('atualizado_em', { ascending: false });
            if (r.error || minha() !== id)
                return;
            const antes = JSON.stringify(linhas.map(l => [l.id, l.nome]));
            linhas = (r.data || []).map(x => { const m = /^([a-z]{3}):(.*)$/.exec(String(x.handout)); return m && TIPOS[m[1]] ? { id: x.id, pre: m[1], ent: m[2], em: x.atualizado_em, nome: x.nome || TIPOS[m[1]].n } : null; }).filter(Boolean);
            linhasDe = id;
            if (antes !== JSON.stringify(linhas.map(l => [l.id, l.nome])))
                repintar();
        }
        catch (e) { }
    }
    function repintar() { if (papel !== 'jogador')
        return; const f = document.activeElement, v = document.body.dataset.view; if (f && /TEXTAREA|INPUT/.test(f.tagName))
        return; if (v === 'mesa')
        renderMesa();
    else if (v === 'inicio')
        setView('inicio'); }
    async function abrir(id) {
        const l = linhas.find(x => x.id === id);
        if (!l)
            return false;
        try {
            const c = await sb(), r = await c.from('entregas').select('id,conteudo').eq('id', id).maybeSingle();
            if (r.error)
                throw r.error;
            if (!r.data) {
                await carregar();
                toast('O Mestre escondeu isto.');
                return false;
            }
            const v = vistos();
            v[id] = 1;
            try {
                localStorage.setItem(VISTOS, JSON.stringify(v));
            }
            catch (e) { }
            TIPOS[l.pre].ver(r.data.conteudo, l);
            return true;
        }
        catch (e) {
            toast('Não consegui abrir agora. Confira a internet.');
            return false;
        }
    }
    /* só o id passa pelo canal da mesa; o conteúdo vem da tabela, que confere quem pode ler */
    async function chegou(p, como) {
        if (!p || typeof p.id !== 'string' || como !== 'jogador')
            return;
        const era = linhas.find(l => l.id === p.id), T = era && TIPOS[era.pre], vendo = !!T && !!T.vendo && T.vendo() === p.id;
        await carregar();
        if (p.fim) {
            if (vendo && T.fechar) {
                T.fechar(p.id);
                toast('O Mestre escondeu isto.');
            }
            return;
        }
        const l = linhas.find(x => x.id === p.id);
        if (!l) {
            if (vendo && T.fechar)
                T.fechar(p.id);
            return;
        }
        if (vendo) {
            await abrir(l.id);
            return;
        }
        if (p.quieto)
            return;
        if (p.abrir && !document.querySelector('dialog[open]'))
            await abrir(l.id);
        else
            toast(`O Mestre mostrou: ${l.nome}. Está em Achados, na barra da Mesa.`);
    }
    let grupo = null;
    const pronta = () => !!minha() && linhasDe === minha() && linhas.length > 0;
    function listaHtml() {
        if (!pronta())
            return '';
        const v = vistos();
        return `<ul class="mc-lista">${linhas.map(l => `<li class="${v[l.id] ? '' : 'on'}"><span>${TIPOS[l.pre].i} ${esc(l.nome)}${v[l.id] ? '' : ' <small class="ho-novo">novo</small>'}</span><button type="button" class="btn sm" data-en="ver" data-id="${esc(l.id)}">Abrir</button></li>`).join('')}</ul>`;
    }
    const cartaoMesa = () => { const h = papel === 'jogador' ? listaHtml() : ''; return h ? `<div class="mcard mc-painel mc-mundo"><h3>Mundo <small>${linhas.length}</small></h3>${h}</div>` : ''; };
    const inicioHtml = () => { const h = listaHtml(); return h ? `<h3 class="ho-h3">Mundo</h3>${h}` : ''; };
    const temNovo = () => pronta() && linhas.some(l => !vistos()[l.id]);
    document.addEventListener('click', async (ev) => {
        const b = ev.target.closest('[data-en]');
        if (!b)
            return;
        const a = b.dataset.en;
        if (a === 'fechar')
            J.fechar();
        else if (a === 'ver')
            abrir(b.dataset.id);
        else if (papel === 'jogador')
            return;
        else if (a === 'mandar')
            mandar(b);
        else if (a === 'recolher') {
            if (!alvo)
                return;
            b.disabled = true;
            if (await recolher(alvo)) {
                J.fechar();
                if (depois)
                    depois();
                toast('Escondido. Os jogadores não veem mais.');
            }
            else
                b.disabled = false;
        }
    });
    J.d.addEventListener('change', ev => { if (ev.target.id === 'enTodos')
        J.d.querySelectorAll('[data-enpara]').forEach((x) => { x.disabled = ev.target.checked; if (ev.target.checked)
            x.checked = true; }); });
    Cloud.onUser(() => setTimeout(carregar, 0));
    if (Cloud.user)
        setTimeout(carregar, 0);
    return { janela, cab, revelada, situacao, mostrar, recolher, atualizar, carregar, chegou, abrir, cartaoMesa, inicioHtml, temNovo,
        tipo(pre, t) { TIPOS[pre] = t; }, aoGrupo(f) { grupo = f; }, doGrupo(p, como) { if (grupo)
            grupo(p, como); }, mandar: (ev, p) => !!MV() && MV().mandar(ev, p) };
})();
