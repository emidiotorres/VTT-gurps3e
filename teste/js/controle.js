"use strict";
/* Tela da Campanha (Mestre), a partir do esboço "Controle de sessões":
   cabeçalho da campanha e guias Sessões, Personagens e NPCs, Mapas, Arsenal e Configurações.
   O que já existia (configurações, arsenal, NPCs e mapas) entra nas guias como está.
   As sessões ficam em masterProfile().sessoes e, como NPCs e mapas, não vão no arquivo dos jogadores. */
(function () {
    const GUIAS = [['sessoes', 'Sessões'], ['personagens', 'Personagens e NPCs'], ['biblioteca', 'Biblioteca'], ['mapas', 'Mapas'], ['calendario', 'Calendário'], ['mural', 'Mural'], ['handouts', 'Handouts'], ['linguas', 'Línguas'], ['livro', 'Livro'], ['arsenal', 'Arsenal'], ['lixeira', 'Lixeira e histórico'], ['config', 'Configurações']].filter(([k]) => !INATIVAS.includes(k));
    const SUBS = [['resumo', 'Resumo'], ['registro', 'Registro'], ['estado', 'Estado da mesa'], ['recompensas', 'Recompensas'], ['notas', '🔒 Notas do Mestre'], ['preparar', 'Preparar a próxima']];
    const M = () => sessionState.master;
    const lista = () => { const P = masterProfile(); if (!Array.isArray(P.sessoes))
        P.sessoes = []; return P.sessoes; };
    const atual = () => lista().find(s => s.status === 'andamento');
    const pcs = () => M().chars.filter(c => !c.npc);
    const hoje = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
    const mesmoDia = t => new Date(t).toDateString() === new Date().toDateString();
    const hora = t => new Date(t).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
    const dia = d => { if (!d)
        return ''; const [y, m, x] = d.split('-').map(Number); return new Date(y, m - 1, x).toLocaleDateString('pt-BR', { weekday: 'short', day: 'numeric', month: 'short' }).replace(/\./g, ''); };
    const dur = ms => `${Math.floor(ms / 3600000)}h${String(Math.floor(ms / 60000) % 60).padStart(2, '0')}`;
    /* tempo de jogo: "antes" guarda o que já foi jogado quando a sessão é retomada */
    const tempo = s => (s.antes || 0) + (s.inicio ? (s.fim || Date.now()) - s.inicio : 0);
    const ptsDe = s => Object.values(s.recompensas || {}).reduce((a, r) => Math.max(a, +r.pts || 0), 0);
    const nova = () => {
        const L = lista(), s = { id: uid(), n: (L.reduce((a, x) => Math.max(a, x.n), 0) || 0) + 1, titulo: '', data: '', status: 'preparo', inicio: null, fim: null,
            presentes: [], resumo: '', registro: [], estado: null, recompensas: {}, tesouro: '', notas: '', preparar: [], ganchos: '' };
        L.push(s);
        return s;
    };
    const selecionada = () => { const L = lista(); return L.find(s => s.id === M().csel) || atual() || L[L.length - 1] || null; };
    const vezDe = () => { try {
        const t = mesaState().turn, c = t && combatants(false).find(x => x.key === t || x.id === t);
        return c ? c.name : '—';
    }
    catch (e) {
        return '—';
    } };
    function estadoAgora() {
        try {
            return initOrder().map(o => {
                const c = combatants(false).find(x => x.key === o.c.id);
                if (!c)
                    return null;
                return { nome: c.name, npc: c.kind === 'npc', pv: c.track.pv ?? c.pvMax, pvMax: c.pvMax, pf: c.pfMax ? (c.track.pf ?? c.pfMax) : null, pfMax: c.pfMax || null,
                    conds: (c.track.entries || []).map(e => e.text).join(', ') };
            }).filter(Boolean);
        }
        catch (e) {
            return [];
        }
    }
    /* ---------- Sessões ---------- */
    function cartaoAtual() {
        const s = atual();
        if (M().cfecha && s) {
            const pres = s.presentes.length;
            return `<div class="mcard ctl-now ctl-fecha"><h3>Encerrar a sessão ${s.n}?</h3>
        <p class="hint">Duração: ${dur(tempo(s))} · início ${hora(s.inicio)}, fim agora</p>
        <label class="ctl-ck"><input type="checkbox" id="ctlEstado" checked> Guardar o estado da mesa (PV, PF e condições de cada um)</label>
        <label class="ctl-ck"><input type="checkbox" id="ctlPts" ${pres ? 'checked' : 'disabled'}> Dar <input type="number" id="ctlPtsN" value="2" min="0" max="20" class="ctl-n"> pontos a cada presente${pres ? ` (${pres})` : ' (marque os presentes no Resumo)'}, onde ainda não houver</label>
        <label class="ctl-ck"><input type="checkbox" id="ctlProx" checked> Criar a sessão ${s.n + 1} em preparo, com a lista de "Preparar a próxima"</label>
        <div class="ctl-btns"><button type="button" class="btn ghost" data-ctl="fechavolta">Voltar</button><button type="button" class="btn primary" data-ctl="fecha">Encerrar a sessão</button></div></div>`;
        }
        if (s)
            return `<div class="mcard ctl-now"><div><small>Sessão em andamento</small><h3>Sessão ${s.n}${s.titulo ? ' · ' + esc(s.titulo) : ''}</h3>
        <p class="hint">${s.antes ? 'Retomada' : 'Começou'} ${mesmoDia(s.inicio) ? 'hoje' : new Date(s.inicio).toLocaleDateString('pt-BR', { day: 'numeric', month: 'short' }).replace(/\./g, '')} às ${hora(s.inicio)}</p></div>
      <div class="ctl-stats"><div><span>Duração</span><b class="ctl-dur">${dur(tempo(s))}</b></div><div><span>Vez de</span><b>${esc(vezDe())}</b></div><div><span>Presentes</span><b>${s.presentes.length}</b></div></div>
      <div class="ctl-btns"><button type="button" class="btn" data-ctl="mesa">🎲 Ir para a mesa</button><button type="button" class="btn primary" data-ctl="fechar">Encerrar sessão</button></div></div>`;
        const prep = lista().find(x => x.status === 'preparo'), n = prep ? prep.n : (lista().reduce((a, x) => Math.max(a, x.n), 0) + 1);
        return `<div class="mcard ctl-now m-empty"><div><small>Nenhuma sessão em andamento</small><h3>${prep && prep.titulo ? `Próxima: ${esc(prep.titulo)}` : 'Pronto para jogar?'}</h3>
        <p class="hint">Ao começar, o app marca a hora, os presentes e abre o registro da sessão.</p></div>
      <div class="ctl-btns"><button type="button" class="btn primary" data-ctl="comecar">▶ Começar a sessão ${n}</button></div></div>`;
    }
    function historico() {
        const L = [...lista()].sort((a, b) => b.n - a.n), sel = selecionada();
        return `<div class="mcard ctl-hist"><h3>Histórico das sessões <button type="button" class="btn ghost sm" data-ctl="nova">＋ Nova</button></h3>
      ${L.length ? `<ol>${L.map(s => `<li><button type="button" class="${sel && sel.id === s.id ? 'on' : ''}" data-ctl="sel" data-id="${s.id}"><span class="ctl-num">${s.n}</span>
        <span><b>${esc(s.titulo || (s.status === 'preparo' ? 'Próxima sessão' : 'Sem título'))}</b><small>${s.status === 'andamento' ? (s.data === hoje() ? 'Hoje' : dia(s.data)) + ' · em andamento'
            : s.status === 'preparo' ? 'Em preparo' + (s.data ? ' · ' + dia(s.data) : '') : [dia(s.data), s.fim && s.inicio ? dur(tempo(s)) : '', ptsDe(s) ? '+' + ptsDe(s) + ' pts' : ''].filter(Boolean).join(' · ')}</small></span></button></li>`).join('')}</ol>`
            : '<p class="hint">Nenhuma sessão ainda. Comece uma acima ou crie a próxima em "＋ Nova".</p>'}</div>`;
    }
    function sub(s, k) {
        const on = s.status === 'andamento';
        if (k === 'resumo') {
            const nomes = [...new Set(pcs().map(c => sheetName(c.sheet)).concat(s.presentes))];
            return `<div class="ctl-grid"><label>Título<input data-ctlf="titulo" value="${esc(s.titulo)}" placeholder="Ex.: A cripta sob o mosteiro"></label>
          <label>Data<input type="date" data-ctlf="data" value="${esc(s.data || '')}"></label></div>
        ${s.inicio ? `<p class="hint">Início ${hora(s.inicio)} · duração ${dur(tempo(s))}${on ? ' e contando' : ''}</p>` : ''}
        <h4>Presentes</h4>${nomes.length ? `<div class="ctl-pres">${nomes.map(n => `<label class="ctl-ck"><input type="checkbox" data-ctlpres="${esc(n)}" ${s.presentes.includes(n) ? 'checked' : ''}> ${esc(n)}</label>`).join('')}</div>`
                : '<p class="hint">Importe as fichas dos jogadores em "Personagens e NPCs" para marcar quem veio.</p>'}
        <h4>Resumo da sessão</h4><textarea data-ctlf="resumo" rows="6" placeholder="O que aconteceu, em poucas linhas. Pode ser escrito durante o jogo ou no fim.">${esc(s.resumo)}</textarea>`;
        }
        if (k === 'registro')
            return `${s.registro.length ? `<ul class="ctl-reg">${s.registro.map(r => `<li><time>${hora(r.t)}</time><span>${esc(r.text)}${r.auto ? ' <em>automático</em>' : ''}</span>${r.auto ? '' : `<button type="button" class="x" data-ctl="regdel" data-rid="${r.id}" aria-label="Apagar">×</button>`}</li>`).join('')}</ul>` : '<p class="hint">Nada anotado ainda.</p>'}
      <div class="ctl-add"><input id="ctlReg" placeholder="Anotar um acontecimento…" aria-label="Anotar um acontecimento"><button type="button" class="btn" data-ctl="regadd">Anotar</button></div>`;
        if (k === 'estado') {
            const rows = on ? estadoAgora() : (s.estado || []);
            const tab = rows.length ? `<div class="scroll"><table class="ctl-tab"><thead><tr><th>Ordem</th><th>Participante</th><th>PV</th><th>PF</th><th>Condições</th></tr></thead><tbody>${rows.map((r, i) => `<tr class="${r.npc ? 'npc' : ''}"><td>${i + 1}</td><td>${esc(r.nome)}</td><td>${r.pv} / ${r.pvMax}</td><td>${r.pf === null ? '—' : r.pf + ' / ' + r.pfMax}</td><td>${esc(r.conds || '')}</td></tr>`).join('')}</tbody></table></div>` : '<p class="hint">Ninguém na mesa.</p>';
            return on ? `<p class="hint">Cópia do que está na Mesa agora (vez de ${esc(vezDe())}). Ao encerrar, fica guardada nesta sessão.</p>${tab}`
                : s.estado ? `<p class="hint">Como a mesa estava quando a sessão foi encerrada.</p>${tab}` : '<p class="hint">O estado da mesa é guardado quando a sessão é encerrada.</p>';
        }
        if (k === 'recompensas') {
            const nomes = s.presentes.length ? s.presentes : pcs().map(c => sheetName(c.sheet));
            return `${nomes.length ? `<div class="ctl-rec">${nomes.map(n => {
                const r = (s.recompensas || {})[n] || {};
                return `<div class="ars-row"><div><b>${esc(n)}</b></div>
          <label>Pontos<input type="number" class="ctl-n" data-ctlrec="${esc(n)}" data-f="pts" value="${esc(r.pts ?? '')}" min="0"></label>
          <label class="ctl-itens">Itens<input data-ctlrec="${esc(n)}" data-f="itens" value="${esc(r.itens || '')}" placeholder="Ex.: Escudo do templário (DP 3)"></label></div>`;
            }).join('')}</div>` : '<p class="hint">Marque os presentes no Resumo.</p>'}
        <h4>Tesouro do grupo (ainda sem dono)</h4><textarea data-ctlf="tesouro" rows="3" placeholder="Ex.: 84 moedas de prata, chave de bronze">${esc(s.tesouro)}</textarea>
        <p class="hint">Quando a sessão for encerrada, os pontos e os itens aparecem na ficha de cada jogador, com a marca "Sessão ${s.n}", para ele aceitar. Vão pela campanha na nuvem ou no arquivo da campanha.</p>`;
        }
        if (k === 'notas')
            return `<p class="hint">🔒 Só você vê. Não vai para os jogadores.</p><textarea data-ctlf="notas" rows="8" placeholder="Segredos, pistas, o que vai acontecer…">${esc(s.notas)}</textarea>`;
        return `${s.preparar.length ? `<ul class="ctl-prep">${s.preparar.map(p => `<li><label class="ctl-ck"><input type="checkbox" data-ctlprep="${p.id}" ${p.done ? 'checked' : ''}> <span>${esc(p.text)}</span></label><button type="button" class="x" data-ctl="prepdel" data-pid="${p.id}" aria-label="Apagar">×</button></li>`).join('')}</ul>` : ''}
      <div class="ctl-add"><input id="ctlPrep" placeholder="Ex.: Montar o mapa do nível 2" aria-label="Nova tarefa"><button type="button" class="btn" data-ctl="prepadd">Adicionar</button></div>
      <h4>Ganchos que ficaram abertos</h4><textarea data-ctlf="ganchos" rows="3">${esc(s.ganchos)}</textarea>
      <p class="hint">Ao encerrar, o que não foi feito desta lista e os ganchos passam para a próxima sessão.</p>`;
    }
    /* Recomeçar: continuar de onde parou, ou voltar a sessão ao preparo como se não tivesse sido jogada */
    function cartaoRecomecar(s) {
        const a = atual(), outra = a && a.id !== s.id ? a : null, naMesa = M().chars.length + mesaNpcs().length;
        return `<div class="ctl-re"><h4>Recomeçar a sessão ${s.n}</h4>
      ${s.status === 'encerrada' ? `<div class="ctl-re-op"><div><b>Continuar de onde parou</b><small>${outra ? `A sessão ${outra.n} está em andamento. Encerre-a antes.` : 'A sessão volta a ficar em andamento, com o registro, os presentes e o tempo já jogado.'}</small></div>
        <button type="button" class="btn" data-ctl="recontinua" ${outra ? 'disabled' : ''}>Continuar</button></div>` : ''}
      <div class="ctl-re-op"><div><b>Recomeçar do zero</b><small>Apaga o registro, os presentes, os pontos dados, o estado guardado e a duração. Ficam o título, os NPCs, as notas, o tesouro, os itens e a lista de preparo.</small>
        ${(s.resumo || '').trim() ? '<label class="ctl-ck"><input type="checkbox" id="ctlReResumo"> Apagar também o resumo</label>' : ''}
        ${naMesa ? '<label class="ctl-ck"><input type="checkbox" id="ctlReMesa" checked> Na mesa, devolver PV e PF a todos e tirar as condições</label>' : ''}</div>
        <button type="button" class="btn primary" data-ctl="rezero">Recomeçar do zero</button></div>
      <div class="ctl-btns"><button type="button" class="btn ghost" data-ctl="revolta">Cancelar</button></div></div>`;
    }
    function mesaInteira() {
        M().chars.concat(mesaNpcs()).forEach(c => { if (!c.track)
            return; Object.assign(c.track, { pv: c.pvMax ?? null, pf: c.pvMax === undefined ? null : c.pfMax ?? null, entries: [], updated: Date.now() }); delete c.track.out; });
        mesaState().turn = null;
    }
    function detalhe() {
        const s = selecionada();
        if (!s)
            return '';
        const k = M().csub || 'resumo';
        return `<div class="mcard ctl-det"><div class="ctl-det-head"><span class="ctl-num big">${s.n}</span><div><h3>${esc(s.titulo || (s.status === 'preparo' ? 'Próxima sessão' : 'Sem título'))}</h3>
        <small>${s.status === 'preparo' ? 'Em preparo' : s.status === 'andamento' ? 'Em andamento' : 'Encerrada'}${s.data ? ' · ' + dia(s.data) : ''}</small></div>
        <span class="ctl-btns">${s.status === 'preparo' ? (atual() || lista().find(x => x.status === 'preparo') === s ? '' : `<button type="button" class="btn sm" data-ctl="comecar" data-id="${s.id}">▶ Começar esta sessão</button>`) : `<button type="button" class="btn sm" data-ctl="recomecar">Recomeçar</button>`}
        ${s.status === 'andamento' ? '<button type="button" class="btn sm" data-ctl="fechar">Encerrar sessão</button>' : `<button type="button" class="btn ghost sm" data-ctl="sesdel" data-id="${s.id}">Apagar sessão</button>`}</span></div>
      ${s.status !== 'preparo' && M().crec === s.id ? cartaoRecomecar(s) : ''}
      <div class="seg ctl-subs" role="tablist">${SUBS.map(([v, l]) => `<button type="button" role="tab" aria-selected="${k === v}" data-ctl="sub" data-v="${v}">${l}</button>`).join('')}</div>
      <div class="ctl-sub">${sub(s, k)}</div></div>`;
    }
    const sessoesHtml = () => `${cartaoAtual()}<div class="ctl-cols">${historico()}${detalhe()}</div>`;
    /* ---------- Personagens dos jogadores ---------- */
    function pcsHtml() {
        const rows = pcs().map(c => {
            let info = '';
            try {
                const v = sheetView(c.sheet), o = v.out;
                info = [c.sheet.meta.jogador ? 'Jogador: ' + c.sheet.meta.jogador : '', raceName(v), `ST ${o.final.ST} DX ${o.final.DX} IQ ${o.final.IQ} HT ${o.final.HT}`, `PV ${o.pv}`].filter(Boolean).join(' · ');
            }
            catch (e) { }
            return `<div class="ars-row"><span class="ars-k pc">PJ</span><div><b>${esc(sheetName(c.sheet))}</b><small>${esc(info)}</small></div>
        <span class="ars-btns"><button type="button" class="btn ghost" data-ctl="pcver" data-id="${c.id}">📖 Ficha</button></span></div>`;
        }).join('');
        return `<section class="block pf-sec ctl-pcs"><header><h2>Personagens dos jogadores</h2>
        <span class="sum"><button type="button" class="btn" data-ctl="pcimport">📥 Importar fichas (JSON)</button></span></header>
      <p class="hint">As fichas que os jogadores mandaram. São as mesmas da Mesa (guia Mestre).</p>
      ${rows ? `<div class="ars-lib">${rows}</div>` : '<p class="hint">Nenhuma ficha ainda.</p>'}</section>`;
    }
    /* ---------- Montagem da tela ---------- */
    const _rs = renderSession;
    // @ts-expect-error A função original é trocada de propósito por uma versão ampliada.
    renderSession = function () {
        _rs();
        const root = $('sessionView'), P = masterProfile(), tab = GUIAS.some(([k]) => k === M().ctab) ? M().ctab : 'sessoes';
        const pega = sel => { const el = root.querySelector(sel); if (el)
            el.remove(); return el; };
        const head = pega('.sess-head'), cfg = pega('.camp-panel'), ars = pega('.ars-camp'), npc = pega('.npc-camp'), map = pega('.map-camp');
        const resto = [...root.children];
        resto.forEach(el => el.remove());
        root.innerHTML = `<div class="ctl-head"><div><small>Campanha${P.setting ? ' · ' + esc(P.setting) : ''} · ${P.points} pontos</small><h2>${esc(P.name || 'Campanha sem nome')}</h2></div>
        ${P.gm ? `<span class="ctl-gm">Mestre · <b>${esc(P.gm)}</b></span>` : ''}</div>
      <div class="seg ctl-tabs" role="tablist" aria-label="Partes da campanha">${GUIAS.map(([v, l]) => `<button type="button" role="tab" aria-selected="${tab === v}" data-ctl="tab" data-v="${v}">${l}</button>`).join('')}</div>
      ${GUIAS.map(([v]) => `<div class="ctl-panel" data-panel="${v}" ${tab === v ? '' : 'hidden'}></div>`).join('')}`;
        const painel = v => root.querySelector(`.ctl-panel[data-panel="${v}"]`);
        painel('sessoes').innerHTML = sessoesHtml();
        painel('personagens').innerHTML = pcsHtml();
        if (npc)
            painel('personagens').appendChild(npc);
        if (map)
            painel('mapas').appendChild(map);
        if (ars)
            painel('arsenal').appendChild(ars);
        if (head) {
            const h = head.querySelector('.hint');
            if (h)
                painel('config').insertAdjacentHTML('beforeend', `<p class="hint">${h.innerHTML}</p>`);
        }
        if (cfg)
            painel('config').appendChild(cfg);
        resto.forEach(el => painel('config').appendChild(el));
    };
    const salvar = () => saveSession();
    const redesenhar = () => { saveSession(); renderSession(); };
    document.addEventListener('click', ev => {
        const b = ev.target.closest('[data-ctl]');
        if (!b)
            return;
        const a = b.dataset.ctl, S = M(), s = selecionada();
        if (a === 'tab') {
            S.ctab = b.dataset.v;
            redesenhar();
            return;
        }
        if (a === 'sub') {
            S.csub = b.dataset.v;
            redesenhar();
            return;
        }
        if (a === 'sel') {
            S.csel = b.dataset.id;
            redesenhar();
            return;
        }
        if (a === 'mesa') {
            setView('mesa');
            return;
        }
        if (a === 'nova') {
            const x = lista().find(y => y.status === 'preparo') || nova();
            S.csel = x.id;
            S.csub = 'resumo';
            redesenhar();
            return;
        }
        if (a === 'comecar') {
            if (atual())
                return;
            const x = lista().find(y => y.id === b.dataset.id && y.status === 'preparo') || lista().find(y => y.status === 'preparo') || nova();
            Object.assign(x, { status: 'andamento', inicio: Date.now(), data: hoje() });
            if (!x.presentes.length)
                x.presentes = pcs().map(c => sheetName(c.sheet));
            x.registro.push({ id: uid(), t: Date.now(), text: 'Sessão iniciada', auto: true });
            S.csel = x.id;
            S.csub = 'resumo';
            redesenhar();
            toast(`Sessão ${x.n} começou.`);
            return;
        }
        if (a === 'fechar') {
            S.cfecha = true;
            delete S.crec;
            S.ctab = 'sessoes';
            saveSession();
            if (document.body.dataset.view !== 'sessao')
                setView('sessao');
            else
                renderSession();
            const c = document.querySelector('.ctl-fecha');
            if (c)
                c.scrollIntoView({ block: 'center' });
            return;
        }
        if (a === 'fechavolta') {
            S.cfecha = false;
            redesenhar();
            return;
        }
        if (a === 'fecha') {
            const x = atual();
            if (!x)
                return;
            if ($('ctlEstado') && $('ctlEstado').checked)
                x.estado = estadoAgora();
            if ($('ctlPts') && $('ctlPts').checked) {
                const n = Math.max(0, +$('ctlPtsN').value || 0);
                x.presentes.forEach(p => { const r = x.recompensas[p] = x.recompensas[p] || {}; if (r.pts === undefined || r.pts === '')
                    r.pts = n; });
            }
            x.fim = Date.now();
            x.status = 'encerrada';
            x.registro.push({ id: uid(), t: x.fim, text: 'Sessão encerrada', auto: true });
            if ($('ctlProx') && $('ctlProx').checked && !lista().some(y => y.status === 'preparo')) {
                const y = nova();
                y.preparar = x.preparar.filter(p => !p.done).map(p => ({ id: uid(), text: p.text, done: false }));
                y.ganchos = x.ganchos;
            }
            S.cfecha = false;
            S.csel = x.id;
            redesenhar();
            toast(`Sessão ${x.n} encerrada.`);
            return;
        }
        if (!s)
            return;
        if (a === 'recomecar') {
            if (S.crec === s.id)
                delete S.crec;
            else
                S.crec = s.id;
            S.cfecha = false;
            redesenhar();
            return;
        }
        if (a === 'revolta') {
            delete S.crec;
            redesenhar();
            return;
        }
        if (a === 'recontinua') {
            if (atual() || s.status !== 'encerrada')
                return;
            s.antes = tempo(s);
            Object.assign(s, { status: 'andamento', inicio: Date.now(), fim: null });
            s.registro.push({ id: uid(), t: Date.now(), text: 'Sessão retomada', auto: true });
            delete S.crec;
            redesenhar();
            toast(`Sessão ${s.n} retomada.`);
            return;
        }
        if (a === 'rezero') {
            const resumo = $('ctlReResumo') && $('ctlReResumo').checked, mesa = $('ctlReMesa') && $('ctlReMesa').checked;
            Object.values(s.recompensas || {}).forEach(r => { delete r.pts; });
            Object.assign(s, { status: 'preparo', inicio: null, fim: null, data: '', registro: [], presentes: [], estado: null });
            delete s.antes;
            if (resumo)
                s.resumo = '';
            s.preparar.forEach(p => { p.done = false; });
            if (mesa)
                mesaInteira();
            S.cfecha = false;
            delete S.crec;
            S.csub = 'resumo';
            redesenhar();
            toast(`Sessão ${s.n} pronta para começar de novo.`);
            return;
        }
        if (a === 'sesdel') {
            if (!armed(b, 'Confirmar'))
                return;
            const P = masterProfile();
            P.sessoes = lista().filter(y => y.id !== s.id);
            S.csel = null;
            redesenhar();
            return;
        }
        if (a === 'regadd') {
            const i = $('ctlReg'), t = (i.value || '').trim();
            if (!t)
                return;
            s.registro.push({ id: uid(), t: Date.now(), text: t });
            redesenhar();
            const j = $('ctlReg');
            if (j)
                j.focus();
            return;
        }
        if (a === 'regdel') {
            s.registro = s.registro.filter(r => r.id !== b.dataset.rid);
            redesenhar();
            return;
        }
        if (a === 'prepadd') {
            const i = $('ctlPrep'), t = (i.value || '').trim();
            if (!t)
                return;
            s.preparar.push({ id: uid(), text: t, done: false });
            redesenhar();
            const j = $('ctlPrep');
            if (j)
                j.focus();
            return;
        }
        if (a === 'prepdel') {
            s.preparar = s.preparar.filter(p => p.id !== b.dataset.pid);
            redesenhar();
            return;
        }
    });
    document.addEventListener('click', ev => {
        const b = ev.target.closest('[data-ctl="pcver"],[data-ctl="pcimport"]');
        if (!b)
            return;
        if (b.dataset.ctl === 'pcimport') {
            pickFiles(true, files => importMaster(files));
            return;
        }
        const c = M().chars.find(x => x.id === b.dataset.id);
        if (c)
            openSheetDialog(c.sheet);
    });
    document.addEventListener('input', ev => {
        const el = ev.target, s = selecionada();
        if (!s || !el.dataset)
            return;
        if (el.dataset.ctlf) {
            s[el.dataset.ctlf] = el.value;
            salvar();
        }
        else if (el.dataset.ctlrec) {
            const r = s.recompensas[el.dataset.ctlrec] = s.recompensas[el.dataset.ctlrec] || {};
            r[el.dataset.f] = el.dataset.f === 'pts' ? (el.value === '' ? '' : +el.value) : el.value;
            salvar();
        }
    });
    document.addEventListener('change', ev => {
        const el = ev.target, s = selecionada();
        if (!s || !el.dataset)
            return;
        if (el.dataset.ctlpres !== undefined) {
            const n = el.dataset.ctlpres;
            s.presentes = el.checked ? [...new Set(s.presentes.concat(n))] : s.presentes.filter(x => x !== n);
            redesenhar();
        }
        else if (el.dataset.ctlprep) {
            const p = s.preparar.find(x => x.id === el.dataset.ctlprep);
            if (p) {
                p.done = el.checked;
                salvar();
            }
        }
        else if (el.dataset.ctlf === 'titulo' || el.dataset.ctlf === 'data')
            redesenhar();
    });
    document.addEventListener('keydown', ev => {
        if (ev.key !== 'Enter')
            return;
        const id = ev.target && ev.target.id;
        if (id === 'ctlReg' || id === 'ctlPrep') {
            ev.preventDefault();
            const b = document.querySelector(`[data-ctl="${id === 'ctlReg' ? 'regadd' : 'prepadd'}"]`);
            if (b)
                b.click();
        }
    });
    // duração e "vez de" ao vivo
    setInterval(() => { const s = atual(), d = document.querySelector('.ctl-dur'); if (s && d && document.body.dataset.view === 'sessao')
        d.textContent = dur(tempo(s)); }, 30000);
    // Início: o cartão do Mestre mostra a sessão em andamento
    function fillHomeMestre() {
        const card = document.querySelector('[data-papel-card="mestre"] .hc-desc');
        if (!card)
            return;
        let el = card.querySelector('.hc-cont');
        if (!el) {
            el = document.createElement('span');
            el.className = 'hc-cont';
            card.appendChild(el);
        }
        const s = atual();
        el.innerHTML = s ? `<br>Sessão <strong>${s.n}${s.titulo ? ' · ' + esc(s.titulo) : ''}</strong> em andamento desde ${hora(s.inicio)}.` : '';
    }
    const _sv = setView;
    // @ts-expect-error A função original é trocada de propósito por uma versão ampliada.
    setView = function (v) { _sv(v); if (v === 'inicio')
        fillHomeMestre(); };
    fillHomeMestre();
})();
