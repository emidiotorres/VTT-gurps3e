# VTT GURPS 3ª Edição

Ficha e mesa virtual para GURPS 3e (versão 1.16).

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
- ✅ Importar o bestiário do GURPS para o bestiário do Mestre (GURPS Bestiary e GURPS Fantasy Bestiary).
- No tabuleiro, mostrar condições e áreas de mágicas (domo, círculo de efeito e similares).

### Painel inicial mais completo

Em vez de abrir direto a ficha, um painel inicial. Hoje o app já abre na tela Início, com os
cartões da Ficha, da Mesa de Jogo e da Campanha.

- [ ] Últimos personagens utilizados (hoje o cartão da Ficha mostra só o personagem aberto).
- [ ] Campanhas em andamento (hoje há uma campanha por vez).
- [ ] Botão para continuar a última sessão (a Mesa guarda o estado no navegador, mas não há esse botão no Início).
- ✅ Acesso rápido à ficha e à mesa.

### Painel do Mestre

Um painel do Mestre separado da ficha dos jogadores. Hoje ele existe como o modo Mestre
da Mesa de Jogo e da aba Campanha.

- ✅ Cadastro de NPCs e inimigos (bestiário e "Criar inimigo próprio" na Mesa, modo Mestre).
- ✅ Controle de PV e PF de todos os participantes (personagens e inimigos).
- [ ] Criação de encontros (hoje os inimigos entram direto na mesa; falta montar e guardar encontros para depois).
- [ ] Registro de tesouros e recompensas (hoje só há "Itens da sessão" em cada personagem).
- ✅ Anotações privadas (Notas do Mestre e Observações da campanha).
- [ ] Controle de sessões (numerar sessões, datas, abrir e fechar cada uma).
- ✅ Registro de acontecimentos importantes (Registro da sessão, com data e hora).
- ✅ Consulta rápida às fichas dos jogadores (botão "Consultar ficha").

### Sistema de campanhas

Ampliar a aba Campanha para funcionar como um pequeno gerenciador de RPG.

- ✅ Nome, descrição e ambientação.
- ✅ Regras específicas da mesa (regras opcionais e regras da casa).
- ✅ Limite de pontos dos personagens.
- ✅ Limite de desvantagens.
- [ ] Lista de jogadores (hoje o nome do jogador aparece só dentro de cada ficha importada).
- ✅ Personagens vinculados (fichas importadas no modo Mestre).
- [ ] NPCs e antagonistas guardados na campanha (hoje os inimigos ficam só na mesa atual).
- [ ] Locais importantes.
- [ ] Histórico das sessões (hoje há um único registro contínuo, sem separar por sessão).

### Ficha dividida por abas

A ficha mostra muita coisa em sequência. Hoje ela tem 3 colunas no computador e 3 abas só no
celular (Atributos, Vantagens e perícias, Equipamento e combate). A ideia é ter 6 abas em
qualquer tela, para rolar menos e achar as coisas mais rápido durante o jogo:

- [ ] Identificação e atributos.
- [ ] Vantagens e desvantagens.
- [ ] Perícias e manobras.
- [ ] Magias e poderes.
- [ ] Equipamentos e inventário.
- [ ] Histórico e anotações.
