import type { Rolagem } from './tipos.js';

const PONTOS: Record<number, number[]> = { 1: [5], 2: [1, 9], 3: [1, 5, 9], 4: [1, 3, 7, 9], 5: [1, 3, 5, 7, 9], 6: [1, 3, 4, 6, 7, 9] };
/** Giro que traz cada face para a frente. */
const GIRO: Record<number, [number, number]> = { 1: [0, 0], 2: [0, -90], 3: [-90, 0], 4: [90, 0], 5: [0, 90], 6: [0, 180] };
let voltas = 0;

const dado = (): string => `<div class="dado">${[1, 2, 3, 4, 5, 6].map(n =>
  `<i class="f${n}">${(PONTOS[n] ?? []).map(p => `<u style="grid-area:${Math.ceil(p / 3)}/${(p - 1) % 3 + 1}"></u>`).join('')}</i>`).join('')}</div>`;

function orientar(caixa: HTMLElement, faces: number[]): void {
  caixa.querySelectorAll<HTMLElement>('.dado').forEach((d, i) => {
    const [x, y] = GIRO[faces[i] ?? 1] ?? [0, 0];
    d.style.transform = `rotateX(${-14 + voltas * 360 + x}deg) rotateY(${(i % 2 ? -1 : 1) * voltas * 360 + y}deg)`;
  });
}
export function mostrar(r: Rolagem): void {
  const caixa = document.getElementById('bandeja'), texto = document.getElementById('resultado');
  if (!caixa || !texto) return;
  const faces = r.faces.slice(0, 4);
  if (caixa.children.length !== faces.length) { caixa.innerHTML = faces.map(dado).join(''); void caixa.offsetWidth; }
  voltas++;
  orientar(caixa, faces);
  texto.dataset['tom'] = r.tom;
  const b = document.createElement('b'), s = document.createElement('span');
  b.textContent = r.titulo; s.textContent = r.detalhe;
  texto.replaceChildren(b, s);
}
export function preparar(): void {
  const caixa = document.getElementById('bandeja');
  if (caixa) { caixa.innerHTML = dado().repeat(3); orientar(caixa, [4, 3, 6]); }
}
