import type { Atributo, Derivados, Local, Personagem, Traco } from './tipos.js';
import { chance, custoAtributo, custoPericia, escreverDano, nh, nhPorNome, somar } from './regras.js';
import { cena } from './cena.js';

const NOMES: Record<Atributo, string> = { ST: 'Força', DX: 'Destreza', IQ: 'Inteligência', HT: 'Vitalidade' };
const LOCAIS: Record<Local, string> = { cabeca: 'Cabeça', tronco: 'Tronco', bracos: 'Braços', maos: 'Mãos', pernas: 'Pernas', pes: 'Pés' };
const num = (n: number): string => String(n).replace('.', ',').replace('-', '−');

function brasao(k: Atributo, v: number): string {
  return `<div class="brasao ${k}">
    <svg viewBox="0 0 120 140" aria-hidden="true"><path class="borda" d="M60 3C76 12 97 15 117 12V68C117 104 90 126 60 137C30 126 3 104 3 68V12C23 15 44 12 60 3Z"/><path class="campo" d="M60 12C76 20 94 22 109 20V68C109 98 86 118 60 128C34 118 11 98 11 68V20C26 22 44 20 60 12Z"/><path class="luz" d="M60 12C76 20 94 22 109 20V68C109 98 86 118 60 128Z"/></svg>
    <button type="button" class="valor" data-acao="testar" data-nome="${NOMES[k]}" data-nh="${v}" aria-label="Testar ${NOMES[k]}, ${v}"><small>${k}</small><b>${v}</b></button>
    <h3>${NOMES[k]}</h3>
    <div class="ajuste"><button type="button" data-acao="menos" data-attr="${k}" aria-label="Diminuir ${NOMES[k]}">−</button><span>${num(custoAtributo(v))} pts</span><button type="button" data-acao="mais" data-attr="${k}" aria-label="Aumentar ${NOMES[k]}">+</button></div>
  </div>`;
}
function medidor(classe: 'pv' | 'pf', nome: string, atual: number, max: number): string {
  const pct = Math.max(0, Math.min(100, (atual / max) * 100));
  return `<div class="medidor ${classe}"><h3>${nome}</h3><p><b>${num(atual)}</b> de ${max}</p>
    <div class="tubo"><i style="width:${pct}%"></i></div>
    <div class="ajuste"><button type="button" data-acao="${classe}-" aria-label="Perder 1 de ${nome}">−</button><button type="button" data-acao="${classe}+" aria-label="Recuperar 1 de ${nome}">+</button></div></div>`;
}
function corpo(h: Personagem): string {
  const cor = (l: Local): string => ['#cdb88c', '#7fa0a0', '#2f6a74'][Math.min(2, h.armadura[l].rd)] ?? '#2f6a74';
  const rot = (l: Local, y: number, x: number, esq: boolean): string => {
    const p = h.armadura[l];
    return `<path class="fio" d="M${esq ? 104 : 236} ${y}H${x}"/><circle cx="${x}" cy="${y}" r="3.5" fill="#6b1a20"/>
      <text x="${esq ? 98 : 242}" y="${y - 3}" text-anchor="${esq ? 'end' : 'start'}"><tspan class="rd">${LOCAIS[l]} ${p.rd}</tspan><tspan x="${esq ? 98 : 242}" dy="17">${p.nome}</tspan></text>`;
  };
  return `<svg class="corpo" viewBox="-28 0 396 372" role="img" aria-label="Resistência a dano por local do corpo">
    <g stroke="#3b2a1a" stroke-width="2.5" stroke-linejoin="round">
    <path fill="${cor('pernas')}" d="M140 196L136 262 140 326H164L170 224 176 326H200L204 262 200 196Z"/>
    <path fill="${cor('pes')}" d="M140 326H164V346H126C126 336 134 334 140 326ZM176 326H200C206 334 214 336 214 346H176Z"/>
    <path fill="${cor('bracos')}" d="M134 92C116 94 112 110 110 128L102 186H121L133 132ZM206 92C224 94 228 110 230 128L238 186H219L207 132Z"/>
    <path fill="${cor('maos')}" d="M102 186H121C123 200 118 210 110 210S99 200 102 186ZM238 186H219C217 200 222 210 230 210S241 200 238 186Z"/>
    <path fill="${cor('tronco')}" d="M156 82H184L210 92 204 140 202 200H138L136 140 130 92Z"/>
    <path fill="${cor('cabeca')}" d="M170 22C192 22 197 40 195 56S184 84 170 84 147 72 145 56 148 22 170 22Z"/></g>
    <path fill="none" stroke="#3b2a1a" stroke-width="2.5" d="M145 52H195M170 52V76M137 178H203M170 88V178"/>
    ${rot('cabeca', 50, 158, true)}${rot('tronco', 124, 190, false)}${rot('bracos', 146, 118, true)}${rot('maos', 204, 228, false)}${rot('pernas', 268, 150, true)}${rot('pes', 338, 200, false)}
  </svg>`;
}
const tracos = (l: Traco[]): string => l.map(t => `<li><span><b>${t.nome}</b>${t.nota ? `<small>${t.nota}</small>` : ''}</span><em>${num(t.custo)}</em></li>`).join('');

