import pathlib,subprocess,sys
root=pathlib.Path("android/app/src/main")
# Icone: legacy full-bleed azul + foreground adaptativo a 72% sobre fundo azul ate as bordas, sem borda branca
sizes={"mdpi":48,"hdpi":72,"xhdpi":96,"xxhdpi":144,"xxxhdpi":192}
fg={"mdpi":108,"hdpi":162,"xhdpi":216,"xxhdpi":324,"xxxhdpi":432}
src="resources/icon.png"
for d,px in sizes.items():
    out=root/"res"/("mipmap-"+d); out.mkdir(parents=True,exist_ok=True)
    for name in ["ic_launcher.png","ic_launcher_round.png"]:
        subprocess.check_call(["convert","-size",str(px)+"x"+str(px),"xc:#317CAB","(",src,"-resize",str(px)+"x"+str(px)+"!",")","-composite",str(out/name)])
    f=fg[d]; inner=int(f*0.72)
    subprocess.check_call(["convert",src,"-resize",str(inner)+"x"+str(inner)+"!","-gravity","center","-background","none","-extent",str(f)+"x"+str(f),str(out/"ic_launcher_foreground.png")])
print("icones ok")
# fundo do icone adaptativo: azul do app (media do azul da arte) em toda a area
bg=root/"res/values"; bg.mkdir(parents=True,exist_ok=True)
(bg/"ic_launcher_background.xml").write_text('<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <color name="ic_launcher_background">#317CAB</color>\n</resources>\n')
draw=root/"res/drawable"; draw.mkdir(parents=True,exist_ok=True)
(draw/"ic_launcher_background.xml").write_text('<?xml version="1.0" encoding="utf-8"?>\n<vector xmlns:android="http://schemas.android.com/apk/res/android" android:width="108dp" android:height="108dp" android:viewportWidth="108" android:viewportHeight="108">\n    <path android:fillColor="#FF317CAB" android:pathData="M0,0h108v108h-108z"/>\n</vector>\n')
print("fundo adaptativo #317CAB (color + drawable)")
# AndroidManifest: POST_NOTIFICATIONS + canal padrao FCM
mp=root/"AndroidManifest.xml"; m=mp.read_text()
if "POST_NOTIFICATIONS" not in m:
    m=m.replace("<application", "<uses-permission android:name=\"android.permission.POST_NOTIFICATIONS\" />\n    <application",1)
if "default_notification_channel_id" not in m:
    m=m.replace(">", ">\n        <meta-data android:name=\"com.google.firebase.messaging.default_notification_channel_id\" android:value=\"orcamentos\" />",1) if False else m
    i=m.find(">",m.find("<application"))+1
    m=m[:i]+"\n        <meta-data android:name=\"com.google.firebase.messaging.default_notification_channel_id\" android:value=\"orcamentos\" />"+m[i:]
mp.write_text(m); print("manifest ok")
# google-services gradle (FCM + login Google nativo)
bp=pathlib.Path("android/build.gradle"); b=bp.read_text()
if "google-services" not in b:
    b=b.replace("dependencies {", "dependencies {\n        classpath "+chr(39)+"com.google.gms:google-services:4.4.2"+chr(39),1); bp.write_text(b)
ap=pathlib.Path("android/app/build.gradle"); a=ap.read_text()
if "com.google.gms.google-services" not in a:
    a=a+"\napply plugin: "+chr(39)+"com.google.gms.google-services"+chr(39)+"\n"; ap.write_text(a)
print("gradle ok")

# v1.0.2: sem rgfaIncludeGoogle=true o @capacitor-firebase/authentication (v5/v8)
# declara play-services-auth como compileOnly e o APK crasha na abertura
# (NoClassDefFoundError GoogleSignIn ao registrar o provider google.com).
vp=pathlib.Path("android/variables.gradle"); v=vp.read_text()
if "rgfaIncludeGoogle" not in v:
    v=v.rstrip()
    assert v.endswith("}"), "variables.gradle inesperado: "+v
    v=v[:v.rfind("}")]+"    rgfaIncludeGoogle = true\n}\n"
    vp.write_text(v)
