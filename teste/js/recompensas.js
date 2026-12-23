"use strict";
/* Recompensas chegando à ficha (etapa 5 das próximas etapas).
   Quando o Mestre encerra uma sessão, os pontos e itens de "Recompensas" vão para os jogadores junto com as regras
   (campanha na nuvem ou arquivo da campanha), cada um com a marca "Sessão N".
   O jogador aceita: os pontos entram na Evolução e no total da ficha, e os itens vão para o equipamento. */
const Recompensas = (function () {
    /* ---------- Mestre: as recompensas das sessões encerradas entram no que os jogadores recebem ---------- */
    const _pfp = profileForPlayers;
    // @ts-expect-error A função original é trocada de propósito por uma versão ampliada.
    profileForPlayers = function (P) {
        const out = _pfp(P), chars = sessionState.master.chars.filter(c => !c.npc);
        out.premios = (Array.isArray(P.sessoes) ? P.sessoes : []).filter(s => s.status === 'encerrada').flatMap(s => Object.entries(s.recompensas || {}).filter(([, r]) => (+r.pts || 0) || String(r.itens || '').trim()).map(([nome, r]) => {
            const c = chars.find(x => sheetName(x.sheet) === nome);
            return { id: s.id + ':' + nome, sess: s.n, titulo: s.titulo || '', nome, ficha: (c && c.ficha) || null, pts: +r.pts || 0, itens: String(r.itens || '').trim(), data: s.data || '' };
        }));
        return out;
    };
    /* ---------- Jogador ---------- */
    const S = () => characterState;
    const marcas = () => { const s = S(); if (!s.premios || typeof s.premios !== 'object')
        s.premios = {}; return s.premios; };
    const minhaFicha = () => typeof Cloud !== 'undefined' && Cloud ? Cloud.ligada() : null;
    function pendentes() {
        const P = campaignProfile, nome = sheetName(S()).trim(), f = minhaFicha(), m = marcas();
        if (!P || !Array.isArray(P.premios) || !nome)
            return [];
        return P.premios.filter(p => !m[p.id] && (p.ficha ? p.ficha === f || (!f && p.nome === nome) : p.nome === nome));
    }
    const evoTotal = s => (Array.isArray(s.evolucao) ? s.evolucao : []).reduce((a, x) => a + (+x.pts || 0), 0);
    // as regras da campanha trazem a pontuação inicial; os pontos ganhos em sessão continuam somados
    const _ap = applyProfile;
    // @ts-expect-error A função original é trocada de propósito por uma versão ampliada.
    applyProfile = function (P) {
        const r = _ap(P);
        if (Number.isFinite(+P.points))
            S().campaign.points = +P.points + evoTotal(S());
        setTimeout(pintarTudo, 0);
        return r;
    };
    const itensDe = txt => String(txt || '').split(/[;,\n](?![^(]*\))/).map(x => x.trim()).filter(Boolean);
    function aceitar(id) {
        const P = campaignProfile, p = P && (P.premios || []).find(x => x.id === id);
        if (!p)
            return;
        const s = S();
        if (p.pts) {
            evoList(s).push({ id: uid(), sess: String(p.sess), pts: p.pts, note: p.titulo || 'Recompensa do Mestre', date: new Date().toLocaleDateString('pt-BR'), premio: p.id });
            s.campaign.points = (+s.campaign.points || 100) + p.pts;
        }
        const itens = itensDe(p.itens);
        itens.forEach(n => s.items.push({ id: uid(), name: n, qty: 1, kg: 0, cost: 0, carried: true }));
        marcas()[id] = 'aceito';
        saveLocal(false);
        if (typeof renderItems === 'function')
            renderItems();
        updateCharacterSheet();
        toast(`${p.pts ? `+${p.pts} pontos para gastar` : ''}${p.pts && itens.length ? ' e ' : ''}${itens.length ? itens.length + (itens.length === 1 ? ' item no equipamento' : ' itens no equipamento') : ''}. Sessão ${p.sess}.`);
        pintarTudo();
    }
    function recusar(id) { marcas()[id] = 'recusado'; saveLocal(false); pintarTudo(); }
    /* o cartão "Recompensas novas", na ficha, no Início e no painel da Mesa */
    function html(curto) {
        const L = pendentes();
        if (!L.length)
            return '';
        return `<div class="rc-box${curto ? ' curto' : ''}" role="status"><h3>🎁 Recompensas do Mestre</h3><ul>${L.map(p => `<li><span class="rc-sess">Sessão ${p.sess}</span>
        <span class="rc-o">${p.pts ? `<b>+${p.pts} pontos</b>` : ''}${p.pts && p.itens ? ' · ' : ''}${p.itens ? esc(p.itens) : ''}${p.titulo && !curto ? `<small>${esc(p.titulo)}</small>` : ''}</span>
        <span class="rc-b"><button type="button" class="btn primary sm" data-rc="ok" data-id="${esc(p.id)}">Aceitar</button>${curto ? '' : `<button type="button" class="btn ghost sm" data-rc="no" data-id="${esc(p.id)}" title="Não é para este personagem">Não é meu</button>`}</span></li>`).join('')}</ul>
      ${curto ? '' : '<p class="hint">Os pontos entram na Evolução e no total da ficha, para você gastar. Os itens vão para o equipamento.</p>'}</div>`;
    }
    function pintarFicha() {
        let el = $('premiosBox');
        if (!el) {
            const b = $('campaignBanner');
            if (!b)
                return;
            el = document.createElement('div');
            el.id = 'premiosBox';
            b.insertAdjacentElement('afterend', el);
        }
        el.innerHTML = papel === 'mestre' ? '' : html(false);
    }
    function pintarTudo() {
        pintarFicha();
        const v = document.body.dataset.view;
        if (v === 'inicio' && typeof setView === 'function') {
            const pi = $('painelIni');
            if (pi && !pi.hidden)
                setView('inicio');
        }
        else if (v === 'mesa') {
            const r = document.querySelector('#mesaView .rc-box');
            const tem = pendentes().length;
            if (r || tem)
                renderMesa();
        }
    }
    document.addEventListener('click', ev => {
        const b = ev.target.closest('[data-rc]');
        if (!b)
            return;
        if (b.dataset.rc === 'ok')
            aceitar(b.dataset.id);
        else
            recusar(b.dataset.id);
    });
    pintarFicha();
    return { html, pendentes, pintar: pintarTudo };
})();