export function telaFicha(h: Personagem, d: Derivados, pv: number, pf: number): string {
  const saldo = h.pontos - d.gastos;
  const defesa = (nome: string, v: number): string => `<button type="button" class="defesa" data-acao="testar" data-nome="${nome}" data-nh="${v}"><b>${v}</b><span>${nome}</span><small>${chance(v)}% de chance</small></button>`;
  const pericias = h.pericias.map(p => ({ p, v: nh(h, p) })).sort((a, b) => b.v - a.v);
  return `<div class="ficha">
  <div class="topo">${cena()}<div class="quem"><span class="medalha"><img src="assets/raca-humano.png" alt=""></span>
    <div><h1>${h.nome}</h1><p>${h.raca}, ${h.idade} anos. ${h.aparencia}</p></div>
    <p class="saldo ${saldo < 0 ? 'estourou' : ''}"><b>${num(d.gastos)}</b> de ${h.pontos} pontos<small>${saldo < 0 ? `Passou ${num(-saldo)}` : saldo > 0 ? `Sobram ${num(saldo)}` : 'Ficha fechada'}</small></p></div></div>
  <div class="folha">
    <section class="atributos" aria-label="Atributos">${(['ST', 'DX', 'IQ', 'HT'] as const).map(k => brasao(k, h.atributos[k])).join('')}
      <div class="vida">${medidor('pv', 'Pontos de vida', pv, d.pv)}${medidor('pf', 'Fadiga', pf, d.pf)}</div></section>
    <section class="defesas"><h2>Defesas ativas</h2><div>${defesa('Esquiva', d.esquiva)}${defesa('Aparar', d.aparar)}${defesa('Bloqueio', d.bloqueio)}</div>
      <dl><div><dt>Deslocamento</dt><dd>${d.deslocamento}</dd></div><div><dt>Velocidade</dt><dd>${num(d.velocidade)}</dd></div><div><dt>Carga ${d.carga}</dt><dd>${num(h.pesoKg)} kg</dd></div><div><dt>Dano GDP</dt><dd>${escreverDano(d.gdp)}</dd></div><div><dt>Dano BAL</dt><dd>${escreverDano(d.bal)}</dd></div></dl></section>
    <div class="colunas">
      <section><h2>Perícias</h2><p class="dica">A barra mostra a chance de sucesso em 3D. Toque para rolar.</p>
        <ul class="pericias">${pericias.map(({ p, v }) => `<li><button type="button" data-acao="testar" data-nome="${p.nome}" data-nh="${v}"><span>${p.nome}<small>${p.base}, ${num(custoPericia(p))} pts</small></span><i><u style="width:${chance(v)}%"></u></i><b>${v}</b></button></li>`).join('')}</ul></section>
      <div><section><h2>Armas</h2><ul class="armas">${h.armas.map((a, i) => { const v = nhPorNome(h, a.pericia); return `<li><h3>${a.nome}</h3><button type="button" data-acao="testar" data-nome="${a.nome}" data-nh="${v}">Atacar <b>${v}</b></button>${a.ataques.map((q, j) => `<button type="button" class="dano" data-acao="dano" data-arma="${i}" data-ataque="${j}">${q.rotulo} <b>${escreverDano(somar(d[q.base === 'GDP' ? 'gdp' : 'bal'], q.mod))}</b> ${q.tipo}</button>`).join('')}</li>`; }).join('')}</ul></section>
        <section><h2>Armadura</h2><p class="dica">O número é a RD de cada local. ${h.escudo.nome}: DP ${h.escudo.dp}.</p>${corpo(h)}</section></div>
      <div><section><h2>Vantagens</h2><ul class="tracos">${tracos(h.vantagens)}</ul></section>
        <section><h2>Desvantagens</h2><ul class="tracos ruins">${tracos(h.desvantagens)}</ul></section>
        <section><h2>Peculiaridades</h2><ul class="jeitos">${h.peculiaridades.map(q => `<li>${q}</li>`).join('')}</ul></section></div>
    </div>
  </div></div>`;
}
