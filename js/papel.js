"use strict";
/* Papel de quem usa o app: Jogador ou Mestre. Escolhido no Início, guardado neste navegador.
   Define as telas da barra do topo e a guia da Mesa:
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
    if (chip) { chip.hidden = !P; if (P) chip.innerHTML = `${P.icone} ${P.nome} <span>· trocar</span>`; }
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
  setView = function(v){ const P = PAPEIS[papel]; if (v !== 'inicio' && !(P && P.telas.includes(v))) v = 'inicio'; _sv(v); };

  // Ficha livre: sem campanha do Mestre, o jogador escolhe pontos, limites e livros
  const box = $('campaignBox');
  if (box) box.querySelector('summary').insertAdjacentHTML('afterend', '<p class="hint papel-livre" id="fichaLivre">Ficha livre: sem campanha do Mestre, você escolhe aqui os pontos e os limites, e marca os livros na lista acima. Se depois entrar numa campanha, as regras dela passam a valer.</p>');
  const _ucs = updateCharacterSheet;
  updateCharacterSheet = function(){ const out = _ucs.apply(this, arguments); const h = $('fichaLivre'); if (h) h.hidden = !!campaignProfile; return out; };

  aplicarPapel();
  updateCharacterSheet();
})();
