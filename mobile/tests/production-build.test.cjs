// Real production builds (approval + confirmation given), checked for the production connection only. No signing, no network.
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const {build,PRODUCTION_CONFIRM}=require('../scripts/build-mobile.cjs');
const mobile=path.resolve(__dirname,'..'),root=path.resolve(mobile,'..');
const PROD='https://eszheiabjwehcbrteqza.supabase.co',STAGING_REF='knftduojdalnawvkbelt';
function out(t){const d=fs.mkdtempSync(path.join(os.tmpdir(),'yt-prod-'));t.after(()=>fs.rmSync(d,{recursive:true,force:true}));return path.join(d,'www');}
const prod=(t,o={})=>{const o2=out(t);build({root,mobile,out:o2,target:'production',approval:'review-only',env:{YT_MOBILE_PRODUCTION_BUILD:PRODUCTION_CONFIRM},...o});return o2;};
function walk(d,b=d){return fs.readdirSync(d).flatMap(n=>{const p=path.join(d,n);return fs.statSync(p).isDirectory()?walk(p,b):[path.relative(b,p)];});}

for(const iosEmailOnly of [false,true])test('production build '+(iosEmailOnly?'(iOS email-only)':'(default)')+': production project, CSP, config and build-info only',t=>{
  const www=prod(t,{iosEmailOnly});
  const info=JSON.parse(fs.readFileSync(path.join(www,'build-info.json'),'utf8'));
  assert.equal(info.target,'production');assert.equal(info.supabaseUrl,PROD);assert.equal(info.appId,'club.yurutore.app');
  assert.equal(info.iosEmailOnly,iosEmailOnly?true:undefined);
  const cfg=fs.readFileSync(path.join(www,'native-config.js'),'utf8');
  assert.match(cfg,/"target":"production"/);assert.ok(cfg.includes('"supabaseUrl":"'+PROD+'"'));
  assert.match(cfg,iosEmailOnly?/"oauthProviders":\[\],.*"iosEmailOnly":true/:/"oauthProviders":\["google"\]/);
  const csp=/<meta http-equiv="Content-Security-Policy" content="([^"]+)"/.exec(fs.readFileSync(path.join(www,'index.html'),'utf8'))[1];
  assert.deepEqual(csp.split(';').map(s=>s.trim()).filter(s=>s.startsWith('connect-src')),['connect-src '+PROD]);
  assert.ok(fs.readFileSync(path.join(www,'app.bundle.js'),'utf8').includes(PROD));
  for(const rel of walk(www).filter(f=>/\.(html|js|css|json)$/.test(f)))
    assert.equal(fs.readFileSync(path.join(www,rel),'utf8').includes(STAGING_REF),false,'staging reference in '+rel);
});
test('production still needs the approval label and confirmation (also with --ios-email-only)',t=>{
  const o=out(t);
  for(const env of [{},{YT_MOBILE_PRODUCTION_BUILD:'yes'}])
    assert.throws(()=>build({root,mobile,out:o,target:'production',approval:'x',iosEmailOnly:true,env}),/release-approval/);
  assert.throws(()=>build({root,mobile,out:o,target:'production',iosEmailOnly:true,env:{YT_MOBILE_PRODUCTION_BUILD:PRODUCTION_CONFIRM}}),/release-approval/);
  assert.equal(fs.existsSync(o),false);
});
test('the repository keeps the staging display name; production replaces it only in a disposable checkout after approval',()=>{
  const plist=fs.readFileSync(path.join(mobile,'ios/App/App/Info.plist'),'utf8');
  assert.match(plist,/<key>CFBundleDisplayName<\/key>\s*<string>ゆるトレ倶楽部 STG<\/string>/);
  const rel=JSON.parse(fs.readFileSync(path.join(mobile,'release/ios-production.json'),'utf8'));
  assert.equal(rel.displayName,null,'no production name until the owner approves it');
  assert.equal(rel.displayNameCandidate,'ゆるトレ倶楽部','the brand name is a candidate only');
  assert.equal(rel.publishableKeySha256,null,'no production key until it is approved (stored as SHA-256 only)');
  assert.equal(rel.appId,'club.yurutore.app');assert.equal(rel.supabaseRef,'eszheiabjwehcbrteqza');
});
