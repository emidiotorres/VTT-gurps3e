# Imagens

- `app/`: ícones do app instalado no celular (o de nome `mascara` tem folga para o Android recortar).
- `images/`: a logo do app em PNG.
- `icons/`: os desenhos das raças, dos blocos da ficha e dos cartões da tela inicial.

Estes PNG são os originais. O app usa cópias embutidas (em `css/effects.css` e `js/icons.js`),
porque os desenhos são aplicados como "máscara" e o navegador não deixa usar máscaras de
arquivos quando o app é aberto direto do computador. Para trocar um desenho, troque aqui
e também a versão embutida.
