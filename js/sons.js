"use strict";
/* Sons da mesa: o Mestre liga ambientes, efeitos e cenas, e eles tocam na TV e no aparelho de cada jogador.
   O ambiente ligado vai dentro do estado da mesa (mesa-viva.ts), então quem entra no meio também ouve; o efeito é um aviso de uma vez só.
   Pela rede passam só as chaves dos sons: cada aparelho faz o próprio som (som-sintese.ts). Não usa tabela nova no Supabase.
   Arquivos do Mestre ficam no navegador dele (IndexedDB). Tocam ali e na tela da TV aberta no mesmo navegador, não nos aparelhos dos jogadores.
   Cenas guardadas: masterProfile().sons, que não vai no arquivo dos jogadores.
   O navegador só libera som depois de um toque na página: por isso o jogador tem "Ligar som" e a TV mostra um botão. */
const Sons = (function () {
    const SS = SomSintese, TV = new URLSearchParams(location.search).get('tv') === '1';
    const MV = () => (typeof MesaViva !== 'undefined' && MesaViva) || null;
    const PRONTAS = [
        { n: 'Taverna à noite', amb: { taverna: .7, alaude: .55, fogueira: .4 } }, { n: 'Viagem na chuva', amb: { chuva: .7, vento: .4 } }, { n: 'Acampamento', amb: { fogueira: .7, noite: .6 } },
        { n: 'Cripta', amb: { masmorra: .8, tensao: .45 } }, { n: 'Cerco', amb: { batalha: .7, tambores: .6 } }, { n: 'Costa', amb: { mar: .75, vento: .3 } }
    ];
    const entre = (v, a, b, p) => Number.isFinite(+v) ? Math.max(a, Math.min(b, +v)) : p;
    const ler = (g, k, p) => { try {
        return Object.assign(p, JSON.parse(g.getItem(k)) || {});
    }
    catch (e) {
        return p;
    } };
    const guardar = (g, k, v) => { try {
        g.setItem(k, JSON.stringify(v));
    }
    catch (e) { } };
    /* ---------- O que está ligado ---------- */
    const EST = 'gurps3e.sons.agora', PREF = 'gurps3e.sons.aparelho';
    const est = ler(sessionStorage, EST, { amb: {}, onde: 'todos' }); // Mestre: vale até fechar a aba
    const pref = ler(localStorage, PREF, { on: false, vol: .8 }); // este aparelho
    const ehArq = k => k.startsWith('arq:');
    const conhecido = k => ehArq(k) || Object.hasOwn(SS.AMBIENTES, k);
    const quem = () => TV ? 'tv' : papel === 'mestre' ? 'mestre' : papel === 'jogador' && MV() && MV().como === 'jogador' ? 'jogador' : null;
    function daMesa() {
        const s = MV() && MV().snap && MV().mestreOn() ? MV().snap.som : null;
        if (!s || typeof s !== 'object')
            return null;
        const amb = {};
        Object.entries(s.amb || {}).slice(0, 20).forEach(([k, v]) => { if (conhecido(k))
            amb[k] = entre(v, 0, 1, .7); });
        return { amb, onde: s.onde };
    }
    function desejado() {
        const q = quem();
        if (q === 'mestre')
            return est.onde === 'tv' ? {} : est.amb;
        const s = q ? daMesa() : null;
        if (!s)
            return {};
        return q === 'tv' || (s.onde === 'todos' && pref.on) ? s.amb : {};
    }
    /* ---------- Arquivos do Mestre ---------- */
    let arqs = [], banco = null;
    const abrirBanco = () => banco || (banco = new Promise((ok, falha) => { const r = indexedDB.open('gurps3e-sons', 1); r.onupgradeneeded = () => r.result.createObjectStore('sons', { keyPath: 'id' }); r.onsuccess = () => ok(r.result); r.onerror = () => { banco = null; falha(r.error); }; }));
    async function noBanco(modo, f) {
        const db = await abrirBanco();
        return new Promise((ok, falha) => { const t = db.transaction('sons', modo), r = f(t.objectStore('sons')); t.oncomplete = () => ok(r.result); t.onerror = t.onabort = () => falha(t.error); });
    }
    const carregarArqs = async () => { try {
        arqs = (await noBanco('readonly', s => s.getAll())).sort((a, b) => a.nome.localeCompare(b.nome));
    }
    catch (e) { } };
    const duracao = (f) => new Promise(ok => { const a = new Audio(), u = URL.createObjectURL(f), fim = n => { URL.revokeObjectURL(u); ok(n); }; a.preload = 'metadata'; a.onloadedmetadata = () => fim(a.duration); a.onerror = () => fim(0); a.src = u; });
    async function adicionar(files) {
        let n = 0;
        for (const f of files) {
            if (f.size > 60 * 1048576) {
                toast(`“${f.name}” passa de 60 MB.`);
                continue;
            }
            const d = await duracao(f);
            if (!d) {
                toast(`Este navegador não toca “${f.name}”.`);
                continue;
            }
            try {
                await noBanco('readwrite', s => s.put({ id: uid(), nome: f.name.replace(/\.[^.]+$/, '').slice(0, 60), tipo: d <= 15 ? 'fx' : 'amb', blob: f }));
                n++;
            }
            catch (e) {
                toast('Sem espaço neste navegador para guardar o som.');
                break;
            }
        }
        await carregarArqs();
        pintar();
        if (n)
            toast(n === 1 ? 'Som guardado neste navegador.' : `${n} sons guardados neste navegador.`);
    }
    /* ---------- Tocar ---------- */
    let ctx = null, geral, nasceu = 0;
    const tocando = new Map(), abrindo = new Set(), falhou = new Set(), prontos = new Map();
    function motor() {
        if (!ctx) {
            ctx = new AudioContext();
            nasceu = performance.now();
            const lim = ctx.createDynamicsCompressor();
            lim.threshold.value = -9;
            lim.ratio.value = 12;
            lim.attack.value = .003;
            lim.connect(ctx.destination);
            geral = ctx.createGain();
            geral.gain.value = pref.vol;
            geral.connect(lim);
            ctx.onstatechange = () => { if (ctx.state === 'running')
                atualizar();
            else
                botaoTV(); };
            setTimeout(botaoTV, 600);
        }
        return ctx;
    }
    const acordar = () => { const c = motor(); if (c.state !== 'running')
        c.resume().catch(() => { }); };
    function trecho(k) {
        let p = prontos.get(k);
        if (p)
            prontos.delete(k);
        else {
            p = SS.fazer(k);
            p.catch(() => prontos.delete(k));
        }
        prontos.set(k, p);
        for (const x of prontos.keys()) {
            if (prontos.size <= 14)
                break;
            if (!tocando.has(x) && !abrindo.has(x) && x !== k)
                prontos.delete(x);
        }
        return p;
    }
    async function fonte(k, repete, g, fim) {
        const c = motor();
        if (!ehArq(k)) {
            const b = await trecho(k), s = c.createBufferSource();
            s.buffer = b;
            s.loop = repete;
            s.connect(g);
            if (fim)
                s.onended = fim;
            s.start();
            return () => { s.stop(); s.disconnect(); };
        }
        const id = k.slice(4), a = arqs.find(x => x.id === id) || await noBanco('readonly', s => s.get(id));
        if (!a)
            throw new Error('arquivo de outro navegador');
        const el = new Audio(), u = URL.createObjectURL(a.blob);
        el.loop = repete;
        el.src = u;
        const s = c.createMediaElementSource(el);
        s.connect(g);
        const parar = () => { el.pause(); s.disconnect(); URL.revokeObjectURL(u); };
        if (fim)
            el.onended = () => { parar(); fim(); };
        try {
            await el.play();
        }
        catch (e) {
            parar();
            throw e;
        }
        return parar;
    }
    const sumir = (f, seg = 2) => { f.g.gain.setTargetAtTime(0, ctx.currentTime, seg / 4); setTimeout(() => { f.parar(); f.g.disconnect(); }, seg * 1600); };
    function atualizar() {
        const quer = desejado(), ks = Object.keys(quer);
        tocando.forEach((f, k) => { if (!(k in quer)) {
            tocando.delete(k);
            sumir(f);
        } });
        falhou.forEach(k => { if (!(k in quer))
            falhou.delete(k); });
        if (ks.length) {
            motor();
            botaoTV();
        }
        if (ctx && ctx.state === 'running')
            ks.forEach(async (k) => {
                const f = tocando.get(k);
                if (f) {
                    if (f.vol !== quer[k]) {
                        f.vol = quer[k];
                        f.g.gain.setTargetAtTime(quer[k], ctx.currentTime, .12);
                    }
                    return;
                }
                if (abrindo.has(k) || falhou.has(k))
                    return;
                abrindo.add(k);
                marcar();
                const g = ctx.createGain();
                g.gain.value = 0;
                g.connect(geral);
                try {
                    const parar = await fonte(k, true, g), v = desejado()[k];
                    abrindo.delete(k);
                    const nova = { g, parar, vol: v };
                    if (v === undefined)
                        sumir(nova, .1);
                    else {
                        g.gain.setTargetAtTime(v, ctx.currentTime, .7);
                        tocando.set(k, nova);
                    }
                }
                catch (e) {
                    abrindo.delete(k);
                    falhou.add(k);
                    g.disconnect();
                    if (quem() === 'mestre')
                        toast(ehArq(k) ? 'Um arquivo desta cena não está neste navegador.' : 'Este navegador não conseguiu fazer o som.');
                }
                marcar();
            });
        botaoTV();
        pintarBarra();
        if (quem() === 'jogador')
            avisarJogador();
    }
    async function efeito(k) {
        if (!ehArq(k) && !Object.hasOwn(SS.EFEITOS, k))
            return;
        const c = motor();
        if (c.state !== 'running') {
            if (TV)
                return;
            await c.resume().catch(() => { });
        }
        const g = c.createGain();
        g.gain.value = .95;
        g.connect(geral);
        fxTocando.add(g);
        const fim = () => { g.disconnect(); fxTocando.delete(g); };
        try {
            await fonte(k, false, g, fim);
        }
        catch (e) {
            fim();
        }
    }
    const fxTocando = new Set();
    const calarEfeitos = () => fxTocando.forEach(g => g.gain.setTargetAtTime(0, ctx.currentTime, .1));
    /* aviso do Mestre pelo canal da mesa */
    function efeitoDaMesa(p) {
        if (!p || typeof p !== 'object')
            return;
        const q = quem();
        if (!(q === 'tv' || (q === 'jogador' && pref.on && p.onde === 'todos')))
            return;
        if (p.calar) {
            if (ctx)
                calarEfeitos();
        }
        else if (typeof p.fx === 'string' && p.fx.length < 80)
            efeito(p.fx);
    }
    /* depois de recarregar, o primeiro toque na página devolve o som; no iPhone, também depois de bloquear a tela */
    const retomar = () => { if (Object.keys(desejado()).length && (!ctx || ctx.state !== 'running')) {
        acordar();
        setTimeout(atualizar, 150);
    } };
    ['pointerup', 'keydown'].forEach(t => document.addEventListener(t, retomar, true));
    document.addEventListener('visibilitychange', () => { if (!document.hidden && ctx && tocando.size && ctx.state !== 'running')
        acordar(); });
    /* ================= Mestre: mesa de som ================= */
    const cenas = () => { const P = masterProfile(); if (!P.sons || !Array.isArray(P.sons.cenas))
        P.sons = { cenas: [] }; return P.sons.cenas; };
    const ligados = () => Object.keys(est.amb).length;
    const igual = (a, b) => { const A = Object.keys(a); return A.length > 0 && A.length === Object.keys(b).length && A.every(k => a[k] === b[k]); };
    let tEnvio = null, nomeando = false;
    function mudou() { guardar(sessionStorage, EST, est); acordar(); atualizar(); setTimeout(atualizar, 200); clearTimeout(tEnvio); tEnvio = setTimeout(() => { if (MV())
        MV().enviar(); }, 120); }
    /* vai junto no estado da mesa */
    const paraMesa = () => papel === 'mestre' && est.onde !== 'aqui' && ligados() ? { som: { amb: est.amb, onde: est.onde } } : {};
    function mandarEfeito(k) { if (est.onde !== 'tv')
        efeito(k); if (est.onde !== 'aqui' && MV())
        MV().mandar('som', { fx: k, onde: est.onde }); }
    const nomeDe = k => ehArq(k) ? (arqs.find(a => 'arq:' + a.id === k) || { nome: 'Arquivo' }).nome : SS.AMBIENTES[k].n;
    const pct = v => Math.round(v * 100);
    function pastilha(k, i, extra = '') {
        const on = k in est.amb;
        return `<div class="so-amb${on ? ' on' : ''}" data-k="${esc(k)}"><button type="button" data-so="amb" data-k="${esc(k)}" aria-pressed="${on}"><i>${i}</i><span>${esc(nomeDe(k))}</span></button>${on ? `<input type="range" min="5" max="100" value="${pct(est.amb[k])}" data-sov="${esc(k)}" aria-label="Volume de ${esc(nomeDe(k))}">` : ''}${extra}</div>`;
    }
    function ondeAviso() {
        const v = MV() && MV().como === 'mestre' && MV().conectado;
        if (est.onde === 'aqui')
            return 'Só este aparelho toca.';
        if (!v && MV() && MV().tvPerto())
            return est.onde === 'tv' ? 'Só a tela da TV toca.' : 'Este aparelho e a tela da TV tocam.';
        if (!v)
            return 'A mesa não está ao vivo: por enquanto só este aparelho toca.';
        if (est.onde === 'tv')
            return MV().temTV() ? 'Só a tela da TV toca. Bom para a mesa presencial.' : 'Nenhuma tela da TV aberta. Abra em “Tela da TV”.';
        return 'Este aparelho, a TV e quem tocou em “Ligar som”.';
    }
    function painelHtml() {
        const C = cenas(), amb = arqs.filter(a => a.tipo === 'amb'), fx = arqs.filter(a => a.tipo === 'fx');
        const chip = (n, a, at) => `<button type="button" class="so-chip" aria-pressed="${igual(a, est.amb)}" ${at}>${esc(n)}</button>`;
        return `<h3>Sons da mesa ${ligados() ? '<button type="button" class="btn sm" data-so="parar">⏹ Parar tudo</button>' : ''}</h3>
      <label class="so-onde">Onde toca<select data-soonde>${[['todos', 'Em todos os aparelhos'], ['tv', 'Só na tela da TV'], ['aqui', 'Só neste aparelho']].map(([v, n]) => `<option value="${v}" ${v === est.onde ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
      <p class="hint" id="soAviso">${ondeAviso()}</p>
      <h4>Cenas</h4><div class="so-chips">${PRONTAS.map((c, i) => chip(c.n, c.amb, `data-so="pronta" data-i="${i}"`)).join('')}${C.map(c => `<span class="so-minha">${chip(c.n, c.amb, `data-so="cena" data-id="${esc(c.id)}"`)}<button type="button" class="so-x" data-so="cenadel" data-id="${esc(c.id)}" aria-label="Apagar a cena ${esc(c.n)}">×</button></span>`).join('')}</div>
      ${nomeando ? `<div class="so-nome"><input id="soNome" maxlength="40" placeholder="Nome da cena" aria-label="Nome da cena"><button type="button" class="btn sm primary" data-so="gravar">Guardar</button></div>`
            : ligados() && !C.concat(PRONTAS).some(c => igual(c.amb, est.amb)) ? '<button type="button" class="btn ghost sm" data-so="nomear">＋ Guardar esta combinação</button>' : ''}
      <h4>Ambiente e música</h4><div class="so-grade">${Object.entries(SS.AMBIENTES).map(([k, a]) => pastilha(k, a.i)).join('')}</div>
      <h4>Efeitos</h4><div class="so-fx">${Object.entries(SS.EFEITOS).map(([k, a]) => `<button type="button" data-so="fx" data-k="${k}"><i>${a.i}</i><span>${a.n}</span></button>`).join('')}${fx.map(a => `<button type="button" data-so="fx" data-k="arq:${esc(a.id)}"><i>🎵</i><span>${esc(a.nome)}</span></button>`).join('')}</div>
      <h4>Meus arquivos</h4>${amb.length ? `<div class="so-grade">${amb.map(a => pastilha('arq:' + a.id, '🎵')).join('')}</div>` : ''}
      ${arqs.length ? `<details class="so-gerir"><summary>Arrumar os arquivos (${arqs.length})</summary><ul class="mc-lista">${arqs.map(a => `<li><span>${esc(a.nome)}</span><button type="button" class="btn sm" data-so="tipo" data-id="${esc(a.id)}" title="Trocar entre repetir e tocar uma vez">${a.tipo === 'amb' ? 'Repete' : 'Uma vez'}</button><button type="button" class="btn sm" data-so="arqdel" data-id="${esc(a.id)}">Apagar</button></li>`).join('')}</ul></details>` : ''}
      <button type="button" class="btn ghost sm" data-so="arq">＋ Pôr música ou som</button>
      <p class="hint">Os seus arquivos ficam neste navegador. Tocam aqui e na tela da TV aberta nele, mas não nos aparelhos dos jogadores.</p>
      <label class="so-onde">Volume deste aparelho<input type="range" min="0" max="100" value="${pct(pref.vol)}" data-sovol></label>`;
    }
    const cartaoMesa = () => `<div class="mcard mc-painel mc-som" id="somPainel">${painelHtml()}</div>`;
    function pintar() {
        const p = $('somPainel');
        if (p) {
            const f = document.activeElement, d = p.contains(f) ? f.dataset : null, g = p.querySelector('.so-gerir'), aberto = g && g.open;
            p.innerHTML = painelHtml();
            const g1 = p.querySelector('.so-gerir');
            if (g1 && aberto)
                g1.open = true;
            if (d) {
                const s = d.so ? `[data-so="${d.so}"]` + (d.k ? `[data-k="${CSS.escape(d.k)}"]` : d.i ? `[data-i="${d.i}"]` : d.id ? `[data-id="${CSS.escape(d.id)}"]` : '') : d.soonde !== undefined ? '[data-soonde]' : null, n = s && p.querySelector(s);
                if (n)
                    n.focus({ preventScroll: true });
            }
        }
        pintarBarra();
        marcar();
    }
    const marcar = () => { document.querySelectorAll('#somPainel .so-amb').forEach(x => x.classList.toggle('abrindo', abrindo.has(x.dataset.k))); const a = $('soAviso'); if (a)
        a.textContent = ondeAviso(); };
    /* ================= Barra da mesa, jogador e TV ================= */
    function barraMiolo() {
        const q = quem();
        if (q === 'mestre')
            return ligados() ? '<button type="button" class="btn ghost sm" data-so="parar">⏹ Parar sons</button>' : '';
        if (q !== 'jogador')
            return '';
        const s = daMesa(), tem = !!s && s.onde === 'todos' && Object.keys(s.amb).length > 0;
        return pref.on ? '<button type="button" class="btn ghost sm" data-so="meu">🔊 Som</button>' : `<button type="button" class="btn ${tem ? 'primary' : 'ghost'} sm" data-so="ligar">🔇 Ligar som</button>`;
    }
    const barra = () => `<span id="somBarra">${barraMiolo()}</span>`;
    const pintarBarra = () => { const b = $('somBarra'), h = barraMiolo(); if (b && b.dataset.h !== h) {
        b.innerHTML = h;
        b.dataset.h = h;
    } };
    let avisado = false;
    function avisarJogador() { const s = daMesa(); if (avisado || pref.on || !s || s.onde !== 'todos' || !Object.keys(s.amb).length)
        return; avisado = true; toast('O Mestre ligou um som. Para ouvir, toque em “Ligar som” na Mesa.'); }
    const dlg = document.createElement('dialog');
    dlg.id = 'somDialog';
    dlg.setAttribute('aria-label', 'Som deste aparelho');
    document.body.appendChild(dlg);
    function janela() {
        dlg.innerHTML = `<div class="dlg-head"><h2>Som deste aparelho</h2><button type="button" class="x" data-so="fechar" aria-label="Fechar">×</button></div><div class="cl-body"><label class="so-onde">Volume<input type="range" min="0" max="100" value="${pct(pref.vol)}" data-sovol></label>
      <p class="hint">O Mestre escolhe o que toca. Se não sair som no iPhone, tire o aparelho do modo silencioso.</p><div class="cl-row"><button type="button" class="btn" data-so="desligar">🔇 Desligar neste aparelho</button></div></div>`;
        if (dlg.showModal)
            dlg.showModal();
        else
            dlg.setAttribute('open', '');
    }
    let btTV = null;
    function botaoTV() {
        if (!TV)
            return;
        const s = daMesa(), falta = !!s && Object.keys(s.amb).length > 0 && !!ctx && ctx.state !== 'running';
        if (falta && ctx.currentTime === 0 && performance.now() - nasceu < 500)
            return; // ainda pode começar sozinho
        if (falta && !btTV) {
            btTV = document.createElement('button');
            btTV.type = 'button';
            btTV.id = 'somTV';
            btTV.className = 'btn primary';
            btTV.textContent = '🔊 Ligar som';
            btTV.onclick = () => { acordar(); setTimeout(atualizar, 150); };
            document.body.appendChild(btTV);
        }
        if (btTV)
            btTV.hidden = !falta;
    }
    /* ---------- Cliques e campos ---------- */
    document.addEventListener('click', async (ev) => {
        const b = ev.target.closest('[data-so]');
        if (!b)
            return;
        const a = b.dataset.so, k = b.dataset.k, id = b.dataset.id;
        if (a === 'fx') {
            mandarEfeito(k);
            return;
        }
        if (a === 'amb') {
            if (k in est.amb)
                delete est.amb[k];
            else
                est.amb[k] = .7;
        }
        else if (a === 'pronta')
            est.amb = Object.assign({}, PRONTAS[+b.dataset.i].amb);
        else if (a === 'cena') {
            const c = cenas().find(x => x.id === id);
            if (c)
                est.amb = Object.assign({}, c.amb);
        }
        else if (a === 'parar') {
            est.amb = {};
            if (ctx)
                calarEfeitos();
            if (MV() && est.onde !== 'aqui')
                MV().mandar('som', { calar: true, onde: est.onde });
        }
        else if (a === 'nomear') {
            nomeando = true;
            pintar();
            $('soNome').focus();
            return;
        }
        else if (a === 'gravar') {
            const n = $('soNome').value.trim();
            if (!n) {
                $('soNome').focus();
                return;
            }
            cenas().push({ id: uid(), n, amb: Object.assign({}, est.amb) });
            nomeando = false;
            saveSession();
            pintar();
            toast('Cena guardada na campanha.');
            return;
        }
        else if (a === 'cenadel') {
            if (!armed(b, 'Apagar?'))
                return;
            masterProfile().sons.cenas = cenas().filter(c => c.id !== id);
            saveSession();
            pintar();
            return;
        }
        else if (a === 'arq') {
            pickFiles(true, adicionar, 'audio/*');
            return;
        }
        else if (a === 'tipo') {
            const x = arqs.find(y => y.id === id);
            if (!x)
                return;
            x.tipo = x.tipo === 'amb' ? 'fx' : 'amb';
            delete est.amb['arq:' + id];
            await noBanco('readwrite', s => s.put(x)).catch(() => { });
        }
        else if (a === 'arqdel') {
            if (!armed(b, 'Confirmar'))
                return;
            delete est.amb['arq:' + id];
            await noBanco('readwrite', s => s.delete(id)).catch(() => { });
            arqs = arqs.filter(x => x.id !== id);
        }
        else if (a === 'ligar') {
            pref.on = true;
            guardar(localStorage, PREF, pref);
            acordar();
            atualizar();
            setTimeout(atualizar, 200);
            toast('Som ligado neste aparelho.');
            return;
        }
        else if (a === 'desligar') {
            pref.on = false;
            guardar(localStorage, PREF, pref);
            if (ctx)
                calarEfeitos();
            atualizar();
            dlg.close();
            return;
        }
        else if (a === 'meu') {
            janela();
            return;
        }
        else if (a === 'fechar') {
            dlg.close();
            return;
        }
        if (!ligados())
            nomeando = false;
        mudou();
        pintar();
    });
    document.addEventListener('input', ev => {
        const el = ev.target, d = el.dataset;
        if (!d)
            return;
        if (d.sov !== undefined && d.sov in est.amb) {
            est.amb[d.sov] = entre(el.value / 100, .05, 1, .7);
            mudou();
        }
        else if (d.sovol !== undefined) {
            pref.vol = entre(el.value / 100, 0, 1, .8);
            guardar(localStorage, PREF, pref);
            if (ctx)
                geral.gain.setTargetAtTime(pref.vol, ctx.currentTime, .05);
        }
    });
    document.addEventListener('change', ev => {
        const d = ev.target.dataset;
        if (!d)
            return;
        if (d.soonde !== undefined) {
            est.onde = ev.target.value;
            mudou();
            pintar();
        }
        else if (d.sov !== undefined)
            pintar(); // as cenas mostram qual está valendo
    });
    document.addEventListener('keydown', ev => { if (ev.key === 'Enter' && ev.target.id === 'soNome') {
        ev.preventDefault();
        document.querySelector('[data-so="gravar"]').click();
    } });
    document.querySelectorAll('[data-papel-card]').forEach(c => c.addEventListener('click', () => setTimeout(atualizar, 0)));
    if (!TV)
        carregarArqs().then(pintar);
    return { atualizar, efeitoDaMesa, paraMesa, cartaoMesa, barra, get tocando() { return [...tocando.keys()]; }, get audio() { return ctx; }, get saida() { return geral; } };
})();
