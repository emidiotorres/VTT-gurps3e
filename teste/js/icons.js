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
    ff_bale: 'assets/icons/raca-ff_bale.png',
    ff_cavalo_nobre: 'assets/icons/raca-ff_cavalo_nobre.png',
    ff_elfo_sombrio_radical: 'assets/icons/raca-ff_elfo_sombrio_radical.png',
    ff_ellyllon: 'assets/icons/raca-ff_ellyllon.png',
    ff_ellyllon_real: 'assets/icons/raca-ff_ellyllon_real.png',
    ff_fauno: 'assets/icons/raca-ff_fauno.png',
    ff_gargula: 'assets/icons/raca-ff_gargula.png',
    ff_ghoul: 'assets/icons/raca-ff_ghoul.png',
    ff_ghoul_degenerado: 'assets/icons/raca-ff_ghoul_degenerado.png',
    ff_gigante_colossal: 'assets/icons/raca-ff_gigante_colossal.png',
    ff_gigante_enorme: 'assets/icons/raca-ff_gigante_enorme.png',
    ff_golfinho: 'assets/icons/raca-ff_golfinho.png',
    ff_grande_aguia: 'assets/icons/raca-ff_grande_aguia.png',
    ff_guerreiro_inseto: 'assets/icons/raca-ff_guerreiro_inseto.png',
    ff_homem_inseto: 'assets/icons/raca-ff_homem_inseto.png',
    ff_homem_peixe: 'assets/icons/raca-ff_homem_peixe.png',
    ff_homem_selvagem: 'assets/icons/raca-ff_homem_selvagem.png',
    ff_leprechaun: 'assets/icons/raca-ff_leprechaun.png',
    ff_meio_ogro: 'assets/icons/raca-ff_meio_ogro.png',
    ff_onocentauro: 'assets/icons/raca-ff_onocentauro.png',
    ff_povo_alado: 'assets/icons/raca-ff_povo_alado.png',
    ff_sasquatch: 'assets/icons/raca-ff_sasquatch.png',
    ff_tritao: 'assets/icons/raca-ff_tritao.png',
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
