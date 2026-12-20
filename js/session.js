"use strict";
/* Acompanhamento de sessão (Mestre e Jogador) e troca de abas */
/* ==========================================================================
   ACOMPANHAMENTO DE SESSÃO
   Camada independente: lê as fichas (JSON do criador) só para consulta e
   guarda os dados da sessão em outra chave do navegador. A ficha original
   nunca é alterada por aqui.
   ========================================================================== */
const SESSION_KEY = 'gurps3e.session.v1';
const ENTRY_KINDS = { ferimento:'Ferimento', condicao:'Condição', efeito:'Efeito' };
const INV_CATS = ['Geral','Arma','Armadura','Munição','Poção','Alimento','Ferramenta','Componente mágico','Artefato','Outro'];
const DIARY_CATS = ['Acontecimento','Personagem','Missão','Pista','Lugar','Objetivo','Próxima sessão'];
const QUICK_CONDS = [['Atordoado','neg'],['Caído','neg'],['Sangrando','neg'],['Envenenado','neg'],['Cego','neg'],['Inconsciente','neg'],['Abençoado','pos'],['Inspirado','pos']];

function newTrack(name, player){ return { charName: name || '', player: player || '', pv: null, pf: null, entries: [], notes: '', inventory: [], diary: [], updated: Date.now() }; }
function defaultSession(){ return { version: 1, mode: 'menu', master: { chars: [], notes: '', log: [] }, player: { source: 'current', sheet: null, track: null, tab: 'recursos' } }; }
let sessionState;
try { sessionState = Object.assign(defaultSession(), JSON.parse(localStorage.getItem(SESSION_KEY)) || {}); } catch (e) { sessionState = defaultSession(); }
let sessTimer = null;
function saveSession(){ clearTimeout(sessTimer); sessTimer = setTimeout(() => { try { localStorage.setItem(SESSION_KEY, JSON.stringify(sessionState)); } catch (e) { toast('O navegador bloqueou o salvamento da sessão. Use Exportar sessão.'); } }, 300); }

/* ---------- Leitura das fichas (somente consulta) ---------- */
function validateSheet(data){
  if (!data || typeof data !== 'object') return 'O arquivo não contém um objeto JSON.';
  if (data.app === 'gurps3e-session') return 'Este arquivo é de acompanhamento de sessão, não uma ficha. Use “Importar sessão”.';
  if (!data.attrs || !data.meta) return 'Este JSON não é uma ficha exportada pelo criador (faltam atributos ou identificação).';
  for (const k of ['ST','DX','IQ','HT']) if (!Number.isFinite(+data.attrs[k])) return `A ficha está incompleta: o atributo ${k} não é um número.`;
  return null;
}
if (typeof validateSheet === 'function') { const _vs = validateSheet; validateSheet = function(data){ registerCustomWeapons(data); return _vs(data); }; }
function sheetView(sheet){
  const st = migrate(JSON.parse(JSON.stringify(sheet)));
  const out = CoreEngine.compute(st);
  if (derived) CoreEngine.camp = characterState.campaign;
  return { st, out };
}
function sheetName(sheet){ return (sheet && sheet.meta && sheet.meta.nome) || 'Personagem sem nome'; }
function raceName(v){ return v.out.race && v.out.race.def && v.out.race.def.k !== 'humano' ? v.out.race.def.n : (v.st.meta.raca || ''); }
function traitNames(v, kind){
  const list = (kind === 'adv' ? v.out.effState.advantages : v.out.effState.disadvantages);
  return list.map(t => { const d = findTrait(t.k, kind); let n = d ? d.n : t.n; if (d && d.opts) n += ' (' + d.opts[t.opt || 0].l + ')'; if (d && (d.lv || d.am)) n += ' ' + (t.lv || 1); return n; });
}
function readFile(file){ return new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = () => rej(r.error); r.readAsText(file); }); }

