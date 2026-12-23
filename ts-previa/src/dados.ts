import type { Personagem } from './tipos.js';

/** Personagem de exemplo: a ficha real do Bran, da pasta do projeto. */
export const bran: Personagem = {
  nome: 'Bran Martelo-Rubro', raca: 'Humano', idade: 29, pontos: 100,
  aparencia: 'Ombros largos, barba ruiva aparada e uma cicatriz na sobrancelha esquerda. Carrega um escudo pintado com um martelo vermelho.',
  atributos: { ST: 13, DX: 13, IQ: 10, HT: 12 },
  pericias: [
    { nome: 'Espadas de Lâmina Larga', tipo: 'F', dif: 'M', base: 'DX', nivel: 4 },
    { nome: 'Escudo', tipo: 'F', dif: 'F', base: 'DX', nivel: 3 },
    { nome: 'Briga', tipo: 'F', dif: 'F', base: 'DX', nivel: 2 },
    { nome: 'Arremesso de Faca', tipo: 'F', dif: 'F', base: 'DX', nivel: 2 },
    { nome: 'Machado/Maça', tipo: 'F', dif: 'M', base: 'DX', nivel: 2 },
    { nome: 'Cavalgar (Cavalo)', tipo: 'F', dif: 'M', base: 'DX', nivel: 1 },
    { nome: 'Furtividade', tipo: 'F', dif: 'M', base: 'DX', nivel: 1 },
    { nome: 'Corrida', tipo: 'F', dif: 'D', base: 'HT', nivel: 3 },
    { nome: 'Boemia', tipo: 'F', dif: 'M', base: 'HT', nivel: 2 },
    { nome: 'Liderança', tipo: 'M', dif: 'M', base: 'IQ', nivel: 3 },
    { nome: 'Primeiros Socorros', tipo: 'M', dif: 'F', base: 'IQ', nivel: 2 },
    { nome: 'Tática', tipo: 'M', dif: 'D', base: 'IQ', nivel: 3 },
    { nome: 'Sobrevivência (Floresta)', tipo: 'M', dif: 'M', base: 'IQ', nivel: 2 },
    { nome: 'Armeiro', tipo: 'M', dif: 'M', base: 'IQ', nivel: 1 },
    { nome: 'Jogo', tipo: 'M', dif: 'M', base: 'IQ', nivel: 1 },
  ],
  vantagens: [
    { nome: 'Reflexos em Combate', custo: 15, nota: '+1 em todas as defesas ativas' },
    { nome: 'Hipoalgia', custo: 10, nota: 'Alto limiar de dor' },
  ],
  desvantagens: [
    { nome: 'Código de Honra', custo: -10, nota: 'Do mercenário: cumpre o contrato' },
    { nome: 'Excesso de Confiança', custo: -10 },
    { nome: 'Fanfarronice', custo: -10, nota: 'Aumenta as próprias façanhas' },
    { nome: 'Senso do Dever', custo: -5, nota: 'Companheiros de aventura' },
    { nome: 'Gula', custo: -5 },
  ],
  peculiaridades: ['Dá nome às suas armas (a espada é "Teimosa")', 'Desconfia de magos, mas aceita a cura deles', 'Sempre senta de costas para a parede', 'Afia a espada toda noite', 'Odeia barcos'],
  armadura: {
    cabeca: { nome: 'Capacete de couro', rd: 2, dp: 2 }, tronco: { nome: 'Loriga de couro', rd: 2, dp: 2 },
    bracos: { nome: 'Laudel', rd: 1, dp: 1 }, maos: { nome: 'Sem luvas', rd: 0, dp: 0 },
    pernas: { nome: 'Laudel', rd: 1, dp: 1 }, pes: { nome: 'Sapatos', rd: 1, dp: 1 },
  },
  escudo: { nome: 'Escudo médio', dp: 3 },
  armas: [
    { nome: 'Teimosa, a montante', pericia: 'Espadas de Lâmina Larga', ataques: [{ rotulo: 'Golpe', base: 'BAL', mod: 1, tipo: 'corte' }, { rotulo: 'Estocada', base: 'GDP', mod: 1, tipo: 'cont' }] },
    { nome: 'Machadinha', pericia: 'Machado/Maça', ataques: [{ rotulo: 'Golpe', base: 'BAL', mod: 0, tipo: 'corte' }] },
    { nome: 'Adaga de arremesso', pericia: 'Arremesso de Faca', ataques: [{ rotulo: 'Arremesso', base: 'GDP', mod: -1, tipo: 'perf' }] },
  ],
  pesoKg: 23.7, reflexos: true,
};
