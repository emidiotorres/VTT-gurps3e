"use strict";
/* Celular e tablet (2.1), junto com css/toque.css. Último arquivo a carregar: ajusta o que as outras partes já desenharam.
   - Tema e Efeitos num menu do topo (os seletores são os mesmos, só mudam de lugar na página).
   - Zoom do mapa com dois dedos, no Tabuleiro do Mestre, no treino e na mesa ao vivo.
   - A guia aberta da Campanha fica à vista na fileira, e o botão dos dados some enquanto a página desce. */
(function () {
    /* ---------- Menu do topo ---------- */
    const barra = document.querySelector('.appbar-inner'), temas = [...document.querySelectorAll('.appbar-inner .theme-pick')];
    if (barra && temas.length) {
        const caixa = document.createElement('div');
        caixa.className = 'ap-caixa';
        caixa.id = 'apCaixa';
        temas[0].before(caixa);
        caixa.append(...temas);
        const trocar = document.createElement('button');
        trocar.type = 'button';
        trocar.className = 'btn ap-papel';
        trocar.textContent = 'Trocar de papel (Jogador ou Mestre)';
        caixa.append(trocar);
        const mais = document.createElement('button');
        mais.type = 'button';
        mais.className = 'ap-mais';
        mais.textContent = '⚙';
        mais.setAttribute('aria-label', 'Tema, efeitos e papel');
        mais.setAttribute('aria-expanded', 'false');
        mais.setAttribute('aria-controls', 'apCaixa');
        caixa.before(mais);
        const abrir = (v) => { caixa.classList.toggle('aberta', v); mais.setAttribute('aria-expanded', String(v)); };
        mais.addEventListener('click', () => abrir(!caixa.classList.contains('aberta')));
        trocar.addEventListener('click', () => { abrir(false); setView('inicio'); });
        document.addEventListener('pointerdown', ev => { if (ev.target instanceof Element && !ev.target.closest('.ap-caixa,.ap-mais'))
            abrir(false); }, true);
        document.addEventListener('keydown', ev => { if (ev.key === 'Escape' && caixa.classList.contains('aberta')) {
            ev.stopImmediatePropagation();
            abrir(false);
            mais.focus();
        } }, true);
    }
    /* ---------- Nome do personagem: a letra diminui até o nome caber (celular) ---------- */
    const nome = $('nome'), estreita = matchMedia('(max-width:600px)');
    function caber() {
        if (!nome)
            return;
        nome.style.fontSize = '';
        if (!estreita.matches || !nome.clientWidth)
            return;
        for (let t = parseFloat(getComputedStyle(nome).fontSize); t > 16 && nome.scrollWidth > nome.clientWidth; t--)
            nome.style.fontSize = t - 1 + 'px';
    }
    if (nome) {
        const _uc = updateCharacterSheet;
        // @ts-expect-error A função original é trocada de propósito por uma versão ampliada.
        updateCharacterSheet = function () { _uc(); caber(); };
        nome.addEventListener('input', caber);
        new ResizeObserver(caber).observe(nome.parentElement);
        document.fonts.ready.then(caber);
    }
    /* ---------- Guia aberta à vista ---------- */
    function centrar() {
        document.querySelectorAll('#sessionView :is(.ctl-tabs,.ctl-subs)').forEach(f => {
            const b = f.querySelector('[aria-selected="true"]');
            if (!b || f.scrollWidth <= f.clientWidth)
                return;
            const F = f.getBoundingClientRect(), B = b.getBoundingClientRect();
            f.scrollLeft += B.left + B.width / 2 - F.left - F.width / 2;
        });
    }
    const _rs = renderSession;
    // @ts-expect-error A função original é trocada de propósito por uma versão ampliada.
    renderSession = function () { _rs(); centrar(); };
    /* ---------- Botão dos dados: some ao descer, volta ao subir ou parar no fim ---------- */
    let yVisto = 0;
    addEventListener('scroll', () => {
        const y = Math.max(0, scrollY), d = y - yVisto;
        if (Math.abs(d) < 12)
            return;
        yVisto = y;
        document.body.classList.toggle('rolando', d > 0 && y > 80);
    }, { passive: true });
    /* ---------- Zoom com dois dedos ----------
       Ouvido em window, na descida: vem antes de todas as ferramentas do mapa. O segundo dedo desfaz o que o primeiro
       tinha começado (arrastar, medir, pintar) e, até soltar os dois, nada chega às ferramentas. */
    const dedos = new Map();
    let pinca = null, engole = false, avisando = false;
    const mapa = () => $('ttMap') || $('mvMap');
    const vivo = () => !$('ttMap');
    const zoomAtual = () => vivo() ? MesaViva.zoom : TT.st().zoom;
    function meio() { const [a, b] = [...dedos.values()]; return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, d: Math.max(20, Math.hypot(a.x - b.x, a.y - b.y)) }; }
    function aplicar(z, m) {
        const el = mapa(), w = el && el.parentElement;
        if (!w || !pinca)
            return;
        if (pinca.vivo)
            MesaViva.porZoom(z);
        else
            TT.st().zoom = z;
        el.style.transform = `scale(${z})`;
        const R = el.getBoundingClientRect();
        w.scrollLeft += R.left + pinca.px * z - m.x;
        w.scrollTop += R.top + pinca.py * z - m.y; // o ponto entre os dedos não sai do lugar
        const r = document.querySelector('#mesaView .tt-zoom b');
        if (r)
            r.textContent = Math.round(z * 100) + '%';
    }
    addEventListener('pointerdown', ev => {
        if (ev.pointerType !== 'touch' || !(ev.target instanceof Element) || !ev.target.closest('#mesaView.palco .map-wrap'))
            return;
        if (ev.isPrimary) {
            dedos.clear();
            pinca = null;
            engole = false;
        } // um toque novo: nada ficou preso do anterior
        dedos.set(ev.pointerId, { x: ev.clientX, y: ev.clientY });
        if (engole || dedos.size > 1) {
            ev.preventDefault();
            ev.stopImmediatePropagation();
        }
        if (dedos.size !== 2 || engole || !mapa())
            return;
        engole = true;
        avisando = true;
        document.dispatchEvent(new PointerEvent('pointercancel', { bubbles: true }));
        avisando = false;
        const m = meio(), R = mapa().getBoundingClientRect(), z = zoomAtual();
        pinca = { d: m.d, z, px: (m.x - R.left) / z, py: (m.y - R.top) / z, vivo: vivo() };
    }, true);
    addEventListener('pointermove', ev => {
        const p = dedos.get(ev.pointerId);
        if (!p)
            return;
        p.x = ev.clientX;
        p.y = ev.clientY;
        if (!engole)
            return;
        ev.stopImmediatePropagation();
        if (pinca && dedos.size === 2) {
            const m = meio();
            aplicar(Math.max(.4, Math.min(2.5, Math.round(pinca.z * m.d / pinca.d * 100) / 100)), m);
        }
    }, true);
    const soltar = (ev) => {
        if (avisando || !dedos.delete(ev.pointerId) || !engole)
            return;
        ev.stopImmediatePropagation();
        if (pinca) {
            const v = pinca.vivo;
            pinca = null;
            if (v)
                MesaViva.redesenhar();
            else
                ttRender();
        }
        if (!dedos.size)
            engole = false;
    };
    addEventListener('pointerup', soltar, true);
    addEventListener('pointercancel', soltar, true);
})();
