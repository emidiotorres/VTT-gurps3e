"use strict";
/* Mapa do mundo: imagem ou papel em branco com alfinetes, rotas, áreas e escala. É outro tipo de mapa, sem hexes de combate.
   Mestre: fica em masterProfile().atlas. Tudo nasce escondido: só vai ao jogador o que tem "ver" ligado, e as notas do Mestre nunca vão.
   Viagem: distância do dia pela carga do personagem mais lento e pelo terreno (Módulo Básico, págs. 187 e 188). */
const MapaMundo = (function () {
    const EN = Entregas;
    if (!EN)
        return null;
    const CORES = { ouro: '#d9b45b', vermelho: '#c8452e', azul: '#4a86c5', verde: '#5a9a4a', roxo: '#8a62b8', preto: '#2a2320' };
    const ICONES = { '📍': 'Lugar', '🏰': 'Castelo', '🏠': 'Vila', '⛰': 'Montanha', '🌲': 'Floresta', '🌊': 'Água', '⚔': 'Batalha', '🐉': 'Perigo', '🗝': 'Segredo', '⚜': 'Capital', '🍺': 'Taverna', '🚪': 'Entrada' };
    const TERRENO = { medio: ['Médio: colinas suaves, floresta aberta', 1], bom: ['Bom: planície firme', 1.25], ruim: ['Ruim: colinas íngremes, floresta', .5], pessimo: ['Muito ruim: montanha, pântano, selva', .2], estrada: ['Estrada média ou boa', 1], estradaruim: ['Estrada muito ruim', 1 / 3] };
    const POR_DIA = [80, 65, 50, 35, 15], CARGA = ['sem carga', 'carga leve', 'carga média', 'carga pesada', 'carga muito pesada'];
    const lista = () => { const P = masterProfile(); if (!Array.isArray(P.atlas))
        P.atlas = []; return P.atlas; };
    const BI = () => (typeof Biblioteca !== 'undefined' && Biblioteca) || null, num = (n, c = 0) => n.toLocaleString('pt-BR', { maximumFractionDigits: c });
    const compr = (p) => p.slice(1).reduce((s, q, i) => s + Math.hypot(q[0] - p[i][0], q[1] - p[i][1]), 0);
    function maisLento() { let r = null; sessionState.master.chars.filter(c => !c.npc).forEach(c => { try {
        const o = sheetView(c.sheet).out, enc = Math.max(0, Math.min(4, +o.enc || 0));
        if (!r || enc > r.enc)
            r = { nome: sheetName(c.sheet), enc };
    }
    catch (e) { } }); return r; }
    const J = EN.janela('atlasDialog', 'Mapa do mundo');
    J.d.classList.add('mu-tela');
    let A = null, ler = false, linhaId = null, modo = 'mover', feito = [], sel = null, comoJogador = false, tela = null;
    const fora = new Set(), q = s => J.d.querySelector(s);
    const publica = (a) => ({ img: a.img, w: a.w, h: a.h, km: a.km, pinos: a.pinos.filter(p => p.ver).map(p => ({ id: p.id, x: p.x, y: p.y, nome: p.nome, cor: p.cor, i: p.i, texto: p.texto, ent: p.ent })), rotas: a.rotas.filter(r => r.ver).map(r => ({ id: r.id, nome: r.nome, pts: r.pts, cor: r.cor })), areas: a.areas.filter(r => r.ver).map(r => ({ id: r.id, nome: r.nome, pts: r.pts, cor: r.cor })) });
    const alvo = (a) => ({ pre: 'atl', id: a.id, nome: a.nome || 'Mapa do mundo', dono: a, conteudo: () => publica(a), aviso: 'Eles veem a imagem e só o que está marcado com “Os jogadores veem”. O que você mudar depois aparece para eles sozinho.' });
    const gravar = () => { saveSession(); if (A && !ler)
        EN.atualizar(alvo(A)); };
    const itemSel = () => A && sel ? A[sel.t].find(x => x.id === sel.id) || null : null;
    const cor = c => CORES[c] || CORES.ouro;
    const aparece = x => ler || !comoJogador || x.ver;
    /* ---------- Desenho ---------- */
    function desenhar() {
        const c = q('.at-chao');
        if (!c || !A)
            return;
        const s = sel && sel.id, tr = (r, t) => { const d = r.pts.map((p, i) => (i ? 'L' : 'M') + p[0] + ' ' + p[1]).join('') + (t === 'areas' ? 'Z' : ''), off = !ler && !r.ver; return `<path class="at-${t === 'areas' ? 'area' : 'rota'}${r.id === s ? ' on' : ''}${off ? ' off' : ''}" d="${d}" style="--c:${cor(r.cor)}"/><path class="at-toque${t === 'areas' ? ' cheio' : ''}" data-at="sel" data-t="${t}" data-id="${esc(r.id)}" d="${d}"/>`; };
        const areas = fora.has('areas') ? [] : A.areas.filter(aparece), rotas = fora.has('rotas') ? [] : A.rotas.filter(aparece), pinos = fora.has('pinos') ? [] : A.pinos.filter(aparece), meio = (p) => [p.reduce((a, b) => a + b[0], 0) / p.length, p.reduce((a, b) => a + b[1], 0) / p.length], lugar = (r) => r.pts[Math.floor(r.pts.length / 2)];
        const novo = feito.length ? `<path class="at-novo" d="${feito.map((p, i) => (i ? 'L' : 'M') + p[0] + ' ' + p[1]).join('')}${modo === 'area' ? 'Z' : ''}"/>` : '';
        c.querySelector('svg').innerHTML = areas.map(r => tr(r, 'areas')).join('') + rotas.map(r => tr(r, 'rotas')).join('') + novo;
        c.querySelector('.at-itens').innerHTML = feito.map(p => `<i class="at-pt" style="left:${p[0]}px;top:${p[1]}px"></i>`).join('') + areas.map(r => r.nome ? `<span class="at-rot area" style="left:${meio(r.pts)[0]}px;top:${meio(r.pts)[1]}px">${esc(r.nome)}</span>` : '').join('') + rotas.map(r => r.nome ? `<span class="at-rot" style="left:${lugar(r)[0]}px;top:${lugar(r)[1]}px">${esc(r.nome)}</span>` : '').join('')
            + pinos.map(p => `<button type="button" class="at-pino${p.id === s ? ' on' : ''}${!ler && !p.ver ? ' off' : ''}" data-pega data-at="sel" data-t="pinos" data-id="${esc(p.id)}" style="left:${p.x}px;top:${p.y}px;--c:${cor(p.cor)}" aria-label="${esc(p.nome || 'Alfinete')}"><i>${ICONES[p.i] ? p.i : '📍'}</i><b>${esc(p.nome)}</b></button>`).join('');
    }
    function viagemHtml(r) {
        if (!A.km)
            return '<p class="hint">Marque a escala do mapa para ver a distância e os dias de viagem.</p>';
        const km = compr(r.pts) * A.km, L = maisLento(), enc = L ? L.enc : 0, dia = POR_DIA[enc] * (TERRENO[r.ter] || TERRENO.medio)[1], d = km / dia;
        return `<p class="at-viagem"><b>${num(km, km < 20 ? 1 : 0)} km</b> · ${d < 1 ? 'menos de um dia' : `cerca de ${num(d, 1)} dia${d >= 1.95 ? 's' : ''}`} de viagem</p><p class="hint">${num(dia, 1)} km por dia, ${L ? `pelo mais lento do grupo: ${esc(L.nome)}, ${CARGA[L.enc]}` : 'para quem viaja sem carga'}. Chuva corta o ritmo pela metade fora das estradas médias ou boas.</p>`;
    }
    const opc = (o, v, f) => Object.keys(o).map(k => `<option value="${esc(k)}" ${k === v ? 'selected' : ''}>${esc(f(o[k], k))}</option>`).join('');
    const NCOR = { ouro: 'Dourado', vermelho: 'Vermelho', azul: 'Azul', verde: 'Verde', roxo: 'Roxo', preto: 'Preto' };
    function painel() {
        const p = q('.te-painel');
        if (!p || !A)
            return;
        const x = itemSel(), btX = '<button type="button" class="x te-x" data-at="limpar" aria-label="Fechar os detalhes">×</button>';
        if (!ler && ['rota', 'area', 'escala'].includes(modo)) {
            p.hidden = false;
            const e = modo === 'escala', min = modo === 'area' ? 3 : 2;
            p.innerHTML = `<h3>${e ? 'Escala do mapa' : modo === 'rota' ? 'Nova rota' : 'Nova área'}</h3><p>${e ? (feito.length < 2 ? 'Toque em dois pontos com distância conhecida.' : 'Quantos quilômetros há entre os dois pontos?') : `Toque no mapa para marcar o ${modo === 'rota' ? 'caminho' : 'contorno'}.`}</p>${e && feito.length === 2 ? '<label>Distância em km<input type="number" data-atkm min="0.1" step="any" inputmode="decimal"></label>' : ''}
        <div class="cl-row">${feito.length >= min ? '<button type="button" class="btn primary sm" data-at="concluir">Concluir</button>' : ''}${feito.length ? '<button type="button" class="btn sm" data-at="desfazer">Desfazer o ponto</button>' : ''}<button type="button" class="btn ghost sm" data-at="modo" data-v="mover">Cancelar</button></div>`;
            const i = q('[data-atkm]');
            if (i)
                i.focus();
            return;
        }
        p.hidden = !x;
        if (!x) {
            p.innerHTML = '';
            return;
        }
        if (ler) {
            const e = x.ent && BI() && BI().conhece(x.ent);
            p.innerHTML = `${btX}<h3>${esc(x.nome || 'Sem nome')}</h3>${x.texto ? `<p class="bi-texto">${esc(x.texto)}</p>` : ''}${sel.t === 'rotas' && A.km ? `<p>${num(compr(x.pts) * A.km)} km</p>` : ''}${e ? `<button type="button" class="btn sm" data-bi="ir" data-id="${esc(x.ent)}">📖 Abrir na Biblioteca</button>` : ''}`;
            return;
        }
        const pino = sel.t === 'pinos', ents = BI() ? BI().lista() : [], mapas = masterProfile().mapas || [], ent = ents.find(e => e.id === x.ent), mapa = mapas.find(m => m.id === x.mapa);
        p.innerHTML = `${btX}<h3>${pino ? 'Alfinete' : sel.t === 'rotas' ? 'Rota' : 'Área'}</h3><label>Nome<input data-atf="nome" value="${esc(x.nome)}" maxlength="80"></label>
      <label class="ctl-ck"><input type="checkbox" data-atf="ver" ${x.ver ? 'checked' : ''}> <span>Os jogadores veem</span></label>
      <div class="ho-dois"><label>Cor<select data-atf="cor">${opc(NCOR, x.cor, n => n)}</select></label>${pino ? `<label>Desenho<select data-atf="i">${opc(ICONES, x.i, (n, k) => k + ' ' + n)}</select></label>` : ''}</div>
      ${sel.t === 'rotas' ? `<label>Terreno<select data-atf="ter">${opc(TERRENO, x.ter || 'medio', n => n[0])}</select></label><div class="at-viag">${viagemHtml(x)}</div>` : ''}
      ${pino ? `<label>Entrada da Biblioteca<select data-atf="ent"><option value="">Nenhuma</option>${ents.map(e => `<option value="${esc(e.id)}" ${e.id === x.ent ? 'selected' : ''}>${esc(e.nome)}</option>`).join('')}</select></label>${mapas.length ? `<label>Mapa de batalha<select data-atf="mapa"><option value="">Nenhum</option>${mapas.map(m => `<option value="${esc(m.id)}" ${m.id === x.mapa ? 'selected' : ''}>${esc(m.nome)}</option>`).join('')}</select></label>` : ''}
        <label>O que os jogadores leem<textarea data-atf="texto" rows="3" maxlength="3000">${esc(x.texto)}</textarea></label>` : ''}
      <label>Nota só do Mestre<textarea data-atf="nota" rows="3" maxlength="3000">${esc(x.nota)}</textarea></label>
      <div class="cl-row">${ent ? `<button type="button" class="btn sm" data-bi="ler" data-id="${esc(ent.id)}">📖 Abrir a entrada</button>` : pino && BI() && x.nome.trim() ? '<button type="button" class="btn sm" data-at="criarent">＋ Criar na Biblioteca</button>' : ''}${mapa ? `<button type="button" class="btn sm" data-at="batalha" data-id="${esc(mapa.id)}">⬢ Abrir ${esc(mapa.nome)}</button>` : ''}<button type="button" class="btn ghost sm" data-at="apagar">Apagar</button></div>`;
    }
    function barra() {
        const b = q('.te-barra');
        if (!b || !A)
            return;
        const chip = (a, v, t, on) => `<button type="button" class="so-chip" data-at="${a}" data-v="${v}" aria-pressed="${on}">${t}</button>`;
        b.innerHTML = (ler ? '' : [['mover', '✋ Mover'], ['pino', '📍 Alfinete'], ['rota', '👣 Rota'], ['area', '⬡ Área'], ['escala', `📏 Escala${A.km ? '' : ' (falta)'}`]].map(([v, t]) => chip('modo', v, t, modo === v)).join('') + '<span class="mu-sep"></span>')
            + [['pinos', 'Alfinetes'], ['rotas', 'Rotas'], ['areas', 'Áreas']].filter(([k]) => A[k].length).map(([k, t]) => chip('camada', k, t, !fora.has(k))).join('') + (ler ? '' : chip('como', '', '👁 Como os jogadores veem', comoJogador) + `<button type="button" class="btn sm primary mu-dir" data-at="mostrar">👁 ${EN.revelada(A) ? 'Mostrado' : 'Mostrar aos jogadores'}</button>`);
        if (q('.te-palco'))
            q('.te-palco').dataset.modo = modo;
    }
    const tudo = () => { barra(); desenhar(); painel(); };
    function escolher(t, id) { sel = id ? { t, id } : null; desenhar(); painel(); }
    function abrir(a, leitura = false, linha = null) {
        const mesmo = J.aberta() && linha && linha === linhaId, onde = mesmo && tela ? tela.estado() : null;
        A = a;
        ler = leitura;
        linhaId = linha;
        modo = 'mover';
        feito = [];
        comoJogador = false;
        if (!mesmo) {
            sel = null;
            fora.clear();
        }
        else if (!itemSel())
            sel = null;
        J.abrir(`<div class="dlg-head">${ler ? `<h2 tabindex="-1" autofocus>${esc(a.nome || 'Mapa do mundo')}</h2>` : `<h2 class="mu-tit" tabindex="-1" autofocus>Mapa do mundo</h2><input class="mu-nome" data-atnome value="${esc(a.nome)}" maxlength="60" aria-label="Nome do mapa">`}<button type="button" class="x" data-at="fechar" aria-label="Fechar">×</button></div><div class="te-barra"></div>
      <div class="te-corpo"><div class="te-palco"><div class="te-mundo at-chao${a.img ? '' : ' papel'}" style="width:${a.w}px;height:${a.h}px">${a.img ? `<img src="${esc(a.img)}" alt="" draggable="false">` : ''}<svg viewBox="0 0 ${a.w} ${a.h}" width="${a.w}" height="${a.h}"></svg><div class="at-itens"></div></div>${TelaLivre.botoes}</div><aside class="te-painel mu-form" hidden></aside></div>`);
        tela = TelaLivre.ligar(q('.te-palco'), q('.at-chao'), { pode: el => !ler && modo === 'mover' && (!!sel && sel.id === el.dataset.id),
            arrastar(el, dx, dy) { const p = A.pinos.find(x => x.id === el.dataset.id); if (!p)
                return; p.x = Math.max(0, Math.min(A.w, p.x + dx)); p.y = Math.max(0, Math.min(A.h, p.y + dy)); el.style.left = p.x + 'px'; el.style.top = p.y + 'px'; }, soltar() { gravar(); },
            tocar(p, el) {
                const dentro = p[0] >= 0 && p[1] >= 0 && p[0] <= A.w && p[1] <= A.h, pt = [Math.round(p[0]), Math.round(p[1])];
                if (modo === 'mover' || ler) {
                    const s = el.closest('[data-at="sel"]');
                    escolher(s && s.dataset.t, s && (!sel || sel.id !== s.dataset.id) ? s.dataset.id : null);
                    return;
                }
                if (!dentro)
                    return;
                if (modo === 'pino') {
                    const n = { id: uid(), x: pt[0], y: pt[1], nome: '', cor: 'ouro', i: '📍', texto: '', nota: '', ent: '', mapa: '', ver: false };
                    A.pinos.push(n);
                    modo = 'mover';
                    sel = { t: 'pinos', id: n.id };
                    gravar();
                    tudo();
                    const i = q('[data-atf="nome"]');
                    if (i)
                        i.focus();
                    return;
                }
                if (modo === 'escala' && feito.length >= 2)
                    feito = [];
                feito.push(pt);
                desenhar();
                painel();
            } });
        tudo();
        if (onde)
            tela.voltar(onde);
        else
            requestAnimationFrame(() => { if (tela && A)
                tela.ver(0, 0, A.w, A.h, 1.6); });
    }
    EN.tipo('atl', { n: 'Mapa do mundo', i: '🧭', vendo: () => J.aberta() ? linhaId : null, fechar: () => J.fechar(), ver: (c, l) => abrir({ id: l.ent, nome: c.nome, img: String(c.img || '').startsWith('data:image/') ? c.img : '', w: +c.w || 1600, h: +c.h || 1000, km: +c.km || 0, pinos: c.pinos || [], rotas: c.rotas || [], areas: c.areas || [] }, true, l.id) });
    /* ---------- Criar e listar (guia Mapas) ---------- */
    function novo(img = '', w = 1600, h = 1000, nome = 'Mapa do mundo') { const L = lista(), a = { id: uid(), nome, img, w, h, km: 0, pinos: [], rotas: [], areas: [], rev: null }; L.push(a); if (typeof Handouts !== 'undefined' && Handouts && !Handouts.gravar(() => L.pop()))
        return; renderSession(); abrir(a); }
    async function deImagem(file) { const img = await Handouts.reduzir(file, 1700); if (!img)
        return; if (img.length > 1250000)
        toast('A imagem é grande. Se não der para mostrar aos jogadores, use uma menor.'); const i = new Image(); i.onload = () => novo(img, i.width, i.height, file.name.replace(/\.[^.]+$/, '').slice(0, 60)); i.src = img; }
    function secao() {
        const L = lista();
        return `<section class="block pf-sec at-camp"><header><h2>Mapas do mundo</h2></header><p class="hint">O mapa da região, com alfinetes, rotas, áreas e escala. A rota calcula os dias de viagem do grupo.</p>
      <div class="cl-row"><button type="button" class="btn primary" data-at="nova">＋ Novo mapa do mundo (imagem)</button><button type="button" class="btn" data-at="branco">＋ Em papel em branco</button></div>
      ${L.length ? `<div class="ars-lib">${L.map(a => `<div class="ars-row"><div><b>${esc(a.nome || 'Mapa do mundo')}</b><small>${EN.situacao(a)} · ${a.pinos.length} alfinete${a.pinos.length === 1 ? '' : 's'}</small></div><span class="ars-btns"><button type="button" class="btn" data-at="abrir" data-id="${esc(a.id)}">🧭 Abrir</button><button type="button" class="btn ghost" data-at="mostrar" data-id="${esc(a.id)}">👁 Mostrar</button><button type="button" class="btn ghost" data-at="apagarmapa" data-id="${esc(a.id)}">Apagar</button></span></div>`).join('')}</div>` : ''}</section>`;
    }
    const _rs = renderSession;
    // @ts-expect-error A função original é trocada de propósito por uma versão ampliada.
    renderSession = function () { _rs(); if (papel === 'jogador')
        return; const p = document.querySelector('#sessionView .ctl-panel[data-panel="mapas"]'); if (p)
        p.insertAdjacentHTML('beforeend', secao()); };
    const cartaoMesa = () => { const L = papel === 'mestre' ? lista() : []; return L.length ? `<div class="mcard mc-painel mc-atlas"><h3>Mapas do mundo <small>${L.length}</small></h3><ul class="mc-lista">${L.map(a => `<li class="${EN.revelada(a) ? 'on' : ''}"><span>${esc(a.nome)}</span><button type="button" class="btn sm" data-at="abrir" data-id="${esc(a.id)}">Abrir</button></li>`).join('')}</ul></div>` : ''; };
    document.addEventListener('click', async (ev) => {
        const b = ev.target.closest('[data-at]');
        if (!b || b.dataset.at === 'sel')
            return;
        const a = b.dataset.at, id = b.dataset.id, v = b.dataset.v, x = itemSel();
        if (a === 'fechar')
            J.fechar();
        else if (a === 'limpar')
            escolher(null, null);
        else if (a === 'camada') {
            if (fora.has(v))
                fora.delete(v);
            else
                fora.add(v);
            barra();
            desenhar();
        }
        else if (papel === 'jogador')
            return;
        else if (a === 'nova')
            pickFiles(false, f => { if (f[0])
                deImagem(f[0]); }, 'image/*');
        else if (a === 'branco')
            novo();
        else if (a === 'abrir') {
            const m = lista().find(y => y.id === id);
            if (m)
                abrir(m);
        }
        else if (a === 'mostrar') {
            const m = id ? lista().find(y => y.id === id) : A;
            if (m)
                EN.mostrar(alvo(m), () => { barra(); if (document.body.dataset.view === 'sessao')
                    renderSession(); });
        }
        else if (a === 'apagarmapa') {
            if (!armed(b, 'Confirmar'))
                return;
            const m = lista().find(y => y.id === id);
            if (!m || !await EN.recolher({ dono: m }))
                return;
            masterProfile().atlas = lista().filter(y => y !== m);
            saveSession();
            renderSession();
            toast('Foi para a lixeira.');
        }
        else if (!A)
            return;
        else if (a === 'modo') {
            modo = v;
            feito = [];
            if (v !== 'mover')
                sel = null;
            tudo();
        }
        else if (a === 'como') {
            comoJogador = !comoJogador;
            tudo();
        }
        else if (a === 'desfazer') {
            feito.pop();
            desenhar();
            painel();
        }
        else if (a === 'concluir') {
            if (modo === 'escala') {
                const km = parseFloat(String(q('[data-atkm]').value).replace(',', '.')), d = compr(feito);
                if (!(km > 0) || !d) {
                    toast('Escreva a distância em quilômetros.');
                    return;
                }
                A.km = km / d;
                toast('Escala marcada.');
            }
            else {
                const n = { id: uid(), nome: '', pts: feito, cor: modo === 'rota' ? 'vermelho' : 'azul', nota: '', ver: false }, t = modo === 'rota' ? 'rotas' : 'areas';
                if (t === 'rotas')
                    n.ter = 'medio';
                A[t].push(n);
                sel = { t, id: n.id };
            }
            feito = [];
            modo = 'mover';
            gravar();
            tudo();
        }
        else if (a === 'apagar') {
            if (!x || !armed(b, 'Confirmar'))
                return;
            A[sel.t] = A[sel.t].filter(y => y !== x);
            sel = null;
            gravar();
            tudo();
        }
        else if (a === 'criarent') {
            if (x && BI()) {
                x.ent = BI().nova('lugar', x.nome.trim());
                gravar();
                painel();
                toast(`${x.nome.trim()} está na Biblioteca. Só você vê, até revelar.`);
            }
        }
        else if (a === 'batalha') {
            J.fechar();
            const t = document.createElement('button');
            t.dataset.mapa = 'abrir';
            t.dataset.id = id;
            t.hidden = true;
            document.body.appendChild(t);
            t.click();
            t.remove();
        }
    });
    function campo(ev) { const el = ev.target; if (ler || !A)
        return; if (el.dataset.atnome !== undefined) {
        A.nome = el.value;
        gravar();
        return;
    } const k = el.dataset.atf, x = itemSel(); if (!k || !x)
        return; const v = el.type === 'checkbox' ? el.checked : el.value; if (x[k] === v)
        return; x[k] = v; gravar(); desenhar(); if (['ent', 'mapa', 'ter'].includes(k))
        painel(); }
    J.d.addEventListener('input', campo);
    J.d.addEventListener('change', campo);
    J.d.addEventListener('click', ev => { const b = ev.target.closest('[data-tl]'); if (!b || !tela)
        return; const a = b.dataset.tl; if (a === 'mais')
        tela.zoom(1.3);
    else if (a === 'menos')
        tela.zoom(1 / 1.3);
    else
        tela.ver(0, 0, A.w, A.h, 1.6); });
    J.d.addEventListener('keydown', ev => { if (ev.key === 'Enter' && ev.target.dataset.atkm !== undefined) {
        ev.preventDefault();
        const b = q('[data-at="concluir"]');
        if (b)
            b.click();
    } });
    J.d.addEventListener('cancel', ev => { if (!ler && modo !== 'mover') {
        ev.preventDefault();
        modo = 'mover';
        feito = [];
        tudo();
    } });
    J.d.addEventListener('close', () => { if (J.aberta())
        return; A = null; tela = null; linhaId = null; J.d.innerHTML = ''; if (papel !== 'jogador' && document.body.dataset.view === 'sessao')
        renderSession(); });
    addEventListener('mundo-voltou', () => lista().forEach(a => EN.atualizar(alvo(a))));
    return { cartaoMesa, usaEntrada: (id) => lista().filter(a => a.pinos.some(p => p.ent === id)).map(a => ({ id: a.id, nome: a.nome })) };
})();
