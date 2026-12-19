#!/usr/bin/env python3
# Ortak yerel proje ayarı (çekirdek 61: alpaybora-cekirdek/cekirdek/yayin). Oyunda elle düzenlenmez; kur.js ile gelir.
# Masa oyunlarında android/ ve ios/ depoda tutulmaz: her derlemede `npx cap add android|ios` ile üretilir, sonra bu betikle mağaza
# sürümüne göre ayarlanır. Önceden her oyunda ayrı bir kopyası vardı (yalnız imza gizlisinin ön eki farklıydı); artık tek kaynak burası.
# Kullanım: python3 tools/native_ayar.py android|ios
# Ortamdan okunanlar (yoksa güvenli varsayılan):
#   YAPI              : yapı numarası (Android versionCode, iOS CFBundleVersion). Yoksa 1.
#   ADMOB_APP_ANDROID : AdMob uygulama kimliği (ca-app-pub-…~…). Yoksa Google'ın deneme kimliği (uygulama çökmez, reklam deneme olur).
#   ADMOB_APP_IOS     : aynı, iOS için.
#   <ÖN EK>_KEYSTORE …: Android yayın imzası; yalnız tanımlıysa release imzası kurulur (build.gradle ortamdan okur).
# Ön ek oyunun ayarındaki yayin.imza alanıdır (masalar.json ya da oyun.json; ör. "BZG"). Sürüm adı package.json "version".
# Çekirdek 61 ekleri (App Store / Play yayın denetimiyle aynı ölçü, tools/yayin-denetle.js):
#   iOS mikrofon açıklaması ve Android mikrofon izni: kit/ek.js'teki sesli görüşme mikrofon ister; açıklama yoksa iOS uygulamayı kapatır.
#   iOS gizlilik bildirimi PrivacyInfo.xcprivacy (Ters Tavla'daki bildirimle aynı) Xcode projesine kaynak olarak eklenir.
#   iOS en düşük sürüm 15.5 (yerli.json, disiplin/UYUM.md).
import json, os, re, sys
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
VER = json.load(open(os.path.join(R, 'package.json')))['version']
YAPI = os.environ.get('YAPI', '1').strip() or '1'
TEST_ANDROID, TEST_IOS = 'ca-app-pub-3940256099942544~3347511713', 'ca-app-pub-3940256099942544~1458002511'
IOS_EN_AZ = '15.5'
ok = lambda m: print('  ✔', m)

def oku(p): return open(p, encoding='utf-8').read()
def yaz(p, s): open(p, 'w', encoding='utf-8').write(s)

def ayar():
    for f in ('masalar.json', 'oyun.json'):
        p = os.path.join(R, f)
        if os.path.exists(p):
            try: return json.load(open(p, encoding='utf-8'))
            except Exception: return {}
    return {}

ONEK = ((ayar().get('yayin') or {}).get('imza') or os.environ.get('IMZA_ONEK') or '').strip()
if not re.fullmatch(r'[A-Z][A-Z0-9]{1,5}', ONEK):
    sys.exit('native_ayar: imza ön eki yok ya da biçimi yanlış (ayar dosyasında "yayin": { "imza": "ABC" }): ' + repr(ONEK))

