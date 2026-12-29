"use strict";
/* Lixeira e histórico da campanha (só do Mestre).
   Observa os dados da campanha a cada gravação: o que some de uma lista vai para a lixeira por 30 dias; o que muda ganha uma versão antiga guardada.
   Fica no IndexedDB deste navegador, e não na campanha, para não ocupar o espaço dela. Entradas apagadas da Biblioteca já têm lixeira própria (biblioteca.ts). */
const Lixeira = (function () {
    const DIAS = 30, POR_ITEM = 20, PAUSA = 10 * 60000, P = () => masterProfile();
    const TIPOS = {
        entradas: { n: 'Biblioteca', lista: () => (P().mundo && P().mundo.entradas) || [], nome: x => x.nome, lixo: false },
        npcs: { n: 'NPC', lista: () => P().npcs || [], nome: x => x.nome, voltar: (x, antes) => { if (typeof Fichas !== 'undefined' && Fichas)
                Fichas.npcSalvo(x, antes); } },
        mapas: { n: 'Mapa de batalha', lista: () => P().mapas || [], nome: x => x.nome },
        atlas: { n: 'Mapa do mundo', lista: () => P().atlas || [], nome: x => x.nome },
        sessoes: { n: 'Sessão', lista: () => P().sessoes || [], nome: x => `Sessão ${x.n}${x.titulo ? ' · ' + x.titulo : ''}` },
        eventos: { n: 'Acontecimento do calendário', lista: () => (P().calendario && P().calendario.eventos) || [], nome: x => x.titulo },
        murais: { n: 'Mural', lista: () => P().murais || [], nome: x => x.nome },
        handouts: { n: 'Handout', lista: () => P().handouts || [], nome: x => x.nome || x.titulo },
        linguas: { n: 'Língua', lista: () => P().linguas || [], nome: x => x.nome },
        capitulos: { n: 'Capítulo do livro', lista: () => (P().livro && P().livro.capitulos) || [], nome: x => x.titulo }
    };
    /* o que é de uma parte inativa (app.ts) continua guardado, mas não aparece */
    const visivel = (g) => !!TIPOS[g.t] && !INATIVAS.includes({ eventos: 'calendario', murais: 'mural' }[g.t] || '');
    /* imagens e controles internos não contam como mudança */
    const FORA = new Set(['img', 'bg', 'rev', 'entrega', 'mudou', 'updated', 'registro']);
    const texto = x => JSON.stringify(x, (k, v) => FORA.has(k) || (typeof v === 'string' && v.startsWith('data:')) ? undefined : v);
    const nomeDe = (t, x) => String(TIPOS[t].nome(x) || '').trim() || 'Sem nome';
    /* ---------- Banco do navegador ---------- */
    let banco = null;
    const abrirBanco = () => banco || (banco = new Promise((ok, nao) => {
        const r = indexedDB.open('gurps3e-guardados' + (/\/teste\//.test(location.pathname) ? '-teste' : ''), 1);
        r.onupgradeneeded = () => { ['lixo', 'versoes'].forEach(s => r.result.createObjectStore(s, { keyPath: 'k' }).createIndex('hid', 'hid')); };
        r.onsuccess = () => ok(r.result);
        r.onerror = () => nao(r.error);
    }));
    async function usar(loja, modo, f) { const b = await abrirBanco(); return new Promise((ok, nao) => { const t = b.transaction(loja, modo), r = f(t.objectStore(loja)); t.oncomplete = () => ok(r ? r.result : undefined); t.onerror = t.onabort = () => nao(t.error); }); }
    const por = (loja, x) => usar(loja, 'readwrite', s => s.put(x)), tirar = (loja, k) => usar(loja, 'readwrite', s => s.delete(k));
    const ler = async (loja) => ((await usar(loja, 'readonly', s => s.index('hid').getAll(hid()))) || []).sort((a, b) => b.em - a.em);
    const hid = () => { const p = P(); return p.hid || (p.hid = uid()); };
    /* ---------- Observar ---------- */
    const ONDE = ['mapas', 'sessoes', 'handouts'];
    function ligacoes(id) { const k = 'npc:' + id, out = []; ONDE.forEach(t => TIPOS[t].lista().forEach(x => { if (Array.isArray(x.fichas) && x.fichas.includes(k))
        out.push([t, x.id]); })); const e = TIPOS.entradas.lista().find(x => x.npc === id); if (e)
        out.push(['entradas', e.id]); return out; }
    let dono = null, base = new Map(), ultima = new Map(), rel = 0, falhou = false;
    const falha = () => { falhou = true; };
    function fotografar() { base = new Map(); dono = P(); Object.entries(TIPOS).forEach(([t, T]) => T.lista().forEach(x => { if (x && x.id)
        base.set(t + ':' + x.id, { t, x, s: texto(x), ligs: t === 'npcs' ? ligacoes(x.id) : undefined }); })); }
    function sumiram() {
        if (papel === 'jogador')
            return;
        if (dono !== P()) {
            fotografar();
            return;
        }
        const ha = new Set();
        Object.entries(TIPOS).forEach(([t, T]) => T.lista().forEach(x => {
            if (!x || !x.id)
                return;
            const k = t + ':' + x.id;
            ha.add(k);
            if (!base.has(k))
                base.set(k, { t, x, s: '', ligs: t === 'npcs' ? ligacoes(x.id) : undefined });
        })); // o que acabou de nascer já conta: mudaram() só passa quando as gravações param por um instante
        base.forEach((b, k) => { if (ha.has(k))
            return; base.delete(k); if (TIPOS[b.t].lixo === false)
            return; const em = Date.now(); por('lixo', { k: k + ':' + em, hid: hid(), t: b.t, id: b.x.id, nome: nomeDe(b.t, b.x), em, dado: JSON.parse(JSON.stringify(b.x)), ligs: b.ligs }).then(pintarSe).catch(falha); });
    }
    function mudaram() {
        if (papel === 'jogador')
            return;
        if (dono !== P()) {
            fotografar();
            return;
        }
        const agora = Date.now();
        Object.entries(TIPOS).forEach(([t, T]) => T.lista().forEach(x => {
            if (!x || !x.id)
                return;
            const k = t + ':' + x.id, b = base.get(k), s = texto(x);
            if (b && b.s !== s && b.s.length > 2 && agora - (ultima.get(k) || 0) > PAUSA) {
                ultima.set(k, agora);
                guardarVersao(t, x.id, JSON.parse(b.s));
            }
            base.set(k, { t, x, s, ligs: t === 'npcs' ? ligacoes(x.id) : undefined });
        }));
    }
    let conta = 0;
    async function guardarVersao(t, id, dado) { try {
        const em = Date.now();
        await por('versoes', { k: `${t}:${id}:${em}:${conta++}`, hid: hid(), t, id, nome: nomeDe(t, dado), em, dado });
        const V = (await ler('versoes')).filter(v => v.t === t && v.id === id);
        for (const v of V.slice(POR_ITEM))
            await tirar('versoes', v.k);
        pintarSe();
    }
    catch (e) {
        falha();
    } }
    const _ss = saveSession;
    // @ts-expect-error A função original é trocada de propósito por uma versão ampliada.
    saveSession = function () { _ss(); try {
        sumiram();
        clearTimeout(rel);
        rel = setTimeout(mudaram, 2500);
    }
    catch (e) {
        falha();
    } };
    addEventListener('pagehide', () => { try {
        clearTimeout(rel);
        mudaram();
    }
    catch (e) { } });
    setTimeout(() => { try {
        fotografar();
    }
    catch (e) { } ler('lixo').then(L => L.filter(x => Date.now() - x.em > DIAS * 864e5).forEach(x => tirar('lixo', x.k))).catch(falha); }, 0);
    /* ---------- Voltar atrás ---------- */
    function restaurar(g) {
        const p = P(), x = JSON.parse(JSON.stringify(g.dado));
        if (x.rev)
            x.rev = null;
        if (x.entrega)
            x.entrega = null;
        if (g.t === 'eventos') {
            if (!p.calendario) {
                toast('Crie o calendário antes.');
                return false;
            }
            p.calendario.eventos.push(x);
        }
        else if (g.t === 'capitulos') {
            if (!p.livro)
                p.livro = { capitulos: [] };
            (p.livro.capitulos || (p.livro.capitulos = [])).push(x);
        }
        else {
            if (!Array.isArray(p[g.t]))
                p[g.t] = [];
            p[g.t].push(x);
        }
        if (g.t === 'npcs')
            (g.ligs || []).forEach(([t, id]) => { const a = TIPOS[t].lista().find(y => y.id === id); if (!a)
                return; if (t === 'entradas') {
                if (!a.npc && !a.pj)
                    a.npc = g.id;
            }
            else if (!(a.fichas || (a.fichas = [])).includes('npc:' + g.id))
                a.fichas.push('npc:' + g.id); });
        try {
            localStorage.setItem(SESSION_KEY, JSON.stringify(sessionState));
        }
        catch (e) {
            const L = TIPOS[g.t].lista();
            L.splice(L.indexOf(x), 1);
            toast('Sem espaço no navegador para restaurar. Apague algo grande antes, como um mapa.');
            return false;
        }
        fotografar();
        saveSession();
        dispatchEvent(new Event('mundo-voltou'));
        return true;
    }
    async function voltar(g) {
        const x = TIPOS[g.t].lista().find(y => y.id === g.id);
        if (!x)
            return false;
        const antes = JSON.parse(texto(x));
        await guardarVersao(g.t, g.id, antes);
        const copia = JSON.parse(JSON.stringify(x));
        Object.keys(x).forEach(k => { if (!FORA.has(k) && !(k in g.dado) && !(typeof x[k] === 'string' && x[k].startsWith('data:')))
            delete x[k]; });
        // imagens de dentro (cartões do mural) não ficam na versão: voltam do que existe hoje
        const novo = JSON.parse(JSON.stringify(g.dado));
        if (Array.isArray(novo.cartoes) && Array.isArray(copia.cartoes))
            novo.cartoes.forEach(c => { const o = copia.cartoes.find(y => y.id === c.id); if (o && o.img)
                c.img = o.img; if (o && o.mini) {
                c.mini = o.mini;
                c.miniDe = o.miniDe;
            } });
        Object.assign(x, novo);
        if ('mudou' in copia)
            x.mudou = Date.now();
        const T = TIPOS[g.t];
        if (T.voltar)
            T.voltar(x, copia);
        fotografar();
        saveSession();
        dispatchEvent(new Event('mundo-voltou'));
        return true;
    }
    const NOMES = { nome: 'nome', texto: 'texto', notas: 'notas', campos: 'campos', titulo: 'título', resumo: 'resumo', sheet: 'ficha', pasta: 'pasta', tags: 'etiquetas', pinos: 'alfinetes', rotas: 'rotas', areas: 'áreas', cartoes: 'cartões', fios: 'fios', dic: 'dicionário', fichas: 'fichas ligadas', recompensas: 'recompensas', preparar: 'preparação', presentes: 'presentes', seg: 'segredos', tesouro: 'tesouro', ganchos: 'ganchos', data: 'data', tipo: 'tipo', ass: 'assinatura', lingua: 'língua', status: 'situação', mundo: 'data no mundo' };
    function diferenca(g) { const x = TIPOS[g.t].lista().find(y => y.id === g.id); if (!x)
        return ''; const a = JSON.parse(texto(x)), K = [...new Set([...Object.keys(a), ...Object.keys(g.dado)])].filter(k => !FORA.has(k) && JSON.stringify(a[k]) !== JSON.stringify(g.dado[k])); if (!K.length)
        return 'igual à de hoje'; const n = [...new Set(K.map(k => NOMES[k]).filter(Boolean))]; return n.length ? 'diferente em ' + n.join(', ') : 'diferente em ajustes'; }
    const quando = em => new Date(em).toLocaleString('pt-BR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }).replace(/\./g, '');
    /* ---------- A guia ---------- */
    const painel = () => document.querySelector('#sessionView .ctl-panel[data-panel="lixeira"]');
    let itemH = '', lixo = [], versoes = [], aberta = '';
    const previa = (g) => { const d = g.dado, t = [d.texto, d.resumo, d.notas].map(x => String(x || '').trim()).filter(Boolean).join('\n\n'); return t ? `<p class="li-previa">${esc(t.slice(0, 1500))}${t.length > 1500 ? '…' : ''}</p>` : '<p class="hint">Esta versão não tem texto para mostrar.</p>'; };
    function html() {
        const itens = new Map();
        versoes.forEach(v => { const k = v.t + ':' + v.id, x = TIPOS[v.t] && TIPOS[v.t].lista().find(y => y.id === v.id); if (!x)
            return; const i = itens.get(k) || { n: `${nomeDe(v.t, x)} (${TIPOS[v.t].n})`, q: 0 }; i.q++; itens.set(k, i); });
        if (!itens.has(itemH))
            itemH = '';
        const V = itemH ? versoes.filter(v => v.t + ':' + v.id === itemH) : [];
        return `<section class="block pf-sec"><header><h2>Lixeira</h2></header><p class="hint">O que você apaga fica aqui por ${DIAS} dias, neste navegador. As entradas da Biblioteca têm uma lixeira própria, na guia dela.</p>${falhou ? '<p class="hint">Este navegador não deixou guardar tudo. Em janela anônima, a lixeira não funciona.</p>' : ''}
      ${lixo.length ? `<div class="ars-lib">${lixo.filter(g => TIPOS[g.t]).map(g => `<div class="ars-row"><span class="ars-k">${esc(TIPOS[g.t].n.split(' ')[0])}</span><div><b>${esc(g.nome)}</b><small>${esc(TIPOS[g.t].n)} · apagado em ${quando(g.em)}</small></div><span class="ars-btns"><button type="button" class="btn" data-li="restaurar" data-k="${esc(g.k)}">Restaurar</button><button type="button" class="btn ghost" data-li="apagar" data-k="${esc(g.k)}">Apagar de vez</button></span></div>`).join('')}</div>` : '<p class="hint">A lixeira está vazia.</p>'}</section>
      <section class="block pf-sec"><header><h2>Histórico</h2></header><p class="hint">Quando algo muda, a versão anterior fica guardada neste navegador, até ${POR_ITEM} por item. As imagens não entram.</p>
      ${itens.size ? `<label class="mu-rot">Ver as versões de<select data-lif="item"><option value="">Escolha</option>${[...itens].map(([k, i]) => `<option value="${esc(k)}" ${k === itemH ? 'selected' : ''}>${esc(i.n)} · ${i.q}</option>`).join('')}</select></label>${V.length ? `<div class="ars-lib">${V.map(g => `<div class="ars-row"><div><b>${quando(g.em)}</b><small>${esc(diferenca(g))}</small></div><span class="ars-btns"><button type="button" class="btn ghost" data-li="ver" data-k="${esc(g.k)}" aria-expanded="${aberta === g.k}">Ler</button><button type="button" class="btn" data-li="voltar" data-k="${esc(g.k)}">Voltar a esta</button></span>${aberta === g.k ? previa(g) : ''}</div>`).join('')}</div>` : ''}` : '<p class="hint">Nenhuma versão guardada ainda.</p>'}</section>`;
    }
    const pintar = () => { const p = painel(); if (p)
        p.innerHTML = html(); };
    async function carregar() { try {
        [lixo, versoes] = (await Promise.all([ler('lixo'), ler('versoes')])).map(L => L.filter(visivel));
    }
    catch (e) {
        falha();
    } pintar(); }
    function pintarSe() { if (sessionState.master.ctab === 'lixeira' && document.body.dataset.view === 'sessao')
        carregar(); }
    const _rs = renderSession;
    // @ts-expect-error A função original é trocada de propósito por uma versão ampliada.
    renderSession = function () { _rs(); if (papel !== 'jogador' && sessionState.master.ctab === 'lixeira') {
        pintar();
        mudaram();
        carregar();
    } };
    document.addEventListener('click', async (ev) => {
        const b = ev.target.closest('[data-li]');
        if (!b || papel === 'jogador')
            return;
        const a = b.dataset.li, g = lixo.concat(versoes).find(x => x.k === b.dataset.k);
        if (!g)
            return;
        if (a === 'restaurar') {
            if (restaurar(g)) {
                await tirar('lixo', g.k);
                toast(`${g.nome} voltou para a campanha.`);
                renderSession();
            }
        }
        else if (a === 'apagar') {
            if (!armed(b, 'Confirmar'))
                return;
            await tirar('lixo', g.k);
            carregar();
        }
        else if (a === 'ver') {
            aberta = aberta === g.k ? '' : g.k;
            pintar();
        }
        else if (a === 'voltar') {
            if (!armed(b, 'Confirmar'))
                return;
            if (await voltar(g)) {
                toast('Versão recuperada. A de antes também ficou guardada.');
                renderSession();
            }
        }
    });
    document.addEventListener('change', ev => { if (ev.target.dataset && ev.target.dataset.lif === 'item') {
        itemH = ev.target.value;
        aberta = '';
        pintar();
    } });
    return { observar: mudaram };
})();
