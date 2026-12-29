"use strict";
/* Barra lateral do Tabuleiro (1.42) e atalhos do teclado.
   - A barra fica à esquerda do mapa só com ícones; ao passar o mouse ela se abre por cima do mapa e mostra os nomes e as teclas.
   - Os botões não são novos: montar() acha os que cada parte do app já põe no alto do mapa (combat, efeitos-mapa, papel, limpar-campo,
     mesa-viva) e passa os mesmos data-* para a barra. Assim quem não tem uma ferramenta (o Jogador, por exemplo) também não a vê aqui.
   - Mapas da campanha e Grade abrem uma janela ao lado da barra.
   - Os atalhos valem só no Tabuleiro, fora de campos de texto e janelas; cada pessoa troca as teclas (ficam neste navegador). */
const BarraLateral = (function () {
    const GRUPOS = [
        [{ id: 'mover', ic: '✋', n: 'Mover', t: 'M', acha: '[data-tt="tool"][data-v="mover"],[data-ef="ferr"][data-v="mover"]' },
            { id: 'regua', ic: '📏', n: 'Régua', t: 'R', acha: '[data-tt="tool"][data-v="regua"],[data-ef="ferr"][data-v="regua"]' },
            { id: 'area', ic: '✨', n: 'Área', t: 'A', acha: '[data-tt="tool"][data-v="area"],[data-ef="ferr"][data-v="area"]' },
            { id: 'nevoa', ic: '🌫', n: 'Névoa', t: 'N', acha: '[data-tt="tool"][data-v="nevoa"]' }],
        [{ id: 'mapas', ic: '🖼', n: 'Mapas da campanha', t: 'C', propria: true, dica: 'Abrir outro mapa, salvar este ou trocar a imagem' },
            { id: 'grade', ic: '⚙', n: 'Grade', t: 'G', propria: true, dica: 'Tamanho do hex, colunas, linhas e opacidade' },
            { id: 'limpar', ic: '🧹', n: 'Limpar campo', t: '', acha: '[data-lc="abrir"]' },
            { id: 'desfazer', ic: '↩', n: 'Desfazer limpeza', t: '', acha: '[data-lc="desfazer"]' },
            { id: 'trazer', ic: '👥', n: 'Trazer personagens', t: '', acha: '[data-lc="trazer"]' }],
        [{ id: 'escondido', ic: '🔒', n: 'Rolar escondido', t: 'E', propria: true, dica: 'As suas rolagens não aparecem para os jogadores' },
            { id: 'tv', ic: '📺', n: 'Tela da TV', t: '', acha: '[data-mv="tv"]' },
            { id: 'encerrar', ic: '⏹', n: 'Encerrar sessão', t: '', acha: '[data-ctl="fechar"]' }],
        [{ id: 'painel', ic: '📖', n: 'Painel da direita', t: 'P', propria: true, dica: 'Mostrar ou esconder o painel da direita' },
            { id: 'foco', ic: '👁', n: 'Só o mapa', t: 'F', propria: true, dica: 'Esconde o menu e o cabeçalho; Esc volta' },
            { id: 'atalhos', ic: '⚙', n: 'Atalhos e ajuda', t: '?', propria: true, dica: 'Ver e trocar as teclas' }]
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
    const doMestre = () => papel !== 'jogador', SO_MESTRE = ['nevoa', 'limpar', 'escondido', 'ocultar'];
    const configuraveis = () => TODAS.filter(a => !SEM_TECLA.includes(a.id) && (doMestre() || !SO_MESTRE.includes(a.id)));
    /* ---------- O que fica guardado neste navegador ---------- */
    const CHAVE = 'gurps3e.tabuleiro.v1';
    let pref = { teclas: {}, painel: true };
    try {
        const p = JSON.parse(localStorage.getItem(CHAVE));
        if (p && typeof p === 'object')
            pref = { teclas: p.teclas && typeof p.teclas === 'object' ? p.teclas : {}, painel: p.painel !== false };
    }
    catch (e) { }
    const guardar = () => { try {
        localStorage.setItem(CHAVE, JSON.stringify(pref));
    }
    catch (e) { } };
    const tecla = (a) => typeof pref.teclas[a.id] === 'string' ? pref.teclas[a.id] : a.t;
    let aberta = false, janela = '', foco = false, espera = 0;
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
    function botao(a, de) {
        const at = de ? [...de.attributes].filter(x => x.name.startsWith('data-') && x.name !== 'data-armed' || x.name === 'aria-pressed').map(x => ` ${x.name}="${esc(x.value)}"`).join('') : '';
        const n = a.id === 'trazer' && de ? de.textContent.trim() : nomeDe(a), t = tecla(a), dica = (de && de.title) || a.dica || '';
        return `<button type="button" class="lt-b" data-lt="${a.id}"${at} title="${esc(n + (t ? ` (${t})` : '') + (dica ? ': ' + dica : ''))}" aria-label="${esc(n)}"><i class="lt-ic" aria-hidden="true">${a.ic}</i><span>${esc(n)}</span>${t && !SEM_TECLA.includes(a.id) ? `<kbd>${esc(t)}</kbd>` : ''}</button>`;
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
    function montar() {
        const root = raiz(), mesa = root.querySelector('.mesa.tt'), main = mesa && mesa.querySelector('.tt-main');
        if (!main)
            return;
        const bar = main.querySelector('.tt-bar');
        if (!bar)
            return;
        juntarCabecalho();
        const mv = $('mvBarra'), acha = (s) => bar.querySelector(s) || (mv && mv.querySelector(s));
        const pop = bar.querySelector('.tt-pop'), salvar = bar.querySelector('[data-mapa="salvar"]'), fundo = bar.querySelector('[data-tt="bg"]'), tirar = bar.querySelector('[data-tt="bgdel"]');
        const tem = (a) => a.id === 'mapas' ? !!fundo : a.id === 'grade' ? !!pop : a.id === 'escondido' ? !!esc1() : a.propria || !!acha(a.acha);
        const lat = document.createElement('nav');
        lat.className = 'lt-barra' + (aberta ? ' aberta' : '');
        lat.setAttribute('aria-label', 'Ferramentas do Tabuleiro');
        lat.innerHTML = GRUPOS.map(g => g.filter(tem).map(a => botao(a, a.propria ? null : acha(a.acha))).join('')).filter(Boolean).join('<hr>');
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
        jan.hidden = !janela;
        // no alto do mapa sobra só o que não é ferramenta (a vez, para o Jogador); o zoom vai para o canto de baixo
        const zoom = bar.querySelector('.tt-zoom');
        if (zoom)
            main.appendChild(zoom);
        bar.querySelectorAll('.seg,.btn,.tt-cfg').forEach(x => x.remove());
        if (!bar.children.length)
            bar.remove();
        mesa.prepend(lat, jan);
        mesa.classList.toggle('sem-painel', !pref.painel);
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
        const liga = { mapas: janela === 'mapas', grade: janela === 'grade', escondido: !!e && e.checked, painel: pref.painel, foco };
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
    function antes() { const f = document.activeElement; return f && f.matches && f.matches('.lt-barra .lt-b:focus-visible') ? f.dataset.lt : ''; }
    function depois(id) { const b = id && document.querySelector(`.lt-barra [data-lt="${id}"]`); if (b)
        b.focus(); }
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
        if (id === 'mapas' || id === 'grade') {
            janela = janela === id ? '' : id;
            abrir(false);
            redesenhar();
        }
        else if (id === 'painel') {
            pref.painel = !pref.painel;
            guardar();
            redesenhar();
        }
        else if (id === 'foco') {
            foco = !foco;
            document.body.classList.toggle('lt-foco', foco);
            marcar();
            if (foco)
                toast('Só o mapa. Esc volta ao normal.');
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
        const b = ev.target.closest('.lt-barra [data-lt]');
        if (!b)
            return;
        const a = NA_BARRA.find(x => x.id === b.dataset.lt);
        if (a && a.propria)
            fazer(a.id);
    });
    // abrir um mapa fecha a janela (antes de a Mesa ser redesenhada); clicar fora também
    document.addEventListener('click', ev => { if (ev.target.closest('.lt-mapa[data-mapa="abrir"]'))
        janela = ''; }, true);
    document.addEventListener('pointerdown', ev => { if (janela && ev.target instanceof Element && !ev.target.closest('.lt-janela,.lt-barra,dialog,.toast'))
        fecharJanela(); }, true);
    function fecharJanela() { janela = ''; const j = document.querySelector('.lt-janela'); if (j)
        j.hidden = true; marcar(); }
    /* ---------- Dados com o painel escondido: aparecem no canto por alguns segundos ---------- */
    let some = 0;
    const _td = DiceTray.throwDice;
    DiceTray.throwDice = function (v) {
        _td.call(this, v);
        if (pref.painel || !noTabuleiro())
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
        if (a.propria) {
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
        dlg.innerHTML = `<div class="dlg-head"><h2 tabindex="-1" autofocus>Atalhos do teclado</h2><button type="button" class="x" data-lta="fechar" aria-label="Fechar">×</button></div>
      <div class="cl-body"><p>Clique numa tecla e aperte a nova. Os atalhos valem no Tabuleiro e ficam guardados neste navegador.</p>
      <ul class="lt-teclas">${configuraveis().map(a => `<li><span>${esc(nomeDe(a))}</span><button type="button" class="lt-tecla${ouvindo === a.id ? ' ouvindo' : ''}" data-lta="trocar" data-id="${a.id}" aria-label="Trocar a tecla de ${esc(nomeDe(a))}">${ouvindo === a.id ? 'Aperte…' : esc(tecla(a)) || '—'}</button></li>`).join('')}</ul>
      <p class="hint" role="status">${esc(aviso || 'Com a tecla em espera: Backspace deixa sem atalho e Esc desiste.')}</p>
      <div class="cl-row"><button type="button" class="btn ghost" data-lta="padrao">Voltar às teclas de fábrica</button></div>
      ${ajuda ? `<h3>Como usar o mapa</h3><p class="hint">${ajuda.innerHTML}</p>` : ''}</div>`;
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
            const outra = TODAS.find(x => x !== a && !SEM_TECLA.includes(x.id) && tecla(x) === k);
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
