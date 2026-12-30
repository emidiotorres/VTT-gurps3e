"use strict";
/* Papel de quem usa o app: Jogador ou Mestre. Escolhido no Início, guardado neste navegador.
   Define as telas da barra do topo e a guia da Mesa, e cuida dos NPCs (criados na Ficha) e dos mapas da campanha:
   Jogador → Ficha e Mesa (guias Jogador e Tabuleiro); Mestre → Campanha e Mesa (guias Mestre e Tabuleiro). */
const PAPEL_KEY = 'gurps3e.papel';
const PAPEIS = {
    jogador: { nome: 'Jogador', icone: '✦', telas: ['ficha', 'mesa'], primeira: 'ficha', mesa: 'jogador', desenho: 'ficha' },
    mestre: { nome: 'Mestre', icone: '⚜', telas: ['sessao', 'mesa'], primeira: 'sessao', mesa: 'mestre', desenho: 'sessao' },
};
let papel = null;
try {
    const p = localStorage.getItem(PAPEL_KEY);
    if (PAPEIS[p])
        papel = p;
}
catch (e) { }
/* põe uma cópia do NPC na mesa. A cópia guarda de onde veio (npc), para acompanhar as mudanças da ficha */
/* abre na Ficha um NPC já preenchido, ainda sem salvar na campanha (usado pelo gerador) */
let abrirNpcNovo = () => { };
function npcNaMesa(n) { const data = JSON.parse(JSON.stringify(n.sheet)); sessionState.master.chars.push({ id: uid(), sheet: data, track: newTrack(sheetName(data), 'NPC'), addedAt: Date.now(), npc: n.id }); }
/* ---------- O NPC segue as regras da campanha do Mestre ----------
   Com um NPC aberto na Ficha, campaignProfile passa a ser a campanha do Mestre (pontos, limites, livros, regras, restrições e arsenal).
   Isso não é gravado: a campanha em que a pessoa joga (CAMPAIGN_KEY) volta quando o NPC é salvo ou cancelado.
   npcPontos, na ficha, é a pontuação própria de um NPC; sem ele, valem os pontos da campanha. */
