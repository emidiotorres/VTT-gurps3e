"""Copia o app para uma pasta (por exemplo teste/ do site) como VERSÃO DE TESTE.

Uso:  python3 ferramentas/publicar_teste.py pasta-destino

A cópia guarda tudo no navegador com nomes próprios (prefixo "teste:"), então a ficha,
o papel e a sessão do teste não se misturam com os do site. Mostra um selo "Versão de teste".
"""
import json, os, shutil, sys

RAIZ = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
ITENS = ['index.html', 'manifest.webmanifest', 'css', 'js', 'data', 'assets']
CABECA = """<script>/* Versão de teste: guarda tudo com nomes próprios, sem misturar com o site */
(function(){ var P = 'teste:', S = Storage.prototype, g = S.getItem, s = S.setItem, r = S.removeItem;
  S.getItem = function(n){ return g.call(this, P + n); };
  S.setItem = function(n, v){ return s.call(this, P + n, v); };
  S.removeItem = function(n){ return r.call(this, P + n); };
})();</script>
<style>.selo-teste{ position:fixed; left:8px; bottom:8px; z-index:9999; padding:3px 9px; border-radius:999px; background:#b7791f; color:#fff; font:700 11px/1.6 system-ui,sans-serif; letter-spacing:.04em; pointer-events:none; opacity:.92; }
body[data-tv="1"] .selo-teste{ display:none; }</style>
"""

def publicar(destino):
    destino = os.path.abspath(destino)
    if os.path.exists(destino):
        if not os.path.exists(os.path.join(destino, 'index.html')):
            sys.exit('A pasta de destino existe e não parece uma cópia do app: ' + destino)
        shutil.rmtree(destino)
    os.makedirs(destino)
    for item in ITENS:
        a, b = os.path.join(RAIZ, item), os.path.join(destino, item)
        (shutil.copytree if os.path.isdir(a) else shutil.copy2)(a, b)
    p = os.path.join(destino, 'index.html')
    html = open(p, encoding='utf-8').read()
    assert html.count('<head>') == 1 and html.count('<body') == 1
    html = html.replace('<head>', '<head>\n' + CABECA, 1)
    i = html.index('>', html.index('<body')) + 1
    html = html[:i] + '\n<div class="selo-teste" aria-hidden="true"><span>VERSÃO DE </span>TESTE</div>' + html[i:]
    # Instalada no celular, a cópia de teste aparece com nome próprio
    html = html.replace('app-title" content="VTT GURPS"', 'app-title" content="VTT Teste"')
    open(p, 'w', encoding='utf-8').write(html)
    p = os.path.join(destino, 'manifest.webmanifest')
    with open(p, encoding='utf-8') as f: m = json.load(f)
    m.update(name=m['name'] + ' (teste)', short_name='VTT Teste')
    with open(p, 'w', encoding='utf-8') as f: json.dump(m, f, ensure_ascii=False, indent=2)
    print('Cópia de teste em', destino)

if __name__ == '__main__':
    if len(sys.argv) != 2: sys.exit(__doc__)
    publicar(sys.argv[1])
