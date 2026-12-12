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
// CSP: connect-src must be one directive with the production origin as its only source (Work finding 1: an extra host after
// the production one was a "prefix" that a text check could accept, and 'none' next to it would be ignored).
const withCsp=content=>d=>{for(const [s,n] of [['t',NOTE13],['f',NOTE16]]){bundle(path.join(d,s),n);
  fs.writeFileSync(path.join(d,s,'index.html'),`<html><head><meta http-equiv="Content-Security-Policy" content="${content}"></head></html>`);}};
const P='https://eszheiabjwehcbrteqza.supabase.co';
for(const [name,content] of [
  ['another host after the production one',`default-src 'self'; connect-src ${P} https://unexpected.example`],
  ['another host after the production one, then more directives',`default-src 'self'; connect-src ${P} https://unexpected.example; img-src 'self'`],
  ['another host before the production one',`default-src 'self'; connect-src https://unexpected.example ${P}`],
  ['a wildcard next to the production host',`connect-src ${P} *`],
  ['a look-alike host starting with the production host',`connect-src ${P}.unexpected.example`],
  ['a second connect-src directive',`connect-src ${P}; connect-src https://unexpected.example`],
  ['a second connect-src directive in capitals',`connect-src ${P}; CONNECT-SRC https://unexpected.example`],
  ['no connect-src',`default-src 'self' ${P}`],
  ['connect-src with only another host',`connect-src https://unexpected.example`],
])refuse('CSP: '+name,withCsp(content),/not the production host only/);

test('prepare-variants: the test CSP keeps every other directive and has connect-src \'none\' alone',()=>{
  const d=tmp();withCsp(`default-src 'self'; connect-src ${P}; img-src 'self' data:; script-src 'self'`)(d);
  const r=node('prepare-variants.cjs',[path.join(d,'t'),path.join(d,'f'),TEMPLATE,path.join(d,'out')]);
  assert.equal(r.status,0,r.stderr);
  const html=fs.readFileSync(path.join(d,'out','fix-en','index.html'),'utf8');
  assert.ok(html.includes(`content="default-src 'self'; connect-src 'none'; img-src 'self' data:; script-src 'self'"`),html);
});
refuse('an existing output folder',d=>{bundle(path.join(d,'t'),NOTE13);bundle(path.join(d,'f'),NOTE16);fs.mkdirSync(path.join(d,'out'));},/output exists/);

