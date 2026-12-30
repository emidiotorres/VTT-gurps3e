# VTT GURPS 3ª Edição

Ficha e mesa virtual para GURPS 3e (versão 2.1.1).

Site: https://emidiotorres.github.io/VTT-gurps3e/

## Como o projeto está organizado

```
VTT-gurps3e/
├── index.html          a página (só o HTML; estilos e código ficam nas pastas abaixo)
├── manifest.webmanifest  nome, ícone e cores do app instalado no celular
├── assets/
│   ├── app/            ícones do app instalado no celular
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
│   ├── cloud.css       janela da nuvem (login), convite e aprovação
│   ├── palco.css       palco da Mesa
│   └── toque.css       celular e tablet (só telas estreitas ou de toque)
├── js/                 GERADO pelo TypeScript a partir de src/; não edite aqui
├── src/                código em TypeScript (carregado nesta ordem pelo app)
│   ├── tipos.d.ts      tipos: ficha, campanha, mágicas e dados
│   ├── app.ts          ponto de partida: lê os dados e carrega os outros arquivos
│   ├── database.ts     monta o banco de dados (DB) a partir de data/
│   ├── attributes.ts   atributos, pontos e características derivadas
│   ├── skills.ts       perícias e manobras
│   ├── equipment.ts    armas, armaduras, carga e livros ativos
│   ├── magic.ts        magia: escolas e pré-requisitos
│   ├── races.ts        raças
│   ├── campaign.ts     campanha: perfil do Mestre e livros permitidos
│   ├── character.ts    ficha: telas, salvar/abrir e impressão
│   ├── session.ts      estado da sessão, consulta rápida da ficha e aba Campanha
│   ├── theme.ts        tema visual e foto do personagem
│   ├── dados3d.ts      desenho dos dados em canvas e lançamento livre na mesa
│   ├── dice.ts         rolador de dados 3D
│   ├── combat.ts       mesa de jogo: combate, mágicas, bestiário e tabuleiro
│   ├── inventory.ts    arsenal: armas, armaduras e itens personalizados
│   ├── effects.ts      efeitos 3D e transições
│   ├── icons.ts        lista dos desenhos (PNGs em assets/icons)
│   ├── home.ts         tela inicial e fundo animado
│   ├── papel.ts        papel (Jogador ou Mestre), NPCs e mapas da campanha
│   ├── controle.ts     tela da Campanha: guias e controle de sessões
│   ├── cloud.ts        nuvem (Supabase): conta e fichas
│   ├── convite.ts      campanha na nuvem (Mestre) e convite por link (Jogador)
│   ├── usuarios.ts     nome de usuário e convite para a campanha pelo nome
│   ├── mesa-viva.ts    mesa ao vivo (Realtime) e tela da TV
│   ├── entrada.ts      ficha criada na mesa, enviada ao Mestre e aprovada por ele
│   ├── efeitos-mapa.ts áreas de mágica, névoa e ícones de condição no tabuleiro
│   ├── recompensas.ts  recompensas das sessões chegando à ficha do jogador
│   ├── limpar-campo.ts limpar o campo de batalha, desfazer e personagens guardados
│   ├── handout-papel.ts desenho dos handouts (papel, letra, lacre e manchas) em canvas
│   ├── handouts.ts     cartas e bilhetes do Mestre na tela dos jogadores e da TV
│   ├── som-sintese.ts  ambientes, músicas e efeitos feitos pelo próprio navegador (sem arquivos)
│   ├── sons.ts         mesa de som do Mestre, cenas, e o som na TV e nos aparelhos dos jogadores
│   ├── arvore.ts       Árvore genealógica: o lugar de cada pessoa e as linhas da família
│   ├── fichas.ts       Onde cada ficha de NPC ou personagem aparece: Biblioteca, mapas, sessões e handouts
│   ├── entregas.ts     O que o Mestre mostra aos jogadores: mapa, calendário, mural e livro
│   ├── tela-livre.ts   Quadro de arrastar e aproximar, usado pelo mapa do mundo e pelo mural
│   ├── nomes.ts        Gerador de nomes
│   ├── lixeira.ts      Lixeira e histórico de versões (neste navegador)
│   ├── mapa-mundo.ts   Mapa do mundo: alfinetes, rotas, áreas e escala
│   ├── calendario.ts   Calendário do mundo e linha do tempo (inativo: ver INATIVAS em app.ts)
│   ├── mural.ts        Mural de investigação: imagens, recados e palavras num campo livre (inativo: ver INATIVAS em app.ts)
│   ├── linguas.ts      Línguas inventadas: tradução, dicionário e alfabeto
│   ├── livro.ts        Livro da campanha: PDF, EPUB e Word
│   ├── bicho.ts        Inimigo do bestiário que vira NPC da campanha
│   ├── gerador.ts      Sorteia fichas de NPC completas, dentro das regras da campanha
│   ├── teia.ts         Teia de ligações: o desenho das entradas e das linhas entre elas
│   ├── biblioteca.ts   Biblioteca do mundo: entradas, ligações, segredos e o que os jogadores já conhecem
│   ├── mesa-centro.ts  Mesa com o Tabuleiro no centro (palco com gaveta de guias)
│   ├── toque.ts        celular e tablet: menu do topo e zoom com dois dedos
│   └── painel.ts       painel do Início (personagens, campanhas, continuar a sessão)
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
├── supabase/           tabelas da nuvem (fichas; campanhas, convites e mesa ao vivo)
└── teste/              cópia de teste, publicada em …/VTT-gurps3e/teste/
```

