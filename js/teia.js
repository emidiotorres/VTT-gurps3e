"use strict";
/* Teia de ligações: desenha entradas (nós) e ligações (linhas) numa tela que se arruma sozinha.
   Não sabe nada da Biblioteca nem de segredos: quem chama entrega em "dados()" só o que aquela pessoa pode ver (biblioteca.ts).
   Os nós são botões de verdade por cima de um SVG, para os ícones, o teclado e o leitor de tela funcionarem. */
const Teia = (function () {
    const LARG = 156, ALT = 116, estreita = () => innerWidth <= 760, MENOS = matchMedia('(prefers-reduced-motion: reduce)');
    const dlg = document.createElement('dialog');
    dlg.id = 'teiaDialog';
    dlg.setAttribute('aria-label', 'Teia de ligações');
    document.body.appendChild(dlg);
    let F = null, nos = [], elos = [], loc = {}, sel = null, ligando = null;
    let modo = 'teia'; // a árvore genealógica (arvore.ts) usa a mesma tela
    let fora = new Set(), soltas = false, perto = false, x0 = 0, y0 = 0, z = 1;
    const aberta = () => !!dlg.open;
    const CITA = 'Citações no texto';
    const grupo = (e) => e.cita ? CITA : e.g;
    /* ---------- Arrumar ---------- */
    /* Molas nas ligações, repulsão entre todos. Sempre começa igual, então a mesma teia sai sempre do mesmo jeito. Quem já tem lugar não se mexe. */
    function tentar(L, pares, preso, t) {
        const P = L.map((n, i) => {
            const ja = loc[n.id];
            if (ja)
                return [ja[0], ja[1]];
            const viz = elos.map(e => e.a === n.id ? e.b : e.b === n.id ? e.a : null).find(v => v && loc[v]), c = viz ? loc[viz] : [0, 0], ang = ((i * (1 + t * 3)) % L.length + i / 97) * 2.399963 + t, r = viz ? 150 : 60 * Math.sqrt((i * (1 + t * 3)) % L.length + 1);
            return [c[0] + Math.cos(ang) * r, c[1] + Math.sin(ang) * r];
        });
        if (preso.some(p => !p)) {
            const voltas = L.length > 150 ? 160 : 320;
            const emPe = innerHeight > innerWidth, folga = Math.min(1, 25 / P.length), gx = (emPe ? .02 : .009) * folga, gy = (emPe ? .009 : .022) * folga, desvia = pares.length * P.length < 60000; // a teia acompanha o formato da tela
            for (let k = 0; k < voltas; k++) {
                const D = P.map(() => [0, 0]), calor = (P.length > 60 ? 120 : 40) * (1 - k / voltas) + 1;
                for (let i = 0; i < P.length; i++)
                    for (let j = i + 1; j < P.length; j++) {
                        let dx = (P[i][0] - P[j][0]) || .1, dy = (P[i][1] - P[j][1]) * 1.25 || .1;
                        const q = Math.max(dx * dx + dy * dy, 100);
                        if (q > 4e6)
                            continue;
                        const f = 34000 / q / Math.sqrt(q);
                        dx *= f;
                        dy *= f;
                        D[i][0] += dx;
                        D[i][1] += dy;
                        D[j][0] -= dx;
                        D[j][1] -= dy;
                    }
                pares.forEach(([i, j, f]) => { const dx = P[j][0] - P[i][0], dy = P[j][1] - P[i][1], d = Math.hypot(dx, dy) || 1, m = (d - 205) / d * .09 * f; D[i][0] += dx * m; D[i][1] += dy * m; D[j][0] -= dx * m; D[j][1] -= dy * m; });
                if (desvia && k > voltas / 3)
                    pares.forEach(([i, j]) => {
                        const ax = P[i][0], ay = P[i][1], vx = P[j][0] - ax, vy = P[j][1] - ay, q = vx * vx + vy * vy || 1; // nenhuma linha por cima de quem não é dela
                        for (let n = 0; n < P.length; n++) {
                            if (n === i || n === j)
                                continue;
                            const t = ((P[n][0] - ax) * vx + (P[n][1] - ay) * vy) / q;
                            if (t <= 0 || t >= 1)
                                continue;
                            const ex = P[n][0] - ax - vx * t, ey = P[n][1] - ay - vy * t, d = Math.hypot(ex, ey) || 1;
                            if (d > 62)
                                continue;
                            const m = (62 - d) / d * .35;
                            D[n][0] += ex * m;
                            D[n][1] += ey * m;
                            D[i][0] -= ex * m / 2;
                            D[i][1] -= ey * m / 2;
                            D[j][0] -= ex * m / 2;
                            D[j][1] -= ey * m / 2;
                        }
                    });
                P.forEach((p, i) => { if (preso[i])
                    return; const dx = D[i][0] - p[0] * gx, dy = D[i][1] - p[1] * gy, d = Math.hypot(dx, dy) || 1, m = Math.min(d, calor) / d; p[0] += dx * m; p[1] += dy * m; });
            }
            for (let k = 0; k < 60; k++) {
                let mexeu = false; // ninguém em cima de ninguém
                for (let i = 0; i < P.length; i++)
                    for (let j = i + 1; j < P.length; j++) {
                        if (preso[i] && preso[j])
                            continue;
                        const dx = P[j][0] - P[i][0], dy = P[j][1] - P[i][1], sx = LARG - Math.abs(dx), sy = ALT - Math.abs(dy);
                        if (sx <= 0 || sy <= 0)
                            continue;
                        mexeu = true;
                        const h = sx / LARG < sy / ALT, m = (h ? sx : sy) + 1, s = (h ? dx : dy) < 0 ? -1 : 1, c = h ? 0 : 1, pi = preso[i] ? 0 : preso[j] ? 1 : .5;
                        P[i][c] -= s * m * pi;
                        P[j][c] += s * m * (1 - pi);
                    }
                if (!mexeu)
                    break;
            }
        }
        return P;
    }
    function defeitos(P, pares) {
        let s = 0;
        const lado = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
        pares.forEach(([i, j], k) => {
            const A = P[i], B = P[j], vx = B[0] - A[0], vy = B[1] - A[1], q = vx * vx + vy * vy || 1;
            s += Math.max(0, Math.sqrt(q) - 330) / 150;
            P.forEach((c, n) => { if (n === i || n === j)
                return; const u = ((c[0] - A[0]) * vx + (c[1] - A[1]) * vy) / q; if (u > 0 && u < 1 && Math.hypot(c[0] - A[0] - vx * u, c[1] - A[1] - vy * u) < 42)
                s += 4; });
            for (let m = k + 1; m < pares.length; m++) {
                const [x, y] = pares[m];
                if (x === i || x === j || y === i || y === j)
                    continue;
                if (lado(A, B, P[x]) * lado(A, B, P[y]) < 0 && lado(P[x], P[y], A) * lado(P[x], P[y], B) < 0)
                    s++;
            }
        });
        return s;
    }
    function arrumar() {
        if (modo === 'arvore')
            loc = Arvore.lugares(elos);
        const ligados = new Set();
        elos.forEach(e => { ligados.add(e.a); ligados.add(e.b); });
        const L = nos.filter(n => ligados.has(n.id)), idx = new Map(L.map((n, i) => [n.id, i])), preso = L.map(n => !!loc[n.id]); // na árvore, todos já têm lugar
        const pares = elos.map(e => [idx.get(e.a), idx.get(e.b), e.cita ? .5 : 1]).filter(p => p[0] !== undefined && p[1] !== undefined && p[0] !== p[1]);
        // teia pequena: tenta vários começos e fica com o desenho mais limpo
        let P = [], melhor = Infinity;
        const vezes = preso.every(Boolean) || L.length > 45 ? 1 : 14;
        for (let t = 0; t < vezes && melhor > 0; t++) {
            const Q = tentar(L, pares, preso, t), n = vezes > 1 ? defeitos(Q, pares) : 0;
            if (n < melhor) {
                melhor = n;
                P = Q;
            }
        }
        const novo = {};
        L.forEach((n, i) => { novo[n.id] = P[i]; });
        // as soltas ficam em fileiras embaixo
        const S = nos.filter(n => !ligados.has(n.id)), ys = L.map(n => novo[n.id][1]), xs = L.map(n => novo[n.id][0]), base = L.length ? Math.max(...ys) + ALT * 1.6 : 0, meio = L.length ? (Math.min(...xs) + Math.max(...xs)) / 2 : 0, col = Math.max(3, Math.ceil(Math.sqrt(S.length * 1.6)));
        S.forEach((n, i) => { const linha = Math.floor(i / col), nl = Math.min(col, S.length - linha * col); novo[n.id] = guardado(n.id) || [meio + ((i % col) - (nl - 1) / 2) * LARG, base + linha * ALT]; });
        loc = novo;
    }
    const guardado = (id) => { const p = F && F.pos && modo === 'teia' ? F.pos()[id] : null; return Array.isArray(p) && isFinite(p[0]) && isFinite(p[1]) ? [p[0], p[1]] : null; };
    /* ---------- O que aparece ---------- */
    const elosVistos = () => elos.filter(e => !fora.has(grupo(e)));
    function visiveis() {
        const E = elosVistos(), lig = new Set();
        E.forEach(e => { lig.add(e.a); lig.add(e.b); });
        let V = new Set(nos.filter(n => soltas || lig.has(n.id) || n.id === sel || n.id === ligando).map(n => n.id));
        if (ligando)
            V = new Set(nos.map(n => n.id)); // para ligar, todas precisam estar à mão
        else if (perto && sel && modo === 'arvore')
            V = Arvore.familiaDe(elos, sel);
        else if (perto && sel) {
            V = new Set([sel]);
            E.forEach(e => { if (e.a === sel)
                V.add(e.b); if (e.b === sel)
                V.add(e.a); });
        }
        return { V, E: E.filter(e => V.has(e.a) && V.has(e.b)) };
    }
    const nTotalSoltas = () => { const lig = new Set(); elosVistos().forEach(e => { lig.add(e.a); lig.add(e.b); }); return nos.filter(n => !lig.has(n.id)).length; };
    function linhasHtml() {
        const { V, E } = visiveis();
        if (modo === 'arvore')
            return { svg: Arvore.linhas(elos, loc, V, ligando ? null : sel), rot: '', V };
        const pares = new Map();
        E.forEach(e => { const k = e.a < e.b ? e.a + ' ' + e.b : e.b + ' ' + e.a; pares.set(k, (pares.get(k) || []).concat(e)); });
        const todos = pares.size <= 16 || (perto && !!sel);
        let linhas = '', rot = '';
        const cheio = [...V].map(i => loc[i]).filter(Boolean).map(q => [q[0] - 62, q[1] - 29, q[0] + 62, q[1] + 60]), livre = (cx, cy, w) => cheio.reduce((s, c) => s + Math.max(0, Math.min(c[2], cx + w / 2) - Math.max(c[0], cx - w / 2)) * Math.max(0, Math.min(c[3], cy + 10) - Math.max(c[1], cy - 10)), 0); // quanto o nome da ligação cobriria
        pares.forEach(L => {
            const { a, b } = L[0], A = loc[a], B = loc[b];
            if (!A || !B)
                return;
            const forte = sel === a || sel === b, reais = L.filter(e => !e.cita), dx = B[0] - A[0], dy = B[1] - A[1], d = Math.hypot(dx, dy) || 1, ux = dx / d, uy = dy / d, R = 31;
            const lado = (e) => e.a === a ? e.l : e.v, seta = reais.some(e => e.l !== e.v), so = !reais.length, seg = !so && reais.every(e => e.seg), cl = `te-l${so ? ' cita' : ''}${seg ? ' seg' : ''}${forte ? ' on' : sel && !ligando ? ' off' : ''}`;
            const fx = B[0] - ux * R, fy = B[1] - uy * R;
            linhas += `<path class="${cl}" d="M${A[0] + ux * R} ${A[1] + uy * R}L${fx} ${fy}"/>` + (seta ? `<path class="te-seta${forte ? ' on' : sel && !ligando ? ' off' : ''}" d="M${fx} ${fy}L${fx - ux * 10 - uy * 5} ${fy - uy * 10 + ux * 5}L${fx - ux * 10 + uy * 5} ${fy - uy * 10 - ux * 5}Z"/>` : '');
            if (!so && (forte || (todos && !sel))) {
                const t = reais.map(lado).join(', '), w = t.length * 7 + (seg ? 34 : 16);
                let m = .5, menor = Infinity;
                for (const k of [.5, .45, .55, .4, .6, .35, .65, .3, .7, .25, .75]) {
                    const c = livre(A[0] + dx * k, A[1] + dy * k, w);
                    if (c < menor) {
                        menor = c;
                        m = k;
                    }
                    if (!c)
                        break;
                }
                if (menor > 40 && !forte)
                    return; // sem espaço, melhor calar: tocar no nó mostra
                const cx = A[0] + dx * m, cy = A[1] + dy * m;
                cheio.push([cx - w / 2, cy - 11, cx + w / 2, cy + 11]);
                rot += `<span class="te-rot${forte ? ' on' : ''}" style="left:${cx}px;top:${cy}px">${seg ? '🔒 ' : ''}${esc(t)}</span>`;
            }
        });
        return { svg: linhas, rot, V };
    }
    function pintarMapa() {
        const m = dlg.querySelector('.te-mundo');
        if (!m)
            return;
        const foco = document.activeElement && document.activeElement.dataset ? document.activeElement.dataset.teno : null;
        const { svg, rot, V } = linhasHtml(), viz = new Set();
        if (sel)
            elosVistos().forEach(e => { if (e.a === sel)
                viz.add(e.b); if (e.b === sel)
                viz.add(e.a); });
        m.innerHTML = `<svg class="te-svg" aria-hidden="true">${svg}</svg>${rot}${nos.filter(n => V.has(n.id) && loc[n.id]).map(n => `<button type="button" class="te-no${n.id === sel ? ' on' : ''}${n.id === ligando ? ' de' : ''}${n.fraco ? ' fraco' : ''}${sel && !ligando && n.id !== sel && !viz.has(n.id) ? ' off' : ''}" data-teno="${esc(n.id)}" aria-pressed="${n.id === sel}" style="left:${loc[n.id][0]}px;top:${loc[n.id][1]}px"><i>${n.img ? `<img src="${esc(n.img)}" alt="" draggable="false">` : n.i}</i><b>${esc(n.nome)}</b></button>`).join('')}`;
        if (foco) {
            const b = [...m.querySelectorAll('[data-teno]')].find(x => x.dataset.teno === foco);
            if (b)
                b.focus({ preventScroll: true });
        }
        const v = dlg.querySelector('.te-vazio');
        if (v)
            v.hidden = V.size > 0;
    }
    function mover() { const m = dlg.querySelector('.te-mundo'); if (m)
        m.style.transform = `translate(${x0}px,${y0}px) scale(${z})`; }
    function verTudo(so = null) {
        const p = dlg.querySelector('.te-palco'), V = so || visiveis().V, L = [...V].map(i => loc[i]).filter(Boolean);
        if (!p || !L.length)
            return;
        const pn = dlg.querySelector('.te-painel'), larg = p.clientWidth, topo = estreita() ? 56 : 0, alt = p.clientHeight - topo - (pn && estreita() ? pn.offsetHeight : 0), xs = L.map(q => q[0]), ys = L.map(q => q[1]), ax = Math.min(...xs) - 75, bx = Math.max(...xs) + 75, ay = Math.min(...ys) - 45, by = Math.max(...ys) + 75;
        z = Math.max(.25, Math.min(1.25, larg / (bx - ax), alt / (by - ay)));
        x0 = larg / 2 - (ax + bx) / 2 * z;
        y0 = topo + alt / 2 - (ay + by) / 2 * z;
        mover();
    }
    function centrar(id) { const p = dlg.querySelector('.te-palco'), q = loc[id]; if (!p || !q)
        return; const pn = dlg.querySelector('.te-painel'), alt = p.clientHeight - (pn && estreita() ? pn.offsetHeight : 0); z = Math.max(z, .8); x0 = p.clientWidth / 2 - q[0] * z; y0 = alt / 2 - q[1] * z; suave(); mover(); }
    function suave() { const m = dlg.querySelector('.te-mundo'); if (!m || MENOS.matches)
        return; m.classList.add('suave'); setTimeout(() => m.classList.remove('suave'), 320); }
    function zoom(f, cx, cy) { const p = dlg.querySelector('.te-palco'); if (cx === undefined) {
        cx = p.clientWidth / 2;
        cy = p.clientHeight / 2;
    } const n = Math.max(.2, Math.min(2.5, z * f)); x0 = cx - (cx - x0) * n / z; y0 = cy - (cy - y0) * n / z; z = n; mover(); }
    function pintarBarra() {
        const b = dlg.querySelector('.te-barra');
        if (!b || !F)
            return;
        const g = modo === 'arvore' ? [] : [...new Set(elos.map(grupo))], n = nTotalSoltas(), chip = (a, t, on) => `<button type="button" class="so-chip" data-te="${a}" aria-pressed="${on}">${t}</button>`;
        b.innerHTML = (F.familia ? `<div class="seg te-modo" role="group" aria-label="Desenho"><button type="button" data-te="modo" data-v="teia" aria-selected="${modo === 'teia'}" aria-pressed="${modo === 'teia'}">🕸 Teia</button><button type="button" data-te="modo" data-v="arvore" aria-selected="${modo === 'arvore'}" aria-pressed="${modo === 'arvore'}">🌳 Família</button></div>` : '') + (F.topo ? F.topo() : '') + (g.length > 1 ? g.map(x => `<button type="button" class="so-chip" data-te="grupo" data-v="${esc(x)}" aria-pressed="${!fora.has(x)}">${esc(x)}</button>`).join('') : '') + (n ? chip('soltas', `${modo === 'arvore' ? 'Sem família' : 'Sem ligação'} (${n})`, soltas) : '');
        const d = dlg.querySelector('#teNomes');
        if (d)
            d.innerHTML = nos.map(x => `<option value="${esc(x.nome)}">`).join('');
    }
    function pintarPainel() {
        const p = dlg.querySelector('.te-painel');
        if (!p || !F)
            return;
        const n = sel && nos.find(x => x.id === sel);
        if (ligando) {
            const d = nos.find(x => x.id === ligando);
            p.hidden = false;
            p.innerHTML = `<p>Toque na entrada que você quer ligar a <b>${esc(d ? d.nome : '')}</b>.</p><button type="button" class="btn ghost sm" data-te="cancelar">Cancelar</button>`;
            return;
        }
        p.hidden = !n;
        p.innerHTML = n ? `<button type="button" class="x te-x" data-te="limpar" aria-label="Fechar os detalhes">×</button>${F.painel(n.id, modo)}<button type="button" class="btn ghost sm" data-te="perto" aria-pressed="${perto}">${modo === 'arvore' ? (perto ? 'Mostrar todas as famílias' : 'Só esta família') : perto ? 'Mostrar a teia toda' : 'Só o que está em volta'}</button>` : '';
    }
    function atualizar() {
        if (!aberta() || !F)
            return;
        const d = modo === 'arvore' ? F.familia() : F.dados();
        nos = d.nos;
        const ids = new Set(nos.map(n => n.id));
        elos = d.elos.filter(e => e.a !== e.b && ids.has(e.a) && ids.has(e.b));
        if (sel && !ids.has(sel))
            sel = null;
        if (ligando && !ids.has(ligando))
            ligando = null;
        if (!sel)
            perto = false;
        const lig = new Set();
        elos.forEach(e => { lig.add(e.a); lig.add(e.b); });
        nos.forEach(n => { const g = guardado(n.id); if (g)
            loc[n.id] = g; });
        if (modo === 'teia')
            Object.keys(loc).forEach(k => { if (!ids.has(k) || (!lig.has(k) && !guardado(k)))
                delete loc[k]; });
        const antes = JSON.stringify(loc);
        arrumar();
        pintarBarra();
        pintarMapa();
        pintarPainel();
        if (modo === 'arvore' && antes !== '{}' && antes !== JSON.stringify(loc)) {
            if (sel)
                mostrar(sel);
            else
                verTudo();
        } // a família cresceu e as fileiras mudaram de lugar
    }
    function escolher(id, centro = false) {
        if (ligando && id && id !== ligando && F && F.aoLigar) {
            const de = ligando;
            ligando = null;
            sel = de;
            F.aoLigar(de, id);
            atualizar();
            return;
        }
        if (ligando)
            return;
        const era = sel;
        sel = id;
        if (!id)
            perto = false;
        pintarMapa();
        pintarPainel();
        if (centro && id)
            centrar(id);
        else if (perto && era !== id)
            verTudo();
        else if (id)
            mostrar(id);
    }
    /* o painel abriu e pode ter coberto o nó ou os vizinhos dele: a vista se acerta para mostrar todos */
    function mostrar(id) {
        const V = new Set([id]), p = dlg.querySelector('.te-palco');
        elosVistos().forEach(e => { if (e.a === id)
            V.add(e.b); if (e.b === id)
            V.add(e.a); });
        if (estreita() || [...V].some(i => { const q = loc[i]; if (!q)
            return false; const x = x0 + q[0] * z, y = y0 + q[1] * z; return x < 60 * z || x > p.clientWidth - 60 * z || y < 30 * z || y > p.clientHeight - 50 * z; })) {
            suave();
            verTudo(V);
        }
    }
    function abrir(f, foco = null, m = 'teia') {
        F = f;
        modo = m === 'arvore' && f.familia ? m : 'teia';
        sel = foco;
        ligando = null;
        perto = false;
        soltas = false;
        fora = new Set();
        loc = {};
        z = 1;
        dlg.innerHTML = `<div class="dlg-head"><h2 tabindex="-1" autofocus></h2><input type="search" id="teBusca" list="teNomes" placeholder="Achar uma entrada" aria-label="Achar uma entrada na teia"><datalist id="teNomes"></datalist><button type="button" class="x" data-te="fechar" aria-label="Fechar">×</button></div>
      <div class="te-barra"></div><div class="te-corpo"><div class="te-palco"><div class="te-mundo"></div><p class="te-vazio hint" hidden></p>
      <div class="te-zoom"><button type="button" data-te="mais" aria-label="Aproximar">＋</button><button type="button" data-te="menos" aria-label="Afastar">−</button><button type="button" data-te="tudo">Ver tudo</button><button type="button" data-te="rearrumar">Arrumar</button></div></div><aside class="te-painel" aria-live="polite" hidden></aside></div>`;
        if (!aberta()) {
            if (dlg.showModal)
                dlg.showModal();
            else
                dlg.setAttribute('open', '');
        }
        comecar(foco);
        ouvirPalco();
    }
    function comecar(foco) {
        dlg.dataset.modo = modo;
        dlg.querySelector('.dlg-head h2').innerHTML = modo === 'arvore' ? 'Árvore<span> genealógica</span>' : 'Teia<span> de ligações</span>';
        dlg.querySelector('.te-vazio').textContent = modo === 'arvore' ? 'Nenhum personagem para mostrar ainda.' : 'Nenhuma ligação para mostrar ainda.';
        atualizar();
        if (!elosVistos().length && nos.length) {
            soltas = true;
            pintarBarra();
            pintarMapa();
        }
        verTudo();
        if (foco && loc[foco])
            centrar(foco);
    }
    const fechar = () => { if (aberta())
        dlg.close(); };
    /* ---------- Dedo e mouse: arrastar o fundo, um nó, ou aproximar com dois dedos ---------- */
    function ouvirPalco() {
        const p = dlg.querySelector('.te-palco'), T = new Map();
        let no = null, ini = null, andou = false;
        const em = ev => { const r = p.getBoundingClientRect(); return [ev.clientX - r.left, ev.clientY - r.top]; };
        p.addEventListener('pointerdown', ev => { if (ev.button || ev.target.closest('.te-zoom'))
            return; const b = ev.target.closest('[data-teno]'); T.set(ev.pointerId, em(ev)); if (T.size === 1) {
            no = b ? b.dataset.teno : null;
            ini = em(ev);
            andou = false;
        }
        else {
            no = null;
            andou = true;
        } });
        p.addEventListener('pointermove', ev => {
            const a = T.get(ev.pointerId);
            if (!a)
                return;
            const n = em(ev);
            if (!andou && ini && Math.hypot(n[0] - ini[0], n[1] - ini[1]) < 6)
                return;
            if (!andou) {
                andou = true;
                try {
                    p.setPointerCapture(ev.pointerId);
                }
                catch (e) { }
            }
            if (T.size >= 2) {
                const o = [...T].find(([k]) => k !== ev.pointerId)[1], d0 = Math.hypot(a[0] - o[0], a[1] - o[1]) || 1, d1 = Math.hypot(n[0] - o[0], n[1] - o[1]) || 1;
                x0 += (n[0] - a[0]) / 2;
                y0 += (n[1] - a[1]) / 2;
                zoom(d1 / d0, (n[0] + o[0]) / 2, (n[1] + o[1]) / 2);
            }
            else if (no && loc[no] && modo === 'teia') {
                loc[no] = [loc[no][0] + (n[0] - a[0]) / z, loc[no][1] + (n[1] - a[1]) / z];
                pintarMapa();
            }
            else {
                x0 += n[0] - a[0];
                y0 += n[1] - a[1];
                mover();
            }
            T.set(ev.pointerId, n);
        });
        const solta = ev => {
            if (!T.delete(ev.pointerId))
                return;
            if (T.size)
                return;
            if (andou && no && F && modo === 'teia') {
                if (F.pos) {
                    F.pos()[no] = [Math.round(loc[no][0]), Math.round(loc[no][1])];
                    if (F.guardar)
                        F.guardar();
                }
            }
            no = null;
            setTimeout(() => { andou = false; }, 0);
        };
        p.addEventListener('pointerup', solta);
        p.addEventListener('pointercancel', solta);
        p.addEventListener('click', ev => { if (andou || ev.target.closest('.te-zoom'))
            return; const b = ev.target.closest('[data-teno]'); if (b)
            escolher(b.dataset.teno === sel && !ligando ? null : b.dataset.teno);
        else if (sel && !ligando)
            escolher(null); });
        p.addEventListener('wheel', ev => { ev.preventDefault(); const c = em(ev); zoom(Math.exp(-ev.deltaY * .0015), c[0], c[1]); }, { passive: false });
        p.addEventListener('focusin', ev => { const b = ev.target.closest('[data-teno]'); p.scrollLeft = p.scrollTop = 0; if (!b || !b.matches(':focus-visible') || T.size)
            return; const r = b.getBoundingClientRect(), q = p.getBoundingClientRect(); if (r.left < q.left || r.right > q.right || r.top < q.top || r.bottom > q.bottom)
            centrar(b.dataset.teno); });
    }
    dlg.addEventListener('click', ev => {
        const b = ev.target.closest('[data-te]');
        if (!b || !F)
            return;
        const a = b.dataset.te;
        if (a === 'fechar')
            fechar();
        else if (a === 'mais')
            zoom(1.3);
        else if (a === 'menos')
            zoom(1 / 1.3);
        else if (a === 'tudo') {
            suave();
            verTudo();
        }
        else if (a === 'modo') {
            if (modo === b.dataset.v)
                return;
            modo = b.dataset.v;
            ligando = null;
            perto = false;
            soltas = false;
            loc = {};
            comecar(sel);
        }
        else if (a === 'grupo') {
            const v = b.dataset.v;
            if (fora.has(v))
                fora.delete(v);
            else
                fora.add(v);
            pintarBarra();
            pintarMapa();
        }
        else if (a === 'soltas') {
            soltas = !soltas;
            pintarBarra();
            pintarMapa();
            suave();
            verTudo();
        }
        else if (a === 'perto') {
            perto = !perto;
            pintarMapa();
            pintarPainel();
            suave();
            verTudo();
        }
        else if (a === 'limpar')
            escolher(null);
        else if (a === 'cancelar') {
            sel = ligando;
            ligando = null;
            pintarMapa();
            pintarPainel();
        }
        else if (a === 'ligar') {
            ligando = b.dataset.id;
            pintarMapa();
            pintarPainel();
            suave();
            verTudo();
        }
        else if (a === 'rearrumar') {
            const P = F.pos ? F.pos() : {};
            if (Object.keys(P).length && !armed(b, 'Desfazer o seu arranjo?'))
                return;
            Object.keys(P).forEach(k => delete P[k]);
            if (F.guardar)
                F.guardar();
            loc = {};
            atualizar();
            suave();
            verTudo();
        }
    });
    dlg.addEventListener('input', ev => { if (ev.target.id !== 'teBusca')
        return; const q = norm(ev.target.value).trim(); if (q.length < 2)
        return; const n = nos.find(x => norm(x.nome) === q) || (nos.filter(x => norm(x.nome).includes(q)).length === 1 && nos.find(x => norm(x.nome).includes(q))); if (n && n.id !== sel && !ligando)
        escolher(n.id, true); });
    dlg.addEventListener('keydown', ev => { if (ev.key === 'Enter' && ev.target.id === 'teBusca') {
        ev.preventDefault();
        const q = norm(ev.target.value).trim(), n = q && nos.find(x => norm(x.nome).includes(q));
        if (n)
            escolher(n.id, true);
        else if (q)
            toast('Nenhuma entrada com esse nome na teia.');
    } });
    dlg.addEventListener('cancel', ev => { if (ligando) {
        ev.preventDefault();
        sel = ligando;
        ligando = null;
        pintarMapa();
        pintarPainel();
    } });
    dlg.addEventListener('close', () => { if (aberta())
        return; F = null; nos = elos = []; dlg.innerHTML = ''; });
    addEventListener('resize', () => { if (aberta())
        mover(); });
    return { abrir, fechar, aberta, atualizar };
})();
