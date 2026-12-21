const {test}=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const read=n=>fs.readFileSync('ios/App/App/public/'+n,'utf8');
const html=read('index.html'),scripts=Array.from(html.matchAll(/<script src="([^"]+)"/g),m=>m[1]);
function device(){
 const data=new Map([['qa-synthetic-v1','existing']]),vault=new Map();
 const calls=[];
 async function launch(mode='ok'){
  const button={disabled:true},msg={};
  const win={document:{querySelector:()=>button,getElementById:()=>msg},
   location:{protocol:'capacitor:',hostname:mode==='foreign'?'foreign.invalid':'localhost'},
   localStorage:{getItem:k=>data.get(k)??null,setItem:(k,v)=>{if(mode==='quota')throw Error();data.set(k,v)}},
   navigator:{locks:{request:(k,o,fn)=>fn(mode==='busy'?null:{})}},
   Capacitor:{isNativePlatform:()=>true,getPlatform:()=>'ios',nativePromise:async(p,n,o)=>{
    calls.push([p,n]);if(mode==='locked')throw Error();
    if(n==='exists')return {present:vault.size===1};
    if(n==='createAndSeal'){vault.set('opaque',o.text);return {blob:'opaque'}}
    if(n==='open')return {text:mode==='mismatch'?'other':vault.get(o.blob)};
    throw Error();
   }}};
  win.window=win;vm.createContext(win);
  for(const s of scripts)vm.runInContext(read(s),win);
  assert.equal(button.disabled,false);
  await Promise.all([button.onclick(),button.onclick()]);
  assert.ok(button.disabled);assert.equal(data.get('qa-synthetic-v1'),'existing');
  assert.ok(calls.every(([p,n])=>p==='AuthProofVault'&&['exists','createAndSeal','open'].includes(n)));
  return msg.textContent;
 }
 return {launch,calls,data,vault};
}
test('first save, restart, double tap',async()=>{
 const d=device();assert.match(await d.launch(),/保存しました/);assert.match(await d.launch(),/照合一致/);
 assert.deepEqual(d.calls.map(x=>x[1]),['exists','createAndSeal','open','exists','open']);
 assert.equal(d.data.get('lab-auth-proof-v1'),'opaque');
});
for(const mode of ['busy','foreign','locked','quota','missing','mismatch'])test(mode,async()=>{
 const d=device();
 if(mode==='missing'||mode==='mismatch'){await d.launch();if(mode==='missing')d.vault.clear()}
 const saved=[...d.data];assert.match(await d.launch(mode),/停止/);
 if(mode==='busy'||mode==='foreign')assert.equal(d.calls.length,0);
 if(mode==='quota'){assert.match(await d.launch(),/停止/);assert.equal(d.calls.filter(x=>x[1]==='createAndSeal').length,1)}
 assert.deepEqual([...d.data],saved);
});
for(const mode of ['wrong-user','switched','wrong-project','offline'])test(mode,async()=>{
 const id='00000000-0000-4000-8000-0000000000cc';
 const user={id},env={};vm.createContext(env);vm.runInContext(read('probe.js'),env);
 let calls=0;
 const client={supabaseUrl:mode==='wrong-project'?'other':'offline-proof',auth:{
  getSession:async()=>({data:{session:{user}}}),
  getUser:async()=>{if(mode==='switched')user.id='other';
   return {error:mode==='offline',data:{user:{id:mode==='wrong-user'?'other':id}}}}
 }};
 await assert.rejects(env.probe({client,expected:id,locks:{request:(_,o,f)=>f({})},
  storage:{getItem:()=>{calls++;return null}},vault:{exists:()=>{calls++}}}),/blocked/);
 assert.equal(calls,0);
});