A ordem dos arquivos importa: cada um usa o que os anteriores criaram.
A lista fica em `src/app.ts`. Ao criar um arquivo novo, inclua o nome lá e em `tsconfig.json`.

## Mudar o código

Edite só `src/`. Depois gere os arquivos de `js/` e guarde os dois no mesmo commit:

```
npm install      # só na primeira vez
npm run check    # confere os tipos
npm run build    # gera js/
```

O GitHub Pages publica o `main` como está, sem rodar o build. Por isso `js/` também fica no repositório.

## Testar sem o site

O navegador não deixa um arquivo aberto direto do computador ler os `.json`.
Para testar assim, gere o pacote de teste:

```
python3 ferramentas/montar_pacote_teste.py VTT-gurps3e-teste.zip
```

Depois é só descompactar e abrir o `index.html`.

Para pôr uma versão de teste no ar sem mexer no site, copie o app para a pasta `teste/`:

```
python3 ferramentas/publicar_teste.py teste
```

Ela abre em `…/VTT-gurps3e/teste/`, com um selo "Versão de teste", e guarda tudo no navegador com nomes próprios (não mistura com o site).

## Instalar no celular

- Android (Chrome): abra o site, toque em ⋮ e em "Adicionar à tela inicial" ou "Instalar app".
- iPhone (Safari): abra o site, toque em Compartilhar e em "Adicionar à Tela de Início".

O app instalado abre sempre a versão publicada do site e precisa de internet: não há service worker, para não prender versões antigas.
No iPhone, o app guarda os dados separado do Safari. Salve as fichas na nuvem ou em `.json` antes de instalar.

## Fichas na nuvem (opcional)

Com login por e-mail e senha, as fichas ficam salvas no Supabase e abrem em qualquer aparelho.
Sem login, o app funciona como antes, salvando só no navegador.

1. Crie as tabelas rodando `supabase/personagens.sql`, `supabase/campanhas.sql`, `supabase/usuarios.sql` e `supabase/handouts.sql`, nesta ordem, no SQL Editor do Supabase. Em Realtime → Settings, desligue "Allow public access".
2. Em Authentication → URL Configuration, use o endereço do site como Site URL.
3. Em `src/cloud.ts`, preencha `CLOUD_CFG` com a Project URL e a Publishable key (ou anon key).
   Essas duas são públicas. Nunca coloque a chave secret / service_role no site.

Enquanto `CLOUD_CFG` estiver vazio, os botões de nuvem não aparecem.

## Planejado

Os planos ficam num lugar só: [ROADMAP.md](ROADMAP.md).
