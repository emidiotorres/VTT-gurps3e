"use strict";
/* Campanha completa em arquivo (só do Mestre): exportar e importar tudo de uma vez.
   Mesmo formato do "Exportar mesa" (app gurps3e-session, kind mestre), com o tabuleiro junto (campo mesa, que pode faltar):
   os arquivos antigos continuam abrindo aqui, e os novos abrem no importador antigo.
   Ficam de fora o que só existe neste navegador: lixeira, histórico e os arquivos de som. */
const CampanhaCompleta = (function () {
    const dlg = document.createElement('dialog');
    dlg.id = 'completaDialog';
    dlg.className = 'mu-dlg';
    dlg.setAttribute('aria-label', 'Importar campanha completa');
    document.body.appendChild(dlg);
    const fechar = () => { if (dlg.open)
        dlg.close(); };
    let lida = null; // o arquivo escolhido, esperando a confirmação
    dlg.addEventListener('close', () => { lida = null; });
    const NV = () => (typeof Nuvem !== 'undefined' && Nuvem) || null;
    const copia = x => JSON.parse(JSON.stringify(x));
    function exportar() {
        const S = sessionState, P = masterProfile(), T = mesaState(), d = new Date();
        const dados = { app: 'gurps3e-session', version: 1, kind: 'mestre', completa: true, exported: d.toISOString(), master: S.master, mesa: { turn: T.turn || null, map: T.map || null } };
        const a = document.createElement('a'), dia = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
        a.href = URL.createObjectURL(new Blob([JSON.stringify(dados)], { type: 'application/json' }));
        a.download = `campanha-completa-${norm(P.name || '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'sem-nome'}-${dia}-so-mestre.json`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(a.href), 1000);
        toast('Campanha completa exportada. Não envie este arquivo aos jogadores: ele tem os seus segredos.');
    }
    /* o que há dentro, em palavras */
    function resumo(M) {
        const P = M.config || {}, n = L => (Array.isArray(L) ? L.length : 0), q = (x, um, mais) => x ? `${x} ${x === 1 ? um : mais}` : '';
        const L = [q(n(P.npcs), 'NPC', 'NPCs'), q(n(M.chars), 'ficha na mesa', 'fichas na mesa'), q(n(M.npcs), 'inimigo na mesa', 'inimigos na mesa'), q(n(P.sessoes), 'sessão', 'sessões'), q(n(P.mapas), 'mapa de batalha', 'mapas de batalha'), q(n(P.atlas), 'mapa do mundo', 'mapas do mundo'),
            q(n(P.mundo && P.mundo.entradas), 'entrada na Biblioteca', 'entradas na Biblioteca'), q(n(P.handouts), 'handout', 'handouts'), q(n(P.murais), 'mural', 'murais') + (n(P.murais) && INATIVAS.includes('mural') ? ' (guardado para uma versão futura)' : ''), q(n(P.linguas), 'língua', 'línguas')].filter(Boolean);
        return L.join(', ') || 'só as configurações';
    }
    const temAlgo = () => { const M = sessionState.master, P = masterProfile(); return !!(P.name || '').trim() || resumo(M) !== 'só as configurações'; };
    const mesma = () => !!lida && !!lida.master.config && !!lida.master.config.id && lida.master.config.id === masterProfile().id;
    /* arruma o que veio do arquivo; devolve um texto quando não dá para abrir */
    function preparar(data) {
        if (!data || typeof data !== 'object')
            return 'O arquivo não é de uma campanha.';
        if (data.app === 'gurps3e-campaign')
            return 'Este arquivo tem só as configurações, que são para os jogadores. Escolha um arquivo de "Exportar campanha completa" ou de "Exportar mesa".';
        if (data.app !== 'gurps3e-session')
            return data.attrs ? 'Este arquivo é uma ficha de personagem, não uma campanha. Fichas entram em "Importar fichas (JSON)".' : 'O arquivo não é de uma campanha exportada por este site.';
        if (data.kind === 'jogador')
            return 'Este arquivo é o acompanhamento de um jogador, não uma campanha.';
        const M = data.master;
        if (!M || !Array.isArray(M.chars))
            return 'O arquivo da campanha está incompleto.';
        const fichas = M.chars.concat(M.config && Array.isArray(M.config.npcs) ? M.config.npcs : []);
        if (fichas.some(c => !c || !c.sheet || !c.sheet.attrs || !c.sheet.meta))
            return 'O arquivo da campanha está incompleto: há uma ficha sem atributos ou sem identificação.';
        M.chars.forEach(c => { if (!c.id)
            c.id = uid(); if (!c.track)
            c.track = newTrack(sheetName(c.sheet), c.sheet.meta.jogador); });
        return null;
    }
    async function abrir(file) {
        let data;
        try {
            data = JSON.parse(await readFile(file));
        }
        catch (e) {
            alert('O arquivo não é um JSON válido.');
            return;
        }
        if (editandoNpc()) {
            alert('Há um NPC aberto na Ficha. Salve ou cancele esse NPC antes de importar outra campanha.');
            return;
        }
        const erro = preparar(data);
        if (erro) {
            alert(erro);
            return;
        }
        lida = data;
        pintar();
        if (dlg.showModal)
            dlg.showModal();
        else
            dlg.setAttribute('open', '');
    }
    function pintar() {
        const P = lida.master.config || {}, nome = (P.name || '').trim() || 'Campanha sem nome', aqui = (masterProfile().name || '').trim() || 'Campanha sem nome', em = new Date(lida.exported), tem = temAlgo(), nv = NV() && NV().campanhaMestre;
        dlg.innerHTML = `<div class="dlg-head"><h2 tabindex="-1" autofocus>Importar campanha completa</h2><button type="button" class="x" data-cc="fechar" aria-label="Fechar">×</button></div>
      <div class="cl-body"><p><b>${esc(nome)}</b>${isNaN(+em) ? '' : `, exportada em ${esc(em.toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' }))}`}</p>
      <p class="hint">No arquivo: ${esc(resumo(lida.master))}.</p>
      ${tem ? `<p class="cc-aviso"><b>A campanha aberta agora, “${esc(aqui)}”, será substituída inteira.</b> Não dá para desfazer. ${nv ? (mesma() ? 'Ela está na nuvem, e a cópia da nuvem também passa a ser a do arquivo.' : 'A cópia dela na nuvem continua guardada. A campanha do arquivo fica só neste navegador até você salvar na nuvem.') : 'Se quiser ficar com ela, exporte antes.'}</p>` : ''}
      <div class="cl-row"><button type="button" class="btn primary" data-cc="trocar">${tem ? 'Substituir pela do arquivo' : '📥 Abrir a campanha'}</button>${tem ? '<button type="button" class="btn" data-cc="exportar">📤 Exportar a atual antes</button>' : ''}<button type="button" class="btn ghost" data-cc="fechar">Cancelar</button></div></div>`;
    }
    let trocando = false;
    async function trocar(b, semNuvem) {
        if (trocando || !lida)
            return;
        const igual = mesma(), nv = NV();
        if (nv && !semNuvem) { // as últimas mudanças da campanha aberta chegam à nuvem antes de ela sair daqui
            trocando = true;
            b.disabled = true;
            let ok = false;
            try {
                ok = await nv.antesDeTrocar(igual);
            }
            catch (e) { }
            trocando = false;
            b.disabled = false;
            if (!lida)
                return;
            if (!ok) {
                b.dataset.cc = 'trocarja';
                b.textContent = 'Substituir mesmo assim';
                toast('As últimas mudanças da campanha aberta não chegaram à nuvem. Exporte a atual antes, para não perdê-las.');
                return;
            }
        }
        const S = sessionState, M = Object.assign({ chars: [], notes: '', log: [] }, copia(lida.master)), base = newProfile(), C = M.config || {};
        M.config = Object.assign(base, C, { books: Object.assign({}, base.books, C.books) });
        M.ctab = 'sessoes';
        delete M.cfecha;
        delete M.crec;
        // sem o tabuleiro no arquivo ("Exportar mesa" antigo): na mesma campanha ele fica; em outra, começa vazio
        const T = Object.assign({}, mesaState()), veio = lida.mesa;
        if (veio || !igual) {
            T.turn = (veio && veio.turn) || null;
            T.filter = '';
            if (veio && veio.map)
                T.map = copia(veio.map);
            else
                delete T.map;
        }
        // grava antes de trocar: se não couber no navegador, a campanha aberta continua como estava
        try {
            localStorage.setItem(SESSION_KEY, JSON.stringify(Object.assign({}, S, { master: M, mesa: T })));
        }
        catch (e) {
            alert('Esta campanha não cabe no espaço deste navegador. Nada foi trocado: a campanha aberta continua aqui.');
            return;
        }
        S.master = M;
        S.mesa = T;
        fechar();
        if (nv)
            nv.trocou(igual);
        else
            try {
                localStorage.removeItem('gurps3e.campanha.nuvem');
            }
            catch (e) { }
        saveSession();
        if (papel !== 'jogador')
            setView('sessao');
        else if (document.body.dataset.view === 'mesa')
            renderMesa();
        toast(`${M.config.name || 'Campanha'} importada. Você pode continuar de onde parou.`);
    }
    /* "Exportar mesa" e "Importar mesa", do Mestre, usam o mesmo arquivo e a mesma confirmação */
    const _es = exportSession, _is = importSession;
    // @ts-expect-error A função original é trocada de propósito por uma versão ampliada.
    exportSession = function () { if (sessionState.mode === 'jogador')
        _es();
    else
        exportar(); };
    // @ts-expect-error A função original é trocada de propósito por uma versão ampliada.
    importSession = async function (file) {
        let d = null;
        try {
            d = JSON.parse(await readFile(file));
        }
        catch (e) { }
        if (d && d.app === 'gurps3e-session' && d.kind !== 'jogador')
            await abrir(file);
        else
            await _is(file);
    };
    document.addEventListener('click', ev => {
        const b = ev.target.closest('[data-cc]');
        if (!b)
            return;
        const a = b.dataset.cc;
        if (a === 'exportar')
            exportar();
        else if (a === 'importar')
            pickFiles(false, files => abrir(files[0]));
        else if (a === 'fechar')
            fechar();
        else if (a === 'trocar' || a === 'trocarja')
            trocar(b, a === 'trocarja');
    });
    return { exportar, abrir };
})();
