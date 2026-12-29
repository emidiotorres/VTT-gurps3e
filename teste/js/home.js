"use strict";
/* Tela inicial, fundo animado e visual por raça */
/* ==========================================================================
   v1.8: TELA INICIAL, FUNDO ANIMADO E VISUAL POR RAÇA
   ========================================================================== */
const RACE_FX = {
    humano: { c: '', g: '⚔', p: '' },
    anao: { c: '#e8843c', g: '⚒', p: 'embers' }, elfo: { c: '#7fd18b', g: '❦', p: 'leaves' }, elfo_negro: { c: '#a77bff', g: '☾', p: 'sparkles' },
    meio_elfo: { c: '#9fd3a0', g: '✧', p: 'leaves' }, gnomo: { c: '#5fc3e4', g: '⚙', p: 'sparkles' }, goblin: { c: '#9ccc3c', g: '✹', p: 'spores' },
    hobgoblin: { c: '#d0703c', g: '✠', p: 'embers' }, halfling: { c: '#f0c060', g: '❀', p: 'petals' }, kobold: { c: '#c98a46', g: '⛏', p: 'dust' },
    minotauro: { c: '#c0503a', g: '♉', p: 'dust' }, orc: { c: '#d8473a', g: '⚔', p: 'embers' }, meio_orc: { c: '#c46a4a', g: '⚔', p: 'embers' },
    reptante: { c: '#4fbf8f', g: '≋', p: 'spores' }, centauro: { c: '#9cbf5a', g: '➶', p: 'leaves' }, gigante: { c: '#a9c3db', g: '⛰', p: 'snow' },
    ogro: { c: '#a08a58', g: '☗', p: 'dust' }, vampiro: { c: '#c0182e', g: '☥', p: 'mist' }
};
/* Fantasy Folk: medalhas das raças novas; as versões revistas usam a medalha e o desenho da raça antiga */
Object.assign(RACE_FX, { ff_bale: { c: '#9b1b30', g: '☥', p: 'mist' }, ff_onocentauro: { c: '#b39a6a', g: '➶', p: 'dust' }, ff_ellyllon: { c: '#f3a6e0', g: '❀', p: 'sparkles' }, ff_ellyllon_real: { c: '#ffd36b', g: '♛', p: 'sparkles' }, ff_elfo_sombrio_radical: { c: '#b9a3ff', g: '☽', p: 'sparkles' }, ff_cavalo_nobre: { c: '#e7e2d0', g: '♞', p: 'dust' }, ff_fauno: { c: '#b5d36b', g: '♫', p: 'leaves' }, ff_homem_peixe: { c: '#3f9db3', g: '≈', p: 'mist' }, ff_gargula: { c: '#8f96a3', g: '♜', p: 'dust' }, ff_ghoul: { c: '#7e8f62', g: '☠', p: 'spores' }, ff_ghoul_degenerado: { c: '#6a7552', g: '☠', p: 'spores' }, ff_gigante_enorme: { c: '#b8cbe0', g: '⛰', p: 'snow' }, ff_gigante_colossal: { c: '#cfdcea', g: '⛰', p: 'snow' }, ff_grande_aguia: { c: '#d9a441', g: '✈', p: 'leaves' }, ff_homem_inseto: { c: '#7fae3c', g: '✲', p: 'spores' }, ff_guerreiro_inseto: { c: '#9a6b2c', g: '✲', p: 'dust' }, ff_leprechaun: { c: '#3fbf5f', g: '☘', p: 'sparkles' }, ff_tritao: { c: '#45b5c9', g: '♆', p: 'mist' }, ff_golfinho: { c: '#6fb7e0', g: '≋', p: 'mist' }, ff_meio_ogro: { c: '#a5885a', g: '☗', p: 'dust' }, ff_orc: { c: '#d8473a', g: '⚔', p: 'embers' }, ff_homem_reptil: { c: '#4fbf8f', g: '≋', p: 'spores' }, ff_homem_selvagem: { c: '#6f9a4a', g: '♣', p: 'leaves' }, ff_sasquatch: { c: '#e6e6e6', g: '♣', p: 'snow' }, ff_povo_alado: { c: '#9ad3f0', g: '✧', p: 'leaves' } });
Object.entries({ ff_anao: 'anao', ff_gnomo: 'gnomo', ff_elfo: 'elfo', ff_meio_elfo: 'meio_elfo', ff_elfo_sombrio: 'elfo_negro', ff_hobgoblin: 'hobgoblin', ff_halfling: 'halfling', ff_kobold: 'kobold', ff_minotauro: 'minotauro', ff_meio_orc: 'meio_orc', ff_centauro: 'centauro', ff_gigante: 'gigante', ff_ogro: 'ogro', ff_orc: 'orc', ff_homem_reptil: 'reptante' }).forEach(([k, b]) => { RACE_FX[k] = RACE_FX[k] || RACE_FX[b]; if (RACE_ICONS[b] && !RACE_ICONS[k])
    RACE_ICONS[k] = RACE_ICONS[b]; });
