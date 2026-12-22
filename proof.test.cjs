const {test}=require('node:test'),a=require('node:assert/strict'),fs=require('fs');
const {bind}=require('./bind-staging.cjs');
const {JSDOM}=require('jsdom');
const origin='https://knftduojdalnawvkbelt.supabase.co';
const dir='ios/App/App/public/';
const files=Object.fromEntries(fs.readdirSync(dir).map(n=>[n,fs.readFileSync(dir+n,'utf8')]));
const tag=(t,s)=>require('node:crypto').createHash('sha256').update([origin,t,s].join('|')).digest('hex');
const id='00000000-0000-4000-8000-0000000000ad',email='synthetic@example.invalid';
const config={key:'sb_publishable_'+'x'.repeat(32),project:origin,emailTag:tag('email',email),uidTag:tag('uid',id)};
function unit(old=true){
 const disk=new Map([['lab-auth-proof-v1','unchanged'],['qa-synthetic-v1','unchanged'],['lab-auth-verified-v1','retained']]);
 if(old)disk.set('lab-resume-v1','untouched');
 let k,keyText,file='';
 return async function run(mode){
 const bundle=mode==='inactive'?files:bind(files,config);
 const dom=new JSDOM(bundle['index.html'],{url:'capacitor://localhost',pretendToBeVisual:true,runScripts:'outside-only'});const w=dom.window;
 const calls=[],vault=[];
 if(mode==='unexpected-loss')k=undefined;
 if(mode==='erase-file')file='';
 if(mode==='tamper')file=file.replace('walk','run');
 if(mode==='orphan')file='{"blob":"unmarked"}';
 const snapshots=[...disk];
 try{
 Object.assign(w,{TextEncoder,TextDecoder,Response,Request,Headers,AbortController,fetch:async(url,o)=>{
  calls.push([url,o.credentials,o.redirect]);
  const login=o.method==='POST';if(mode==='expire'&&calls.length===3)throw Error('expired');
  if(mode==='suspend')w.dispatchEvent(new w.Event('pagehide'));
  if(mode==='unavailable')return new Response('{"message":"offline"}',{status:400});
  const user={is_anonymous:mode==='guest',id:mode==='different'||(!login&&mode==='changed')?'other':id,email,email_confirmed_at:mode==='unconfirmed'?null:'synthetic'};
  const data=login?{user,access_token:'test-only',refresh_token:'test-only',token_type:'bearer',expires_in:3600}:user;
  return new Response(JSON.stringify(data),{headers:{'content-type':'application/json'}});
 }});
 Object.defineProperty(w,'crypto',{value:crypto});
 Object.defineProperty(w,'localStorage',{value:{getItem:n=>disk.get(n)??null,removeItem:n=>{a.match(n,/^lswt-/);disk.delete(n)},setItem:(n,v)=>{if(mode==='quota'&&n==='lab-resume-v1')throw Error('quota');disk.set(n,v)}}});
 Object.defineProperty(w.navigator,'locks',{value:mode==="busy"?{request:(_,o,f)=>f(null)}:navigator.locks});
 w.Capacitor={isNativePlatform:()=>true,getPlatform:()=>'ios',nativePromise:async(p,n,o)=>{
  vault.push(n);a.equal(p,'RenameVault');
  if(mode==='during-key')w.dispatchEvent(new w.Event('pagehide'));
  if(mode==='locked')throw Error('locked');
  if(n==='exists')return {present:!!k};
  if(n==='snapshot')return {value:mode==='readback'&&file?'damaged':file};
  if(n==='replace'){
   const phase=JSON.parse(o.value).phase;
   if(mode==='quota'||mode==='conflict'||(mode==='commit-fail'&&phase==='committed')||file!==o.before||!!k!==['committed','deleting'].includes(phase))throw Error('blocked');
   file=o.value;
   if(mode==='lost-ack')throw Error('interrupt');
   return {value:file};
  }
  if(n==='finish'){
   if(file!==o.before||JSON.parse(file).phase!=='deleting'||mode==='before-drop')throw Error('blocked');
   const b=Buffer.from(JSON.parse(file).blob,'base64');
   a.equal(Buffer.from(await crypto.subtle.decrypt({name:'AES-GCM',iv:b.subarray(0,12)},k,b.subarray(12))).toString(),o.text);
   if(mode!=='false-drop')k=undefined;
   if(mode==='after-drop')throw Error('cut');
   return {done:true};
  }
  if(n==='createAndSeal'){
   if(o.before!==file||JSON.parse(file).phase!=='preparing')throw Error('intent');
   if(k&&(mode==='other-key'||o.text!==keyText))throw Error('mismatch');
   keyText=o.text;
   if(!k)k=await crypto.subtle.generateKey({name:'AES-GCM',length:256},false,['encrypt','decrypt']);
   const iv=crypto.getRandomValues(new Uint8Array(12));
   if(mode==='after-seal')w.dispatchEvent(new w.Event('pagehide'));
   const enc=await crypto.subtle.encrypt({name:'AES-GCM',iv},k,Buffer.from(o.text));
   return {blob:Buffer.concat([iv,Buffer.from(enc)]).toString('base64')};
  }
  if(n==='open'){
   if(mode==='mismatch')return {text:'different'};
   const b=Buffer.from(o.blob,'base64');
   return {text:Buffer.from(await crypto.subtle.decrypt({name:'AES-GCM',iv:b.subarray(0,12)},k,b.subarray(12))).toString()};
  }
  throw Error('unexpected');
 }};

 Object.defineProperty(w.navigator,'language',{value:mode.startsWith('en-')?'en-US':'ja-JP'});
 const get=n=>w.document.getElementById(n);
 for(const s of w.document.scripts)require('node:vm').runInContext(bundle[s.getAttribute('src')],dom.getInternalVMContext());
 if(mode==='inactive'){a.ok(get('start').disabled&&get('password').disabled);return}
 a.equal(get('account').disabled,false);a.equal(get('password').disabled,false);get('account').value=mode==='wrongemail'?'other@example.invalid':email;
 get('password').value='synthetic-pass';
 let shown=0;
 new w.MutationObserver(()=>{
   if(get('choice').hidden)return;
   shown++;
   if(mode==='hide-choice')return w.dispatchEvent(new w.Event('pagehide'));
   if(mode==='alter-choice')file+=' ';
   const fn=get(mode.endsWith('later')?'later':'retry').onclick;fn();fn();
 }).observe(get('choice'),{attributes:true,attributeFilter:['hidden']});
 await Promise.all([get('start').onclick(),get('start').onclick()]);
 if(mode!=='ok')a.deepEqual([...disk],snapshots);
 a.equal(get('password').value,'');a.equal(get('account').value,'');
 a.equal(disk.get('lab-auth-proof-v1'),'unchanged');a.equal(disk.get('qa-synthetic-v1'),'unchanged');a.equal(disk.get('lab-auth-verified-v1'),'retained');
 a.doesNotMatch(JSON.stringify([...disk]),/synthetic-pass|@example|test-only|00000000-/);
 a.ok(calls.every(([url,c,r])=>url.startsWith(origin+'/auth/v1/')&&c==='omit'&&r==='error'));
 a.deepEqual([...disk],snapshots);a.doesNotMatch(file,/synthetic-pass|@example|test-only|00000000-/);
 return {shown,msg:get('msg').textContent,calls,vault,file,key:!!k};
 }finally{w.close()}
 };
}
test('disabled bundle',()=>unit()('inactive'));
for(const mode of ['guest','busy','during-key','wrongemail','different','unconfirmed','changed','suspend','unavailable','locked'])test(mode,async()=>{
 const x=await unit()(mode);a.match(x.msg,/停止/);a.deepEqual(x.vault,['during-key','locked'].includes(mode)?['exists']:[]);
 const steps={guest:2,busy:1,"during-key":2,wrongemail:0,different:1,unconfirmed:2,changed:2,suspend:1,unavailable:1,locked:2};a.deepEqual(x.calls.map(c=>c[0]),[origin+'/auth/v1/token?grant_type=password',origin+'/auth/v1/user'].slice(0,steps[mode]));
});
test('binding rejects extra values, wrong projects and duplicate configuration',()=>{
 const bound=bind(files,config);
 a.ok(bound['index.html'].includes('connect-src '+origin+'/auth/v1/token '+origin+'/auth/v1/user;'));
 a.ok(!bound['binding.js'].includes(email)&&!bound['binding.js'].includes(id));
 for(const patch of [{project:'https://other.invalid'},{key:'not-publishable'},{emailTag:''},{uidTag:config.emailTag},{extra:'unexpected'}])
   a.throws(()=>bind(files,{...config,...patch}));
 a.throws(()=>bind(bound,config));
});

