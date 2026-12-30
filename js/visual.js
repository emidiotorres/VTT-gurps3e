"use strict";
/* Visual "mapa em pó de ouro" (v1.23): o fundo, os ícones e a marca-d'água dos blocos. As cores e medidas ficam em css/visual.css.
   Os textos do app continuam com os emojis: aqui cada um ganha ao lado um desenho cheio (src/desenhos.ts), e o CSS esconde o emoji.
   Assim quem lê o texto do botão pelo código, ou imprime a ficha, continua vendo o mesmo de antes. */
(function () {
    /* emoji → nome em DESENHOS (src/desenhos.ts) */
    const CHEIOS = {
        '🏠': 'botao-inicio', '📜': 'outro-ficha', '🎲': 'outro-dado', '⚜': 'outro-coroa', '☁': 'botao-nuvem', '💾': 'botao-salvar',
        '📤': 'botao-enviar', '📥': 'botao-importar', '🖨': 'botao-imprimir', '📷': 'botao-foto', '⚙': 'outro-engrenagem', '🔥': 'condicao-em_chamas',
        '♥': 'marcador-pv', '🔒': 'botao-segredo', '📖': 'botao-ver_ficha', '⚔': 'outro-espadas', '👥': 'botao-jogadores', '✨': 'botao-lancar_magica',
        '⛰': 'outro-montanha', '🎁': 'botao-recompensas', '🙈': 'mapa-esconder', '👁': 'mapa-mostrar', '🧹': 'outro-vassoura', '🗑': 'botao-apagar',
        '🖼': 'mapa-imagem', '🔗': 'botao-link', '📺': 'mapa-tv', '📏': 'mapa-regua', '📋': 'botao-copiar', '✋': 'mapa-mover',
        '🌫': 'mapa-nevoa', '👤': 'outro-pessoa', '🏰': 'botao-inicio', '🛡': 'outro-escudo', '🗝': 'outro-chave', '🌱': 'outro-broto',
        '🍂': 'outro-folha', '❄': 'condicao-congelado', '🌳': 'outro-arvore', '🧭': 'outro-bussola', '📌': 'outro-tacha', '📍': 'outro-pino',
        '⬇': 'outro-baixar', '🕸': 'outro-ligacoes', '☀': 'mapa-revelar', '🐾': 'outro-pata', '⏳': 'outro-ampulheta', '🔊': 'outro-som',
        '🔇': 'outro-mudo', '⏹': 'outro-parar', '🌧': 'outro-chuva', '💨': 'mapa-nevoa', '🍺': 'outro-caneca', '🌲': 'outro-pinheiro',
        '🌙': 'outro-lua', '🌊': 'outro-onda', '🕯': 'outro-vela', '🥁': 'outro-tambor', '⚡': 'marcador-pf', '🔔': 'outro-sino',
        '🚪': 'outro-porta', '🗡': 'outro-espada', '🏹': 'outro-arco', '📯': 'outro-trompa', '🐺': 'outro-lobo', '🐉': 'outro-dragao',
        '💥': 'outro-impacto', '👣': 'outro-pegadas', '🎵': 'outro-nota', '✎': 'botao-editar', '⚠': 'marcador-aviso', '✺': 'marcador-pf'
    };
    /* o mesmo emoji com outro sentido, conforme o texto que vem depois */
    const CONFORME = [
        ['⚙', /^\s*Grade/, 'mapa-grade'], ['✨', /^\s*Área/, 'mapa-area'], ['☁', /^\s*Cobrir/, 'mapa-cobrir'],
        ['🔥', /^\s*Fadiga/, 'marcador-pf'], ['✦', /^\s*Lançar/, 'botao-lancar_magica']
    ];
    const NS = 'http://www.w3.org/2000/svg';
    const achar = new RegExp('(' + [...Object.keys(CHEIOS), '✦(?=\\s*Lançar)'].join('|') + ')\\uFE0F?', 'u');
    /* onde não mexer: campos, desenhos, fichas do mapa e o papel dos handouts (o texto é do Mestre) */
    const FORA = 'script,style,textarea,select,option,svg,canvas,[contenteditable],.vi-em,.race-medal,.token,.ho-texto p';
    function trocarNoTexto(t) {
        let resto = t, m;
        while ((m = achar.exec(resto.data))) {
            const emoji = resto.splitText(m.index), depois = emoji.splitText(m[0].length);
            const s = document.createElement('span');
            s.className = 'vi-em';
            s.textContent = m[0];
            const segue = depois.data.trim() ? depois.data : (depois.nextSibling || depois.parentNode?.nextSibling)?.textContent || '';
            const regra = CONFORME.find(([e, r]) => e === m[1] && r.test(segue));
            const g = document.createElementNS(NS, 'svg');
            g.setAttribute('class', 'vi-ln de-' + (regra ? regra[2] : CHEIOS[m[1]]));
            g.setAttribute('aria-hidden', 'true');
            emoji.replaceWith(s, g);
            resto = depois;
        }
    }
    function trocar(raiz) {
        const dono = raiz instanceof Element ? raiz : raiz.parentElement;
        if (!dono || dono.closest(FORA))
            return;
        if (raiz instanceof Text) {
            trocarNoTexto(raiz);
            return;
        }
        const w = document.createTreeWalker(raiz, NodeFilter.SHOW_TEXT), textos = [];
        while (w.nextNode())
            textos.push(w.currentNode);
        textos.forEach(t => { if (achar.test(t.data) && !t.parentElement.closest(FORA))
            trocarNoTexto(t); });
    }
    const enfeite = (classe) => { const i = document.createElement('i'); i.className = classe; i.setAttribute('aria-hidden', 'true'); return i; };
    function marcaDagua(dono, origem) {
        if (dono.querySelector(':scope > .vi-agua'))
            return;
        const a = enfeite('vi-agua');
        a.style.setProperty('--gi', origem.style.getPropertyValue('--gi'));
        dono.appendChild(a);
    }
    function enfeitar() {
        document.querySelectorAll('section.block > header h2.fx-gi').forEach(h => marcaDagua(h.closest('section.block'), h));
        document.querySelectorAll('.home-card .hc-img').forEach(i => marcaDagua(i.closest('.home-card'), i));
        document.querySelectorAll('.block > header h2, .vx-card h3').forEach(h => { if (!h.querySelector('.vi-fio'))
            h.insertBefore(enfeite('vi-fio'), h.querySelector('small')); });
    }
    const relevo = document.createElement('div');
    relevo.className = 'vi-relevo';
    relevo.setAttribute('aria-hidden', 'true');
    document.body.prepend(relevo);
    /* O relevo pintado uma vez só, na cor do tema. Com a máscara do CSS o navegador recortava o desenho de novo a cada quadro.
       Até a imagem chegar (ou se falhar) vale a máscara. */
    const mapa = new Image();
    function pintarRelevo() {
        const cor = getComputedStyle(document.documentElement).getPropertyValue('--accent').trim();
        if (!mapa.naturalWidth || !cor || relevo.dataset.cor === cor)
            return;
        relevo.classList.remove('pintado'); // a máscara cobre a troca de tema
        const tela = document.createElement('canvas'), g = tela.getContext('2d');
        if (!g)
            return;
        tela.width = mapa.naturalWidth;
        tela.height = mapa.naturalHeight;
        g.drawImage(mapa, 0, 0);
        g.globalCompositeOperation = 'source-in';
        g.fillStyle = cor;
        g.fillRect(0, 0, tela.width, tela.height);
        relevo.dataset.cor = cor;
        try {
            tela.toBlob(b => {
                if (!b || relevo.dataset.cor !== cor)
                    return; // trocou de tema no meio do caminho
                const nova = new Image(), url = URL.createObjectURL(b);
                nova.onload = () => {
                    if (relevo.dataset.cor !== cor) {
                        URL.revokeObjectURL(url);
                        return;
                    }
                    const velha = relevo.querySelector('img');
                    relevo.replaceChildren(nova);
                    relevo.classList.add('pintado');
                    if (velha)
                        URL.revokeObjectURL(velha.src);
                };
                nova.alt = '';
                nova.src = url;
            }, 'image/webp', .9);
        }
        catch (e) { } // aberto direto do computador o navegador não deixa: fica a máscara
    }
    mapa.onload = pintarRelevo;
    mapa.src = 'assets/images/relevo-mapa.webp';
    new MutationObserver(pintarRelevo).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    trocar(document.body);
    enfeitar();
    let pedido = 0;
    new MutationObserver(ms => {
        ms.forEach(m => m.addedNodes.forEach(trocar));
        if (!pedido)
            pedido = requestAnimationFrame(() => { pedido = 0; enfeitar(); });
    }).observe(document.body, { childList: true, subtree: true });
})();
