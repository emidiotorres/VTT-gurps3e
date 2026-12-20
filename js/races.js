"use strict";
/* Raças e seus pacotes */
/* ==========================================================================
   RAÇAS (GURPS Magia, págs. 97–100)
   Componentes verificáveis no Módulo Básico têm custo próprio e podem ser
   removidos/recomprados. O que fica fora do MB entra em "outros traços raciais".
   ========================================================================== */
const CRAFTS = ['Armeiro/NT','Ferreiro/NT','Joalheiro/NT','Carpintaria','Marcenaria','Trabalhos em Couro','Cerâmica','Escultura',
  'Destilaria','Tinturaria','Vidraria','Alvenaria','Bordado','Redeiro','Curtimento','Tecelagem'];
const CRAFTS_NO_METAL = ['Carpintaria','Marcenaria','Trabalhos em Couro','Cerâmica','Escultura','Bordado','Redeiro','Curtimento','Tecelagem'];
const THROW = ['Arco','Besta','Funda','Zarabatana','Arremesso','Arremesso de Faca','Arremesso de Lança','Arremesso de Machado','Arremessador de Lança','Armas Arremessadas','Boleadeiras'];
const DWARF_ENC = [1, 2.5, 5, 10, 15];
DB.races = [
  {k:'humano', n:'Humano', cost:0, comps:[], specials:[], notes:''},
  {k:'anao', n:'Anão', cost:30, pg:97, comps:[
      {kind:'attr', attr:'ST', mod:2}, {kind:'adv', k:'longevidade'},
      {kind:'dis', k:'cobica'}, {kind:'dis', k:'avareza'},
      {kind:'quirk', text:'Não confia em Elfos'}, {kind:'quirk', text:'Prefere lugares fechados'},
      {kind:'quirk', text:'Nunca faz a barba'}, {kind:'quirk', text:'Intolerante com Orcs'}],
    specials:[
      {id:'pf', label:'Fadiga +2', fx:{pf:2}}, {id:'rd', label:'RD +1 natural', fx:{rd:1}},
      {id:'enc', label:'Carga ampliada (5/10/20/30 × ST no livro, convertido para kg)', fx:{enc:DWARF_ENC}},
      {id:'move', label:'Deslocamento −1 (pernas curtas)', fx:{move:-1}},
      {id:'craft', label:'+3 em perícias artesanais', fx:{skill:{names:CRAFTS, v:3}}},
      {id:'axe', label:'Machado/Maça com NH igual a DX', fx:{grant:{n:'Machado/Maça', rel:0}}},
      {id:'proj', label:'−2 em armas de projétil', fx:{skill:{names:THROW, v:-2}}},
      {id:'idade', label:'Testes de idade só a partir dos 100 anos, com metade da frequência', fx:{}}],
    notes:'Reação −2 a Elfos, −3 a Orcs, +1 a Gnomos; odeiam Dragões.'},
  {k:'elfo', n:'Elfo', cost:40, pg:97, comps:[
      {kind:'attr', attr:'IQ', mod:1}, {kind:'attr', attr:'DX', mod:1}, {kind:'attr', attr:'ST', mod:-1},
      {kind:'adv', k:'carisma', lv:1}, {kind:'adv', k:'aparencia', opt:0}, {kind:'adv', k:'reflexos'},
      {kind:'adv', k:'aptidao_magica', lv:1, type:0}, {kind:'adv', k:'talento_musical', lv:2},
      {kind:'dis', k:'senso_dever', opt:2, note:'com toda a natureza'}],
    specials:[
      {id:'social', label:'+1 em Trovador e Trato Social', fx:{skill:{names:['Trovador','Trato Social'], v:1}}},
      {id:'unaging', label:'Não envelhece (Unaging, GURPS Fantasy Folk)', fx:{}},
      {id:'honra', label:'Código de Honra: sempre se portar com elegância e classe', fx:{}}],
    notes:'Reação −2 a Orcs, −1 a Anões, +1 a Gnomos.'},
  {k:'elfo_negro', n:'Elfo Negro', cost:30, pg:98, base:'elfo', comps:[{kind:'dis', k:'intolerancia', opt:1, note:'todos os não-Elfos'}], specials:[],
    notes:'Mesmo pacote do Elfo, com Intolerância geral.'},
  {k:'meio_elfo', n:'Meio-Elfo', cost:30, pg:98, comps:[
      {kind:'attr', attr:'IQ', mod:1}, {kind:'adv', k:'aptidao_magica', lv:1, type:0}, {kind:'adv', k:'longevidade'}], specials:[], notes:''},
  {k:'gnomo', n:'Gnomo', cost:20, pg:98, comps:[{kind:'adv', k:'longevidade'}],
    specials:[
      {id:'pf', label:'Fadiga +1', fx:{pf:1}}, {id:'rd', label:'RD +1 natural', fx:{rd:1}},
      {id:'enc', label:'Carga ampliada como a dos Anões', fx:{enc:DWARF_ENC}}, {id:'move', label:'Deslocamento −1 (pernas curtas)', fx:{move:-1}},
      {id:'craft', label:'+4 em perícias artesanais sem metal ou engenharia', fx:{skill:{names:CRAFTS_NO_METAL, v:4}}}],
    notes:'Reação −3 a Orcs; +1 com Elfos e Anões (mútuo).'},
  {k:'goblin', n:'Goblin', cost:5, pg:98, comps:[
      {kind:'attr', attr:'ST', mod:-2}, {kind:'attr', attr:'DX', mod:1}, {kind:'attr', attr:'IQ', mod:1},
      {kind:'adv', k:'visao_noturna'}, {kind:'dis', k:'impulsividade'}],
    specials:[{id:'peso', label:'Pesam 5 kg a menos que o padrão da ST', fx:{}}], notes:'+1 de reação a quem conhece magia.'},
  {k:'hobgoblin', n:'Hobgoblin', cost:-25, pg:99, comps:[
      {kind:'attr', attr:'IQ', mod:-2}, {kind:'attr', attr:'DX', mod:1}, {kind:'attr', attr:'ST', mod:1},
      {kind:'adv', k:'visao_noturna'}, {kind:'dis', k:'teimosia'}, {kind:'dis', k:'pobreza', opt:2}],
    specials:[], notes:'Reação −2 com outras raças (mútuo), exceto Goblins.'},
  {k:'halfling', n:'Halfling', cost:10, pg:98, comps:[
      {kind:'attr', attr:'DX', mod:1}, {kind:'attr', attr:'HT', mod:1}, {kind:'attr', attr:'ST', mod:-3},
      {kind:'dis', k:'gula'}, {kind:'dis', k:'vicio', cost:-5, note:'tabaco (opcional)', optional:true},
      {kind:'quirk', text:'Aversão a viagens por água'}],
    specials:[
      {id:'furt', label:'Furtividade com NH igual a DX+1', fx:{grant:{n:'Furtividade', rel:1}}},
      {id:'aud', label:'+1 em Audição (+2 se imóvel)', fx:{audicao:1}},
      {id:'throw', label:'+1 em Arco, Funda e perícias de arremesso', fx:{skill:{names:THROW.filter(x => x !== 'Besta' && x !== 'Zarabatana'), v:1}}},
      {id:'move', label:'Deslocamento −1 (pernas curtas)', fx:{move:-1}},
      {id:'honra', label:'Código de Honra: hospitalidade', fx:{}}],
    notes:'Raças humanoides reagem com +1.'},
  {k:'kobold', n:'Kobold', cost:-30, pg:99, comps:[
      {kind:'attr', attr:'IQ', mod:-2}, {kind:'attr', attr:'ST', mod:-2}, {kind:'attr', attr:'DX', mod:1},
      {kind:'dis', k:'vontade_fraca', lv:1}, {kind:'quirk', text:'Adora travessuras'}, {kind:'quirk', text:'Ofende-se com facilidade'}],
    specials:[{id:'lim', label:'Não compra IQ nem ST acima de 10', fx:{limit:{IQ:10, ST:10}}},
      {id:'pts', label:'PCs Kobolds não devem ter mais de 25 pontos na criação', fx:{}}], notes:''},
  {k:'minotauro', n:'Minotauro', cost:75, pg:99, comps:[
      {kind:'attr', attr:'ST', mod:3}, {kind:'attr', attr:'DX', mod:1}, {kind:'attr', attr:'HT', mod:3}, {kind:'attr', attr:'IQ', mod:-2},
      {kind:'adv', k:'abascanto', lv:2}, {kind:'adv', k:'visao_periferica'}, {kind:'adv', k:'senso_direcao'},
      {kind:'dis', k:'aparencia_neg', opt:2}, {kind:'dis', k:'furia'}, {kind:'dis', k:'sanguinolencia'}, {kind:'dis', k:'intolerancia', opt:1}],
    specials:[
      {id:'rd', label:'RD +3 natural (+2 extra na cabeça)', fx:{rd:3, rdHead:2}}, {id:'briga', label:'Briga com NH igual a DX', fx:{grant:{n:'Briga', rel:0}}},
      {id:'chifres', label:'Chifres: dano por perfuração conforme a ST', fx:{}},
      {id:'habito', label:'Hábito Detestável racial: comer seres pensantes', fx:{}}],
    notes:'Outras raças reagem com −3.'},
  {k:'orc', n:'Orc', cost:-10, pg:98, comps:[
      {kind:'attr', attr:'IQ', mod:-2}, {kind:'attr', attr:'HT', mod:1}, {kind:'adv', k:'ouvido', lv:1}, {kind:'dis', k:'intolerancia', opt:1}],
    specials:[{id:'pv', label:'+2 Pontos de Vida', fx:{pv:2}}, {id:'rep', label:'Reputação −3 entre as raças civilizadas', fx:{}}], notes:''},
  {k:'meio_orc', n:'Meio-Orc', cost:0, pg:99, comps:[
      {kind:'attr', attr:'HT', mod:1}, {kind:'attr', attr:'IQ', mod:-1}, {kind:'adv', k:'ouvido', lv:1}],
    specials:[{id:'pv', label:'+1 Ponto de Vida', fx:{pv:1}}, {id:'reac', label:'Reação −2 na maioria dos lugares', fx:{}}], notes:''},
  {k:'reptante', n:'Reptante', cost:75, pg:99, comps:[
      {kind:'attr', attr:'ST', mod:4}, {kind:'attr', attr:'HT', mod:2}, {kind:'attr', attr:'IQ', mod:-1},
      {kind:'adv', k:'visao_periferica'}, {kind:'dis', k:'intolerancia', opt:1}, {kind:'dis', k:'timidez', opt:0}],
    specials:[
      {id:'rd', label:'RD 1 natural (escamas)', fx:{rd:1}}, {id:'garras', label:'+2 em combate de perto; mordida com dano por corte', fx:{}},
      {id:'rep', label:'Reputação −3 (tribos que comem humanos)', fx:{}},
      {id:'ling', label:'Línguas não-reptantes nunca acima da IQ; sem Facilidade para Línguas', fx:{langCap:true}}],
    notes:''},
  /* ----- GURPS Fantasy, págs. 119–123 ----- */
  {k:'centauro', n:'Centauro', cost:65, pg:119, src:'Fantasy', plugin:'fantasy', comps:[
      {kind:'attr', attr:'ST', mod:3}, {kind:'attr', attr:'HT', mod:2}, {kind:'attr', attr:'IQ', mod:-1},
      {kind:'adv', k:'prontidao', lv:1}, {kind:'dis', k:'excesso_confianca'}, {kind:'dis', k:'teimosia'}],
    specials:[
      {id:'rd', label:'RD +1 natural', fx:{rd:1}},
      {id:'st', label:'ST do corpo equino maior que a do tronco humano; a Fadiga usa a ST humana', fx:{}},
      {id:'corrida', label:'Velocidade máxima de corrida dobrada em terreno plano', fx:{}},
      {id:'fobia', label:'Fobia: claustrofobia suave', fx:{}},
      {id:'adest', label:'Adestramento de Animais com NH igual a IQ', fx:{grant:{n:'Adestramento de Animais', rel:0}}},
      {id:'sobrev', label:'Sobrevivência (Planícies) com NH igual a IQ', fx:{grant:{n:'Sobrevivência', rel:0, spec:'Planícies'}}},
      {id:'corr', label:'Corrida com NH igual a HT', fx:{grant:{n:'Corrida', rel:0}}},
      {id:'corpo', label:'Corpo grande e desajeitado em povoações de outras raças', fx:{}}],
    notes:'Reação +1 com Elfos; −2 contra quem invade seus domínios; não se sentem à vontade em edificações.'},
  {k:'gigante', n:'Gigante', cost:175, pg:120, src:'Fantasy', plugin:'fantasy', comps:[
      {kind:'attr', attr:'ST', mod:16}, {kind:'attr', attr:'DX', mod:-1}, {kind:'attr', attr:'HT', mod:4},
      {kind:'adv', k:'hipoalgia'}, {kind:'adv', k:'olfato', lv:3},
      {kind:'dis', k:'mau_humor'}, {kind:'dis', k:'timidez', opt:2}, {kind:'dis', k:'teimosia'}],
    specials:[
      {id:'pv', label:'+3 Pontos de Vida', fx:{pv:3}}, {id:'dp', label:'DP 1 natural', fx:{dp:1}}, {id:'rd', label:'RD 2 natural', fx:{rd:2}},
      {id:'alc', label:'Alcance de 2 hexes', fx:{}}, {id:'corrida', label:'Velocidade máxima dobrada em terreno plano', fx:{}},
      {id:'rep', label:'Reputação −2 entre as raças menores', fx:{}}],
    notes:'Reação −3 com Ogros; a maioria das raças reage com −2 à aproximação de um Gigante.'},
  {k:'ogro', n:'Ogro', cost:90, pg:122, src:'Fantasy', plugin:'fantasy', comps:[
      {kind:'attr', attr:'ST', mod:10}, {kind:'attr', attr:'HT', mod:4}, {kind:'attr', attr:'DX', mod:2}, {kind:'attr', attr:'IQ', mod:-3},
      {kind:'adv', k:'hipoalgia'}, {kind:'adv', k:'visao_noturna'}, {kind:'adv', k:'abascanto', lv:1}, {kind:'adv', k:'olfato', lv:1},
      {kind:'dis', k:'aparencia_neg', opt:1}],
    specials:[
      {id:'dp', label:'DP 1 natural (couro grosso)', fx:{dp:1}}, {id:'rd', label:'RD 3 natural', fx:{rd:3}},
      {id:'briga', label:'Briga com NH igual a DX', fx:{grant:{n:'Briga', rel:0}}},
      {id:'rep', label:'Reputação −3 entre as outras raças', fx:{}}, {id:'tam', label:'Tamanho abrutalhado é um estorvo', fx:{}}],
    notes:'Ofendem os Gigantes se comparados a eles.'},
  {k:'vampiro', n:'Vampiro', cost:100, pg:123, src:'Fantasy', plugin:'fantasy', comps:[
      {kind:'attr', attr:'HT', mod:5}, {kind:'adv', k:'visao_noturna'}, {kind:'adv', k:'imunidade'}, {kind:'dis', k:'paranoia'}],
    specials:[
      {id:'st', label:'ST duplicada', fx:{stMult:2}}, {id:'rd', label:'RD 2 natural', fx:{rd:2}},
      {id:'imune', label:'Armas de metal não ferem; madeira e vegetais causam dano total; imune a venenos; não envelhece', fx:{}},
      {id:'mag', label:'Conhece mágicas vampíricas que usa sem custo de energia', fx:{}},
      {id:'mana', label:'Sem mana perde 1 HT por turno', fx:{}},
      {id:'sol', label:'Luz do sol: −1 PV por minuto e DX −4 sob luz indireta', fx:{}},
      {id:'vuln', label:'Não cruza água corrente sozinho; só entra em casas se convidado; precisa de caixão com terra natal', fx:{}},
      {id:'agua', label:'Água benta: 2D de dano', fx:{}}, {id:'reac', label:'Reação −6 de quem o reconhece', fx:{}}],
    notes:'Mortos-vivos: quem é mordido pode se tornar vampiro.'}
];
/* Elfo Negro herda o pacote do Elfo */
(function(){ const e = DB.races.find(r => r.k === 'elfo'), n = DB.races.find(r => r.k === 'elfo_negro');
  n.comps = e.comps.map(c => Object.assign({}, c)).concat(n.comps); n.specials = e.specials.map(s => Object.assign({}, s)); })();
