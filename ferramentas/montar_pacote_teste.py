"""Monta um .zip para testar o app sem internet e sem GitHub: descompacte e abra o index.html.

Uso:  python3 ferramentas/montar_pacote_teste.py destino.zip
"""
import base64, os, re, shutil, sys, tempfile, zipfile
sys.path.insert(0, os.path.dirname(__file__))
from gerar_dados_offline import gerar

RAIZ = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
ITENS = ['index.html', 'css', 'js', 'data', 'assets']
LEIA = """COMO TESTAR (2 passos)

1. Descompacte este arquivo (botão direito > Extrair tudo).
2. Abra a pasta que saiu e dê dois cliques no index.html.

O app abre no navegador, igual ao site. As fichas ficam salvas só neste navegador.
"""

def embutir_imagens(base):
    """Aberto do computador (file://), o navegador não usa PNG como máscara (mask-image).
    No pacote, os desenhos de js/icons.js e a logo de css/effects.css entram embutidos no próprio arquivo."""
    def dado(caminho):
        with open(os.path.join(base, caminho), 'rb') as f:
            return 'data:image/png;base64,' + base64.b64encode(f.read()).decode('ascii')
    trocas = {
        'js/icons.js': (r"'(assets/[\w/.-]+\.png)'", lambda m: "'" + dado(m.group(1)) + "'"),
        'css/effects.css': (r'url\("\.\./(assets/[\w/.-]+\.png)"\)', lambda m: 'url(' + dado(m.group(1)) + ')'),
    }
    for arq, (padrao, troca) in trocas.items():
        p = os.path.join(base, arq)
        with open(p, encoding='utf-8') as f:
            texto = f.read()
        with open(p, 'w', encoding='utf-8') as f:
            f.write(re.sub(padrao, troca, texto))

def montar(destino):
    nome = 'VTT-gurps3e-teste'
    with tempfile.TemporaryDirectory() as tmp:
        base = os.path.join(tmp, nome)
        os.makedirs(base)
        for it in ITENS:
            src = os.path.join(RAIZ, it)
            (shutil.copytree if os.path.isdir(src) else shutil.copy2)(src, os.path.join(base, it))
        gerar(os.path.join(base, 'data'))
        embutir_imagens(base)
        with open(os.path.join(base, 'COMO-TESTAR.txt'), 'w', encoding='utf-8') as f:
            f.write(LEIA)
        with zipfile.ZipFile(destino, 'w', zipfile.ZIP_DEFLATED) as z:
            for pasta, _, arquivos in os.walk(base):
                for a in sorted(arquivos):
                    p = os.path.join(pasta, a)
                    z.write(p, os.path.relpath(p, tmp))

if __name__ == '__main__':
    montar(sys.argv[1] if len(sys.argv) > 1 else 'VTT-gurps3e-teste.zip')