function applyHomeIcons() {
    Object.entries(HOME_ICONS).forEach(([go, src]) => { const i = document.querySelector(`.home-card[data-go="${go}"] .hc-gem i`); if (!i || i.classList.contains('hc-img'))
        return; i.style.setProperty('--gi', `url("${src}")`); i.classList.add('hc-img'); i.setAttribute('aria-hidden', 'true'); });
}
function applyBlockIcons() {
    Object.entries(BLOCK_ICONS).forEach(([id, src]) => { const h = document.getElementById(id); if (!h || h.classList.contains('fx-gi'))
        return; h.style.setProperty('--gi', `url("${src}")`); h.classList.add('fx-gi'); });
}
const THEME_FX = { grimorio: 'embers', pergaminho: 'dust', pedra: 'snow', neon: 'rain', branco: 'dust', preto: 'dust' };
/* ---------- Fundo com partículas (profundidade: as do "fundo" são menores, mais lentas e mais apagadas) ---------- */
const Scene = (function () {
    const cv = document.createElement('canvas');
    cv.id = 'fxScene';
    cv.setAttribute('aria-hidden', 'true');
    document.body.insertBefore(cv, document.body.firstChild);
    const ctx = cv.getContext('2d');
    let W = 0, H = 0, parts = [], kind = '', color = '#d6aa55', color2 = '#ff3ea8', raf = 0, espera = 0, mx = .5, my = .5, last = 0;
    function resize() { const d = 1; W = innerWidth; H = innerHeight; cv.width = W * d; cv.height = H * d; ctx.setTransform(d, 0, 0, d, 0, 0); }
    const rnd = (a, b) => a + Math.random() * (b - a);
    function spawn(init) {
        const z = rnd(.25, 1), p = { z, x: rnd(0, W), y: init ? rnd(0, H) : 0, a: rnd(0, 6.28), va: rnd(-.03, .03), t: rnd(0, 6.28), life: rnd(200, 600) };
        switch (kind) {
            case 'embers':
                p.vy = -rnd(.25, .9) * z;
                p.vx = rnd(-.15, .15);
                p.s = rnd(1.2, 2.8) * z;
                if (!init)
                    p.y = H + 10;
                break;
            case 'spores':
                p.vy = -rnd(.08, .3) * z;
                p.vx = rnd(-.1, .1);
                p.s = rnd(1.5, 4) * z;
                if (!init)
                    p.y = H + 10;
                break;
            case 'leaves':
            case 'petals':
                p.vy = rnd(.35, .9) * z;
                p.vx = rnd(-.2, .3);
                p.s = rnd(5, 10) * z;
                if (!init)
                    p.y = -10;
                break;
            case 'snow':
                p.vy = rnd(.3, 1) * z;
                p.vx = rnd(-.15, .15);
                p.s = rnd(1, 3) * z;
                if (!init)
                    p.y = -10;
                break;
            case 'rain':
                p.vy = rnd(3, 8) * z;
                p.vx = 0;
                p.s = rnd(8, 26) * z;
                p.c2 = Math.random() < .3;
                if (!init)
                    p.y = -30;
                break;
            case 'mist':
                p.vy = rnd(-.08, .08);
                p.vx = rnd(-.15, .15);
                p.s = rnd(120, 280);
                break;
            case 'sparkles':
                p.vy = rnd(-.05, .05);
                p.vx = rnd(-.05, .05);
                p.s = rnd(1.5, 3.5) * z;
                break;
            default:
                p.vy = rnd(-.12, .12);
                p.vx = rnd(-.12, .12);
                p.s = rnd(.8, 2.2) * z;
        }
        return p;
    }
    function count() { const k = Math.min(1.6, Math.max(.5, W * H / (1280 * 800))); return Math.round((kind === 'mist' ? 9 : kind === 'rain' ? 70 : 48) * k); }
    function draw(p) {
        const ox = (mx - .5) * 26 * p.z, oy = (my - .5) * 16 * p.z, x = p.x + ox, y = p.y + oy;
        const tw = .55 + .45 * Math.sin(p.t);
        switch (kind) {
            case 'leaves':
            case 'petals': {
                ctx.save();
                ctx.translate(x, y);
                ctx.rotate(p.a);
                ctx.scale(1, .45 + .55 * Math.abs(Math.sin(p.t)));
                ctx.globalAlpha = .25 + .45 * p.z;
                ctx.fillStyle = kind === 'petals' && p.z > .6 ? '#f5b7c8' : color;
                ctx.beginPath();
                ctx.ellipse(0, 0, p.s, p.s * .45, 0, 0, 6.283);
                ctx.fill();
                ctx.restore();
                break;
            }
            case 'rain':
                ctx.globalAlpha = .12 + .3 * p.z;
                ctx.strokeStyle = p.c2 ? color2 : color;
                ctx.lineWidth = p.z * 1.4;
                ctx.beginPath();
                ctx.moveTo(x, y);
                ctx.lineTo(x, y - p.s);
                ctx.stroke();
                break;
            case 'mist': {
                const g = ctx.createRadialGradient(x, y, 0, x, y, p.s);
                g.addColorStop(0, color);
                g.addColorStop(1, 'transparent');
                ctx.globalAlpha = .07;
                ctx.fillStyle = g;
                ctx.fillRect(x - p.s, y - p.s, p.s * 2, p.s * 2);
                break;
            }
            case 'sparkles':
                ctx.globalAlpha = (.2 + .6 * p.z) * Math.max(0, Math.sin(p.t));
                ctx.strokeStyle = color;
                ctx.lineWidth = 1;
                ctx.beginPath();
                ctx.moveTo(x - p.s * 2, y);
                ctx.lineTo(x + p.s * 2, y);
                ctx.moveTo(x, y - p.s * 2);
                ctx.lineTo(x, y + p.s * 2);
                ctx.stroke();
                ctx.fillStyle = '#fff';
                ctx.fillRect(x - .6, y - .6, 1.2, 1.2);
                break;
            default: {
                ctx.fillStyle = color;
                if (kind === 'embers' || kind === 'spores') {
                    ctx.globalAlpha = .08 * p.z * tw;
                    ctx.beginPath();
                    ctx.arc(x, y, p.s * 3.2, 0, 6.283);
                    ctx.fill();
                }
                ctx.globalAlpha = (kind === 'snow' ? .3 + .5 * p.z : (.18 + .5 * p.z) * tw);
                if (kind === 'snow')
                    ctx.fillStyle = '#eef4fb';
                ctx.beginPath();
                ctx.arc(x, y, p.s, 0, 6.283);
                ctx.fill();
            }
        }
    }
    function frame(ts) {
        raf = 0;
        if (!kind)
            return;
        const dt = Math.min(3, last ? (ts - last) / 16.7 : 1);
        last = ts;
        ctx.clearRect(0, 0, W, H);
        for (let i = 0; i < parts.length; i++) {
            const p = parts[i];
            p.t += .03 * dt;
            p.a += p.va * dt;
            p.x += (p.vx + (kind === 'leaves' || kind === 'petals' || kind === 'embers' ? Math.sin(p.t) * .35 * p.z : 0)) * dt;
            p.y += p.vy * dt;
            if (kind === 'sparkles' || kind === 'dust' || kind === 'mist') {
                p.life -= dt;
                if (p.life < 0) {
                    parts[i] = spawn(true);
                    continue;
                }
            }
            if (p.y < -40 || p.y > H + 40 || p.x < -300 || p.x > W + 300) {
                parts[i] = spawn(false);
                if (kind === 'leaves' || kind === 'petals' || kind === 'snow' || kind === 'rain')
                    parts[i].x = rnd(0, W);
                else
                    parts[i].x = rnd(0, W);
                continue;
            }
            draw(p);
        }
        ctx.globalAlpha = 1;
        agendar();
    }
    /* Cada quadro faz o navegador remontar a tela inteira: 30 por segundo bastam para partículas lentas */
    function agendar() { espera = window.setTimeout(() => { espera = 0; raf = requestAnimationFrame(frame); }, 25); }
    function stop() { if (raf)
        cancelAnimationFrame(raf); clearTimeout(espera); raf = espera = 0; ctx.clearRect(0, 0, W, H); }
    function update() {
        const view = document.body.dataset.view;
        // na Mesa e na Campanha as partículas ficam paradas: lá a tela precisa responder na hora
        const on = document.documentElement.dataset.fx === 'full' && !document.hidden && view !== 'mesa' && view !== 'sessao';
        const rk = document.documentElement.dataset.race || 'humano', R = RACE_FX[rk] || RACE_FX.humano;
        const cs = getComputedStyle(document.documentElement);
        let k = THEME_FX[document.documentElement.dataset.theme] || 'dust', c = cs.getPropertyValue('--accent').trim() || '#d6aa55';
        if (view === 'ficha' && R.p) {
            k = R.p;
            if (!/^(branco|preto)$/.test(document.documentElement.dataset.theme))
                c = R.c;
        }
        color2 = cs.getPropertyValue('--accent-2').trim() || color2;
        if (!on) {
            kind = '';
            stop();
            return;
        }
        if (k !== kind || c !== color) {
            kind = k;
            color = c;
            parts = [];
            const n = count();
            for (let i = 0; i < n; i++)
                parts.push(spawn(true));
        }
        if (!raf && !espera) {
            last = 0;
            raf = requestAnimationFrame(frame);
        }
    }
    resize();
    window.addEventListener('resize', () => { resize(); if (kind) {
        const n = count();
        while (parts.length < n)
            parts.push(spawn(true));
        parts.length = n;
    } });
    document.addEventListener('pointermove', e => { mx = e.clientX / (W || 1); my = e.clientY / (H || 1); }, { passive: true });
    document.addEventListener('visibilitychange', update);
    return { update };
})();
/* ---------- Medalha da raça ao lado do retrato ---------- */
(function () {
    const por = $('portrait');
    if (!por)
        return;
    const wrap = document.createElement('div');
    wrap.className = 'race-medal-wrap';
    por.parentNode.insertBefore(wrap, por);
    wrap.appendChild(por);
    const medal = document.createElement('div');
    medal.className = 'race-medal';
    medal.setAttribute('aria-hidden', 'true');
    medal.innerHTML = '<div class="rm-coin"><span class="rm-face a"></span><span class="rm-face b"></span></div>';
    wrap.appendChild(medal);
    let lastK = null;
    function applyRace() {
        const k = (characterState.race && characterState.race.k) || 'humano';
        if (k === lastK)
            return;
        lastK = k;
        const R = RACE_FX[k] || RACE_FX.humano, root = document.documentElement;
        root.dataset.race = k;
        if (R.c)
            root.style.setProperty('--rc', R.c);
        else
            root.style.removeProperty('--rc');
        const ic = RACE_ICONS[k];
        ['.a', '.b'].forEach(sel => {
            const f = medal.querySelector(sel);
            if (ic) {
                f.textContent = '';
                const s = document.createElement('i');
                s.className = 'rm-ico';
                s.style.setProperty('--ic', `url("${ic}")`);
                f.appendChild(s);
            }
            else
                f.textContent = R.g;
        });
        medal.title = characterState.meta.raca || 'Humano';
        if (FX.full())
            FX.replay(medal, 'fx-spin');
        Scene.update();
    }
    const _ucs = updateCharacterSheet;
    // @ts-expect-error A função original é trocada de propósito por uma versão ampliada.
    updateCharacterSheet = function () { const out = _ucs.apply(this, arguments); try {
        applyRace();
        applyBlockIcons();
    }
    catch (e) { } return out; };
    applyBlockIcons();
    applyHomeIcons();
    applyRace();
})();
/* ---------- Tela inicial ---------- */
(function () {
    const navBtn = v => document.querySelector(`[data-view-btn="${v}"]`);
    const go = v => { const b = navBtn(v); if (b)
        b.click(); };
    // dados flutuando no fundo
    const box = $('homeDice');
    if (box && typeof PIPS !== 'undefined') {
        const spots = [[8, 18, -260, .9], [86, 14, -120, 1], [14, 72, -60, 1.1], [80, 70, -320, .8], [3, 44, -420, .7], [62, 90, -200, .9], [94, 46, -520, .6]];
        box.innerHTML = spots.map(([l, t, z, s], i) => `<div class="hd-die" style="left:${l}%;top:${t}%;--z:${z}px;--t:${10 + i * 2}s;--r:${16 + i * 5}s;--dx:${(i % 2 ? -1 : 1) * (20 + i * 6)}px;--dy:${-30 - i * 5}px;scale:${s}">
      <div class="die"><b class="die-core cx"></b><b class="die-core cy"></b><b class="die-core"></b>${[1, 2, 3, 4, 5, 6].map(f => `<div class="face f${f}">${PIPS[f].map(p => `<i class="p${p}"></i>`).join('')}</div>`).join('')}</div></div>`).join('');
    }
    function fillHome() {
        const m = characterState.meta, el = $('homeChar');
        if (!el)
            return;
        if (m.nome)
            el.innerHTML = `<br>Continuar com <strong>${esc(m.nome)}</strong>${m.raca ? ' · ' + esc(m.raca) : ''} · ${esc($('lgSpent') ? $('lgSpent').textContent : '0')} de ${esc(String(characterState.campaign.points))} pontos.`;
        else
            el.textContent = '';
    }
    document.querySelectorAll('[data-go]').forEach(b => b.addEventListener('click', () => go(b.dataset.go)));
    document.querySelector('.brand').addEventListener('click', () => go('inicio'));
    const imp = document.querySelector('[data-home="import"]');
    if (imp)
        imp.addEventListener('click', () => $('fileImport').click());
    $('fileImport').addEventListener('change', () => { if (document.body.dataset.view === 'inicio')
        setTimeout(() => go('ficha'), 250); });
    const _sv = setView;
    // @ts-expect-error A função original é trocada de propósito por uma versão ampliada.
    setView = function (v) { _sv(v); if (v === 'inicio')
        fillHome(); Scene.update(); };
    const _at = applyTheme;
    // @ts-expect-error A função original é trocada de propósito por uma versão ampliada.
    applyTheme = function (t) { _at(t); Scene.update(); };
    $('fxSel').addEventListener('change', () => Scene.update());
    fillHome();
    Scene.update();
})();