DB.races.forEach(r => {
  r.comps.forEach((c, i) => { c.id = c.kind + ':' + (c.attr || c.k || i) + (c.kind === 'quirk' ? ':' + i : ''); });
  r.specials.forEach(s => { s.id = 's:' + s.id; });
});

const RaceEngine = {
  def(state){ return (state.plugins.racas && DB.races.find(r => r.k === (state.race || {}).k)) || DB.races[0]; },
  allowed(state){ const a = state.campaign.races; return DB.races.filter(r => r.k === 'humano' || r.k === state.race.k || ((!r.plugin || PluginsManager.isActive(state, r.plugin)) && (!Array.isArray(a) || a.includes(r.k)))); },
  compValue(c){
    if (c.kind === 'attr') return CoreEngine.attrCost(10 + c.mod);
    if (c.kind === 'quirk') return -1;
    const def = findTrait(c.k, c.kind);
    return CoreEngine.traitCost(def, {opt:c.opt || 0, lv:c.lv || 1, cost:c.cost, type:c.type || 0}, 0);
  },
  isOn(state, c){ const off = (state.race && state.race.off) || []; return c.optional ? off.includes('+' + c.id) : !off.includes(c.id); },
  effective(state){
    CoreEngine.camp = state.campaign;
    const R = this.def(state);
    const res = { def:R, attrMods:{ST:0,DX:0,IQ:0,HT:0}, adv:[], dis:[], quirks:[], fx:{pf:0,pv:0,rd:0,rdHead:0,move:0,audicao:0,dp:0,stMult:1,enc:null,skills:[],grants:[],limit:{},langCap:false},
                  comps:[], specials:[], total:0, lump:0 };
    let baseSum = 0;
    for (const c of R.comps) {
      const v = this.compValue(c), on = this.isOn(state, c);
      if (!c.optional) baseSum += v;
      res.comps.push({c, v, on});
      if (!on) continue;
      res.total += v;
      if (c.kind === 'attr') res.attrMods[c.attr] += c.mod;
      else if (c.kind === 'quirk') res.quirks.push({id:c.id, text:c.text});
      else (c.kind === 'adv' ? res.adv : res.dis).push({id:'race-' + c.id, k:c.k, opt:c.opt || 0, lv:c.lv || 1, type:c.type || 0, cost:c.cost, note:c.note || '', racial:true});
    }
    res.lump = R.cost - baseSum;
    res.total += res.lump + (+((state.race || {}).gm) || 0);
    for (const s of R.specials) {
      const on = !((state.race && state.race.off) || []).includes(s.id);
      res.specials.push({s, on});
      if (!on) continue;
      const f = s.fx;
      ['pf','pv','rd','rdHead','move','audicao','dp'].forEach(k => { if (f[k]) res.fx[k] += f[k]; });
      if (f.stMult) res.fx.stMult = f.stMult;
      if (f.enc) { const o = state.campaign.dwarfEnc || 'kg'; if (o === 'kg') res.fx.enc = f.enc; else if (o === 'literal') res.fx.enc = [1, 5, 10, 20, 30]; }
      if (f.skill) res.fx.skills.push(f.skill);
      if (f.grant) res.fx.grants.push(f.grant);
      if (f.limit && state.campaign.koboldLimits !== false) Object.assign(res.fx.limit, f.limit);
      if (f.langCap) res.fx.langCap = true;
    }
    return res;
  },
  skillBonus(R, name){ return R.fx.skills.reduce((t, s) => t + (s.names.includes(name) ? s.v : 0), 0); },
  /* Garante as perícias concedidas pela raça na lista do personagem */
  sync(state){
    const R = this.effective(state);
    const grants = R.fx.grants;
    const match = (s, g) => s.n === g.n && (!g.spec || s.spec === g.spec);
    state.skills = state.skills.filter(s => !(s.racialGrant && !grants.some(g => match(s, g)) && s.i <= s.grantI));
    state.skills.forEach(s => { if (s.racialGrant && !grants.some(g => match(s, g))) { delete s.racialGrant; delete s.grantI; } });
    for (const g of grants) {
      const d = findSkill(g.n); if (!d) continue;
      const gi = g.rel + SkillsEngine.OFFSET[d.d];
      let s = state.skills.find(x => match(x, g));
      if (!s) { s = {id:uid(), n:d.n, t:d.t, d:d.d, base:d.base, i:gi, spec: g.spec || (d.spec ? '' : undefined)}; state.skills.unshift(s); }
      s.racialGrant = true; s.grantI = gi; if (s.i < gi) s.i = gi;
    }
  }
};
