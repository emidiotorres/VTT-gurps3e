"use strict";
/* Rolador de dados 3D */
/* ==========================================================================
   ROLADOR DE DADOS 3D (d6 em CSS 3D, sem bibliotecas)
   ========================================================================== */
const PIPS = { 1: [5], 2: [3, 7], 3: [3, 5, 7], 4: [1, 3, 7, 9], 5: [1, 3, 5, 7, 9], 6: [1, 3, 4, 6, 7, 9] };
const FACE_ROT = { 1: [0, 0], 2: [0, -90], 3: [-90, 0], 4: [90, 0], 5: [0, 90], 6: [0, 180] };
const DiceTray = {
    mod: 0, keep: false, dice: [], busy: null, hist: [],
    init() {
        const hk = 'gurps3e.rolls.v1';
        try {
            this.hist = JSON.parse(localStorage.getItem(hk)) || [];
        }
        catch (e) {
            this.hist = [];
        }
        this.saveHist = () => { try {
            localStorage.setItem(hk, JSON.stringify(this.hist.slice(0, 40)));
        }
        catch (e) { } };
        const root = $('diceTray');
        root.innerHTML = `
      <div class="tray" aria-hidden="true"><div class="tray-dice" id="trayDice"></div><div class="tray-idle" id="trayIdle">Clique em um atributo, perícia, defesa ou dano para rolar</div></div>
      <div class="roll-result" id="rollResult" role="status" aria-live="polite"><div class="rr-what">Nenhuma rolagem ainda.</div></div>
      <div class="mod-row"><span>Modificador do teste</span>
        <span class="stepper sm"><button type="button" data-dice="mod" data-n="-1" aria-label="Menos 1">−</button><output id="diceMod">0</output><button type="button" data-dice="mod" data-n="1" aria-label="Mais 1">+</button></span>
        <label><input type="checkbox" id="diceKeep"> manter</label></div>
      <div class="dice-ctl">
        <button type="button" class="main" data-dice="roll" data-e="3d6">Rolar 3d6</button>
        <button type="button" data-dice="roll" data-e="1d6">1d</button>
        <button type="button" data-dice="roll" data-e="2d6">2d</button></div>
      <div class="dice-custom"><input type="text" id="diceExpr" placeholder="Ex.: 2d+1 ou teste 14" aria-label="Expressão de dados"><button type="button" class="btn" data-dice="expr">Rolar</button></div>
      <ul class="history" id="rollHist"></ul>`;
        this.renderHist();
        root.addEventListener('click', e => {
            const b = e.target.closest('[data-dice]');
            if (!b)
                return;
            const a = b.dataset.dice;
            if (a === 'mod') {
                this.mod = Math.max(-15, Math.min(15, this.mod + (+b.dataset.n)));
                this.showMod();
            }
            else if (a === 'roll')
                this.damage(b.dataset.e.replace('d6', 'D'), 'Rolagem livre ' + b.dataset.e);
            else if (a === 'expr')
                this.expr();
        });
        $('diceKeep').addEventListener('change', e => { this.keep = e.target.checked; });
        $('diceExpr').addEventListener('keydown', e => { if (e.key === 'Enter') {
            e.preventDefault();
            this.expr();
        } });
    },
    showMod() { const o = $('diceMod'); if (o)
        o.textContent = this.mod > 0 ? '+' + this.mod : String(this.mod); },
    expr() {
        const raw = ($('diceExpr').value || '').trim();
        if (!raw)
            return;
        const t = /^(?:teste|nh|vs)?\s*(\d{1,2})$/i.exec(raw);
        if (t) {
            this.test('Teste contra ' + t[1], +t[1]);
            return;
        }
        if (!this.parse(raw)) {
            toast('Use algo como 3d, 2d+1, 1d-2 ou um número para testar (ex.: 14).');
            return;
        }
        this.damage(raw, 'Rolagem ' + raw);
    },
    parse(e) {
        const m = /^\s*(\d{0,2})\s*[dD]6?\s*(?:([+\-−])\s*(\d{1,3}))?\s*$/.exec(String(e).replace('−', '-'));
        if (!m)
            return null;
        const n = Math.max(1, Math.min(12, +(m[1] || 1)));
        return { n, mod: m[2] ? (m[2] === '+' ? 1 : -1) * +m[3] : 0 };
    },
    ensureDice(n) {
        const box = $('trayDice');
        if (!box)
            return [];
        if (this.dice.length !== n) {
            box.innerHTML = '';
            this.dice = [];
            const scale = n <= 3 ? 1 : n <= 5 ? .72 : .58;
            box.style.gap = (n <= 3 ? 30 : 14) + 'px';
            for (let i = 0; i < n; i++) {
                const slot = document.createElement('div');
                slot.style.transform = `scale(${scale})`;
                slot.innerHTML = `<div class="die-wrap"><div class="die-shadow"></div><div class="die"><b class="die-core cx"></b><b class="die-core cy"></b><b class="die-core"></b>${[1, 2, 3, 4, 5, 6].map(f => `<div class="face f${f}">${PIPS[f].map(p => `<i class="p${p}"></i>`).join('')}</div>`).join('')}</div><div class="face die-flat"></div></div>`;
                box.appendChild(slot);
                this.dice.push({ wrap: slot.firstElementChild, die: slot.querySelector('.die'), flat: slot.querySelector('.die-flat'), tx: 0, ty: 0 });
            }
        }
        return this.dice;
    },
    throwDice(values) {
        const idle = $('trayIdle');
        if (idle)
            idle.hidden = true;
        const ds = this.ensureDice(values.length);
        ds.forEach((d, i) => {
            const [rx, ry] = FACE_ROT[values[i]];
            d.tx += 2 + Math.floor(Math.random() * 3);
            d.ty += 2 + Math.floor(Math.random() * 3);
            d.die.style.transform = `rotateX(${rx + 360 * d.tx}deg) rotateY(${ry + 360 * d.ty}deg)`;
            d.wrap.style.setProperty('--fx', (Math.random() < .5 ? -1 : 1) * (100 + Math.random() * 80) + 'px');
            d.flat.className = 'face die-flat f' + values[i];
            d.flat.innerHTML = PIPS[values[i]].map(p => `<i class="p${p}"></i>`).join('');
            d.wrap.classList.remove('thrown', 'landed');
            void d.wrap.offsetWidth;
            d.wrap.classList.add('thrown');
        });
        // v1.1: ao parar, mostra a face do resultado em 2D. Assim o valor aparece mesmo em navegadores que não montam o cubo 3D.
        clearTimeout(this.landT);
        const reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
        this.landT = setTimeout(() => ds.forEach(d => d.wrap.classList.add('landed')), reduce ? 0 : 1150);
    },
    rollN(n) { const v = []; const a = new Uint32Array(n); (window.crypto || {}).getRandomValues ? crypto.getRandomValues(a) : a.forEach((x, i) => a[i] = Math.random() * 1e9); for (let i = 0; i < n; i++)
        v.push(1 + (a[i] % 6)); return v; },
    reveal(html, entry) {
        const box = $('rollResult');
        if (!box)
            return;
        box.classList.add('pending');
        box.innerHTML = html;
        clearTimeout(this.busy);
        const reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
        this.busy = setTimeout(() => { box.classList.remove('pending'); this.hist.unshift(entry); this.hist = this.hist.slice(0, 40); this.saveHist(); this.renderHist(); }, reduce ? 0 : 1100);
    },
    test(label, nh, who) {
        const eff = nh + this.mod, v = this.rollN(3), r = v[0] + v[1] + v[2];
        let cls, txt;
        if (r <= 4 || (r === 5 && eff >= 15) || (r === 6 && eff >= 16)) {
            cls = 'crit-ok';
            txt = 'Sucesso decisivo';
        }
        else if (r === 18 || (r === 17 && eff <= 15) || r - eff >= 10) {
            cls = 'crit-fail';
            txt = 'Falha crítica';
        }
        else if (r === 17 || r > eff) {
            cls = 'fail';
            txt = 'Falha';
        }
        else {
            cls = 'ok';
            txt = 'Sucesso';
        }
        const margin = eff - r;
        const what = (who ? who + ': ' : '') + label;
        this.throwDice(v);
        this.reveal(`<div class="rr-what">${esc(what)} · NH ${nh}${this.mod ? ` ${this.mod > 0 ? '+' : '−'} ${Math.abs(this.mod)} = <b>${eff}</b>` : ''}</div>
      <div class="rr-main"><span class="rr-total">${r}</span><span class="rr-verdict ${cls}">${txt}</span></div>
      <div class="rr-detail">Dados ${v.join(' + ')} · ${margin >= 0 ? 'margem de sucesso ' + margin : 'errou por ' + (-margin)}</div>`, { t: Date.now(), r, what: what + ' (NH ' + eff + ')', cls, v: txt });
        if (!this.keep && this.mod) {
            this.mod = 0;
            this.showMod();
        }
        return { r, eff, cls, txt };
    },
    damage(expr, label, type, who) {
        const p = this.parse(expr);
        if (!p) {
            toast(expr === '—' ? 'Dano especial: veja a nota da criatura e o livro.' : 'Não entendi o dano ' + expr + '.');
            return;
        }
        const v = this.rollN(p.n), sum = v.reduce((a, b) => a + b, 0);
        const min = type ? (/cont/.test(type) ? 0 : 1) : 0;
        const total = Math.max(min, sum + p.mod);
        const what = (who ? who + ': ' : '') + label;
        this.throwDice(v);
        this.reveal(`<div class="rr-what">${esc(what)}${type ? ' · ' + esc(type) : ''}</div>
      <div class="rr-main"><span class="rr-total">${total}</span>${type ? '<span class="rr-detail">de dano</span>' : ''}</div>
      <div class="rr-detail">${p.n}D${p.mod ? (p.mod > 0 ? '+' : '−') + Math.abs(p.mod) : ''}: ${v.join(' + ')}${p.mod ? ` ${p.mod > 0 ? '+' : '−'} ${Math.abs(p.mod)}` : ''}${total !== sum + p.mod ? ` (mínimo ${min})` : ''}</div>`, { t: Date.now(), r: total, what: what + ' [' + v.join(',') + ']', cls: '', v: type ? 'dano' : '' });
        return { total, sum, v, p };
    },
    renderHist() {
        const ul = $('rollHist');
        if (!ul)
            return;
        ul.innerHTML = this.hist.map(h => `<li><b>${h.r}</b><span>${esc(h.what)}</span>${h.v ? `<em class="${h.cls}">${esc(h.v)}</em>` : ''}<time>${new Date(h.t).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}</time></li>`).join('') || '';
    }
};
DiceTray.init();
const TRAY = $('diceTray');
/* Botão flutuante: abre os dados em qualquer tela */
$('fabDice').addEventListener('click', () => { const d = $('diceDialog'); $('diceHolder').appendChild(TRAY); if (d.showModal)
    d.showModal();
else
    d.setAttribute('open', ''); });
$('diceClose').addEventListener('click', () => { const d = $('diceDialog'); if (d.close)
    d.close();
else
    d.removeAttribute('open'); });
document.addEventListener('click', e => {
    const b = e.target.closest('[data-roll]');
    if (!b)
        return;
    if (b.dataset.roll === 'test')
        DiceTray.test(b.dataset.l, +b.dataset.n, b.dataset.who);
    else
        DiceTray.damage(b.dataset.e, b.dataset.l, b.dataset.t, b.dataset.who);
});