MIKROFON_IOS = 'Sesli görüşmede rakibinle konuşabilmen için kullanılır. Yalnız görüşmeyi başlattığında açılır; ses kaydedilmez.'
GIZLILIK = '''<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
	<!-- Uygulamanın kendi gizlilik bildirimi (çekirdek 61, tools/native_ayar.py yazar). Reklam SDK'sı (Google Mobile Ads) kendi bildirimini taşır.
	     Reklam kimliği iOS izleme izniyle (ATT) kullanılır, bu yüzden izleme beyanlıdır. -->
	<key>NSPrivacyTracking</key>
	<true/>
	<key>NSPrivacyTrackingDomains</key>
	<array/>
	<key>NSPrivacyCollectedDataTypes</key>
	<array>
		<dict>
			<key>NSPrivacyCollectedDataType</key>
			<string>NSPrivacyCollectedDataTypeDeviceID</string>
			<key>NSPrivacyCollectedDataTypeLinked</key>
			<false/>
			<key>NSPrivacyCollectedDataTypeTracking</key>
			<true/>
			<key>NSPrivacyCollectedDataTypePurposes</key>
			<array><string>NSPrivacyCollectedDataTypePurposeThirdPartyAdvertising</string></array>
		</dict>
		<dict>
			<key>NSPrivacyCollectedDataType</key>
			<string>NSPrivacyCollectedDataTypeAdvertisingData</string>
			<key>NSPrivacyCollectedDataTypeLinked</key>
			<false/>
			<key>NSPrivacyCollectedDataTypeTracking</key>
			<true/>
			<key>NSPrivacyCollectedDataTypePurposes</key>
			<array><string>NSPrivacyCollectedDataTypePurposeThirdPartyAdvertising</string></array>
		</dict>
	</array>
	<key>NSPrivacyAccessedAPITypes</key>
	<array>
		<dict>
			<!-- Capacitor ve eklentileri ayarları cihazda UserDefaults ile tutar (yalnız bu uygulama okur). -->
			<key>NSPrivacyAccessedAPIType</key>
			<string>NSPrivacyAccessedAPICategoryUserDefaults</string>
			<key>NSPrivacyAccessedAPITypeReasons</key>
			<array><string>CA92.1</string></array>
		</dict>
		<dict>
			<!-- Uygulamanın kendi kapsayıcısındaki dosyaların tarih bilgisi. -->
			<key>NSPrivacyAccessedAPIType</key>
			<string>NSPrivacyAccessedAPICategoryFileTimestamp</string>
			<key>NSPrivacyAccessedAPITypeReasons</key>
			<array><string>C617.1</string></array>
		</dict>
	</array>
</dict>
</plist>
'''

def android():
    man = os.path.join(R, 'android/app/src/main/AndroidManifest.xml'); s = oku(man)
    app_id = os.environ.get('ADMOB_APP_ANDROID', '').strip() or TEST_ANDROID
    if 'com.google.android.gms.ads.APPLICATION_ID' not in s:
        s = s.replace('</application>', '        <meta-data android:name="com.google.android.gms.ads.APPLICATION_ID" android:value="' + app_id + '"/>\n    </application>', 1)
    izin = ''.join('\n    <uses-permission android:name="android.permission.' + p + '" />'
                   for p in ('POST_NOTIFICATIONS', 'RECORD_AUDIO', 'MODIFY_AUDIO_SETTINGS') if 'android.permission.' + p + '"' not in s)
    if izin:
        s = s.replace('<uses-permission android:name="android.permission.INTERNET" />', '<uses-permission android:name="android.permission.INTERNET" />' + izin, 1)
    s = re.sub(r'android:screenOrientation="[^"]*"', '', s)
    yaz(man, s); ok('AndroidManifest: AdMob uygulama kimliği ' + ('(deneme)' if app_id == TEST_ANDROID else '(gerçek)') + ', bildirim ve mikrofon izni')
    g = os.path.join(R, 'android/app/build.gradle'); s = oku(g)
    s = re.sub(r'versionCode \d+', 'versionCode ' + YAPI, s); s = re.sub(r'versionName "[^"]*"', 'versionName "' + VER + '"', s)
    if 'signingConfigs' not in s:
        imza = '''    signingConfigs {
        release {
            if (System.getenv("%(o)s_KEYSTORE")) {
                storeFile file(System.getenv("%(o)s_KEYSTORE"))
                storePassword System.getenv("%(o)s_KEYSTORE_PASSWORD")
                keyAlias System.getenv("%(o)s_KEY_ALIAS")
                keyPassword System.getenv("%(o)s_KEY_PASSWORD")
            }
        }
    }
    buildTypes {''' % {'o': ONEK}
        s = s.replace('    buildTypes {', imza, 1)
        s = re.sub(r'(buildTypes \{\s*release \{)', r'\1\n            if (System.getenv("' + ONEK + r'_KEYSTORE")) signingConfig signingConfigs.release', s, count=1)
    yaz(g, s); ok('build.gradle: sürüm ' + VER + ' (' + YAPI + '), yayın imzası ortamdan (' + ONEK + '_KEYSTORE)')

