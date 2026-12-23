/** Planta da cripta: # parede, . piso, P pilar, S sarcófago, D porta. */
const PLANTA = [
    '###############',
    '####.......####',
    '#....P...P....#',
    '#......S......#',
    'D......S......#',
    '#.............#',
    '#....P...P..###',
    '####.......####',
    '###############',
];
const S = 46, ALT = S * Math.sqrt(3), COLS = 15, LINS = PLANTA.length;
export const LARGURA = Math.round(S * 1.5 * (COLS - 1) + S * 2), ALTURA = Math.round(ALT * (LINS + .5));
const TOCHAS = [{ c: 5, r: 2 }, { c: 9, r: 2 }, { c: 5, r: 6 }, { c: 9, r: 6 }];
const tipo = (h) => PLANTA[h.r]?.[h.c] ?? '#';
export const livre = (h) => tipo(h) === '.';
const igual = (a, b) => a.c === b.c && a.r === b.r;
const chave = (h) => `${h.c},${h.r}`;
export const centro = (h) => [S + S * 1.5 * h.c, ALT / 2 + ALT * (h.r + (h.c & 1 ? .5 : 0))];
const cubo = (h) => [h.c, h.r - (h.c - (h.c & 1)) / 2];
export function distancia(a, b) {
    const [aq, ar] = cubo(a), [bq, br] = cubo(b);
    return Math.max(Math.abs(aq - bq), Math.abs(ar - br), Math.abs(aq + ar - bq - br));
}
function vizinhos(h) {
    const d = h.c & 1 ? 1 : 0;
    return [[0, -1], [0, 1], [-1, d - 1], [-1, d], [1, d - 1], [1, d]].map(([c, r]) => ({ c: h.c + (c ?? 0), r: h.r + (r ?? 0) }));
}
export function hexEm(x, y) {
    let melhor = null, menor = S * S;
    for (let r = 0; r < LINS; r++)
        for (let c = 0; c < COLS; c++) {
            const [hx, hy] = centro({ c, r }), d = (hx - x) ** 2 + (hy - y) ** 2;
            if (d < menor) {
                menor = d;
                melhor = { c, r };
            }
        }
    return melhor;
}
/** Casas que a ficha alcança neste turno, contornando paredes e outras fichas. */
export function alcance(f, todas) {
    const visto = new Map([[chave(f), 0]]), fila = [f];
    for (let atual = fila.shift(); atual; atual = fila.shift()) {
        const n = visto.get(chave(atual)) ?? 0;
        if (n >= f.desloc)
            continue;
        for (const v of vizinhos(atual))
            if (livre(v) && !visto.has(chave(v)) && !todas.some(t => t.pv > 0 && igual(t, v))) {
                visto.set(chave(v), n + 1);
                fila.push(v);
            }
    }
    visto.delete(chave(f));
    return visto;
}
export const alcanca = (m, h) => m.has(chave(h));
function contorno(x, cx, cy, s) {
    x.beginPath();
    for (let i = 0; i < 6; i++)
        x.lineTo(cx + s * Math.cos(i * Math.PI / 3), cy + s * Math.sin(i * Math.PI / 3));
    x.closePath();
}
const acaso = (n) => { const v = Math.sin(n * 127.1) * 43758.5453; return v - Math.floor(v); };
function novaTela(dpr) {
    const t = document.createElement('canvas');
    t.width = LARGURA * dpr;
    t.height = ALTURA * dpr;
    const x = t.getContext('2d');
    if (!x)
        throw new Error('Este navegador não desenha o mapa.');
    x.scale(dpr, dpr);
    return [t, x];
}
/** Cenário fixo: é desenhado uma vez só e reaproveitado a cada quadro. */
function cenario(dpr) {
    const [tela, x] = novaTela(dpr);
    x.fillStyle = '#0a181c';
    x.fillRect(0, 0, LARGURA, ALTURA);
    const casas = PLANTA.flatMap((l, r) => [...l].map((_, c) => ({ c, r })));
    for (const h of casas) {
        if (tipo(h) === '#')
            continue;
        const [cx, cy] = centro(h), n = h.c * 31 + h.r * 17, v = acaso(n);
        x.fillStyle = `hsl(${186 + v * 14} ${10 + v * 8}% ${40 + v * 9}%)`;
        contorno(x, cx, cy, S + .6);
        x.fill();
        x.save();
        contorno(x, cx, cy, S);
        x.clip();
        x.lineWidth = 2;
        x.strokeStyle = 'rgba(12,26,30,.38)';
        x.beginPath();
        x.moveTo(cx - S, cy - 14 + v * 26);
        x.lineTo(cx + S, cy - 14 + v * 26);
        x.moveTo(cx - 16 + v * 30, cy - 14 + v * 26);
        x.lineTo(cx - 16 + v * 30, cy + ALT / 2);
        x.moveTo(cx + 18 - v * 30, cy - ALT / 2);
        x.lineTo(cx + 18 - v * 30, cy - 14 + v * 26);
        x.stroke();
        for (let i = 0; i < 7; i++) {
            x.fillStyle = i % 2 ? 'rgba(255,255,255,.07)' : 'rgba(0,0,0,.12)';
            x.beginPath();
            x.ellipse(cx + (acaso(n + i) - .5) * 74, cy + (acaso(n + i + 9) - .5) * 66, 2 + acaso(i + n) * 5, 2, 0, 0, 7);
            x.fill();
        }
        x.restore();
        x.lineWidth = 1.5;
        x.strokeStyle = 'rgba(10,24,28,.55)';
        contorno(x, cx, cy, S - 1);
        x.stroke();
    }
    const [mx, my0] = centro({ c: 7, r: 3 }), my = my0 + ALT / 2;
    // tapete
    x.fillStyle = '#7a1d24';
    x.fillRect(mx - 150, my - 118, 300, 236);
    x.lineWidth = 4;
    x.strokeStyle = '#d9a441';
    x.strokeRect(mx - 138, my - 106, 276, 212);
    x.lineWidth = 1.5;
    x.strokeRect(mx - 128, my - 96, 256, 192);
    x.fillStyle = '#d9a441';
    for (const px of [-1, 1])
        for (const py of [-1, 1]) {
            x.save();
            x.translate(mx + px * 108, my + py * 76);
            x.rotate(Math.PI / 4);
            x.fillRect(-9, -9, 18, 18);
            x.restore();
        }
    for (let i = 0; i < 30; i++) {
        x.fillRect(mx - 149 + i * 10.2, my - 125, 2.5, 8);
        x.fillRect(mx - 149 + i * 10.2, my + 117, 2.5, 8);
    }
    // sarcófago
    const caixa = (dx, dy, l, a, cor) => { x.fillStyle = cor; x.beginPath(); x.moveTo(mx - l * .34 + dx, my - a / 2 + dy); x.lineTo(mx + l * .34 + dx, my - a / 2 + dy); x.lineTo(mx + l / 2 + dx, my - a * .24 + dy); x.lineTo(mx + l * .34 + dx, my + a / 2 + dy); x.lineTo(mx - l * .34 + dx, my + a / 2 + dy); x.lineTo(mx - l / 2 + dx, my - a * .24 + dy); x.closePath(); x.fill(); };
    caixa(10, 14, 84, 158, 'rgba(0,0,0,.4)');
    caixa(0, 8, 84, 156, '#5f6b69');
    caixa(0, -4, 84, 156, '#c3c9bb');
    caixa(0, -4, 68, 138, '#9ba69c');
    caixa(-2, -6, 62, 130, '#b3bcaf');
    x.strokeStyle = '#59645f';
    x.lineWidth = 5;
    x.beginPath();
    x.moveTo(mx, my - 52);
    x.lineTo(mx, my + 40);
    x.moveTo(mx - 17, my - 26);
    x.lineTo(mx + 17, my - 26);
    x.stroke();
    // paredes e pilares, de cima para baixo
    for (const h of casas) {
        const t = tipo(h), [cx, cy] = centro(h);
        if (t === '#') {
            if (!vizinhos(h).some(v => tipo(v) !== '#'))
                continue;
            x.fillStyle = 'rgba(0,0,0,.35)';
            contorno(x, cx + 5, cy + 12, S);
            x.fill();
            x.fillStyle = '#24393d';
            contorno(x, cx, cy + 6, S + .5);
            x.fill();
            contorno(x, cx, cy, S + .5);
            x.fill();
            x.fillStyle = '#4a6466';
            contorno(x, cx, cy - 12, S + .5);
            x.fill();
            x.fillStyle = `rgba(255,255,255,${.03 + acaso(h.c * 7 + h.r) * .07})`;
            contorno(x, cx, cy - 12, S - 7);
            x.fill();
            x.strokeStyle = 'rgba(12,28,32,.5)';
            x.lineWidth = 1.5;
            contorno(x, cx, cy - 12, S - 7);
            x.stroke();
        }
        else if (t === 'P') {
            x.fillStyle = 'rgba(0,0,0,.4)';
            x.beginPath();
            x.ellipse(cx + 7, cy + 12, 34, 30, 0, 0, 7);
            x.fill();
            for (const [ra, dy, cor] of [[33, 6, '#33484b'], [33, 0, '#8d9a92'], [26, -6, '#54686a'], [26, -14, '#b9c0b1'], [18, -14, '#8d9a92']]) {
                x.fillStyle = cor;
                x.beginPath();
                x.arc(cx, cy + dy, ra, 0, 7);
                x.fill();
            }
        }
        else if (t === 'D') {
            x.fillStyle = '#3a2415';
            x.fillRect(cx - 34, cy - 40, 42, 80);
            x.fillStyle = '#7b4c28';
            for (let i = 0; i < 4; i++)
                x.fillRect(cx - 32, cy - 38 + i * 19.5, 38, 17);
            x.fillStyle = '#d9a441';
            x.beginPath();
            x.arc(cx - 2, cy + 6, 5, 0, 7);
            x.fill();
        }
    }
    // luz das tochas
    const [somb, y] = novaTela(1);
    y.fillStyle = 'rgba(5,14,22,.7)';
    y.fillRect(0, 0, LARGURA, ALTURA);
    y.globalCompositeOperation = 'destination-out';
    const luzes = [...TOCHAS.map(centro), [mx, my]];
    for (const [lx, ly] of luzes) {
        const g = y.createRadialGradient(lx, ly, 10, lx, ly, 300);
        g.addColorStop(0, 'rgba(0,0,0,.95)');
        g.addColorStop(1, 'rgba(0,0,0,0)');
        y.fillStyle = g;
        y.fillRect(0, 0, LARGURA, ALTURA);
    }
    x.drawImage(somb, 0, 0, LARGURA, ALTURA);
    x.globalCompositeOperation = 'lighter';
    for (const [lx, ly] of luzes.slice(0, 4)) {
        const g = x.createRadialGradient(lx, ly - 14, 4, lx, ly - 14, 170);
        g.addColorStop(0, 'rgba(255,150,50,.5)');
        g.addColorStop(1, 'rgba(255,120,30,0)');
        x.fillStyle = g;
        x.fillRect(lx - 170, ly - 184, 340, 340);
    }
    x.globalCompositeOperation = 'source-over';
    for (const [lx, ly] of luzes.slice(0, 4))
        for (const [k, cor] of [[1, '#ef7b2a'], [.62, '#ffc14d'], [.3, '#fff3c4']]) {
            const b = ly - 8;
            x.fillStyle = cor;
            x.beginPath();
            x.moveTo(lx, b - 34 * k);
            x.bezierCurveTo(lx + 15 * k, b - 14 * k, lx + 13 * k, b + 4, lx, b + 4);
            x.bezierCurveTo(lx - 13 * k, b + 4, lx - 14 * k, b - 10 * k, lx, b - 34 * k);
            x.fill();
        }
    return tela;
}
export class Mapa {
    tela;
    x;
    fundo;
    imagens = new Map();
    constructor(tela, fichas, pronto) {
        this.tela = tela;
        const dpr = Math.min(2, Math.max(1, window.devicePixelRatio || 1));
        tela.width = LARGURA * dpr;
        tela.height = ALTURA * dpr;
        const x = tela.getContext('2d');
        if (!x)
            throw new Error('Este navegador não desenha o mapa.');
        x.scale(dpr, dpr);
        this.x = x;
        this.fundo = cenario(dpr);
        for (const src of new Set(fichas.map(f => f.imagem))) {
            const i = new Image();
            i.onload = pronto;
            i.src = src;
            this.imagens.set(src, i);
        }
    }
    desenhar(fichas, sel, alvo, casas, pos) {
        const x = this.x;
        x.drawImage(this.fundo, 0, 0, LARGURA, ALTURA);
        for (const k of casas.keys()) {
            const [c, r] = k.split(',').map(Number), [cx, cy] = centro({ c: c ?? 0, r: r ?? 0 });
            contorno(x, cx, cy, S - 5);
            x.fillStyle = 'rgba(255,214,120,.13)';
            x.fill();
            x.strokeStyle = 'rgba(255,214,120,.65)';
            x.lineWidth = 1.5;
            x.stroke();
        }
        for (const f of [...fichas].sort((a, b) => a.pv - b.pv || a.r - b.r)) {
            const [cx, cy] = f === sel && pos ? pos : centro(f);
            x.globalAlpha = f.pv > 0 ? 1 : .4;
            x.fillStyle = 'rgba(0,0,0,.45)';
            x.beginPath();
            x.ellipse(cx + 5, cy + 11, 33, 29, 0, 0, 7);
            x.fill();
            const disco = (raio, dy, cor) => { x.fillStyle = cor; x.beginPath(); x.arc(cx, cy + dy, raio, 0, 7); x.fill(); };
            disco(33, 5, '#4d3514');
            disco(33, 0, f === alvo ? '#ff6b52' : f === sel ? '#ffd978' : '#b98a3c');
            disco(28, 0, f.cor);
            const g = x.createLinearGradient(cx - 20, cy - 28, cx + 20, cy + 28);
            g.addColorStop(0, 'rgba(255,255,255,.28)');
            g.addColorStop(.55, 'rgba(255,255,255,0)');
            g.addColorStop(1, 'rgba(0,0,0,.3)');
            x.fillStyle = g;
            x.beginPath();
            x.arc(cx, cy, 28, 0, 7);
            x.fill();
            const im = this.imagens.get(f.imagem);
            if (im?.complete && im.naturalWidth)
                x.drawImage(im, cx - 21, cy - 21, 42, 42);
            const p = Math.max(0, f.pv / f.pvMax);
            x.fillStyle = '#0a181c';
            x.beginPath();
            x.roundRect(cx - 28, cy + 27, 56, 10, 5);
            x.fill();
            if (p > 0) {
                x.fillStyle = p > .5 ? '#7cc46a' : p > .25 ? '#f0b440' : '#e4553f';
                x.beginPath();
                x.roundRect(cx - 26, cy + 29, 52 * p, 6, 3);
                x.fill();
            }
            x.globalAlpha = 1;
        }
    }
}