for(const old of [true,false])test('cold restart and repeat, previous version '+old,async()=>{
 const run=unit(old),one=await run('ok');
 a.match(one.msg,/合成記録/);a.ok(one.key);a.equal(JSON.parse(one.file).phase,'committed');
 const two=await run('ok');a.match(two.msg,/復旧一致/);a.ok(!two.key);
 a.equal(two.vault.filter(n=>n==='finish').length,1);
 const final=JSON.parse(two.file);a.equal(final.phase,'done');a.equal(final.blob,null);
 a.deepEqual(final.sample,{records:['walk','stretch'],furniture:[1,2,3,4,5,6]});
 const repeat=await run('ok');a.match(repeat.msg,/復旧一致/);a.equal(repeat.file,two.file);
 a.deepEqual(repeat.vault,['exists','snapshot']);
});
for(const mode of ['before-drop','after-drop','false-drop','expire','mismatch','changed','different','unavailable','conflict','locked','busy','lost-ack']){
 test('restart after '+mode,async()=>{
  const run=unit(),one=await run('ok'),bad=await run(mode);
  a.match(bad.msg,/停止/);a.equal(bad.key,mode!=='after-drop');
  if(['before-drop','after-drop','false-drop','lost-ack'].includes(mode))a.equal(JSON.parse(bad.file).phase,'deleting');
  else a.equal(one.file,bad.file);
  if(!['before-drop','after-drop','false-drop','conflict','lost-ack'].includes(mode))a.ok(!bad.vault.includes('finish'));
  const recovered=await run('ok');a.match(recovered.msg,/復旧一致/);
  a.equal(recovered.vault.includes('finish'),bad.key);a.ok(!recovered.key);
  a.ok(!recovered.vault.includes('createAndSeal'));
 });
}
for(const mode of ['quota','readback','after-seal','lost-ack','commit-fail'])test('initial '+mode,async()=>{
 const run=unit(),bad=await run(mode);a.match(bad.msg,/停止/);
 a.equal(bad.key,['after-seal','commit-fail'].includes(mode));
 if(mode!=='quota')a.equal(JSON.parse(bad.file).phase,'preparing');
 a.ok(!bad.vault.includes('finish'));
 const next=await run('ok');a.match(next.msg,/合成記録/);
 a.equal(JSON.parse(next.file).phase,'committed');
 const done=await run('ok');a.match(done.msg,/復旧一致/);a.equal(done.key,false);
});
for(const mode of ['other-key','changed','tamper','unavailable','locked'])test('intent rejects '+mode,async()=>{
 const run=unit(),cut=await run('after-seal'),bad=await run(mode);
 a.match(bad.msg,/停止/);a.equal(bad.key,true);
 a.ok(!bad.vault.includes('finish')&&!bad.vault.includes('replace'));
 if(mode!=='tamper')a.equal(bad.file,cut.file);
});
for(const mode of ['erase-file','tamper','orphan'])test('inconsistent '+mode,async()=>{
 const run=unit();await run('ok');const bad=await run(mode);a.match(bad.msg,/停止/);
 a.ok(bad.key);a.deepEqual(bad.vault,['exists','snapshot']);
});