def pbx_kaynak_ekle(s, ad):
    # Dosyayı App hedefinin kaynaklarına ekler (PBXBuildFile, PBXFileReference, App grubu, Resources evresi). Varsa dokunmaz.
    if ad in s: return s
    import hashlib
    h = hashlib.md5(ad.encode()).hexdigest().upper()
    bf, fr = h[:24], h[8:32]
    s = s.replace('/* Begin PBXBuildFile section */', '/* Begin PBXBuildFile section */\n\t\t%s /* %s in Resources */ = {isa = PBXBuildFile; fileRef = %s /* %s */; };' % (bf, ad, fr, ad), 1)
    s = s.replace('/* Begin PBXFileReference section */', '/* Begin PBXFileReference section */\n\t\t%s /* %s */ = {isa = PBXFileReference; lastKnownFileType = text.xml; path = %s; sourceTree = "<group>"; };' % (fr, ad, ad), 1)
    # App grubu: Info.plist'in dosya başvurusunun bulunduğu grup
    m = re.search(r'([0-9A-F]{24}) /\* Info\.plist \*/,', s)
    if m: s = s.replace(m.group(0), m.group(0) + '\n\t\t\t\t%s /* %s */,' % (fr, ad), 1)
    m = re.search(r'(/\* Resources \*/ = \{\s*isa = PBXResourcesBuildPhase;[^}]*?files = \()', s, re.S)
    if m: s = s.replace(m.group(1), m.group(1) + '\n\t\t\t\t%s /* %s in Resources */,' % (bf, ad), 1)
    return s

def ios():
    pl = os.path.join(R, 'ios/App/App/Info.plist'); s = oku(pl)
    app_id = os.environ.get('ADMOB_APP_IOS', '').strip() or TEST_IOS
    ekle = {
        'GADApplicationIdentifier': '<string>' + app_id + '</string>',
        'NSUserTrackingUsageDescription': '<string>Reklamların sana uygun olması için kullanılır. İzin vermezsen reklamlar kişiselleştirilmeden gösterilir.</string>',
        'NSMicrophoneUsageDescription': '<string>' + MIKROFON_IOS + '</string>',
        'ITSAppUsesNonExemptEncryption': '<false/>',
        'SKAdNetworkItems': '<array><dict><key>SKAdNetworkIdentifier</key><string>cstr6suwn9.skadnetwork</string></dict></array>',
    }
    for k, v in ekle.items():
        if '<key>' + k + '</key>' not in s: s = s.replace('</dict>\n</plist>', '\t<key>' + k + '</key>\n\t' + v + '\n</dict>\n</plist>', 1)
    yaz(pl, s); ok('Info.plist: AdMob ' + ('(deneme)' if app_id == TEST_IOS else '(gerçek)') + ', izleme izni metni, mikrofon açıklaması, şifreleme beyanı, SKAdNetwork')
    yaz(os.path.join(R, 'ios/App/App/PrivacyInfo.xcprivacy'), GIZLILIK)
    pb = os.path.join(R, 'ios/App/App.xcodeproj/project.pbxproj'); s = oku(pb)
    s = re.sub(r'CURRENT_PROJECT_VERSION = [^;]*;', 'CURRENT_PROJECT_VERSION = ' + YAPI + ';', s)
    s = re.sub(r'MARKETING_VERSION = [^;]*;', 'MARKETING_VERSION = ' + VER + ';', s)
    s = re.sub(r'IPHONEOS_DEPLOYMENT_TARGET = [^;]*;', 'IPHONEOS_DEPLOYMENT_TARGET = ' + IOS_EN_AZ + ';', s)
    s = pbx_kaynak_ekle(s, 'PrivacyInfo.xcprivacy')
    yaz(pb, s); ok('Xcode: sürüm ' + VER + ' (' + YAPI + '), en düşük iOS ' + IOS_EN_AZ + ', PrivacyInfo.xcprivacy kaynaklarda')

{'android': android, 'ios': ios}[sys.argv[1]]()
