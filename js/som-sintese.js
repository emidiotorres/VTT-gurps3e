"use strict";
/* Os sons da mesa são feitos aqui, por conta, com o áudio do navegador: não há arquivo para baixar nem licença de terceiros.
   Cada ambiente é desenhado uma vez num trecho de uns 28 segundos, com o fim emendado no começo, e depois só repete (gasta pouca bateria).
   SomSintese.fazer(chave) devolve o trecho pronto; quem toca é sons.ts. */
const SomSintese = (function () {
    const SR = 32000;
    const al = (a, b) => a + Math.random() * (b - a);
    const um = (L) => L[Math.floor(Math.random() * L.length)];
    class Estudio {
        c;
        T;
        saida;
        sala;
        ruidos = {};
        constructor(dur) {
            this.T = dur;
            this.c = new OfflineAudioContext(2, Math.ceil(dur * SR), SR);
            this.saida = this.c.createGain();
            this.saida.connect(this.c.destination);
            this.sala = null;
        }
        /** Liga o eco de uma sala; o que for mandado para e.sala volta com reverberação. */
        eco(seg, vol = 1) {
            const n = Math.ceil(seg * SR), b = this.c.createBuffer(2, n, SR);
            for (let ch = 0; ch < 2; ch++) {
                const d = b.getChannelData(ch);
                let lp = 0;
                for (let i = 0; i < n; i++) {
                    const k = i / n;
                    lp += ((Math.random() * 2 - 1) - lp) * (.7 - .55 * k);
                    d[i] = lp * Math.pow(1 - k, 2.6);
                }
            }
            const cv = this.c.createConvolver();
            cv.buffer = b;
            this.sala = this.ganho(vol, cv);
            cv.connect(this.saida);
        }
        ganho(v, para = this.saida) { const g = this.c.createGain(); g.gain.value = v; g.connect(para); return g; }
        filtro(tipo, f, q, para) { const b = this.c.createBiquadFilter(); b.type = tipo; b.frequency.value = f; b.Q.value = q; b.connect(para); return b; }
        lado(p, para = this.saida) { const s = this.c.createStereoPanner(); s.pan.value = p; s.connect(para); return s; }
        ruido(tipo, para, t = 0, dur = this.T) {
            let b = this.ruidos[tipo];
            if (!b) {
                const n = SR * 9;
                b = this.ruidos[tipo] = this.c.createBuffer(2, n, SR);
                for (let ch = 0; ch < 2; ch++) {
                    const d = b.getChannelData(ch);
                    let a0 = 0, a1 = 0, a2 = 0, m = 0;
                    for (let i = 0; i < n; i++) {
                        const w = Math.random() * 2 - 1;
                        if (tipo === 'branco')
                            d[i] = w;
                        else if (tipo === 'rosa') {
                            a0 = .99765 * a0 + w * .099046;
                            a1 = .963 * a1 + w * .2965164;
                            a2 = .57 * a2 + w * 1.0526913;
                            d[i] = (a0 + a1 + a2 + w * .1848) * .2;
                        }
                        else {
                            m = (m + .02 * w) / 1.02;
                            d[i] = m * 3.5;
                        }
                    }
                }
            }
            const s = this.c.createBufferSource();
            s.buffer = b;
            s.loop = true;
            s.connect(para);
            s.start(t, al(0, 8));
            s.stop(t + dur);
            return s;
        }
        onda(tipo, f, para, t = 0, dur = this.T) { const o = this.c.createOscillator(); o.type = tipo; o.frequency.value = f; o.connect(para); o.start(t); o.stop(t + dur); return o; }
        /** Volume que sobe em a segundos e some em d. */
        golpe(v, t, a, d, para = this.saida) {
            const g = this.c.createGain();
            g.gain.setValueAtTime(0, t);
            g.gain.linearRampToValueAtTime(v, t + a);
            g.gain.setTargetAtTime(0, t + a, d / 4);
            g.connect(para);
            return g;
        }
        /** Faz um valor passear entre a e b, sem pressa. */
        passeio(p, a, b, passo) { p.setValueAtTime(al(a, b), 0); for (let t = passo; t < this.T + passo; t += passo * al(.7, 1.3))
            p.linearRampToValueAtTime(al(a, b), t); }
        espalhar(porSeg, f) { for (let t = al(0, 1 / porSeg); t < this.T; t += -Math.log(1 - Math.random()) / porSeg)
            f(t); }
        /** Batida de metal: parciais que não combinam entre si. */
        metal(t, f, v, d, para) {
            const n = Math.ceil(d * 1.6 * SR), b = this.c.createBuffer(1, n, SR), x = b.getChannelData(0); // feito na mão: bem mais leve que um oscilador por parcial
            [1, 1.41, 1.93, 2.62, 3.37, 4.18].forEach((k, i) => { const w = 2 * Math.PI * f * k * al(.985, 1.015) / SR, q = d / (1 + i * .35) / 4 * SR, a = v / (1 + i * .55); if (w < 2.8)
                for (let j = 0; j < n; j++)
                    x[j] += a * Math.sin(w * j) * Math.exp(-j / q); });
            let u = 0;
            for (let j = 0; j < SR * .1 && j < n; j++) {
                const r = Math.random() * 2 - 1;
                x[j] += (r - u) * v * .7 * Math.exp(-j / (.0125 * SR));
                u = r;
            }
            const s = this.c.createBufferSource();
            s.buffer = b;
            s.connect(para);
            s.start(t);
        }
        tambor(t, f, v, para, d = .7) {
            const o = this.onda('sine', f, this.golpe(v, t, .003, d, para), t, d * 1.8);
            o.frequency.setValueAtTime(f * 1.9, t);
            o.frequency.exponentialRampToValueAtTime(f, t + .07);
            this.onda('triangle', f * 2.1, this.golpe(v * .3, t, .002, d * .4, para), t, d); // para o grave existir também na caixa do celular
            this.ruido('marrom', this.filtro('lowpass', 900, .5, this.golpe(v * .8, t, .002, .09, para)), t, .25);
        }
        /** Corda dedilhada (Karplus-Strong). */
        corda(t, f, v, para, d = 2.4) {
            const n = Math.ceil(d * SR), b = this.c.createBuffer(1, n, SR), x = b.getChannelData(0), N = SR / f - .5, M = Math.floor(N), fr = N - M;
            let lp = 0;
            for (let i = 0; i < n; i++) {
                if (i <= M + 1) {
                    lp += ((Math.random() * 2 - 1) - lp) * .55;
                    x[i] = lp;
                }
                else {
                    const y = i - M, a = x[y] * (1 - fr) + x[y - 1] * fr, c = y > 1 ? x[y - 1] * (1 - fr) + x[y - 2] * fr : 0;
                    x[i] = .9965 * (.5 * a + .5 * c);
                }
            }
            const m = Math.floor(n * .25);
            for (let i = 0; i < m; i++)
                x[n - 1 - i] *= i / m; // sem estalo no fim
            const s = this.c.createBufferSource();
            s.buffer = b;
            s.connect(this.ganho(v, para));
            s.start(t);
        }
        /** Uma voz sem palavras, só o timbre. Devolve a função que marca cada sílaba, sempre em ordem de tempo. */
        voz(para) {
            const g = this.ganho(0, para), g2 = this.ganho(.5, g), o = this.c.createOscillator(), A = this.filtro('bandpass', 600, 5, g), B = this.filtro('bandpass', 1300, 7, g2);
            o.type = 'sawtooth';
            o.connect(A);
            o.connect(B);
            o.start(0);
            g.gain.setValueAtTime(0, 0);
            return (t, f, v, d) => {
                const [a, b] = um([[700, 1150], [480, 1750], [320, 2100], [500, 900], [350, 750]]);
                A.frequency.setTargetAtTime(a, t, .015);
                B.frequency.setTargetAtTime(b, t, .015);
                o.frequency.setTargetAtTime(f * al(.97, 1.1), t, .01);
                o.frequency.setTargetAtTime(f * al(.85, .98), t + d * .4, d * .5);
                g.gain.setTargetAtTime(v, t, d * .15);
                g.gain.setTargetAtTime(0, t + d * .7, d * .25);
            };
        }
    }
    /* ---------- Ambientes: tocam sem parar ---------- */
    const brisa = (e, v, a = 220, b = 700) => [-.6, .6].forEach(p => { const g = e.ganho(0, e.lado(p)), f = e.filtro('bandpass', 400, .9, g); e.passeio(g.gain, v * .35, v, 2.2); e.passeio(f.frequency, a, b, 1.9); e.ruido('rosa', f); });
    const AMBIENTES = {
        chuva: { n: 'Chuva', i: '🌧', dur: 28, rms: .075, f(e) {
                const g = e.ganho(.5);
                e.passeio(g.gain, .4, .55, 3);
                e.ruido('rosa', e.filtro('highpass', 500, .4, e.filtro('lowpass', 7500, .4, g)));
                e.ruido('marrom', e.filtro('lowpass', 240, .5, e.ganho(.35)));
                const P = [-.8, -.3, .3, .8].map(p => e.lado(p));
                e.espalhar(16, t => { const f = al(900, 3600), o = e.onda('sine', f, e.golpe(al(.02, .09), t, .002, al(.02, .06), um(P)), t, .1); o.frequency.exponentialRampToValueAtTime(f * 1.5, t + .05); });
            } },
        vento: { n: 'Vento', i: '💨', dur: 28, rms: .07, f(e) {
                brisa(e, .9, 180, 620);
                const g = e.ganho(0), f = e.filtro('bandpass', 800, 9, g);
                e.passeio(g.gain, 0, .5, 2.6);
                e.passeio(f.frequency, 480, 1150, 1.7);
                e.ruido('rosa', f);
            } },
        fogueira: { n: 'Fogueira', i: '🔥', dur: 26, rms: .05, f(e) {
                const g = e.ganho(.5);
                e.passeio(g.gain, .15, .32, .5);
                e.ruido('marrom', e.filtro('lowpass', 420, .4, g));
                e.ruido('rosa', e.filtro('bandpass', 1400, .5, e.ganho(.05)));
                const P = [-.4, 0, .4].map(p => e.lado(p));
                e.espalhar(2.4, t0 => { const n = Math.ceil(al(1, 6)); let t = t0; for (let i = 0; i < n; i++) {
                    e.ruido('branco', e.filtro('bandpass', al(1200, 5200), 1.4, e.golpe(al(.08, .7), t, .0008, al(.006, .03), um(P))), t, .06);
                    t += al(.015, .14);
                } });
                e.espalhar(.25, t => e.ruido('marrom', e.filtro('lowpass', 1500, .8, e.golpe(1.4, t, .002, .09, um(P))), t, .2));
            } },
        taverna: { n: 'Taverna', i: '🍺', dur: 28, rms: .06, f(e) {
                e.eco(1.1, .5);
                e.ruido('rosa', e.filtro('bandpass', 450, .6, e.ganho(.12)));
                for (let k = 0; k < 11; k++) {
                    const p = e.lado(al(-.9, .9)), l = e.filtro('lowpass', al(1300, 3000), .5, p), s = e.ganho(.7, e.sala);
                    p.connect(s);
                    const f = k % 3 ? al(88, 140) : al(165, 235), v = al(.05, .13), fala = e.voz(l);
                    for (let t = al(0, 3); t < e.T - 1;) {
                        const n = Math.ceil(al(3, 14));
                        for (let i = 0; i < n && t < e.T - 1; i++) {
                            const d = al(.07, .16);
                            fala(t, f * al(.92, 1.12), v * al(.5, 1), d);
                            t += d + al(.03, .1);
                        }
                        t += al(.5, 3.2);
                    }
                }
                e.espalhar(.55, t => { const p = e.lado(al(-.8, .8)); p.connect(e.sala); e.metal(t, al(1700, 2900), al(.02, .06), al(.12, .35), p); });
                e.espalhar(.4, t => { const p = e.lado(al(-.8, .8)); p.connect(e.sala); e.tambor(t, al(90, 150), al(.05, .16), p, .12); });
            } },
        floresta: { n: 'Floresta', i: '🌲', dur: 28, rms: .045, f(e) {
                e.eco(1.6, .35);
                brisa(e, .3, 300, 900);
                const g = e.ganho(.05);
                e.passeio(g.gain, .015, .07, 1.8);
                e.ruido('branco', e.filtro('highpass', 3500, .4, g));
                const aves = [{ f: 3100, n: [2, 4], d: .09, s: 1.35 }, { f: 4300, n: [4, 9], d: .05, s: .8 }, { f: 2300, n: [2, 3], d: .2, s: .82 }, { f: 3700, n: [1, 3], d: .14, s: 1.2 }];
                aves.forEach((a, i) => {
                    const p = e.lado([-.7, .5, .1, .85][i]);
                    p.connect(e.sala);
                    e.espalhar(.24, t0 => {
                        let t = t0;
                        const n = Math.ceil(al(a.n[0], a.n[1])), v = al(.03, .11);
                        for (let k = 0; k < n; k++) {
                            const f = a.f * al(.95, 1.06), o = e.onda('sine', f, e.golpe(v, t, a.d * .3, a.d * 1.4, p), t, a.d * 2.4);
                            o.frequency.setValueAtTime(f, t);
                            o.frequency.exponentialRampToValueAtTime(f * a.s, t + a.d);
                            t += a.d * al(1.5, 2.3);
                        }
                    });
                });
            } },
        noite: { n: 'Noite', i: '🌙', dur: 28, rms: .035, f(e) {
                e.eco(2, .5);
                brisa(e, .22, 160, 420);
                [[-.7, 4100, .62, .05], [.6, 4550, .81, .035], [.1, 3750, 1.13, .025]].forEach(([p, f, passo, v]) => { const l = e.lado(p); for (let t = al(0, .5); t < e.T; t += passo * al(.96, 1.05))
                    for (let k = 0; k < 3; k++)
                        e.onda('sine', f, e.golpe(v, t + k * .045, .008, .035, l), t + k * .045, .06); });
                const c = e.lado(-.35);
                c.connect(e.sala);
                [al(4, 8), al(17, 22)].forEach(t0 => [[0, .22], [.45, .16], [.68, .5]].forEach(([dt, d]) => { const o = e.onda('sine', 370, e.golpe(.11, t0 + dt, .05, d * 1.6, c), t0 + dt, d * 2.4); o.frequency.linearRampToValueAtTime(330, t0 + dt + d * 1.5); }));
            } },
        mar: { n: 'Mar', i: '🌊', dur: 32, rms: .07, f(e) {
                e.ruido('marrom', e.filtro('lowpass', 200, .5, e.ganho(.35)));
                [[-.5, 0], [.5, 3.6], [0, 6.1]].forEach(([p, ini]) => {
                    const g = e.ganho(.03, e.lado(p)), f = e.filtro('lowpass', 500, .3, g);
                    g.gain.setValueAtTime(.03, 0);
                    f.frequency.setValueAtTime(500, 0);
                    for (let t = ini; t < e.T; t += al(7.4, 9.2)) {
                        const v = al(.45, .85);
                        g.gain.setTargetAtTime(v, t, .9);
                        f.frequency.setTargetAtTime(al(2600, 5200), t, 1);
                        g.gain.setTargetAtTime(.03, t + 2.6, 1.3);
                        f.frequency.setTargetAtTime(500, t + 2.6, 1.1);
                    }
                    e.ruido('rosa', f);
                });
            } },
        masmorra: { n: 'Masmorra', i: '🕯', dur: 30, rms: .05, f(e) {
                e.eco(4, .9);
                const g = e.ganho(.55);
                e.passeio(g.gain, .35, .6, 3);
                e.ruido('marrom', e.filtro('lowpass', 130, 1, g));
                [55, 55.4, 82.1].forEach((f, i) => { const v = e.ganho(.05); e.passeio(v.gain, .01, .07, 4 + i); e.onda('sine', f, v); });
                const s = e.ganho(0), b = e.filtro('bandpass', 500, 6, s);
                e.passeio(s.gain, 0, .13, 3);
                e.passeio(b.frequency, 300, 700, 3);
                e.ruido('rosa', b);
                e.espalhar(.55, t => { const p = e.lado(al(-.8, .8), e.ganho(.4)); p.connect(e.sala); const f = al(750, 1500), o = e.onda('sine', f, e.golpe(al(.08, .24), t, .002, .08, p), t, .15); o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * 1.7, t + .06); });
                e.espalhar(.1, t => { for (let i = 0; i < 4; i++)
                    e.metal(t + i * al(.08, .15), al(700, 1300), al(.01, .03), .25, e.sala); });
            } },
        batalha: { n: 'Batalha', i: '⚔', dur: 28, rms: .075, f(e) {
                e.eco(1.5, .5);
                const g = e.ganho(.4);
                e.passeio(g.gain, .25, .5, 1.5);
                e.ruido('marrom', e.filtro('lowpass', 260, .5, g));
                e.espalhar(3, t => { const p = e.lado(al(-.95, .95)); p.connect(e.sala); e.metal(t, al(900, 2300), al(.02, .1), al(.12, .45), p); });
                for (let k = 0; k < 9; k++) {
                    const p = e.lado(al(-.9, .9), e.ganho(.6));
                    p.connect(e.sala);
                    const grito = e.voz(p);
                    for (let t = al(0, 3); t < e.T - 1; t += al(1.2, 4.5)) {
                        const f = al(170, 300), n = Math.ceil(al(0, 2));
                        for (let i = 0; i < n; i++)
                            grito(t + i * .3, f * (1 - i * .08), al(.1, .26), al(.16, .28));
                    }
                }
                e.espalhar(1.1, t => e.tambor(t, al(55, 90), al(.12, .4), e.lado(al(-.6, .6)), .25));
            } },
        /* ---- com melodia ou ritmo: o fim soa por cima do começo ---- */
        alaude: { n: 'Alaúde', i: '🎵', dur: 32, cauda: 3, soma: true, rms: .05, f(e) {
                e.eco(1.4, .3);
                const p = e.lado(-.1, e.filtro('lowpass', 4200, .4, e.saida));
                p.connect(e.sala);
                const q = 32 / 64, nota = n => 146.83 * Math.pow(2, n / 12);
                const baixo = [0, -2, 3, -2, 0, 5, -2, 0], esc = [0, 2, 3, 5, 7, 9, 10, 12, 14, 15, 17, 19];
                let g = 7; // ré dórico, compassos de 4 s
                baixo.forEach((b, c) => {
                    const t0 = c * 4;
                    [[0, b - 12], [1.5, b - 5], [2, b], [3.5, b - 5]].forEach(([t, n]) => e.corda(t0 + t, nota(n < -14 ? n + 12 : n), .28, p, 2.8));
                    um([[0, 1, 1.5, 2, 3], [0, .5, 1, 2, 2.5, 3], [0, 1.5, 2, 2.5, 3], [0, .5, 1, 1.5, 2, 3, 3.5]]).forEach((t, i) => { g = Math.max(4, Math.min(11, g + um([-2, -1, -1, 1, 1, 2]))); const n = c === 7 && t >= 2 ? 12 : i ? esc[g] : um([b + 12, b + 7].filter(x => esc.includes(x)).concat(12)); e.corda(t0 + t * (q * 2) + al(0, .012), nota(n), al(.3, .42), p, 2); });
                });
            } },
        tambores: { n: 'Tambores', i: '🥁', dur: 24, cauda: 2, soma: true, rms: .085, f(e) {
                e.eco(1.8, .45);
                const b = 24 / 40; // 100 por minuto, 10 compassos
                for (let c = 0; c < 10; c++) {
                    const t = c * 4 * b, v = (x, f, k, l = 0) => { const p = e.lado(l); p.connect(e.sala); e.tambor(t + x * b, f, k * al(.88, 1.05), p, f < 70 ? .8 : .3); };
                    v(0, 52, .9);
                    v(1.5, 52, .55);
                    v(2, 58, .75);
                    [.5, 1, 2.5, 3, 3.25, 3.5].forEach((x, i) => v(x, 105, i % 2 ? .22 : .3, i % 2 ? .5 : -.5));
                    if (c % 5 === 4)
                        [3.5, 3.625, 3.75, 3.875].forEach(x => v(x, 75, .5, .2));
                }
            } },
        tensao: { n: 'Tensão', i: '👁', dur: 32, cauda: 4, rms: .055, f(e) {
                e.eco(3.5, .6);
                [[73.42, -.5], [73.9, .5], [110.2, 0], [77.8, .2]].forEach(([f, p], i) => { const l = e.lado(p), g = e.ganho(0, l), b = e.filtro('lowpass', 300, 2, g); l.connect(e.sala); e.passeio(g.gain, i === 3 ? 0 : .06, i === 3 ? .09 : .2, 3.5); e.passeio(b.frequency, 160, 620, 4); e.onda('sawtooth', f, b); });
                e.ruido('marrom', e.filtro('lowpass', 90, 1, e.ganho(.5)));
                e.espalhar(.16, t => { const f = um([587, 622, 880, 932]), g = e.golpe(.03, t, 1.4, 5, e.sala); e.onda('sine', f, g, t, 6); e.onda('sine', f * 1.007, g, t, 6); });
            } }
    };
    /* ---------- Efeitos: tocam uma vez ---------- */
    const EFEITOS = {
        trovao: { n: 'Trovão', i: '⚡', dur: 7, rms: .16, f(e) {
                e.eco(3, .5);
                const l = e.filtro('lowpass', 2600, .5, e.saida);
                l.connect(e.sala);
                l.frequency.setValueAtTime(5200, 0);
                l.frequency.exponentialRampToValueAtTime(130, 1.6);
                [0, .09, .16].forEach(t => e.ruido('branco', e.golpe(al(.3, .6), t, .002, .16, l), t, .4));
                [[.05, 1.6, 1.4], [.7, 1.3, 2], [1.7, .9, 2.4], [2.9, .55, 3]].forEach(([t, v, d]) => e.ruido('marrom', e.golpe(v, t, .09, d, l), t, 4));
            } },
        sino: { n: 'Sino', i: '🔔', dur: 6, rms: .09, f(e) { e.eco(2, .3); const s = e.ganho(1); s.connect(e.sala); [[.5, .5, 6], [1, .6, 5], [1.19, .4, 4], [1.5, .25, 3.4], [2, .45, 3], [2.52, .2, 2], [3.01, .16, 1.6], [4.1, .1, 1]].forEach(([k, v, d]) => { e.onda('sine', 262 * k, e.golpe(v, 0, .002, d, s)); e.onda('sine', 262.7 * k, e.golpe(v * .5, 0, .002, d, s)); }); e.ruido('branco', e.filtro('bandpass', 2400, 1, e.golpe(.5, 0, .001, .03, s)), 0, .1); } },
        porta: { n: 'Porta', i: '🚪', dur: 3, rms: .09, f(e) {
                e.eco(1.4, .6);
                const s = e.ganho(1);
                s.connect(e.sala);
                let t = .05;
                while (t < 1.75) {
                    const v = .5 * Math.sin(Math.PI * t / 1.8) * al(.6, 1), f = 520 + 420 * Math.sin(t * 2.4);
                    e.ruido('branco', e.filtro('bandpass', f, 14, e.golpe(v * 2.4, t, .001, .02, s)), t, .05);
                    e.ruido('branco', e.filtro('bandpass', f * 2.7, 16, e.golpe(v * 1.3, t, .001, .014, s)), t, .04);
                    t += 1 / (38 + 55 * Math.sin(Math.PI * t / 1.8) + al(-6, 6));
                }
                e.tambor(2, 72, 1.1, s, .35);
                e.ruido('rosa', e.filtro('lowpass', 1800, .6, e.golpe(1.2, 2, .001, .08, s)), 2, .2);
                e.metal(2.08, 900, .05, .15, s);
            } },
        espada: { n: 'Espadas', i: '🗡', dur: 2.4, rms: .08, f(e) {
                e.eco(1.2, .3);
                const s = e.ganho(1);
                s.connect(e.sala);
                [[0, 1250, .3], [.42, 1520, .22], [.8, 1130, .36]].forEach(([t, f, v]) => e.metal(t, f, v, .7, s));
                const r = e.golpe(.12, .82, .12, .5, s), b = e.filtro('bandpass', 2500, 5, r);
                b.frequency.setValueAtTime(2500, .82);
                b.frequency.linearRampToValueAtTime(5200, 1.25);
                e.ruido('branco', b, .82, .8);
            } },
        flecha: { n: 'Flecha', i: '🏹', dur: 1.4, rms: .07, f(e) {
                const l = e.lado(-.7);
                l.pan.setValueAtTime(-.7, 0);
                l.pan.linearRampToValueAtTime(.4, .45);
                e.corda(0, 98, .5, l, .3);
                const g = e.golpe(.5, .04, .25, .25, l), b = e.filtro('bandpass', 1700, 2.5, g);
                b.frequency.setValueAtTime(1500, 0);
                b.frequency.linearRampToValueAtTime(3600, .42);
                e.ruido('branco', b, .04, .42);
                e.tambor(.47, 150, .8, l, .14);
                for (let i = 0; i < 7; i++)
                    e.onda('triangle', 92, e.golpe(.2 * (1 - i / 7), .5 + i * .035, .004, .03, l), .5 + i * .035, .05);
            } },
        trombeta: { n: 'Trombeta', i: '📯', dur: 4.2, rms: .1, f(e) {
                e.eco(2.4, .5);
                const s = e.ganho(1);
                s.connect(e.sala);
                [[0, 220, .42], [.5, 220, .22], [.76, 329.6, 2]].forEach(([t, f, d]) => [1, 1.004, .5].forEach((k, i) => {
                    const g = e.c.createGain();
                    g.connect(s);
                    g.gain.setValueAtTime(0, t);
                    g.gain.linearRampToValueAtTime(i === 2 ? .12 : .2, t + .06);
                    g.gain.setValueAtTime(i === 2 ? .12 : .2, t + d);
                    g.gain.linearRampToValueAtTime(0, t + d + .12);
                    const b = e.filtro('lowpass', 500, 1.5, g);
                    b.frequency.setValueAtTime(400, t);
                    b.frequency.linearRampToValueAtTime(2200, t + .13);
                    b.frequency.linearRampToValueAtTime(1500, t + d);
                    const o = e.onda('sawtooth', f * k, b, t, d + .15);
                    o.frequency.setValueAtTime(f * k * .96, t);
                    o.frequency.linearRampToValueAtTime(f * k, t + .06);
                }));
            } },
        lobo: { n: 'Uivo', i: '🐺', dur: 5, rms: .08, f(e) {
                e.eco(3.2, 1);
                const s = e.ganho(.6);
                s.connect(e.sala);
                [[0, 1, .5, -.2], [1.1, 1.22, .22, .6]].forEach(([t, k, v, p]) => {
                    const l = e.lado(p, s), vib = e.onda('sine', 5.4, e.ganho(0));
                    vib.disconnect();
                    [[1, 1], [2, .3], [3, .1]].forEach(([h, a]) => {
                        const g = e.c.createGain();
                        g.connect(l);
                        g.gain.setValueAtTime(0, t);
                        g.gain.linearRampToValueAtTime(v * a, t + .5);
                        g.gain.setValueAtTime(v * a, t + 1.7);
                        g.gain.linearRampToValueAtTime(0, t + 2.9);
                        const o = e.onda('sine', 300 * k * h, g, t, 3);
                        o.frequency.setValueAtTime(290 * k * h, t);
                        o.frequency.linearRampToValueAtTime(560 * k * h, t + .55);
                        o.frequency.linearRampToValueAtTime(585 * k * h, t + 1.6);
                        o.frequency.linearRampToValueAtTime(350 * k * h, t + 2.9);
                        const m = e.c.createGain();
                        m.gain.value = 7 * h;
                        vib.connect(m);
                        m.connect(o.frequency);
                    });
                });
            } },
        rugido: { n: 'Rugido', i: '🐉', dur: 4, rms: .15, f(e) {
                e.eco(2.2, .5);
                const ws = e.c.createWaveShaper(), cv = new Float32Array(1024);
                for (let i = 0; i < 1024; i++)
                    cv[i] = Math.tanh((i / 512 - 1) * 4);
                ws.curve = cv;
                const s = e.ganho(.5);
                s.connect(e.sala);
                const g = e.c.createGain();
                g.connect(s);
                g.gain.setValueAtTime(0, 0);
                g.gain.linearRampToValueAtTime(1, .35);
                g.gain.setValueAtTime(1, 1.5);
                g.gain.setTargetAtTime(0, 1.6, .45);
                const f1 = e.filtro('bandpass', 420, 1.4, g), f2 = e.filtro('bandpass', 1100, 2, e.ganho(.5, g)), f3 = e.filtro('lowpass', 200, .7, g);
                f1.frequency.linearRampToValueAtTime(720, .8);
                f1.frequency.linearRampToValueAtTime(260, 2.8);
                [f1, f2, f3].forEach(f => ws.connect(f));
                const am = e.ganho(.7, ws), lfo = e.onda('sawtooth', 27, e.ganho(0));
                lfo.disconnect();
                const la = e.c.createGain();
                la.gain.value = .5;
                lfo.connect(la);
                la.connect(am.gain);
                lfo.frequency.linearRampToValueAtTime(38, .8);
                lfo.frequency.linearRampToValueAtTime(18, 3);
                [58, 61, 87].forEach(f => { const o = e.onda('sawtooth', f, e.ganho(.3, am)); o.frequency.linearRampToValueAtTime(f * 1.5, .7); o.frequency.linearRampToValueAtTime(f * .7, 3); });
                e.ruido('rosa', e.ganho(.9, am));
            } },
        explosao: { n: 'Explosão', i: '💥', dur: 4.5, rms: .16, f(e) {
                e.eco(2.4, .4);
                const l = e.filtro('lowpass', 6000, .5, e.saida);
                l.connect(e.sala);
                l.frequency.setValueAtTime(7000, 0);
                l.frequency.exponentialRampToValueAtTime(140, 1.6);
                e.ruido('branco', e.golpe(1, 0, .003, .5, l), 0, 1.5);
                e.ruido('marrom', e.golpe(2, .02, .02, 2.6, l), 0, 4);
                e.tambor(0, 38, 1.6, e.saida, 1.2);
                for (let i = 0; i < 16; i++) {
                    const t = al(.5, 2.6);
                    e.ruido('rosa', e.filtro('bandpass', al(500, 2400), 2, e.golpe(al(.1, .45), t, .002, .05, e.lado(al(-.8, .8)))), t, .15);
                }
            } },
        magia: { n: 'Magia', i: '✨', dur: 4, rms: .07, f(e) {
                e.eco(2.8, .9);
                [0, 4, 7, 11, 12, 16, 19, 23, 24, 28].forEach((n, i) => { const f = 523.25 * Math.pow(2, n / 12), p = e.lado(i % 2 ? .5 : -.5); p.connect(e.sala); e.onda('sine', f, e.golpe(.16, i * .09, .01, 1.3, p), i * .09, 2); e.onda('sine', f * 2.01, e.golpe(.05, i * .09, .005, .6, p), i * .09, 1); });
                const g = e.golpe(.16, .1, .9, 1.6, e.sala), b = e.filtro('bandpass', 1500, 3, g);
                b.frequency.setValueAtTime(900, 0);
                b.frequency.exponentialRampToValueAtTime(6500, 1.3);
                e.ruido('branco', b, 0, 3);
            } },
        coracao: { n: 'Coração', i: '♥', dur: 5, rms: .12, f(e) { [0, 1.05, 2.1, 3.15].forEach(t => { e.tambor(t + .03, 46, .9, e.saida, .22); e.tambor(t + .33, 56, .6, e.saida, .16); }); } },
        passos: { n: 'Passos', i: '👣', dur: 4.4, rms: .06, f(e) { e.eco(1.8, .7); for (let i = 0; i < 7; i++) {
                const t = .05 + i * .54 + al(-.02, .02), p = e.lado(-.6 + i * .2, e.ganho(.4 + i * .1));
                p.connect(e.sala);
                e.tambor(t, 95, .5, p, .09);
                e.ruido('rosa', e.filtro('bandpass', 1300, .8, e.golpe(.35, t + .05, .01, .07, p)), t + .05, .15);
            } } }
    };
    /* ---------- Do desenho ao trecho pronto ---------- */
    function ajustar(b, r) {
        let soma = 0, pico = 0;
        for (let c = 0; c < 2; c++) {
            const d = b.getChannelData(c);
            for (let i = 0; i < d.length; i++) {
                const a = Math.abs(d[i]);
                soma += a * a;
                if (a > pico)
                    pico = a;
            }
        }
        const k = Math.min(r.rms / (Math.sqrt(soma / (b.length * 2)) || 1), .92 / (pico || 1));
        for (let c = 0; c < 2; c++) {
            const d = b.getChannelData(c);
            for (let i = 0; i < d.length; i++)
                d[i] *= k;
        }
        return b;
    }
    async function fazer(k) {
        const amb = AMBIENTES[k], r = amb || EFEITOS[k];
        if (!r)
            throw new Error('som desconhecido: ' + k);
        const x = amb ? r.cauda || 3 : 0, e = new Estudio(r.dur + x);
        r.f(e);
        const cheio = await e.c.startRendering();
        if (!amb)
            return ajustar(cheio, r);
        const n = Math.round(r.dur * SR), m = cheio.length - n, b = new AudioBuffer({ numberOfChannels: 2, length: n, sampleRate: SR });
        for (let c = 0; c < 2; c++) {
            const o = cheio.getChannelData(c), d = b.getChannelData(c);
            d.set(o.subarray(0, n));
            for (let i = 0; i < m; i++) {
                const q = i / m * Math.PI / 2;
                d[i] = r.soma ? d[i] + o[n + i] : d[i] * Math.sin(q) + o[n + i] * Math.cos(q);
            }
        }
        return ajustar(b, r);
    }
    return { AMBIENTES, EFEITOS, fazer };
})();
