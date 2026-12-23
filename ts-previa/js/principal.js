import { bran } from './dados.js';
import { derivar, lancar, rolarDano, somar, testar } from './regras.js';
import { mostrar, preparar } from './bandeja.js';
import { cena } from './cena.js';
import { telaFicha } from './ficha.js';
import { Mesa } from './mesa.js';
const heroi = structuredClone(bran);
let pv = derivar(heroi).pv, pf = derivar(heroi).pf;
let mesa = null;
const raiz = document.getElementById('tela');
const telaAtual = () => { const h = location.hash.slice(1); return h === 'ficha' || h === 'mesa' ? h : 'inicio'; };
const inicio = () => `<div class="inicio">${cena()}<div class="convite">
  <h1 class="logo" role="img" aria-label="VTT GURPS 3ª edição"></h1>
  <p>Sua ficha, a mesa e os dados em um lugar só.</p>
  <div class="portas">
    <a href="#ficha"><img src="assets/inicio-ficha.png" alt=""><span><b>Abrir a ficha</b>${heroi.nome}</span></a>
    <a href="#mesa"><img src="assets/inicio-mesa.png" alt=""><span><b>Entrar na mesa</b>A cripta, 3 inimigos</span></a>
  </div></div></div>`;
function pintar(rolarTopo = false) {
    const t = telaAtual(), d = derivar(heroi);
    document.body.dataset['tela'] = t;
    document.querySelectorAll('nav a').forEach(a => { if (a.hash === '#' + t)
        a.setAttribute('aria-current', 'page');
    else
        a.removeAttribute('aria-current'); });
    if (t === 'inicio')
        raiz.innerHTML = inicio();
    else if (t === 'ficha')
        raiz.innerHTML = telaFicha(heroi, d, pv, pf);
    else {
        mesa = new Mesa(heroi, d, Math.max(1, pv), mostrar);
        mesa.montar(raiz);
    }
    if (rolarTopo)
        scrollTo(0, 0);
}
function ajustarAtributo(k, n) {
    const antes = derivar(heroi);
    heroi.atributos[k] = Math.min(20, Math.max(5, heroi.atributos[k] + n));
    const depois = derivar(heroi);
    pv += depois.pv - antes.pv;
    pf += depois.pf - antes.pf;
}
/** Redesenha a ficha sem perder o foco do teclado. */
function repintarFicha(b) {
    const rotulo = b.getAttribute('aria-label');
    pintar();
    if (rotulo)
        raiz.querySelector(`[aria-label="${CSS.escape(rotulo)}"]`)?.focus({ preventScroll: true });
}
document.addEventListener('click', e => {
    const b = e.target.closest('[data-acao]');
    if (!b)
        return;
    const { acao = '', nome = '', nh = '0', attr, arma, ataque, id } = b.dataset;
    if (acao === 'rolar3d') {
        const faces = lancar(3), t = faces.reduce((a, c) => a + c, 0);
        const r = { faces, total: t, titulo: `${t} em 3D`, detalhe: 'Rolagem livre.', tom: 'neutro' };
        mostrar(r);
    }
    else if (acao === 'testar')
        mostrar(testar(nome, Number(nh)));
    else if (acao === 'dano') {
        const w = heroi.armas[Number(arma)], q = w?.ataques[Number(ataque)];
        if (!w || !q)
            return;
        const d = derivar(heroi);
        mostrar(rolarDano(w.nome, somar(q.base === 'GDP' ? d.gdp : d.bal, q.mod), q.tipo));
    }
    else if ((acao === 'mais' || acao === 'menos') && attr) {
        ajustarAtributo(attr, acao === 'mais' ? 1 : -1);
        repintarFicha(b);
    }
    else if (acao.startsWith('pv')) {
        pv = Math.min(derivar(heroi).pv, pv + (acao === 'pv+' ? 1 : -1));
        repintarFicha(b);
    }
    else if (acao.startsWith('pf')) {
        pf = Math.min(derivar(heroi).pf, Math.max(0, pf + (acao === 'pf+' ? 1 : -1)));
        repintarFicha(b);
    }
    else if (acao.startsWith('mesa-'))
        mesa?.acao(acao.slice(5), id);
});
addEventListener('hashchange', () => pintar(true));
preparar();
pintar();
