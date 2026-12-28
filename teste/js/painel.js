"use strict";
/* Painel inicial (etapa 6 das próximas etapas): abaixo dos cartões de papel, o Início mostra
   Jogador → os personagens (a ficha aberta e as fichas da nuvem) e a campanha em que ele está;
   Mestre → as campanhas (a aberta e as da nuvem) e "Continuar a última sessão", que reabre a Mesa no mesmo mapa e na mesma vez. */
(function () {
    const cards = document.querySelector('.papel-cards');
    if (!cards)
        return;
    const box = document.createElement('section');
    box.className = 'painel-ini';
    box.id = 'painelIni';
    box.setAttribute('aria-label', 'Painel');
    cards.insertAdjacentElement('afterend', box);
    const temNuvem = typeof Cloud !== 'undefined' && Cloud, temNv = typeof Nuvem !== 'undefined' && Nuvem;
    let nuvemLista = null, nuvemDe = null, carregando = false; // fichas (Jogador) ou campanhas (Mestre) da conta
    const quando = t => { try {
        return new Date(t).toLocaleDateString('pt-BR', { day: 'numeric', month: 'short' }).replace('.', '');
    }
    catch (e) {
        return '';
    } };
    function ultimaSessao() {
        const M = mesaState(), G = TT.st(), L = Array.isArray(P().sessoes) ? P().sessoes : [];
        const s = L.find(x => x.status === 'andamento') || null;
        let vez = '';
        try {
            const c = combatants(false).find(x => x.key === M.turn);
            if (c)
                vez = c.name;
        }
        catch (e) { }
        const gente = sessionState.master.chars.length + mesaNpcs().length;
        if (!s && !gente && !G.bg)
            return null;
        return { s, vez, mapa: G.bg ? (G.campMapNome || 'mapa sem nome') : '', gente };
    }
    const P = () => masterProfile();
    function jogadorHtml() {
        const m = characterState.meta, cj = temNv ? Nuvem.campanhaJogador : null, lig = temNuvem ? Cloud.ligada() : null;
        let resumo = '';
        try {
            const o = CoreEngine.compute(characterState);
            resumo = `${fmtPts(o.points.spent)} de ${characterState.campaign.points} pontos · PV ${o.pv}`;
        }
        catch (e) { }
        const aberta = m.nome ? `<li class="on"><span><b>${esc(m.nome)}</b><small>aberta agora${m.raca ? ' · ' + esc(m.raca) : ''}${resumo ? ' · ' + resumo : ''}</small></span><button type="button" class="btn" data-pi="ficha">Abrir a ficha</button></li>` : '';
        const outras = (nuvemLista || []).filter(f => f.id !== lig).slice(0, 5).map(f => `<li><span><b>${esc(f.nome || 'Personagem sem nome')}</b><small>na nuvem · salva ${esc(quando(f.atualizado_em))}</small></span><button type="button" class="btn ghost" data-pi="abrirficha" data-id="${esc(f.id)}">Abrir</button></li>`).join('');
        const nuvemTxt = !temNuvem ? '' : !Cloud.user ? '<p class="hint">Entre na conta (botão ☁ no topo) para ver aqui as fichas salvas na nuvem.</p>' : nuvemLista === null ? '<p class="hint">Carregando as fichas da nuvem…</p>' : '';
        const t = playerTrack ? (() => { try {
            return playerTrack();
        }
        catch (e) {
            return null;
        } })() : null;
        return `<div class="pi-col"><h2>Seus personagens</h2>${typeof Recompensas !== 'undefined' ? Recompensas.html(true) : ''}${aberta || outras ? `<ul class="pi-lista">${aberta}${outras}</ul>` : '<p class="hint">Nenhum personagem ainda. Toque em "Sou Jogador" para montar a ficha.</p>'}${nuvemTxt}
        <div class="pi-btns"><button type="button" class="btn ghost" data-pi="nova">＋ Nova ficha</button></div></div>
      <div class="pi-col"><h2>Mesa</h2>${cj ? `<p>Campanha <b>${esc(cj.nome || '')}</b>${cj.mestre ? ' · Mestre ' + esc(cj.mestre) : ''}. A mesa ao vivo abre com o Tabuleiro.</p>` : '<p class="hint">Sem campanha. Abra o link que o Mestre mandou ou digite o código. Dá para jogar mesmo assim, com a ficha livre.</p>' + (temNv ? '<form class="pi-codigo" data-picodigo><input name="codigo" aria-label="Código do convite" placeholder="Código do convite" autocomplete="off" required><button class="btn">Entrar</button></form>' : '')}
        ${m.nome ? `<div class="pi-btns"><button type="button" class="btn primary" data-pi="mesa">▶ ${cj ? 'Entrar na mesa' : 'Ir para a mesa'}</button></div>` : ''}${t && t.pv !== null && m.nome ? `<p class="hint">Última sessão: PV ${t.pv}${t.pf !== null ? ', PF ' + t.pf : ''}${(t.entries || []).length ? ', ' + esc(t.entries.map(e => e.text).join(', ')) : ''}.</p>` : ''}${typeof Handouts !== 'undefined' && Handouts ? Handouts.inicioHtml() : ''}${typeof Biblioteca !== 'undefined' && Biblioteca ? Biblioteca.inicioHtml() : ''}${typeof Entregas !== 'undefined' && Entregas ? Entregas.inicioHtml() : ''}</div>`;
    }
    function mestreHtml() {
        const p = P(), ult = ultimaSessao(), cur = temNv ? Nuvem.campanhaMestre : null;
        const sess = Array.isArray(p.sessoes) ? p.sessoes : [], feitas = sess.filter(s => s.status === 'encerrada').length;
        const aberta = `<li class="on"><span><b>${esc(p.name || 'Campanha sem nome')}</b><small>aberta agora · ${feitas} sess${feitas === 1 ? 'ão' : 'ões'} · ${sessionState.master.chars.filter(c => !c.npc).length} personagens${cur ? ' · na nuvem' : ''}</small></span><button type="button" class="btn" data-pi="campanha">Abrir a campanha</button></li>`;
        const outras = (nuvemLista || []).filter(c => c.id !== cur).slice(0, 5).map(c => `<li><span><b>${esc(c.nome || 'Campanha sem nome')}</b><small>na nuvem · salva ${esc(quando(c.atualizado_em))}</small></span><button type="button" class="btn ghost" data-pi="abrircamp" data-id="${esc(c.id)}">Abrir</button></li>`).join('');
        const nuvemTxt = !temNuvem ? '' : !Cloud.user ? '<p class="hint">Entre na conta (botão ☁ no topo) para ver aqui as campanhas salvas na nuvem.</p>' : nuvemLista === null ? '<p class="hint">Carregando as campanhas da nuvem…</p>' : '';
        const cont = ult ? `<div class="pi-cont"><div><small>Última sessão</small><b>${ult.s ? `Sessão ${ult.s.n}${ult.s.titulo ? ' · ' + esc(ult.s.titulo) : ''} em andamento` : 'Mesa montada'}</b>
        <span>${[ult.mapa && 'Mapa: ' + esc(ult.mapa), ult.vez && 'vez de ' + esc(ult.vez), ult.gente && ult.gente + ' na mesa'].filter(Boolean).join(' · ')}</span></div>
        <button type="button" class="btn primary" data-pi="continuar">▶ Continuar a última sessão</button></div>` : '<p class="hint">Nenhuma mesa montada ainda. Comece uma sessão na Campanha.</p>';
        return `<div class="pi-col"><h2>Suas campanhas</h2><ul class="pi-lista">${aberta}${outras}</ul>${nuvemTxt}</div>
      <div class="pi-col"><h2>Mesa</h2>${cont}</div>`;
    }
    function pintar() {
        box.hidden = !papel;
        if (!papel) {
            box.innerHTML = '';
            return;
        }
        box.innerHTML = papel === 'mestre' ? mestreHtml() : jogadorHtml();
        carregarNuvem();
    }
    async function carregarNuvem() {
        if (!temNuvem || !Cloud.user || carregando)
            return;
        const chave = papel + ':' + Cloud.user.id;
        if (nuvemDe === chave)
            return;
        carregando = true;
        try {
            nuvemLista = papel === 'mestre' ? (temNv ? await Nuvem.listarCampanhas() : []) : await Cloud.fichas();
            nuvemDe = chave;
        }
        catch (e) {
            nuvemLista = [];
            nuvemDe = chave;
        }
        carregando = false;
        if (document.body.dataset.view === 'inicio')
            pintar();
    }
    box.addEventListener('click', ev => {
        const b = ev.target.closest('[data-pi]');
        if (!b)
            return;
        const a = b.dataset.pi;
        if (a === 'ficha')
            setView('ficha');
        else if (a === 'nova') {
            setView('ficha');
            const n = $('btnNew');
            if (n)
                n.click();
        }
        else if (a === 'abrirficha') {
            nuvemDe = null;
            Cloud.openRow(b.dataset.id);
        }
        else if (a === 'mesa' || a === 'continuar') {
            const M = mesaState();
            M.mode = 'mapa';
            saveSession();
            setView('mesa');
        }
        else if (a === 'campanha')
            setView('sessao');
        else if (a === 'abrircamp') {
            nuvemDe = null;
            Nuvem.abrirCampanha(b.dataset.id).then(() => { if (document.body.dataset.view === 'inicio')
                pintar(); });
        }
    });
    box.addEventListener('submit', ev => { const f = ev.target.closest('[data-picodigo]'); if (!f)
        return; ev.preventDefault(); Nuvem.usarCodigo(f.codigo.value); });
    const _sv = setView;
    // @ts-expect-error A função original é trocada de propósito por uma versão ampliada.
    setView = function (v) { _sv(v); if (v === 'inicio')
        pintar(); };
    document.querySelectorAll('[data-papel-card]').forEach(c => c.addEventListener('click', () => { nuvemDe = null; setTimeout(pintar, 0); }));
    if (temNuvem)
        Cloud.onUser(() => { nuvemLista = null; nuvemDe = null; if (document.body.dataset.view === 'inicio')
            pintar(); });
    pintar();
})();
