# VTT GURPS 3ª Edição

Ficha e mesa virtual para GURPS 3e (versão 1.15).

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
│   ├── session.js      acompanhamento de sessão
│   ├── theme.js        tema visual e foto do personagem
│   ├── dice.js         rolador de dados 3D
│   ├── combat.js       mesa de jogo: combate, mágicas, bestiário e tabuleiro
│   ├── inventory.js    arsenal: armas, armaduras e itens personalizados
│   ├── effects.js      efeitos 3D e transições
│   ├── icons.js        desenhos embutidos
│   ├── home.js         tela inicial e fundo animado
│   └── cloud.js        nuvem (Supabase)
├── data/
│   ├── advantages.json     vantagens
│   ├── disadvantages.json  desvantagens
│   ├── skills.json         perícias
│   ├── spells.json         mágicas (Magia + Grimório)
│   ├── equipment.json      armas, armaduras, escudos e campos de força
│   ├── powers.json         poderes psíquicos e super-poderes
│   ├── cyberware.json      cyberware
│   └── fantasy.json        tipos de personagem e línguas de Yrth
├── ferramentas/        scripts de apoio (pacote de teste)
└── supabase/           tabela da nuvem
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

## Fichas na nuvem (opcional)

Com login por e-mail e senha, as fichas ficam salvas no Supabase e abrem em qualquer aparelho.
Sem login, o app funciona como antes, salvando só no navegador.

1. Crie a tabela rodando `supabase/personagens.sql` no SQL Editor do Supabase.
2. Em Authentication → URL Configuration, use o endereço do site como Site URL.
3. Em `js/cloud.js`, preencha `CLOUD_CFG` com a Project URL e a Publishable key (ou anon key).
   Essas duas são públicas. Nunca coloque a chave secret / service_role no site.

Enquanto `CLOUD_CFG` estiver vazio, os botões de nuvem não aparecem.

## Planejado

Próximos passos da nuvem e da mesa (ainda não feitos):

- Salvar as mesas na nuvem (estado da Mesa e do modo Mestre).
- Salvar as configurações da mesa na nuvem (regras da campanha, livros e arsenal).
- Importar o bestiário do GURPS para o bestiário do Mestre.
- No tabuleiro, mostrar condições e áreas de mágicas (domo, círculo de efeito e similares).
