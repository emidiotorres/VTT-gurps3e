"use strict";
/* Campanha na nuvem (Mestre) e convite por link (Jogador). Precisa do supabase/campanhas.sql rodado no Supabase.
   Mestre: guarda a campanha inteira na conta dele e envia as mudanças sozinho. Gera o código do convite.
   Jogador: abre o link ?convite=CODIGO, entra com a conta e já está na mesa, com UM personagem: cria a ficha ali mesmo ou usa uma pronta.
   O envio da ficha ao Mestre e a aprovação ficam em entrada.js. As regras da campanha chegam sozinhas. */
const Nuvem = (function () {
    if (typeof Cloud === 'undefined' || !Cloud)
        return null;
    const CN_KEY = 'gurps3e.campanha.nuvem'; // Mestre: { id, at, user, dirty, codigo, aberto }
    const CJ_KEY = 'gurps3e.campanha.jogador'; // Jogador: { id, nome, mestre, ficha, hash, user, resp }
    const SITE = 'https://emidiotorres.github.io/VTT-gurps3e/';
    const ler = k => { try {
        return JSON.parse(localStorage.getItem(k)) || null;
    }
    catch (e) {
        return null;
    } };
    const gravar = (k, v) => { try {
        if (v)
            localStorage.setItem(k, JSON.stringify(v));
        else
            localStorage.removeItem(k);
    }
    catch (e) { } };
    const quando = t => { try {
        return new Date(t).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' });
    }
    catch (e) {
        return '';
    } };
    const haQuanto = t => {
        if (!t)
            return 'ainda não entrou na mesa';
        const d = (Date.now() - new Date(t).getTime()) / 60000;
        return d < 2 ? 'visto agora há pouco' : d < 60 ? `visto há ${Math.round(d)} min` : d < 1440 ? `visto há ${Math.round(d / 60)} h` : `visto há ${Math.round(d / 1440)} dia${d >= 2880 ? 's' : ''}`;
    };
    let cn = ler(CN_KEY), cj = ler(CJ_KEY);
    let ocupado = false, timer = null, enviado = null, membros = null, membrosDe = null;
    const user = () => Cloud.user;
    const soTV = new URLSearchParams(location.search).get('tv') === '1'; // a tela da TV só mostra: quem grava na nuvem é a aba do Mestre
    const EN = () => (typeof Entrada !== 'undefined' && Entrada) || null; // vem depois (entrada.js)
    const MV = () => (typeof MesaViva !== 'undefined' && MesaViva) || null; // MesaViva vem depois (mesa-viva.js)
    const US = () => (typeof Usuarios !== 'undefined' && Usuarios) || null; // vem depois (usuarios.js)
    const sb = () => Cloud.client();
    const dlg = $('nuvemDialog');
    const abrirDlg = (titulo, corpo) => {
        dlg.dataset.tela = '';
        dlg.innerHTML = `<div class="dlg-head"><h2>${titulo}</h2><button type="button" class="x" data-nv="fechar" aria-label="Fechar">×</button></div><div class="cl-body">${corpo}</div>`;
        if (!dlg.open) {
            if (dlg.showModal)
                dlg.showModal();
            else
                dlg.setAttribute('open', '');
        }
    };
    const fecharDlg = () => { if (dlg.open)
        dlg.close(); };
    dlg.addEventListener('close', () => { dlg.dataset.tela = ''; });
    const precisaEntrar = texto => { toast(texto); Cloud.open(); };
    /* ================= Mestre: campanha na nuvem ================= */
    const dadosJson = () => JSON.stringify(masterProfile());
    function regras() {
        const r = profileForPlayers(masterProfile());
        const s = JSON.stringify(r);
        let h = 0;
        for (let i = 0; i < s.length; i++)
            h = (h * 31 + s.charCodeAt(i)) | 0;
        r._hash = String(h);
        r._fichas = masterProfile().fichas || {}; // respostas do Mestre às fichas enviadas; fora do _hash, porque não são regras
        return r;
    }
    const LETRAS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // sem 0/O e 1/I, que se confundem
    const novoCodigo = () => { const a = new Uint32Array(6); crypto.getRandomValues(a); return [...a].map(x => LETRAS[x % LETRAS.length]).join(''); };
    const linkConvite = c => (location.protocol === 'file:' ? SITE : location.origin + location.pathname) + '?convite=' + c;
    const ligadaAqui = () => !!(cn && user() && cn.user === user().id);
    async function salvarCampanha() {
        if (!user()) {
            precisaEntrar('Entre na sua conta para guardar a campanha na nuvem.');
            return;
        }
        if (ligadaAqui()) {
            await enviar(true);
            return;
        }
        const P = masterProfile(), campo = dlg.open && dlg.querySelector('[data-nvnome]');
        if (campo && campo.value.trim())
            P.name = campo.value.trim();
        if (!P.name.trim()) {
            if (dlg.dataset.tela === 'jogadores') {
                toast('Dê um nome à campanha.');
                if (campo)
                    campo.focus();
            }
            else
                menuJogadores();
            return;
        }
        ocupado = true;
        pintar();
        const c = await sb();
        let r = null;
        for (let i = 0; i < 4; i++) { // o código pode, raramente, já existir: tenta outro
            r = await c.from('campanhas').insert({ nome: P.name, dados: masterProfile(), regras: regras(), codigo_convite: novoCodigo(), atualizado_em: new Date().toISOString() })
                .select('id,atualizado_em,codigo_convite,convite_aberto').single();
            if (!r.error || !/duplicate|23505/.test(r.error.message + (r.error.code || '')))
                break;
        }
        ocupado = false;
        if (r.error) {
            pintar();
            toast('Não consegui salvar na nuvem: ' + r.error.message);
            return;
        }
        cn = { id: r.data.id, at: r.data.atualizado_em, user: user().id, dirty: false, codigo: r.data.codigo_convite, aberto: r.data.convite_aberto };
        gravar(CN_KEY, cn);
        enviado = dadosJson();
        toast(`${P.name} está na nuvem. As próximas mudanças vão sozinhas.`);
        redesenhar();
        if (MV())
            MV().religar();
    }
    async function enviar(forcar) {
        if (soTV || !ligadaAqui())
            return false;
        if (ocupado) {
            clearTimeout(timer);
            timer = setTimeout(enviar, 2000);
            return false;
        }
        ocupado = true;
        pintar();
        const P = masterProfile(), json = dadosJson(), at = new Date().toISOString(), c = await sb();
        let q = c.from('campanhas').update({ nome: P.name, dados: JSON.parse(json), regras: regras(), atualizado_em: at }).eq('id', cn.id);
        if (!forcar)
            q = q.eq('atualizado_em', cn.at);
        const { data, error } = await q.select('id,atualizado_em,codigo_convite,convite_aberto');
        ocupado = false;
        if (error) {
            pintar();
            toast('Não consegui enviar a campanha para a nuvem agora. Ela está salva neste navegador; tento de novo na próxima mudança.');
            return false;
        }
        if (!data || !data.length)
            return conflito();
        enviado = json;
        Object.assign(cn, { at: data[0].atualizado_em, codigo: data[0].codigo_convite, aberto: data[0].convite_aberto, dirty: dadosJson() !== json });
        gravar(CN_KEY, cn);
        if (cn.dirty) {
            clearTimeout(timer);
            timer = setTimeout(enviar, 3000);
        }
        pintar();
        return true;
    }
    async function conflito() {
        const c = await sb(), { data } = await c.from('campanhas').select('id,nome,atualizado_em').eq('id', cn.id).maybeSingle();
        if (!data) {
            cn = null;
            gravar(CN_KEY, null);
            redesenhar();
            toast('Essa campanha foi apagada da nuvem. Ela continua salva neste navegador.');
            return false;
        }
        if (confirm(`A campanha "${data.nome}" foi alterada em outro aparelho (${quando(data.atualizado_em)}).\n\nOK: substituir a da nuvem pela versão deste navegador.\nCancelar: trazer a versão da nuvem para cá.`))
            return enviar(true);
        await abrirCampanha(cn.id, true);
        return false;
    }
    async function abrirCampanha(id, silencio) {
        if (!user())
            return;
        if (!silencio && !confirm('A campanha aberta neste navegador será substituída pela da nuvem. Abrir mesmo assim?'))
            return;
        const c = await sb(), { data, error } = await c.from('campanhas').select('id,dados,atualizado_em,codigo_convite,convite_aberto').eq('id', id).single();
        if (error || !data) {
            toast('Não consegui abrir essa campanha da nuvem.');
            return;
        }
        sessionState.master.config = Object.assign(newProfile(), data.dados);
        cn = { id: data.id, at: data.atualizado_em, user: user().id, dirty: false, codigo: data.codigo_convite, aberto: data.convite_aberto };
        gravar(CN_KEY, cn);
        enviado = dadosJson();
        membros = null;
        _save();
        fecharDlg();
        redesenhar();
        if (MV())
            MV().religar();
        toast(`${masterProfile().name || 'Campanha'} ${silencio ? 'atualizada com a versão da nuvem' : 'aberta da nuvem'}.`);
    }
    async function menuCampanhas() {
        if (!user()) {
            precisaEntrar('Entre na sua conta para ver as campanhas na nuvem.');
            return;
        }
        abrirDlg('☁ Campanhas na nuvem', '<p class="hint">Carregando…</p>');
        const c = await sb(), { data, error } = await c.from('campanhas').select('id,nome,atualizado_em').order('atualizado_em', { ascending: false });
        if (!dlg.open)
            return;
        const L = error ? [] : (data || []), cur = ligadaAqui() ? cn.id : null;
        abrirDlg('☁ Campanhas na nuvem', `${error ? `<p class="cl-msg err">Não consegui ler: ${esc(error.message)}</p>` : ''}
      <p class="hint" style="margin:0">Conectado como <b>${esc(user().email || '')}</b>.${cur ? ' A campanha aberta aqui vai sozinha para a nuvem a cada mudança.' : ''}</p>
      <div class="cl-row"><button type="button" class="btn primary" data-nv="salvar">${cur ? '☁ Enviar agora' : '☁ Salvar a campanha aberta na nuvem'}</button>${cur ? '<button type="button" class="btn ghost" data-nv="desligar">Desligar esta campanha da nuvem</button>' : ''}</div>
      <h3 class="nv-h3">Suas campanhas</h3>
      ${L.length ? `<ul class="cl-list">${L.map(r => `<li class="${r.id === cur ? 'on' : ''}"><span class="cl-nm"><b>${esc(r.nome || 'Campanha sem nome')}</b><small>${r.id === cur ? 'aberta agora · ' : ''}salva ${esc(quando(r.atualizado_em))}</small></span>${r.id === cur ? '' : `<button type="button" class="btn" data-nv="abrir" data-id="${esc(r.id)}">Abrir</button>`}</li>`).join('')}</ul>` : '<p class="hint">Nenhuma campanha na nuvem ainda.</p>'}`);
    }
    async function convite(acao) {
        if (!ligadaAqui())
            return;
        const c = await sb(), mud = acao === 'trocar' ? { codigo_convite: novoCodigo() } : { convite_aberto: !cn.aberto };
        const { data, error } = await c.from('campanhas').update(mud).eq('id', cn.id).select('codigo_convite,convite_aberto').single();
        if (error) {
            toast('Não consegui mudar o convite: ' + error.message);
            return;
        }
        cn.codigo = data.codigo_convite;
        cn.aberto = data.convite_aberto;
        gravar(CN_KEY, cn);
        redesenhar();
        toast(acao === 'trocar' ? 'Código trocado. O link antigo parou de funcionar.' : cn.aberto ? 'Link aberto de novo.' : 'Link fechado. Quem já entrou continua na campanha.');
    }
    async function carregarMembros() {
        if (!ligadaAqui())
            return;
        const id = cn.id, c = await sb();
        const { data, error } = await c.from('membros').select('user_id,ficha_id,nome,entrou_em,visto_em').eq('campanha_id', id).order('entrou_em');
        if (error) {
            membros = [];
            membrosDe = id;
            pintarMembros('Não consegui ler os jogadores: ' + error.message);
            return;
        }
        const ids = data.map(m => m.ficha_id).filter(Boolean);
        let fichas = [];
        if (ids.length) {
            const r = await c.from('personagens').select('id,nome,dados,atualizado_em').in('id', ids);
            fichas = r.data || [];
        }
        membros = data.map(m => {
            const f = fichas.find(x => x.id === m.ficha_id) || null; // o nome escrito na ficha vale mais que o do e-mail
            return Object.assign({}, m, { ficha: f, nome: (f && f.dados && f.dados.meta && f.dados.meta.jogador) || m.nome });
        });
        membrosDe = id;
        pintarMembros();
        if (EN())
            EN().chegaram();
        if (US())
            US().conferir();
    }
    // alguém entrou na mesa e ainda não está na lista: lê de novo
    function presenca(on) {
        if (membros && membrosDe === (cn && cn.id) && [...on].every(u => u === (user() || {}).id || membros.some(m => m.user_id === u)))
            pintarMembros();
        else
            carregarMembros();
    }
    function membrosHtml(erro) {
        if (erro)
            return `<p class="cl-msg err">${esc(erro)}</p>`;
        if (!membros || membrosDe !== (cn && cn.id))
            return '<p class="hint">Carregando os jogadores…</p>';
        if (!membros.length)
            return '<p class="hint">Ninguém entrou ainda. Convide pelo nome ou mande o link.</p>';
        if (EN())
            return EN().membrosHtml(membros, MV() ? MV().online() : new Set(), haQuanto);
        return '';
    }
    function pintarMembros(erro) {
        if (document.activeElement && document.activeElement.matches('[data-ennota]'))
            return; // o Mestre está escrevendo o motivo
        document.querySelectorAll('.nv-membros').forEach(el => { el.innerHTML = membrosHtml(erro); });
        if (EN())
            EN().pintarMestre();
    }
    /* a janela "Jogadores", aberta pelo botão da Mesa: convite, quem entrou e as fichas para aprovar */
    function menuJogadores() {
        const antes = dlg.querySelector('[data-nvnome]'), nome = antes ? antes.value : '';
        abrirDlg('👥 Jogadores', conviteHtml());
        dlg.dataset.tela = 'jogadores';
        const n = dlg.querySelector('[data-nvnome]');
        if (n && nome)
            n.value = nome;
        if (ligadaAqui())
            carregarMembros();
        if (US())
            US().pintarConvidar();
    }
    function levarAMesa(uidJ) {
        const m = (membros || []).find(x => x.user_id === uidJ);
        if (!m || !m.ficha)
            return;
        const sheet = JSON.parse(JSON.stringify(m.ficha.dados)), chars = sessionState.master.chars, ja = chars.find(x => x.membro === uidJ);
        delete sheet.envio;
        if (ja) {
            ja.sheet = sheet;
            ja.ficha = m.ficha_id;
            ja.track.charName = sheetName(sheet);
            toast(`${sheetName(sheet)} atualizado na mesa com a ficha da nuvem.`);
        }
        else {
            chars.push({ id: uid(), sheet, track: newTrack(sheetName(sheet), m.nome), addedAt: Date.now(), membro: uidJ, ficha: m.ficha_id });
            toast(`${sheetName(sheet)} entrou na mesa.`);
        }
        saveSession();
        redesenhar();
    }
    async function tirar(uidJ) {
        const c = await sb(), { error } = await c.from('membros').delete().eq('campanha_id', cn.id).eq('user_id', uidJ);
        if (error) {
            toast('Não consegui tirar: ' + error.message);
            return;
        }
        membros = (membros || []).filter(x => x.user_id !== uidJ);
        if (masterProfile().fichas) {
            delete masterProfile().fichas[uidJ];
            saveSession();
        }
        pintarMembros();
        toast('Jogador fora da campanha. Para voltar, ele precisa de um convite ou do link.');
    }
    function conviteHtml() {
        if (!user())
            return `<section class="block pf-sec nv-conv"><header><h2>Convidar jogadores</h2></header>
      <p class="hint">Entre na sua conta para criar o link do convite. Os jogadores abrem o link, criam a ficha na mesa e mandam para você aprovar.</p>
      <div class="cl-row"><button type="button" class="btn primary" data-nv="entrar">☁ Entrar na conta</button></div></section>`;
        if (!ligadaAqui())
            return `<section class="block pf-sec nv-conv"><header><h2>Convidar jogadores</h2></header>
      <p class="hint">Um clique cria o link. A campanha fica guardada na sua conta, e as mudanças vão sozinhas.</p>
      ${masterProfile().name.trim() ? '' : '<label>Nome da campanha<input data-nvnome maxlength="80" placeholder="Ex.: A Cripta do Barão"></label>'}
      <div class="cl-row"><button type="button" class="btn primary" data-nv="salvar">🔗 Criar o link do convite</button><button type="button" class="btn ghost" data-nv="menu">Abrir uma campanha da nuvem</button></div></section>`;
        const L = linkConvite(cn.codigo), zap = 'https://wa.me/?text=' + encodeURIComponent(`Entre na campanha ${masterProfile().name || ''} no VTT GURPS 3e: ${L}`);
        return `<section class="block pf-sec nv-conv"><header><h2>Convidar jogadores</h2><span class="sum">${cn.aberto ? '<span class="nv-on">● Link aberto</span>' : '<span class="nv-off">Link fechado</span>'}</span></header>
      <div class="us-convidar" hidden></div>
      <div class="nv-code"><div><small>Código</small><b>${esc(cn.codigo)}</b></div><input readonly value="${esc(L)}" aria-label="Link do convite" onfocus="this.select()"></div>
      <div class="cl-row"><button type="button" class="btn primary" data-nv="copiar">📋 Copiar link</button><a class="btn" href="${esc(zap)}" target="_blank" rel="noopener">Mandar no WhatsApp</a>
        <button type="button" class="btn ghost" data-nv="trocar">Trocar código</button><button type="button" class="btn ghost" data-nv="aberto">${cn.aberto ? 'Fechar o link' : 'Abrir o link'}</button></div>
      <p class="hint">O jogador abre o link, cria a ficha na mesa e manda para você. Cada entrada vale um personagem.</p>
      <h3 class="nv-h3">Na campanha</h3><div class="nv-membros">${membrosHtml()}</div></section>`;
    }
    function estadoTexto() {
        if (!user())
            return '☁ Entrar para salvar na nuvem';
        if (!ligadaAqui())
            return '☁ Salvar campanha na nuvem';
        if (ocupado)
            return '☁ Enviando…';
        return cn.dirty ? '☁ Na nuvem •' : '☁ Na nuvem';
    }
    function pintar() { const b = $('nvEstado'); if (b) {
        b.textContent = estadoTexto();
        b.title = ligadaAqui() ? `Salva na nuvem ${quando(cn.at)}. Clique para ver suas campanhas.` : 'Guardar esta campanha na sua conta, para abrir em qualquer aparelho e convidar jogadores';
    } }
    function redesenhar() { if (dlg.open && dlg.dataset.tela === 'jogadores')
        menuJogadores(); if (EN())
        EN().pintarMestre(); if (document.body.dataset.view === 'sessao')
        renderSession();
    else
        pintar(); }
    const _rs = renderSession;
    // @ts-expect-error A função original é trocada de propósito por uma versão ampliada.
    renderSession = function () {
        _rs();
        if (papel === 'jogador')
            return;
        const head = document.querySelector('#sessionView .ctl-head');
        if (head)
            head.insertAdjacentHTML('beforeend', `<button type="button" class="btn nv-estado" id="nvEstado" data-nv="${ligadaAqui() ? 'menu' : user() ? 'salvar' : 'entrar'}"></button>`);
        const p = document.querySelector('#sessionView .ctl-panel[data-panel="personagens"]');
        if (p)
            p.insertAdjacentHTML('afterbegin', conviteHtml());
        pintar();
        if (US())
            US().pintarConvidar();
        if (ligadaAqui() && membrosDe !== cn.id && p && !p.hidden)
            carregarMembros();
    };
    /* ================= Jogador: entrar pelo convite ================= */
    const PEND_KEY = 'gurps3e.convite.pendente'; // o convite espera enquanto o jogador monta a ficha
    let codigoPendente = null; // no localStorage: a confirmação do e-mail abre em outra aba
    try {
        const p = JSON.parse(localStorage.getItem(PEND_KEY));
        if (p && Date.now() - p.t < 7 * 864e5)
            codigoPendente = p.c;
    }
    catch (e) { }
    const pendente = c => { codigoPendente = c || null; try {
        if (c)
            localStorage.setItem(PEND_KEY, JSON.stringify({ c, t: Date.now() }));
        else
            localStorage.removeItem(PEND_KEY);
    }
    catch (e) { } fillHomeJogador(); };
    let conviteNome = null; // convite pelo nome de usuário que está sendo aceito (usuarios.ts); null = pelo código
    async function abrirConvite() {
        conviteNome = null;
        const codigo = codigoPendente;
        if (!codigo)
            return;
        if (!user()) {
            abrirDlg('✦ Convite para uma campanha', `<p>Você recebeu um convite para entrar numa campanha (código <b>${esc(codigo)}</b>).</p>
        <p class="hint" style="margin:0">Crie uma conta com e-mail e senha. Depois você já entra na mesa e monta o personagem lá.</p>
        <div class="cl-row"><button type="button" class="btn primary" data-nv="criarconta">Criar conta</button><button type="button" class="btn" data-nv="entrar">Já tenho conta</button><button type="button" class="btn ghost" data-nv="fechar">Agora não</button></div>`);
            return;
        }
        abrirDlg('✦ Convite para uma campanha', '<p class="hint">Conferindo o convite…</p>');
        const c = await sb(), r = await c.rpc('ver_convite', { codigo });
        const v = r.data && r.data[0];
        if (r.error || !v) {
            abrirDlg('✦ Convite para uma campanha', `<p class="cl-msg err">${r.error ? 'Não consegui conferir o convite: ' + esc(r.error.message) : 'Esse convite não existe mais. Peça um link novo ao Mestre.'}</p>`);
            if (!r.error)
                pendente(null);
            return;
        }
        const titulo = `Entrar em <i>${esc(v.nome || 'Campanha')}</i>${v.mestre ? ` <small>(Mestre ${esc(v.mestre)})</small>` : ''}`;
        if (v.sou_mestre) {
            abrirDlg(titulo, '<p>Essa campanha é sua. Mande o link para os jogadores.</p>');
            pendente(null);
            return;
        }
        if (v.ja_membro) {
            pendente(null);
            await irParaCampanha(v.id);
            return;
        }
        if (!v.aberto) {
            abrirDlg(titulo, '<p class="cl-msg err">O Mestre fechou os convites dessa campanha. Peça para ele abrir de novo.</p>');
            return;
        }
        await escolherFicha(titulo);
    }
    /* O Mestre chamou pelo nome de usuário: o caminho é o mesmo do link, sem código */
    async function aceitarConvite(v) {
        if (papel !== 'jogador') {
            const card = document.querySelector('[data-papel-card="jogador"]');
            if (card)
                card.click();
        }
        conviteNome = v.id;
        await escolherFicha(`Entrar em <i>${esc(v.nome || 'Campanha')}</i>${v.mestre ? ` <small>(Mestre ${esc(v.mestre)})</small>` : ''}`);
    }
    async function escolherFicha(titulo) {
        const L = await Cloud.fichas(), lig = Cloud.ligada(), aberta = (characterState.meta.nome || '').trim();
        const ops = L.map((f, i) => `<label class="nv-op"><input type="radio" name="nvFicha" value="${esc(f.id)}" ${(lig ? f.id === lig : i === 0 && !(aberta && !lig)) ? 'checked' : ''}><span><b>${esc(f.nome || 'Personagem sem nome')}</b><small>salva ${esc(quando(f.atualizado_em))}${f.id === lig ? ' · aberta agora' : ''}</small></span></label>`).join('');
        const opAberta = aberta && !lig ? `<label class="nv-op"><input type="radio" name="nvFicha" value="aberta" checked><span><b>${esc(aberta)}</b><small>a ficha aberta agora neste navegador · vai para a nuvem</small></span></label>` : '';
        abrirDlg(titulo, `<button type="button" class="btn primary en-novo" data-nv="juntarnova">✦ Criar o meu personagem na mesa</button>
      <p class="hint" style="margin:0">As regras da campanha já vêm prontas na ficha. Quando terminar, você manda para o Mestre aprovar.</p>
      ${ops || opAberta ? `<details class="en-pronta"><summary>Já tenho uma ficha pronta</summary><div class="nv-ops">${opAberta}${ops}</div>
        <div class="cl-row"><button type="button" class="btn" data-nv="juntar">Entrar e enviar esta ficha ao Mestre</button></div></details>` : ''}
      <p class="hint" style="margin:0">Tem a ficha em arquivo JSON? Entre com "Criar o meu personagem" e use "Importar JSON" na ficha.</p>`);
    }
    const ERROS = { convite_invalido: 'Esse convite não existe mais. Peça outro ao Mestre.', convite_fechado: 'O Mestre fechou os convites dessa campanha.', ja_membro: 'Você já está nessa campanha.',
        ficha_invalida: 'Essa ficha não está na sua conta.', sou_mestre: 'Essa campanha é sua.', sem_login: 'Entre na sua conta primeiro.' };
    /* Entrar com um personagem novo: a ficha que estava aberta vai para a nuvem, para não se perder, e uma em branco entra na mesa */
    async function fichaEmBranco() {
        if ((characterState.meta.nome || '').trim() && !(await Cloud.saveCurrent()))
            return null;
        const jog = characterState.meta.jogador || '';
        characterState = defaultState();
        characterState.meta.jogador = jog;
        renderStatic();
        updateCharacterSheet();
        saveLocal(false);
        return Cloud.saveCurrent();
    }
    async function juntar(nova) {
        const sel = dlg.querySelector('input[name="nvFicha"]:checked');
        if (!nova && !sel)
            return;
        const btns = dlg.querySelectorAll('[data-nv="juntar"],[data-nv="juntarnova"]'), trava = v => btns.forEach(b => { b.disabled = v; });
        trava(true);
        const ficha = nova ? await fichaEmBranco() : sel.value === 'aberta' ? await Cloud.saveCurrent() : sel.value;
        if (!ficha) {
            trava(false);
            return;
        }
        const c = await sb(), r = conviteNome ? await c.rpc('aceitar_convite', { convite: conviteNome, ficha }) : await c.rpc('entrar_na_campanha', { codigo: codigoPendente, ficha });
        if (r.error) {
            const k = Object.keys(ERROS).find(x => (r.error.message || '').includes(x));
            toast(k ? ERROS[k] : 'Não consegui entrar: ' + r.error.message);
            trava(false);
            return;
        }
        if (conviteNome)
            conviteNome = null;
        else
            pendente(null);
        await irParaCampanha(r.data, ficha, nova ? 'nova' : 'pronta');
    }
    async function irParaCampanha(id, ficha, novo) {
        const c = await sb(), r = await c.rpc('minhas_campanhas'), m = (r.data || []).find(x => x.id === id) || {};
        if (!ficha)
            ficha = m.ficha_id;
        cj = { id, nome: m.nome || '', mestre: m.mestre || '', ficha, hash: null, user: user().id, resp: null };
        gravar(CJ_KEY, cj);
        if (ficha && Cloud.ligada() !== ficha)
            await Cloud.openRow(ficha, true);
        await atualizarRegras();
        fecharDlg();
        fillHomeJogador();
        if (US())
            US().conferir();
        if (MV())
            MV().religar();
        if (!cj)
            return;
        if (novo === 'nova') {
            setView('ficha');
            toast(`Você entrou em ${cj.nome}. Monte o personagem e envie ao Mestre.`);
            return;
        }
        mesaState().mode = 'mapa';
        saveSession();
        if (novo === 'pronta' && EN())
            await EN().enviar();
        else
            toast(`Você está em ${cj.nome}.`);
        setView('mesa');
    }
    async function atualizarRegras() {
        if (!cj || !user() || cj.user !== user().id || editandoNpc())
            return; // com um NPC aberto, a ficha na tela não é a do jogador
        const c = await sb(), r = await c.rpc('regras_da_campanha', { campanha: cj.id });
        if (r.error)
            return; // sem internet: fica com as regras que já estão aqui
        if (!r.data) { // o Mestre tirou o jogador (ou apagou a campanha)
            const nome = cj.nome;
            cj = null;
            gravar(CJ_KEY, null);
            fillHomeJogador();
            if (MV())
                MV().religar();
            toast(`Você não está mais na campanha ${nome}. A ficha continua com você.`);
            return;
        }
        const resp = (r.data._fichas || {})[user().id] || null, mudou = JSON.stringify(resp) !== JSON.stringify(cj.resp || null);
        if (mudou) {
            cj.resp = resp;
            gravar(CJ_KEY, cj);
            if (EN())
                EN().respondeu(resp);
        }
        if (r.data._hash && r.data._hash === cj.hash)
            return;
        if (editandoNpc())
            return;
        const P = Object.assign(newProfile(), r.data);
        delete P._hash;
        delete P._fichas;
        campaignProfile = P;
        saveProfile();
        applyProfile(P);
        renderStatic();
        updateCharacterSheet();
        saveLocal(false);
        const primeira = !cj.hash;
        cj.hash = r.data._hash || null;
        gravar(CJ_KEY, cj);
        if (!primeira)
            toast(`O Mestre mudou as regras de ${P.name || 'campanha'}. A ficha já está com as novas.`);
    }
    function fillHomeJogador() {
        const card = document.querySelector('[data-papel-card="jogador"] .hc-desc');
        if (!card)
            return;
        let el = card.querySelector('.hc-camp');
        if (!el) {
            el = document.createElement('span');
            el.className = 'hc-camp';
            card.appendChild(el);
        }
        el.innerHTML = cj ? `<br>Campanha <strong>${esc(cj.nome || '')}</strong>${cj.mestre ? ' · Mestre ' + esc(cj.mestre) : ''}.` : '';
        let bt = document.querySelector('.hc-convite');
        if (codigoPendente && !cj) {
            if (!bt) {
                bt = document.createElement('button');
                bt.type = 'button';
                bt.className = 'btn primary hc-convite';
                bt.dataset.nv = 'convite';
                const cards = document.querySelector('.papel-cards');
                if (cards)
                    cards.insertAdjacentElement('afterend', bt);
            }
            bt.textContent = `✦ Entrar na campanha (convite ${codigoPendente})`;
        }
        else if (bt)
            bt.remove();
    }
    /* ---------- Eventos ---------- */
    let voltarJogadores = false; // o Mestre abriu a conta a partir da janela Jogadores: volta para ela depois de entrar
    dlg.addEventListener('click', e => { if (e.target === dlg)
        fecharDlg(); });
    document.addEventListener('click', ev => {
        const b = ev.target.closest('[data-nv]');
        if (!b)
            return;
        const a = b.dataset.nv;
        if (a === 'fechar')
            fecharDlg();
        else if (a === 'entrar') {
            voltarJogadores = dlg.dataset.tela === 'jogadores';
            fecharDlg();
            Cloud.open('login');
        }
        else if (a === 'criarconta') {
            fecharDlg();
            Cloud.open('signup');
        }
        else if (a === 'jogadores')
            menuJogadores();
        else if (a === 'salvar')
            salvarCampanha();
        else if (a === 'menu')
            menuCampanhas();
        else if (a === 'abrir')
            abrirCampanha(b.dataset.id);
        else if (a === 'desligar') {
            if (!armed(b, 'Confirmar: desligar'))
                return;
            cn = null;
            gravar(CN_KEY, null);
            fecharDlg();
            redesenhar();
            if (MV())
                MV().religar();
            toast('A campanha continua neste navegador, mas não vai mais para a nuvem.');
        }
        else if (a === 'copiar') {
            const L = linkConvite(cn.codigo);
            (navigator.clipboard ? navigator.clipboard.writeText(L) : Promise.reject()).then(() => toast('Link copiado. Cole no grupo dos jogadores.'), () => { const i = document.querySelector('.nv-code input'); if (i) {
                i.focus();
                i.select();
            } toast('Selecione o link e copie.'); });
        }
        else if (a === 'trocar') {
            if (!armed(b, 'Confirmar: trocar'))
                return;
            convite('trocar');
        }
        else if (a === 'aberto')
            convite('aberto');
        else if (a === 'mesa')
            levarAMesa(b.dataset.u);
        else if (a === 'ver') {
            const m = (membros || []).find(x => x.user_id === b.dataset.u);
            if (m && m.ficha)
                openSheetDialog(m.ficha.dados);
        }
        else if (a === 'tirar') {
            if (!armed(b, 'Confirmar: tirar'))
                return;
            tirar(b.dataset.u);
        }
        else if (a === 'juntar')
            juntar(false);
        else if (a === 'juntarnova')
            juntar(true);
        else if (a === 'convite')
            abrirConvite();
    });
    // abrir a guia Personagens recarrega a lista de jogadores
    document.addEventListener('click', ev => { const b = ev.target.closest('[data-ctl="tab"][data-v="personagens"]'); if (b && ligadaAqui())
        setTimeout(carregarMembros, 0); });
    /* Toda gravação da sessão do Mestre agenda o envio da campanha */
    const _save = saveSession;
    // @ts-expect-error A função original é trocada de propósito por uma versão ampliada.
    saveSession = function () {
        if (soTV)
            return;
        _save();
        if (ligadaAqui()) {
            clearTimeout(timer);
            timer = setTimeout(() => { if (dadosJson() !== enviado) {
                if (!cn.dirty) {
                    cn.dirty = true;
                    gravar(CN_KEY, cn);
                    pintar();
                }
                enviar();
            } }, 1500);
        }
    };
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden' && ligadaAqui() && dadosJson() !== enviado && !ocupado) {
        clearTimeout(timer);
        enviar();
    } });
    Cloud.onUser(u => {
        if (cn && u && cn.user !== u.id) {
            cn = null;
            gravar(CN_KEY, null);
        }
        if (cj && u && cj.user !== u.id) {
            cj = null;
            gravar(CJ_KEY, null);
        }
        if (u && ligadaAqui() && !soTV) {
            sb().then(c => c.from('campanhas').select('atualizado_em,codigo_convite,convite_aberto').eq('id', cn.id).maybeSingle()).then(({ data }) => {
                if (!data) {
                    cn = null;
                    gravar(CN_KEY, null);
                    redesenhar();
                    return;
                }
                cn.codigo = data.codigo_convite;
                cn.aberto = data.convite_aberto;
                gravar(CN_KEY, cn);
                if (new Date(data.atualizado_em).getTime() !== new Date(cn.at).getTime())
                    conflito();
                else {
                    enviado = cn.dirty ? null : dadosJson();
                    if (cn.dirty)
                        enviar();
                }
                redesenhar();
            }).catch(() => { });
        }
        if (u && cj) {
            atualizarRegras();
            sb().then(c => c.rpc('marcar_visto', { campanha: cj.id })).catch(() => { });
        }
        if (u && codigoPendente) {
            const cd = $('cloudDialog');
            if (cd && cd.open)
                cd.close();
            abrirConvite();
        }
        if (u && voltarJogadores) {
            voltarJogadores = false;
            const cd = $('cloudDialog');
            if (cd && cd.open)
                cd.close();
            menuJogadores();
        }
        if (u && ligadaAqui())
            carregarMembros();
        redesenhar();
        fillHomeJogador();
    });
    // link do convite: ?convite=CODIGO (também aceita #convite=)
    const q = new URLSearchParams(location.search), h = new URLSearchParams(location.hash.slice(1));
    const cod = (q.get('convite') || h.get('convite') || '').trim().toUpperCase();
    if (cod) {
        pendente(cod);
        q.delete('convite');
        const qs = q.toString();
        history.replaceState(null, '', location.pathname + (qs ? '?' + qs : '') + (h.get('convite') ? '' : location.hash));
        if (papel !== 'jogador') {
            const card = document.querySelector('[data-papel-card="jogador"]');
            if (card)
                card.click();
        }
        setTimeout(abrirConvite, 0);
        if (Cloud.hasSession())
            Cloud.client().catch(() => { }); // a conta, se houver, chega por onUser
    }
    if (ligadaAqui())
        enviado = cn.dirty ? null : dadosJson();
    fillHomeJogador();
    return {
        get campanhaMestre() { return ligadaAqui() ? cn.id : null; },
        get campanhaJogador() { return cj && user() && cj.user === user().id ? cj : null; },
        versaoRegras() { return ligadaAqui() ? cn.at : null; },
        /* outra campanha vai entrar no lugar da aberta (campanha-completa.ts). Antes: espera o envio em curso e manda o que falta da atual */
        async antesDeTrocar(mesma) {
            if (!ligadaAqui())
                return true;
            for (let i = 0; i < 20 && ocupado; i++)
                await new Promise(ok => setTimeout(ok, 300));
            if (ocupado)
                return false;
            clearTimeout(timer);
            return mesma || dadosJson() === enviado || !!(await enviar());
        },
        /* depois: a mesma campanha segue ligada e vai para a nuvem; outra fica desligada, para não gravar por cima da que está lá */
        trocou(mesma) { clearTimeout(timer); if (mesma && cn) {
            cn.dirty = true;
            enviado = null;
        }
        else
            cn = null; gravar(CN_KEY, cn); membros = null; redesenhar(); if (MV())
            MV().religar(); },
        aceitarConvite, carregarMembros, presenca, atualizarRegras, levarAMesa,
        get membros() { return membros && ligadaAqui() && membrosDe === cn.id ? membros : []; },
        get convitePendente() { return codigoPendente; },
        usarCodigo(c) { c = String(c || '').trim().toUpperCase(); const m = c.match(/CONVITE=([A-Z0-9]+)/); if (m)
            c = m[1]; if (c) {
            pendente(c);
            abrirConvite();
        } },
        async enviarJa() { for (let i = 0; i < 20 && ocupado; i++)
            await new Promise(ok => setTimeout(ok, 300)); clearTimeout(timer); return enviar(); }, abrirCampanha,
        async listarCampanhas() { if (!user())
            return []; const c = await sb(), { data } = await c.from('campanhas').select('id,nome,atualizado_em').order('atualizado_em', { ascending: false }); return data || []; },
    };
})();
