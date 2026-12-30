"use strict";
/* Tela livre: arrastar, aproximar e tocar num quadro grande com o dedo ou o mouse. Serve ao mapa do mundo e ao mural.
   "palco" é a janela fixa; "chao" é o que se move dentro dela. Os itens que dá para arrastar têm data-pega. */
const TelaLivre = (function () {
    function ligar(palco, chao, o) {
        let x0 = 0, y0 = 0, z = 1;
        const T = new Map(), min = o.min || .1, max = o.max || 4;
        let pego = null, ini = null, andou = false;
        const mover = () => { chao.style.transform = `translate(${x0}px,${y0}px) scale(${z})`; chao.style.setProperty('--z', String(z)); if (o.aoZoom)
            o.aoZoom(z); };
        const em = ev => { const r = palco.getBoundingClientRect(); return [ev.clientX - r.left, ev.clientY - r.top]; };
        const ponto = (p) => [(p[0] - x0) / z, (p[1] - y0) / z];
        function zoom(f, cx = palco.clientWidth / 2, cy = palco.clientHeight / 2) { const n = Math.max(min, Math.min(max, z * f)); x0 = cx - (cx - x0) * n / z; y0 = cy - (cy - y0) * n / z; z = n; mover(); }
        function ver(ax, ay, bx, by, teto = 1.25) { const w = palco.clientWidth, h = palco.clientHeight; if (!w || !h)
            return; z = Math.max(min, Math.min(teto, w / Math.max(1, bx - ax), h / Math.max(1, by - ay))); x0 = w / 2 - (ax + bx) / 2 * z; y0 = h / 2 - (ay + by) / 2 * z; mover(); }
        const centrar = (x, y) => { x0 = palco.clientWidth / 2 - x * z; y0 = palco.clientHeight / 2 - y * z; mover(); };
        const fora = ev => ev.target.closest('.te-zoom,input,textarea,select,.mr-busca');
        palco.addEventListener('pointerdown', ev => { if (ev.button || fora(ev))
            return; T.set(ev.pointerId, em(ev)); if (T.size === 1) {
            const el = ev.target.closest('[data-pega]');
            pego = el && (!o.pode || o.pode(el)) ? el : null;
            ini = em(ev);
            andou = false;
        }
        else {
            if (pego && andou && o.soltar)
                o.soltar(pego);
            pego = null;
            andou = true;
        } });
        palco.addEventListener('pointermove', ev => {
            const a = T.get(ev.pointerId);
            if (!a)
                return;
            const n = em(ev);
            if (!andou && ini && Math.hypot(n[0] - ini[0], n[1] - ini[1]) < 6)
                return;
            if (!andou) {
                andou = true;
                try {
                    palco.setPointerCapture(ev.pointerId);
                }
                catch (e) { }
            }
            if (T.size >= 2) {
                const b = [...T].find(([k]) => k !== ev.pointerId)[1], d0 = Math.hypot(a[0] - b[0], a[1] - b[1]) || 1, d1 = Math.hypot(n[0] - b[0], n[1] - b[1]) || 1;
                x0 += (n[0] - a[0]) / 2;
                y0 += (n[1] - a[1]) / 2;
                zoom(d1 / d0, (n[0] + b[0]) / 2, (n[1] + b[1]) / 2);
            }
            else if (pego && o.arrastar)
                o.arrastar(pego, (n[0] - a[0]) / z, (n[1] - a[1]) / z);
            else {
                x0 += n[0] - a[0];
                y0 += n[1] - a[1];
                mover();
            }
            T.set(ev.pointerId, n);
        });
        const solta = ev => { if (!T.delete(ev.pointerId) || T.size)
            return; if (andou && pego && o.soltar)
            o.soltar(pego); pego = null; setTimeout(() => { andou = false; }, 0); };
        palco.addEventListener('pointerup', solta);
        palco.addEventListener('pointercancel', solta);
        palco.addEventListener('click', ev => { if (andou || fora(ev))
            return; o.tocar(ponto(em(ev)), ev.target); });
        palco.addEventListener('wheel', ev => { if (fora(ev) && ev.target.closest('textarea'))
            return; ev.preventDefault(); const c = em(ev); zoom(Math.exp(-ev.deltaY * .0015), c[0], c[1]); }, { passive: false });
        palco.addEventListener('scroll', () => { palco.scrollLeft = palco.scrollTop = 0; });
        mover();
        return { zoom, ver, centrar, lado: () => [palco.clientWidth, palco.clientHeight], meio: () => ponto([palco.clientWidth / 2, palco.clientHeight / 2]), estado: () => [x0, y0, z], voltar(e) { [x0, y0, z] = e; mover(); } };
    }
    const botoes = '<div class="te-zoom"><button type="button" data-tl="mais" aria-label="Aproximar">＋</button><button type="button" data-tl="menos" aria-label="Afastar">−</button><button type="button" data-tl="tudo">Ver tudo</button></div>';
    return { ligar, botoes };
})();
