"use strict";
/* Raças e seus pacotes */
/* ==========================================================================
   RAÇAS (GURPS Magia, págs. 97–100)
   Componentes verificáveis no Módulo Básico têm custo próprio e podem ser
   removidos/recomprados. O que fica fora do MB entra em "outros traços raciais".
   ========================================================================== */
const CRAFTS = ['Armeiro/NT', 'Ferreiro/NT', 'Joalheiro/NT', 'Carpintaria', 'Marcenaria', 'Trabalhos em Couro', 'Cerâmica', 'Escultura',
    'Destilaria', 'Tinturaria', 'Vidraria', 'Alvenaria', 'Bordado', 'Redeiro', 'Curtimento', 'Tecelagem'];
const CRAFTS_NO_METAL = ['Carpintaria', 'Marcenaria', 'Trabalhos em Couro', 'Cerâmica', 'Escultura', 'Bordado', 'Redeiro', 'Curtimento', 'Tecelagem'];
const THROW = ['Arco', 'Besta', 'Funda', 'Zarabatana', 'Arremesso', 'Arremesso de Faca', 'Arremesso de Lança', 'Arremesso de Machado', 'Arremessador de Lança', 'Armas Arremessadas', 'Boleadeiras'];
const DWARF_ENC = [1, 2.5, 5, 10, 15];
DB.races = [
    { k: 'humano', n: 'Humano', cost: 0, comps: [], specials: [], notes: '' },
    { k: 'anao', n: 'Anão', cost: 30, pg: 97, comps: [
            { kind: 'attr', attr: 'ST', mod: 2 }, { kind: 'adv', k: 'longevidade' },
            { kind: 'dis', k: 'cobica' }, { kind: 'dis', k: 'avareza' },
            { kind: 'quirk', text: 'Não confia em Elfos' }, { kind: 'quirk', text: 'Prefere lugares fechados' },
            { kind: 'quirk', text: 'Nunca faz a barba' }, { kind: 'quirk', text: 'Intolerante com Orcs' }
        ],
        specials: [
            { id: 'pf', label: 'Fadiga +2', fx: { pf: 2 } }, { id: 'rd', label: 'RD +1 natural', fx: { rd: 1 } },
            { id: 'enc', label: 'Carga ampliada (5/10/20/30 × ST no livro, convertido para kg)', fx: { enc: DWARF_ENC } },
            { id: 'move', label: 'Deslocamento −1 (pernas curtas)', fx: { move: -1 } },
            { id: 'craft', label: '+3 em perícias artesanais', fx: { skill: { names: CRAFTS, v: 3 } } },
            { id: 'axe', label: 'Machado/Maça com NH igual a DX', fx: { grant: { n: 'Machado/Maça', rel: 0 } } },
            { id: 'proj', label: '−2 em armas de projétil', fx: { skill: { names: THROW, v: -2 } } },
            { id: 'idade', label: 'Testes de idade só a partir dos 100 anos, com metade da frequência', fx: {} }
        ],
        notes: 'Reação −2 a Elfos, −3 a Orcs, +1 a Gnomos; odeiam Dragões.' },
    { k: 'elfo', n: 'Elfo', cost: 40, pg: 97, comps: [
            { kind: 'attr', attr: 'IQ', mod: 1 }, { kind: 'attr', attr: 'DX', mod: 1 }, { kind: 'attr', attr: 'ST', mod: -1 },
            { kind: 'adv', k: 'carisma', lv: 1 }, { kind: 'adv', k: 'aparencia', opt: 0 }, { kind: 'adv', k: 'reflexos' },
            { kind: 'adv', k: 'aptidao_magica', lv: 1, type: 0 }, { kind: 'adv', k: 'talento_musical', lv: 2 },
            { kind: 'dis', k: 'senso_dever', opt: 2, note: 'com toda a natureza' }
        ],
        specials: [
            { id: 'social', label: '+1 em Trovador e Trato Social', fx: { skill: { names: ['Trovador', 'Trato Social'], v: 1 } } },
            { id: 'unaging', label: 'Não envelhece (Unaging, GURPS Fantasy Folk)', fx: {} },
            { id: 'honra', label: 'Código de Honra: sempre se portar com elegância e classe', fx: {} }
        ],
        notes: 'Reação −2 a Orcs, −1 a Anões, +1 a Gnomos.' },
    { k: 'elfo_negro', n: 'Elfo Negro', cost: 30, pg: 98, base: 'elfo', comps: [{ kind: 'dis', k: 'intolerancia', opt: 1, note: 'todos os não-Elfos' }], specials: [],
        notes: 'Mesmo pacote do Elfo, com Intolerância geral.' },
    { k: 'meio_elfo', n: 'Meio-Elfo', cost: 30, pg: 98, comps: [
            { kind: 'attr', attr: 'IQ', mod: 1 }, { kind: 'adv', k: 'aptidao_magica', lv: 1, type: 0 }, { kind: 'adv', k: 'longevidade' }
        ], specials: [], notes: '' },
    { k: 'gnomo', n: 'Gnomo', cost: 20, pg: 98, comps: [{ kind: 'adv', k: 'longevidade' }],
        specials: [
            { id: 'pf', label: 'Fadiga +1', fx: { pf: 1 } }, { id: 'rd', label: 'RD +1 natural', fx: { rd: 1 } },
            { id: 'enc', label: 'Carga ampliada como a dos Anões', fx: { enc: DWARF_ENC } }, { id: 'move', label: 'Deslocamento −1 (pernas curtas)', fx: { move: -1 } },
            { id: 'craft', label: '+4 em perícias artesanais sem metal ou engenharia', fx: { skill: { names: CRAFTS_NO_METAL, v: 4 } } }
        ],
        notes: 'Reação −3 a Orcs; +1 com Elfos e Anões (mútuo).' },
    { k: 'goblin', n: 'Goblin', cost: 5, pg: 98, comps: [
            { kind: 'attr', attr: 'ST', mod: -2 }, { kind: 'attr', attr: 'DX', mod: 1 }, { kind: 'attr', attr: 'IQ', mod: 1 },
            { kind: 'adv', k: 'visao_noturna' }, { kind: 'dis', k: 'impulsividade' }
        ],
        specials: [{ id: 'peso', label: 'Pesam 5 kg a menos que o padrão da ST', fx: {} }], notes: '+1 de reação a quem conhece magia.' },
    { k: 'hobgoblin', n: 'Hobgoblin', cost: -25, pg: 99, comps: [
            { kind: 'attr', attr: 'IQ', mod: -2 }, { kind: 'attr', attr: 'DX', mod: 1 }, { kind: 'attr', attr: 'ST', mod: 1 },
            { kind: 'adv', k: 'visao_noturna' }, { kind: 'dis', k: 'teimosia' }, { kind: 'dis', k: 'pobreza', opt: 2 }
        ],
        specials: [], notes: 'Reação −2 com outras raças (mútuo), exceto Goblins.' },
    { k: 'halfling', n: 'Halfling', cost: 10, pg: 98, comps: [
            { kind: 'attr', attr: 'DX', mod: 1 }, { kind: 'attr', attr: 'HT', mod: 1 }, { kind: 'attr', attr: 'ST', mod: -3 },
            { kind: 'dis', k: 'gula' }, { kind: 'dis', k: 'vicio', cost: -5, note: 'tabaco (opcional)', optional: true },
            { kind: 'quirk', text: 'Aversão a viagens por água' }
        ],
        specials: [
            { id: 'furt', label: 'Furtividade com NH igual a DX+1', fx: { grant: { n: 'Furtividade', rel: 1 } } },
            { id: 'aud', label: '+1 em Audição (+2 se imóvel)', fx: { audicao: 1 } },
            { id: 'throw', label: '+1 em Arco, Funda e perícias de arremesso', fx: { skill: { names: THROW.filter(x => x !== 'Besta' && x !== 'Zarabatana'), v: 1 } } },
            { id: 'move', label: 'Deslocamento −1 (pernas curtas)', fx: { move: -1 } },
            { id: 'honra', label: 'Código de Honra: hospitalidade', fx: {} }
        ],
        notes: 'Raças humanoides reagem com +1.' },
    { k: 'kobold', n: 'Kobold', cost: -30, pg: 99, comps: [
            { kind: 'attr', attr: 'IQ', mod: -2 }, { kind: 'attr', attr: 'ST', mod: -2 }, { kind: 'attr', attr: 'DX', mod: 1 },
            { kind: 'dis', k: 'vontade_fraca', lv: 1 }, { kind: 'quirk', text: 'Adora travessuras' }, { kind: 'quirk', text: 'Ofende-se com facilidade' }
        ],
        specials: [{ id: 'lim', label: 'Não compra IQ nem ST acima de 10', fx: { limit: { IQ: 10, ST: 10 } } },
            { id: 'pts', label: 'PCs Kobolds não devem ter mais de 25 pontos na criação', fx: {} }], notes: '' },
    { k: 'minotauro', n: 'Minotauro', cost: 75, pg: 99, comps: [
            { kind: 'attr', attr: 'ST', mod: 3 }, { kind: 'attr', attr: 'DX', mod: 1 }, { kind: 'attr', attr: 'HT', mod: 3 }, { kind: 'attr', attr: 'IQ', mod: -2 },
            { kind: 'adv', k: 'abascanto', lv: 2 }, { kind: 'adv', k: 'visao_periferica' }, { kind: 'adv', k: 'senso_direcao' },
            { kind: 'dis', k: 'aparencia_neg', opt: 2 }, { kind: 'dis', k: 'furia' }, { kind: 'dis', k: 'sanguinolencia' }, { kind: 'dis', k: 'intolerancia', opt: 1 }
        ],
        specials: [
            { id: 'rd', label: 'RD +3 natural (+2 extra na cabeça)', fx: { rd: 3, rdHead: 2 } }, { id: 'briga', label: 'Briga com NH igual a DX', fx: { grant: { n: 'Briga', rel: 0 } } },
            { id: 'chifres', label: 'Chifres: dano por perfuração conforme a ST', fx: {} },
            { id: 'habito', label: 'Hábito Detestável racial: comer seres pensantes', fx: {} }
        ],
        notes: 'Outras raças reagem com −3.' },
    { k: 'orc', n: 'Orc', cost: -10, pg: 98, comps: [
            { kind: 'attr', attr: 'IQ', mod: -2 }, { kind: 'attr', attr: 'HT', mod: 1 }, { kind: 'adv', k: 'ouvido', lv: 1 }, { kind: 'dis', k: 'intolerancia', opt: 1 }
        ],
        specials: [{ id: 'pv', label: '+2 Pontos de Vida', fx: { pv: 2 } }, { id: 'rep', label: 'Reputação −3 entre as raças civilizadas', fx: {} }], notes: '' },
    { k: 'meio_orc', n: 'Meio-Orc', cost: 0, pg: 99, comps: [
            { kind: 'attr', attr: 'HT', mod: 1 }, { kind: 'attr', attr: 'IQ', mod: -1 }, { kind: 'adv', k: 'ouvido', lv: 1 }
        ],
        specials: [{ id: 'pv', label: '+1 Ponto de Vida', fx: { pv: 1 } }, { id: 'reac', label: 'Reação −2 na maioria dos lugares', fx: {} }], notes: '' },
    { k: 'reptante', n: 'Reptante', cost: 75, pg: 99, comps: [
            { kind: 'attr', attr: 'ST', mod: 4 }, { kind: 'attr', attr: 'HT', mod: 2 }, { kind: 'attr', attr: 'IQ', mod: -1 },
            { kind: 'adv', k: 'visao_periferica' }, { kind: 'dis', k: 'intolerancia', opt: 1 }, { kind: 'dis', k: 'timidez', opt: 0 }
        ],
        specials: [
            { id: 'rd', label: 'RD 1 natural (escamas)', fx: { rd: 1 } }, { id: 'garras', label: '+2 em combate de perto; mordida com dano por corte', fx: {} },
            { id: 'rep', label: 'Reputação −3 (tribos que comem humanos)', fx: {} },
            { id: 'ling', label: 'Línguas não-reptantes nunca acima da IQ; sem Facilidade para Línguas', fx: { langCap: true } }
        ],
        notes: '' },
    /* ----- GURPS Fantasy, págs. 119–123 ----- */
    { k: 'centauro', n: 'Centauro', cost: 65, pg: 119, src: 'Fantasy', plugin: 'fantasy', comps: [
            { kind: 'attr', attr: 'ST', mod: 3 }, { kind: 'attr', attr: 'HT', mod: 2 }, { kind: 'attr', attr: 'IQ', mod: -1 },
            { kind: 'adv', k: 'prontidao', lv: 1 }, { kind: 'dis', k: 'excesso_confianca' }, { kind: 'dis', k: 'teimosia' }
        ],
        specials: [
            { id: 'rd', label: 'RD +1 natural', fx: { rd: 1 } },
            { id: 'st', label: 'ST do corpo equino maior que a do tronco humano; a Fadiga usa a ST humana', fx: {} },
            { id: 'corrida', label: 'Velocidade máxima de corrida dobrada em terreno plano', fx: {} },
            { id: 'fobia', label: 'Fobia: claustrofobia suave', fx: {} },
            { id: 'adest', label: 'Adestramento de Animais com NH igual a IQ', fx: { grant: { n: 'Adestramento de Animais', rel: 0 } } },
            { id: 'sobrev', label: 'Sobrevivência (Planícies) com NH igual a IQ', fx: { grant: { n: 'Sobrevivência', rel: 0, spec: 'Planícies' } } },
            { id: 'corr', label: 'Corrida com NH igual a HT', fx: { grant: { n: 'Corrida', rel: 0 } } },
            { id: 'corpo', label: 'Corpo grande e desajeitado em povoações de outras raças', fx: {} }
        ],
        notes: 'Reação +1 com Elfos; −2 contra quem invade seus domínios; não se sentem à vontade em edificações.' },
    { k: 'gigante', n: 'Gigante', cost: 175, pg: 120, src: 'Fantasy', plugin: 'fantasy', comps: [
            { kind: 'attr', attr: 'ST', mod: 16 }, { kind: 'attr', attr: 'DX', mod: -1 }, { kind: 'attr', attr: 'HT', mod: 4 },
            { kind: 'adv', k: 'hipoalgia' }, { kind: 'adv', k: 'olfato', lv: 3 },
            { kind: 'dis', k: 'mau_humor' }, { kind: 'dis', k: 'timidez', opt: 2 }, { kind: 'dis', k: 'teimosia' }
        ],
        specials: [
            { id: 'pv', label: '+3 Pontos de Vida', fx: { pv: 3 } }, { id: 'dp', label: 'DP 1 natural', fx: { dp: 1 } }, { id: 'rd', label: 'RD 2 natural', fx: { rd: 2 } },
            { id: 'alc', label: 'Alcance de 2 hexes', fx: {} }, { id: 'corrida', label: 'Velocidade máxima dobrada em terreno plano', fx: {} },
            { id: 'rep', label: 'Reputação −2 entre as raças menores', fx: {} }
        ],
        notes: 'Reação −3 com Ogros; a maioria das raças reage com −2 à aproximação de um Gigante.' },
    { k: 'ogro', n: 'Ogro', cost: 90, pg: 122, src: 'Fantasy', plugin: 'fantasy', comps: [
            { kind: 'attr', attr: 'ST', mod: 10 }, { kind: 'attr', attr: 'HT', mod: 4 }, { kind: 'attr', attr: 'DX', mod: 2 }, { kind: 'attr', attr: 'IQ', mod: -3 },
            { kind: 'adv', k: 'hipoalgia' }, { kind: 'adv', k: 'visao_noturna' }, { kind: 'adv', k: 'abascanto', lv: 1 }, { kind: 'adv', k: 'olfato', lv: 1 },
            { kind: 'dis', k: 'aparencia_neg', opt: 1 }
        ],
        specials: [
            { id: 'dp', label: 'DP 1 natural (couro grosso)', fx: { dp: 1 } }, { id: 'rd', label: 'RD 3 natural', fx: { rd: 3 } },
            { id: 'briga', label: 'Briga com NH igual a DX', fx: { grant: { n: 'Briga', rel: 0 } } },
            { id: 'rep', label: 'Reputação −3 entre as outras raças', fx: {} }, { id: 'tam', label: 'Tamanho abrutalhado é um estorvo', fx: {} }
        ],
        notes: 'Ofendem os Gigantes se comparados a eles.' },
    { k: 'vampiro', n: 'Vampiro', cost: 100, pg: 123, src: 'Fantasy', plugin: 'fantasy', comps: [
            { kind: 'attr', attr: 'HT', mod: 5 }, { kind: 'adv', k: 'visao_noturna' }, { kind: 'adv', k: 'imunidade' }, { kind: 'dis', k: 'paranoia' }
        ],
        specials: [
            { id: 'st', label: 'ST duplicada', fx: { stMult: 2 } }, { id: 'rd', label: 'RD 2 natural', fx: { rd: 2 } },
            { id: 'imune', label: 'Armas de metal não ferem; madeira e vegetais causam dano total; imune a venenos; não envelhece', fx: {} },
            { id: 'mag', label: 'Conhece mágicas vampíricas que usa sem custo de energia', fx: {} },
            { id: 'mana', label: 'Sem mana perde 1 HT por turno', fx: {} },
            { id: 'sol', label: 'Luz do sol: −1 PV por minuto e DX −4 sob luz indireta', fx: {} },
            { id: 'vuln', label: 'Não cruza água corrente sozinho; só entra em casas se convidado; precisa de caixão com terra natal', fx: {} },
            { id: 'agua', label: 'Água benta: 2D de dano', fx: {} }, { id: 'reac', label: 'Reação −6 de quem o reconhece', fx: {} }
        ],
        notes: 'Mortos-vivos: quem é mordido pode se tornar vampiro.' },
    /* ----- GURPS Fantasy Folk (págs. 42–136). Chaves ff_*. As versões do FF das raças que a ficha já tinha ficam fora da lista (FF_SKIP). ----- */
    { k: 'ff_bale', n: 'Bale', cost: 100, pg: 42, src: 'Fantasy Folk', plugin: 'fantasy_folk', comps: [
            { kind: 'attr', attr: 'IQ', mod: 3 }, { kind: 'attr', attr: 'HT', mod: 2 },
            { kind: 'adv', k: 'sup_comida_ou_bebida_desnecessarias' }, { kind: 'adv', k: 'sup_dificil_de_matar', lv: 2 }, { kind: 'adv', k: 'imunidade' }, { kind: 'adv', k: 'sup_imunidade_a_veneno' },
            { kind: 'adv', k: 'ff_sem_sangue' }, { kind: 'adv', k: 'aptidao_magica', lv: 1, type: 0 }, { kind: 'adv', k: 'ff_controle_metabolismo', lv: 5 }, { kind: 'adv', k: 'sup_recuperacao_fisica', opt: 1 },
            { kind: 'adv', k: 'sup_tolerancia_a_temperatura' }, { kind: 'adv', k: 'sup_idade_imutavel' },
            { kind: 'dis', k: 'sanguinolencia' }, { kind: 'dis', k: 'sup_dependencia', cost: -20, note: 'sangue de humanoide pensante, mensalmente' }, { kind: 'dis', k: 'fanatismo' }, { kind: 'dis', k: 'intolerancia', opt: 1 },
            { kind: 'dis', k: 'megalomania' }, { kind: 'dis', k: 'habitos', opt: 2, note: 'bebe sangue' }, { kind: 'dis', k: 'paranoia' }, { kind: 'dis', k: 'sadismo' }
        ],
        specials: [{ id: 'rd', label: 'RD 3 natural', fx: { rd: 3 } }, { id: 'ocult', label: '+1 em perícias de IQ ligadas ao oculto (Ocultismo, Alquimia)', fx: { skill: { names: ['Ocultismo', 'Alquimia/NT'], v: 1 } } }],
        notes: 'Não indicado para campanhas abaixo de 200 pontos.' },
    { k: 'ff_centauro', n: 'Centauro', cost: 65, pg: 46, src: 'Fantasy Folk', plugin: 'fantasy_folk', comps: [
            { kind: 'attr', attr: 'ST', mod: 3 }, { kind: 'attr', attr: 'IQ', mod: -1 }, { kind: 'attr', attr: 'HT', mod: 2 },
            { kind: 'adv', k: 'prontidao', lv: 1 }, { kind: 'adv', k: 'ff_desloc_ampliado', lv: 1 }, { kind: 'adv', k: 'ff_pernas', opt: 0 },
            { kind: 'dis', k: 'ff_tamanho_inconv', opt: 0 }, { kind: 'dis', k: 'excesso_confianca' }, { kind: 'dis', k: 'fobia', cost: -15, note: 'claustrofobia leve' }, { kind: 'dis', k: 'teimosia' }
        ],
        specials: [{ id: 'rd', label: 'RD 1 natural', fx: { rd: 1 } },
            { id: 'st', label: 'ST dividida: tronco ST 13 (magias, armas, arremesso); corpo de cavalo ST 26 (carga, chute, viagem)', fx: {} },
            { id: 'adest', label: 'Adestramento de Animais com NH igual a IQ', fx: { grant: { n: 'Adestramento de Animais', rel: 0 } } },
            { id: 'salto', label: 'Salto com NH igual a DX', fx: { grant: { n: 'Salto', rel: 0 } } },
            { id: 'corr', label: 'Corrida com NH igual a HT', fx: { grant: { n: 'Corrida', rel: 0 } } },
            { id: 'sobrev', label: 'Sobrevivência (Planícies) com NH igual a IQ', fx: { grant: { n: 'Sobrevivência', rel: 0, spec: 'Planícies' } } }],
        notes: 'Chute com o dano de mordida de animal da ST do corpo inferior (MB, pág. 140).' },
    { k: 'ff_onocentauro', n: 'Onocentauro', cost: 55, pg: 46, src: 'Fantasy Folk', plugin: 'fantasy_folk', comps: [
            { kind: 'attr', attr: 'ST', mod: 1 }, { kind: 'attr', attr: 'HT', mod: 2 },
            { kind: 'adv', k: 'ouvido', lv: 2 }, { kind: 'adv', k: 'prontidao', lv: 1 }, { kind: 'adv', k: 'ff_desloc_ampliado', lv: 1 },
            { kind: 'dis', k: 'fobia', cost: -15, note: 'claustrofobia leve' }, { kind: 'dis', k: 'estigma', opt: 0, note: 'parte burro' }, { kind: 'dis', k: 'teimosia' }, { kind: 'dis', k: 'aparencia_neg', opt: 0 }
        ],
        specials: [{ id: 'st', label: 'ST dividida: tronco ST 11; corpo de burro ST 22', fx: {} },
            { id: 'carro', label: 'Carroceiro com NH igual a IQ', fx: { grant: { n: 'Carroceiro', rel: 0 } } }], notes: '' },
    { k: 'ff_anao', n: 'Anão', cost: 40, pg: 50, src: 'Fantasy Folk', plugin: 'fantasy_folk', comps: [
            { kind: 'attr', attr: 'ST', mod: 2 }, { kind: 'adv', k: 'ff_exp_vida', lv: 1 }, { kind: 'adv', k: 'ff_carga_extra' }, { kind: 'adv', k: 'sup_dificil_de_matar', lv: 1 }, { kind: 'adv', k: 'longevidade' },
            { kind: 'dis', k: 'cobica' }, { kind: 'dis', k: 'avareza' },
            { kind: 'quirk', text: 'Desconfia de Elfos e Duendes' }, { kind: 'quirk', text: 'Nunca corta a barba' }, { kind: 'quirk', text: 'Intolerante com Orcs' }
        ],
        specials: [{ id: 'pf', label: 'Fadiga +2', fx: { pf: 2 } }, { id: 'rd', label: 'RD 1 natural', fx: { rd: 1 } },
            { id: 'move', label: 'Deslocamento −1', fx: { move: -1 } },
            { id: 'axe', label: 'Machado/Maça com NH igual a DX+1', fx: { grant: { n: 'Machado/Maça', rel: 1 } } },
            { id: 'com', label: 'Comércio com NH igual a IQ', fx: { grant: { n: 'Comércio', rel: 0 } } },
            { id: 'craft', label: '+3 em perícias artesanais', fx: { skill: { names: CRAFTS, v: 3 } } },
            { id: 'proj', label: '−2 em armas de projétil (traço tabu, sem custo)', fx: { skill: { names: THROW, v: -2 } } }],
        notes: 'Onde os Orcs são muito comuns, a Intolerância a Orcs vira uma desvantagem de −5.' },
    { k: 'ff_gnomo', n: 'Gnomo', cost: 25, pg: 50, src: 'Fantasy Folk', plugin: 'fantasy_folk', comps: [
            { kind: 'adv', k: 'ff_carga_extra' }, { kind: 'adv', k: 'sup_dificil_de_matar', lv: 1 }, { kind: 'adv', k: 'longevidade' },
            { kind: 'quirk', text: 'Não gosta de viver no subsolo' }, { kind: 'quirk', text: 'Nunca esquece um favor ou uma ofensa' }, { kind: 'quirk', text: 'Barba bem aparada' }
        ],
        specials: [{ id: 'pf', label: 'Fadiga +1', fx: { pf: 1 } }, { id: 'rd', label: 'RD 1 natural', fx: { rd: 1 } }, { id: 'move', label: 'Deslocamento −1', fx: { move: -1 } },
            { id: 'craft', label: '+4 em perícias artesanais sem metal ou engenharia', fx: { skill: { names: CRAFTS_NO_METAL, v: 4 } } }], notes: '' },
    { k: 'ff_ellyllon', n: 'Ellyllon', cost: 20, pg: 54, src: 'Fantasy Folk', plugin: 'fantasy_folk', comps: [
            { kind: 'attr', attr: 'ST', mod: -5 }, { kind: 'attr', attr: 'DX', mod: 3 },
            { kind: 'adv', k: 'ouvido', lv: 2 }, { kind: 'adv', k: 'visao', lv: 3 }, { kind: 'adv', k: 'aparencia', opt: 1 }, { kind: 'adv', k: 'ff_voo_alado' }, { kind: 'adv', k: 'visao_noturna' },
            { kind: 'adv', k: 'sup_defesa_passiva', lv: 1 }, { kind: 'adv', k: 'sup_super_audicao' },
            { kind: 'dis', k: 'codigo_honra', opt: 0, note: 'cortesia' }, { kind: 'dis', k: 'ff_fragil' }, { kind: 'dis', k: 'impulsividade' }, { kind: 'dis', k: 'ff_tamanho_inconv', opt: 1 }
        ],
        specials: [{ id: 'pv', label: '−4 Pontos de Vida', fx: { pv: -4 } },
            { id: 'voo', label: 'Voo com NH igual a DX+1', fx: { grant: { n: 'Voo', rel: 1 } } },
            { id: 'trato', label: 'Trato Social com NH igual a IQ', fx: { grant: { n: 'Trato Social', rel: 0 } } },
            { id: 'furt', label: 'Furtividade com NH igual a DX (+3 pelo tamanho)', fx: { grant: { n: 'Furtividade', rel: 0 }, skill: { names: ['Furtividade'], v: 3 } } },
            { id: 'arma', label: 'Armas em escala: lança causa como faca grande, espada como punhal; armadura com −1 de RD', fx: {} }],
        notes: '+2 para se esconder pelo tamanho.' },
    { k: 'ff_ellyllon_real', n: 'Ellyllon (realeza)', cost: 30, pg: 54, src: 'Fantasy Folk', plugin: 'fantasy_folk', base: 'ff_ellyllon', comps: [{ kind: 'adv', k: 'ff_exp_vida', lv: 1 }, { kind: 'adv', k: 'ff_maturidade_precoce', lv: 1 }], specials: [], notes: 'Família real dos Ellyllon.' },
    { k: 'ff_elfo', n: 'Elfo', cost: 40, pg: 58, src: 'Fantasy Folk', plugin: 'fantasy_folk', comps: [
            { kind: 'attr', attr: 'ST', mod: -1 }, { kind: 'attr', attr: 'DX', mod: 1 }, { kind: 'attr', attr: 'IQ', mod: 1 },
            { kind: 'adv', k: 'aparencia', opt: 0 }, { kind: 'adv', k: 'reflexos' }, { kind: 'adv', k: 'aptidao_magica', lv: 1, type: 0 }, { kind: 'adv', k: 'talento_musical', lv: 2 }, { kind: 'adv', k: 'sup_idade_imutavel' },
            { kind: 'dis', k: 'codigo_honra', opt: 1, note: 'viver com elegância' }, { kind: 'dis', k: 'senso_dever', opt: 2, note: 'a natureza' }
        ],
        specials: [{ id: 'social', label: '+2 em Trovador e Trato Social', fx: { skill: { names: ['Trovador', 'Trato Social'], v: 2 } } }], notes: '' },
    { k: 'ff_meio_elfo', n: 'Meio-Elfo', cost: 30, pg: 58, src: 'Fantasy Folk', plugin: 'fantasy_folk', comps: [
            { kind: 'attr', attr: 'IQ', mod: 1 }, { kind: 'adv', k: 'ff_exp_vida', lv: 1 }, { kind: 'adv', k: 'aptidao_magica', lv: 1, type: 0 }
        ], specials: [], notes: '' },
    { k: 'ff_elfo_sombrio', n: 'Elfo Sombrio', cost: 30, pg: 58, src: 'Fantasy Folk', plugin: 'fantasy_folk', base: 'ff_elfo', comps: [{ kind: 'dis', k: 'intolerancia', opt: 1, note: 'todas as outras raças' }], specials: [],
        notes: 'Subcultura élfica separatista.' },
    { k: 'ff_elfo_sombrio_radical', n: 'Elfo Sombrio radical', cost: 25, pg: 58, src: 'Fantasy Folk', plugin: 'fantasy_folk', base: 'elfo', comps: [{ kind: 'dis', k: 'estigma', opt: 2, note: 'renegado dos Elfos Sombrios' }], specials: [],
        notes: 'Elfo Sombrio que rejeita a intolerância da subcultura.' },
    { k: 'ff_cavalo_nobre', n: 'Cavalo Nobre', cost: 25, pg: 62, src: 'Fantasy Folk', plugin: 'fantasy_folk', comps: [
            { kind: 'attr', attr: 'ST', mod: 18 }, { kind: 'attr', attr: 'HT', mod: 3 },
            { kind: 'adv', k: 'ouvido', lv: 3 }, { kind: 'adv', k: 'olfato', lv: 3 }, { kind: 'adv', k: 'aparencia', opt: 0 }, { kind: 'adv', k: 'ff_dentes', opt: 0 }, { kind: 'adv', k: 'ff_desloc_ampliado', lv: 1 }, { kind: 'adv', k: 'ff_pernas', opt: 0 }, { kind: 'adv', k: 'visao_periferica' },
            { kind: 'dis', k: 'disopia' }, { kind: 'dis', k: 'ff_horizontal' }, { kind: 'dis', k: 'ff_tamanho_inconv', opt: 0 }, { kind: 'dis', k: 'mudez' }, { kind: 'dis', k: 'ff_manuseadores_precarios' },
            { kind: 'dis', k: 'pobreza', opt: 2 }, { kind: 'dis', k: 'primitivismo', lv: 3 }, { kind: 'dis', k: 'estigma', opt: 1, note: 'visto como animal inteligente' }, { kind: 'dis', k: 'ff_sem_instrucao' }
        ],
        specials: [{ id: 'st', label: 'ST 28 com Manuseadores Precários', fx: {} },
            { id: 'briga', label: 'Briga com NH igual a DX', fx: { grant: { n: 'Briga', rel: 0 } } }, { id: 'mim', label: 'Mímica com NH igual a IQ', fx: { grant: { n: 'Mímica', rel: 0 } } },
            { id: 'corr', label: 'Corrida com NH igual a HT−1', fx: { grant: { n: 'Corrida', rel: -1 } } }], notes: '' },
    { k: 'ff_fauno', n: 'Fauno', cost: 25, pg: 66, src: 'Fantasy Folk', plugin: 'fantasy_folk', comps: [
            { kind: 'attr', attr: 'ST', mod: -2 }, { kind: 'attr', attr: 'DX', mod: 3 }, { kind: 'attr', attr: 'HT', mod: 1 },
            { kind: 'adv', k: 'prontidao', lv: 2 }, { kind: 'adv', k: 'empatia_animais' }, { kind: 'adv', k: 'talento_musical', lv: 2 },
            { kind: 'dis', k: 'luxuria' }, { kind: 'dis', k: 'reputacao_neg', cost: -5, note: '−1: bruto e não confiável' }
        ],
        specials: [{ id: 'boemia', label: 'Boemia com NH igual a HT', fx: { grant: { n: 'Boemia', rel: 0 } } }, { id: 'capt', label: 'Captação com NH igual a IQ', fx: { grant: { n: 'Captação', rel: 0 } } }], notes: '' },
    { k: 'ff_homem_peixe', n: 'Homem-Peixe', cost: 30, pg: 70, src: 'Fantasy Folk', plugin: 'fantasy_folk', comps: [
            { kind: 'attr', attr: 'ST', mod: 1 }, { kind: 'attr', attr: 'HT', mod: 2 },
            { kind: 'adv', k: 'olfato', lv: 1 }, { kind: 'adv', k: 'sup_anfibio' }, { kind: 'adv', k: 'ff_visao_escuro' }, { kind: 'adv', k: 'sup_guelras' }, { kind: 'adv', k: 'sup_membrana_nictante', lv: 1 },
            { kind: 'adv', k: 'sup_defesa_passiva', lv: 1 }, { kind: 'adv', k: 'ff_res_pressao', cost: 15 }, { kind: 'adv', k: 'sup_falar_com_peixes' },
            { kind: 'dis', k: 'disopia' }, { kind: 'dis', k: 'ff_sangue_frio', opt: 0 }, { kind: 'dis', k: 'sup_dependencia', cost: -15, note: 'água, diariamente' }, { kind: 'dis', k: 'fanatismo' },
            { kind: 'dis', k: 'intolerancia', opt: 1 }, { kind: 'dis', k: 'habitos', opt: 2, note: 'come outros seres pensantes' }, { kind: 'dis', k: 'reputacao_neg', cost: -20, note: '−4' }, { kind: 'dis', k: 'aparencia_neg', opt: 0 }
        ],
        specials: [{ id: 'rd', label: 'RD 1 natural', fx: { rd: 1 } }], notes: 'Inimigos raciais dos Tritões.' },
    { k: 'ff_gargula', n: 'Gárgula', cost: 25, pg: 74, src: 'Fantasy Folk', plugin: 'fantasy_folk', comps: [
            { kind: 'attr', attr: 'IQ', mod: -1 }, { kind: 'attr', attr: 'HT', mod: 2 },
            { kind: 'adv', k: 'ff_garras', opt: 0 }, { kind: 'adv', k: 'ff_voo_alado' }, { kind: 'adv', k: 'visao_noturna' },
            { kind: 'dis', k: 'covardia' }, { kind: 'dis', k: 'gula' }, { kind: 'dis', k: 'preguica' }, { kind: 'dis', k: 'reputacao_neg', cost: -5, note: '−1: ladrões e vagabundos' }, { kind: 'dis', k: 'aparencia_neg', opt: 1 }, { kind: 'dis', k: 'ff_sem_instrucao' },
            { kind: 'quirk', text: 'Briguento' }
        ],
        specials: [{ id: 'rd', label: 'RD 2 natural', fx: { rd: 2 } }], notes: '' },
    { k: 'ff_ghoul', n: 'Ghoul', cost: -5, pg: 78, src: 'Fantasy Folk', plugin: 'fantasy_folk', comps: [
            { kind: 'attr', attr: 'ST', mod: 2 },
            { kind: 'adv', k: 'prontidao', lv: 2 }, { kind: 'adv', k: 'ultraflex' }, { kind: 'adv', k: 'imunidade' }, { kind: 'adv', k: 'visao_noturna' }, { kind: 'adv', k: 'sup_silencio', lv: 1 },
            { kind: 'dis', k: 'sup_dependencia', cost: -10, note: 'cérebros frescos, mensalmente' }, { kind: 'dis', k: 'habitos', opt: 2, note: 'come carniça humana' }, { kind: 'dis', k: 'reputacao_neg', cost: -20, note: '−4' },
            { kind: 'dis', k: 'senso_dever', opt: 2, note: 'a própria raça' }, { kind: 'dis', k: 'aparencia_neg', opt: 1 }
        ],
        specials: [{ id: 'camu', label: 'Camuflagem com NH igual a IQ+1', fx: { grant: { n: 'Camuflagem', rel: 1 } } }, { id: 'capt', label: 'Captação com NH igual a IQ', fx: { grant: { n: 'Captação', rel: 0 } } },
            { id: 'furt', label: 'Furtividade com NH igual a DX', fx: { grant: { n: 'Furtividade', rel: 0 } } }], notes: '' },
    { k: 'ff_ghoul_degenerado', n: 'Ghoul degenerado', cost: -20, pg: 78, src: 'Fantasy Folk', plugin: 'fantasy_folk', base: 'ff_ghoul', comps: [{ kind: 'attr', attr: 'IQ', mod: -2 }], specials: [], notes: 'Ghouls que vivem entre os Orcs.' },
    { k: 'ff_gigante', n: 'Gigante', cost: 180, pg: 82, src: 'Fantasy Folk', plugin: 'fantasy_folk', comps: [
            { kind: 'attr', attr: 'ST', mod: 15 }, { kind: 'attr', attr: 'DX', mod: -1 }, { kind: 'attr', attr: 'HT', mod: 4 },
            { kind: 'adv', k: 'olfato', lv: 3 }, { kind: 'adv', k: 'ff_desloc_ampliado', lv: 1 }, { kind: 'adv', k: 'ff_alcance_extra', lv: 2 }, { kind: 'adv', k: 'hipoalgia' },
            { kind: 'dis', k: 'mau_humor', note: 'Irritabilidade' }, { kind: 'dis', k: 'ff_tamanho_inconv', opt: 0 }, { kind: 'dis', k: 'timidez', opt: 1 }, { kind: 'dis', k: 'reputacao_neg', cost: -10, note: '−2' }, { kind: 'dis', k: 'teimosia' }
        ],
        specials: [{ id: 'st', label: 'ST 25/12: só 12 conta para Fadiga, salto e perícias', fx: {} }, { id: 'pv', label: '+3 Pontos de Vida', fx: { pv: 3 } }, { id: 'rd', label: 'RD 2 natural', fx: { rd: 2 } }, { id: 'dp', label: 'DP 1 natural', fx: { dp: 1 } },
            { id: 'alc', label: 'Alcance +1 hex nos dois braços', fx: {} }],
        notes: 'Variações: Ciclope (−5) e Cabeça Extra (+25 cada).' },
    { k: 'ff_gigante_enorme', n: 'Gigante Enorme', cost: 284, pg: 83, src: 'Fantasy Folk', plugin: 'fantasy_folk', comps: [
            { kind: 'attr', attr: 'ST', mod: 30 }, { kind: 'attr', attr: 'DX', mod: -1 }, { kind: 'attr', attr: 'HT', mod: 4 },
            { kind: 'adv', k: 'olfato', lv: 3 }, { kind: 'adv', k: 'ff_desloc_ampliado', lv: 2 }, { kind: 'adv', k: 'ff_alcance_extra', lv: 4 }, { kind: 'adv', k: 'hipoalgia' },
            { kind: 'dis', k: 'mau_humor', note: 'Irritabilidade' }, { kind: 'dis', k: 'ff_tamanho_inconv', opt: 0 }, { kind: 'dis', k: 'timidez', opt: 1 }, { kind: 'dis', k: 'reputacao_neg', cost: -10, note: '−2' }, { kind: 'dis', k: 'teimosia' }
        ],
        specials: [{ id: 'st', label: 'ST 40/14: só 14 conta para Fadiga, salto e perícias', fx: {} }, { id: 'pv', label: '+6 Pontos de Vida', fx: { pv: 6 } }, { id: 'rd', label: 'RD 4 natural', fx: { rd: 4 } }, { id: 'dp', label: 'DP 2 natural', fx: { dp: 2 } },
            { id: 'alc', label: 'Alcance +2 hexes nos dois braços', fx: {} }], notes: '' },
    { k: 'ff_gigante_colossal', n: 'Gigante Colossal', cost: 390, pg: 83, src: 'Fantasy Folk', plugin: 'fantasy_folk', comps: [
            { kind: 'attr', attr: 'ST', mod: 45 }, { kind: 'attr', attr: 'DX', mod: -1 }, { kind: 'attr', attr: 'HT', mod: 4 },
            { kind: 'adv', k: 'olfato', lv: 3 }, { kind: 'adv', k: 'ff_desloc_ampliado', lv: 3 }, { kind: 'adv', k: 'ff_alcance_extra', lv: 6 }, { kind: 'adv', k: 'hipoalgia' },
            { kind: 'dis', k: 'mau_humor', note: 'Irritabilidade' }, { kind: 'dis', k: 'ff_tamanho_inconv', opt: 0 }, { kind: 'dis', k: 'timidez', opt: 1 }, { kind: 'dis', k: 'reputacao_neg', cost: -10, note: '−2' }, { kind: 'dis', k: 'teimosia' }
        ],
        specials: [{ id: 'st', label: 'ST 55/16: só 16 conta para Fadiga, salto e perícias', fx: {} }, { id: 'pv', label: '+12 Pontos de Vida', fx: { pv: 12 } }, { id: 'rd', label: 'RD 6 natural', fx: { rd: 6 } }, { id: 'dp', label: 'DP 3 natural', fx: { dp: 3 } },
            { id: 'alc', label: 'Alcance +3 hexes nos dois braços', fx: {} }], notes: '' },
    { k: 'ff_hobgoblin', n: 'Hobgoblin', cost: -25, pg: 86, src: 'Fantasy Folk', plugin: 'fantasy_folk', comps: [
            { kind: 'attr', attr: 'ST', mod: 1 }, { kind: 'attr', attr: 'DX', mod: 1 }, { kind: 'attr', attr: 'IQ', mod: -2 },
            { kind: 'adv', k: 'visao_noturna' }, { kind: 'dis', k: 'mau_humor', note: 'Irritabilidade' }, { kind: 'dis', k: 'pobreza', opt: 2 }, { kind: 'dis', k: 'teimosia' }
        ], specials: [], notes: '' },
    { k: 'ff_grande_aguia', n: 'Grande Águia', cost: 25, pg: 91, src: 'Fantasy Folk', plugin: 'fantasy_folk', comps: [
            { kind: 'attr', attr: 'ST', mod: 3 }, { kind: 'attr', attr: 'DX', mod: 2 }, { kind: 'attr', attr: 'HT', mod: 2 },
            { kind: 'adv', k: 'visao', lv: 1 }, { kind: 'adv', k: 'ff_garras', opt: 0 }, { kind: 'adv', k: 'ff_voo_alado' }, { kind: 'adv', k: 'visao_periferica' }, { kind: 'adv', k: 'ff_dentes', opt: 1, note: 'bico' }, { kind: 'adv', k: 'sup_visao_telescopica', lv: 1 },
            { kind: 'dis', k: 'sanguinolencia' }, { kind: 'dis', k: 'compulsao', opt: 2, note: 'procura a solidão' }, { kind: 'dis', k: 'ff_fragil' }, { kind: 'dis', k: 'intolerancia', opt: 1 }, { kind: 'dis', k: 'mudez' },
            { kind: 'dis', k: 'pobreza', opt: 2 }, { kind: 'dis', k: 'primitivismo', lv: 3 }
        ],
        specials: [{ id: 'voo', label: 'Voo com NH igual a DX+1', fx: { grant: { n: 'Voo', rel: 1 } } }], notes: '' },
    { k: 'ff_halfling', n: 'Halfling', cost: 10, pg: 95, src: 'Fantasy Folk', plugin: 'fantasy_folk', comps: [
            { kind: 'attr', attr: 'ST', mod: -3 }, { kind: 'attr', attr: 'DX', mod: 1 }, { kind: 'attr', attr: 'HT', mod: 1 },
            { kind: 'adv', k: 'reputacao', cost: 5, note: '+1: bons vizinhos' }, { kind: 'adv', k: 'sup_silencio', lv: 1 },
            { kind: 'dis', k: 'codigo_honra', opt: 0, note: 'hospitalidade' }, { kind: 'dis', k: 'gula' },
            { kind: 'dis', k: 'vicio', cost: -5, note: 'tabaco (opcional)', optional: true }, { kind: 'quirk', text: 'Não gosta de viajar pela água' }
        ],
        specials: [{ id: 'move', label: 'Deslocamento −1', fx: { move: -1 } },
            { id: 'furt', label: 'Furtividade com NH igual a DX+1', fx: { grant: { n: 'Furtividade', rel: 1 } } },
            { id: 'throw', label: '+2 em Arco, Funda e Arremesso', fx: { skill: { names: ['Arco', 'Funda', 'Arremesso'], v: 2 } } }], notes: '' },
    { k: 'ff_homem_inseto', n: 'Homem-Inseto', cost: 35, pg: 99, src: 'Fantasy Folk', plugin: 'fantasy_folk', comps: [
            { kind: 'attr', attr: 'ST', mod: 1 }, { kind: 'attr', attr: 'HT', mod: 1 },
            { kind: 'adv', k: 'sup_defesa_passiva', lv: 1 }, { kind: 'adv', k: 'ff_comunicacao_secreta' },
            { kind: 'dis', k: 'mudez' }, { kind: 'dis', k: 'eunuco', note: 'Estéril' }, { kind: 'dis', k: 'aparencia_neg', opt: 0 }, { kind: 'quirk', text: 'Reservado' }
        ],
        specials: [{ id: 'rd', label: 'RD 2 natural', fx: { rd: 2 } }], notes: 'Mudez racial: falam entre si, mas não com outras raças.' },
    { k: 'ff_guerreiro_inseto', n: 'Guerreiro Inseto', cost: 50, pg: 99, src: 'Fantasy Folk', plugin: 'fantasy_folk', comps: [
            { kind: 'attr', attr: 'ST', mod: 2 }, { kind: 'attr', attr: 'IQ', mod: -1 }, { kind: 'attr', attr: 'HT', mod: 1 },
            { kind: 'adv', k: 'ff_bracos_extras', lv: 2 }, { kind: 'adv', k: 'sup_coordenacao_plena', lv: 1 }, { kind: 'adv', k: 'sup_defesa_passiva', lv: 1 }, { kind: 'adv', k: 'ff_comunicacao_secreta' },
            { kind: 'dis', k: 'mudez' }, { kind: 'dis', k: 'ff_exp_vida_reduzida', lv: 1 }, { kind: 'dis', k: 'ff_mentalidade_escravo' }, { kind: 'dis', k: 'status_neg', lv: 1 },
            { kind: 'dis', k: 'eunuco', note: 'Estéril' }, { kind: 'dis', k: 'aparencia_neg', opt: 0 }, { kind: 'quirk', text: 'Reservado' }
        ],
        specials: [{ id: 'rd', label: 'RD 2 natural', fx: { rd: 2 } }], notes: 'Casta guerreira e serviçal dos Homens-Insetos; quatro braços.' },
    { k: 'ff_kobold', n: 'Kobold', cost: -30, pg: 103, src: 'Fantasy Folk', plugin: 'fantasy_folk', comps: [
            { kind: 'attr', attr: 'ST', mod: -2 }, { kind: 'attr', attr: 'DX', mod: 1 }, { kind: 'attr', attr: 'IQ', mod: -2 },
            { kind: 'adv', k: 'ff_estomago_ferro' }, { kind: 'dis', k: 'ff_desatento' }, { kind: 'dis', k: 'ff_sem_instrucao' }, { kind: 'dis', k: 'vontade_fraca', lv: 1 },
            { kind: 'quirk', text: 'Adora piadas práticas' }, { kind: 'quirk', text: 'Ofende-se com facilidade' }
        ], specials: [], notes: '' },
    { k: 'ff_leprechaun', n: 'Leprechaun', cost: 5, pg: 107, src: 'Fantasy Folk', plugin: 'fantasy_folk', comps: [
            { kind: 'attr', attr: 'ST', mod: -4 }, { kind: 'attr', attr: 'DX', mod: 2 },
            { kind: 'adv', k: 'ouvido', lv: 1 }, { kind: 'adv', k: 'longevidade' }, { kind: 'adv', k: 'sorte', opt: 0 }, { kind: 'adv', k: 'aptidao_magica', lv: 1, type: 0 }, { kind: 'adv', k: 'talento_musical', lv: 1 }, { kind: 'adv', k: 'visao_noturna' },
            { kind: 'dis', k: 'ff_tamanho_inconv', opt: 1 }, { kind: 'dis', k: 'avareza' }
        ],
        specials: [{ id: 'pv', label: '−2 Pontos de Vida', fx: { pv: -2 } },
            { id: 'couro', label: 'Trabalhos em Couro com NH igual a IQ+1', fx: { grant: { n: 'Trabalhos em Couro', rel: 1 } } },
            { id: 'magias', label: 'Até 3 mágicas racialmente inatas (não Mentais/Muito Difíceis, energia até 3)', fx: {} }], notes: '' },
    { k: 'ff_tritao', n: 'Tritão', cost: 40, pg: 111, src: 'Fantasy Folk', plugin: 'fantasy_folk', comps: [
            { kind: 'adv', k: 'ff_desloc_ampliado', lv: 1, note: 'natação' }, { kind: 'adv', k: 'sup_guelras' }, { kind: 'adv', k: 'ff_res_pressao', cost: 10 }, { kind: 'adv', k: 'ff_visao_sonar', opt: 1 },
            { kind: 'dis', k: 'sup_dependencia', cost: -15, note: 'água, diariamente' }
        ], specials: [], notes: 'Reação +2 com Elfos Marinhos e −6 com Homens-Peixe.' },
    { k: 'ff_golfinho', n: 'Golfinho', cost: 30, pg: 111, src: 'Fantasy Folk', plugin: 'fantasy_folk', comps: [
            { kind: 'attr', attr: 'ST', mod: 6 }, { kind: 'attr', attr: 'DX', mod: 2 }, { kind: 'attr', attr: 'HT', mod: 2 },
            { kind: 'adv', k: 'prontidao', lv: 3 }, { kind: 'adv', k: 'senso_direcao' }, { kind: 'adv', k: 'ff_dentes', opt: 0 }, { kind: 'adv', k: 'ff_desloc_ampliado', lv: 1, note: 'natação' }, { kind: 'adv', k: 'sup_membrana_nictante', lv: 1 },
            { kind: 'adv', k: 'visao_periferica' }, { kind: 'adv', k: 'ff_res_pressao', cost: 10 }, { kind: 'adv', k: 'ff_visao_sonar', opt: 1 },
            { kind: 'dis', k: 'sup_dependencia', cost: -20, note: 'ar, a cada hora' }, { kind: 'dis', k: 'impulsividade' }, { kind: 'dis', k: 'mudez' }, { kind: 'dis', k: 'ff_sem_manuseadores' }, { kind: 'dis', k: 'primitivismo', lv: 3 },
            { kind: 'dis', k: 'ff_exp_vida_reduzida', lv: 2 }
        ],
        specials: [{ id: 'st', label: 'ST 16/14 com Manuseadores Precários', fx: {} },
            { id: 'acro', label: 'Acrobacia com NH igual a DX', fx: { grant: { n: 'Acrobacia', rel: 0 } } }, { id: 'mim', label: 'Mímica com NH igual a IQ', fx: { grant: { n: 'Mímica', rel: 0 } } },
            { id: 'ataque', label: 'Investida nadando: GeB+3 por contusão', fx: {} }], notes: '' },
    { k: 'ff_minotauro', n: 'Minotauro', cost: 75, pg: 116, src: 'Fantasy Folk', plugin: 'fantasy_folk', comps: [
            { kind: 'attr', attr: 'ST', mod: 3 }, { kind: 'attr', attr: 'DX', mod: 1 }, { kind: 'attr', attr: 'IQ', mod: -2 }, { kind: 'attr', attr: 'HT', mod: 3 },
            { kind: 'adv', k: 'senso_direcao' }, { kind: 'adv', k: 'ouvido', lv: 3 }, { kind: 'adv', k: 'ff_chifres', opt: 1 }, { kind: 'adv', k: 'abascanto', lv: 3 }, { kind: 'adv', k: 'visao_periferica' },
            { kind: 'dis', k: 'furia' }, { kind: 'dis', k: 'sanguinolencia' }, { kind: 'dis', k: 'aparencia_neg', opt: 2 }, { kind: 'dis', k: 'intolerancia', opt: 1 },
            { kind: 'dis', k: 'habitos', opt: 2, note: 'come outros seres pensantes' }, { kind: 'dis', k: 'ff_sem_instrucao' }
        ],
        specials: [{ id: 'rd', label: 'RD 3 natural (+2 extra no crânio)', fx: { rd: 3, rdHead: 2 } }, { id: 'briga', label: 'Briga com NH igual a DX', fx: { grant: { n: 'Briga', rel: 0 } } }],
        notes: 'Grávida ou amamentando: sem Fúria e Hábito Detestável, com pelo menos dois Dependentes.' },
    { k: 'ff_ogro', n: 'Ogro', cost: 95, pg: 120, src: 'Fantasy Folk', plugin: 'fantasy_folk', comps: [
            { kind: 'attr', attr: 'ST', mod: 10 }, { kind: 'attr', attr: 'DX', mod: -2 }, { kind: 'attr', attr: 'IQ', mod: -3 }, { kind: 'attr', attr: 'HT', mod: 4 },
            { kind: 'adv', k: 'olfato', lv: 1 }, { kind: 'adv', k: 'hipoalgia' }, { kind: 'adv', k: 'abascanto', lv: 2 }, { kind: 'adv', k: 'visao_noturna' },
            { kind: 'dis', k: 'aparencia_neg', opt: 2 }, { kind: 'dis', k: 'ff_tamanho_inconv', opt: 0 }, { kind: 'dis', k: 'habitos', opt: 2, note: 'come outros seres pensantes' }, { kind: 'dis', k: 'ff_sem_instrucao' }
        ],
        specials: [{ id: 'st', label: 'ST 20/12: só 12 conta para Fadiga, salto e perícias', fx: {} }, { id: 'rd', label: 'RD 3 natural', fx: { rd: 3 } }, { id: 'dp', label: 'DP 1 natural', fx: { dp: 1 } },
            { id: 'briga', label: 'Briga com NH igual a DX', fx: { grant: { n: 'Briga', rel: 0 } } }], notes: '' },
    { k: 'ff_meio_ogro', n: 'Meio-Ogro', cost: 45, pg: 120, src: 'Fantasy Folk', plugin: 'fantasy_folk', comps: [
            { kind: 'attr', attr: 'ST', mod: 6 }, { kind: 'attr', attr: 'DX', mod: -1 }, { kind: 'attr', attr: 'IQ', mod: -3 }, { kind: 'attr', attr: 'HT', mod: 2 },
            { kind: 'adv', k: 'olfato', lv: 1 }, { kind: 'adv', k: 'prontidao', lv: 1 }, { kind: 'adv', k: 'hipoalgia' }, { kind: 'adv', k: 'abascanto', lv: 1 }, { kind: 'adv', k: 'visao_noturna' },
            { kind: 'dis', k: 'intolerancia', opt: 1 }, { kind: 'dis', k: 'habitos', opt: 2, note: 'come outros seres pensantes' }, { kind: 'dis', k: 'aparencia_neg', opt: 1 }, { kind: 'dis', k: 'ff_sem_instrucao' }
        ],
        specials: [{ id: 'st', label: 'ST 16/12: só 12 conta para Fadiga, salto e perícias', fx: {} }, { id: 'pv', label: '+2 Pontos de Vida', fx: { pv: 2 } }, { id: 'rd', label: 'RD 2 natural', fx: { rd: 2 } }],
        notes: 'Filho de Ogro e Orc.' },
    { k: 'ff_orc', n: 'Orc (FF)', cost: 10, pg: 124, src: 'Fantasy Folk', plugin: 'fantasy_folk', comps: [
            { kind: 'attr', attr: 'IQ', mod: -2 }, { kind: 'attr', attr: 'HT', mod: 2 }, { kind: 'adv', k: 'ouvido', lv: 2 },
            { kind: 'dis', k: 'intolerancia', opt: 1 }, { kind: 'dis', k: 'reputacao_neg', cost: -15, note: '−3' }
        ],
        specials: [{ id: 'pv', label: '+1 Ponto de Vida', fx: { pv: 1 } }, { id: 'briga', label: 'Briga com NH igual a DX', fx: { grant: { n: 'Briga', rel: 0 } } }],
        notes: 'Traços comuns por tribo: Visão Aguçada, Prontidão, Reflexos em Combate, Hipoalgia, Visão Noturna, Irritabilidade, Sanguinolência.' },
    { k: 'ff_meio_orc', n: 'Meio-Orc', cost: 0, pg: 125, src: 'Fantasy Folk', plugin: 'fantasy_folk', comps: [
            { kind: 'attr', attr: 'IQ', mod: -1 }, { kind: 'attr', attr: 'HT', mod: 1 }, { kind: 'adv', k: 'ouvido', lv: 2 }, { kind: 'dis', k: 'reputacao_neg', cost: -10, note: '−2' }
        ],
        specials: [{ id: 'pv', label: '+1 Ponto de Vida', fx: { pv: 1 } }, { id: 'briga', label: 'Briga com NH igual a DX', fx: { grant: { n: 'Briga', rel: 0 } } }], notes: '' },
    { k: 'ff_homem_reptil', n: 'Homem-Réptil', cost: 75, pg: 128, src: 'Fantasy Folk', plugin: 'fantasy_folk', comps: [
            { kind: 'attr', attr: 'ST', mod: 4 }, { kind: 'attr', attr: 'IQ', mod: -1 }, { kind: 'attr', attr: 'HT', mod: 2 },
            { kind: 'adv', k: 'ff_garras', opt: 0 }, { kind: 'adv', k: 'longevidade' }, { kind: 'adv', k: 'visao_periferica' }, { kind: 'adv', k: 'ff_dentes', opt: 1 }, { kind: 'adv', k: 'sup_tolerancia_a_temperatura', note: '×1/2: de −3° a 60°' },
            { kind: 'dis', k: 'intolerancia', opt: 1 }, { kind: 'dis', k: 'reputacao_neg', cost: -15, note: '−3' }, { kind: 'dis', k: 'timidez', opt: 0 }, { kind: 'quirk', text: 'Incompreensível' }
        ],
        specials: [{ id: 'rd', label: 'RD 1 natural', fx: { rd: 1 } },
            { id: 'camu', label: 'Camuflagem com NH igual a IQ', fx: { grant: { n: 'Camuflagem', rel: 0 } } },
            { id: 'sobrev', label: 'Sobrevivência (Deserto) com NH igual a IQ', fx: { grant: { n: 'Sobrevivência', rel: 0, spec: 'Deserto' } } }],
        notes: 'Sangue frio, mas sem a desvantagem Sangue Frio.' },
    { k: 'ff_homem_selvagem', n: 'Homem Selvagem', cost: 35, pg: 132, src: 'Fantasy Folk', plugin: 'fantasy_folk', comps: [
            { kind: 'attr', attr: 'DX', mod: 1 }, { kind: 'attr', attr: 'HT', mod: 2 },
            { kind: 'adv', k: 'prontidao', lv: 2 }, { kind: 'adv', k: 'empatia_animais' }, { kind: 'adv', k: 'nocao_perigo' }, { kind: 'adv', k: 'sup_camaleao', lv: 2, note: 'Mimetismo' },
            { kind: 'adv', k: 'sup_defesa_passiva', lv: 1 }, { kind: 'adv', k: 'sup_silencio', lv: 1 },
            { kind: 'dis', k: 'codigo_honra', opt: 1, note: 'proteger a natureza' }, { kind: 'dis', k: 'pacifismo', opt: 0 }, { kind: 'dis', k: 'pobreza', opt: 1 }, { kind: 'dis', k: 'primitivismo', lv: 3 },
            { kind: 'dis', k: 'timidez', opt: 1 }, { kind: 'dis', k: 'veracidade' }, { kind: 'dis', k: 'voto', cost: -15, note: 'não usar tecnologia' }
        ],
        specials: [{ id: 'rd', label: 'RD 2 natural', fx: { rd: 2 } },
            { id: 'camu', label: 'Camuflagem com NH igual a IQ', fx: { grant: { n: 'Camuflagem', rel: 0 } } }, { id: 'furt', label: 'Furtividade com NH igual a DX', fx: { grant: { n: 'Furtividade', rel: 0 } } },
            { id: 'sobrev', label: 'Sobrevivência (Florestas) com NH igual a IQ+2', fx: { grant: { n: 'Sobrevivência', rel: 2, spec: 'Florestas' } } }], notes: '' },
    { k: 'ff_sasquatch', n: 'Sasquatch', cost: 60, pg: 133, src: 'Fantasy Folk', plugin: 'fantasy_folk', comps: [
            { kind: 'attr', attr: 'ST', mod: 3 }, { kind: 'attr', attr: 'DX', mod: 1 }, { kind: 'attr', attr: 'IQ', mod: -1 }, { kind: 'attr', attr: 'HT', mod: 2 },
            { kind: 'adv', k: 'prontidao', lv: 2 }, { kind: 'adv', k: 'empatia_animais' }, { kind: 'adv', k: 'nocao_perigo' }, { kind: 'adv', k: 'sup_defesa_passiva', lv: 1 }, { kind: 'adv', k: 'sup_silencio', lv: 1 },
            { kind: 'dis', k: 'habitos', opt: 1, note: 'cheira mal' }, { kind: 'dis', k: 'pacifismo', opt: 0 }, { kind: 'dis', k: 'pobreza', opt: 1 }, { kind: 'dis', k: 'primitivismo', lv: 3 }, { kind: 'dis', k: 'timidez', opt: 1 }
        ],
        specials: [{ id: 'rd', label: 'RD 3 natural', fx: { rd: 3 } },
            { id: 'camu', label: 'Camuflagem com NH igual a IQ+1', fx: { grant: { n: 'Camuflagem', rel: 1 } } }, { id: 'furt', label: 'Furtividade com NH igual a DX', fx: { grant: { n: 'Furtividade', rel: 0 } } },
            { id: 'sobrev', label: 'Sobrevivência (Florestas, Montanhas ou Ártico) com NH igual a IQ', fx: { grant: { n: 'Sobrevivência', rel: 0 } } }], notes: '' },
    { k: 'ff_povo_alado', n: 'Povo Alado', cost: 50, pg: 136, src: 'Fantasy Folk', plugin: 'fantasy_folk', comps: [
            { kind: 'attr', attr: 'ST', mod: 1 }, { kind: 'attr', attr: 'DX', mod: 2 },
            { kind: 'adv', k: 'visao', lv: 3 }, { kind: 'adv', k: 'ff_voo_alado' }, { kind: 'dis', k: 'ff_fragil' }
        ],
        specials: [{ id: 'bola', label: 'Boleadeiras com NH igual a DX', fx: { grant: { n: 'Boleadeiras', rel: 0 } } }, { id: 'voo', label: 'Voo com NH igual a DX+1', fx: { grant: { n: 'Voo', rel: 1 } } }], notes: '' }
];
/* Elfo Negro herda o pacote do Elfo */
(function () {
    const e = DB.races.find(r => r.k === 'elfo'), n = DB.races.find(r => r.k === 'elfo_negro');
    n.comps = e.comps.map(c => Object.assign({}, c)).concat(n.comps);
    n.specials = e.specials.map(s => Object.assign({}, s));
})();
/* Fantasy Folk: sub-raças herdam o pacote da raça-mãe (base) */
DB.races.filter(r => r.base && r.plugin === 'fantasy_folk').forEach(n => {
    const e = DB.races.find(r => r.k === n.base);
    n.comps = e.comps.map(c => Object.assign({}, c)).concat(n.comps);
    n.specials = e.specials.map(s => Object.assign({}, s)).concat(n.specials);
});
/* Raças que o Fantasy Folk revisou: a mesa decidiu usar só as versões da ficha (Magia e Fantasy).
   As versões do FF ficam guardadas aqui e saem da lista. Para usar uma, tire a chave de FF_SKIP. */
