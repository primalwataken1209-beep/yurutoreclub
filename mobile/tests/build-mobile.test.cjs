const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const {build,PRODUCTION_CONFIRM,OFFICIAL_APP_ID}=require('../scripts/build-mobile.cjs');
const mobile=path.resolve(__dirname,'..'),root=path.resolve(mobile,'..');
const KEY='sb_publishable_TESTONLY_not_a_real_key';
const STAGING='knftduojdalnawvkbelt',PRODUCTION='eszheiabjwehcbrteqza';
function tmp(t){const d=fs.mkdtempSync(path.join(os.tmpdir(),'yt-mobile-'));t.after(()=>fs.rmSync(d,{recursive:true,force:true}));return d;}
const run=(t,o={})=>{const out=path.join(tmp(t),'www');return {out,result:build({root,mobile,out,target:'staging',env:{YT_STAGING_PUBLISHABLE_KEY:KEY},...o})};};
function files(dir,base=dir){return fs.readdirSync(dir).flatMap(n=>{const p=path.join(dir,n);return fs.statSync(p).isDirectory()?files(p,base):[path.relative(base,p).split(path.sep).join('/')];}).sort();}

test('staging is the default target and bundles everything locally',t=>{
  const {out,result}=run(t);
  assert.equal(result.target,'staging');
  const html=fs.readFileSync(path.join(out,'index.html'),'utf8');
  assert.doesNotMatch(html,/<script[^>]*src="(https?:)?\/\//);
  assert.doesNotMatch(html,/text\/babel|babel\.min\.js|cdnjs|jsdelivr/);
  assert.match(html,/viewport-fit=cover/);
  assert.match(html,new RegExp("connect-src https://"+STAGING+"\\.supabase\\.co;"));
  assert.match(html,/script-src 'self';/);
  const bundle=fs.readFileSync(path.join(out,'app.bundle.js'),'utf8');
  assert.ok(bundle.includes("'https://"+STAGING+".supabase.co'")&&bundle.includes(KEY));
  assert.ok(bundle.includes('window.YT_NATIVE.clientOptions(SUPABASE_URL)'));
  assert.ok(bundle.includes("window.YT_NATIVE.oauthSignIn(provider === 'apple' ? 'apple' : 'google')"),'one OAuth handler');
  assert.ok(bundle.includes("window.YT_NATIVE_STORAGE.whenSaved('yurutore-v6-')"),'record screen waits for the device save');
  assert.equal((bundle.match(/window\.YT_NATIVE\.appleEnabled &&/g)||[]).length,2,'Apple button on both sign-in screens, behind the flag');
  for(const rel of files(out).filter(f=>/\.(html|js|css|json)$/.test(f)))
    assert.ok(!fs.readFileSync(path.join(out,rel),'utf8').includes(PRODUCTION),'production reference in '+rel);
  const cfg=fs.readFileSync(path.join(out,'native-config.js'),'utf8');
  assert.match(cfg,/"redirectUrl":"club\.yurutore\.app:\/\/auth\/callback"/);
  assert.match(cfg,/"oauthProviders":\["google"\]/);assert.match(cfg,/"allowedExternalOrigins":\[\]/);
});
test('static files and vendored libraries are byte-identical to their sources',t=>{
  const {out}=run(t);
  const list=files(out);
  assert.ok(!list.includes('_headers')&&!list.includes('app.js'),'web-only files are not shipped');
  for(const rel of list.filter(f=>!/^(index\.html|app\.bundle\.js|native-.*|build-info\.json|vendor\/.*)$/.test(f)&&!/\/index\.html$/.test(f)))
    assert.deepEqual(fs.readFileSync(path.join(out,rel)),fs.readFileSync(path.join(root,rel)),rel);
  for(const [name,rel] of [['react.production.min.js','react/umd/react.production.min.js'],['supabase.js','@supabase/supabase-js/dist/umd/supabase.js'],['capacitor.js','@capacitor/core/dist/capacitor.js']])
    assert.deepEqual(fs.readFileSync(path.join(out,'vendor',name)),fs.readFileSync(path.join(mobile,'node_modules',rel)),name);
  assert.equal(fs.readFileSync(path.join(out,'native-bridge.js'),'utf8'),fs.readFileSync(path.join(mobile,'src','native-bridge.js'),'utf8'));
  const privacy=fs.readFileSync(path.join(out,'privacy','index.html'),'utf8');
  assert.match(privacy,/<script src="\.\.\/native-bridge\.js"><\/script>\n<script src="\.\.\/native-storage\.js"><\/script>\n<script src="\.\.\/legal\/legal\.js"><\/script>/);
});
test('the staging key must be a publishable key and nothing is written otherwise',t=>{
  for(const key of [undefined,'','sb_secret_abcdefghijklmnop','eyJhbGciOiJIUzI1NiJ9.e30.x','sb_publishable_short']){
    const out=path.join(tmp(t),'www');
    assert.throws(()=>build({root,mobile,out,target:'staging',env:key===undefined?{}:{YT_STAGING_PUBLISHABLE_KEY:key}}),/publishable key/);
    assert.equal(fs.existsSync(out),false);
  }
});
test('production output needs approval, confirmation and real app IDs',t=>{
  const out=path.join(tmp(t),'www');
  assert.throws(()=>build({root,mobile,out,target:'production',env:{}}),/release-approval/);
  assert.throws(()=>build({root,mobile,out,target:'production',approval:'x',env:{}}),/release-approval/);
  assert.throws(()=>build({root,mobile,out,target:'production',env:{YT_MOBILE_PRODUCTION_BUILD:PRODUCTION_CONFIRM}}),/release-approval/);
  for(const appId of ['club.yurutore.dev.placeholder','club.yurutore.app.staging','com.example.other'])
    assert.throws(()=>build({root,mobile,out,target:'production',approval:'x',env:{YT_MOBILE_PRODUCTION_BUILD:PRODUCTION_CONFIRM},config:{appId}}),/appId must be club\.yurutore\.app/,appId);
  assert.equal(fs.existsSync(out),false);
  // Only approval label + confirmation + the approved ID together open the production output (repository config).
  const r=build({root,mobile,out,target:'production',approval:'x',env:{YT_MOBILE_PRODUCTION_BUILD:PRODUCTION_CONFIRM}});
  assert.equal(r.supabaseUrl,'https://'+PRODUCTION+'.supabase.co');
  for(const rel of files(out).filter(f=>/\.(html|js|css|json)$/.test(f)))
    assert.ok(!fs.readFileSync(path.join(out,rel),'utf8').includes(STAGING),'staging reference in '+rel);
});
test('the approved ID in the repository does not open production by itself',t=>{
  const cfg=JSON.parse(fs.readFileSync(path.join(mobile,'capacitor.config.json'),'utf8'));
  assert.equal(cfg.appId,OFFICIAL_APP_ID);assert.equal(OFFICIAL_APP_ID,'club.yurutore.app');
  const out=path.join(tmp(t),'www');
  for(const [approval,env] of [[undefined,{}],['x',{}],[undefined,{YT_MOBILE_PRODUCTION_BUILD:PRODUCTION_CONFIRM}],
                               ['x',{YT_MOBILE_PRODUCTION_BUILD:'yes'}],['',{YT_MOBILE_PRODUCTION_BUILD:PRODUCTION_CONFIRM}]])
    assert.throws(()=>build({root,mobile,out,target:'production',approval,env}),/release-approval/,JSON.stringify([approval,env]));
  assert.equal(fs.existsSync(out),false);
  // The CLI default stays staging even with the approved ID, and staging still needs its own key.
  const {options}=require('../scripts/build-mobile.cjs');
  assert.equal(options([],{YT_MOBILE_PRODUCTION_BUILD:PRODUCTION_CONFIRM}).target,'staging');
  assert.throws(()=>build({root,mobile,out,target:'staging',env:{YT_MOBILE_PRODUCTION_BUILD:PRODUCTION_CONFIRM}}),/publishable key/);
});
test('unknown target, existing output and unsafe app ids are refused',t=>{
  const {options}=require('../scripts/build-mobile.cjs');
  assert.throws(()=>options(['--target=prod'],{}),/Unknown target/);
  assert.equal(options([],{}).target,'staging');
  const {out}=run(t);
  assert.throws(()=>build({root,mobile,out,target:'staging',env:{YT_STAGING_PUBLISHABLE_KEY:KEY}}),/already exists/);
  assert.throws(()=>run(t,{config:{appId:'Bad Id'}}),/reverse-DNS/);
});
test('native projects use the approved id and callback scheme, with no signing set up',()=>{
  const id=JSON.parse(fs.readFileSync(path.join(mobile,'capacitor.config.json'),'utf8')).appId;
  assert.equal(id,'club.yurutore.app');
  const read=rel=>fs.readFileSync(path.join(mobile,rel),'utf8');
  assert.match(read('android/app/build.gradle'),/namespace = "club\.yurutore\.app"/);
  assert.match(read('android/app/src/main/res/values/strings.xml'),/<string name="package_name">club\.yurutore\.app<\/string>/);
  assert.match(read('android/app/src/main/java/club/yurutore/app/MainActivity.java'),/^package club\.yurutore\.app;/);
  assert.equal(fs.existsSync(path.join(mobile,'android/app/src/main/java/club/yurutore/dev')),false,'old package folder removed');
  assert.equal((read('ios/App/App.xcodeproj/project.pbxproj').match(/PRODUCT_BUNDLE_IDENTIFIER = ([^;]+);/g)||[]).join('|'),
    'PRODUCT_BUNDLE_IDENTIFIER = club.yurutore.app;|PRODUCT_BUNDLE_IDENTIFIER = club.yurutore.app;');
  const gradle=read('android/app/build.gradle');
  assert.match(gradle,new RegExp('applicationId "'+id.replace(/\./g,'\\.')+'"'));
  assert.doesNotMatch(gradle,/signingConfigs|storeFile|keyAlias/);
  assert.match(read('android/app/src/main/res/values/strings.xml'),new RegExp('<string name="custom_url_scheme">'+id+'</string>'));
  const manifest=read('android/app/src/main/AndroidManifest.xml');
  assert.match(manifest,/android:scheme="@string\/custom_url_scheme" android:host="auth" android:path="\/callback"/);
  // Sessions and local records stay out of OS backup and device transfer.
  assert.match(manifest,/android:allowBackup="false"/);assert.match(manifest,/android:dataExtractionRules="@xml\/data_extraction_rules"/);
  const rules=read('android/app/src/main/res/xml/data_extraction_rules.xml');
  for(const part of ['cloud-backup','device-transfer'])assert.match(rules,new RegExp('<'+part+'>[\\s\\S]*<exclude domain="root" />[\\s\\S]*</'+part+'>'));
  const privacy=read('ios/App/App/PrivacyInfo.xcprivacy');
  assert.match(privacy,/<key>NSPrivacyTracking<\/key>\s*<false\/>/);
  // @capacitor/filesystem requires FileTimestamp with C617.1 (files inside the app container) in the app manifest.
  assert.match(privacy,/<key>NSPrivacyAccessedAPIType<\/key>\s*<string>NSPrivacyAccessedAPICategoryFileTimestamp<\/string>\s*<key>NSPrivacyAccessedAPITypeReasons<\/key>\s*<array>\s*<string>C617\.1<\/string>\s*<\/array>/);
  assert.match(fs.readFileSync(path.join(mobile,'node_modules','@capacitor','filesystem','README.md'),'utf8'),/NSPrivacyAccessedAPICategoryFileTimestamp[\s\S]{0,200}C617\.1/,'plugin still documents this requirement');
  assert.equal((read('ios/App/App.xcodeproj/project.pbxproj').match(/PrivacyInfo\.xcprivacy in Resources/g)||[]).length,2,'privacy manifest is a bundle resource');
  const pbx=read('ios/App/App.xcodeproj/project.pbxproj');
  assert.ok(pbx.split('PRODUCT_BUNDLE_IDENTIFIER = '+id+';').length>1);
  assert.doesNotMatch(pbx,/DEVELOPMENT_TEAM|PROVISIONING_PROFILE_SPECIFIER = "?[A-Za-z0-9]/);
  assert.match(read('ios/App/App/Info.plist'),new RegExp('<key>CFBundleURLSchemes</key>\\s*<array>\\s*<string>'+id.replace(/\./g,'\\.')+'</string>'));
  for(const f of ['android/app/src/main/assets/public','ios/App/App/public'])
    assert.match(read(f.startsWith('android')?'android/.gitignore':'ios/.gitignore'),new RegExp('^'+f.replace(/^(android|ios)\//,'').replace(/\//g,'\\/')+'$','m'),f+' must stay untracked');
});
// The collected data types of a PrivacyInfo plist (comments removed first): type, linked, tracking and purposes per entry.
function manifestEntries(privacy){
  const section=/<key>NSPrivacyCollectedDataTypes<\/key>\s*<array>([\s\S]*?)<\/array>\s*<\/dict>\s*<\/plist>/.exec(privacy);
  assert.ok(section,'collected data types section');
  return [...section[1].matchAll(/<dict>([\s\S]*?)<\/dict>/g)].map(m=>m[1]).map(d=>({
    type:(/<key>NSPrivacyCollectedDataType<\/key>\s*<string>([A-Za-z]+)<\/string>/.exec(d)||[])[1],
    linked:(/<key>NSPrivacyCollectedDataTypeLinked<\/key>\s*<(true|false)\/>/.exec(d)||[])[1],
    tracking:(/<key>NSPrivacyCollectedDataTypeTracking<\/key>\s*<(true|false)\/>/.exec(d)||[])[1],
    purposes:[...((/<key>NSPrivacyCollectedDataTypePurposes<\/key>\s*<array>([\s\S]*?)<\/array>/.exec(d)||[])[1]||'').matchAll(/<string>([A-Za-z]+)<\/string>/g)].map(m=>m[1])}));
}
test('iOS production manifest (release/PrivacyInfo.production.xcprivacy): 9 types, all App Functionality, linked, no tracking; staging keeps 12',()=>{
  const read=rel=>fs.readFileSync(path.join(mobile,rel),'utf8').replace(/<!--[\s\S]*?-->/g,'');
  const prod=read('release/PrivacyInfo.production.xcprivacy'),staging=read('ios/App/App/PrivacyInfo.xcprivacy');
  // The production build sends no state copy and no usage events (serverSync:false), so Health, Gameplay Content and
  // Emails or Text Messages are not collected and nothing is used for analytics (production-release-package 11-9).
  const expected=['Name','EmailAddress','UserID','PhotosorVideos','OtherUserContent','Fitness','Contacts','CoarseLocation','ProductInteraction'];
  const entries=manifestEntries(prod);
  assert.deepEqual(entries.map(e=>e.type).sort(),expected.map(k=>'NSPrivacyCollectedDataType'+k).sort(),'exactly the 9 reviewed types, once each');
  for(const e of entries){
    assert.equal(e.linked,'true',e.type+' linked');assert.equal(e.tracking,'false',e.type+' never used for tracking');
    assert.deepEqual(e.purposes,['NSPrivacyCollectedDataTypePurposeAppFunctionality'],e.type+' App Functionality only');
  }
  const stagingTypes=manifestEntries(staging).map(e=>e.type);
  assert.equal(stagingTypes.length,12,'staging keeps the 12-type manifest (it still sends the state copy and usage events)');
  for(const e of entries)assert.ok(stagingTypes.includes(e.type),e.type+' is also declared for staging (production never declares more)');
  const head=t=>t.slice(0,t.indexOf('<key>NSPrivacyCollectedDataTypes</key>')).replace(/\s+/g,'');
  assert.equal(head(prod),head(staging),'same tracking flags and required-reason APIs as staging');
});
test('iOS: only exempt (OS-provided) encryption is declared, and the privacy manifest lists exactly the reviewed data types',()=>{
  const read=rel=>fs.readFileSync(path.join(mobile,rel),'utf8').replace(/<!--[\s\S]*?-->/g,'');
  // HTTPS through the OS, Keychain (secure storage) and WebCrypto hashing for sign-in only; no own encryption code.
  const info=read('ios/App/App/Info.plist');
  assert.equal((info.match(/<key>ITSAppUsesNonExemptEncryption<\/key>/g)||[]).length,1);
  assert.match(info,/<key>ITSAppUsesNonExemptEncryption<\/key>\s*<false\/>/);
  assert.doesNotMatch(info,/ITSEncryptionExportComplianceCode/);
  const entries=manifestEntries(read('ios/App/App/PrivacyInfo.xcprivacy'));
  // Same classification as the saved Play declaration (data-declaration-decisions-20261116): nickname, account, photos,
  // posts/comments/notes/reports/chat text, activity (+suggestions), mood (+suggestions), usage events, follows, prefecture/IP region,
  // and the synced game-like progress (points, missions: Apple's guidance says game saves are Gameplay Content).
  // Not in this app manifest: device or advertising IDs (devId is the fixed label 'ios'/'android' used only as a local storage key),
  // precise location. Customer Support: the app itself sends no support data (the contact page only opens a mailto: link);
  // whether the App Store Connect label declares the support email is a separate decision, not settled by this test.
  // The Panjiro conversation (user text, reply, time) is synced while signed in: Emails or Text Messages (Work's classification).
  // Diagnostics/performance are server-side request logs, not data the app itself sends; they are App Store Connect answers only.
  const expected={Name:['AppFunctionality'],EmailAddress:['AppFunctionality'],UserID:['AppFunctionality','Analytics'],PhotosorVideos:['AppFunctionality'],
    OtherUserContent:['AppFunctionality'],Fitness:['AppFunctionality','ProductPersonalization'],Health:['AppFunctionality','ProductPersonalization'],
    EmailsOrTextMessages:['AppFunctionality'],GameplayContent:['AppFunctionality'],ProductInteraction:['Analytics'],Contacts:['AppFunctionality'],
    CoarseLocation:['AppFunctionality']};
  assert.deepEqual(entries.map(e=>e.type).sort(),Object.keys(expected).map(k=>'NSPrivacyCollectedDataType'+k).sort(),'exactly the reviewed types, once each');
  for(const e of entries){
    assert.equal(e.linked,'true',e.type+' linked');assert.equal(e.tracking,'false',e.type+' never used for tracking');
    assert.deepEqual(e.purposes,expected[e.type.replace('NSPrivacyCollectedDataType','')].map(p=>'NSPrivacyCollectedDataTypePurpose'+p),e.type+' purposes');
  }
});
test('compile CI is read-only, SHA-pinned, secret-free and unsigned',()=>{
  const yml=fs.readFileSync(path.join(root,'.github','workflows','mobile-compile.yml'),'utf8').replace(/\r\n/g,'\n').replace(/^\s*#.*$/gm,'');
  assert.match(yml,/^permissions:\n  contents: read\n/m);
  assert.doesNotMatch(yml,/secrets\.|pull_request_target|write-all|id-token|upload-artifact|deploy/i);
  const uses=[...yml.matchAll(/uses: (\S+)/g)].map(m=>m[1]);
  assert.ok(uses.length>0);for(const u of uses)assert.match(u,/@[0-9a-f]{40}$/,u);
  for(const job of yml.split(/\n  (?=[a-z-]+:\n    )/).slice(1))assert.match(job,/timeout-minutes: \d+/);
  assert.match(yml,/runs-on: ubuntu-latest/);assert.match(yml,/runs-on: macos-26/);
  assert.doesNotMatch(yml,/runs-on: .*(large|xlarge|\d+-core)/);
  assert.match(yml,/CODE_SIGNING_ALLOWED=NO/);assert.match(yml,/assembleDebug/);
  // Release AAB is built without any signing config and must be verified unsigned; no keys or archives.
  assert.match(yml,/gradlew --no-daemon bundleRelease/);assert.match(yml,/grep -q 'jar is unsigned'/);
  assert.match(yml,/bundletool-all-1\.18\.3\.jar[\s\S]*sha256sum -c -/);
  assert.doesNotMatch(yml,/assembleRelease|xcodebuild[^\n]*archive|storePassword|keyAlias|storeFile=|apksigner sign|jarsigner -keystore|android\.injected\.signing/i);
  assert.match(yml,/if grep -Eq 'signingConfigs\|storeFile' android\/app\/build\.gradle; then exit 1; fi/);
  assert.match(yml,/--target=staging/);assert.doesNotMatch(yml,/--target=production/);
});
test('repository config has no server.url and uses the approved id',()=>{
  const cfg=JSON.parse(fs.readFileSync(path.join(mobile,'capacitor.config.json'),'utf8'));
  assert.equal(cfg.server.url,undefined);assert.deepEqual(cfg.server.allowNavigation,[]);
  assert.equal(cfg.webDir,'www');assert.equal(cfg.appId,'club.yurutore.app');
  assert.equal(cfg.server.cleartext,undefined);assert.equal(cfg.android.allowMixedContent,false);
});
