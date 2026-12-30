"use strict";
const HandoutPapel = (function () {
    const W = 900;
    const LETRAS = {
        mao: { n: 'Escrita à mão', f: '"Caveat"', k: 1.22 },
        antiga: { n: 'Impressão antiga', f: '"IM Fell English"', k: 1.02 },
        gotica: { n: 'Gótica', f: '"Pirata One"', k: 1.1 },
        livro: { n: 'Livro', f: '"Spectral"', k: .94 },
        maquina: { n: 'Máquina de escrever', f: '"Special Elite"', k: .88 },
        digital: { n: 'Digital', f: '"Exo 2"', k: .9 },
    };
    const MODELOS = {
        carta: { n: 'Carta', h: 1200, mx: 110, my: 120, papel: ['#efdfb8', '#c9a86c'], tinta: '#3a2615', letra: 'mao', titulo: '"IM Fell English"', tt: 50, assDir: true,
            ex: { titulo: '', texto: 'Meu caro amigo,\n\nEscreva aqui o recado.', ass: 'Um aliado' } },
        procurado: { n: 'Cartaz de procurado', h: 1200, mx: 110, my: 112, papel: ['#e6cf9d', '#b98f52'], tinta: '#2c1a0d', letra: 'antiga', titulo: '"Pirata One"', tt: 120, centro: true,
            ex: { titulo: 'Procurado', texto: 'Vivo ou morto.\nRecompensa: 500 moedas de prata.', ass: 'Por ordem do Barão' } },
        grimorio: { n: 'Página de grimório', h: 1200, mx: 140, my: 165, papel: ['#e2cc9a', '#96703e'], tinta: '#331a10', letra: 'antiga', titulo: '"Pirata One"', tt: 66,
            ex: { titulo: 'Do Fogo e da Sombra', texto: 'Escreva aqui o que a página revela.', ass: '' } },
        bilhete: { n: 'Bilhete', h: 600, mx: 95, my: 85, papel: ['#f0e6cb', '#d3bd8f'], tinta: '#2a2a3a', letra: 'mao', titulo: '"Caveat"', tt: 48,
            ex: { titulo: '', texto: 'Meia-noite, no cais velho. Venha só.', ass: '' } },
        documento: { n: 'Documento datilografado', h: 1200, mx: 130, my: 140, papel: ['#f4f1e6', '#ddd6c2'], tinta: '#22211f', letra: 'maquina', titulo: '"Special Elite"', tt: 42,
            ex: { titulo: 'Relatório confidencial', texto: 'Escreva aqui o conteúdo do documento.', ass: 'Agente responsável' } },
        terminal: { n: 'Tela futurista', h: 1200, mx: 115, my: 125, papel: ['#071a24', '#030b12'], tinta: '#8ff3ff', letra: 'digital', titulo: '"Oxanium"', tt: 44,
            ex: { titulo: 'Mensagem recebida', texto: 'Escreva aqui a transmissão.', ass: 'Fim da transmissão' } },
    };
    const LACRES = { nenhum: ['Sem lacre', ''], vermelho: ['Vermelho', '#8f1d1a'], azul: ['Azul', '#1f3f78'], verde: ['Verde', '#23603a'], preto: ['Preto', '#26221f'] };
    const MANCHAS = { nenhuma: 'Sem manchas', sangue: 'Sangue', vinho: 'Marca de copo', queimado: 'Bordas queimadas' };
    const sorteio = (s) => { let a = (s | 0) || 1; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
    const fonte = (f, px, peso = '') => `${peso} ${Math.round(px)}px ${f}, Georgia, serif`.trim();
    /* fontes e imagens já carregadas; sem internet, a letra cai para a Georgia */
    const imagens = new Map();
    function imagem(src) {
        if (!src || !/^data:image\/(jpeg|png|webp);/.test(src))
            return Promise.resolve(null);
        if (!imagens.has(src)) {
            if (imagens.size > 20)
                imagens.clear();
            imagens.set(src, new Promise(ok => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = src; }));
        }
        return imagens.get(src);
    }
    /* papéis e lacres prontos. Aberto como arquivo (file://) a imagem impediria salvar o PNG, então vale o papel desenhado */
    const artes = new Map();
    function arte(n) {
        if (location.protocol === 'file:')
            return Promise.resolve(null);
        if (!artes.has(n))
            artes.set(n, new Promise(ok => {
                const i = new Image(), falhou = () => { artes.delete(n); ok(null); };
                i.onload = () => ok(i);
                i.onerror = falhou;
                setTimeout(() => { if (!i.complete)
                    falhou(); }, 8000);
                i.src = 'assets/papeis/' + n + '.webp';
            }));
        return artes.get(n);
    }
    /* folha mais alta que a imagem: topo e pé inteiros, e a faixa do meio repetida em espelho para não deformar os enfeites */
    function folha(g, H, im) {
        const k = W / im.width, h = im.height * k;
        if (H <= h + 1) {
            g.drawImage(im, 0, 0, W, H);
            return;
        }
        const a = h * .45, f = h * .1, n = Math.max(1, Math.round((H - 2 * a) / f)) | 1, p = (H - 2 * a) / n;
        g.drawImage(im, 0, 0, im.width, a / k, 0, 0, W, a + .5);
        for (let i = 0; i < n; i++) {
            g.save();
            g.translate(0, a + (i % 2 ? i + 1 : i) * p);
            if (i % 2)
                g.scale(1, -1);
            g.drawImage(im, 0, a / k, im.width, f / k, 0, 0, W, p + .5);
            g.restore();
        }
        g.drawImage(im, 0, (h - a) / k, im.width, a / k, 0, H - a, W, a);
    }
    const fontes = (L) => Promise.race([Promise.all(L.map(f => document.fonts.load(`40px ${f}`, 'Aãç').catch(() => []))), new Promise(ok => setTimeout(ok, 2500))]);
    function quebrar(g, texto, larg) {
        const out = [];
        texto.split('\n').forEach(par => {
            let lin = '';
            par.split(/\s+/).filter(Boolean).forEach(p => {
                while (g.measureText(p).width > larg && p.length > 1) { // palavra maior que a linha
                    let n = p.length - 1;
                    while (n > 1 && g.measureText(p.slice(0, n)).width > larg)
                        n--;
                    if (lin) {
                        out.push(lin);
                        lin = '';
                    }
                    out.push(p.slice(0, n));
                    p = p.slice(n);
                }
                const t = lin ? lin + ' ' + p : p;
                if (g.measureText(t).width > larg) {
                    out.push(lin);
                    lin = p;
                }
                else
                    lin = t;
            });
            out.push(lin);
        });
        return out;
    }
    function contorno(g, H, r, irregular) {
        const m = 14, passo = 26;
        g.beginPath();
        g.moveTo(m, m);
        const j = () => (r() - .5) * irregular;
        for (let x = m; x < W - m; x += passo)
            g.lineTo(x, m + j());
        for (let y = m; y < H - m; y += passo)
            g.lineTo(W - m + j(), y);
        for (let x = W - m; x > m; x -= passo)
            g.lineTo(x, H - m + j());
        for (let y = H - m; y > m; y -= passo)
            g.lineTo(m + j(), y);
        g.closePath();
    }
    function papel(g, H, M, c, r) {
        const tela = c.modelo === 'terminal', velho = !tela && c.modelo !== 'documento';
        g.save();
        g.shadowColor = 'rgba(0,0,0,.45)';
        g.shadowBlur = 12;
        g.shadowOffsetY = 4;
        contorno(g, H, r, tela ? 0 : velho ? 9 : 2);
        const gr = g.createRadialGradient(W / 2, H * .45, 60, W / 2, H / 2, Math.hypot(W, H) * .56);
        gr.addColorStop(0, M.papel[0]);
        gr.addColorStop(.62, M.papel[0]);
        gr.addColorStop(1, M.papel[1]);
        g.fillStyle = gr;
        g.fill();
        g.restore();
        g.clip();
        if (tela) {
            g.strokeStyle = 'rgba(143,243,255,.05)';
            for (let y = 16; y < H; y += 5) {
                g.beginPath();
                g.moveTo(0, y);
                g.lineTo(W, y);
                g.stroke();
            }
            g.strokeStyle = 'rgba(143,243,255,.6)';
            g.lineWidth = 2;
            g.strokeRect(38, 38, W - 76, H - 76);
            g.lineWidth = 7;
            [[38, 38, 1, 1], [W - 38, 38, -1, 1], [38, H - 38, 1, -1], [W - 38, H - 38, -1, -1]].forEach(([x, y, a, b]) => { g.beginPath(); g.moveTo(x + a * 46, y); g.lineTo(x, y); g.lineTo(x, y + b * 46); g.stroke(); });
            return;
        }
        // fibras e pontos do papel
        const n = Math.round(H * (velho ? 1.3 : .5));
        for (let i = 0; i < n; i++) {
            g.fillStyle = `rgba(${r() < .5 ? '90,58,22' : '255,248,225'},${(r() * .1).toFixed(3)})`;
            g.fillRect(r() * W, r() * H, 1 + r() * 5, 1 + r() * 1.6);
        }
        if (velho)
            for (let i = 0; i < 7; i++) {
                const x = r() * W, y = r() * H, a = 60 + r() * 150, m = g.createRadialGradient(x, y, 5, x, y, a);
                m.addColorStop(0, 'rgba(122,80,32,.12)');
                m.addColorStop(1, 'rgba(122,80,32,0)');
                g.fillStyle = m;
                g.fillRect(x - a, y - a, a * 2, a * 2);
            }
        if (c.modelo === 'carta')
            [H / 3, H * 2 / 3].forEach(y => { const d = g.createLinearGradient(0, y - 9, 0, y + 9); d.addColorStop(0, 'rgba(80,50,20,0)'); d.addColorStop(.5, 'rgba(80,50,20,.2)'); d.addColorStop(.55, 'rgba(255,250,230,.3)'); d.addColorStop(1, 'rgba(255,250,230,0)'); g.fillStyle = d; g.fillRect(0, y - 9, W, 18); });
        if (c.modelo === 'procurado') {
            g.strokeStyle = M.tinta;
            g.globalAlpha = .75;
            g.lineWidth = 7;
            g.strokeRect(46, 46, W - 92, H - 92);
            g.lineWidth = 2;
            g.strokeRect(58, 58, W - 116, H - 116);
            g.globalAlpha = 1;
            [[36, 36], [W - 36, 36], [36, H - 36], [W - 36, H - 36]].forEach(([x, y]) => { g.fillStyle = '#2b2622'; g.beginPath(); g.arc(x, y, 9, 0, 7); g.fill(); g.fillStyle = '#8b8178'; g.beginPath(); g.arc(x - 3, y - 3, 3, 0, 7); g.fill(); });
        }
        if (c.modelo === 'grimorio') {
            g.strokeStyle = '#7a2a1a';
            g.globalAlpha = .7;
            g.lineWidth = 3;
            g.strokeRect(62, 62, W - 124, H - 124);
            g.lineWidth = 1.5;
            g.strokeRect(74, 74, W - 148, H - 148);
            [[62, 62], [W - 62, 62], [62, H - 62], [W - 62, H - 62]].forEach(([x, y]) => {
                g.save();
                g.translate(x, y);
                g.fillStyle = M.papel[0];
                g.beginPath();
                g.arc(0, 0, 25, 0, 7);
                g.fill();
                g.lineWidth = 2;
                g.stroke();
                g.beginPath();
                for (let i = 0; i < 9; i++) {
                    const a = i * Math.PI * .75 - Math.PI / 2;
                    g[i ? 'lineTo' : 'moveTo'](Math.cos(a) * 22, Math.sin(a) * 22);
                }
                g.stroke();
                g.restore();
            });
            g.globalAlpha = 1;
        }
        if (c.modelo === 'documento') {
            g.strokeStyle = 'rgba(30,30,30,.35)';
            g.lineWidth = 2;
            g.beginPath();
            g.moveTo(M.mx, 82);
            g.lineTo(W - M.mx, 82);
            g.stroke();
        }
    }
    function manchas(g, H, tipo, r) {
        g.save();
        if (tipo === 'sangue') {
            const cx = W * (.68 + r() * .16), cy = H * (.74 + r() * .1);
            g.fillStyle = 'rgba(112,10,10,.72)';
            g.globalCompositeOperation = 'multiply';
            const gota = (x, y, a) => { g.beginPath(); const n = 16; for (let i = 0; i <= n; i++) {
                const t = i / n * Math.PI * 2, d = a * (.82 + r() * .3);
                g[i ? 'lineTo' : 'moveTo'](x + Math.cos(t) * d, y + Math.sin(t) * d);
            } g.fill(); };
            gota(cx, cy, 54);
            for (let i = 0; i < 26; i++) {
                const t = r() * Math.PI * 2, d = 60 + r() * r() * 260;
                gota(cx + Math.cos(t) * d, cy + Math.sin(t) * d * .8, 2 + r() * 13);
            }
        }
        else if (tipo === 'vinho') {
            const x = W * (.7 + r() * .1), y = H * (.18 + r() * .1);
            g.globalCompositeOperation = 'multiply';
            [[92, 9, .38], [88, 3, .5], [97, 2, .3]].forEach(([a, l, o]) => { g.strokeStyle = `rgba(108,30,44,${o})`; g.lineWidth = l; g.beginPath(); g.arc(x, y, a, r() * 2, 5.4 + r()); g.stroke(); });
        }
        else if (tipo === 'queimado') {
            for (let i = 0; i < 90; i++) {
                const lado = i % 4, t = r(), x = lado === 0 ? 0 : lado === 1 ? W : t * W, y = lado === 2 ? 0 : lado === 3 ? H : t * H, a = 26 + r() * 62, m = g.createRadialGradient(x, y, 3, x, y, a);
                m.addColorStop(0, 'rgba(14,7,3,.95)');
                m.addColorStop(.5, 'rgba(40,18,6,.62)');
                m.addColorStop(1, 'rgba(80,40,12,0)');
                g.fillStyle = m;
                g.fillRect(x - a, y - a, a * 2, a * 2);
            }
        }
        g.restore();
    }
    function lacreDeCera(g, x, y, sinal, selo) {
        g.save();
        g.translate(x, y);
        g.shadowColor = 'rgba(0,0,0,.5)';
        g.shadowBlur = 10;
        g.shadowOffsetY = 5;
        g.drawImage(selo, -76, -76, 152, 152);
        g.shadowColor = 'transparent';
        const marca = (cor, d) => {
            g.fillStyle = cor;
            if (sinal) {
                g.textAlign = 'center';
                g.textBaseline = 'middle';
                g.font = fonte('"Marcellus SC"', sinal.length > 1 ? 38 : 58);
                g.fillText(sinal, d, d);
                return;
            }
            g.beginPath();
            for (let i = 0; i < 16; i++) {
                const t = i * Math.PI / 8 - Math.PI / 2, q = i % 2 ? 11 : i % 4 ? 22 : 34;
                g[i ? 'lineTo' : 'moveTo'](Math.cos(t) * q + d, Math.sin(t) * q + d);
            }
            g.fill();
        };
        marca('rgba(255,225,215,.32)', 1.6);
        marca('rgba(0,0,0,.42)', 0);
        g.restore();
    }
    function lacre(g, x, y, cor, sinal, r, selo) {
        if (selo) {
            lacreDeCera(g, x, y, sinal, selo);
            return;
        }
        g.save();
        g.translate(x, y);
        g.shadowColor = 'rgba(0,0,0,.5)';
        g.shadowBlur = 9;
        g.shadowOffsetY = 4;
        g.fillStyle = cor;
        g.beginPath();
        for (let i = 0; i <= 26; i++) {
            const t = i / 26 * Math.PI * 2, d = 66 + Math.sin(i * 1.9) * 4 + r() * 6;
            g[i ? 'lineTo' : 'moveTo'](Math.cos(t) * d, Math.sin(t) * d);
        }
        g.fill();
        g.shadowColor = 'transparent';
        g.strokeStyle = 'rgba(0,0,0,.32)';
        g.lineWidth = 5;
        g.beginPath();
        g.arc(0, 0, 47, 0, 7);
        g.stroke();
        g.strokeStyle = 'rgba(255,255,255,.22)';
        g.lineWidth = 2;
        g.beginPath();
        g.arc(0, 1, 50, .3, 2.8);
        g.stroke();
        if (sinal) {
            g.textAlign = 'center';
            g.textBaseline = 'middle';
            g.font = fonte('"Marcellus SC"', sinal.length > 1 ? 40 : 58);
            g.fillStyle = 'rgba(0,0,0,.4)';
            g.fillText(sinal, 1, 2);
            g.fillStyle = 'rgba(255,255,255,.3)';
            g.fillText(sinal, -1, 0);
        }
        else {
            g.fillStyle = 'rgba(0,0,0,.36)';
            g.beginPath();
            for (let i = 0; i < 16; i++) {
                const t = i * Math.PI / 8 - Math.PI / 2, d = i % 2 ? 12 : i % 4 ? 24 : 36;
                g[i ? 'lineTo' : 'moveTo'](Math.cos(t) * d, Math.sin(t) * d);
            }
            g.fill();
        }
        g.restore();
    }
    async function desenhar(cv, c) {
        const M = MODELOS[c.modelo] || MODELOS.carta, L = LETRAS[c.letra] || LETRAS[M.letra], vez = String(+(cv.dataset.vez || 0) + 1);
        cv.dataset.vez = vez;
        const comLacre = !!LACRES[c.lacre] && c.lacre !== 'nenhum';
        const [img, fundo, selo] = await Promise.all([imagem(c.img), arte(MODELOS[c.modelo] ? c.modelo : 'carta'), comLacre ? arte('lacre-' + c.lacre) : null, fontes([L.f, M.titulo, '"Marcellus SC"'])]);
        if (cv.dataset.vez !== vez)
            return; // já pediram um desenho mais novo
        const g = cv.getContext('2d'), larg = W - 2 * M.mx, titulo = (c.titulo || '').trim(), ass = (c.ass || '').trim(), texto = (c.texto || '').replace(/\s+$/, '');
        const cor = comLacre ? LACRES[c.lacre][1] : '';
        // 1) medidas: o texto encolhe até caber; se nem assim couber, a folha cresce
        let tt = M.tt, linT = [];
        if (titulo)
            for (;; tt -= 4) {
                g.font = fonte(M.titulo, tt);
                linT = quebrar(g, titulo, larg);
                if (tt <= 34 || (linT.length <= (M.tt > 100 ? 1 : 2) && !linT.some(l => g.measureText(l).width > larg)))
                    break;
            }
        const altT = titulo ? linT.length * tt * 1.12 + 22 : 0;
        let iw = 0, ih = 0;
        if (img) {
            const mh = M.h * (c.modelo === 'procurado' ? .42 : .34), k = Math.min(larg * (c.modelo === 'procurado' ? .72 : .86) / img.width, mh / img.height);
            iw = img.width * k;
            ih = img.height * k;
        }
        const altI = img ? ih + 34 : 0, altA = ass ? 78 : 0, altL = cor ? 150 : 0, pe = Math.max(altA, altL);
        let px = 60, lin = [];
        for (;; px -= 2) {
            g.font = fonte(L.f, px * L.k);
            lin = quebrar(g, texto, larg);
            if (px <= 26 || M.my * 2 + altT + altI + lin.length * px * 1.36 + pe <= M.h)
                break;
        }
        const H = Math.round(Math.max(M.h, M.my * 2 + altT + altI + lin.length * px * 1.36 + pe));
        // 2) desenho
        cv.width = W;
        cv.height = H;
        const r = sorteio(c.semente);
        g.save();
        if (fundo)
            folha(g, H, fundo);
        else
            papel(g, H, M, c, r);
        let y = M.my;
        g.fillStyle = M.tinta;
        g.textBaseline = 'top';
        if (titulo) {
            g.font = fonte(M.titulo, tt);
            g.textAlign = c.modelo === 'documento' || c.modelo === 'terminal' ? 'left' : 'center';
            if (c.modelo === 'grimorio')
                g.fillStyle = '#7a2a1a';
            if (c.modelo === 'terminal') {
                g.shadowColor = 'rgba(47,230,255,.8)';
                g.shadowBlur = 14;
            }
            linT.forEach(l => { g.fillText(l, g.textAlign === 'left' ? M.mx : W / 2, y); y += tt * 1.12; });
            y += 22;
            g.fillStyle = M.tinta;
            g.shadowBlur = 0;
        }
        if (img) {
            const x = (W - iw) / 2;
            g.save();
            if (c.modelo !== 'terminal' && c.modelo !== 'documento') {
                g.globalCompositeOperation = 'multiply';
                g.filter = 'sepia(.55) contrast(1.05)';
            }
            g.drawImage(img, x, y, iw, ih);
            g.restore();
            g.strokeStyle = M.tinta;
            g.globalAlpha = .6;
            g.lineWidth = 3;
            g.strokeRect(x, y, iw, ih);
            g.globalAlpha = 1;
            y += altI;
        }
        g.font = fonte(L.f, px * L.k);
        g.textAlign = M.centro ? 'center' : 'left';
        lin.forEach(l => { g.fillText(l, M.centro ? W / 2 : M.mx, y); y += px * 1.36; });
        if (ass) {
            g.font = fonte(M.centro ? L.f : c.modelo === 'terminal' ? L.f : c.modelo === 'documento' ? L.f : '"Caveat"', M.centro || c.modelo === 'terminal' || c.modelo === 'documento' ? 34 : 50);
            const ya = Math.max(y + 24, H - M.my - 58);
            g.textAlign = M.centro ? 'center' : cor ? 'left' : 'right';
            g.fillText(ass, M.centro ? W / 2 : cor ? M.mx : W - M.mx, ya, cor ? larg - 170 : larg);
        }
        if (c.mancha && c.mancha !== 'nenhuma')
            manchas(g, H, c.mancha, r);
        if (cor)
            lacre(g, W - M.mx - 58, H - M.my - 44, cor, (c.sinal || '').trim().slice(0, 2), r, selo);
        g.restore();
    }
    return { desenhar, MODELOS, LETRAS, LACRES, MANCHAS };
})();
