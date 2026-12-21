const fs=require('fs'),assert=require('node:assert/strict');
const r=p=>fs.readFileSync('ios/App/'+p,'utf8');
const id='club.yuruippo.transferlab',conf=JSON.parse(r('App/capacitor.config.json')),project=r('App.xcodeproj/project.pbxproj');
assert.deepEqual(conf,{appId:id,appName:'Transfer Lab',webDir:'public',server:{allowNavigation:[]},packageClassList:['FilesystemPlugin']});
assert.deepEqual([...project.matchAll(/PRODUCT_BUNDLE_IDENTIFIER = ([^;]+)/g)].map(m=>m[1]),[id,id]);
assert.doesNotMatch(project,/ENTITLEMENTS|DEVELOPMENT_TEAM|PBXShellScriptBuildPhase/);
assert.doesNotMatch(r('App/Info.plist'),/URLTypes|UsageDescription|FileSharing|TransportSecurity|BackgroundModes/);
assert.doesNotMatch(r('CapApp-SPM/Package.swift'),/SecureStorage|Browser|CapacitorApp/);
assert.deepEqual(fs.readdirSync('ios/App/App/public').sort(),['bridge.js','index.html','lab.js','probe.js']);
assert.match(r('App/public/index.html'),/connect-src 'none'/);
for(const file of ['App/public/bridge.js','App/public/lab.js','App/public/probe.js','App/AppDelegate.swift','App/SceneDelegate.swift']){
 const source=r(file).replace(/^\s*\/\/.*$/gm,'');
 assert.doesNotMatch(source,/club\.yurutore\.app|supabase\.co|https?:\/\/[^\s]+\.com|\bfetch\s*\(|XMLHttpRequest|WebSocket|URLSession|UIPasteboard|SecItem/);
}



assert.equal((project.match(/-DTRANSFER_LAB/g)||[]).length,2);
assert.match(r('App/SceneDelegate.swift'),/registerPluginInstance\(AuthProofVaultPlugin\(\)\)/);
assert.match(r('App/AuthProofVault.swift'),/kSecAttrAccessibleWhenUnlockedThisDeviceOnly/);
assert.match(r('App/AuthProofVaultPlugin.swift'),/club\.yuruippo\.transferlab/);
assert.doesNotMatch(r('App/public/index.html'),/src="native-storage/);
assert.match(r('App/public/probe.js'),/locks.request/);

// Check the actual App target graph; Xcode comments are not file paths.
function verifySources(input) {
 const clean=input.replace(/\/\*[\s\S]*?\*\//g,'');
 const nodes=new Map();
 for(const [,id,body] of clean.matchAll(/^\s*([A-F0-9]{24})\s*=\s*\{\s*(isa\s*=\s*[^{}]+?)\};/gm)){
  assert.ok(!nodes.has(id),'duplicate object '+id);
  nodes.set(id,body);
 }
 function one(pattern){
  const hits=[...nodes].filter(([,b])=>pattern.test(b));
  assert.equal(hits.length,1,String(pattern));return hits[0];
 }
 function list(body,field){
  return body.split(field+' = (')[1].split(');')[0].split(',').map(s=>s.trim()).filter(Boolean);
 }
 const [,target]=one(/isa = PBXNativeTarget;[\s\S]*?name = App;/);
 const [phase,body]=one(/isa = PBXSourcesBuildPhase;/);
 assert.ok(list(target,'buildPhases').includes(phase));
 const [,group]=one(/isa = PBXGroup;[\s\S]*?path = App;/);
 const children=list(group,'children');
 const actual=list(body,'files').map(id=>{
  const build=nodes.get(id)||'';
  assert.match(build,/isa = PBXBuildFile;/);
  const ref=build.match(/fileRef = ([A-F0-9]{24})\s*;/)?.[1];
  assert.equal(children.filter(x=>x===ref).length,1,'missing or duplicate App reference');
  const file=nodes.get(ref)||'';
  assert.match(file,/isa = PBXFileReference;.*lastKnownFileType = sourcecode.swift;.*sourceTree = "<group>";/);
  const name=file.match(/path = (\w+\.swift);/)?.[1];
  assert.ok(fs.readdirSync('ios/App/App').includes(name),'missing Swift source '+name);
  return name;
 });
 assert.deepEqual(actual.sort(),['AppDelegate.swift','AuthProofVault.swift','AuthProofVaultPlugin.swift','SceneDelegate.swift']);
}
verifySources(project);
function verifyVault(swift, js) {
 const names=['exists','createAndSeal','open'];
 assert.match(swift,/public let jsName = "AuthProofVault"/);
 assert.match(js,/nativePromise\('AuthProofVault',n,o\)/);
 const list=swift.match(/public let pluginMethods:\s*\[CAPPluginMethod\]\s*=\s*\[([^\]]*)\]/);
 assert.ok(list,'Explicit nonoptional Capacitor method array required');
 const entries=names.map(n=>'CAPPluginMethod(name:"'+n+'",returnType:CAPPluginReturnPromise)');
 assert.equal(list[1].replace(/\s/g,''),entries.join(','));
 assert.deepEqual([...swift.matchAll(/@objc func (\w+)\(_ call: CAPPluginCall\)/g)].map(m=>m[1]),names);
 assert.deepEqual([...js.matchAll(/\bcall\('(\w+)'/g)].map(m=>m[1]),names);
}
verifyVault(r('App/AuthProofVaultPlugin.swift'),r('App/public/bridge.js'));

assert.doesNotMatch(r('App/Info.plist'),/UISceneStoryboardFile|UIMainStoryboardFile/);
console.log('Lab configuration checks passed');
const vault=r('App/AuthProofVault.swift'),plugin=r('App/AuthProofVaultPlugin.swift');
assert.equal((project.match(/-DAUTH_PROOF/g)||[]).length,2);
assert.match(vault,/club\.yuruippo\.transferlab\.auth-proof\.v1/);
assert.match(vault,/auth-proof-key-v1/);
assert.doesNotMatch(vault+plugin,/SecItemDelete|SecItemUpdate|LabVault|synthetic-journal-key|transfer-journal/);
assert.doesNotMatch(r('App/public/index.html'),/<input|<form|https?:/i);
assert.match(r('App/public/index.html'),/probe\.js.*bridge\.js.*lab\.js/);
for(const f of ['lab.js','bridge.js','probe.js']){
 assert.doesNotMatch(r('App/public/'+f),/qa-synthetic-v1|removeItem|\.clear\(|sendBeacon|https?:|\.drop\(/);
}
