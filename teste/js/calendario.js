"use strict";
/* Calendário do mundo e linha do tempo. Fica em masterProfile().calendario; o jogador só recebe a data de hoje e os acontecimentos com "ver" ligado.
   Datas são { a: ano, m: mês (0 em diante), d: dia }. "abs" transforma em número de dias, para somar, achar o dia da semana e as fases da lua. */
const Calendario = (function () {
    const EN = Entregas;
    if (!EN)
        return null;
    const L = (t) => t.split(' '), cal = () => masterProfile().calendario || null, BI = () => (typeof Biblioteca !== 'undefined' && Biblioteca) || null;
    const MODELOS = {
        comum: () => ({ nome: 'Calendário comum', era: '', meses: L('Janeiro Fevereiro Março Abril Maio Junho Julho Agosto Setembro Outubro Novembro Dezembro').map((n, i) => ({ n, d: [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][i] })), semana: L('Domingo Segunda Terça Quarta Quinta Sexta Sábado'), ini: 0, luas: [{ n: 'Lua', c: 29.5, f: 0 }], hoje: { a: 1, m: 0, d: 1 }, eventos: [], rev: null }),
        simples: () => ({ nome: 'Doze luas', era: '', meses: L('Neve Degelo Semente Flor Chuva Sol Feno Colheita Vinho Folhas Névoa Fogo').map(n => ({ n: 'Lua de ' + n, d: 30 })), semana: ['Primeiro', 'Segundo', 'Terceiro', 'Quarto', 'Quinto', 'Descanso'], ini: 0, luas: [{ n: 'Lua', c: 30, f: 0 }], hoje: { a: 1, m: 0, d: 1 }, eventos: [], rev: null })
    };
    const ano = (c) => c.meses.reduce((s, m) => s + m.d, 0), resto = (a, b) => ((a % b) + b) % b;
    const abs = (c, x) => x.a * ano(c) + c.meses.slice(0, x.m).reduce((s, m) => s + m.d, 0) + x.d - 1;
    function deAbs(c, n) { const t = ano(c), a = Math.floor(n / t); let r = n - a * t, m = 0; while (r >= c.meses[m].d)
        r -= c.meses[m++].d; return { a, m, d: r + 1 }; }
    const certa = (c, x) => { const m = Math.max(0, Math.min(c.meses.length - 1, Math.round(+x.m) || 0)); return { a: Math.round(+x.a) || 0, m, d: Math.max(1, Math.min(c.meses[m].d, Math.round(+x.d) || 1)) }; };
    const semana = (c, x) => c.semana.length ? resto(abs(c, x) + c.ini, c.semana.length) : 0;
    const escrita = (c, x, dia = false) => `${dia && c.semana.length ? c.semana[semana(c, x)] + ', ' : ''}${x.d} de ${c.meses[x.m].n} de ${x.a}${c.era ? ' ' + c.era : ''}`;
    const FASES = [['🌑', 'nova'], ['🌓', 'crescente'], ['🌕', 'cheia'], ['🌗', 'minguante']];
    const quarto = (l, n) => Math.floor(resto(n - l.f, l.c) / l.c * 4);
    const faseHoje = (l, n) => FASES[Math.floor(resto(resto(n - l.f, l.c) / l.c * 4 + .5, 4))];
    const igual = (a, b) => a.a === b.a && a.m === b.m && a.d === b.d, noDia = (e, x) => e.m === x.m && e.d === x.d && (e.a === x.a || (e.anual && x.a > e.a));
    const publica = (c) => ({ era: c.era, meses: c.meses, semana: c.semana, ini: c.ini, luas: c.luas, hoje: c.hoje, eventos: c.eventos.filter(e => e.ver).map(e => ({ id: e.id, a: e.a, m: e.m, d: e.d, titulo: e.titulo, texto: e.texto, ent: e.ent, anual: e.anual })) });
    const alvo = (c) => ({ pre: 'cal', id: 'principal', nome: c.nome || 'Calendário', dono: c, conteudo: () => publica(c), aviso: 'Eles veem a data de hoje e só os acontecimentos marcados com “Os jogadores veem”. Quando você passa os dias, a data deles acompanha.' });
    const gravar = () => { saveSession(); const c = cal(); if (c)
        EN.atualizar(alvo(c)); };
    let vista = 'mes', olhando = null, sel = null, ajustes = false, dias = '1', lembrete = '';
    let J2 = null; // o que o jogador está vendo
    const sessoes = () => (masterProfile().sessoes || []).filter(s => s.mundo);
    /* ---------- Desenho comum ---------- */
    function mesHtml(c, o, mestre) {
        const M = c.meses[o.m], p = semana(c, { a: o.a, m: o.m, d: 1 }), col = c.semana.length || 7;
        let h = '';
        for (let i = 0; i < p; i++)
            h += '<span class="ca-vazio"></span>';
        for (let d = 1; d <= M.d; d++) {
            const x = { a: o.a, m: o.m, d }, n = abs(c, x), E = c.eventos.filter(e => noDia(e, x)), S = mestre ? sessoes().filter(s => igual(certa(c, s.mundo), x)) : [], F = c.luas.map(l => { const q = quarto(l, n); return q !== quarto(l, n - 1) ? `<i title="${esc(l.n)}: ${FASES[q][1]}">${FASES[q][0]}</i>` : ''; }).join('');
            const itens = S.map(s => `<em>Sessão ${s.n}</em>`).concat(E.map(e => `<em class="${mestre && !e.ver ? 'off' : ''}">${esc(e.titulo || 'Sem título')}</em>`));
            h += `<${mestre ? 'button type="button"' : `button type="button"`} class="ca-dia${igual(x, c.hoje) ? ' hoje' : ''}" data-ca="dia" data-d="${d}" aria-label="${esc(escrita(c, x))}${E.length ? ', ' + E.length + ' acontecimento' + (E.length > 1 ? 's' : '') : ''}"><b>${d}</b>${F}<span>${itens.slice(0, 3).join('')}${itens.length > 3 ? `<em>+${itens.length - 3}</em>` : ''}</span></button>`;
        }
        return `<div class="ca-nav"><button type="button" class="btn ghost sm" data-ca="mes" data-v="-1" aria-label="Mês anterior">‹</button><h3>${esc(M.n)} de ${o.a}${c.era ? ' ' + esc(c.era) : ''}</h3><button type="button" class="btn ghost sm" data-ca="mes" data-v="1" aria-label="Próximo mês">›</button><button type="button" class="btn ghost sm" data-ca="irhoje">Hoje</button></div>
      <div class="ca-grade" style="--col:${col}">${c.semana.map(s => `<small title="${esc(s)}">${esc(s.slice(0, 3))}</small>`).join('')}${h}</div>`;
    }
    function linhaHtml(c, mestre) {
        const T = c.eventos.map(e => ({ n: abs(c, e), e, s: null })).concat(mestre ? sessoes().map(s => ({ n: abs(c, certa(c, s.mundo)), e: null, s })) : []).sort((a, b) => a.n - b.n), h = abs(c, c.hoje);
        if (!T.length)
            return `<p class="hint">Nenhum acontecimento ${mestre ? 'marcado' : 'revelado'} ainda.</p>`;
        let ult = null, posto = false;
        const hoje = () => { posto = true; return `<li class="ca-agora"><b>Hoje: ${esc(escrita(c, c.hoje))}</b></li>`; };
        return `<ol class="ca-linha">${T.map(({ n, e, s }) => {
            let out = '';
            if (!posto && n > h)
                out += hoje();
            const x = e || certa(c, s.mundo);
            if (x.a !== ult) {
                ult = x.a;
                out += `<li class="ca-ano">${x.a < 0 ? 'Ano ' + x.a : 'Ano ' + x.a}${c.era ? ' ' + esc(c.era) : ''}</li>`;
            }
            return out + (e ? `<li><time>${e.d} de ${esc(c.meses[e.m].n)}</time><button type="button" class="ca-ev" data-ca="ev" data-id="${esc(e.id)}"><b>${esc(e.titulo || 'Sem título')}</b>${mestre ? `<small>${e.ver ? 'os jogadores veem' : 'só você vê'}${e.anual ? ' · todo ano' : ''}</small>` : ''}${e.texto ? `<span>${esc(e.texto.slice(0, 220))}${e.texto.length > 220 ? '…' : ''}</span>` : ''}</button></li>`
                : `<li><time>${x.d} de ${esc(c.meses[x.m].n)}</time><button type="button" class="ca-ev" data-ctl="sel" data-id="${esc(s.id)}" data-cases><b>Sessão ${s.n}${s.titulo ? ' · ' + esc(s.titulo) : ''}</b>${s.resumo ? `<span>${esc(s.resumo.slice(0, 220))}${s.resumo.length > 220 ? '…' : ''}</span>` : ''}</button></li>`);
        }).join('')}${posto ? '' : hoje()}</ol>`;
    }
    const abas = v => `<div class="seg" role="group" aria-label="Como ver">${[['mes', 'Mês'], ['linha', 'Linha do tempo']].map(([k, n]) => `<button type="button" data-ca="vista" data-v="${k}" aria-selected="${v === k}" aria-pressed="${v === k}">${n}</button>`).join('')}</div>`;
    const luas = (c) => c.luas.map(l => { const f = faseHoje(l, abs(c, c.hoje)); return `${f[0]} ${esc(l.n)} ${f[1]}`; }).join(' · ');
    const dataCampos = (c, x, k) => `<div class="ca-data"><label>Dia<input type="number" data-${k}="d" min="1" max="60" value="${x.d}" inputmode="numeric"></label><label>Mês<select data-${k}="m">${c.meses.map((m, i) => `<option value="${i}" ${i === x.m ? 'selected' : ''}>${esc(m.n)}</option>`).join('')}</select></label><label>Ano<input type="number" data-${k}="a" value="${x.a}"></label></div>`;
    /* ---------- Mestre: a guia ---------- */
    function evHtml(c) {
        const e = c.eventos.find(x => x.id === sel);
        if (!e)
            return '';
        const ents = BI() ? BI().lista() : [];
        return `<div class="mcard mu-form ca-ed"><h3>Acontecimento</h3><label>Título<input data-cae="titulo" value="${esc(e.titulo)}" maxlength="120"></label>${dataCampos(c, e, 'cae')}
      <label class="ctl-ck"><input type="checkbox" data-cae="ver" ${e.ver ? 'checked' : ''}> <span>Os jogadores veem</span></label><label class="ctl-ck"><input type="checkbox" data-cae="anual" ${e.anual ? 'checked' : ''}> <span>Repete todo ano</span></label>
      <label>Texto<textarea data-cae="texto" rows="4" maxlength="5000">${esc(e.texto)}</textarea></label><label>Nota só do Mestre<textarea data-cae="nota" rows="2" maxlength="5000">${esc(e.nota)}</textarea></label>
      ${ents.length ? `<label>Entrada da Biblioteca<select data-cae="ent"><option value="">Nenhuma</option>${ents.map(x => `<option value="${esc(x.id)}" ${x.id === e.ent ? 'selected' : ''}>${esc(x.nome)}</option>`).join('')}</select></label>` : ''}
      <div class="cl-row"><button type="button" class="btn primary sm" data-ca="ev" data-id="">✓ Pronto</button>${e.ent && BI() && BI().conhece(e.ent) ? `<button type="button" class="btn sm" data-bi="ler" data-id="${esc(e.ent)}">📖 Abrir a entrada</button>` : ''}<button type="button" class="btn ghost sm" data-ca="evdel">Apagar</button></div></div>`;
    }
    function ajustesHtml(c) {
        return `<div class="mcard mu-form"><h3>Ajustes do calendário</h3><div class="ho-dois"><label>Nome<input data-caj="nome" value="${esc(c.nome)}" maxlength="60"></label><label>Era, depois do ano<input data-caj="era" value="${esc(c.era)}" maxlength="20" placeholder="Ex.: d.C."></label></div>
      <div class="ho-dois"><label>Meses, um por linha, com os dias<textarea data-caj="meses" rows="8">${esc(c.meses.map(m => m.n + ' ' + m.d).join('\n'))}</textarea></label><label>Dias da semana, um por linha<textarea data-caj="semana" rows="8">${esc(c.semana.join('\n'))}</textarea></label></div>
      <label>Luas, uma por linha, com o ciclo em dias<textarea data-caj="luas" rows="2" placeholder="Ex.: Lua 29,5">${esc(c.luas.map(l => l.n + ' ' + String(l.c).replace('.', ',')).join('\n'))}</textarea></label>
      <div class="ho-dois"><label>O dia de hoje cai em<select data-caj="ini">${c.semana.map((s, i) => `<option value="${i}" ${i === semana(c, c.hoje) ? 'selected' : ''}>${esc(s)}</option>`).join('')}</select></label>${c.luas.length ? `<label>Fase de ${esc(c.luas[0].n)} hoje<select data-caj="fase">${FASES.map((f, i) => `<option value="${i}" ${f === faseHoje(c.luas[0], abs(c, c.hoje)) ? 'selected' : ''}>${f[1]}</option>`).join('')}</select></label>` : ''}</div>
      <p>Data de hoje</p>${dataCampos(c, c.hoje, 'cah')}<div class="cl-row"><button type="button" class="btn primary sm" data-ca="salvar">Guardar os ajustes</button><button type="button" class="btn ghost sm" data-ca="ajustes">Cancelar</button><button type="button" class="btn ghost sm" data-ca="apagar">Apagar o calendário</button></div></div>`;
    }
    function secao() {
        const c = cal();
        if (!c)
            return `<section class="block pf-sec"><header><h2>Calendário do mundo</h2></header><p class="hint">A data de hoje na campanha, as luas e a linha do tempo. Escolha por onde começar; tudo pode ser mudado depois.</p><div class="cl-row"><button type="button" class="btn primary" data-ca="criar" data-v="comum">Calendário comum</button><button type="button" class="btn" data-ca="criar" data-v="simples">Doze meses de 30 dias</button></div></section>`;
        if (!olhando || olhando.m >= c.meses.length)
            olhando = { a: c.hoje.a, m: c.hoje.m };
        return `<section class="block pf-sec ca-camp"><header><h2>Calendário do mundo</h2></header><div class="ca-topo"><div><small>Hoje · ${EN.situacao(c)}</small><b>${esc(escrita(c, c.hoje, true))}</b><small>${luas(c)}</small></div>
        <div class="cl-row"><label class="ca-n">Passar <input type="number" id="caDias" value="${esc(dias)}" min="-9999" max="9999" aria-label="Quantos dias passar"> dias</label><button type="button" class="btn primary" data-ca="passar">⏳ Passar</button></div></div>${lembrete}
      <div class="cl-row">${abas(vista)}<button type="button" class="btn sm" data-ca="novo">＋ Acontecimento</button><button type="button" class="btn sm" data-ca="mostrar">👁 ${EN.revelada(c) ? 'Mostrado' : 'Mostrar aos jogadores'}</button><button type="button" class="btn ghost sm" data-ca="ajustes">⚙ Ajustes</button></div>
      ${ajustes ? ajustesHtml(c) : ''}${evHtml(c)}${vista === 'mes' ? mesHtml(c, olhando, true) : linhaHtml(c, true)}</section>`;
    }
    const painel = () => document.querySelector('#sessionView .ctl-panel[data-panel="calendario"]');
    const pintar = () => { const p = painel(); if (p)
        p.innerHTML = secao(); };
    function campoSessao() {
        const c = cal(), root = $('sessionView'), on = root.querySelector('.ctl-hist button.on'), sub = root.querySelector('.ctl-sub'), s = on && (masterProfile().sessoes || []).find(x => x.id === on.dataset.id), k = sessionState.master.csub || 'resumo';
        if (!c || !s || !sub)
            return;
        if (s.status === 'andamento' && !s.mundo) {
            s.mundo = { ...c.hoje };
            saveSession();
        }
        if (k === 'resumo')
            sub.insertAdjacentHTML('beforeend', `<h4>Data no mundo</h4>${s.mundo ? `<div class="mu-form">${dataCampos(c, certa(c, s.mundo), 'cas')}</div>` : ''}<div class="cl-row">${s.mundo ? '' : `<button type="button" class="btn sm" data-ca="sesdata">⏳ Marcar ${esc(escrita(c, c.hoje))}</button>`}</div>`);
        if (k === 'registro')
            sub.querySelectorAll('.ctl-reg li').forEach((li, i) => { const r = s.registro[i]; if (r && !r.auto)
                li.insertAdjacentHTML('beforeend', `<button type="button" class="btn ghost sm" data-ca="dereg" data-id="${esc(r.id)}">⏳ Pôr na linha do tempo</button>`); });
    }
    const _rs = renderSession;
    // @ts-expect-error A função original é trocada de propósito por uma versão ampliada.
    renderSession = function () { _rs(); if (papel === 'jogador')
        return; pintar(); campoSessao(); };
    function novo(x, titulo = '', ses = '') { const c = cal(), e = { id: uid(), a: x.a, m: x.m, d: x.d, titulo, texto: '', nota: '', ent: '', ses, ver: false, anual: false }; c.eventos.push(e); return e; }
    function passar(n) {
        const c = cal();
        if (!c || !n)
            return;
        const de = abs(c, c.hoje);
        c.hoje = deAbs(c, de + n);
        olhando = { a: c.hoje.a, m: c.hoje.m };
        const E = n > 0 && n <= 4000 ? c.eventos.filter(e => { for (let i = 1; i <= n; i++)
            if (noDia(e, deAbs(c, de + i)))
                return true; return false; }) : [];
        const F = n > 0 ? sessionState.master.chars.map(p => { try {
            const o = sheetView(p.sheet).out, pv = p.track.pv ?? o.pv;
            return pv < o.pv ? `<li><b>${esc(sheetName(p.sheet))}</b>: PV ${pv} de ${o.pv}, HT ${o.final.HT}</li>` : '';
        }
        catch (e) {
            return '';
        } }).filter(Boolean) : [];
        lembrete = E.length || F.length ? `<div class="mcard ca-lemb"><button type="button" class="x te-x" data-ca="lido" aria-label="Fechar o aviso">×</button>${E.length ? `<p><b>${n === 1 ? 'Neste dia' : 'Nesses dias'}:</b> ${E.map(e => esc(e.titulo || 'Sem título')).join(', ')}.</p>` : ''}${F.length ? `<p><b>Cura natural:</b> ${n === 1 ? 'um teste de HT' : `${n} testes de HT, um por dia`} de repouso com boa alimentação. Cada sucesso devolve 1 PV.</p><ul>${F.join('')}</ul>` : ''}</div>` : '';
        gravar();
        toast(`Hoje é ${escrita(c, c.hoje)}.`);
    }
    function salvarAjustes() {
        const c = cal(), v = k => { const el = painel().querySelector(`[data-caj="${k}"]`); return el ? el.value : ''; }, linhas = k => v(k).split('\n').map(x => x.trim()).filter(Boolean);
        const meses = linhas('meses').map(l => { const m = /^(.*?)[\s:,-]*(\d+)$/.exec(l); return m && m[1].trim() && +m[2] >= 1 && +m[2] <= 400 ? { n: m[1].trim().slice(0, 40), d: +m[2] } : null; });
        if (!meses.length || meses.some(m => !m)) {
            toast('Escreva cada mês com o número de dias, como “Janeiro 31”.');
            return false;
        }
        const lu = linhas('luas').map(l => { const m = /^(.*?)[\s:]*(\d+(?:[.,]\d+)?)$/.exec(l); return m && m[1].trim() ? { n: m[1].trim().slice(0, 30), c: Math.max(2, +m[2].replace(',', '.')), f: 0 } : null; });
        if (lu.some(l => !l)) {
            toast('Escreva cada lua com o ciclo em dias, como “Lua 29,5”.');
            return false;
        }
        c.nome = v('nome').trim() || 'Calendário';
        c.era = v('era').trim();
        const antigas = c.luas;
        c.meses = meses;
        c.semana = linhas('semana').slice(0, 14).map(s => s.slice(0, 20));
        const h = {};
        painel().querySelectorAll('[data-cah]').forEach(el => { h[el.dataset.cah] = el.value; });
        c.hoje = certa(c, h);
        c.eventos.forEach(e => Object.assign(e, certa(c, e)));
        (masterProfile().sessoes || []).forEach(s => { if (s.mundo)
            s.mundo = certa(c, s.mundo); });
        const n = abs(c, c.hoje);
        if (c.semana.length)
            c.ini = resto((+v('ini') || 0) - n, c.semana.length);
        c.luas = lu.map((l, i) => { const a = antigas.find(x => x.n === l.n); return { ...l, f: i === 0 && v('fase') !== '' ? n - (+v('fase')) * l.c / 4 : a ? a.f : 0 }; });
        olhando = { a: c.hoje.a, m: c.hoje.m };
        return true;
    }
    /* ---------- Jogador ---------- */
    const J = EN.janela('calDialog', 'Calendário');
    function verJogador() {
        if (!J2)
            return;
        const { c, olhando: o, vista: v } = J2;
        J.abrir(`${EN.cab('Calendário', 'data-ca="fechar"')}<div class="cl-body"><div class="ca-topo"><div><small>Hoje</small><b>${esc(escrita(c, c.hoje, true))}</b><small>${luas(c)}</small></div></div>${abas(v)}<div class="ca-det" hidden></div>${v === 'mes' ? mesHtml(c, o, false) : linhaHtml(c, false)}</div>`);
    }
    EN.tipo('cal', { n: 'Calendário', i: '⏳', vendo: () => J.aberta() && J2 ? J2.linha : null, fechar: () => J.fechar(), ver: (x, l) => { if (!Array.isArray(x.meses) || !x.meses.length)
            return; const c = Object.assign({ nome: x.nome, semana: [], luas: [], eventos: [], era: '', ini: 0 }, x); J2 = { c, olhando: J2 && J.aberta() ? J2.olhando : { a: c.hoje.a, m: c.hoje.m }, vista: J2 && J.aberta() ? J2.vista : 'mes', linha: l.id }; verJogador(); } });
    function detalhe(E) { const d = J.d.querySelector('.ca-det'); if (!d || !J2)
        return; d.hidden = !E.length; d.innerHTML = E.map(e => `<div class="mcard"><small>${esc(escrita(J2.c, e))}</small><h3>${esc(e.titulo || 'Sem título')}</h3>${e.texto ? `<p class="bi-texto">${esc(e.texto)}</p>` : ''}${e.ent && BI() && BI().conhece(e.ent) ? `<button type="button" class="btn sm" data-bi="ir" data-id="${esc(e.ent)}">📖 Abrir na Biblioteca</button>` : ''}</div>`).join(''); if (E.length)
        d.scrollIntoView({ block: 'nearest' }); }
    const cartaoMesa = () => { const c = papel === 'mestre' ? cal() : null; return c ? `<div class="mcard mc-painel mc-cal"><h3>Calendário</h3><p class="ca-mesa"><b>${esc(escrita(c, c.hoje, true))}</b><small>${luas(c)}</small></p><div class="cl-row"><button type="button" class="btn sm" data-ca="mais" data-v="1">⏳ Passar um dia</button><button type="button" class="btn ghost sm" data-ca="guia">Abrir</button></div></div>` : ''; };
    document.addEventListener('click', ev => {
        const b = ev.target.closest('[data-ca]');
        if (!b) {
            if (ev.target.closest('[data-cases]') && papel !== 'jogador') {
                sessionState.master.ctab = 'sessoes';
                saveSession();
                renderSession();
            }
            return;
        }
        const a = b.dataset.ca, v = b.dataset.v, jog = !!J2 && J.aberta(), c = jog ? J2.c : cal(), o = jog ? J2.olhando : olhando;
        if (a === 'fechar') {
            J.fechar();
            return;
        }
        if (['mes', 'irhoje', 'vista'].includes(a) && c) {
            if (a === 'mes') {
                const m = o.m + +v;
                o.a += Math.floor(m / c.meses.length);
                o.m = resto(m, c.meses.length);
            }
            else if (a === 'irhoje') {
                o.a = c.hoje.a;
                o.m = c.hoje.m;
            }
            else if (jog)
                J2.vista = v;
            else
                vista = v;
            if (jog)
                verJogador();
            else
                pintar();
            return;
        }
        if (jog) {
            if (a === 'dia')
                detalhe(c.eventos.filter(e => noDia(e, { ...o, d: +b.dataset.d })));
            else if (a === 'ev')
                detalhe(c.eventos.filter(e => e.id === b.dataset.id));
            return;
        }
        if (papel === 'jogador')
            return;
        if (a === 'criar') {
            masterProfile().calendario = MODELOS[v]();
            olhando = null;
            ajustes = false;
            gravar();
            pintar();
            return;
        }
        if (!c)
            return;
        if (a === 'dia') {
            const x = { ...o, d: +b.dataset.d }, E = c.eventos.filter(e => noDia(e, x)), i = E.findIndex(e => e.id === sel);
            if (E.length)
                sel = E[(i + 1) % E.length].id;
            else {
                sel = novo(x).id;
                gravar();
            }
            pintar();
            foco();
        }
        else if (a === 'novo') {
            sel = novo(c.hoje).id;
            gravar();
            pintar();
            foco();
        }
        else if (a === 'ev') {
            sel = b.dataset.id || null;
            pintar();
            if (sel)
                foco();
        }
        else if (a === 'evdel') {
            if (!armed(b, 'Confirmar'))
                return;
            c.eventos = c.eventos.filter(e => e.id !== sel);
            sel = null;
            gravar();
            pintar();
        }
        else if (a === 'passar') {
            dias = $('caDias').value;
            const n = Math.round(+dias) || 0;
            if (!n || Math.abs(n) > 9999) {
                toast('Escreva quantos dias passar.');
                return;
            }
            passar(n);
            pintar();
        }
        else if (a === 'mais') {
            passar(1);
            renderMesa();
            if (lembrete && /Cura natural/.test(lembrete))
                toast(`Hoje é ${escrita(c, c.hoje)}. Há feridos: veja a cura natural no Calendário.`);
        }
        else if (a === 'guia') {
            sessionState.master.ctab = 'calendario';
            saveSession();
            setView('sessao');
        }
        else if (a === 'lido') {
            lembrete = '';
            pintar();
        }
        else if (a === 'ajustes') {
            ajustes = !ajustes;
            pintar();
        }
        else if (a === 'salvar') {
            if (salvarAjustes()) {
                ajustes = false;
                gravar();
                pintar();
                toast('Calendário guardado.');
            }
        }
        else if (a === 'apagar') {
            if (!armed(b, 'Apagar tudo, sem volta?'))
                return;
            EN.recolher({ dono: c }).then(ok => { if (!ok)
                return; masterProfile().calendario = null; ajustes = false; sel = null; saveSession(); renderSession(); });
        }
        else if (a === 'mostrar')
            EN.mostrar(alvo(c), pintar);
        else if (a === 'sesdata' || a === 'dereg') {
            const on = document.querySelector('.ctl-hist button.on'), s = on && (masterProfile().sessoes || []).find(x => x.id === on.dataset.id);
            if (!s)
                return;
            if (a === 'sesdata') {
                s.mundo = { ...c.hoje };
                saveSession();
                renderSession();
                return;
            }
            const r = s.registro.find(x => x.id === b.dataset.id);
            if (r) {
                const e = novo(certa(c, s.mundo || c.hoje), r.text.slice(0, 120), s.id);
                if (r.text.length > 120)
                    e.texto = r.text;
                gravar();
                toast('Está na linha do tempo. Só você vê, até marcar.');
                b.remove();
            }
        }
    });
    function foco() { const i = document.querySelector('.ca-ed [data-cae="titulo"]'); if (i) {
        i.focus({ preventScroll: true });
        i.closest('.ca-ed').scrollIntoView({ block: 'nearest' });
    } }
    function campo(ev) {
        const el = ev.target, d = el.dataset || {}, c = cal();
        if (el.id === 'caDias') {
            dias = el.value;
            return;
        }
        if (!c || papel === 'jogador')
            return;
        if (d.cae) {
            const e = c.eventos.find(x => x.id === sel);
            if (!e)
                return;
            const data = ['a', 'm', 'd'].includes(d.cae);
            if (data && ev.type === 'input')
                return;
            const v = el.type === 'checkbox' ? el.checked : el.value;
            if (data)
                Object.assign(e, certa(c, { ...e, [d.cae]: v }));
            else {
                if (e[d.cae] === v)
                    return;
                e[d.cae] = v;
            }
            gravar();
            if (ev.type === 'change')
                setTimeout(() => { if (sel === e.id)
                    redesenharBaixo(); }, 0);
        }
        else if (d.cas && ev.type === 'change') {
            const on = document.querySelector('.ctl-hist button.on'), s = on && (masterProfile().sessoes || []).find(x => x.id === on.dataset.id);
            if (s && s.mundo) {
                s.mundo = certa(c, { ...s.mundo, [d.cas]: el.value });
                saveSession();
            }
        }
    }
    /* troca só o mês ou a linha do tempo, para não tirar o cursor de quem está escrevendo */
    function redesenharBaixo() { const c = cal(), p = painel(), alvoEl = p && p.querySelector(vista === 'mes' ? '.ca-grade' : '.ca-linha'); if (!c || !alvoEl)
        return; const t = document.createElement('div'); t.innerHTML = vista === 'mes' ? mesHtml(c, olhando, true) : linhaHtml(c, true); const n = t.querySelector(vista === 'mes' ? '.ca-grade' : '.ca-linha'); if (n)
        alvoEl.replaceWith(n); }
    document.addEventListener('input', campo);
    document.addEventListener('change', campo);
    J.d.addEventListener('close', () => { if (!J.aberta())
        J2 = null; });
    addEventListener('mundo-voltou', () => { const c = cal(); if (c)
        EN.atualizar(alvo(c)); });
    return { cartaoMesa, paraLivro: (secreto) => { const c = cal(); return c ? c.eventos.filter(e => secreto || e.ver).sort((x, y) => abs(c, x) - abs(c, y)).map(e => ({ data: escrita(c, e), titulo: e.titulo, texto: e.texto, nota: secreto ? e.nota : '' })) : []; }, dataDe: (x) => { const c = cal(); return c && x ? escrita(c, certa(c, x)) : ''; } };
})();
