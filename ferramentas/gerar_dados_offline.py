"""Gera data/dados-offline.js juntando os arquivos .json de data/.

Serve só para abrir o app direto do computador (dando dois cliques no index.html):
nesse modo o navegador não deixa ler os .json, então o app usa este arquivo.
O site no GitHub Pages não precisa dele.

Uso:  python3 ferramentas/gerar_dados_offline.py [pasta-data]
"""
import json, os, sys

NOMES = ['advantages', 'disadvantages', 'skills', 'spells', 'equipment', 'powers', 'cyberware', 'fantasy']

def gerar(pasta):
    dados = {n: json.load(open(os.path.join(pasta, n + '.json'), encoding='utf-8')) for n in NOMES}
    with open(os.path.join(pasta, 'dados-offline.js'), 'w', encoding='utf-8') as f:
        f.write('/* Gerado por ferramentas/gerar_dados_offline.py a partir dos .json desta pasta. Não edite. */\n')
        f.write('window.GURPS_DADOS = ' + json.dumps(dados, ensure_ascii=False, separators=(',', ':')) + ';\n')

if __name__ == '__main__':
    gerar(sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(__file__), '..', 'data'))
