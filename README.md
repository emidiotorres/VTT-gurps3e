# VTT GURPS 3ª Edição

Ficha e mesa virtual para GURPS 3e (versão 1.16.1).

Site: https://emidiotorres.github.io/VTT-gurps3e/

## Como o projeto está organizado

```
VTT-gurps3e/
├── index.html          a página (só o HTML; estilos e código ficam nas pastas abaixo)
├── assets/
│   ├── images/         logo
│   ├── icons/          desenhos das raças, dos blocos e da tela inicial
│   └── sounds/         (reservada)
├── css/
│   ├── global.css      temas (cores) e barra do aplicativo
│   ├── character.css   ficha do personagem
│   ├── dashboard.css   acompanhamento de sessão e campanha
│   ├── combat.css      mesa de jogo, tabuleiro e dados 3D
│   ├── effects.css     efeitos 3D, tela inicial, visual por raça e logo
│   ├── print.css       impressão da ficha
│   └── cloud.css       janela da nuvem (login)
├── js/                 (carregados nesta ordem pelo app.js)
│   ├── app.js          ponto de partida: lê os dados e carrega os outros arquivos
│   ├── database.js     monta o banco de dados (DB) a partir de data/
│   ├── attributes.js   atributos, pontos e características derivadas
│   ├── skills.js       perícias e manobras
│   ├── equipment.js    armas, armaduras, carga e livros ativos
│   ├── magic.js        magia: escolas e pré-requisitos
│   ├── races.js        raças
│   ├── campaign.js     campanha: perfil do Mestre e livros permitidos
│   ├── character.js    ficha: telas, salvar/abrir e impressão
│   ├── session.js      estado da sessão, consulta rápida da ficha e aba Campanha
│   ├── theme.js        tema visual e foto do personagem
│   ├── dice.js         rolador de dados 3D
│   ├── combat.js       mesa de jogo: combate, mágicas, bestiário e tabuleiro
│   ├── inventory.js    arsenal: armas, armaduras e itens personalizados
│   ├── effects.js      efeitos 3D e transições
│   ├── icons.js        lista dos desenhos (PNGs em assets/icons)
│   ├── home.js         tela inicial e fundo animado
│   ├── papel.js        papel (Jogador ou Mestre), NPCs e mapas da campanha
│   ├── controle.js     tela da Campanha: guias e controle de sessões
│   ├── cloud.js        nuvem (Supabase): conta e fichas
│   ├── convite.js      campanha na nuvem (Mestre) e convite por link (Jogador)
│   ├── mesa-viva.js    mesa ao vivo (Realtime) e tela da TV
│   ├── efeitos-mapa.js áreas de mágica, névoa e ícones de condição no tabuleiro
│   ├── recompensas.js  recompensas das sessões chegando à ficha do jogador
│   ├── mesa-centro.js  Mesa com o Tabuleiro no centro (palco com gaveta de guias)
│   └── painel.js       painel do Início (personagens, campanhas, continuar a sessão)
├── data/
│   ├── advantages.json     vantagens
│   ├── disadvantages.json  desvantagens
│   ├── skills.json         perícias
│   ├── spells.json         mágicas (Magia + Grimório)
│   ├── equipment.json      armas, armaduras, escudos e campos de força
│   ├── powers.json         poderes psíquicos e super-poderes
│   ├── cyberware.json      cyberware
│   └── fantasy.json        tipos de personagem e línguas de Yrth
├── ROADMAP.md          funções planejadas
├── ferramentas/        scripts de apoio (pacote de teste)
└── supabase/           tabelas da nuvem (fichas; campanhas, convites e mesa ao vivo)
```

A ordem dos arquivos de `js/` importa: cada um usa o que os anteriores criaram.
A lista fica em `js/app.js`. Ao criar um arquivo novo, inclua o nome lá.

## Testar sem o site

O navegador não deixa um arquivo aberto direto do computador ler os `.json`.
Para testar assim, gere o pacote de teste:

```
python3 ferramentas/montar_pacote_teste.py VTT-gurps3e-teste.zip
```

Depois é só descompactar e abrir o `index.html`.

Para pôr uma versão de teste no ar sem mexer no site, copie o app para a pasta `teste/` do `main`:

```
python3 ferramentas/publicar_teste.py teste
```

Ela abre em `…/VTT-gurps3e/teste/`, com um selo "Versão de teste", e guarda tudo no navegador com nomes próprios (não mistura com o site).

## Fichas na nuvem (opcional)

