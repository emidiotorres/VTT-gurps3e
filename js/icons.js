"use strict";
/* Ícones desenhados (raças, blocos e tela inicial): PNGs em assets/icons/ (silhueta branca, usada como máscara).
   Raça sem desenho continua com o caractere g de RACE_FX. Para incluir outra: ponha assets/icons/raca-<chave>.png e a linha aqui.
   O pacote de teste (ferramentas/montar_pacote_teste.py) embute estes arquivos, porque aberto do computador o navegador
   não usa PNG como máscara. */
const RACE_ICONS = {
    vampiro: 'assets/icons/raca-vampiro.png',
    meio_orc: 'assets/icons/raca-meio_orc.png',
    ogro: 'assets/icons/raca-ogro.png',
    gigante: 'assets/icons/raca-gigante.png',
    centauro: 'assets/icons/raca-centauro.png',
    reptante: 'assets/icons/raca-reptante.png',
    orc: 'assets/icons/raca-orc.png',
    minotauro: 'assets/icons/raca-minotauro.png',
    meio_elfo: 'assets/icons/raca-meio_elfo.png',
    kobold: 'assets/icons/raca-kobold.png',
    halfling: 'assets/icons/raca-halfling.png',
    hobgoblin: 'assets/icons/raca-hobgoblin.png',
    goblin: 'assets/icons/raca-goblin.png',
    gnomo: 'assets/icons/raca-gnomo.png',
    elfo_negro: 'assets/icons/raca-elfo_negro.png',
    anao: 'assets/icons/raca-anao.png',
    elfo: 'assets/icons/raca-elfo.png',
    humano: 'assets/icons/raca-humano.png',
};
/* id do título do bloco → imagem. Bloco sem desenho continua com o caractere. */
const BLOCK_ICONS = {
    'h-race': 'assets/icons/bloco-raca.png',
    'h-attrs': 'assets/icons/bloco-atributos.png',
    'h-sec': 'assets/icons/bloco-secundarias.png',
    'h-def': 'assets/icons/bloco-defesas.png',
    'h-desc': 'assets/icons/bloco-descricao.png',
    'h-dis': 'assets/icons/bloco-desvantagens.png',
    'h-adv': 'assets/icons/bloco-vantagens.png',
    'h-enc': 'assets/icons/bloco-carga.png',
    'h-ars': 'assets/icons/bloco-arsenal.png',
    'h-items': 'assets/icons/bloco-equipamentos.png',
    'h-armor': 'assets/icons/bloco-armadura.png',
    'h-quirk': 'assets/icons/bloco-peculiaridades.png',
    'h-skills': 'assets/icons/bloco-pericias.png',
    'h-man': 'assets/icons/bloco-manobras.png',
    'h-pow': 'assets/icons/bloco-poderes.png',
    'h-cyb': 'assets/icons/bloco-cyberware.png',
    'h-spells': 'assets/icons/bloco-grimorio.png',
    'h-weap': 'assets/icons/bloco-armas.png',
};
/* data-go do cartão da tela inicial → imagem */
const HOME_ICONS = {
    'sessao': 'assets/icons/inicio-campanha.png',
    'ficha': 'assets/icons/inicio-ficha.png',
    'mesa': 'assets/icons/inicio-mesa.png',
};
/* Endereço completo: o desenho vai para uma variável CSS (--gi, --ic), e o navegador leria um caminho relativo
   a partir da pasta css/, não da página. */
[RACE_ICONS, BLOCK_ICONS, HOME_ICONS].forEach(o => Object.keys(o).forEach(k => { if (!o[k].startsWith('data:'))
    o[k] = new URL(o[k], document.baseURI).href; }));
