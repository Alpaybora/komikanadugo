#!/usr/bin/env python3
# Oyunu tek bir HTML dosyasına toplar: stil, betik, yazı tipi ve görseller gömülür (bağlantısız denenir, paylaşılır).
# Çalıştırma: python3 tools/tek-dosya.py [çıktı.html]   (varsayılan: ../komikan.html)
import re, base64, os, sys, json
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'); W = ROOT + os.sep
out = sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, '..', 'komikan.html')
h = open(W + 'index.html', encoding='utf8').read()
b64 = (lambda p, t: 'data:' + t + ';base64,' + base64.b64encode(open(p, 'rb').read()).decode())
def css(m):
    f = m.group(1); c = open(W + f, encoding='utf8').read()
    def u(mm):
        q = mm.group(1).strip('\'"'); path = os.path.normpath(os.path.join(W + os.path.dirname(f), q))
        return 'url(' + b64(path, 'font/woff2') + ')' if q.endswith('.woff2') and os.path.exists(path) else mm.group(0)
    return '<style>\n' + re.sub(r'url\(([^)]*)\)', u, c) + '\n</style>'
h = re.sub(r'<link rel="stylesheet" href="([^"?]+)(?:\?v=\d+)?">', css, h)
imgs = {}
for d in ('game/img/seramik', 'game/img/tas', 'game/img/tahta', 'game/img/zemin'):
    for n in sorted(os.listdir(W + d)):
        if n.endswith('.webp'): imgs[d + '/' + n] = b64(W + d + '/' + n, 'image/webp')
h = h.replace('<link rel="icon" href="icon.svg" type="image/svg+xml">', '<link rel="icon" href="' + b64(W + 'icon.svg', 'image/svg+xml') + '">')
first = [True]
def js(m):
    s = '<script>\n' + open(W + m.group(1), encoding='utf8').read().replace('</script', '<\\/script') + '\n</script>'
    if first[0]: first[0] = False; s = '<script>window.KMK_IMG = ' + json.dumps(imgs) + ';</script>\n' + s
    return s
h = re.sub(r'<script src="([^"?]+)(?:\?v=\d+)?"(?: data-oyun="[a-z]+")?></script>', js, h)
h = h.replace('<script>\n// Alpaybora Oyun Ağı', '<script data-oyun="komikan">\n// Alpaybora Oyun Ağı', 1)
assert 'src="game/' not in h and 'src="kit/' not in h and 'href="kit/' not in h and 'href="game/' not in h, 'gömülmeyen dosya kaldı'
open(out, 'w', encoding='utf8').write(h); print('tek dosya:', os.path.abspath(out), len(h) // 1024, 'KB,', len(imgs), 'görsel gömülü')
