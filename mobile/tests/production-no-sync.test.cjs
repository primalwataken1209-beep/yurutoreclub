// Production build only: no state copy (user_progress) and no usage events (app_events). Staging keeps both.
// jsdom on the simulated native shell (app-harness.cjs); the server is a stand-in that records requests. No network, no keys.
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const {build,PRODUCTION_CONFIRM}=require('../scripts/build-mobile.cjs');
const {launch,settle}=require('./app-harness.cjs');
const mobile=path.resolve(__dirname,'..'),root=path.resolve(mobile,'..');
const UID='00000000-0000-4000-8000-0000000000aa';
function recorder(){const calls=[];return {calls,fetch:async(url,init={})=>{const u=new URL(String(url));calls.push({path:u.pathname,method:init.method||'GET'});
  return new Response(JSON.stringify({code:'PGRST205',message:'not found'}),{status:404,headers:{'Content-Type':'application/json'}});}};}
async function sendBoth(s){
  const sb=s.w.eval('supabaseClient');
  sb.auth.getSession=()=>Promise.resolve({data:{session:{user:{id:UID}}},error:null});
  await s.w.eval('syncStateToSupabase')(UID,{reports:[{id:1,note:'x'}],mood:'ok',pandaChats:[]});
  s.w.eval('trackEvent')('app_open');await settle(300);
}
const hits=calls=>({progress:calls.filter(c=>c.path==='/rest/v1/user_progress').length,events:calls.filter(c=>c.path==='/rest/v1/app_events').length});
test('staging build (no serverSync key): the state copy and the usage event are still sent',async t=>{
  const r=recorder();const s=await launch(t,{fetch:r.fetch});await sendBoth(s);
  assert.deepEqual(hits(r.calls),{progress:1,events:1});
});
test('serverSync:false (what a production build writes): neither user_progress nor app_events is requested',async t=>{
  const r=recorder();const s=await launch(t,{fetch:r.fetch,config:{serverSync:false}});await sendBoth(s);
  assert.deepEqual(hits(r.calls),{progress:0,events:0});
});
test('only the production build writes serverSync:false; staging writes no such key; both bundles carry the same two guards',t=>{
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'yt-nosync-'));t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));
  const st=path.join(dir,'st'),pr=path.join(dir,'pr');
  build({root,mobile,out:st,target:'staging',env:{YT_STAGING_PUBLISHABLE_KEY:'sb_publishable_TESTONLY_not_a_real_key'}});
  build({root,mobile,out:pr,target:'production',approval:'x',env:{YT_MOBILE_PRODUCTION_BUILD:PRODUCTION_CONFIRM}});
  const cfg=d=>fs.readFileSync(path.join(d,'native-config.js'),'utf8'),info=d=>JSON.parse(fs.readFileSync(path.join(d,'build-info.json'),'utf8'));
  assert.match(cfg(pr),/"serverSync":false/);assert.equal(info(pr).serverSync,false);
  assert.doesNotMatch(cfg(st),/serverSync/);assert.equal('serverSync' in info(st),false);
  for(const d of [st,pr]){const b=fs.readFileSync(path.join(d,'app.bundle.js'),'utf8');
    assert.equal((b.match(/serverSync\s*===\s*false/g)||[]).length,2,d);
    assert.match(b,/from\('user_progress'\)\.upsert/);assert.match(b,/from\('app_events'\)\.insert/);}
});
