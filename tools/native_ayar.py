#!/usr/bin/env python3
# `npx cap add android|ios` sonrası yerel projeyi mağaza sürümüne göre ayarlar. Native klasörler depoda tutulmaz; her derlemede bu betikle kurulur.
# Kullanım: python3 tools/native_ayar.py android|ios
# Ortamdan okunanlar (yoksa güvenli varsayılan):
#   YAPI                 : yapı numarası (Android versionCode, iOS CFBundleVersion). Yoksa 1.
#   ADMOB_APP_ANDROID    : AdMob uygulama kimliği (ca-app-pub-…~…). Yoksa Google'ın deneme kimliği (uygulama çökmez, reklam deneme olur).
#   ADMOB_APP_IOS        : aynı, iOS için.
#   KMK_KEYSTORE …       : Android yayın imzası; yalnız tanımlıysa release imzası kurulur (build.gradle ortamdan okur).
# Sürüm adı (1.0.0) package.json'daki "version" alanından gelir.
import json, os, re, sys
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
VER = json.load(open(os.path.join(R, 'package.json')))['version']
YAPI = os.environ.get('YAPI', '1').strip() or '1'
TEST_ANDROID, TEST_IOS = 'ca-app-pub-3940256099942544~3347511713', 'ca-app-pub-3940256099942544~1458002511'
ok = lambda m: print('  ✔', m)

def oku(p): return open(p, encoding='utf-8').read()
def yaz(p, s): open(p, 'w', encoding='utf-8').write(s)

def android():
    man = os.path.join(R, 'android/app/src/main/AndroidManifest.xml'); s = oku(man)
    app_id = os.environ.get('ADMOB_APP_ANDROID', '').strip() or TEST_ANDROID
    if 'com.google.android.gms.ads.APPLICATION_ID' not in s:
        s = s.replace('</application>', '        <meta-data android:name="com.google.android.gms.ads.APPLICATION_ID" android:value="' + app_id + '"/>\n    </application>', 1)
    if 'POST_NOTIFICATIONS' not in s:
        s = s.replace('<uses-permission android:name="android.permission.INTERNET" />', '<uses-permission android:name="android.permission.INTERNET" />\n    <uses-permission android:name="android.permission.POST_NOTIFICATIONS" />', 1)
    s = re.sub(r'android:screenOrientation="[^"]*"', '', s)
    yaz(man, s); ok('AndroidManifest: AdMob uygulama kimliği ' + ('(deneme)' if app_id == TEST_ANDROID else '(gerçek)') + ', bildirim izni')
    g = os.path.join(R, 'android/app/build.gradle'); s = oku(g)
    s = re.sub(r'versionCode \d+', 'versionCode ' + YAPI, s); s = re.sub(r'versionName "[^"]*"', 'versionName "' + VER + '"', s)
    if 'signingConfigs' not in s:
        imza = '''    signingConfigs {
        release {
            if (System.getenv("KMK_KEYSTORE")) {
                storeFile file(System.getenv("KMK_KEYSTORE"))
                storePassword System.getenv("KMK_KEYSTORE_PASSWORD")
                keyAlias System.getenv("KMK_KEY_ALIAS")
                keyPassword System.getenv("KMK_KEY_PASSWORD")
            }
        }
    }
    buildTypes {'''
        s = s.replace('    buildTypes {', imza, 1)
        s = re.sub(r'(buildTypes \{\s*release \{)', r'\1\n            if (System.getenv("KMK_KEYSTORE")) signingConfig signingConfigs.release', s, count=1)
    yaz(g, s); ok('build.gradle: sürüm ' + VER + ' (' + YAPI + '), yayın imzası ortamdan')

def ios():
    pl = os.path.join(R, 'ios/App/App/Info.plist'); s = oku(pl)
    app_id = os.environ.get('ADMOB_APP_IOS', '').strip() or TEST_IOS
    ekle = {
        'GADApplicationIdentifier': '<string>' + app_id + '</string>',
        'NSUserTrackingUsageDescription': '<string>Reklamların sana uygun olması için kullanılır. İzin vermezsen reklamlar kişiselleştirilmeden gösterilir.</string>',
        'ITSAppUsesNonExemptEncryption': '<false/>',
        'SKAdNetworkItems': '<array><dict><key>SKAdNetworkIdentifier</key><string>cstr6suwn9.skadnetwork</string></dict></array>',
    }
    for k, v in ekle.items():
        if '<key>' + k + '</key>' not in s: s = s.replace('</dict>\n</plist>', '\t<key>' + k + '</key>\n\t' + v + '\n</dict>\n</plist>', 1)
    yaz(pl, s); ok('Info.plist: AdMob ' + ('(deneme)' if app_id == TEST_IOS else '(gerçek)') + ', izleme izni metni, şifreleme beyanı, SKAdNetwork')
    pb = os.path.join(R, 'ios/App/App.xcodeproj/project.pbxproj'); s = oku(pb)
    s = re.sub(r'CURRENT_PROJECT_VERSION = [^;]*;', 'CURRENT_PROJECT_VERSION = ' + YAPI + ';', s)
    s = re.sub(r'MARKETING_VERSION = [^;]*;', 'MARKETING_VERSION = ' + VER + ';', s)
    hedef = re.findall(r'IPHONEOS_DEPLOYMENT_TARGET = ([^;]*);', s)
    yaz(pb, s); ok('Xcode: sürüm ' + VER + ' (' + YAPI + '), en düşük iOS ' + (hedef[0] if hedef else '?'))

{'android': android, 'ios': ios}[sys.argv[1]]()