/* ---------- Componentes compartilhados ---------- */
function barHtml(kind, cur, max, scope, id){
  const pct = max > 0 ? Math.max(0, Math.min(100, cur / max * 100)) : 0;
  const lvl = cur <= 0 ? 'zero' : pct <= 34 ? 'low' : pct <= 67 ? 'mid' : 'ok';
  const lab = kind === 'pv' ? 'Pontos de Vida' : 'Fadiga';
  return `<div class="res res-${kind}">
    <div class="res-head"><span class="res-ico" aria-hidden="true">${kind === 'pv' ? '♥' : '✺'}</span><span class="res-lab">${lab}</span>
      <span class="res-val"><input type="number" data-sres="${kind}" data-scope="${scope}" data-id="${id}" value="${cur}" aria-label="${lab} atuais"><span class="res-max">/ ${max}</span></span></div>
    <div class="bar" role="meter" aria-valuemin="0" aria-valuemax="${max}" aria-valuenow="${cur}" aria-label="${lab}"><span class="fill ${lvl}" style="width:${pct}%"></span></div>
    <div class="res-btns">${[-5, -1, 1, 5].map(n => `<button type="button" class="qb" data-sact="res" data-kind="${kind}" data-n="${n}" data-scope="${scope}" data-id="${id}" aria-label="${n > 0 ? 'Mais' : 'Menos'} ${Math.abs(n)} ${lab}">${n > 0 ? '+' : '−'}${Math.abs(n)}</button>`).join('')}
      <button type="button" class="qb full" data-sact="resfull" data-kind="${kind}" data-scope="${scope}" data-id="${id}" title="Voltar ao máximo">máx</button></div>
  </div>`;
}
function entriesHtml(track, scope, id){
  const chips = track.entries.length ? track.entries.map(e => `<span class="chip ${e.pol === 'pos' ? 'pos' : 'neg'} k-${e.kind}" title="${esc(ENTRY_KINDS[e.kind] || '')}${e.note ? ': ' + esc(e.note) : ''}">
      <b>${esc(ENTRY_KINDS[e.kind] ? ENTRY_KINDS[e.kind][0] : '•')}</b> ${esc(e.text)}${e.note ? ` <i>${esc(e.note)}</i>` : ''}
      <button type="button" data-sact="entrydel" data-eid="${e.id}" data-scope="${scope}" data-id="${id}" aria-label="Remover ${esc(e.text)}">×</button></span>`).join('')
    : '<span class="empty">Nenhum ferimento, condição ou efeito ativo.</span>';
  return `<div class="entries">${chips}</div>
    <div class="entry-add">
      <select data-newk="${scope}${id}" aria-label="Tipo">${Object.entries(ENTRY_KINDS).map(([k, l]) => `<option value="${k}">${l}</option>`).join('')}</select>
      <select data-newp="${scope}${id}" aria-label="Positivo ou negativo"><option value="neg">Negativo</option><option value="pos">Positivo</option></select>
      <input type="text" data-newt="${scope}${id}" placeholder="Ex.: corte no braço, 3 turnos" aria-label="Descrição">
      <button type="button" class="btn" data-sact="entryadd" data-scope="${scope}" data-id="${id}">Adicionar</button></div>
    <div class="quick-conds">${QUICK_CONDS.map(([t, p]) => `<button type="button" class="qc ${p}" data-sact="quickcond" data-t="${t}" data-p="${p}" data-scope="${scope}" data-id="${id}">${t}</button>`).join('')}</div>`;
}
function inventoryHtml(track, scope, id, compact){
  const rows = track.inventory.length ? track.inventory.map(it => `<div class="inv ${it.cond === 'consumido' ? 'used' : ''} ${it.cond === 'equipado' ? 'eq' : ''}">
      <input type="text" data-inv="${it.id}" data-f="name" data-scope="${scope}" data-id="${id}" value="${esc(it.name)}" placeholder="Item" aria-label="Item">
      <span class="inv-qty"><button type="button" class="qb" data-sact="invq" data-n="-1" data-iid="${it.id}" data-scope="${scope}" data-id="${id}" aria-label="Usar um">−</button>
        <input type="number" data-inv="${it.id}" data-f="qty" data-scope="${scope}" data-id="${id}" value="${it.qty}" min="0" aria-label="Quantidade">
        <button type="button" class="qb" data-sact="invq" data-n="1" data-iid="${it.id}" data-scope="${scope}" data-id="${id}" aria-label="Mais um">+</button></span>
      ${compact ? '' : `<select data-inv="${it.id}" data-f="cat" data-scope="${scope}" data-id="${id}" aria-label="Categoria">${INV_CATS.map(c => `<option ${c === it.cat ? 'selected' : ''}>${c}</option>`).join('')}</select>`}
      <select data-inv="${it.id}" data-f="cond" data-scope="${scope}" data-id="${id}" aria-label="Condição">${['disponível','equipado','consumido'].map(c => `<option ${c === it.cond ? 'selected' : ''}>${c}</option>`).join('')}</select>
      ${compact ? '' : `<label class="inv-cons"><input type="checkbox" data-inv="${it.id}" data-f="consumable" data-scope="${scope}" data-id="${id}" ${it.consumable ? 'checked' : ''}> consumível</label>
      <input type="number" data-inv="${it.id}" data-f="kg" data-scope="${scope}" data-id="${id}" value="${it.kg || ''}" step="0.1" min="0" placeholder="kg" aria-label="Peso em kg" class="inv-kg">
      <input type="text" data-inv="${it.id}" data-f="desc" data-scope="${scope}" data-id="${id}" value="${esc(it.desc || '')}" placeholder="Observação" aria-label="Observação" class="inv-desc">`}
      <button class="x" type="button" data-sact="invdel" data-iid="${it.id}" data-scope="${scope}" data-id="${id}" aria-label="Remover item">×</button></div>`).join('')
    : `<p class="empty">${compact ? 'Nada registrado nesta sessão.' : 'Inventário vazio. Adicione itens ou copie os da ficha.'}</p>`;
  return `<div class="invlist">${rows}</div>
    <div class="inv-actions"><button type="button" class="btn" data-sact="invadd" data-scope="${scope}" data-id="${id}">Adicionar item</button>
    ${compact ? '' : `<button type="button" class="btn ghost" data-sact="invcopy" data-scope="${scope}" data-id="${id}">Copiar itens da ficha</button>`}</div>`;
}
function combatHtml(v){
  const o = v.out;
  const w = o.weapons.map(x => x.ranged
    ? `<tr><td>${esc(x.def.n)}</td><td>${esc(x.dmg)} ${esc(x.def.t)}</td><td>${x.nh ?? '—'}</td><td>½D ${x.half}, máx ${x.max}</td><td>—</td></tr>`
    : `<tr><td>${esc(x.def.n)}</td><td>${x.modes.map(m => esc(m.dmg + ' ' + m.t)).join('<br>')}</td><td>${x.nh ?? '—'}</td><td>${x.modes.map(m => esc(m.r)).join(', ')}</td><td>${x.parry ?? '—'}</td></tr>`).join('');
  const un = o.unarmed.map(u => `<tr><td>${esc(u.n)}</td><td>${esc(u.dmg)} ${u.t}</td><td>${u.nh}</td><td>C</td><td>${u.n === 'Soco' && o.handParry !== null ? o.handParry : '—'}</td></tr>`).join('');
  return `<div class="def-row"><div><span>Esquiva</span><b>${o.esquiva}</b></div><div><span>Aparar</span><b>${o.bestParry ? o.bestParry.v : '—'}</b></div><div><span>Bloqueio</span><b>${o.block ?? '—'}</b></div><div><span>DP</span><b>${o.dpTotal}</b></div><div><span>RD tronco</span><b>${o.armor.tronco.rdTotal}</b></div></div>
    <div class="scroll"><table><thead><tr><th>Ataque</th><th>Dano</th><th>NH</th><th>Alcance</th><th>Aparar</th></tr></thead><tbody>${w}${un}</tbody></table></div>
    <p class="hint">Dano básico GDP ${Dice.fmt(o.dmg.gdp)}, BAL ${Dice.fmt(o.dmg.bal)}. Carga: ${CoreEngine.ENC[o.enc].n.toLowerCase()} (${fmtKg(o.weight)} kg).</p>`;
}

