"use strict";
/* Visual "mapa em pó de ouro" (v1.23): o fundo, os ícones de traço e a marca-d'água dos blocos. As cores e medidas ficam em css/visual.css.
   Os textos do app continuam com os emojis: aqui cada um ganha ao lado um ícone de traço, e o CSS esconde o emoji.
   Assim quem lê o texto do botão pelo código, ou imprime a ficha, continua vendo o mesmo de antes. */
(function () {
    const TRACOS = {
        '🏠': 'M4 11l8-7 8 7M6 10v10h12V10M10 20v-6h4v6', '📜': 'M7 4h11a2 2 0 0 1 2 2v2h-4M7 4a2 2 0 0 0-2 2v11M7 4a2 2 0 0 1 2 2v12a2 2 0 0 0 2 2h3a2 2 0 0 0 2-2V6M5 17H3v1a2 2 0 0 0 2 2h6M11.500 9h2.500M11.500 13h2.500',
        '🎲': 'M12 3l8 4.500v9L12 21l-8-4.500v-9zM4 7.500l8 4.500 8-4.500M12 12v9', '⚜': 'M4 18h16M5 15l-1-8 5 4 3-6 3 6 5-4-1 8z',
        '☁': 'M7 18a4 4 0 0 1-.5-8 6 6 0 0 1 11.300 1.500A3.300 3.300 0 0 1 17.500 18z', '💾': 'M5 4h11l3 3v13H5zM8 4v5h7V4M8 20v-6h8v6',
        '📤': 'M12 15V4M8 8l4-4 4 4M5 14v6h14v-6', '📥': 'M12 4v11M8 11l4 4 4-4M5 14v6h14v-6', '🖨': 'M7 9V4h10v5M7 17H4v-8h16v8h-3M7 14h10v6H7z',
        '📷': 'M4 8h4l2-3h4l2 3h4v11H4zM12 10a3 3 0 1 0 0 6.500a3 3 0 1 0 0-6.500', '⚙': 'M12 9a3 3 0 1 0 0 6a3 3 0 1 0 0-6M12 3v3M12 18v3M3 12h3M18 12h3M5.600 5.600l2.100 2.100M16.300 16.300l2.100 2.100M5.600 18.400l2.100-2.100M16.300 7.700l2.100-2.100',
        '🔥': 'M12 3c1 4 5 5 5 10a5 5 0 0 1-10 0c0-2 1-3 2-4 0 2 1 3 2 3 1-3-1-5 1-9z', '♥': 'M12 20C5 15 4 11.500 4 9a4 4 0 0 1 8-1 4 4 0 0 1 8 1c0 2.500-1 6-8 11z',
        '🔒': 'M6 11h12v9H6zM8.500 11V8a3.500 3.500 0 0 1 7 0v3', '📖': 'M12 6c-2-1.500-5-2-8-1.500V18c3-.5 6 0 8 1.500 2-1.500 5-2 8-1.500V4.500C17 4 14 4.500 12 6zM12 6v13.500',
        '⚔': 'M4 4l12 12M20 4L8 16M14 18l4-4M10 18l-4-4M17 17l3 3M7 17l-3 3', '👥': 'M9 5a3 3 0 1 0 0 6a3 3 0 1 0 0-6M3 20c0-4 2.500-6 6-6s6 2 6 6M16 5.500a3 3 0 0 1 0 5M17.500 14.500c2.300.8 3.500 2.700 3.500 5.500',
        '✨': 'M12 4l1.800 6.200L20 12l-6.200 1.800L12 20l-1.800-6.200L4 12l6.200-1.800z', '⛰': 'M3 19l6-11 4 6 2-3 6 8z', '🎁': 'M4 10h16v3H4zM6 13v7h12v-7M12 10v10M12 10C8 10 7 5 9.500 5S12 10 12 10zM12 10c4 0 5-5 2.500-5S12 10 12 10z',
        '🙈': 'M4 4l16 16M9.500 6.500A9 9 0 0 1 21 12a14 14 0 0 1-2.500 3M6.500 8A14 14 0 0 0 3 12c2 4 5.500 6 9 6a9 9 0 0 0 3-.5', '👁': 'M3 12c2-4 5.500-6 9-6s7 2 9 6c-2 4-5.500 6-9 6s-7-2-9-6zM12 9.500a2.500 2.500 0 1 0 0 5a2.500 2.500 0 1 0 0-5',
        '🧹': 'M20 4l-7 8M9.500 10.500l5 4.500-2.500 5H4c2.500-2 3.500-5.500 5.500-9.500zM8 20l1.500-3', '🗑': 'M5 7h14M9 7V4h6v3M7 7l1 13h8l1-13', '🖼': 'M4 5h16v14H4zM4 16l5-5 4 4 2-2 5 4', '🔗': 'M10 14a4 4 0 0 0 6 0l3-3a4 4 0 0 0-6-6l-1 1M14 10a4 4 0 0 0-6 0l-3 3a4 4 0 0 0 6 6l1-1', '📺': 'M4 6h16v11H4zM9 20h6',
        '📏': 'M3 15L15 3l6 6L9 21zM7 11l2 2M10 8l3 3M13 5l2 2', '📋': 'M6 5h12v15H6zM9 3h6v4H9zM9 11h6M9 15h6', '✋': 'M7 13V7a1.500 1.500 0 0 1 3 0v4M10 11V5a1.500 1.500 0 0 1 3 0v6M13 11V6a1.500 1.500 0 0 1 3 0v6M16 11a1.500 1.500 0 0 1 3 0v3c0 4-2.500 7-6 7-3 0-4.500-1.500-6-4l-3-4c1-1.500 2.500-1 3 0',
        '🌫': 'M4 8c2-1.500 4-1.500 6 0s4 1.500 6 0 3-1.300 4-1M4 13c2-1.500 4-1.500 6 0s4 1.500 6 0 3-1.300 4-1M4 18c2-1.500 4-1.500 6 0s4 1.500 6 0 3-1.300 4-1',
        '👤': 'M12 4a4 4 0 1 0 0 8a4 4 0 1 0 0-8M4.500 20c0-4 3-6 7.500-6s7.500 2 7.500 6', '🏰': 'M4 20V6h3v2h3V6h4v2h3V6h3v14zM10 20v-4a2 2 0 0 1 4 0v4', '🛡': 'M12 3l7 3v5c0 5-3 8-7 10-4-2-7-5-7-10V6z', '🗝': 'M8 5a4 4 0 1 0 0 8a4 4 0 1 0 0-8M11 12l8 8M16 17l2-2M18.500 19.500l2-2',
        '🌱': 'M12 21v-9M12 13C12 9 9 7 4 7c0 5 3 7 8 6M12 11c0-4 3-6 8-6 0 5-3 7-8 6', '🍂': 'M5 20L15 9M8 16.500C5 11 8 5 19 4c1 10-4 15-11 12.500M11 13l.5-4M13 11.500l4 .5', '❄': 'M12 3v18M4.200 7.500l15.600 9M19.800 7.500l-15.600 9M9.500 4.500L12 7l2.500-2.500M9.500 19.500L12 17l2.500 2.500',
        '🌳': 'M12 21v-9M12 16l-3.500-3M12 14l3-2.500M12 3a5 5 0 0 0-5 5 4 4 0 0 0 1 7.500M12 3a5 5 0 0 1 5 5 4 4 0 0 1-1 7.500', '🧭': 'M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18M15.500 8.500l-2 5-5 2 2-5z', '📌': 'M9 4h6l-1 6 3 3H7l3-3zM12 13v7', '📍': 'M12 21c-4-5-6-8-6-11a6 6 0 0 1 12 0c0 3-2 6-6 11zM12 8a2 2 0 1 0 0 4a2 2 0 1 0 0-4', '⬇': 'M12 4v11M8 11l4 4 4-4M5 20h14', '🕸': 'M6 4a2 2 0 1 0 0 4a2 2 0 1 0 0-4M18 7a2 2 0 1 0 0 4a2 2 0 1 0 0-4M9 16a2 2 0 1 0 0 4a2 2 0 1 0 0-4M8 6.500l8 2M6.600 8l1.900 8M16.500 10.500l-6 6',
        '☀': 'M12 8a4 4 0 1 0 0 8a4 4 0 1 0 0-8M12 2.500v2.500M12 19v2.500M2.500 12H5M19 12h2.500M5.300 5.300L7 7M17 17l1.700 1.700M5.300 18.700L7 17M17 7l1.700-1.700', '🐾': 'M12 12c-3 0-5 2.500-5 5 0 2 1.500 3 3 2.500 1.300-.4 2.700-.4 4 0 1.500.5 3-.5 3-2.500 0-2.500-2-5-5-5zM5.500 9v2M9.500 5v2.500M14.500 5v2.500M18.500 9v2', '⏳': 'M6 3h12M6 21h12M7 3c0 5 5 6 5 9s-5 4-5 9M17 3c0 5-5 6-5 9s5 4 5 9',
        '🔊': 'M4 9.500v5h4l5 4v-13l-5 4zM16 9a4 4 0 0 1 0 6M18.500 6.500a8 8 0 0 1 0 11', '🔇': 'M4 9.500v5h4l5 4v-13l-5 4zM16.500 9.500l5 5M21.500 9.500l-5 5', '⏹': 'M6 6h12v12H6z',
        '🌧': 'M7 14a4 4 0 0 1-.5-8 6 6 0 0 1 11.300 1.500A3.300 3.300 0 0 1 17.500 14zM8 17l-1 3M12.500 17l-1 3M17 17l-1 3', '💨': 'M3 9h11a2.500 2.500 0 1 0-2.500-2.500M3 13h15a2.500 2.500 0 1 1-2.500 2.500M3 17h7a2 2 0 1 1-2 2',
        '🍺': 'M6 8h10v12H6zM16 10h2.500a1.500 1.500 0 0 1 1.500 1.500v3a1.500 1.500 0 0 1-1.500 1.500H16M6 8a2.500 2.500 0 0 1 1-4.500 3.500 3.500 0 0 1 6 0A2.500 2.500 0 0 1 16 8M9.500 11.500v5M12.500 11.500v5', '🌲': 'M12 3l5 6h-2.500l4 5h-3l3.500 4H5l3.500-4h-3l4-5H7zM12 18v3',
        '🌙': 'M19 14.500A8 8 0 0 1 9.500 5a7.500 7.500 0 1 0 9.500 9.500z', '🌊': 'M3 15c3 0 4-9 10-9 4 0 5 3 4 5-1-1.500-4-1.500-4 1 0 2 2 3 8 3M3 19c2-1.500 4-1.500 6 0s4 1.500 6 0 4-1.500 6 0', '🕯': 'M9 11h6v9H9zM12 11V9M12 3c1.500 2 2 2.700 2 3.800a2 2 0 0 1-4 0C10 5.700 10.500 5 12 3zM6 20h12',
        '🥁': 'M4 9c0-1.700 3.600-3 8-3s8 1.300 8 3-3.600 3-8 3-8-1.300-8-3zM4 9v7c0 1.700 3.600 3 8 3s8-1.300 8-3V9M14 6l6-4M8 11.500v7M16 11.500v7', '⚡': 'M13 3L5 14h6l-1 7 8-11h-6z', '🔔': 'M6 17c1.500-1.500 1.500-4 1.500-6a4.500 4.500 0 0 1 9 0c0 2 0 4.500 1.500 6zM10 20h4M12 4v2.500',
        '🚪': 'M6 21V4h12v17M4 21h16M14.500 12v1.500', '🗡': 'M20 4l-10 10M20 4l-1 5-7 7-4-4 7-7zM6 12l6 6M9 15l-5 5', '🏹': 'M6 4c8 0 14 6 14 14M6 4l14 14M4 20L15 9M15 9h-4M15 9v4M4 20v-3M4 20h3', '📯': 'M4 12h7c4 0 6-2 9-6v12c-3-4-5-6-9-6M8 12a3.500 3.500 0 1 0 3.500 3.500V12M4 10.500v3',
        '🐺': 'M5 4l4 4h6l4-4v9l-4 3-3 5-3-5-4-3zM9.500 12h.5M14 12h.5M11 17h2', '🐉': 'M4 18c5 1 8-1 8-4s-3-3-3-6 4-5 8-4l3 3-4 1c1 2 4 3 4 7 0 5-6 7-12 5M15 7h.500', '💥': 'M12 3l2 5 5-2-2 5 4 2-5 1.500 1 5-4-3-3 4-1-5-5 1 3-4-4-3 5-.5-1-5 4 3z', '👣': 'M8 4c2 0 3 2 3 4.500S10 13 8 13s-3-2-3-4.500S6 4 8 4zM6 15.500h4M16.500 9c2 0 3 2 3 4.500S18.500 18 16.500 18s-3-2-3-4.500 1-4.500 3-4.500zM14.500 20.500h4',
        '🎵': 'M9 18V6l10-2v12M9 18a2.500 2.500 0 1 1-2.500-2.500H9M19 16a2.500 2.500 0 1 1-2.500-2.500H19'
    };
    const NS = 'http://www.w3.org/2000/svg';
    const achar = new RegExp('(' + Object.keys(TRACOS).join('|') + ')\\uFE0F?', 'u');
    /* onde não mexer: campos, desenhos, fichas do mapa e o papel dos handouts (o texto é do Mestre) */
    const FORA = 'script,style,textarea,select,option,svg,canvas,[contenteditable],.vi-em,.race-medal,.token,.ho-texto p';
    function trocarNoTexto(t) {
        let resto = t, m;
        while ((m = achar.exec(resto.data))) {
            const emoji = resto.splitText(m.index), depois = emoji.splitText(m[0].length);
            const s = document.createElement('span');
            s.className = 'vi-em';
            s.textContent = m[0];
            const g = document.createElementNS(NS, 'svg'), p = document.createElementNS(NS, 'path');
            g.setAttribute('class', 'vi-ln');
            g.setAttribute('viewBox', '0 0 24 24');
            g.setAttribute('aria-hidden', 'true');
            p.setAttribute('d', TRACOS[m[1]]);
            g.appendChild(p);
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
