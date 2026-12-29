"use strict";
/* Mesa com o Tabuleiro no centro (etapa 1) e o "palco" da Mesa.
   A Mesa abre direto no Tabuleiro, que ocupa a tela toda como um tampo de mesa. Por cima do mapa ficam as ferramentas
   (no alto) e a ordem de ação (embaixo, como uma fila de retratos). À direita (no celular, embaixo) fica uma gaveta com guias
   que mudam com o papel: o Jogador vê o próprio personagem, o token escolhido e as rolagens; o Mestre vê o token escolhido
   e a campanha (NPCs e mapas). Os dados ficam sempre à mão, no pé da gaveta.
   As guias antigas continuam como "Ficha completa" e "Painel do Mestre". */
(function () {
    const P = () => masterProfile();
    const RC = () => typeof Recompensas !== 'undefined' ? Recompensas : null;
    const HO = () => typeof Handouts !== 'undefined' ? Handouts : null;
    const BI = () => typeof Biblioteca !== 'undefined' ? Biblioteca : null;
    const MU = () => [typeof Entregas !== 'undefined' && Entregas, typeof Calendario !== 'undefined' && Calendario, typeof MapaMundo !== 'undefined' && MapaMundo, typeof Mural !== 'undefined' && Mural].filter(Boolean); // o mundo
    const SO = () => typeof Sons !== 'undefined' ? Sons : null;
    function painelJogador() {
        const sh = playerSheet();
        if (!sh)
            return `<div class="mcard mc-painel mc-jog m-empty"><b>Sem personagem</b>Abra a sua ficha na guia Ficha completa.</div>`;
        let v;
        try {
            v = sheetView(sh);
        }
        catch (e) {
            return '';
        }
        const o = v.out, t = playerTrack();
        if (t.pv === null)
            t.pv = o.pv;
        if (t.pf === null)
            t.pf = o.pf;
        return `<div class="mcard mc-painel mc-jog">${RC() ? RC().html(true) : ''}<h3>${esc(sheetName(sh))} <small>Desl. ${o.move} · Vel. ${String(o.speed).replace('.', ',')}</small></h3>
      ${trackerHtml('pv', t.pv, o.pv, 'p', 'me', pvNote(t.pv, o.pv, o.final.HT))}
      ${o.pf ? trackerHtml('pf', t.pf, o.pf, 'p', 'me', pfNote(t.pf)) : ''}
      ${condsHtml(t, 'p', 'me')}
      <h4>Defesas</h4>${defsHtml(o, '', true)}
      <h4>Ataques</h4>${attacksHtml(o, '', 6)}
      ${MagiaMapa.lista(o, 'me')}
      <h4>Atributos</h4>${attrsHtml(o)}</div>`;
    }
    function painelMestre() {
        const npcs = Array.isArray(P().npcs) ? P().npcs : [], mapas = Array.isArray(P().mapas) ? P().mapas : [], G = TT.st();
        const naMesa = new Set(sessionState.master.chars.filter(c => c.npc).map(c => c.npc));
        return `<div class="mcard mc-painel mc-mest"><h3>NPCs da campanha <small>${npcs.length}</small></h3>
        ${npcs.length ? `<ul class="mc-lista">${npcs.map(n => `<li><span>${esc(n.nome)}${naMesa.has(n.id) ? ' <small>na mesa</small>' : ''}</span><button type="button" class="btn sm" data-npc="mesa" data-id="${esc(n.id)}">＋ Mesa</button></li>`).join('')}</ul>`
            : '<p class="hint">Crie NPCs em Campanha → Personagens e NPCs.</p>'}
        <p class="hint">Inimigos do bestiário: guia Painel do Mestre.</p></div>
      <div class="mcard mc-painel mc-mapas"><h3>Mapas da campanha <small>${mapas.length}</small></h3>
        ${mapas.length ? `<ul class="mc-lista">${mapas.map(m => `<li class="${G.campMap === m.id ? 'on' : ''}"><span>${esc(m.nome)}${G.campMap === m.id ? ' <small>aberto</small>' : ''}</span>${G.campMap === m.id ? '' : `<button type="button" class="btn sm" data-mapa="abrir" data-id="${esc(m.id)}">Abrir</button>`}</li>`).join('')}</ul>`
            : '<p class="hint">Guarde mapas em Campanha → Mapas.</p>'}</div>`;
    }
    const _mm = mesaMap;
    // @ts-expect-error A função original é trocada de propósito por uma versão ampliada.
    mesaMap = function () {
        const h = _mm();
        if (document.body.dataset.tv === '1')
            return h;
        const extra = (papel === 'mestre' ? painelMestre() : papel === 'jogador' ? painelJogador() + (emTreino() ? Treino.cartao() : '') : '') + (HO() && papel ? HO().cartaoMesa() : '') + (BI() && papel ? BI().cartaoMesa() : '') + (papel ? MU().map(m => m.cartaoMesa()).join('') : '') + (SO() && papel === 'mestre' ? SO().cartaoMesa() : '');
        return extra ? h.replace('<div class="dice-col">', `<div class="dice-col mc-col">${extra}`) : h;
    };
    /* ---------- O palco ---------- */
    const aba = { jogador: 'eu', mestre: 'alvo', '': 'alvo' };
    let selVista = null;
    const ABAS = [['eu', 'Personagem'], ['tre', 'Alvos'], ['alvo', 'Seleção'], ['camp', 'Campanha'], ['ach', 'Achados'], ['som', 'Sons'], ['rol', 'Rolagens']];
    function tipo(card) {
        if (card.classList.contains('dice-panel'))
            return 'dados';
        if (card.classList.contains('tt-sel'))
            return 'alvo';
        if (card.classList.contains('mc-jog'))
            return 'eu';
        if (card.classList.contains('mc-alvos'))
            return 'tre';
        if (card.classList.contains('mc-hand') || card.classList.contains('mc-bib') || card.classList.contains('mc-mundo'))
            return papel === 'mestre' ? 'camp' : 'ach';
        if (card.classList.contains('mc-som'))
            return 'som';
        if (card.classList.contains('mc-painel'))
            return 'camp';
        if (card.id === 'mvRolagens')
            return 'rol';
        if (card.querySelector('.order'))
            return 'ordem';
        return 'alvo';
    }
    const iniciais = n => typeof initials === 'function' ? initials(n) : String(n || '?').slice(0, 2).toUpperCase();
    function filaHtml(card, mestre) {
        const lis = [...card.querySelectorAll('.order li:not(.empty)')];
        const chips = lis.map(li => {
            const nome = (li.querySelector('span') || li).textContent.trim(), turn = li.classList.contains('turn'), npc = li.classList.contains('npc');
            const attrs = li.dataset.mact ? ` data-mact="${esc(li.dataset.mact)}" data-id="${esc(li.dataset.id)}"` : '';
            return `<${attrs ? 'button type="button"' : 'span'} class="pl-chip${turn ? ' turn' : ''}${npc ? ' npc' : ''}"${attrs} title="${esc(nome)}"><i>${esc(iniciais(nome))}</i><span>${esc(nome)}</span></${attrs ? 'button' : 'span'}>`;
        }).join('');
        const btns = mestre ? [...card.querySelectorAll('.m-facts button')].map(b => b.outerHTML.replace('class="btn', 'class="btn sm')).join('') : '';
        if (!chips && !btns)
            return '';
        return `<div class="pl-ordem" role="list" aria-label="Ordem de ação">${chips ? `<span class="pl-rot">Ordem</span>${chips}` : '<span class="pl-rot">Fora de combate</span>'}${btns ? `<span class="pl-btns">${btns}</span>` : ''}</div>`;
    }
    /* Altura da barra do topo: medir a cada desenho da Mesa obrigava o navegador a refazer a página inteira */
    let alturaVista = 0;
    function medirBarra() {
        const h = (document.querySelector('.appbar') || {}).offsetHeight || 64;
        if (h !== alturaVista) {
            alturaVista = h;
            document.documentElement.style.setProperty('--appbar-h', h + 'px');
        }
    }
    function montarPalco() {
        const root = $('mesaView'), M = mesaState();
        const palco = M.mode === 'mapa' && document.body.dataset.tv !== '1';
        root.classList.toggle('palco', palco);
        if (!alturaVista)
            medirBarra();
        const head = root.querySelector('.mesa-head');
        if (head && !head.querySelector('.pl-mais')) { // Exportar e Importar mesa vão para o menu ⋯
            const io = head.querySelector('.sess-io');
            if (io) {
                const d = document.createElement('details');
                d.className = 'pl-mais';
                d.innerHTML = '<summary title="Mais opções da mesa" aria-label="Mais opções">⋯</summary>';
                head.appendChild(d);
                d.appendChild(io);
            }
        }
        if (!palco)
            return;
        const mesa = root.querySelector('.mesa.tt'), col = mesa && mesa.querySelector('.dice-col'), main = mesa && mesa.querySelector('.tt-main');
        if (!col || !main)
            return;
        const mestre = !!root.querySelector('#ttMap'); // quem manda neste campo: o Mestre, ou o Jogador no treino
        // a grade dourada sobre o tampo, com a opacidade que o Mestre escolheu
        const grade = main.querySelector('.map svg > path:first-of-type'), mapa = main.querySelector('.map');
        if (grade && mapa) {
            const com = !!mapa.querySelector('.tt-bg');
            mapa.classList.toggle('com-fundo', com);
            const a = +((grade.getAttribute('stroke') || '').match(/,([\d.]+)\)$/) || [0, .5])[1];
            grade.style.stroke = com ? '' : `rgba(var(--tp-fio,222,190,120),${Math.min(1, a * .75).toFixed(2)})`;
        }
        // a ordem de ação vira a fila de retratos sobre o mapa
        const cards = [...col.children].filter(c => c.classList.contains('mcard'));
        const ord = cards.find(c => tipo(c) === 'ordem');
        if (ord) {
            const f = filaHtml(ord, mestre);
            if (f)
                main.insertAdjacentHTML('beforeend', f);
            ord.remove();
        }
        // a ajuda vira um botão "?"
        const hint = main.querySelector('.tt-hint');
        const bar = main.querySelector('.tt-bar');
        if (hint && bar)
            bar.insertAdjacentHTML('beforeend', `<button type="button" class="btn ghost sm pl-ajuda" title="${esc(hint.textContent.trim())}" data-pl="ajuda" aria-label="Ajuda do tabuleiro">?</button>`);
        // a gaveta com guias
        const grupos = {};
        cards.filter(c => c !== ord).forEach(c => { const k = tipo(c); (grupos[k] = grupos[k] || []).push(c); });
        const tem = ABAS.filter(([k]) => grupos[k]);
        const sel = grupos.alvo && grupos.alvo.find(c => c.classList.contains('tt-sel') && !c.classList.contains('m-empty'));
        const selNome = sel ? ((sel.querySelector('h3') || sel).firstChild || {}).textContent.trim() : null;
        if (selNome && selNome !== selVista)
            aba[papel] = 'alvo'; // escolheu um token: a gaveta mostra o token
        selVista = selNome;
        let ativa = aba[papel] || 'alvo';
        if (!grupos[ativa])
            ativa = tem.length ? tem[0][0] : 'alvo';
        const gav = document.createElement('div');
        gav.className = 'pl-gaveta';
        gav.innerHTML = `<div class="pl-abas" role="tablist">${tem.map(([k, n]) => `<button type="button" role="tab" aria-selected="${k === ativa}" data-pl="aba" data-v="${k}">${k === 'alvo' && selNome ? esc(selNome.slice(0, 18)) : n}${k === 'eu' && document.querySelector('.mc-jog .rc-box') ? ' <i class="pl-novo">🎁</i>' : ''}${k === 'ach' && ((HO() && HO().temNovo()) || (BI() && BI().temNovo()) || (typeof Entregas !== 'undefined' && Entregas && Entregas.temNovo())) ? ' <i class="pl-novo">✉</i>' : ''}</button>`).join('')}</div><div class="pl-conteudo"></div><div class="pl-dados"></div>`;
        const cont = gav.querySelector('.pl-conteudo');
        tem.forEach(([k]) => { const sec = document.createElement('section'); sec.dataset.aba = k; sec.hidden = k !== ativa; grupos[k].forEach(c => sec.appendChild(c)); cont.appendChild(sec); });
        (grupos.dados || []).forEach(c => gav.querySelector('.pl-dados').appendChild(c));
        col.replaceWith(gav);
    }
    /* Com a barra em mais de uma linha, as opções de Área e Névoa descem para não cobrir os botões */
    function descerOpcoes() {
        const ef = document.querySelector('#mesaView.palco .ef-opts'), bar = ef && document.querySelector('#mesaView.palco .tt-bar');
        if (bar)
            ef.style.top = bar.offsetTop + bar.offsetHeight + 8 + 'px';
    }
    /* A janela da Grade abre por cima do mapa, sempre inteira: o mapa corta o que passa da borda dele */
    function posicionarGrade() {
        const d = document.querySelector('#mesaView.palco .tt-cfg[open]'), pop = d && d.querySelector('.tt-pop'), main = d && d.closest('.tt-main');
        if (!pop || !main)
            return;
        const b = d.getBoundingClientRect(), m = main.getBoundingClientRect(), folga = 8;
        const topo = Math.max(folga, b.bottom + 6);
        pop.style.left = Math.max(m.left + folga, Math.min(b.left, m.right - folga - pop.offsetWidth)) + 'px';
        pop.style.top = topo + 'px';
        pop.style.maxHeight = Math.max(120, Math.min(m.bottom, innerHeight) - folga - topo) + 'px';
    }
    const _rm = renderMesa;
    // @ts-expect-error A função original é trocada de propósito por uma versão ampliada.
    renderMesa = function () {
        const c0 = document.querySelector('#mesaView .pl-conteudo'), sc = c0 ? c0.scrollTop : 0;
        const gradeAberta = !!document.querySelector('#mesaView .tt-cfg[open]');
        _rm();
        const seg = document.querySelector('#mesaView .mesa-head .seg');
        if (seg) {
            const mapa = seg.querySelector('[data-m="mapa"]'), jog = seg.querySelector('[data-m="jogador"]'), mes = seg.querySelector('[data-m="mestre"]');
            if (mapa) {
                seg.prepend(mapa);
                mapa.textContent = '⬢ Tabuleiro';
            }
            if (jog)
                jog.textContent = '✦ Ficha completa';
            if (mes)
                mes.textContent = '⚜ Painel do Mestre';
        }
        montarPalco();
        const c1 = document.querySelector('#mesaView .pl-conteudo');
        if (c1)
            c1.scrollTop = sc;
        descerOpcoes();
        const cfg = document.querySelector('#mesaView .tt-cfg');
        if (cfg && gradeAberta) { // mudar um valor redesenha a Mesa: a janela continua aberta
            cfg.open = true;
            posicionarGrade();
        }
    };
    document.addEventListener('toggle', ev => {
        const d = ev.target;
        if (d.classList && d.classList.contains('tt-cfg'))
            posicionarGrade();
    }, true);
    addEventListener('resize', () => { descerOpcoes(); posicionarGrade(); });
    addEventListener('scroll', ev => {
        const d = ev.target;
        if (!(d instanceof Element) || !d.classList.contains('tt-pop'))
            posicionarGrade();
    }, true);
    document.addEventListener('click', ev => {
        const b = ev.target.closest('[data-pl]');
        if (!b)
            return;
        if (b.dataset.pl === 'aba') {
            aba[papel] = b.dataset.v;
            const g = b.closest('.pl-gaveta');
            g.querySelectorAll('[data-pl="aba"]').forEach(x => x.setAttribute('aria-selected', String(x === b)));
            g.querySelectorAll('.pl-conteudo > section').forEach(s => { s.hidden = s.dataset.aba !== b.dataset.v; });
        }
        else if (b.dataset.pl === 'ajuda')
            toast(b.title);
    });
    // entrar na Mesa pela barra do topo abre o Tabuleiro
    document.querySelectorAll('[data-view-btn="mesa"]').forEach(b => b.addEventListener('click', () => {
        const M = mesaState();
        if (M.mode !== 'mapa') {
            M.mode = 'mapa';
            saveSession();
            if (document.body.dataset.view === 'mesa')
                renderMesa();
        }
    }, true));
    // um clique de PV no painel não tira o mapa do lugar
    document.addEventListener('click', ev => {
        const b = ev.target.closest('#mesaView .mc-jog [data-mact]');
        if (!b)
            return;
        const w = $('ttWrap') || $('mvWrap');
        if (!w)
            return;
        const sx = w.scrollLeft, sy = w.scrollTop;
        setTimeout(() => { const n = $('ttWrap') || $('mvWrap'); if (n) {
            n.scrollLeft = sx;
            n.scrollTop = sy;
        } }, 0);
    }, true);
    if (window.ResizeObserver && document.querySelector('.appbar'))
        new ResizeObserver(medirBarra).observe(document.querySelector('.appbar'));
    addEventListener('resize', medirBarra);
})();
