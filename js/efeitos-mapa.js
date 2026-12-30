"use strict";
/* Tabuleiro com efeitos e névoa (etapa 9 das próximas etapas):
   - áreas de mágicas desenhadas no mapa (círculo ou domo pelo raio, e linha), com cor e nome;
   - ícones das condições nos tokens (Atordoado, Caído, Sangrando…);
   - névoa: esconde dos jogadores o que o grupo ainda não viu; o Mestre revela (ou cobre) com um pincel.
   Os dados ficam no tabuleiro do Mestre (TT.st().areas e TT.st().nevoa) e vão aos jogadores pela mesa ao vivo. */
const Efeitos = (function () {
    const CORES = [['fogo', 'Fogo'], ['gelo', 'Gelo'], ['veneno', 'Veneno'], ['luz', 'Luz'], ['trevas', 'Trevas']];
    /* condição → nome em DESENHOS (src/desenhos.ts), sem o "condicao-" */
    const ICONES = { 'Atordoado': 'atordoado', 'Caído': 'caido', 'Agarrado': 'agarrado', 'Sangrando': 'sangrando', 'Cego': 'cego', 'Inconsciente': 'inconsciente', 'Abençoado': 'abencoado', 'Inspirado': 'inspirado',
        'Envenenado': 'envenenado', 'Paralisado': 'paralisado', 'Invisível': 'invisivel', 'Em chamas': 'em_chamas', 'Congelado': 'congelado', 'Com medo': 'com_medo', 'Ferido': 'ferido' };
    // TT.st() devolve um objeto novo a cada chamada: as opções e a névoa são completadas no lugar, sem trocar o objeto
    const completa = (o, d) => { Object.keys(d).forEach(k => { if (o[k] === undefined)
        o[k] = d[k]; }); return o; };
    const opcoes = (G = TT.st()) => completa(G.ef || (G.ef = {}), { forma: 'circulo', cor: 'fogo', nome: '', modo: 'revelar', pincel: 1, opaca: false });
    const nevoa = G => { const N = completa(G.nevoa || (G.nevoa = {}), { on: false, vis: {} }); if (!N.vis || typeof N.vis !== 'object')
        N.vis = {}; return N; };
    const chave = h => h.c + ',' + h.r;
    /* ---------- Geometria ---------- */
    const deAxial = (q, r) => ({ c: q, r: r + (q - (q & 1)) / 2 });
    function circulo(a, raio, G) {
        const out = [];
        raio = Math.max(0, Math.min(40, raio | 0));
        for (let c = Math.max(0, a.c - raio - 1); c <= Math.min(G.cols - 1, a.c + raio + 1); c++)
            for (let r = Math.max(0, a.r - raio - 1); r <= Math.min(G.rows - 1, a.r + raio + 1); r++)
                if (TT.dist(a, { c, r }) <= raio)
                    out.push({ c, r });
        return out;
    }
    function linha(a, b, G) {
        const A = TT.toAxial(a.c, a.r), B = TT.toAxial(b.c, b.r), n = TT.dist(a, b), out = [], seen = new Set();
        for (let i = 0; i <= n; i++) {
            const t = n ? i / n : 0, q = A.q + (B.q - A.q) * t + 1e-6, r = A.r + (B.r - A.r) * t + 1e-6, s = -q - r;
            let rq = Math.round(q), rr = Math.round(r);
            const rs = Math.round(s);
            const dq = Math.abs(rq - q), dr = Math.abs(rr - r), ds = Math.abs(rs - s);
            if (dq > dr && dq > ds)
                rq = -rr - rs;
            else if (dr > ds)
                rr = -rq - rs;
            const h = deAxial(rq, rr);
            if (h.c < 0 || h.r < 0 || h.c >= G.cols || h.r >= G.rows || seen.has(chave(h)))
                continue;
            seen.add(chave(h));
            out.push(h);
        }
        return out;
    }
    const celulas = (a, G) => a.f === 'linha' ? linha(a, { c: a.c2, r: a.r2 }, G) : circulo(a, a.raio, G);
    const caminho = (cells, s) => cells.map(h => TT.hexD(h, s)).join('');
    function rotulo(a, G) {
        const p = a.f === 'linha' ? (() => { const x = TT.center(a.c, a.r, G.size), y = TT.center(a.c2, a.r2, G.size); return { x: (x.x + y.x) / 2, y: (x.y + y.y) / 2 }; })() : TT.center(a.c, a.r, G.size);
        const txt = (a.nome || '') + (a.f === 'linha' || a.mg ? '' : ` · raio ${a.raio}`);
        // mágica lançada: o nome fica acima do desenho, para os tokens não o cobrirem
        if (a.mg)
            p.y = Math.max(12, Math.min(...celulas(a, G).map(h => TT.center(h.c, h.r, G.size).y), p.y) - G.size * 1.05);
        return txt.trim() ? `<text x="${p.x.toFixed(1)}" y="${p.y.toFixed(1)}" class="ef-rot">${esc(txt.replace(/^ · /, ''))}</text>` : '';
    }
    /* mágica presa a um token (a marca anda com ele) e rastro de projétil: ver magia-mapa.ts */
    function magiaSvg(G, a, cor) {
        if (a.f === 'traco') {
            const p = TT.center(a.c, a.r, G.size), q = TT.center(a.c2, a.r2, G.size);
            return `<path d="M${p.x.toFixed(1)} ${p.y.toFixed(1)}L${q.x.toFixed(1)} ${q.y.toFixed(1)}" class="mg-linha rastro ef-${cor}"/><circle cx="${q.x.toFixed(1)}" cy="${q.y.toFixed(1)}" r="${(G.size * .95).toFixed(1)}" class="ef-area ef-${cor}"/>`;
        }
        const t = G.tokens && G.tokens[a.key];
        if (!t)
            return '';
        const npc = String(a.key).startsWith('n:') ? mesaNpcs().find(n => 'n:' + n.id === a.key) : null, n = t.hx || (npc && npc.hex) || 1, c = TT.center2(t, n, G.size);
        const outras = (G.areasVistas = G.areasVistas || {}), i = outras[a.key] = (outras[a.key] || 0) + 1; // várias no mesmo token: um nome abaixo do outro
        return `${i === 1 ? `<path d="${caminho(TT.foot(t, n), G.size)}" class="ef-area ef-${cor}"/>` : ''}<text x="${c.x.toFixed(1)}" y="${(c.y - G.size * (.75 + .87 * (Math.sqrt(n) - 1)) - 13 * i).toFixed(1)}" class="ef-rot">${esc(a.nome)}</text>`;
    }
    function areasSvg(G, areas) {
        G = Object.assign({}, G, { areasVistas: {} });
        return (areas || []).map(a => a.f === 'alvo' || a.f === 'traco' ? magiaSvg(G, a, CORES.some(c => c[0] === a.cor) ? a.cor : 'fogo') : `<path d="${caminho(celulas(a, G), G.size)}" class="ef-area ef-${CORES.some(c => c[0] === a.cor) ? a.cor : 'fogo'}"/>${rotulo(a, G)}`).join('');
    }
    /* hexes cobertos: todos os que não foram revelados */
    function cobertos(G, vis) { const out = []; for (let c = 0; c < G.cols; c++)
        for (let r = 0; r < G.rows; r++)
            if (!vis[c + ',' + r])
                out.push({ c, r }); return out; }
    function nevoaSvg(G, vis, opaca) {
        const d = caminho(cobertos(G, vis), G.size);
        return `<path id="efNevoa" d="${d}" class="ef-nevoa ${opaca ? 'opaca' : ''}"${opaca ? ' filter="url(#efBorra)"' : ''}/>`;
    }
    const defs = '<defs><filter id="efBorra" x="-5%" y="-5%" width="110%" height="110%"><feGaussianBlur stdDeviation="2.5"/></filter></defs>';
    const coberto = (G, vis, p, n) => TT.foot(p, n).every(h => !vis[chave(h)]);
    /* ---------- Ícones de condição nos tokens ---------- */
    function icones(conds) {
        const L = (conds || []).filter(Boolean);
        if (!L.length)
            return '';
        return `<span class="ef-icones">${L.slice(0, 4).map(t => `<i title="${esc(t)}">${ICONES[t] ? `<b class="ef-de de-condicao-${ICONES[t]}"></b>` : esc(String(t).charAt(0).toUpperCase())}</i>`).join('')}${L.length > 4 ? `<i title="${esc(L.slice(4).join(', '))}">+${L.length - 4}</i>` : ''}</span>`;
    }
    /* ---------- Barra de opções das ferramentas novas (Mestre e jogo local) ---------- */
    function areaLista(areas, podeApagar) {
        return areas.length ? `<span class="ef-lista">${areas.map(a => `<span class="ef-chip ef-${a.cor}">${esc(a.nome || (a.f === 'linha' ? 'Linha' : 'Círculo'))}${podeApagar(a) ? `<button type="button" data-ef="del" data-id="${esc(a.id)}" aria-label="Apagar a área">×</button>` : ''}</span>`).join('')}</span>` : '';
    }
    function opcoesArea(o, areas, podeApagar) {
        return `<div class="ef-opts" role="group" aria-label="Área de mágica">
      <span class="seg sm"><button type="button" aria-pressed="${o.forma === 'circulo'}" data-ef="forma" data-v="circulo">◯ Círculo</button><button type="button" aria-pressed="${o.forma === 'linha'}" data-ef="forma" data-v="linha">╱ Linha</button></span>
      <span class="ef-cores">${CORES.map(([k, n]) => `<button type="button" class="ef-cor ef-${k}" aria-pressed="${o.cor === k}" data-ef="cor" data-v="${k}" title="${n}" aria-label="${n}"></button>`).join('')}</span>
      <input class="ef-nome" data-efnome value="${esc(o.nome)}" placeholder="Nome (ex.: Bola de Fogo)" aria-label="Nome da área">
      <small>${o.forma === 'linha' ? 'Arraste do começo ao fim da linha.' : 'Arraste do centro para fora: o raio aparece em hexes.'}</small>
      ${areaLista(areas, podeApagar)}${areas.some(podeApagar) ? '<button type="button" class="btn ghost sm" data-ef="limpar">Apagar todas</button>' : ''}</div>`;
    }
    function opcoesNevoa(o, G) {
        const N = nevoa(G);
        return `<div class="ef-opts" role="group" aria-label="Névoa">
      <label class="ef-ck"><input type="checkbox" data-ef="ligar" ${N.on ? 'checked' : ''}> Névoa ligada</label>
      ${N.on ? `<span class="seg sm"><button type="button" aria-pressed="${o.modo === 'revelar'}" data-ef="modo" data-v="revelar">☀ Revelar</button><button type="button" aria-pressed="${o.modo === 'cobrir'}" data-ef="modo" data-v="cobrir">☁ Cobrir</button></span>
      <span class="seg sm" title="Tamanho do pincel">${[1, 2, 3].map(n => `<button type="button" aria-pressed="${o.pincel === n}" data-ef="pincel" data-v="${n}">${n === 1 ? '1 hex' : n === 2 ? '7 hexes' : '19 hexes'}</button>`).join('')}</span>
      <button type="button" class="btn ghost sm" data-ef="tudo" data-v="1">Revelar tudo</button><button type="button" class="btn ghost sm" data-ef="tudo" data-v="0">Cobrir tudo</button>
      <label class="ef-ck" title="Para mostrar a sua tela na TV sem a tela da TV ao vivo"><input type="checkbox" data-ef="opaca" ${o.opaca ? 'checked' : ''}> Opaca (como os jogadores veem)</label>
      <small>Pinte o mapa para ${o.modo === 'revelar' ? 'mostrar aos jogadores' : 'esconder de novo'}. Inimigos na névoa não aparecem para eles.</small>`
            : '<small>Com a névoa ligada, os jogadores só veem o que você revelar.</small>'}</div>`;
    }
    /* ---------- Gancho no tabuleiro do Mestre (e no jogo local) ---------- */
    const _mm = mesaMap;
    // @ts-expect-error A função original é trocada de propósito por uma versão ampliada.
    mesaMap = function () {
        let h = _mm();
        if (h.indexOf('id="ttMap"') < 0)
            return h; // tabuleiro ao vivo do jogador: desenhado pela mesa ao vivo
        const G = TT.st(), o = opcoes(G), N = nevoa(G), areas = Array.isArray(G.areas) ? G.areas : (G.areas = []);
        const svg = defs + areasSvg(G, areas) + (N.on ? nevoaSvg(G, N.vis, o.opaca) : '') + '<path id="efPrev" class="ef-area ef-prev"/>';
        h = h.replace('<path id="ttHi"', svg + '<path id="ttHi"');
        // ferramentas novas ao lado de Mover e Régua
        h = h.replace(/(data-tt="tool" data-v="regua"[^>]*>[^<]*<\/button>)/, `$1<button type="button" aria-pressed="${G.tool === 'area'}" data-tt="tool" data-v="area" title="Desenhar a área de uma mágica">✨ Área</button>${campoDoJogador() ? '' : `<button type="button" aria-pressed="${G.tool === 'nevoa'}" data-tt="tool" data-v="nevoa" title="Névoa: esconder e revelar partes do mapa">🌫 Névoa</button>`}`);
        const barra = G.tool === 'area' ? opcoesArea(o, areas, () => true) : G.tool === 'nevoa' ? opcoesNevoa(o, G) : '';
        if (barra)
            h = h.replace('<div class="map-wrap" id="ttWrap">', barra + '<div class="map-wrap" id="ttWrap">');
        if (G.tool === 'area' || G.tool === 'nevoa')
            h = h.replace('class="map ', `class="map ef-pintando `);
        return h;
    };
    // ícones de condição nos tokens do tabuleiro do Mestre
    const _rm = renderMesa;
    // @ts-expect-error A função original é trocada de propósito por uma versão ampliada.
    renderMesa = function () {
        _rm();
        const map = $('ttMap');
        if (!map)
            return;
        const L = TT.list();
        map.querySelectorAll('.token[data-tk]').forEach(el => { const x = L.find(y => y.key === el.dataset.tk); if (x) {
            const i = icones((x.track.entries || []).map(e => e.text));
            if (i)
                el.insertAdjacentHTML('beforeend', i);
        } });
    };
    /* ---------- Opções (cliques e campos) ---------- */
    document.addEventListener('click', ev => {
        const b = ev.target.closest('[data-ef]');
        if (!b || !$('mesaView').contains(b))
            return;
        const a = b.dataset.ef;
        if (b.closest('.mv-board')) {
            jogadorClique(a, b);
            return;
        }
        const G = TT.st(), o = opcoes(G), N = nevoa(G);
        if (a === 'forma' || a === 'cor' || a === 'modo')
            o[a] = b.dataset.v;
        else if (a === 'pincel')
            o.pincel = +b.dataset.v;
        else if (a === 'del')
            G.areas = (G.areas || []).filter(x => x.id !== b.dataset.id);
        else if (a === 'limpar') {
            if (!armed(b, 'Confirmar: apagar'))
                return;
            G.areas = [];
        }
        else if (a === 'tudo') {
            Object.keys(N.vis).forEach(k => delete N.vis[k]);
            if (b.dataset.v === '1')
                for (let c = 0; c < G.cols; c++)
                    for (let r = 0; r < G.rows; r++)
                        N.vis[c + ',' + r] = 1;
        }
        else if (a === 'ligar' || a === 'opaca')
            return; // tratados no change
        ttRender();
    });
    document.addEventListener('change', ev => {
        const el = ev.target;
        if (!el.dataset)
            return;
        if (el.dataset.ef === 'ligar' && !el.closest('.mv-board')) {
            const G = TT.st(), N = nevoa(G);
            N.on = el.checked;
            if (N.on)
                opcoes(G).modo = 'revelar';
            ttRender();
        }
        else if (el.dataset.ef === 'opaca') {
            opcoes().opaca = el.checked;
            ttRender();
        }
    });
    document.addEventListener('input', ev => {
        const el = ev.target;
        if (!el.matches || !el.matches('[data-efnome]'))
            return;
        if (el.closest('.mv-board'))
            jog.nome = el.value.slice(0, 40);
        else {
            opcoes().nome = el.value.slice(0, 40);
            saveSession();
        }
    });
    /* ---------- Pintar e desenhar no mapa ---------- */
    let arr = null;
    const local = (ev, map, z) => { const R = map.getBoundingClientRect(); return { x: (ev.clientX - R.left) / z, y: (ev.clientY - R.top) / z }; };
    function preview(G, a) {
        const el = $('efPrev');
        if (!el)
            return;
        el.setAttribute('d', caminho(celulas(a, G), G.size));
        el.setAttribute('class', `ef-area ef-prev ef-${a.cor}`);
        const tip = $(arr.tip);
        if (!tip)
            return;
        const b = TT.center(a.f === 'linha' ? a.c2 : a.c, a.f === 'linha' ? a.r2 : a.r, G.size);
        tip.hidden = false;
        tip.textContent = a.f === 'linha' ? `linha de ${TT.dist(a, { c: a.c2, r: a.r2 }) + 1} hexes` : `raio ${a.raio} hex${a.raio === 1 ? '' : 'es'}`;
        tip.style.left = (a.f === 'linha' ? b.x : TT.center(a.c, a.r, G.size).x) + 'px';
        tip.style.top = (b.y + G.size * .95) + 'px';
        tip.style.background = '';
    }
    function medir(G, a) {
        preview(G, a);
        const d = TT.dist(a, { c: a.c2, r: a.r2 }), tip = $(arr.tip);
        if (tip)
            tip.textContent = d <= 1 ? `${d} hex · corpo a corpo` : `${d} hex · dist. ${TT.fmtMod(TT.rangeMod(d))}`;
    }
    function pintar(G, h) {
        const N = nevoa(G), o = opcoes(G), cells = TT.foot(h, o.pincel === 3 ? 19 : o.pincel === 2 ? 7 : 1);
        let mudou = false;
        cells.forEach(x => {
            if (x.c < 0 || x.r < 0 || x.c >= G.cols || x.r >= G.rows)
                return;
            const k = chave(x);
            if (o.modo === 'revelar' && !N.vis[k]) {
                N.vis[k] = 1;
                mudou = true;
            }
            else if (o.modo === 'cobrir' && N.vis[k]) {
                delete N.vis[k];
                mudou = true;
            }
        });
        if (mudou) {
            const el = $('efNevoa');
            if (el)
                el.setAttribute('d', caminho(cobertos(G, N.vis), G.size));
        }
    }
    document.addEventListener('pointerdown', ev => {
        if (ev.button > 0 || !ev.target.closest)
            return;
        const mapM = ev.target.closest('#ttMap'), mapJ = ev.target.closest('#mvMap');
        if (mapM) {
            const G = TT.st();
            if (G.tool !== 'area' && G.tool !== 'nevoa')
                return;
            const at = local(ev, mapM, G.zoom), h = TT.clamp(TT.pick(at.x, at.y, G.size), G), o = opcoes(G);
            if (G.tool === 'area') {
                arr = { tipo: 'area', map: '#ttMap', tip: 'ttTip', G, a: { id: uid(), f: o.forma, c: h.c, r: h.r, raio: 0, c2: h.c, r2: h.r, cor: o.cor, nome: o.nome.trim() } };
                preview(G, arr.a);
            }
            else {
                if (!nevoa(G).on) {
                    toast('Ligue a névoa na barra acima do mapa.');
                    return;
                }
                arr = { tipo: 'nevoa', map: '#ttMap', G, ult: null, antes: { ...nevoa(G).vis } };
                pintar(G, h);
                arr.ult = chave(h);
            }
        }
        else if (mapJ && jog.ferr === 'area' && typeof MesaViva !== 'undefined' && MesaViva && MesaViva.snap) {
            const s = MesaViva.snap.mapa, G = { cols: s.cols, rows: s.rows, size: s.size }, at = local(ev, mapJ, MesaViva.zoom), h = TT.clamp(TT.pick(at.x, at.y, G.size), G);
            arr = { tipo: 'area', map: '#mvMap', tip: 'mvTip', G, jogador: true, z: MesaViva.zoom, a: { id: uid(), f: jog.forma, c: h.c, r: h.r, raio: 0, c2: h.c, r2: h.r, cor: jog.cor, nome: jog.nome.trim() } };
            preview(G, arr.a);
        }
        else if (mapJ && jog.ferr === 'regua' && typeof MesaViva !== 'undefined' && MesaViva && MesaViva.snap) { // só mede: nada vai ao Mestre
            const s = MesaViva.snap.mapa, G = { cols: s.cols, rows: s.rows, size: s.size }, at = local(ev, mapJ, MesaViva.zoom), h = TT.clamp(TT.pick(at.x, at.y, G.size), G);
            arr = { tipo: 'regua', map: '#mvMap', tip: 'mvTip', G, jogador: true, z: MesaViva.zoom, a: { f: 'linha', c: h.c, r: h.r, c2: h.c, r2: h.r, cor: 'luz' } };
            medir(G, arr.a);
        }
        else
            return;
        ev.preventDefault();
        ev.stopPropagation(); // as ferramentas de Mover e Régua não entram
    }, true);
    document.addEventListener('pointermove', ev => {
        if (!arr)
            return;
        const map = document.querySelector(arr.map);
        if (!map) {
            arr = null;
            return;
        }
        const G = arr.G, at = local(ev, map, arr.jogador ? arr.z : G.zoom), h = TT.clamp(TT.pick(at.x, at.y, G.size), G);
        if (arr.tipo === 'area') {
            if (arr.a.f === 'linha') {
                arr.a.c2 = h.c;
                arr.a.r2 = h.r;
            }
            else
                arr.a.raio = Math.min(40, TT.dist(arr.a, h));
            preview(G, arr.a);
        }
        else if (arr.tipo === 'regua') {
            arr.a.c2 = h.c;
            arr.a.r2 = h.r;
            medir(G, arr.a);
        }
        else if (chave(h) !== arr.ult) {
            arr.ult = chave(h);
            pintar(G, h);
        }
    }, true);
    const fim = () => {
        if (!arr)
            return;
        const x = arr;
        arr = null;
        if (x.tipo === 'regua') {
            MesaViva.redesenhar();
            return;
        }
        if (x.tipo === 'area') {
            if (x.jogador) {
                MesaViva.pedirArea({ op: 'add', a: x.a });
                toast('Área enviada ao Mestre.');
                MesaViva.redesenhar();
                return;
            }
            const G = TT.st();
            if (!Array.isArray(G.areas))
                G.areas = [];
            G.areas.push(x.a);
        }
        ttRender();
    };
    document.addEventListener('pointerup', fim, true);
    // interrompido (gesto do sistema, segundo dedo do zoom): nada é criado e a névoa volta a como estava
    document.addEventListener('pointercancel', () => {
        if (!arr)
            return;
        const x = arr;
        arr = null;
        if (x.tipo === 'nevoa')
            nevoa(x.G).vis = x.antes;
        if (x.jogador)
            MesaViva.redesenhar();
        else
            ttRender();
    }, true);
    /* ---------- Jogador na mesa ao vivo: também desenha áreas (o Mestre confere e repassa) ---------- */
    const jog = { ferr: 'mover', forma: 'circulo', cor: 'fogo', nome: '' };
    function jogadorClique(a, b) {
        if (a === 'ferr')
            jog.ferr = b.dataset.v;
        else if (a === 'forma' || a === 'cor')
            jog[a] = b.dataset.v;
        else if (a === 'del')
            MesaViva.pedirArea({ op: 'del', id: b.dataset.id });
        else if (a === 'limpar') {
            if (!armed(b, 'Confirmar: apagar'))
                return;
            (MesaViva.snap.areas || []).filter(x => x.dono === Cloud.user.id).forEach(x => MesaViva.pedirArea({ op: 'del', id: x.id }));
        }
        MesaViva.redesenhar();
    }
    function barraJogador(snap, uidMeu) {
        const minhas = x => x.dono && x.dono === uidMeu;
        const sw = `<span class="seg" role="group" aria-label="Ferramenta"><button type="button" aria-pressed="${jog.ferr === 'mover'}" data-ef="ferr" data-v="mover">✋ Mover</button><button type="button" aria-pressed="${jog.ferr === 'regua'}" data-ef="ferr" data-v="regua" title="Arraste no mapa para medir">📏 Régua</button><button type="button" aria-pressed="${jog.ferr === 'area'}" data-ef="ferr" data-v="area" title="Desenhar a área de uma mágica">✨ Área</button></span>`;
        return { sw, opts: jog.ferr === 'area' ? opcoesArea(jog, snap.areas || [], minhas) : '' };
    }
    /* o tabuleiro dos jogadores e da TV: áreas, névoa (opaca) e ícones */
    function svgJogador(snap, G) {
        const vis = {};
        (snap.nevoa || []).forEach(k => vis[k] = 1);
        return defs + areasSvg(G, (snap.areas || []).filter(a => !snap.nevoa || celulas(a, G).some(h => vis[chave(h)]))) + (snap.nevoa ? nevoaSvg(G, vis, true) : '') + '<path id="efPrev" class="ef-area ef-prev"/>';
    }
    /* o que vai aos jogadores no estado da mesa */
    function estado(G) {
        const N = nevoa(G);
        // token escondido ou na névoa: os jogadores não veem a marca dele, o rastro que sai dele nem o nome de quem lançou
        const chars = sessionState.master.chars;
        const visto = k => {
            const p = k && G.tokens[k];
            if (!p || p.oculto)
                return false;
            const n = k.startsWith('n:') ? mesaNpcs().find(x => 'n:' + x.id === k) : null, c = k.startsWith('m:') ? chars.find(x => 'm:' + x.id === k) : null;
            return !((n || (c && c.npc)) && N.on && coberto(G, N.vis, p, p.hx || (n && n.hex) || 1));
        };
        return { areas: (G.areas || []).filter(a => a.f === 'alvo' ? visto(a.key) : !(a.mg && (a.f === 'traco' || a.f === 'linha')) || visto(a.mg.de))
                .map(a => Object.assign({ id: a.id, f: a.f, c: a.c, r: a.r, raio: a.raio, c2: a.c2, r2: a.r2, cor: a.cor, nome: a.nome, dono: a.dono || null }, a.key ? { key: a.key } : {}, a.mg ? { mg: { quem: visto(a.mg.de) ? a.mg.quem : '', dur: a.mg.dur, inst: !!a.mg.inst, errou: !!a.mg.errou } } : {})),
            nevoa: N.on ? Object.keys(N.vis) : null };
    }
    const escondidoNaNevoa = (G, p, n) => { const N = nevoa(G); return N.on && coberto(G, N.vis, p, n); };
    /* pedido de área de um jogador: só as dele, no máximo 6 */
    function pedidoArea(p, G) {
        if (p.op === 'del') {
            G.areas = (G.areas || []).filter(a => !(a.id === p.id && a.dono === p.uid));
            return true;
        }
        const a = p.a || {}, n = v => Math.max(0, Math.min(200, Math.round(+v) || 0));
        if (!Array.isArray(G.areas))
            G.areas = [];
        if (G.areas.filter(x => x.dono === p.uid && !(x.mg && x.mg.inst)).length >= 6 || G.areas.filter(x => x.dono === p.uid).length >= 20)
            return false;
        const mg = magiaDoPedido(a.mg, p), f = ['circulo', 'linha'].concat(mg ? ['alvo', 'traco'] : []).includes(a.f) ? a.f : 'circulo';
        if (f === 'alvo' && !G.tokens[a.key])
            return false;
        G.areas.push({ id: String(a.id || uid()).slice(0, 40), f, c: n(a.c), r: n(a.r), raio: Math.min(40, n(a.raio)), c2: n(a.c2), r2: n(a.r2),
            cor: CORES.some(c => c[0] === a.cor) ? a.cor : 'fogo', nome: String(a.nome || '').slice(0, 40), dono: p.uid });
        const nova = G.areas[G.areas.length - 1];
        if (f === 'alvo')
            nova.key = String(a.key);
        if (mg) {
            nova.mg = mg;
            toast(`${mg.quem}: ${nova.nome}`);
        }
        return true;
    }
    /* o que o jogador diz da mágica dele: só entram campos conhecidos, e o dano espera o Mestre aplicar */
    function magiaDoPedido(m, p) {
        if (!m || typeof m !== 'object')
            return null;
        const G = TT.st(), c = sessionState.master.chars.find(x => x.membro === p.uid && 'm:' + x.id === p.key);
        if (!c)
            return null;
        const num = (v, max) => Math.max(0, Math.min(max, Math.round(+v) || 0));
        const out = { de: p.key, quem: sheetName(c.sheet), dur: String(m.dur || '').slice(0, 30), inst: !!m.inst, t: Date.now(), errou: !!m.errou, def: !!m.def, cura: !!m.cura, tipo: String(m.tipo || '').slice(0, 20),
            alvos: (Array.isArray(m.alvos) ? m.alvos : []).slice(0, 40).filter(x => x && G.tokens[x.k]).map(x => Object.assign({ k: String(x.k) }, x.v == null ? {} : { v: num(x.v, 200) }, x.perto ? { perto: true } : {})) };
        if (m.por && /^\d{1,2}D([+-]\d{1,2})?$/.test(m.por.e))
            out.por = { e: m.por.e, tipo: String(m.por.tipo || '').slice(0, 20) };
        if (m.res && Array.isArray(m.res.a))
            out.res = { a: m.res.a.filter(x => ['ST', 'DX', 'IQ', 'HT'].includes(x)), mod: Math.max(-9, Math.min(9, Math.round(+m.res.mod) || 0)), m: num(m.res.m, 16), area: !!m.res.area };
        return out;
    }
    /* hexágono que contém um ponto em coordenadas axiais (para apontar jatos) */
    function hexDe(q, r) {
        const s = -q - r;
        let rq = Math.round(q), rr = Math.round(r);
        const rs = Math.round(s), dq = Math.abs(rq - q), dr = Math.abs(rr - r), ds = Math.abs(rs - s);
        if (dq > dr && dq > ds)
            rq = -rr - rs;
        else if (dr > ds)
            rr = -rq - rs;
        return deAxial(rq, rr);
    }
    return { circulo, linha, caminho, hexDe, soltarFerramenta() { jog.ferr = 'mover'; }, icones, svgJogador, barraJogador, estado, escondidoNaNevoa, pedidoArea, get jogFerr() { return jog.ferr; } };
})();
