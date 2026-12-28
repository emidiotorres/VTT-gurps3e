"use strict";
/* Mural de investigação: imagens, recados e cartões da Biblioteca soltos num campo limpo, com palavras flutuando entre eles. Fica em masterProfile().murais.
   As palavras de cada cartão ligam sozinhas os que têm algo em comum; os fios são as ligações que alguém escreveu. O lugar das palavras é calculado, não é guardado.
   Quatro jeitos de olhar: constelação (o lugar de cada um), grade (parecidos lado a lado), por sessão (quando entrou) e a busca, que junta no meio o que combina.
   Ao mostrar, saem só os recados sem segredo e os cartões de entradas já reveladas; as notas do Mestre nunca saem.
   Aberto ao grupo ("grupo"), os jogadores também mexem: o pedido vai pelo canal da mesa, o Mestre aplica no quadro dele e regrava a entrega. Por isso o Mestre precisa estar na mesa. */
const Mural = (function () {
    const EN = Entregas;
    if (!EN)
        return null;
    const CORES = { amarelo: ['Amarelo', '#f1dc8c'], rosa: ['Rosa', '#eab3ab'], azul: ['Azul', '#a9c8dc'], verde: ['Verde', '#b4d0a0'], papel: ['Papel', '#ece1c8'] };
    const FIOS = { vermelho: ['Vermelho', '#c8452e'], azul: ['Azul', '#4a86c5'], verde: ['Verde', '#5a9a4a'], branco: ['Claro', '#d8cdb4'] };
    const BI = () => (typeof Biblioteca !== 'undefined' && Biblioteca) || null, MV = () => (typeof MesaViva !== 'undefined' && MesaViva) || null, eu = () => (Cloud.user && Cloud.user.id) || '';
    const lista = () => { const P = masterProfile(); if (!Array.isArray(P.murais))
        P.murais = []; return P.murais; };
    const entrada = (id) => BI() ? BI().lista().find(e => e.id === id) || null : null;
    const marca = (img) => img ? img.length + ':' + img.slice(-24) : '-'; // para saber se a miniatura ainda é da imagem de hoje
    const tagsDe = (c) => Array.isArray(c.tags) ? c.tags : [];
    const lerTags = v => [...new Map((Array.isArray(v) ? v : String(v || '').split(',')).map(t => String(t).trim().slice(0, 30)).filter(Boolean).map(t => [norm(t), t])).values()].slice(0, 12);
    const sessaoDeHoje = () => { if (papel === 'jogador')
        return 0; const S = masterProfile().sessoes || [], a = S.find(x => x.status === 'andamento'); return a ? a.n : S.reduce((n, x) => x.status === 'encerrada' ? Math.max(n, x.n) : n, 0); };
    function publica(m) {
        const C = m.cartoes.filter(c => !c.seg && (c.t !== 'ent' || (BI() && BI().ehRevelada(c.ent)))), ids = new Set(C.map(c => c.id));
        let peso = C.reduce((n, c) => n + (c.t === 'img' ? c.img.length : 0), 0);
        const cabe = (i) => peso + i.length < 1100000 ? (peso += i.length, i) : ''; // as miniaturas da Biblioteca só vão se couberem
        return { grupo: m.grupo, cartoes: C.map(c => ({ id: c.id, x: c.x, y: c.y, t: c.t, txt: c.t === 'ent' ? BI().nomeFora(c.ent) : c.txt, ent: c.ent, img: c.t === 'img' ? c.img : c.t === 'ent' && c.mini && c.miniDe === marca(BI().imgFora(c.ent)) ? cabe(c.mini) : '', cor: c.cor, por: c.por || '', tags: tagsDe(c), ses: c.ses || 0, tn: c.t === 'ent' ? (entrada(c.ent) || {}).pl || '' : '', i: c.t === 'ent' ? (entrada(c.ent) || {}).i || '' : '' })), fios: m.fios.filter(f => !f.seg && ids.has(f.a) && ids.has(f.b)).map(f => ({ id: f.id, a: f.a, b: f.b, rot: f.rot, cor: f.cor })) };
    }
    const alvo = (m) => { const n = m.cartoes.length - publica(m).cartoes.length; return { pre: 'mur', id: m.id, nome: m.nome || 'Mural', dono: m, conteudo: () => publica(m), aviso: (n ? `${n} cartão${n > 1 ? 'es ficam' : ' fica'} de fora, por ser segredo ou de uma entrada que você ainda não revelou. `.replace('cartãoes', 'cartões') : '') + (m.grupo ? 'O grupo pode mexer neste mural enquanto você estiver na mesa.' : 'Eles só olham. Para o grupo montar junto, marque “O grupo pode mexer” no mural.') }; };
    const J = EN.janela('muralDialog', 'Mural');
    J.d.classList.add('mu-tela');
    let M = null, ler = false, linhaId = null, sel = null, puxando = null, tela = null, arrastando = false, pendente = null, relacionando = false;
    let modo = 'mapa', busca = '', filtro = new Set(), indice = false, foco = null;
    const q = s => J.d.querySelector(s), podeMexer = () => !ler || (!!M && M.grupo);
    const itemSel = () => M && sel ? M[sel.t].find(x => x.id === sel.id) || null : null;
    const gravar = (espera = 1500) => { if (ler || !M)
        return; saveSession(); EN.atualizar(alvo(M), espera); };
    /* ---------- Mexer em grupo ---------- */
    const N = v => Number.isFinite(+v) ? Math.max(-9000, Math.min(9000, Math.round(+v))) : 0, S = (v, n) => String(v ?? '').slice(0, n), ID = v => /^[\w-]{1,60}$/.test(String(v)) ? String(v) : '';
    function aplicar(m, op, uid, mestre) {
        if (!op || typeof op !== 'object')
            return false;
        const c = m.cartoes.find(x => x.id === op.id);
        if (op.t === 'mover') {
            if (!c || (c.seg && !mestre))
                return false;
            c.x = N(op.x);
            c.y = N(op.y);
            return true;
        }
        if (op.t === 'nota') {
            if (c) {
                if (c.t !== 'nota' || (!mestre && c.por !== uid))
                    return false;
                c.txt = S(op.txt, 600);
                c.cor = CORES[op.cor] ? op.cor : 'amarelo';
                if (Array.isArray(op.tags))
                    c.tags = lerTags(op.tags);
                return true;
            }
            if (!ID(op.id) || m.cartoes.length >= 200)
                return false;
            m.cartoes.push({ id: ID(op.id), x: N(op.x), y: N(op.y), t: 'nota', txt: S(op.txt, 600), ent: '', img: '', cor: CORES[op.cor] ? op.cor : 'amarelo', por: uid, tags: lerTags(op.tags || []), ses: sessaoDeHoje() });
            return true;
        }
        if (op.t === 'fio') {
            const a = m.cartoes.find(x => x.id === op.a), b = m.cartoes.find(x => x.id === op.b), f = m.fios.find(x => x.id === op.id);
            if (f) {
                if (f.seg && !mestre)
                    return false;
                f.rot = S(op.rot, 60);
                f.cor = FIOS[op.cor] ? op.cor : 'vermelho';
                return true;
            }
            if (!a || !b || a === b || !ID(op.id) || m.fios.length >= 400 || (!mestre && (a.seg || b.seg)))
                return false;
            m.fios.push({ id: ID(op.id), a: a.id, b: b.id, rot: S(op.rot, 60), cor: FIOS[op.cor] ? op.cor : 'vermelho' });
            return true;
        }
        if (op.t === 'apagar') {
            if (c) {
                if (!mestre && c.por !== uid)
                    return false;
                m.cartoes = m.cartoes.filter(x => x !== c);
                m.fios = m.fios.filter(f => f.a !== c.id && f.b !== c.id);
                return true;
            }
            const f = m.fios.find(x => x.id === op.id);
            if (!f || (f.seg && !mestre))
                return false;
            m.fios = m.fios.filter(x => x !== f);
            return true;
        }
        return false;
    }
    /* a mudança vale aqui na hora e vai para os outros. O Mestre só avisa o que é público. */
    function fazer(op) {
        if (!M)
            return false;
        if (ler) {
            if (!M.grupo)
                return false;
            if (!MV() || !MV().mestreOn()) {
                toast('O Mestre precisa estar na mesa para o grupo mexer no mural.');
                return false;
            }
        }
        if (!aplicar(M, op, eu(), !ler))
            return false;
        if (ler)
            EN.mandar('mural', { mural: linhaId, uid: eu(), op });
        else {
            const r = EN.revelada(M), p = r && publica(M);
            if (r && !r.para && (op.t === 'apagar' || p.cartoes.some(c => c.id === op.id) || p.fios.some(f => f.id === op.id)))
                EN.mandar('mural', { mural: r.id, uid: 'mestre', op });
            gravar();
        }
        return true;
    }
    EN.aoGrupo((p, como) => {
        if (!p || typeof p.mural !== 'string' || typeof p.uid !== 'string')
            return;
        if (como === 'mestre') {
            const m = lista().find(x => { const r = EN.revelada(x); return r && r.id === p.mural; }), r = m && EN.revelada(m);
            if (!m || !m.grupo || p.uid === 'mestre' || (r.para && !r.para.includes(p.uid)) || !(Nuvem.membros || []).some(x => x.user_id === p.uid))
                return;
            if (!aplicar(m, p.op, p.uid, false))
                return;
            saveSession();
            EN.atualizar(alvo(m), 1200);
            if (M === m)
                redesenhar();
            return;
        }
        if (como === 'jogador' && ler && M && linhaId === p.mural && p.uid !== eu() && aplicar(M, p.op, p.uid, p.uid === 'mestre'))
            redesenhar();
    });
    const redesenhar = () => { if (arrastando) {
        pendente = redesenhar;
        return;
    } desenhar(); if (!J.d.querySelector('.te-painel :focus'))
        painel(); };
    /* ---------- O que cada cartão diz ---------- */
    const doCartao = (id) => M.cartoes.find(c => c.id === id) || null, noMapa = () => modo === 'mapa' && !busca.trim();
    const ver = (c) => { const e = c.t === 'ent' && !ler ? entrada(c.ent) : null; return { nome: c.t === 'ent' ? (ler ? c.txt : e ? e.nome : 'Entrada apagada') : c.txt, img: c.t === 'img' ? c.img : ler ? c.img : e ? e.img : '', i: (ler ? c.i : e && e.i) || '📜', tn: (ler ? c.tn : e && e.pl) || '' }; };
    const palavrasDe = (c) => { const t = ver(c).tn; return t && c.t === 'ent' ? lerTags([t, ...tagsDe(c)]) : tagsDe(c); };
    const sorte = (t) => { let h = 2166136261; for (let i = 0; i < t.length; i++)
        h = Math.imul(h ^ t.charCodeAt(i), 16777619); return ((h ^ (h >>> 15)) >>> 0) % 1000 / 1000; };
    let palavras = [], lugar = new Map(), casam = new Set(), rotulos = [];
    function vocabulario() { const V = new Map(); M.cartoes.forEach(c => palavrasDe(c).forEach(t => { const k = norm(t), p = V.get(k); if (p)
        p.de.push(c.id);
    else
        V.set(k, { k, t, de: [c.id], x: 0, y: 0, w: 0, h: 0 }); })); return [...V.values()]; }
    function parecidos(a, b) { const A = palavrasDe(a).map(norm), B = palavrasDe(b).map(norm), n = A.filter(t => B.includes(t)).length; return (n ? n / (A.length + B.length - n) : 0) + (M.fios.some(f => (f.a === a.id && f.b === b.id) || (f.a === b.id && f.b === a.id)) ? .6 : 0); }
    const largura = (c) => { const r = sorte(c.id); return ver(c).img ? Math.round(190 + r * 110) : c.t === 'ent' ? 160 : Math.round(170 + r * 50); };
    const elem = new Map(), altura = (c) => (elem.get(c.id) || {}).offsetHeight || 120;
    /* ---------- Onde fica cada coisa ---------- */
    function combina() { const T = norm(busca).split(/\s+/).filter(Boolean); casam = new Set(M.cartoes.filter(c => { const P = palavrasDe(c).map(norm), txt = norm(ver(c).nome) + ' ' + P.join(' ') + ' ' + M.fios.filter(f => f.a === c.id || f.b === c.id).map(f => norm(f.rot)).join(' '); return T.every(t => txt.includes(t)) && [...filtro].every(k => P.includes(k)); }).map(c => c.id)); }
    /* colunas de alturas livres, centradas em (cx, y0); devolve a altura usada */
    function colunas(L, n, cx, y0, larg = 220, folga = 46) { const H = Array(n).fill(y0); L.forEach(c => { let i = 0; H.forEach((h, k) => { if (h < H[i] - 1)
        i = k; }); const s = larg / largura(c), h = altura(c) * s; lugar.set(c.id, { x: cx + (i - (n - 1) / 2) * (larg + folga), y: H[i] + h / 2, s }); H[i] += h + folga; }); return Math.max(...H) - y0; }
    function porParecidos(L) { const R = [...L], out = []; let a = R.shift(); while (a) {
        out.push(a);
        let m = 0, v = -1;
        R.forEach((b, i) => { const p = parecidos(a, b); if (p > v) {
            v = p;
            m = i;
        } });
        a = R.splice(m, 1)[0];
    } return out; }
    function arranjar() {
        combina();
        lugar = new Map();
        rotulos = [];
        const C = M.cartoes;
        palavras = vocabulario();
        if (!C.length)
            return;
        if (modo === 'grade') {
            const L = porParecidos(C.filter(c => casam.has(c.id))), n = Math.max(1, Math.min(8, Math.ceil(Math.sqrt(L.length * 1.7)))), h = L.length ? colunas(L, n, 0, 0) : 0, R = C.filter(c => !casam.has(c.id));
            if (R.length)
                colunas(R, Math.max(n, 5), 0, h + 80, 150, 34);
            return;
        }
        if (modo === 'sessao') {
            const S = [...new Set(C.map(c => c.ses || 0))].sort((a, b) => (a || 1e9) - (b || 1e9));
            let y = 0;
            S.forEach(n => { const L = C.filter(c => (c.ses || 0) === n), k = Math.min(6, L.length); rotulos.push({ t: n ? 'Sessão ' + n : 'Sem sessão', x: -40, y }); y += colunas(L, k, 20 + (k - 1) / 2 * 212 + 90, y, 180, 32) + 70; });
            return;
        }
        if (busca.trim()) {
            const L = porParecidos(C.filter(c => casam.has(c.id))), R = C.filter(c => !casam.has(c.id));
            let cx = 0, cy = 0;
            C.forEach(c => { cx += c.x / C.length; cy += c.y / C.length; });
            const n = Math.max(1, Math.ceil(Math.sqrt(L.length * 1.6))), h = L.length ? colunas(L, n, cx, 0, 260) : 0;
            L.forEach(c => { lugar.get(c.id).y += cy - h / 2; });
            const raio = Math.max(n * 170, h / 2) + 260;
            R.forEach(c => { let dx = c.x - cx, dy = c.y - cy; const d = Math.hypot(dx, dy) || 1; if (d < 2) {
                dx = Math.cos(sorte(c.id) * 6.28);
                dy = Math.sin(sorte(c.id) * 6.28);
            } const f = L.length ? (raio + d * .5) / Math.hypot(dx, dy) : 1; lugar.set(c.id, { x: cx + dx * f, y: cy + dy * f, s: L.length ? .6 : 1 }); });
            return;
        }
        C.forEach(c => lugar.set(c.id, { x: c.x, y: c.y, s: 1 }));
        soltarPalavras();
    }
    /* cada palavra fica perto dos cartões que a têm, sem cair em cima de nada */
    function soltarPalavras() {
        const K = M.cartoes.map(c => ({ id: c.id, x: c.x, y: c.y, w: largura(c), h: altura(c) + 22 })), por = new Map(K.map(k => [k.id, k]));
        palavras.forEach(p => { const D = p.de.map(id => por.get(id)), g = tamanho(p); p.w = p.t.length * g * .56 + 14; p.h = g + 10; const a = sorte(p.k) * 6.28, d = D.length === 1 ? 1 : .35; p.x = D.reduce((s, k) => s + k.x, 0) / D.length + Math.cos(a) * D[0].w * .75 * d; p.y = D.reduce((s, k) => s + k.y, 0) / D.length + Math.sin(a) * D[0].h * .75 * d; });
        const afasta = (p, o, folga, parte) => { const dx = p.x - o.x, dy = p.y - o.y, ox = (p.w + o.w) / 2 + folga - Math.abs(dx), oy = (p.h + o.h) / 2 + folga - Math.abs(dy); if (ox <= 0 || oy <= 0)
            return false; if (ox < oy)
            p.x += (dx < 0 ? -ox : ox) * parte;
        else
            p.y += (dy < 0 ? -oy : oy) * parte; return true; };
        const voltas = palavras.length * (K.length + palavras.length) > 30000 ? 40 : 120;
        for (let v = 0; v < voltas; v++) {
            let mexeu = false;
            palavras.forEach((p, i) => { K.forEach(k => { if (afasta(p, k, 10, 1))
                mexeu = true; }); palavras.forEach((o, j) => { if (j !== i && afasta(p, o, 6, .6))
                mexeu = true; }); });
            if (!mexeu)
                break;
        }
    }
    const tamanho = (p) => 17 + Math.min(p.de.length - 1, 5) * 3;
    /* arruma os cartões: os que têm algo em comum se aproximam, e ninguém fica em cima de ninguém */
    function arrumar() {
        const EST = 1.35; // conta com a altura esticada, para o desenho sair deitado como a tela
        const C = M.cartoes.filter(c => c), n = C.length;
        if (n < 2)
            return;
        const X = C.map(c => ({ x: c.x, y: c.y * EST, w: largura(c) + 70, h: (altura(c) + 70) * EST })), P = C.map((a, i) => C.map((b, j) => j > i ? parecidos(a, b) : 0));
        X.forEach((a, i) => { if (X.some((b, j) => j < i && Math.hypot(a.x - b.x, a.y - b.y) < 40)) {
            const g = i * 2.4;
            a.x += Math.cos(g) * 60 * Math.sqrt(i + 1);
            a.y += Math.sin(g) * 60 * Math.sqrt(i + 1);
        } });
        for (let v = 0; v < 260; v++) {
            const f = 1 - v / 260;
            for (let i = 0; i < n; i++)
                for (let j = i + 1; j < n; j++) {
                    const a = X[i], b = X[j], dx = b.x - a.x || .1, dy = b.y - a.y || .1, d = Math.hypot(dx, dy), p = P[i][j], alvoD = (Math.max(a.w, a.h) + Math.max(b.w, b.h)) / 2;
                    const k = p ? (d - alvoD) / d * .06 * Math.min(1, p) * f : d < alvoD * 1.8 ? (d - alvoD * 1.8) / d * .012 * f : 0;
                    a.x += dx * k;
                    a.y += dy * k;
                    b.x -= dx * k;
                    b.y -= dy * k;
                    const ox = (a.w + b.w) / 2 - Math.abs(b.x - a.x), oy = (a.h + b.h) / 2 - Math.abs(b.y - a.y);
                    if (ox > 0 && oy > 0) {
                        if (ox < oy) {
                            const m = ox / 2 * Math.sign(b.x - a.x || 1);
                            a.x -= m;
                            b.x += m;
                        }
                        else {
                            const m = oy / 2 * Math.sign(b.y - a.y || 1);
                            a.y -= m;
                            b.y += m;
                        }
                    }
                }
            const gx = X.reduce((t, a) => t + a.x, 0) / n, gy = X.reduce((t, a) => t + a.y, 0) / n;
            X.forEach(a => { a.x -= gx + (a.x - gx) * .008 * f; a.y -= gy + (a.y - gy) * .012 * f; });
            if (v === 150) {
                let xx = 0, yy = 0, xy = 0;
                X.forEach(a => { xx += a.x * a.x; yy += a.y * a.y; xy += a.x * a.y; });
                const g = -Math.atan2(2 * xy, xx - yy) / 2, k = Math.cos(g), q2 = Math.sin(g);
                X.forEach(a => { [a.x, a.y] = [a.x * k - a.y * q2, a.x * q2 + a.y * k]; });
            }
        }
        C.forEach((c, i) => { c.x = N(X[i].x); c.y = N(X[i].y / EST); });
    }
    const curva = (a, b, chave) => { const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1, o = (sorte(chave) - .5) * Math.min(260, d * .5), mx = (a.x + b.x) / 2 - dy / d * o, my = (a.y + b.y) / 2 + dx / d * o; return { d: `M${a.x.toFixed(1)} ${a.y.toFixed(1)}Q${mx.toFixed(1)} ${my.toFixed(1)} ${b.x.toFixed(1)} ${b.y.toFixed(1)}`, em: (t) => ({ x: (1 - t) * (1 - t) * a.x + 2 * t * (1 - t) * mx + t * t * b.x, y: (1 - t) * (1 - t) * a.y + 2 * t * (1 - t) * my + t * t * b.y }) }; };
    function soFios() {
        const c = q('.mr-chao');
        if (!c)
            return;
        const s = sel && sel.id;
        let svg = '', rot = '';
        const K = M.cartoes.map(c => ({ x: c.x, y: c.y, w: largura(c) / 2, h: altura(c) / 2 })), livre = (p, w) => !K.some(k => Math.abs(p.x - k.x) < k.w + w / 2 && Math.abs(p.y - k.y) < k.h + 10) && !palavras.some(k => Math.abs(p.x - k.x) < (k.w + w) / 2 && Math.abs(p.y - k.y) < k.h / 2 + 9);
        if (noMapa())
            M.fios.forEach(f => { const a = doCartao(f.a), b = doCartao(f.b); if (!a || !b)
                return; const k = curva(a, b, f.id), off = filtro.size && !(casam.has(a.id) && casam.has(b.id)); svg += `<path class="mr-fio${f.id === s ? ' on' : ''}${f.seg ? ' seg' : ''}${off ? ' dim' : ''}" d="${k.d}" style="--c:${(FIOS[f.cor] || FIOS.vermelho)[1]}"/><path class="at-toque" data-mr="sel" data-t="fios" data-id="${esc(f.id)}" d="${k.d}"/>`; if (f.rot) {
                const p = k.em([.5, .42, .58, .34, .66, .26, .74].find(t => livre(k.em(t), f.rot.length * 8)) || .5);
                rot += `<span class="mr-rot${off ? ' dim' : ''}" style="left:${p.x.toFixed(1)}px;top:${p.y.toFixed(1)}px">${esc(f.rot)}</span>`;
            } });
        c.querySelector('svg').innerHTML = `<g>${svg}</g><g class="mr-traca"></g>`;
        c.querySelector('.mr-rots').innerHTML = rot + rotulos.map(r => `<h4 style="left:${r.x}px;top:${r.y}px">${esc(r.t)}</h4>`).join('');
        tracar();
    }
    /* passar por cima de uma palavra ou de um cartão puxa os fios até o que combina */
    function tracar() {
        const c = q('.mr-chao'), g = c && c.querySelector('.mr-traca');
        if (!g)
            return;
        let d = '';
        const R = new Set(), W = new Set();
        if (foco && noMapa()) {
            palavras.filter(p => foco.p ? p.k === foco.p : p.de.includes(foco.c)).forEach(p => { W.add(p.k); (foco.p ? p.de : [foco.c]).forEach(id => { const k = doCartao(id); if (!k)
                return; R.add(id); d += `<path d="${curva(p, k, p.k + id).d}"/>`; }); });
            if (foco.c) {
                R.add(foco.c);
                M.fios.forEach(f => { if (f.a === foco.c)
                    R.add(f.b); if (f.b === foco.c)
                    R.add(f.a); });
            }
        }
        g.innerHTML = d;
        c.classList.toggle('foca', R.size > 0 && (W.size > 0 || R.size > 1));
        elem.forEach((e, id) => e.classList.toggle('rel', R.has(id)));
        c.querySelectorAll('[data-mrp]').forEach(e => e.classList.toggle('rel', W.has(e.dataset.mrp)));
    }
    function desenhar() {
        const chao = q('.mr-chao');
        if (!chao || !M)
            return;
        const caixa = chao.querySelector('.mr-itens'), vivos = new Set(M.cartoes.map(c => c.id));
        elem.forEach((e, id) => { if (!vivos.has(id)) {
            e.remove();
            elem.delete(id);
        } });
        M.cartoes.forEach(c => {
            let e = elem.get(c.id);
            if (!e) {
                e = document.createElement('button');
                e.type = 'button';
                e.dataset.pega = '';
                e.dataset.mr = 'sel';
                e.dataset.t = 'cartoes';
                e.dataset.id = c.id;
                elem.set(c.id, e);
                caixa.appendChild(e);
            }
            const v = ver(c), img = String(v.img || '').startsWith('data:image/') ? v.img : '', cara = c.t + '|' + img.length + img.slice(-16) + '|' + v.nome + '|' + v.i;
            if (e.dataset.cara !== cara) {
                e.dataset.cara = cara;
                e.innerHTML = (img ? `<img src="${esc(img)}" alt="" draggable="false">` : c.t === 'ent' ? `<i>${esc(v.i)}</i>` : '') + (v.nome ? `<span>${esc(v.nome)}</span>` : c.t === 'nota' ? '<span class="mr-vazia">Recado vazio</span>' : '');
                if (!v.nome)
                    e.setAttribute('aria-label', c.t === 'img' ? 'Imagem sem legenda' : 'Recado vazio');
                else
                    e.removeAttribute('aria-label');
            }
            e.className = `mr-card ${c.t}${img ? ' foto' : ''}${!ler && (c.seg || (c.t === 'ent' && BI() && !BI().ehRevelada(c.ent))) ? ' off' : ''}${puxando === c.id ? ' de' : ''}${sel && sel.id === c.id ? ' on' : ''}`;
            e.style.width = largura(c) + 'px';
            e.style.setProperty('--c', (CORES[c.cor] || CORES.amarelo)[1]);
        });
        arranjar();
        const dim = filtro.size > 0 || !!busca.trim();
        M.cartoes.forEach(c => { const e = elem.get(c.id), p = lugar.get(c.id); por(e, p.x, p.y, p.s); e.classList.toggle('dim', dim && !casam.has(c.id)); });
        const W = chao.querySelector('.mr-palavras');
        W.innerHTML = noMapa() ? palavras.map(p => `<button type="button" class="mr-palavra${p.de.length === 1 ? ' so' : ''}${filtro.has(p.k) ? ' on' : ''}${filtro.size && !p.de.some(id => casam.has(id)) ? ' dim' : ''}" data-mrp="${esc(p.k)}" style="left:${p.x.toFixed(1)}px;top:${p.y.toFixed(1)}px;font-size:${tamanho(p)}px">${esc(p.t)}</button>`).join('') : '';
        soFios();
        rodape();
        if (indice)
            pintarIndice();
        const v = q('.te-vazio');
        if (v)
            v.hidden = M.cartoes.length > 0;
    }
    const por = (e, x, y, s) => { e.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-50%) scale(${s.toFixed(3)})`; };
    /* troca de jeito de olhar com os cartões viajando; os fios só voltam quando chegam */
    let tVoo = 0;
    function voar() { const c = q('.mr-chao'); if (!c)
        return; c.classList.add('voa'); desenhar(); verTudo(true); clearTimeout(tVoo); tVoo = setTimeout(() => { const d = q('.mr-chao'); if (d)
        d.classList.remove('voa'); }, 650); }
    function rodape() { const r = q('.mr-conta'); if (r)
        r.textContent = `${M.cartoes.length} cart${M.cartoes.length === 1 ? 'ão' : 'ões'} · ${palavras.length} palavra${palavras.length === 1 ? '' : 's'}`; const b = q('.mr-achou'); if (b)
        b.textContent = busca.trim() ? `${casam.size} de ${M.cartoes.length}` : ''; const g = q('.mr-fantasma'); if (g)
        g.textContent = casam.size ? busca.trim() : ''; const f = q('.mr-filtros'); if (f)
        f.innerHTML = [...filtro].map(k => `<button type="button" class="so-chip" data-mr="palavra" data-k="${esc(k)}" aria-label="Tirar o filtro">${esc((palavras.find(p => p.k === k) || { t: k }).t)} ×</button>`).join(''); }
    function pintarIndice() { const p = q('.mr-indice'); if (!p)
        return; p.hidden = !indice; if (!indice)
        return; const alvoEl = p.querySelector('.mr-lista'), t = norm(p.querySelector('input').value || ''), L = palavras.filter(x => !t || x.k.includes(t)).sort((a, b) => b.de.length - a.de.length || a.t.localeCompare(b.t)); alvoEl.innerHTML = L.length ? L.map(x => `<button type="button" data-mr="palavra" data-k="${esc(x.k)}" data-mri="${esc(x.k)}" aria-pressed="${filtro.has(x.k)}">${esc(x.t)} <small>${x.de.length}</small></button>`).join('') : `<p class="hint">${palavras.length ? 'Nenhuma palavra assim.' : 'Escolha um cartão e escreva as palavras dele.'}</p>`; }
    function filtrar(k) { if (filtro.has(k))
        filtro.delete(k);
    else
        filtro.add(k); if (noMapa()) {
        desenhar();
        if (filtro.size && casam.size)
            verTudo(true);
    }
    else
        voar(); }
    /* cartões da Biblioteca levam uma miniatura, para a imagem poder ir aos jogadores sem pesar */
    async function minis(m) { if (ler || typeof Handouts === 'undefined' || !Handouts)
        return; let mudou = false; for (const c of m.cartoes.filter(x => x.t === 'ent')) {
        const e = entrada(c.ent), k = marca(e ? e.img : '');
        if (!e || !e.img || (c.mini && c.miniDe === k))
            continue;
        try {
            const i = await Handouts.reduzir(await (await fetch(e.img)).blob(), 360);
            if (i) {
                c.mini = i;
                c.miniDe = k;
                mudou = true;
            }
        }
        catch (x) { }
    } if (mudou) {
        saveSession();
        EN.atualizar(alvo(m));
    } }
    const opc = (o, v) => Object.entries(o).map(([k, [n]]) => `<option value="${k}" ${k === v ? 'selected' : ''}>${n}</option>`).join('');
    function painel() {
        const p = q('.te-painel');
        if (!p || !M)
            return;
        const x = itemSel(), btX = '<button type="button" class="x te-x" data-mr="limpar" aria-label="Fechar os detalhes">×</button>';
        if (puxando) {
            p.hidden = false;
            p.innerHTML = '<p>Toque no cartão onde o fio termina.</p><button type="button" class="btn ghost sm" data-mr="puxar" data-id="">Cancelar</button>';
            return;
        }
        p.hidden = !x;
        if (!x) {
            p.innerHTML = '';
            return;
        }
        if (sel.t === 'fios') {
            const a = M.cartoes.find(c => c.id === x.a), b = M.cartoes.find(c => c.id === x.b), doisEnt = !ler && a && b && a.t === 'ent' && b.t === 'ent' && a.ent !== b.ent && BI(), g = {};
            if (doisEnt && relacionando)
                BI().relacoes().forEach(r => { g[r.g] = (g[r.g] || '') + `<option value="${r.k}">${esc(r.l)}</option>`; });
            p.innerHTML = `${btX}<h3>Fio</h3>${podeMexer() ? `<label>O que liga os dois<input data-mrf="rot" value="${esc(x.rot)}" maxlength="60" placeholder="Ex.: visto junto com"></label><label>Cor<select data-mrf="cor">${opc(FIOS, x.cor)}</select></label>${ler ? '' : `<label class="ctl-ck"><input type="checkbox" data-mrf="seg" ${x.seg ? 'checked' : ''}> <span>Só eu vejo</span></label>`}` : `<p>${esc(x.rot || 'Sem texto.')}</p>`}
        ${doisEnt ? (relacionando ? `<div class="te-fam"><small>${esc(entrada(a.ent)?.nome || '')}…</small><select data-mrrel="t" aria-label="Tipo de ligação">${Object.entries(g).map(([n, o]) => `<optgroup label="${esc(n)}">${o}</optgroup>`).join('')}</select><small>…${esc(entrada(b.ent)?.nome || '')}</small><label class="ctl-ck"><input type="checkbox" data-mrrel="s" checked> <span>Segredo</span></label><div class="cl-row"><button type="button" class="btn primary sm" data-mr="relok">Criar a ligação</button><button type="button" class="btn ghost sm" data-mr="rel">Cancelar</button></div></div>` : '<button type="button" class="btn sm" data-mr="rel">🔗 Virar ligação na Biblioteca</button>') : ''}
        ${podeMexer() ? '<button type="button" class="btn ghost sm" data-mr="apagar">Tirar o fio</button>' : ''}`;
            return;
        }
        const perto = M.cartoes.filter(c => c !== x).map(c => [c, parecidos(x, c)]).filter(y => y[1] > 0).sort((a, b) => b[1] - a[1]).slice(0, 6);
        const meu = !ler || x.por === eu(), nome = x.t === 'ent' ? (ler ? x.txt : (entrada(x.ent) || {}).nome || 'Entrada apagada') : '';
        p.innerHTML = `${btX}<h3>${x.t === 'ent' ? esc(nome) : x.t === 'img' ? 'Imagem' : 'Recado'}</h3>${x.t === 'ent' ? '' : meu && (x.t === 'nota' || !ler) ? `<label>${x.t === 'img' ? 'Legenda' : 'Texto'}<textarea data-mrf="txt" rows="4" maxlength="600">${esc(x.txt)}</textarea></label>${x.t === 'nota' ? `<label>Cor<select data-mrf="cor">${opc(CORES, x.cor)}</select></label>` : ''}` : `<p class="bi-texto">${esc(x.txt)}</p>`}
      ${ler ? '' : x.t === 'ent' ? (BI() && BI().ehRevelada(x.ent) ? '' : '<p class="hint">Os jogadores não veem este cartão, porque a entrada ainda não foi revelada.</p>') : `<label class="ctl-ck"><input type="checkbox" data-mrf="seg" ${x.seg ? 'checked' : ''}> <span>Só eu vejo</span></label>`}
      ${meu && (x.t === 'nota' || !ler) ? `<label>Palavras, separadas por vírgula<input data-mrf="tags" value="${esc(tagsDe(x).join(', '))}" maxlength="300" placeholder="Ex.: moleiro, veneno, norte" autocomplete="off"></label>` : ''}${palavrasDe(x).length ? `<div class="mr-lista">${palavrasDe(x).map(t => `<button type="button" data-mr="palavra" data-k="${esc(norm(t))}" data-mri="${esc(norm(t))}" aria-pressed="${filtro.has(norm(t))}">${esc(t)}</button>`).join('')}</div>` : ''}
      ${perto.length ? `<h4>Parecidos</h4><div class="mr-perto">${perto.map(([c]) => { const v = ver(c); return `<button type="button" data-mr="ir" data-id="${esc(c.id)}">${v.img ? `<img src="${esc(v.img)}" alt="">` : `<i>${c.t === 'ent' ? esc(v.i) : '✎'}</i>`}<span>${esc((v.nome || 'Imagem').slice(0, 60))}</span></button>`; }).join('')}</div>` : ''}
      <div class="cl-row">${x.t === 'ent' && BI() && BI().conhece(x.ent) ? `<button type="button" class="btn sm" data-bi="${ler ? 'ir' : 'ler'}" data-id="${esc(x.ent)}">📖 Abrir</button>` : ''}${podeMexer() ? `<button type="button" class="btn primary sm" data-mr="puxar" data-id="${esc(x.id)}">🔗 Puxar um fio</button>` : ''}${meu && podeMexer() ? '<button type="button" class="btn ghost sm" data-mr="apagar">Tirar do mural</button>' : ''}</div>`;
    }
    function barra() {
        const b = q('.te-barra');
        if (!b || !M)
            return;
        const ents = !ler && BI() ? BI().lista().filter(e => !M.cartoes.some(c => c.ent === e.id)) : [];
        b.innerHTML = `<div class="mr-modos" role="group" aria-label="Como olhar">${[['mapa', 'Constelação'], ['grade', 'Grade'], ['sessao', 'Por sessão']].map(([k, n]) => `<button type="button" data-mr="modo" data-v="${k}" aria-pressed="${modo === k}">${n}</button>`).join('')}<button type="button" data-mr="indice" aria-pressed="${indice}">Índice</button></div>` + (podeMexer() ? `<button type="button" class="so-chip" data-mr="nota">＋ Recado</button>${ler ? '' : `<button type="button" class="so-chip" data-mr="img">＋ Imagem</button>${ents.length ? `<select class="mr-ent" data-mrent aria-label="Pôr uma entrada da Biblioteca"><option value="">＋ Da Biblioteca</option>${ents.map(e => `<option value="${esc(e.id)}">${esc(e.nome)}</option>`).join('')}</select>` : ''}<button type="button" class="so-chip" data-mr="arrumar">Arrumar</button><label class="ctl-ck mr-grupo"><input type="checkbox" data-mrgrupo ${M.grupo ? 'checked' : ''}> <span>O grupo pode mexer</span></label><button type="button" class="btn sm primary mu-dir" data-mr="mostrar">👁 ${EN.revelada(M) ? 'Mostrado' : 'Mostrar aos jogadores'}</button>`}` : '');
    }
    function verTudo(suave = false) {
        if (!tela || !M)
            return;
        const L = M.cartoes.filter(c => !(filtro.size || busca.trim()) || casam.has(c.id)), D = L.length ? L : M.cartoes;
        if (!D.length) {
            tela.ver(-300, -200, 300, 200, 1);
            return;
        }
        let a = 1e9, b = 1e9, c = -1e9, d = -1e9;
        const cabe = (x, y, w, h) => { a = Math.min(a, x - w / 2); b = Math.min(b, y - h / 2); c = Math.max(c, x + w / 2); d = Math.max(d, y + h / 2); };
        D.forEach(k => { const p = lugar.get(k.id); if (p)
            cabe(p.x, p.y, largura(k) * p.s, altura(k) * p.s); });
        if (noMapa())
            palavras.forEach(p => { if (p.de.some(id => D.some(k => k.id === id)))
                cabe(p.x, p.y, p.w, p.h); });
        rotulos.forEach(r => cabe(r.x - 60, r.y, 160, 20));
        const ch = q('.mr-chao');
        if (suave && ch) {
            ch.classList.add('suave');
            setTimeout(() => ch.classList.remove('suave'), 650);
        }
        const [W, H] = tela.lado(), z = Math.max(.1, Math.min(1.15, (W - 60) / (c - a), (H - 135) / (d - b)));
        tela.ver(a, b - 78 / z, c, d + 57 / z, z);
    }
    function abrir(m, leitura = false, linha = null) {
        const mesmo = J.aberta() && !!linha && linha === linhaId;
        if (mesmo && arrastando) {
            pendente = () => abrir(m, leitura, linha);
            return;
        }
        if (mesmo && m.grupo && M && M.grupo && J.d.querySelector('.te-corpo textarea:focus, .te-corpo input:focus')) { // quem está escrevendo não perde o cursor
            const x = itemSel();
            M = m;
            if (x) {
                const i = M[sel.t].findIndex((y) => y.id === x.id);
                if (i >= 0)
                    Object.assign(M[sel.t][i], { txt: x.txt, rot: x.rot, tags: x.tags });
            }
            desenhar();
            return;
        }
        const onde = mesmo && tela ? tela.estado() : null;
        M = m;
        ler = leitura;
        linhaId = linha;
        if (!mesmo) {
            sel = null;
            puxando = null;
            relacionando = false;
            modo = 'mapa';
            busca = '';
            filtro = new Set();
            indice = false;
        }
        else if (!itemSel())
            sel = null;
        elem.clear();
        foco = null;
        J.abrir(`<div class="dlg-head">${ler ? `<h2 tabindex="-1" autofocus>${esc(m.nome || 'Mural')}</h2>` : `<h2 class="mu-tit" tabindex="-1" autofocus>Mural</h2><input class="mu-nome" data-mrnome value="${esc(m.nome)}" maxlength="60" aria-label="Nome do mural">`}<button type="button" class="x" data-mr="fechar" aria-label="Fechar">×</button></div><div class="te-barra"></div>
      <div class="te-corpo mr-corpo"><aside class="mr-indice" hidden><input type="search" placeholder="Achar uma palavra" aria-label="Achar uma palavra"><div class="mr-lista"></div></aside><div class="te-palco mr-palco"><b class="mr-fantasma" aria-hidden="true"></b><label class="mr-busca"><input type="search" id="mrBusca" value="${esc(busca)}" placeholder="Escreva uma palavra para reorganizar" aria-label="Escreva uma palavra para reorganizar" autocomplete="off"><small class="mr-achou" aria-live="polite"></small></label><div class="te-mundo mr-chao"><svg class="te-svg" aria-hidden="true"></svg><div class="mr-itens"></div><div class="mr-rots"></div><div class="mr-palavras"></div></div><div class="mr-filtros"></div><small class="mr-conta"></small><p class="te-vazio hint" hidden>${podeMexer() ? 'O mural está vazio. Comece com um recado.' : 'O mural está vazio.'}</p>${TelaLivre.botoes}</div><aside class="te-painel mu-form" hidden></aside></div>`);
        tela = TelaLivre.ligar(q('.te-palco'), q('.mr-chao'), { pode: () => podeMexer() && !puxando && noMapa(), min: .1, max: 3, aoZoom: z => { const c = q('.mr-chao'); if (c)
                c.classList.toggle('longe', z < .62); },
            arrastar(el, dx, dy) { const c = M.cartoes.find(x => x.id === el.dataset.id); if (!c)
                return; arrastando = true; c.x += dx; c.y += dy; por(el, c.x, c.y, 1); foco = null; soFios(); },
            soltar(el) { const c = M && M.cartoes.find(x => x.id === el.dataset.id); arrastando = false; if (c && !fazer({ t: 'mover', id: c.id, x: c.x, y: c.y }))
                toast('Não deu para mover.'); desenhar(); const p = pendente; pendente = null; if (p)
                p(); },
            tocar(p, el) {
                const w = el.closest('[data-mrp]');
                if (w) {
                    filtrar(w.dataset.mrp);
                    return;
                }
                if (el.closest('[data-mr="palavra"]'))
                    return;
                const s = el.closest('[data-mr="sel"]');
                if (puxando) {
                    if (!s || s.dataset.t !== 'cartoes' || s.dataset.id === puxando)
                        return;
                    const id = uid(), a = puxando;
                    puxando = null;
                    if (fazer({ t: 'fio', id, a, b: s.dataset.id, rot: '', cor: 'vermelho' }))
                        sel = { t: 'fios', id };
                    desenhar();
                    painel();
                    const i = q('[data-mrf="rot"]');
                    if (i)
                        i.focus();
                    return;
                }
                relacionando = false;
                sel = s && (!sel || sel.id !== s.dataset.id) ? { t: s.dataset.t, id: s.dataset.id } : null;
                desenhar();
                painel();
            } });
        const palco = q('.te-palco');
        palco.addEventListener('pointerover', ev => { if (arrastando)
            return; const w = ev.target.closest('[data-mrp]'), k = ev.target.closest('.mr-card'), n = w ? { p: w.dataset.mrp } : k ? { c: k.dataset.id } : null; if (JSON.stringify(n) !== JSON.stringify(foco)) {
            foco = n;
            tracar();
        } });
        palco.addEventListener('pointerleave', () => { foco = null; tracar(); });
        q('.mr-itens').addEventListener('load', () => { clearTimeout(tImg); tImg = setTimeout(() => { if (!arrastando) {
            desenhar();
            if (!mesmo && !viu) {
                viu = true;
                verTudo();
            }
        } }, 60); }, true);
        let tImg = 0, viu = false;
        /* abrir o índice ou o painel estreita o campo: o centro continua no centro, e o cartão escolhido continua à vista */
        let W0 = palco.clientWidth, H0 = palco.clientHeight;
        new ResizeObserver(() => { const W = palco.clientWidth, H = palco.clientHeight; if (!tela || !W || !palco.isConnected || (W === W0 && H === H0))
            return; const [x0, y0, z] = tela.estado(); if (W0)
            tela.centrar((W0 / 2 - x0) / z, (H0 / 2 - y0) / z); W0 = W; H0 = H; const p = sel && lugar.get(sel.id), c = sel && doCartao(sel.id); if (p && c) {
            const [a, b, k] = tela.estado(), X = a + p.x * k, Y = b + p.y * k, m = largura(c) * p.s * k / 2;
            if (X < m || X > W - m || Y < 60 || Y > H - 40)
                tela.centrar(p.x, p.y);
        } }).observe(palco);
        barra();
        desenhar();
        painel();
        if (onde)
            tela.voltar(onde);
        else
            requestAnimationFrame(() => verTudo());
        minis(m);
    }
    EN.tipo('mur', { n: 'Mural', i: '📌', vendo: () => J.aberta() ? linhaId : null, fechar: () => J.fechar(), ver: (c, l) => abrir({ id: l.ent, nome: c.nome, cartoes: c.cartoes || [], fios: c.fios || [], notas: '', grupo: !!c.grupo }, true, l.id) });
    /* ---------- Guia ---------- */
    function secao() {
        const L = lista();
        return `<section class="block pf-sec"><header><h2>Murais de investigação</h2><span class="sum"><button type="button" class="btn primary" data-mr="novo">＋ Novo mural</button></span></header><p class="hint">Imagens, recados e cartões da Biblioteca soltos num campo, ligados por palavras e por fios. Você pode abrir um mural para o grupo montar junto.</p>
      ${L.length ? `<div class="ars-lib">${L.map(m => `<div class="ars-row"><div><b>${esc(m.nome || 'Mural')}</b><small>${EN.situacao(m)} · ${m.cartoes.length} cart${m.cartoes.length === 1 ? 'ão' : 'ões'}${m.grupo ? ' · o grupo pode mexer' : ''}</small></div><span class="ars-btns"><button type="button" class="btn" data-mr="abrir" data-id="${esc(m.id)}">📌 Abrir</button><button type="button" class="btn ghost" data-mr="mostrar" data-id="${esc(m.id)}">👁 Mostrar</button><button type="button" class="btn ghost" data-mr="apagarmural" data-id="${esc(m.id)}">Apagar</button></span></div>`).join('')}</div>` : ''}</section>`;
    }
    const pintar = () => { const p = document.querySelector('#sessionView .ctl-panel[data-panel="mural"]'); if (p && papel !== 'jogador')
        p.innerHTML = secao(); };
    const _rs = renderSession;
    // @ts-expect-error A função original é trocada de propósito por uma versão ampliada.
    renderSession = function () { _rs(); pintar(); };
    const cartaoMesa = () => { const L = papel === 'mestre' ? lista() : []; return L.length ? `<div class="mcard mc-painel mc-mural"><h3>Murais <small>${L.length}</small></h3><ul class="mc-lista">${L.map(m => `<li class="${EN.revelada(m) ? 'on' : ''}"><span>${esc(m.nome || 'Mural')}</span><button type="button" class="btn sm" data-mr="abrir" data-id="${esc(m.id)}">Abrir</button></li>`).join('')}</ul></div>` : ''; };
    const lugarNovo = () => { if (!noMapa()) {
        modo = 'mapa';
        busca = '';
        const i = q('#mrBusca');
        if (i)
            i.value = '';
        barra();
        desenhar();
        verTudo();
    } const p = tela.meio(); let x = p[0], y = p[1]; for (let i = 0; i < 400 && M.cartoes.some(c => Math.abs(c.x - x) < largura(c) / 2 + 120 && Math.abs(c.y - y) < altura(c) / 2 + 80); i++) {
        x = p[0] + Math.cos(i * 2.4) * 22 * Math.sqrt(i);
        y = p[1] + Math.sin(i * 2.4) * 16 * Math.sqrt(i);
    } return { x: Math.round(x), y: Math.round(y) }; };
    function porCartao(c) { M.cartoes.push(Object.assign({ id: uid(), txt: '', ent: '', img: '', cor: 'papel', tags: [], ses: sessaoDeHoje(), ...lugarNovo() }, c)); const n = M.cartoes[M.cartoes.length - 1]; if (c.img && typeof Handouts !== 'undefined' && Handouts && !Handouts.gravar(() => M.cartoes.pop()))
        return; sel = { t: 'cartoes', id: n.id }; gravar(); barra(); desenhar(); painel(); minis(M); }
    document.addEventListener('click', async (ev) => {
        const b = ev.target.closest('[data-mr]');
        if (!b || b.dataset.mr === 'sel')
            return;
        const a = b.dataset.mr, id = b.dataset.id, x = itemSel();
        if (a === 'fechar')
            J.fechar();
        else if (a === 'limpar') {
            sel = null;
            relacionando = false;
            desenhar();
            painel();
        }
        else if (a === 'modo' && M) {
            modo = b.dataset.v;
            barra();
            voar();
        }
        else if (a === 'indice' && M) {
            indice = !indice;
            barra();
            pintarIndice();
        }
        else if (a === 'palavra' && M) {
            filtrar(b.dataset.k);
            painel();
        }
        else if (a === 'ir' && M) {
            sel = { t: 'cartoes', id };
            desenhar();
            painel();
            const p = lugar.get(id), c = q('.mr-chao');
            if (p) {
                c.classList.add('suave');
                tela.centrar(p.x, p.y);
                setTimeout(() => c.classList.remove('suave'), 650);
            }
        }
        else if (a === 'puxar' && M) {
            if (id && !noMapa()) {
                modo = 'mapa';
                busca = '';
                q('#mrBusca').value = '';
                barra();
                voar();
            }
            puxando = id || null;
            desenhar();
            painel();
        }
        else if (a === 'nota' && M) {
            const n = uid();
            if (fazer({ t: 'nota', id: n, txt: '', cor: 'amarelo', ...lugarNovo() })) {
                sel = { t: 'cartoes', id: n };
                desenhar();
                painel();
                const i = q('[data-mrf="txt"]');
                if (i)
                    i.focus();
            }
        }
        else if (a === 'apagar' && x) {
            if (!armed(b, 'Confirmar'))
                return;
            if (fazer({ t: 'apagar', id: x.id })) {
                sel = null;
                barra();
                desenhar();
                painel();
            }
        }
        else if (papel === 'jogador')
            return;
        else if (a === 'novo') {
            const m = { id: uid(), nome: 'Mural ' + (lista().length + 1), cartoes: [], fios: [], notas: '', grupo: false, rev: null };
            lista().push(m);
            saveSession();
            pintar();
            abrir(m);
        }
        else if (a === 'abrir') {
            const m = lista().find(y => y.id === id);
            if (m)
                abrir(m);
        }
        else if (a === 'mostrar') {
            const m = id ? lista().find(y => y.id === id) : M;
            if (m)
                EN.mostrar(alvo(m), () => { barra(); pintar(); });
        }
        else if (a === 'apagarmural') {
            if (!armed(b, 'Confirmar'))
                return;
            const m = lista().find(y => y.id === id);
            if (!m || !await EN.recolher({ dono: m }))
                return;
            masterProfile().murais = lista().filter(y => y !== m);
            saveSession();
            pintar();
            toast('Foi para a lixeira.');
        }
        else if (a === 'arrumar' && M) {
            if (M.cartoes.length < 2)
                return;
            const antes = M.cartoes.map(c => [c.id, c.x, c.y]), m = M;
            modo = 'mapa';
            arrumar();
            gravar();
            barra();
            voar();
            desfazer = () => { if (M !== m)
                return; antes.forEach(([i, x, y]) => { const c = doCartao(i); if (c) {
                c.x = x;
                c.y = y;
            } }); gravar(); voar(); };
            const z = q('[data-mr="arrumar"]');
            if (z) {
                z.dataset.mr = 'desarrumar';
                z.textContent = 'Desfazer';
                setTimeout(() => { if (z.isConnected) {
                    z.dataset.mr = 'arrumar';
                    z.textContent = 'Arrumar';
                } }, 8000);
            }
        }
        else if (a === 'desarrumar') {
            if (desfazer)
                desfazer();
            desfazer = null;
            barra();
        }
        else if (a === 'img')
            pickFiles(false, async (f) => { const i = f[0] && await Handouts.reduzir(f[0], 480); if (i && M)
                porCartao({ t: 'img', img: i }); }, 'image/*');
        else if (a === 'rel') {
            relacionando = !relacionando;
            painel();
        }
        else if (a === 'relok' && x) {
            const A = M.cartoes.find(c => c.id === x.a), B = M.cartoes.find(c => c.id === x.b), s = q('[data-mrrel="t"]');
            if (!A || !B)
                return;
            if (BI().relacionar(A.ent, B.ent, s.value, q('[data-mrrel="s"]').checked)) {
                if (!x.rot) {
                    x.rot = s.selectedOptions[0].textContent;
                }
                relacionando = false;
                gravar();
                desenhar();
                painel();
                toast('A ligação está na Biblioteca.');
            }
            else
                toast('Essa ligação já existe.');
        }
    });
    let tEscrita = 0, tBusca = 0, desfazer = null;
    function campo(ev) {
        const el = ev.target, d = el.dataset;
        if (!M)
            return;
        if (el.id === 'mrBusca') {
            if (el.value === busca)
                return;
            busca = el.value;
            clearTimeout(tBusca);
            tBusca = setTimeout(voar, 180);
            return;
        }
        if (el.closest('.mr-indice')) {
            pintarIndice();
            return;
        }
        if (d.mrnome !== undefined && !ler) {
            M.nome = el.value;
            gravar();
            return;
        }
        if (d.mrgrupo !== undefined && ev.type === 'change' && !ler) {
            M.grupo = el.checked;
            gravar(200);
            return;
        }
        if (d.mrent !== undefined && ev.type === 'change' && el.value && !ler) {
            porCartao({ t: 'ent', ent: el.value });
            return;
        }
        const x = itemSel(), k = d.mrf;
        if (!k || !x)
            return;
        const v = k === 'tags' ? lerTags(el.value) : el.type === 'checkbox' ? el.checked : el.value;
        if (JSON.stringify(x[k]) === JSON.stringify(v) && ev.type === 'input')
            return;
        x[k] = v;
        desenhar();
        if (k === 'seg' || x.t === 'img' || x.t === 'ent') {
            gravar(300);
            return;
        }
        clearTimeout(tEscrita);
        const t = sel.t;
        const manda = () => fazer(t === 'fios' ? { t: 'fio', id: x.id, a: x.a, b: x.b, rot: x.rot, cor: x.cor } : { t: 'nota', id: x.id, txt: x.txt, cor: x.cor, tags: tagsDe(x) });
        if (ev.type === 'change')
            manda();
        else
            tEscrita = setTimeout(manda, 700);
    }
    J.d.addEventListener('input', campo);
    J.d.addEventListener('change', campo);
    J.d.addEventListener('click', ev => { const b = ev.target.closest('[data-tl]'); if (!b || !tela)
        return; const a = b.dataset.tl; if (a === 'mais')
        tela.zoom(1.3);
    else if (a === 'menos')
        tela.zoom(1 / 1.3);
    else
        verTudo(); });
    J.d.addEventListener('pointerover', ev => { const b = ev.target.closest('[data-mri]'), n = b ? { p: b.dataset.mri } : null; if (b && (!foco || foco.p !== n.p)) {
        foco = n;
        tracar();
    }
    else if (!b && foco && !ev.target.closest('.te-palco')) {
        foco = null;
        tracar();
    } });
    J.d.addEventListener('cancel', ev => { if (!puxando && M && (busca || filtro.size)) {
        ev.preventDefault();
        busca = '';
        filtro.clear();
        q('#mrBusca').value = '';
        voar();
        painel();
        return;
    } if (puxando) {
        ev.preventDefault();
        puxando = null;
        desenhar();
        painel();
    } });
    J.d.addEventListener('close', () => { if (J.aberta())
        return; M = null; tela = null; linhaId = null; sel = null; puxando = null; arrastando = false; pendente = null; foco = null; elem.clear(); J.d.innerHTML = ''; if (papel !== 'jogador' && document.body.dataset.view === 'sessao')
        pintar(); });
    addEventListener('mundo-voltou', () => lista().forEach(m => EN.atualizar(alvo(m))));
    return { cartaoMesa };
})();
