"use strict";
/* Biblioteca do mundo: personagens, lugares, facções, itens, divindades, criaturas e acontecimentos da campanha.
   Mestre: fica em masterProfile().mundo = { entradas, rel, tipos } e, como NPCs e handouts, não vai no arquivo dos jogadores.
   Tudo nasce escondido. Revelar grava uma cópia SEM os segredos na tabela "entregas" (supabase/handouts.sql), na linha "bib:<id da entrada>";
   só quem recebeu consegue ler. Não usa tabela nova. Mudar a entrada depois não muda a cópia: o Mestre precisa revelar de novo.
   Segredos: campo com cadeado, trecho entre ||barras duplas||, relação com cadeado, imagem com cadeado. As notas do Mestre nunca saem.
   Uma relação só aparece para o jogador quando ele já conhece os dois lados. [[Nome]] no texto vira um atalho. */
const Biblioteca = (function () {
    if (typeof Nuvem === 'undefined' || !Nuvem)
        return null;
    const TV = new URLSearchParams(location.search).get('tv') === '1', PRE = 'bib:', MB = '||';
    const MV = () => (typeof MesaViva !== 'undefined' && MesaViva) || null;
    const HO = () => (typeof Handouts !== 'undefined' && Handouts) || null;
    const sb = () => Cloud.client();
    const FALTA_SQL = 'Falta rodar o arquivo supabase/handouts.sql no Supabase para revelar entradas aos jogadores.';
    /* tipo → nome, ícone e campos [chave, nome, exemplo, nasce com cadeado] */
    const TIPOS = {
        personagem: { n: 'Personagem', pl: 'Personagens', i: '👤', c: [['papel', 'Quem é', 'Ex.: moleiro, capitã da guarda'], ['raca', 'Raça', ''], ['idade', 'Idade', ''], ['aparencia', 'Aparência', ''], ['jeito', 'Jeito de falar e agir', ''], ['objetivo', 'O que quer', '', true]] },
        lugar: { n: 'Lugar', pl: 'Lugares', i: '🏰', c: [['classe', 'Que lugar é', 'Ex.: vila, ruína, taverna'], ['gente', 'População', ''], ['nt', 'Nível tecnológico (NT)', 'Ex.: 3'], ['mana', 'Mana', 'Ex.: normal, baixa'], ['clima', 'Clima', ''], ['perigo', 'Perigos', '', true]] },
        faccao: { n: 'Facção', pl: 'Facções', i: '🛡', c: [['classe', 'Que grupo é', 'Ex.: guilda, ordem, família'], ['simbolo', 'Símbolo', ''], ['tamanho', 'Tamanho', ''], ['fama', 'O que se diz dela', ''], ['objetivo', 'O que quer', '', true]] },
        item: { n: 'Item', pl: 'Itens', i: '🗝', c: [['classe', 'Que item é', 'Ex.: espada, livro, relíquia'], ['valor', 'Valor e peso', ''], ['aparencia', 'Aparência', ''], ['poder', 'O que faz', '', true]] },
        divindade: { n: 'Divindade', pl: 'Divindades', i: '☀', c: [['dominio', 'Domínios', 'Ex.: colheita, morte'], ['simbolo', 'Símbolo', ''], ['culto', 'Culto e dias santos', ''], ['quer', 'O que exige', '']] },
        criatura: { n: 'Criatura', pl: 'Criaturas', i: '🐾', c: [['onde', 'Onde vive', ''], ['aparencia', 'Aparência', ''], ['habitos', 'Hábitos', ''], ['fraqueza', 'Fraqueza', '', true]] },
        acontecimento: { n: 'Acontecimento', pl: 'Acontecimentos', i: '⏳', c: [['quando', 'Quando', 'Ex.: há 30 anos'], ['efeito', 'O que mudou', ''], ['verdade', 'O que houve de verdade', '', true]] },
        nota: { n: 'Outra', pl: 'Outras', i: '📜', c: [] }
    };
    /* relação: [vista de A, vista de B, grupo] */
    const REL = {
        aliado: ['aliado de', 'aliado de', 'Convivência'], amigo: ['amigo de', 'amigo de', 'Convivência'], conhece: ['conhece', 'conhecido de', 'Convivência'], rival: ['rival de', 'rival de', 'Convivência'], inimigo: ['inimigo de', 'inimigo de', 'Convivência'], teme: ['teme', 'temido por', 'Convivência'], traiu: ['traiu', 'traído por', 'Convivência'], favor: ['deve um favor a', 'tem um favor a cobrar de', 'Convivência'], protege: ['protege', 'protegido por', 'Convivência'], matou: ['matou', 'morto por', 'Convivência'],
        filho: ['filho ou filha de', 'pai ou mãe de', 'Família'], adotado: ['filho adotivo ou filha adotiva de', 'pai adotivo ou mãe adotiva de', 'Família'], irmao: ['irmão ou irmã de', 'irmão ou irmã de', 'Família'], casal: ['casado com', 'casado com', 'Família'], amante: ['amante de', 'amante de', 'Família'], parente: ['parente de', 'parente de', 'Família'],
        governa: ['governa', 'governado por', 'Poder'], lidera: ['lidera', 'liderado por', 'Poder'], serve: ['serve', 'servido por', 'Poder'], membro: ['membro de', 'tem como membro', 'Poder'], aprendiz: ['aprendiz de', 'mestre de', 'Poder'], vassalo: ['vassalo de', 'suserano de', 'Poder'], guerra: ['em guerra com', 'em guerra com', 'Poder'], cultua: ['cultua', 'cultuado por', 'Poder'],
        fica: ['fica em', 'contém', 'Lugar'], mora: ['mora em', 'lar de', 'Lugar'], nasceu: ['nasceu em', 'terra natal de', 'Lugar'], vizinho: ['vizinho de', 'vizinho de', 'Lugar'], sede: ['tem sede em', 'sede de', 'Lugar'], aconteceu: ['aconteceu em', 'palco de', 'Lugar'],
        dono: ['dono de', 'pertence a', 'Coisas e fatos'], procura: ['procura', 'procurado por', 'Coisas e fatos'], guarda: ['guarda', 'guardado por', 'Coisas e fatos'], criou: ['criou', 'criado por', 'Coisas e fatos'], participou: ['participou de', 'teve a participação de', 'Coisas e fatos'], causou: ['causou', 'causado por', 'Coisas e fatos'],
        ligado: ['ligado a', 'ligado a', 'Coisas e fatos']
    };
    /* tipos escritos pelo Mestre, em mundo.tipos; "Outra" fica sempre por último */
    const meus = () => { const M = masterProfile().mundo; return (M && M.tipos) || {}; };
    const todosTipos = () => { const { nota, ...R } = TIPOS; return Object.entries({ ...R, ...meus(), nota }); };
    const tipoDe = (t) => TIPOS[t] || meus()[t] || TIPOS.nota;
    /* os campos do tipo e os que só esta entrada tem (mais: [chave, nome]) */
    const camposDe = (e) => tipoDe(e.tipo).c.concat((e.mais || []).map(([k, n]) => [k, n, '']));
    const nomesRel = (r) => r.t === 'propria' && r.la ? [r.la, r.lb || r.la, 'Minhas ligações'] : REL[r.t] || REL.ligado;
    /* ================= Dados do Mestre ================= */
    function mundo() { const P = masterProfile(); if (!P.mundo || !Array.isArray(P.mundo.entradas))
        P.mundo = { entradas: [], rel: [] }; if (!Array.isArray(P.mundo.rel))
        P.mundo.rel = []; return P.mundo; }
    const vivas = () => mundo().entradas.filter(e => !e.lixo);
    const porId = id => mundo().entradas.find(e => e.id === id) || null;
    const chave = s => norm(String(s || '')).trim();
    const porNome = n => vivas().find(e => chave(e.nome) === chave(n)) || null;
    const nomeDe = (e) => e.nome.trim() || 'Sem nome';
    const nomeFora = (e) => (e.nomeJ || '').trim() || nomeDe(e); // como os jogadores conhecem
    const revelada = (e) => e.rev && e.rev.c === Nuvem.campanhaMestre ? e.rev : null;
    /* a ficha de cada entrada: "npc:<id>" (NPC da campanha) ou "pj:<chave>" (personagem de jogador). Quem cuida das fichas é fichas.ts */
    const FI = () => (typeof Fichas !== 'undefined' && Fichas) || null;
    const fichaDe = (e) => e.npc ? 'npc:' + e.npc : e.pj ? 'pj:' + e.pj : '';
    function porFicha(e, k) { e.npc = k.startsWith('npc:') ? k.slice(4) : ''; e.pj = k.startsWith('pj:') ? k.slice(3) : ''; }
    const tocar = (e) => { e.mudou = Date.now(); };
    const etiquetas = (e) => e.tags.split(',').map(t => t.trim()).filter(Boolean);
    function relDe(e) { return mundo().rel.map(r => { const lado = r.a === e.id ? 0 : r.b === e.id ? 1 : -1; if (lado < 0)
        return null; const o = porId(lado ? r.a : r.b), R = nomesRel(r); return o && !o.lixo ? { r, o, l: lado ? R[1] : R[0], v: lado ? R[0] : R[1] } : null; }).filter(Boolean); }
    function criar(tipo, nome = '') {
        const seg = {};
        tipoDe(tipo).c.forEach(c => { if (c[3])
            seg[c[0]] = true; });
        const e = { id: uid(), tipo, nome, nomeJ: '', pasta: '', tags: '', campos: {}, seg, texto: '', notas: '', img: '', npc: '', mapa: '', handout: '', criado: Date.now(), mudou: Date.now(), lixo: 0, rev: null };
        mundo().entradas.push(e);
        return e;
    }
    /* ---------- Texto: segredos e atalhos ---------- */
    const LINK = /\[\[([^\]|\n]+)(?:\|([^\]\n]*))?\]\]/g;
    /* Fica só o que está fora das barras. Barra sem par: o resto todo é segredo. */
    const semSegredos = (t) => String(t || '').split(MB).filter((_, i) => i % 2 === 0).join('').replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
    const nomesCitados = (t) => [...String(t || '').matchAll(LINK)].map(m => chave(m[1]));
    /* achar(nome) diz para onde o atalho leva; null: vira texto comum; '' : ainda não existe (só o Mestre vê) */
    function comAtalhos(t, achar) {
        let out = '', p = 0;
        for (const m of String(t || '').matchAll(LINK)) {
            const n = m[1].trim(), rot = (m[2] || '').trim() || n, id = achar(n);
            out += esc(t.slice(p, m.index));
            p = m.index + m[0].length;
            out += id === null ? esc(rot) : id === '' ? `<button type="button" class="bi-link nova" data-bi="criarlink" data-n="${esc(n)}" title="Ainda não existe. Toque para criar.">${esc(rot)}</button>` : `<button type="button" class="bi-link" data-bi="ir" data-id="${esc(id)}">${esc(rot)}</button>`;
        }
        return out + esc(String(t || '').slice(p));
    }
    const cad = '<span class="bi-cad" title="Os jogadores não veem">🔒</span>';
    function folhaHtml(f, mestre) {
        const grupos = new Map();
        f.rel.forEach(r => grupos.set(r.l, (grupos.get(r.l) || []).concat(r)));
        return `<article class="bi-folha"><header><i class="bi-ico">${esc(f.i || tipoDe(f.tipo).i)}</i><div><h3>${esc(f.nome)}</h3><small>${f.sub}</small></div></header>
      ${f.img ? `<figure class="bi-img${f.imgSeg ? ' bi-s' : ''}"><img src="${esc(f.img)}" alt="Imagem de ${esc(f.nome)}">${f.imgSeg ? cad : ''}</figure>` : ''}
      ${f.campos.length ? `<dl class="bi-campos">${f.campos.map(([l, v, s]) => `<div class="${s ? 'bi-s' : ''}"><dt>${esc(l)} ${s ? cad : ''}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>` : ''}
      ${f.texto ? `<div class="bi-texto">${f.texto}</div>` : ''}
      ${grupos.size ? `<h4>Ligações</h4><ul class="bi-rel">${[...grupos].map(([l, L]) => `<li><span>${esc(l)}</span><div>${L.map(r => `<span class="bi-elo${r.seg ? ' bi-s' : ''}"><button type="button" class="bi-link" data-bi="ir" data-id="${esc(r.id)}">${esc(r.nome)}</button>${mestre && r.rid ? `<button type="button" class="bi-mini" data-bi="relseg" data-id="${esc(r.rid)}" aria-pressed="${!!r.seg}" title="${r.seg ? 'Segredo. Toque para liberar.' : 'Os jogadores podem ver. Toque para esconder.'}" aria-label="Segredo">${r.seg ? '🔒' : '👁'}</button><button type="button" class="bi-mini" data-bi="reldel" data-id="${esc(r.rid)}" aria-label="Apagar a ligação com ${esc(r.nome)}">×</button>` : ''}</span>`).join('')}</div></li>`).join('')}</ul>` : ''}
      ${f.citam.length ? `<p class="bi-citam">Citado em ${f.citam.map(c => `<button type="button" class="bi-link" data-bi="ir" data-id="${esc(c.id)}">${esc(c.nome)}</button>`).join(', ')}</p>` : ''}
      ${f.extra || ''}${f.notas ? `<div class="bi-notas"><h4>${cad} Notas do Mestre</h4><p>${comAtalhos(f.notas, n => { const e = porNome(n); return e ? e.id : ''; })}</p></div>` : ''}</article>`;
    }
    const TRACOS_SOCIAIS = ['aliado', 'patrono', 'contatos', 'dependentes', 'inimigos'];
    const social = k => TRACOS_SOCIAIS.includes(k);
    /* Aliados, Contatos, Patronos, Inimigos e Dependentes das fichas que apontam para esta entrada */
    function nasFichas(e) {
        const out = [], nomes = [e.nome, e.nomeJ].map(chave).filter(Boolean);
        sessionState.master.chars.filter(c => !c.npc).forEach(c => { const s = c.sheet || {}; [...(s.advantages || []).map(t => [t, 'adv']), ...(s.disadvantages || []).map(t => [t, 'dis'])].forEach(([t, k]) => { if (social(t.k) && nomes.includes(chave(t.note))) {
            const d = findTrait(t.k, k);
            out.push(`${esc((d && d.n) || t.k)} de <b>${esc(sheetName(s))}</b>`);
        } }); });
        return out;
    }
    function folhaDoMestre(e) {
        const T = tipoDe(e.tipo), P = masterProfile(), npc = (P.npcs || []).find(n => n.id === e.npc), mapa = (P.mapas || []).find(m => m.id === e.mapa), hand = (P.handouts || []).find(h => h.id === e.handout), f = nasFichas(e);
        const bts = [npc && `<button type="button" class="btn sm" data-npc="mesa" data-id="${esc(npc.id)}">🎲 Levar à mesa</button><button type="button" class="btn ghost sm" data-npc="editar" data-id="${esc(npc.id)}">📖 Ficha do NPC</button>`,
            mapa && `<button type="button" class="btn sm" data-mapa="abrir" data-id="${esc(mapa.id)}">⬢ Abrir ${esc(mapa.nome)}</button>`, hand && `<button type="button" class="btn sm" data-ho="entregar" data-id="${esc(hand.id)}">✉ Mostrar o handout</button>`].filter(Boolean).join('');
        const fk = fichaDe(e), fich = FI() && fk ? FI().achar(fk) : null, extras = fich ? `${npc ? '' : `<button type="button" class="btn sm" data-fi="ver" data-k="${esc(fk)}">📖 Ficha do personagem</button>`}<button type="button" class="btn ghost sm" data-fi="abrir" data-k="${esc(fk)}">🔗 Onde a ficha aparece</button>` : '';
        return { nome: nomeDe(e), tipo: e.tipo, sub: [esc(T.n), e.nomeJ.trim() && 'os jogadores conhecem como ' + esc(e.nomeJ), esc(e.pasta), ...etiquetas(e).map(t => '#' + esc(t))].filter(Boolean).join(' · '), img: e.img, imgSeg: !!e.seg.img,
            campos: camposDe(e).filter(c => (e.campos[c[0]] || '').trim()).map(c => [c[1], e.campos[c[0]], !!e.seg[c[0]]]),
            texto: e.texto.split(MB).map((p, i) => { const h = comAtalhos(p, n => { const x = porNome(n); return x ? x.id : ''; }); return i % 2 ? `<span class="bi-seg">${cad}${h}</span>` : h; }).join(''),
            rel: relDe(e).map(x => ({ id: x.o.id, nome: nomeDe(x.o), l: x.l, seg: !!x.r.seg, rid: x.r.id })), citam: vivas().filter(x => x !== e && nomesCitados(x.texto + x.notas).includes(chave(e.nome))).map(x => ({ id: x.id, nome: nomeDe(x) })), notas: e.notas,
            extra: (f.length ? `<p class="bi-citam">Na ficha: ${f.join(', ')}</p>` : '') + (bts || extras ? `<div class="cl-row">${bts}${extras}</div>` : '') };
    }
    /* ================= Revelar ================= */
    /* todos os que vão ver "de" também conhecem "x"? */
    const conhecida = (x, para) => { const r = !x.lixo && revelada(x); return !!r && (r.para === null || (!!para && para.every(u => r.para.includes(u)))); };
    const relPublicas = (e, para) => relDe(e).filter(x => !x.r.seg && conhecida(x.o, para)).map(x => ({ com: x.o.id, nome: nomeFora(x.o), l: x.l, v: x.v }));
    /* a única porta de saída: uma lista do que pode ir, nunca a entrada inteira */
    function publica(e, para) {
        const texto = semSegredos(e.texto).replace(LINK, (tudo, n, rot) => { const x = porNome(n); return x && (x.nomeJ || '').trim() ? `[[${nomeFora(x)}${rot && rot.trim() ? '|' + rot : ''}]]` : tudo; });
        const T = !TIPOS[e.tipo] && meus()[e.tipo];
        return { bib: true, tipo: T || TIPOS[e.tipo] ? e.tipo : 'nota', ...(T ? { tn: T.n, pl: T.pl, ti: T.i } : {}), nome: nomeFora(e), campos: camposDe(e).filter(c => !e.seg[c[0]] && (e.campos[c[0]] || '').trim()).map(c => [c[1], e.campos[c[0]].trim()]), texto, img: e.seg.img ? '' : e.img, rel: relPublicas(e, para) };
    }
    async function acertarVizinhas(e) {
        const c = await sb(), feitas = new Set();
        for (const { o } of relDe(e)) {
            const r = revelada(o);
            if (!r || feitas.has(o.id))
                continue;
            feitas.add(o.id);
            const q = await c.from('entregas').select('id,conteudo').eq('id', r.id).maybeSingle();
            if (q.error)
                throw q.error;
            if (!q.data)
                continue;
            const rel = relPublicas(o, r.para);
            if (JSON.stringify(q.data.conteudo.rel) === JSON.stringify(rel))
                continue;
            const u = await c.from('entregas').update({ conteudo: Object.assign({}, q.data.conteudo, { rel }) }).eq('id', r.id);
            if (u.error)
                throw u.error;
        }
    }
    const erroDe = x => HO() && HO().semTabela(x) ? FALTA_SQL : 'Não consegui agora: ' + ((x && x.message) || 'sem conexão');
    async function recolher(e) {
        const r = revelada(e);
        if (!r) {
            e.rev = null;
            return true;
        }
        try {
            const c = await sb(), d = await c.from('entregas').delete().eq('id', r.id);
            if (d.error)
                throw d.error;
            e.rev = null;
            saveSession();
            await acertarVizinhas(e);
        }
        catch (x) {
            toast(erroDe(x));
            if (e.rev)
                return false;
        }
        if (MV())
            MV().mandar('bib', { id: r.id, fim: true });
        return true;
    }
    const dlg = document.createElement('dialog');
    dlg.id = 'bibDialog';
    dlg.setAttribute('aria-label', 'Biblioteca');
    document.body.appendChild(dlg);
    const aberto = () => !!dlg.open;
    const abrir = html => { dlg.innerHTML = html; if (!aberto()) {
        if (dlg.showModal)
            dlg.showModal();
        else
            dlg.setAttribute('open', '');
    } dlg.scrollTop = 0; };
    const fechar = () => { if (aberto())
        dlg.close(); };
    const cab = (t, volta = '') => `<div class="dlg-head">${volta}<h2>${t}</h2><button type="button" class="x" data-bi="fechar" aria-label="Fechar">×</button></div>`;
    let revelando = null;
    function previaHtml(e, para) {
        const p = publica(e, para), sobra = !p.campos.length && !p.texto && !p.img;
        return folhaHtml({ nome: p.nome, tipo: p.tipo, sub: esc(tipoDe(p.tipo).n), img: p.img, campos: p.campos, texto: comAtalhos(p.texto, () => null), rel: [], citam: [] }, false)
            + (p.rel.length ? `<p class="hint">Ligações que aparecem: ${p.rel.map(r => esc(r.l + ' ' + r.nome)).join('; ')}.</p>` : '') + (sobra ? '<p class="hint">Só o nome e o tipo vão aparecer.</p>' : '');
    }
    async function janelaRevelar(id) {
        const e = porId(id);
        if (!e)
            return;
        revelando = id;
        if (!e.nome.trim()) {
            toast('Dê um nome à entrada antes de revelar.');
            return;
        }
        if (!Nuvem.campanhaMestre) {
            abrir(`${cab('Revelar aos jogadores')}<div class="cl-body"><p>Para os jogadores verem a Biblioteca, a campanha precisa estar na nuvem.</p><p class="hint">Entre na sua conta e salve a campanha em Campanha › Personagens e NPCs.</p>
      <h4>Como eles veriam</h4>${previaHtml(e, null)}</div>`);
            return;
        }
        abrir(`${cab('Revelar aos jogadores')}<div class="cl-body"><p class="hint">Carregando os jogadores…</p></div>`);
        await Nuvem.carregarMembros();
        if (!aberto() || revelando !== id)
            return;
        const r = revelada(e), todos = !r || !r.para, on = MV() ? MV().online() : new Set();
        abrir(`${cab('Revelar aos jogadores')}<div class="cl-body">
      <label class="ctl-ck"><input type="checkbox" id="biTodos" ${todos ? 'checked' : ''}> <span>Todos da campanha, também quem entrar depois</span></label>
      ${(Nuvem.membros || []).map(m => `<div class="ho-quem"><label class="ctl-ck"><input type="checkbox" data-bipara="${esc(m.user_id)}" ${todos || r.para.includes(m.user_id) ? 'checked' : ''} ${todos ? 'disabled' : ''}> <span><b>${esc((m.ficha && m.ficha.nome) || m.nome || 'Jogador')}</b><small>${m.nome ? esc(m.nome) : ''}${on.has(m.user_id) ? ' · <span class="nv-on">● online</span>' : ''}</small></span></label></div>`).join('') || '<p class="hint">Ninguém entrou na campanha ainda.</p>'}
      <label class="ctl-ck"><input type="checkbox" id="biAbrir"> <span>Abrir agora na tela deles</span></label>
      <div class="cl-row"><button type="button" class="btn primary" data-bi="mandar">👁 ${r ? 'Atualizar para eles' : 'Revelar'}</button>${r ? '<button type="button" class="btn ghost" data-bi="recolher">Esconder de novo</button>' : ''}</div>
      <h4>O que eles vão ver</h4><div class="bi-previa">${previaHtml(e, r ? r.para : null)}</div></div>`);
    }
    const escolhidos = () => $('biTodos').checked ? null : [...dlg.querySelectorAll('[data-bipara]:checked')].map(x => x.dataset.bipara);
    async function mandar(b) {
        const e = porId(revelando), camp = Nuvem.campanhaMestre;
        if (!e || !camp)
            return;
        const para = escolhidos(), ab = $('biAbrir').checked;
        if (para && !para.length) {
            toast('Escolha pelo menos um jogador.');
            return;
        }
        b.disabled = true;
        try {
            const c = await sb(), em = Date.now(), r = await c.from('entregas').upsert({ campanha_id: camp, handout: PRE + e.id, para, conteudo: publica(e, para), atualizado_em: new Date(em).toISOString() }, { onConflict: 'campanha_id,handout' }).select('id').single();
            if (r.error)
                throw r.error;
            e.rev = { c: camp, id: r.data.id, para, em };
            saveSession();
            await acertarVizinhas(e);
            const vivo = MV() && MV().mandar('bib', { id: r.data.id, abrir: ab });
            fechar();
            pintar();
            repintarMesa();
            toast(vivo ? 'Revelado na Biblioteca dos jogadores.' : 'Revelado. Eles veem na Biblioteca quando entrarem.');
        }
        catch (x) {
            b.disabled = false;
            toast(erroDe(x));
        }
    }
    /* ================= Mestre: a guia Biblioteca ================= */
    let sel = null, editando = false, busca = '', filtro = '', pasta = '', verLixo = false, relNovo = false;
    const combina = (e, q) => !q || q.split(/\s+/).every(p => chave([e.nome, e.nomeJ, e.pasta, e.tags, e.texto, e.notas, ...Object.values(e.campos)].join(' ')).includes(p));
    function situacao(e) { const r = revelada(e); return r ? `<span class="nv-on">${r.para ? `revelado a ${r.para.length}` : 'revelado a todos'}</span>${e.mudou > r.em ? ' · mudou depois' : ''}` : 'só você vê'; }
    const pastas = () => [...new Set(vivas().map(e => e.pasta.trim()).filter(Boolean))].sort((a, b) => a.localeCompare(b));
    const ops = (L, v, vazio) => `<option value="">${vazio}</option>${L.map(x => `<option value="${esc(x.id)}" ${x.id === v ? 'selected' : ''}>${esc(x.n)}</option>`).join('')}`;
    function listaHtml() {
        const q = chave(busca), base = verLixo ? mundo().entradas.filter(e => e.lixo) : vivas().filter(e => (!filtro || e.tipo === filtro) && (!pasta || e.pasta.trim() === pasta));
        const L = base.filter(e => combina(e, q)).sort((a, b) => a.pasta.localeCompare(b.pasta) || nomeDe(a).localeCompare(nomeDe(b)));
        if (!L.length)
            return `<p class="hint">${verLixo ? 'A lixeira está vazia.' : vivas().length ? 'Nada encontrado.' : 'Nenhuma entrada ainda. Escolha um tipo acima para começar.'}</p>`;
        let ult = null;
        return `<ul>${L.map(e => {
            const p = e.pasta.trim(), h = !verLixo && p !== ult && (p || ult !== null) ? `<li class="bi-pasta">${esc(p)}</li>` : '';
            ult = p;
            return h + (verLixo ? `<li class="bi-lixo"><span>${esc(nomeDe(e))}</span><button type="button" class="btn sm" data-bi="voltar" data-id="${esc(e.id)}">Restaurar</button><button type="button" class="btn ghost sm" data-bi="apagar" data-id="${esc(e.id)}">Apagar</button></li>`
                : `<li><button type="button" class="bi-item${e.id === sel ? ' on' : ''}" data-bi="ir" data-id="${esc(e.id)}"><i class="bi-ico">${esc(tipoDe(e.tipo).i)}</i><span><b>${esc(nomeDe(e))}</b><small>${situacao(e)}</small></span></button></li>`);
        }).join('')}</ul>`;
    }
    /* ---------- Tipos e campos do Mestre ---------- */
    let maisCampo = false, tp = null; // tp: o tipo que está sendo escrito; de: a entrada que virou tipo
    const SUG = ['Idioma', 'Moeda', 'Lema', 'Brasão', 'Fundação', 'Líder', 'Sede', 'Religião', 'Leis', 'Defesas', 'Recursos', 'Boatos', 'Altura e peso', 'Profissão', 'Lealdade', 'Medo', 'Segredo', 'Preço', 'Peso', 'Origem', 'Material', 'Duração', 'Alcance'];
    const sugestoes = (e) => { const tem = camposDe(e).map(c => chave(c[1])); return [...new Set(SUG.concat(todosTipos().flatMap(([, t]) => t.c.map(c => c[1]))))].filter(n => !tem.includes(chave(n))).sort((a, b) => a.localeCompare(b)); };
    const ICONES = '👤 👥 🏠 🏰 🌳 🛡 ⚔ 🗡 🗝 📖 📜 ☀ 🌙 ✨ 🔥 🌊 🐾 🐺 🐉 🍺 🚪 🎵 ⚜ ⏳'.split(' ');
    const plural = (n) => { const P = n.trim().split(/\s+/), i = P.findIndex(x => /^(de|do|da|dos|das|em|com|sem)$/i.test(x)); return P.map((x, k) => i < 0 || k < i ? plural1(x) : x).join(' '); }; // só um palpite, o Mestre pode mudar
    const plural1 = (t) => { return !t ? '' : /[aeiouãéêô]$/i.test(t) ? t + 's' : /ão$/i.test(t) ? t.slice(0, -2) + 'ões' : /m$/i.test(t) ? t.slice(0, -1) + 'ns' : /al$/i.test(t) ? t.slice(0, -1) + 'is' : /[rz]$/i.test(t) ? t + 'es' : t; };
    function janelaTipo() {
        const t = tp;
        if (!t)
            return;
        const usam = t.k ? mundo().entradas.filter(e => e.tipo === t.k).length : 0;
        abrir(`${cab(t.k ? 'Mudar o tipo' : 'Novo tipo')}<div class="cl-body bi-tipo"><div class="ho-dois"><label>Nome<input data-bitp="n" value="${esc(t.n)}" maxlength="30" placeholder="Ex.: Navio"></label><label>No plural<input data-bitp="pl" value="${esc(t.pl)}" maxlength="30" placeholder="${esc(plural(t.n) || 'Ex.: Navios')}"></label></div>
      <h4>Desenho</h4><div class="bi-icones" role="group" aria-label="Desenho">${ICONES.map(i => `<button type="button" class="bi-ico" data-bi="tpi" data-v="${i}" aria-pressed="${i === t.i}">${i}</button>`).join('')}</div>
      <h4>Campos</h4>${t.c.map((c, i) => `<div class="bi-tpc"><input data-bitp="c.${i}.1" value="${esc(c[1])}" maxlength="40" placeholder="Nome do campo" aria-label="Nome do campo"><input data-bitp="c.${i}.2" value="${esc(c[2])}" maxlength="60" placeholder="Exemplo, se quiser" aria-label="Exemplo"><button type="button" class="bi-tranca" data-bi="tpseg" data-i="${i}" aria-pressed="${!!c[3]}" title="${c[3] ? 'Nasce em segredo' : 'Nasce aberto'}" aria-label="Nasce em segredo">${c[3] ? '🔒' : '👁'}</button><button type="button" class="bi-mini" data-bi="tpdel" data-i="${i}" aria-label="Tirar ${esc(c[1] || 'o campo')}">×</button></div>`).join('')}
      <div class="cl-row"><button type="button" class="btn sm" data-bi="tpmais">＋ Campo</button></div><p class="hint">O cadeado diz se o campo nasce em segredo. Você muda isso em cada entrada.${usam ? ` ${usam === 1 ? 'Uma entrada usa' : usam + ' entradas usam'} este tipo e acompanham a mudança.` : ''}</p>
      <div class="cl-row"><button type="button" class="btn primary" data-bi="tpok">${t.k ? 'Guardar' : 'Criar o tipo'}</button>${t.k ? '<button type="button" class="btn ghost" data-bi="tpapagar">Apagar o tipo</button>' : ''}</div></div>`);
    }
    function janelaTipos() { abrir(`${cab('Meus tipos')}<div class="cl-body bi-tipo"><ul class="bi-meus">${Object.entries(meus()).map(([k, t]) => `<li><i class="bi-ico">${esc(t.i)}</i><span><b>${esc(t.n)}</b><small>${t.c.map(c => esc(c[1])).join(', ') || 'sem campos'}</small></span><button type="button" class="btn sm" data-bi="tpmudar" data-v="${esc(k)}">Mudar</button></li>`).join('')}</ul><div class="cl-row"><button type="button" class="btn sm" data-bi="tpnovo">＋ Novo tipo</button></div></div>`); }
    /* o campo que sai do tipo não leva o texto junto: vira campo só das entradas que o tinham preenchido */
    function soltarCampos(k, saem) { mundo().entradas.filter(e => e.tipo === k).forEach(e => saem.forEach(c => { if ((e.campos[c[0]] || '').trim())
        e.mais = (e.mais || []).concat([[c[0], c[1]]]); })); }
    function guardarTipo() {
        const t = tp, n = t.n.trim();
        if (!n) {
            toast('Dê um nome ao tipo.');
            return false;
        }
        if (todosTipos().some(([k, x]) => k !== t.k && chave(x.n) === chave(n))) {
            toast('Já existe um tipo com esse nome.');
            return false;
        }
        const c = t.c.filter(x => x[1].trim()).map((x) => [x[0], x[1].trim(), x[2].trim(), !!x[3]]), M = mundo(), k = t.k || 't' + uid();
        if (!M.tipos)
            M.tipos = {};
        if (t.k)
            soltarCampos(k, M.tipos[k].c.filter(x => !c.some(y => y[0] === x[0])));
        M.tipos[k] = { n, pl: t.pl.trim() || plural(n), i: t.i, c };
        const e = t.de && porId(t.de);
        if (e) {
            const fora = camposDe(e).filter(x => !c.some(y => y[0] === x[0]) && (e.campos[x[0]] || '').trim());
            e.tipo = k;
            e.mais = fora.map(x => [x[0], x[1]]);
        }
        M.entradas.filter(x => x.tipo === k).forEach(tocar);
        return true;
    }
    function apagarTipo(k) { soltarCampos(k, meus()[k].c); mundo().entradas.filter(e => e.tipo === k).forEach(e => { e.tipo = 'nota'; tocar(e); }); delete mundo().tipos[k]; if (filtro === k)
        filtro = ''; }
    function porCampo(e) {
        const i = $('biCampoN'), n = i ? i.value.trim() : '';
        if (!n) {
            toast('Escreva o nome do campo.');
            return;
        }
        if (camposDe(e).some(c => chave(c[1]) === chave(n))) {
            toast('Esse campo já existe aqui.');
            return;
        }
        const k = 'x' + uid();
        e.mais = (e.mais || []).concat([[k, n]]);
        if (chave(n) === 'segredo')
            e.seg[k] = true;
        maisCampo = false;
        saveSession();
        pintar();
        const c = document.querySelector(`[data-bic="${k}"]`);
        if (c)
            c.focus();
    }
    function editorHtml(e) {
        const T = tipoDe(e.tipo), P = masterProfile(), tranca = (k, l) => `<button type="button" class="bi-tranca" data-bi="tranca" data-k="${k}" aria-pressed="${!!e.seg[k]}" title="${e.seg[k] ? 'Segredo: os jogadores não veem' : 'Vai junto quando você revelar'}" aria-label="Segredo: ${esc(l)}">${e.seg[k] ? '🔒' : '👁'}</button>`;
        const fichas = FI() ? FI().todas() : [], opF = t => fichas.filter(f => f.tipo === t).map(f => `<option value="${esc(f.k)}" ${f.k === fichaDe(e) ? 'selected' : ''}>${esc(f.nome)}</option>`).join(''), mapa = (P.mapas || []).length && e.tipo === 'lugar', hand = (P.handouts || []).length;
        return `<div class="bi-form">
      <div class="ho-dois"><label>Nome<span class="no-junto"><input data-bif="nome" value="${esc(e.nome)}" maxlength="80"><button type="button" class="bi-tranca" data-no="bib" aria-label="Sugerir um nome" title="Sugerir um nome">🎲</button></span></label><label>Tipo<select data-bif="tipo">${todosTipos().map(([k, t]) => `<option value="${esc(k)}" ${t === T ? 'selected' : ''}>${esc(t.n)}</option>`).join('')}</select></label></div>
      <div class="ho-dois"><label>Pasta<input data-bif="pasta" value="${esc(e.pasta)}" maxlength="60" list="biPastas" placeholder="Ex.: Karthak"></label><label>Etiquetas<input data-bif="tags" value="${esc(e.tags)}" maxlength="120" placeholder="separe por vírgula"></label></div><datalist id="biPastas">${pastas().map(p => `<option value="${esc(p)}">`).join('')}</datalist>
      ${camposDe(e).map(([k, l, ex], i) => `<div class="bi-campo${e.seg[k] ? ' bi-s' : ''}"><label>${esc(l)}<input data-bic="${k}" value="${esc(e.campos[k] || '')}" maxlength="300" placeholder="${esc(ex)}"></label>${tranca(k, l)}${i >= T.c.length ? `<button type="button" class="bi-mini" data-bi="campodel" data-k="${esc(k)}" aria-label="Tirar o campo ${esc(l)}">×</button>` : ''}</div>`).join('')}
      ${maisCampo ? `<div class="bi-novocampo"><label>Nome do campo<input id="biCampoN" maxlength="40" list="biSug" autocomplete="off" placeholder="Escolha ou escreva"></label><datalist id="biSug">${sugestoes(e).map(n => `<option value="${esc(n)}">`).join('')}</datalist><button type="button" class="btn sm primary" data-bi="campook">Pôr</button><button type="button" class="btn ghost sm" data-bi="campomais">Cancelar</button></div>` : ''}
      <div class="cl-row">${maisCampo ? '' : '<button type="button" class="btn ghost sm" data-bi="campomais">＋ Acrescentar um campo</button>'}${(e.mais || []).length ? '<button type="button" class="btn ghost sm" data-bi="virartipo">Salvar como tipo…</button>' : ''}</div>
      <div class="bi-rot"><label for="biTexto">Texto</label><span><button type="button" class="btn ghost sm" data-bi="seg">🔒 Marcar segredo</button><button type="button" class="btn ghost sm" data-bi="link">🔗 Citar entrada</button></span></div>
      <textarea id="biTexto" data-bif="texto" rows="9" maxlength="20000">${esc(e.texto)}</textarea>
      <p class="hint">O trecho entre ||barras duplas|| fica só com você. Escreva [[Nome]] para criar um atalho.</p>
      <label>Notas do Mestre (nunca aparecem para os jogadores)<textarea data-bif="notas" rows="4" maxlength="20000">${esc(e.notas)}</textarea></label>
      <label>Nome que os jogadores conhecem, se for outro<input data-bif="nomeJ" value="${esc(e.nomeJ)}" maxlength="80" placeholder="Ex.: O Encapuzado"></label>
      ${fichas.length ? `<label>Ficha<select data-bif="ficha"><option value="">Nenhuma</option>${opF('NPC') ? `<optgroup label="NPCs da campanha">${opF('NPC')}</optgroup>` : ''}${opF('PJ') ? `<optgroup label="Personagens dos jogadores">${opF('PJ')}</optgroup>` : ''}</select></label>` : ''}${mapa ? `<label>Mapa de batalha<select data-bif="mapa">${ops(P.mapas.map(m => ({ id: m.id, n: m.nome })), e.mapa, 'Nenhum')}</select></label>` : ''}${hand ? `<label>Handout<select data-bif="handout">${ops(P.handouts.map(h => ({ id: h.id, n: h.nome || h.titulo || 'Sem nome' })), e.handout, 'Nenhum')}</select></label>` : ''}
      <div class="cl-row"><button type="button" class="btn" data-bi="img">🖼 ${e.img ? 'Trocar a imagem' : 'Pôr uma imagem'}</button>${e.img ? `${tranca('img', 'imagem')}<button type="button" class="btn ghost" data-bi="imgdel">Tirar a imagem</button>` : ''}</div></div>`;
    }
    /* as ligações escritas à mão que já existem entram na lista, para não escrever de novo */
    const minhasRel = () => { const v = new Map(); mundo().rel.forEach(r => { if (r.t === 'propria' && r.la) {
        const p = [r.la, r.lb || r.la];
        v.set(p.map(chave).sort().join('|'), p);
    } }); return [...v.values()]; };
    function relCampos(e, alvo) {
        const outras = vivas().filter(x => x !== e).sort((a, b) => nomeDe(a).localeCompare(nomeDe(b))), g = {}, op = (v, t) => `<option value="${v}">${esc(t)}</option>`;
        Object.entries(REL).forEach(([k, [a, b, n]]) => { g[n] = (g[n] || '') + op(k + ':0', a) + (a !== b ? op(k + ':1', b) : ''); });
        const M = minhasRel();
        if (M.length)
            g['Minhas ligações'] = M.map(([a, b], i) => op(`minha${i}:0`, a) + (chave(a) !== chave(b) ? op(`minha${i}:1`, b) : '')).join('');
        return `<div class="bi-relform" data-de="${esc(e.id)}"><span>${esc(nomeDe(e))}</span><select data-rel="t" aria-label="Tipo de ligação">${Object.entries(g).map(([n, o]) => `<optgroup label="${n}">${o}</optgroup>`).join('')}<option value="propria:0">✎ Escrever a minha…</option></select>${alvo ? `<b>${esc(nomeDe(alvo))}</b><input type="hidden" data-rel="c" value="${esc(alvo.id)}">` : `<select data-rel="c" aria-label="Com quem">${outras.map(x => op(esc(x.id), nomeDe(x))).join('')}</select>`}
      <div class="bi-propria" hidden><label>Como se diz<input data-rel="la" maxlength="40" placeholder="Ex.: jurou vingança contra"></label><label>E do outro lado<input data-rel="lb" maxlength="40" placeholder="Ex.: jurado de vingança por"></label><small>Deixe o segundo vazio se for igual dos dois lados.</small></div>
      <label class="ctl-ck"><input type="checkbox" data-rel="s"> <span>Segredo</span></label><button type="button" class="btn sm primary" data-bi="relgravar">Ligar</button><button type="button" class="btn ghost sm" data-bi="${alvo ? 'relcancelar' : 'relnovo'}">Cancelar</button></div>`;
    }
    const temFamilia = (T) => T.some(t => ['filho', 'adotado', 'casal', 'irmao'].includes(t));
    function relForm(e) {
        if (vivas().length < 2)
            return '<p class="hint">Crie outra entrada para poder ligar as duas.</p>';
        return `<div class="cl-row">${relNovo ? '' : '<button type="button" class="btn ghost sm" data-bi="relnovo">＋ Nova ligação</button>'}${relDe(e).length ? `<button type="button" class="btn ghost sm" data-bi="teia" data-id="${esc(e.id)}">🕸 Ver na teia</button>` : ''}${temFamilia(relDe(e).map(x => x.r.t)) || e.tipo === 'personagem' ? `<button type="button" class="btn ghost sm" data-bi="arvore" data-id="${esc(e.id)}">🌳 Família</button>` : ''}</div>${relNovo ? relCampos(e, null) : ''}`;
    }
    function gravarRel(f) {
        const v = k => f.querySelector(`[data-rel="${k}"]`), [t, l] = v('t').value.split(':'), e = porId(f.dataset.de), x = porId(v('c').value);
        if (!e || !x || x === e)
            return null;
        const r = { id: uid(), a: l === '1' ? x.id : e.id, b: l === '1' ? e.id : x.id, t, seg: v('s').checked }, m = /^minha(\d+)$/.exec(t);
        if (m) {
            const p = minhasRel()[+m[1]];
            if (!p)
                return null;
            r.t = 'propria';
            r.la = p[0];
            r.lb = p[1];
        }
        else if (t === 'propria') {
            r.la = v('la').value.trim();
            r.lb = v('lb').value.trim() || r.la;
            if (!r.la) {
                toast('Escreva como se diz a ligação.');
                v('la').focus();
                return null;
            }
        }
        const N = nomesRel(r).map(chave);
        if (mundo().rel.some(y => { const n = nomesRel(y).map(chave); return (y.a === r.a && y.b === r.b && n[0] === N[0] && n[1] === N[1]) || (y.a === r.b && y.b === r.a && n[0] === N[1] && n[1] === N[0]); })) {
            toast('Essa ligação já existe.');
            return null;
        }
        mundo().rel.push(r);
        if (!r.seg) {
            tocar(e);
            tocar(x);
        }
        return r;
    }
    /* ---------- A teia de ligações (o desenho fica em teia.ts) ---------- */
    const TE = () => (typeof Teia !== 'undefined' && Teia) || null;
    let soRevelado = false, ligarCom = null;
    const parCom = (a, b) => a < b ? a + ' ' + b : b + ' ' + a;
    function citacoes(L, ja) {
        const por = new Map(), out = [];
        L.forEach(x => x.nomes.forEach(n => { const k = chave(n); if (k && !por.has(k))
            por.set(k, x.id); }));
        L.forEach(x => new Set(nomesCitados(x.textos)).forEach(n => { const o = por.get(n); if (!o || o === x.id || ja.has(parCom(x.id, o)))
            return; ja.add(parCom(x.id, o)); out.push({ a: x.id, b: o, l: 'cita', v: 'citado por', g: '', cita: true }); }));
        return out;
    }
    function teiaDoMestre() {
        const V = vivas().filter(e => !soRevelado || revelada(e)), ids = new Set(V.map(e => e.id));
        const R = mundo().rel.filter(r => ids.has(r.a) && ids.has(r.b) && (!soRevelado || (!r.seg && (conhecida(porId(r.a), revelada(porId(r.b)).para) || conhecida(porId(r.b), revelada(porId(r.a)).para)))));
        const elos = R.map(r => { const N = nomesRel(r); return { a: r.a, b: r.b, l: N[0], v: N[1], g: N[2], t: r.t, seg: !!r.seg }; }), ja = new Set(elos.map(e => parCom(e.a, e.b)));
        return { nos: V.map(e => ({ id: e.id, nome: soRevelado ? nomeFora(e) : nomeDe(e), i: tipoDe(e.tipo).i, img: soRevelado && e.seg.img ? '' : e.img, fraco: !revelada(e) })), elos: elos.concat(citacoes(V.map(e => ({ id: e.id, textos: soRevelado ? semSegredos(e.texto) : e.texto + ' ' + e.notas, nomes: [e.nome] })), ja)) };
    }
    const PESSOA = ['personagem', 'criatura', 'divindade'];
    /* a mesma coisa que a teia mostra, só com a família e quem pode ter uma */
    function soFamilia(D, tipo) { const E = Arvore.deFamilia(D.elos), com = new Set(); E.forEach(e => { com.add(e.a); com.add(e.b); }); return { nos: D.nos.filter(n => com.has(n.id) || PESSOA.includes(tipo(n.id))), elos: E }; }
    const PARENTES = { pai: 'Pai ou mãe', filho: 'Filho ou filha', casal: 'Cônjuge', irmao: 'Irmão ou irmã' };
    let parente = null; // { de, t } enquanto o Mestre acrescenta alguém à família
    const daFamilia = (e, t, lado) => mundo().rel.filter(r => (t === 'filho' ? ['filho', 'adotado'] : [t]).includes(r.t) && (lado ? r.b : r.a) === e.id).map(r => porId(lado ? r.a : r.b)).filter(x => x && !x.lixo);
    const conjuges = (e) => daFamilia(e, 'casal', 0).concat(daFamilia(e, 'casal', 1));
    function parenteHtml(e) {
        if (!parente || parente.de !== e.id)
            return `<div class="te-fam"><small>Acrescentar à família</small><div class="cl-row">${Object.entries(PARENTES).map(([k, n]) => `<button type="button" class="btn ghost sm" data-bi="parente" data-id="${esc(e.id)}" data-v="${k}">＋ ${n}</button>`).join('')}</div></div>`;
        const t = parente.t, conj = conjuges(e), pais = daFamilia(e, 'filho', 0), junto = t === 'filho' && conj.length === 1 ? `Também de ${esc(nomeDe(conj[0]))}` : t === 'irmao' && pais.length ? `Filho dos mesmos pais (${pais.map(p => esc(nomeDe(p))).join(' e ')})` : t === 'pai' && pais.length === 1 ? `Casado com ${esc(nomeDe(pais[0]))}` : '';
        return `<div class="te-fam te-famform" data-de="${esc(e.id)}"><label>${PARENTES[t]} de ${esc(nomeDe(e))}<input data-fam="nome" list="biPessoas" maxlength="80" placeholder="Escolha ou escreva um nome novo"></label><datalist id="biPessoas">${vivas().filter(x => x !== e && PESSOA.includes(x.tipo)).map(x => `<option value="${esc(x.nome)}">`).join('')}</datalist>
      ${junto ? `<label class="ctl-ck"><input type="checkbox" data-fam="junto" ${t === 'pai' ? '' : 'checked'}> <span>${junto}</span></label>` : ''}${['pai', 'filho'].includes(t) ? '<label class="ctl-ck"><input type="checkbox" data-fam="ado"> <span>Por adoção</span></label>' : ''}<label class="ctl-ck"><input type="checkbox" data-fam="seg"> <span>Segredo</span></label>
      <div class="cl-row"><button type="button" class="btn primary sm" data-bi="parenteok">Acrescentar</button><button type="button" class="btn ghost sm" data-bi="parente" data-v="">Cancelar</button></div></div>`;
    }
    function acharLaco(r) { const N = nomesRel(r).map(chave); return mundo().rel.find(y => { const n = nomesRel(y).map(chave); return (y.a === r.a && y.b === r.b && n[0] === N[0] && n[1] === N[1]) || (y.a === r.b && y.b === r.a && n[0] === N[1] && n[1] === N[0]); }); }
    function gravarParente(f) {
        const v = k => f.querySelector(`[data-fam="${k}"]`), e = porId(f.dataset.de), nome = v('nome').value.trim(), t = parente && parente.t;
        if (!e || !t)
            return false;
        if (!nome) {
            toast('Escolha ou escreva um nome.');
            v('nome').focus();
            return false;
        }
        const ja = porNome(nome);
        if (ja === e) {
            toast('Escolha outra pessoa.');
            return false;
        }
        const seg = v('seg').checked, junto = !!v('junto') && v('junto').checked, tf = v('ado') && v('ado').checked ? 'adotado' : 'filho', L = [], conj = conjuges(e), pais = daFamilia(e, 'filho', 0), x = ja || criar('personagem', nome);
        if (t === 'pai') {
            L.push([e.id, tf, x.id]);
            if (junto && pais[0] && pais[0] !== x)
                L.push([x.id, 'casal', pais[0].id]);
        }
        else if (t === 'filho') {
            L.push([x.id, tf, e.id]);
            if (junto && conj[0] && conj[0] !== x)
                L.push([x.id, tf, conj[0].id]);
        }
        else if (t === 'casal')
            L.push([e.id, 'casal', x.id]);
        else if (junto)
            pais.filter(p => p !== x).forEach(p => L.push([x.id, 'filho', p.id]));
        else
            L.push([e.id, 'irmao', x.id]);
        let n = 0;
        L.forEach(([a, k, b]) => { const r = { id: uid(), a, b, t: k, seg }; if (acharLaco(r))
            return; mundo().rel.push(r); n++; if (!seg)
            [a, b].map(porId).forEach(tocar); });
        if (!n) {
            toast('Essa ligação já existe.');
            return false;
        }
        parente = null;
        saveSession();
        toast(ja ? `${nomeDe(x)} entrou na família.` : `${nome} foi criado na Biblioteca e entrou na família.`);
        return true;
    }
    function painelDaTeia(id, modo = 'teia') {
        const e = porId(id);
        if (!e)
            return '';
        const L = relDe(e);
        const alvo = ligarCom && ligarCom.de === id ? porId(ligarCom.para) : null;
        return `<h3>${esc(nomeDe(e))}</h3><small>${tipoDe(e.tipo).n} · ${situacao(e)}</small>${alvo ? relCampos(e, alvo) : `${L.length ? `<ul class="te-lista">${L.map(x => `<li><span${x.r.seg ? ' class="bi-s"' : ''}>${esc(x.l)} <b>${esc(nomeDe(x.o))}</b></span><button type="button" class="bi-mini" data-bi="relseg" data-id="${esc(x.r.id)}" aria-pressed="${!!x.r.seg}" title="${x.r.seg ? 'Segredo. Toque para liberar.' : 'Os jogadores podem ver. Toque para esconder.'}" aria-label="Segredo">${x.r.seg ? '🔒' : '👁'}</button><button type="button" class="bi-mini" data-bi="reldel" data-id="${esc(x.r.id)}" aria-label="Apagar a ligação com ${esc(nomeDe(x.o))}">×</button></li>`).join('')}</ul>` : '<p class="hint">Ainda sem ligações.</p>'}
      <div class="cl-row"><button type="button" class="btn primary sm" data-bi="ler" data-id="${esc(id)}">📖 Abrir</button><button type="button" class="btn sm" data-te="ligar" data-id="${esc(id)}">🔗 Ligar a outra</button></div>${modo === 'arvore' ? parenteHtml(e) : ''}`}`;
    }
    function abrirTeia(foco = null, modo = 'teia') {
        if (!TE())
            return;
        ligarCom = null;
        parente = null;
        if (aberto())
            fechar();
        if (papel === 'jogador') {
            TE().abrir({ dados: teiaDoJogador, familia: () => soFamilia(teiaDoJogador(), i => (linhas.find(l => l.ent === i) || {}).tipo), painel: painelDoJogador }, foco, modo);
            return;
        }
        soRevelado = false;
        TE().abrir({ dados: teiaDoMestre, familia: () => soFamilia(teiaDoMestre(), i => (porId(i) || {}).tipo), painel: painelDaTeia, guardar: saveSession, pos: () => { const M = mundo(); return M.pos || (M.pos = {}); },
            topo: () => vivas().some(revelada) ? `<button type="button" class="so-chip" data-bi="teiarev" aria-pressed="${soRevelado}">👁 Só o que já revelei</button>` : '', aoLigar: (de, para) => { ligarCom = { de, para }; } }, foco, modo);
    }
    const redesenhar = () => { if (TE() && TE().aberta())
        TE().atualizar(); };
    function detalheHtml() {
        const e = sel && porId(sel);
        if (!e || e.lixo)
            return '<div class="mcard bi-det m-empty"><b>Escolha uma entrada</b>ou crie uma nova.</div>';
        const r = revelada(e);
        return `<div class="mcard bi-det"><div class="bi-acoes"><button type="button" class="btn ghost sm bi-volta" data-bi="lista">‹ Lista</button><small>${situacao(e)}</small>
        <button type="button" class="btn ${editando ? 'primary' : ''} sm" data-bi="editar">${editando ? '✓ Pronto' : '✎ Editar'}</button><button type="button" class="btn ${editando ? '' : 'primary'} sm" data-bi="revelar" data-id="${esc(e.id)}">👁 ${r ? 'Revelado' : 'Revelar'}</button><button type="button" class="btn ghost sm" data-bi="lixo" aria-label="Mandar para a lixeira" title="Mandar para a lixeira">🗑</button></div>
      ${editando ? editorHtml(e) : folhaHtml(folhaDoMestre(e), true)}${editando ? '' : relForm(e)}</div>`;
    }
    const semEntrada = () => (FI() ? FI().todas() : []).filter(f => !mundo().entradas.some(e => fichaDe(e) === f.k));
    /* a entrada de uma ficha: usa a que já tem o mesmo nome e está sem ficha, ou cria uma */
    function criarDaFicha(f) {
        const v = porNome(f.nome);
        if (v && !fichaDe(v) && v.tipo === 'personagem') {
            porFicha(v, f.k);
            return v;
        }
        const x = criar('personagem', f.nome), m = (f.sheet || {}).meta || {};
        porFicha(x, f.k);
        x.campos.raca = m.raca || '';
        x.campos.idade = m.idade || '';
        x.campos.aparencia = m.aparencia || '';
        x.notas = m.historia || '';
        if (f.tipo === 'PJ')
            x.campos.papel = 'Personagem de jogador';
        return x;
    }
    function secaoHtml() {
        const V = vivas(), faltam = semEntrada().length, lixo = mundo().entradas.length - V.length, pp = pastas();
        if (pasta && !pp.includes(pasta))
            pasta = '';
        return `<section class="block pf-sec bi-camp"><header><h2>Biblioteca do mundo</h2></header>
      <p class="hint">Quem, onde e o quê da sua campanha. Tudo nasce escondido, e você revela quando quiser.</p>
      <div class="cl-row">${V.length > 1 ? '<button type="button" class="btn sm" data-bi="teia">🕸 Teia de ligações</button><button type="button" class="btn sm" data-bi="arvore">🌳 Árvore genealógica</button>' : ''}<button type="button" class="btn sm" data-no="solto">🎲 Gerador de nomes</button></div>
      <div class="cl-row bi-novos">${todosTipos().map(([k, t]) => `<button type="button" class="btn ghost sm" data-bi="nova" data-v="${esc(k)}">＋ ${esc(t.n)}</button>`).join('')}<button type="button" class="btn sm" data-bi="tpnovo">Novo tipo…</button>${Object.keys(meus()).length ? '<button type="button" class="btn ghost sm" data-bi="tpmeus">⚙ Meus tipos</button>' : ''}</div>
      ${faltam ? `<div class="cl-row"><button type="button" class="btn sm" data-bi="trazer">📥 Trazer ${faltam === 1 ? 'a ficha' : `as ${faltam} fichas`} da campanha</button></div>` : ''}
      <div class="bi-cols${sel && porId(sel) && !porId(sel).lixo ? ' bi-tem' : ''}"><div class="mcard bi-lista"><input type="search" id="biBusca" value="${esc(busca)}" placeholder="Buscar em tudo" aria-label="Buscar na Biblioteca">
        ${verLixo ? '' : `<div class="ho-dois"><select id="biFiltro" aria-label="Tipo"><option value="">Todos os tipos</option>${todosTipos().map(([k, t]) => { const n = V.filter(e => e.tipo === k).length; return n || k === filtro ? `<option value="${esc(k)}" ${k === filtro ? 'selected' : ''}>${esc(t.pl)} (${n})</option>` : ''; }).join('')}</select><select id="biPasta" aria-label="Pasta" ${pp.length ? '' : 'disabled'}><option value="">Todas as pastas</option>${pp.map(p => `<option ${p === pasta ? 'selected' : ''}>${esc(p)}</option>`).join('')}</select></div>`}
        <div id="biItens">${listaHtml()}</div>${lixo || verLixo ? `<button type="button" class="btn ghost sm" data-bi="verlixo">${verLixo ? '‹ Voltar à lista' : `🗑 Lixeira (${lixo})`}</button>` : ''}</div>
      ${detalheHtml()}</div></section>`;
    }
    function pintar() { const p = document.querySelector('#sessionView .ctl-panel[data-panel="biblioteca"]'); if (p && papel !== 'jogador')
        p.innerHTML = secaoHtml(); redesenhar(); }
    const pintarLista = () => { const l = $('biItens'); if (l)
        l.innerHTML = listaHtml(); };
    const _rs = renderSession;
    // @ts-expect-error A função original é trocada de propósito por uma versão ampliada.
    renderSession = function () { _rs(); pintar(); };
    function irPara(id) {
        if (papel === 'jogador') {
            abrirJogador(id);
            return;
        }
        const e = porId(id);
        if (!e || e.lixo)
            return;
        if (aberto() || document.body.dataset.view !== 'sessao') {
            lerNaMesa(e);
            return;
        }
        sel = id;
        editando = false;
        maisCampo = false;
        relNovo = false;
        pintar();
        const d = document.querySelector('.bi-det');
        if (d && d.getBoundingClientRect().top < 0 || innerWidth <= 860)
            d.scrollIntoView({ block: 'start' });
    }
    function trocarNome(antes, depois) {
        if (!antes.trim() || !depois.trim() || chave(antes) === chave(depois))
            return;
        const k = chave(antes);
        vivas().forEach(e => ['texto', 'notas'].forEach(c => { const n = e[c].replace(LINK, (t, a, r) => chave(a) === k ? `[[${depois.trim()}${r !== undefined ? '|' + r : ''}]]` : t); if (n !== e[c]) {
            e[c] = n;
            tocar(e);
        } }));
    }
    /* ---------- Mestre na Mesa: consulta rápida ---------- */
    let buscaMesa = '';
    function achadosDaMesa() {
        const q = chave(buscaMesa), L = vivas().filter(e => combina(e, q)).sort((a, b) => q ? +chave(b.nome).includes(q) - +chave(a.nome).includes(q) || nomeDe(a).localeCompare(nomeDe(b)) : b.mudou - a.mudou).slice(0, 6);
        return L.map(e => `<li class="${revelada(e) ? 'on' : ''}"><span>${esc(nomeDe(e))} <small>${revelada(e) ? 'revelado' : tipoDe(e.tipo).n.toLowerCase()}</small></span><button type="button" class="btn sm" data-bi="ir" data-id="${esc(e.id)}">Abrir</button></li>`).join('') || '<li><span>Nada encontrado.</span></li>';
    }
    function cartaoMesa() {
        if (papel === 'mestre')
            return `<div class="mcard mc-painel mc-bib"><h3>Biblioteca <small>${vivas().length}</small></h3>${vivas().length ? `<input type="search" id="biMesa" value="${esc(buscaMesa)}" placeholder="Buscar em tudo" aria-label="Buscar na Biblioteca"><ul class="mc-lista" id="biMesaL">${achadosDaMesa()}</ul>` : '<p class="hint">Crie lugares, facções e personagens em Campanha → Biblioteca.</p>'}</div>`;
        const h = papel === 'jogador' ? resumoJogador() : '';
        return h ? `<div class="mcard mc-painel mc-bib"><h3>Biblioteca <small>${linhas.length}</small></h3>${h}</div>` : '';
    }
    function repintarMesa() { if (document.body.dataset.view === 'mesa')
        renderMesa(); }
    function lerNaMesa(e) { abrir(`${cab(tipoDe(e.tipo).n)}<div class="cl-body">${folhaHtml(folhaDoMestre(e), false)}<div class="cl-row"><button type="button" class="btn primary" data-bi="revelar" data-id="${esc(e.id)}">👁 ${revelada(e) ? 'Revelado' : 'Revelar aos jogadores'}</button><button type="button" class="btn ghost" data-bi="naguia" data-id="${esc(e.id)}">✎ Editar na Campanha</button></div></div>`); }
    const VISTOS = 'gurps3e.biblioteca.vistos';
    let linhas = [], linhasDe = null, vendo = null, trilha = [], buscaJ = '';
    const vistos = () => { try {
        return JSON.parse(localStorage.getItem(VISTOS)) || {};
    }
    catch (e) {
        return {};
    } };
    const visto = (l) => vistos()[l.id] === l.em;
    const minha = () => { const j = Nuvem.campanhaJogador; return j ? j.id : null; };
    const lerRel = (r) => { try {
        const L = typeof r === 'string' ? JSON.parse(r) : r;
        return Array.isArray(L) ? L : [];
    }
    catch (e) {
        return [];
    } };
    async function carregar() {
        const id = minha();
        if (TV)
            return;
        if (!id) {
            if (linhas.length) {
                linhas = [];
                repintarJogador();
            }
            linhasDe = null;
            return;
        }
        try {
            const c = await sb(), r = await c.from('entregas').select('id,handout,atualizado_em,bib:conteudo->>bib,nome:conteudo->>nome,tipo:conteudo->>tipo,tn:conteudo->>tn,pl:conteudo->>pl,ti:conteudo->>ti,texto:conteudo->>texto,rel:conteudo->>rel').eq('campanha_id', id).order('atualizado_em', { ascending: false });
            if (r.error || minha() !== id)
                return;
            const antes = JSON.stringify(linhas);
            linhas = (r.data || []).filter(x => x.bib && String(x.handout).startsWith(PRE)).map(x => ({ id: x.id, ent: x.handout.slice(PRE.length), em: x.atualizado_em, nome: x.nome || 'Sem nome', tipo: x.tipo, tn: x.tn || '', pl: x.pl || '', ti: x.ti || '', texto: x.texto || '', rel: lerRel(x.rel) }));
            linhasDe = id;
            if (JSON.stringify(linhas) !== antes) {
                repintarJogador();
                if (papel === 'jogador')
                    redesenhar();
            }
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
    const pronta = () => !!minha() && linhasDe === minha() && linhas.length > 0;
    function resumoJogador() {
        if (!pronta())
            return '';
        const n = linhas.filter(l => !visto(l));
        return `${n.length ? `<ul class="mc-lista">${n.slice(0, 4).map(l => `<li class="on"><span>${esc(l.nome)} <small class="ho-novo">novo</small></span><button type="button" class="btn sm" data-bi="ir" data-id="${esc(l.ent)}">Abrir</button></li>`).join('')}</ul>` : ''}<div class="cl-row"><button type="button" class="btn sm" data-bi="jogador">📖 Abrir a Biblioteca (${linhas.length})</button></div>`;
    }
    /* o tipo escrito pelo Mestre chega junto da entrada: nome (tn), plural (pl) e desenho (ti) */
    const tipoJ = (l) => TIPOS[l.tipo] || (l.tn ? { n: l.tn, pl: l.pl || l.tn, i: l.ti || '📜' } : TIPOS.nota);
    const tiposJ = () => { const { nota, ...R } = TIPOS, M = {}; linhas.forEach(l => { if (!TIPOS[l.tipo] && l.tn)
        M[l.tipo] = tipoJ(l); }); return Object.entries({ ...R, ...M, nota }); };
    const itensJ = () => {
        const q = chave(buscaJ), L = linhas.filter(l => !q || chave(l.nome + ' ' + l.texto).includes(q));
        if (!L.length)
            return '<p class="hint">Nada encontrado.</p>';
        return tiposJ().map(([k, t]) => { const G = L.filter(l => (TIPOS[l.tipo] || l.tn ? l.tipo : 'nota') === k).sort((a, b) => a.nome.localeCompare(b.nome)); return G.length ? `<h4>${esc(t.pl)}</h4><ul>${G.map(l => `<li><button type="button" class="bi-item" data-bi="ir" data-id="${esc(l.ent)}"><i class="bi-ico">${esc(t.i)}</i><span><b>${esc(l.nome)}</b>${visto(l) ? '' : '<small class="ho-novo">novo</small>'}</span></button></li>`).join('')}</ul>` : ''; }).join('');
    };
    function listaJogador() { vendo = null; trilha = []; abrir(`${cab('Biblioteca')}<div class="cl-body bi-jog"><input type="search" id="biJog" value="${esc(buscaJ)}" placeholder="Buscar" aria-label="Buscar na Biblioteca">${linhas.length > 1 ? '<div class="cl-row"><button type="button" class="btn sm" data-bi="teia">🕸 Teia de ligações</button>' + (temFamilia(teiaDoJogador().elos.map(e => e.t)) ? '<button type="button" class="btn sm" data-bi="arvore">🌳 Árvore genealógica</button>' : '') + '</div>' : ''}<div id="biJogL">${itensJ()}</div></div>`); }
    /* só o que já chegou a este jogador: as entradas que ele tem e as ligações escritas nelas */
    const relsJ = (ent) => {
        const eu = linhas.find(l => l.ent === ent), rel = eu ? eu.rel.filter(x => linhas.some(y => y.ent === x.com)).slice() : [];
        linhas.forEach(o => o.rel.forEach(x => { if (x.com === ent && !rel.some(y => y.com === o.ent && y.l === x.v))
            rel.push({ com: o.ent, nome: o.nome, l: x.v, v: x.l }); }));
        return rel;
    };
    const tipoDoLaco = (l, v) => Object.entries(REL).find(([, [a, b]]) => (a === l && b === v) || (a === v && b === l));
    function teiaDoJogador() {
        const elos = [];
        linhas.forEach(l => relsJ(l.ent).forEach(x => {
            if (l.ent >= x.com)
                return;
            const T = tipoDoLaco(x.l, x.v), g = T ? T[1][2] : 'Outras ligações', t = T ? T[0] : '';
            elos.push(T && T[1][0] !== x.l ? { a: x.com, b: l.ent, l: x.v, v: x.l, g, t } : { a: l.ent, b: x.com, l: x.l, v: x.v, g, t });
        }));
        return { nos: linhas.map(l => ({ id: l.ent, nome: l.nome, i: tipoJ(l).i })), elos: elos.concat(citacoes(linhas.map(l => ({ id: l.ent, textos: l.texto, nomes: [l.nome] })), new Set(elos.map(e => parCom(e.a, e.b))))) };
    }
    function painelDoJogador(id) {
        const l = linhas.find(x => x.ent === id);
        if (!l)
            return '';
        const R = relsJ(id), nome = i => (linhas.find(x => x.ent === i) || l).nome;
        return `<h3>${esc(l.nome)}</h3><small>${esc(tipoJ(l).n)}</small>${R.length ? `<ul class="te-lista">${R.map(x => `<li><span>${esc(x.l)} <b>${esc(nome(x.com))}</b></span></li>`).join('')}</ul>` : ''}<div class="cl-row"><button type="button" class="btn primary sm" data-bi="ler" data-id="${esc(id)}">📖 Abrir</button></div>`;
    }
    async function abrirJogador(ent, voltando = false) {
        const l = linhas.find(x => x.ent === ent);
        if (!l)
            return false;
        try {
            const c = await sb(), r = await c.from('entregas').select('id,atualizado_em,conteudo').eq('id', l.id).maybeSingle();
            if (r.error)
                throw r.error;
            if (!r.data) {
                await carregar();
                toast('O Mestre escondeu esta entrada.');
                return false;
            }
            const p = r.data.conteudo, v = vistos();
            v[l.id] = r.data.atualizado_em;
            try {
                localStorage.setItem(VISTOS, JSON.stringify(v));
            }
            catch (e) { }
            // as duas pontas de cada ligação: a que veio aqui e a que veio nas outras entradas
            const minhas = lerRel(p.rel);
            if (JSON.stringify(minhas) !== JSON.stringify(l.rel))
                l.rel = minhas;
            const rel = relsJ(ent).map(x => ({ id: x.com, nome: x.nome, l: x.l }));
            if (!voltando && vendo && vendo !== ent)
                trilha.push(vendo);
            vendo = ent;
            abrir(`${cab(esc(tipoJ(p).n), `<button type="button" class="x bi-atras" data-bi="${trilha.length ? 'atras' : 'jogador'}" aria-label="Voltar">‹</button>`)}<div class="cl-body">${folhaHtml({ nome: p.nome, tipo: p.tipo, i: tipoJ(p).i, sub: esc(tipoJ(p).n), img: p.img, campos: p.campos || [], rel,
                texto: comAtalhos(p.texto, n => { const x = linhas.find(y => chave(y.nome) === chave(n)); return x && x.ent !== ent ? x.ent : null; }), extra: rel.length ? `<div class="cl-row"><button type="button" class="btn ghost sm" data-bi="teia" data-id="${esc(ent)}">🕸 Ver na teia</button></div>` : '', citam: linhas.filter(x => x.ent !== ent && nomesCitados(x.texto).includes(chave(p.nome))).map(x => ({ id: x.ent, nome: x.nome })) }, false)}</div>`);
            return true;
        }
        catch (e) {
            toast('Não consegui abrir agora. Confira a internet.');
            return false;
        }
    }
    /* aviso que chega pelo canal da mesa: só o id da linha. Quem não recebeu não consegue lê-la. */
    async function chegou(p, como) {
        if (!p || typeof p.id !== 'string' || como !== 'jogador')
            return;
        const era = linhas.find(l => l.id === p.id);
        await carregar();
        if (p.fim) {
            if (era && aberto() && vendo === era.ent) {
                fechar();
                toast('O Mestre escondeu esta entrada.');
            }
            return;
        }
        const l = linhas.find(x => x.id === p.id);
        if (!l)
            return;
        if (aberto() && vendo === l.ent) {
            await abrirJogador(l.ent, true);
            return;
        }
        const ocupado = [...document.querySelectorAll('dialog[open]')].some(d => d !== dlg);
        if (p.abrir && !ocupado)
            await abrirJogador(l.ent);
        else if (!p.quieto)
            toast(`📖 ${era ? 'Mudou' : 'Novo'} na Biblioteca: ${l.nome}`);
    }
    const inicioHtml = () => { const h = resumoJogador(); return h ? `<h3 class="ho-h3">Biblioteca do mundo</h3>${h}` : ''; };
    const temNovo = () => pronta() && linhas.some(l => !visto(l));
    /* ---------- Na ficha: Aliados, Contatos, Patronos, Inimigos e Dependentes apontam para a Biblioteca ---------- */
    const conhecidas = () => papel === 'mestre' ? vivas().map(e => ({ id: e.id, nome: nomeDe(e), tipo: e.tipo })) : linhas.map(l => ({ id: l.ent, nome: l.nome, tipo: l.tipo }));
    function botaoDoTraco(t) { if (!social(t.k) || !chave(t.note))
        return ''; const x = conhecidas().find(y => chave(y.nome) === chave(t.note)); return x ? `<button type="button" class="btn ghost sm bi-traco" data-bi="ir" data-id="${esc(x.id)}">📖 Ver na Biblioteca</button>` : ''; }
    document.addEventListener('focusin', ev => {
        const el = ev.target;
        if (!el.dataset || el.dataset.tnote === undefined)
            return;
        const t = (characterState[el.dataset.kind === 'adv' ? 'advantages' : 'disadvantages'] || []).find(x => x.id === el.dataset.tnote);
        if (!t || !social(t.k))
            return;
        let d = $('biNomes');
        if (!d) {
            d = document.createElement('datalist');
            d.id = 'biNomes';
            document.body.appendChild(d);
        }
        d.innerHTML = conhecidas().filter(x => ['personagem', 'faccao', 'criatura', 'divindade'].includes(x.tipo)).map(x => `<option value="${esc(x.nome)}">`).join('');
        el.setAttribute('list', 'biNomes');
    });
    /* ---------- Cliques e campos ---------- */
    dlg.addEventListener('close', () => { vendo = null; trilha = []; revelando = null; repintarJogador(); });
    dlg.addEventListener('click', ev => { if (ev.target.closest('[data-npc],[data-mapa],[data-ho]')) {
        fechar();
        if (TE())
            TE().fechar();
    } }); // o botão leva a outra tela
    function marcarTexto(antes, depois, vazio) {
        const t = $('biTexto');
        if (!t)
            return;
        let a = t.selectionStart, b = t.selectionEnd;
        const s = t.value.slice(a, b) || vazio;
        t.focus();
        t.setRangeText(antes + s + depois, a, b, 'end');
        t.setSelectionRange(a + antes.length, a + antes.length + s.length);
        t.dispatchEvent(new Event('input', { bubbles: true }));
    }
    document.addEventListener('click', async (ev) => {
        const b = ev.target.closest('[data-bi]');
        if (!b)
            return;
        const a = b.dataset.bi, id = b.dataset.id, e = sel ? porId(sel) : null;
        if (a === 'fechar') {
            fechar();
            return;
        }
        if (a === 'ir') {
            irPara(id);
            return;
        }
        if (a === 'jogador') {
            listaJogador();
            return;
        }
        if (a === 'atras') {
            abrirJogador(trilha.pop(), true);
            return;
        }
        if (a === 'teia' || a === 'arvore') {
            abrirTeia(id || null, a);
            return;
        }
        if (a === 'ler') {
            if (papel === 'jogador')
                abrirJogador(id);
            else {
                const x = porId(id);
                if (x)
                    lerNaMesa(x);
            }
            return;
        }
        if (papel === 'jogador')
            return;
        if (a === 'tpnovo') {
            tp = { k: '', n: '', pl: '', i: '📜', c: [['x' + uid(), '', '']], de: '' };
            janelaTipo();
            const i = dlg.querySelector('[data-bitp="n"]');
            if (i)
                i.focus();
        }
        else if (a === 'tpmeus')
            janelaTipos();
        else if (a === 'tpmudar') {
            const t = meus()[b.dataset.v];
            if (t) {
                tp = { k: b.dataset.v, n: t.n, pl: t.pl, i: t.i, c: t.c.map((c) => [c[0], c[1], c[2], c[3]]), de: '' };
                janelaTipo();
            }
        }
        else if (a === 'tpi' && tp) {
            tp.i = b.dataset.v;
            dlg.querySelectorAll('[data-bi="tpi"]').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
        }
        else if (a === 'tpseg' && tp) {
            const c = tp.c[+b.dataset.i];
            c[3] = !c[3];
            janelaTipo();
        }
        else if (a === 'tpdel' && tp) {
            tp.c.splice(+b.dataset.i, 1);
            janelaTipo();
        }
        else if (a === 'tpmais' && tp) {
            tp.c.push(['x' + uid(), '', '']);
            janelaTipo();
            const i = dlg.querySelector(`[data-bitp="c.${tp.c.length - 1}.1"]`);
            if (i)
                i.focus();
        }
        else if (a === 'tpok' && tp) {
            const novo = !tp.k, n = tp.n.trim();
            if (!guardarTipo())
                return;
            tp = null;
            saveSession();
            fechar();
            pintar();
            toast(novo ? `Tipo “${n}” criado.` : 'Tipo guardado.');
        }
        else if (a === 'tpapagar' && tp) {
            if (!armed(b, 'Apagar? As entradas ficam'))
                return;
            apagarTipo(tp.k);
            tp = null;
            saveSession();
            fechar();
            pintar();
            toast('Tipo apagado. As entradas dele estão em “Outras”, com os campos.');
        }
        else if (a === 'nova') {
            maisCampo = false;
            sel = criar(b.dataset.v).id;
            editando = true;
            verLixo = false;
            relNovo = false;
            filtro = pasta = busca = '';
            saveSession();
            pintar();
            const n = document.querySelector('[data-bif="nome"]');
            if (n)
                n.focus();
        }
        else if (a === 'criarlink') {
            const x = criar('nota', b.dataset.n);
            if (aberto())
                fechar();
            if (TE())
                TE().fechar();
            sel = x.id;
            editando = true;
            saveSession();
            if (document.body.dataset.view !== 'sessao') {
                sessionState.master.ctab = 'biblioteca';
                setView('sessao');
            }
            else
                pintar();
            toast(`“${x.nome}” criada. Escolha o tipo.`);
        }
        else if (a === 'trazer') {
            semEntrada().forEach(criarDaFicha);
            saveSession();
            pintar();
            toast('Fichas na Biblioteca, cada uma ligada à sua entrada.');
        }
        else if (a === 'lista') {
            sel = null;
            editando = false;
            pintar();
        }
        else if (a === 'verlixo') {
            verLixo = !verLixo;
            sel = null;
            pintar();
        }
        else if (a === 'naguia') {
            fechar();
            if (TE())
                TE().fechar();
            sel = id;
            editando = true;
            sessionState.master.ctab = 'biblioteca';
            setView('sessao');
        }
        else if (a === 'revelar')
            janelaRevelar(id);
        else if (a === 'mandar')
            mandar(b);
        else if (a === 'recolher') {
            const x = porId(revelando);
            b.disabled = true;
            if (x && await recolher(x)) {
                fechar();
                pintar();
                repintarMesa();
                toast('Escondido. Os jogadores não veem mais.');
            }
            else
                b.disabled = false;
        }
        else if (a === 'voltar') {
            const x = porId(id);
            if (x) {
                x.lixo = 0;
                sel = x.id;
                verLixo = false;
                saveSession();
                pintar();
            }
        }
        else if (a === 'apagar') {
            if (!armed(b, 'Confirmar'))
                return;
            const M = mundo();
            M.entradas = M.entradas.filter(x => x.id !== id);
            M.rel = M.rel.filter(r => r.a !== id && r.b !== id);
            saveSession();
            pintar();
        }
        else if (a === 'relseg' || a === 'reldel') {
            const M = mundo(), r = M.rel.find(x => x.id === id);
            if (!r)
                return;
            if (a === 'reldel') {
                if (!armed(b, 'Apagar?'))
                    return;
                M.rel = M.rel.filter(x => x !== r);
            }
            else
                r.seg = !r.seg;
            saveSession();
            pintar();
            if ([r.a, r.b].map(porId).every(x => x && revelada(x))) {
                const L = [r.a, r.b].map(porId);
                try {
                    const c = await sb();
                    for (const x of L) {
                        const v = revelada(x), q = await c.from('entregas').select('id,conteudo').eq('id', v.id).maybeSingle();
                        if (q.error)
                            throw q.error;
                        if (q.data) {
                            const u = await c.from('entregas').update({ conteudo: Object.assign({}, q.data.conteudo, { rel: relPublicas(x, v.para) }) }).eq('id', v.id);
                            if (u.error)
                                throw u.error;
                        }
                        if (MV())
                            MV().mandar('bib', { id: v.id, quieto: true });
                    }
                }
                catch (x) {
                    toast(erroDe(x));
                }
            }
        }
        else if (a === 'relgravar') {
            if (!gravarRel(b.closest('.bi-relform')))
                return;
            relNovo = false;
            ligarCom = null;
            saveSession();
            pintar();
            redesenhar();
        }
        else if (a === 'parente') {
            parente = b.dataset.v ? { de: id, t: b.dataset.v } : null;
            redesenhar();
            const i = document.querySelector('#teiaDialog [data-fam="nome"]');
            if (i)
                i.focus();
        }
        else if (a === 'parenteok') {
            if (gravarParente(b.closest('.te-famform'))) {
                pintar();
                redesenhar();
            }
        }
        else if (a === 'relcancelar') {
            ligarCom = null;
            redesenhar();
        }
        else if (a === 'teiarev') {
            soRevelado = !soRevelado;
            redesenhar();
        }
        else if (!e)
            return;
        else if (a === 'campomais') {
            maisCampo = !maisCampo;
            pintar();
            const i = $('biCampoN');
            if (i)
                i.focus();
        }
        else if (a === 'campook')
            porCampo(e);
        else if (a === 'campodel') {
            const k = b.dataset.k;
            if ((e.campos[k] || '').trim() && !armed(b, 'Tirar?'))
                return;
            e.mais = (e.mais || []).filter(c => c[0] !== k);
            delete e.campos[k];
            delete e.seg[k];
            tocar(e);
            saveSession();
            pintar();
        }
        else if (a === 'virartipo') {
            const T = tipoDe(e.tipo);
            tp = { k: '', n: '', pl: '', i: T.i, c: camposDe(e).map((c) => [c[0], c[1], c[2], !!e.seg[c[0]]]), de: e.id };
            janelaTipo();
            const i = dlg.querySelector('[data-bitp="n"]');
            if (i)
                i.focus();
        }
        else if (a === 'editar') {
            maisCampo = false;
            editando = !editando;
            relNovo = false;
            pintar();
        }
        else if (a === 'lixo') {
            if (!armed(b, 'Confirmar'))
                return;
            if (!await recolher(e))
                return;
            e.lixo = Date.now();
            sel = null;
            editando = false;
            saveSession();
            pintar();
            toast('Foi para a lixeira.');
        }
        else if (a === 'tranca') {
            const k = b.dataset.k;
            e.seg[k] = !e.seg[k];
            tocar(e);
            saveSession();
            b.setAttribute('aria-pressed', String(e.seg[k]));
            b.textContent = e.seg[k] ? '🔒' : '👁';
            b.title = e.seg[k] ? 'Segredo: os jogadores não veem' : 'Vai junto quando você revelar';
            const c = b.closest('.bi-campo');
            if (c)
                c.classList.toggle('bi-s', e.seg[k]);
        }
        else if (a === 'seg')
            marcarTexto(MB, MB, 'segredo');
        else if (a === 'link')
            marcarTexto('[[', ']]', 'Nome');
        else if (a === 'relnovo') {
            relNovo = !relNovo;
            pintar();
        }
        else if (a === 'img')
            pickFiles(false, async (f) => { const antes = e.img, n = f[0] && await HO().reduzir(f[0], 720); if (!n)
                return; e.img = n; tocar(e); HO().gravar(() => { e.img = antes; }); pintar(); }, 'image/*');
        else if (a === 'imgdel') {
            e.img = '';
            tocar(e);
            saveSession();
            pintar();
        }
    });
    let nomeAntes = '';
    document.addEventListener('focusin', ev => { if (ev.target.dataset && ev.target.dataset.bif === 'nome')
        nomeAntes = ev.target.value; });
    function campo(ev) {
        const el = ev.target, d = el.dataset || {}, e = sel ? porId(sel) : null;
        if (ev.type === 'change' && ['biBusca', 'biMesa', 'biJog'].includes(el.id))
            return; // sair da busca não refaz a lista: o clique num item se perderia
        if (d.bitp && tp) {
            const k = d.bitp.split('.');
            if (k.length > 1)
                tp.c[+k[1]][+k[2]] = el.value;
            else {
                tp[d.bitp] = el.value;
                if (d.bitp === 'n')
                    dlg.querySelector('[data-bitp="pl"]').placeholder = plural(el.value) || 'Ex.: Navios';
            }
            return;
        }
        if (d.rel === 't') {
            el.closest('.bi-relform').querySelector('.bi-propria').hidden = !el.value.startsWith('propria');
            return;
        }
        if (el.id === 'biBusca') {
            busca = el.value;
            pintarLista();
            return;
        }
        if (el.id === 'biMesa') {
            buscaMesa = el.value;
            $('biMesaL').innerHTML = achadosDaMesa();
            return;
        }
        if (el.id === 'biJog') {
            buscaJ = el.value;
            $('biJogL').innerHTML = itensJ();
            return;
        }
        if (el.id === 'biFiltro' || el.id === 'biPasta') {
            if (el.id === 'biFiltro')
                filtro = el.value;
            else
                pasta = el.value;
            pintarLista();
            return;
        }
        if (el.id === 'biTodos') {
            dlg.querySelectorAll('[data-bipara]').forEach(x => { x.disabled = el.checked; if (el.checked)
                x.checked = true; });
        }
        if (el.id === 'biTodos' || d.bipara !== undefined) {
            const x = porId(revelando), p = dlg.querySelector('.bi-previa');
            if (x && p)
                p.innerHTML = previaHtml(x, escolhidos());
            return;
        }
        if (e && d.bif === 'ficha') {
            if (el.value === fichaDe(e))
                return;
            porFicha(e, el.value);
            saveSession();
            return;
        }
        if (!e || (d.bif === undefined && d.bic === undefined))
            return;
        if (d.bic !== undefined) {
            if ((e.campos[d.bic] || '') === el.value)
                return;
            e.campos[d.bic] = el.value;
        }
        else {
            if (e[d.bif] === el.value) {
                if (ev.type === 'change' && d.bif === 'nome' && nomeAntes !== el.value) {
                    trocarNome(nomeAntes, el.value);
                    nomeAntes = el.value;
                    saveSession();
                }
                return;
            }
            e[d.bif] = el.value;
        }
        if (d.bif === 'tipo')
            tipoDe(e.tipo).c.forEach(c => { if (c[3] && !(e.campos[c[0]] || '').trim())
                e.seg[c[0]] = true; });
        tocar(e);
        saveSession();
        if (d.bif === 'tipo')
            pintar();
        else if (['nome', 'pasta'].includes(d.bif))
            pintarLista();
    }
    document.addEventListener('input', campo);
    document.addEventListener('change', campo);
    document.addEventListener('keydown', ev => { if (ev.key === 'Enter' && ev.target.id === 'biCampoN') {
        ev.preventDefault();
        const e = sel ? porId(sel) : null;
        if (e)
            porCampo(e);
    } });
    Cloud.onUser(() => setTimeout(carregar, 0));
    if (Cloud.user)
        setTimeout(carregar, 0);
    /* ---------- Para fichas.ts: a entrada de cada ficha ---------- */
    const daFicha = (k) => vivas().find(e => fichaDe(e) === k) || null;
    const fichas = {
        entrada: (k) => { const e = daFicha(k); return e ? { id: e.id, nome: nomeDe(e), citada: nasFichas(e) } : null; },
        livres: () => vivas().filter(e => !fichaDe(e) && PESSOA.includes(e.tipo)).map(e => ({ id: e.id, nome: nomeDe(e) })),
        criar: f => { const e = criarDaFicha(f); saveSession(); pintar(); return e.id; },
        ligar: (id, k) => { const e = porId(id); if (e) {
            porFicha(e, k);
            saveSession();
            pintar();
        } },
        soltar: (k) => { mundo().entradas.filter(e => fichaDe(e) === k).forEach(e => porFicha(e, '')); saveSession(); pintar(); },
        abrir: (id) => { const e = porId(id); if (e)
            lerNaMesa(e); },
        /* a ficha mudou de nome: a entrada que tinha o mesmo nome acompanha */
        renomear: (k, antes, depois) => { const e = daFicha(k); if (e && depois.trim() && chave(e.nome) === chave(antes) && antes !== depois) {
            trocarNome(e.nome, depois);
            e.nome = depois;
            tocar(e);
            saveSession();
        } }
    };
    return { carregar, chegou, cartaoMesa, inicioHtml, temNovo, botaoDoTraco, fichas,
        /* para o mapa do mundo, o calendário, o mural e o livro */
        lista: () => vivas().map(e => ({ id: e.id, nome: nomeDe(e), tipo: e.tipo, i: tipoDe(e.tipo).i, pl: tipoDe(e.tipo).pl, img: e.img })).sort((a, b) => a.nome.localeCompare(b.nome)),
        nova: (tipo, nome) => { const e = porNome(nome) || criar(tipo, nome); saveSession(); pintar(); return e.id; },
        conhece: (ent) => papel === 'jogador' ? linhas.some(l => l.ent === ent) : !!porId(ent), ehRevelada: (id) => { const e = porId(id); return !!e && !e.lixo && !!revelada(e); }, imgFora: (id) => { const e = porId(id); return e && !e.seg.img ? e.img || '' : ''; }, nomeFora: (id) => { const e = porId(id); return e ? nomeFora(e) : ''; },
        relacoes: () => Object.entries(REL).map(([k, r]) => ({ k, l: r[0], g: r[2] })),
        relacionar: (a, b, t, seg) => { const r = { id: uid(), a, b, t, seg }; if (a === b || !porId(a) || !porId(b) || acharLaco(r))
            return false; mundo().rel.push(r); if (!seg)
            [a, b].map(porId).forEach(tocar); saveSession(); pintar(); return true; },
        /* textos para o livro: com segredos (só do Mestre) ou como os jogadores veem */
        paraLivro: (secreto) => vivas().filter(e => secreto || revelada(e)).map(e => secreto ? { tipo: e.tipo, tn: tipoDe(e.tipo).pl, nome: nomeDe(e), img: e.img, campos: camposDe(e).filter(c => (e.campos[c[0]] || '').trim()).map(c => [c[1], e.campos[c[0]]]), texto: e.texto.split(MB).join(''), notas: e.notas, rel: relDe(e).map(x => x.l + ' ' + nomeDe(x.o)) }
            : (p => ({ tipo: p.tipo, tn: tipoDe(p.tipo).pl, nome: p.nome, img: p.img, campos: p.campos, texto: p.texto, notas: '', rel: p.rel.map(r => r.l + ' ' + r.nome) }))(publica(e, revelada(e).para))).map(x => Object.assign(x, { texto: x.texto.replace(LINK, (t, n, r) => (r || '').trim() || n.trim()), notas: x.notas.replace(LINK, (t, n, r) => (r || '').trim() || n.trim()) })) };
})();
