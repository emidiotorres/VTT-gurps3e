"use strict";
/* Nome de usuário e convite pelo nome. Precisa do supabase/usuarios.sql; sem ele, nada disto aparece e o link continua valendo.
   Todos:   cada conta escolhe um @nome (ao criar a conta, no Início ou na janela da nuvem).
   Mestre:  na janela Jogadores, procura pelo nome e convida; vê quem ainda não respondeu.
   Jogador: o convite aparece no Início, na janela da nuvem e como número no botão da nuvem. Aceitar segue o caminho do link (convite.ts). */
const Usuarios = (function () {
    if (typeof Nuvem === 'undefined' || !Nuvem)
        return null;
    const DESEJO_KEY = 'gurps3e.usuario.desejado'; // o nome escrito ao criar a conta, até a conta entrar
    const REGRA = 'De 3 a 20 letras sem acento, números ou _, começando por letra.';
    const ERROS = { usuario_invalido: REGRA, usuario_ocupado: 'Esse nome já tem dono. Escolha outro.', usuario_nao_existe: 'Ninguém usa esse nome. Confira com o jogador.', sou_eu: 'Esse é você.',
        ja_na_campanha: 'Esse jogador já está na campanha.', convites_demais: 'Há convites demais esperando. Cancele algum antes.', nao_e_mestre: 'Só o Mestre desta campanha pode convidar.' };
    let ligado = false; // o banco tem as funções?
    let meu = null, convites = [], enviados = null, enviadosDe = null, vistos = new Set();
    let trocando = false, termo = '', achados = null, espera = null, busca = 0;
    const erro = e => { const k = Object.keys(ERROS).find(x => (e.message || '').includes(x)); return k ? ERROS[k] : 'Não deu certo agora: ' + e.message; };
    const rpc = async (nome, args) => { try {
        const c = await Cloud.client();
        return await c.rpc(nome, args);
    }
    catch (e) {
        return { data: null, error: { message: 'sem conexão com a nuvem', code: '' } };
    } };
    const limpo = s => String(s || '').trim().replace(/^@/, '').toLowerCase();
    /* ================= Todos: o meu nome ================= */
    const nomeHtml = () => meu && !trocando
        ? `<p class="us-meu">Seu nome de usuário é <b>@${esc(meu)}</b>. <button type="button" class="cl-link" data-us="trocar">Trocar</button></p>`
        : `<form class="us-form" data-usform="nome"><label>Nome de usuário<input name="usuario" value="${esc(meu || '')}" maxlength="21" placeholder="ex.: bran_ruivo" autocomplete="off" autocapitalize="none" spellcheck="false" required></label><button class="btn primary">Salvar nome</button>${meu ? '<button type="button" class="btn ghost" data-us="trocar">Cancelar</button>' : ''}
      <p class="hint">Com ele, o Mestre chama você para a campanha sem precisar de link. ${REGRA}</p></form>`;
    async function definir(nome) {
        const { data, error } = await rpc('definir_usuario', { nome: limpo(nome) });
        if (error) {
            toast(erro(error));
            return false;
        }
        meu = data;
        trocando = false;
        toast(`Pronto, você é @${meu}.`);
        pintar();
        return true;
    }
    /* ================= Jogador: convites recebidos ================= */
    const convitesHtml = () => convites.map(v => `<div class="us-convite"><span><b>✦ ${esc(v.nome || 'Campanha')}</b><small>${v.usuario_mestre ? '@' + esc(v.usuario_mestre) : v.mestre ? 'O Mestre ' + esc(v.mestre) : 'O Mestre'} chamou você para a campanha</small></span>
    <span class="us-btns"><button type="button" class="btn primary" data-us="aceitar" data-id="${esc(v.id)}">Aceitar</button><button type="button" class="btn ghost" data-us="recusar" data-id="${esc(v.id)}">Recusar</button></span></div>`).join('');
    async function lerConvites() {
        if (!ligado || !Cloud.user)
            return;
        const quem = Cloud.user.id, { data, error } = await rpc('meus_convites');
        if (error || !Cloud.user || Cloud.user.id !== quem)
            return;
        const novos = data.filter(v => !vistos.has(v.id + v.criado_em));
        novos.forEach(v => vistos.add(v.id + v.criado_em));
        const mudou = JSON.stringify(data) !== JSON.stringify(convites);
        convites = data;
        if (novos.length)
            toast(novos.length === 1 ? `Você foi chamado para a campanha ${novos[0].nome || 'sem nome'}. Veja no Início.` : `Você tem ${novos.length} convites para campanhas. Veja no Início.`);
        if (mudou)
            pintar();
    }
    /* ================= Mestre: convidar ================= */
    /* convite.ts deixa um lugar vazio (.us-convidar) na janela Jogadores e na guia Personagens; aqui ele é preenchido */
    const achadosHtml = () => achados === null ? '' : !achados.length ? '<p class="hint">Ninguém com esse começo de nome. O jogador precisa ter conta e nome de usuário.</p>'
        : `<ul class="cl-list us-lista">${achados.map(u => {
            const ja = (enviados || []).find(x => x.usuario === u && !x.recusado);
            return `<li><span class="cl-nm"><b>@${esc(u)}</b></span>${ja ? '<small>já convidado</small>' : `<button type="button" class="btn primary" data-us="convidar" data-nome="${esc(u)}">Convidar</button>`}</li>`;
        }).join('')}</ul>`;
    const enviadosHtml = () => !enviados || !enviados.length ? '' : `<ul class="cl-list us-lista">${enviados.map(v => `<li><span class="cl-nm"><b>@${esc(v.usuario || 'sem nome')}</b><small>${v.recusado ? 'recusou o convite' : 'convidado, ainda não respondeu'}</small></span>${v.recusado && v.usuario ? `<button type="button" class="btn" data-us="convidar" data-nome="${esc(v.usuario)}">Convidar de novo</button>` : ''}<button type="button" class="btn ghost" data-us="cancelar" data-id="${esc(v.id)}">${v.recusado ? 'Tirar da lista' : 'Cancelar'}</button></li>`).join('')}</ul>`;
    function pintarConvidar() {
        document.querySelectorAll('.us-convidar').forEach(el => {
            const on = ligado && !!Nuvem.campanhaMestre;
            el.hidden = !on;
            if (!on) {
                el.innerHTML = '';
                return;
            }
            if (!el.firstChild)
                el.innerHTML = `<label class="us-busca">Convidar pelo nome de usuário<input data-usbusca maxlength="21" placeholder="@nome do jogador" autocomplete="off" autocapitalize="none" spellcheck="false"></label><div data-usachados aria-live="polite"></div><div data-usenviados></div>`;
            const i = el.querySelector('[data-usbusca]');
            if (i !== document.activeElement && i.value !== termo)
                i.value = termo;
            el.querySelector('[data-usachados]').innerHTML = achadosHtml();
            el.querySelector('[data-usenviados]').innerHTML = enviadosHtml();
        });
        if (ligado && Nuvem.campanhaMestre && enviadosDe !== Nuvem.campanhaMestre && document.querySelector('.us-convidar'))
            lerEnviados();
    }
    async function lerEnviados() {
        const id = Nuvem.campanhaMestre;
        if (!ligado || !id)
            return;
        if (enviadosDe !== id)
            enviados = null;
        enviadosDe = id;
        const { data, error } = await rpc('convites_enviados', { campanha: id });
        if (error || enviadosDe !== id)
            return;
        enviados = data;
        pintarConvidar();
    }
    async function procurar() {
        const n = ++busca, q = limpo(termo);
        if (q.length < 3) {
            achados = null;
            pintarConvidar();
            return;
        }
        const { data, error } = await rpc('buscar_usuarios', { q });
        if (n !== busca)
            return; // já digitou outra coisa
        if (error) {
            toast(erro(error));
            return;
        }
        achados = data.map(x => x.usuario);
        pintarConvidar();
    }
    async function convidar(nome) {
        const { data, error } = await rpc('convidar_usuario', { campanha: Nuvem.campanhaMestre, nome });
        if (error) {
            toast(erro(error));
            return;
        }
        termo = '';
        achados = null;
        document.querySelectorAll('[data-usbusca]').forEach(i => { i.value = ''; });
        toast(`Convite enviado para @${data}. Ele aparece no site assim que o jogador entrar.`);
        await lerEnviados();
    }
    /* ================= Tela ================= */
    const box = document.createElement('section');
    box.className = 'us-inicio';
    box.setAttribute('aria-label', 'Convites e nome de usuário');
    box.hidden = true;
    const cards = document.querySelector('.papel-cards');
    if (cards)
        cards.insertAdjacentElement('beforebegin', box);
    function pintar() {
        const on = ligado && !!Cloud.user, b = $('cloudBtn');
        if (b) {
            if (on && convites.length) {
                b.dataset.convites = String(convites.length);
                b.setAttribute('aria-label', `Nuvem, ${convites.length} convite${convites.length > 1 ? 's' : ''}`);
            }
            else {
                delete b.dataset.convites;
                b.removeAttribute('aria-label');
            }
        }
        const campo = box.querySelector('input'), escrito = campo ? campo.value : '', foco = campo && campo === document.activeElement;
        box.innerHTML = on ? convitesHtml() + (meu ? '' : nomeHtml()) : '';
        box.hidden = !box.innerHTML;
        const novo = box.querySelector('input');
        if (novo && escrito)
            novo.value = escrito;
        if (novo && foco)
            novo.focus();
        Cloud.repintar();
        pintarConvidar();
    }
    async function entrou() {
        const quem = Cloud.user.id, { data, error } = await rpc('meu_usuario');
        if (!Cloud.user || Cloud.user.id !== quem)
            return;
        if (error)
            return; // banco sem o usuarios.sql, ou sem internet: tudo segue como antes
        ligado = true;
        meu = data || null;
        let desejo = null;
        try {
            desejo = localStorage.getItem(DESEJO_KEY);
            localStorage.removeItem(DESEJO_KEY);
        }
        catch (e) { }
        if (!meu && desejo)
            await definir(desejo);
        pintar();
        lerConvites();
    }
    Cloud.onUser(u => {
        ligado = false;
        meu = null;
        convites = [];
        enviados = null;
        enviadosDe = null;
        vistos = new Set();
        trocando = false;
        termo = '';
        achados = null;
        pintar();
        if (u)
            entrou();
    });
    document.addEventListener('input', ev => { if (!ev.target.matches('[data-usbusca]'))
        return; termo = ev.target.value; clearTimeout(espera); espera = setTimeout(procurar, 300); });
    document.addEventListener('keydown', ev => { if (ev.key === 'Enter' && ev.target.matches && ev.target.matches('[data-usbusca]') && limpo(termo)) {
        ev.preventDefault();
        convidar(limpo(termo));
    } });
    document.addEventListener('submit', ev => { const f = ev.target.closest('[data-usform]'); if (!f)
        return; ev.preventDefault(); definir(f.usuario.value); });
    document.addEventListener('click', async (ev) => {
        const b = ev.target.closest('[data-us]');
        if (!b)
            return;
        const a = b.dataset.us, id = b.dataset.id;
        if (a === 'trocar') {
            trocando = !trocando;
            pintar();
        }
        else if (a === 'convidar') {
            b.disabled = true;
            await convidar(b.dataset.nome);
            b.disabled = false;
        }
        else if (a === 'cancelar') {
            const { error } = await rpc('cancelar_convite', { convite: id });
            if (error)
                toast(erro(error));
            await lerEnviados();
        }
        else if (a === 'recusar') {
            if (!armed(b, 'Confirmar: recusar'))
                return;
            const { error } = await rpc('recusar_convite', { convite: id });
            if (error) {
                toast(erro(error));
                return;
            }
            convites = convites.filter(v => v.id !== id);
            pintar();
        }
        else if (a === 'aceitar') {
            const v = convites.find(x => x.id === id), cd = $('cloudDialog');
            if (cd.open)
                cd.close();
            if (v)
                Nuvem.aceitarConvite(v);
        }
    });
    // convite novo chega sem recarregar: confere ao voltar para a aba e a cada minuto com ela aberta
    const conferir = () => { if (document.visibilityState !== 'visible' || !ligado)
        return; lerConvites(); if (document.querySelector('.us-convidar'))
        lerEnviados(); };
    document.addEventListener('visibilitychange', conferir);
    setInterval(conferir, 60000);
    return {
        contaHtml: () => ligado ? convitesHtml() + nomeHtml() : '',
        desejar(nome) { try {
            localStorage.setItem(DESEJO_KEY, limpo(nome));
        }
        catch (e) { } },
        pintarConvidar, conferir,
    };
})();
