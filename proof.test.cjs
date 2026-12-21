const {test}=require('node:test'),a=require('node:assert/strict'),fs=require('fs');
const {bind}=require('./bind-staging.cjs');
const {JSDOM}=require('jsdom');
const origin='https://knftduojdalnawvkbelt.supabase.co';
const dir='ios/App/App/public/';
const files=Object.fromEntries(fs.readdirSync(dir).map(n=>[n,fs.readFileSync(dir+n,'utf8')]));
const tag=(t,s)=>require('node:crypto').createHash('sha256').update([origin,t,s].join('|')).digest('hex');
const id='00000000-0000-4000-8000-0000000000ad',email='synthetic@example.invalid';
const config={key:'sb_publishable_'+'x'.repeat(32),project:origin,emailTag:tag('email',email),uidTag:tag('uid',id)};
function unit(){
 const disk=new Map([['lab-auth-proof-v1','unchanged'],['qa-synthetic-v1','unchanged'],['lab-auth-verified-v1','retained']]);
 let k,digest;
 return async function run(mode){
 const bundle=mode==='inactive'?files:bind(files,config);
 const dom=new JSDOM(bundle['index.html'],{url:'capacitor://localhost',pretendToBeVisual:true,runScripts:'outside-only'});const w=dom.window;
 const calls=[],vault=[];
 if(mode==='lost-key')k=undefined;
 const snapshots=[...disk];
 try{
 Object.assign(w,{TextEncoder,TextDecoder,Response,Request,Headers,AbortController,fetch:async(url,o)=>{
  calls.push([url,o.credentials,o.redirect]);
  const login=o.method==='POST';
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
  if(n==='createAndSeal'||n==='resumeSeal'){
   const h=require('crypto').createHash('sha256').update(o.text).digest('hex');
   if(n==='resumeSeal'){
    if(mode==='conflict'||digest!==h)throw Error('blocked');
   }else{
    digest=h;
   a.equal(k,undefined);k=await crypto.subtle.generateKey({name:'AES-GCM',length:256},false,['encrypt','decrypt']);
   }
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

 const get=n=>w.document.getElementById(n);
 for(const s of w.document.scripts)require('node:vm').runInContext(bundle[s.getAttribute('src')],dom.getInternalVMContext());
 if(mode==='inactive'){a.ok(get('start').disabled&&get('password').disabled);return}
 a.equal(get('account').disabled,false);a.equal(get('password').disabled,false);get('account').value=mode==='wrongemail'?'other@example.invalid':email;
 get('password').value='synthetic-pass';
 await Promise.all([get('start').onclick(),get('start').onclick()]);
 if(mode!=='ok')a.deepEqual([...disk],snapshots);
 a.equal(get('password').value,'');a.equal(get('account').value,'');
 a.equal(disk.get('lab-auth-proof-v1'),'unchanged');a.equal(disk.get('qa-synthetic-v1'),'unchanged');a.equal(disk.get('lab-auth-verified-v1'),'retained');
 a.doesNotMatch(JSON.stringify([...disk]),/synthetic-pass|@example|test-only|00000000-/);
 a.ok(calls.every(([url,c,r])=>url.startsWith(origin+'/auth/v1/')&&c==='omit'&&r==='error'));
 return {msg:get('msg').textContent,calls,vault};
 }finally{w.close()}
 };
}
test('real SDK, simulated transport, encrypted cold restart',async()=>{
 const run=unit(),x=await run('ok');a.match(x.msg,/中断試験/);a.equal(x.calls.length,2);a.deepEqual(x.vault,['exists','createAndSeal','open']);
 const bad=await run('changed');a.deepEqual(bad.vault,[]);
 const retry=await run('ok');a.match(retry.msg,/保存完了/);a.deepEqual(retry.vault,['exists','resumeSeal','open']);
 const z=await run('ok');a.match(z.msg,/復旧一致/);a.deepEqual(z.vault,['exists','open']);a.equal(z.calls.length,2);
});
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
for(const mode of ['after-seal','quota','conflict'])test('key without record '+mode,async()=>{
 const run=unit();if(mode!=='after-seal')a.match((await run('ok')).msg,/中断試験/);const x=await run(mode);a.match(x.msg,/停止/);
 a.deepEqual(x.vault,mode==='after-seal'?['exists','createAndSeal']:mode==='conflict'?['exists','resumeSeal']:['exists','resumeSeal','open']);
 const y=await run('ok');a.match(y.msg,/保存完了/);a.deepEqual(y.vault,['exists','resumeSeal','open']);
});
for(const mode of ['lost-key','mismatch'])test('record recovery '+mode,async()=>{
 const run=unit();a.match((await run('ok')).msg,/中断試験/);a.match((await run('ok')).msg,/保存完了/);
 const x=await run(mode);a.match(x.msg,/停止/);
 a.deepEqual(x.vault,mode==='lost-key'?['exists']:['exists','open']);
});
