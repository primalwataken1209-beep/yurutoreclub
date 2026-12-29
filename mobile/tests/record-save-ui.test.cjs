const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const {JSDOM,ResourceLoader}=require('jsdom');
const {fakeFilesystem,installNative,installCoreStub,CORE_STUB}=require('./fakes.cjs');
const {launch,staging,settle}=require('./app-harness.cjs');
// The whole built app on a simulated Android shell, started as a trial user.
async function app(t,fsys,config){
  const s=await launch(t,{fsys,config});
  await s.click('登録せずに体験する');
  assert.ok(!s.button('登録せずに体験する'));
  assert.ok(s.button('お部屋に遊びに行く'),'trial home reached');
  // Inject write failures only after the new guest has a committed baseline.
  for(let i=0;i<40&&!saved(fsys)?.onboard;i++)await settle(100);
  assert.ok(saved(fsys)?.onboard,'initial guest committed');
  const record=async()=>{s.w.document.querySelector('.fab').click();await settle();await s.click('ランニング');await s.click('報告する ✓');};
  return {...s,record};
}
const saved=fsys=>{const f=[...fsys.files.entries()].filter(([k])=>/yt-records-[ab]\.json$/.test(k)).map(([,v])=>JSON.parse(v)).sort((a,b)=>b.gen-a.gen)[0];
  const key=f&&Object.keys(f.keys).find(k=>k.startsWith('yurutore-v6-')&&k.endsWith('-guest'));return key?JSON.parse(f.keys[key]):null;};

