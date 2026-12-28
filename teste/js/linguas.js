"use strict";
/* Línguas inventadas: um jeito de soar, um dicionário e um alfabeto desenhado. Ficam em masterProfile().linguas, só com o Mestre.
   A palavra que não está no dicionário é inventada a partir da semente da língua, então sai sempre igual.
   Nos handouts, escolher a língua pelo nome faz o texto sair com as palavras dela para quem não a lê. */
const Linguas = (function () {
    const EN = Entregas;
    if (!EN)
        return null;
    const L = (t) => t.split(' ');
    const SONS = {
        suave: { n: 'Suave e cantada', c: L('l n s v th r m f el al'), v: L('a e i ae ia ie'), f: L('l n r s th') }, gutural: { n: 'Gutural e pesada', c: L('g k gr kr d b dr r z gh'), v: L('a o u'), f: L('k g rk zg r d') },
        sibilante: { n: 'Sibilante', c: L('s ss sh z x h sk t'), v: L('a i e'), f: L('s x sh ss k') }, antiga: { n: 'Antiga e solene', c: L('m n t r c p qu v d'), v: L('a e i o u'), f: L('us um is or a em') },
        seca: { n: 'Seca, do deserto', c: L('h k j q t d r m n z'), v: L('a i u'), f: L('r m n d q') }, nortenha: { n: 'Nortenha', c: L('b h j k sk st t v f gr'), v: L('a e o y u'), f: L('r n k gr ld nd') }, propria: { n: 'As minhas sílabas', c: [], v: [], f: [] }
    };
    const lista = () => { const P = masterProfile(); if (!Array.isArray(P.linguas))
        P.linguas = []; return P.linguas; }, chave = s => norm(String(s || '')).trim();
    function sorteio(sem, s) { let h = 2166136261 ^ sem; for (let i = 0; i < s.length; i++) {
        h ^= s.charCodeAt(i);
        h = Math.imul(h, 16777619);
    } return () => { h = Math.imul(h ^ (h >>> 15), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); h ^= h >>> 16; return (h >>> 0) / 4294967296; }; }
    function inventar(l, p) {
        const r = sorteio(l.sem, chave(p)), um = a => a[Math.floor(r() * a.length)], n = Math.max(1, Math.min(4, Math.round(p.length / 2.8))), S = SONS[l.som] || SONS.suave, minhas = String(l.sil || '').toLowerCase().split(/[\s,;]+/).filter(Boolean);
        let v = '';
        if (l.som === 'propria' && minhas.length)
            for (let i = 0; i < n; i++)
                v += um(minhas);
        else {
            const T = S.c.length ? S : SONS.suave;
            for (let i = 0; i < n; i++)
                v += um(T.c) + um(T.v);
            if (r() < .7 || n === 1)
                v += um(T.f);
        }
        return v.replace(/(.)\1\1+/g, '$1$1').slice(0, 18);
    }
    function palavra(l, p) { const k = chave(p), d = l.dic.find(x => chave(x.p) === k && x.t.trim()); return d ? d.t.trim() : inventar(l, p); }
    const traduzir = (l, t) => String(t || '').replace(/[\p{L}\p{N}]+/gu, p => { if (/^\p{N}+$/u.test(p))
        return p; const v = palavra(l, p); return p[0] !== p[0].toLowerCase() ? v[0].toUpperCase() + v.slice(1) : v; });
    /* alfabeto: cada letra vira um desenho de traços numa grade, sorteado pela semente */
    const LETRAS = 'abcdefghijklmnopqrstuvwxyz';
    const letras = new Map();
    function desenho(l, c) {
        const k = l.sem + c;
        let d = letras.get(k);
        if (d)
            return d;
        const r = sorteio(l.sem, 'letra ' + c), P = () => [2 + Math.floor(r() * 3) * 5, 2 + Math.floor(r() * 4) * 5], h = r() < .75;
        d = h ? `M${[2, 7, 12][Math.floor(r() * 3)]} 2V17` : '';
        let a = P();
        for (let i = 0; i < (h ? 2 : 3); i++) {
            let b = P();
            while (b[0] === a[0] && b[1] === a[1])
                b = P();
            d += r() < .35 ? `M${a}Q${P()} ${b}` : `M${a}L${b}`;
            a = r() < .6 ? b : P();
        }
        if (r() < .3) {
            const p = P();
            d += `M${p}h.1`;
        }
        letras.set(k, d);
        return d;
    }
    function escritaSvg(l, t, larg = 560) {
        const W = 17, H = 28;
        let x = 0, y = 0, d = '';
        norm(t).split(/(\s+)/).forEach(p => { if (/\n/.test(p)) {
            x = 0;
            y += H;
            return;
        } if (/^\s+$/.test(p)) {
            x += W * .7;
            return;
        } const w = p.length * W; if (x && x + w > larg) {
            x = 0;
            y += H;
        } for (const c of p) {
            if (LETRAS.includes(c)) {
                d += `<path transform="translate(${x + 1} ${y + 3})" d="${desenho(l, c)}"/>`;
                x += W;
            }
            else if (/[.,;:!?]/.test(c)) {
                d += `<path transform="translate(${x + 1} ${y + 3})" d="M3 17h.1${/[;:!?]/.test(c) ? 'M3 10h.1' : ''}"/>`;
                x += W * .6;
            }
            else if (/\d/.test(c)) {
                d += `<text x="${x + 2}" y="${y + 20}" font-size="17" stroke="none" fill="currentColor">${c}</text>`;
                x += W * .8;
            }
        } });
        return `<svg xmlns="http://www.w3.org/2000/svg" class="lg-escrita" viewBox="-4 -2 ${larg + 8} ${y + H + 4}" width="${larg + 8}" height="${y + H + 4}" role="img" aria-label="Texto no alfabeto da língua"><g fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${d}</g></svg>`;
    }
    function baixar(svg, nome) {
        const i = new Image(), u = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg.replace(/currentColor/g, '#2b2118'));
        i.onload = () => {
            const c = document.createElement('canvas');
            c.width = i.width * 2 + 80;
            c.height = i.height * 2 + 80;
            const g = c.getContext('2d');
            g.fillStyle = '#efe4c8';
            g.fillRect(0, 0, c.width, c.height);
            g.drawImage(i, 40, 40, i.width * 2, i.height * 2);
            const a = document.createElement('a');
            a.href = c.toDataURL('image/png');
            a.download = (norm(nome).replace(/[^a-z0-9]+/g, '-') || 'lingua') + '.png';
            document.body.appendChild(a);
            a.click();
            a.remove();
        };
        i.src = u;
    }
    let sel = null, texto = '', busca = '';
    const atual = () => lista().find(l => l.id === sel) || null;
    function dicHtml(l) { const q = chave(busca), D = l.dic.filter(d => !q || chave(d.p + ' ' + d.t).includes(q)).sort((a, b) => a.p.localeCompare(b.p)); return D.length ? `<div class="lg-dic">${D.map(d => `<div class="lg-par"><input data-lgd="p" data-id="${esc(d.id)}" value="${esc(d.p)}" aria-label="Português" maxlength="60"><input data-lgd="t" data-id="${esc(d.id)}" value="${esc(d.t)}" aria-label="Na língua" placeholder="${esc(inventar(l, d.p || 'x'))}" maxlength="60"><button type="button" class="bi-mini" data-lg="dicdel" data-id="${esc(d.id)}" aria-label="Apagar a palavra ${esc(d.p)}">×</button></div>`).join('')}</div>` : `<p class="hint">${l.dic.length ? 'Nada encontrado.' : 'Nenhuma palavra ainda. O que não está aqui é inventado na hora, sempre do mesmo jeito.'}</p>`; }
    const saida = (l) => { const t = traduzir(l, texto); return texto.trim() ? `<p class="lg-saida">${esc(t)}</p><div class="lg-papel">${escritaSvg(l, t)}</div><div class="cl-row"><button type="button" class="btn" data-lg="handout">✉ Fazer um handout</button><button type="button" class="btn ghost" data-lg="baixar">⬇ Baixar no alfabeto</button></div>` : '<p class="hint">Escreva acima para ver na língua.</p>'; };
    function editor(l) {
        return `<div class="mcard mu-form lg-ed"><div class="ho-dois"><label>Nome<input data-lgf="nome" value="${esc(l.nome)}" maxlength="40"></label><label>Como soa<select data-lgf="som">${Object.entries(SONS).map(([k, s]) => `<option value="${k}" ${k === l.som ? 'selected' : ''}>${s.n}</option>`).join('')}</select></label></div>
      ${l.som === 'propria' ? `<label>Sílabas, separadas por espaço<input data-lgf="sil" value="${esc(l.sil)}" maxlength="400" placeholder="ka tor mi shen lo"></label>` : ''}<div class="cl-row"><button type="button" class="btn ghost sm" data-lg="semente">🎲 Outras palavras e outro alfabeto</button></div>
      <label>Traduzir do português<textarea id="lgTexto" rows="3" maxlength="6000" placeholder="Ex.: A porta só abre na lua cheia.">${esc(texto)}</textarea></label><div id="lgSaida">${saida(l)}</div>
      <h3>Alfabeto</h3><div class="lg-alfa">${[...LETRAS].map(c => `<span><svg viewBox="0 0 16 20" aria-hidden="true"><path d="${desenho(l, c)}"/></svg><small>${c}</small></span>`).join('')}</div>
      <h3>Dicionário <small>${l.dic.length}</small></h3><div class="lg-par lg-nova"><input id="lgP" placeholder="Português" aria-label="Palavra em português" maxlength="60"><input id="lgT" placeholder="Vazio: o app inventa" aria-label="Palavra na língua" maxlength="60"><button type="button" class="btn sm" data-lg="dicadd">＋</button></div>${l.dic.length > 8 ? `<input type="search" id="lgBusca" value="${esc(busca)}" placeholder="Buscar no dicionário" aria-label="Buscar no dicionário">` : ''}<div id="lgDic">${dicHtml(l)}</div>
      <label>Anotações: gramática, quem fala, saudações<textarea data-lgf="notas" rows="4" maxlength="8000">${esc(l.notas)}</textarea></label></div>`;
    }
    function secao() {
        const S = lista(), l = atual();
        return `<section class="block pf-sec"><header><h2>Línguas do mundo</h2><span class="sum"><button type="button" class="btn primary" data-lg="nova">＋ Nova língua</button></span></header><p class="hint">Invente como a língua soa, guarde palavras e use nos handouts. Para o personagem ler, ponha a perícia de língua com este nome na ficha, ou marque “lê” ao mostrar.</p>
      ${S.length ? `<div class="ars-lib">${S.map(x => `<div class="ars-row${x.id === sel ? ' ho-on' : ''}"><div><b>${esc(x.nome || 'Sem nome')}</b><small>${esc(traduzir(x, 'bem vindo viajante'))} · ${x.dic.length} palavra${x.dic.length === 1 ? '' : 's'}</small></div><span class="ars-btns"><button type="button" class="btn ghost" data-lg="abrir" data-id="${esc(x.id)}">${x.id === sel ? 'Fechar' : '✎ Editar'}</button><button type="button" class="btn ghost" data-lg="apagar" data-id="${esc(x.id)}">Apagar</button></span></div>`).join('')}</div>` : ''}${l ? editor(l) : ''}</section>`;
    }
    const pintar = () => { const p = document.querySelector('#sessionView .ctl-panel[data-panel="linguas"]'); if (p && papel !== 'jogador')
        p.innerHTML = secao(); };
    const verSaida = () => { const l = atual(), s = $('lgSaida'); if (l && s)
        s.innerHTML = saida(l); };
    const _rs = renderSession;
    // @ts-expect-error A função original é trocada de propósito por uma versão ampliada.
    renderSession = function () { _rs(); pintar(); };
    const semente = () => Math.floor(Math.random() * 2147483647) + 1;
    document.addEventListener('click', ev => {
        const b = ev.target.closest('[data-lg]');
        if (!b || papel === 'jogador')
            return;
        const a = b.dataset.lg, id = b.dataset.id, l = atual();
        if (a === 'nova') {
            const n = { id: uid(), nome: '', som: 'suave', sil: '', sem: semente(), dic: [], notas: '' };
            lista().push(n);
            sel = n.id;
            texto = '';
            saveSession();
            pintar();
            const i = document.querySelector('[data-lgf="nome"]');
            if (i)
                i.focus();
        }
        else if (a === 'abrir') {
            sel = sel === id ? null : id;
            busca = '';
            pintar();
        }
        else if (a === 'apagar') {
            if (!armed(b, 'Confirmar'))
                return;
            masterProfile().linguas = lista().filter(x => x.id !== id);
            if (sel === id)
                sel = null;
            saveSession();
            pintar();
            toast('Foi para a lixeira.');
        }
        else if (!l)
            return;
        else if (a === 'semente') {
            if (!armed(b, 'As palavras inventadas mudam. Trocar?'))
                return;
            l.sem = semente();
            saveSession();
            pintar();
        }
        else if (a === 'dicadd') {
            const p = $('lgP').value.trim(), t = $('lgT').value.trim();
            if (!p) {
                toast('Escreva a palavra em português.');
                return;
            }
            if (l.dic.some(d => chave(d.p) === chave(p))) {
                toast('Essa palavra já está no dicionário.');
                return;
            }
            l.dic.push({ id: uid(), p, t: t || inventar(l, p) });
            saveSession();
            pintar();
            $('lgP').focus();
        }
        else if (a === 'dicdel') {
            l.dic = l.dic.filter(d => d.id !== id);
            saveSession();
            pintar();
        }
        else if (a === 'baixar')
            baixar(escritaSvg(l, traduzir(l, texto)), l.nome || 'lingua');
        else if (a === 'handout') {
            if (!l.nome.trim()) {
                toast('Dê um nome à língua antes.');
                return;
            }
            if (typeof Handouts === 'undefined' || !Handouts)
                return;
            sessionState.master.ctab = 'handouts';
            Handouts.criar({ nome: 'Texto em ' + l.nome, titulo: '', texto, ass: '', lingua: l.nome.trim() });
            renderSession();
            toast('Handout criado. Quem não lê a língua vê as palavras dela.');
        }
    });
    function campo(ev) {
        const el = ev.target, d = el.dataset || {}, l = atual();
        if (!l || papel === 'jogador')
            return;
        if (el.id === 'lgTexto') {
            if (texto === el.value)
                return;
            texto = el.value;
            verSaida();
        }
        else if (el.id === 'lgBusca') {
            if (busca === el.value)
                return;
            busca = el.value;
            $('lgDic').innerHTML = dicHtml(l);
        }
        else if (d.lgd) {
            const x = l.dic.find(y => y.id === d.id);
            if (x && x[d.lgd] !== el.value) {
                x[d.lgd] = el.value;
                saveSession();
                verSaida();
            }
        }
        else if (d.lgf) {
            if (l[d.lgf] === el.value)
                return;
            l[d.lgf] = el.value;
            saveSession();
            if (d.lgf === 'som')
                pintar();
            else if (d.lgf === 'sil')
                verSaida();
            else if (d.lgf === 'nome') {
                const n = document.querySelector('#sessionView [data-panel="linguas"] .ho-on b');
                if (n)
                    n.textContent = el.value || 'Sem nome';
            }
        }
    }
    document.addEventListener('input', campo);
    document.addEventListener('change', campo);
    document.addEventListener('keydown', ev => { if (ev.key === 'Enter' && ['lgP', 'lgT'].includes(ev.target.id)) {
        ev.preventDefault();
        const b = document.querySelector('[data-lg="dicadd"]');
        if (b)
            b.click();
    } });
    const porNome = n => { const k = chave(String(n || '').replace(/\(.*?\)/g, '')); return k ? lista().find(l => chave(l.nome) === k) || null : null; };
    return { nomes: () => lista().map(l => l.nome.trim()).filter(Boolean), tradutor: (n) => { const l = porNome(n); return l ? (t) => traduzir(l, t) : null; }, traduzir, escritaSvg };
})();
