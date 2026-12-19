const fs=require('fs'),assert=require('node:assert/strict');
const r=p=>fs.readFileSync('ios/App/'+p,'utf8');
const id='club.yuruippo.transferlab',conf=JSON.parse(r('App/capacitor.config.json')),project=r('App.xcodeproj/project.pbxproj');
assert.deepEqual(conf,{appId:id,appName:'Transfer Lab',webDir:'public',server:{allowNavigation:[]},packageClassList:['FilesystemPlugin']});
assert.deepEqual([...project.matchAll(/PRODUCT_BUNDLE_IDENTIFIER = ([^;]+)/g)].map(m=>m[1]),[id,id]);
assert.doesNotMatch(project,/ENTITLEMENTS|DEVELOPMENT_TEAM|PBXShellScriptBuildPhase/);
assert.doesNotMatch(r('App/Info.plist'),/URLTypes|UsageDescription|FileSharing|TransportSecurity|BackgroundModes/);
assert.doesNotMatch(r('CapApp-SPM/Package.swift'),/SecureStorage|Browser|CapacitorApp/);
assert.deepEqual(fs.readdirSync('ios/App/App/public').sort(),['bridge.js','index.html','lab.js','native-storage.js']);
assert.match(r('App/public/index.html'),/connect-src 'none'/);
for(const file of ['App/public/bridge.js','App/public/lab.js','App/public/native-storage.js','App/AppDelegate.swift','App/SceneDelegate.swift']){
 const source=r(file).replace(/^\s*\/\/.*$/gm,'');
 assert.doesNotMatch(source,/club\.yurutore\.app|supabase\.co|https?:\/\/[^\s]+\.com|\bfetch\s*\(|XMLHttpRequest|WebSocket|URLSession|UIPasteboard|SecItem/);
}
console.log('Lab configuration checks passed');
