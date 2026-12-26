import pathlib,subprocess,sys
root=pathlib.Path("android/app/src/main")
# Icone real em todos os tamanhos (legacy + adaptive foreground)
sizes={"mdpi":48,"hdpi":72,"xhdpi":96,"xxhdpi":144,"xxxhdpi":192}
fg={"mdpi":108,"hdpi":162,"xhdpi":216,"xxhdpi":324,"xxxhdpi":432}
src="resources/icon.png"
for d,px in sizes.items():
    out=root/"res"/("mipmap-"+d); out.mkdir(parents=True,exist_ok=True)
    for name in ["ic_launcher.png","ic_launcher_round.png"]:
        subprocess.check_call(["convert",src,"-resize",str(px)+"x"+str(px)+"!",str(out/name)])
    f=fg[d]; inner=int(f*0.72)
    subprocess.check_call(["convert",src,"-resize",str(inner)+"x"+str(inner)+"!","-gravity","center","-background","none","-extent",str(f)+"x"+str(f),str(out/"ic_launcher_foreground.png")])
print("icones ok")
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
