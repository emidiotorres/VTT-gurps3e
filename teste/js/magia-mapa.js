"use strict";
/* Mágicas direcionadas no Tabuleiro.
   Clicar numa mágica (guia Personagem do Jogador, ou o token de um mago na mesa do Mestre) entra na mira: a pessoa escolhe no mapa
   o alvo, o centro da área ou a direção, conforme a classe da mágica, e rola. O efeito fica desenhado no mapa, junto com as áreas (efeitos-mapa.ts).
   Regras: GURPS Magia, págs. 7–13 e 94, e a descrição de cada mágica (Magia e Grimório).
   Quem manda no campo (o Mestre, ou o Jogador no treino) aplica dano, cura e resistência na lista "Mágicas no mapa".
   Na mesa ao vivo o jogador só manda o pedido: o navegador do Mestre confere e desenha para todos. */
const MagiaMapa = (function () {
    /* Projéteis: Prec, ½D, Máx, dados e bônus por ponto de energia (cada = pontos por dado), tipo de dano e a especialização da perícia */
    const PROJ = {
        'adaga de gelo': { prec: 3, meio: 30, max: 60, m: -1, tipo: 'perf', esp: /adaga/ },
        'bola de fogo': { prec: 1, meio: 25, max: 50, m: 0, tipo: 'queim.', esp: /bola|fogo/ },
        'bola de fogo explosiva': { prec: 1, meio: 25, max: 50, m: 0, cada: 2, tipo: 'queim.', esp: /bola|fogo/, explode: 'fogo' },
        'bola de acido': { prec: 1, meio: 25, max: 50, m: 0, tipo: 'queim.', esp: /bola|acido/ },
        'concussao': { prec: 1, meio: 20, max: 60, m: 0, cada: 2, tipo: 'cont', esp: /bola|concuss/, explode: 'ar' },
        'esfera de gelo': { prec: 2, meio: 40, max: 80, m: 0, tipo: 'cont', esp: /pedra|esfera/ },
        'projetil de pedra': { prec: 2, meio: 40, max: 80, m: 1, tipo: 'cont', esp: /pedra|esfera/ },
        'raio solar': { prec: 2, meio: 75, max: 150, m: -1, tipo: 'perf', esp: /raio|solar/ },
        'relampago': { prec: 3, meio: 50, max: 100, m: -1, tipo: 'elétr.', esp: /relampago/, nota: 'Armadura de metal não protege: RD 0 (Magia, pág. 32).' },
        'faca alada': { prec: 1, meio: 20, max: 40, fixo: '1D+1', tipo: 'perf', esp: /faca/ },
        'poltergeist': { prec: 1, meio: 20, max: 60, poltergeist: true, tipo: 'cont', esp: /poltergeist/, dx: -4 },
        'projetil de maldicao': { prec: 2, meio: 30, max: 80, sem: true, esp: /maldicao/ }
    };
    /* Jatos, sopros e olhar: alcance em hexes e dados por ponto de energia. sem = não tira PV */
    const S = 'Sopro Mágico', J = 'Jato Mágico';
    const JATO = {
        'jato de chamas': { m: 0, tipo: 'queim.' }, 'jato de acido': { m: -1, tipo: 'queim.' }, 'jato de vapor': { m: -1, tipo: 'queim.' },
        'jato de ar': { d: 2, alc: 2, m: 0, tipo: 'projeção' }, 'jato de agua': { m: 0, tipo: 'projeção' }, 'jato de neve': { m: 0, tipo: 'projeção' }, 'jato de lama': { m: 0, tipo: 'projeção' },
        'jato de areia': { sem: true }, 'jato de som': { sem: true }, 'jato de radiacao': { sem: true }, 'jato de luz': { sem: true, fixo: 10 },
        'sopro de fogo': { m: 1, tipo: 'queim.', per: S }, 'sopro de vapor': { m: 0, tipo: 'queim.', per: S }, 'sopro de acido': { m: 0, tipo: 'queim.', per: S }, 'sopro congelante': { m: 1, tipo: 'frio', per: S },
        'sopro de radiacao': { sem: true, per: S }, 'olhar de relampago': { m: 0, alc: 2, tipo: 'elétr.', per: S }
    };
    /* Áreas que ferem a cada turno (Grimório, págs. 22, 30, 36 e 37); min = custo mínimo */
    const TURNO = { 'chuva de pedras': { e: '1D-1', tipo: 'cont', min: 2 }, 'chuva de fogo': { e: '1D-1', tipo: 'queim.', min: 2 }, 'chuva de adagas de gelo': { e: '1D-2', tipo: 'perf' }, 'chuva de acido': { e: '1D-1', tipo: 'queim.' } };
    const CURA = { 'cura superficial': 1, 'cura profunda': 2 };
    const SOME = 8000; // o rastro de uma mágica instantânea some depois disto
    const EF = () => Efeitos, MV = () => typeof MesaViva !== 'undefined' && MesaViva ? MesaViva : null;
    const vivo = () => !!MV() && MV().como === 'jogador';
    const chaveDe = sp => norm(sp.n).trim();
    const menos = n => String(n).replace('-', '−');
    const parado = () => !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
    function modoDe(sp) {
        if (!sp)
            return 'si';
        const c = norm(sp.c), k = chaveDe(sp);
        if (JATO[k])
            return 'jato';
        if (/projetil/.test(c) && k !== 'arremessar magica')
            return 'projetil';
        if (/area/.test(c))
            return 'area';
        if (/^com/.test(c))
            return 'alvo';
        return 'si'; // Informação, Bloqueio, Encantamento e Especial: sem alvo no mapa
    }
    const NOME_MODO = { alvo: 'alvo', area: 'área', projetil: 'projétil', jato: 'direção', si: '' };
    /* "1 a 3" = escolhe a energia; "1/10" = fração por hex de raio; "2/1" = 2 para fazer, 1 para manter */
    function custoDe(sp) {
        const cru = String(sp && sp.cost || ''), t = cru.replace(/#/g, '').trim();
        let m;
        if ((m = /^(\d+)\s*a\s*(\d+)/.exec(t)))
            return { min: +m[1], max: +m[2] };
        if ((m = /^1\/(\d+)(.*)$/.exec(t)) && (+m[1] >= 3 || /^\s*\//.test(m[2])))
            return { min: 1 / +m[1], max: 1 / +m[1] };
        if ((m = /^(\d+)/.exec(t)))
            return { min: +m[1], max: /#|por|hex|ou/.test(cru) ? 99 : +m[1] };
        return { min: 1, max: 99 };
    }
    /* resistência: atributos possíveis e modificador; a = [] quando o livro pede outra coisa */
    function resisteDe(sp) {
        const c = String(sp.c);
        if (!/R-/.test(c))
            return null;
        const m = /R-(ST|DX|IQ|HT)(?:ou(ST|DX|IQ|HT))?([+-]\d)?#?$/.exec(c);
        return m ? { a: [m[1], m[2]].filter(Boolean), mod: +(m[3] || 0) } : { a: [], mod: 0 };
    }
    const instantanea = sp => /^(inst|perm|1 seg)/i.test(String(sp.d).trim());
    function corDe(sp) {
        const t = norm(sp.n + ' ' + sp.tags.join(' '));
        return /fogo|chama/.test(t) ? 'fogo' : /acido|veneno|planta|animais|terra/.test(t) ? 'veneno' : /relamp|eletric|luz|cura|protecao/.test(t) && !/trevas\b.*escurid/.test(t) && !/^(trevas|escurid)/.test(t) ? 'luz' : /agua|gelo|\bar\b|som/.test(t) ? 'gelo' : 'trevas';
    }
    /* ---------- O campo onde a mira trabalha: a mesa ao vivo do jogador, ou o tabuleiro de quem manda ---------- */
    let quadroVisto = null;
    function quadro() {
        if (quadroVisto)
            return quadroVisto;
        if (vivo()) {
            const s = MV().snap;
            if (!s)
                return null;
            return quadroVisto = { vivo: true, G: { cols: s.mapa.cols, rows: s.mapa.rows, size: s.mapa.size }, toks: s.tokens.map(t => ({ key: t.key, nome: t.nome, c: t.c, r: t.r, hx: t.hx || 1 })) };
        }
        const G = TT.st(), L = TT.list();
        return quadroVisto = { vivo: false, G, toks: L.filter(x => G.tokens[x.key]).map(x => ({ key: x.key, nome: x.name, c: G.tokens[x.key].c, r: G.tokens[x.key].r, hx: TT.hexOf(x, G) })) };
    }
    const zoomDe = Q => Q.vivo ? MV().zoom : Q.G.zoom;
    const naCelula = (cells, t) => { const s = new Set(cells.map(h => h.c + ',' + h.r)); return TT.foot(t, t.hx).some(h => s.has(h.c + ',' + h.r)); };
    /* ---------- A mira ---------- */
    let mira = null;
    const NOP = (sid, v) => v.out.spells.find(x => x.id === sid);
    function operador(key) {
        if (key === 'me') {
            const sh = playerSheet();
            if (!sh)
                return null;
            let k = 'p:me';
            if (vivo()) {
                const m = MV().snap && MV().snap.tokens.find(t => t.dono && t.dono === Cloud.user.id);
                if (!m) {
                    toast('O seu personagem não está no tabuleiro agora.');
                    return null;
                }
                k = m.key;
            }
            return { key: k, scope: 'p', id: 'me', sheet: sh, nome: sheetName(sh), track: () => playerTrack() };
        }
        const id = key.slice(2), c = campo().chars.find(x => x.id === id);
        return c ? { key, scope: 'm', id, sheet: c.sheet, nome: sheetName(c.sheet), track: () => c.track } : null;
    }
    function iniciar(key, sid) {
        const op = operador(key);
        if (!op)
            return;
        const v = sheetView(op.sheet), s = NOP(sid, v);
        if (!s)
            return;
        if (!s.sp) {
            toast('Esta mágica não está no banco do site.');
            return;
        }
        const nh = s.cast ?? s.nh, cu = custoDe(s.sp);
        mira = { op, s, sp: s.sp, k: chaveDe(s.sp), modo: modoDe(s.sp), nh, red: nh >= 15 ? Math.floor((nh - 10) / 5) : 0, cu, energia: cu.min, raio: 1, pv: false, apontou: false,
            alvo: null, fase: 'mirar', msg: '', dx: v.out.final.DX, pericias: v.out.skills };
        if (TURNO[mira.k] && TURNO[mira.k].min)
            mira.minimo = TURNO[mira.k].min;
        if (!vivo())
            TT.st().tool = 'mover';
        else
            EF().soltarFerramenta();
        mesaState().mode = 'mapa';
        redesenhar();
    }
    function fechar() { mira = null; redesenhar(); }
    function redesenhar() { quadroVisto = null; if (vivo()) {
        saveSession();
        MV().redesenhar();
    }
    else
        ttRender(); }
    /* fim do jato: na direção do clique, até o alcance dele */
    const alcance = m => { const Z = JATO[m.k]; return Z.fixo || Math.max(1, Math.round(m.energia * (Z.alc || 1))); };
    function pontaDoJato(m, o, h, G) {
        const d = TT.dist(o, h);
        if (!d)
            return null;
        const A = TT.toAxial(o.c, o.r), B = TT.toAxial(h.c, h.r), t = alcance(m) / d;
        return EF().hexDe(A.q + (B.q - A.q) * t, A.r + (B.r - A.r) * t);
    }
    /* tudo o que depende do ponto escolhido: distância, redutor, energia, custo e quem é atingido */
    function conta(m, al) {
        const Q = quadro(), o = Q && Q.toks.find(t => t.key === m.op.key);
        if (!Q)
            return null;
        const out = { o, dist: 0, pen: 0, energia: Math.max(1, Math.ceil(m.energia)), toks: [], cells: [], alvo: null };
        if (m.modo !== 'si') {
            if (!o || !al)
                return null;
            const t = al.key && Q.toks.find(x => x.key === al.key);
            if (m.modo === 'area') {
                out.cells = EF().circulo(al, m.raio - 1, Q.G);
                out.toks = Q.toks.filter(x => naCelula(out.cells, x));
                const pes = TT.foot(o, o.hx);
                out.dist = Math.min(...out.cells.map(h => Math.min(...pes.map(p => TT.dist(p, h)))));
                out.energia = Math.max(m.minimo || 1, Math.ceil(m.energia * m.raio - 1e-9));
            }
            else if (m.modo === 'jato') {
                const fim = pontaDoJato(m, o, al, Q.G);
                if (!fim)
                    return null;
                const pes = new Set(TT.foot(o, o.hx).map(h => h.c + ',' + h.r));
                out.fim = fim;
                out.cells = EF().linha(o, fim, Q.G).filter(h => !pes.has(h.c + ',' + h.r));
                // o jato pega um alvo só: o que foi clicado ou, se não, o primeiro no caminho
                const pega = Q.toks.filter(x => x.key !== o.key && naCelula(out.cells, x)).sort((a, b) => TT.gap(o, o.hx, a, a.hx) - TT.gap(o, o.hx, b, b.hx));
                out.alvo = (t && pega.find(x => x.key === t.key)) || pega[0] || null;
                out.toks = out.alvo ? [out.alvo] : [];
                out.dist = out.alvo ? TT.gap(o, o.hx, out.alvo, out.alvo.hx) : 0;
            }
            else {
                out.alvo = t || null;
                out.toks = t ? [t] : [];
                out.cells = t ? TT.foot(t, t.hx) : [{ c: al.c, r: al.r }];
                out.dist = t ? TT.gap(o, o.hx, t, t.hx) : TT.gap(o, o.hx, al, 1);
                if (m.modo === 'alvo' && t)
                    out.energia *= t.hx; // alvo de vários hexes: multiplica o custo (Magia, pág. 10)
            }
            if (m.modo === 'alvo' || m.modo === 'area')
                out.pen = out.dist <= 1 ? 0 : out.dist; // tocando, sem redutor
            if (m.modo === 'projetil' && PROJ[m.k] && out.dist > PROJ[m.k].max)
                out.longe = PROJ[m.k].max;
        }
        out.custo = Math.max(0, out.energia - m.red);
        out.nh = m.nh - out.pen - (m.pv ? out.custo : 0); // cada PV gasto tira 1 do NH (Magia, pág. 8)
        return out;
    }
    /* NH para acertar com projétil ou jato (Magia, pág. 94) */
    function ataque(m, k) {
        const de = nome => m.pericias.filter(s => norm(s.base || '') === norm(nome) && s.nh != null);
        if (m.modo === 'jato') {
            const Z = JATO[m.k], per = Z.per || J, L = de(per).map(s => s.nh), def = m.dx - (per === S ? 2 : 4);
            return { nh: Math.max(def, ...L), txt: L.length && Math.max(...L) >= def ? per : `DX−${per === S ? 2 : 4}` };
        }
        const P = PROJ[m.k] || { prec: 0, esp: /./ }, dx = P.dx || -3, op = [{ v: m.dx + dx, txt: 'DX' + menos(dx) }];
        de('Arremesso').forEach(s => op.push({ v: s.nh, txt: s.name }));
        de('Arremesso de Mágica').forEach(s => { const esp = norm(String(s.name).replace(/^[^(]*\(?/, '')); op.push(!esp || P.esp.test(esp) ? { v: s.nh, txt: 'Arremesso de Mágica' } : { v: s.nh - 2, txt: s.name + ' −2' }); });
        const b = op.sort((x, y) => y.v - x.v)[0], dm = TT.rangeMod(k.dist), chao = k.alvo ? 0 : 4;
        let nh = b.v + dm + chao, txt = b.txt + (dm ? `, distância ${menos(dm)}` : '') + (chao ? ', chão +4' : '');
        if (m.apontou) {
            const p = Math.min(P.prec, b.v);
            nh += p;
            txt += `, Prec +${p}`;
        }
        else if (nh < 13) {
            nh -= 4;
            txt += ', sem apontar −4';
        } // TR 13
        return { nh, txt };
    }
    function danoDe(m) {
        const P = m.modo === 'projetil' ? PROJ[m.k] : JATO[m.k];
        if (!P || P.sem)
            return null;
        const f = (d, b) => `${d}D${b ? (b > 0 ? '+' : '') + b : ''}`;
        const e = P.fixo && m.modo === 'projetil' ? P.fixo : P.poltergeist ? (m.energia >= 2 ? '1D+1' : '1D') : f(Math.max(1, Math.floor(m.energia / (P.cada || 1))) * (P.d || 1), P.m * Math.floor(m.energia));
        return { e, tipo: P.tipo, P };
    }
    /* ---------- Rolar ---------- */
    // espera os dados pararem; o resultado vale mesmo se a pessoa fechar a mira no meio
    function depois(m, fn) { m.esperando = true; pintarBarra(); setTimeout(() => { m.esperando = false; fn(); }, parado() ? 0 : 1150); }
    const quemRola = m => m.op.scope === 'm' ? m.op.nome : undefined;
    function pagar(m, n) {
        const t = m.op.track(), k = m.pv ? 'pv' : 'pf';
        t[k] = (t[k] ?? maxFor(m.op.scope, m.op.id, k)) - n;
        t.updated = Date.now();
        saveSession();
        if (vivo() && m.op.scope === 'p')
            MV().enviarMeu();
        return `gastou ${n} ${k.toUpperCase()}`;
    }
    /* regra da casa (Daniel, 29/12/2026): passou na mágica de projétil ou de jato, acertou. A campanha pode voltar à regra do livro */
    function semArremesso(m) {
        const R = m.op.scope === 'm' ? masterProfile().rules : campaignProfile ? campaignProfile.rules : m.op.sheet.campaign;
        return (R || {}).magiaDireta ?? true;
    }
    function lancar() {
        const m = mira, k = conta(m, m.alvo);
        if (!k || k.longe)
            return;
        const r = DiceTray.test('Mágica: ' + m.s.name, k.nh, quemRola(m));
        depois(m, () => {
            const bom = r.cls === 'ok' || r.cls === 'crit-ok', info = /^info/i.test(m.sp.c); // Informação paga sempre o custo inteiro (Magia, pág. 12)
            const gasto = pagar(m, r.cls === 'crit-ok' && !info ? 0 : r.cls === 'fail' && !info ? (k.custo > 0 ? 1 : 0) : k.custo);
            if (!bom) {
                m.fase = 'mirar';
                m.msg = `${r.txt}: ${gasto}.${r.cls === 'crit-fail' ? ' Choque de retorno: o Mestre decide.' : ''}`;
                if (mira !== m)
                    toast(m.msg);
                redesenhar();
                return;
            }
            if (m.modo === 'projetil' || m.modo === 'jato') {
                if (semArremesso(m)) {
                    acertou(m, k, `Funcionou${k.alvo ? ' e acertou' : ''}: ${gasto}.`);
                    return;
                }
                m.fase = 'atacar';
                m.msg = `A mágica funcionou: ${gasto}.`;
                redesenhar();
                return;
            }
            const R = r.cls === 'crit-ok' ? null : resisteDe(m.sp), T = TURNO[m.k], cura = CURA[m.k];
            if (mira === m)
                mira = null;
            toast(`${m.s.name} funcionou: ${gasto}.`);
            if (m.modo === 'si') {
                redesenhar();
                return;
            }
            const mg = { alvos: [] };
            if (R) {
                mg.res = { a: R.a, mod: R.mod, m: Math.min(16, r.eff) - r.r, area: m.modo === 'area' };
                mg.alvos = k.toks.map(t => ({ k: t.key }));
            }
            else if (cura && k.alvo) {
                mg.cura = true;
                mg.alvos = [{ k: k.alvo.key, v: Math.round(m.energia * cura) }];
            }
            if (T) {
                mg.por = { e: T.e, tipo: T.tipo };
            }
            criar(m, m.modo === 'area' ? { f: 'circulo', c: m.alvo.c, r: m.alvo.r, raio: m.raio - 1 } : k.alvo ? { f: 'alvo', key: k.alvo.key, c: k.alvo.c, r: k.alvo.r } : { f: 'circulo', c: m.alvo.c, r: m.alvo.r, raio: 0 }, mg);
        });
    }
    function forma(m, k) { return m.modo === 'jato' ? { f: 'linha', c: k.cells.length ? k.cells[0].c : k.o.c, r: k.cells.length ? k.cells[0].r : k.o.r, c2: k.fim.c, r2: k.fim.r } : { f: 'traco', c: k.o.c, r: k.o.r, c2: m.alvo.c, r2: m.alvo.r }; }
    function atacar() {
        const m = mira, k = conta(m, m.alvo);
        if (!k || k.longe)
            return;
        const r = DiceTray.test('Ataque: ' + m.s.name, ataque(m, k).nh, quemRola(m));
        depois(m, () => {
            const bom = r.cls === 'ok' || r.cls === 'crit-ok';
            m.certeiro = r.cls === 'crit-ok';
            if (bom) {
                acertou(m, k, m.certeiro ? 'Acertou em cheio: o alvo não tem defesa.' : 'Acertou.');
                return;
            }
            if (mira === m)
                mira = null;
            toast(`${m.s.name} errou.`);
            criar(m, forma(m, k), { alvos: [], errou: true, def: false, efeito: false, inst: true });
        });
    }
    function acertou(m, k, msg) {
        if (danoDe(m)) {
            m.fase = 'dano';
            m.msg = msg;
            redesenhar();
            return;
        }
        if (mira === m)
            mira = null;
        toast(`${m.s.name} acertou.`);
        criar(m, forma(m, k), { alvos: k.toks.map(t => ({ k: t.key })), errou: false, def: !m.certeiro, efeito: true, inst: true });
    }
    function rolarDano() {
        const m = mira, k = conta(m, m.alvo), D = danoDe(m);
        if (!k || !D)
            return;
        const r = DiceTray.damage(D.e, 'Dano: ' + m.s.name, D.tipo, quemRola(m));
        if (!r)
            return;
        depois(m, () => {
            const meio = m.modo === 'projetil' && k.dist > D.P.meio, v = meio ? Math.floor(r.total / 2) : r.total;
            let alvos = k.toks.map(t => ({ k: t.key, v }));
            if (D.P.explode) { // quem está perto do ponto também sofre
                const perde = n => Math.max(0, r.v.slice(0, Math.max(0, r.v.length - n)).reduce((a, b) => a + b, 0)), centro = k.alvo || m.alvo, hx = k.alvo ? k.alvo.hx : 1;
                quadro().toks.forEach(t => {
                    if (k.alvo && t.key === k.alvo.key)
                        return;
                    const d = TT.gap(centro, hx, t, t.hx), w = D.P.explode === 'ar' ? (d <= 1 ? v : d <= 3 ? Math.floor(v / 4) : d <= 5 ? Math.floor(v / 16) : 0) : d <= 2 ? Math.floor(perde(Math.max(1, d)) / (meio ? 2 : 1)) : 0;
                    if (w > 0)
                        alvos.push({ k: t.key, v: w, perto: true });
                });
            }
            if (mira === m)
                mira = null;
            criar(m, forma(m, k), { alvos, tipo: D.tipo, def: !m.certeiro, inst: true });
        });
    }
    function criar(m, f, mg) {
        const a = Object.assign({ id: uid(), raio: 0, c2: 0, r2: 0, cor: corDe(m.sp), nome: m.s.name.slice(0, 40) }, f);
        a.mg = Object.assign({ de: m.op.key, quem: m.op.nome, dur: String(m.sp.d).replace(/#/g, ''), inst: instantanea(m.sp), t: Date.now() }, mg);
        if (vivo()) {
            MV().pedirArea({ op: 'add', a });
            redesenhar();
            return;
        }
        const G = TT.st();
        if (!Array.isArray(G.areas))
            G.areas = [];
        G.areas.push(a);
        redesenhar();
    }
    /* ---------- A barra da mira, por cima do mapa ---------- */
    const passo = (q, rot, v, menosOk, maisOk) => `<span class="mg-passo">${rot} <span class="stepper sm"><button type="button" data-mg="${q}" data-v="-1" aria-label="Menos ${rot}" ${menosOk ? '' : 'disabled'}>−</button><output>${v}</output><button type="button" data-mg="${q}" data-v="1" aria-label="Mais ${rot}" ${maisOk ? '' : 'disabled'}>+</button></span></span>`;
    const PEDIDO = { alvo: 'Clique no alvo', area: 'Clique no centro da área', projetil: 'Clique no alvo', jato: 'Clique na direção do jato', si: '' };
    function barraHtml() {
        const m = mira;
        if (!m)
            return '';
        const k = conta(m, m.alvo), t = m.op.track(), q = m.pv ? 'pv' : 'pf', tem = t[q] ?? maxFor(m.op.scope, m.op.id, q), trava = m.fase !== 'mirar' || m.esperando;
        const cab = `<b class="mg-nome">${esc(m.s.name)}</b>`;
        let meio = '', acao = '';
        if (m.fase === 'mirar') {
            if (m.cu.max > m.cu.min)
                meio += passo('energia', m.modo === 'area' ? 'Energia por hex' : 'Energia', m.energia, m.energia > m.cu.min && !trava, m.energia < m.cu.max && !trava);
            if (m.modo === 'area')
                meio += passo('raio', 'Raio', m.raio, m.raio > 1 && !trava, m.raio < 20 && !trava);
            const onde = m.modo === 'si' ? 'Sem alvo no mapa' : !m.alvo || !k ? PEDIDO[m.modo] : m.modo === 'area' ? (k.toks.length ? 'Pega ' + k.toks.map(x => x.nome).join(', ') : 'Ninguém na área')
                : m.modo === 'jato' ? (k.alvo ? 'Alcança ' + k.alvo.nome : `Ninguém no caminho (${alcance(m)} hex)`) : `${k.alvo ? k.alvo.nome : 'Hex vazio'} a ${k.dist} hex`;
            meio += `<span class="mg-onde ${m.modo !== 'si' && !m.alvo ? 'pede' : ''}">${esc(onde)}</span>`;
            if (k)
                meio += `<span class="mg-conta" title="${esc(`NH ${m.nh}${k.pen ? `, −${k.pen} pela distância` : ''}${m.pv && k.custo ? `, −${k.custo} pelos PV gastos` : ''}. Energia ${k.energia}${m.red ? `, −${m.red} pelo NH alto` : ''}.`)}">${k.pen ? `distância −${k.pen} · ` : ''}custa <b>${k.custo}</b> de ${tem} ${q.toUpperCase()}</span>`;
            if (k && (m.pv || k.custo > tem))
                meio += `<label class="ef-ck"><input type="checkbox" data-mgck="pv" ${m.pv ? 'checked' : ''} ${trava ? 'disabled' : ''}> Pagar com PV</label>`;
            acao = `<button type="button" class="btn primary sm" data-mg="lancar" ${!k || k.longe || trava ? 'disabled' : ''}>✦ Lançar${k ? ` (NH ${k.nh})` : ''}</button>`;
            if (k && k.longe)
                meio += `<span class="mg-aviso">Longe demais: o máximo é ${k.longe} hex.</span>`;
        }
        else if (k) {
            const nomes = k.alvo ? k.alvo.nome : 'o ponto escolhido', A = ataque(m, k), D = danoDe(m);
            if (m.fase === 'atacar') {
                if (m.modo === 'projetil')
                    meio += `<label class="ef-ck" title="Usou um turno para apontar: soma a Precisão e tira o redutor de tiro rápido"><input type="checkbox" data-mgck="apontou" ${m.apontou ? 'checked' : ''} ${m.esperando ? 'disabled' : ''}> Apontei</label>`;
                meio += `<span class="mg-conta">${esc(A.txt)}</span>`;
                acao = `<button type="button" class="btn primary sm" data-mg="atacar" ${m.esperando ? 'disabled' : ''}>Atacar ${esc(nomes)} (NH ${A.nh})</button>`;
            }
            else
                acao = `<button type="button" class="btn primary sm" data-mg="danorola" ${m.esperando ? 'disabled' : ''}>💥 Rolar dano ${esc(D.e)}</button>`;
        }
        else
            meio = '<span class="mg-aviso">O operador ou o alvo saiu do mapa.</span>';
        return `${cab}${m.msg ? `<span class="mg-msg">${esc(m.msg)}</span>` : ''}${meio}${m.esperando ? '<span class="mg-onde">Rolando…</span>' : ''}${acao}<button type="button" class="btn ghost sm" data-mg="fechar">${m.fase === 'mirar' ? 'Cancelar' : 'Desistir'}</button>`;
    }
    function pintarBarra() { const b = $('mgBarra'); if (b && mira)
        b.innerHTML = barraHtml(); }
    /* desenha a mira no mapa: o ponto escolhido, ou o que está sob o ponteiro */
    function previa(al) {
        const p = $('mgPrev'), ln = $('mgLinha'), tip = $('ttTip') || $('mvTip');
        if (!p || !ln)
            return;
        const m = mira, k = m && m.modo !== 'si' && al ? conta(m, al) : null, Q = quadro();
        if (!k) {
            p.setAttribute('d', '');
            ln.setAttribute('d', '');
            if (tip)
                tip.hidden = true;
            return;
        }
        const s = Q.G.size, a = TT.center2(k.o, k.o.hx, s), b = m.modo === 'jato' ? TT.center(k.fim.c, k.fim.r, s) : k.alvo ? TT.center2(k.alvo, k.alvo.hx, s) : TT.center(al.c, al.r, s);
        p.setAttribute('d', EF().caminho(k.cells, s));
        p.setAttribute('class', `ef-area ef-prev ef-${corDe(m.sp)}`);
        ln.setAttribute('d', m.modo === 'jato' ? '' : `M${a.x.toFixed(1)} ${a.y.toFixed(1)}L${b.x.toFixed(1)} ${b.y.toFixed(1)}`);
        ln.setAttribute('class', `mg-linha ef-${corDe(m.sp)}${k.longe ? ' longe' : ''}`);
        if (tip) {
            tip.hidden = m.fase !== 'mirar';
            tip.textContent = k.longe ? `${k.dist} hex: longe demais` : `${m.modo === 'jato' ? (k.alvo ? k.alvo.nome : 'ninguém') : k.dist + ' hex'} · NH ${k.nh}`;
            tip.style.left = b.x + 'px';
            tip.style.top = (b.y + s * .95) + 'px';
            tip.style.background = k.longe ? '#9b1c14e6' : '';
        }
    }
    /* ---------- Escolher no mapa ---------- */
    let toque = null, ultimo = '';
    const mirando = () => mira && mira.fase === 'mirar' && !mira.esperando && mira.modo !== 'si';
    const mapaDe = ev => ev.target.closest && ev.target.closest('#ttMap,#mvMap');
    function ponto(ev, map) {
        const Q = quadro();
        if (!Q)
            return null;
        const R = map.getBoundingClientRect(), z = zoomDe(Q), h = TT.clamp(TT.pick((ev.clientX - R.left) / z, (ev.clientY - R.top) / z, Q.G.size), Q.G);
        const el = ev.target.closest('.token'), key = el && (el.dataset.tk || el.dataset.mvtk);
        const t = (key && Q.toks.find(x => x.key === key)) || Q.toks.find(x => TT.foot(x, x.hx).some(p => p.c === h.c && p.r === h.r));
        if (mira.modo === 'area')
            return { c: h.c, r: h.r };
        return t ? { key: t.key, c: t.c, r: t.r } : { c: h.c, r: h.r };
    }
    document.addEventListener('pointerdown', ev => {
        if (!mirando() || ev.button > 0)
            return;
        const map = mapaDe(ev);
        if (!map)
            return;
        toque = { x: ev.clientX, y: ev.clientY, map };
        // sobre um token, a mira não pode virar arrasto; no fundo, arrastar continua rolando o mapa
        if (ev.target.closest('.token')) {
            ev.preventDefault();
            ev.stopPropagation();
        }
    }, true);
    document.addEventListener('pointermove', ev => {
        if (!mirando() || toque)
            return;
        const map = mapaDe(ev);
        if (!map) {
            if (ultimo) {
                ultimo = '';
                previa(mira.alvo);
            }
            return;
        }
        const p = ponto(ev, map), id = p ? (p.key || '') + p.c + ',' + p.r : '';
        if (id === ultimo)
            return;
        ultimo = id;
        previa(p);
    });
    document.addEventListener('pointerup', ev => {
        const q = toque;
        toque = null;
        if (!q || !mirando() || Math.abs(ev.clientX - q.x) + Math.abs(ev.clientY - q.y) > 6 || !mapaDe(ev))
            return;
        const p = ponto(ev, q.map);
        if (!p)
            return;
        if (mira.modo === 'jato' && p.key === mira.op.key) {
            toast('Escolha para onde o jato vai.');
            return;
        }
        mira.alvo = p;
        mira.msg = '';
        pintarBarra();
        previa(p);
    }, true);
    document.addEventListener('pointercancel', () => { toque = null; }, true);
    document.addEventListener('keydown', ev => { if (ev.key === 'Escape' && mira && !mira.esperando && !document.querySelector('dialog[open]')) {
        ev.stopImmediatePropagation();
        fechar();
    } }, true); // o Esc cancela só a mira, sem fechar a guia da barra lateral
    /* ---------- Mágicas no mapa: aplicar dano, cura e resistência ---------- */
    const espera = mg => (mg.alvos || []).some(x => !x.r);
    const FATOR = t => /corte/.test(t) ? 1.5 : /perf/.test(t) ? 2 : 1; // depois da RD, como nas armas (Módulo Básico, Dano)
    function ferida(a, x, al) {
        const rd = /relampago/.test(norm(a.nome)) && x.kind === 'pc' ? 0 : x.rd('tronco') || 0, passa = Math.max(0, al.v - rd);
        return { rd, v: passa ? Math.max(1, Math.floor(passa * FATOR(a.mg.tipo || ''))) : 0 };
    }
    function atributo(x, R) {
        if (!R.a.length)
            return null;
        if (x.npc)
            return { v: Math.max(...R.a.map(k => +x.npc[k] || 10)) + R.mod, n: R.a.join('/') };
        const sh = x.scope === 'p' ? playerSheet() : (campo().chars.find(c => c.id === x.id) || {}).sheet;
        if (!sh)
            return null;
        const v = sheetView(sh), o = v.out, ab = ((v.st.advantages || []).find(t => t.k === 'abascanto') || {}).lv || 0;
        return { v: Math.max(...R.a.map(k => o.final[k])) + R.mod + (o.vontade - o.final.IQ) + ab * (R.area ? 2 : 1), n: R.a.join('/') };
    }
    function linhaAlvo(a, al, L) {
        const x = L.find(y => y.key === al.k), mg = a.mg;
        if (!x)
            return '';
        const nome = `<span>${esc(x.name)}${al.perto ? ' <small>perto</small>' : ''}</span>`, bt = (q, txt, tit, cls = '') => `<button type="button" class="btn sm ${cls}" data-mg="${q}" data-id="${esc(a.id)}" data-k="${esc(al.k)}" title="${esc(tit)}">${txt}</button>`;
        if (al.r)
            return `<li>${nome}<em>${esc(al.r)}</em></li>`;
        if (mg.res) {
            const at = atributo(x, mg.res);
            return `<li>${nome}${at ? bt('resistir', `Resistir (${at.n} ${at.v})`, `Precisa de margem ${mg.res.m} ou mais`, 'primary') : bt('manual', 'Resistiu', 'O livro pede outro teste', 'ghost') + bt('afetou', 'Afetado', '')}</li>`;
        }
        if (mg.cura)
            return `<li>${nome}${bt('curar', `+${al.v} PV`, 'Cura, até o máximo', 'primary')}</li>`;
        const defs = mg.def && !al.perto ? [['Esquiva', x.defs.esquiva], ['Bloqueio', x.defs.bloqueio]].filter(d => d[1] != null).map(([n, v]) => `<button type="button" class="btn ghost sm"${rT(n, v, x.name)}>${n} ${v}</button>`).join('') : '';
        const nao = bt('defendeu', mg.def && !al.perto ? 'Defendeu' : 'Ignorar', 'Não sofre o efeito', 'ghost');
        if (al.v == null)
            return `<li>${nome}${defs}${nao}${bt('afetou', 'Atingido', 'O efeito está na descrição da mágica')}</li>`;
        if (mg.tipo === 'projeção')
            return `<li>${nome}${defs}${nao}${bt('afetou', `Projeção ${al.v}`, 'Empurra 1 hex a cada 8 pontos; não tira PV')}</li>`;
        const f = ferida(a, x, al);
        return `<li>${nome}${defs}${nao}${bt('ferir', `−${f.v} PV`, `Dano ${al.v}, RD ${f.rd}${FATOR(mg.tipo || '') !== 1 ? `, ×${String(FATOR(mg.tipo)).replace('.', ',')} (${mg.tipo})` : ''}`, 'primary')}</li>`;
    }
    let listaAberta = true;
    function listaHtml() {
        const V = vivo(), snap = V ? MV().snap : null, areas = (V ? (snap && snap.areas) || [] : TT.st().areas || []).filter(a => a.mg).reverse();
        if (!areas.length)
            return ''; // a mais nova em cima
        const L = V ? [] : TT.list(), eu = V && Cloud.user ? Cloud.user.id : null;
        // enquanto a pessoa mira, a lista fica fechada para não cobrir os alvos
        return `<details class="mg-lista" ${listaAberta && !mirando() ? 'open' : ''}><summary>Mágicas no mapa <b>${areas.length}</b></summary><ul>${areas.map(a => {
            const mg = a.mg, pode = !V || (a.dono && a.dono === eu);
            return `<li class="mg-item"><div class="mg-cab ef-${esc(a.cor)}"><b>${esc(a.nome)}</b><small>${esc([mg.quem, mg.errou ? 'errou' : mg.inst ? '' : mg.dur].filter(Boolean).join(' · '))}</small>${pode ? `<button type="button" data-mg="tirar" data-id="${esc(a.id)}" aria-label="Encerrar ${esc(a.nome)}" title="Encerrar a mágica">×</button>` : ''}</div>${V ? '' : `${mg.por ? `<button type="button" class="btn sm" data-mg="turno" data-id="${esc(a.id)}" title="Todos os que estão na área agora">💥 Dano do turno ${esc(mg.por.e)}</button>` : ''}${(mg.alvos || []).length ? `<ul class="mg-alvos">${mg.alvos.map(al => linhaAlvo(a, al, L)).join('')}</ul>` : ''}`}</li>`;
        }).join('')}</ul></details>`;
    }
    function clicarLista(q, b) {
        if (vivo()) {
            if (q === 'tirar')
                MV().pedirArea({ op: 'del', id: b.dataset.id });
            return;
        }
        const G = TT.st(), a = (G.areas || []).find(x => x.id === b.dataset.id);
        if (!a)
            return;
        if (q === 'tirar') {
            G.areas = G.areas.filter(x => x !== a);
            redesenhar();
            return;
        }
        const mg = a.mg, L = TT.list();
        if (q === 'turno') {
            const cells = EF().circulo(a, a.raio, G), alvos = quadro().toks.filter(t => naCelula(cells, t));
            if (!alvos.length) {
                toast('Ninguém está na área agora.');
                return;
            }
            const r = DiceTray.damage(mg.por.e, 'Dano: ' + a.nome, mg.por.tipo);
            if (!r)
                return;
            setTimeout(() => { mg.tipo = mg.por.tipo; delete mg.res; mg.alvos = alvos.map(t => ({ k: t.key, v: r.total })); redesenhar(); }, parado() ? 0 : 1150);
            return;
        }
        const al = (mg.alvos || []).find(x => x.k === b.dataset.k && !x.r), x = al && L.find(y => y.key === al.k);
        if (!x)
            return;
        const fim = r => { al.r = r; mg.t = Date.now(); redesenhar(); };
        // resistiu a uma mágica num alvo só: a marca sai do token
        const resistiu = () => { if (a.f === 'alvo')
            mg.inst = true; fim('resistiu'); };
        if (q === 'ferir') {
            const f = ferida(a, x, al);
            x.track.pv = (x.track.pv ?? x.pvMax) - f.v;
            x.track.updated = Date.now();
            fim(`−${f.v} PV`);
        }
        else if (q === 'curar') {
            const antes = x.track.pv ?? x.pvMax;
            x.track.pv = Math.max(antes, Math.min(x.pvMax, antes + al.v));
            x.track.updated = Date.now();
            fim(`+${x.track.pv - antes} PV`);
        }
        else if (q === 'defendeu')
            fim(mg.def && !al.perto ? 'defendeu' : 'ignorado');
        else if (q === 'afetou')
            fim('afetado');
        else if (q === 'manual')
            resistiu();
        else if (q === 'resistir') {
            const at = atributo(x, mg.res);
            b.disabled = true;
            const r = DiceTray.test(`Resistir a ${a.nome} (${at.n})`, at.v, x.name);
            setTimeout(() => { (r.cls === 'ok' || r.cls === 'crit-ok') && r.eff - r.r >= mg.res.m ? resistiu() : fim('afetado'); }, parado() ? 0 : 1150);
        }
    }
    /* tira o que já acabou: rastros instantâneos resolvidos e marcas de tokens que saíram da mesa */
    let faxina = null;
    function varrer() {
        clearTimeout(faxina);
        const G = TT.st(), agora = Date.now();
        if (!Array.isArray(G.areas) || !G.areas.some(a => a.mg))
            return;
        let falta = Infinity;
        const L = new Set(TT.list().map(x => x.key));
        G.areas = G.areas.filter(a => {
            const mg = a.mg;
            if (!mg)
                return true;
            if (a.f === 'alvo' && !L.has(a.key))
                return false;
            if (mg.alvos)
                mg.alvos = mg.alvos.filter(x => L.has(x.k));
            if (!mg.inst || espera(mg))
                return true;
            const resta = SOME - (agora - (mg.t || 0));
            if (resta <= 0)
                return false;
            falta = Math.min(falta, resta);
            return true;
        });
        if (falta < Infinity)
            faxina = setTimeout(function de() {
                if (document.querySelector('.token.dragging')) {
                    faxina = setTimeout(de, 1000);
                    return;
                }
                if (document.body.dataset.view === 'mesa' && mesaState().mode === 'mapa' && $('ttMap'))
                    ttRender();
                else {
                    varrer();
                    saveSession();
                }
            }, falta + 50);
    }
    document.addEventListener('click', ev => {
        const b = ev.target.closest('[data-mg]');
        if (!b)
            return;
        const q = b.dataset.mg;
        if (q === 'mirar') {
            iniciar(b.dataset.k, b.dataset.sid);
            return;
        }
        if (q === 'dialogo') {
            const sid = CB.cast.sid, d = $('castDialog');
            if (d.close)
                d.close();
            else
                d.removeAttribute('open');
            iniciar('me', sid);
            return;
        }
        if (b.closest('.mg-lista')) {
            clicarLista(q, b);
            return;
        }
        if (!mira || mira.esperando && q !== 'fechar')
            return;
        if (q === 'fechar')
            fechar();
        else if (q === 'lancar')
            lancar();
        else if (q === 'atacar')
            atacar();
        else if (q === 'danorola')
            rolarDano();
        else if (q === 'energia' || q === 'raio') {
            const v = +b.dataset.v;
            mira.msg = '';
            if (q === 'raio')
                mira.raio = Math.max(1, Math.min(20, mira.raio + v));
            else
                mira.energia = Math.max(mira.cu.min, Math.min(mira.cu.max, mira.energia + v));
            pintarBarra();
            previa(mira.alvo);
        }
    });
    document.addEventListener('change', ev => {
        const el = ev.target, q = el.dataset && el.dataset.mgck;
        if (!q || !mira)
            return;
        mira[q] = el.checked;
        pintarBarra();
        previa(mira.alvo);
    });
    document.addEventListener('toggle', ev => { const d = ev.target; if (d.classList && d.classList.contains('mg-lista'))
        listaAberta = d.open; }, true);
    /* ---------- As mágicas na gaveta ---------- */
    function lista(o, key) {
        if (!o.spells.length)
            return '';
        return `<h4>Mágicas <small>clique e escolha no mapa</small></h4><div class="m-list">${o.spells.map(s => {
            const md = NOME_MODO[modoDe(s.sp)];
            return `<button type="button" class="m-skill rollable" data-mg="mirar" data-k="${esc(key)}" data-sid="${esc(s.id)}" title="${esc(s.sp ? `${s.sp.c} · custo ${s.sp.cost.replace(/#/g, '')} · tempo ${s.sp.t} · duração ${s.sp.d}` : '')}"><span>${esc(s.name)}<small>${esc(s.sp ? s.sp.cost.replace(/#/g, '') + ' PF · ' + s.sp.t + (md ? ' · ' + md : '') : '')}</small></span><b>${s.cast ?? s.nh}</b></button>`;
        }).join('')}</div>`;
    }
    /* ---------- Ganchos no Tabuleiro ---------- */
    const _mm = mesaMap;
    // @ts-expect-error A função original é trocada de propósito por uma versão ampliada.
    mesaMap = function () {
        quadroVisto = null;
        const meu = !(MV() && MV().como && MV().como !== 'mestre');
        if (meu)
            varrer();
        let h = _mm();
        if (document.body.dataset.tv === '1')
            return h;
        quadroVisto = null;
        const m = /<div class="map-wrap" id="(?:ttWrap|mvWrap)">/.exec(h);
        if (!m)
            return h;
        const barra = mira ? `<div class="ef-opts mg-barra" id="mgBarra" role="group" aria-label="Lançar mágica">${barraHtml()}</div>` : '';
        h = h.slice(0, m.index) + barra + listaHtml() + h.slice(m.index);
        if (mira) {
            h = h.replace(/<path id="(ttHi|mvHi)"/, '<path id="mgLinha"/><path id="mgPrev"/><path id="$1"');
            if (mirando())
                h = h.replace('class="map ', 'class="map ef-pintando ');
        }
        return h;
    };
    const _rm = renderMesa;
    // @ts-expect-error A função original é trocada de propósito por uma versão ampliada.
    renderMesa = function () {
        _rm();
        if (mira) {
            ultimo = '';
            previa(mira.alvo);
        }
        // o Mestre (e o jogo local) lança pelo token escolhido; o Jogador tem as mágicas na guia Personagem
        if (campoDoJogador() || !$('ttMap'))
            return;
        const card = document.querySelector('#mesaView .tt-sel:not(.m-empty)'), sel = TT.st().sel || '';
        if (!card || !/^[mp]:/.test(sel))
            return;
        const op = operador(sel === 'p:me' ? 'me' : sel);
        if (!op)
            return;
        try {
            card.insertAdjacentHTML('beforeend', lista(sheetView(op.sheet).out, sel === 'p:me' ? 'me' : sel));
        }
        catch (e) { }
    };
    return { lista, iniciar, temMira: sp => modoDe(sp) !== 'si' };
})();