function perfilDosNpcs() { const P = profileForPlayers(masterProfile()); delete P.premios; return P; } // as recompensas são dos jogadores
function regrasNoNpc() {
    if (!editandoNpc())
        return;
    campaignProfile = perfilDosNpcs();
    aplicarRegrasNpc();
}
function aplicarRegrasNpc() {
    applyProfile(campaignProfile);
    const S = characterState;
    if (!Array.isArray(campaignProfile.races))
        S.campaign.races = null; // sem lista na campanha, todas valem
    if (Number.isFinite(S.npcPontos))
        S.campaign.points = S.npcPontos;
}
function regrasDoJogador() { try {
    campaignProfile = JSON.parse(localStorage.getItem(CAMPAIGN_KEY)) || null;
}
catch (e) {
    campaignProfile = null;
} }
/* roda fn com uma ficha avulsa no lugar da aberta e as regras dos NPCs valendo; no fim, tudo volta */
function comFichaDeNpc(st, fn) {
    const antes = characterState, perfil = campaignProfile, conta = derived;
    try {
        characterState = st;
        campaignProfile = perfilDosNpcs();
        aplicarRegrasNpc();
        return fn();
    }
    finally {
        characterState = antes;
        campaignProfile = perfil;
        derived = conta;
        CoreEngine.camp = antes.campaign;
    }
}
/* o mesmo para o Jogador: a ficha avulsa segue a campanha em que ele entrou ou, sem campanha, o que já vem marcado nela */
function comFichaDoJogador(st, fn) {
    const antes = characterState, conta = derived;
    try {
        characterState = st;
        if (campaignProfile)
            applyProfile(campaignProfile);
        return fn();
    }
    finally {
        characterState = antes;
        derived = conta;
        CoreEngine.camp = antes.campaign;
    }
}
(function () {
    const chip = $('papelChip');
    function aplicarPapel() {
        const P = PAPEIS[papel];
        document.body.dataset.papel = papel || '';
        // sem papel escolhido, só o Início aparece na barra
        document.querySelectorAll('[data-view-btn]').forEach(b => { const v = b.dataset.viewBtn; b.hidden = v !== 'inicio' && !(P && P.telas.includes(v)); });
        if (chip) {
            chip.hidden = !P;
            if (P) {
                chip.innerHTML = `${P.icone} ${P.nome} <span>· trocar</span>`;
                chip.setAttribute('aria-label', `Papel: ${P.nome}. Trocar no Início`);
            }
        }
        document.querySelectorAll('[data-papel-card]').forEach(c => c.classList.toggle('is-papel', c.dataset.papelCard === papel));
        window.dispatchEvent(new Event('resize')); // reposiciona o marcador deslizante da barra
    }
    function escolher(p) {
        papel = p;
        try {
            localStorage.setItem(PAPEL_KEY, p);
        }
        catch (e) { }
        const M = mesaState();
        M.mode = PAPEIS[p].mesa;
        saveSession();
        aplicarPapel();
        setView(PAPEIS[p].primeira);
    }
    document.querySelectorAll('[data-papel-card]').forEach(c => {
        c.addEventListener('click', () => escolher(c.dataset.papelCard));
        const src = HOME_ICONS[PAPEIS[c.dataset.papelCard].desenho], i = c.querySelector('.hc-gem i');
        if (src && i) {
            i.style.setProperty('--gi', `url("${src}")`);
            i.classList.add('hc-img');
            i.setAttribute('aria-hidden', 'true');
        }
    });
    if (chip)
        chip.addEventListener('click', () => setView('inicio'));
    // Mesa: só a guia do papel e o Tabuleiro
    const _rm = renderMesa;
    // @ts-expect-error A função original é trocada de propósito por uma versão ampliada.
    renderMesa = function () {
        const P = PAPEIS[papel], M = mesaState();
        if (P && M.mode !== P.mesa && M.mode !== 'mapa')
            M.mode = P.mesa;
        _rm();
        if (P)
            document.querySelectorAll('#mesaView [data-mact="mode"]').forEach(b => { b.hidden = b.dataset.m !== P.mesa && b.dataset.m !== 'mapa'; });
    };
    // uma tela fora do papel (por exemplo, aberta por um atalho) não fica presa: volta ao Início
    const _sv = setView;
    // @ts-expect-error A função original é trocada de propósito por uma versão ampliada.
    setView = function (v) {
        const P = PAPEIS[papel], npc = v === 'ficha' && localStorage.getItem('gurps3e.npc.edicao');
        if (v !== 'inicio' && !npc && !(P && P.telas.includes(v)))
            v = 'inicio';
        if (npc) {
            regrasNoNpc();
            renderStatic();
            updateCharacterSheet();
            npcBar();
        } // o Mestre pode ter mudado a campanha no meio
        _sv(v);
    };
    // Ficha livre: sem campanha do Mestre, o jogador escolhe pontos, limites e livros
    const box = $('campaignBox');
    if (box)
        box.querySelector('summary').insertAdjacentHTML('afterend', '<p class="hint papel-livre" id="fichaLivre">Ficha livre: sem campanha do Mestre, você escolhe aqui os pontos e os limites, e marca os livros na lista acima. Se depois entrar numa campanha, as regras dela passam a valer.</p>');
    const _ucs = updateCharacterSheet;
    // @ts-expect-error A função original é trocada de propósito por uma versão ampliada.
    updateCharacterSheet = function () { const out = _ucs.apply(this, arguments); const h = $('fichaLivre'); if (h)
        h.hidden = !!campaignProfile; return out; };
    /* ---------- NPCs da campanha: o Mestre cria e edita na Ficha e salva na Campanha ----------
       Enquanto edita um NPC, a ficha aberta é o NPC; a ficha que estava aberta fica guardada em NPC_EDIT_KEY
       e volta ao salvar ou cancelar. Os NPCs ficam em masterProfile().npcs e não vão no arquivo dos jogadores. */
    const NPC_EDIT_KEY = 'gurps3e.npc.edicao';
    const npcList = () => { const P = masterProfile(); if (!Array.isArray(P.npcs))
        P.npcs = []; return P.npcs; };
    const npcEdit = () => { try {
        return JSON.parse(localStorage.getItem(NPC_EDIT_KEY));
    }
    catch (e) {
        return null;
    } };
    const abrirFicha = st => { characterState = migrate(JSON.parse(JSON.stringify(st))); renderStatic(); updateCharacterSheet(); saveLocal(false); };
    function npcBar() {
        const bar = $('npcBar'), E = npcEdit();
        if (!bar)
            return;
        bar.hidden = !E;
        if (E)
            bar.innerHTML = `<span><b>⚜ ${E.id ? 'Editando' : 'Criando'} um NPC</b> para ${masterProfile().name ? 'a campanha ' + esc(masterProfile().name) : 'a sua campanha'}. A sua ficha volta quando você terminar.</span>
      <label class="npc-pts">Pontos deste NPC <input type="number" step="5" min="0" data-npcpts value="${characterState.campaign.points}" title="A campanha usa ${+masterProfile().points || 0}. Mude aqui só para este NPC."></label>
      <span class="npc-bar-btns"><button type="button" class="btn ghost" data-ge="abrirjanela">🎲 Sortear ficha</button><button type="button" class="btn primary" data-npc="salvar">💾 Salvar na campanha</button><button type="button" class="btn ghost" data-npc="cancelar">Cancelar</button></span>`;
    }
    function npcAbrir(id, nova = null) {
        if (npcEdit()) {
            setView('ficha');
            return;
        }
        const n = id && npcList().find(x => x.id === id);
        try {
            localStorage.setItem(NPC_EDIT_KEY, JSON.stringify({ id: n ? n.id : null, backup: characterState }));
        }
        catch (e) {
            toast('O navegador bloqueou o salvamento. Não dá para criar o NPC agora.');
            return;
        }
        abrirFicha(n ? n.sheet : nova || defaultState());
        if (!n)
            characterState.meta.jogador = 'NPC';
        setView('ficha');
        saveLocal(false); // o setView põe as regras da campanha
    }
    function npcFechar(salvar) {
        const E = npcEdit();
        if (!E)
            return;
        let salvo = null, antes = null;
        if (salvar) {
            const sheet = JSON.parse(JSON.stringify(characterState)), L = npcList(), i = L.findIndex(x => x.id === E.id);
            const item = { id: E.id || uid(), nome: sheetName(sheet), sheet, updated: new Date().toISOString() };
            if (i >= 0) {
                antes = L[i];
                L[i] = item;
            }
            else
                L.push(item);
            salvo = item;
            saveSession();
            toast(`${item.nome} salvo nos NPCs da campanha.`);
        }
        localStorage.removeItem(NPC_EDIT_KEY);
        regrasDoJogador();
        abrirFicha(E.backup || defaultState());
        if (salvo && typeof Fichas !== 'undefined' && Fichas)
            Fichas.npcSalvo(salvo, antes);
        npcBar();
        setView('sessao');
        if (salvo && !antes && typeof Fichas !== 'undefined' && Fichas)
            Fichas.abrir('npc:' + salvo.id, true); // acabou de nascer: onde ele aparece?
    }
    function npcSecHtml() {
        const L = npcList();
        const rows = L.map(n => {
            let info = '';
            try {
                const v = sheetView(n.sheet), o = v.out;
                info = [raceName(v), `ST ${o.final.ST} DX ${o.final.DX} IQ ${o.final.IQ} HT ${o.final.HT}`, `PV ${o.pv}`].filter(Boolean).join(' · ');
            }
            catch (e) { }
            return `<div class="ars-row"><span class="ars-k npc">NPC</span><div><b>${esc(n.nome)}</b><small>${esc(info)}</small></div>
        <span class="ars-btns"><button type="button" class="btn" data-npc="mesa" data-id="${esc(n.id)}">🎲 Levar à mesa</button><button type="button" class="btn ghost" data-npc="editar" data-id="${esc(n.id)}">✎ Editar na ficha</button><button type="button" class="btn ghost" data-npc="apagar" data-id="${esc(n.id)}">Apagar</button></span></div>`;
        }).join('');
        return `<section class="block pf-sec npc-camp"><header><h2>NPCs da campanha</h2>
        <span class="sum"><button type="button" class="btn primary" data-npc="novo">＋ Criar NPC</button></span></header>
      <p class="hint">O NPC é criado na Ficha, como um personagem completo, e fica guardado aqui. Leve à mesa quando ele entrar em cena. Os NPCs não vão no arquivo enviado aos jogadores.</p>
      ${rows ? `<div class="ars-lib">${rows}</div>` : '<p class="hint">Nenhum NPC ainda.</p>'}</section>`;
    }
    const _rs = renderSession;
    // @ts-expect-error A função original é trocada de propósito por uma versão ampliada.
    renderSession = function () {
        _rs();
        const panel = document.querySelector('#sessionView .camp-panel');
        if (panel)
            panel.insertAdjacentHTML('beforebegin', npcSecHtml());
        else
            $('sessionView').insertAdjacentHTML('beforeend', npcSecHtml());
    };
    document.addEventListener('click', ev => {
        const b = ev.target.closest('[data-npc]');
        if (!b)
            return;
        const a = b.dataset.npc, id = b.dataset.id;
        if (a === 'novo')
            npcAbrir(null);
        else if (a === 'editar')
            npcAbrir(id);
        else if (a === 'salvar')
            npcFechar(true);
        else if (a === 'cancelar') {
            if (!armed(b, 'Descartar mudanças?'))
                return;
            npcFechar(false);
        }
        else if (a === 'apagar') {
            if (!armed(b, 'Confirmar'))
                return;
            const P = masterProfile();
            P.npcs = npcList().filter(x => x.id !== id);
            if (typeof Fichas !== 'undefined' && Fichas)
                Fichas.soltarTudo('npc:' + id);
            saveSession();
            renderSession();
        }
        else if (a === 'mesa') {
            const n = npcList().find(x => x.id === id);
            if (!n)
                return;
            npcNaMesa(n);
            saveSession();
            toast(`${n.nome} entrou na mesa (guia Mestre).`);
        }
    });
    /* ---------- Mapas da campanha: imagem + grade, guardados nas configurações do Mestre ---------- */
    const mapList = () => { const P = masterProfile(); if (!Array.isArray(P.mapas))
        P.mapas = []; return P.mapas; };
    // grava já (sem esperar) para saber se o navegador aceitou: imagens ocupam espaço
    function gravarMapas(desfazer) {
        try {
            localStorage.setItem(SESSION_KEY, JSON.stringify(sessionState));
            return true;
        }
        catch (e) {
            desfazer();
            toast('Sem espaço no navegador para mais um mapa. Apague um mapa antigo ou use uma imagem menor.');
            return false;
        }
    }
    function lerImagem(file, cb) {
        const rd = new FileReader();
        rd.onload = () => {
            const img = new Image();
            img.onload = () => {
                const k = Math.min(1, 1800 / Math.max(img.width, img.height)), c = document.createElement('canvas');
                c.width = Math.round(img.width * k);
                c.height = Math.round(img.height * k);
                c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
                cb(c.toDataURL('image/jpeg', .75), c.width, c.height);
            };
            img.onerror = () => toast('Não consegui abrir essa imagem.');
            img.src = rd.result;
        };
        rd.readAsDataURL(file);
    }
    function mapaNovo(file) {
        lerImagem(file, (bg, w, h) => {
            const size = 30, L = mapList();
            const m = { id: uid(), nome: file.name.replace(/\.[^.]+$/, '') || 'Mapa', bg, size, grid: .55,
                cols: Math.max(5, Math.min(80, Math.round((w / size - .5) / 1.5))), rows: Math.max(5, Math.min(60, Math.round(h / TT.h(size) - .5))), updated: new Date().toISOString() };
            L.push(m);
            if (gravarMapas(() => L.pop())) {
                renderSession();
                toast(`Mapa ${m.nome} guardado. Ajuste a grade no tabuleiro e salve de novo.`);
            }
        });
    }
    function mapaAbrir(id) {
        const m = mapList().find(x => x.id === id);
        if (!m)
            return;
        const G = TT.st();
        Object.assign(G, { bg: m.bg, cols: m.cols, rows: m.rows, size: m.size, grid: m.grid ?? G.grid, campMap: m.id, campMapNome: m.nome });
        mesaState().mode = 'mapa';
        saveSession();
        setView('mesa');
        toast(`${m.nome} no tabuleiro.`);
    }
    function mapaSalvarDoTabuleiro() {
        const G = TT.st();
        if (!G.bg) {
            toast('Ponha uma imagem de fundo no tabuleiro antes de salvar o mapa.');
            return;
        }
        const L = mapList(), i = L.findIndex(x => x.id === G.campMap && x.bg === G.bg), old = i >= 0 ? L[i] : null; // imagem trocada = mapa novo
        const m = { ...(old || {}), id: old ? old.id : uid(), nome: old ? old.nome : 'Mapa ' + (L.length + 1), bg: G.bg, cols: G.cols, rows: G.rows, size: G.size, grid: G.grid, updated: new Date().toISOString() };
        if (old)
            L[i] = m;
        else
            L.push(m);
        if (gravarMapas(() => { if (old)
            L[i] = old;
        else
            L.pop(); })) {
            G.campMap = m.id;
            G.campMapNome = m.nome;
            saveSession();
            toast(`${m.nome} ${old ? 'atualizado' : 'salvo'} nos mapas da campanha.`);
            renderMesa();
        }
    }
    function mapSecHtml() {
        const rows = mapList().map(m => `<div class="ars-row map-row"><img class="map-thumb" src="${esc(m.bg)}" alt="">
      <div><input class="map-nome" data-mapnome="${esc(m.id)}" value="${esc(m.nome)}" aria-label="Nome do mapa"><small>${m.cols} × ${m.rows} hexes · hex de ${m.size} px</small></div>
      <span class="ars-btns"><button type="button" class="btn" data-mapa="abrir" data-id="${esc(m.id)}">⬢ Abrir no tabuleiro</button><button type="button" class="btn ghost" data-mapa="apagar" data-id="${esc(m.id)}">Apagar</button></span></div>`).join('');
        return `<section class="block pf-sec map-camp"><header><h2>Mapas da campanha</h2>
        <span class="sum"><button type="button" class="btn primary" data-mapa="novo">＋ Novo mapa (imagem)</button></span></header>
      <p class="hint">Guarde aqui os mapas das cenas. Abra no tabuleiro, ajuste o tamanho do hex em "Grade" e use "Salvar na campanha" no tabuleiro para guardar o ajuste. Os mapas ficam neste navegador e não vão no arquivo enviado aos jogadores.</p>
      ${rows ? `<div class="ars-lib">${rows}</div>` : '<p class="hint">Nenhum mapa ainda.</p>'}</section>`;
    }
    const _rs2 = renderSession;
    // @ts-expect-error A função original é trocada de propósito por uma versão ampliada.
    renderSession = function () {
        _rs2();
        const npc = document.querySelector('#sessionView .npc-camp');
        if (npc)
            npc.insertAdjacentHTML('afterend', mapSecHtml());
        else
            $('sessionView').insertAdjacentHTML('beforeend', mapSecHtml());
    };
    const _mm = mesaMap;
    // @ts-expect-error A função original é trocada de propósito por uma versão ampliada.
    mesaMap = function () {
        const h = _mm();
        if (papel === 'jogador')
            return h;
        const G = TT.st(), liga = G.campMap && mapList().some(x => x.id === G.campMap && x.bg === G.bg);
        return h.replace('<div class="tt-bar">', `<div class="tt-bar"><button type="button" class="btn" data-mapa="salvar" title="Guarda a imagem e a grade nos mapas da campanha">💾 ${liga ? 'Atualizar ' + esc(G.campMapNome || 'mapa') + ' na campanha' : 'Salvar mapa na campanha'}</button>`);
    };
    document.addEventListener('click', ev => {
        const b = ev.target.closest('[data-mapa]');
        if (!b)
            return;
        const a = b.dataset.mapa, id = b.dataset.id;
        if (a === 'novo') {
            const inp = document.createElement('input');
            inp.type = 'file';
            inp.accept = 'image/*';
            inp.onchange = () => { if (inp.files[0])
                mapaNovo(inp.files[0]); };
            inp.click();
        }
        else if (a === 'abrir')
            mapaAbrir(id);
        else if (a === 'salvar')
            mapaSalvarDoTabuleiro();
        else if (a === 'apagar') {
            if (!armed(b, 'Confirmar'))
                return;
            const P = masterProfile();
            P.mapas = mapList().filter(x => x.id !== id);
            saveSession();
            renderSession();
        }
    });
    document.addEventListener('change', ev => {
        const el = ev.target;
        if (!el.dataset || !el.dataset.mapnome)
            return;
        const m = mapList().find(x => x.id === el.dataset.mapnome);
        if (!m)
            return;
        m.nome = el.value.trim() || m.nome;
        const G = TT.st();
        if (G.campMap === m.id)
            G.campMapNome = m.nome;
        saveSession();
    });
    document.addEventListener('change', ev => {
        const el = ev.target;
        if (!el.dataset || el.dataset.npcpts === undefined)
            return;
        const v = Math.round(+el.value), S = characterState;
        if (el.value === '' || !Number.isFinite(v) || v === +masterProfile().points)
            delete S.npcPontos;
        else
            S.npcPontos = v;
        regrasNoNpc();
        renderStatic();
        updateCharacterSheet();
        saveLocal(false);
        npcBar();
    });
    abrirNpcNovo = st => npcAbrir(null, st);
    if (npcEdit()) {
        regrasNoNpc();
        renderStatic();
    }
    npcBar();
    aplicarPapel();
    updateCharacterSheet();
})();