assert "rgfaIncludeGoogle = true" in vp.read_text()
print("variables.gradle ok:"); print(vp.read_text())
# Manifest: exatamente um meta-data do canal, dentro de <application>
import re
m=mp.read_text()
meta='<meta-data android:name="com.google.firebase.messaging.default_notification_channel_id" android:value="meu_orcamento" />'
m=re.sub(r'\s*<meta-data[^>]*default_notification_channel_id[^>]*/>', '', m)
i=m.find(">", m.find("<application"))+1
assert i>0, "<application> nao encontrado no manifest"
m=m[:i]+"\n        "+meta+m[i:]
mp.write_text(m)
assert m.count("default_notification_channel_id")==1
print("AndroidManifest.xml gerado:"); print(m)
for p in ["android/build.gradle", "android/app/build.gradle"]:
    t=pathlib.Path(p).read_text(); print(p, [l.strip() for l in t.splitlines() if "google-services" in l])
    assert "google-services" in t, p+" sem google-services"
assert pathlib.Path("android/app/google-services.json").exists()

# v1.0.3: Capacitor 8 igual ao Controle de Donativos (min 24, compile/target 36).
# O template Cap5 gerava target 33, incompativel com Android novo no aparelho.
vp=pathlib.Path("android/variables.gradle"); v=vp.read_text()
v=re.sub(r"minSdkVersion\s*=\s*\d+", "minSdkVersion = 24", v)
v=re.sub(r"compileSdkVersion\s*=\s*\d+", "compileSdkVersion = 36", v)
v=re.sub(r"targetSdkVersion\s*=\s*\d+", "targetSdkVersion = 36", v)
vp.write_text(v)
for esperado in ["minSdkVersion = 24", "compileSdkVersion = 36", "targetSdkVersion = 36", "rgfaIncludeGoogle = true"]:
    assert esperado in vp.read_text(), esperado + " ausente em variables.gradle"
print("variables.gradle final:"); print(vp.read_text())

# v1.0.4: READ_CONTACTS nativo (importar clientes da agenda)
mp=root/"AndroidManifest.xml"; m=mp.read_text()
if "READ_CONTACTS" not in m:
    m=m.replace("<application", "<uses-permission android:name=\"android.permission.READ_CONTACTS\" />"+chr(10)+"    <uses-permission android:name=\"android.permission.WRITE_CONTACTS\" />\n    <application", 1)
    mp.write_text(m)
assert "WRITE_CONTACTS" in mp.read_text(), "WRITE_CONTACTS ausente no manifest"; print("contacts permission ok")
# v1.0.4: status bar sem sobrepor conteudo (targetSdk 34, igual S-28)
import re
vp=pathlib.Path("android/variables.gradle"); v=vp.read_text()
v=re.sub(r"targetSdkVersion\s*=\s*\d+", "targetSdkVersion = 34", v)
vp.write_text(v); print("targetSdk 34 ok")
for sp in root.glob("res/values*/styles.xml"):
    s=sp.read_text()
    if "statusBarColor" not in s:
        s=s.replace("</style>", "<item name=\"android:statusBarColor\">#64B5F6</item><item name=\"android:navigationBarColor\">#64B5F6</item><item name=\"android:windowLightStatusBar\">true</item></style>", 1)
        sp.write_text(s)
print("status bar ok")

# v1.0.5 (erro 10 login Google): a variavel do plugin e rgcfaIncludeGoogle
# (com 'c', igual ao S-28); 'rgfaIncludeGoogle' era ignorada pelo Gradle.
vp=pathlib.Path("android/variables.gradle"); v=vp.read_text()
v=v.replace("rgfaIncludeGoogle","rgcfaIncludeGoogle")
if "rgcfaIncludeGoogle" not in v:
    v=v.rstrip()+"\n    rgcfaIncludeGoogle = true\n"
