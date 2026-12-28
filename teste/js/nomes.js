"use strict";
/* Gerador de nomes: dez por vez, por povo, lugar, taverna, navio ou grupo. As listas são nossas.
   Gente de Yrth sai de listas de nomes; as raças de fantasia são montadas com pedaços. O Mestre pode colar listas próprias.
   Listas e favoritos do Mestre ficam na campanha (masterProfile().nomes); os do jogador, neste navegador. */
const Nomes = (function () {
    const L = (t) => t.split(' '), um = (a) => a[Math.floor(Math.random() * a.length)], cap = (s) => s ? s[0].toUpperCase() + s.slice(1) : s;
    const chance = (p) => Math.random() < p;
    const ADJ = L('Dourado Rubro Velho Bravo Manso Errante Cansado Coxo Risonho Negro Prateado Azul Perdido Sonolento Faminto Valente Torto Alegre'), BICHO = L('Javali Corvo Cervo Urso Galo Leão Dragão Lobo Ganso Bode Falcão Texugo Cavalo Sapo Grifo Unicórnio Touro Gato');
    const COISA = ['a Lua', 'o Machado', 'a Caneca', 'o Sino', 'a Ponte', 'o Moinho', 'a Coroa', 'o Barril', 'a Lanterna', 'o Escudo', 'a Espada', 'o Poço', 'a Roda', 'a Forja', 'o Carvalho', 'a Âncora'];
    const CERTO = (c) => c.replace(/^o /, 'do ').replace(/^a /, 'da ');
    const ESTILOS = {
        cristao: { n: 'Reino cristão', g: 'Povos de Yrth', f: 'Adela Alina Aldith Agnes Beatriz Brunilda Cecília Clara Constança Edite Elena Emelina Genoveva Gisela Hilda Isolda Joana Leonor Mafalda Margarida Matilde Rosamunda Sibila Teodora Úrsula', m: 'Alberto Aldo Anselmo Balduíno Bernardo Conrado Dário Edmundo Eduardo Everardo Fulco Geraldo Gilberto Godofredo Guilherme Haroldo Henrique Hugo Lamberto Leofrico Odo Reinaldo Roberto Rodrigo Tancredo Valter', s: 'Alvarenga Barroso Brandão Corvo Ferreiro Fontes Forte Lanceiro Moleiro Monteiro Pedralva Ribeira Salgueiro Tecelão Torres Valverde|de Alta Torre|de Pedra Branca|do Vau|da Colina|de Monte Frio|do Bosque' },
        norlandes: { n: 'Norlandês', g: 'Povos de Yrth', f: 'Asta Astrid Bera Dalla Eir Freydis Gerda Gudrun Gunnhild Helga Hild Inga Ingrid Ragna Runa Sif Sigrid Solveig Svana Thora Tova Yrsa', m: 'Arne Bjorn Egil Eirik Finn Frode Geir Gunnar Hakon Halvar Harald Ivar Ketil Knut Leif Magnus Olaf Orm Ragnar Rolf Sigurd Snorri Sten Thorgrim Torsten Ulf', s: 'Barba-de-Ferro Braço-Forte Corta-Vento Dente-de-Lobo Mão-Pesada Pé-Ligeiro Quebra-Gelo Voz-de-Trovão|o Calado|o Ruivo|Filho-do-Mar|Olho-Claro' },
        arabe: { n: 'Nação islâmica', g: 'Povos de Yrth', f: 'Aisha Amina Dalila Farida Fátima Habiba Iman Jamila Karima Laila Layan Maryam Nadira Nur Rania Salma Samira Soraya Yasmin Zahra Zaynab', m: 'Abdul Adil Ali Amir Bashir Faisal Farid Hakim Hamid Harun Hassan Ibrahim Idris Jamal Karim Khalid Mahmud Nasir Omar Rashid Salim Samir Tariq Yusuf Zayd', s: 'al-Attar al-Bahri al-Haddad al-Hakim al-Jabal al-Najjar al-Rashid al-Sayf|ibn Harun|ibn Khalid|ibn Yusuf|bin Tariq' },
        judeu: { n: 'Comunidade judaica', g: 'Povos de Yrth', f: 'Abigail Ada Dina Débora Ester Hana Judite Lia Miriam Naomi Noa Raquel Rebeca Rute Sara Tamar Yael', m: 'Aarão Abner Asher Baruch Davi Efraim Eliezer Ezra Gideão Isaac Jacó Joel Levi Mordecai Natan Rubem Samuel Simão Uri Zacarias', s: 'Abravanel Benveniste Cardoso Cohen Franco Halevi Navarro Pinto Soriano Toledano|ben Davi|ben Ezra' },
        megalano: { n: 'Megalano', g: 'Povos de Yrth', f: 'Aurélia Camila Cássia Claudia Cornélia Drusila Fábia Flávia Hortênsia Júlia Lívia Lucília Marcela Octávia Pompeia Sabina Severina Valéria Virgínia', m: 'Aurélio Caio Cássio Cláudio Décimo Fábio Flávio Júlio Lúcio Marcelo Marco Máximo Otávio Quinto Régulo Sêneca Sérgio Tibério Tito Valério', s: 'Albino Augusto Bruto Corvino Crasso Galba Longino Magno Naso Pulcro Rufo Severo Varro Vespasiano' },
        sahudes: { n: 'Sahudês', g: 'Povos de Yrth', f: 'Aiko Bao Chiyo Hana Hyun Jin-Ah Kaede Lan Lihua Mei Midori Min-Ji Sakura Shu Soo-Yun Umeko Xiang Yuki Yumi', m: 'Akira Chen Daisuke Dong Goro Haruki Hiroshi Jian Jiro Ji-Ho Kenta Liang Min-Jun Ryo Sung Takeshi Tao Wei Yong Zhi', s: 'Aoki Bai Fujita Han Ishida Kang Kuroda Li Mori Park Shen Song Tanaka Wu Yamada Zhao' },
        anao: { n: 'Anão', g: 'Raças', ini: 'Bal Bor Dor Dur Far Gim Grun Kar Kil Mag Mor Nor Orin Rag Thar Thor Tor Ul Var', meio: 'a i o u', fm: 'bek dak din dur grim lin mund rak rin rik', ff: 'da dis dra ga hild lin na ra ris runa', s: 'Barba-de-Cobre Bate-Bigorna Cava-Fundo Escudo-Rachado Forja-Viva Martelo-Negro Pedra-Alta Punho-de-Pedra Racha-Rocha Veio-de-Prata' },
        elfo: { n: 'Elfo', g: 'Raças', ini: 'Ae Ala Ari Cae Ela Eri Fae Fin Gala Ila Lae Lia Mae Nae Sae Syl Tha Vae Yri', meio: 'la lin na ra ri ry sa the vi', fm: 'dir las lion nor ren rion ros thir vel', ff: 'el iel lia neth nia riel sa thiel wen', s: 'Brisa-da-Manhã Canto-de-Folha Estrela-Baixa Flor-de-Gelo Luz-do-Bosque Orvalho-Claro Passo-Leve Rio-Manso Vento-Antigo' },
        gnomo: { n: 'Gnomo', g: 'Raças', ini: 'Bim Dab Fiz Gim Jeb Nim Nod Pim Quil Tik Tin Wiz Zan', meio: 'be ble i ke o ple', fm: 'bin bo dock kin nick ro ton zig', ff: 'bella dee la na nia ra tina zie', s: 'Chave-Miúda Engenhoca Faísca Mola-Solta Parafuso Porca-e-Prego Relógio Tranca-Fina Vidro-Fosco' },
        goblin: { n: 'Goblin e Hobgoblin', g: 'Raças', ini: 'Bri Dra Gli Gna Gri Ikk Kri Nix Rik Ski Sna Vri Zi Zra', meio: 'ba ga i ka na', fm: 'bit gak k nak rik t x zak', ff: 'ga ka kra na nix ta xa zza', s: 'Dedo-Leve Dente-Torto Língua-Solta Nariz-Comprido Orelha-Furada Pé-Sujo Rói-Osso Três-Moedas' },
        halfling: { n: 'Halfling', g: 'Raças', f: 'Amora Begônia Camélia Dália Flora Hortênsia Íris Lila Margô Mimosa Pétala Rosa Salsa Tília Violeta', m: 'Adalgo Bento Bilo Dodo Fredo Hamo Jocundo Lobo Merico Nico Odo Pipo Rufo Samuel Tobias Vito', s: 'Boa-Mesa Bolseiro-Novo Cachimbo-Longo Colina-Verde Forno-Quente Pão-de-Mel Pé-Ligeiro Queijo-Fresco Toca-Funda' },
        orc: { n: 'Orc, Ogro e Gigante', g: 'Raças', ini: 'Bol Dru Gar Gor Gru Hru Kra Lug Mog Rok Shag Thok Ug Urg Vor', meio: 'a ga o u', fm: 'bag dush g gash k mok rok thar z', ff: 'ga gha ka mra ra sha ta za', s: 'Arranca-Cabeça Bebe-Sangue Mil-Cicatrizes Punho-de-Osso Quebra-Escudo Racha-Crânio Sem-Orelha Uivo-Negro' },
        reptante: { n: 'Reptante e Kobold', g: 'Raças', ini: 'Hss Iss Kess Khar Rass Sar Sess Sli Ssa Szi Tek Vess Xass', meio: 'a e i sa', fm: 'rak sk ss tek th tlan x', ff: 'ra sha ssa thi xa zha', s: '' },
        centauro: { n: 'Centauro e Fauno', g: 'Raças', ini: 'Ag Cal Chi Dri Eur Hip Ly Ne Or Pho Rhe Sil Xan', meio: 'a e i lo o the', fm: 'dros kles kos lon ntes phos ron tor', ff: 'dora kia lia ne nthe phe ra xia', s: '' },
        vampiro: { n: 'Nobreza sombria', g: 'Raças', f: 'Anastásia Carmila Drusa Elisabeta Ileana Lucrécia Mircala Morgana Nadja Ofélia Selene Valéria Zenóbia', m: 'Adrian Casimiro Constantin Dragomir Emil Lazar Lucian Mircea Radu Sebastian Stefan Viktor Vlad', s: 'Bathor Corvinus Draven Karstein Moroi Nocturne Ravena Strigoi Valdemar|von Schwarz|de Pedra Fria' },
        vila: { n: 'Vila ou cidade', g: 'Lugares', feito: () => chance(.5) ? um(L('Alto Baixo Belo Campo Forte Monte Porto Vale Vau')) + ' ' + um(L('Alegre Branco Bravo Claro Escuro Frio Novo Seco Verde Velho')) : um(L('Ald Bran Car Dun Kar Mar Nor Pen Rav Sal Tor Val')) + um(L('burgo dália dora ford ham heim mar mora stein ton var vik')) },
        castelo: { n: 'Castelo ou ruína', g: 'Lugares', feito: () => um(['Castelo', 'Torre', 'Fortaleza', 'Bastião', 'Ruínas', 'Cripta', 'Mosteiro']) + ' ' + um(['do Corvo', 'da Lua Partida', 'de Pedranegra', 'dos Três Reis', 'do Último Sino', 'de Ventofrio', 'da Rosa Seca', 'do Juramento', 'dos Afogados', 'de Santa Hilda', 'do Rei Mudo', 'da Coroa Caída']) },
        ermo: { n: 'Floresta, rio ou serra', g: 'Lugares', feito: () => { const [a, f] = um([['Floresta', 1], ['Bosque', 0], ['Pântano', 0], ['Serra', 1], ['Rio', 0], ['Lago', 0], ['Passo', 0], ['Charneca', 1], ['Desfiladeiro', 0]]); return a + ' ' + (chance(.5) ? um(f ? L('Cinzenta Funda Sussurrante Morta Dourada Antiga Escura') : L('Cinzento Fundo Sussurrante Morto Dourado Antigo Escuro')) : um(['dos Lamentos', 'das Mil Velas', 'do Enforcado', 'da Velha', 'dos Lobos', 'do Norte', 'das Garças', 'do Gigante'])); } },
        taverna: { n: 'Taverna ou loja', g: 'Lugares', feito: () => { const r = Math.random(); return r < .55 ? `O ${um(BICHO)} ${um(ADJ)}` : r < .8 ? `${cap(um(COISA))} e ${um(COISA)}` : `${um(['Taverna', 'Estalagem', 'Casa', 'Empório'])} ${CERTO(um(COISA))}`; } },
        navio: { n: 'Navio', g: 'Lugares', feito: () => um(['Andorinha', 'Donzela', 'Estrela', 'Fortuna', 'Gaivota', 'Lança', 'Serpente', 'Viúva', 'Promessa', 'Tormenta']) + ' ' + um(['do Norte', 'dos Mares', 'da Aurora', 'Cinzenta', 'Errante', 'de Prata', 'da Meia-Noite', 'Teimosa', 'do Rei', 'sem Porto']) },
        grupo: { n: 'Guilda, ordem ou bando', g: 'Lugares', feito: () => { const [a, L2] = um([['Ordem', ['da Chama Azul', 'do Cálice', 'dos Nove Votos', 'da Balança']], ['Irmandade', ['do Punhal', 'da Névoa', 'dos Esquecidos', 'do Sal']], ['Guilda', ['dos Cartógrafos', 'das Chaves', 'dos Vidreiros', 'das Sombras']], ['Companhia', ['do Lobo Cinzento', 'das Cem Lanças', 'da Estrada', 'do Falcão']], ['Círculo', ['de Cinzas', 'da Lua Nova', 'dos Sete', 'do Carvalho']]]); return a + ' ' + um(L2); } }
    };
    const partes = (t) => { const [a, ...b] = (t || '').split('|'); return L(a).filter(Boolean).concat(b); };
    const CHAVE = 'gurps3e.nomes';
    let local = null;
    function guarda() {
        const ok = g => g && Array.isArray(g.listas) && Array.isArray(g.fav);
        if (papel === 'jogador') {
            if (!local) {
                try {
                    local = JSON.parse(localStorage.getItem(CHAVE));
                }
                catch (e) { }
                if (!ok(local))
                    local = { listas: [], fav: [] };
            }
            return local;
        }
        const P = masterProfile();
        if (!ok(P.nomes))
            P.nomes = { listas: [], fav: [] };
        return P.nomes;
    }
    const guardar = () => { if (papel === 'jogador') {
        try {
            localStorage.setItem(CHAVE, JSON.stringify(local));
        }
        catch (e) { }
    }
    else
        saveSession(); };
    const itens = (t) => String(t || '').split(/[\n,;]+/).map(x => x.trim()).filter(Boolean);
    function gerarUm(k, gen) {
        const m = /^minha:(.*)$/.exec(k);
        if (m) {
            const l = guarda().listas.find(x => x.id === m[1]);
            return l ? um(itens(l.t)) || '' : '';
        }
        const E = ESTILOS[k] || ESTILOS.cristao;
        if (E.feito)
            return E.feito();
        const fem = gen === 'f' || (gen !== 'm' && chance(.5)), nome = E.ini ? um(L(E.ini)) + (chance(.45) ? um(L(E.meio)) : '') + um(L(fem ? E.ff : E.fm)) : um(L(fem ? E.f : E.m)), S = partes(E.s);
        let s = S.length && chance(E.g === 'Povos de Yrth' ? .85 : .6) ? um(S) : '';
        if (fem)
            s = s.replace(/^o Calado$/, 'a Calada').replace(/^o Ruivo$/, 'a Ruiva').replace(/^Filho-/, 'Filha-').replace(/^(ibn|bin) /, 'bint ').replace(/^ben /, 'bat ');
        return nome.replace(/(.)\1\1+/g, '$1$1') + (s ? ' ' + s : '');
    }
    function gerar(k, gen = '', n = 10) { const s = new Set(); for (let i = 0; i < n * 12 && s.size < n; i++) {
        const x = gerarUm(k, gen);
        if (x)
            s.add(x);
    } return [...s]; }
    /* ---------- Janela ---------- */
    const J = Entregas ? Entregas.janela('nomesDialog', 'Gerador de nomes') : null;
    if (!J)
        return { gerar, abrir() { }, daRaca: () => undefined, povos: [] };
    let estilo = 'cristao', genero = '', saida = [], usar = null, editando = null;
    function pintar() {
        const G = guarda(), gr = {};
        Object.entries(ESTILOS).forEach(([k, e]) => { gr[e.g] = (gr[e.g] || '') + `<option value="${k}" ${k === estilo ? 'selected' : ''}>${esc(e.n)}</option>`; });
        if (G.listas.length)
            gr['Minhas listas'] = G.listas.map(l => `<option value="minha:${esc(l.id)}" ${'minha:' + l.id === estilo ? 'selected' : ''}>${esc(l.n)}</option>`).join('');
        const pessoa = !!ESTILOS[estilo] && !ESTILOS[estilo].feito, linha = n => `<li><span>${esc(n)}</span>${usar ? `<button type="button" class="btn sm" data-no="usar" data-v="${esc(n)}">Usar</button>` : `<button type="button" class="btn ghost sm" data-no="copiar" data-v="${esc(n)}">Copiar</button>`}<button type="button" class="bi-mini no-fav" data-no="fav" data-v="${esc(n)}" aria-pressed="${G.fav.includes(n)}" aria-label="Favorito">${G.fav.includes(n) ? '★' : '☆'}</button></li>`;
        const ed = editando !== null ? G.listas.find(l => l.id === editando) || { id: '', n: '', t: '' } : null;
        J.abrir(`${Entregas.cab('Gerador de nomes', 'data-no="fechar"')}<div class="cl-body mu-form"><div class="ho-dois"><label>Estilo<select data-nof="estilo">${Object.entries(gr).map(([n, o]) => `<optgroup label="${esc(n)}">${o}</optgroup>`).join('')}</select></label>${pessoa ? `<label>Gênero<select data-nof="genero">${[['', 'Qualquer'], ['f', 'Feminino'], ['m', 'Masculino']].map(([v, n]) => `<option value="${v}" ${v === genero ? 'selected' : ''}>${n}</option>`).join('')}</select></label>` : ''}</div>
      <button type="button" class="btn primary" data-no="gerar">🎲 Sortear outros</button><ul class="mu-lista">${saida.map(linha).join('') || '<li>Esta lista está vazia.</li>'}</ul>
      ${G.fav.length ? `<details ${saida.length ? '' : 'open'}><summary>Favoritos (${G.fav.length})</summary><ul class="mu-lista">${G.fav.map(linha).join('')}</ul></details>` : ''}
      <details ${ed ? 'open' : ''}><summary>Minhas listas (${G.listas.length})</summary>${G.listas.map(l => `<div class="mu-linha"><span>${esc(l.n)} <small>${itens(l.t).length} nomes</small></span><button type="button" class="btn ghost sm" data-no="editar" data-id="${esc(l.id)}">✎ Editar</button><button type="button" class="btn ghost sm" data-no="apagar" data-id="${esc(l.id)}">Apagar</button></div>`).join('')}
        ${ed ? `<label>Nome da lista<input data-nof="n" value="${esc(ed.n)}" maxlength="40" placeholder="Ex.: Nobres de Karthak"></label><label>Nomes, um por linha ou separados por vírgula<textarea data-nof="t" rows="5" maxlength="20000">${esc(ed.t)}</textarea></label><div class="cl-row"><button type="button" class="btn primary sm" data-no="salvar">Guardar a lista</button><button type="button" class="btn ghost sm" data-no="editar" data-id="">Cancelar</button></div>` : '<button type="button" class="btn sm" data-no="nova">＋ Nova lista</button>'}</details></div>`);
    }
    function abrir(f = null, e) { usar = f; editando = null; if (e)
        estilo = e; if (!ESTILOS[estilo] && !guarda().listas.some(l => 'minha:' + l.id === estilo))
        estilo = 'cristao'; saida = gerar(estilo, genero); pintar(); }
    const DA_RACA = [[/meio-elfo/, 'cristao'], [/elf|ellyllon|alado/, 'elfo'], [/an[ãa]o/, 'anao'], [/gnomo|leprechaun/, 'gnomo'], [/goblin/, 'goblin'], [/halfling/, 'halfling'], [/orc|ogro|gigante|minotauro|troll/, 'orc'], [/repti|kobold|r[ée]ptil/, 'reptante'], [/centauro|fauno/, 'centauro'], [/vampiro/, 'vampiro']];
    const daRaca = (r) => { const x = DA_RACA.find(([e]) => e.test(String(r || '').toLowerCase())); return x ? x[1] : undefined; };
    const porNoCampo = (el, v) => { el.value = v; el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true })); };
    /* o dadinho ao lado do nome, na ficha (vale para o NPC, que é feito nela) */
    const campo = $('nome');
    if (campo && campo.parentElement) {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'btn ghost sm no-dado';
        b.dataset.no = 'ficha';
        b.innerHTML = '🎲 Sugerir nome';
        campo.parentElement.appendChild(b);
    }
    document.addEventListener('click', ev => {
        const b = ev.target.closest('[data-no]');
        if (!b)
            return;
        const a = b.dataset.no, v = b.dataset.v, G = guarda();
        if (a === 'fechar')
            J.fechar();
        else if (a === 'ficha') {
            let r = '';
            try {
                r = raceName(sheetView(characterState));
            }
            catch (e) { }
            abrir(n => porNoCampo($('nome'), n), daRaca(r));
        }
        else if (a === 'bib') {
            const t = (document.querySelector('[data-bif="tipo"]') || {}).value, el = document.querySelector('[data-bif="nome"]'), r = (document.querySelector('[data-bic="raca"]') || {}).value;
            abrir(n => { if (el && el.isConnected)
                porNoCampo(el, n); }, t === 'lugar' ? 'vila' : t === 'faccao' ? 'grupo' : daRaca(r));
        }
        else if (a === 'solto')
            abrir();
        else if (a === 'gerar') {
            saida = gerar(estilo, genero);
            pintar();
        }
        else if (a === 'usar') {
            const f = usar;
            J.fechar();
            if (f)
                f(v);
        }
        else if (a === 'copiar') {
            if (navigator.clipboard)
                navigator.clipboard.writeText(v).then(() => toast('Copiado.'), () => toast('O navegador não deixou copiar.'));
        }
        else if (a === 'fav') {
            const i = G.fav.indexOf(v);
            if (i < 0)
                G.fav.unshift(v);
            else
                G.fav.splice(i, 1);
            guardar();
            pintar();
        }
        else if (a === 'nova') {
            editando = 'nova';
            pintar();
        }
        else if (a === 'editar') {
            editando = b.dataset.id || null;
            pintar();
        }
        else if (a === 'apagar') {
            if (!armed(b, 'Confirmar'))
                return;
            G.listas = G.listas.filter(l => l.id !== b.dataset.id);
            if (estilo === 'minha:' + b.dataset.id) {
                estilo = 'cristao';
                saida = gerar(estilo, genero);
            }
            guardar();
            pintar();
        }
        else if (a === 'salvar') {
            const q = k => J.d.querySelector(`[data-nof="${k}"]`).value.trim(), n = q('n') || 'Minha lista', t = q('t');
            if (!itens(t).length) {
                toast('Escreva pelo menos um nome.');
                return;
            }
            let l = G.listas.find(x => x.id === editando);
            if (!l) {
                l = { id: uid(), n, t };
                G.listas.push(l);
            }
            l.n = n;
            l.t = t;
            editando = null;
            estilo = 'minha:' + l.id;
            saida = gerar(estilo);
            guardar();
            pintar();
        }
    });
    J.d.addEventListener('change', ev => { const k = ev.target.dataset.nof; if (k === 'estilo')
        estilo = ev.target.value;
    else if (k === 'genero')
        genero = ev.target.value;
    else
        return; saida = gerar(estilo, genero); pintar(); });
    const povos = Object.entries(ESTILOS).filter(([, e]) => !e.feito).map(([k, e]) => ({ k, n: e.n, g: e.g }));
    return { gerar, abrir, daRaca, povos };
})();