test('the app starts when head scripts run before the body exists, as in a WebView',async t=>{
  // jsdom loads external scripts after parsing, which hid a bug once: inline them so they run in <head>.
  const out=staging(),fsys=fakeFilesystem(),log={open:[],close:0,minimized:0,listeners:{}};
  let html=fs.readFileSync(path.join(out,'index.html'),'utf8');
  html=html.replace(/<script src="([^"]+)"><\/script>/g,(m,src)=>{
    const code=src==='vendor/capacitor.js'?CORE_STUB:fs.readFileSync(path.join(out,src),'utf8');
    assert.ok(!/<\/script/i.test(code),src);return '<script>'+code+'</script>';});
  class Bundle extends ResourceLoader{fetch(url){const u=new URL(url);
    return u.origin==='https://localhost'?Promise.resolve(fs.readFileSync(path.join(out,u.pathname))):null;}}
  let rootAtStorage;
  const dom=new JSDOM(html,{url:'https://localhost/',runScripts:'dangerously',resources:new Bundle(),pretendToBeVisual:true,
    beforeParse(w){
      Object.defineProperty(w,'crypto',{value:require('node:crypto').webcrypto});w.TextEncoder=TextEncoder;
      w.localStorage.setItem('yurutore_language','ja');w.fetch=()=>Promise.reject(new Error('offline'));
      w.matchMedia=()=>({matches:false,addListener(){},removeListener(){},addEventListener(){},removeEventListener(){}});
      installNative(w,{platform:'android',fsys,log});installCoreStub(w);
      const reg=w.Capacitor.registerPlugin;w.Capacitor.registerPlugin=n=>{rootAtStorage=!!w.document.getElementById('root');return reg(n);};
    }});
  t.after(()=>dom.window.close());
  for(let i=0;i<60&&!dom.window.document.querySelector('#root button');i++)await settle(100);
  assert.equal(rootAtStorage,false,'storage ran before #root existed');
  assert.ok([...dom.window.document.querySelectorAll('button')].some(b=>b.textContent.includes('登録せずに体験する')),'app started');
  assert.ok(fsys.calls.some(c=>c[0]==='read'),'native storage active');
});
test('the praise screen appears only after the record is committed to the device file',async t=>{
  const fsys=fakeFilesystem();const s=await app(t,fsys);
  await s.record();
  for(let i=0;i<30&&!s.w.document.querySelector('.pj-stage');i++)await settle(100);
  assert.ok(s.w.document.querySelector('.pj-stage'),'praised');
  const st=saved(fsys);assert.equal(st.reports.length,1);assert.equal(st.reports[0].aid,'run');
  assert.deepEqual(s.errors,[]);assert.deepEqual(s.remote,[]);
});
const appState=s=>{const k=Object.keys(s.w.localStorage).find(k=>k.startsWith('yurutore-v6-')&&k.endsWith('-guest'));return JSON.parse(s.w.localStorage.getItem(k));};
const praised=async s=>{for(let i=0;i<30&&!s.w.document.querySelector('.pj-stage');i++)await settle(100);return !!s.w.document.querySelector('.pj-stage');};
test('Work 0e4d5f8 scenario: submitting the same record again after a failed save keeps one record and praises once',async t=>{
  const fsys=fakeFilesystem();const s=await app(t,fsys);
  fsys.fail.write=true;await s.record();await settle(1500);
  assert.equal(!!s.w.document.querySelector('.pj-stage'),false);assert.equal(appState(s).reports.length,1);
  fsys.fail.write=false;await s.record();   // the same activity, entered again by the user
  assert.ok(await praised(s),'praised once the retry is committed');
  assert.equal(appState(s).reports.length,1,'no second record in the app');
  assert.equal(saved(fsys).reports.length,1,'exactly one record committed');assert.equal(saved(fsys).reports[0].aid,'run');
  s.w.document.querySelector('.pj-stage').click();await settle();await s.click('ホームへ戻る');await settle(800);
  assert.equal(!!s.w.document.querySelector('.pj-stage'),false,'praise shown once, not queued twice');
});
// Deterministic race: storage recovers and an unrelated app write (Panjiro's talk log) is committed while the user
// has the record sheet open again for the failed record. That commit saves the pending record and shows "saved",
// but the entry was started as its retry, so it must still replace it: one record, praised once.
const commitUnrelated=async(s,fsys)=>{
  const gen=s.w.YT_NATIVE_STORAGE.status().gen;
  s.w.localStorage.setItem('yurutore_room_talklog_v1_guest',JSON.stringify([{text:'race',ts:Date.now()}]));
  for(let i=0;i<30&&s.w.YT_NATIVE_STORAGE.status().gen===gen;i++)await settle(50);
  assert.ok(s.w.YT_NATIVE_STORAGE.status().gen>gen,'the unrelated write was committed');
  assert.equal(saved(fsys).reports.length,1,'that commit saved the pending record');
  assert.ok(s.w.document.getElementById('yt-native-save-ok'),'the user is told it was saved');
};
test('a save committed by an unrelated write while the retry sheet is open still counts the entry as the retry',async t=>{
  const fsys=fakeFilesystem();const s=await app(t,fsys);
  fsys.fail.write=true;await s.record();await settle(1500);
  assert.equal(!!s.w.document.querySelector('.pj-stage'),false);assert.ok(s.w.document.getElementById('yt-native-save-error'));
  fsys.fail.write=false;
  s.w.document.querySelector('.fab').click();await settle();          // the user starts entering it again while it is pending
  await commitUnrelated(s,fsys);                                        // ... and another save commits it meanwhile
  await s.click('ランニング');await s.click('報告する ✓');
  assert.ok(await praised(s),'praised once the retry is committed');
  assert.equal(appState(s).reports.length,1,'no second record in the app');
  for(let i=0;i<30&&saved(fsys).reports[0].id!==appState(s).reports[0].id;i++)await settle(50);
  assert.equal(saved(fsys).reports.length,1,'exactly one record committed');assert.equal(saved(fsys).reports[0].id,appState(s).reports[0].id);
});
test('once an unrelated write has committed the pending record, a sheet opened afterwards records the same activity as a new record',async t=>{
  const fsys=fakeFilesystem();const s=await app(t,fsys);
  fsys.fail.write=true;await s.record();await settle(1500);
  fsys.fail.write=false;await commitUnrelated(s,fsys);                 // saved and told so before the sheet is opened again
  await s.record();
  assert.ok(await praised(s));
  assert.deepEqual(appState(s).reports.map(r=>r.aid),['run','run']);
  for(let i=0;i<30&&saved(fsys).reports.length<2;i++)await settle(50);
  assert.equal(saved(fsys).reports.length,2);
});
// What the sheet holds must not outlive that sheet: no stale record id after a cancel, for another activity, or from another account.
const ids=s=>appState(s).reports.map(r=>r.id);
test('a retry sheet that was cancelled does not hold the record later: reopened after the commit, the same activity is a new record',async t=>{
  const fsys=fakeFilesystem();const s=await app(t,fsys);
  fsys.fail.write=true;await s.record();await settle(1500);
  const first=ids(s)[0];
  fsys.fail.write=false;
  s.w.document.querySelector('.fab').click();await settle();await s.click('やめる');   // opened while pending, then cancelled
  assert.equal(s.w.document.querySelector('.sheet'),null);
  await commitUnrelated(s,fsys);
  await s.record();assert.ok(await praised(s));
  assert.equal(ids(s).length,2);assert.equal(ids(s)[0],first,'the saved record is kept');assert.notEqual(ids(s)[1],first);
  for(let i=0;i<30&&saved(fsys).reports.length<2;i++)await settle(50);
  assert.deepEqual(saved(fsys).reports.map(r=>r.id),ids(s));
});
test('another activity entered in a sheet that holds the pending record is a new record and keeps the held one',async t=>{
  const fsys=fakeFilesystem();const s=await app(t,fsys);
  fsys.fail.write=true;await s.record();await settle(1500);
  const first=ids(s)[0];
  fsys.fail.write=false;
  s.w.document.querySelector('.fab').click();await settle();
  await commitUnrelated(s,fsys);
  await s.click('ストレッチ');await s.click('報告する ✓');assert.ok(await praised(s));
  assert.deepEqual(appState(s).reports.map(r=>r.aid),['run','stretch']);assert.equal(ids(s)[0],first);
  for(let i=0;i<30&&saved(fsys).reports.length<2;i++)await settle(50);
  assert.deepEqual(saved(fsys).reports.map(r=>r.id),ids(s));
});
test('a pending mark left by another account (its record id is not in this state) never removes or reuses a record here',async t=>{
  const fsys=fakeFilesystem();const s=await app(t,fsys);
  await s.record();assert.ok(await praised(s));
  s.w.document.querySelector('.pj-stage').click();await settle();await s.click('ホームへ戻る');await settle(300);
  const mine=ids(s);assert.equal(mine.length,1);
  s.w.YT_NATIVE_STORAGE.markPending({id:'r-other-account',aid:'run',note:'',photo:null});   // as if left over after an account switch
  await s.record();assert.ok(await praised(s));
  const now=ids(s);
  assert.equal(now.length,2);assert.equal(now[0],mine[0],'this account\'s record is kept');
  assert.ok(!now.includes('r-other-account'),'the other account\'s id is not used');
  for(let i=0;i<30&&saved(fsys).reports.length<2;i++)await settle(50);
  assert.deepEqual(saved(fsys).reports.map(r=>r.id),now);
});
test('resubmitting while the device is still failing does not add records either',async t=>{
  const fsys=fakeFilesystem();const s=await app(t,fsys,{saveRetryMs:500,saveWaitMs:1200});
  fsys.fail.write=true;await s.record();await settle(1500);await s.record();await settle(1500);
  assert.equal(appState(s).reports.length,1);assert.equal(saved(fsys).reports.length,0);
  assert.equal(!!s.w.document.querySelector('.pj-stage'),false);
  fsys.fail.write=false;
  for(let i=0;i<30&&saved(fsys).reports.length===0;i++)await settle(100);
  assert.equal(saved(fsys).reports.length,1);
});
test('a different activity recorded after a failed save is a new record',async t=>{
  const fsys=fakeFilesystem();const s=await app(t,fsys);
  fsys.fail.write=true;await s.record();await settle(1500);
  fsys.fail.write=false;
  s.w.document.querySelector('.fab').click();await settle();await s.click('ストレッチ');await s.click('報告する ✓');
  assert.ok(await praised(s));
  assert.deepEqual(appState(s).reports.map(r=>r.aid),['run','stretch']);
  assert.deepEqual(saved(fsys).reports.map(r=>r.aid),['run','stretch']);
});
test('a failed device save is pending, not praised, and the automatic retry saves that one record once',async t=>{
  const fsys=fakeFilesystem();const s=await app(t,fsys,{saveRetryMs:400,saveWaitMs:1200});
  fsys.fail.write=true;
  await s.record();await settle(1500);
  assert.equal(!!s.w.document.querySelector('.pj-stage'),false,'no praise screen');
  const pending=s.w.document.getElementById('yt-native-save-error').textContent;
  assert.match(pending,/まだ完了していません/);assert.match(pending,/もう一度記録する必要はありません/);
  assert.equal(saved(fsys).reports.length,0,'the new record is not in the committed copy yet');
  // Storage recovers: the retry commits the pending record without the user entering it again.
  fsys.fail.write=false;
  for(let i=0;i<30&&saved(fsys).reports.length===0;i++)await settle(100);
  assert.equal(saved(fsys).reports.length,1,'exactly one record after failure and automatic retry');
  assert.equal(!!s.w.document.getElementById('yt-native-save-error'),false);
  assert.equal(s.w.document.getElementById('yt-native-save-ok').getAttribute('role'),'status');
  assert.match(s.w.document.getElementById('yt-native-save-ok').textContent,/保存しました/);
  assert.equal(!!s.w.document.querySelector('.pj-stage'),false,'the retried record is not praised a second time');
  // A new, separate record afterwards is saved and praised normally.
  await s.record();
  for(let i=0;i<30&&!s.w.document.querySelector('.pj-stage');i++)await settle(100);
  assert.ok(s.w.document.querySelector('.pj-stage'));assert.equal(saved(fsys).reports.length,2);
});
test('one tap trial survives restart with the same guest and one saved record',async t=>{
  const fsys=fakeFilesystem(),first=await app(t,fsys);
  await first.record();
  assert.ok(await praised(first));
  const before=saved(fsys);
  assert.equal(before.auth,'guest');
  assert.equal(before.onboard,true);
  assert.ok(before.user.name.trim());
  assert.equal(before.user.email,'');
  assert.equal(before.reports.length,1);
  first.w.close();
  const again=await launch(t,{fsys});
  if(again.button('登録せずに体験する'))await again.click('登録せずに体験する');
  assert.ok(again.w.document.querySelector('.fab'));
  const after=appState(again);
  assert.equal(after.user.name,before.user.name);
  assert.deepEqual(after.reports,before.reports);
  assert.deepEqual(again.errors,[]);
  assert.deepEqual(again.remote,[]);
});