/* ---------- Consulta rápida (diálogo) ---------- */
function openSheetDialog(sheet, title){
  const v = sheetView(sheet), o = v.out, st = v.st, m = st.meta;
  const tabs = {
    id: `<dl class="kv"><dt>Personagem</dt><dd>${esc(sheetName(st))}</dd>${m.jogador ? `<dt>Jogador</dt><dd>${esc(m.jogador)}</dd>` : ''}${raceName(v) ? `<dt>Raça</dt><dd>${esc(raceName(v))}</dd>` : ''}${m.idade ? `<dt>Idade</dt><dd>${esc(m.idade)}</dd>` : ''}${m.altura ? `<dt>Altura</dt><dd>${esc(m.altura)}</dd>` : ''}${m.peso ? `<dt>Peso</dt><dd>${esc(m.peso)}</dd>` : ''}${m.aparencia ? `<dt>Aparência</dt><dd>${esc(m.aparencia)}</dd>` : ''}<dt>Pontos</dt><dd>${fmtPts(o.points.spent)} de ${st.campaign.points}</dd></dl>${m.historia ? `<p class="story">${esc(m.historia)}</p>` : ''}`,
    attr: `<div class="mini-attrs">${['ST','DX','IQ','HT'].map(k => `<div><span>${k}</span><b>${o.final[k]}</b></div>`).join('')}</div>
      <dl class="kv"><dt>Pontos de Vida</dt><dd>${o.pv}</dd><dt>Fadiga</dt><dd>${o.pf}</dd><dt>Velocidade Básica</dt><dd>${o.speed.toLocaleString('pt-BR', {minimumFractionDigits:2})}</dd><dt>Deslocamento</dt><dd>${o.move}</dd><dt>Vontade</dt><dd>${o.vontade}</dd><dt>Visão / Audição / Olfato</dt><dd>${o.visao} / ${o.audicao} / ${o.olfato}</dd><dt>Defesa Passiva</dt><dd>${o.dpTotal}</dd></dl>`,
    comb: combatHtml(v) + `<div class="scroll"><table><thead><tr><th>Local</th><th>Peça</th><th>DP</th><th>RD</th></tr></thead><tbody>${DB.armorLocations.map(L => `<tr><td>${L.n}</td><td>${esc(o.armor[L.k].n)}</td><td>${o.armor[L.k].dp}</td><td>${o.armor[L.k].rdTotal}</td></tr>`).join('')}<tr><td>Escudo</td><td>${esc(o.shield.n)}</td><td>${o.shield.dp}</td><td></td></tr></tbody></table></div>`,
    pericias: `<h4>Perícias</h4><ul class="cols">${o.skills.map(s => `<li>${esc(s.name)} <b>${s.nhText ?? s.nh}</b></li>`).join('') || '<li>—</li>'}</ul>
      ${o.maneuvers && o.maneuvers.length ? `<h4>Manobras</h4><ul class="cols">${(st.maneuvers || []).map((x, i) => `<li>${esc(x.n || 'Manobra')} <b>${o.maneuvers[i].nh ?? '—'}</b></li>`).join('')}</ul>` : ''}
      <h4>Vantagens</h4><p>${esc(traitNames(v, 'adv').join(', ') || '—')}</p><h4>Desvantagens</h4><p>${esc(traitNames(v, 'dis').concat(st.quirks.filter(q => q.trim())).join(', ') || '—')}</p>
      ${o.cyber && o.cyber.list.length ? `<h4>Cyberware</h4><ul class="cols">${o.cyber.list.map(r => `<li>${esc(r.def.n)}</li>`).join('')}</ul>` : ''}
      ${o.powers && o.powers.list.length ? `<h4>${o.powers.list.some(r => r.sup) ? 'Poderes' : 'Poderes psíquicos'}</h4><ul class="cols">${o.powers.list.map(r => `<li>${esc(powerLabel(r))}</li>`).join('')}</ul>` : ''}
      ${o.spells.length ? `<h4>Mágicas</h4><ul class="cols">${o.spells.map(s => `<li>${esc(s.name)} <b>${s.nh}</b></li>`).join('')}</ul>` : ''}`,
    equip: `<div class="scroll"><table><thead><tr><th>Item</th><th>Qtd</th><th>kg</th></tr></thead><tbody>${st.items.map(it => `<tr><td>${esc(it.name || '—')}</td><td>${it.qty}</td><td>${fmtKg(+it.kg || 0)}</td></tr>`).join('') || '<tr><td colspan="3">—</td></tr>'}</tbody></table></div><p class="hint">Recursos ${fmtMoney(o.money)}, gasto ${fmtMoney(o.cost)}.</p>`
  };
  const labels = {id:'Identificação', attr:'Atributos e capacidades', comb:'Combate', pericias:'Perícias e habilidades', equip:'Equipamentos'};
  const dlg = $('sheetDialog');
  dlg.innerHTML = `<div class="dlg-head"><h2>${esc(title || sheetName(st))}</h2><button type="button" class="x" data-sact="dlgclose" aria-label="Fechar">×</button></div>
    <div class="dlg-tabs" role="tablist">${Object.keys(tabs).map((k, i) => `<button type="button" role="tab" aria-selected="${i === 0}" data-sact="dlgtab" data-t="${k}">${labels[k]}</button>`).join('')}</div>
    ${Object.entries(tabs).map(([k, h], i) => `<div class="dlg-panel" data-panel="${k}" ${i ? 'hidden' : ''}>${h}</div>`).join('')}
    <p class="hint">Somente consulta: esta janela não altera a ficha.</p>`;
  if (dlg.showModal) dlg.showModal(); else dlg.setAttribute('open', '');
}

