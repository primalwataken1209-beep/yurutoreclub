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
// release/ios-production.json is in exactly one of two states:
//   unapproved - displayName and publishableKeySha256 both null (every production check refuses: tests/test_ios_release.py)
//   approved   - both set by the owner's approval commit: a production display name, and the SHA-256 of the production
//                publishable key that the reviewed source actually carries (the value itself is never stored).
// A half-filled or malformed config is refused. The guard itself (ios_release_check.load_config) is tested with fixtures.
const crypto=require('node:crypto');
function sourceKeySha(){
  const m=fs.readFileSync(path.join(root,'app.js'),'utf8').match(/^const SUPABASE_ANON_KEY='(sb_publishable_[A-Za-z0-9_-]+)';$/m);
  assert.ok(m,'the production publishable key definition is in app.js');
  return crypto.createHash('sha256').update(m[1],'utf8').digest('hex');
}
function releaseConfigState(rel,keySha){
  assert.equal(rel.appId,'club.yurutore.app');assert.equal(rel.supabaseRef,'eszheiabjwehcbrteqza');
  assert.equal(rel.displayNameCandidate,'ゆるいっぽ倶楽部','the brand name stays recorded as the candidate');
  if(rel.displayName===null&&rel.publishableKeySha256===null)return 'unapproved';
  assert.equal(typeof rel.displayName,'string','display name approved together with the key');
  assert.ok(rel.displayName===rel.displayName.trim()&&rel.displayName.length>=1&&rel.displayName.length<=30,'display name shape');
  assert.doesNotMatch(rel.displayName,/STG|STAGING|[\u0000-\u001f\u007f<>&"]/i,'no staging label or unsafe characters');
  assert.match(String(rel.publishableKeySha256),/^[0-9a-f]{64}$/,'key approved together with the name, as a lowercase SHA-256');
  assert.equal(rel.publishableKeySha256,keySha,'the approved hash is the key the reviewed source carries');
  return 'approved';
}
test('the repository keeps the staging display name; production replaces it only in a disposable checkout after approval',()=>{
  const plist=fs.readFileSync(path.join(mobile,'ios/App/App/Info.plist'),'utf8');
  assert.match(plist,/<key>CFBundleDisplayName<\/key>\s*<string>ゆるいっぽ倶楽部 STG<\/string>/);
  const rel=JSON.parse(fs.readFileSync(path.join(mobile,'release/ios-production.json'),'utf8'));
  assert.ok(['unapproved','approved'].includes(releaseConfigState(rel,sourceKeySha())));
});
test('release config states (fixtures): unapproved and fully approved are accepted; half-filled or wrong values are refused',()=>{
  const sha='c'.repeat(64);
  const base={appId:'club.yurutore.app',supabaseRef:'eszheiabjwehcbrteqza',displayNameCandidate:'ゆるいっぽ倶楽部'};
  assert.equal(releaseConfigState({...base,displayName:null,publishableKeySha256:null},sha),'unapproved');
  assert.equal(releaseConfigState({...base,displayName:'ゆるいっぽ倶楽部',publishableKeySha256:sha},sha),'approved');
  for(const bad of [{displayName:'ゆるいっぽ倶楽部',publishableKeySha256:null},{displayName:null,publishableKeySha256:sha},
    {displayName:'ゆるいっぽ倶楽部 STG',publishableKeySha256:sha},{displayName:' ゆるいっぽ倶楽部',publishableKeySha256:sha},
    {displayName:'ゆるいっぽ倶楽部',publishableKeySha256:'d'.repeat(64)},{displayName:'ゆるいっぽ倶楽部',publishableKeySha256:sha.toUpperCase()},
    {displayName:'ゆるいっぽ倶楽部',publishableKeySha256:'sb_publishable_not_a_hash'},{displayName:'',publishableKeySha256:sha},
    {displayName:'ゆるいっぽ倶楽部',publishableKeySha256:sha,appId:'other.app'},{displayName:'ゆるいっぽ倶楽部',publishableKeySha256:sha,supabaseRef:'knftduojdalnawvkbelt'}])
    assert.throws(()=>releaseConfigState({...base,...bad},sha),undefined,JSON.stringify(bad));
});
