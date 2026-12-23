# Prévia em TypeScript

Prévia separada do VTT, com visual novo e código em TypeScript. Não usa nem altera nada do site nem da pasta `teste/`.

- `src/`: código em TypeScript (tipos, regras, ficha, mapa, dados)
- `js/`: o mesmo código já convertido, que é o que o navegador abre
- `estilo.css`: todo o visual

Depois de mudar algo em `src/`, rode `tsc -p ts-previa` para refazer a pasta `js/`.

Tem três telas (Início, Ficha e Mesa) com um personagem fixo. Não salva, não importa fichas e não usa a nuvem.