/* ---------- Render: escolha de modo ---------- */
function renderSession(){
  const root = $('sessionView'); const S = sessionState;
  const head = `<div class="sess-head"><h2>Acompanhamento de Sessão</h2>
    <div class="seg" role="tablist" aria-label="Modo">
      <button type="button" role="tab" aria-selected="${S.mode === 'mestre'}" data-sact="mode" data-m="mestre">⚜ Modo Mestre</button>
      <button type="button" role="tab" aria-selected="${S.mode === 'jogador'}" data-sact="mode" data-m="jogador">✦ Modo Jogador</button></div>
    <div class="sess-io"><button type="button" class="btn" data-sact="sessexport">📤 Exportar sessão</button><button type="button" class="btn" data-sact="sessimport">📥 Importar sessão</button></div></div>`;
  let body;
  if (S.mode === 'mestre') body = renderMaster();
  else if (S.mode === 'jogador') body = renderPlayer();
  else body = `<div class="mode-pick">
      <button type="button" class="mode-card" data-sact="mode" data-m="mestre"><span class="mi">⚜</span><b>Modo Mestre</b><span>Importe as fichas dos jogadores e acompanhe a equipe inteira: PV, PF, condições, itens e o registro da sessão.</span></button>
      <button type="button" class="mode-card" data-sact="mode" data-m="jogador"><span class="mi">✦</span><b>Modo Jogador</b><span>Acompanhe o seu personagem: recursos, combate, inventário e diário de aventura.</span></button></div>`;
  root.innerHTML = head + body;
}

/* ---------- Modo Mestre ---------- */
function renderMaster(){
  const M = sessionState.master;
  const mt = M.tab || 'pcs';
  const sub = `<div class="p-tabs m-tabs" role="tablist"><button type="button" role="tab" aria-selected="${mt === 'pcs'}" data-sact="mtab" data-t="pcs">⚔ Personagens</button><button type="button" role="tab" aria-selected="${mt === 'config'}" data-sact="mtab" data-t="config">⚜ Configurações da Campanha</button></div>`;
  if (mt === 'config') return sub + `<div class="p-panel">${renderProfileEditor()}</div>`;
  return sub + `<div class="m-pcs">` + renderMasterPcs(M) + `</div>`;
}
function renderMasterPcs(M){
  const cards = M.chars.map(c => {
    let v; try { v = sheetView(c.sheet); } catch (e) { return `<article class="pc-card"><p class="warnline">Não foi possível ler a ficha de ${esc(sheetName(c.sheet))}.</p></article>`; }
    const o = v.out, t = c.track, st = v.st;
    if (t.pv === null) t.pv = o.pv; if (t.pf === null) t.pf = o.pf;
    const top = o.skills.filter(s => !s.def || !s.def.lang).sort((a, b) => (b.nh || 0) - (a.nh || 0)).slice(0, 5);
    const adv = traitNames(v, 'adv').slice(0, 4), dis = traitNames(v, 'dis').slice(0, 4);
    const weap = o.weapons.slice(0, 3).map(w => w.def.n + ' ' + (w.ranged ? w.dmg : w.modes[0].dmg));
    return `<article class="pc-card">
      <header><div><h3>${esc(sheetName(st))}</h3><p class="pc-sub">${[st.meta.jogador && 'Jogador: ' + st.meta.jogador, raceName(v)].filter(Boolean).map(esc).join(' | ')}</p></div><span class="pc-pts">${fmtPts(o.points.spent)} pts</span></header>
      <div class="mini-attrs">${['ST','DX','IQ','HT'].map(k => `<div><span>${k}</span><b>${o.final[k]}</b></div>`).join('')}</div>
      <div class="pc-stats"><span>Vel. ${o.speed.toLocaleString('pt-BR', {minimumFractionDigits:2})}</span><span>Desl. ${o.move}</span><span>DP ${o.dpTotal}</span><span>Esquiva ${o.esquiva}</span><span>Aparar ${o.bestParry ? o.bestParry.v : '—'}</span></div>
      ${barHtml('pv', t.pv, o.pv, 'm', c.id)}${barHtml('pf', t.pf, o.pf, 'm', c.id)}
      <details class="pc-more"><summary>Perícias, traços e armas</summary>
        <p><i>Perícias:</i> ${esc(top.map(s => s.name + ' ' + (s.nhText ?? s.nh)).join(', ') || '—')}</p>
        <p><i>Vantagens:</i> ${esc(adv.join(', ') || '—')}</p><p><i>Desvantagens:</i> ${esc(dis.join(', ') || '—')}</p>
        <p><i>Armas:</i> ${esc(weap.join(', ') || '—')}</p></details>
      <h4>Ferimentos, condições e efeitos</h4>${entriesHtml(t, 'm', c.id)}
      <h4>Itens da sessão</h4>${inventoryHtml(t, 'm', c.id, true)}
      <label class="pc-notes"><span>Observações</span><textarea data-snotes="m" data-id="${c.id}" rows="2">${esc(t.notes)}</textarea></label>
      <div class="pc-actions"><button type="button" class="btn" data-sact="consult" data-id="${c.id}">📖 Consultar ficha</button>
        <button type="button" class="btn ghost" data-sact="mupdate" data-id="${c.id}">Atualizar ficha</button>
        <button type="button" class="btn ghost" data-sact="mremove" data-id="${c.id}">Remover</button></div>
    </article>`;
  }).join('');
  return `<div class="master-bar"><button type="button" class="btn primary" data-sact="mimport">📥 Importar fichas (JSON)</button>
      <span class="hint">Selecione um ou vários arquivos exportados pelo criador. Remover um personagem daqui não apaga o arquivo do jogador.</span></div>
    <div class="pc-grid">${cards || '<p class="empty">Nenhum personagem na campanha. Importe os JSON dos jogadores.</p>'}</div>
    <div class="camp-notes">
      <section class="block"><header><h2>Observações da campanha</h2></header><textarea data-mnotes="1" rows="6" placeholder="Ganchos, NPCs, segredos do Mestre…">${esc(M.notes)}</textarea></section>
      <section class="block"><header><h2>Registro da sessão</h2></header>
        <div class="log-add"><input type="text" data-logtext="1" placeholder="O que aconteceu? (Enter para registrar)" aria-label="Novo registro"><button type="button" class="btn" data-sact="logadd">Registrar</button></div>
        <ol class="log">${M.log.slice().reverse().map(l => `<li><time>${new Date(l.t).toLocaleString('pt-BR', {dateStyle:'short', timeStyle:'short'})}</time> ${esc(l.text)} <button type="button" class="x" data-sact="logdel" data-lid="${l.id}" aria-label="Apagar registro">×</button></li>`).join('') || '<li class="empty">Nada registrado ainda.</li>'}</ol></section></div>`;
}