vp.write_text(v); print("rgcfaIncludeGoogle ok")
# v1.0.5: signingConfig EXPLICITO igual ao S-28. Sem ele o Gradle ignorava a
# keystore fixa PKCS12 copiada p/ ~/.android e assinava o APK com outra chave
# (signer 91:F0:... != SHA-1 6B:0D:... registrado no Firebase) -> erro 10.
import re as _re
ap=pathlib.Path("android/app/build.gradle"); a=ap.read_text()
if "meuOrcamentoDebug" not in a:
    _signing=(
        "    signingConfigs {\n"
        "        meuOrcamentoDebug {\n"
        "            storeFile file(\"../../.android-keystore/debug.keystore\")\n"
        "            storeType \"PKCS12\"\n"
        "            storePassword \"android\"\n"
        "            keyAlias \"androiddebugkey\"\n"
        "            keyPassword \"android\"\n"
        "        }\n"
        "    }\n"
    )
    a=a.replace("    buildTypes {",_signing+"    buildTypes {",1)
    if _re.search(r"buildTypes\s*\{\s*debug\s*\{",a):
        a=_re.sub(r"(buildTypes\s*\{\s*debug\s*\{)",r"\1\n            signingConfig signingConfigs.meuOrcamentoDebug",a,count=1)
    else:
        a=a.replace("    buildTypes {","    buildTypes {\n        debug {\n            signingConfig signingConfigs.meuOrcamentoDebug\n        }",1)
    if "signingConfig signingConfigs.meuOrcamentoDebug" not in a:
        sys.exit("ERRO: nao consegui aplicar signingConfig fixo")
    ap.write_text(a)
print("signingConfig fixo ok")

# asset_statements: PWA detecta APK instalado (getInstalledRelatedApps).
# Reescrever SEMPRE (remover qualquer declaracao anterior): a antiga, com
# aspas cruas/&quot;, quebrava a deteccao. Forma oficial: aspas escapadas
# \" dentro da string do strings.xml.
sp=root/'res'/'values'/'strings.xml'; s=sp.read_text()
s=re.sub(r'\s*<string name="asset_statements"[^>]*>.*?</string>', '', s, flags=re.S)
asset='<string name="asset_statements" translatable="false">[{\\"relation\\": [\\"delegate_permission/common.handle_all_urls\\"], \\"target\\": {\\"namespace\\": \\"web\\", \\"site\\": \\"https://meuorcamento.vercel.app\\"}}]</string>'
assert '</resources>' in s, 'strings.xml sem </resources>'
s=s.replace('</resources>', '    '+asset+'\n</resources>', 1)
sp.write_text(s)
assert sp.read_text().count('name="asset_statements"')==1
mp=root/'AndroidManifest.xml'; m=mp.read_text()
m=re.sub(r'\s*<meta-data[^>]*android:name="asset_statements"[^>]*/>', '', m)
i=m.find('>',m.find('<application'))+1
assert i>0, '<application> nao encontrado no manifest'
m=m[:i]+'\n        <meta-data android:name="asset_statements" android:resource="@string/asset_statements" />'+m[i:]
# windowSoftInputMode adjustResize na activity principal: com o teclado
# aberto a janela redimensiona em vez de o teclado cobrir o modal.
if 'windowSoftInputMode' in m:
    m=re.sub(r'android:windowSoftInputMode="[^"]*"', 'android:windowSoftInputMode="adjustResize"', m)
else:
    m,n=re.subn(r'(<activity\b[^>]*)>', r'\1 android:windowSoftInputMode="adjustResize">', m, count=1)
    assert n==1, 'nenhuma <activity> no manifest p/ windowSoftInputMode'
mp.write_text(m)
assert mp.read_text().count('android:name="asset_statements"')==1
assert 'android:windowSoftInputMode="adjustResize"' in mp.read_text()
print('asset_statements reescrito + windowSoftInputMode adjustResize ok')
