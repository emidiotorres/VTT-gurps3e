"use strict";
/* Handouts: cartas, cartazes e bilhetes que o Mestre monta na Campanha e mostra na tela dos jogadores.
   Mestre: ficam em masterProfile().handouts e, como NPCs e mapas, não vão no arquivo dos jogadores.
   Entrega: uma linha da tabela "entregas" (supabase/handouts.sql), que só quem recebeu consegue ler. Pelo canal da mesa passa só o id.
   Outra língua: quem não a lê recebe apenas o texto embaralhado; o original vai em "entregas_traducoes", só para quem lê. */
const Handouts = (function () {
    if (typeof Nuvem === 'undefined' || !Nuvem)
        return null;
    const HP = HandoutPapel, TV = new URLSearchParams(location.search).get('tv') === '1';
    const FALTA_SQL = 'Falta rodar o arquivo supabase/handouts.sql no Supabase para mostrar handouts aos jogadores.';
    const semTabela = e => !!e && /42P01|PGRST205|entregas/.test((e.code || '') + ' ' + (e.message || '')) && !/row-level/.test(e.message || '');
    const MV = () => (typeof MesaViva !== 'undefined' && MesaViva) || null;
    const sb = () => Cloud.client();
    const dlg = document.createElement('dialog');
    dlg.id = 'handoutDialog';
    dlg.setAttribute('aria-label', 'Handout');
    document.body.appendChild(dlg);
    const abrir = html => { dlg.innerHTML = html; if (!dlg.open) {
        if (dlg.showModal)
            dlg.showModal();
        else
            dlg.setAttribute('open', '');
    } };
    const fechar = () => { if (dlg.open)
        dlg.close(); };
    const cab = t => `<div class="dlg-head"><h2>${t}</h2><button type="button" class="x" data-ho="fechar" aria-label="Fechar">×</button></div>`;
    const textoDe = c => [c.titulo, c.texto, c.ass].map(x => String(x || '').trim()).filter(Boolean).join('\n\n');
    /* ---------- Ver um handout (todos) ---------- */
    let vendo = null, vendoNome = '';
    function ver(c, nome, extra = '') {
        vendo = c;
        vendoNome = nome;
        abrir(`${cab(esc(nome))}<div class="ho-ver"><canvas class="ho-cv" role="img" aria-label="${esc(nome)}"></canvas>${extra}
      <div class="cl-row"><button type="button" class="btn" data-ho="png">⬇ Baixar imagem</button><button type="button" class="btn ghost" data-ho="imprimir">🖨 Imprimir</button></div>
      <details class="ho-texto"><summary>Ler em texto</summary><p>${esc(textoDe(c)) || 'Sem texto.'}</p></details></div>`);
        dlg.scrollTop = 0;
        HP.desenhar(dlg.querySelector('canvas'), c);
    }
    const arquivo = n => 'handout-' + (norm(n).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'sem-nome') + '.png';
    async function png(c, nome) {
        const cv = document.createElement('canvas');
        await HP.desenhar(cv, c);
        cv.toBlob(b => { if (!b)
            return; const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = arquivo(nome); document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 2000); }, 'image/png');
    }
    async function imprimir(c) {
        const cv = document.createElement('canvas');
        await HP.desenhar(cv, c);
        const f = document.createElement('iframe');
        f.style.cssText = 'position:fixed;width:0;height:0;border:0;right:0;bottom:0';
        document.body.appendChild(f);
        f.contentDocument.write('<style>@page{margin:8mm}body{margin:0;text-align:center}img{max-width:100%;max-height:275mm}</style><img>');
        f.contentDocument.close();
        const i = f.contentDocument.querySelector('img');
        i.onload = () => { f.contentWindow.focus(); f.contentWindow.print(); setTimeout(() => f.remove(), 60000); };
        i.src = cv.toDataURL('image/jpeg', .92);
    }
    /* ---------- Línguas ---------- */
    const limpa = s => norm(s).replace(/\(.*?\)/g, '').trim();
    function linguasDe(sheet) {
        let L = (sheet && sheet.skills) || [];
        try {
            L = L.concat(sheetView(sheet).out.effState.skills || []);
        }
        catch (e) { }
        return L.filter(s => s.lang && s.spec).map(s => String(s.spec));
    }
    const conhece = (sheet, lingua) => !!limpa(lingua) && linguasDe(sheet).some(x => limpa(x) === limpa(lingua));
    const SILABAS = 'ae an ar ash bel dor el en er eth fa gal gor hir ia il im ka kel la lor mar mir na nor oth ra ren ri sha sil ta thal thir ul um ur va vel yn zar zu'.split(' ');
    /* troca cada palavra por outra sorteada (a mesma palavra vira sempre a mesma). O sorteio não é enviado: não dá para desfazer. */
    function embaralhador() {
        const mapa = new Map(), sort = n => { const a = new Uint32Array(1); crypto.getRandomValues(a); return a[0] % n; };
        return (t) => String(t || '').replace(/[\p{L}\p{N}]+/gu, p => {
            const k = p.toLowerCase();
            let v = mapa.get(k);
            if (!v) {
                v = '';
                while (v.length < k.length)
                    v += SILABAS[sort(SILABAS.length)];
                v = v.slice(0, Math.max(2, k.length + sort(3) - 1));
                mapa.set(k, v);
            }
            return p[0] !== p[0].toLowerCase() ? v[0].toUpperCase() + v.slice(1) : v;
        });
    }
    const conteudo = (h) => ({ modelo: h.modelo, titulo: h.titulo || '', texto: h.texto || '', ass: h.ass || '', letra: h.letra, lacre: h.lacre, sinal: h.sinal || '', mancha: h.mancha, img: h.img || '', semente: h.semente });
    /* língua inventada pelo Mestre (linguas.ts): sai com as palavras dela; as outras, com palavras sorteadas */
    const LG = () => (typeof Linguas !== 'undefined' && Linguas) || null;
    function cifrar(h) { const f = (LG() && LG().tradutor(h.lingua)) || embaralhador(), c = conteudo(h); return Object.assign(c, { titulo: f(c.titulo), texto: f(c.texto), ass: f(c.ass), cifrado: true }); }
    /* ================= Mestre ================= */
    const lista = () => { const P = masterProfile(); if (!Array.isArray(P.handouts))
        P.handouts = []; return P.handouts; };
    const nomeDe = h => (h.nome || '').trim() || (h.titulo || '').trim() || HP.MODELOS[h.modelo].n;
    const entregue = h => h.entrega && h.entrega.c === Nuvem.campanhaMestre ? h.entrega : null;
    let sel = null, naTV = null;
    const atual = () => lista().find(h => h.id === sel) || null;
    function novo(modelo) {
        const M = HP.MODELOS[modelo];
        const h = { id: uid(), nome: '', modelo, titulo: M.ex.titulo, texto: M.ex.texto, ass: M.ex.ass, letra: M.letra, lacre: modelo === 'carta' ? 'vermelho' : 'nenhum', sinal: '', mancha: 'nenhuma', img: '', lingua: '',
            semente: Math.floor(Math.random() * 2147483647) + 1, mudou: Date.now(), entrega: null };
        lista().push(h);
        sel = h.id;
        saveSession();
        renderSession();
    }
    // imagem ocupa espaço: grava na hora para saber se o navegador aceitou
    function gravar(desfazer) {
        try {
            localStorage.setItem(SESSION_KEY, JSON.stringify(sessionState));
            saveSession();
            return true;
        }
        catch (e) {
            desfazer();
            toast('Sem espaço no navegador para esta imagem. Use uma menor ou apague mapas e handouts antigos.');
            return false;
        }
    }
    /* reduz uma imagem para caber na campanha; null se o navegador não a abre */
    const reduzir = (file, lado = 800, fundo = '#fff') => new Promise(ok => {
        const url = URL.createObjectURL(file), img = new Image();
        img.onerror = () => { URL.revokeObjectURL(url); toast('Não consegui abrir essa imagem.'); ok(null); };
        img.onload = () => {
            const k = Math.min(1, lado / Math.max(img.width, img.height)), c = document.createElement('canvas'), g = c.getContext('2d');
            c.width = Math.max(1, Math.round(img.width * k));
            c.height = Math.max(1, Math.round(img.height * k));
            g.fillStyle = fundo;
            g.fillRect(0, 0, c.width, c.height);
            g.drawImage(img, 0, 0, c.width, c.height);
            URL.revokeObjectURL(url);
            ok(c.toDataURL('image/jpeg', .76));
        };
        img.src = url;
    });
    async function porImagem(h, file) { const n = await reduzir(file, 800, h.modelo === 'terminal' ? '#071a24' : '#fff'); if (!n)
        return; const antes = h.img; h.img = n; h.mudou = Date.now(); gravar(() => { h.img = antes; }); renderSession(); }
    const opcoes = (o, v) => Object.entries(o).map(([k, x]) => `<option value="${k}" ${k === v ? 'selected' : ''}>${esc(typeof x === 'string' ? x : x.n || x[0])}</option>`).join('');
    /* "Bran", "Bran e Ilsa", "Bran, Ilsa e mais 2" */
    const juntar = (N) => N.length < 2 ? N[0] || '' : N.length < 4 ? N.slice(0, -1).join(', ') + ' e ' + N[N.length - 1] : `${N.slice(0, 2).join(', ')} e mais ${N.length - 2}`;
    const nomeDoMembro = m => (m.ficha && m.ficha.nome) || m.nome || 'Jogador';
    const aQuem = e => !e.para ? 'a todos' : e.nomes && e.nomes.length ? 'só a ' + juntar(e.nomes) : `a ${e.para.length} jogador${e.para.length === 1 ? '' : 'es'}`;
    function situacao(h) {
        const e = entregue(h);
        if (!e)
            return 'só você vê';
        return `<span class="nv-on">mostrado ${esc(aQuem(e))}</span>${h.mudou > e.em ? ' · mudou depois' : ''}`;
    }
    function linguasConhecidas() {
        const s = new Set((DB.yrthLanguages || []).map(x => x.n).filter(n => !/^Línguas/.test(n)));
        if (LG())
            LG().nomes().forEach(n => s.add(n));
        sessionState.master.chars.forEach(c => linguasDe(c.sheet).forEach(l => s.add(l.replace(/\s*\(.*?\)/g, '').trim())));
        return [...s].filter(Boolean).sort((a, b) => a.localeCompare(b));
    }
    function editorHtml(h) {
        const campo = (k, l, x = '') => `<label>${l}<input data-hof="${k}" value="${esc(h[k] || '')}" ${x}></label>`;
        return `<div class="mcard ho-ed"><div class="ho-form">
        ${campo('nome', 'Nome para você (o jogador não vê)', 'maxlength="80" placeholder="Ex.: Carta do traidor"')}
        <div class="ho-dois"><label>Papel<select data-hof="modelo">${opcoes(HP.MODELOS, h.modelo)}</select></label><label>Letra<select data-hof="letra">${opcoes(HP.LETRAS, h.letra)}</select></label></div>
        ${campo('titulo', 'Título no papel', 'maxlength="90"')}
        <label>Texto<textarea data-hof="texto" rows="9" maxlength="6000">${esc(h.texto)}</textarea></label>
        ${campo('ass', 'Assinatura', 'maxlength="80"')}
        <div class="ho-dois"><label>Lacre<select data-hof="lacre">${opcoes(HP.LACRES, h.lacre)}</select></label>${campo('sinal', 'Letra no lacre', 'maxlength="2" placeholder="vazio = estrela"')}</div>
        <label>Manchas<select data-hof="mancha">${opcoes(HP.MANCHAS, h.mancha)}</select></label>
        ${campo('lingua', 'Língua', 'maxlength="60" list="hoLinguas" placeholder="Vazio = todos leem"')}<datalist id="hoLinguas">${linguasConhecidas().map(l => `<option value="${esc(l)}">`).join('')}</datalist>
        <p class="hint">Com uma língua, só lê quem a tem na ficha ou quem você marcar. Os outros veem o texto embaralhado.</p>
        <div class="cl-row"><button type="button" class="btn" data-ho="img">🖼 ${h.img ? 'Trocar a imagem' : 'Pôr uma imagem'}</button>${h.img ? '<button type="button" class="btn ghost" data-ho="imgdel">Tirar a imagem</button>' : ''}</div></div>
      <div class="ho-previa"><canvas class="ho-cv" id="hoPrevia" role="img" aria-label="Como o handout fica"></canvas>
        <div class="cl-row"><button type="button" class="btn primary" data-ho="entregar" data-id="${esc(h.id)}">👁 Mostrar a…</button><button type="button" class="btn" data-ho="ver" data-id="${esc(h.id)}">Tela cheia</button>
          <button type="button" class="btn ghost" data-ho="copiar">Duplicar</button><button type="button" class="btn ghost" data-ho="apagar">Apagar</button></div></div></div>`;
    }
    function secaoHtml() {
        const L = lista(), h = atual();
        return `<section class="block pf-sec ho-camp"><header><h2>Handouts</h2></header>
      <p class="hint">Cartas, cartazes e bilhetes para mostrar na tela dos jogadores. Escolha um papel para começar.</p>
      <div class="cl-row ho-novos">${Object.entries(HP.MODELOS).map(([k, m]) => `<button type="button" class="btn ghost" data-ho="novo" data-v="${k}">＋ ${esc(m.n)}</button>`).join('')}</div>
      ${L.length ? `<div class="ars-lib">${L.map(x => `<div class="ars-row${x.id === sel ? ' ho-on' : ''}"><span class="ars-k">${esc(HP.MODELOS[x.modelo].n.split(' ')[0])}</span><div><b>${esc(nomeDe(x))}</b><small>${situacao(x)}${x.lingua ? ' · em ' + esc(x.lingua) : ''}</small></div>
        <span class="ars-btns"><button type="button" class="btn" data-ho="entregar" data-id="${esc(x.id)}">👁 Mostrar a…</button><button type="button" class="btn ghost" data-ho="editar" data-id="${esc(x.id)}">${x.id === sel ? 'Fechar' : '✎ Editar'}</button></span></div>`).join('')}</div>` : ''}
      ${h ? editorHtml(h) : ''}</section>`;
    }
    let tPrevia = null;
    const previa = () => { clearTimeout(tPrevia); tPrevia = setTimeout(() => { const cv = $('hoPrevia'), h = atual(); if (cv && h)
        HP.desenhar(cv, conteudo(h)); }, 90); };
    const _rs = renderSession;
    // @ts-expect-error A função original é trocada de propósito por uma versão ampliada.
    renderSession = function () {
        _rs();
        if (papel === 'jogador')
            return;
        const p = document.querySelector('#sessionView .ctl-panel[data-panel="handouts"]');
        if (!p)
            return;
        p.innerHTML = secaoHtml();
        previa();
    };
    /* ---------- Mestre: mostrar ---------- */
    let entregando = null, paraTodos = true;
    /* "Todos" ou "Só algumas pessoas": os nomes ficam sempre à mão, e desmarcar um em "Todos" já passa para "Só algumas" */
    function escolha() {
        const q = (s) => [...dlg.querySelectorAll(s)], C = q('[data-hopara]'), M = C.filter(x => x.checked), b = dlg.querySelector('[data-ho="mandar"]');
        if (!b)
            return;
        q('[data-ho="para"]').forEach(x => { const on = (x.dataset.v === 'todos') === paraTodos; x.setAttribute('aria-pressed', String(on)); x.setAttribute('aria-selected', String(on)); });
        q('[data-hole]').forEach(x => { x.disabled = !paraTodos && !M.some(y => y.dataset.hopara === x.dataset.hole); });
        const t = $('hoTV');
        t.disabled = !paraTodos;
        if (!paraTodos)
            t.checked = false;
        $('hoAviso').textContent = paraTodos ? 'Quem entrar na campanha depois também vai ver.' : 'Os outros não recebem nada, nem aviso. A TV da mesa também não mostra.';
        b.disabled = !paraTodos && !M.length;
        b.textContent = paraTodos ? '👁 Mostrar a todos' : M.length ? '👁 Mostrar só a ' + juntar(M.map(x => x.dataset.nome)) : 'Escolha quem vai ver';
    }
    const fichaDe = m => { const c = sessionState.master.chars.find(x => x.membro === m.user_id); return (c && c.sheet) || (m.ficha && m.ficha.dados) || null; };
    async function janelaEntregar(id) {
        const h = lista().find(x => x.id === id);
        if (!h)
            return;
        entregando = id;
        if (!Nuvem.campanhaMestre) {
            abrir(`${cab('Mostrar aos jogadores')}<div class="cl-body"><p>Para o handout abrir na tela dos jogadores, a campanha precisa estar na nuvem.</p>
      <p class="hint">Entre na sua conta e salve a campanha em Campanha › Personagens e NPCs. Sem isso, você ainda pode abrir em tela cheia, baixar a imagem ou imprimir.</p>
      <div class="cl-row"><button type="button" class="btn primary" data-ho="ver" data-id="${esc(id)}">Abrir em tela cheia</button></div></div>`);
            return;
        }
        abrir(`${cab('Mostrar aos jogadores')}<div class="cl-body"><p class="hint">Carregando os jogadores…</p></div>`);
        await Nuvem.carregarMembros();
        if (!dlg.open || entregando !== id)
            return;
        const L = Nuvem.membros, e = entregue(h), on = MV() ? MV().online() : new Set(), todos = !e || !e.para;
        paraTodos = todos;
        const linhas = L.map(m => {
            const nome = nomeDoMembro(m), sabe = conhece(fichaDe(m), h.lingua), le = sabe || !!(e && (e.leem || []).includes(m.user_id));
            return `<div class="ho-quem"><label class="ctl-ck"><input type="checkbox" data-hopara="${esc(m.user_id)}" data-nome="${esc(nome)}" ${todos || e.para.includes(m.user_id) ? 'checked' : ''}> <span><b>${esc(nome)}</b><small>${m.nome ? esc(m.nome) : ''}${on.has(m.user_id) ? ' · <span class="nv-on">● online</span>' : ''}</small></span></label>
        ${h.lingua ? `<label class="ctl-ck ho-le"><input type="checkbox" data-hole="${esc(m.user_id)}" ${le ? 'checked' : ''}> lê${sabe ? ' (está na ficha)' : ''}</label>` : ''}</div>`;
        }).join('');
        abrir(`${cab('Mostrar aos jogadores')}<div class="cl-body"><p><b>${esc(nomeDe(h))}</b>${h.lingua ? ` · escrito em <b>${esc(h.lingua)}</b>` : ''}</p>
      <div class="seg ho-para" role="group" aria-label="Quem vai ver"><button type="button" data-ho="para" data-v="todos">Todos</button><button type="button" data-ho="para" data-v="alguns" ${L.length ? '' : 'disabled'}>Só algumas pessoas</button></div>
      <p class="hint" id="hoAviso"></p>
      ${linhas || '<p class="hint">Ninguém entrou na campanha ainda.</p>'}
      ${h.lingua ? '<p class="hint">Marque “lê” para liberar a tradução. Dá para voltar aqui e marcar depois de um teste.</p>' : ''}
      <label class="ctl-ck"><input type="checkbox" id="hoTV" ${todos ? '' : 'disabled'}> <span>Abrir também na tela da TV${h.lingua ? ' (embaralhado)' : ''}</span></label>
      <div class="cl-row"><button type="button" class="btn primary" data-ho="mandar">👁 Mostrar</button>${e ? '<button type="button" class="btn ghost" data-ho="recolher">Recolher dos jogadores</button>' : ''}</div></div>`);
        escolha();
    }
    async function mandar(b) {
        const h = lista().find(x => x.id === entregando), camp = Nuvem.campanhaMestre;
        if (!h || !camp)
            return;
        const q = (s) => [...dlg.querySelectorAll(s)], todos = paraTodos, tv = todos && $('hoTV').checked;
        const para = todos ? null : q('[data-hopara]:checked').map(x => x.dataset.hopara);
        if (para && !para.length) {
            toast('Escolha pelo menos um jogador.');
            return;
        }
        const leem = h.lingua ? q('[data-hole]:checked').map(x => x.dataset.hole).filter(u => !para || para.includes(u)) : [];
        b.disabled = true;
        try {
            const c = await sb(), em = Date.now(), pub = h.lingua ? cifrar(h) : conteudo(h);
            const r = await c.from('entregas').upsert({ campanha_id: camp, handout: h.id, para, conteudo: pub, atualizado_em: new Date(em).toISOString() }, { onConflict: 'campanha_id,handout' }).select('id').single();
            if (r.error)
                throw r.error;
            const id = r.data.id;
            const d = await c.from('entregas_traducoes').delete().eq('entrega_id', id);
            if (d.error)
                throw d.error;
            if (leem.length) {
                const t = await c.from('entregas_traducoes').insert(leem.map(u => ({ entrega_id: id, user_id: u, textos: { titulo: h.titulo || '', texto: h.texto || '', ass: h.ass || '', lingua: h.lingua } })));
                if (t.error)
                    throw t.error;
            }
            h.entrega = { c: camp, id, para, leem, em, nomes: para ? q('[data-hopara]:checked').map(x => x.dataset.nome) : [] };
            saveSession();
            const vivo = MV() && MV().mandar('handout', { id, tv });
            if (tv)
                naTV = vivo ? id : null;
            fechar();
            repintar();
            const so = para ? ' só a ' + juntar(h.entrega.nomes) : '';
            toast(vivo ? `Mostrado${so}. Abre na hora para quem está conectado; quem estiver fora vê depois, em “Meus achados”.` : `Entregue${so}. Aparece em “Meus achados” quando entrarem.`);
        }
        catch (e) {
            b.disabled = false;
            toast(semTabela(e) ? FALTA_SQL : 'Não consegui mostrar agora: ' + ((e && e.message) || 'sem conexão'));
        }
    }
    async function recolher(h) {
        const e = entregue(h);
        if (!e)
            return true;
        try {
            const c = await sb(), r = await c.from('entregas').delete().eq('id', e.id);
            if (r.error)
                throw r.error;
        }
        catch (x) {
            toast('Não consegui recolher agora: ' + ((x && x.message) || 'sem conexão'));
            return false;
        }
        h.entrega = null;
        saveSession();
        if (naTV === e.id)
            naTV = null;
        if (MV())
            MV().mandar('handout', { id: e.id, fim: true });
        return true;
    }
    function repintar() { const v = document.body.dataset.view; if (v === 'sessao')
        renderSession();
    else if (v === 'mesa')
        renderMesa();
    else if (v === 'inicio')
        setView('inicio'); }
    /* ================= Jogador e TV ================= */
    const VISTOS = 'gurps3e.handouts.vistos';
    let achados = [], achadosDe = null, abertoId = null;
    const vistos = () => { try {
        return JSON.parse(localStorage.getItem(VISTOS)) || {};
    }
    catch (e) {
        return {};
    } };
    const visto = a => vistos()[a.id] === a.atualizado_em;
    const campanhaMinha = () => { const j = Nuvem.campanhaJogador; return j ? j.id : null; };
    async function carregar() {
        const id = campanhaMinha();
        if (TV)
            return;
        if (!id) {
            if (achados.length) {
                achados = [];
                repintarJogador();
            }
            achadosDe = null;
            return;
        }
        try {
            const c = await sb(), r = await c.from('entregas').select('id,handout,atualizado_em,titulo:conteudo->>titulo,modelo:conteudo->>modelo,cifrado:conteudo->>cifrado').eq('campanha_id', id).order('atualizado_em', { ascending: false });
            if (r.error || campanhaMinha() !== id)
                return;
            let L = (r.data || []).filter(a => !/^[a-z]{3}:/.test(String(a.handout))); // o resto é da Biblioteca (biblioteca.ts) e do mundo (entregas.ts)
            if (L.some(a => a.cifrado)) { // os que o personagem lê aparecem com o título de verdade
                const t = await c.from('entregas_traducoes').select('entrega_id,titulo:textos->>titulo').eq('user_id', Cloud.user.id);
                L = L.map(a => { const x = (t.data || []).find(y => y.entrega_id === a.id); return x ? Object.assign({}, a, { titulo: x.titulo }) : a; });
            }
            const antes = JSON.stringify(achados);
            achados = L;
            achadosDe = id;
            if (JSON.stringify(achados) !== antes)
                repintarJogador();
        }
        catch (e) { }
    }
    function repintarJogador() {
        if (papel !== 'jogador')
            return;
        const f = document.activeElement, v = document.body.dataset.view;
        if (f && /TEXTAREA|INPUT/.test(f.tagName) && !dlg.contains(f))
            return;
        if (v === 'mesa')
            renderMesa();
        else if (v === 'inicio')
            setView('inicio');
    }
    async function abrirAchado(id) {
        try {
            const c = await sb(), r = await c.from('entregas').select('id,atualizado_em,conteudo').eq('id', id).maybeSingle();
            if (r.error)
                throw r.error;
            if (!r.data)
                return false; // não é para mim (ou foi recolhido)
            let ct = r.data.conteudo, extra = '';
            if (ct.cifrado) {
                const t = await c.from('entregas_traducoes').select('textos').eq('entrega_id', id).eq('user_id', Cloud.user.id).maybeSingle();
                if (t.data) {
                    ct = Object.assign({}, ct, t.data.textos);
                    extra = `<p class="hint">Está em ${esc(t.data.textos.lingua)}, e o seu personagem lê.</p>`;
                }
                else
                    extra = '<p class="hint">O seu personagem não lê esta língua.</p>';
            }
            const v = vistos();
            v[id] = r.data.atualizado_em;
            try {
                localStorage.setItem(VISTOS, JSON.stringify(v));
            }
            catch (e) { }
            abertoId = id;
            ver(ct, tituloDe({ titulo: ct.titulo, modelo: ct.modelo }), extra);
            return true;
        }
        catch (e) {
            toast('Não consegui abrir agora. Confira a internet.');
            return false;
        }
    }
    const tituloDe = a => (a.titulo || '').trim() || (HP.MODELOS[a.modelo] || HP.MODELOS.carta).n;
    async function naTelaDaTV(id) {
        const c = await sb(), r = await c.from('entregas').select('para,conteudo').eq('id', id).maybeSingle();
        if (!r.data || r.data.para)
            return; // na TV, só o que é para todos
        abertoId = id;
        abrir('<canvas class="ho-cv" role="img" aria-label="Handout"></canvas>');
        await HP.desenhar(dlg.querySelector('canvas'), r.data.conteudo);
    }
    /* aviso que chega pelo canal da mesa: só o id. Quem não recebeu não consegue ler a linha. */
    async function chegou(p, como) {
        if (!p || typeof p.id !== 'string' || como === 'mestre')
            return;
        if (p.fim || p.tvfim) {
            if (abertoId === p.id && (p.fim || como === 'tv')) {
                fechar();
                abertoId = null;
            }
            if (p.fim)
                await carregar();
            return;
        }
        if (como === 'tv') {
            if (p.tv)
                naTelaDaTV(p.id);
            return;
        }
        await carregar();
        if (!achados.some(a => a.id === p.id)) {
            if (abertoId === p.id) {
                fechar();
                abertoId = null;
            }
            return;
        } // agora é só para outras pessoas
        const ocupado = [...document.querySelectorAll('dialog[open]')].some(d => d !== dlg);
        if (ocupado)
            toast('✉ O Mestre mostrou algo. Está em “Meus achados”.');
        else
            await abrirAchado(p.id);
        repintarJogador();
    }
    function achadosHtml() {
        if (!campanhaMinha() || achadosDe !== campanhaMinha() || !achados.length)
            return '';
        return `<ul class="mc-lista">${achados.map(a => `<li class="${visto(a) ? '' : 'on'}"><span>${esc(tituloDe(a))}${visto(a) ? '' : ' <small class="ho-novo">novo</small>'}</span><button type="button" class="btn sm" data-ho="achado" data-id="${esc(a.id)}">Abrir</button></li>`).join('')}</ul>`;
    }
    /* cartão na gaveta da Mesa (mesa-centro.ts) e no Início (painel.ts) */
    function cartaoMesa() {
        if (papel === 'mestre') {
            const L = lista();
            return `<div class="mcard mc-painel mc-hand"><h3>Handouts <small>${L.length}</small></h3>
        ${naTV ? '<div class="cl-row"><button type="button" class="btn sm" data-ho="tvfim">📺 Tirar da TV</button></div>' : ''}
        ${L.length ? `<ul class="mc-lista">${L.map(h => `<li class="${entregue(h) ? 'on' : ''}"><span>${esc(nomeDe(h))}${entregue(h) ? ` <small>mostrado ${esc(aQuem(entregue(h)))}</small>` : ''}</span><button type="button" class="btn sm" data-ho="entregar" data-id="${esc(h.id)}">👁 Mostrar a…</button></li>`).join('')}</ul>` : '<p class="hint">Monte cartas e bilhetes em Campanha → Handouts.</p>'}</div>`;
        }
        const h = papel === 'jogador' ? achadosHtml() : '';
        return h ? `<div class="mcard mc-painel mc-hand"><h3>Meus achados <small>${achados.length}</small></h3>${h}</div>` : '';
    }
    const inicioHtml = () => { const h = achadosHtml(); return h ? `<h3 class="ho-h3">Meus achados</h3>${h}` : ''; };
    const temNovo = () => achadosDe === campanhaMinha() && achados.some(a => !visto(a));
    /* ---------- Cliques e campos ---------- */
    dlg.addEventListener('close', () => { abertoId = null; entregando = null; vendo = null; repintarJogador(); });
    document.addEventListener('click', async (ev) => {
        const b = ev.target.closest('[data-ho]');
        if (!b)
            return;
        const a = b.dataset.ho, id = b.dataset.id, h = atual();
        if (a === 'fechar')
            fechar();
        else if (a === 'png') {
            if (vendo)
                png(vendo, vendoNome);
        }
        else if (a === 'imprimir') {
            if (vendo)
                imprimir(vendo);
        }
        else if (a === 'achado')
            abrirAchado(id);
        else if (a === 'novo')
            novo(b.dataset.v);
        else if (a === 'editar') {
            sel = sel === id ? null : id;
            renderSession();
        }
        else if (a === 'ver') {
            const x = lista().find(y => y.id === id);
            if (x)
                ver(conteudo(x), nomeDe(x));
        }
        else if (a === 'entregar')
            janelaEntregar(id);
        else if (a === 'para') {
            const t = b.dataset.v === 'todos';
            if (t !== paraTodos) {
                paraTodos = t;
                dlg.querySelectorAll('[data-hopara]').forEach(x => { x.checked = t; });
                escolha();
            }
        }
        else if (a === 'mandar')
            mandar(b);
        else if (a === 'recolher') {
            const x = lista().find(y => y.id === entregando);
            b.disabled = true;
            if (x && await recolher(x)) {
                fechar();
                repintar();
                toast('Recolhido. Os jogadores não veem mais.');
            }
            else
                b.disabled = false;
        }
        else if (a === 'tvfim') {
            if (MV())
                MV().mandar('handout', { id: naTV, tvfim: true });
            naTV = null;
            renderMesa();
        }
        else if (!h)
            return;
        else if (a === 'img')
            pickFiles(false, f => { if (f[0])
                porImagem(h, f[0]); }, 'image/*');
        else if (a === 'imgdel') {
            h.img = '';
            h.mudou = Date.now();
            saveSession();
            renderSession();
        }
        else if (a === 'copiar') {
            const n = Object.assign(JSON.parse(JSON.stringify(h)), { id: uid(), nome: nomeDe(h) + ' (cópia)', entrega: null });
            lista().push(n);
            if (gravar(() => lista().pop()))
                sel = n.id;
            renderSession();
        }
        else if (a === 'apagar') {
            if (!armed(b, 'Confirmar'))
                return;
            if (!await recolher(h))
                return;
            masterProfile().handouts = lista().filter(x => x.id !== h.id);
            sel = null;
            saveSession();
            renderSession();
        }
    });
    function campo(ev) {
        const el = ev.target, k = el.dataset && el.dataset.hof, h = atual();
        if (el.dataset && el.dataset.hopara !== undefined) {
            if (ev.type === 'change') {
                paraTodos = false;
                escolha();
            }
            return;
        }
        if (!k || !h || h[k] === el.value)
            return;
        if (k === 'modelo') { // os textos de exemplo e a letra acompanham o papel, se não foram mexidos
            const M0 = HP.MODELOS[h.modelo], M1 = HP.MODELOS[el.value];
            ['titulo', 'texto', 'ass'].forEach(c => { if (h[c] === M0.ex[c])
                h[c] = M1.ex[c]; });
            if (h.letra === M0.letra)
                h.letra = M1.letra;
        }
        h[k] = el.value;
        h.mudou = Date.now();
        saveSession();
        if (k === 'modelo')
            renderSession();
        else
            previa();
        const b = document.querySelector('.ho-on b');
        if (b)
            b.textContent = nomeDe(h);
    }
    document.addEventListener('input', campo);
    document.addEventListener('change', campo);
    Cloud.onUser(() => setTimeout(carregar, 0));
    if (Cloud.user)
        setTimeout(carregar, 0);
    /* um handout novo já escrito, criado por outra parte do app (linguas.ts) */
    function criar(x) { const h = lista(); novo('carta'); Object.assign(h[h.length - 1], x, { mudou: Date.now() }); saveSession(); }
    return { criar, chegou, carregar, cartaoMesa, inicioHtml, temNovo, reduzir, gravar, semTabela };
})();