/* ---------- Modo Jogador ---------- */
function playerSheet(){ const P = sessionState.player; return P.source === 'current' ? characterState : P.sheet; }
function playerTrack(){
  const P = sessionState.player, sh = playerSheet();
  if (!P.track) P.track = newTrack(sheetName(sh), sh && sh.meta ? sh.meta.jogador : '');
  return P.track;
}
function renderPlayer(){
  const P = sessionState.player, sh = playerSheet();
  if (!sh) return `<div class="mode-pick"><button type="button" class="btn" data-cact="import">⚜ Importar Configurações da Campanha</button><p class="empty">Nenhuma ficha. Use a ficha aberta no criador ou importe o JSON do seu personagem.</p>
    <button type="button" class="btn primary" data-sact="psource" data-s="current">Usar a ficha aberta</button><button type="button" class="btn" data-sact="pimport">📥 Importar minha ficha</button></div>`;
  const v = sheetView(sh), o = v.out, t = playerTrack();
  if (t.pv === null) t.pv = o.pv; if (t.pf === null) t.pf = o.pf;
  const mismatch = t.charName && t.charName !== sheetName(sh);
  const tabs = {recursos:'♥ Recursos', combate:'⚔ Combate', inventario:'🎒 Inventário', diario:'📜 Diário', campanha:'⚜ Campanha'};
  const tab = P.tab || 'recursos';
  let panel;
  if (tab === 'recursos') panel = `<div class="p-res">${barHtml('pv', t.pv, o.pv, 'p', 'me')}${barHtml('pf', t.pf, o.pf, 'p', 'me')}</div>
      <h4>Ferimentos, condições e efeitos</h4>${entriesHtml(t, 'p', 'me')}
      <label class="pc-notes"><span>Estado atual do personagem</span><textarea data-snotes="p" data-id="me" rows="3">${esc(t.notes)}</textarea></label>`;
  else if (tab === 'combate') panel = combatHtml(v) + (o.spells.length ? `<h4>Mágicas</h4><ul class="cols">${o.spells.map(s => `<li>${esc(s.name)} <b>${s.nh}</b> <small>${esc(s.sp ? s.sp.cost.replace(/#/g, '') : '')}</small></li>`).join('')}</ul>` : '');
  else if (tab === 'inventario') panel = inventoryHtml(t, 'p', 'me', false);
  else if (tab === 'campanha') panel = playerCampaignHtml();
  else panel = renderDiary(t);
  return `<div class="p-head"><div><h3>${esc(sheetName(sh))}</h3><p class="pc-sub">${[sh.meta.jogador && 'Jogador: ' + sh.meta.jogador, raceName(v)].filter(Boolean).map(esc).join(' | ')}</p></div>
      <div class="p-src"><span class="hint">${P.source === 'current' ? 'Usando a ficha aberta no criador' : 'Ficha importada'}</span>
        <button type="button" class="btn ghost" data-sact="psource" data-s="current">Usar a ficha aberta</button><button type="button" class="btn ghost" data-sact="pimport">Importar outra ficha</button>
        <button type="button" class="btn ghost" data-sact="pconsult">📖 Ficha completa</button></div></div>
    ${mismatch ? `<p class="warnline">Os dados de acompanhamento são de “${esc(t.charName)}”, mas a ficha é “${esc(sheetName(sh))}”. <button type="button" class="btn ghost" data-sact="prelink">Vincular a esta ficha</button> <button type="button" class="btn ghost" data-sact="pnewtrack">Começar acompanhamento novo</button></p>` : ''}
    <div class="p-tabs" role="tablist">${Object.entries(tabs).map(([k, l]) => `<button type="button" role="tab" aria-selected="${k === tab}" data-sact="ptab" data-t="${k}">${l}</button>`).join('')}</div>
    <div class="p-panel">${panel}</div>`;
}
function playerCampaignHtml(){
  const actions = `<div class="inv-actions"><button type="button" class="btn primary" data-cact="import">📥 Importar Configurações da Campanha</button>${campaignProfile ? '<button type="button" class="btn ghost" data-cact="unlink">Desvincular</button>' : ''}</div>`;
  if (!campaignProfile) return `<p class="empty">Nenhuma configuração de campanha importada. Peça ao Mestre o arquivo JSON e importe aqui: a ficha passa a usar os mesmos limites, regras e livros da mesa.</p>` + actions;
  const w = campaignWarnings();
  return actions + (w.length ? `<div class="cb-warn"><b>Itens da ficha fora das regras da campanha:</b><ul>${w.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div>` : '') + profileDocHtml(campaignProfile);
}
function renderDiary(t){
  return `<div class="diary-add"><input type="date" data-dnew="date" value="${new Date().toISOString().slice(0, 10)}" aria-label="Data">
      <input type="text" data-dnew="session" placeholder="Sessão (ex.: 3)" aria-label="Sessão" style="max-width:140px">
      <select data-dnew="cat" aria-label="Tipo de anotação">${DIARY_CATS.map(c => `<option>${c}</option>`).join('')}</select>
      <textarea data-dnew="text" rows="2" placeholder="O que aconteceu, quem vocês conheceram, pistas, objetivos…" aria-label="Anotação"></textarea>
      <button type="button" class="btn primary" data-sact="diaryadd">Anotar</button></div>
    <div class="diary">${t.diary.slice().sort((a, b) => (b.date || '').localeCompare(a.date || '') || b.t - a.t).map(d => `<article class="dentry">
      <header><span class="dcat">${esc(d.cat)}</span><input type="date" data-diary="${d.id}" data-f="date" value="${esc(d.date || '')}" aria-label="Data"><input type="text" data-diary="${d.id}" data-f="session" value="${esc(d.session || '')}" placeholder="Sessão" aria-label="Sessão">
      <button type="button" class="x" data-sact="diarydel" data-did="${d.id}" aria-label="Apagar anotação">×</button></header>
      <textarea data-diary="${d.id}" data-f="text" rows="3" aria-label="Anotação">${esc(d.text)}</textarea></article>`).join('') || '<p class="empty">O diário está vazio.</p>'}</div>`;
}

/* ---------- Acesso ao acompanhamento pelo escopo ---------- */
/* trackFor(): a versão usada é a de combat.js (esta, antiga, nunca era chamada) */
/* maxFor(): a versão usada é a de combat.js (esta, antiga, nunca era chamada) */
function rerenderSession(){
  const a = document.activeElement, d = a && a.dataset ? Object.assign({}, a.dataset) : null;
  renderSession(); saveSession();
  if (!d) return;
  try {
    const sel = Object.entries(d).map(([k, v]) => `[data-${k.replace(/[A-Z]/g, m => '-' + m.toLowerCase())}="${CSS.escape(v)}"]`).join('');
    const el = sel && document.querySelector('#sessionView ' + sel); if (el) el.focus();
  } catch (e) {}
}

/* ---------- Eventos ---------- */
document.addEventListener('click', async ev => {
  const b = ev.target.closest('[data-sact]'); if (!b) return;
  const a = b.dataset.sact, scope = b.dataset.scope, id = b.dataset.id, S = sessionState;
  const t = scope ? trackFor(scope, id) : null;
  switch (a) {
    case 'mode': S.mode = b.dataset.m; break;
    case 'res': { const k = b.dataset.kind; t[k] = (t[k] ?? maxFor(scope, id, k)) + (+b.dataset.n); break; }
    case 'resfull': { const k = b.dataset.kind; t[k] = maxFor(scope, id, k); break; }
    case 'entryadd': case 'quickcond': {
      const key = scope + id;
      const text = a === 'quickcond' ? b.dataset.t : (document.querySelector(`[data-newt="${key}"]`).value || '').trim();
      if (!text) { toast('Descreva o ferimento, a condição ou o efeito.'); return; }
      const kind = a === 'quickcond' ? (b.dataset.p === 'pos' ? 'efeito' : 'condicao') : document.querySelector(`[data-newk="${key}"]`).value;
      const pol = a === 'quickcond' ? b.dataset.p : document.querySelector(`[data-newp="${key}"]`).value;
      t.entries.push({id:uid(), kind, pol, text, note:''}); break;
    }
    case 'entrydel': t.entries = t.entries.filter(e => e.id !== b.dataset.eid); break;
    case 'invadd': t.inventory.push({id:uid(), name:'', qty:1, cat:'Geral', desc:'', kg:0, cond:'disponível', consumable:false}); break;
    case 'invdel': t.inventory = t.inventory.filter(i => i.id !== b.dataset.iid); break;
    case 'invq': { const it = t.inventory.find(i => i.id === b.dataset.iid); it.qty = Math.max(0, (+it.qty || 0) + (+b.dataset.n)); if (it.qty === 0 && it.consumable) it.cond = 'consumido'; else if (it.qty > 0 && it.cond === 'consumido') it.cond = 'disponível'; break; }
    case 'invcopy': {
      const sh = scope === 'p' ? playerSheet() : null; if (!sh) return;
      const v = sheetView(sh); let n = 0;
      const add = (name, qty, kg, cat, cond) => { if (!name || t.inventory.some(i => i.name === name)) return; t.inventory.push({id:uid(), name, qty, cat, desc:'', kg, cond, consumable:false}); n++; };
      (sh.items || []).forEach(it => add(it.name, +it.qty || 1, +it.kg || 0, 'Geral', 'disponível'));
      v.out.weapons.forEach(w => add(w.def.n + (w.ql.short ? ' (' + w.ql.short + ')' : ''), w.qty, w.def.kg, 'Arma', 'equipado'));
      DB.armorLocations.forEach(L => { const p = v.out.armor[L.k]; if (p.cost || p.kg) add(p.n, 1, p.kg, 'Armadura', 'equipado'); });
      if (v.out.shield.dp) add(v.out.shield.n, 1, v.out.shield.kg, 'Armadura', 'equipado');
      toast(n ? `${n} item(ns) copiado(s) da ficha. A ficha não foi alterada.` : 'Nenhum item novo para copiar.'); break;
    }
    case 'consult': { const c = S.master.chars.find(x => x.id === id); openSheetDialog(c.sheet); return; }
    case 'pconsult': openSheetDialog(playerSheet()); return;
    case 'dlgclose': { const d = $('sheetDialog'); if (d.close) d.close(); else d.removeAttribute('open'); return; }
    case 'dlgtab': { const d = $('sheetDialog'); d.querySelectorAll('[data-sact="dlgtab"]').forEach(x => x.setAttribute('aria-selected', String(x === b))); d.querySelectorAll('.dlg-panel').forEach(p => p.hidden = p.dataset.panel !== b.dataset.t); return; }
    case 'mremove': { const c = S.master.chars.find(x => x.id === id); if (!confirm(`Remover ${sheetName(c.sheet)} da campanha? Os dados de acompanhamento dele serão apagados daqui; o arquivo do jogador não é afetado.`)) return; S.master.chars = S.master.chars.filter(x => x.id !== id); break; }
    case 'mimport': pickFiles(true, files => importMaster(files)); return;
    case 'mupdate': pickFiles(false, files => updateMaster(id, files[0])); return;
    case 'logadd': { const inp = document.querySelector('[data-logtext]'); const v = (inp.value || '').trim(); if (!v) return; S.master.log.push({id:uid(), t:Date.now(), text:v}); break; }
    case 'logdel': S.master.log = S.master.log.filter(l => l.id !== b.dataset.lid); break;
    case 'psource': if (b.dataset.s === 'current') { S.player.source = 'current'; S.player.sheet = null; } break;
    case 'pimport': pickFiles(false, files => importPlayer(files[0])); return;
    case 'prelink': playerTrack().charName = sheetName(playerSheet()); break;
    case 'pnewtrack': if (!confirm('Começar um acompanhamento novo apaga PV, PF, condições, inventário e diário atuais deste modo. Continuar?')) return; S.player.track = null; break;
    case 'ptab': S.player.tab = b.dataset.t; break;
    case 'mtab': S.master.tab = b.dataset.t; break;
    case 'diaryadd': {
      const get = k => document.querySelector(`[data-dnew="${k}"]`).value;
      const text = (get('text') || '').trim(); if (!text) { toast('Escreva a anotação antes de salvar.'); return; }
      playerTrack().diary.push({id:uid(), t:Date.now(), date:get('date'), session:get('session'), cat:get('cat'), text}); break;
    }
    case 'diarydel': { const tr = playerTrack(); if (!confirm('Apagar esta anotação do diário?')) return; tr.diary = tr.diary.filter(d => d.id !== b.dataset.did); break; }
    case 'sessexport': exportSession(); return;
    case 'sessimport': pickFiles(false, files => importSession(files[0])); return;
    default: return;
  }
  if (t) t.updated = Date.now();
  rerenderSession();
});
document.addEventListener('input', ev => {
  const el = ev.target, d = el.dataset; if (!$('sessionView').contains(el)) return;
  const S = sessionState;
  if (d.sres) { const t = trackFor(d.scope, d.id); const v = parseInt(el.value, 10); if (Number.isFinite(v)) { t[d.sres] = v; updateBar(el, v, maxFor(d.scope, d.id, d.sres)); } }
  else if (d.inv) { const t = trackFor(d.scope, d.id); const it = t.inventory.find(i => i.id === d.inv); if (d.f === 'consumable') it.consumable = el.checked; else if (d.f === 'qty' || d.f === 'kg') it[d.f] = Math.max(0, parseFloat(el.value) || 0); else it[d.f] = el.value; if (d.f === 'cond' || d.f === 'consumable') { rerenderSession(); return; } }
  else if (d.snotes) { trackFor(d.snotes, d.id).notes = el.value; }
  else if (d.mnotes) { S.master.notes = el.value; }
  else if (d.diary) { const e = playerTrack().diary.find(x => x.id === d.diary); e[d.f] = el.value; }
  else return;
  saveSession();
});
document.addEventListener('keydown', ev => { if (ev.key === 'Enter' && ev.target.dataset && ev.target.dataset.logtext) { ev.preventDefault(); document.querySelector('[data-sact="logadd"]').click(); } });
function updateBar(inp, cur, max){
  const res = inp.closest('.res'); if (!res) return; const f = res.querySelector('.fill'); const pct = max > 0 ? Math.max(0, Math.min(100, cur / max * 100)) : 0;
  f.style.width = pct + '%'; f.className = 'fill ' + (cur <= 0 ? 'zero' : pct <= 34 ? 'low' : pct <= 67 ? 'mid' : 'ok');
}

/* ---------- Arquivos ---------- */
function pickFiles(multi, cb){
  const inp = document.createElement('input'); inp.type = 'file'; inp.accept = 'application/json,.json'; inp.multiple = !!multi;
  inp.onchange = () => { if (inp.files.length) cb([...inp.files]); }; inp.click();
}
async function importMaster(files){
  const ok = [], bad = [];
  for (const f of files) {
    try { const data = JSON.parse(await readFile(f)); const err = validateSheet(data); if (err) { bad.push(`${f.name}: ${err}`); continue; }
      delete data.app; sessionState.master.chars.push({id:uid(), sheet:data, track:newTrack(sheetName(data), data.meta.jogador), addedAt:Date.now()}); ok.push(sheetName(data));
    } catch (e) { bad.push(`${f.name}: o arquivo não é um JSON válido.`); }
  }
  rerenderSession();
  if (ok.length) toast(`Importado(s): ${ok.join(', ')}.`);
  if (bad.length) alert('Alguns arquivos não foram importados:\n\n' + bad.join('\n'));
}
async function updateMaster(id, file){
  const c = sessionState.master.chars.find(x => x.id === id);
  try { const data = JSON.parse(await readFile(file)); const err = validateSheet(data); if (err) { alert(err); return; }
    if (sheetName(data) !== sheetName(c.sheet) && !confirm(`A ficha nova é de “${sheetName(data)}”, mas este personagem é “${sheetName(c.sheet)}”. Substituir a ficha e manter o acompanhamento atual?`)) return;
    delete data.app; c.sheet = data; c.track.charName = sheetName(data); rerenderSession(); toast('Ficha atualizada. O acompanhamento foi mantido.');
  } catch (e) { alert('O arquivo não é um JSON válido.'); }
}
async function importPlayer(file){
  try { const data = JSON.parse(await readFile(file)); const err = validateSheet(data); if (err) { alert(err); return; }
    const P = sessionState.player, t = P.track;
    if (t && t.charName && t.charName !== sheetName(data) && !confirm(`O acompanhamento atual é de “${t.charName}”. Usar a ficha de “${sheetName(data)}” mantendo esses dados? (Cancele para não trocar.)`)) return;
    delete data.app; P.source = 'import'; P.sheet = data; if (t) t.charName = sheetName(data); rerenderSession(); toast(`Ficha de ${sheetName(data)} carregada para a sessão.`);
  } catch (e) { alert('O arquivo não é um JSON válido.'); }
}
function exportSession(){
  const S = sessionState, kind = S.mode === 'jogador' ? 'jogador' : 'mestre';
  const payload = kind === 'jogador'
    ? { app:'gurps3e-session', version:1, kind, exported:new Date().toISOString(), character:sheetName(playerSheet()), sheet: S.player.source === 'import' ? S.player.sheet : JSON.parse(JSON.stringify(characterState)), track: playerTrack() }
    : { app:'gurps3e-session', version:1, kind, exported:new Date().toISOString(), master: S.master };
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([JSON.stringify(payload, null, 2)], {type:'application/json'}));
  const slug = norm(kind === 'jogador' ? payload.character : 'campanha').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'sessao';
  a.download = `sessao-${slug}.json`; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  toast('Acompanhamento exportado. A ficha original não foi incluída nem alterada' + (kind === 'jogador' ? ' (vai apenas uma cópia para identificação).' : '.'));
}
async function importSession(file){
  try {
    const data = JSON.parse(await readFile(file));
    if (!data || data.app !== 'gurps3e-session') { alert(data && data.attrs ? 'Este arquivo é uma ficha de personagem. No Modo Mestre use “Importar fichas”; no Modo Jogador, “Importar minha ficha”.' : 'Este arquivo não é um acompanhamento de sessão exportado por este criador.'); return; }
    const S = sessionState;
    if (data.kind === 'jogador') {
      if (!data.track) { alert('O arquivo de sessão está incompleto (sem dados de acompanhamento).'); return; }
      const cur = S.player.track;
      if (cur && (cur.entries.length || cur.inventory.length || cur.diary.length) && !confirm(`Substituir o acompanhamento atual pelo de “${data.character || data.track.charName}”?`)) return;
      S.player.track = data.track; S.player.sheet = data.sheet || null; S.player.source = data.sheet ? 'import' : 'current'; S.mode = 'jogador';
    } else {
      if (!data.master || !Array.isArray(data.master.chars)) { alert('O arquivo de sessão do Mestre está incompleto.'); return; }
      if (S.master.chars.length && !confirm('Substituir a campanha atual do Modo Mestre pela do arquivo?')) return;
      S.master = Object.assign({ chars: [], notes: '', log: [] }, data.master); S.mode = 'mestre';
    }
    rerenderSession(); toast('Sessão importada. Você pode continuar de onde parou.');
  } catch (e) { alert('O arquivo não é um JSON válido.'); }
}

/* ---------- Troca entre Ficha e Sessão ---------- */
function setView(view){
  document.body.dataset.view = view;
  document.querySelectorAll('[data-view-btn]').forEach(b => b.setAttribute('aria-selected', String(b.dataset.viewBtn === view)));
  if (view === 'sessao') renderSession();
  window.scrollTo({top:0});
}
document.querySelectorAll('[data-view-btn]').forEach(b => b.addEventListener('click', () => setView(b.dataset.viewBtn)));

/* Confirmação dentro da página: alguns navegadores e visualizadores bloqueiam confirm()/prompt(),
   e aí o botão parece não fazer nada. 1º clique arma o botão, 2º clique (em até 4 s) confirma. */
function armed(b, label){
  if (b.dataset.armed === '1') { delete b.dataset.armed; return true; }
  document.querySelectorAll('[data-armed="1"]').forEach(x => { x.dataset.armed = ''; if (x._txt) x.innerHTML = x._txt; });
  b._txt = b.innerHTML; b.dataset.armed = '1'; b.innerHTML = label || 'Clique de novo para confirmar';
  clearTimeout(b._tm); b._tm = setTimeout(() => { if (b.dataset.armed === '1') { b.dataset.armed = ''; b.innerHTML = b._txt; } }, 4000);
  return false;
}
(function(){ /* confirm/prompt bloqueados devolvem na hora; nesse caso segue sem perguntar */
  const nc = window.confirm.bind(window), np = window.prompt.bind(window);
  window.confirm = msg => { const t = performance.now(), r = nc(msg); return r || performance.now() - t < 40; };
  window.prompt = (msg, def) => { const t = performance.now(), r = np(msg, def); return r === null && performance.now() - t < 40 ? '__blocked__' : r; };
})();
