const fs=require('fs'),assert=require('assert/strict'),test=require('node:test');
const {JSDOM,ResourceLoader}=require('../store-candidate-20261031/source/mobile/node_modules/jsdom');
const {fakeFilesystem}=require('../yuruippo-preview/mobile/tests/fakes.cjs');
const root='ios/App/App/public/',read=n=>fs.readFileSync(root+n,'utf8');
async function open(t,disk,platform='ios',existing={}){
 const requests=[];
 class Local extends ResourceLoader{fetch(url){requests.push(url);assert.ok(['https://localhost/bridge.js','https://localhost/native-storage.js','https://localhost/lab.js'].includes(url));return Promise.resolve(Buffer.from(read(url.split('/').pop())))}}
 const dom=new JSDOM(read('index.html'),{url:'https://localhost/',runScripts:'dangerously',resources:new Local(),beforeParse(w){
 Object.defineProperty(w,'crypto',{value:crypto});Object.assign(w,{TextEncoder,TextDecoder,Capacitor:{isNativePlatform:()=>true,getPlatform:()=>platform,nativePromise:(n,m,args)=>{assert.equal(n,'Filesystem');return disk[m](args)}}});
 Object.assign(w.localStorage,existing)
 }});
 const w=dom.window;t.after(()=>w.close());const msg=()=>w.document.querySelector('p').textContent;
 const btn=w.document.querySelector('button');
 for(let i=0;i<80&&msg().includes('確認中');i++)await new Promise(r=>setTimeout(r,20));
 assert.equal(requests.length,3);return {msg,btn,w}
}
async function save(t,d){
 const x=await open(t,d);assert.equal(x.btn.hidden,false);await x.btn.onclick();return x
}
test('save then cold launch from disk alone',async t=>{
 const d=fakeFilesystem(),x=await save(t,d);assert.match(x.msg(),/保存完了/);
 const data=JSON.stringify([...d.files]);x.w.close();d.files.clear();
 const y=await open(t,fakeFilesystem(new Map(JSON.parse(data))));
 assert.match(y.msg(),/再起動後の照合一致/);assert.ok(y.btn.hidden);
});
test('missing file despite intact cache stops',async t=>{
 const x=await save(t,fakeFilesystem());assert.match(x.msg(),/保存完了/);
 const y=await open(t,fakeFilesystem(),'ios',{...x.w.localStorage});assert.match(y.msg(),/停止/);
});
test('damaged file stops',async t=>{const d=fakeFilesystem();await save(t,d);for(const k of d.files.keys())d.files.set(k,'{');assert.match((await open(t,d)).msg(),/停止/)});
test('write failure stops',async t=>{const d=fakeFilesystem();d.fail.write=true;assert.match((await save(t,d)).msg(),/停止/)});
test('wrong platform stops',async t=>assert.match((await open(t,fakeFilesystem(),'android')).msg(),/停止/));
test('unexpected record stops without writes',async t=>{const d=fakeFilesystem();const x=await open(t,d,'ios',{'yurutore-other':'unknown'});assert.match(x.msg(),/停止/);assert.equal(d.files.size,0)});
test('exact rejects excess fields, different furniture and account',async t=>{
 const d=fakeFilesystem();const x=await save(t,d);const [s,r]=Object.keys(x.w.localStorage).filter(k=>k.startsWith('yurutore')).sort().map(k=>JSON.parse(x.w.localStorage[k]));
 const {exact}=require('../claude-handoff/BR-1219-exact.cjs');assert.ok(exact(s,r));assert.ok(!exact({...s,auth:'other'},r));assert.ok(!exact({...s,extra:0},r));r.owned.pop();assert.ok(!exact(s,r))
});
