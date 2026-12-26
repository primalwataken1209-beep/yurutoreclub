import re,sys,zipfile,hashlib
from pathlib import Path
n,archive,report=sys.argv[1:]
s=Path(report).read_text(errors='replace')
assert 'releaseRuntimeClasspath' in s and ' FAILED' not in s and 'BUILD SUCCESSFUL' in s
modules=set()
for line in s.splitlines():
    match=re.search(r'[+\\]--- ([\w.-]+:[\w.-]+):([\w.+-]+)(?: -> ([\w.+-]+))?',line)
    if match:
        name,v,selected=match.groups()
        modules.add(name+':'+(selected or v))
assert len(modules)>5
print('Runtime',n,len(modules),'groups',sorted({m.split(':')[0] for m in modules}))
print('Security-related modules',sorted(m for m in modules if re.search('crypt|cipher|ssl|bouncy|conscrypt|tink|secur|jose|jwt|ssh|sodium|spongy|boring|bitcoin|webrtc|wireguard',m,re.I)))
with zipfile.ZipFile(archive) as z:
    assert z.testzip() is None
    paths=z.namelist()
    assert not any(p.lower().endswith(('.jks','.keystore','.p12','.pem','.key','.p8')) for p in paths)
    dex=b''.join(z.read(p) for p in paths if p.endswith('.dex'))
    assert dex and b'AndroidKeyStore' in dex and b'AES/GCM/NoPadding' in dex
    js=b''.join(z.read(p) for p in paths if p.endswith('.js'))
    print('Inventory',n,'sha256',hashlib.sha256(Path(archive).read_bytes()).hexdigest(),'native',sum(p.endswith('.so') for p in paths),'wasm',sum(p.endswith('.wasm') for p in paths))
    print('DEX indicators',[x for x in ['AndroidKeyStore','AES/GCM/NoPadding','Ljavax/crypto/Cipher;','BouncyCastle','Conscrypt','google/crypto/tink','AES/CBC','RSA/','ChaCha20','libsodium','SecretKeyFactory','MessageDigest','SSLSocket'] if x.encode() in dex])
    print('JS indicators',[x for x in ['subtle.digest','subtle.importKey','subtle.verify','subtle.encrypt','subtle.decrypt','CryptoJS','AES-GCM','nacl.secretbox'] if x.encode() in js])
    print('Runtime modules fingerprint',hashlib.sha256(str(sorted(modules)).encode()).hexdigest())
