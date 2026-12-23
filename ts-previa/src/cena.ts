/** Paisagem ilustrada do Início e do topo da ficha, desenhada em SVG. */
const pinheiro = (x: number, y: number, h: number, cor: string): string => {
  const l = h * 0.23;
  return `<path fill="${cor}" d="M${x} ${y - h}L${x + l * .55} ${y - h * .62}H${x + l * .25}L${x + l * .8} ${y - h * .34}H${x + l * .35}L${x + l} ${y}H${x - l}L${x - l * .35} ${y - h * .34}H${x - l * .8}L${x - l * .25} ${y - h * .62}H${x - l * .55}Z"/>`;
};
const ameias = (x: number, y: number, larg: number, n: number): string => {
  const p = larg / (n * 2 - 1);
  return Array.from({ length: n }, (_, i) => `<path d="M${x + i * 2 * p} ${y}v-9h${p}v9z"/>`).join('');
};
/** Torre com lado iluminado pela lua (à direita) e telhado opcional. */
const torre = (x: number, y: number, larg: number, alt: number, telhado = 0): string => `
  <g fill="#1c3a42"><path d="M${x} ${y}v${-alt}h${larg}v${alt}z"/><path d="M${x - 4} ${y - alt}v-10h${larg + 8}v10z"/>${telhado ? '' : ameias(x - 4, y - alt - 9, larg + 8, 4)}</g>
  <path fill="#34606a" d="M${x + larg * .7} ${y}v${-alt}h${larg * .3}v${alt}z"/>
  ${telhado ? `<path fill="#6b1a20" d="M${x - 9} ${y - alt - 9}L${x + larg / 2} ${y - alt - telhado}L${x + larg + 9} ${y - alt - 9}Z"/><path fill="#a5343a" d="M${x + larg * .62} ${y - alt - 9}L${x + larg / 2} ${y - alt - telhado}L${x + larg + 9} ${y - alt - 9}Z"/>` : ''}`;
const janela = (x: number, y: number): string => `<path fill="#ffc865" d="M${x - 4} ${y}v-12a4 5 0 0 1 8 0v12z"/>`;

export function cena(): string {
  const estrelas = Array.from({ length: 60 }, (_, i) => `<circle cx="${(i * 397) % 1600}" cy="${(i * 173) % 380}" r="${i % 5 ? 1.1 : 2}" opacity="${.35 + (i % 4) * .18}"/>`).join('');
  const mata = (n: number, y: number, h: number, cor: string, desvio: number): string =>
    Array.from({ length: n }, (_, i) => { const x = desvio + i * 1640 / n; const m = Math.abs(x - 800) / 800;
      return pinheiro(x, y + 24 - m * 40, h * (.55 + m * .7 + ((i * 7) % 5) * .06), cor); }).join('');
  return `<svg class="cena" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
  <defs>
    <linearGradient id="ceu" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0b2029"/><stop offset=".5" stop-color="#1f5560"/><stop offset=".78" stop-color="#d98f54"/></linearGradient>
    <radialGradient id="halo"><stop offset="0" stop-color="#ffe9b8" stop-opacity=".55"/><stop offset="1" stop-color="#ffe9b8" stop-opacity="0"/></radialGradient>
    <linearGradient id="nevoa" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e2a468" stop-opacity="0"/><stop offset="1" stop-color="#e2a468" stop-opacity=".5"/></linearGradient>
  </defs>
  <path fill="url(#ceu)" d="M0 0h1600v900H0z"/><g fill="#fff3d6">${estrelas}</g>
  <circle cx="1130" cy="330" r="330" fill="url(#halo)"/><circle cx="1130" cy="330" r="118" fill="#ffeec6"/>
  <g fill="#ecd3a0"><circle cx="1090" cy="300" r="22"/><circle cx="1160" cy="365" r="30"/><circle cx="1158" cy="278" r="11"/></g>
  <path fill="#a8745a" d="M0 610C140 520 210 560 330 470S520 590 640 530 820 420 930 520 1140 600 1260 500 1460 540 1600 460V900H0Z"/>
  <path fill="#5d6460" d="M0 660C180 580 260 650 420 570S650 650 800 600 1060 660 1210 590 1440 640 1600 560V900H0Z"/>
  <path fill="url(#nevoa)" d="M0 520h1600v200H0z"/>
  <path fill="#23464c" d="M560 760C660 720 700 610 790 596H1050C1130 606 1170 720 1300 760Z"/>
  <path fill="#35626a" d="M1010 596h40C1130 606 1170 720 1300 760H1150C1090 700 1080 620 1010 596Z"/>
  ${torre(812, 606, 46, 150, 82)}${torre(986, 606, 48, 118, 74)}
  <g fill="#1c3a42"><path d="M846 610v-78h150v78z"/>${ameias(858, 533, 126, 6)}</g>
  ${torre(892, 606, 60, 214, 104)}${torre(776, 612, 34, 82)}${torre(1038, 612, 32, 72)}
  <path fill="#0c1e24" d="M906 610v-34a16 19 0 0 1 32 0v34z"/><path fill="#ffc865" d="M912 610v-32a10 13 0 0 1 20 0v32z"/>
  ${[[835, 520], [835, 486], [922, 470], [908, 430], [936, 430], [1008, 530], [872, 575], [970, 575], [793, 565]].map(([x, y]) => janela(x ?? 0, y ?? 0)).join('')}
  <path fill="none" stroke="#5d1a1f" stroke-width="3" d="M922 290v-46"/><path fill="#c23b3b" d="M923 245c20-9 28 9 50 0v23c-22 9-30-9-50 0z"/>
  <path fill="#17363d" d="M0 740C240 660 420 760 640 730S1080 770 1240 730 1480 680 1600 700V900H0Z"/>
  <path fill="#c98d57" d="M914 612c30 40-60 62-20 92s90 40 10 76-190 56-240 120h170c30-56 170-84 200-128s-60-52-76-82 6-56-24-78z" opacity=".75"/>
  ${mata(26, 800, 150, '#102b32', 10)}
  <path fill="#0c2228" d="M0 830C300 770 520 850 800 846S1320 780 1600 820V900H0Z"/>
  ${mata(15, 905, 250, '#08191e', -10)}
  </svg>`;
}
