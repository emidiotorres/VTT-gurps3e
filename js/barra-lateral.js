"use strict";
/* Barra lateral do Tabuleiro (1.42) e atalhos do teclado.
   - A barra fica à esquerda do mapa só com ícones; ao passar o mouse ela se abre por cima do mapa e mostra os nomes e as teclas.
   - Os botões não são novos: montar() acha os que cada parte do app já põe no alto do mapa (combat, efeitos-mapa, papel, limpar-campo,
     mesa-viva) e passa os mesmos data-* para a barra. Assim quem não tem uma ferramenta (o Jogador, por exemplo) também não a vê aqui.
   - As guias da Mesa (Seleção, Campanha, Sons, Personagem…), os Mapas da campanha e a Grade abrem uma janela ao lado da barra.
     Clicar num token abre a Seleção. Os dados aparecem no canto do mapa quando alguém rola, ou sempre (botão Dados).
   - Os atalhos valem só no Tabuleiro, fora de campos de texto e janelas; cada pessoa troca as teclas (ficam neste navegador). */
const BarraLateral = (function () {
    const GRUPOS = [
        [{ id: 'mover', ic: '✋', n: 'Mover', t: 'M', acha: '[data-tt="tool"][data-v="mover"],[data-ef="ferr"][data-v="mover"]' },
            { id: 'regua', ic: '📏', n: 'Régua', t: 'R', acha: '[data-tt="tool"][data-v="regua"],[data-ef="ferr"][data-v="regua"]' },
            { id: 'area', ic: '✨', n: 'Área', t: 'A', acha: '[data-tt="tool"][data-v="area"],[data-ef="ferr"][data-v="area"]' },
            { id: 'nevoa', ic: '🌫', n: 'Névoa', t: 'N', acha: '[data-tt="tool"][data-v="nevoa"]' }],
        [{ id: 'eu', ic: '👤', n: 'Personagem', t: 'I', guia: true },
            { id: 'alvo', ic: '📍', n: 'Seleção', t: 'S', guia: true, dica: 'O token escolhido: PV, defesas e distâncias' },
            { id: 'tre', ic: '🏹', n: 'Alvos', t: 'V', guia: true },
            { id: 'camp', ic: '⚜', n: 'Campanha', t: 'K', guia: true, dica: 'NPCs, handouts e Biblioteca' },
            { id: 'ach', ic: '📜', n: 'Achados', t: 'J', guia: true, dica: 'O que o Mestre mostrou' },
            { id: 'som', ic: '🔊', n: 'Sons', t: 'O', guia: true },
            { id: 'rol', ic: '📋', n: 'Rolagens', t: 'L', guia: true },
            { id: 'dados', ic: '🎲', n: 'Dados', t: 'P', propria: true, dica: 'Deixar os dados sempre à vista no canto' }],
        [{ id: 'mapas', ic: '🖼', n: 'Mapas da campanha', c: 'Mapas', t: 'C', propria: true, dica: 'Abrir outro mapa, salvar este ou trocar a imagem' },
            { id: 'grade', ic: '⚙', n: 'Grade', t: 'G', propria: true, dica: 'Tamanho do hex, colunas, linhas e opacidade' },
            { id: 'limpar', ic: '🧹', n: 'Limpar campo', c: 'Limpar', t: '', acha: '[data-lc="abrir"]' },
            { id: 'desfazer', ic: '↩', n: 'Desfazer limpeza', c: 'Desfazer', t: '', acha: '[data-lc="desfazer"]' },
            { id: 'trazer', ic: '👥', n: 'Trazer personagens', c: 'Trazer', t: '', acha: '[data-lc="trazer"]' }],
        [{ id: 'escondido', ic: '🔒', n: 'Rolar escondido', c: 'Escondido', t: 'E', propria: true, dica: 'As suas rolagens não aparecem para os jogadores' },
            { id: 'tv', ic: '📺', n: 'Tela da TV', c: 'TV', t: '', acha: '[data-mv="tv"]' },
            { id: 'encerrar', ic: '⏹', n: 'Encerrar sessão', c: 'Encerrar', t: '', acha: '[data-ctl="fechar"]' }],
        [{ id: 'foco', ic: '👁', n: 'Só o mapa', t: 'F', propria: true, dica: 'Esconde o menu e o cabeçalho; Esc volta' },
            { id: 'atalhos', ic: '⚙', n: 'Atalhos e ajuda', c: 'Ajuda', t: '?', propria: true, dica: 'Ver e trocar as teclas' }]
    ];
    /* atalhos sem botão na barra: o botão fica em outro lugar do Tabuleiro */
    const SOLTOS = [
        { id: 'mais', n: 'Aumentar zoom', t: '+', acha: '.tt-zoom [data-v="1"]', repete: true },
        { id: 'menos', n: 'Diminuir zoom', t: '-', acha: '.tt-zoom [data-v="-1"]', repete: true },
        { id: 'turno', n: 'Próximo turno', t: 'T', acha: '.pl-ordem [data-mact="next"]' },
        { id: 'rolar', n: 'Rolar 3d6', t: 'D', acha: '#mesaDice [data-dice="roll"][data-e="3d6"]' },
        { id: 'ocultar', n: 'Esconder ou mostrar o token escolhido', t: 'H', acha: '[data-mv="oculto"]' }
    ];
    const NA_BARRA = GRUPOS.flat(), TODAS = NA_BARRA.concat(SOLTOS), SEM_TECLA = ['encerrar', 'desfazer', 'trazer'];
    const doMestre = () => papel !== 'jogador', SO_MESTRE = ['nevoa', 'limpar', 'escondido', 'ocultar', 'camp', 'som'], SO_JOGADOR = ['eu', 'tre', 'ach'];
    const configuraveis = () => TODAS.filter(a => !SEM_TECLA.includes(a.id) && !(doMestre() ? SO_JOGADOR : SO_MESTRE).includes(a.id));
    /* ---------- O que fica guardado neste navegador ---------- */
    const CHAVE = 'gurps3e.tabuleiro.v1';
    let pref = { teclas: {}, dados: false };
    try {
        const p = JSON.parse(localStorage.getItem(CHAVE));
        if (p && typeof p === 'object')
            pref = { teclas: p.teclas && typeof p.teclas === 'object' ? p.teclas : {}, dados: p.dados === true };
    }
    catch (e) { }
    const TOQUE = matchMedia('(pointer:coarse)'), GAVETA = matchMedia('(max-width:900px) and (min-height:501px), (max-width:900px) and (pointer:fine)'); // GAVETA: as janelas sobem de baixo
    const guardar = () => { try {
        localStorage.setItem(CHAVE, JSON.stringify(pref));
    }
    catch (e) { } };
    const tecla = (a) => typeof pref.teclas[a.id] === 'string' ? pref.teclas[a.id] : a.t;
    /* a janela aberta: Mapas ou Grade (janela) passam na frente da guia de cada papel e, ao fechar, ela volta */
    const guia = { jogador: 'eu', mestre: '', '': '' };
    let aberta = false, janela = '', foco = false, espera = 0, selVista, guias = [], vista = '', xMapa = null;
    const qual = () => janela || (guias.some(g => g.k === guia[papel || '']) ? guia[papel || ''] : '');
    const raiz = () => $('mesaView'), barra = () => document.querySelector('#mesaView .lt-barra');
    const noTabuleiro = () => document.body.dataset.view === 'mesa' && document.body.dataset.tv !== '1' && raiz().classList.contains('palco');
    const esc1 = () => document.querySelector('#mvBarra [data-mv="esc"]');
    const nomeDe = (a) => a.id === 'mapas' && !doMestre() ? 'Imagem de fundo' : a.n;
    /* ---------- Miniaturas: a imagem do mapa é grande, então cada uma é reduzida uma vez só ---------- */
    const minis = new Map();
    function miniatura(m, img) {
        const k = m.id + ':' + String(m.bg).length + ':' + String(m.bg).slice(-24);
        if (minis.has(k)) {
            img.src = minis.get(k);
            return;
        }
        const g = new Image();
        g.onload = () => {
            const c = document.createElement('canvas'), z = Math.max(220 / g.width, 124 / g.height);
            c.width = 220;
            c.height = 124;
            c.getContext('2d').drawImage(g, (220 - g.width * z) / 2, (124 - g.height * z) / 2, g.width * z, g.height * z);
            minis.set(k, c.toDataURL('image/jpeg', .72));
            img.src = minis.get(k);
        };
        g.src = m.bg;
    }
    /* ---------- Montagem (chamada pelo palco a cada desenho da Mesa) ---------- */
    function botao(a, de, novo = false) {
        const at = de ? [...de.attributes].filter(x => x.name.startsWith('data-') && x.name !== 'data-armed' || x.name === 'aria-pressed').map(x => ` ${x.name}="${esc(x.value)}"`).join('') : '';
        const n = a.id === 'trazer' && de ? de.textContent.trim() : nomeDe(a), t = tecla(a), dica = (de && de.title) || a.dica || '';
        return `<button type="button" class="lt-b${novo ? ' novo' : ''}" data-lt="${a.id}"${at} title="${esc(n + (t ? ` (${t})` : '') + (dica ? ': ' + dica : '') + (novo ? ' (novidade)' : ''))}" aria-label="${esc(n)}"><i class="lt-ic" aria-hidden="true">${a.ic}</i><span>${esc(n)}</span><small class="lt-cu" aria-hidden="true">${esc(a.id === 'mapas' && !doMestre() ? 'Fundo' : a.c || a.n)}</small>${t && !SEM_TECLA.includes(a.id) ? `<kbd>${esc(t)}</kbd>` : ''}</button>`;
    }
    function janelaMapas(salvar, fundo, tirar) {
        const L = doMestre() && Array.isArray(masterProfile().mapas) ? masterProfile().mapas : [], G = TT.st();
        const acao = (b, txt) => { if (!b)
            return ''; const c = b.cloneNode(true); c.className = 'btn sm'; if (txt)
            c.textContent = txt; return c.outerHTML; };
        return `<h3>${doMestre() ? `Mapas da campanha <small>${L.length}</small>` : 'Imagem de fundo'}</h3>
      ${L.length ? `<div class="lt-mapas">${L.map(m => `<button type="button" class="lt-mapa${G.campMap === m.id ? ' on' : ''}" ${G.campMap === m.id ? 'aria-current="true"' : `data-mapa="abrir" data-id="${esc(m.id)}"`} title="${esc(m.nome)}"><img alt="" data-ltmini="${esc(m.id)}"><span>${esc(m.nome)}</span></button>`).join('')}</div>`
            : doMestre() ? '<p class="hint">Nenhum mapa guardado. Ponha uma imagem de fundo e salve na campanha.</p>' : ''}
      <div class="lt-acoes">${acao(salvar, salvar && /Atualizar/.test(salvar.textContent) ? '💾 Atualizar o mapa aberto' : '💾 Salvar este mapa na campanha')}${acao(fundo)}${acao(tirar)}</div>`;
    }
    function montar(gs, dados, selNome) {
        guias = gs;
        // escolheu outro token: a janela mostra o token. Ao abrir a Mesa, o que já estava escolhido não abre nada
        if (selVista !== undefined && selNome && selNome !== selVista) {
            guia[papel || ''] = 'alvo';
            janela = '';
        }
        selVista = selNome;
        const root = raiz(), mesa = root.querySelector('.mesa.tt'), main = mesa && mesa.querySelector('.tt-main');
        if (!main)
            return;
        const bar = main.querySelector('.tt-bar');
        if (!bar)
            return;
        juntarCabecalho();
        const mv = $('mvBarra'), acha = (s) => bar.querySelector(s) || (mv && mv.querySelector(s));
        const pop = bar.querySelector('.tt-pop'), salvar = bar.querySelector('[data-mapa="salvar"]'), fundo = bar.querySelector('[data-tt="bg"]'), tirar = bar.querySelector('[data-tt="bgdel"]');
        const tem = (a) => a.id === 'mapas' ? !!fundo : a.id === 'grade' ? !!pop : a.id === 'escondido' ? !!esc1() : a.guia ? gs.some(g => g.k === a.id) : a.propria || !!acha(a.acha);
        const lat = document.createElement('nav');
        lat.className = 'lt-barra' + (aberta ? ' aberta' : '');
        lat.setAttribute('aria-label', 'Ferramentas do Tabuleiro');
        lat.innerHTML = GRUPOS.map(g => g.filter(tem).map(a => botao(a, a.propria || a.guia ? null : acha(a.acha), gs.some(g => g.k === a.id && g.novo))).join('')).filter(Boolean).join('<hr>');
        const jan = document.createElement('div');
        jan.className = 'lt-janela mc-painel';
        jan.hidden = true;
        if ((janela === 'mapas' && !fundo) || (janela === 'grade' && !pop))
            janela = '';
        if (janela === 'mapas') {
            jan.classList.add('mc-mapas');
            jan.innerHTML = janelaMapas(salvar, fundo, tirar);
            const L = masterProfile().mapas || [];
            jan.querySelectorAll('[data-ltmini]').forEach(i => miniatura(L.find(m => m.id === i.dataset.ltmini), i));
        }
        else if (janela === 'grade') {
            jan.innerHTML = '<h3>Grade</h3>';
            jan.appendChild(pop);
        }
        // as guias ficam todas na página (outras partes do app completam os cartões), só a escolhida aparece
        const secoes = gs.map(g => {
            const s = document.createElement('section');
            s.className = 'lt-janela lt-guia';
            s.dataset.aba = g.k;
            s.setAttribute('aria-label', g.n);
            s.innerHTML = `<header><h3>${esc(g.n)}</h3><button type="button" class="x" data-ltx aria-label="Fechar">×</button></header><div class="lt-rola"></div>`;
            g.cartoes.forEach(c => s.lastElementChild.appendChild(c));
            s.hidden = qual() !== g.k;
            if (!s.hidden) {
                s.lastElementChild.classList.add('pl-conteudo');
                s.lastElementChild.dataset.aba = g.k;
            }
            return s;
        });
        const canto = document.createElement('div');
        canto.className = 'lt-dados pl-dados';
        canto.append(...dados);
        const fecha = document.createElement('button');
        fecha.type = 'button';
        fecha.className = 'x lt-dx';
        fecha.dataset.ltdx = '';
        fecha.setAttribute('aria-label', 'Fechar os dados');
        fecha.textContent = '×';
        canto.append(fecha); // só no toque
        jan.hidden = !janela;
        // no alto do mapa sobra só o que não é ferramenta (a vez, para o Jogador); o zoom vai para o canto de baixo
        const zoom = bar.querySelector('.tt-zoom');
        if (zoom)
            main.appendChild(zoom);
        bar.querySelectorAll('.seg,.btn,.tt-cfg').forEach(x => x.remove());
        if (!bar.children.length)
            bar.remove();
        if (vista !== qual())
            [jan, ...secoes].forEach(j => j.classList.toggle('entra', !j.hidden)); // só ao abrir, não a cada desenho da Mesa
        mesa.prepend(lat, jan, ...secoes);
        mesa.append(canto);
        mesa.classList.toggle('com-janela', !janela && !!qual());
        mesa.classList.toggle('com-dados', pref.dados);
        document.body.classList.toggle('lt-foco', foco);
        marcar();
    }
    /* a linha "ao vivo" divide a linha com o título e as guias: sobra mais altura para o mapa */
    function juntarCabecalho() {
        const mv = $('mvBarra'), head = document.querySelector('#mesaView.palco .mesa-head'), seg = head && head.querySelector('.seg');
        if (mv && seg && mv.parentElement !== head)
            seg.before(mv);
    }
    function marcar() {
        const b = barra();
        if (!b)
            return;
        const e = esc1();
        const liga = { mapas: janela === 'mapas', grade: janela === 'grade', escondido: !!e && e.checked, dados: pref.dados, foco };
        guias.forEach(g => liga[g.k] = qual() === g.k);
        Object.keys(liga).forEach(k => { const x = b.querySelector(`[data-lt="${k}"]`); if (x)
            x.setAttribute('aria-pressed', String(liga[k])); });
    }
    /* a mesa ao vivo redesenhou a linha dela sozinha (alguém entrou, a conexão caiu…) */
    function sincronizar() {
        if (!noTabuleiro() || !barra())
            return;
        juntarCabecalho();
        if (!!esc1() !== !!barra().querySelector('[data-lt="escondido"]')) {
            redesenhar();
            return;
        }
        marcar();
    }
    const redesenhar = () => { if ($('ttMap'))
        ttRender();
    else if (typeof MesaViva !== 'undefined' && MesaViva)
        MesaViva.redesenhar(); };
    /* quem usa a barra pelo teclado (Tab) não perde o lugar quando a Mesa é redesenhada */
    const mapa = () => $('ttMap') || $('mvMap');
    function antes() {
        xMapa = mapa() ? mapa().getBoundingClientRect().left : null;
        const f = document.activeElement;
        return f && f.matches && f.matches('.lt-barra .lt-b:focus-visible') ? f.dataset.lt : '';
    }
    function depois(id) {
        const b = id && document.querySelector(`.lt-barra [data-lt="${id}"]`);
        if (b)
            b.focus();
        if (vista !== qual() && xMapa !== null) {
            const x = xMapa;
            queueMicrotask(() => segurarMapa(x));
        } // depois de ttRender() repor a rolagem
        vista = qual();
    }
    /* abrir ou fechar a janela não tira o mapa do lugar; só anda o preciso para o token escolhido não ficar debaixo dela */
    function segurarMapa(x) {
        const m = mapa(), w = m && m.parentElement;
        if (!w)
            return;
        w.scrollLeft += m.getBoundingClientRect().left - x;
        const j = document.querySelector('.lt-guia:not([hidden])'), t = m.querySelector('.token.sel');
        if (!j || !t)
            return;
        if (GAVETA.matches) {
            const f = t.getBoundingClientRect().bottom + 26 - j.getBoundingClientRect().top;
            if (f > 0)
                w.scrollTop += f;
            return;
        }
        const falta = j.getBoundingClientRect().right + 14 - t.getBoundingClientRect().left;
        if (falta > 0)
            w.scrollLeft -= falta;
    }
    /* ---------- Abrir ao passar o mouse ---------- */
    function abrir(v) { clearTimeout(espera); espera = 0; if (aberta === v)
        return; aberta = v; const b = barra(); if (b)
        b.classList.toggle('aberta', v); }
    document.addEventListener('pointerover', ev => {
        if (ev.pointerType === 'touch' || !(ev.target instanceof Element))
            return;
        if (!ev.target.closest('.lt-barra')) { // redesenhar a Mesa debaixo do ponteiro também dispara este evento: vale a posição
            const r = (aberta || espera) && barra() ? barra().getBoundingClientRect() : null;
            if (r && !(ev.clientX >= r.left && ev.clientX <= r.right && ev.clientY >= r.top && ev.clientY <= r.bottom))
                abrir(false);
            return;
        }
        if (!aberta && !espera && !janela)
            espera = window.setTimeout(() => abrir(true), 110); // só passar por cima, a caminho do mapa, não abre
    });
    document.documentElement.addEventListener('pointerleave', () => abrir(false));
    document.addEventListener('focusin', ev => { const t = ev.target; if (t instanceof Element) {
        if (t.matches('.lt-barra .lt-b:focus-visible')) {
            if (!janela)
                abrir(true);
        }
        else if (aberta && !document.querySelector('.lt-barra:hover'))
            abrir(false);
    } });
    /* ---------- Ações da própria barra ---------- */
    function fazer(id) {
        if (guias.some(g => g.k === id)) {
            const p = papel || '';
            guia[p] = !janela && guia[p] === id ? '' : id;
            janela = '';
            redesenhar();
        }
        else if (id === 'mapas' || id === 'grade') {
            janela = janela === id ? '' : id;
            abrir(false);
            redesenhar();
        }
        else if (id === 'dados') {
            if (GAVETA.matches && qual()) {
                pref.dados = true;
                guia[papel || ''] = '';
            } // no celular os dados e a janela disputam o mesmo lugar
            else
                pref.dados = !pref.dados;
            guardar();
            document.body.classList.remove('lt-rolou');
            redesenhar();
        }
        else if (id === 'foco') {
            foco = !foco;
            document.body.classList.toggle('lt-foco', foco);
            marcar();
            if (foco)
                toast(TOQUE.matches ? 'Só o mapa. Toque de novo no olho para voltar.' : 'Só o mapa. Esc volta ao normal.');
        }
        else if (id === 'escondido') {
            const e = esc1();
            if (e) {
                e.click();
                marcar();
                toast(e.checked ? 'As suas rolagens ficam escondidas dos jogadores.' : 'Os jogadores voltam a ver as suas rolagens.');
            }
        }
        else if (id === 'atalhos')
            abrirAtalhos();
    }
    document.addEventListener('click', ev => {
        if (ev.target.closest('[data-ltx]')) {
            guia[papel || ''] = '';
            redesenhar();
            return;
        }
        if (ev.target.closest('[data-ltdx]')) {
            document.body.classList.remove('lt-rolou');
            if (!(GAVETA.matches && qual())) {
                pref.dados = false;
                guardar();
            }
            redesenhar();
            return;
        }
        const b = ev.target.closest('.lt-barra [data-lt]');
        if (!b)
            return;
        const a = NA_BARRA.find(x => x.id === b.dataset.lt);
        if (a && (a.propria || a.guia))
            fazer(a.id);
    });
    // abrir um mapa fecha a janela (antes de a Mesa ser redesenhada); clicar fora também
    document.addEventListener('click', ev => { if (ev.target.closest('.lt-mapa[data-mapa="abrir"]'))
        janela = ''; }, true);
    document.addEventListener('pointerdown', ev => { if (janela && ev.target instanceof Element && !ev.target.closest('.lt-janela:not(.lt-guia),.lt-barra,dialog,.toast'))
        fecharJanela(); }, true);
    function fecharJanela() {
        janela = '';
        const j = document.querySelector('.lt-janela:not(.lt-guia)');
        if (j)
            j.hidden = true;
        const m = document.querySelector('#mesaView .mesa.tt');
        if (m) {
            m.classList.toggle('com-janela', !!qual());
            m.querySelectorAll('.lt-guia').forEach(s => { s.hidden = s.dataset.aba !== qual(); });
        }
        vista = qual();
        marcar();
    }
    /* ---------- Dados: aparecem no canto do mapa por alguns segundos ---------- */
    let some = 0;
    const _td = DiceTray.throwDice;
    DiceTray.throwDice = function (v) {
        _td.call(this, v);
        if ((pref.dados && !(GAVETA.matches && qual())) || !noTabuleiro())
            return;
        document.body.classList.add('lt-rolou');
        clearTimeout(some);
        some = window.setTimeout(() => document.body.classList.remove('lt-rolou'), 7000);
    };
    /* ---------- Teclado ---------- */
    const normal = (k) => k.length === 1 && k.trim() ? k.toLocaleUpperCase('pt-BR') : '';
    const digitando = (el) => !!el && (el.matches('textarea,select,[contenteditable=""],[contenteditable="true"]') || (el.matches('input') && !['checkbox', 'radio', 'button', 'range'].includes(el.type)));
    document.addEventListener('keydown', ev => {
        if (ev.defaultPrevented || ev.ctrlKey || ev.altKey || ev.metaKey || ev.isComposing || !noTabuleiro())
            return;
        if (document.querySelector('dialog[open]') || digitando(document.activeElement))
            return;
        if (ev.key === 'Escape') {
            if (janela)
                fecharJanela();
            else if (qual() && !$('mgBarra')) {
                guia[papel || ''] = '';
                redesenhar();
            }
            else if (foco && !$('mgBarra'))
                fazer('foco');
            return;
        }
        let k = normal(ev.key);
        if (!k)
            return;
        const L = configuraveis();
        let a = L.find(x => tecla(x) === k);
        if (!a && k === '=')
            a = L.find(x => tecla(x) === '+'); // o + sem o Shift
        if (!a || (ev.repeat && !a.repete))
            return;
        ev.preventDefault();
        if (a.propria || a.guia) {
            if (document.querySelector(`.lt-barra [data-lt="${a.id}"]`))
                fazer(a.id);
            return;
        }
        const b = NA_BARRA.includes(a) ? document.querySelector(`.lt-barra [data-lt="${a.id}"]`) : raiz().querySelector(a.acha);
        if (b)
            b.click();
        else if (a.id === 'ocultar')
            toast('Escolha um token primeiro.');
    });
    /* ---------- Janela dos atalhos ---------- */
    const dlg = document.createElement('dialog');
    dlg.id = 'atalhosDialog';
    dlg.className = 'mu-dlg';
    dlg.setAttribute('aria-label', 'Atalhos do teclado');
    document.body.appendChild(dlg);
    let ouvindo = '', aviso = '';
    function pintarAtalhos() {
        const ajuda = document.querySelector('#mesaView .tt-hint');
        const teclas = `<p>Clique numa tecla e aperte a nova. Os atalhos valem no Tabuleiro e ficam guardados neste navegador.</p>
      <ul class="lt-teclas">${configuraveis().map(a => `<li><span>${esc(nomeDe(a))}</span><button type="button" class="lt-tecla${ouvindo === a.id ? ' ouvindo' : ''}" data-lta="trocar" data-id="${a.id}" aria-label="Trocar a tecla de ${esc(nomeDe(a))}">${ouvindo === a.id ? 'Aperte…' : esc(tecla(a)) || '—'}</button></li>`).join('')}</ul>
      <p class="hint" role="status">${esc(aviso || 'Com a tecla em espera: Backspace deixa sem atalho e Esc desiste.')}</p>
      <div class="cl-row"><button type="button" class="btn ghost" data-lta="padrao">Voltar às teclas de fábrica</button></div>`;
        const uso = ajuda ? `<p class="hint">${ajuda.innerHTML}</p>` : '', cab = t => `<div class="dlg-head"><h2 tabindex="-1" autofocus>${t}</h2><button type="button" class="x" data-lta="fechar" aria-label="Fechar">×</button></div>`;
        dlg.innerHTML = TOQUE.matches // no toque, o mapa vem primeiro; as teclas ficam para quem liga um teclado
            ? `${cab('Como usar o mapa')}<div class="cl-body"><ul><li>Arraste o fundo para andar pelo mapa.</li><li>Junte ou afaste dois dedos para mudar o zoom.</li><li>Toque num token para ver os dados dele; arraste para mover.</li></ul>${uso}
        <details${ouvindo || aviso ? ' open' : ''}><summary>Atalhos de um teclado ligado ao aparelho</summary>${teclas}</details></div>`
            : `${cab('Atalhos do teclado')}<div class="cl-body">${teclas}${uso ? `<h3>Como usar o mapa</h3>${uso}` : ''}</div>`;
    }
    function abrirAtalhos() { ouvindo = aviso = ''; abrir(false); pintarAtalhos(); if (!dlg.open) {
        if (dlg.showModal)
            dlg.showModal();
        else
            dlg.setAttribute('open', '');
    } }
    dlg.addEventListener('click', ev => {
        const b = ev.target.closest('[data-lta]');
        if (!b)
            return;
        const a = b.dataset.lta;
        if (a === 'fechar') {
            dlg.close();
            return;
        }
        if (a === 'trocar') {
            ouvindo = ouvindo === b.dataset.id ? '' : b.dataset.id;
            aviso = '';
        }
        else if (a === 'padrao') {
            pref.teclas = {};
            guardar();
            ouvindo = '';
            aviso = 'As teclas de fábrica voltaram.';
        }
        const id = ouvindo;
        pintarAtalhos();
        if (id)
            dlg.querySelector(`[data-id="${id}"]`).focus();
    });
    dlg.addEventListener('keydown', ev => {
        if (!ouvindo || ev.key === 'Tab' || ['Shift', 'Control', 'Alt', 'AltGraph', 'Meta', 'CapsLock'].includes(ev.key))
            return;
        ev.preventDefault();
        ev.stopPropagation();
        const a = TODAS.find(x => x.id === ouvindo), k = normal(ev.key);
        if (ev.key === 'Escape') {
            ouvindo = '';
            aviso = '';
        }
        else if (ev.key === 'Backspace' || ev.key === 'Delete') {
            pref.teclas[a.id] = '';
            ouvindo = '';
            aviso = `${nomeDe(a)} ficou sem atalho.`;
        }
        else if (!k || ev.ctrlKey || ev.altKey || ev.metaKey)
            aviso = 'Use uma letra, um número ou um sinal, sem Ctrl nem Alt.';
        else {
            const outra = configuraveis().find(x => x !== a && tecla(x) === k);
            if (outra)
                pref.teclas[outra.id] = '';
            pref.teclas[a.id] = k;
            ouvindo = '';
            aviso = `${nomeDe(a)}: ${k}.${outra ? ` ${nomeDe(outra)} usava essa tecla e ficou sem atalho.` : ''}`;
        }
        guardar();
        const id = a.id;
        pintarAtalhos();
        dlg.querySelector(`[data-id="${id}"]`).focus();
    });
    dlg.addEventListener('close', () => { ouvindo = ''; if (noTabuleiro())
        redesenhar(); }); // as teclas novas aparecem na barra
    return { montar, sincronizar, antes, depois };
})();
