#!/usr/bin/env python3
"""Fa les variants d'un sol nom (josep/ i maria-leonor/) a partir d'index.html, que és la de tots dos.

  python3 variants.py            refà les pàgines
  python3 variants.py targetes   refà les pàgines i les imatges de WhatsApp (cal Firefox i ImageMagick)
"""
import functools, http.server, os, re, subprocess, sys, tempfile, threading

ARREL = os.path.dirname(os.path.abspath(__file__))
VARIANTS = {'josep': 'Josep', 'maria-leonor': 'Maria Leonor'}


def pagina(font, carpeta, nom):
    """La pàgina de tots dos, amb un sol nom i el verb en singular."""
    tots = re.search(r'og:url" content="([^"]+)"', font).group(1)      # l'adreça només s'escriu a index.html
    web, html = tots + carpeta + '/', nom.replace(' ', '&nbsp;')
    canvis = [                                       # (text de tots dos, text de la variant, vegades que hi surt)
        ("Maria Leonor i Josep t'han preparat", nom + " t'ha preparat", 2),
        ('Bon Nadal de part de Maria Leonor i Josep', 'Bon Nadal de part de ' + nom, 1),
        ('Bon Nadal, Maria Leonor i Josep.', 'Bon Nadal, ' + nom + '.', 1),
        ('Maria&nbsp;Leonor <span>i&nbsp;Josep</span>', html, 1),
        ('Maria&nbsp;Leonor i&nbsp;Josep', html, 1),
        ('et conviden a', 'et convida a', 1),
        ('font-size:8.6vh', 'font-size:10.6vh', 1),      # a la targeta, un sol nom hi cap més gran
        (f'og:url" content="{tots}"', f'og:url" content="{web}"', 1),
        (tots + 'targeta.jpg', web + 'targeta.jpg', 1),
        ('fonts/young-serif.woff2', '../fonts/young-serif.woff2', 2),
        ('src="poble.js"', 'src="../poble.js"', 1),
    ]
    for de, a, n in canvis:
        if font.count(de) != n:
            sys.exit(f'index.html ha canviat: «{de}» hi surt {font.count(de)} vegades i n\'esperava {n}. Revisa variants.py.')
        font = font.replace(de, a)
    return font.replace('<!doctype html>\n', '<!doctype html>\n<!-- Generada amb variants.py: no l\'editis aquí, canvia ../index.html -->\n', 1)


def targeta(port, carpeta):
    """Captura l'escena final (?targeta) al doble de mida i la redueix a 1200×630."""
    with tempfile.TemporaryDirectory() as t:
        png = os.path.join(t, 'targeta.png')
        subprocess.run(['firefox', '--headless', '--no-remote', '--profile', t, '--window-size=2400,1260', '--screenshot', png,
                        f'http://127.0.0.1:{port}/{carpeta}?targeta'], check=True, timeout=90, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        jpg = os.path.join(ARREL, carpeta, 'targeta.jpg')
        subprocess.run(['magick', png, '-resize', '1200x630!', '-strip', '-interlace', 'Plane', '-quality', '84', jpg], check=True)
        print(f'{carpeta}targeta.jpg: {os.path.getsize(jpg) // 1024} KB')


if __name__ == '__main__':
    with open(os.path.join(ARREL, 'index.html'), encoding='utf-8') as f:
        font = f.read()
    for carpeta, nom in VARIANTS.items():
        os.makedirs(os.path.join(ARREL, carpeta), exist_ok=True)
        with open(os.path.join(ARREL, carpeta, 'index.html'), 'w', encoding='utf-8') as f:
            f.write(pagina(font, carpeta, nom))
        print(f'{carpeta}/index.html')
    if 'targetes' in sys.argv[1:]:
        class Mut(http.server.SimpleHTTPRequestHandler):
            def log_message(self, *a): pass
        srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Mut, directory=ARREL))
        threading.Thread(target=srv.serve_forever, daemon=True).start()
        for carpeta in ['', *(c + '/' for c in VARIANTS)]:
            targeta(srv.server_port, carpeta)
        srv.shutdown()
