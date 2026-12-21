"use strict";
/* Papel de quem usa o app: Jogador ou Mestre. Escolhido no Início, guardado neste navegador.
   Define as telas da barra do topo e a guia da Mesa, e cuida dos NPCs da campanha (criados na Ficha):
   Jogador → Ficha e Mesa (guias Jogador e Tabuleiro); Mestre → Campanha e Mesa (guias Mestre e Tabuleiro). */
const PAPEL_KEY = 'gurps3e.papel';
const PAPEIS = {
  jogador: { nome:'Jogador', icone:'✦', telas:['ficha', 'mesa'], primeira:'ficha', mesa:'jogador', desenho:'ficha' },
  mestre:  { nome:'Mestre',  icone:'⚜', telas:['sessao', 'mesa'], primeira:'sessao', mesa:'mestre', desenho:'sessao' },
};
let papel = null;
try { const p = localStorage.getItem(PAPEL_KEY); if (PAPEIS[p]) papel = p; } catch (e) {}

(function(){
  const chip = $('papelChip');
  function aplicarPapel(){
    const P = PAPEIS[papel];
    document.body.dataset.papel = papel || '';
    // sem papel escolhido, só o Início aparece na barra
    document.querySelectorAll('[data-view-btn]').forEach(b => { const v = b.dataset.viewBtn; b.hidden = v !== 'inicio' && !(P && P.telas.includes(v)); });
    if (chip) { chip.hidden = !P; if (P) { chip.innerHTML = `${P.icone} ${P.nome} <span>· trocar</span>`; chip.setAttribute('aria-label', `Papel: ${P.nome}. Trocar no Início`); } }
    document.querySelectorAll('[data-papel-card]').forEach(c => c.classList.toggle('is-papel', c.dataset.papelCard === papel));
    window.dispatchEvent(new Event('resize')); // reposiciona o marcador deslizante da barra
  }
  function escolher(p){
    papel = p; try { localStorage.setItem(PAPEL_KEY, p); } catch (e) {}
    const M = mesaState(); M.mode = PAPEIS[p].mesa; saveSession();
    aplicarPapel(); setView(PAPEIS[p].primeira);
  }
  document.querySelectorAll('[data-papel-card]').forEach(c => {
    c.addEventListener('click', () => escolher(c.dataset.papelCard));
    const src = HOME_ICONS[PAPEIS[c.dataset.papelCard].desenho], i = c.querySelector('.hc-gem i');
    if (src && i) { i.style.setProperty('--gi', `url("${src}")`); i.classList.add('hc-img'); i.setAttribute('aria-hidden', 'true'); }
  });
  if (chip) chip.addEventListener('click', () => setView('inicio'));

  // Mesa: só a guia do papel e o Tabuleiro
  const _rm = renderMesa;
  renderMesa = function(){
    const P = PAPEIS[papel], M = mesaState();
    if (P && M.mode !== P.mesa && M.mode !== 'mapa') M.mode = P.mesa;
    _rm();
    if (P) document.querySelectorAll('#mesaView [data-mact="mode"]').forEach(b => { b.hidden = b.dataset.m !== P.mesa && b.dataset.m !== 'mapa'; });
  };
  // uma tela fora do papel (por exemplo, aberta por um atalho) não fica presa: volta ao Início
  const _sv = setView;
  setView = function(v){ const P = PAPEIS[papel], npc = v === 'ficha' && localStorage.getItem('gurps3e.npc.edicao'); if (v !== 'inicio' && !npc && !(P && P.telas.includes(v))) v = 'inicio'; _sv(v); };

  // Ficha livre: sem campanha do Mestre, o jogador escolhe pontos, limites e livros
  const box = $('campaignBox');
  if (box) box.querySelector('summary').insertAdjacentHTML('afterend', '<p class="hint papel-livre" id="fichaLivre">Ficha livre: sem campanha do Mestre, você escolhe aqui os pontos e os limites, e marca os livros na lista acima. Se depois entrar numa campanha, as regras dela passam a valer.</p>');
  const _ucs = updateCharacterSheet;
  updateCharacterSheet = function(){ const out = _ucs.apply(this, arguments); const h = $('fichaLivre'); if (h) h.hidden = !!campaignProfile; return out; };


  /* ---------- NPCs da campanha: o Mestre cria e edita na Ficha e salva na Campanha ----------
     Enquanto edita um NPC, a ficha aberta é o NPC; a ficha que estava aberta fica guardada em NPC_EDIT_KEY
     e volta ao salvar ou cancelar. Os NPCs ficam em masterProfile().npcs e não vão no arquivo dos jogadores. */
  const NPC_EDIT_KEY = 'gurps3e.npc.edicao';
  const npcList = () => { const P = masterProfile(); if (!Array.isArray(P.npcs)) P.npcs = []; return P.npcs; };
  const npcEdit = () => { try { return JSON.parse(localStorage.getItem(NPC_EDIT_KEY)); } catch (e) { return null; } };
  const abrirFicha = st => { characterState = migrate(JSON.parse(JSON.stringify(st))); renderStatic(); updateCharacterSheet(); saveLocal(false); };
  function npcBar(){
    const bar = $('npcBar'), E = npcEdit(); if (!bar) return;
    bar.hidden = !E;
    if (E) bar.innerHTML = `<span><b>⚜ ${E.id ? 'Editando' : 'Criando'} um NPC</b> para ${masterProfile().name ? 'a campanha ' + esc(masterProfile().name) : 'a sua campanha'}. A sua ficha volta quando você terminar.</span>
      <span class="npc-bar-btns"><button type="button" class="btn primary" data-npc="salvar">💾 Salvar na campanha</button><button type="button" class="btn ghost" data-npc="cancelar">Cancelar</button></span>`;
  }
  function npcAbrir(id){
    if (npcEdit()) { setView('ficha'); return; }
    const n = id && npcList().find(x => x.id === id);
    try { localStorage.setItem(NPC_EDIT_KEY, JSON.stringify({ id: n ? n.id : null, backup: characterState })); }
    catch (e) { toast('O navegador bloqueou o salvamento. Não dá para criar o NPC agora.'); return; }
    if (n) abrirFicha(n.sheet);
    else { abrirFicha(defaultState()); characterState.meta.jogador = 'NPC'; renderStatic(); updateCharacterSheet(); saveLocal(false); }
    npcBar(); setView('ficha');
  }
  function npcFechar(salvar){
    const E = npcEdit(); if (!E) return;
    if (salvar) {
      const sheet = JSON.parse(JSON.stringify(characterState)), L = npcList(), i = L.findIndex(x => x.id === E.id);
      const item = { id: E.id || uid(), nome: sheetName(sheet), sheet, updated: new Date().toISOString() };
      if (i >= 0) L[i] = item; else L.push(item);
      saveSession(); toast(`${item.nome} salvo nos NPCs da campanha.`);
    }
    localStorage.removeItem(NPC_EDIT_KEY);
    abrirFicha(E.backup || defaultState());
    npcBar(); setView('sessao');
  }
  function npcSecHtml(){
    const L = npcList();
    const rows = L.map(n => { let info = '';
      try { const v = sheetView(n.sheet), o = v.out; info = [raceName(v), `ST ${o.final.ST} DX ${o.final.DX} IQ ${o.final.IQ} HT ${o.final.HT}`, `PV ${o.pv}`].filter(Boolean).join(' · '); } catch (e) {}
      return `<div class="ars-row"><span class="ars-k npc">NPC</span><div><b>${esc(n.nome)}</b><small>${esc(info)}</small></div>
        <span class="ars-btns"><button type="button" class="btn" data-npc="mesa" data-id="${esc(n.id)}">🎲 Levar à mesa</button><button type="button" class="btn ghost" data-npc="editar" data-id="${esc(n.id)}">✎ Editar na ficha</button><button type="button" class="btn ghost" data-npc="apagar" data-id="${esc(n.id)}">Apagar</button></span></div>`; }).join('');
    return `<section class="block pf-sec npc-camp"><header><h2>NPCs da campanha</h2>
        <span class="sum"><button type="button" class="btn primary" data-npc="novo">＋ Criar NPC</button></span></header>
      <p class="hint">O NPC é criado na Ficha, como um personagem completo, e fica guardado aqui. Leve à mesa quando ele entrar em cena. Os NPCs não vão no arquivo enviado aos jogadores.</p>
      ${rows ? `<div class="ars-lib">${rows}</div>` : '<p class="hint">Nenhum NPC ainda.</p>'}</section>`;
  }
  const _rs = renderSession;
  renderSession = function(){
    _rs();
    const panel = document.querySelector('#sessionView .camp-panel');
    if (panel) panel.insertAdjacentHTML('beforebegin', npcSecHtml()); else $('sessionView').insertAdjacentHTML('beforeend', npcSecHtml());
  };
  document.addEventListener('click', ev => {
    const b = ev.target.closest('[data-npc]'); if (!b) return;
    const a = b.dataset.npc, id = b.dataset.id;
    if (a === 'novo') npcAbrir(null);
    else if (a === 'editar') npcAbrir(id);
    else if (a === 'salvar') npcFechar(true);
    else if (a === 'cancelar') { if (!armed(b, 'Descartar mudanças?')) return; npcFechar(false); }
    else if (a === 'apagar') { if (!armed(b, 'Confirmar')) return; const P = masterProfile(); P.npcs = npcList().filter(x => x.id !== id); saveSession(); renderSession(); }
    else if (a === 'mesa') {
      const n = npcList().find(x => x.id === id); if (!n) return;
      const data = JSON.parse(JSON.stringify(n.sheet));
      sessionState.master.chars.push({ id: uid(), sheet: data, track: newTrack(sheetName(data), 'NPC'), addedAt: Date.now(), npc: n.id });
      saveSession(); toast(`${n.nome} entrou na mesa (guia Mestre).`);
    }
  });
  npcBar();

  aplicarPapel();
  updateCharacterSheet();
})();
