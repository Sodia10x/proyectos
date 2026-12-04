"""Arma las páginas de app/ a partir de src/ y datos/.

Uso (desde la raíz del proyecto):  python src/build.py
Genera:
  app/index.html            portada: "¿Cómo vas a entrar?"
  app/campo.html            app del técnico (web app instalable en el celular)
  app/oficina.html          parte administrativa
  app/configurar.html       conecta la app con OneDrive (la usa el administrador una vez)
  app/prototipo-claude.html versión con las dos partes, para publicarla como artefacto de Claude
  app/config.js             solo si no existe (ahí van los datos de conexión con OneDrive)
"""
import json, os, shutil
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
src = lambda *p: os.path.join(R, 'src', *p)
app = lambda *p: os.path.join(R, 'app', *p)
B = json.load(open(os.path.join(R, 'datos', 'base.json'), encoding='utf8'))
S = json.load(open(os.path.join(R, 'datos', 'seed.json'), encoding='utf8'))
base = {k: B[k] for k in ('cat', 'kits', 'tipos', 'hist')}
j = lambda o: json.dumps(o, ensure_ascii=False, separators=(',', ':')).replace('<', '\\u003c')
js = ''.join(open(src(f), encoding='utf8').read() for f in ('js1.js', 'jsG.js', 'js2.js', 'js3.js', 'js4.js'))
js = js.replace('/*BASE*/null', j(base), 1).replace('/*SEED*/null', j(S), 1)
js = js.replace("/*LOGO*/''", json.dumps(open(src('logo.b64'), encoding='utf8').read().strip()), 1)
head = open(src('head.html'), encoding='utf8').read()
os.makedirs(app('vendor'), exist_ok=True)
ICONOS = '<meta name="theme-color" content="#2F7A22">\n<link rel="icon" href="icon-192.png">\n<link rel="apple-touch-icon" href="apple-touch-icon.png">\n'
for name, fija, title in [('prototipo-claude.html', 'null', 'SODIA Campo y Oficina'),
                          ('campo.html', "'campo'", 'SODIA Campo'),
                          ('oficina.html', "'oficina'", 'SODIA Oficina')]:
    html = head.replace('<title>SODIA Campo y Oficina</title>', f'<title>{title}</title>')
    extra = ''
    if fija != 'null':
        html = html.replace('</head>', ICONOS + ('<link rel="manifest" href="manifest.webmanifest">\n<meta name="apple-mobile-web-app-capable" content="yes">\n' if fija == "'campo'" else '') + '</head>', 1)
        extra = '<script src="config.js"></script>\n'
    html += extra + '<script>\n' + js.replace('/*FIJA*/null', fija, 1) + '\n</script>\n</body>\n</html>\n'
    open(app(name), 'w', encoding='utf8').write(html)
    print('ok', name, len(html) // 1024, 'KB')
shutil.copyfile(src('landing.html'), app('index.html'))
for f in os.listdir(src('pwa')):
    if f == 'config.js' and os.path.exists(app('config.js')):
        continue  # no pisar la conexión ya configurada
    shutil.copyfile(src('pwa', f), app(f))
for f in os.listdir(src('vendor')):
    shutil.copyfile(src('vendor', f), app('vendor', f))
print('ok index.html, configurar.html, PWA y vendor/')