Com login por e-mail e senha, as fichas ficam salvas no Supabase e abrem em qualquer aparelho.
Sem login, o app funciona como antes, salvando só no navegador.

1. Crie a tabela rodando `supabase/personagens.sql` no SQL Editor do Supabase.
2. Em Authentication → URL Configuration, use o endereço do site como Site URL.
3. Em `js/cloud.js`, preencha `CLOUD_CFG` com a Project URL e a Publishable key (ou anon key).
   Essas duas são públicas. Nunca coloque a chave secret / service_role no site.

Enquanto `CLOUD_CFG` estiver vazio, os botões de nuvem não aparecem.

## Palco da Mesa, efeitos, névoa e recompensas (em teste, 1.19-teste)

- **Palco**: o Tabuleiro ocupa a tela como um tampo de mesa. As ferramentas flutuam no alto do mapa e a ordem de ação vira uma fila de retratos embaixo. À direita (no celular, embaixo) fica uma gaveta com guias (Personagem, Seleção, Campanha, Rolagens) e os dados sempre à mão.
- **Áreas de mágica**: ferramenta ✨ Área, em círculo (raio em hexes) ou linha, com cor e nome. Jogadores na mesa ao vivo também desenham as deles (até 6); o Mestre vê e pode apagar.
- **Névoa**: ferramenta 🌫 Névoa. Ligada, os jogadores só veem os hexes revelados; o Mestre pinta com pincel de 1, 7 ou 19 hexes, ou revela e cobre tudo. Inimigos na névoa não são enviados aos jogadores.
- **Ícones de condição** nos tokens (Atordoado, Caído, Sangrando…), também nos inimigos que os jogadores veem.
- **Recompensas**: ao encerrar a sessão, os pontos e itens de Recompensas vão aos jogadores com as regras (nuvem ou arquivo da campanha). O jogador aceita na ficha, no Início ou na Mesa: os pontos entram na Evolução e no total, os itens no equipamento. Mudar as regras da campanha não apaga mais os pontos ganhos.

## Mesa no Tabuleiro e painel inicial (em teste, 1.18-teste)

- **Mesa**: abre direto no Tabuleiro. Ao lado (no celular, embaixo do mapa) fica um painel pelo papel: o Jogador vê a ficha resumida (PV, PF, condições, defesas, ataques e atributos, com rolagem); o Mestre vê os NPCs e os mapas da campanha, para pôr na mesa sem sair do tabuleiro. As outras guias viram "Ficha completa" e "Painel do Mestre".
- **Início**: abaixo dos cartões de papel, o Jogador vê os personagens (o aberto e os da nuvem) e a campanha; o Mestre vê as campanhas (a aberta e as da nuvem) e "Continuar a última sessão", que reabre a Mesa no mesmo mapa e na mesma vez.

## Campanhas na nuvem, convite e mesa ao vivo (em teste, 1.17-teste)

1. Rode `supabase/campanhas.sql` no SQL Editor (depois do `personagens.sql`).
2. Em Realtime → Settings, desligue "Allow public access": assim só o Mestre e quem entrou pelo convite entram no canal da mesa.

Como funciona:
- **Mestre**: em Campanha → Personagens e NPCs, "Salvar a campanha na nuvem". A campanha inteira (configurações, NPCs, mapas, sessões) vai para a conta dele, e as mudanças seguintes vão sozinhas. Aparece o código do convite, o link, Copiar, WhatsApp, Trocar código e Fechar convites.
- **Jogador**: abre o link `?convite=CODIGO`, entra com a conta e escolhe uma ficha da nuvem (ou a ficha aberta, que sobe para a nuvem). Cada entrada leva um personagem. As regras da campanha (o mesmo conteúdo do arquivo exportado) chegam sozinhas à ficha, e voltam a ser conferidas a cada vez que ele abre o app.
- **Mesa ao vivo**: o navegador do Mestre manda na mesa. Os jogadores pedem para mover o próprio token e para mudar PV, PF e condições do próprio personagem; o Mestre confere, aplica e repassa o estado. Inimigos e NPCs chegam aos jogadores só com o PV em palavras (ileso, ferido, muito ferido, quase caindo, morrendo, caído, morto). Tokens que o Mestre esconde não são enviados. As rolagens aparecem para todos; o Mestre pode rolar escondido. Se o Mestre sair, a mesa fica parada até ele voltar.
- **Tela da TV**: `?tv=1` (botão "📺 Tela da TV" na Mesa) abre só o mapa, sem botões, para a mesa presencial.

## Planejado

Os planos ficam num lugar só: [ROADMAP.md](ROADMAP.md).
