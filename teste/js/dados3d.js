"use strict";
/* Dados 3D da mesa: desenho em canvas e lançamento livre */
/* ==========================================================================
   Cada dado é desenhado como um sólido (cubo de quinas arredondadas), sem depender
   do 3D do CSS: não há placas separadas, então não aparece vazio nas quinas.

   Lançamento: sorteia onde cada dado para e simula o movimento de trás para a frente,
   do repouso até sair da mesa. Tocado na ordem certa, o dado entra rolando, bate nas
   bordas e nos outros dados e para com o valor já sorteado virado para cima.
   ========================================================================== */
/* Pintas de cada face, na malha 3×3 (usadas também nos dados da tela inicial) */
const PIPS = { 1: [5], 2: [3, 7], 3: [3, 5, 7], 4: [1, 3, 7, 9], 5: [1, 3, 5, 7, 9], 6: [1, 3, 4, 6, 7, 9] };
const Dados3D = (function () {
    const DURACAO = 1150, PASSOS = 138, DIST = 560; // ms, quadros da simulação, distância da câmera em px
    const RAIO = .73; // raio ocupado por um dado em repouso, em lados (meia diagonal + folga)
    const QUINA = .17, PLACA = .455; // raio da quina e meia largura da placa, em lados
    /* Pintas na malha 3×3, em lados */
    const PINTA = .245, POS = [[0, 0], [-1, -1], [0, -1], [1, -1], [-1, 0], [0, 0], [1, 0], [-1, 1], [0, 1], [1, 1]];
    /* Normal e eixos de cada face; faces opostas somam 7 */
    const FACES = [
        { v: 1, n: [0, 0, 1], a: [1, 0, 0], b: [0, 1, 0] }, { v: 6, n: [0, 0, -1], a: [-1, 0, 0], b: [0, 1, 0] },
        { v: 2, n: [1, 0, 0], a: [0, 0, -1], b: [0, 1, 0] }, { v: 5, n: [-1, 0, 0], a: [0, 0, 1], b: [0, 1, 0] },
        { v: 3, n: [0, -1, 0], a: [1, 0, 0], b: [0, 0, 1] }, { v: 4, n: [0, 1, 0], a: [1, 0, 0], b: [0, 0, -1] }
    ];
    const LUZ = [-.37, -.56, .74];
    const vezes = (m, v) => [
        m[0][0] * v[0] + m[0][1] * v[1] + m[0][2] * v[2], m[1][0] * v[0] + m[1][1] * v[1] + m[1][2] * v[2], m[2][0] * v[0] + m[2][1] * v[1] + m[2][2] * v[2]
    ];
    const produto = (a, b) => a.map(l => [0, 1, 2].map(j => l[0] * b[0][j] + l[1] * b[1][j] + l[2] * b[2][j]));
    function rotacao(x, y, z, ang) {
        const c = Math.cos(ang), s = Math.sin(ang), t = 1 - c;
        return [[t * x * x + c, t * x * y - s * z, t * x * z + s * y], [t * x * y + s * z, t * y * y + c, t * y * z - s * x], [t * x * z - s * y, t * y * z + s * x, t * z * z + c]];
    }
    /* Orientação com a face "valor" para cima e girada "giro" sobre a mesa */
    function repouso(valor, giro) {
        const f = FACES.find(o => o.v === valor);
        return produto(rotacao(0, 0, 1, giro), [f.a, f.b, f.n]);
    }
    const alturaMeia = (r, s) => (Math.abs(r[2][0]) + Math.abs(r[2][1]) + Math.abs(r[2][2])) * s * (.5 - QUINA) + QUINA * s;
    /* Lado do dado conforme a mesa e a quantidade */
    const lado = (W, H, n) => Math.min(52, H * .42, Math.sqrt(.42 * W * H / (n * 4 * RAIO * RAIO)));
    /* Até onde o centro do dado pode ir sem a face de cima sair da mesa */
    function limites(W, H, s) {
        const k = DIST / (DIST - s);
        return { x: Math.max(0, W / 2 / k - RAIO * s), y: Math.max(0, H / 2 / k - RAIO * s) };
    }
    const cabe = (ps, W, H, s) => {
        const l = limites(W, H, s);
        return ps.every(p => Math.abs(p.x) <= l.x + 1 && Math.abs(p.y) <= l.y + 1);
    };
    /* Lugares ao acaso na mesa inteira, sem um dado em cima do outro */
    function sortearPouso(valores, W, H) {
        for (let s = lado(W, H, valores.length);; s *= .93) {
            const l = limites(W, H, s);
            for (let vez = 0; vez < 40; vez++) {
                const ps = [];
                for (const valor of valores) {
                    for (let k = 0; k < 60; k++) {
                        const x = (Math.random() * 2 - 1) * l.x, y = (Math.random() * 2 - 1) * l.y;
                        if (ps.some(p => Math.hypot(p.x - x, p.y - y) < 2 * RAIO * s))
                            continue;
                        ps.push({ x, y, giro: Math.random() * Math.PI * 2, valor });
                        break;
                    }
                }
                if (ps.length === valores.length)
                    return { s, ps };
            }
        }
    }
    /* Uma tentativa de lançamento. Devolve os quadros do fim para o começo e quantos dados entram por fora da mesa. */
    function simular(ps, s, W, H) {
        const l = limites(W, H, s), R = RAIO * s, fora = s * 1.1;
        const lados = [[-1, 0, W], [1, 0, W], [0, 1, H]]; // esquerda, direita ou de baixo (lado do jogador)
        const [ex, ey, vao] = lados[Math.floor(Math.random() * 3)];
        const V = 2.9 * (vao + 2 * s), base = Math.atan2(ey, ex);
        const ds = ps.map(p => {
            const a = base + (Math.random() - .5) * 1.3 + (Math.random() < .3 ? Math.PI : 0);
            return { x: p.x, y: p.y, ux: Math.cos(a), uy: Math.sin(a), ini: Math.random() * .14, andou: 0, bate: .7 + Math.random() * .6,
                r: repouso(p.valor, a + Math.PI / 2 * Math.floor(Math.random() * 4) + (Math.random() - .5) * .5), saiu: false };
        });
        const quadros = [];
        for (let q = 0; q <= PASSOS; q++) {
            const t = q / PASSOS;
            quadros.push(ds.map(d => {
                const u = Math.max(0, (t - d.ini) / (1 - d.ini));
                const pulo = Math.abs(Math.sin(u * u * Math.PI * 3.2)) * s * 1.7 * d.bate * Math.pow(u, 1.3);
                return { x: d.x, y: d.y, z: alturaMeia(d.r, s) + pulo, r: d.r };
            }));
            const vel = ds.map(d => t <= d.ini ? 0 : V * Math.pow((t - d.ini) / (1 - d.ini), 1.5));
            const abre = t > .5;
            ds.forEach((d, i) => {
                const passo = vel[i] * DURACAO / 1000 / PASSOS;
                if (!passo)
                    return;
                d.x += d.ux * passo;
                d.y += d.uy * passo;
                const antes = d.andou;
                d.andou += passo;
                // o último trecho é só deslizando: o dado tomba na face e escorrega um pouco
                const rolou = Math.max(0, d.andou - s * .14) - Math.max(0, antes - s * .14);
                if (rolou)
                    d.r = produto(rotacao(-d.uy, d.ux, 0, rolou / (s * .56)), d.r);
                if (d.saiu)
                    return;
                if (Math.abs(d.x) > l.x && d.x * d.ux > 0) {
                    if (abre && ex && d.x * ex > 0)
                        d.saiu = true;
                    else {
                        d.ux = -d.ux;
                        d.x = Math.sign(d.x) * l.x;
                    }
                }
                if (Math.abs(d.y) > l.y && d.y * d.uy > 0) {
                    if (abre && ey && d.y * ey > 0)
                        d.saiu = true;
                    else {
                        d.uy = -d.uy;
                        d.y = Math.sign(d.y) * l.y;
                    }
                }
            });
            for (let i = 0; i < ds.length; i++)
                for (let j = i + 1; j < ds.length; j++) {
                    const a = ds[i], b = ds[j];
                    let nx = b.x - a.x, ny = b.y - a.y;
                    const dist = Math.hypot(nx, ny) || 1;
                    if (dist >= 2 * R)
                        continue;
                    nx /= dist;
                    ny /= dist;
                    const va = vel[i], vb = vel[j], rel = (a.ux * va - b.ux * vb) * nx + (a.uy * va - b.uy * vb) * ny;
                    if (rel <= 0)
                        continue;
                    // choque elástico; quem ainda está parado conta como peso fixo
                    const pa = !va ? 0 : !vb ? 2 : 1, pb = !vb ? 0 : !va ? 2 : 1;
                    const vira = (d, v, k) => { if (!k)
                        return; const x = d.ux * v + k * rel * nx, y = d.uy * v + k * rel * ny, m = Math.hypot(x, y); if (m > 1e-6) {
                        d.ux = x / m;
                        d.uy = y / m;
                    } };
                    vira(a, va, -pa);
                    vira(b, vb, pb);
                }
        }
        const fim = quadros[PASSOS];
        const entram = fim.filter(d => Math.abs(d.x) > W / 2 + fora || Math.abs(d.y) > H / 2 + fora).length;
        let perto = 0; // dados que se atravessam no caminho
        quadros.forEach(f => f.forEach((a, i) => { for (let j = i + 1; j < f.length; j++)
            if (Math.hypot(a.x - f[j].x, a.y - f[j].y) < 1.7 * R && Math.abs(a.x) < W / 2 && Math.abs(a.y) < H / 2)
                perto++; }));
        return { quadros, nota: entram * 1000 - perto, otimo: entram === ps.length && !perto };
    }
    /* Tenta alguns lançamentos e fica com o melhor: todos entrando por fora e sem se atravessar */
    function lancar(ps, s, W, H) {
        let melhor = null;
        const ate = performance.now() + 25;
        for (let k = 0; k < 80 && (k < 1 || performance.now() < ate); k++) {
            const t = simular(ps, s, W, H);
            if (!melhor || t.nota > melhor.nota)
                melhor = t;
            if (t.otimo)
                break;
        }
        const quadros = melhor.quadros.reverse();
        // com muitos dados, nem todos conseguem vir de fora: esses surgem aos poucos em vez de aparecer de repente
        quadros[0].forEach((d, i) => { if (Math.abs(d.x) < W / 2 + s * .7 && Math.abs(d.y) < H / 2 + s * .7)
            for (let q = 0; q < 22; q++)
                quadros[q][i].surge = q / 22; });
        return quadros;
    }
    /* ---------- Desenho ---------- */
    function cores(el) {
        const c = getComputedStyle(el), v = (n) => c.getPropertyValue(n).trim();
        return { face: v('--die-face') || '#f1e5cc', borda: v('--die-edge') || '#cdb68b', pinta: v('--die-pip') || '#5a1d16', um: v('--die-pip-red') || '#a8281c', brilho: v('--die-shine') || '#fff', sombra: v('--die-shade') || '84,50,14' };
    }
    /* Contorno convexo de um conjunto de pontos */
    function contorno(ps) {
        ps.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
        const meia = (l) => {
            const h = [];
            for (const p of l) {
                while (h.length > 1 && (h[h.length - 1][0] - h[h.length - 2][0]) * (p[1] - h[h.length - 2][1]) - (h[h.length - 1][1] - h[h.length - 2][1]) * (p[0] - h[h.length - 2][0]) <= 0)
                    h.pop();
                h.push(p);
            }
            h.pop();
            return h;
        };
        return meia(ps).concat(meia(ps.slice().reverse()));
    }
    const tracar = (g, ps) => { g.beginPath(); ps.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.closePath(); };
    const sombraTom = (n) => Math.max(0, Math.min(.42, .36 * (1 - (n[0] * LUZ[0] + n[1] * LUZ[1] + n[2] * LUZ[2])) - .08));
    function sombra(g, d, s) {
        const alto = Math.max(0, d.z - s / 2), r = s * (.82 + alto / s * .22), x = d.x + s * .07 + alto * .22, y = d.y + s * .13 + alto * .34;
        const gr = g.createRadialGradient(x, y, r * .35, x, y, r), a = .6 / (1 + alto / s * 1.3);
        gr.addColorStop(0, `rgba(0,0,0,${a.toFixed(3)})`);
        gr.addColorStop(1, 'rgba(0,0,0,0)');
        g.fillStyle = gr;
        g.fillRect(x - r, y - r, 2 * r, 2 * r);
    }
    function dado(g, d, s, c) {
        const proj = (p) => { const v = vezes(d.r, p), k = DIST / (DIST - d.z - v[2]); return [(d.x + v[0]) * k, (d.y + v[1]) * k, k]; };
        const q = s * (.5 - QUINA), pts = [];
        for (const x of [-q, q])
            for (const y of [-q, q])
                for (const z of [-q, q]) {
                    const [cx, cy, k] = proj([x, y, z]), r = QUINA * s * k;
                    for (let i = 0; i < 20; i++)
                        pts.push([cx + Math.cos(i * Math.PI / 10) * r, cy + Math.sin(i * Math.PI / 10) * r]);
                }
        // corpo maciço: preenche a silhueta inteira do dado
        const [mx, my, mk] = proj([0, 0, 0]), rr = s * .95 * mk;
        const corpo = g.createRadialGradient(mx - s * .3, my - s * .4, 0, mx - s * .1, my - s * .15, rr);
        corpo.addColorStop(0, c.face);
        corpo.addColorStop(1, c.borda);
        g.save();
        tracar(g, contorno(pts));
        g.fillStyle = corpo;
        g.fill();
        g.clip();
        for (const f of FACES) {
            const n = vezes(d.r, f.n), centro = [d.x + n[0] * s / 2, d.y + n[1] * s / 2, d.z + n[2] * s / 2];
            if (-centro[0] * n[0] - centro[1] * n[1] + (DIST - centro[2]) * n[2] <= 0)
                continue; // face de costas para a câmera
            const noPlano = (u, v) => proj([0, 1, 2].map(i => f.n[i] * s / 2 + f.a[i] * u * s + f.b[i] * v * s));
            const placa = [], rc = .15, m = PLACA - rc;
            [[m, m, 0], [-m, m, 1], [-m, -m, 2], [m, -m, 3]].forEach(([u, v, k]) => { for (let i = 0; i <= 6; i++) {
                const a = (k + i / 6) * Math.PI / 2;
                placa.push(noPlano(u + Math.cos(a) * rc, v + Math.sin(a) * rc));
            } });
            const [fx, fy, fk] = noPlano(0, 0), claro = g.createRadialGradient(fx - s * .2, fy - s * .25, 0, fx - s * .2, fy - s * .25, s * 1.02 * fk);
            claro.addColorStop(0, c.brilho);
            claro.addColorStop(.55, c.face);
            claro.addColorStop(1, c.borda);
            tracar(g, placa);
            g.fillStyle = claro;
            g.fill();
            const tom = sombraTom(n);
            if (tom > .01) {
                g.fillStyle = `rgba(${c.sombra},${tom.toFixed(3)})`;
                g.fill();
            }
            const rp = f.v === 1 ? .135 : .096;
            for (const p of PIPS[f.v]) {
                const [u, v] = POS[p], bola = [], luz = [];
                for (let i = 0; i < 18; i++) {
                    const a = i * Math.PI / 9, x = Math.cos(a), y = Math.sin(a);
                    bola.push(noPlano(u * PINTA + x * rp, v * PINTA + y * rp));
                    luz.push(noPlano(u * PINTA + x * rp * .55, v * PINTA + y * rp * .55));
                }
                tracar(g, bola);
                g.fillStyle = f.v === 1 ? c.um : c.pinta;
                g.fill();
                tracar(g, luz);
                g.fillStyle = 'rgba(255,255,255,.13)';
                g.fill();
            }
        }
        g.restore();
    }
    /* ---------- Mesa ---------- */
    function criar(tela) {
        const g = tela.getContext('2d');
        let valores = [], ps = null, s = 0, W = 0, H = 0, quadros = null, inicio = 0, raf = 0, tons = null;
        const parados = () => ps.map(p => ({ x: p.x, y: p.y, z: s / 2, r: repouso(p.valor, p.giro) }));
        function medir() {
            W = tela.clientWidth;
            H = tela.clientHeight;
            if (!W || !H)
                return false;
            const e = Math.min(3, window.devicePixelRatio || 1), w = Math.round(W * e), h = Math.round(H * e);
            if (tela.width !== w || tela.height !== h) {
                tela.width = w;
                tela.height = h;
            }
            g.setTransform(e, 0, 0, e, w / 2, h / 2);
            return true;
        }
        function pintar(ds) {
            g.clearRect(-W / 2 - 1, -H / 2 - 1, W + 2, H + 2);
            ds.forEach(d => { g.globalAlpha = d.surge ?? 1; sombra(g, d, s); });
            ds.slice().sort((a, b) => a.z - b.z).forEach(d => { g.globalAlpha = d.surge ?? 1; dado(g, d, s, tons); });
            g.globalAlpha = 1;
        }
        function quadro(agora) {
            raf = 0;
            if (!quadros)
                return;
            const i = Math.floor(Math.max(0, agora - inicio) / DURACAO * PASSOS);
            if (i >= PASSOS) {
                quadros = null;
                pintar(parados());
                return;
            }
            pintar(quadros[i]);
            raf = requestAnimationFrame(quadro);
        }
        /* Mesa escondida, mudou de tamanho ou trocou o tema: redesenha sem mexer nos dados que ainda cabem */
        function ajustar() {
            if (!valores.length || !medir())
                return;
            tons = cores(tela);
            if (!ps || !cabe(ps, W, H, s) || s > H * .5) {
                quadros = null;
                const n = sortearPouso(valores, W, H);
                s = n.s;
                ps = n.ps;
            }
            if (!quadros)
                pintar(parados());
        }
        new ResizeObserver(ajustar).observe(tela);
        new MutationObserver(ajustar).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
        return {
            lancar(vs, parado) {
                valores = vs.slice();
                ps = null;
                quadros = null;
                cancelAnimationFrame(raf);
                raf = 0;
                if (!medir())
                    return; // mesa escondida: aparece já parada quando abrir
                tons = cores(tela);
                const n = sortearPouso(valores, W, H);
                s = n.s;
                ps = n.ps;
                if (parado) {
                    pintar(parados());
                    return;
                }
                quadros = lancar(ps, s, W, H);
                // o pouso guarda o giro que a simulação escolheu
                quadros[PASSOS].forEach((d, i) => { const f = FACES.find(o => o.v === ps[i].valor), a = vezes(d.r, f.a); ps[i].giro = Math.atan2(a[1], a[0]); });
                inicio = performance.now();
                quadro(inicio);
            }
        };
    }
    return { criar, DURACAO };
})();
