"use strict";
/* Campo de treino do Jogador: sem a mesa de um Mestre, a Mesa vira um campo só dele, para testar ataques, mágicas e movimento.
   Os dados ficam em sessionState.treino (session.ts) e nunca se misturam com a mesa que o Mestre monta neste navegador.
   Quem está numa campanha vê a mesa real, e pode sair dela por um instante com "Treinar sozinho" (a ficha e a campanha não mudam). */
const Treino = (function () {
    let sozinho = false, busca = '';
    const cj = () => typeof Nuvem !== 'undefined' && Nuvem ? Nuvem.campanhaJogador : null;
    /* ---------- Gaveta: alvos ---------- */
    function lista() {
        const q = norm(busca).trim();
        if (!q)
            return '<p class="hint">Lobo, orc, bandido, dragão… são as criaturas do bestiário.</p>';
        const L = BESTIARY.filter(b => norm(b.name).includes(q)).sort((a, b) => a.name.localeCompare(b.name, 'pt'));
        return L.slice(0, 12).map(b => `<div class="best-row"><span><b>${esc(b.name)}</b><small>${esc(b.src)} · PV ${b.pv || b.HT} · RD ${b.rd}</small></span><span class="best-btns">${[1, 3].map(n => `<button type="button" class="pill" data-mact2="npcadd" data-k="${esc(b.k)}" data-n="${n}" aria-label="Pôr ${n} no campo">+${n}</button>`).join('')}</span></div>`).join('')
            + (L.length > 12 ? `<p class="hint">Mais ${L.length - 12}. Escreva mais letras para achar.</p>` : L.length ? '' : '<p class="hint">Nenhuma criatura com esse nome.</p>');
    }
    const cartao = () => `<div class="mcard mc-painel mc-alvos"><h3>Alvos <small>só você vê este campo</small></h3>
      <div class="cl-row"><button type="button" class="btn sm" data-tr="boneco" title="Uma pessoa comum parada: ST e HT 10, PV 10, sem defesa">＋ Boneco de treino</button><button type="button" class="btn ghost sm" data-tr="zerar" title="Tira os alvos e as áreas e enche PV e PF">Recomeçar</button></div>
      <input type="search" class="m-filter" data-trbusca placeholder="Buscar criatura para enfrentar" aria-label="Buscar criatura" value="${esc(busca)}"><div id="trLista">${lista()}</div></div>`;
    /* ---------- Gaveta: as mágicas do personagem ---------- */
    const magicas = (o) => o.spells.length ? `<h4>Mágicas</h4><div class="m-list">${o.spells.map(s => `<button type="button" class="m-skill rollable" data-mact2="cast" data-sid="${esc(s.id)}"><span>${esc(s.name)}<small>${esc(s.sp ? s.sp.cost.replace(/#/g, '') + ' PF · ' + s.sp.t : '')}</small></span><b>${s.cast ?? s.nh}</b></button>`).join('')}</div>` : '';
    function boneco() {
        addNpc({ name: 'Boneco de treino', src: 'Treino', ST: 10, DX: 10, IQ: 10, HT: 10, speed: 0, move: 0, esquiva: null, aparar: null, bloqueio: null, rd: 0, attacks: [] }, 1);
        mesaNpcs().at(-1).parado = true; // fica fora da ordem de ação
    }
    function zerar() {
        const T = treino(), G = TT.st(), t = playerTrack(), M = mesaState();
        T.npcs = [];
        Object.assign(t, { pv: null, pf: null, entries: [], out: false });
        Object.assign(G, { tokens: {}, areas: [], sel: null });
        M.turn = null;
        toast('Campo de treino recomeçado.');
    }
    /* o alvo escolhido: o Jogador também joga por ele. As defesas viram botões, com a RD e os ataques logo abaixo */
    function alvoHtml(card, n) {
        const w = n.name, defs = [['Esquiva', n.esquiva], ['Aparar', n.aparar], ['Bloqueio', n.bloqueio]].filter(d => d[1] != null);
        card.querySelector('.tt-defs').outerHTML = `${defs.length ? `<div class="m-defs">${defs.map(([k, v]) => `<button type="button" class="m-def rollable"${rT(k, v, w)}><span>${k}</span><b>${v}</b></button>`).join('')}</div>` : ''}
      <p class="tt-defs"><span>RD <b>${n.rd || 0}</b></span>${defs.length ? '' : '<span>Sem defesa ativa</span>'}</p>
      ${n.attacks.length ? `<table class="atk"><tbody>${n.attacks.map(a => `<tr><td class="an">${esc(a.n)}</td><td><button type="button" class="pill"${rT('Ataque: ' + a.n, a.nh, w)}>NH <b>${a.nh}</b></button></td><td style="text-align:right"><button type="button" class="pill dmg-p"${rD('Dano: ' + a.n, a.e, a.t, w)}>${esc(a.t)} <b>${esc(a.e)}</b></button></td></tr>`).join('')}</tbody></table>` : ''}`;
        card.insertAdjacentHTML('beforeend', `${condsHtml(n.track, 'n', n.id)}<div class="cl-row"><button type="button" class="btn ghost sm" data-mact2="npcdel" data-id="${esc(n.id)}">Tirar do campo</button></div>`);
    }
    const _rm = renderMesa;
    // @ts-expect-error A função original é trocada de propósito por uma versão ampliada.
    renderMesa = function () {
        _rm();
        if (!campoDoJogador())
            return;
        const root = $('mesaView'), h2 = root.querySelector('.mesa-head h2');
        if (h2 && cj())
            h2.insertAdjacentHTML('afterend', `<button type="button" class="btn ghost sm" data-tr="${sozinho ? 'voltar' : 'sozinho'}">${sozinho ? 'Voltar à mesa do Mestre' : 'Treinar sozinho'}</button>`);
        if (!emTreino())
            return;
        const card = root.querySelector('.tt-sel:not(.m-empty)'), sel = TT.st().sel || '', n = sel.startsWith('n:') && mesaNpcs().find(x => 'n:' + x.id === sel);
        if (card && n)
            alvoHtml(card, n);
    };
    document.addEventListener('click', ev => {
        const b = ev.target.closest('[data-tr]');
        if (!b || !campoDoJogador())
            return;
        const a = b.dataset.tr;
        if (a === 'sozinho' || a === 'voltar') {
            sozinho = a === 'sozinho';
            mesaState().mode = 'mapa';
        }
        else if (!emTreino())
            return;
        else if (a === 'boneco')
            boneco();
        else if (a === 'zerar') {
            if (!armed(b, 'Confirmar: recomeçar'))
                return;
            zerar();
        }
        mesaRefresh();
    });
    document.addEventListener('input', ev => {
        if (!ev.target.matches || !ev.target.matches('[data-trbusca]'))
            return;
        busca = ev.target.value;
        const l = $('trLista');
        if (l)
            l.innerHTML = lista();
    });
    return { cartao, magicas, get sozinho() { return sozinho && !!cj(); } };
})();
