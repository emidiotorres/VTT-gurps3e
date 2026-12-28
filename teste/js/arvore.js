"use strict";
/* Árvore genealógica: acha o lugar de cada pessoa a partir das ligações de família e desenha as linhas.
   Só faz contas. A tela (arrastar, aproximar, painel) é a da teia (teia.ts), e quem decide o que cada um vê é a Biblioteca.
   Entram: filho, adotado (a é filho de b), casal e irmao. Cada geração é uma fileira; quem é casado, ou tem filho junto, fica lado a lado. */
const Arvore = (function () {
    const LARG = 156, ALTURA = 200, FOLGA = 26, TIPOS = ['filho', 'adotado', 'casal', 'irmao'];
    const ePai = (e) => e.t === 'filho' || e.t === 'adotado';
    const deFamilia = (L) => L.filter(e => TIPOS.includes(e.t));
    /* cada grupo de filhos com os mesmos pais, mais os casais sem filhos e os irmãos de pais desconhecidos */
    function unioes(L) {
        const pais = new Map(), U = new Map(), chave = p => p.slice().sort().join(' ');
        const de = (p) => { const k = chave(p); if (!U.has(k))
            U.set(k, { pais: p.slice().sort(), filhos: [], seg: false }); return U.get(k); };
        L.filter(ePai).forEach(e => { const x = pais.get(e.a) || []; if (!x.some(y => y.b === e.b))
            x.push(e); pais.set(e.a, x); });
        pais.forEach((x, id) => de(x.map(e => e.b)).filhos.push({ id, seg: x.every(e => e.seg), ado: x.every(e => e.t === 'adotado') }));
        L.filter(e => e.t === 'casal').forEach(e => { const u = de([e.a, e.b]); if (!u.filhos.length)
            u.seg = !!e.seg; });
        const irm = L.filter(e => e.t === 'irmao' && !(pais.has(e.a) && pais.has(e.b))), grupo = new Map();
        irm.forEach(e => { const s = new Set([e.a, e.b, ...(grupo.get(e.a) || []), ...(grupo.get(e.b) || [])]); s.forEach(i => grupo.set(i, s)); });
        new Set(grupo.values()).forEach(s => { const L2 = [...s]; U.set('irmaos ' + chave(L2), { pais: [], filhos: L2.map(id => ({ id, seg: irm.filter(e => e.a === id || e.b === id).every(e => e.seg), ado: false })), seg: false }); });
        return [...U.values()];
    }
    function familias(L) {
        const viz = new Map(), vistos = new Set(), out = [];
        L.forEach(e => { viz.set(e.a, (viz.get(e.a) || []).concat(e.b)); viz.set(e.b, (viz.get(e.b) || []).concat(e.a)); });
        viz.forEach((_, i) => { if (vistos.has(i))
            return; const f = [i]; vistos.add(i); for (let k = 0; k < f.length; k++)
            viz.get(f[k]).forEach(v => { if (!vistos.has(v)) {
                vistos.add(v);
                f.push(v);
            } }); out.push(f); });
        return out.sort((a, b) => b.length - a.length);
    }
    function geracoes(F, L) {
        const g = new Map([[F[0], 0]]), fila = [F[0]];
        while (fila.length) {
            const x = fila.shift(), n = g.get(x), por = (id, v) => { if (!g.has(id)) {
                g.set(id, v);
                fila.push(id);
            } };
            // casal e irmãos primeiro: a fileira deles é certa
            L.forEach(e => { if (!ePai(e)) {
                if (e.a === x)
                    por(e.b, n);
                if (e.b === x)
                    por(e.a, n);
            } });
            L.forEach(e => { if (ePai(e)) {
                if (e.a === x)
                    por(e.b, n - 1);
                if (e.b === x)
                    por(e.a, n + 1);
            } });
        }
        // tio que é da idade do sobrinho, por exemplo: filho nunca fica acima dos pais (com limite, porque a ligação pode estar em círculo)
        for (let k = 0; k < F.length; k++) {
            let mudou = false;
            L.forEach(e => { if (ePai(e) && g.get(e.a) <= g.get(e.b)) {
                g.set(e.a, g.get(e.b) + 1);
                mudou = true;
            }
            else if (e.t === 'casal' && g.get(e.a) !== g.get(e.b)) {
                const m = Math.max(g.get(e.a), g.get(e.b));
                g.set(e.a, m);
                g.set(e.b, m);
                mudou = true;
            } });
            if (!mudou)
                break;
        }
        const min = Math.min(...g.values());
        g.forEach((v, i) => g.set(i, v - min));
        return g;
    }
    function umaFamilia(F, L, U) {
        const g = geracoes(F, L), junto = new Map(), liga = (a, b) => { if (a === b || g.get(a) !== g.get(b))
            return; (junto.get(a) || junto.set(a, new Set()).get(a)).add(b); (junto.get(b) || junto.set(b, new Set()).get(b)).add(a); };
        U.forEach(u => u.pais.forEach((a, i) => u.pais.slice(i + 1).forEach(b => liga(a, b))));
        // blocos: quem tem de ficar lado a lado, em fila, começando por uma ponta
        const dono = new Map(), B = [];
        [...F].sort((a, b) => (junto.get(a) || { size: 0 }).size - (junto.get(b) || { size: 0 }).size).forEach(i => { if (dono.has(i))
            return; const f = [], anda = x => { if (dono.has(x))
            return; dono.set(x, B.length); f.push(x); (junto.get(x) || []).forEach(anda); }; anda(i); B.push(f); });
        const filas = [];
        B.forEach((f, i) => { const n = g.get(f[0]); (filas[n] = filas[n] || []).push(i); });
        const larg = B.map(f => f.length * LARG), minhas = U.filter(u => u.filhos.some(f => dono.has(f.id)) || u.pais.some(p => dono.has(p)));
        let melhor = null, nota = Infinity;
        for (let t = 0; t < 8; t++) {
            const c = [], ord = B.map(f => f.slice());
            filas.forEach(f => f.forEach((b, k) => { c[b] = ((k * (1 + t * 2) + t) % f.length) * LARG * 2 + k * .01; }));
            const x = id => { const b = dono.get(id); return c[b] + (ord[b].indexOf(id) - (ord[b].length - 1) / 2) * LARG; }, media = A => A.reduce((s, v) => s + v, 0) / A.length;
            const passo = (cima, baixo) => filas.forEach(f => {
                const quer = f.map(b => {
                    const A = [];
                    minhas.forEach(u => {
                        const mp = u.pais.length ? media(u.pais.map(x)) : null, mf = u.filhos.length ? media(u.filhos.map(y => x(y.id))) : null;
                        if (cima)
                            u.filhos.forEach(y => { if (dono.get(y.id) !== b)
                                return; if (mp !== null)
                                A.push(mp + (x(y.id) - mf) * .9 - (x(y.id) - c[b]));
                            else if (mf !== null)
                                A.push(mf - (x(y.id) - c[b])); });
                        if (baixo && mf !== null && u.pais.some(p => dono.get(p) === b))
                            A.push(mf - (mp - c[b]));
                    });
                    return A.length ? media(A) : c[b];
                });
                const q = f.map((b, i) => ({ b, v: quer[i] })).sort((m, n) => m.v - n.v || m.b - n.b);
                let ult = -Infinity;
                const P = q.map(o => { const v = Math.max(o.v, ult + larg[o.b] / 2); ult = v + larg[o.b] / 2 + FOLGA; return v; });
                const desvio = media(P.map((v, i) => v - q[i].v));
                q.forEach((o, i) => { c[o.b] = P[i] - desvio; });
            });
            for (let k = 0; k < 70; k++) {
                passo(k % 3 !== 1, k % 3 !== 0);
                if (k % 6 === 5 && k < 50)
                    B.forEach((_, b) => { if (ord[b].length < 2)
                        return; let s = 0; ord[b].forEach((id, i) => minhas.forEach(u => { if (!u.filhos.some(y => y.id === id))
                        return; const O = u.pais.length ? u.pais : u.filhos.map(y => y.id).filter(y => y !== id); if (O.length)
                        s += (i - (ord[b].length - 1) / 2) * (media(O.map(x)) - c[b]); })); if (s < 0)
                        ord[b].reverse(); });
            }
            let n = 0;
            const T = minhas.filter(u => u.filhos.length).map(u => { const xs = u.filhos.map(y => x(y.id)).concat(u.pais.length ? media(u.pais.map(x)) : []); return { g: g.get(u.filhos[0].id), a: Math.min(...xs), b: Math.max(...xs) }; });
            T.forEach((p, i) => { n += (p.b - p.a) / 400; T.slice(i + 1).forEach(q => { if (p.g === q.g)
                n += Math.max(0, Math.min(p.b, q.b) - Math.max(p.a, q.a)) / 40; }); });
            if (n < nota) {
                nota = n;
                melhor = new Map(F.map(id => [id, x(id)]));
            }
        }
        return { x: melhor, g };
    }
    function lugares(L0) {
        const L = deFamilia(L0), U = unioes(L), loc = {};
        let borda = 0;
        familias(L).forEach(F => {
            const s = new Set(F), r = umaFamilia(F, L.filter(e => s.has(e.a)), U.filter(u => u.pais.concat(u.filhos.map(f => f.id)).some(i => s.has(i)))), min = Math.min(...r.x.values());
            let max = 0;
            F.forEach(i => { const x = r.x.get(i) - min; max = Math.max(max, x); loc[i] = [borda + x, r.g.get(i) * ALTURA]; });
            borda += max + LARG * 1.6;
        });
        return loc;
    }
    /* só os que estão à vista; as linhas de quem foi escolhido ficam acesas */
    function linhas(L0, loc, V, sel) {
        let h = '';
        const R = 29, nivel = new Map();
        unioes(deFamilia(L0).filter(e => V.has(e.a) && V.has(e.b))).forEach(u => {
            const P = u.pais.map(i => loc[i]).filter(Boolean), C = u.filhos.filter(f => loc[f.id]), perto = sel && (u.pais.includes(sel) || u.filhos.some(f => f.id === sel)), cl = (seg, ado = false) => `te-l${seg ? ' seg' : ''}${ado ? ' ado' : ''}${perto ? ' on' : sel ? ' off' : ''}`;
            if (!P.length && C.length < 2)
                return;
            const par = P.length === 2 && P[0][1] === P[1][1], lado = par && Math.abs(P[0][0] - P[1][0]) < LARG * 1.1, todos = C.length > 0 && C.every(f => f.seg);
            if (par) {
                const [A, B] = P[0][0] < P[1][0] ? P : [P[1], P[0]];
                h += `<path class="${cl(C.length ? todos : u.seg)}" d="${lado ? `M${A[0] + R} ${A[1]}L${B[0] - R} ${B[1]}` : `M${A[0]} ${A[1] - R}v-14H${B[0]}v14`}"/>`;
            }
            if (!C.length)
                return;
            const topo = Math.min(...C.map(f => loc[f.id][1])) - R, ord = nivel.get(topo) || 0;
            nivel.set(topo, ord + 1);
            const barra = topo - 22 - (ord % 4) * 9, xs = C.map(f => loc[f.id][0]), saida = P.length ? (lado ? [[(P[0][0] + P[1][0]) / 2, P[0][1]]] : P.map(p => [p[0], p[1] + 62])) : [];
            saida.forEach(s => { h += `<path class="${cl(todos)}" d="M${s[0]} ${s[1]}V${barra}"/>`; xs.push(s[0]); });
            const a = Math.min(...xs), b = Math.max(...xs);
            if (b - a > .5)
                h += `<path class="${cl(todos)}" d="M${a} ${barra}H${b}"/>`;
            C.forEach(f => { h += `<path class="${cl(f.seg, f.ado)}" d="M${loc[f.id][0]} ${barra}V${loc[f.id][1] - R}"/>`; });
        });
        return h;
    }
    const familiaDe = (L0, id) => new Set(familias(deFamilia(L0)).find(f => f.includes(id)) || [id]);
    return { lugares, linhas, familiaDe, deFamilia };
})();
