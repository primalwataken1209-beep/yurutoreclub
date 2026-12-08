// Unit tests of the keyboard-check tools that run without a Mac: node --test mobile/store-capture/keyboard/keyboard-tools.test.cjs
// prepare-variants.cjs on small synthetic bundles (accepts exactly the expected difference, refuses anything else) and
// evaluate.cjs on synthetic run results (every category, and that no failure or missing result becomes a pass).
'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),{spawnSync}=require('node:child_process');
const HERE=__dirname;
const tmp=()=>fs.mkdtempSync(path.join(os.tmpdir(),'kb-tools-'));
const node=(script,args)=>spawnSync(process.execPath,[path.join(HERE,script),...args],{encoding:'utf8'});

// ---------- prepare-variants ----------
const CSP=`<meta http-equiv="Content-Security-Policy" content="default-src 'self'; connect-src https://eszheiabjwehcbrteqza.supabase.co; img-src 'self' data:">`;
const NOTE13=`placeholder: t('legal.reportNotePh'),\n    value: note,\n    style: {\n      width: '100%',\n      resize: 'vertical',\n      fontSize: 13,\n      lineHeight: 1.6,`;
const NOTE16=NOTE13.replace(/fontSize: 13,\s*/,'');
function bundle(dir,note,extra=''){
  fs.mkdirSync(path.join(dir,'vendor'),{recursive:true});
  fs.writeFileSync(path.join(dir,'index.html'),`<!doctype html><html><head>${CSP}</head><body></body></html>`);
  fs.writeFileSync(path.join(dir,'app.bundle.js'),`var a=1;\n${note}\nvar b=2;${extra}\n`);
  fs.writeFileSync(path.join(dir,'vendor','supabase.js'),'/* real client */');
  fs.writeFileSync(path.join(dir,'native-config.js'),'{}');
}
const TEMPLATE=path.join(HERE,'mock-supabase.template.js');

test('prepare-variants: accepts the one font-size difference and makes four checked copies',()=>{
  const d=tmp();bundle(path.join(d,'t'),NOTE13);bundle(path.join(d,'f'),NOTE16);
  const r=node('prepare-variants.cjs',[path.join(d,'t'),path.join(d,'f'),TEMPLATE,path.join(d,'out')]);
  assert.equal(r.status,0,r.stderr);
  const m=JSON.parse(fs.readFileSync(path.join(d,'out','variants.json'),'utf8'));
  assert.deepEqual(m.variants.map(v=>v.name),['target-ja','target-en','fix-ja','fix-en']);
  for(const v of m.variants){
    const dir=path.join(d,'out',v.name);
    assert.deepEqual(v.changedFromSource,['index.html','vendor/supabase.js']);
    const html=fs.readFileSync(path.join(dir,'index.html'),'utf8');
    assert.match(html,/connect-src 'none'/);assert.doesNotMatch(html,/supabase\.co/);
    const mock=fs.readFileSync(path.join(dir,'vendor','supabase.js'),'utf8');
    assert.ok(mock.includes(`var LANG='${v.lang}';`));assert.ok(!mock.includes('__YT_LANG__'));
  }
});

const refuse=(name,setup,re)=>test('prepare-variants refuses: '+name,()=>{
  const d=tmp();setup(d);
  const r=node('prepare-variants.cjs',[path.join(d,'t'),path.join(d,'f'),TEMPLATE,path.join(d,'out')]);
  assert.notEqual(r.status,0);assert.match(r.stderr,re);
});
refuse('swapped inputs',d=>{bundle(path.join(d,'t'),NOTE16);bundle(path.join(d,'f'),NOTE13);},/not the 13px one/);
refuse('the same bundle twice',d=>{bundle(path.join(d,'t'),NOTE13);bundle(path.join(d,'f'),NOTE13);},/differ in \[\]/);
refuse('another change in app.bundle.js',d=>{bundle(path.join(d,'t'),NOTE13);bundle(path.join(d,'f'),NOTE16,'var c=3;');},/differs elsewhere/);
refuse('another changed file',d=>{bundle(path.join(d,'t'),NOTE13);bundle(path.join(d,'f'),NOTE16);fs.writeFileSync(path.join(d,'f','native-config.js'),'{"x":1}');},/expected only app\.bundle\.js/);
refuse('an extra file',d=>{bundle(path.join(d,'t'),NOTE13);bundle(path.join(d,'f'),NOTE16);fs.writeFileSync(path.join(d,'f','extra.js'),'');},/same files/);
refuse('a CSP with another connect host',d=>{for(const [s,n] of [['t',NOTE13],['f',NOTE16]]){bundle(path.join(d,s),n);
  fs.writeFileSync(path.join(d,s,'index.html'),`<html><head>${CSP.replace('supabase.co;','supabase.co https://other.example;')}</head></html>`);}},/not the production host only/);
