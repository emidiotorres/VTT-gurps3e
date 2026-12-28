"use strict";
/* Mural de investigação: quadro com recados, imagens, cartões da Biblioteca e fios. Fica em masterProfile().murais.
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
    function publica(m) {
        const C = m.cartoes.filter(c => !c.seg && (c.t !== 'ent' || (BI() && BI().ehRevelada(c.ent)))), ids = new Set(C.map(c => c.id));
        return { grupo: m.grupo, cartoes: C.map(c => ({ id: c.id, x: c.x, y: c.y, t: c.t, txt: c.t === 'ent' ? BI().nomeFora(c.ent) : c.txt, ent: c.ent, img: c.t === 'img' ? c.img : '', cor: c.cor, por: c.por || '', i: c.t === 'ent' ? (entrada(c.ent) || {}).i || '' : '' })), fios: m.fios.filter(f => !f.seg && ids.has(f.a) && ids.has(f.b)).map(f => ({ id: f.id, a: f.a, b: f.b, rot: f.rot, cor: f.cor })) };
    }
    const alvo = (m) => { const n = m.cartoes.length - publica(m).cartoes.length; return { pre: 'mur', id: m.id, nome: m.nome || 'Mural', dono: m, conteudo: () => publica(m), aviso: (n ? `${n} cartão${n > 1 ? 'es ficam' : ' fica'} de fora, por ser segredo ou de uma entrada que você ainda não revelou. `.replace('cartãoes', 'cartões') : '') + (m.grupo ? 'O grupo pode mexer neste mural enquanto você estiver na mesa.' : 'Eles só olham. Para o grupo montar junto, marque “O grupo pode mexer” no mural.') }; };
    const J = EN.janela('muralDialog', 'Mural');
    J.d.classList.add('mu-tela');
    let M = null, ler = false, linhaId = null, sel = null, puxando = null, tela = null, arrastando = false, pendente = null, relacionando = false;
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
                return true;
            }
            if (!ID(op.id) || m.cartoes.length >= 200)
                return false;
            m.cartoes.push({ id: ID(op.id), x: N(op.x), y: N(op.y), t: 'nota', txt: S(op.txt, 600), ent: '', img: '', cor: CORES[op.cor] ? op.cor : 'amarelo', por: uid });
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
    /* ---------- Desenho ---------- */
    const caminho = (a, b) => { const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2 + Math.min(60, Math.hypot(a.x - b.x, a.y - b.y) * .12); return `M${a.x} ${a.y}Q${mx} ${my} ${b.x} ${b.y}`; };
    function fiosHtml() {
        const C = new Map(M.cartoes.map(c => [c.id, c])), s = sel && sel.id;
        let svg = '', rot = '';
        M.fios.forEach(f => {
            const a = C.get(f.a), b = C.get(f.b);
            if (!a || !b)
                return;
            const d = caminho(a, b);
            svg += `<path class="mr-fio${f.id === s ? ' on' : ''}${f.seg ? ' seg' : ''}" d="${d}" style="--c:${(FIOS[f.cor] || FIOS.vermelho)[1]}"/><path class="at-toque" data-mr="sel" data-t="fios" data-id="${esc(f.id)}" d="${d}"/>`;
            if (f.rot)
                rot += `<span class="te-rot mr-rot" style="left:${(a.x + b.x) / 2}px;top:${(a.y + b.y) / 2 + Math.min(30, Math.hypot(a.x - b.x, a.y - b.y) * .06)}px">${esc(f.rot)}</span>`;
        });
        return { svg, rot };
    }
    function cartaoHtml(c, i) {
        const e = c.t === 'ent' && !ler ? entrada(c.ent) : null, nome = c.t === 'ent' ? (ler ? c.txt : e ? e.nome : 'Entrada apagada') : c.txt, img = c.t === 'img' ? c.img : e ? e.img : '';
        return `<button type="button" class="mr-card ${c.t}${sel && sel.id === c.id ? ' on' : ''}${puxando === c.id ? ' de' : ''}${!ler && (c.seg || (c.t === 'ent' && BI() && !BI().ehRevelada(c.ent))) ? ' off' : ''}" data-pega data-mr="sel" data-t="cartoes" data-id="${esc(c.id)}" style="left:${c.x}px;top:${c.y}px;--c:${(CORES[c.cor] || CORES.amarelo)[1]};--r:${((i * 37) % 5 - 2) * .7}deg"><u></u>${img && String(img).startsWith('data:image/') ? `<img src="${esc(img)}" alt="" draggable="false">` : c.t === 'ent' ? `<i>${esc((ler ? c.i : e && e.i) || '📜')}</i>` : ''}${nome ? `<span>${esc(nome)}</span>` : c.t === 'nota' ? '<span class="mr-vazia">Recado vazio</span>' : ''}</button>`;
    }
    function desenhar() { const c = q('.mr-chao'); if (!c || !M)
        return; const f = fiosHtml(); c.querySelector('svg').innerHTML = f.svg; c.querySelector('.mr-rots').innerHTML = f.rot; c.querySelector('.mr-itens').innerHTML = M.cartoes.map(cartaoHtml).join(''); const v = q('.te-vazio'); if (v)
        v.hidden = M.cartoes.length > 0; }
    const soFios = () => { const c = q('.mr-chao'), f = fiosHtml(); c.querySelector('svg').innerHTML = f.svg; c.querySelector('.mr-rots').innerHTML = f.rot; };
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
        const meu = !ler || x.por === eu(), nome = x.t === 'ent' ? (ler ? x.txt : (entrada(x.ent) || {}).nome || 'Entrada apagada') : '';
        p.innerHTML = `${btX}<h3>${x.t === 'ent' ? esc(nome) : x.t === 'img' ? 'Imagem' : 'Recado'}</h3>${x.t === 'ent' ? '' : meu && (x.t === 'nota' || !ler) ? `<label>${x.t === 'img' ? 'Legenda' : 'Texto'}<textarea data-mrf="txt" rows="4" maxlength="600">${esc(x.txt)}</textarea></label>${x.t === 'nota' ? `<label>Cor<select data-mrf="cor">${opc(CORES, x.cor)}</select></label>` : ''}` : `<p class="bi-texto">${esc(x.txt)}</p>`}
      ${ler ? '' : x.t === 'ent' ? (BI() && BI().ehRevelada(x.ent) ? '' : '<p class="hint">Os jogadores não veem este cartão, porque a entrada ainda não foi revelada.</p>') : `<label class="ctl-ck"><input type="checkbox" data-mrf="seg" ${x.seg ? 'checked' : ''}> <span>Só eu vejo</span></label>`}
      <div class="cl-row">${x.t === 'ent' && BI() && BI().conhece(x.ent) ? `<button type="button" class="btn sm" data-bi="${ler ? 'ir' : 'ler'}" data-id="${esc(x.ent)}">📖 Abrir</button>` : ''}${podeMexer() ? `<button type="button" class="btn primary sm" data-mr="puxar" data-id="${esc(x.id)}">🔗 Puxar um fio</button>` : ''}${meu && podeMexer() ? '<button type="button" class="btn ghost sm" data-mr="apagar">Tirar do mural</button>' : ''}</div>`;
    }
    function barra() {
        const b = q('.te-barra');
        if (!b || !M)
            return;
        const ents = !ler && BI() ? BI().lista().filter(e => !M.cartoes.some(c => c.ent === e.id)) : [];
        b.innerHTML = podeMexer() ? `<button type="button" class="so-chip" data-mr="nota">＋ Recado</button>${ler ? '' : `<button type="button" class="so-chip" data-mr="img">＋ Imagem</button>${ents.length ? `<select class="mr-ent" data-mrent aria-label="Pôr uma entrada da Biblioteca"><option value="">＋ Da Biblioteca</option>${ents.map(e => `<option value="${esc(e.id)}">${esc(e.nome)}</option>`).join('')}</select>` : ''}<label class="ctl-ck mr-grupo"><input type="checkbox" data-mrgrupo ${M.grupo ? 'checked' : ''}> <span>O grupo pode mexer</span></label><button type="button" class="btn sm primary mu-dir" data-mr="mostrar">👁 ${EN.revelada(M) ? 'Mostrado' : 'Mostrar aos jogadores'}</button>`}` : '';
    }
    function verTudo() { if (!tela || !M)
        return; const X = M.cartoes.map(c => c.x), Y = M.cartoes.map(c => c.y); if (!X.length) {
        tela.ver(-300, -200, 300, 200, 1);
        return;
    } tela.ver(Math.min(...X) - 110, Math.min(...Y) - 40, Math.max(...X) + 110, Math.max(...Y) + 190, 1.1); }
    function abrir(m, leitura = false, linha = null) {
        const mesmo = J.aberta() && !!linha && linha === linhaId;
        if (mesmo && arrastando) {
            pendente = () => abrir(m, leitura, linha);
            return;
        }
        if (mesmo && m.grupo && M && M.grupo && J.d.querySelector('.te-painel textarea:focus, .te-painel input:focus')) { // quem está escrevendo não perde o cursor
            const x = itemSel();
            M = m;
            if (x) {
                const i = M[sel.t].findIndex((y) => y.id === x.id);
                if (i >= 0)
                    Object.assign(M[sel.t][i], { txt: x.txt, rot: x.rot });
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
        }
        else if (!itemSel())
            sel = null;
        J.abrir(`<div class="dlg-head">${ler ? `<h2 tabindex="-1" autofocus>${esc(m.nome || 'Mural')}</h2>` : `<h2 class="mu-tit" tabindex="-1" autofocus>Mural</h2><input class="mu-nome" data-mrnome value="${esc(m.nome)}" maxlength="60" aria-label="Nome do mural">`}<button type="button" class="x" data-mr="fechar" aria-label="Fechar">×</button></div><div class="te-barra"></div>
      <div class="te-corpo"><div class="te-palco mr-palco"><div class="te-mundo mr-chao"><svg class="te-svg" aria-hidden="true"></svg><div class="mr-rots"></div><div class="mr-itens"></div></div><p class="te-vazio hint" hidden>${podeMexer() ? 'O mural está vazio. Comece com um recado.' : 'O mural está vazio.'}</p>${TelaLivre.botoes}</div><aside class="te-painel mu-form" hidden></aside></div>`);
        tela = TelaLivre.ligar(q('.te-palco'), q('.mr-chao'), { pode: () => podeMexer() && !puxando, min: .15, max: 2.5,
            arrastar(el, dx, dy) { const c = M.cartoes.find(x => x.id === el.dataset.id); if (!c)
                return; arrastando = true; c.x += dx; c.y += dy; el.style.left = c.x + 'px'; el.style.top = c.y + 'px'; soFios(); },
            soltar(el) { const c = M && M.cartoes.find(x => x.id === el.dataset.id); arrastando = false; if (c && !fazer({ t: 'mover', id: c.id, x: c.x, y: c.y }))
                desenhar(); const p = pendente; pendente = null; if (p)
                p(); },
            tocar(p, el) {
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
        barra();
        desenhar();
        painel();
        if (onde)
            tela.voltar(onde);
        else
            requestAnimationFrame(verTudo);
    }
    EN.tipo('mur', { n: 'Mural', i: '📌', vendo: () => J.aberta() ? linhaId : null, fechar: () => J.fechar(), ver: (c, l) => abrir({ id: l.ent, nome: c.nome, cartoes: c.cartoes || [], fios: c.fios || [], notas: '', grupo: !!c.grupo }, true, l.id) });
    /* ---------- Guia ---------- */
    function secao() {
        const L = lista();
        return `<section class="block pf-sec"><header><h2>Murais de investigação</h2><span class="sum"><button type="button" class="btn primary" data-mr="novo">＋ Novo mural</button></span></header><p class="hint">Um quadro de pistas com recados, imagens, cartões da Biblioteca e fios. Você pode abrir um mural para o grupo montar junto.</p>
      ${L.length ? `<div class="ars-lib">${L.map(m => `<div class="ars-row"><div><b>${esc(m.nome || 'Mural')}</b><small>${EN.situacao(m)} · ${m.cartoes.length} cart${m.cartoes.length === 1 ? 'ão' : 'ões'}${m.grupo ? ' · o grupo pode mexer' : ''}</small></div><span class="ars-btns"><button type="button" class="btn" data-mr="abrir" data-id="${esc(m.id)}">📌 Abrir</button><button type="button" class="btn ghost" data-mr="mostrar" data-id="${esc(m.id)}">👁 Mostrar</button><button type="button" class="btn ghost" data-mr="apagarmural" data-id="${esc(m.id)}">Apagar</button></span></div>`).join('')}</div>` : ''}</section>`;
    }
    const pintar = () => { const p = document.querySelector('#sessionView .ctl-panel[data-panel="mural"]'); if (p && papel !== 'jogador')
        p.innerHTML = secao(); };
    const _rs = renderSession;
    // @ts-expect-error A função original é trocada de propósito por uma versão ampliada.
    renderSession = function () { _rs(); pintar(); };
    const cartaoMesa = () => { const L = papel === 'mestre' ? lista() : []; return L.length ? `<div class="mcard mc-painel mc-mural"><h3>Murais <small>${L.length}</small></h3><ul class="mc-lista">${L.map(m => `<li class="${EN.revelada(m) ? 'on' : ''}"><span>${esc(m.nome || 'Mural')}</span><button type="button" class="btn sm" data-mr="abrir" data-id="${esc(m.id)}">Abrir</button></li>`).join('')}</ul></div>` : ''; };
    const lugarNovo = () => { const p = tela.meio(); let x = Math.round(p[0]), y = Math.round(p[1]) - 40; while (M.cartoes.some(c => Math.abs(c.x - x) < 24 && Math.abs(c.y - y) < 24)) {
        x += 30;
        y += 30;
    } return { x, y }; };
    function porCartao(c) { M.cartoes.push(Object.assign({ id: uid(), txt: '', ent: '', img: '', cor: 'papel', ...lugarNovo() }, c)); const n = M.cartoes[M.cartoes.length - 1]; if (c.img && typeof Handouts !== 'undefined' && Handouts && !Handouts.gravar(() => M.cartoes.pop()))
        return; sel = { t: 'cartoes', id: n.id }; gravar(); barra(); desenhar(); painel(); }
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
        else if (a === 'puxar' && M) {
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
    let tEscrita = 0;
    function campo(ev) {
        const el = ev.target, d = el.dataset;
        if (!M)
            return;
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
        const v = el.type === 'checkbox' ? el.checked : el.value;
        if (x[k] === v && ev.type === 'input')
            return;
        x[k] = v;
        desenhar();
        if (k === 'seg' || x.t === 'img') {
            gravar(300);
            return;
        }
        clearTimeout(tEscrita);
        const t = sel.t;
        const manda = () => fazer(t === 'fios' ? { t: 'fio', id: x.id, a: x.a, b: x.b, rot: x.rot, cor: x.cor } : { t: 'nota', id: x.id, txt: x.txt, cor: x.cor });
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
    J.d.addEventListener('cancel', ev => { if (puxando) {
        ev.preventDefault();
        puxando = null;
        desenhar();
        painel();
    } });
    J.d.addEventListener('close', () => { if (J.aberta())
        return; M = null; tela = null; linhaId = null; sel = null; puxando = null; arrastando = false; pendente = null; J.d.innerHTML = ''; if (papel !== 'jogador' && document.body.dataset.view === 'sessao')
        pintar(); });
    addEventListener('mundo-voltou', () => lista().forEach(m => EN.atualizar(alvo(m))));
    return { cartaoMesa };
})();
