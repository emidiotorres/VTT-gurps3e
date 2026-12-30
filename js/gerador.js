"use strict";
/* Gerador de NPC e de personagem do Jogador: sorteia fichas completas e válidas, dentro das configurações da campanha
   (pontos, teto de desvantagens, NH e atributo máximos, livros, raças permitidas, proibições e dinheiro inicial).
   Os tipos seguem as sugestões do Fantasy (págs. 116–119) e o uso comum; o texto de aparência e história é nosso.
   Cada traço é "chave" ou "chave/n" (n = nível ou opção). Cada perícia é "Nome" ou "Nome|especialização". */
const Gerador = (function () {
    const LAMINA = ['montante', 'montante_aguda', 'cimitarra'], DUAS = ['espadao', 'machado2', 'martelo'], HASTE = ['lanca', 'alabarda', 'falcione'], CURTAS = ['gladio', 'machadinha', 'maca_pequena', 'porrete'], POBRES = ['porrete', 'bastao', 'facao', 'faca'], ARCOS = ['arco_medio', 'arco_curto', 'besta'];
    const MOCHILA = [['Mochila', 1, 30], ['Odre de água', 1, 10], ['Rações de viagem (3 refeições)', .75, 6]];
    const TIPOS = {
        guarda: { n: 'Guarda', g: 'medieval', at: [3, 3, 1, 3], adv: ['reflexos', 'prontidao/1', 'hipoalgia', 'poderes_legais/0', 'recuperacao'], dis: ['dever', 'teimosia', 'preguica', 'honestidade', 'gula', 'mau_humor', 'intolerancia/0'], pf: ['Briga'], po: ['Conhecimento do Terreno|a cidade', 'Manha', 'Interrogatório', 'Corrida', 'Detecção de Mentiras', 'Jogo', 'Liderança'], armas: [['lanca', 'gladio', ...LAMINA, 'maca']], escudo: 4, arm: 3, itens: [['Apito', 0, 5], ['Lanterna', 1, 20]] },
        mercenario: { n: 'Soldado ou mercenário', g: 'medieval', at: [3, 4, 1, 3], adv: ['reflexos', 'hipoalgia', 'recuperacao', 'bom_senso', 'rijeza/0', 'hierarquia/1'], dis: ['cobica', 'excesso_confianca', 'sanguinolencia', 'impulsividade', 'teimosia', 'alcoolismo/0', 'codigo_honra/0', 'inimigos', 'reputacao_neg'], pf: ['Briga'], po: ['Sacar Rápido|espada', 'Cavalgar|cavalo', 'Corrida', 'Tática', 'Jogo', 'Primeiros Socorros/NT', 'Armeiro/NT|armas brancas', 'Sobrevivência|estrada', 'Liderança'], armas: [[...LAMINA, 'machado', 'maca', 'lanca'], ARCOS], escudo: 4, arm: 3, itens: MOCHILA },
        cavaleiro: { n: 'Cavaleiro', g: 'medieval', at: [3, 4, 2, 3], tem: ['status/2', 'riqueza/0'], adv: ['reflexos', 'patrono', 'poderes_legais/1', 'reputacao', 'prontidao/1', 'aliado'], dis: ['codigo_honra/2', 'dever', 'senso_dever/1', 'voto', 'excesso_confianca', 'honestidade', 'inimigos'], pf: ['Cavalgar|cavalo', 'Lança de Justa'], po: ['Heráldica', 'Trato Social', 'Tática', 'Liderança', 'Falcoaria', 'Estratégia', 'Diplomacia', 'Dança'], armas: [LAMINA, ['lanca_justa']], escudo: 4, arm: 4, itens: [['Brasão bordado', .5, 30]] },
        barbaro: { n: 'Bárbaro', g: 'medieval', at: [5, 3, 0, 4], adv: ['hipoalgia', 'rijeza/0', 'reflexos', 'senso_direcao', 'recuperacao', 'ouvido/2', 'imunidade'], dis: ['furia', 'impulsividade', 'mau_humor', 'excesso_confianca', 'sanguinolencia', 'estigma/0', 'credulidade'], pf: ['Sobrevivência|ermo', 'Briga'], po: ['Rastreamento', 'Natação', 'Escalada', 'Corrida', 'Furtividade', 'Naturalista', 'Boemia'], armas: [['machado', ...DUAS, 'machado2'], ['r_machadinha']], arm: 2, itens: [['Pele de animal', 2, 20], ...MOCHILA] },
        bandido: { n: 'Bandido', g: 'medieval', at: [2, 4, 1, 3], adv: ['reflexos', 'nocao_perigo', 'visao_noturna', 'hipoalgia', 'sorte/0'], dis: ['cobica', 'pobreza/0', 'inimigos', 'reputacao_neg', 'sadismo', 'covardia', 'aparencia_neg/0', 'mau_humor', 'zarolho'], pf: ['Briga', 'Furtividade'], po: ['Manha', 'Lábia', 'Sobrevivência|floresta', 'Rastreamento', 'Jogo', 'Fuga', 'Interrogatório', 'Cavalgar|cavalo', 'Camuflagem'], armas: [[...CURTAS, 'machado', 'lanca'], ['arco_curto', 'arco_medio']], arm: 2, itens: MOCHILA },
        ladrao: { n: 'Ladrão', g: 'medieval', at: [0, 5, 3, 2], adv: ['prontidao/1', 'nocao_perigo', 'ultraflex', 'visao_noturna', 'sorte/0', 'ambidestria'], dis: ['cobica', 'cleptomania', 'excesso_confianca', 'inimigos', 'pobreza/0', 'covardia', 'mentir'], pf: ['Furtividade', 'Punga', 'Arrombamento/NT', 'Escalada'], po: ['Manha', 'Lábia', 'Prestidigitação', 'Acrobacia', 'Fuga', 'Ocultamento', 'Jogo', 'Corrida', 'Disfarce', 'Armadilhas/NT'], armas: [['faca', 'adaga', 'facao'], ['r_faca']], arm: 1, itens: [['Gazuas', 0, 30], ['Corda (10 m)', .75, 15]] },
        assassino: { n: 'Assassino ou espião', g: 'medieval', at: [1, 5, 3, 2], adv: ['reflexos', 'nocao_perigo', 'visao_noturna', 'prontidao/1', 'ambidestria', 'patrono'], dis: ['inimigos', 'fanatismo', 'excesso_confianca', 'sadismo', 'dever', 'voto', 'paranoia'], pf: ['Furtividade', 'Disfarce', 'Dissimulação'], po: ['Venefício', 'Acrobacia', 'Escalada', 'Sombra', 'Lábia', 'Ocultamento', 'Arrombamento/NT', 'Fuga', 'Detecção de Mentiras', 'Trato Social'], armas: [['adaga', 'faca', 'gladio', 'rapieira'], ['r_adaga', 'besta']], arm: 1, itens: [['Frasco de veneno', .1, 50], ['Capa escura', 1, 20]] },
        cacador: { n: 'Caçador ou patrulheiro', g: 'medieval', at: [2, 4, 2, 3], adv: ['senso_direcao', 'prontidao/1', 'empatia_animais', 'visao/2', 'ouvido/1', 'reflexos', 'recuperacao'], dis: ['timidez/0', 'inimigos', 'teimosia', 'senso_dever/1', 'veracidade', 'pobreza/0', 'intolerancia/0'], pf: ['Rastreamento', 'Sobrevivência|floresta', 'Furtividade'], po: ['Camuflagem', 'Naturalista', 'Primeiros Socorros/NT', 'Escalada', 'Meteorologia/NT', 'Pescaria', 'Adestramento de Animais', 'Armadilhas/NT', 'Corrida', 'Salto'], armas: [['arco_medio', 'arco_longo', 'arco_curto'], ['facao', 'machadinha', 'lanca']], arm: 2, itens: [['Aljava com 20 flechas', 1, 40], ...MOCHILA] },
        sacerdote: { n: 'Sacerdote ou monge', g: 'medieval', at: [1, 2, 5, 2], tem: ['clericato'], adv: ['voz', 'empatia', 'carisma/1', 'forca_vontade/1', 'patrono', 'reputacao'], dis: ['voto', 'dever', 'senso_dever/2', 'honestidade', 'fanatismo', 'pacifismo/0', 'intolerancia/0', 'gula'], pf: ['Teologia', 'Trovador'], po: ['Canto', 'Diplomacia', 'Pedagogia', 'Liderança', 'História', 'Primeiros Socorros/NT', 'Jurisprudência', 'Administração', 'Agronomia/NT', 'Detecção de Mentiras'], armas: [['bastao', 'maca_pequena']], arm: 0, letrado: true, itens: [['Símbolo sagrado', .1, 30], ['Livro de orações', 1, 50]] },
        curandeiro: { n: 'Curandeiro', g: 'medieval', at: [0, 2, 5, 2], adv: ['empatia', 'forca_vontade/1', 'imunidade', 'intuicao', 'reputacao'], dis: ['pacifismo/0', 'senso_dever/2', 'honestidade', 'timidez/0', 'dependentes', 'distracao', 'credulidade'], pf: ['Medicina/NT', 'Primeiros Socorros/NT', 'Diagnose/NT'], po: ['Naturalista', 'Botânica/NT', 'Venefício', 'Veterinária/NT', 'Cirurgia/NT', 'Culinária', 'Diplomacia', 'Psicologia', 'Ocultismo'], armas: [['bastao', 'faca']], arm: 0, itens: [['Bolsa de ervas', 1, 40], ['Ataduras', .5, 10]] },
        estudioso: { n: 'Estudioso ou escriba', g: 'medieval', at: [0, 1, 6, 1], adv: ['memoria/0', 'facilidade_linguas/2', 'talento_matematica', 'calculos', 'intuicao', 'patrono'], dis: ['distracao', 'disopia/0', 'timidez/1', 'credulidade', 'teimosia', 'pacifismo/0', 'veracidade', 'covardia', 'magreza'], pf: ['Pesquisa', 'História', 'Escrita'], po: ['Literatura', 'Matemática', 'Teologia', 'Heráldica', 'Jurisprudência', 'Astronomia/NT', 'Pedagogia', 'Caligrafia', 'Ocultismo', 'Língua|antiga'], armas: [['faca', 'adaga']], arm: 0, letrado: true, itens: [['Material de escrita', .5, 20], ['Livro', 1, 100]] },
        mercador: { n: 'Mercador', g: 'medieval', at: [0, 2, 5, 2], tem: ['riqueza/0'], adv: ['carisma/1', 'bom_senso', 'calculos', 'empatia', 'sorte/0', 'reputacao', 'facilidade_linguas/2'], dis: ['cobica', 'avareza', 'covardia', 'gula', 'excesso_peso', 'dependentes', 'mentir', 'honestidade', 'pacifismo/0'], pf: ['Comércio', 'Lábia', 'Detecção de Mentiras'], po: ['Contabilidade', 'Manha', 'Diplomacia', 'Administração', 'Carreiro', 'Conhecimento do Terreno|a rota', 'Trato Social', 'Cavalgar|cavalo', 'Captação'], armas: [['adaga', 'gladio', 'porrete']], arm: 0, letrado: true, itens: [['Balança e pesos', 1, 35], ['Livro-caixa', 1, 40]] },
        nobre: { n: 'Nobre', g: 'medieval', at: [1, 3, 4, 2], tem: ['riqueza/1', 'status/3'], adv: ['aparencia/0', 'carisma/1', 'poderes_legais/1', 'patrono', 'voz', 'reputacao'], dis: ['excesso_confianca', 'dever', 'inimigos', 'megalomania', 'luxuria', 'codigo_honra/1', 'fanfarronice', 'inveja', 'teimosia', 'preguica'], pf: ['Trato Social', 'Heráldica', 'Política'], po: ['Diplomacia', 'Liderança', 'Administração', 'Dança', 'Cavalgar|cavalo', 'Falcoaria', 'Lábia', 'Detecção de Mentiras', 'Jurisprudência', 'Literatura'], armas: [['rapieira', 'sabre', 'tercado', 'montante']], arm: 0, letrado: true, itens: [['Roupas finas', 2, 200], ['Anel de sinete', 0, 100]] },
        artesao: { n: 'Artesão', g: 'medieval', at: [3, 3, 2, 2], adv: ['reputacao', 'recuperacao', 'bom_senso', 'riqueza/0'], dis: ['teimosia', 'dependentes', 'honestidade', 'avareza', 'mau_humor', 'duro_ouvido', 'inveja', 'gula'], pf: ['#oficio', 'Comércio'], po: ['Marcenaria', 'Escultura', 'Detecção de Mentiras', 'Lábia', 'Conhecimento do Terreno|o bairro', 'Briga', 'Pedagogia', 'Boemia'], armas: [['martelo', 'machadinha', 'porrete', 'faca']], arm: 0, itens: [['Ferramentas do ofício', 5, 100], ['Avental de couro', 1, 15]] },
        campones: { n: 'Camponês', g: 'medieval', at: [3, 2, 0, 3], adv: ['recuperacao', 'imunidade', 'empatia_animais', 'senso_direcao', 'bom_senso'], dis: ['pobreza/0', 'credulidade', 'teimosia', 'dependentes', 'covardia', 'honestidade', 'timidez/0', 'intolerancia/0', 'status_neg/1'], pf: ['Agronomia/NT', 'Adestramento de Animais'], po: ['Carreiro', 'Culinária', 'Meteorologia/NT', 'Pescaria', 'Carpintaria', 'Briga', 'Naturalista', 'Canto', 'Boemia', 'Veterinária/NT'], armas: [['foice', 'bastao', 'machadinha', 'faca']], arm: 0, itens: [['Pão, queijo e cebolas', .5, 3]] },
        taverneiro: { n: 'Taverneiro', g: 'medieval', at: [2, 2, 3, 3], adv: ['carisma/1', 'bom_senso', 'empatia', 'riqueza/0', 'ouvido/2'], dis: ['cobica', 'gula', 'excesso_peso', 'dependentes', 'preguica', 'honestidade', 'avareza', 'fanfarronice', 'alcoolismo/0'], pf: ['Culinária', 'Comércio', 'Boemia'], po: ['Briga', 'Lábia', 'Manha', 'Detecção de Mentiras', 'Contabilidade', 'Jogo', 'Conhecimento do Terreno|a cidade', 'Administração'], armas: [['porrete', 'faca']], arm: 0, itens: [['Molho de chaves', .1, 5], ['Avental', .5, 5]] },
        bardo: { n: 'Bardo ou artista', g: 'medieval', at: [0, 3, 4, 2], adv: ['voz', 'aparencia/0', 'carisma/1', 'talento_musical/3', 'empatia', 'facilidade_linguas/2', 'sorte/0'], dis: ['luxuria', 'fanfarronice', 'impulsividade', 'preguica', 'excesso_confianca', 'mentir', 'alcoolismo/0', 'compulsao/0'], pf: ['Canto', 'Instrumento Musical|alaúde', 'Trovador'], po: ['Poesia', 'Dança', 'Atuação', 'Lábia', 'Boemia', 'Sex-Appeal', 'Prestidigitação', 'História', 'Manha', 'Literatura'], armas: [['tercado', 'adaga', 'faca']], arm: 0, itens: [['Alaúde', 1.5, 100]] },
        marinheiro: { n: 'Marinheiro ou pirata', g: 'medieval', at: [2, 4, 1, 3], adv: ['reflexos', 'senso_direcao', 'recuperacao', 'sorte/0', 'ouvido/1'], dis: ['alcoolismo/0', 'impulsividade', 'cobica', 'luxuria', 'reputacao_neg', 'excesso_confianca', 'maneta/0', 'zarolho', 'fanfarronice'], pf: ['Marinhagem/NT', 'Natação', 'Briga'], po: ['Escalada', 'Navegação/NT', 'Meteorologia/NT', 'Remo/Vela', 'Jogo', 'Boemia', 'Pescaria', 'Acrobacia', 'Manha', 'Carpintaria'], armas: [['cimitarra', 'facao', 'machadinha', 'gladio']], arm: 0, itens: [['Corda (10 m)', .75, 15]] },
        marcial: { n: 'Artista marcial', g: 'medieval', at: [2, 5, 2, 3], adv: ['reflexos', 'hipoalgia', 'ambidestria', 'forca_vontade/2', 'ultraflex', 'recuperacao'], dis: ['codigo_honra/1', 'voto', 'dever', 'honestidade', 'excesso_confianca', 'inimigos', 'pacifismo/0', 'pobreza/0'], pf: ['Caratê', 'Judô', 'Acrobacia'], po: ['Salto', 'Escalada', 'Furtividade', 'Primeiros Socorros/NT', 'Corrida', 'Teologia', 'Pedagogia', 'Trato Social (Dojo)', 'Intimidação'], armas: [['bastao', 'bastao_curto']], arm: 0, livro: 'artes_marciais', itens: [['Roupa de treino', 1, 20]] },
        militar: { n: 'Militar', g: 'moderno', at: [2, 4, 2, 3], adv: ['reflexos', 'hipoalgia', 'hierarquia/1', 'recuperacao', 'prontidao/1', 'rijeza/0'], dis: ['dever', 'senso_dever/1', 'excesso_confianca', 'teimosia', 'codigo_honra/0', 'mau_humor', 'alcoolismo/0'], pf: ['Briga', 'Tática', 'Faca'], po: ['Primeiros Socorros/NT', 'Sobrevivência|ermo', 'Camuflagem', 'Furtividade', 'Demolição/NT', 'Corrida', 'Traje de Combate/NT', 'Condução|carro', 'Liderança'], armas: [['faca', 'facao']], fogo: true, arm: 5 },
        policial: { n: 'Policial ou segurança', g: 'moderno', at: [2, 3, 3, 3], adv: ['poderes_legais/0', 'reflexos', 'prontidao/1', 'intuicao', 'bom_senso'], dis: ['dever', 'honestidade', 'senso_dever/1', 'mau_humor', 'alcoolismo/0', 'dependentes', 'teimosia', 'cobica'], pf: ['Briga', 'Criminologia/NT', 'Interrogatório'], po: ['Condução|carro', 'Manha', 'Detecção de Mentiras', 'Jurisprudência', 'Sombra', 'Primeiros Socorros/NT', 'Corrida', 'Psicologia'], armas: [['bastao_curto', 'porrete']], fogo: true, arm: 5 },
        criminoso: { n: 'Criminoso', g: 'moderno', at: [2, 4, 2, 2], adv: ['nocao_perigo', 'reflexos', 'sorte/0', 'visao_noturna'], dis: ['cobica', 'inimigos', 'reputacao_neg', 'sadismo', 'impulsividade', 'covardia', 'vicio', 'mentir', 'paranoia'], pf: ['Manha', 'Briga', 'Furtividade'], po: ['Arrombamento/NT', 'Lábia', 'Condução|carro', 'Ocultamento', 'Jogo', 'Punga', 'Falsificação/NT', 'Fuga', 'Interrogatório'], armas: [['faca', 'blackjack', 'porrete']], fogo: true, arm: 0 },
        tecnico: { n: 'Técnico ou mecânico', g: 'moderno', at: [1, 3, 5, 2], adv: ['talento_matematica', 'bom_senso', 'intuicao', 'recuperacao'], dis: ['distracao', 'teimosia', 'timidez/0', 'gula', 'mau_humor', 'preguica', 'dever'], pf: ['Mecânica/NT|motores', 'Eletrônica/NT|computadores', 'Operação de Computadores/NT'], po: ['Engenharia Mecânica/NT', 'Condução|carro', 'Comércio', 'Operação de Aparelhos Eletrônicos/NT', 'Armeiro/NT|armas leves', 'Programação de Computadores/NT', 'Jogo'], armas: [['faca']], arm: 0, letrado: true, itens: [['Ferramentas portáteis', 5, 200]] },
        cientista: { n: 'Cientista ou médico', g: 'moderno', at: [0, 2, 6, 1], adv: ['memoria/0', 'talento_matematica', 'intuicao', 'facilidade_linguas/2', 'reputacao'], dis: ['distracao', 'pacifismo/0', 'senso_dever/1', 'teimosia', 'disopia/0', 'megalomania', 'veracidade', 'timidez/0'], pf: ['Pesquisa', 'Medicina/NT', 'Fisiologia/NT'], po: ['Química/NT', 'Física/NT', 'Genética/NT', 'Diagnose/NT', 'Operação de Computadores/NT', 'Matemática', 'Escrita', 'Pedagogia', 'Primeiros Socorros/NT'], armas: [], arm: 0, letrado: true },
        piloto: { n: 'Piloto', g: 'moderno', at: [1, 5, 3, 2], adv: ['reflexos', 'visao/2', 'nocao_perigo', 'sorte/0', 'senso_direcao'], dis: ['excesso_confianca', 'impulsividade', 'fanfarronice', 'luxuria', 'dever', 'alcoolismo/0'], pf: ['Pilotagem|nave leve', 'Condução|carro'], po: ['Navegação/NT', 'Astronavegação', 'Mecânica/NT|motores', 'Operação de Aparelhos Eletrônicos/NT', 'Gravidade Zero/NT', 'Traje Pressurizado/NT', 'Jogo', 'Lábia', 'Pára-quedismo'], armas: [['faca']], fogo: true, arm: 0 },
        hacker: { n: 'Hacker', g: 'moderno', at: [0, 3, 6, 1], adv: ['talento_matematica', 'memoria/0', 'intuicao', 'calculos'], dis: ['inimigos', 'paranoia', 'timidez/1', 'excesso_confianca', 'compulsao/0', 'vicio', 'preguica'], pf: ['Hacking de Computador', 'Operação de Cyberdeck', 'Programação de Computadores/NT'], po: ['Operação de Computadores/NT', 'Eletrônica/NT|computadores', 'Manha', 'Lábia', 'Pesquisa', 'Falsificação/NT', 'Criminologia/NT'], armas: [['faca']], fogo: true, arm: 0, letrado: true, livro: 'cyberpunk' },
        executivo: { n: 'Executivo ou político', g: 'moderno', at: [0, 2, 6, 1], tem: ['riqueza/1'], adv: ['carisma/2', 'aparencia/0', 'status/2', 'bom_senso', 'voz', 'patrono'], dis: ['cobica', 'megalomania', 'inimigos', 'excesso_confianca', 'dever', 'mentir', 'luxuria', 'avareza'], pf: ['Administração', 'Lábia', 'Diplomacia'], po: ['Política', 'Contabilidade', 'Economia', 'Trato Social', 'Detecção de Mentiras', 'Jurisprudência', 'Liderança', 'Captação', 'Condução|carro'], armas: [], arm: 0, letrado: true },
        ...Magos.tipos
    };
    const OFICIOS = ['Ferreiro/NT', 'Carpintaria', 'Trabalhos em Couro', 'Cerâmica', 'Joalheiro/NT', 'Armeiro/NT|armas brancas', 'Culinária'];
    /* traços que não combinam */
    const BRIGAM = [['honestidade', 'mentir'], ['honestidade', 'cleptomania'], ['honestidade', 'cobica'], ['honestidade', 'sadismo'], ['veracidade', 'mentir'], ['covardia', 'excesso_confianca'], ['covardia', 'sanguinolencia'], ['covardia', 'furia'], ['covardia', 'codigo_honra'], ['pacifismo', 'furia'], ['pacifismo', 'sanguinolencia'], ['pacifismo', 'sadismo'], ['timidez', 'fanfarronice'], ['timidez', 'carisma'], ['timidez', 'luxuria'], ['aparencia', 'aparencia_neg'], ['riqueza', 'pobreza'], ['status', 'status_neg'], ['status', 'pobreza'], ['credulidade', 'paranoia'], ['forca_vontade', 'vontade_fraca'], ['excesso_peso', 'magreza'], ['reputacao', 'reputacao_neg'], ['visao', 'disopia'], ['visao', 'zarolho'], ['ouvido', 'duro_ouvido'], ['bom_senso', 'impulsividade'], ['memoria', 'distracao'], ['prontidao', 'distracao'], ['sadismo', 'senso_dever'], ['aptidao_magica', 'abascanto'], ['excesso_peso', 'obesidade'], ['ambidestria', 'maneta'], ['alfabetizacao', 'analfabetismo'], ['mau_humor', 'carisma']];
    const PECULIARIDADES = ['Coleciona botões', 'Fala consigo quando está só', 'Não senta de costas para a porta', 'Detesta gatos', 'Sempre com fome', 'Assobia quando fica com medo', 'Conta a mesma história toda noite', 'Só bebe água fervida', 'Acredita em presságios', 'Dá nome às próprias armas', 'Não gosta de dever favores', 'Ri nas horas erradas', 'Sempre chega antes da hora', 'Guarda comida nos bolsos', 'Evita falar da família', 'Aposta em qualquer coisa', 'Não confia em gente rica', 'Limpa as mãos o tempo todo', 'Reza antes de comer', 'Adora crianças', 'Tem medo de altura, mas não admite', 'Responde pergunta com pergunta', 'Trata animais melhor que pessoas', 'Dorme com a luz acesa', 'Corrige a fala dos outros'];
    const CABELO = ['pretos e curtos', 'castanhos e presos', 'grisalhos', 'ruivos e soltos', 'loiros e trançados', 'raspados', 'cacheados e escuros', 'longos e despenteados'], OLHOS = ['castanhos', 'verdes', 'cinzentos', 'negros', 'azuis', 'cor de mel'];
    const MARCA = ['Cicatriz na sobrancelha', 'Mãos calejadas', 'Falta um dente da frente', 'Voz rouca', 'Tatuagem no antebraço', 'Anda mancando quando faz frio', 'Sorriso fácil', 'Olhar cansado', 'Sardas no rosto', 'Queimadura antiga no pescoço', 'Postura impecável', 'Cheiro forte de fumo', 'Roupa remendada com capricho', 'Um brinco só', 'Nariz quebrado mais de uma vez'];
    const QUER = ['pagar uma dívida antes que o prazo acabe', 'encontrar uma pessoa da família que sumiu', 'juntar dinheiro para recomeçar longe daqui', 'vingar uma traição antiga', 'provar o próprio valor a quem duvidou', 'proteger alguém que não sabe do perigo', 'recuperar um objeto que foi roubado', 'ganhar a confiança de gente importante', 'esquecer o que viu na última viagem', 'cumprir uma promessa feita a quem morreu', 'subir de posição, custe o que custar', 'viver em paz e ficar longe de confusão'];
    const ESCONDE = ['passa informações a um rival', 'usa um nome falso', 'já deixou um companheiro para trás', 'deve um favor a um criminoso', 'sabe onde está escondido algo de valor', 'foi testemunha de um crime e se calou', 'está com uma doença e não contou a ninguém', 'tem sangue de uma família importante', 'rouba um pouco de quem lhe paga', 'fugiu de casa e ainda é alvo de buscas', 'ama quem não devia', 'nada de grave, mas age como se escondesse algo'];
    const PECAS = [[0, 1, 0, 0, 0, 2], [0, 3, 1, 1, 0, 2], [2, 4, 2, 2, 0, 3], [3, 6, 3, 3, 2, 3], [4, 10, 3, 3, 3, 3], [0, 13, 0, 0, 0, 3]]; // cabeça, tronco, braços, pernas, mãos, pés
    const um = (a) => a[Math.floor(Math.random() * a.length)], entre = (a, b) => a + Math.floor(Math.random() * (b - a + 1)), chance = (p) => Math.random() < p;
    const mistura = (a) => { const b = a.slice(); for (let i = b.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [b[i], b[j]] = [b[j], b[i]];
    } return b; };
    const pesado = (L) => { let r = Math.random() * L.reduce((t, x) => t + x[1], 0); for (const [v, p] of L) {
        r -= p;
        if (r < 0)
            return v;
    } return L[L.length - 1][0]; };
    /* ---------- Para quem é: NPC do Mestre ou personagem do Jogador ----------
       O NPC segue a campanha do Mestre. O personagem segue a campanha em que o Jogador entrou ou, na ficha livre, o que está marcado na ficha dele. */
    const doJogador = () => papel === 'jogador' && !editandoNpc(), livreDeCampanha = () => doJogador() && !campaignProfile;
    function regras() { if (!doJogador())
        return masterProfile(); if (campaignProfile)
        return campaignProfile; const C = characterState.campaign; return { name: '', points: C.points, disLimit: C.disLimit, books: characterState.plugins, rules: C, attrMax: 0 }; }
    const comFicha = (st, fn) => doJogador() ? comFichaDoJogador(st, fn) : comFichaDeNpc(st, fn);
    function emBranco(P, k = '') { const st = defaultState(); if (doJogador()) {
        st.campaign = JSON.parse(JSON.stringify(characterState.campaign));
        st.plugins = Object.assign({}, characterState.plugins);
        if (livreDeCampanha()) {
            st.campaign.points = pontosDe(P);
            if (TIPOS[k] && TIPOS[k].mago)
                st.plugins.magia = true;
        }
    } return st; }
    const ehMago = (k) => k === '@mago' || !!(TIPOS[k] && TIPOS[k].mago);
    /* ---------- O que a campanha permite ---------- */
    const livros = () => regras().books || {}, moderna = () => { const b = livros(), nt = parseInt((regras().rules || {}).tl, 10) || 0; return nt ? nt >= 5 : !!((b.viagem_espacial || b.ultra_tech || b.cyberpunk) && !b.fantasy && !b.magia); };
    const tipos = () => Object.keys(TIPOS).filter(k => !TIPOS[k].livro || livros()[TIPOS[k].livro] || (TIPOS[k].livro === 'magia' && livreDeCampanha())), magos = (pts) => tipos().filter(k => TIPOS[k].mago && pts >= (TIPOS[k].mago.min || 0) && (!TIPOS[k].mago.tec || moderna()));
    const semMaos = r => r.comps.some(c => ['ff_sem_manuseadores', 'ff_manuseadores_precarios', 'ff_horizontal'].includes(c.k)) || (r.base && semMaos(DB.races.find(x => x.k === r.base) || { comps: [] }));
    const racas = () => comFicha(emBranco(pedido), () => PluginsManager.isActive(characterState, 'racas') ? RaceEngine.allowed(characterState) : [DB.races[0]]);
    const antiMagia = r => r.comps.some(c => c.k === 'abascanto') || (r.base && antiMagia(DB.races.find(x => x.k === r.base) || { comps: [] }));
    const pontosDe = (P) => { const c = +regras().points || 100; if (doJogador() && campaignProfile)
        return c; return Math.max(0, P.pontos === 'outro' ? Math.round(+P.outro) || 0 : P.pontos === 'campanha' ? c : P.pontos === 'chefe' ? Math.round(c * 1.5 / 5) * 5 : +P.pontos); };
    /* ---------- Montar uma ficha (characterState já é a ficha nova, com as regras da campanha) ---------- */
    function montar(P, k, T, pts) {
        const R0 = regras(), M = T.mago, S = characterState, C = S.campaign, calc = () => (derived = CoreEngine.compute(S)), livre = () => calc().points.left;
        /* raça */
        let r = DB.races[0];
        const L = racas();
        if (P.raca && P.raca !== '?')
            r = L.find(x => x.k === P.raca) || r;
        else if (P.raca === '?') {
            const forte = ['ST', 'DX', 'IQ', 'HT'].filter((_, i) => T.at[i] >= 5), B = L.filter(x => x.k !== 'humano' && !semMaos(x) && !(M && antiMagia(x)) && x.cost <= pts * .6 && !x.comps.some(c => c.kind === 'attr' && c.mod < 0 && forte.includes(c.attr)));
            if (B.length && chance(.6))
                r = um(B);
        }
        S.race = { k: r.k, off: [], gm: 0 };
        S.meta.raca = r.n;
        RaceEngine.sync(S);
        const maos = !semMaos(r), nativos = () => { const R = RaceEngine.effective(S); return R.adv.concat(R.dis).map(t => t.k); }, lim = RaceEngine.effective(S).fx.limit || {};
        /* vantagens e desvantagens */
        const tem = (x) => S.advantages.concat(S.disadvantages).some(t => t.k === x) || nativos().includes(x), briga = (x) => BRIGAM.some(([a, b]) => (a === x && tem(b)) || (b === x && tem(a)));
        function traco(txt, tipo, teto) {
            const [x, n] = txt.split('/'), d = findTrait(x, tipo);
            if (!d || tem(x) || briga(x) || (d.plugin && !PluginsManager.isActive(S, d.plugin)) || campaignBlock(tipo, x))
                return false;
            const t = { id: uid(), k: x };
            if (d.opts)
                t.opt = Math.min(+n || 0, d.opts.length - 1);
            else if (d.lv)
                t.lv = Math.max(1, +n || 1);
            else if (d.am) {
                t.lv = 1;
                t.type = 0;
            }
            if (d.v)
                t.cost = d.c;
            if (d.opts || d.lv || d.v)
                t.note = '';
            const c = CoreEngine.traitCost(d, t);
            if (tipo === 'adv' ? c > teto : c < teto)
                return false;
            if (tipo === 'dis' && c >= 0)
                return false;
            (tipo === 'adv' ? S.advantages : S.disadvantages).push(t);
            return true;
        }
        calc(); // deixa CoreEngine.camp com as regras da campanha
        const E = M ? Magos.escolher(M, P.escola) : [], limite = M ? Magos.aptidao(S, M, pts, P.apt, E, nativos().includes('aptidao_magica') ? calc().racialAM || 0 : 0) : '';
        (T.tem || []).forEach(x => { if (x === 'aptidao_magica')
            return; if (!traco(x, 'adv', Math.max(15, pts * .45)) && /\/[1-9]/.test(x))
            traco(x.replace(/\d+$/, x.startsWith('status') ? '1' : '0'), 'adv', Math.max(10, pts * .3)); });
        if (T.letrado && !C.literate && !(M && pts < 50))
            traco('alfabetizacao', 'adv', 10);
        let falta = Math.min(Math.abs(+C.disLimit || 0), Math.round((pts * .4 + 5) * (.6 + Math.random() * .4)));
        for (const x of (T.disCerta || []).concat(mistura(T.dis))) {
            if (falta < 5 || S.disadvantages.length >= 5)
                break;
            if (traco(x, 'dis', -falta))
                falta += calcDis(S.disadvantages[S.disadvantages.length - 1]);
        }
        function calcDis(t) { return CoreEngine.traitCost(findTrait(t.k, 'dis'), t); }
        S.quirks = mistura(PECULIARIDADES).slice(0, Math.min(+C.quirkLimit || 0, entre(1, pts < 50 ? 2 : 3)));
        let sobra = pts * (M ? .15 : .22);
        for (const x of mistura(T.adv)) {
            if (sobra < 5)
                break;
            if (traco(x, 'adv', sobra)) {
                const t = S.advantages[S.advantages.length - 1];
                sobra -= CoreEngine.traitCost(findTrait(t.k, 'adv'), t);
            }
        }
        /* atributos: uma parte dos pontos que ficaram, puxada para o que o tipo usa */
        const AT = ['ST', 'DX', 'IQ', 'HT'];
        AT.forEach((a, i) => { if (!T.at[i] && chance(.5))
            S.attrs[a] = 9; });
        let base = livre();
        const alvoMag = M && (calc().magery || 0) ? Math.min(45, Math.round(M.so ? 10 + pts / 10 : (7 + pts / 7) * M.quantas * (.9 + Math.random() * .2))) : 0;
        const reserva = M ? Math.min(alvoMag + 7 + pts / 15, base * .55) : Math.max(6, base * (.36 + Math.random() * .1));
        const travado = new Set(), frente = AT.filter((_, i) => T.at[i] === Math.max(...T.at));
        if (alvoMag)
            for (const mx = Math.min(R0.attrMax || 99, C.attrMax || 99, lim.IQ || 99);;) {
                const o = calc();
                if (o.final.IQ + o.magery + o.meBonus - 2 >= (T.at[1] >= 3 ? 12 : 13) || o.final.IQ >= mx || S.attrs.IQ >= 14)
                    break;
                S.attrs.IQ++;
                if (livre() < reserva * .8) {
                    S.attrs.IQ--;
                    break;
                }
            } // NH básico 12 ou mais (Magia, pág. 92)
        while (travado.size < 4) {
            const a = pesado(AT.map((x, i) => [x, travado.has(x) ? 0 : (T.at[i] + .4) ** 1.4]));
            if (travado.has(a))
                break;
            if (!frente.includes(a) && S.attrs[a] >= Math.max(...frente.map(x => S.attrs[x]))) {
                if (frente.every(x => travado.has(x)))
                    travado.add(a);
                continue;
            } // o atributo principal vai na frente
            S.attrs[a]++;
            const o = calc(), f = o.final[a];
            if (o.points.left < reserva || S.attrs[a] > (a === 'ST' ? 17 : M && a === 'IQ' ? 16 : 15) || (C.attrMax > 0 && f > C.attrMax) || (+R0.attrMax > 0 && f > +R0.attrMax) || (lim[a] && f > lim[a])) {
                S.attrs[a]--;
                travado.add(a);
            }
        }
        AT.forEach(a => { const mx = Math.min(+R0.attrMax || 99, lim[a] || 99); let o = calc(); while (o.final[a] > mx && S.attrs[a] > 1) {
            S.attrs[a]--;
            o = calc();
        } });
        /* armas, com o dinheiro da campanha */
        const fiado = calc().money < C.wealth * .1 ? Math.round(C.wealth * .2) : 0; // raça que começa sem nada: o equipamento básico é cedido
        let caixa = Math.max(fiado, calc().money);
        const forca = derived.final.ST, armas = [];
        if (maos) {
            const serve = (w, teto) => w && techAvail(w) && !campaignBlock('weapon', w.k) && (!w.st || w.st <= forca) && w.$ <= teto && (!w.nt || !(parseInt(C.tl, 10) > 0) || w.nt <= +C.tl) && !(parseInt(C.lcMin, 10) > 0 && Number.isFinite(w.lc) && w.lc < +C.lcMin);
            if (T.fogo) {
                const F = DB.ranged.filter((w) => /^Armas de (Fogo|Feixe)\/NT$/.test(w.g) && w.nt && (w.lc === null || w.lc >= 2) && serve(w, caixa * .7));
                if (F.length) {
                    const w = um(F);
                    armas.push(w);
                    caixa -= w.$;
                }
            }
            T.armas.forEach((op, i) => { if (i && !chance(.65))
                return; let F = op.map(x => findWeapon(x)).filter(w => serve(w, caixa * .65)); if (!F.length && !i)
                F = POBRES.map(x => findWeapon(x)).filter(w => serve(w, caixa)); if (F.length) {
                const w = um(F);
                if (!armas.some(x => x.k === w.k)) {
                    armas.push(w);
                    caixa -= w.$;
                }
            } });
            armas.forEach(w => S.weapons.push({ id: uid(), k: w.k, qty: 1, q: 'boa' }));
            const DUAS_MAOS = /Duas Mãos|Bastão|Haste|Arco|Besta/;
            if (T.escudo && armas[0] && !DUAS_MAOS.test(armas[0].g) && C.tl < 5 && chance(.7)) {
                let e = T.escudo;
                while (e > 1 && DB.shields[e][2] > caixa * .4)
                    e--;
                if (e > 1) {
                    S.shield = e;
                    caixa -= DB.shields[e][2];
                }
            }
        }
        /* perícias */
        function pericia(txt, i) {
            const [n0, sp] = txt === '#oficio' ? um(OFICIOS).split('|') : txt.split('|'), d = findSkill(n0);
            if (!d || (d.plugin && !PluginsManager.isActive(S, d.plugin)) || (d.cine && !C.amCinematic) || campaignBlock('skill', d.n))
                return null;
            if (C.yrthMartial && PluginsManager.isActive(S, 'fantasy') && (d.n === 'Judô' || d.n === 'Caratê'))
                return null;
            const ja = S.skills.find(s => s.n === d.n && !s.native);
            if (ja)
                return ja;
            const s = { id: uid(), n: d.n, t: d.t, d: d.d, base: d.base, lang: d.lang, spec: d.spec || d.lang ? sp || '' : undefined, i };
            S.skills.push(s);
            return s;
        }
        const fortes = new Set(), por = (txt, forte) => { const s = pericia(txt, forte ? 1 : 0); if (s && forte)
            fortes.add(s.id); return s; };
        const NTS = { 'Armas de Fogo/NT': 'pistola e fuzil', 'Armas de Feixe/NT': 'pistola e fuzil' };
        [...new Set(armas.map(w => w.g))].forEach((g) => por(NTS[g] ? g + '|' + NTS[g] : g, true));
        if (S.shield)
            por(DB.shields[S.shield][5], true);
        if (!maos)
            por('Briga', true);
        T.pf.forEach(x => por(x, true));
        const fila = mistura(T.po);
        let qtd = entre(2, 3) + Math.floor(pts / 50);
        while (qtd-- > 0 && fila.length)
            por(fila.shift(), false);
        /* se nem o mínimo coube, tira perícias secundárias e depois abaixa as principais */
        for (let v = 0; v < 60 && livre() < 0; v++) {
            const s = S.skills.filter(x => !x.native && !x.racialGrant && !fortes.has(x.id)).pop() || null;
            if (s) {
                S.skills = S.skills.filter(x => x !== s);
                continue;
            }
            const f = S.skills.filter(x => fortes.has(x.id) && !x.racialGrant && x.i > 0).pop();
            if (f) {
                f.i--;
                continue;
            }
            const u = S.skills.filter(x => fortes.has(x.id) && !x.racialGrant).pop();
            if (u) {
                S.skills = S.skills.filter(x => x !== u);
                continue;
            }
            const a = AT.filter(x => S.attrs[x] > 8).sort((x, y) => S.attrs[y] - S.attrs[x])[0];
            if (a)
                S.attrs[a]--;
        }
        const chefes = M && alvoMag ? Magos.aprender(S, M, E, Math.min(alvoMag, Math.max(3, livre() * .8)), calc) : [], donas = S.spells.filter(s => chefes.includes(spellKey(s.n))).map(s => s.id);
        if (M)
            Magos.miras(S, chefes).forEach(x => { por(x, false); if (livre() < 0)
                S.skills.pop(); });
        if (M && M.so && donas.length) {
            const s = S.spells.find(x => x.id === donas[0]), mx = Math.min(+C.nhCap || 99, M.so);
            for (let v = 0; v < 12; v++) {
                s.i++;
                const o = calc();
                if (o.points.left < 1 || o.spells.find(x => x.id === s.id).nh > mx) {
                    s.i--;
                    break;
                }
            }
        }
        /* gasta o resto: sobe perícias, principais primeiro, até o teto da campanha e um teto sensato para o porte do NPC */
        const teto = Math.min(+C.nhCap || 99, 13 + Math.floor(pts / 40)), parado = new Set(), basico = derived.final.IQ + derived.magery - 2, sobem = donas.slice(0, M ? M.sobe || 2 : 0), topo = (x) => sobem.includes(x) ? Math.min(+C.nhCap || 99, Math.max(teto + 1, basico + 2, M && M.so || 0)) : teto;
        if (M) {
            const o = calc();
            o.spells.forEach(s => { if (M.so ? !donas.includes(s.id) : o.magery && s.am < o.magery)
                parado.add(s.id); });
        }
        for (let v = 0; v < 400; v++) {
            const o = calc();
            if (o.points.left < .5)
                break;
            const F = S.skills.filter(s => !s.native && !parado.has(s.id)).concat(S.spells.filter(s => !parado.has(s.id)));
            if (!F.length) {
                const x = fila.shift();
                if (x) {
                    por(x, false);
                    if (livre() < 0) {
                        S.skills.pop();
                        break;
                    }
                    continue;
                }
                const a = AT.find(z => { S.attrs[z]++; const p = calc(), ok = p.points.left >= 0 && !(lim[z] && p.final[z] > lim[z]) && !(+R0.attrMax > 0 && p.final[z] > +R0.attrMax); if (!ok)
                    S.attrs[z]--; return ok; });
                if (!a)
                    break;
                parado.clear();
                continue;
            }
            const s = pesado(F.map(x => [x, fortes.has(x.id) ? 4 : sobem.includes(x.id) ? 5 : M && !x.t ? .07 : 1]));
            s.i++;
            const p = calc(), e = p.skills.find(x => x.id === s.id) || p.spells.find(x => x.id === s.id);
            if (p.points.left < 0 || e.nh > (S.spells.includes(s) ? topo(s.id) : fortes.has(s.id) ? teto : Math.min(teto, 13)) || s.i > (M && M.so ? 14 : 9)) {
                s.i--;
                parado.add(s.id);
            }
        }
        /* roupa e armadura: a melhor que cabe no dinheiro e no peso */
        const cargaMax = T.arm >= 3 ? 2 : 1;
        if (!maos)
            S.armor = { cabeca: 0, tronco: 0, bracos: 0, pernas: 0, maos: 0, pes: 0 };
        else
            for (let n = T.arm; n >= 0; n--) {
                const p = PECAS[n];
                if (!p)
                    continue;
                DB.armorLocations.forEach((l, i) => { S.armor[l.k] = p[i]; });
                const o = calc();
                if ((o.moneyLeft >= -fiado && o.enc <= cargaMax) || n === 0)
                    break;
                if (n === 5)
                    n = 1;
            }
        if (maos)
            (T.itens || []).forEach(([n, kg, c]) => { S.items.push({ id: uid(), name: n, qty: 1, kg, cost: c, carried: true }); const o = calc(); if (o.moneyLeft < -fiado || o.enc > cargaMax)
                S.items.pop(); });
        if (S.shield && (calc().moneyLeft < -fiado || derived.enc > cargaMax))
            S.shield = 0;
        if (calc().moneyLeft < -fiado)
            S.armor.pes = 0;
        if (calc().moneyLeft < -fiado)
            S.weapons.pop();
        if (calc().moneyLeft < -fiado && S.armor.tronco) {
            S.armor.tronco = 0;
            S.items.push({ id: uid(), name: 'Roupas velhas', qty: 1, kg: .5, cost: 0, carried: true });
        }
        /* quem é */
        const estilo = P.nomes || Nomes.daRaca(r.n) || (livros().fantasy ? um(['cristao', 'cristao', 'cristao', 'norlandes', 'arabe', 'megalano', 'judeu', 'sahudes']) : 'cristao'), gen = P.genero || um(['f', 'm']);
        S.meta.nome = Nomes.gerar(estilo, gen, 1)[0] || T.n;
        S.meta.jogador = doJogador() ? '' : 'NPC';
        const longa = tem('longevidade') || tem('sup_idade_imutavel') || tem('ff_exp_vida');
        S.meta.idade = String((M && M.idade ? entre(M.idade[0], M.idade[1]) : entre(18, 55)) * (longa ? entre(2, 4) : 1));
        const gente = r.k === 'humano' || /^(meio_|ff_meio_elfo)/.test(r.k), pelo = gente || /elfo|anao|gnomo|halfling|vampiro/.test(r.k);
        if (gente) {
            const cm = entre(152, 190);
            S.meta.altura = `${Math.floor(cm / 100)},${String(cm % 100).padStart(2, '0')} m`;
            S.meta.peso = `${Math.round((cm / 100) ** 2 * (20 + Math.random() * 5 + (derived.final.ST - 10) * .5 + (tem('excesso_peso') ? 6 : tem('magreza') ? -3 : 0)))} kg`;
        }
        const cab = um(CABELO), m = um(MARCA);
        S.meta.aparencia = `${pelo ? `Cabelos ${cab}, olhos ${um(OLHOS)}. ` : `Olhos ${um(OLHOS)}. `}${m}.`;
        S.meta.historia = `Tipo: ${T.n}${M && M.uma ? ` (${E[0]})` : ''}.${M && !M.so && !M.uma && P.escola && E[0] === P.escola ? ` Escola principal: ${E[0]}.` : ''}${limite ? `\nAptidão limitada: ${limite}` : ''}\nQuer: ${um(M && M.quer && chance(.6) ? M.quer : QUER)}.\nEsconde: ${um(ESCONDE)}.${calc().moneyLeft < 0 ? '\nEquipamento cedido: pela raça ou pela pobreza, não teria dinheiro para comprar.' : ''}`;
    }
    function gerar(P) {
        const todos = tipos(), g = moderna() ? 'moderno' : 'medieval', pts0 = pontosDe(P), comuns = todos.filter(x => TIPOS[x].g === g), M0 = magos(pts0);
        let melhor = null;
        for (let v = 0; v < 8; v++) {
            const k = TIPOS[P.tipo] && todos.includes(P.tipo) ? P.tipo : M0.length && (P.tipo === '@mago' || (livros().magia && chance(1 / 8))) ? um(M0) : um(comuns), st = emBranco(P, k);
            let pts = pts0;
            const r = P.raca && P.raca !== '?' ? DB.races.find(x => x.k === P.raca) : null;
            if (r && !doJogador() && r.cost + 25 > pts)
                pts = r.cost + 25; // a raça escolhida precisa caber
            if (!doJogador() && pts !== +masterProfile().points)
                st.npcPontos = pts;
            const nota = comFicha(st, () => { montar(P, k, TIPOS[k], pts); const o = derived = CoreEngine.compute(st); return (o.points.left < 0 ? 100 : 0) + (o.points.left > 2 ? 2 : 0) + (o.moneyLeft < 0 && o.moneyLeft < -st.campaign.wealth * .2 ? 10 : 0) + (o.points.disOver ? 50 : 0) + campaignWarnings().length * 20 + (TIPOS[k].mago && st.spells.length < 3 ? 3 : 0); });
            if (!melhor || nota < melhor.nota)
                melhor = { st, nota, k, pts };
            if (!nota)
                break;
        }
        return { id: uid(), st: melhor.st, tipo: melhor.k, pts: melhor.pts };
    }
    /* ---------- Janela ---------- */
    const J = Entregas.janela('geradorDialog', 'Sortear personagem');
    let pedido = { tipo: '', raca: '?', genero: '', pontos: 'campanha', outro: 100, nomes: '', n: 1, escola: '', apt: '' }, saida = [];
    const op = (v, n, atual) => `<option value="${esc(v)}" ${String(v) === String(atual) ? 'selected' : ''}>${esc(n)}</option>`;
    function cartao(f) {
        const v = comFicha(f.st, () => { const s = sheetView(f.st); return Object.assign(s, { adv: traitNames(s, 'adv'), dis: traitNames(s, 'dis') }); }), o = v.out;
        const pers = o.skills.filter(s => !(s.def && s.def.lang) && !s.name.startsWith('Língua')).sort((a, b) => b.nh - a.nh).slice(0, 7).map(s => `${s.name} ${s.nh}`), golpe = o.weapons.map(w => `${w.def.n} ${w.nh ?? '—'}${w.ranged ? (w.dmg && w.dmg !== '—' ? ` (${w.dmg})` : '') : w.modes && w.modes[0] ? ` (${w.modes[0].dmg} ${w.modes[0].t})` : ''}`);
        const linha = (t, L) => L.length ? `<p><i>${t}</i> ${esc(L.join(', '))}</p>` : '';
        /* mágicas agrupadas por escola, com o NH */
        const magias = o => {
            if (!o.spells.length)
                return '';
            const G = new Map();
            o.spells.slice().sort((a, b) => b.nh - a.nh).forEach(s => { const e = s.sp ? spellTags(s.sp, f.st.spells.find(x => x.id === s.id))[0] : ''; G.set(e, (G.get(e) || []).concat(`${s.name} ${s.nh}`)); });
            const L = [...G].sort((a, b) => b[1].length - a[1].length), M = o.points.spells;
            return `<details class="ge-mag"${L.length < 5 ? ' open' : ''}><summary><i>${o.spells.length} mágicas</i> (${M} pontos, Aptidão ${o.magery}): ${esc(o.spells.slice().sort((a, b) => b.nh - a.nh || b.points - a.points).slice(0, 4).map(s => `${s.name} ${s.nh}`).join(', '))}${o.spells.length > 4 ? '…' : ''}</summary>${L.map(([e, N]) => `<p><i>${esc(e)}:</i> ${esc(N.join(', '))}</p>`).join('')}</details>`;
        };
        return `<li class="ge-npc"><div class="ge-topo"><b>${esc(f.st.meta.nome)}</b><small>${esc([(/^Tipo: ([^.\n]+)\./.exec(f.st.meta.historia) || [])[1] || TIPOS[f.tipo].n, raceName(v), f.st.meta.idade + ' anos', f.pts + ' pontos'].join(' · '))}</small></div>
      <div class="ge-nums">${['ST', 'DX', 'IQ', 'HT'].map(a => `<span>${a} <b>${o.final[a]}</b></span>`).join('')}<span>PV <b>${o.pv}</b></span><span>Esquiva <b>${Math.floor(o.esquiva)}</b></span>${o.bestParry ? `<span>Aparar <b>${o.bestParry.v}</b></span>` : ''}${o.block ? `<span>Bloqueio <b>${o.block}</b></span>` : ''}<span>RD <b>${o.armor.tronco.rdTotal}</b></span></div>
      ${linha('Armas:', golpe)}${linha('Perícias:', pers)}${magias(o)}${linha('Vantagens:', v.adv)}${linha('Desvantagens:', v.dis)}
      <div class="cl-row">${f.salvo ? '<span class="nv-on">Guardado na campanha</span>' : editandoNpc() || doJogador() ? `<button type="button" class="btn primary sm" data-ge="usar" data-id="${f.id}">${doJogador() ? 'Usar esta ficha' : 'Usar nesta ficha'}</button>` : `<button type="button" class="btn primary sm" data-ge="guardar" data-id="${f.id}">💾 Guardar na campanha</button><button type="button" class="btn sm" data-ge="abrir" data-id="${f.id}">✎ Abrir na ficha</button>`}${f.salvo ? '' : `<button type="button" class="btn ghost sm" data-ge="trocar" data-id="${f.id}">🎲 Trocar</button>`}</div></li>`;
    }
    function pintar() {
        const M = regras(), jog = doJogador(), T = tipos(), mg = ehMago(pedido.tipo), R = racas().filter(r => !(mg && antiMagia(r))), c = +M.points || 100, listas = (!jog && M.nomes && M.nomes.listas) || [], PM = TIPOS[pedido.tipo] && TIPOS[pedido.tipo].mago, amT = findTrait('aptidao_magica', 'adv').types, limAm = (M.rules || {}).amLimits !== false, esc0 = mg ? comFicha(emBranco(pedido, 'mago'), () => Magos.escolas()) : [], g = moderna() ? ['moderno', 'medieval'] : ['medieval', 'moderno'], ed = editandoNpc(), topo = J.d.scrollTop;
        const livresN = saida.filter(f => !f.salvo).length;
        J.abrir(`${Entregas.cab(jog ? 'Personagem aleatório' : 'NPC aleatório', 'data-ge="fechar"')}<div class="cl-body mu-form">
      <p class="hint">A ficha sai completa e dentro ${livreDeCampanha() ? 'dos limites marcados na sua ficha' : `das regras de ${esc(M.name || (jog ? 'campanha' : 'sua campanha'))}`}: ${c} pontos, desvantagens até ${esc(M.disLimit)}${livreDeCampanha() ? ' e os livros marcados' : ', livros liberados e proibições'}.</p>
      <div class="ge-form"><label>Tipo<select data-gef="tipo">${op('', 'Qualquer um', pedido.tipo)}${T.some(k => TIPOS[k].mago) ? `<optgroup label="Magos (GURPS Magia)">${op('@mago', 'Qualquer mago', pedido.tipo)}${T.filter(k => TIPOS[k].mago).map(k => op(k, TIPOS[k].n, pedido.tipo)).join('')}</optgroup>` : ''}${g.map(x => `<optgroup label="${x === 'medieval' ? 'Medieval e fantasia' : 'Moderno e futuro'}">${T.filter(k => TIPOS[k].g === x).map(k => op(k, TIPOS[k].n, pedido.tipo)).join('')}</optgroup>`).join('')}</select></label>
        ${mg ? `<label>Escola principal<select data-gef="escola">${op('', pedido.tipo === '@mago' || (PM && PM.uma) ? 'Sorteada' : 'As do tipo', pedido.escola)}${esc0.map(e => op(e, e, pedido.escola)).join('')}</select></label>${limAm ? `<label>Aptidão Mágica<select data-gef="apt">${op('', 'Sorteada', pedido.apt)}${amT.map((t, i) => op(i, t.l, pedido.apt)).join('')}</select></label>` : ''}` : ''}
        <label>Raça<select data-gef="raca">${R.length > 1 ? op('?', 'Qualquer uma permitida', pedido.raca) : ''}${R.map(r => op(r.k, r.n, R.length > 1 ? pedido.raca : 'humano')).join('')}</select></label>
        <label>Gênero<select data-gef="genero">${[['', 'Qualquer'], ['f', 'Feminino'], ['m', 'Masculino']].map(([v, n]) => op(v, n, pedido.genero)).join('')}</select></label>
        ${jog && !livreDeCampanha() ? '' : `<label>Pontos<select data-gef="pontos">${(jog ? [['campanha', `Os da ficha (${c})`], ['outro', 'Outro valor']] : [['campanha', `Os da campanha (${c})`], ['25', 'Figurante (25)'], ['50', 'Comum (50)'], ['75', 'Competente (75)'], ['chefe', `Chefe (${Math.round(c * 1.5 / 5) * 5})`], ['outro', 'Outro valor']]).map(([v, n]) => op(v, n, pedido.pontos)).join('')}</select></label>`}
        ${pedido.pontos === 'outro' && !(jog && !livreDeCampanha()) ? `<label>Quantos pontos<input type="number" min="0" max="1000" step="5" data-gef="outro" value="${pedido.outro}"></label>` : ''}
        <label>Nomes<select data-gef="nomes">${op('', 'Conforme a raça', pedido.nomes)}${['Povos de Yrth', 'Raças'].map(x => `<optgroup label="${x}">${Nomes.povos.filter(p => p.g === x).map(p => op(p.k, p.n, pedido.nomes)).join('')}</optgroup>`).join('')}${listas.length ? `<optgroup label="Minhas listas">${listas.map(l => op('minha:' + l.id, l.n, pedido.nomes)).join('')}</optgroup>` : ''}</select></label>
        ${ed ? '' : `<label>${jog ? 'Quantas opções' : 'Quantos NPCs'}<select data-gef="n">${[1, 2, 3, 4, 5, 6, 8, 10].map(n => op(n, n, pedido.n)).join('')}</select></label>`}</div>
      ${PM ? `<p class="hint">${esc(PM.d)}${PM.min && pontosDe(pedido) < PM.min ? ` Pede uns ${PM.min} pontos para sair completo.` : ''}</p>` : ''}${mg && (M.rules || {}).mana === 'nula' ? '<p class="hint">A mana está nula nas regras: o mago sai com as mágicas, mas não consegue lançar.</p>' : ''}${!T.some(k => TIPOS[k].mago) ? `<p class="hint">Para sortear magos, ${jog ? 'o Mestre precisa liberar' : 'libere'} o GURPS Magia nos livros da campanha.</p>` : ''}
      <div class="cl-row"><button type="button" class="btn primary" data-ge="sortear">🎲 ${saida.length ? 'Sortear de novo' : 'Sortear'}</button>${livresN > 1 && !ed && !jog ? `<button type="button" class="btn" data-ge="todos">💾 Guardar os ${livresN}</button>` : ''}</div>
      ${ed && saida.length ? '<p class="hint">“Usar nesta ficha” troca tudo o que já está preenchido no NPC aberto.</p>' : jog && saida.length && preenchida() ? '<p class="hint">“Usar esta ficha” abre o sorteado no lugar da ficha atual. Se quiser guardar a atual, exporte ou salve na nuvem antes.</p>' : ''}
      ${saida.length ? `<ul class="ge-lista">${saida.map(cartao).join('')}</ul>` : ''}</div>`);
        J.d.scrollTop = topo;
    }
    const preenchida = () => { const S = characterState; return !!((S.meta.nome || '').trim() || S.advantages.length || S.disadvantages.length || S.spells.length || S.weapons.length || S.skills.some(s => !s.native)); };
    /* põe o sorteado na ficha do Jogador. Ficha em branco: preenche a mesma (continua ligada à mesa e à nuvem). Ficha preenchida: entra como ficha nova */
    function usarNoJogador(f) {
        const jogador = characterState.meta.jogador, nova = migrate(JSON.parse(JSON.stringify(f.st))), S = characterState;
        nova.meta.jogador = jogador;
        if (preenchida())
            characterState = nova;
        else {
            Object.keys(S).forEach(k => delete S[k]);
            Object.assign(S, nova);
        }
        renderStatic();
        updateCharacterSheet();
        saveLocal(false);
        setView('ficha');
    }
    const abrir = () => { saida = []; if (ehMago(pedido.tipo) && !tipos().some(k => TIPOS[k].mago))
        pedido.tipo = ''; const R = racas(); if (pedido.raca !== '?' && !R.some(r => r.k === pedido.raca))
        pedido.raca = '?'; if (pedido.tipo !== '@mago' && !tipos().includes(pedido.tipo))
        pedido.tipo = ''; pintar(); };
    function guardar(f) { const P = masterProfile(); if (!Array.isArray(P.npcs))
        P.npcs = []; const nome0 = f.st.meta.nome; let i = 2; while (P.npcs.some(n => n.nome === f.st.meta.nome))
        f.st.meta.nome = `${nome0} ${i++}`; P.npcs.push({ id: uid(), nome: f.st.meta.nome, sheet: JSON.parse(JSON.stringify(f.st)), updated: new Date().toISOString() }); f.salvo = true; }
    document.addEventListener('click', ev => {
        const b = ev.target.closest('[data-ge]');
        if (!b)
            return;
        const a = b.dataset.ge;
        if (doJogador() && ['guardar', 'todos', 'abrir'].includes(a))
            return;
        const f = saida.find(x => x.id === b.dataset.id);
        if (a === 'abrirjanela')
            abrir();
        else if (a === 'fechar')
            J.fechar();
        else if (a === 'sortear') {
            saida = Array.from({ length: editandoNpc() ? 1 : +pedido.n || 1 }, () => gerar(pedido));
            pintar();
        }
        else if (a === 'trocar' && f) {
            saida[saida.indexOf(f)] = gerar(pedido);
            pintar();
        }
        else if (a === 'guardar' && f && !f.salvo) {
            guardar(f);
            saveSession();
            renderSession();
            pintar();
            toast(`${f.st.meta.nome} salvo nos NPCs da campanha.`);
        }
        else if (a === 'todos') {
            const L = saida.filter(x => !x.salvo);
            L.forEach(guardar);
            saveSession();
            renderSession();
            pintar();
            toast(`${L.length} NPCs salvos na campanha.`);
        }
        else if (a === 'abrir' && f) {
            J.fechar();
            abrirNpcNovo(f.st);
        }
        else if (a === 'usar' && f && doJogador()) {
            if (preenchida() && !armed(b, 'Trocar a ficha atual?'))
                return;
            J.fechar();
            usarNoJogador(f);
            toast('Ficha preenchida. Ajuste o que quiser.');
        }
        else if (a === 'usar' && f) {
            if (!editandoNpc())
                return;
            J.fechar();
            characterState = migrate(JSON.parse(JSON.stringify(f.st)));
            setView('ficha');
            saveLocal(false);
            toast('Ficha preenchida. Ajuste o que quiser e salve na campanha.');
        }
    });
    J.d.addEventListener('change', ev => { const k = ev.target.dataset.gef; if (!k)
        return; pedido[k] = k === 'n' || k === 'outro' ? +ev.target.value || 0 : ev.target.value; if (k === 'tipo') {
        const p = TIPOS[pedido.tipo];
        if (!ehMago(pedido.tipo)) {
            pedido.escola = '';
            pedido.apt = '';
        }
        else if (p && p.mago.so)
            pedido.escola = '';
        const R = DB.races.find(r => r.k === pedido.raca);
        if (R && ehMago(pedido.tipo) && antiMagia(R))
            pedido.raca = '?';
    } if (k === 'pontos' || k === 'tipo' || k === 'outro') {
        pintar();
        const el = J.d.querySelector(`[data-gef="${k}"]`);
        if (el)
            el.focus();
    } });
    const _rs = renderSession;
    // @ts-expect-error A função original é trocada de propósito por uma versão ampliada.
    renderSession = function () { _rs(); if (papel === 'jogador')
        return; const b = document.querySelector('#sessionView .npc-camp [data-npc="novo"]'); if (b)
        b.insertAdjacentHTML('afterend', ' <button type="button" class="btn" data-ge="abrirjanela">🎲 Aleatório</button>'); };
    return { gerar, abrir, tipos: TIPOS };
})();
