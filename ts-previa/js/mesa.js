import { escreverDano, nhPorNome, rolarDano, somar, testar } from './regras.js';
import { alcanca, alcance, centro, distancia, hexEm, LARGURA, livre, Mapa } from './mapa.js';
const inimigo = (id, nome, imagem, cor, c, r, pv, extra) => ({ id, nome, imagem, cor, c, r, pv, pvMax: pv, lado: 'inimigo', ...extra });
export class Mesa {
    rolou;
    fichas;
    sel;
    alvo = null;
    moveu = false;
    animando = false;
    mapa = null;
    diario = ['A porta da cripta se fecha. Escolha uma casa iluminada para mover Bran.'];
    constructor(h, d, pv, rolou) {
        this.rolou = rolou;
        const bran = { id: 'bran', nome: 'Bran', imagem: 'assets/raca-humano.png', cor: '#8c2229', lado: 'heroi', c: 2, r: 4, pv, pvMax: d.pv, desloc: d.deslocamento, defesa: d.bloqueio, rd: h.armadura.tronco.rd, nh: nhPorNome(h, 'Espadas de Lâmina Larga'), dano: somar(d.bal, 1) };
        this.fichas = [bran,
            inimigo('orc', 'Orc saqueador', 'assets/raca-orc.png', '#4b5f2c', 10, 4, 13, { desloc: 5, defesa: 7, rd: 2, nh: 12, dano: { dados: 1, mod: 2 } }),
            inimigo('gob1', 'Goblin da faca', 'assets/raca-goblin.png', '#2c5a62', 8, 6, 9, { desloc: 6, defesa: 8, rd: 1, nh: 12, dano: { dados: 1, mod: -1 } }),
            inimigo('gob2', 'Goblin da porta', 'assets/raca-goblin.png', '#2c5a62', 4, 2, 9, { desloc: 6, defesa: 8, rd: 1, nh: 11, dano: { dados: 1, mod: -1 } })];
        this.sel = bran;
    }
    montar(raiz) {
        raiz.innerHTML = `<div class="mesa"><div class="palco"><h1>A cripta</h1><div class="rolo"><canvas id="mapa" role="img" aria-label="Mapa da cripta em hexágonos"></canvas></div></div><div class="lateral" id="lateral"></div></div>`;
        const tela = raiz.querySelector('#mapa');
        if (!tela)
            return;
        this.mapa = new Mapa(tela, this.fichas, () => this.desenhar());
        tela.addEventListener('click', e => { const q = tela.getBoundingClientRect(), k = LARGURA / q.width; this.tocar((e.clientX - q.left) * k, (e.clientY - q.top) * k); });
        this.atualizar();
    }
    acao(nome, id) {
        if (this.animando)
            return;
        if (nome === 'atacar')
            this.atacar();
        else if (nome === 'vez')
            this.passar();
        else if (nome === 'mirar') {
            const f = this.fichas.find(x => x.id === id);
            if (f && f.lado !== this.sel.lado && f.pv > 0) {
                this.alvo = f;
                this.atualizar();
            }
        }
    }
    casas() { return this.moveu ? new Map() : alcance(this.sel, this.fichas); }
    tocar(x, y) {
        const h = hexEm(x, y);
        if (!h || this.animando)
            return;
        const f = this.fichas.find(t => t.pv > 0 && t.c === h.c && t.r === h.r);
        if (f) {
            this.acao('mirar', f.id);
            return;
        }
        if (livre(h) && alcanca(this.casas(), h))
            this.mover(h.c, h.r);
    }
    mover(c, r) {
        const de = centro(this.sel), n = distancia(this.sel, { c, r }), para = centro({ c, r }), t0 = performance.now();
        const dur = matchMedia('(prefers-reduced-motion: reduce)').matches ? 1 : 380;
        this.sel.c = c;
        this.sel.r = r;
        this.moveu = true;
        this.animando = true;
        const quadro = (t) => {
            const p = Math.min(1, Math.max(0, (t - t0) / dur)), e = 1 - (1 - p) ** 3;
            this.mapa?.desenhar(this.fichas, this.sel, this.alvo, new Map(), [de[0] + (para[0] - de[0]) * e, de[1] + (para[1] - de[1]) * e - Math.sin(p * Math.PI) * 16]);
            if (p < 1)
                requestAnimationFrame(quadro);
            else {
                this.animando = false;
                this.anotar(`${this.sel.nome} anda ${n} ${n === 1 ? 'casa' : 'casas'}.`);
                this.atualizar();
            }
        };
        requestAnimationFrame(quadro);
    }
    atacar() {
        const a = this.sel, b = this.alvo;
        if (!b || distancia(a, b) > 1)
            return;
        const t = testar(`ataque de ${a.nome}`, a.nh);
        let r = t, nota = `${a.nome} erra ${b.nome} (tirou ${t.total}).`;
        if (t.passou) {
            const d = testar('defesa', b.defesa);
            if (d.passou) {
                nota = `${a.nome} acerta com ${t.total}, mas ${b.nome} se defende com ${d.total}.`;
                r = { ...t, tom: 'neutro', detalhe: `Acertou, mas ${b.nome} se defendeu (${d.total} contra ${b.defesa}).` };
            }
            else {
                const g = rolarDano(a.nome, a.dano, 'corte'), passa = Math.max(0, g.total - b.rd), fere = Math.floor(passa * 1.5);
                b.pv -= fere;
                nota = `${a.nome} fere ${b.nome}: ${g.total} de dano, RD ${b.rd}, perde ${fere} PV.`;
                r = { ...t, detalhe: `${b.nome} não se defendeu e perde ${fere} PV.` };
                if (b.pv <= 0) {
                    nota += ` ${b.nome} cai.`;
                }
            }
        }
        this.rolou(r);
        this.anotar(nota);
        this.passar();
    }
    passar() {
        const n = this.fichas.length;
        let i = this.fichas.indexOf(this.sel);
        for (let k = 0; k < n; k++) {
            i = (i + 1) % n;
            if ((this.fichas[i]?.pv ?? 0) > 0)
                break;
        }
        this.sel = this.fichas[i] ?? this.sel;
        this.moveu = false;
        const rivais = this.fichas.filter(f => f.lado !== this.sel.lado && f.pv > 0);
        this.alvo = rivais.sort((a, b) => distancia(this.sel, a) - distancia(this.sel, b))[0] ?? null;
        this.atualizar();
    }
    anotar(t) { this.diario = [t, ...this.diario].slice(0, 6); }
    desenhar() { this.mapa?.desenhar(this.fichas, this.sel, this.alvo, this.casas()); }
    atualizar() {
        this.desenhar();
        const lado = document.getElementById('lateral');
        if (!lado)
            return;
        const perto = this.alvo ? distancia(this.sel, this.alvo) <= 1 : false;
        lado.innerHTML = `<section class="vez"><h2>Vez de ${this.sel.nome}</h2><p>${this.alvo ? `Alvo: ${this.alvo.nome}, a ${distancia(this.sel, this.alvo)} ${perto ? 'casa' : 'casas'}.` : 'Toque em um inimigo para mirar.'}</p>
      <div><button type="button" class="forte" data-acao="mesa-atacar" ${perto ? '' : 'disabled'}>Atacar ${this.sel.nh}, ${escreverDano(this.sel.dano)}</button><button type="button" data-acao="mesa-vez">Passar a vez</button></div>
      <p class="dica">${perto ? 'Alvo ao alcance da arma.' : this.moveu ? 'Já andou neste turno.' : `Pode andar até ${this.sel.desloc} casas. Chegue ao lado do alvo para atacar.`}</p></section>
      <section><h2>Ordem de ação</h2><ol>${this.fichas.map(f => `<li class="${f === this.sel ? 'ativo' : ''} ${f.pv <= 0 ? 'caido' : ''}"><button type="button" data-acao="mesa-mirar" data-id="${f.id}"><span class="mini" style="background:${f.cor}"><img src="${f.imagem}" alt=""></span><span><b>${f.nome}</b><i><u style="width:${Math.max(0, f.pv / f.pvMax * 100)}%"></u></i></span><em>${f.pv > 0 ? f.pv + ' PV' : 'caído'}</em></button></li>`).join('')}</ol></section>
      <section><h2>Diário</h2><ul class="diario">${this.diario.map(t => `<li>${t}</li>`).join('')}</ul><p class="dica">Os inimigos são exemplos desta prévia.</p></section>`;
    }
}
