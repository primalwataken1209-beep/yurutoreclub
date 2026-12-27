import sys, json, plistlib, shutil, zipfile
from pathlib import Path
n=sys.argv[1]
root=Path('step'+n)
app='club.yurutore.roomqa'
for os,folder in [('ios','ios/App/App'),('android','android/app/src/main/assets')]:
    src=root/('www-'+os)
    dest=root/folder
    cfg=json.loads((dest/'capacitor.config.json').read_text())
    assert cfg['appId']==app and cfg['webDir']==src.name and not cfg['server'].get('url')
    assert 'offline.invalid' in (src/'native-config.js').read_text()
    assert not (src/'transfer-gate.js').exists()
    for f in src.rglob('*.html'):
        assert "connect-src 'none'" in f.read_text()
    if len(sys.argv)==2:
        shutil.copytree(src,dest/'public')
        print(n,os,'prepared')
if len(sys.argv)==2: sys.exit()
artifact=Path(sys.argv[2])
if artifact.is_dir():
    info=plistlib.loads((artifact/'Info.plist').read_bytes())
    assert info['CFBundleIdentifier']==app and str(info['CFBundleVersion'])==('3' if n=='2' else n)
    assert not (artifact/'_CodeSignature').exists()
    assert (artifact/'PrivacyInfo.xcprivacy').exists()
    os='ios'
    read=lambda name:(artifact/'public'/name).read_bytes()
else:
    z=zipfile.ZipFile(artifact)
    assert not any(x.upper().endswith(('.RSA','.EC','.DSA','.SF')) for x in z.namelist())
    assert b'android.permission.INTERNET' not in z.read('base/manifest/AndroidManifest.xml')
    assert app.encode() in z.read('base/manifest/AndroidManifest.xml')
    os='android'
    read=lambda name:z.read('base/assets/public/'+name)
src=root/('www-'+os)
files=[f for f in src.rglob('*') if f.is_file()]
for f in files:
    assert read(f.relative_to(src).as_posix())==f.read_bytes(),f.name
print('unsigned',os,n,len(files),'verified')