test('the stand-in template makes no request and refuses writes',()=>{
  const s=fs.readFileSync(TEMPLATE,'utf8');
  assert.doesNotMatch(s,/\bfetch\s*\(|XMLHttpRequest|WebSocket|sendBeacon|importScripts|https?:\/\//);
  assert.equal((s.match(/__YT_LANG__/g)||[]).length,1);
});

// ---------- evaluate ----------
// The required check list as the Swift test records it (evaluate.cjs keeps its own copy; this list checks it).
const ROUND=p=>[`${p}SheetShown`,`${p}BaselineNotZoomed`,`${p}KeyboardShown`,`${p}FieldAboveKeyboard`,`${p}Typed`,`${p}KeyboardClosed`,`${p}CancelReachable`,`${p}SheetClosed`];
const IDS=['standInLoaded1','feedMenuShown','feedMenuClosed','feedScrollKeptMenu','writesA1','feedBlockShown','feedBlockClosed',
  'feedScrollKeptBlock','writesA2',...ROUND('feed'),'feedScrollKept','writesA3','standInLoaded2','profileBlockClosed','profileStillOpen1',
  'writesB1','profileMenuShown','profileMenuClosed','writesB2',...ROUND('profile'),'profileStillOpen2','writesB3','standInLoaded3',
  'deletion1Closed','writesC1','deletion2Closed','writesC2','noWrites'];
const NAMES=[];for(const v of ['fix','target'])for(const dv of ['iphone','ipad'])for(const l of ['ja','en'])NAMES.push([v,dv,l]);
const idx=id=>IDS.indexOf(id);
const ZKEYS=['feedKeyboard','feedAfterKeyboard','profileKeyboard','profileAfterKeyboard'];
const zIndex=k=>idx(k.startsWith('feed')?(k.endsWith('AfterKeyboard')?'feedCancelReachable':'feedFieldAboveKeyboard'):(k.endsWith('AfterKeyboard')?'profileCancelReachable':'profileFieldAboveKeyboard'));
function result([variant,device,lang],{fail=[],zoom={},cut=null}={}){
  const completed=cut===null;const ids=completed?IDS.slice():IDS.slice(0,cut);
  const checks=ids.map(id=>({id,ok:!fail.includes(id),phase:'x',detail:''}));
  const z={};for(const k of ZKEYS)if(completed||zIndex(k)<=cut)z[k]={verdict:zoom[k]||'none',checkIndex:zIndex(k)};
  return {schema:'yurutore-keyboard-check-1',variant,device,lang,completed,checks,zoom:z,...(completed?{}:{stoppedAt:'B2',stopReason:'x'})};
}
function makeRuns(spec={}){
  const d=tmp(),r=path.join(d,'runs');fs.mkdirSync(r);
  let tsv='name\tsetup\txcodebuild_exit\texport_exit\n';
  for(const n of NAMES){
    const name=n.join('-'),s=spec[name]||{};
    if(s.notRun)continue;
    if(s.setup){tsv+=`${name}\tfailed:${s.setup}\t-\t-\n`;continue;}
    const res=s.result||result(n,s);
    // A completed test exits 0 even when checks failed (checks are recorded, not asserted); a stopped one exits non-zero.
    tsv+=`${name}\tok\t${s.code??(res.completed?0:65)}\t${s.ecode??0}\n`;
    if(s.noAttachments)continue;
    const a=path.join(r,'attachments-'+name);fs.mkdirSync(a);
    fs.writeFileSync(path.join(a,'r.json'),JSON.stringify(res));
    fs.writeFileSync(path.join(a,'manifest.json'),JSON.stringify([{testIdentifier:'t',attachments:[{exportedFileName:'r.json',suggestedHumanReadableName:'keyboard-check-result_0_X.json'}]}]));
  }
  fs.writeFileSync(path.join(r,'runs.tsv'),tsv);
  fs.writeFileSync(path.join(d,'block.txt'),spec.block??'ok x\nresult=passed\n');
  fs.writeFileSync(path.join(d,'net.txt'),spec.net??'block check: result=passed\ndropped packets logged during the block checks: 5\ndropped packets logged during and after the capture: 0\n');
  return {d,r};
}
function runs(spec={}){
  const {d,r}=makeRuns(spec);
  const p=node('evaluate.cjs',[r,path.join(d,'block.txt'),path.join(d,'net.txt'),path.join(d,'judge')]);
  const e=JSON.parse(fs.readFileSync(path.join(d,'judge','evaluation.json'),'utf8'));
  return {status:p.status,e,cat:Object.fromEntries(e.runs.map(x=>[x.name,x.category])),summary:fs.readFileSync(path.join(d,'judge','summary.md'),'utf8'),r};
}
const ZOOM={feedKeyboard:'zoom',feedAfterKeyboard:'zoom',profileKeyboard:'zoom',profileAfterKeyboard:'zoom'};
const CONSEQ=['feedCancelReachable','feedSheetClosed','feedScrollKept','profileCancelReachable','profileSheetClosed'];
const targetZoom=()=>Object.fromEntries(NAMES.filter(n=>n[0]==='target').map(n=>[n.join('-'),{zoom:ZOOM,fail:CONSEQ}]));

test('evaluate: the required list here equals the one in evaluate.cjs and the order the Swift test records',()=>{
  const {e}=runs(targetZoom());assert.deepEqual(e.required,IDS);
  const swift=fs.readFileSync(path.join(HERE,'..','CaptureUITests','KeyboardCheckUITests.swift'),'utf8');
  for(const id of IDS.filter(x=>!/^(standInLoaded|writes)\d?/.test(x)&&!/^(feed|profile)(SheetShown|BaselineNotZoomed|KeyboardShown|FieldAboveKeyboard|Typed|KeyboardClosed|CancelReachable|SheetClosed|ScrollKept)$/.test(x)))
    assert.ok(swift.includes(`check("${id}"`),id);
  for(const f of ['A1','A2','A3','B1','B2','B3','C1','C2'])assert.ok(swift.includes(`checkWrites(app, "${f}")`),f);
  const order=['A1','A2','A3','B1','B2','B3','C1','C2'].map(f=>swift.indexOf(`checkWrites(app, "${f}")`));
  assert.deepEqual(order,[...order].sort((a,b)=>a-b));
});
test('evaluate: fix passes, old build zooms as expected -> success',()=>{
  const r=runs(targetZoom());
  assert.equal(r.status,0);assert.equal(r.e.overall,'fix-passed');
  for(const n of NAMES)assert.equal(r.cat[n.join('-')],n[0]==='fix'?'pass':'expected-fail-zoom');
  assert.deepEqual(r.e.runs.find(x=>x.name==='target-iphone-ja').consequences,CONSEQ);
  assert.match(r.summary,/旧版の想定不合格/);assert.match(r.summary,/署名済み IPA ではない/);
});
test('evaluate: old build without zoom is reported as such, still success',()=>{
  const r=runs();assert.equal(r.status,0);assert.equal(r.cat['target-ipad-en'],'passed-no-zoom');
});
test('evaluate (Work finding 5): completed with no checks, four "none" verdicts and export exit 1 is never a pass',()=>{
  const s={};for(const n of NAMES)s[n.join('-')]={result:{...result(n),checks:[]},ecode:1};
  const r=runs(s);assert.equal(r.status,1);assert.notEqual(r.e.overall,'fix-passed');
  for(const n of NAMES)assert.equal(r.cat[n.join('-')],'infra');
  const s2={};for(const n of NAMES)s2[n.join('-')]={result:{...result(n),checks:[]}};
  const r2=runs(s2);assert.equal(r2.status,1);
  for(const n of NAMES){assert.equal(r2.cat[n.join('-')],'infra');}
  assert.match(r2.e.runs[0].reasons.join(' '),/missing/);
});
const malformed=(name,mut)=>test('evaluate: a malformed record is an infrastructure failure: '+name,()=>{
  const s=targetZoom();const res=result(['fix','iphone','ja']);mut(res);s['fix-iphone-ja']={result:res};
  const r=runs(s);assert.equal(r.cat['fix-iphone-ja'],'infra');assert.equal(r.status,1);
});
malformed('a required check missing',x=>{x.checks=x.checks.filter(c=>c.id!=='feedTyped');});
malformed('noWrites missing',x=>{x.checks=x.checks.filter(c=>c.id!=='noWrites');});
malformed('a write check missing',x=>{x.checks=x.checks.filter(c=>c.id!=='writesB2');});
malformed('a duplicate check',x=>{x.checks.push({...x.checks[0]});});
malformed('an unknown check',x=>{x.checks.push({id:'somethingElse',ok:true});});
malformed('checks out of order',x=>{[x.checks[1],x.checks[2]]=[x.checks[2],x.checks[1]];});
malformed('ok as a string',x=>{x.checks[3].ok='true';});
malformed('id missing',x=>{delete x.checks[3].id;});
malformed('a zoom verdict missing',x=>{delete x.zoom.profileAfterKeyboard;});
malformed('an unknown zoom verdict',x=>{x.zoom.feedKeyboard.verdict='small';});
malformed('a zoom without checkIndex',x=>{delete x.zoom.feedKeyboard.checkIndex;});
malformed('another run\'s result',x=>{x.lang='en';});
test('evaluate: export exit non-zero is an infrastructure failure even with a good result',()=>{
  const s=targetZoom();s['fix-ipad-en']={ecode:1};const r=runs(s);assert.equal(r.cat['fix-ipad-en'],'infra');assert.equal(r.status,1);
});
test('evaluate: writes are a failure of the old build too, never a side effect of its zoom',()=>{
  for(const id of ['writesA3','writesB3','noWrites','writesC2']){
    const s=targetZoom();s['target-iphone-en']={zoom:ZOOM,fail:[...CONSEQ,id]};
    const r=runs(s);assert.equal(r.cat['target-iphone-en'],'fail',id);assert.equal(r.e.overall,'fix-passed-target-unresolved');assert.equal(r.status,1);
  }
});
test('evaluate: typing and other non-keyboard checks are not excused by the zoom',()=>{
  for(const id of ['feedTyped','profileTyped','deletion2Closed','profileMenuShown']){
    const s=targetZoom();s['target-ipad-ja']={zoom:ZOOM,fail:[...CONSEQ,id]};
    assert.equal(runs(s).cat['target-ipad-ja'],'fail',id);
  }
});
test('evaluate: a failure of the old build before the zoom is a real failure',()=>{
  const s=targetZoom();s['target-iphone-en'].fail=['feedMenuShown'];
  const r=runs(s);assert.equal(r.cat['target-iphone-en'],'fail');assert.equal(r.e.overall,'fix-passed-target-unresolved');assert.equal(r.status,1);
});
test('evaluate: the fix zooming fails',()=>{
  const s=targetZoom();s['fix-ipad-ja']={zoom:{feedKeyboard:'zoom'}};
  const r=runs(s);assert.equal(r.cat['fix-ipad-ja'],'fail');assert.equal(r.e.overall,'fix-not-passed');assert.equal(r.status,1);
});
test('evaluate: an undetermined zoom is not a pass',()=>{
  const s=targetZoom();s['fix-iphone-ja']={zoom:{profileAfterKeyboard:'undetermined'}};
  const r=runs(s);assert.equal(r.cat['fix-iphone-ja'],'undetermined');assert.equal(r.status,1);
});
test('evaluate: a failed check of the fix fails',()=>{
  const s=targetZoom();s['fix-iphone-en']={fail:['writesA1']};
  const r=runs(s);assert.equal(r.cat['fix-iphone-en'],'fail');assert.equal(r.status,1);
});
test('evaluate: a stop is never a pass or an expected failure, even after the old build\'s zoom',()=>{
  const s=targetZoom();s['fix-ipad-en']={cut:idx('profileMenuShown')};
  s['target-ipad-ja']={cut:idx('profileMenuShown'),zoom:ZOOM,fail:['feedCancelReachable']};
  const r=runs(s);assert.equal(r.cat['fix-ipad-en'],'stopped');assert.equal(r.cat['target-ipad-ja'],'stopped');assert.equal(r.status,1);
});
test('evaluate: no software keyboard is a setup problem, not a result about the app',()=>{
  const s=targetZoom();s['fix-iphone-ja']={fail:['feedKeyboardShown','feedFieldAboveKeyboard','feedTyped']};
  const r=runs(s);assert.equal(r.cat['fix-iphone-ja'],'keyboard-not-shown');assert.equal(r.e.overall,'infra-or-setup-problem');assert.equal(r.status,1);
});
test('evaluate: setup failure, missing attachments and exit mismatch are infrastructure failures; later runs are "not run"',()=>{
  const s=targetZoom();
  s['fix-iphone-ja']={setup:'boot'};s['fix-ipad-ja']={noAttachments:true};
  s['target-iphone-ja']={...s['target-iphone-ja'],code:65};s['target-ipad-en']={notRun:true};
  const r=runs(s);
  for(const n of ['fix-iphone-ja','fix-ipad-ja','target-iphone-ja'])assert.equal(r.cat[n],'infra',n);
  assert.equal(r.cat['target-ipad-en'],'not-run');assert.deepEqual(r.e.notRun,['target-ipad-en']);
  assert.equal(r.e.overall,'infra-or-setup-problem');assert.equal(r.status,1);
});
test('evaluate: a block check that did not pass, or drops during the runs, fail the job even when every run passed',()=>{
  assert.equal(runs({...targetZoom(),block:'result=failed\n'}).status,1);
  const r=runs({...targetZoom(),net:'dropped packets logged during and after the capture: 2\n'});
  assert.equal(r.status,1);assert.match(r.summary,/2 件/);
  assert.equal(runs({...targetZoom(),net:'capture: not started\n'}).status,1);
});
test('evaluate --one: goes on only after a pass (fix) or a decided result (target)',()=>{
  const s=targetZoom();s['fix-iphone-en']={fail:['feedTyped']};s['target-ipad-ja']={zoom:ZOOM,fail:[...CONSEQ,'writesA3']};
  const {r}=makeRuns(s);
  const one=n=>node('evaluate.cjs',['--one',n,r]).status;
  assert.equal(one('fix-iphone-ja'),0);assert.equal(one('fix-iphone-en'),1);
  assert.equal(one('target-iphone-ja'),0);assert.equal(one('target-ipad-ja'),1);
  assert.equal(one('target-ipad-en'),0);
  assert.equal(node('evaluate.cjs',['--one','nobody',r]).status,2);
});
// ---------- reused results (reused/reused.json: passes of the fix on iPhone from run 48548034386) ----------
const REUSED=path.join(HERE,'reused');
const sha=b=>require('node:crypto').createHash('sha256').update(b).digest('hex');
const REUSED_NAMES=['fix-iphone-ja','fix-iphone-en','fix-ipad-ja','fix-ipad-en'];
const reusedRecord=()=>JSON.parse(fs.readFileSync(path.join(REUSED,'reused.json'),'utf8'));
// Runs dir with the two iPhone fix runs taken from reused/ (as run-keyboard.sh copies them) and the rest synthetic.
function withReused(spec={},{rows={},mutate=null}={}){
  const s={...targetZoom(),...spec,'fix-iphone-ja':{notRun:true},'fix-iphone-en':{notRun:true},'fix-ipad-ja':{notRun:true},'fix-ipad-en':{notRun:true}};
  const {d,r}=makeRuns(s);
  for(const name of REUSED_NAMES){
    const a=path.join(r,'attachments-'+name);fs.mkdirSync(a);
    for(const f of fs.readdirSync(path.join(REUSED,'attachments-'+name)))fs.copyFileSync(path.join(REUSED,'attachments-'+name,f),path.join(a,f));
    fs.appendFileSync(path.join(r,'runs.tsv'),rows[name]??`${name}\treused\t0\t0\n`);
  }
  for(const [name,row] of Object.entries(rows))if(!REUSED_NAMES.includes(name))fs.appendFileSync(path.join(r,'runs.tsv'),row);
  if(mutate)mutate(r);
  const p=node('evaluate.cjs',[r,path.join(d,'block.txt'),path.join(d,'net.txt'),path.join(d,'judge')]);
  const e=JSON.parse(fs.readFileSync(path.join(d,'judge','evaluation.json'),'utf8'));
  return {status:p.status,e,r,cat:Object.fromEntries(e.runs.map(x=>[x.name,x.category])),summary:fs.readFileSync(path.join(d,'judge','summary.md'),'utf8')};
}
test('reused: the record lists exactly the four fix runs (iPhone 48548034386, iPad ja 48563565674, iPad en 48924058502) and its hashes match the files kept here',()=>{
  const j=reusedRecord();
  assert.deepEqual(j.runs.map(x=>x.name),REUSED_NAMES);
  const ORIGIN={'fix-iphone-ja':['48548034386','5cdb5b4850e3798c5b23781a87a4502ea33b5885'],'fix-iphone-en':['48548034386','5cdb5b4850e3798c5b23781a87a4502ea33b5885'],
    'fix-ipad-ja':['48563565674','796f84a11479c9475217f29ab68069c9a4604d07'],'fix-ipad-en':['48924058502','4c500efc20db77b10f67bd9e1178a1864cefcce7']};
  for(const x of j.runs){
    assert.deepEqual([x.run,x.testCommit],ORIGIN[x.name],x.name);
    assert.equal(x.fixSha,'2f047a1798398ab7e87c26cab3410b9a9b280612');assert.equal(x.xcodebuildExit,'0');assert.equal(x.exportExit,'0');
    const dir=path.join(REUSED,'attachments-'+x.name);
    assert.deepEqual(fs.readdirSync(dir).sort(),Object.keys(x.files).sort());
    for(const [f,h] of Object.entries(x.files))assert.equal(sha(fs.readFileSync(path.join(dir,f))),h,f);
  }
});
test('reused: the real iPhone results are judged again as passes, shown as reused, and the whole check can pass',()=>{
  const r=withReused();
  for(const n of REUSED_NAMES)assert.equal(r.cat[n],'pass',n);
  assert.equal(r.e.overall,'fix-passed');assert.equal(r.status,0);
  assert.deepEqual(r.e.reused.map(x=>[x.name,x.run,x.category]),[['fix-iphone-ja','48548034386','pass'],['fix-iphone-en','48548034386','pass'],['fix-ipad-ja','48563565674','pass'],['fix-ipad-en','48924058502','pass']]);
  assert.match(r.summary,/run 48924058502 の結果を再利用（試験コード 4c500ef/);
  assert.match(r.summary,/run 48563565674 の結果を再利用（試験コード 796f84a/);
  assert.match(r.summary,/今回は実行せず前回の結果を再利用/);assert.match(r.summary,/run 48548034386 の結果を再利用/);
  const one=n=>node('evaluate.cjs',['--one',n,r.r]).status;
  for(const n of REUSED_NAMES)assert.equal(one(n),0,n);
});
test('reused: a changed file, a missing file, other exits, an unlisted or old-build run are infrastructure failures',()=>{
  const res=f=>path.join(f,'attachments-fix-iphone-ja','43384D1C-095F-4BBC-8AED-C029CB802753.json');
  let r=withReused({},{mutate:d=>fs.appendFileSync(res(d),' ')});
  assert.equal(r.cat['fix-iphone-ja'],'infra');assert.match(r.e.runs[0].reasons.join(' '),/differs from the record/);assert.equal(r.status,1);
  assert.equal(node('evaluate.cjs',['--one','fix-iphone-ja',r.r]).status,1);
  r=withReused({},{mutate:d=>fs.unlinkSync(path.join(d,'attachments-fix-iphone-en','manifest.json'))});
  assert.equal(r.cat['fix-iphone-en'],'infra');
  r=withReused({},{rows:{'fix-iphone-ja':'fix-iphone-ja\treused\t65\t0\n'}});
  assert.equal(r.cat['fix-iphone-ja'],'infra');
  // every fix run is in the fixed set now; only old-build runs stay outside (refused below)
  assert.deepEqual(REUSED_NAMES.slice().sort(),['fix-ipad-en','fix-ipad-ja','fix-iphone-en','fix-iphone-ja']);
  r=withReused({'target-iphone-ja':{notRun:true}},{rows:{'target-iphone-ja':'target-iphone-ja\treused\t0\t0\n'}});
  assert.equal(r.cat['target-iphone-ja'],'infra');assert.match(r.e.runs.find(x=>x.name==='target-iphone-ja').reasons.join(' '),/never reused/);
  assert.equal(r.status,1);
});
// A copy of evaluate.cjs with its own reused/ (a copy of the real one, then changed by mut) in a temporary directory.
function kit(mut=()=>{}){
  const k=path.join(tmp(),'keyboard');fs.mkdirSync(k);fs.copyFileSync(path.join(HERE,'evaluate.cjs'),path.join(k,'evaluate.cjs'));
  fs.cpSync(REUSED,path.join(k,'reused'),{recursive:true});mut(path.join(k,'reused'));
  const run=(...a)=>spawnSync(process.execPath,[path.join(k,'evaluate.cjs'),...a],{encoding:'utf8'});
  return {k,run};
}
const editLedger=f=>d=>{const p=path.join(d,'reused.json');const j=JSON.parse(fs.readFileSync(p,'utf8'));f(j);fs.writeFileSync(p,JSON.stringify(j));};
test('reused: a recorded result that is not a pass is never accepted (a synthetic failing result with matching hashes)',()=>{
  const rf='43384D1C-095F-4BBC-8AED-C029CB802753.json';let badText;
  const {k,run}=kit(d=>{
    const p=path.join(d,'attachments-fix-iphone-ja',rf);const bad=JSON.parse(fs.readFileSync(p,'utf8'));
    bad.checks.find(c=>c.id==='writesB2').ok=false;badText=JSON.stringify(bad);fs.writeFileSync(p,badText);
    editLedger(j=>{j.runs[0].files[rf]=sha(Buffer.from(badText));})(d);
  });
  assert.equal(run('--reused-exits','fix-iphone-ja').status,0);
  const r=path.join(path.dirname(k),'runs');fs.mkdirSync(path.join(r,'attachments-fix-iphone-ja'),{recursive:true});
  for(const f of fs.readdirSync(path.join(k,'reused','attachments-fix-iphone-ja')))fs.copyFileSync(path.join(k,'reused','attachments-fix-iphone-ja',f),path.join(r,'attachments-fix-iphone-ja',f));
  fs.writeFileSync(path.join(r,'runs.tsv'),'name\tsetup\txcodebuild_exit\texport_exit\nfix-iphone-ja\treused\t0\t0\n');
  const p=run('--one','fix-iphone-ja',r);
  assert.equal(p.status,1);assert.match(p.stdout,/infra/);assert.match(p.stdout,/only as a pass/);
});
test('reused (Work finding): --reused-exits prints the exits for the fixed two and refuses every broken ledger',()=>{
  const ok=kit().run;
  for(const n of REUSED_NAMES){const p=ok('--reused-exits',n);assert.equal(p.status,0,n);assert.equal(p.stdout,'0\t0');}
  for(const n of ['target-iphone-ja','target-iphone-en','target-ipad-ja','target-ipad-en','nobody'])assert.equal(ok('--reused-exits',n).status,2,n);
  const rf='43384D1C-095F-4BBC-8AED-C029CB802753.json';
  const broken={
    'ledger missing':d=>fs.unlinkSync(path.join(d,'reused.json')),
    'ledger not JSON':d=>fs.writeFileSync(path.join(d,'reused.json'),'{"runs":[{'),
    'ledger empty object':d=>fs.writeFileSync(path.join(d,'reused.json'),'{}'),
    'a run listed twice':editLedger(j=>{j.runs.push(j.runs[0]);}),
    'a run missing':editLedger(j=>{j.runs=j.runs.slice(0,1);}),
    'another run added':editLedger(j=>{j.runs.push({...j.runs[0],name:'target-ipad-en'});}),
    'the iPad en run missing':editLedger(j=>{j.runs=j.runs.filter(x=>x.name!=='fix-ipad-en');}),
    'iPad en listed twice':editLedger(j=>{j.runs.push({...j.runs.find(x=>x.name==='fix-ipad-en')});}),
    'kept iPad en result changed':d=>fs.appendFileSync(path.join(d,'attachments-fix-ipad-en','6FAD0F13-BDF2-41C7-961F-5F429B4BA330.json'),' '),
    'kept iPad en manifest missing':d=>fs.unlinkSync(path.join(d,'attachments-fix-ipad-en','manifest.json')),
    'the iPad ja run missing':editLedger(j=>{j.runs=j.runs.filter(x=>x.name!=='fix-ipad-ja');}),
    'kept iPad ja result changed':d=>fs.appendFileSync(path.join(d,'attachments-fix-ipad-ja','492F7C0C-CA87-4EBF-B99A-6B02FA01668C.json'),' '),
    'old-build run added':editLedger(j=>{j.runs.push({...j.runs[1],name:'target-iphone-en'});}),
    'exits missing':editLedger(j=>{delete j.runs[1].exportExit;}),
    'files map missing':editLedger(j=>{delete j.runs[0].files;}),
    'kept result changed':d=>fs.appendFileSync(path.join(d,'attachments-fix-iphone-ja',rf),' '),
    'kept manifest missing':d=>fs.unlinkSync(path.join(d,'attachments-fix-iphone-en','manifest.json')),
    'extra file among the kept copies':d=>fs.writeFileSync(path.join(d,'attachments-fix-iphone-en','extra.json'),'{}'),
    'kept copies missing':d=>fs.rmSync(path.join(d,'attachments-fix-iphone-ja'),{recursive:true}),
  };
  for(const [why,mut] of Object.entries(broken)){
    const {run}=kit(mut);
    // every fixed run is refused: the ledger is valid as a whole or not at all
    for(const n of REUSED_NAMES){const p=run('--reused-exits',n);assert.equal(p.status,1,why+' '+n);assert.equal(p.stdout,'',why);assert.ok(p.stderr.trim(),why);}
  }
});
test('reused (Work finding): run-keyboard.sh takes the fixed runs from the ledger or stops, never runs them instead',()=>{
  const sh=fs.readFileSync(path.join(HERE,'run-keyboard.sh'),'utf8');
  const m=sh.match(/^REUSED_RUNS=" ([a-z -]+) "$/m);assert.ok(m);assert.deepEqual(m[1].split(' '),REUSED_NAMES);
  assert.deepEqual(reusedRecord().runs.map(x=>x.name),m[1].split(' '));
  const ev=fs.readFileSync(path.join(HERE,'evaluate.cjs'),'utf8');assert.match(ev,/const REUSED_FIXED=\['fix-iphone-ja','fix-iphone-en','fix-ipad-ja','fix-ipad-en'\];/);
  // checked for all before the loop, and in the loop the membership alone decides; a ledger failure is a stop
  assert.match(sh,/for n in \$REUSED_RUNS; do\n  node "\$here\/evaluate\.cjs" --reused-exits "\$n" > \/dev\/null \|\| stop /);
  assert.match(sh,/if \[\[ \$REUSED_RUNS == \*" \$name "\* \]\]; then\n        exits=\$\(node "\$here\/evaluate\.cjs" --reused-exits "\$name"\) \|\| stop /);
  assert.ok(!/&& exits=\$\(/.test(sh),'no condition that can fall through to a run');
});test('iPad fixes in the Swift test: the iPad hide-keyboard key is not used, and the bar is not required to be full width',()=>{
  const swift=fs.readFileSync(path.join(HERE,'..','CaptureUITests','KeyboardCheckUITests.swift'),'utf8');
  assert.match(swift,/private let dismissLabels = \["Done", "完了"\]\n/);
  assert.ok(!/bar\.width >= window\.width/.test(swift));
  assert.match(swift,/inside\(bar, window\) && abs\(bar\.maxY - window\.maxY\) <= 1 && bar\.height <= 200 && tabs >= 4/);
  assert.match(swift,/let shown = appeared && \(full\(\) \|\| waitUntil\(3\)/);
  assert.match(swift,/let full = \{ kf\.height >= 150 && kf\.width >= window\.width \* 0\.5 && self\.inside\(kf, window\) && keys >= 10 \}/);
});test('feed scroll (run 48563565674): the band is still the target; a non-moving swipe goes on only if the post is usable where it is',()=>{
  const swift=fs.readFileSync(path.join(HERE,'..','CaptureUITests','KeyboardCheckUITests.swift'),'utf8');
  const body=swift.slice(swift.indexOf('private func bringPostIntoBand'),swift.indexOf('// The menu button of post #n'));
  assert.match(body,/let top = window\.minY \+ 100, bottom = window\.maxY - 320\n/);
  assert.match(body,/while !\(post\.frame\.minY >= top && post\.frame\.minY <= bottom\) \{/);
  assert.match(body,/require\(gestures < 40,/);
  assert.match(body,/if abs\(after - y\) <= 1 \{[\s\S]*let why = notOperable\(app, n, post, window\)\n[\s\S]*?require\(why == nil, "swipe \\\(swipes\) did not move post/);
  assert.match(body,/text\.minY >= window\.minY \+ 100 && text\.maxY <= navTop/);
  assert.match(body,/menu\.minY >= window\.minY \+ 60 && menu\.maxY <= navTop/);
  assert.match(body,/if hits\.count != 1 \{ return/);
  assert.ok(!/firstMatch/.test(body.slice(body.indexOf('private func notOperable'))),'no firstMatch in notOperable');
});test('feed scroll (run 48920730218): same swipe, bounded no-fling drag after a non-moving swipe, total cap 40, traced on every stop',()=>{
  const swift=fs.readFileSync(path.join(HERE,'..','CaptureUITests','KeyboardCheckUITests.swift'),'utf8');
  const body=swift.slice(swift.indexOf('private func bringPostIntoBand'),swift.indexOf('private func recoveryDrag'));
  const drag=swift.slice(swift.indexOf('private func recoveryDrag'),swift.indexOf('private func keepScrollTrace'));
  // the primary gesture and its settle are unchanged
  assert.match(body,/if up \{ surface\.swipeUp\(velocity: \.slow\) \} else \{ surface\.swipeDown\(velocity: \.slow\) \}\n\s*gestures \+= 1; swipes \+= 1\n\s*settle\(0\.8\)\n/);
  // one total cap over swipes and drags, checked before every gesture (so never 41); a late read is not a gesture
  assert.match(body,/while !\(post\.frame\.minY >= top && post\.frame\.minY <= bottom\) \{\n\s*require\(gestures < 40,/);
  assert.match(body,/require\(gestures < 40, "swipe \\\(gestures\) did not move post #\\\(n\) \(y \\\(y\)\) and no gesture is left for a recovery drag/);
  const capBeforeDrag=body.indexOf('no gesture is left for a recovery drag'),press=body.indexOf('start.press(');assert.ok(capBeforeDrag>0&&capBeforeDrag<press);
  assert.equal((body.match(/gestures \+= 1/g)||[]).length,2,'only the swipe and the drag count as gestures');
  assert.match(body,/lateReads \+= 1\n\s*moved = true/);
  assert.ok(!/lateReads \+= 1[^\n]*gestures|gestures \+= 1[^\n]*lateReads/.test(body));
  // bounded: at most 2 recoveries; the drag must move the post; otherwise notOperable decides (stop when out of view)
  assert.match(body,/if recoveries < 2 \{\n\s*recoveries \+= 1\n\s*settle\(1\.5\)/);
  assert.match(body,/moved = abs\(dragged - y\) > 1\n/);
  assert.match(body,/if moved \{ continue \}\n[^\n]*\n\s*let why = notOperable\(app, n, post, window\)\n\s*require\(why == nil,/);
  // the drag: inside y 100 .. navigation top - 60 (required, a stop otherwise), press-drag-hold once, no tap or firstMatch in it
  assert.match(body,/let navTop = navigationTop\(app, window\)\n\s*let \(from, to\) = recoveryDrag\(window, navTop, up: up\)\n\s*require\(from >= window\.minY \+ 100 && to >= window\.minY \+ 100 && max\(from, to\) <= navTop - 60,/);
  assert.match(body,/start\.press\(forDuration: 0\.05, thenDragTo: end, withVelocity: \.slow, thenHoldForDuration: 0\.3\)/);
  assert.equal((body.match(/\.press\(/g)||[]).length,1);
  const rec=body.slice(body.indexOf('if recoveries < 2'),body.indexOf('if moved { continue }'));
  assert.ok(!/\.tap\(\)|firstMatch|swipe(Up|Down)\(/.test(rec),'no tap, firstMatch or extra swipe in the recovery');
  assert.match(drag,/min\(window\.minY \+ window\.height \* 0\.70, navTop - 60\) : window\.minY \+ window\.height \* 0\.30/);
  // the trace: opened at the start, kept on success, and kept by record(_:) at any failure (requires do not return)
  assert.match(body,/scrollTrace = \["post #/);
  assert.match(body,/keepScrollTrace\(\)\n\s*return post/);
  assert.match(swift,/add\(tree\)\n\s*keepScrollTrace\(\)/);
  assert.match(swift,/a\.name = scrollTraceName\n\s*a\.lifetime = \.keepAlways/);
  assert.ok(!/scrollRecovery|keepTrace\(/.test(swift),'old helper gone');
});test('tab label (run 48924058502): bar and tabs are found by the exact tab label, author buttons never match',()=>{
  const swift=fs.readFileSync(path.join(HERE,'..','CaptureUITests','KeyboardCheckUITests.swift'),'utf8');
  assert.match(swift,/private func isTabLabel\(_ label: String, _ name: String\) -> Bool \{\n\s*let parts = label\.split\(separator: " ", omittingEmptySubsequences: false\)\n\s*return parts\.count == 2 && !parts\[0\]\.isEmpty && parts\[0\]\.count == 1 && String\(parts\[1\]\) == name\n/);
  const nav=swift.slice(swift.indexOf('private func navigationTop'),swift.indexOf('private func navigationTop')+2600);
  assert.match(nav,/child\.elementType == \.button && isTabLabel\(child\.label, l!\.profileTab\) && child\.frame\.minY >= window\.maxY - 140/);
  assert.ok(!/label\.contains\(l!\.profileTab\)/.test(swift),'no partial match on the profile tab');
  assert.match(nav,/require\(bars\.count == 1,/);
  assert.match(nav,/tabs >= 4 && abs\(bar\.midX - window\.midX\) <= 1,/);
  assert.match(nav,/return bars\[0\]\.children\.reduce\(bar\.minY\) \{ min\(\$0, \$1\.frame\.minY\) \}/);
  assert.match(swift,/\.filter \{ isTabLabel\(\$0\.label, label\) && \$0\.isHittable && \$0\.frame\.minY >= window\.maxY - 140 \}\n\s*require\(tabs\.count == 1,/);
  // same rule in JS on the labels seen in the saved trees
  const seg=s=>[...new Intl.Segmenter().segment(s)].length;
  const isTab=(label,name)=>{const p=label.split(' ');return p.length===2&&p[0]!==''&&seg(p[0])===1&&p[1]===name;};
  for(const [l,n] of [['👤 プロフ','プロフ'],['👤 Profile','Profile'],['💬 みんな','みんな'],['💬 Community','Community']])assert.ok(isTab(l,n),l);
  for(const [l,n] of [['テスト2 Testさんのプロフィール','プロフ'],["テスト1 Test's profile",'Profile'],['プロフ','プロフ'],['👤 プロフィール','プロフ'],
    ['👤  プロフ','プロフ'],['👤 プロフ 2','プロフ'],['ab プロフ','プロフ'],['👤 profile','Profile']])assert.ok(!isTab(l,n),l);
});