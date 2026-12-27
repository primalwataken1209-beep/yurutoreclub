"""Read-only post-export content check. Run alongside macOS codesign verification."""
from room_ios2_guard import *
from zipfile import ZipFile
from io import BytesIO
import sys
source=base/'step2'
def inspect_ipa(ipa,ent):
 with ZipFile(ipa) as z:
  names=z.namelist()
  require(len(names)==len(set(n.casefold() for n in names)),'duplicate')
  require(all(not n.startswith('/') and '..' not in n.split('/') and chr(92) not in n for n in names),'path')
  roots={n.split('/')[1] for n in names if n.startswith('Payload/') and len(n.split('/'))>=3}
  require(len(roots)==1 and next(iter(roots)).endswith('.app'),'app count')
  prefix='Payload/'+next(iter(roots))+'/'
  require(not any(n.startswith(prefix+'PlugIns/') for n in names),'extensions')
  require(not any(n.startswith(prefix) and (n.lower().rstrip('/').endswith(('.app','.appex','.xpc')) or any(p.lower().endswith(('.app','.appex','.xpc')) for p in n[len(prefix):].split('/'))) for n in names if n!=prefix),'nested executable bundle')
  info=plistlib.loads(z.read(prefix+'Info.plist'))
  require(info.get('ITSAppUsesNonExemptEncryption') is False,'declaration')
  for name,parse in [('PrivacyInfo.xcprivacy',plistlib.loads),('capacitor.config.json',json.loads)]:
   require(parse(z.read(prefix+name))==parse((source/'ios/App/App'/name).read_bytes()),name)
  public=prefix+'public/'
  files={n[len(public):]:hashlib.sha256(z.read(n)).hexdigest() for n in names if n.startswith(public) and not n.endswith('/')}
  inspect_target(info,ent,files)
