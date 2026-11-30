#!/usr/bin/env python3
# Mobil paket için www/ klasörünü hazırlar (Capacitor webDir). Yalnız çalışan dosyalar kopyalanır.
# --yayin: mağaza derlemesi. config.js içinde YAYIN: true yapılır (deneme alımı ve test kısayolları kapanır, STORE_YAYIN devreye girer).
#          Ortamda gerçek AdMob birim kimlikleri varsa deneme kimliklerinin yerine yazılır ve test reklamı kapanır:
#          ADMOB_BANNER_ANDROID, ADMOB_REWARDED_ANDROID, ADMOB_BANNER_IOS, ADMOB_REWARDED_IOS
import os, re, shutil, sys
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'); W = os.path.join(R, 'www')
shutil.rmtree(W, ignore_errors=True); os.makedirs(W)
for f in ('index.html', 'config.js', 'icon.svg'): shutil.copy(os.path.join(R, f), W)
for d in ('game', 'kit'): shutil.copytree(os.path.join(R, d), os.path.join(W, d))
if '--yayin' in sys.argv:
    p = os.path.join(W, 'config.js'); s = open(p, encoding='utf-8').read()
    s, n = re.subn(r"YAYIN: false", "YAYIN: true", s, count=1)
    assert n == 1, 'config.js içinde YAYIN: false bulunamadı'
    ids = {('android', 'banner'): 'ADMOB_BANNER_ANDROID', ('android', 'rewarded'): 'ADMOB_REWARDED_ANDROID',
           ('ios', 'banner'): 'ADMOB_BANNER_IOS', ('ios', 'rewarded'): 'ADMOB_REWARDED_IOS'}
    gercek = 0
    for (plat, kind), env in ids.items():
        v = os.environ.get(env, '').strip()
        if not v: continue
        assert re.fullmatch(r'ca-app-pub-\d+/\d+', v), env + ' biçimi yanlış'
        blok = re.search(plat + r": \{[^}]*\}", s)
        yeni = re.sub(kind + r": '[^']*'", kind + ": '" + v + "'", blok.group(0))
        s = s.replace(blok.group(0), yeni); gercek += 1
    if gercek == 4: s = s.replace('    test: true,', '    test: false,', 1)
    open(p, 'w', encoding='utf-8').write(s)
    print('mağaza derlemesi: YAYIN açık; gerçek reklam kimliği', gercek, '/ 4', '(test reklamı kapalı)' if gercek == 4 else '(deneme reklamları)')
print('www hazır:', sum(len(x) for _, _, x in os.walk(W)), 'dosya')