refuse('an existing output folder',d=>{bundle(path.join(d,'t'),NOTE13);bundle(path.join(d,'f'),NOTE16);fs.mkdirSync(path.join(d,'out'));},/output exists/);

test('the stand-in template makes no request and refuses writes',()=>{
  const s=fs.readFileSync(TEMPLATE,'utf8');
  assert.doesNotMatch(s,/\bfetch\s*\(|XMLHttpRequest|WebSocket|sendBeacon|importScripts|https?:\/\//);
  assert.equal((s.match(/__YT_LANG__/g)||[]).length,1);
});

// ---------- evaluate ----------
const NAMES=[];for(const v of ['target','fix'])for(const dv of ['iphone','ipad'])for(const l of ['ja','en'])NAMES.push([v,dv,l]);
const IDS=['standInLoaded','feedMenuShown','feedMenuClosed','feedScrollKeptMenu','feedBlockShown','feedBlockClosed','feedScrollKeptBlock',
  'feedSheetShown','feedBaselineNotZoomed','feedKeyboardShown','feedFieldAboveKeyboard','feedTyped','feedKeyboardClosed','feedCancelReachable',
  'feedSheetClosed','feedScrollKept','standInLoaded','profileBlockClosed','profileStillOpen1','profileMenuShown','profileMenuClosed',
  'profileSheetShown','profileBaselineNotZoomed','profileKeyboardShown','profileFieldAboveKeyboard','profileTyped','profileKeyboardClosed',
  'profileCancelReachable','profileSheetClosed','profileStillOpen2','standInLoaded','deletion1Closed','deletion2Closed','noWrites'];
const idx=id=>IDS.indexOf(id);
function result([variant,device,lang],{fail=[],zoom={},completed=true,cut=null}={}){
  let ids=IDS.slice();if(cut!==null)ids=ids.slice(0,cut);
  const checks=ids.map(id=>({id,ok:!fail.includes(id),phase:'x',detail:''}));
  const z={};
  const keys=cut===null?['feedKeyboard','feedAfterKeyboard','profileKeyboard','profileAfterKeyboard']
    :['feedKeyboard','feedAfterKeyboard','profileKeyboard','profileAfterKeyboard'].filter(k=>idx(k.startsWith('feed')?'feedKeyboardShown':'profileKeyboardShown')<cut);
  for(const k of keys)z[k]={verdict:zoom[k]||'none',checkIndex:idx(k.startsWith('feed')?'feedKeyboardShown':'profileKeyboardShown')+1};
  return {schema:'yurutore-keyboard-check-1',variant,device,lang,completed,checks,zoom:z,...(completed?{}:{stoppedAt:'B2',stopReason:'x'})};
}
function runs(spec={}){
  const d=tmp(),r=path.join(d,'runs');fs.mkdirSync(r);
  let tsv='name\tsetup\txcodebuild_exit\texport_exit\n';
  for(const n of NAMES){
    const name=n.join('-'),s=spec[name]||{};
    if(s.notRun)continue;
    if(s.setup){tsv+=`${name}\tfailed:${s.setup}\t-\t-\n`;continue;}
    const res=s.result||result(n,s);
    // A completed test exits 0 even when checks failed (checks are recorded, not asserted); a stopped one exits non-zero.
    tsv+=`${name}\tok\t${s.code??(res.completed?0:65)}\t0\n`;
    if(s.noAttachments)continue;
    const a=path.join(r,'attachments-'+name);fs.mkdirSync(a);
    fs.writeFileSync(path.join(a,'r.json'),JSON.stringify(res));
    fs.writeFileSync(path.join(a,'manifest.json'),JSON.stringify([{testIdentifier:'t',attachments:[{exportedFileName:'r.json',suggestedHumanReadableName:'keyboard-check-result_0_X.json'}]}]));
  }
  fs.writeFileSync(path.join(r,'runs.tsv'),tsv);
  fs.writeFileSync(path.join(d,'block.txt'),spec.block??'ok x\nresult=passed\n');
  fs.writeFileSync(path.join(d,'net.txt'),spec.net??'block check: result=passed\ndropped packets logged during the block checks: 5\ndropped packets logged during and after the capture: 0\n');
  const p=node('evaluate.cjs',[r,path.join(d,'block.txt'),path.join(d,'net.txt'),path.join(d,'judge')]);
  const e=JSON.parse(fs.readFileSync(path.join(d,'judge','evaluation.json'),'utf8'));
  return {status:p.status,e,cat:Object.fromEntries(e.runs.map(x=>[x.name,x.category])),summary:fs.readFileSync(path.join(d,'judge','summary.md'),'utf8')};
}
const ZOOM={feedKeyboard:'zoom',feedAfterKeyboard:'zoom',profileKeyboard:'zoom',profileAfterKeyboard:'zoom'};
const targetZoom=()=>Object.fromEntries(NAMES.filter(n=>n[0]==='target').map(n=>[n.join('-'),{zoom:ZOOM,fail:['feedCancelReachable','feedSheetClosed','feedScrollKept','profileCancelReachable','profileSheetClosed']}]));

test('evaluate: fix passes, old build zooms as expected -> success',()=>{
  const r=runs(targetZoom());
  assert.equal(r.status,0);assert.equal(r.e.overall,'fix-passed');
  for(const n of NAMES)assert.equal(r.cat[n.join('-')],n[0]==='fix'?'pass':'expected-fail-zoom');
  const t=r.e.runs.find(x=>x.name==='target-iphone-ja');
  assert.deepEqual(t.consequences,['feedCancelReachable','feedSheetClosed','feedScrollKept','profileCancelReachable','profileSheetClosed']);
  assert.match(r.summary,/旧版の想定不合格/);assert.match(r.summary,/署名済み IPA ではない/);
});
test('evaluate: old build without zoom is reported as such, still success',()=>{
  const r=runs();assert.equal(r.status,0);assert.equal(r.cat['target-ipad-en'],'passed-no-zoom');
});
test('evaluate: a failure of the old build before the zoom is a real failure and makes the comparison incomplete',()=>{
  const s=targetZoom();s['target-iphone-en'].fail=['feedMenuShown'];
  const r=runs(s);assert.equal(r.cat['target-iphone-en'],'fail-before-zoom');assert.equal(r.e.overall,'fix-passed-target-unresolved');assert.equal(r.status,1);
});
test('evaluate: the fix zooming fails',()=>{
  const s=targetZoom();s['fix-ipad-ja']={zoom:{feedKeyboard:'zoom'}};
  const r=runs(s);assert.equal(r.cat['fix-ipad-ja'],'fail');assert.equal(r.e.overall,'fix-not-passed');assert.equal(r.status,1);
});
test('evaluate: an undetermined zoom of the fix is not a pass',()=>{
  const s=targetZoom();s['fix-iphone-ja']={zoom:{profileAfterKeyboard:'undetermined'}};
  const r=runs(s);assert.equal(r.cat['fix-iphone-ja'],'undetermined');assert.equal(r.status,1);
});
test('evaluate: a failed check of the fix fails',()=>{
  const s=targetZoom();s['fix-iphone-en']={fail:['noWrites']};
  const r=runs(s);assert.equal(r.cat['fix-iphone-en'],'fail');assert.equal(r.status,1);
});
test('evaluate: the fix stopping is not a pass',()=>{
  const s=targetZoom();s['fix-ipad-en']={completed:false,cut:idx('profileMenuShown')};
  const r=runs(s);assert.equal(r.cat['fix-ipad-en'],'stopped');assert.equal(r.status,1);
});
test('evaluate: the old build stopping after its zoom is the expected failure, with the stop as a consequence',()=>{
  const s=targetZoom();s['target-ipad-ja']={completed:false,cut:idx('profileMenuShown'),zoom:ZOOM};
  const r=runs(s);assert.equal(r.cat['target-ipad-ja'],'expected-fail-zoom');assert.equal(r.status,0);
  assert.ok(r.e.runs.find(x=>x.name==='target-ipad-ja').consequences.some(c=>c.startsWith('stopped')));
});
test('evaluate: no software keyboard is a setup problem, not a result about the app',()=>{
  const s=targetZoom();s['fix-iphone-ja']={fail:['feedKeyboardShown','feedFieldAboveKeyboard','feedTyped']};
  const r=runs(s);assert.equal(r.cat['fix-iphone-ja'],'keyboard-not-shown');assert.equal(r.e.overall,'infra-or-setup-problem');assert.equal(r.status,1);
});
test('evaluate: setup failure, missing run, missing attachments, wrong result and exit mismatch are infrastructure failures',()=>{
  const s=targetZoom();
  s['fix-iphone-ja']={setup:'boot'};s['fix-iphone-en']={notRun:true};s['fix-ipad-ja']={noAttachments:true};
  s['fix-ipad-en']={result:result(['fix','iphone','en'])};s['target-iphone-ja']={...s['target-iphone-ja'],code:65};
  const r=runs(s);
  for(const n of ['fix-iphone-ja','fix-iphone-en','fix-ipad-ja','fix-ipad-en','target-iphone-ja'])assert.equal(r.cat[n],'infra',n);
  assert.equal(r.e.overall,'infra-or-setup-problem');assert.equal(r.status,1);
});
test('evaluate: a block check that did not pass, or drops during the runs, fail the job even when every run passed',()=>{
  assert.equal(runs({...targetZoom(),block:'result=failed\n'}).status,1);
  const r=runs({...targetZoom(),net:'dropped packets logged during and after the capture: 2\n'});
  assert.equal(r.status,1);assert.match(r.summary,/2 件/);
  assert.equal(runs({...targetZoom(),net:'capture: not started\n'}).status,1);
});
