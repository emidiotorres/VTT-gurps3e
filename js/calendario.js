"use strict";
/* Calendário do mundo e linha do tempo. Fica em masterProfile().calendario; o jogador só recebe a data de hoje e os acontecimentos com "ver" ligado.
   Datas são { a: ano, m: mês (0 em diante), d: dia }. "abs" transforma em número de dias, para somar, achar o dia da semana e as fases da lua.
   O ano guardado é sempre uma conta corrida; as eras só mudam o jeito de escrever. Mês com "fora" são dias fora dos meses: contam no ano e na lua, não na semana.
   bis, estacoes, eras, antes e festas são opcionais: um calendário antigo, sem eles, continua valendo. */
const Calendario = (function () {
    const EN = Entregas;
    if (!EN)
        return null;
    const L = (t) => t.split(' '), cal = () => masterProfile().calendario || null, BI = () => (typeof Biblioteca !== 'undefined' && Biblioteca) || null;
    const MODELOS = {
        comum: () => ({ nome: 'Calendário comum', era: '', meses: L('Janeiro Fevereiro Março Abril Maio Junho Julho Agosto Setembro Outubro Novembro Dezembro').map((n, i) => ({ n, d: [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][i] })), semana: L('Domingo Segunda Terça Quarta Quinta Sexta Sábado'), ini: 0, luas: [{ n: 'Lua', c: 29.5, f: 0 }], hoje: { a: 1, m: 0, d: 1 }, eventos: [], rev: null }),
        simples: () => ({ nome: 'Doze luas', era: '', meses: L('Neve Degelo Semente Flor Chuva Sol Feno Colheita Vinho Folhas Névoa Fogo').map(n => ({ n: 'Lua de ' + n, d: 30 })), semana: ['Primeiro', 'Segundo', 'Terceiro', 'Quarto', 'Quinto', 'Descanso'], ini: 0, luas: [{ n: 'Lua', c: 30, f: 0 }], hoje: { a: 1, m: 0, d: 1 }, eventos: [], rev: null })
    };
    const resto = (a, b) => ((a % b) + b) % b, soma = (M) => M.reduce((s, m) => s + m.d, 0);
    const estacoes = (c) => c.estacoes || [], eras = (c) => c.eras || [], festas = (c) => c.festas || [];
    const bis = (c) => c.bis && c.bis.n >= 2 && c.meses[c.bis.m] ? c.bis : null, bissexto = (c, a) => { const b = bis(c); return !!b && resto(a, b.n) === 0; };
    const diasMes = (c, a, m) => c.meses[m].d + (bissexto(c, a) && c.bis.m === m ? 1 : 0);
    const extras = (c, a) => { const b = bis(c); return b ? Math.ceil(a / b.n) : 0; }; // dias a mais entre o ano 0 e o começo do ano a
    const antes = (c, a, m) => { let n = 0; for (let i = 0; i < m; i++)
        n += diasMes(c, a, i); return n; };
    const abs = (c, x) => x.a * soma(c.meses) + extras(c, x.a) + antes(c, x.a, x.m) + x.d - 1;
    function deAbs(c, n) {
        const t = soma(c.meses), b = bis(c), ini = (a) => a * t + extras(c, a);
        let a = Math.floor(n / (t + (b ? 1 / b.n : 0))), m = 0;
        while (ini(a) > n)
            a--;
        while (ini(a + 1) <= n)
            a++;
        let r = n - ini(a);
        while (r >= diasMes(c, a, m))
            r -= diasMes(c, a, m++);
        return { a, m, d: r + 1 };
    }
    const certa = (c, x) => { const a = Math.round(+x.a) || 0, m = Math.max(0, Math.min(c.meses.length - 1, Math.round(+x.m) || 0)); return { a, m, d: Math.max(1, Math.min(diasMes(c, a, m), Math.round(+x.d) || 1)) }; };
    /* dias que contam na semana até x. Num dia fora dos meses, é a conta do próximo dia comum */
    const absSemana = (c, x) => { const b = bis(c); let n = x.a * soma(c.meses.filter(m => !m.fora)) + (b && !c.meses[b.m].fora ? extras(c, x.a) : 0); for (let i = 0; i < x.m; i++)
        if (!c.meses[i].fora)
            n += diasMes(c, x.a, i); return n + (c.meses[x.m].fora ? 0 : x.d - 1); };
    const semana = (c, x) => c.semana.length ? resto(absSemana(c, x) + c.ini, c.semana.length) : 0;
    /* ---------- Eras: do ano corrido para o ano escrito, e de volta ---------- */
    const eraDe = (c, a) => { let i = -1; eras(c).forEach((e, k) => { if (e.a <= a)
        i = k; }); return i; };
    const numAno = (c, a) => { const E = eras(c); if (!E.length)
        return a; const i = eraDe(c, a); return i < 0 ? (c.antes ? E[0].a - a : a) : E[i].rec ? a - E[i].a + 1 : a; };
    const siglaEra = (c, i) => i < 0 ? c.antes || '' : eras(c)[i].ab || eras(c)[i].n;
    const anoCorrido = (c, n, i) => { const e = eras(c)[i]; return !eras(c).length ? n : !e ? (c.antes ? eras(c)[0].a - n : n) : e.rec ? e.a + n - 1 : n; };
    const anoEscrito = (c, a) => { const s = eras(c).length ? siglaEra(c, eraDe(c, a)) : c.era; return numAno(c, a) + (s ? ' ' + s : ''); };
    const diaMes = (c, x) => c.meses[x.m].fora && c.meses[x.m].d === 1 ? c.meses[x.m].n : `${x.d} de ${c.meses[x.m].n}`;
    const escrita = (c, x, dia = false) => `${dia && c.semana.length && !c.meses[x.m].fora ? c.semana[semana(c, x)] + ', ' : ''}${diaMes(c, x)} de ${anoEscrito(c, x.a)}`;
    const FASES = [['🌑', 'nova'], ['🌓', 'crescente'], ['🌕', 'cheia'], ['🌗', 'minguante']];
    const quarto = (l, n) => Math.floor(resto(n - l.f, l.c) / l.c * 4);
    const faseHoje = (l, n) => FASES[Math.floor(resto(resto(n - l.f, l.c) / l.c * 4 + .5, 4))];
    const igual = (a, b) => a.a === b.a && a.m === b.m && a.d === b.d, noDia = (e, x) => e.m === x.m && e.d === x.d && (e.a === x.a || (e.anual && x.a > e.a));
    /* ---------- Estações e festas ---------- */
    const ordem = (x) => x.m * 1000 + x.d;
    const estacaoDe = (c, x) => { const S = estacoes(c).slice().sort((a, b) => ordem(a) - ordem(b)); return S.filter(s => ordem(s) <= ordem(x)).pop() || S[S.length - 1] || null; };
    function diaDaFesta(c, f, a, m) {
        const D = diasMes(c, a, m);
        if (f.m !== m && f.m !== -1)
            return 0;
        if (f.t === 'fixa')
            return f.d <= D ? f.d : 0;
        if (f.t === 'semana') {
            const t = c.semana.length;
            if (!t || c.meses[m].fora || f.s >= t)
                return 0;
            const p = 1 + resto(f.s - semana(c, { a, m, d: 1 }), t);
            if (p > D)
                return 0;
            if (f.k === -1)
                return p + Math.floor((D - p) / t) * t;
            const d = p + (f.k - 1) * t;
            return d <= D ? d : 0;
        }
        const l = c.luas[f.l];
        if (!l)
            return 0;
        const n = abs(c, { a, m, d: 1 });
        for (let i = 0; i < D; i++)
            if (quarto(l, n + i) === f.f && quarto(l, n + i - 1) !== f.f)
                return i + 1;
        return 0;
    }
    const festasDoMes = (c, a, m) => festas(c).map(f => ({ f, d: diaDaFesta(c, f, a, m) })).filter(x => x.d);
    const quando = (c, f) => { const onde = f.m === -1 ? 'cada mês' : (c.meses[f.m] || c.meses[0]).n; return f.t === 'fixa' ? (f.m === -1 ? `dia ${f.d} de cada mês` : diaMes(c, { a: 0, m: f.m, d: f.d })) : f.t === 'semana' ? `${f.k === -1 ? 'último' : f.k + 'º'} dia de ${c.semana[f.s] || '?'} em ${onde}` : `${(c.luas[f.l] || { n: 'lua' }).n} ${FASES[f.f][1]} em ${onde}`; };
    /* a primeira era vai sempre, porque a data depende dela; as que ainda não começaram ficam com o Mestre */
    const publica = (c) => ({ bis: bis(c), estacoes: estacoes(c), antes: c.antes || '', eras: eras(c).filter((e, i) => !i || e.a <= c.hoje.a), festas: festas(c).filter(f => f.ver).map(f => ({ id: f.id, n: f.n, t: f.t, m: f.m, d: f.d, k: f.k, s: f.s, l: f.l, f: f.f, texto: f.texto })), era: c.era, meses: c.meses, semana: c.semana, ini: c.ini, luas: c.luas, hoje: c.hoje, eventos: c.eventos.filter(e => e.ver).map(e => ({ id: e.id, a: e.a, m: e.m, d: e.d, titulo: e.titulo, texto: e.texto, ent: e.ent, anual: e.anual })) });
    const alvo = (c) => ({ pre: 'cal', id: 'principal', nome: c.nome || 'Calendário', dono: c, conteudo: () => publica(c), aviso: 'Eles veem a data de hoje, as estações, as eras que já começaram e só os acontecimentos e as festas marcados com “Os jogadores veem”. Quando você passa os dias, a data deles acompanha.' });
    const gravar = () => { saveSession(); const c = cal(); if (c)
        EN.atualizar(alvo(c)); };
    let vista = 'mes', olhando = null, sel = null, dias = '1', lembrete = '';
    let rasc = null, guiaAj = 'ano', diaFesta = null;
    let J2 = null; // o que o jogador está vendo
    const sessoes = () => (masterProfile().sessoes || []).filter(s => s.mundo);
    /* ---------- Desenho comum ---------- */
    function mesHtml(c, o, mestre) {
        const M = c.meses[o.m], D = diasMes(c, o.a, o.m), p = M.fora || !c.semana.length ? 0 : semana(c, { a: o.a, m: o.m, d: 1 }), col = M.fora ? Math.min(7, Math.max(3, D)) : c.semana.length || 7, Fs = festasDoMes(c, o.a, o.m), S1 = estacaoDe(c, { ...o, d: 1 });
        let h = '';
        for (let i = 0; i < p; i++)
            h += '<span class="ca-vazio"></span>';
        for (let d = 1; d <= D; d++) {
            const x = { a: o.a, m: o.m, d }, n = abs(c, x), E = c.eventos.filter(e => noDia(e, x)), S = mestre ? sessoes().filter(s => igual(certa(c, s.mundo), x)) : [], F = c.luas.map(l => { const q = quarto(l, n); return q !== quarto(l, n - 1) ? `<i title="${esc(l.n)}: ${FASES[q][1]}">${FASES[q][0]}</i>` : ''; }).join('');
            const fs = Fs.filter(f => f.d === d).map(f => f.f), es = estacoes(c).filter(s => s.m === o.m && s.d === d);
            const itens = es.map(s => `<em class="est">${esc(s.n)}</em>`).concat(S.map(s => `<em>Sessão ${s.n}</em>`), fs.map(f => `<em class="festa${mestre && !f.ver ? ' off' : ''}">${esc(f.n)}</em>`)).concat(E.map(e => `<em class="${mestre && !e.ver ? 'off' : ''}">${esc(e.titulo || 'Sem título')}</em>`));
            h += `<button type="button" class="ca-dia${igual(x, c.hoje) ? ' hoje' : ''}" data-ca="dia" data-d="${d}" aria-label="${esc(escrita(c, x))}${E.length ? ', ' + E.length + ' acontecimento' + (E.length > 1 ? 's' : '') : ''}${fs.length ? ', ' + esc(fs.map(f => f.n).join(', ')) : ''}"><b>${d}</b>${F}<span>${itens.slice(0, 3).join('')}${itens.length > 3 ? `<em>+${itens.length - 3}</em>` : ''}</span></button>`;
        }
        return `<div class="ca-nav"><button type="button" class="btn ghost sm" data-ca="mes" data-v="-1" aria-label="Mês anterior">‹</button><h3>${esc(M.n)} de ${esc(anoEscrito(c, o.a))}</h3><button type="button" class="btn ghost sm" data-ca="mes" data-v="1" aria-label="Próximo mês">›</button><button type="button" class="btn ghost sm" data-ca="irhoje">Hoje</button></div>${S1 || M.fora ? `<p class="hint ca-est">${[M.fora ? 'Dias fora dos meses: não contam na semana' : '', S1 ? `${S1.i || ''} ${esc(S1.n)}` : ''].filter(Boolean).join(' · ')}</p>` : ''}
      <div class="ca-grade" style="--col:${col}">${(M.fora ? [] : c.semana).map(s => `<small title="${esc(s)}">${esc(s.slice(0, 3))}</small>`).join('')}${h}</div>`;
    }
    function linhaHtml(c, mestre) {
        const T = c.eventos.map(e => ({ n: abs(c, e), e, s: null })).concat(mestre ? sessoes().map(s => ({ n: abs(c, certa(c, s.mundo)), e: null, s })) : []).sort((a, b) => a.n - b.n), h = abs(c, c.hoje);
        if (!T.length)
            return `<p class="hint">Nenhum acontecimento ${mestre ? 'marcado' : 'revelado'} ainda.</p>`;
        let ult = null, era = null, posto = false;
        const hoje = () => { posto = true; return `<li class="ca-agora"><b>Hoje: ${esc(escrita(c, c.hoje))}</b></li>`; };
        return `<ol class="ca-linha">${T.map(({ n, e, s }) => {
            let out = '';
            if (!posto && n > h)
                out += hoje();
            const x = e || certa(c, s.mundo);
            if (x.a !== ult) {
                ult = x.a;
                const i = eraDe(c, x.a);
                if (eras(c).length && i !== era) {
                    era = i;
                    if (i >= 0)
                        out += `<li class="ca-ano ca-era">${esc(eras(c)[i].n)}</li>`;
                }
                out += `<li class="ca-ano">Ano ${esc(anoEscrito(c, x.a))}</li>`;
            }
            return out + (e ? `<li><time>${esc(diaMes(c, e))}</time><button type="button" class="ca-ev" data-ca="ev" data-id="${esc(e.id)}"><b>${esc(e.titulo || 'Sem título')}</b>${mestre ? `<small>${e.ver ? 'os jogadores veem' : 'só você vê'}${e.anual ? ' · todo ano' : ''}</small>` : ''}${e.texto ? `<span>${esc(e.texto.slice(0, 220))}${e.texto.length > 220 ? '…' : ''}</span>` : ''}</button></li>`
                : `<li><time>${esc(diaMes(c, x))}</time><button type="button" class="ca-ev" data-ctl="sel" data-id="${esc(s.id)}" data-cases><b>Sessão ${s.n}${s.titulo ? ' · ' + esc(s.titulo) : ''}</b>${s.resumo ? `<span>${esc(s.resumo.slice(0, 220))}${s.resumo.length > 220 ? '…' : ''}</span>` : ''}</button></li>`);
        }).join('')}${posto ? '' : hoje()}</ol>`;
    }
    /* ---------- O ano inteiro: uma roda com meses, estações, festas e o dia de hoje ---------- */
    function anoHtml(c, a, mestre) {
        const T = antes(c, a, c.meses.length), ang = (n) => n / T * 2 * Math.PI - Math.PI / 2, pt = (r, g) => `${(300 + r * Math.cos(g)).toFixed(1)} ${(230 + r * Math.sin(g)).toFixed(1)}`, dia = (m, d) => antes(c, a, m) + d - 1;
        const arco = (r1, r2, n1, n2) => { const g1 = ang(n1), g2 = ang(Math.min(n2, n1 + T - .01)), g = g2 - g1 > Math.PI ? 1 : 0; return `M${pt(r2, g1)}A${r2} ${r2} 0 ${g} 1 ${pt(r2, g2)}L${pt(r1, g2)}A${r1} ${r1} 0 ${g} 0 ${pt(r1, g1)}Z`; };
        const S = estacoes(c).slice().sort((x, y) => ordem(x) - ordem(y)), F = c.meses.flatMap((_, m) => festasDoMes(c, a, m).map(x => ({ ...x, m }))).sort((x, y) => x.m - y.m || x.d - y.d), curto = (t, n) => t.length > n ? t.slice(0, n - 1) + '…' : t, muitos = c.meses.length > 16;
        const meses = c.meses.map((M, m) => { const i = dia(m, 1), f = i + diasMes(c, a, m), g = ang((i + f) / 2), x = Math.cos(g); return `<g class="ca-rm${M.fora ? ' fora' : ''}${c.hoje.a === a && c.hoje.m === m ? ' hoje' : ''}" data-ca="irmes" data-v="${m}"><title>${esc(M.n)}: ${diasMes(c, a, m)} ${diasMes(c, a, m) === 1 ? 'dia' : 'dias'}</title><path d="${arco(150, 186, i, f)}"/><text x="${pt(198, g).split(' ')[0]}" y="${pt(198, g).split(' ')[1]}" text-anchor="${Math.abs(x) < .15 ? 'middle' : x > 0 ? 'start' : 'end'}" dominant-baseline="middle">${esc(curto(M.n, muitos ? 9 : 16))}</text></g>`; }).join('');
        const est = S.map((s, k) => { const i = dia(s.m, Math.min(s.d, diasMes(c, a, s.m))), p = S[(k + 1) % S.length]; let f = dia(p.m, p.d); if (f <= i)
            f += T; const [x, y] = pt(110, ang((i + f) / 2)).split(' '); return `<path class="ca-re e${k % 4}" d="${arco(76, 146, i, f)}"/><text class="ca-rt" x="${x}" y="${y}" text-anchor="middle" dominant-baseline="middle">${esc(curto(s.n, 12))}</text>`; }).join('');
        const dots = F.map(x => { const [cx, cy] = pt(168, ang(dia(x.m, x.d) + .5)).split(' '); return `<circle class="${mestre && !x.f.ver ? 'off' : ''}" cx="${cx}" cy="${cy}" r="5"><title>${esc(x.f.n)}: ${esc(diaMes(c, { a, m: x.m, d: x.d }))}</title></circle>`; }).join(''), gh = ang(dia(c.hoje.m, c.hoje.d) + .5);
        const lin = (m, d, n, extra = '') => `<li><button type="button" class="ca-ev" data-ca="irmes" data-v="${m}"><b>${esc(n)}</b><small>${esc(diaMes(c, { a, m, d }))}${extra}</small></button></li>`;
        return `<div class="ca-nav"><button type="button" class="btn ghost sm" data-ca="mes" data-v="${-c.meses.length}" aria-label="Ano anterior">‹</button><h3>Ano ${esc(anoEscrito(c, a))}</h3><button type="button" class="btn ghost sm" data-ca="mes" data-v="${c.meses.length}" aria-label="Próximo ano">›</button><button type="button" class="btn ghost sm" data-ca="irhoje">Hoje</button></div>
      <div class="ca-anual"><svg class="ca-roda" viewBox="0 0 600 460" role="img" aria-label="O ano em roda, com os meses${S.length ? ', as estações' : ''} e o dia de hoje">${est}${meses}${dots}${c.hoje.a === a ? `<path class="ca-rh" d="M${pt(S.length ? 60 : 76, gh)}L${pt(190, gh)}"/>` : ''}<text class="ca-rc" x="300" y="222" text-anchor="middle">${esc(String(numAno(c, a)))}</text><text class="ca-rs" x="300" y="250" text-anchor="middle">${T} dias</text></svg>
      <div class="ca-lado">${eras(c).length && eraDe(c, a) >= 0 ? `<p class="hint">${esc(eras(c)[eraDe(c, a)].n)}${bissexto(c, a) ? ' · ano com dia a mais' : ''}</p>` : bissexto(c, a) ? `<p class="hint">Ano com um dia a mais em ${esc(c.meses[c.bis.m].n)}</p>` : ''}${S.length ? `<h4>Estações</h4><ul>${S.map(s => lin(s.m, s.d, s.n)).join('')}</ul>` : ''}${F.length ? `<h4>Festas</h4><ul>${F.map(x => lin(x.m, x.d, x.f.n, mestre ? x.f.ver ? ' · os jogadores veem' : ' · só você vê' : '')).join('')}</ul>` : ''}${!S.length && !F.length && mestre ? '<p class="hint">Acrescente estações e festas em Ajustes, e elas aparecem aqui.</p>' : ''}</div></div>`;
    }
    const corpo = (c, v, o, mestre) => v === 'mes' ? mesHtml(c, o, mestre) : v === 'ano' ? anoHtml(c, o.a, mestre) : linhaHtml(c, mestre);
    const abas = v => `<div class="seg" role="group" aria-label="Como ver">${[['mes', 'Mês'], ['ano', 'Ano'], ['linha', 'Linha do tempo']].map(([k, n]) => `<button type="button" data-ca="vista" data-v="${k}" aria-selected="${v === k}" aria-pressed="${v === k}">${n}</button>`).join('')}</div>`;
    const luas = (c) => { const s = estacaoDe(c, c.hoje); return (s ? [`${s.i || ''} ${esc(s.n)}`] : []).concat(c.luas.map(l => { const f = faseHoje(l, abs(c, c.hoje)); return `${f[0]} ${esc(l.n)} ${f[1]}`; })).join(' · '); };
    const opcoes = (L, v, ini = 0) => L.map((n, i) => `<option value="${i + ini}" ${i + ini === v ? 'selected' : ''}>${esc(n)}</option>`).join('');
    const dataCampos = (c, x, k) => `<div class="ca-data${eras(c).length ? ' com-era' : ''}"><label>Dia<input type="number" data-${k}="d" min="1" max="400" value="${x.d}" inputmode="numeric"></label><label>Mês<select data-${k}="m">${opcoes(c.meses.map(m => m.n), x.m)}</select></label><label>Ano<input type="number" data-${k}="a" value="${numAno(c, x.a)}"></label>${eras(c).length ? `<label>Era<select data-${k}="e">${opcoes([c.antes || 'Antes'].concat(eras(c).map(e => e.ab || e.n)), eraDe(c, x.a), -1)}</select></label>` : ''}</div>`;
    const lerData = (c, el, k) => { const q = n => { const i = el.closest('.ca-data').querySelector(`[data-${k}="${n}"]`); return i ? +i.value : -1; }; return certa(c, { a: anoCorrido(c, Math.round(q('a')) || 0, q('e')), m: q('m'), d: q('d') }); };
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
    function festaHtml(c) {
        const x = diaFesta;
        if (!x || x.m >= c.meses.length)
            return '';
        const F = festasDoMes(c, x.a, x.m).filter(f => f.d === x.d).map(f => f.f);
        if (!F.length)
            return '';
        return `<div class="mcard mu-form">${F.map(f => `<div><h3>${esc(f.n)} <small>${esc(quando(c, f))} · ${f.ver ? 'os jogadores veem' : 'só você vê'}</small></h3>${f.texto ? `<p class="bi-texto">${esc(f.texto)}</p>` : ''}<button type="button" class="btn ghost sm" data-ca="festaed" data-id="${esc(f.id)}">Mudar a festa</button></div>`).join('')}<div class="cl-row"><button type="button" class="btn sm" data-ca="novodia">＋ Acontecimento neste dia</button><button type="button" class="btn ghost sm" data-ca="festafim">Fechar</button></div></div>`;
    }
    function rascunho(c) {
        return Object.assign({ de: c }, JSON.parse(JSON.stringify({ nome: c.nome, era: c.era, antes: c.antes || '', meses: c.meses.map((m, o) => ({ ...m, o })), semana: c.semana.map(n => ({ n })), luas: c.luas.map((l, o) => ({ n: l.n, c: String(l.c).replace('.', ','), o, fase: '' })), bis: bis(c) || { m: -1, n: 4 }, estacoes: estacoes(c), eras: eras(c), festas: festas(c), hoje: c.hoje, cai: '' })));
    }
    /* o calendário que sai da cópia. Se o tamanho do ano ou da semana mudou, o dia da semana e a lua de hoje ficam como estavam */
    function pronto(r) {
        const v = r.de, c = { ...v, nome: r.nome.trim() || 'Calendário', era: r.era.trim(), antes: r.antes.trim(), meses: r.meses.map(m => ({ n: m.n.trim(), d: Math.round(+m.d) || 1, ...(m.fora ? { fora: true } : {}) })), semana: r.semana.map(s => s.n.trim()).filter(Boolean), bis: r.bis.m >= 0 && +r.bis.n >= 2 ? { m: r.bis.m, n: Math.round(+r.bis.n) } : null, estacoes: r.estacoes, eras: r.eras.filter(e => e.n.trim()).sort((a, b) => a.a - b.a), festas: r.festas };
        c.hoje = certa(c, r.hoje);
        const n = abs(c, c.hoje), forma = (x) => JSON.stringify([x.meses.map(m => [m.d, !!m.fora]), x.semana.length, bis(x)]), mudou = forma(c) !== forma(v), t = c.semana.length;
        c.ini = !t ? 0 : r.cai !== '' ? resto(+r.cai - absSemana(c, c.hoje), t) : mudou ? resto(semana(v, v.hoje) - absSemana(c, c.hoje), t) : v.ini;
        c.luas = r.luas.map(l => { const a = v.luas[l.o], cic = Math.max(2, +String(l.c).replace(',', '.') || 29.5); return { n: l.n.trim(), c: cic, f: l.fase !== '' ? n - (+l.fase) * cic / 4 : !a ? n : mudou || a.c !== cic ? n - resto(abs(v, v.hoje) - a.f, a.c) / a.c * cic : a.f }; });
        return c;
    }
    const GUIAS = [['ano', 'O ano'], ['semana', 'Semana e luas'], ['estacoes', 'Estações'], ['eras', 'Eras'], ['festas', 'Festas']];
    const ICO = ['🌱', '☀', '🍂', '❄', '🌧', '🔥'], ICON = ['Broto', 'Sol', 'Folha', 'Neve', 'Chuva', 'Fogo'];
    const previaAj = (r) => { try {
        const c = pronto(r);
        return `Hoje fica: <b>${esc(escrita(c, c.hoje, true))}</b>${luas(c) ? ' · ' + luas(c) : ''}. O ano tem ${soma(c.meses)} dias${c.bis ? `, e ${soma(c.meses) + 1} a cada ${c.bis.n} anos` : ''}.`;
    }
    catch (e) {
        return '';
    } };
    function ajustesHtml(r) {
        const c = pronto(r), M = r.meses.map(m => m.n || 'Sem nome'), inp = (k, v, extra = '') => `<input data-cx="${k}" value="${esc(String(v ?? ''))}" ${extra}>`, tira = (L, i, n) => `<button type="button" class="bi-mini" data-ca="cxmenos" data-v="${L}" data-i="${i}" aria-label="Tirar ${esc(n || 'esta linha')}">×</button>`, mais = (L, t) => `<button type="button" class="btn sm" data-ca="cxmais" data-v="${L}">＋ ${t}</button>`;
        const dia = (L, i, x, todo = false) => `<label>Mês<select data-cx="${L}.${i}.m" data-num>${todo ? `<option value="-1" ${x.m === -1 ? 'selected' : ''}>Todos os meses</option>` : ''}${opcoes(M, x.m)}</select></label>`;
        const G = {
            ano: () => `<div class="ho-dois"><label>Nome do calendário${inp('nome', r.nome, 'maxlength="60"')}</label>${r.eras.length ? '' : `<label>Sigla depois do ano${inp('era', r.era, 'maxlength="20" placeholder="Ex.: d.C."')}</label>`}</div>
        <h4>Meses, na ordem do ano</h4><div class="ca-ls">${r.meses.map((m, i) => `<div class="ca-l mes"><button type="button" class="bi-mini" data-ca="cxsobe" data-v="meses" data-i="${i}" ${i ? '' : 'disabled'} aria-label="Subir ${esc(m.n)}">↑</button>${inp(`meses.${i}.n`, m.n, 'maxlength="40" aria-label="Nome do mês"')}<label class="ca-n">${inp(`meses.${i}.d`, m.d, 'type="number" min="1" max="400" aria-label="Dias"')} dias</label><label class="ctl-ck" title="Dias entre os meses, que não contam na semana"><input type="checkbox" data-cx="meses.${i}.fora" ${m.fora ? 'checked' : ''}> <span>Fora dos meses</span></label>${tira('meses', i, m.n)}</div>`).join('')}</div>
        <div class="cl-row">${mais('meses', 'Mês')}<button type="button" class="btn ghost sm" data-ca="cxmais" data-v="fora">＋ Dias fora dos meses</button></div>
        <h4>O dia a mais</h4><div class="ho-dois"><label>Mês que ganha um dia<select data-cx="bis.m" data-num><option value="-1">Nenhum</option>${opcoes(M, r.bis.m)}</select></label><label>A cada quantos anos${inp('bis.n', r.bis.n, 'type="number" min="2" max="1000"')}</label></div>
        <h4>Data de hoje</h4>${dataCampos(c, c.hoje, 'cah')}`,
            semana: () => `<div class="ho-dois"><div><h4>Dias da semana</h4><div class="ca-ls">${r.semana.map((s, i) => `<div class="ca-l um">${inp(`semana.${i}.n`, s.n, 'maxlength="20" aria-label="Dia da semana"')}${tira('semana', i, s.n)}</div>`).join('')}</div>${r.semana.length < 14 ? mais('semana', 'Dia') : ''}${c.semana.length ? `<label>${c.meses[c.hoje.m].fora ? 'O próximo dia comum cai em' : 'O dia de hoje cai em'}<select data-cx="cai">${opcoes(c.semana, semana(c, c.hoje))}</select></label>` : ''}</div>
        <div><h4>Luas</h4><div class="ca-ls">${r.luas.map((l, i) => `<div class="ca-l lua">${inp(`luas.${i}.n`, l.n, 'maxlength="30" aria-label="Nome da lua"')}<label class="ca-n">${inp(`luas.${i}.c`, l.c, 'inputmode="decimal" aria-label="Ciclo em dias"')} dias</label><select data-cx="luas.${i}.fase" aria-label="Fase hoje">${opcoes(FASES.map(f => 'hoje ' + f[1]), FASES.indexOf(faseHoje(c.luas[i], abs(c, c.hoje))))}</select>${tira('luas', i, l.n)}</div>`).join('')}</div>${mais('luas', 'Lua')}</div></div>`,
            estacoes: () => `<p class="hint">Cada estação começa num dia e vai até a véspera da próxima.</p><div class="ca-ls">${r.estacoes.map((s, i) => `<div class="ca-l est"><label>Desenho<select data-cx="estacoes.${i}.i">${ICO.map((x, k) => `<option value="${x}" ${x === s.i ? 'selected' : ''}>${ICON[k]}</option>`).join('')}</select></label><label>Nome${inp(`estacoes.${i}.n`, s.n, 'maxlength="30"')}</label><label>Começa no dia${inp(`estacoes.${i}.d`, s.d, 'type="number" min="1" max="400"')}</label>${dia('estacoes', i, s)}${tira('estacoes', i, s.n)}</div>`).join('')}</div>
        <div class="cl-row">${r.estacoes.length ? '' : '<button type="button" class="btn primary sm" data-ca="cxquatro">Começar com as quatro</button>'}${mais('estacoes', 'Estação')}</div>`,
            eras: () => `<p class="hint">Uma era começa num ano da conta corrida, a que não recomeça nunca. Hoje é o ano ${c.hoje.a} dessa conta. As eras que ainda não começaram ficam só com você.</p><div class="ca-ls">${r.eras.map((e, i) => `<div class="ca-l era"><label>Nome${inp(`eras.${i}.n`, e.n, 'maxlength="40" placeholder="Ex.: Era do Reino"')}</label><label>Sigla${inp(`eras.${i}.ab`, e.ab, 'maxlength="12" placeholder="Ex.: d.R."')}</label><label>Começa no ano${inp(`eras.${i}.a`, e.a, 'type="number"')}</label><label class="ctl-ck"><input type="checkbox" data-cx="eras.${i}.rec" ${e.rec ? 'checked' : ''}> <span>Volta a contar do ano 1</span></label>${tira('eras', i, e.n)}</div>`).join('')}</div>
        ${mais('eras', 'Era')}${r.eras.length ? `<label class="mu-rot">Sigla para os anos antes da primeira era${inp('antes', r.antes, 'maxlength="12" placeholder="Ex.: a.R."')}</label>` : ''}`,
            festas: () => `<p class="hint">Festas voltam todo ano. As que mudam de dia são achadas sozinhas. Só vão aos jogadores as marcadas.</p><div class="ca-ls">${r.festas.map((f, i) => `<div class="ca-fe"><div class="ca-l fe"><label>Nome${inp(`festas.${i}.n`, f.n, 'maxlength="60" placeholder="Ex.: Festa da Colheita"')}</label><label>Quando<select data-cx="festas.${i}.t" data-muda><option value="fixa" ${f.t === 'fixa' ? 'selected' : ''}>Num dia fixo</option><option value="semana" ${f.t === 'semana' ? 'selected' : ''} ${c.semana.length ? '' : 'disabled'}>Num dia da semana</option><option value="lua" ${f.t === 'lua' ? 'selected' : ''} ${r.luas.length ? '' : 'disabled'}>Numa fase da lua</option></select></label>
        ${f.t === 'fixa' ? `<label>Dia${inp(`festas.${i}.d`, f.d, 'type="number" min="1" max="400"')}</label>` : f.t === 'semana' ? `<label>Qual<select data-cx="festas.${i}.k" data-num>${[1, 2, 3, 4, -1].map(k => `<option value="${k}" ${k === f.k ? 'selected' : ''}>${k === -1 ? 'Último' : k + 'º'}</option>`).join('')}</select></label><label>Dia da semana<select data-cx="festas.${i}.s" data-num>${opcoes(c.semana, f.s)}</select></label>` : `${r.luas.length > 1 ? `<label>Lua<select data-cx="festas.${i}.l" data-num>${opcoes(r.luas.map(l => l.n), f.l)}</select></label>` : ''}<label>Fase<select data-cx="festas.${i}.f" data-num>${opcoes(FASES.map(x => x[1]), f.f)}</select></label>`}${dia('festas', i, f, true)}${tira('festas', i, f.n)}</div>
        <div class="ca-l fe2">${inp(`festas.${i}.texto`, f.texto, 'maxlength="1000" placeholder="O que se faz nesse dia" aria-label="O que se faz"')}<label class="ctl-ck"><input type="checkbox" data-cx="festas.${i}.ver" ${f.ver ? 'checked' : ''}> <span>Os jogadores veem</span></label></div></div>`).join('')}</div>${mais('festas', 'Festa')}`
        };
        return `<div class="mcard mu-form ca-aj"><h3>Ajustes do calendário</h3><div class="seg" role="group" aria-label="O que ajustar">${GUIAS.map(([k, n]) => `<button type="button" data-ca="guiaaj" data-v="${k}" aria-pressed="${k === guiaAj}" aria-selected="${k === guiaAj}">${n}</button>`).join('')}</div>${G[guiaAj]()}
      <p class="ca-prev" aria-live="polite">${previaAj(r)}</p><div class="cl-row"><button type="button" class="btn primary sm" data-ca="salvar">Guardar os ajustes</button><button type="button" class="btn ghost sm" data-ca="ajustes">Cancelar</button><button type="button" class="btn ghost sm" data-ca="apagar">Apagar o calendário</button></div></div>`;
    }
    /* cada campo escreve na cópia na hora; a tela só é refeita quando outros campos dependem dele */
    function escrever(el, tipo) {
        const r = rasc;
        if (!r || r.de !== cal())
            return;
        const d = el.dataset;
        if (d.cah) {
            if (tipo === 'change') {
                r.hoje = lerData(pronto(r), el, 'cah');
                pintar();
            }
            return;
        }
        const k = d.cx.split('.'), fim = k.pop(), o = k.reduce((x, p) => x[p], r);
        if (!o)
            return;
        const v = el.type === 'checkbox' ? el.checked : el.type === 'number' || d.num !== undefined ? Math.round(+el.value) || 0 : el.value;
        if (o[fim] === v && !(tipo === 'change' && d.muda !== undefined))
            return;
        o[fim] = v;
        if (d.muda !== undefined && tipo === 'change') {
            pintar();
            return;
        }
        const p = painel().querySelector('.ca-prev');
        if (p)
            p.innerHTML = previaAj(r);
    }
    function mexer(a, L, i) {
        const r = rasc;
        if (!r)
            return;
        const meses = (f) => { [r.bis, r.hoje, ...r.estacoes, ...r.festas].forEach(x => { if (x.m >= 0)
            x.m = f(x.m); }); };
        if (a === 'cxmais') {
            const m = r.hoje.m;
            if (L === 'meses')
                r.meses.push({ n: '', d: 30, o: -1 });
            else if (L === 'fora')
                r.meses.push({ n: '', d: 1, fora: true, o: -1 });
            else if (L === 'semana')
                r.semana.push({ n: '' });
            else if (L === 'luas')
                r.luas.push({ n: '', c: '29,5', o: -1, fase: '' });
            else if (L === 'estacoes')
                r.estacoes.push({ n: '', m, d: 1, i: ICO[r.estacoes.length % 4] });
            else if (L === 'eras')
                r.eras.push({ n: '', ab: '', a: r.hoje.a, rec: true });
            else
                r.festas.push({ id: uid(), n: '', t: 'fixa', m, d: 1, k: 1, s: 0, l: 0, f: 2, texto: '', ver: false });
        }
        else if (a === 'cxsobe') {
            const M = r.meses;
            [M[i - 1], M[i]] = [M[i], M[i - 1]];
            meses(m => m === i ? i - 1 : m === i - 1 ? i : m);
        }
        else if (a === 'cxquatro') {
            const t = soma(r.meses), c = pronto(r);
            c.bis = null;
            r.estacoes = ['Primavera', 'Verão', 'Outono', 'Inverno'].map((n, k) => { const x = deAbs(c, Math.round(t * ((k * .25 + .22) % 1))); return { n, m: x.m, d: x.d, i: ICO[k] }; });
        }
        else {
            if (L === 'meses') {
                if (r.meses.length < 2) {
                    toast('O ano precisa de pelo menos um mês.');
                    return;
                }
                if (r.bis.m === i)
                    r.bis.m = -1;
                meses(m => m > i ? m - 1 : m === i ? Math.min(i, r.meses.length - 2) : m);
            }
            if (L === 'semana') {
                r.cai = '';
                r.festas.forEach(f => { if (f.s > i)
                    f.s--;
                else if (f.s === i)
                    f.s = 0; });
            }
            if (L === 'luas')
                r.festas.forEach(f => { if (f.l > i)
                    f.l--;
                else if (f.l === i)
                    f.l = 0; });
            r[L].splice(i, 1);
            if (!r.luas.length || !r.semana.length)
                r.festas.forEach(f => { if ((f.t === 'lua' && !r.luas.length) || (f.t === 'semana' && !r.semana.length))
                    f.t = 'fixa'; });
        }
        pintar();
        if (a === 'cxmais') {
            const N = [...painel().querySelectorAll(`[data-cx^="${L === 'fora' ? 'meses' : L}."][data-cx$=".n"]`)].pop();
            if (N)
                N.focus();
        }
    }
    function salvarAjustes(c) {
        const r = rasc;
        if (!r || r.de !== c)
            return false;
        const falta = (t, g) => { toast(t); if (guiaAj !== g) {
            guiaAj = g;
            pintar();
        } return false; };
        if (r.meses.some(m => !m.n.trim() || !(+m.d >= 1 && +m.d <= 400)))
            return falta('Todo mês precisa de nome e de 1 a 400 dias.', 'ano');
        if (r.bis.m >= 0 && !(+r.bis.n >= 2))
            return falta('O dia a mais precisa de um intervalo de 2 anos ou mais.', 'ano');
        if (r.luas.some(l => !l.n.trim() || !(+String(l.c).replace(',', '.') >= 2)))
            return falta('Toda lua precisa de nome e de um ciclo de 2 dias ou mais.', 'semana');
        if (r.semana.some(s => !s.n.trim()))
            return falta('Há um dia da semana sem nome.', 'semana');
        if (r.estacoes.some(s => !s.n.trim()))
            return falta('Há uma estação sem nome.', 'estacoes');
        if (r.eras.some(e => !e.n.trim()))
            return falta('Há uma era sem nome.', 'eras');
        if (r.festas.some(f => !f.n.trim()))
            return falta('Há uma festa sem nome.', 'festas');
        const n = pronto(r);
        n.estacoes = r.estacoes.map(s => ({ ...s, n: s.n.trim(), d: Math.max(1, Math.min(n.meses[s.m].d, s.d)) }));
        n.festas = r.festas.map(f => ({ ...f, n: f.n.trim(), d: Math.max(1, f.m < 0 ? f.d : Math.min(diasMes(n, 0, f.m), f.d)) }));
        /* os acontecimentos e as sessões seguem o mês deles, mesmo se ele mudou de lugar */
        const vai = (x) => { const m = r.meses.findIndex(y => y.o === x.m); return certa(n, { ...x, m: m < 0 ? x.m : m }); };
        n.eventos.forEach(e => Object.assign(e, vai(e)));
        (masterProfile().sessoes || []).forEach(s => { if (s.mundo)
            s.mundo = vai(s.mundo); });
        Object.assign(c, n);
        olhando = { a: c.hoje.a, m: c.hoje.m };
        return true;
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
      ${rasc && rasc.de === c ? ajustesHtml(rasc) : ''}${evHtml(c)}${festaHtml(c)}${corpo(c, vista, olhando, true)}</section>`;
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
        const E = new Set(), Fe = new Set();
        let est = '';
        if (n > 0 && n <= 4000) {
            let mes = '', fm = [];
            for (let i = 1; i <= n; i++) {
                const x = deAbs(c, de + i);
                if (mes !== x.a + '|' + x.m) {
                    mes = x.a + '|' + x.m;
                    fm = festasDoMes(c, x.a, x.m);
                }
                c.eventos.forEach(e => { if (noDia(e, x))
                    E.add(e); });
                fm.forEach(f => { if (f.d === x.d)
                    Fe.add(f.f.n); });
            }
            const a = estacaoDe(c, deAbs(c, de)), b = estacaoDe(c, c.hoje);
            if (a !== b && b)
                est = b.n;
        }
        const F = n > 0 ? sessionState.master.chars.map(p => { try {
            const o = sheetView(p.sheet).out, pv = p.track.pv ?? o.pv;
            return pv < o.pv ? `<li><b>${esc(sheetName(p.sheet))}</b>: PV ${pv} de ${o.pv}, HT ${o.final.HT}</li>` : '';
        }
        catch (e) {
            return '';
        } }).filter(Boolean) : [];
        const nos = n === 1 ? 'Neste dia' : 'Nesses dias', LE = [...E].map(e => e.titulo || 'Sem título').concat([...Fe]);
        lembrete = LE.length || F.length || est ? `<div class="mcard ca-lemb"><button type="button" class="x te-x" data-ca="lido" aria-label="Fechar o aviso">×</button>${LE.length ? `<p><b>${nos}:</b> ${LE.map(esc).join(', ')}.</p>` : ''}${est ? `<p><b>Mudou a estação:</b> ${esc(est)}.</p>` : ''}${F.length ? `<p><b>Cura natural:</b> ${n === 1 ? 'um teste de HT' : `${n} testes de HT, um por dia`} de repouso com boa alimentação. Cada sucesso devolve 1 PV.</p><ul>${F.join('')}</ul>` : ''}</div>` : '';
        gravar();
        toast(`Hoje é ${escrita(c, c.hoje).replace(/\.$/, '')}.`);
    }
    /* ---------- Jogador ---------- */
    const J = EN.janela('calDialog', 'Calendário');
    function verJogador() {
        if (!J2)
            return;
        const { c, olhando: o, vista: v } = J2;
        J.abrir(`${EN.cab('Calendário', 'data-ca="fechar"')}<div class="cl-body"><div class="ca-topo"><div><small>Hoje</small><b>${esc(escrita(c, c.hoje, true))}</b><small>${luas(c)}</small></div></div>${abas(v)}<div class="ca-det" hidden></div>${corpo(c, v, o, false)}</div>`);
    }
    EN.tipo('cal', { n: 'Calendário', i: '⏳', vendo: () => J.aberta() && J2 ? J2.linha : null, fechar: () => J.fechar(), ver: (x, l) => { if (!Array.isArray(x.meses) || !x.meses.length)
            return; const c = Object.assign({ nome: x.nome, semana: [], luas: [], eventos: [], era: '', ini: 0 }, x); J2 = { c, olhando: J2 && J.aberta() ? J2.olhando : { a: c.hoje.a, m: c.hoje.m }, vista: J2 && J.aberta() ? J2.vista : 'mes', linha: l.id }; verJogador(); } });
    function detalhe(E, F = []) { const d = J.d.querySelector('.ca-det'); if (!d || !J2)
        return; d.hidden = !E.length && !F.length; d.innerHTML = F.map(f => `<div class="mcard"><small>${esc(quando(J2.c, f))}</small><h3>${esc(f.n)}</h3>${f.texto ? `<p class="bi-texto">${esc(f.texto)}</p>` : ''}</div>`).join('') + E.map(e => `<div class="mcard"><small>${esc(escrita(J2.c, e))}</small><h3>${esc(e.titulo || 'Sem título')}</h3>${e.texto ? `<p class="bi-texto">${esc(e.texto)}</p>` : ''}${e.ent && BI() && BI().conhece(e.ent) ? `<button type="button" class="btn sm" data-bi="ir" data-id="${esc(e.ent)}">📖 Abrir na Biblioteca</button>` : ''}</div>`).join(''); if (!d.hidden)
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
        if (['mes', 'irhoje', 'vista', 'irmes'].includes(a) && c) {
            if (a === 'mes') {
                const m = o.m + +v;
                o.a += Math.floor(m / c.meses.length);
                o.m = resto(m, c.meses.length);
            }
            else if (a === 'irhoje') {
                o.a = c.hoje.a;
                o.m = c.hoje.m;
            }
            else if (a === 'irmes') {
                o.m = +v;
                if (jog)
                    J2.vista = 'mes';
                else
                    vista = 'mes';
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
                detalhe(c.eventos.filter(e => noDia(e, { ...o, d: +b.dataset.d })), festasDoMes(c, o.a, o.m).filter(f => f.d === +b.dataset.d).map(f => f.f));
            else if (a === 'ev')
                detalhe(c.eventos.filter(e => e.id === b.dataset.id));
            return;
        }
        if (papel === 'jogador')
            return;
        if (a === 'criar') {
            masterProfile().calendario = MODELOS[v]();
            olhando = null;
            rasc = null;
            gravar();
            pintar();
            return;
        }
        if (!c)
            return;
        if (a === 'dia') {
            const x = { ...o, d: +b.dataset.d }, E = c.eventos.filter(e => noDia(e, x)), i = E.findIndex(e => e.id === sel);
            diaFesta = null;
            if (E.length)
                sel = E[(i + 1) % E.length].id;
            else if (festasDoMes(c, x.a, x.m).some(f => f.d === x.d)) {
                sel = null;
                diaFesta = x;
                pintar();
                return;
            }
            else {
                sel = novo(x).id;
                gravar();
            }
            pintar();
            foco();
        }
        else if (a === 'novodia') {
            sel = novo(diaFesta || c.hoje).id;
            diaFesta = null;
            gravar();
            pintar();
            foco();
        }
        else if (a === 'festafim') {
            diaFesta = null;
            pintar();
        }
        else if (a === 'festaed') {
            diaFesta = null;
            if (!rasc || rasc.de !== c)
                rasc = rascunho(c);
            guiaAj = 'festas';
            pintar();
            const i = rasc.festas.findIndex(f => f.id === b.dataset.id), el = painel().querySelector(`[data-cx="festas.${i}.n"]`);
            if (el) {
                el.focus({ preventScroll: true });
                el.scrollIntoView({ block: 'center' });
            }
        }
        else if (a === 'guiaaj') {
            guiaAj = v;
            pintar();
        }
        else if (a === 'cxmais' || a === 'cxmenos' || a === 'cxsobe' || a === 'cxquatro')
            mexer(a, v, +b.dataset.i);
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
                toast(`Hoje é ${escrita(c, c.hoje).replace(/\.$/, '')}. Há feridos: veja a cura natural no Calendário.`);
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
            rasc = rasc && rasc.de === c ? null : rascunho(c);
            pintar();
        }
        else if (a === 'salvar') {
            if (salvarAjustes(c)) {
                rasc = null;
                gravar();
                pintar();
                toast('Calendário guardado.');
            }
        }
        else if (a === 'apagar') {
            if (!armed(b, 'Apagar tudo, sem volta?'))
                return;
            EN.recolher({ dono: c }).then(ok => { if (!ok)
                return; masterProfile().calendario = null; rasc = null; sel = null; saveSession(); renderSession(); });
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
        if (d.cx !== undefined || d.cah) {
            escrever(el, ev.type);
            return;
        }
        if (d.cae) {
            const e = c.eventos.find(x => x.id === sel);
            if (!e)
                return;
            const data = ['a', 'm', 'd', 'e'].includes(d.cae);
            if (data && ev.type === 'input')
                return;
            const v = el.type === 'checkbox' ? el.checked : el.value;
            if (data)
                Object.assign(e, lerData(c, el, 'cae'));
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
                s.mundo = lerData(c, el, 'cas');
                saveSession();
            }
        }
    }
    /* troca só o mês ou a linha do tempo, para não tirar o cursor de quem está escrevendo */
    function redesenharBaixo() { const c = cal(), p = painel(), q = { mes: '.ca-grade', ano: '.ca-anual', linha: '.ca-linha' }[vista], velho = p && p.querySelector(q); if (!c || !velho)
        return; const t = document.createElement('div'); t.innerHTML = corpo(c, vista, olhando, true); const n = t.querySelector(q); if (n)
        velho.replaceWith(n); }
    document.addEventListener('input', campo);
    document.addEventListener('change', campo);
    J.d.addEventListener('close', () => { if (!J.aberta())
        J2 = null; });
    addEventListener('mundo-voltou', () => { const c = cal(); if (c)
        EN.atualizar(alvo(c)); });
    return { cartaoMesa, contas: { abs, deAbs, semana, escrita, diaDaFesta, anoCorrido, numAno, eraDe }, paraLivro: (secreto) => { const c = cal(); return c ? c.eventos.filter(e => secreto || e.ver).sort((x, y) => abs(c, x) - abs(c, y)).map(e => ({ data: escrita(c, e), titulo: e.titulo, texto: e.texto, nota: secreto ? e.nota : '' })).concat(festas(c).filter(f => secreto || f.ver).map(f => ({ data: 'Festa, ' + quando(c, f), titulo: f.n, texto: f.texto, nota: '' }))) : []; }, dataDe: (x) => { const c = cal(); return c && x ? escrita(c, certa(c, x)) : ''; } };
})();
