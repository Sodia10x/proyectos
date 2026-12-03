"""Arma las páginas de app/ a partir de src/ y datos/.

Uso (desde la raíz del proyecto):  python src/build.py
Genera:
  app/index.html            portada con los enlaces a Campo y Oficina
  app/campo.html            parte del técnico (celular)
  app/oficina.html          parte administrativa
  app/prototipo-claude.html versión con las dos partes, para publicarla como artefacto de Claude
"""
import json, os
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
src = lambda *p: os.path.join(R, 'src', *p)
B = json.load(open(os.path.join(R, 'datos', 'base.json'), encoding='utf8'))
S = json.load(open(os.path.join(R, 'datos', 'seed.json'), encoding='utf8'))
base = {k: B[k] for k in ('cat', 'kits', 'tipos', 'hist')}
j = lambda o: json.dumps(o, ensure_ascii=False, separators=(',', ':')).replace('<', '\\u003c')
js = ''.join(open(src(f), encoding='utf8').read() for f in ('js1.js', 'js2.js', 'js3.js', 'js4.js'))
js = js.replace('/*BASE*/null', j(base), 1).replace('/*SEED*/null', j(S), 1)
js = js.replace("/*LOGO*/''", json.dumps(open(src('logo.b64'), encoding='utf8').read().strip()), 1)
head = open(src('head.html'), encoding='utf8').read()
os.makedirs(os.path.join(R, 'app'), exist_ok=True)
for name, fija, title in [('prototipo-claude.html', 'null', 'SODIA Campo y Oficina'),
                          ('campo.html', "'campo'", 'SODIA Campo'),
                          ('oficina.html', "'oficina'", 'SODIA Oficina')]:
    html = head.replace('<title>SODIA Campo y Oficina</title>', f'<title>{title}</title>')
    html += '<script>\n' + js.replace('/*FIJA*/null', fija, 1) + '\n</script>\n</body>\n</html>\n'
    open(os.path.join(R, 'app', name), 'w', encoding='utf8').write(html)
    print('ok', name, len(html) // 1024, 'KB')
import shutil
shutil.copyfile(src('landing.html'), os.path.join(R, 'app', 'index.html'))
print('ok index.html (portada)')
