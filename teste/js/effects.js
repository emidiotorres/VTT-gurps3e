"use strict";
/* Efeitos 3D e transições */
/* ==========================================================================
   v1.7: EFEITOS 3D E TRANSIÇÕES
   Três níveis em "Efeitos": full (3D completo), soft (só transições), off.
   ========================================================================== */
const FX = (function () {
    const KEY = 'gurps3e.fx.v1';
    const root = document.documentElement;
    const reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    const fine = window.matchMedia && matchMedia('(hover: hover) and (pointer: fine)').matches;
    const fx = { get mode() { return root.dataset.fx || 'off'; } };
    fx.on = () => fx.mode !== 'off';
    fx.full = () => fx.mode === 'full';
    fx.set = m => {
        if (!['full', 'soft', 'off'].includes(m))
            m = 'full';
        root.dataset.fx = m;
        const s = $('fxSel');
        if (s)
            s.value = m;
        try {
            localStorage.setItem(KEY, m);
        }
        catch (e) { }
        pills.forEach(p => p.place(true));
        if (m !== 'full') {
            untilt();
            document.querySelectorAll('.fx-pre').forEach(el => el.classList.remove('fx-pre'));
        }
    };
    const replay = (el, cls) => { if (!el)
        return; el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); el.addEventListener('animationend', () => el.classList.remove(cls), { once: true }); };
    fx.replay = replay;
    /* ---------- Marcador deslizante ---------- */
    const pills = [];
    function makePill(nav) {
        if (!nav)
            return;
        const pill = document.createElement('span');
        pill.className = 'fx-pill';
        pill.setAttribute('aria-hidden', 'true');
        nav.insertBefore(pill, nav.firstChild);
        const place = instant => {
            const b = nav.querySelector('button[aria-selected="true"]');
            if (!b || !b.offsetWidth) {
                nav.classList.remove('fx-ready');
                return;
            }
            if (instant)
                pill.style.transition = 'none';
            pill.style.width = b.offsetWidth + 'px';
            pill.style.transform = `translateX(${b.offsetLeft}px)`;
            if (instant) {
                void pill.offsetWidth;
                pill.style.transition = '';
            }
            nav.classList.add('fx-ready');
        };
        new MutationObserver(() => place(false)).observe(nav, { subtree: true, attributes: true, attributeFilter: ['aria-selected'] });
        pills.push({ place });
        place(true);
    }
    makePill(document.querySelector('.views'));
    makePill(document.querySelector('.tabs'));
    let rz;
    window.addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => pills.forEach(p => p.place(true)), 80); });
    /* ---------- Troca de visão, guia e tema com transição ---------- */
    const SWAP = '[data-view-btn], .tabs button, #sessionView [role="tab"], #mesaView [role="tab"], [data-sact="mode"]';
    const swapTargets = () => ['main', '#mesaView', '#sessionView'].map(s => document.querySelector(s)).filter(el => el && el.offsetParent !== null);
    let replaying = false;
    function transition(update, dir, kind, part) {
        if (dir)
            root.dataset.fxDir = dir;
        if (kind)
            root.dataset.fxKind = kind;
        if (part)
            part.style.viewTransitionName = 'fx-part';
        const clean = () => { delete root.dataset.fxDir; delete root.dataset.fxKind; if (part)
            part.style.viewTransitionName = ''; };
        try {
            const vt = document.startViewTransition(update);
            vt.finished.then(clean, clean);
            return vt;
        }
        catch (e) {
            clean();
            update();
            return null;
        }
    }
    document.addEventListener('click', e => {
        if (replaying || !fx.on())
            return;
        const b = e.target.closest(SWAP);
        if (!b || b.disabled || b.getAttribute('aria-selected') === 'true')
            return;
        const sibs = b.parentElement ? [...b.parentElement.querySelectorAll(':scope > button')] : [];
        const cur = sibs.findIndex(x => x.getAttribute('aria-selected') === 'true'), nxt = sibs.indexOf(b);
        const dir = fx.full() && cur >= 0 && nxt >= 0 ? (nxt > cur ? 'next' : 'prev') : '';
        if (!document.startViewTransition) {
            setTimeout(() => swapTargets().forEach(el => replay(el, 'fx-enter')), 0);
            return;
        }
        e.stopImmediatePropagation();
        e.preventDefault();
        // Abas internas: só a área que muda se mexe; o cabeçalho fica parado
        const part = b.closest('.tabs') ? document.querySelector('main') : b.closest('#mesaView, #sessionView');
        transition(() => { replaying = true; try {
            b.click();
        }
        finally {
            replaying = false;
        } }, dir, part ? 'part' : '', part);
    }, true);
    // Tema: círculo que se abre a partir do seletor
    const themeSel = $('themeSel');
    if (themeSel)
        themeSel.addEventListener('change', e => {
            if (!fx.on() || !document.startViewTransition)
                return;
            e.stopImmediatePropagation();
            const r = themeSel.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
            const rad = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
            const vt = transition(() => applyTheme(themeSel.value), '', 'theme');
            if (vt)
                vt.ready.then(() => root.animate({ clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${rad}px at ${x}px ${y}px)`] }, { duration: fx.full() ? 650 : 400, easing: 'cubic-bezier(.4,0,.2,1)', pseudoElement: '::view-transition-new(root)' })).catch(() => { });
        }, true);
    // Selo gira ao trocar de visão
    const _setView = setView;
    // @ts-expect-error A função original é trocada de propósito por uma versão ampliada.
    setView = function (v) { _setView(v); if (fx.full())
        replay(document.querySelector('.brand-logo'), 'fx-spin'); };
    /* ---------- Inclinação 3D ---------- */
    const TILT = '.home-card, .home-logo, .portrait, .vx-portrait, .mode-card, .vx-attr, .vx-ring, .brand-seal, .fab-dice';
    let tEl = null, tRaf = 0, tEv = null;
    function untilt() {
        if (!tEl)
            return;
        const el = tEl;
        tEl = null;
        el.classList.remove('fx-tilting');
        el.classList.add('fx-untilt');
        const g = el.querySelector(':scope > .fx-glare');
        if (g)
            g.remove();
        if (el.dataset.fxPos) {
            el.style.position = '';
            delete el.dataset.fxPos;
        }
        setTimeout(() => el.classList.remove('fx-untilt'), 500);
    }
    function tiltFrame() {
        tRaf = 0;
        const e = tEv;
        if (!e)
            return;
        const el = e.target.closest && e.target.closest(TILT);
        if (el !== tEl) {
            untilt();
            if (!el || el.closest('dialog'))
                return;
            tEl = el;
            if (getComputedStyle(el).position === 'static') {
                el.style.position = 'relative';
                el.dataset.fxPos = '1';
            }
            const g = document.createElement('span');
            g.className = 'fx-glare';
            el.appendChild(g);
            el.classList.add('fx-tilting');
        }
        if (!el)
            return;
        const r = el.getBoundingClientRect();
        if (!r.width)
            return;
        const px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height;
        const amp = Math.max(2, Math.min(14, 1700 / Math.max(r.width, r.height)));
        el.style.setProperty('--fx-ry', ((px - .5) * 2 * amp).toFixed(2) + 'deg');
        el.style.setProperty('--fx-rx', ((.5 - py) * 2 * amp).toFixed(2) + 'deg');
        el.style.setProperty('--fx-gx', (px * 100).toFixed(1) + '%');
        el.style.setProperty('--fx-gy', (py * 100).toFixed(1) + '%');
        el.style.setProperty('--fx-s', r.width < 160 ? '1.04' : '1.01');
    }
    if (fine) {
        document.addEventListener('pointermove', e => { if (!fx.full())
            return; tEv = e; if (!tRaf)
            tRaf = requestAnimationFrame(tiltFrame); }, { passive: true });
        document.addEventListener('pointerleave', untilt);
        window.addEventListener('blur', untilt);
    }
    /* ---------- Blocos da ficha surgindo ao rolar ---------- */
    if ('IntersectionObserver' in window) {
        const io = new IntersectionObserver(ents => ents.forEach(en => {
            if (!en.isIntersecting)
                return;
            const el = en.target;
            io.unobserve(el);
            el.classList.add('fx-rise');
            requestAnimationFrame(() => el.classList.remove('fx-pre'));
            setTimeout(() => el.classList.remove('fx-rise'), 800);
        }), { rootMargin: '0px 0px -40px 0px' });
        {
            const start = () => {
                if (!fx.full())
                    return;
                document.querySelectorAll('main section.block').forEach(el => {
                    const r = el.getBoundingClientRect();
                    if (r.top > innerHeight - 20 || !el.offsetParent) {
                        el.classList.add('fx-pre');
                        io.observe(el);
                    }
                });
            };
            if (document.readyState === 'complete')
                start();
            else
                window.addEventListener('load', start, { once: true });
        }
    }
    /* ---------- Números que mudam (contagem de pontos) ---------- */
    const ledger = document.querySelector('.ledger');
    if (ledger) {
        const prev = new WeakMap();
        ledger.querySelectorAll('.big, b').forEach(el => prev.set(el, el.textContent));
        new MutationObserver(ms => {
            if (!fx.on())
                return;
            const seen = new Set();
            ms.forEach(m => { const n = m.target.nodeType === 3 ? m.target.parentElement : m.target; const el = n && n.closest('.big, b'); if (el)
                seen.add(el); });
            seen.forEach(el => { if (prev.get(el) !== el.textContent) {
                if (prev.has(el))
                    replay(el, 'fx-bump');
                prev.set(el, el.textContent);
            } });
        }).observe(ledger, { subtree: true, childList: true, characterData: true });
    }
    document.addEventListener('click', e => {
        const b = e.target.closest('[data-act="attr-inc"], [data-act="attr-dec"]');
        if (!b || !fx.on())
            return;
        const k = b.dataset.k, up = b.dataset.act === 'attr-inc';
        setTimeout(() => { const inp = document.querySelector(`input[data-attr="${k}"]`); const row = inp && inp.closest('.attr'); if (row) {
            row.classList.remove('fx-up', 'fx-down');
            replay(row, up ? 'fx-up' : 'fx-down');
        } }, 0);
    });
    /* ---------- PV na Mesa ---------- */
    let lastPv = null;
    const _renderMesa = renderMesa;
    // @ts-expect-error A função original é trocada de propósito por uma versão ampliada.
    renderMesa = function () {
        const out = _renderMesa.apply(this, arguments);
        try {
            const b = document.querySelector('#mesaView .vx-res.pv .vx-res-val b');
            const pv = b ? parseInt(b.textContent, 10) : null;
            if (fx.on() && pv !== null && lastPv !== null && pv !== lastPv)
                replay(b.closest('.vx-res'), pv < lastPv ? 'fx-hit' : 'fx-heal');
            lastPv = pv;
        }
        catch (e) { }
        return out;
    };
    /* ---------- Mesa de dados ---------- */
    const _throw = DiceTray.throwDice;
    DiceTray.throwDice = function (values) {
        const out = _throw.apply(this, arguments);
        const tray = document.querySelector('.tray');
        if (tray && fx.full() && !reduce) {
            tray.classList.remove('fx-crit-ok', 'fx-crit-fail');
            clearTimeout(fx.thudT);
            fx.thudT = setTimeout(() => replay(tray, 'fx-thud'), 520);
        }
        return out;
    };
    function sparks(tray) {
        for (let i = 0; i < 26; i++) {
            const s = document.createElement('i');
            s.className = 'fx-spark';
            const a = Math.random() * Math.PI * 2, d = 60 + Math.random() * 110;
            s.style.setProperty('--sx', (Math.cos(a) * d).toFixed(0) + 'px');
            s.style.setProperty('--sy', (Math.sin(a) * d * .7 - 20).toFixed(0) + 'px');
            s.style.setProperty('--sz', (Math.random() * 120).toFixed(0) + 'px');
            s.style.animationDelay = (Math.random() * .12).toFixed(2) + 's';
            tray.appendChild(s);
            setTimeout(() => s.remove(), 1200);
        }
    }
    const _test = DiceTray.test;
    DiceTray.test = function () {
        const r = _test.apply(this, arguments);
        if (r && fx.full() && (r.cls === 'crit-ok' || r.cls === 'crit-fail')) {
            clearTimeout(fx.critT);
            fx.critT = setTimeout(() => {
                const tray = document.querySelector('.tray');
                if (!tray)
                    return;
                if (r.cls === 'crit-ok') {
                    tray.classList.add('fx-crit-ok');
                    sparks(tray);
                    setTimeout(() => tray.classList.remove('fx-crit-ok'), 1600);
                }
                else
                    replay(tray, 'fx-crit-fail');
            }, reduce ? 0 : 1150);
        }
        return r;
    };
    /* ---------- Seletor "Efeitos" ---------- */
    let saved = null;
    try {
        saved = localStorage.getItem(KEY);
    }
    catch (e) { }
    fx.set(saved || (reduce ? 'off' : 'full'));
    const sel = $('fxSel');
    if (sel)
        sel.addEventListener('change', e => fx.set(e.target.value));
    return fx;
})();
