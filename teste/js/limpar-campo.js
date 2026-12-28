"use strict";
/* Limpar o campo de batalha: o Mestre tira de uma vez o que está no tabuleiro.
   - inimigos e NPCs saem da mesa (os NPCs da campanha continuam na campanha);
   - personagens dos jogadores só saem do mapa: ficam guardados (c.reserva) com PV, PF e condições, e voltam por um botão;
   - áreas de mágica, névoa e imagem de fundo são apagadas do tabuleiro (os mapas salvos continuam na campanha).
   A janela é a confirmação. Enquanto o campo continuar como a limpeza deixou, dá para desfazer. */
const LimparCampo = (function () {
    const chars = () => sessionState.master.chars, guardados = () => chars().filter(c => c.reserva);
    const pode = () => papel !== 'jogador';
    const dlg = document.createElement('dialog');
    dlg.id = 'limparDialog';
    dlg.className = 'mu-dlg';
    dlg.setAttribute('aria-label', 'Limpar o campo de batalha');
    document.body.appendChild(dlg);
    const fechar = () => { if (dlg.open)
        dlg.close(); };
    let volta = null; // o que a última limpeza tirou
    /* o que há no campo agora */
    function partes() {
        const G = TT.st(), npcs = mesaNpcs().length + chars().filter(c => c.npc).length, pjs = chars().filter(c => !c.npc && !c.reserva).length;
        const areas = (G.areas || []).length, nevoa = !!(G.nevoa && G.nevoa.on), P = masterProfile();
        const salvo = !!G.bg && Array.isArray(P.mapas) && P.mapas.some(m => m.bg === G.bg);
        return [
            { k: 'npcs', n: 'Inimigos e NPCs', q: npcs, d: 'Saem da mesa. Os NPCs salvos continuam na campanha.' },
            { k: 'pjs', n: 'Personagens dos jogadores', q: pjs, d: 'Só saem do mapa: PV, PF e condições ficam guardados.' },
            { k: 'areas', n: 'Áreas de mágica', q: areas, d: '' },
            { k: 'nevoa', n: 'Névoa', q: nevoa ? 1 : 0, sim: true, d: 'Os jogadores passam a ver o mapa inteiro.' },
            { k: 'bg', n: 'Imagem de fundo', q: G.bg ? 1 : 0, sim: true, d: salvo ? 'O mapa continua salvo na campanha.' : 'Atenção: esta imagem não está salva nos mapas da campanha.' }
        ].filter(x => x.q);
    }
    /* como o campo está: se mudar depois da limpeza, desfazer não faz mais sentido */
    const marca = () => { const G = TT.st(); return JSON.stringify([masterProfile().name || '', mesaNpcs().map(n => n.id), chars().map(c => [c.id, !!c.reserva]), (G.areas || []).map(a => a.id), !!(G.nevoa && G.nevoa.on), (G.bg || '').length, G.campMap || null]); };
    function abrir() {
        const L = partes();
        if (!L.length) {
            toast('O campo de batalha já está vazio.');
            return;
        }
        dlg.innerHTML = `<div class="dlg-head"><h2 tabindex="-1" autofocus>Limpar o campo de batalha</h2><button type="button" class="x" data-lc="fechar" aria-label="Fechar">×</button></div>
      <div class="cl-body"><p>Tudo o que estiver marcado sai do tabuleiro, e a ordem de ação recomeça.</p>
      <div class="lc-lista">${L.map(x => `<label><input type="checkbox" data-lcparte="${x.k}" checked><span><b>${x.n}${x.sim ? '' : ` (${x.q})`}</b>${x.d ? `<small>${x.d}</small>` : ''}</span></label>`).join('')}</div>
      <div class="cl-row"><button type="button" class="btn primary" data-lc="limpar">🧹 Limpar tudo</button><button type="button" class="btn ghost" data-lc="fechar">Cancelar</button></div></div>`;
        if (dlg.showModal)
            dlg.showModal();
        else
            dlg.setAttribute('open', '');
    }
    const marcadas = () => [...dlg.querySelectorAll('[data-lcparte]')].filter(i => i.checked).map(i => i.dataset.lcparte);
    function limpar(tira) {
        const S = sessionState, G = TT.st(), M = mesaState(), tem = k => tira.includes(k);
        volta = { turn: M.turn, sel: G.sel, cols: G.cols, rows: G.rows, tokens: JSON.parse(JSON.stringify(G.tokens)), npcs: null, tirados: [], guardou: [], areas: null, nevoa: null, bg: null };
        if (tem('npcs')) {
            volta.npcs = mesaNpcs();
            volta.tirados = chars().filter(c => c.npc);
            S.master.npcs = [];
            S.master.chars = chars().filter(c => !c.npc);
        }
        if (tem('pjs'))
            chars().forEach(c => { if (!c.npc && !c.reserva) {
                c.reserva = true;
                volta.guardou.push(c.id);
            } });
        if (tem('areas')) {
            volta.areas = G.areas;
            G.areas = [];
        }
        if (tem('nevoa')) {
            volta.nevoa = G.nevoa;
            G.nevoa = { on: false, vis: {} };
        }
        if (tem('bg')) {
            volta.bg = { bg: G.bg, campMap: G.campMap, campMapNome: G.campMapNome };
            G.bg = null;
            delete G.campMap;
            delete G.campMapNome;
        }
        if (G.tool === 'area' || G.tool === 'nevoa')
            G.tool = 'mover';
        M.turn = null;
        G.sel = null;
        volta.marca = marca();
        ttRender();
        toast(partes().length ? 'Pronto: o que você marcou saiu do tabuleiro.' : 'Campo de batalha limpo.');
    }
    function desfazer() {
        const v = volta;
        volta = null;
        if (!v || v.marca !== marca()) {
            ttRender();
            return;
        }
        const S = sessionState, G = TT.st(), M = mesaState(); // nesta ordem: TT.st() troca o objeto de mesaState()
        if (v.npcs) {
            S.master.npcs = v.npcs;
            S.master.chars = chars().concat(v.tirados);
        }
        chars().forEach(c => { if (v.guardou.includes(c.id))
            delete c.reserva; });
        if (v.areas)
            G.areas = v.areas;
        if (v.nevoa)
            G.nevoa = v.nevoa;
        if (v.bg)
            Object.assign(G, v.bg);
        Object.assign(G, { tokens: v.tokens, sel: v.sel, cols: v.cols, rows: v.rows });
        M.turn = v.turn;
        ttRender();
        toast('Tudo voltou para o tabuleiro.');
    }
    function trazer() { guardados().forEach(c => { delete c.reserva; }); ttRender(); toast('Os personagens voltaram para o tabuleiro.'); }
    const _mm = mesaMap;
    // @ts-expect-error A função original é trocada de propósito por uma versão ampliada.
    mesaMap = function () {
        const h = _mm();
        if (!pode() || h.indexOf('id="ttMap"') < 0)
            return h; // o tabuleiro ao vivo do jogador não tem o botão
        if (volta && volta.marca !== marca())
            volta = null;
        const n = guardados().length;
        return h.replace('<details class="tt-cfg">', `<button type="button" class="btn" data-lc="abrir" title="Tira do tabuleiro inimigos, personagens, áreas, névoa e imagem">🧹 Limpar campo</button>${volta ? '<button type="button" class="btn" data-lc="desfazer">↩ Desfazer limpeza</button>' : ''}${n ? `<button type="button" class="btn" data-lc="trazer" title="Põe de volta no mapa os personagens guardados">Trazer personagens (${n})</button>` : ''}<details class="tt-cfg">`);
    };
    document.addEventListener('click', ev => {
        const b = ev.target.closest('[data-lc]');
        if (!b || !pode())
            return;
        const a = b.dataset.lc;
        if (a === 'abrir')
            abrir();
        else if (a === 'fechar')
            fechar();
        else if (a === 'limpar') {
            const t = marcadas();
            if (!t.length) {
                toast('Marque o que sai do tabuleiro.');
                return;
            }
            fechar();
            limpar(t);
        }
        else if (a === 'desfazer')
            desfazer();
        else if (a === 'trazer')
            trazer();
    });
    return { abrir, limpar, desfazer };
})();
