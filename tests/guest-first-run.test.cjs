const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const {JSDOM}=require('jsdom');
const {source,compile}=require('./helpers.cjs');
const compiled=compile(source);
// First-run guest trial, offline: no Supabase SDK, no network, no real account. A fake clock lets a later visit be days after the first.
const DAY=86400000,T0=new Date(2026,11,2,9,0,0).getTime();
const L={
  ja:{trial:'まずは体験してみる',room:'お部屋に遊びに行く',act:'ウォーキング',submit:'報告する ✓',home:'ホームへ戻る',share:'タイムラインに投稿する',
      later:'ニックネームや好きな運動は、あとでプロフィールから決められるよ',name:'ゆるトレ仲間',guestOnly:'体験版だから、いまは自分の記録だけに残したよ',nick:'例：ゆるパンダ'},
  en:{trial:'Just look around first',room:"Visit Panjiro's room",act:'Walking',submit:'Log it ✓',home:'Back to home',share:'Share totimeline',
      later:'You can set a nickname and favorite activities later in Profile',name:'Yurutore friend',guestOnly:'You are in trial mode, so this stayed in your own logs',nick:'e.g. Sleepy Panda'}
};
async function setup(t,{lang='ja',stored={},now=T0}={}){
  const dom=new JSDOM(fs.readFileSync('index.html','utf8'),{url:'http://offline.invalid/',runScripts:'outside-only',pretendToBeVisual:true});t.after(()=>dom.window.close());
  const w=dom.window,attempts=[],errors=[];
  for(const [k,v] of Object.entries({...stored,yurutore_language:lang}))w.localStorage.setItem(k,v);
  const clock={now};const Real=w.Date;
  class FakeDate extends Real{constructor(...a){if(a.length)super(...a);else super(clock.now);}static now(){return clock.now;}}
  w.Date=FakeDate;
  const denied=url=>{attempts.push(String(url));throw Error('No network');};
  w.fetch=denied;w.XMLHttpRequest=function(){denied('XMLHttpRequest');};w.WebSocket=function(){denied('WebSocket');};
  w.matchMedia=()=>({matches:false,addListener(){},removeListener(){},addEventListener(){},removeEventListener(){}});
  w.addEventListener('error',e=>errors.push(e.message));
  for(const [pkg,file] of [['react','react.production.min.js'],['react-dom','react-dom.production.min.js']])w.eval(fs.readFileSync(path.join(path.dirname(require.resolve(pkg+'/package.json')),'umd',file),'utf8'));
  w.eval(compiled);const settle=(ms=150)=>new Promise(r=>setTimeout(r,ms));await settle();
  const text=()=>w.document.getElementById('root').textContent;
  const norm=s=>s.replace(/\s+/g,'');
  const button=label=>[...w.document.querySelectorAll('button')].find(b=>norm(b.textContent).includes(norm(label)));
  let taps=0;
  const tap=async el=>{assert.ok(el,'tap target in: '+text().slice(0,300));taps++;el.click();await settle();};
  const guestKeys=()=>Object.keys(w.localStorage).filter(k=>k.startsWith('yurutore-v6-')&&k.endsWith('-guest'));
  const saved=()=>{const k=guestKeys();assert.equal(k.length,1,'one guest state: '+k);return JSON.parse(w.localStorage.getItem(k[0]));};
  const snapshot=()=>Object.fromEntries(Object.keys(w.localStorage).map(k=>[k,w.localStorage.getItem(k)]));
  return {w,clock,attempts,errors,settle,text,button,tap,taps:()=>taps,resetTaps:()=>{taps=0;},saved,snapshot,guestKeys};
}
// Home → saved record → Panjiro's reaction, counting taps from home.
async function recordFromHome(s,l){
  s.resetTaps();
  await s.tap(s.w.document.querySelector('.fab'));
  assert.equal(s.button(l.submit).disabled,true,'an activity is required');
  await s.tap(s.button(l.act));
  await s.tap(s.button(l.submit));
  assert.ok(s.taps()<=3,'saved within 3 taps from home: '+s.taps());
  const stage=s.w.document.querySelector('.pj-stage');assert.ok(stage,'Panjiro reaction screen shown');
  await s.settle(900);                                                   // phase 2: Panjiro's reaction lines
  assert.ok(s.w.document.querySelectorAll('.pj-line').length>0,'Panjiro reacts');
  stage.click();await s.settle();                                         // skip to the message and the buttons
  assert.ok(s.w.document.querySelector('.pj-msg').textContent.length>0,'Panjiro message');
}
for(const lang of ['ja','en']){
  const l=L[lang];
  test(`${lang}: a fresh guest reaches home with one trial tap, setup deferred, and saves a record with Panjiro's reaction`,async t=>{
    const s=await setup(t,{lang});
    assert.ok(s.button(l.trial),'welcome shows the trial button');
    assert.deepEqual(s.guestKeys().filter(k=>JSON.parse(s.w.localStorage.getItem(k)).onboard),[],'no trial profile before the tap');
    s.resetTaps();await s.tap(s.button(l.trial));
    assert.equal(s.taps(),1);
    assert.ok(s.button(l.room),'home after one tap');
    assert.equal(s.w.document.querySelector(`input[placeholder="${l.nick}"]`),null,'no nickname step');
    assert.doesNotMatch(s.text(),/STEP 1 \/ 2|STEP 2 \/ 2/,'no setup steps');
    assert.match(s.text(),new RegExp(l.later),'tells that the setup can be done later in Profile');
    const st=s.saved();
    assert.equal(st.onboard,true);assert.equal(st.user.name,l.name);assert.equal(st.user.email,'');assert.deepEqual(st.reports,[]);
    assert.equal(st.auth,'guest');
    await recordFromHome(s,l);
    const after=s.saved();
    assert.equal(after.reports.length,1);assert.equal(after.reports[0].aid,'walk');
    assert.deepEqual(after.posted||[],[],'nothing shared');
    // "Share to timeline" from the praise screen stays local for a guest: no post, no request
    await s.tap(s.button(l.share));
    assert.match(s.text(),new RegExp(l.guestOnly));
    assert.deepEqual(s.attempts,[],'no network');assert.deepEqual(s.errors,[]);
  });
  test(`${lang}: a guest returning days later goes straight home with records kept, and Panjiro welcomes the comeback`,async t=>{
    const first=await setup(t,{lang});
    await first.tap(first.button(l.trial));await recordFromHome(first,l);await first.tap(first.button(l.home));
    const visits=first.saved().visits;
    const later=await setup(t,{lang,stored:first.snapshot(),now:T0+4*DAY});  // a new app start (new session) four days later
    assert.ok(later.button(l.room),'home without the welcome or setup');
    assert.equal(later.button(l.trial),undefined,'no second trial prompt');
    const st=later.saved();
    assert.equal(st.reports.length,1);assert.equal(st.user.name,l.name);assert.equal(st.visits,visits+1,'a new day counts as a visit');
    await recordFromHome(later,l);
    assert.equal(later.saved().reports.length,2);
    assert.deepEqual(first.attempts,[]);assert.deepEqual(later.attempts,[]);assert.deepEqual(later.errors,[]);
  });
}
test('starting the trial writes only the guest state and leaves a stored account state on this device untouched',async t=>{
  const DEV='dev-guest-test',UID='00000000-0000-4000-8000-000000000abc';
  const account=JSON.stringify({auth:UID,user:{name:'Aさん',bio:'',email:''},onboard:true,reports:[{id:'r1',aid:'run',note:'',photo:null,ts:T0-DAY,fc:1}]});
  const s=await setup(t,{stored:{['yurutore-v6-'+DEV+'-'+UID]:account}});
  const before=s.snapshot();
  await s.tap(s.button(L.ja.trial));await recordFromHome(s,L.ja);
  const after=s.snapshot();
  assert.equal(after['yurutore-v6-'+DEV+'-'+UID],account,'account state unchanged');
  const changed=Object.keys(after).filter(k=>after[k]!==before[k]);
  assert.ok(changed.every(k=>!k.includes(UID)),'nothing written under the account id: '+changed);
  const st=s.saved();assert.equal(st.user.name,L.ja.name);assert.equal(st.reports.length,1,'only the guest record');
});
test('a returning guest who taps the trial button again keeps the name chosen later in Profile',async t=>{
  const first=await setup(t);await first.tap(first.button(L.ja.trial));
  const stored=first.snapshot(),k=first.guestKeys()[0],st=JSON.parse(stored[k]);
  stored[k]=JSON.stringify({...st,user:{...st.user,name:'あとで決めた名前'}});
  const again=await setup(t,{stored});
  assert.ok(again.button(L.ja.room));assert.equal(again.saved().user.name,'あとで決めた名前');
});
test('registration and login stay as they were: the auth screen still has the email form, age check and the trial link',async t=>{
  const s=await setup(t);
  await s.tap(s.button('ログイン・新規登録はこちら'));
  assert.ok(s.w.document.querySelector('input[type=password]'),'password field');
  assert.match(s.text(),/私は13歳以上です/);
  assert.ok(s.button('登録する')||s.button('新規登録'),'register button');
  await s.tap(s.button('メール設定はあとで、体験版で始める'));
  assert.ok(s.button(L.ja.room),'the trial link from the auth screen also goes straight home');
  assert.deepEqual(s.attempts,[]);
});
