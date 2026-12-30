"use strict";
/* ==========================================================================
   VTT GURPS 3e: ponto de partida do aplicativo.
   1) Carrega os dados da pasta data/ para dentro do objeto DB.
   2) Depois carrega os outros arquivos da pasta js/, um por vez, NESTA ORDEM:
      cada arquivo usa coisas criadas pelos arquivos anteriores.
   Aberto direto do computador (file://), o navegador não deixa ler os .json;
   nesse caso usamos data/dados-offline.js, se ele existir (vem no pacote de teste).
   ========================================================================== */
const VERSAO = '2.1';
/* Partes guardadas para versões futuras: o arquivo delas em js/ não é carregado e a guia some da Campanha.
   Os dados que já existem continuam na campanha, na exportação e na importação. Para voltar com uma, tire o nome desta lista. */
const INATIVAS = ['calendario', 'mural'];
const DB = {};
(function () {
    /* arquivo de dados → nome no DB. Os arquivos com vários grupos (null) entram com os nomes de dentro. */
    const DADOS = { advantages: 'advantages', disadvantages: 'disadvantages', skills: 'skillsRaw', spells: 'spellsRaw',
        equipment: null, powers: null, cyberware: null, fantasy: null };
    const SCRIPTS = ['database', 'attributes', 'skills', 'equipment', 'magic', 'races', 'campaign', 'character', 'session',
        'theme', 'dados3d', 'dice', 'combat', 'inventory', 'effects', 'icons', 'desenhos', 'home', 'papel', 'controle', 'cloud', 'convite', 'usuarios', 'mesa-viva', 'entrada', 'efeitos-mapa', 'recompensas', 'limpar-campo', 'treino', 'magia-mapa', 'campanha-completa', 'handout-papel', 'handouts', 'som-sintese', 'sons', 'arvore', 'teia', 'biblioteca', 'entregas', 'tela-livre', 'nomes', 'lixeira', 'mapa-mundo', 'calendario', 'mural', 'linguas', 'livro', 'barra-lateral', 'mesa-centro', 'fichas', 'bicho', 'magos', 'gerador', 'painel', 'visual', 'toque'];
    const raiz = document.documentElement;
    raiz.style.visibility = 'hidden'; // esconde a página até tudo carregar (evita piscar sem tema)
    const mostrar = () => { raiz.style.visibility = ''; };
    const seguranca = setTimeout(mostrar, 10000);
    function erro(msg) {
        mostrar();
        const go = () => {
            const d = document.createElement('div');
            d.setAttribute('role', 'alert');
            d.style.cssText = 'position:fixed;left:12px;right:12px;top:12px;z-index:99999;padding:14px 16px;border-radius:8px;background:#5a1d16;color:#fff;font:15px/1.45 system-ui,sans-serif;box-shadow:0 6px 24px rgba(0,0,0,.4)';
            d.textContent = msg;
            document.body.appendChild(d);
        };
        if (document.body)
            go();
        else
            document.addEventListener('DOMContentLoaded', go);
    }
    function usar(todos) {
        Object.keys(DADOS).forEach(n => {
            const v = todos[n];
            if (v === undefined)
                throw new Error('faltou data/' + n + '.json');
            if (DADOS[n])
                DB[DADOS[n]] = v;
            else
                Object.assign(DB, v);
        });
    }
    function carregarScripts() {
        const selo = document.querySelector('.selo-teste');
        if (selo)
            selo.textContent += ' · ' + VERSAO; // só existe na pasta teste/
        SCRIPTS.filter(n => !INATIVAS.includes(n)).forEach((n, i, L) => {
            const s = document.createElement('script');
            s.src = 'js/' + n + '.js?v=' + VERSAO;
            s.async = false; // async = false: roda na ordem da lista
            s.onerror = () => erro('Não consegui carregar js/' + n + '.js. Recarregue a página (Ctrl+F5).');
            if (i === L.length - 1)
                s.onload = () => { clearTimeout(seguranca); mostrar(); };
            document.body.appendChild(s);
        });
    }
    const paginaPronta = new Promise(ok => { if (document.readyState !== 'loading')
        ok();
    else
        document.addEventListener('DOMContentLoaded', ok, { once: true }); });
    let dados;
    if (location.protocol === 'file:') {
        dados = new Promise((ok, falha) => {
            const s = document.createElement('script');
            s.src = 'data/dados-offline.js';
            s.onload = () => window.GURPS_DADOS ? ok(window.GURPS_DADOS) : falha(new Error('vazio'));
            s.onerror = () => falha(new Error('sem dados-offline.js'));
            document.head.appendChild(s);
        }).catch(() => { throw new Error('Aberto direto do computador, o navegador não deixa ler os dados (pasta data/). Use o site ou o pacote de teste, que já vem pronto para abrir assim.'); });
    }
    else {
        const nomes = Object.keys(DADOS);
        dados = Promise.all(nomes.map(n => fetch('data/' + n + '.json?v=' + VERSAO).then(r => { if (!r.ok)
            throw new Error(n + '.json (' + r.status + ')'); return r.json(); })))
            .then(vals => Object.fromEntries(nomes.map((n, i) => [n, vals[i]])))
            .catch(e => { throw new Error('Não consegui carregar os dados do jogo (' + e.message + '). Verifique a internet e recarregue a página.'); });
    }
    Promise.all([dados, paginaPronta]).then(([todos]) => { usar(todos); carregarScripts(); }).catch(e => erro(e.message));
})();
