"use strict";
/* Mesa com o Tabuleiro no centro (etapa 1 das próximas etapas).
   A Mesa abre direto no Tabuleiro. Ao lado (no celular, embaixo do mapa) fica um painel que muda com o papel:
   Jogador → a ficha resumida (PV, PF, condições, defesas, ataques e atributos, tudo clicável para rolar);
   Mestre → NPCs e mapas da campanha, para pôr na mesa sem sair do tabuleiro.
   As guias antigas continuam como "Ficha completa" e "Painel do Mestre". */
(function(){
  const P = () => masterProfile();
  function painelJogador(){
    const sh = playerSheet();
    if (!sh) return `<div class="mcard mc-painel m-empty"><b>Sem personagem</b>Abra a sua ficha na guia Ficha completa.</div>`;
    let v; try { v = sheetView(sh); } catch (e) { return ''; }
    const o = v.out, t = playerTrack();
    if (t.pv === null) t.pv = o.pv; if (t.pf === null) t.pf = o.pf;
    return `<div class="mcard mc-painel mc-jog"><h3>${esc(sheetName(sh))} <small>Desl. ${o.move} · Vel. ${String(o.speed).replace('.', ',')}</small></h3>
      ${trackerHtml('pv', t.pv, o.pv, 'p', 'me', pvNote(t.pv, o.pv, o.final.HT))}
      ${o.pf ? trackerHtml('pf', t.pf, o.pf, 'p', 'me', pfNote(t.pf)) : ''}
      ${condsHtml(t, 'p', 'me')}
      <h4>Defesas</h4>${defsHtml(o, '', true)}
      <h4>Ataques</h4>${attacksHtml(o, '', 6)}
      <h4>Atributos</h4>${attrsHtml(o)}</div>`;
  }
  function painelMestre(){
    const npcs = Array.isArray(P().npcs) ? P().npcs : [], mapas = Array.isArray(P().mapas) ? P().mapas : [], G = TT.st();
    const naMesa = new Set(sessionState.master.chars.filter(c => c.npc).map(c => c.npc));
    return `<div class="mcard mc-painel mc-mest"><h3>NPCs da campanha <small>${npcs.length}</small></h3>
        ${npcs.length ? `<ul class="mc-lista">${npcs.map(n => `<li><span>${esc(n.nome)}${naMesa.has(n.id) ? ' <small>na mesa</small>' : ''}</span><button type="button" class="btn sm" data-npc="mesa" data-id="${esc(n.id)}">＋ Mesa</button></li>`).join('')}</ul>`
          : '<p class="hint">Crie NPCs em Campanha → Personagens e NPCs.</p>'}
        <p class="hint">Inimigos do bestiário: guia Painel do Mestre.</p></div>
      <div class="mcard mc-painel"><h3>Mapas da campanha <small>${mapas.length}</small></h3>
        ${mapas.length ? `<ul class="mc-lista">${mapas.map(m => `<li class="${G.campMap === m.id ? 'on' : ''}"><span>${esc(m.nome)}${G.campMap === m.id ? ' <small>aberto</small>' : ''}</span>${G.campMap === m.id ? '' : `<button type="button" class="btn sm" data-mapa="abrir" data-id="${esc(m.id)}">Abrir</button>`}</li>`).join('')}</ul>`
          : '<p class="hint">Guarde mapas em Campanha → Mapas.</p>'}</div>`;
  }
  const _mm = mesaMap;
  mesaMap = function(){
    const h = _mm();
    if (document.body.dataset.tv === '1') return h;
    const extra = papel === 'mestre' ? painelMestre() : papel === 'jogador' ? painelJogador() : '';
    return extra ? h.replace('<div class="dice-col">', `<div class="dice-col mc-col">${extra}`) : h;
  };
  // as guias: Tabuleiro primeiro; as outras viram "Ficha completa" e "Painel do Mestre"
  const _rm = renderMesa;
  renderMesa = function(){
    _rm();
    const seg = document.querySelector('#mesaView .mesa-head .seg'); if (!seg) return;
    const mapa = seg.querySelector('[data-m="mapa"]'), jog = seg.querySelector('[data-m="jogador"]'), mes = seg.querySelector('[data-m="mestre"]');
    if (mapa) { seg.prepend(mapa); mapa.textContent = '⬢ Tabuleiro'; }
    if (jog) jog.textContent = '✦ Ficha completa';
    if (mes) mes.textContent = '⚜ Painel do Mestre';
  };
  // entrar na Mesa pela barra do topo abre o Tabuleiro
  document.querySelectorAll('[data-view-btn="mesa"]').forEach(b => b.addEventListener('click', () => {
    const M = mesaState(); if (M.mode !== 'mapa') { M.mode = 'mapa'; saveSession(); if (document.body.dataset.view === 'mesa') renderMesa(); }
  }, true));
  // a ficha no painel e o tabuleiro ao lado: um clique de PV no painel não tira o mapa do lugar
  document.addEventListener('click', ev => {
    const b = ev.target.closest('#mesaView .mc-jog [data-mact]'); if (!b) return;
    const w = $('ttWrap') || $('mvWrap'); if (!w) return;
    const sx = w.scrollLeft, sy = w.scrollTop; setTimeout(() => { const n = $('ttWrap') || $('mvWrap'); if (n) { n.scrollLeft = sx; n.scrollTop = sy; } }, 0);
  }, true);
})();
