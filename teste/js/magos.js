"use strict";
const Magos = (function () {
    const FERIR = ['Bola de Fogo', 'Jato de Chamas', 'Relâmpago', 'Projétil de Pedra', 'Esfera de Gelo', 'Adaga de Gelo', 'Bola de Fogo Explosiva', 'Atordoamento', 'Concussão', 'Jato de Areia'], GUARDAR = ['Escudo', 'Escudo Anti-Projéteis', 'Imunidade a Dor', 'Apressar', 'Bloquear', 'Defletir Projétil'];
    const COISAS = [['Livro de anotações', 1, 50], ['Bolsa de componentes', .5, 20]], VIAGEM = [['Mochila', 1, 30], ['Rações de viagem (3 refeições)', .75, 6]];
    const base = { g: 'mago', tem: ['aptidao_magica'], arm: 0, letrado: true, livro: 'magia', itens: COISAS, armas: [['bastao', 'adaga', 'faca']] };
    const TIPOS = {
        mago: { ...base, n: 'Mago tradicional', at: [0, 1, 7, 1], adv: ['forca_vontade/2', 'patrono', 'intuicao', 'calculos', 'reputacao'], dis: ['mau_humor', 'distracao', 'excesso_confianca', 'teimosia', 'megalomania', 'inimigos', 'disopia/0', 'impulsividade'], pf: ['Ocultismo'], po: ['Alquimia/NT', 'Pesquisa', 'História', 'Teologia', 'Naturalista', 'Diplomacia', 'Primeiros Socorros/NT', 'Pedagogia'],
            mago: { d: 'Vive da magia, impressiona o povo e guarda umas poucas mágicas de combate.', escolas: ['Reconhecimento', 'Meta-Mágica', 'Fogo', 'Ar', 'Ilusão & Criação', 'Luz & Trevas'], quantas: 1, assina: [FERIR, ['Aura', 'Identificar Magia', 'Localizadora'], ['Contra-Mágicas', 'Proteção', 'Escudo']], idade: [40, 65] } },
        m_especialista: { ...base, n: 'Especialista de uma escola', at: [0, 2, 6, 2], adv: ['forca_vontade/1', 'patrono', 'intuicao', 'reputacao', 'sorte/0'], dis: ['excesso_confianca', 'intolerancia/0', 'teimosia', 'dever', 'inimigos', 'distracao', 'megalomania', 'fobia'], pf: ['Ocultismo'], po: ['Pesquisa', 'Naturalista', 'Pedagogia', 'Diplomacia', 'História', 'Primeiros Socorros/NT', 'Escrita', 'Jato Mágico'],
            mago: { d: 'Mago de guilda que se aprofundou numa só escola e chega às mágicas avançadas dela.', escolas: ['*'], uma: true, quantas: .9, assina: [], quer: ['subir de posição na guilda da sua escola'] } },
        m_combate: { ...base, n: 'Mago de combate', at: [2, 3, 5, 3], adv: ['reflexos', 'hipoalgia', 'forca_vontade/1', 'recuperacao', 'nocao_perigo'], dis: ['excesso_confianca', 'impulsividade', 'sanguinolencia', 'mau_humor', 'inimigos', 'dever', 'codigo_honra/0', 'teimosia'], pf: [], po: ['Primeiros Socorros/NT', 'Tática', 'Corrida', 'Briga', 'Cavalgar|cavalo', 'Sobrevivência|estrada', 'Ocultismo', 'Liderança'], armas: [['bastao', 'gladio', 'lanca']], arm: 2, itens: VIAGEM,
            mago: { d: 'Especialista em batalhas, com atributos equilibrados e ataque, defesa e apoio.', escolas: ['Fogo', 'Proteção', 'Corpo', 'Ar', 'Movimentação'], quantas: .8, sobe: 3, assina: [FERIR, GUARDAR, ['Destreza', 'Força', 'Vigor', 'Acelerar', 'Atordoamento', 'Cegar']] } },
        m_uma: { ...base, n: 'João-de-uma-mágica-só', at: [1, 2, 6, 2], adv: ['reflexos', 'sorte/0', 'forca_vontade/1', 'hipoalgia'], dis: ['excesso_confianca', 'fanfarronice', 'reputacao_neg', 'impulsividade', 'teimosia', 'inimigos', 'cobica'], pf: [], po: ['Lábia', 'Jogo', 'Manha', 'Briga', 'Boemia', 'Corrida', 'Primeiros Socorros/NT'], armas: [['adaga', 'faca', 'bastao']], letrado: false, itens: VIAGEM,
            mago: { d: 'Conhece bem uma única mágica, num nível tão alto que quase não gasta tempo nem energia.', escolas: [], quantas: 0, so: 21, assina: [['Jato de Chamas', 'Trança-pés', 'Torpor', 'Dor', 'Atordoamento', 'Emudecer', 'Aporte', 'Levitação', 'Sono', 'Desidratar', 'Teleporte', 'Cura Superficial', 'Espasmo', 'Relâmpago', 'Bola de Fogo']], quer: ['encontrar alguém que ainda possa lhe ensinar algo sobre a sua mágica'] } },
        m_guarda: { ...base, n: 'Guarda-costas mágico', at: [2, 3, 5, 3], adv: ['nocao_perigo', 'prontidao/1', 'reflexos', 'patrono', 'hipoalgia'], dis: ['dever', 'honestidade', 'senso_dever/1', 'paranoia', 'teimosia', 'codigo_honra/0', 'veracidade'], pf: [], po: ['Detecção de Mentiras', 'Primeiros Socorros/NT', 'Briga', 'Sombra', 'Trato Social', 'Corrida', 'Cavalgar|cavalo'], armas: [['bastao', 'gladio', 'maca_pequena']], arm: 2, itens: VIAGEM,
            mago: { d: 'Protege um cliente com mágicas de aviso e defesa, e sabe contra-atacar.', escolas: ['Proteção', 'Meta-Mágica', 'Corpo'], quantas: .8, sobe: 3, assina: [['Escudo', 'Escudo Anti-Projéteis', 'Armadura'], ['Percepção do Perigo', 'Sentinela', 'Percepção de Inimigos'], ['Reverter Projéteis', 'Devolver Projétil', 'Atordoamento', 'Trança-pés', 'Esfera de Gelo']] } },
        m_amador: { ...base, n: 'Mago amador', at: [1, 2, 6, 2], adv: ['sorte/0', 'intuicao', 'carisma/1', 'bom_senso'], dis: ['distracao', 'impulsividade', 'preguica', 'excesso_confianca', 'credulidade', 'compulsao/0', 'mentir'], pf: [], po: ['Ocultismo', 'Prestidigitação', 'Naturalista', 'Culinária', 'História', 'Jogo', 'Lábia', 'Canto', 'Heráldica', 'Primeiros Socorros/NT', 'Escalada', 'Natação'], itens: [...COISAS, ...VIAGEM],
            mago: { d: 'Faz-tudo: conhece um pouco de muitas escolas e nenhuma mágica avançada.', escolas: ['*'], quantas: 1.1, raso: true, assina: [], quer: ['aprender só mais uma mágica, de qualquer escola'] } },
        m_aprendiz: { ...base, n: 'Aprendiz de mago', at: [1, 2, 5, 2], adv: ['patrono', 'sorte/0', 'intuicao', 'empatia'], dis: ['dever', 'credulidade', 'impulsividade', 'pobreza/0', 'distracao', 'excesso_confianca', 'timidez/0', 'senso_dever/1'], pf: ['Ocultismo'], po: ['Pesquisa', 'Escrita', 'Culinária', 'Furtividade', 'Naturalista', 'Corrida', 'Primeiros Socorros/NT', 'Alquimia/NT'],
            mago: { d: 'Jovem aluno de um feiticeiro, que troca serviço por instrução. O mestre costuma ser o Patrono.', escolas: ['Fogo', 'Água', 'Ar', 'Terra', 'Alimentos', 'Luz & Trevas', 'Reconhecimento'], sorteia: 3, quantas: .7, raso: true, amMax: 2, assina: [], idade: [14, 21], quer: ['terminar o aprendizado e ser levado a sério', 'provar uma mágica que o mestre proibiu'] } },
        m_recreador: { ...base, n: 'Mago recreador', at: [0, 3, 5, 1], adv: ['voz', 'carisma/1', 'aparencia/0', 'talento_musical/2', 'sorte/0'], dis: ['fanfarronice', 'luxuria', 'impulsividade', 'mentir', 'preguica', 'excesso_confianca', 'alcoolismo/0'], pf: ['Trovador', 'Prestidigitação'], po: ['Canto', 'Atuação', 'Dança', 'Instrumento Musical|flauta', 'Poesia', 'Lábia', 'Boemia', 'Punga', 'Acrobacia'], armas: [['adaga', 'faca']], letrado: false, itens: [['Roupa colorida', 1, 60], ...VIAGEM],
            mago: { d: 'Artista que mistura palco e mágicas vistosas. A turnê pode esconder roubo ou espionagem.', escolas: ['Ilusão & Criação', 'Som', 'Luz & Trevas'], quantas: .8, assina: [['Ilusão Complexa', 'Ilusão Perfeita', 'Disfarce Ilusório'], ['Vozes', 'Voz Amplificada'], ['Aporte', 'Levitação', 'Cores', 'Moldar Fogo']] } },
        m_curandeiro: { ...base, n: 'Mago curandeiro', at: [0, 1, 6, 2], adv: ['empatia', 'forca_vontade/1', 'reputacao', 'imunidade', 'clericato'], dis: ['pacifismo/0', 'senso_dever/2', 'honestidade', 'dependentes', 'credulidade', 'veracidade', 'voto'], pf: ['Primeiros Socorros/NT', 'Diagnose/NT'], po: ['Medicina/NT', 'Naturalista', 'Botânica/NT', 'Psicologia', 'Diplomacia', 'Teologia', 'Cirurgia/NT'], armas: [['bastao']], itens: [['Bolsa de ervas', 1, 40], ['Ataduras', .5, 10], ...COISAS],
            mago: { d: 'Une as mágicas de cura à medicina comum e é respeitado em toda parte.', escolas: ['Cura', 'Mente', 'Corpo'], quantas: .8, sobe: 2, assina: [['Cura Superficial'], ['Cura Profunda', 'Curar Doenças', 'Neutralizar Veneno', 'Restauração'], ['Recuperação de Força', 'Sono', 'Despertar', 'Leitura do Corpo']], quer: ['salvar um doente que ninguém conseguiu curar'] } },
        m_caipira: { ...base, n: 'Mago caipira', at: [1, 1, 5, 2], adv: ['empatia_animais', 'bom_senso', 'reputacao', 'recuperacao', 'senso_direcao'], dis: ['teimosia', 'senso_dever/1', 'pobreza/0', 'timidez/0', 'gula', 'honestidade', 'mau_humor', 'intolerancia/0'], pf: ['Naturalista'], po: ['Agronomia/NT', 'Adestramento de Animais', 'Veterinária/NT', 'Meteorologia/NT', 'Culinária', 'Primeiros Socorros/NT', 'Ocultismo', 'Botânica/NT'], armas: [['bastao', 'foice', 'faca']], letrado: false, itens: [['Bolsa de ervas', 1, 40], ['Pão, queijo e cebolas', .5, 3]],
            mago: { d: 'Feiticeiro de vila: ajuda os vizinhos com bichos, plantas, comida e pequenas curas.', escolas: ['Animais', 'Plantas', 'Alimentos', 'Cura'], quantas: 1, assina: [['Acalmar Animais', 'Convocação de Animais', 'Controle de Mamíferos'], ['Curar Plantas', 'Crescimento de Plantas', 'Abençoar Plantas'], ['Cura Superficial', 'Contra-Mágicas', 'Purificar Alimentos']], quer: ['ter uma boa colheita e um inverno sem mortes na vila'] } },
        m_mercador: { ...base, n: 'Mago mercador', at: [0, 1, 6, 1], tem: ['aptidao_magica', 'riqueza/0'], adv: ['carisma/1', 'bom_senso', 'calculos', 'empatia', 'reputacao'], dis: ['cobica', 'avareza', 'covardia', 'gula', 'mentir', 'honestidade', 'excesso_peso', 'dependentes'], pf: ['Comércio', 'Lábia'], po: ['Detecção de Mentiras', 'Contabilidade', 'Diplomacia', 'Ocultismo', 'Joalheiro/NT', 'Trato Social', 'Carreiro', 'História'], armas: [['adaga', 'porrete']], itens: [['Balança e pesos', 1, 35], ['Livro-caixa', 1, 40]],
            mago: { d: 'Negocia objetos comuns ou mágicos, avaliando a mercadoria e o freguês com magia.', escolas: ['Comunicação', 'Reconhecimento', 'Quebrar & Consertar', 'Ilusão & Criação'], quantas: .8, assina: [['Persuasão', 'Percepção da Veracidade'], ['Identificar Magia', 'Analisar Mágica', 'História'], ['Restaurar', 'Remendar', 'Limpar', 'Ilusão Simples']] } },
        m_necromante: { ...base, n: 'Necromante', at: [0, 1, 7, 2], adv: ['forca_vontade/2', 'intuicao', 'patrono', 'visao_noturna'], disCerta: ['reputacao_neg'], dis: ['megalomania', 'fanatismo', 'inimigos', 'magreza', 'timidez/0', 'estigma/0', 'paranoia', 'sadismo', 'habitos/0'], pf: ['Ocultismo'], po: ['Teologia', 'Pesquisa', 'Fisiologia/NT', 'História', 'Venefício', 'Diagnose/NT', 'Furtividade', 'Língua|antiga'], armas: [['adaga', 'bastao', 'foice']], itens: [['Bata negra', 1, 40], ...COISAS],
            mago: { d: 'Trabalha com a força da morte, muitas vezes atrás de conhecimento. O povo teme e não perdoa.', escolas: ['Necromancia', 'Cura', 'Corpo'], quantas: .8, sobe: 2, assina: [['Zumbi', 'Roubar Vitalidade', 'Pestilência', 'Aprisionar Alma'], ['Convocar Espírito', 'Percepção de Espíritos', 'Espírito da Caveira'], ['Visão da Morte', 'Pesadelo', 'Medo', 'Controle de Zumbi']], quer: ['interrogar um morto que levou um segredo para o túmulo'] } },
        m_escolastico: { ...base, n: 'Mago escolástico', at: [0, 0, 8, 1], adv: ['memoria/0', 'intuicao', 'forca_vontade/2', 'calculos', 'facilidade_linguas/2'], dis: ['distracao', 'timidez/1', 'disopia/0', 'pacifismo/0', 'teimosia', 'duro_ouvido', 'magreza', 'mau_humor'], pf: ['Pesquisa', 'Ocultismo'], po: ['História', 'Escrita', 'Pedagogia', 'Teologia', 'Alquimia/NT', 'Astronomia/NT', 'Matemática', 'Literatura', 'Língua|antiga'],
            mago: { d: 'Recluso e estudioso, atrás de uma mágica nova ou de uma fórmula perdida.', escolas: ['Meta-Mágica', 'Reconhecimento', 'Comunicação', 'Quebrar & Consertar'], quantas: 1.2, assina: [['Analisar Mágica', 'História Antiga', 'Anulação de Magia', 'Resistência à Magia'], ['Identificar Magia', 'Visão de Magia', 'Escudo Anti-Mágicas'], ['Copiar', 'Memorizar', 'Sabedoria']], idade: [50, 80], quer: ['reconstruir uma fórmula que o tempo apagou'] } },
        m_espiao: { ...base, n: 'Mago espião', at: [0, 3, 6, 1], adv: ['nocao_perigo', 'memoria/0', 'intuicao', 'patrono', 'sorte/0'], dis: ['reputacao_neg', 'dever', 'inimigos', 'paranoia', 'excesso_confianca', 'mentir', 'fanatismo'], pf: ['Furtividade', 'Dissimulação'], po: ['Disfarce', 'Lábia', 'Sombra', 'Leitura Labial', 'Detecção de Mentiras', 'Trato Social', 'Ocultamento', 'Fuga'], armas: [['adaga', 'faca']], itens: [['Capa escura', 1, 20], ...COISAS.slice(0, 1)],
            mago: { d: 'Usa ilusões, telepatia e mágicas de informação. Até os amigos têm receio.', escolas: ['Comunicação', 'Ilusão & Criação', 'Reconhecimento', 'Luz & Trevas'], quantas: .8, assina: [['Leitura da Mente', 'Percepção da Veracidade', 'Compulsão para a Verdade'], ['Disfarce Ilusório', 'Invisibilidade', 'Esconder'], ['Aura', 'Visão de Magia', 'Geovisão', 'Audição Remota', 'Olho Mágico']] } },
        m_ladrao: { ...base, n: 'Mago ladrão', at: [0, 4, 5, 1], adv: ['sorte/0', 'visao_noturna', 'nocao_perigo', 'ultraflex', 'reflexos'], dis: ['cobica', 'cleptomania', 'inimigos', 'covardia', 'excesso_confianca', 'pobreza/0', 'mentir'], pf: ['Furtividade', 'Escalada'], po: ['Punga', 'Arrombamento/NT', 'Manha', 'Lábia', 'Fuga', 'Prestidigitação', 'Ocultamento', 'Armadilhas/NT'], armas: [['faca', 'adaga']], letrado: false, itens: [['Corda (10 m)', .75, 15], ['Capa escura', 1, 20]],
            mago: { d: 'Entra e sai sem ser visto, com Aporte, trancas abertas e sombras.', escolas: ['Movimentação', 'Luz & Trevas', 'Som'], quantas: .8, assina: [['Aporte'], ['Chave-mestra', 'Serralheiro', 'Ver Segredos'], ['Esconder', 'Furtividade Mágica', 'Penumbra', 'Quietude'], ['Sono', 'Emudecer', 'Levitação', 'Andar nas Paredes', 'Queda Lenta']] } },
        m_sibarita: { ...base, n: 'Mago sibarita', at: [0, 1, 5, 1], tem: ['aptidao_magica', 'riqueza/1'], adv: ['aparencia/0', 'carisma/1', 'status/1', 'voz'], dis: ['luxuria', 'gula', 'preguica', 'excesso_confianca', 'alcoolismo/0', 'excesso_peso', 'inveja', 'fanfarronice'], pf: ['Trato Social'], po: ['Boemia', 'Dança', 'Literatura', 'Heráldica', 'Culinária', 'Sex-Appeal', 'Jogo', 'Poesia'], armas: [['adaga', 'rapieira']], itens: [['Roupas finas', 2, 200], ['Anel de sinete', 0, 100]],
            mago: { d: 'Rico ou nobre que usa a magia só para o próprio prazer.', escolas: ['Ilusão & Criação', 'Alimentos', 'Mente', 'Som'], quantas: .7, assina: [['Ilusão Perfeita', 'Ilusão Complexa'], ['Banquete', 'Água para Vinho', 'Criar Alimento'], ['Embriaguez', 'Sono Tranquilo', 'Passageiro da Alma', 'Voz Amplificada']], quer: ['sentir algo que o dinheiro ainda não comprou'] } },
        m_corte: { ...base, n: 'Mago da corte', at: [0, 1, 7, 1], tem: ['aptidao_magica', 'status/1'], adv: ['patrono', 'reputacao', 'voz', 'riqueza/0', 'carisma/1'], dis: ['dever', 'inimigos', 'excesso_confianca', 'megalomania', 'inveja', 'codigo_honra/1', 'senso_dever/1'], pf: ['Diplomacia', 'Trato Social'], po: ['Política', 'Heráldica', 'História', 'Ocultismo', 'Detecção de Mentiras', 'Jurisprudência', 'Estratégia'], itens: [['Roupas finas', 2, 200], COISAS[0]],
            mago: { d: 'Conselheiro de um nobre. Vigia, adivinha e protege o salão contra a magia dos outros.', escolas: ['Reconhecimento', 'Comunicação', 'Meta-Mágica', 'Proteção'], quantas: 1, assina: [['Percepção da Veracidade', 'Compulsão para a Verdade', 'Persuasão'], ['Resguardar', 'Contra-Mágicas', 'Resistência à Magia', 'Proteção Total'], ['Aura', 'Localizadora', 'História', 'Percepção de Inimigos']] } },
        m_encantador: { ...base, n: 'Encantador', at: [0, 1, 7, 1], adv: ['intuicao', 'forca_vontade/1', 'reputacao', 'riqueza/0', 'calculos'], dis: ['avareza', 'distracao', 'teimosia', 'dever', 'timidez/0', 'pacifismo/0', 'disopia/0'], pf: ['Joalheiro/NT'], po: ['Comércio', 'Alquimia/NT', 'Ferreiro/NT', 'Pesquisa', 'Ocultismo', 'Trabalhos em Couro', 'Contabilidade'], itens: [['Ferramentas do ofício', 5, 100], COISAS[0]],
            mago: { d: 'Fabrica objetos mágicos. Encantar pede duas mágicas de dez escolas, por isso ele sabe um pouco de tudo.', escolas: ['*', 'Encantamento'], quantas: 1.1, min: 100, sobe: 2, assina: [['Encantar'], ['Gema de Energia', 'Cajado', 'Precisão', 'Enrijecer', 'Reduzir Peso'], ['Sacar Rápido', 'Velocidade', 'Espada Fiel']], quer: ['terminar um objeto que levou anos para começar'] } },
        m_tecnomago: { ...base, n: 'Tecnomago', at: [0, 2, 6, 1], livro: 'grimorio', adv: ['talento_matematica', 'intuicao', 'calculos', 'sorte/0'], dis: ['distracao', 'excesso_confianca', 'timidez/0', 'inimigos', 'compulsao/0', 'teimosia', 'paranoia'], pf: ['Mecânica/NT|motores'], po: ['Eletrônica/NT|computadores', 'Operação de Computadores/NT', 'Condução|carro', 'Pesquisa', 'Ocultismo', 'Física/NT', 'Armeiro/NT|armas leves'], itens: [['Ferramentas portáteis', 5, 200]],
            mago: { d: 'Mago das máquinas, da energia e do metal, com as Mágicas Tecnológicas do Grimório.', escolas: ['Tecnológica', 'Quebrar & Consertar', 'Ar'], quantas: .8, tec: true, assina: [['Localizar Máquina/NT', 'Identificar Função/NT', 'Localizar Energia/NT'], ['Conduzir Energia/NT', 'Cessar Energia/NT', 'Irradiar', 'Purificar Combustível/NT'], ['Relâmpago', 'Moldar Metal', 'Aporte']] } }
    };
    /* mágicas que um especialista gosta de ter, por escola. As outras escolas são completadas pelo sorteio */
    const MARCAS = {
        'Fogo': [['Bola de Fogo', 'Jato de Chamas', 'Bola de Fogo Explosiva'], ['Imunidade ao Fogo', 'Arma Flamejante', 'Chama Essencial', 'Sopro de Fogo']], 'Água': [['Jato de Água', 'Esfera de Gelo', 'Adaga de Gelo'], ['Desidratar', 'Andar na Água', 'Corpo de Água', 'Respirar Ar']],
        'Ar': [['Relâmpago', 'Jato de Ar', 'Concussão'], ['Andar no Ar', 'Tufão', 'Corpo de Ar', 'Previsão do Tempo']], 'Terra': [['Projétil de Pedra', 'Jato de Areia'], ['Moldar Pedra', 'Geovisão', 'Terremoto', 'Carne p/ Pedra', 'Soterramento']],
        'Necromancia': [['Zumbi', 'Roubar Vitalidade'], ['Convocar Espírito', 'Espírito da Caveira']], 'Cura': [['Cura Superficial'], ['Cura Profunda', 'Restauração', 'Curar Doenças']], 'Ilusão & Criação': [['Ilusão Perfeita'], ['Criar Objeto', 'Disfarce Ilusório']],
        'Mente': [['Medo', 'Sono', 'Torpor'], ['Lealdade', 'Loucura', 'Atordoamento Mental', 'Subjulgar (Charm)']], 'Corpo': [['Dor', 'Atordoamento'], ['Paralisar Membros', 'Imunidade a Dor', 'Trança-pés']], 'Movimentação': [['Levitação', 'Aporte'], ['Voo', 'Teleporte', 'Chave-mestra']],
        'Luz & Trevas': [['Invisibilidade', 'Penumbra'], ['Esconder', 'Lampejo', 'Raio Solar']], 'Comunicação': [['Leitura da Mente', 'Telepatia'], ['Persuasão', 'Controle de Pessoas']], 'Proteção': [['Escudo', 'Escudo Anti-Projéteis'], ['Armadura', 'Domo de Força', 'Sentinela']],
        'Animais': [['Convocação de Animais', 'Metamorfose (Forma)'], ['Falar com Animais', 'Passageiro Interno', 'Controle de Aves']], 'Plantas': [['Animação de Plantas', 'Forma de Planta'], ['Entrelaçamento', 'Percepção de Plantas']], 'Meta-Mágica': [['Contra-Mágicas'], ['Escudo Anti-Mágicas', 'Anulação de Magia', 'Pentagrama']],
        'Encantamento': [['Encantar'], ['Gema de Energia', 'Cajado']], 'Som': [['Jato de Som', 'Voz Amplificada'], ['Audição Remota', 'Furtividade Mágica']], 'Reconhecimento': [['Aura', 'Localizadora'], ['História', 'Olho Mágico', 'Adivinhação']]
    };
    const OPOSTO = { 'Fogo': 'Água', 'Água': 'Fogo', 'Terra': 'Ar', 'Ar': 'Terra' }, FORMAS = ['lobo', 'corvo', 'gato', 'urso', 'falcão', 'serpente', 'cervo'];
    const LIMITE = ['', 'Só as mágicas da própria escola funcionam (Magia, pág. 93).', 'Magia solitária: -3 para cada pessoa a menos de 5 metros (Magia, pág. 93).', 'Só tem poderes com o sol no céu (Magia, pág. 93).', 'Só tem poderes à noite (Magia, pág. 93).', 'Só tem poderes com a lua no céu (Magia, pág. 93).'];
    const um = (a) => a[Math.floor(Math.random() * a.length)], chance = (p) => Math.random() < p;
    const mistura = (a) => a.map(x => [Math.random(), x]).sort((x, y) => x[0] - y[0]).map(x => x[1]);
    const especial = (sp) => sp.tags[0] === 'Elementais' ? 'elemento' : /\(forma\)/i.test(sp.n) ? 'forma' : sp.spec ? 'nao' : '';
    /* escolas que têm mágicas liberadas (o Acesso e a Tecnológica só existem no Grimório) */
    const escolas = () => SCHOOLS.filter(e => DB.spells.some(sp => sp.tags.includes(e) && spellAvailable(sp) && !campaignBlock('spell', sp.n)));
    /* ---------- Escolher as escolas do mago ---------- */
    function escolher(P, pedida) {
        const tem = escolas(), comuns = tem.filter(e => e !== 'Tecnológica' && e !== 'Acesso' && e !== 'Encantamento');
        if (pedida && tem.includes(pedida))
            return [pedida].concat(P.uma ? [] : P.escolas.filter(e => e !== '*' && e !== pedida && tem.includes(e)));
        if (P.uma)
            return [um(comuns)];
        const L = P.escolas.flatMap(e => e === '*' ? comuns : tem.includes(e) ? [e] : []);
        return P.sorteia ? mistura(L).slice(0, P.sorteia) : L;
    }
    /* ---------- Aptidão Mágica ---------- */
    function aptidao(S, P, pts, pedida, E, nativa) {
        const def = findTrait('aptidao_magica', 'adv'), livre = S.campaign.amLimits !== false;
        if (!def || campaignBlock('adv', 'aptidao_magica') || CoreEngine.hasTrait(CoreEngine.compute(S).effState, 'abascanto'))
            return '';
        const alvo = Math.min(P.amMax || 3, pts < 50 ? 1 : pts < 75 ? (chance(.5) ? 2 : 1) : pts < 100 ? (chance(.6) ? 3 : 2) : chance(.85) ? 3 : 2), lv = Math.min(3, alvo) - nativa;
        let tipo = !livre || nativa ? 0 : pedida !== '' ? +pedida : 0;
        if (livre && !nativa && pedida === '' && chance(.25))
            tipo = P.uma ? um([1, 1, 1, 3, 4, 5]) : P.escolas.includes('Necromancia') ? um([4, 5]) : P.so ? um([3, 4, 5]) : um([2, 3, 4, 5]);
        if (lv < 1)
            return '';
        const t = { id: uid(), k: 'aptidao_magica', lv, type: tipo };
        if (def.types[tipo].school)
            t.school = E[0];
        const custa = () => CoreEngine.traitCost(def, t, nativa);
        while (t.lv > 1 && custa() > Math.max(15, pts * .45))
            t.lv--;
        S.advantages.push(t);
        return LIMITE[tipo] || '';
    }
    function aprender(S, P, E, alvo, conta) {
        const forma = um(FORMAS), elemento = E.find(e => ELEMENTS.includes(e)) || '', evita = P.uma || E.length < 4 ? OPOSTO[E[0]] || '' : '', grupos = P.uma || (P.escolas[0] === '*' && E.length === 1) ? MARCAS[E[0]] || [] : P.assina;
        const pool = DB.spells.filter(sp => spellAvailable(sp) && !campaignBlock('spell', sp.n) && especial(sp) !== 'nao' && (P.tec || E.includes('Tecnológica') || !sp.tags.includes('Tecnológica')));
        const pode = new Set(pool.map(sp => sp.key)), marcas = new Set(grupos.flat().map(n => spellKey(n)));
        const C0 = MagicEngine.ctx(S, conta());
        let passos = 0;
        const memo = new Map();
        const copia = (C) => ({ ...C, known: new Map(C.known), schoolCount: { ...C.schoolCount } });
        const maisUsado = (C) => elemento || ELEMENTS.slice().sort((a, b) => (C.schoolCount[b] || 0) - (C.schoolCount[a] || 0))[0];
        const passo = (sp, C) => { const e = especial(sp); return e === 'elemento' ? { sp, spec: maisUsado(C) } : e === 'forma' ? { sp, spec: forma } : { sp }; };
        const guardar = (C, x) => { const inst = { id: '', n: x.sp.n, i: 1, spec: x.spec }; C.known.set(x.sp.key, { d: x.sp, inst }); for (const t of spellTags(x.sp, inst))
            C.schoolCount[t] = (C.schoolCount[t] || 0) + 1; };
        const pronta = (sp, C) => { const r = MagicEngine.check(sp, C); return r.ok && !r.unsure.length && (sp.tags[0] !== 'Elementais' || !/^convocar/i.test(sp.n) || (C.schoolCount[maisUsado(C)] || 0) >= 8); };
        /* quanto esta mágica combina com o mago */
        const peso = (sp) => (marcas.has(sp.key) ? 5 : 1) * (sp.tags.some(t => E.includes(t)) ? 6 : 1) * (evita && sp.tags.includes(evita) ? .05 : 1) * (P.raso && (/escolas/.test(sp.pre) || MagicEngine.isAdvanced(sp)) ? .02 : 1) * (sp.tags.includes('Encantamento') && !E.includes('Encantamento') ? .05 : 1);
        const sorteia = (L) => { const W = L.map(peso); let r = Math.random() * W.reduce((a, b) => a + b, 0); for (let i = 0; i < L.length; i++) {
            r -= W[i];
            if (r < 0)
                return L[i];
        } return L[L.length - 1]; };
        /* a mágica sp conta para um pedido do tipo "6 mágicas de Fogo"? */
        function serve(a, sp, C) {
            const n = norm(a), N = parseInt(n, 10), nova = (e) => sp.tags.includes(e) && (C.schoolCount[e] || 0) < N;
            if (/(escolas|esc\.)/.test(n))
                return SCHOOLS.some(nova);
            if (/cada (dos 4 )?elem/.test(n))
                return ELEMENTS.some(nova);
            const k = n + '|' + sp.key;
            let v = memo.get(k);
            if (v === undefined) {
                const X = { ...C, known: new Map(), schoolCount: {} };
                guardar(X, passo(sp, C));
                v = MagicEngine.atom(a.replace(/^\s*\d+/, '1'), X).ok === true;
                memo.set(k, v);
            }
            return v;
        }
        /* o que falta aprender para cumprir um item do pré-requisito; null = não dá */
        function item(a, C, pilha) {
            const r = MagicEngine.atom(a, C);
            if (r.ok === true)
                return [];
            if (r.ok === null || ++passos > 1500)
                return null;
            const n = norm(a.trim());
            if (/^(am|iq|dx|ht|st)\s*\d*\+?$|^\(|^(nao|sem|vant)|alfabet|idiomas|^todas/.test(n))
                return null;
            const L = [], X = copia(C), junta = (N) => N.forEach(x => { L.push(x); guardar(X, x); });
            if (!/^\d/.test(n)) {
                let m = null;
                for (const nome of r.label.split(' ou ')) {
                    const sp = findSpell(nome), t = sp && plano(sp, X, pilha);
                    if (t && (!m || t.length < m.length))
                        m = t;
                }
                return m;
            }
            const inc = /\s+(?:inc\.|inclusive|incluindo)\s+(.+)$/i.exec(a), puro = inc ? a.slice(0, inc.index) : a;
            if (inc) {
                const t = item(inc[1], X, pilha);
                if (!t)
                    return null;
                junta(t);
            }
            for (let v = 0; v < 45 && MagicEngine.atom(puro, X).ok !== true; v++) {
                const F = pool.filter(sp => !X.known.has(sp.key) && !pilha.includes(sp.key) && serve(puro, sp, X)), ja = F.filter(sp => pronta(sp, X));
                if (!F.length)
                    return null;
                if (ja.length)
                    junta([passo(sorteia(ja), X)]);
                else {
                    let m = null;
                    for (const sp of mistura(F).slice(0, 4)) {
                        const t = plano(sp, X, pilha);
                        if (t && (!m || t.length < m.length))
                            m = t;
                    }
                    if (!m)
                        return null;
                    junta(m);
                }
            }
            return MagicEngine.atom(puro, X).ok === true ? L : null;
        }
        /* tudo o que é preciso aprender, na ordem, para chegar à mágica sp */
        function plano(sp, C, pilha = []) {
            if (C.known.has(sp.key))
                return [];
            if (!pode.has(sp.key) || pilha.includes(sp.key) || pilha.length > 9 || passos > 1500)
                return null;
            const L = [], X = copia(C), P2 = pilha.concat(sp.key), conta1 = (c) => +/^\d/.test((c[0] && c[0][0]) || ''), partes = MagicEngine.parse(sp.pre).slice();
            if (/^convocar elemental/i.test(sp.n))
                partes.push([['8 mágicas de ' + maisUsado(C)]]);
            for (const alts of partes.sort((a, b) => conta1(a) - conta1(b))) {
                let m = null;
                for (const alt of alts) {
                    const Y = copia(X);
                    let t = [];
                    for (const a of alt.slice().sort((a, b) => +/^\d/.test(a) - +/^\d/.test(b))) {
                        const u = item(a, Y, P2);
                        if (!u) {
                            t = null;
                            break;
                        }
                        u.forEach(x => { t.push(x); guardar(Y, x); });
                    }
                    if (t && (!m || t.length < m.length))
                        m = t;
                    if (m && !m.length)
                        break;
                }
                if (!m)
                    return null;
                m.forEach(x => { L.push(x); guardar(X, x); });
            }
            if (!pronta(sp, X))
                return null;
            L.push(passo(sp, X));
            return L;
        }
        const cabe = (L) => { const n0 = S.spells.length; L.forEach(x => S.spells.push(x.spec ? { id: uid(), n: x.sp.n, i: 1, spec: x.spec } : { id: uid(), n: x.sp.n, i: 1 })); const o = conta(); if (o.points.left < 0 || o.points.spells > alvo + (n0 ? 0 : 2)) {
            S.spells.length = n0;
            conta();
            return false;
        } L.forEach(x => guardar(C0, x)); return true; };
        const chefes = [];
        for (const g of grupos)
            for (const nome of P.so || g.length > 1 ? mistura(g) : g) {
                const sp = findSpell(nome);
                if (!sp)
                    continue;
                passos = 0;
                const L = plano(sp, C0);
                if (L && cabe(L)) {
                    chefes.push(sp.key);
                    break;
                }
            }
        /* completa com o que já dá para aprender; quem não é raso prefere as mais adiantadas */
        for (let v = 0; v < 60 && !P.so; v++) {
            const o = conta();
            if (o.points.spells >= alvo || o.points.left < 1)
                break;
            let F = pool.filter(sp => !C0.known.has(sp.key) && (sp.tags.some(t => E.includes(t)) || chance(.03)) && !(evita && sp.tags.includes(evita)) && pronta(sp, C0));
            if (!F.length)
                F = pool.filter(sp => !C0.known.has(sp.key) && pronta(sp, C0));
            if (!F.length)
                break;
            let sp = sorteia(F);
            if (!P.raso) {
                const b = sorteia(F), fundo = (x) => /^nenhum/i.test(x.pre) ? 0 : 1;
                if (fundo(b) > fundo(sp))
                    sp = b;
            }
            if (!cabe([passo(sp, C0)])) {
                pode.delete(sp.key);
                pool.splice(pool.indexOf(sp), 1);
            }
        }
        return chefes;
    }
    /* perícia de mira que as mágicas pedem (Magia, pág. 94); a regra da casa dispensa o arremesso */
    function miras(S, chefes) {
        const L = S.spells.map(s => findSpell(s.n)).filter(sp => sp && chefes.includes(sp.key)), R = [];
        for (const sp of L) {
            const n = norm(sp.n);
            if (/^jato/.test(n))
                R.push('Jato Mágico');
            else if (/^sopro/.test(n))
                R.push('Sopro Mágico');
            else if (/^proj/.test(norm(sp.c)) && !S.campaign.magiaDireta)
                R.push('Arremesso de Mágica|' + (/^bola de fogo|^bola|^concussao/.test(n) ? 'Bola' : sp.n));
        }
        return [...new Set(R)];
    }
    return { tipos: TIPOS, escolas, escolher, aptidao, aprender, miras };
})();