test('missing key before authorized cleanup must block',async()=>{
 const run=unit(),one=await run('ok'),bad=await run('unexpected-loss');
 a.match(bad.msg,/停止/);a.equal(one.file,bad.file);a.deepEqual(bad.vault,['exists','snapshot']);
});

for(const lang of ['','en-'])test('paused restart '+lang,async()=>{
 const run=unit(),one=await run(lang+'later'),two=await run(lang+'later');
 a.match(one.msg,lang?/incomplete/:/未完了/);
 a.equal(one.file,two.file);a.equal(one.key,false);a.equal(two.shown,1);
 a.deepEqual(two.vault,['exists','snapshot']);
 const retry=await run(lang+'retry');
 a.equal(retry.vault.filter(x=>x==='createAndSeal').length,1);
 a.equal(JSON.parse(retry.file).phase,'committed');
 const done=await run(lang+'retry');a.equal(done.shown,0);a.equal(done.key,false);a.equal(JSON.parse(done.file).phase,'done');
});
for(const mode of ['hide-choice','alter-choice'])test(mode,async()=>{
 const run=unit();await run('later');const bad=await run(mode);
 a.match(bad.msg,/停止/);a.ok(!bad.vault.some(n=>['replace','createAndSeal','finish'].includes(n)));
});
test('pause with key after crash',async()=>{
 const run=unit(),cut=await run('after-seal'),later=await run('later');
 a.equal(cut.file,later.file);a.equal(later.key,true);a.deepEqual(later.vault,['exists','snapshot']);
 a.equal(JSON.parse((await run('ok')).file).phase,'committed');
});
