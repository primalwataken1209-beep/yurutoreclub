const fs=require('fs'),path=require('path'),assert=require('assert/strict');
const src='../yuruippo-preview/mobile/',base=src+'ios/App/',app='ios/App/App/',web=app+'public/';
const read=f=>fs.readFileSync(f,'utf8'),put=(f,s)=>{fs.mkdirSync(path.dirname(f),{recursive:true});fs.writeFileSync(f,s)};
const id='club.yuruippo.transferlab';
for(const f of ['App.xcodeproj/project.pbxproj','CapApp-SPM/Package.swift','CapApp-SPM/Sources/CapApp-SPM/CapApp-SPM.swift','App/Info.plist','App/Base.lproj/Main.storyboard','App/Base.lproj/LaunchScreen.storyboard','App/Assets.xcassets/Contents.json','App/Assets.xcassets/AppIcon.appiconset/Contents.json']){
 let s=read(base+f);
 if(f.endsWith('pbxproj'))s=s.replaceAll('club.yurutore.app',id).replaceAll('MARKETING_VERSION = 1.0.1;', 'MARKETING_VERSION = 1.0;');
 if(f.endsWith('plist'))s=s.replace(/<key>CFBundleURLTypes[\s\S]*?(?=<key>CFBundleShortVersionString)/,'').replace('ゆるいっぽ倶楽部 STG','移行テスト');
 if(f.endsWith('Package.swift'))s=s.split('\n').filter(l=>!/SecureStorage|CapacitorApp|CapacitorBrowser/.test(l)).join('\n');
 put('ios/App/'+f,s);
}
put('ios/debug.xcconfig','CAPACITOR_DEBUG = NO\n');
put(app+'AppDelegate.swift',`import UIKit
@UIApplicationMain
class AppDelegate: UIResponder, UIApplicationDelegate {
    var window: UIWindow?
    func application(_ application: UIApplication, didFinishLaunchingWithOptions options: [UIApplication.LaunchOptionsKey: Any]?) -> Bool {
        guard Bundle.main.bundleIdentifier == "${id}" else { fatalError("Wrong test target") }
        return true
    }
}`);
put(app+'SceneDelegate.swift',`import UIKit
import Capacitor
class SceneDelegate: UIResponder, UIWindowSceneDelegate {
    var window: UIWindow?
    func scene(_ scene: UIScene, willConnectTo session: UISceneSession, options connectionOptions: UIScene.ConnectionOptions) {
        guard let ws = scene as? UIWindowScene, Bundle.main.bundleIdentifier == "${id}" else { return }
        window = UIWindow(windowScene: ws)
        window?.rootViewController = CAPBridgeViewController()
        window?.makeKeyAndVisible()
    }
}`);
for(const lang of ['ja','en'])put(app+lang+'.lproj/InfoPlist.strings','"CFBundleDisplayName" = "'+(lang==='ja'?'移行テスト':'Transfer Lab')+'";');
put(app+'PrivacyInfo.xcprivacy',read(base+'App/PrivacyInfo.xcprivacy').split('<key>NSPrivacyCollectedDataTypes</key>')[0]+'<key>NSPrivacyCollectedDataTypes</key><array/></dict></plist>');
put(app+'config.xml','<widget xmlns="http://www.w3.org/ns/widgets" id="'+id+'" version="1.0"/>');
put(app+'capacitor.config.json',JSON.stringify({appId:id,appName:'Transfer Lab',webDir:'public',server:{allowNavigation:[]},packageClassList:['FilesystemPlugin']},null,2));
put(web+'native-storage.js',read(src+'src/native-storage.js'));
const names=['1219-exact','1219-transfer','1219-boot','1219-legacy','1219-photo','1218-transfer-guard'];
put(web+'lab.js',`(()=>{const modules={`+names.map(n=>{const f='BR-'+n+'.cjs';return JSON.stringify('./'+f)+':function(module,require,exports){\n'+read('../claude-handoff/'+f)+'\n}'}).join(',')+`};
const cache=new Map();
function req(n){if(!Object.hasOwn(modules,n))throw Error();if(!cache.has(n)){let m={exports:{}};cache.set(n,m);modules[n](m,req,m.exports)}return cache.get(n).exports}
`+read('ui.js')+'\n})();');
put(web+'index.html',`<!doctype html><html lang="ja"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'self'; style-src 'unsafe-inline'; connect-src 'none'; base-uri 'none'; form-action 'none'"><meta name="yt-app" content="lab.js"><style>body{margin:12vh 7%;background:#eff9f5;color:#143e36;font:19px/1.65 system-ui}small{color:#296b59;font-weight:bold}button{background:#17654d;color:white;padding:1em;border:0;border-radius:16px;font:inherit}h1{font-size:30px}</style><script src="native-storage.js"></script></head><body><small>移行テスト　／　合成データ専用</small><h1>歩行1件と家具6点</h1><p id="msg">端末の保存状態を確認中です。表示が変わらない場合は中止してください。</p><button hidden>テストデータを保存</button></body></html>`);
const lock=JSON.parse(read(src+'package-lock.json')),dep=lock.packages['node_modules/@capacitor/filesystem'];
assert.equal(dep.version,'8.1.5');assert.ok(dep.integrity);
const info={name:'transfer-lab',version:'1.0.0',private:true,dependencies:{'@capacitor/filesystem':dep.version}};
put('package.json',JSON.stringify(info,null,2));
put('package-lock.json',JSON.stringify({...info,lockfileVersion:3,requires:true,packages:{'':info,'node_modules/@capacitor/filesystem':dep}},null,2));
const others=['@capacitor/core','@capacitor/synapse','tslib'];
let l=JSON.parse(read('package-lock.json'));
for(const n of others){const k='node_modules/'+n;l.packages[k]=lock.packages[k];assert.ok(l.packages[k]?.integrity)}
put('package-lock.json',JSON.stringify(l,null,2));
put(web+'bridge.js',read('bridge.js'));
put(web+'index.html',read(web+'index.html').replace('<script src="native-storage.js">','<script src="bridge.js"></script><script src="native-storage.js">'));