const FF_SKIP = ['ff_anao', 'ff_gnomo', 'ff_elfo', 'ff_meio_elfo', 'ff_elfo_sombrio', 'ff_hobgoblin', 'ff_halfling', 'ff_kobold', 'ff_minotauro', 'ff_orc', 'ff_meio_orc', 'ff_homem_reptil', 'ff_centauro', 'ff_gigante', 'ff_ogro'];
DB.races = DB.races.filter(r => !FF_SKIP.includes(r.k));
DB.races.forEach(r => {
    r.comps.forEach((c, i) => { c.id = c.kind + ':' + (c.attr || c.k || i) + (c.kind === 'quirk' ? ':' + i : ''); });
    r.specials.forEach(s => { s.id = 's:' + s.id; });
});
const RaceEngine = {
    def(state) { return (state.plugins.racas && DB.races.find(r => r.k === (state.race || {}).k)) || DB.races[0]; },
    allowed(state) { const a = state.campaign.races; return DB.races.filter(r => r.k === 'humano' || r.k === state.race.k || ((!r.plugin || PluginsManager.isActive(state, r.plugin)) && !(r.hideIf && PluginsManager.isActive(state, r.hideIf)) && (!Array.isArray(a) || a.includes(r.k)))); },
    compValue(c) {
        if (c.kind === 'attr')
            return CoreEngine.attrCost(10 + c.mod);
        if (c.kind === 'quirk')
            return -1;
        const def = findTrait(c.k, c.kind);
        return CoreEngine.traitCost(def, { opt: c.opt || 0, lv: c.lv || 1, cost: c.cost, type: c.type || 0 }, 0);
    },
    isOn(state, c) { const off = (state.race && state.race.off) || []; return c.optional ? off.includes('+' + c.id) : !off.includes(c.id); },
    effective(state) {
        CoreEngine.camp = state.campaign;
        const R = this.def(state);
        const res = { def: R, attrMods: { ST: 0, DX: 0, IQ: 0, HT: 0 }, adv: [], dis: [], quirks: [], fx: { pf: 0, pv: 0, rd: 0, rdHead: 0, move: 0, audicao: 0, dp: 0, stMult: 1, enc: null, skills: [], grants: [], limit: {}, langCap: false },
            comps: [], specials: [], total: 0, lump: 0 };
        let baseSum = 0;
        for (const c of R.comps) {
            const v = this.compValue(c), on = this.isOn(state, c);
            if (!c.optional)
                baseSum += v;
            res.comps.push({ c, v, on });
            if (!on)
                continue;
            res.total += v;
            if (c.kind === 'attr')
                res.attrMods[c.attr] += c.mod;
            else if (c.kind === 'quirk')
                res.quirks.push({ id: c.id, text: c.text });
            else
                (c.kind === 'adv' ? res.adv : res.dis).push({ id: 'race-' + c.id, k: c.k, opt: c.opt || 0, lv: c.lv || 1, type: c.type || 0, cost: c.cost, note: c.note || '', racial: true });
        }
        res.lump = R.cost - baseSum;
        res.total += res.lump + (+((state.race || {}).gm) || 0);
        for (const s of R.specials) {
            const on = !((state.race && state.race.off) || []).includes(s.id);
            res.specials.push({ s, on });
            if (!on)
                continue;
            const f = s.fx;
            ['pf', 'pv', 'rd', 'rdHead', 'move', 'audicao', 'dp'].forEach(k => { if (f[k])
                res.fx[k] += f[k]; });
            if (f.stMult)
                res.fx.stMult = f.stMult;
            if (f.enc) {
                const o = state.campaign.dwarfEnc || 'kg';
                if (o === 'kg')
                    res.fx.enc = f.enc;
                else if (o === 'literal')
                    res.fx.enc = [1, 5, 10, 20, 30];
            }
            if (f.skill)
                res.fx.skills.push(f.skill);
            if (f.grant)
                res.fx.grants.push(f.grant);
            if (f.limit && state.campaign.koboldLimits !== false)
                Object.assign(res.fx.limit, f.limit);
            if (f.langCap)
                res.fx.langCap = true;
        }
        return res;
    },
    skillBonus(R, name) { return R.fx.skills.reduce((t, s) => t + (s.names.includes(name) ? s.v : 0), 0); },
    /* Garante as perícias concedidas pela raça na lista do personagem */
    sync(state) {
        const R = this.effective(state);
        const grants = R.fx.grants;
        const match = (s, g) => s.n === g.n && (!g.spec || s.spec === g.spec);
        state.skills = state.skills.filter(s => !(s.racialGrant && !grants.some(g => match(s, g)) && s.i <= s.grantI));
        state.skills.forEach(s => { if (s.racialGrant && !grants.some(g => match(s, g))) {
            delete s.racialGrant;
            delete s.grantI;
        } });
        for (const g of grants) {
            const d = findSkill(g.n);
            if (!d)
                continue;
            const gi = g.rel + SkillsEngine.OFFSET[d.d];
            let s = state.skills.find(x => match(x, g));
            if (!s) {
                s = { id: uid(), n: d.n, t: d.t, d: d.d, base: d.base, i: gi, spec: g.spec || (d.spec ? '' : undefined) };
                state.skills.unshift(s);
            }
            s.racialGrant = true;
            s.grantI = gi;
            if (s.i < gi)
                s.i = gi;
        }
    }
};
