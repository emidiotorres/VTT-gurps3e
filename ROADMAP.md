# Funções planejadas

Lista única de planos do VTT GURPS 3e. Cada item vira uma entrada no histórico de mudanças quando for feito.

## Primeiro: testar numa mesa real

Pedido do Daniel: parar de acrescentar recursos até jogar uma sessão real com o app.
O plano do fluxo Jogador → Ficha → Mesa e Mestre → Campanha → Mesa, com o Tabuleiro no centro,
está no documento "Fluxo Jogador, Mestre e Mesa" do projeto. As etapas, em resumo:

- [ ] Etapa 0: testar com o que já existe (Mestre com o Tabuleiro na TV, jogadores com a Ficha no celular).
- [x] Etapa 1: limpeza do que era redundante (código antigo da Mesa, ícones repetidos, arquivo de itens à parte, dois roteiros).
- [ ] Etapa 2: escolha "Sou Jogador" / "Sou Mestre" no Início e barra do topo pelo papel (em teste). A Mesa abre no Tabuleiro, com o painel do papel ao lado (em teste, 1.18-teste).
- [ ] Etapa 3: a Campanha guarda NPCs e mapas (em teste: NPC criado na Ficha; mapa com imagem e grade, aberto no Tabuleiro).
- [ ] Etapa 4: mesa na nuvem e convite por link; tabuleiro ao vivo em todas as telas (em teste, 1.17-teste: campanha na nuvem, convite, mesa ao vivo e tela da TV; falta testar com o Supabase de verdade).
- [ ] Recompensas na ficha, áreas de mágica, névoa e o palco da Mesa (em teste, 1.19-teste).
- [ ] Etapa 5: painel inicial (em teste, 1.18-teste: personagens, campanhas e "Continuar a última sessão") e ficha em abas, conforme o teste mostrar. (Controle de sessões: em teste na tela da Campanha.)

Os itens abaixo esperam o teste.

## Em andamento

- [ ] Ícones desenhados dos 18 blocos da ficha (1 de 18 na v1.14)
- [ ] Cabeçalho novo (`versoes/v1.15-cabecalho/`)

## Próximas: app online e nuvem

Pedidas para depois que o site e as fichas na nuvem estiverem funcionando.

- [ ] Mesas na nuvem: salvar o estado da Mesa e do modo Mestre (PV, PF, condições, ordem de ação, anotações) junto das fichas. (Em teste: o tabuleiro ao vivo fica na tabela mesas.)
- [ ] Configurações da mesa na nuvem: regras da campanha, livros ligados e arsenal salvos na conta do Mestre. (Em teste: campanha na nuvem.)
- [x] Bestiário do GURPS: GURPS Bestiary e GURPS Fantasy Bestiary no bestiário do Mestre.
- [ ] Tabuleiro com efeitos visíveis: condições nas fichas dos personagens e áreas de mágicas (domo, círculo de efeito e similares) desenhadas no mapa.

## Próximas, vindas das fichas dos jogadores

Levantadas ao ler as 8 fichas de Word e PDF dos jogadores (Shiro, Korgul, Tonan, Killian, Thorin, Syllas, Angus, Bugbag).

- [ ] Criador de raças na Campanha (nome, custo, ajustes de atributo, traços raciais), exportado aos jogadores como o arsenal. Resolve Akuma e Huk.
- [ ] Vantagens e desvantagens personalizadas, salvas na campanha (ex.: Marca Sombria, Incapaz de aprender magia).
- [ ] Mágicas personalizadas: nome, escola, dificuldade e custo (ex.: Usurpar).
- [ ] RD e DP naturais somadas à armadura em todos os locais.
- [ ] Bônus fixo de dano desarmado (Caratê, soco inglês) direto em Soco e Chute.
- [ ] Campo "Ligações e aliados", separado da história e visível na Mesa.
- [ ] Painel de avisos: pontos que não fecham, desvantagem com sinal trocado, Aptidão Mágica sem mágicas, carga pesada.
- [ ] Importação guiada: colar o texto de uma ficha de Word e conferir o que o app sugeriu.

## Próximas: painel inicial, Mestre, campanhas e ficha por abas

Pedidas pelo Daniel. ✅ = o app já tem hoje.

Painel inicial mais completo (hoje: tela Início com cartões da Ficha, Mesa e Campanha)
- [ ] Últimos personagens utilizados
- [ ] Campanhas em andamento
- [ ] Botão para continuar a última sessão
- [x] Acesso rápido à ficha e à mesa

Painel do Mestre (hoje: modo Mestre da Mesa e da aba Campanha)
- [x] Cadastro de NPCs e inimigos (bestiário e inimigo próprio)
- [x] Controle de PV e PF de todos os participantes
- [ ] Criação de encontros guardados para depois
- [ ] Registro de tesouros e recompensas (hoje só "Itens da sessão" por personagem)
- [x] Anotações privadas (Notas do Mestre, Observações da campanha)
- [ ] Controle de sessões
- [x] Registro de acontecimentos importantes (Registro da sessão)
- [x] Consulta rápida às fichas dos jogadores

Sistema de campanhas (aba Campanha)
- [x] Nome, descrição e ambientação
- [x] Regras específicas da mesa
- [x] Limite de pontos dos personagens
- [x] Limite de desvantagens
- [ ] Lista de jogadores
- [x] Personagens vinculados (fichas importadas no modo Mestre)
- [ ] NPCs e antagonistas guardados na campanha
- [ ] Locais importantes
- [ ] Histórico das sessões

Ficha dividida em 6 abas em qualquer tela (hoje: 3 colunas no computador, 3 abas no celular)
- [ ] Identificação e atributos
- [ ] Vantagens e desvantagens
- [ ] Perícias e manobras
- [ ] Magias e poderes
- [ ] Equipamentos e inventário
- [ ] Histórico e anotações

## Feitas

- [x] Correção dos dados 3D em navegadores sem cubo 3D (v1.1)
- [x] Suplemento GURPS Psiquismo (v1.2)
- [x] Suplemento GURPS Supers (v1.3)
- [x] Suplemento GURPS Cyberpunk (v1.4) e tema Neon (v1.4.1)
- [x] Suplemento GURPS Viagem Espacial (v1.5)
- [x] Suplemento GURPS Ultra-Tech (v1.6)
- [x] Suplemento GURPS Fantasy Folk: raças e traços raciais (v1.15)
- [x] Efeitos 3D e transições (v1.7)
- [x] Tela inicial e visual por raça (v1.8)
- [x] Logo VTT GURPS (v1.9, nova na v1.14)
- [x] Arsenal com armas de longo alcance (v1.10)
- [x] Ícones desenhados das 18 raças (v1.11 a v1.13)

Texto OCR dos livros escaneados: `fontes/texto-ocr/` na pasta do projeto (fora do repositório).
