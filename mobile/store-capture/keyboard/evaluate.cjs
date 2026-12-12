#!/usr/bin/env node
// Judges the keyboard check from what the runs left, without turning a failure or a missing record into a pass.
// Usage:
//   node evaluate.cjs <runs dir (run-keyboard.sh out)> <block-check.txt> <network-report.txt> <out dir>
//     writes <out>/evaluation.json and <out>/summary.md (Japanese, also the job summary); exit 0 only for overall "fix-passed"
//   node evaluate.cjs --one <run name> <runs dir>
//     judges one finished run for run-keyboard.sh; exit 0 only if it may go on (fix: pass; target: expected-fail-zoom or
//     passed-no-zoom), otherwise exit 1 and run-keyboard.sh stops there.
//
// A run's result must be complete and well-formed before anything is decided from it:
//   setup ok, xcodebuild exit consistent with "completed", attachment export exit 0, one result attachment of this run;
//   every check an {id: string, ok: boolean}; ids unique; a completed run has exactly REQUIRED (in order), a stopped one a
//   prefix of it; zoom keys known, verdict one of none/zoom/undetermined, checkIndex an integer; a completed run has all four.
// Then:
//   any *KeyboardShown failed     -> keyboard-not-shown (setup or simulator problem; nothing about the app is decided)
//   fix: completed, every check ok, all four zoom verdicts "none" -> pass; anything else is not a pass
//   target (29b5435 = 1.0(8)), reported and never required to pass:
//     expected-fail-zoom: completed, a "zoom" verdict, and every failed check is one of AFTER_ZOOM and comes after the first
//       zoom (the defect the fix is for). Writes, typing, the stand-in, menus, block confirms, deletion confirms and anything
//       before the zoom are never excused, and a stop (missing record) is never excused, even after the zoom.
//     passed-no-zoom: completed, every check ok, all "none" (then the fix may be unnecessary; stated, not hidden)
// Reused results (reused/reused.json, runs.tsv setup "reused", copied by run-keyboard.sh instead of running): only the runs
// of the fixed set REUSED_EXPECT, listed there once, with the build pinned (fix 2f047a1 / old build 29b5435), the recorded
// exits, every listed file (manifest and result) matching its SHA-256 and the result being one of them; then judged as above
// and accepted only as the category pinned for that run (fix: pass; the 3 old-build runs decided in run 48927811379: their
// recorded result). Anything else about a reused run is an infrastructure failure. target-ipad-en is never reused.
// Overall "fix-passed" (exit 0) needs: block check passed, 0 drops logged during the runs, all 8 runs judged, no
// infra/keyboard-not-shown, all 4 fix runs pass, all 4 target runs expected-fail-zoom or passed-no-zoom.
'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');

const ORDER=[];for(const v of ['fix','target'])for(const d of ['iphone','ipad'])for(const l of ['ja','en'])ORDER.push({name:`${v}-${d}-${l}`,variant:v,device:d,lang:l});
const ROUND=p=>[`${p}SheetShown`,`${p}BaselineNotZoomed`,`${p}KeyboardShown`,`${p}FieldAboveKeyboard`,`${p}Typed`,`${p}KeyboardClosed`,`${p}CancelReachable`,`${p}SheetClosed`];
const REQUIRED=['standInLoaded1','feedMenuShown','feedMenuClosed','feedScrollKeptMenu','writesA1',
  'feedBlockShown','feedBlockClosed','feedScrollKeptBlock','writesA2',...ROUND('feed'),'feedScrollKept','writesA3',
  'standInLoaded2','profileBlockClosed','profileStillOpen1','writesB1','profileMenuShown','profileMenuClosed','writesB2',
  ...ROUND('profile'),'profileStillOpen2','writesB3',
  'standInLoaded3','deletion1Closed','writesC1','deletion2Closed','writesC2','noWrites'];
// Failures the old build may show only as consequences of a measured zoom (keyboard round and what depends on closing it).
const AFTER_ZOOM=new Set(['feed','profile'].flatMap(p=>[`${p}FieldAboveKeyboard`,`${p}KeyboardClosed`,`${p}CancelReachable`,`${p}SheetClosed`])
  .concat(['feedScrollKept','profileStillOpen2']));
const ZOOM_KEYS=['feedKeyboard','feedAfterKeyboard','profileKeyboard','profileAfterKeyboard'];
const VERDICTS=new Set(['none','zoom','undetermined']);
const CONTINUE={fix:new Set(['pass']),target:new Set(['expected-fail-zoom','passed-no-zoom'])};

const readText=f=>{try{return fs.readFileSync(f,'utf8');}catch{return null;}};
function attachments(dir){
  const m=readText(path.join(dir,'manifest.json'));if(m===null)return null;
  let j;try{j=JSON.parse(m);}catch{return null;}
  const found=[];(function walk(o){if(Array.isArray(o))o.forEach(walk);else if(o&&typeof o==='object'){
    if(typeof o.exportedFileName==='string'&&typeof o.suggestedHumanReadableName==='string')found.push(o);Object.values(o).forEach(walk);}})(j);
  return found;
}
function runTable(runsDir){
  const t=readText(path.join(runsDir,'runs.tsv'));const rows={};
  if(t===null)return rows;
  for(const line of t.split('\n').slice(1)){if(!line.trim())continue;const [name,setup,code,ecode]=line.split('\t');rows[name]={setup,code,ecode};}
  return rows;
}

// The fixed reused set (same as REUSED_RUNS in run-keyboard.sh), pinned here in full, not only by name: each run's source
// Actions run, test commit, app build (fixSha for a fix run, targetSha for an old-build run; app.bundle.js SHA-256 as in that
// run's report/variants.json), the one category it must be judged again as (fix: pass; the 3 old-build runs of run
// 48927811379: their recorded result), its exits and the SHA-256 of each kept file. reused/reused.json must state exactly
// the same for each, each once (so its data cannot be swapped by editing the ledger and its hashes together), and the kept
// copies in reused/attachments-<name>/ must be exactly those files with those SHA-256. Any problem invalidates the whole
// ledger.
const FIX_SHA='2f047a1798398ab7e87c26cab3410b9a9b280612',TARGET_SHA='29b54350c5edcf9cbe0c1314f52b005ed0c62446';
const REUSED_PIN={
  'fix-iphone-ja':{'run':'48548034386','testCommit':'5cdb5b4850e3798c5b23781a87a4502ea33b5885','fixSha':'2f047a1798398ab7e87c26cab3410b9a9b280612','appBundleSha256':'0e20b0994c5c3eed005badbbea4b00dceebcf1014724027ffd16eb5c8f7ccb6d','category':'pass','xcodebuildExit':'0','exportExit':'0','files':{'manifest.json':'8b12e62ad276843df35ab90585e42781a554735c0cf11550e9ac5835bc8b9000','43384D1C-095F-4BBC-8AED-C029CB802753.json':'914348bfbbee27448ed0cce3fba9d28fbda45fcf49c9b526d09b369a5cbc492a'}},
  'fix-iphone-en':{'run':'48548034386','testCommit':'5cdb5b4850e3798c5b23781a87a4502ea33b5885','fixSha':'2f047a1798398ab7e87c26cab3410b9a9b280612','appBundleSha256':'0e20b0994c5c3eed005badbbea4b00dceebcf1014724027ffd16eb5c8f7ccb6d','category':'pass','xcodebuildExit':'0','exportExit':'0','files':{'manifest.json':'5f00dbd6912ae6a8c7eafd3a5f7a98d349980b140069fc240f9669e801ebdb15','C96331A2-4384-40D7-B7C5-4E1F3364A4FB.json':'cd16eb0363ad745214c4e7865f6b1bd9defebecb43ef1150c62073224e1cac75'}},
  'fix-ipad-ja':{'run':'48563565674','testCommit':'796f84a11479c9475217f29ab68069c9a4604d07','fixSha':'2f047a1798398ab7e87c26cab3410b9a9b280612','appBundleSha256':'0e20b0994c5c3eed005badbbea4b00dceebcf1014724027ffd16eb5c8f7ccb6d','category':'pass','xcodebuildExit':'0','exportExit':'0','files':{'manifest.json':'81e9f5e200bc06165f903d303a2ea442363fa0fe895bc9fef19396f5d8efe13b','492F7C0C-CA87-4EBF-B99A-6B02FA01668C.json':'049a626aa1309c75ebb23084067dbc2d1af8e76b6753138c53ce1b25a3368f74'}},
  'fix-ipad-en':{'run':'48924058502','testCommit':'4c500efc20db77b10f67bd9e1178a1864cefcce7','fixSha':'2f047a1798398ab7e87c26cab3410b9a9b280612','appBundleSha256':'0e20b0994c5c3eed005badbbea4b00dceebcf1014724027ffd16eb5c8f7ccb6d','category':'pass','xcodebuildExit':'0','exportExit':'0','files':{'manifest.json':'236dc7beb7adae7f12c7ca41831752739f19ed1675e1a373483b4a546526fe2b','6FAD0F13-BDF2-41C7-961F-5F429B4BA330.json':'274ae8388f42944b778ae345a71b1a1f0575bb1c0d39ee4ad8f25fc6bf1a64b0'}},
  'target-iphone-ja':{'run':'48927811379','testCommit':'49426fa98039c8beb711ad2bc4d10c98cac2307f','targetSha':'29b54350c5edcf9cbe0c1314f52b005ed0c62446','appBundleSha256':'03f8deb033d9b65d1277ad09a6d106a3438156ff1975d842f8631d670859448d','category':'expected-fail-zoom','xcodebuildExit':'0','exportExit':'0','files':{'manifest.json':'dd0124940599b9f55b2a6fa550886a826bb1c775078aace4bb7d49789e6e85a7','CC2EED80-2A0B-4C84-8AEA-921E891E73AC.json':'7e3aca50471a7317fc00b96362e2814268119422889453bdb02e9dc6214a164e'}},
  'target-iphone-en':{'run':'48927811379','testCommit':'49426fa98039c8beb711ad2bc4d10c98cac2307f','targetSha':'29b54350c5edcf9cbe0c1314f52b005ed0c62446','appBundleSha256':'03f8deb033d9b65d1277ad09a6d106a3438156ff1975d842f8631d670859448d','category':'expected-fail-zoom','xcodebuildExit':'0','exportExit':'0','files':{'manifest.json':'3eb73ddc9d26a773a031dbcfcc2d0c894fc64daa0846341e788a287745db59c0','EEADDDF3-1763-46B7-B858-9B85A189C082.json':'a32cfe9d4c53f69fe4c59d67446b38d2f4c19cc661f73b1104f71e702e13e90a'}},
  'target-ipad-ja':{'run':'48927811379','testCommit':'49426fa98039c8beb711ad2bc4d10c98cac2307f','targetSha':'29b54350c5edcf9cbe0c1314f52b005ed0c62446','appBundleSha256':'03f8deb033d9b65d1277ad09a6d106a3438156ff1975d842f8631d670859448d','category':'passed-no-zoom','xcodebuildExit':'0','exportExit':'0','files':{'manifest.json':'2026b7baded762ebeea353c040f241eba290728dbe48f114d7b82ccd05251875','71A17092-91D7-4BF6-8965-6E09B2EA597C.json':'0ee7d798adbb6792e18a48d25ff411fde61b51e00605edcd0f24145a3d5d00ef'}}};
const REUSED_EXPECT=Object.fromEntries(Object.entries(REUSED_PIN).map(([n,p])=>[n,p.category]));
const REUSED_FIXED=Object.keys(REUSED_EXPECT);
const REUSED_DIR=path.join(__dirname,'reused');
function ledger(){
  const t=readText(path.join(REUSED_DIR,'reused.json'));if(t===null)return {error:'reuse ledger missing'};
  let j;try{j=JSON.parse(t);}catch{return {error:'reuse ledger is not valid JSON'};}
  if(!j||!Array.isArray(j.runs))return {error:'reuse ledger without a runs list'};
  const names=j.runs.map(x=>x&&x.name);
  if(names.some(n=>typeof n!=='string'))return {error:'reuse ledger entry without a name'};
  const dup=names.filter((n,i)=>names.indexOf(n)!==i);if(dup.length)return {error:'reuse ledger lists a run twice: '+dup.join(' ')};
  if(JSON.stringify([...names].sort())!==JSON.stringify([...REUSED_FIXED].sort()))return {error:'reuse ledger does not list exactly '+REUSED_FIXED.join(' ')+': '+names.join(' ')};
  for(const x of j.runs){
    const p=REUSED_PIN[x.name],keys=Object.keys(p);
    if(JSON.stringify(Object.keys(x))!==JSON.stringify(['name',...keys]))return {error:x.name+': ledger fields are not '+keys.join(' ')};
    for(const k of keys)if(JSON.stringify(x[k])!==JSON.stringify(p[k]))return {error:x.name+': '+k+' in the ledger is not the pinned one'};
    if((x.fixSha??FIX_SHA)!==FIX_SHA||(x.targetSha??TARGET_SHA)!==TARGET_SHA||!!x.fixSha===!!x.targetSha||!!x.fixSha!==x.name.startsWith('fix-'))return {error:x.name+': build is not the pinned one'};
    if(!/^\d+$/.test(String(x.xcodebuildExit??''))||!/^\d+$/.test(String(x.exportExit??'')))return {error:x.name+': exits missing'};
    if(!x.files||typeof x.files!=='object'||Array.isArray(x.files)||!x.files['manifest.json']||Object.keys(x.files).length<2)return {error:x.name+': files missing from the ledger'};
    const dir=path.join(REUSED_DIR,'attachments-'+x.name);let kept;try{kept=fs.readdirSync(dir).sort();}catch{return {error:x.name+': kept copies missing'};}
    if(JSON.stringify(kept)!==JSON.stringify(Object.keys(x.files).sort()))return {error:x.name+': kept copies are not the ledger files'};
    for(const [f,h] of Object.entries(x.files))if(crypto.createHash('sha256').update(fs.readFileSync(path.join(dir,f))).digest('hex')!==h)return {error:x.name+': kept copy differs from the ledger: '+f};
  }
  return {runs:j.runs};
}
function reusedEntry(name){
  const l=ledger();if(l.error)return null;
  return l.runs.find(x=>x.name===name)||null;
}
function judge(runsDir,r,row){
  const res=judgeRun(runsDir,r,row);
  if(res.reused&&res.category!==REUSED_EXPECT[r.name]){res.reasons.push('a reused result is accepted only as its pinned category '+REUSED_EXPECT[r.name]+' (judged now: '+res.category+')');res.category='infra';}
  return res;
}
function judgeRun(runsDir,r,row){
  const res={name:r.name,variant:r.variant,device:r.device,lang:r.lang,row:row||null,reasons:[]};
  const set=(c,why)=>{res.category=c;if(why)res.reasons.push(why);return res;};
  if(!row)return set('not-run','not run (an earlier run stopped the check, or the step did not reach it)');
  let reused=null;
  if(row.setup==='reused'){
    if(!REUSED_FIXED.includes(r.name))return set('infra','marked reused but not in the fixed reused set');
    reused=reusedEntry(r.name);
    if(!reused)return set('infra','reuse ledger not valid: '+ledger().error);
    if(row.code!==reused.xcodebuildExit||row.ecode!==reused.exportExit)return set('infra','reused exits differ from the record');
    const files=reused.files&&typeof reused.files==='object'&&!Array.isArray(reused.files)?Object.entries(reused.files):[];
    if(files.length<2||!reused.files['manifest.json'])return set('infra','reused record without its files');
    for(const [f,h] of files){
      let b;try{b=fs.readFileSync(path.join(runsDir,'attachments-'+r.name,f));}catch{return set('infra','reused file missing: '+f);}
      if(crypto.createHash('sha256').update(b).digest('hex')!==h)return set('infra','reused file differs from the record: '+f);
    }
    res.reused={run:reused.run,testCommit:reused.testCommit,build:reused.fixSha||reused.targetSha};
    res.reasons.push(`run ${reused.run} の結果を再利用（試験コード ${String(reused.testCommit).slice(0,7)}、今回は実行していない）`);
  }else if(row.setup!=='ok')return set('infra','setup '+row.setup);
  if(row.ecode!=='0')return set('infra',`attachment export exit ${row.ecode} (xcodebuild exit ${row.code})`);
  if(!/^\d+$/.test(row.code||''))return set('infra','xcodebuild exit unknown: '+row.code);
  const att=attachments(path.join(runsDir,'attachments-'+r.name));
  if(!att)return set('infra',`no attachment manifest (xcodebuild exit ${row.code})`);
  const hits=att.filter(e=>e.suggestedHumanReadableName.startsWith('keyboard-check-result')&&/\.json$/i.test(e.exportedFileName));
  if(hits.length!==1)return set('infra',`${hits.length} result attachments (xcodebuild exit ${row.code})`);
  if(reused&&!Object.prototype.hasOwnProperty.call(reused.files,hits[0].exportedFileName))return set('infra','the reused result file is not one of the recorded files');
  let j;try{j=JSON.parse(readText(path.join(runsDir,'attachments-'+r.name,hits[0].exportedFileName)));}catch{return set('infra','result is not JSON');}
  if(!j||j.schema!=='yurutore-keyboard-check-1'||j.variant!==r.variant||j.device!==r.device||j.lang!==r.lang)return set('infra','result does not belong to this run');
  if(typeof j.completed!=='boolean')return set('infra','result without "completed"');
  res.completed=j.completed;res.stoppedAt=j.stoppedAt||null;res.stopReason=j.stopReason||null;res.window=j.window||null;res.writesTotal=j.writesTotal;
  if(res.completed&&row.code!=='0')return set('infra',`result completed but xcodebuild exit ${row.code}`);
  if(!res.completed&&row.code==='0')return set('infra','xcodebuild exit 0 but the result did not complete');
  // checks: well-formed, unique, exactly the required list (completed) or a prefix of it (stopped)
  if(!Array.isArray(j.checks))return set('infra','result without checks');
  if(!j.checks.every(c=>c&&typeof c==='object'&&typeof c.id==='string'&&typeof c.ok==='boolean'))return set('infra','a check is not {id: string, ok: boolean}');
  const ids=j.checks.map(c=>c.id);
  const dup=ids.filter((x,i)=>ids.indexOf(x)!==i);
  if(dup.length)return set('infra','duplicate checks: '+[...new Set(dup)].join(' '));
  const unknown=ids.filter(x=>!REQUIRED.includes(x));
  if(unknown.length)return set('infra','unknown checks: '+unknown.join(' '));
  if(res.completed&&JSON.stringify(ids)!==JSON.stringify(REQUIRED))
    return set('infra','checks missing or out of order: missing '+(REQUIRED.filter(x=>!ids.includes(x)).join(' ')||'none'));
  if(!res.completed&&JSON.stringify(ids)!==JSON.stringify(REQUIRED.slice(0,ids.length)))return set('infra','checks of the stopped run are not in the required order');
  res.checks=j.checks;
  // zoom: well-formed, all four when completed
  if(!j.zoom||typeof j.zoom!=='object'||Array.isArray(j.zoom))return set('infra','result without zoom');
  const zk=Object.keys(j.zoom);
  if(zk.some(k=>!ZOOM_KEYS.includes(k)))return set('infra','unknown zoom keys: '+zk.filter(k=>!ZOOM_KEYS.includes(k)).join(' '));
  for(const k of zk){const v=j.zoom[k];
    if(!v||!VERDICTS.has(v.verdict)||!Number.isInteger(v.checkIndex)||v.checkIndex<0||v.checkIndex>ids.length)return set('infra','zoom '+k+' is malformed');}
  if(res.completed&&zk.length!==ZOOM_KEYS.length)return set('infra','zoom not measured: '+ZOOM_KEYS.filter(k=>!zk.includes(k)).join(' '));
  res.zoom=j.zoom;res.verdicts=Object.fromEntries(zk.map(k=>[k,j.zoom[k].verdict]));

  const failed=j.checks.map((c,i)=>({...c,index:i})).filter(c=>!c.ok);
  res.failed=failed.map(c=>c.id);
  const kb=failed.filter(c=>/KeyboardShown$/.test(c.id));
  if(kb.length)return set('keyboard-not-shown',kb.map(c=>c.id+': '+(c.detail||'')).join('; '));
  const zooms=zk.filter(k=>j.zoom[k].verdict==='zoom');
  if(!res.completed)return set('stopped',`stopped at ${res.stoppedAt}: ${res.stopReason}`+(zooms.length?' (after a zoom; a missing record is not excused)':''));
  if(r.variant==='fix'){
    if(failed.length)return set('fail','failed: '+res.failed.join(' '));
    if(zooms.length)return set('fail','fix zoomed at '+zooms.join(' '));
    if(zk.some(k=>j.zoom[k].verdict!=='none'))return set('undetermined','zoom verdicts: '+zk.map(k=>k+'='+j.zoom[k].verdict).join(' '));
    return set('pass','');
  }
  if(zooms.length){
    const first=Math.min(...zooms.map(k=>j.zoom[k].checkIndex));
    res.firstZoom=zooms.find(k=>j.zoom[k].checkIndex===first);
    const excused=failed.filter(c=>AFTER_ZOOM.has(c.id)&&c.index>=first);
    const real=failed.filter(c=>!excused.includes(c));
    res.consequences=excused.map(c=>c.id);
    if(real.length)return set('fail','not excused by the zoom: '+real.map(c=>c.id+(c.index<first?' (before the zoom)':'')).join(' '));
    return set('expected-fail-zoom','zoom at '+res.firstZoom);
  }
  if(failed.length)return set('fail','failed without a zoom: '+res.failed.join(' '));
  if(zk.some(k=>j.zoom[k].verdict!=='none'))return set('undetermined','zoom verdicts: '+zk.map(k=>k+'='+j.zoom[k].verdict).join(' '));
  return set('passed-no-zoom','');
}

if(process.argv[2]==='--reused-exits'){
  // For run-keyboard.sh: prints "<xcodebuild exit>\t<export exit>" of a run of the fixed reused set; exit 1 (with the reason)
  // if the ledger or its kept copies are not valid, exit 2 for a run outside the fixed set.
  const name=process.argv[3];
  if(!REUSED_FIXED.includes(name)){console.error('not in the fixed reused set: '+name);process.exit(2);}
  const l=ledger();if(l.error){console.error(l.error);process.exit(1);}
  const x=l.runs.find(e=>e.name===name);process.stdout.write(x.xcodebuildExit+'\t'+x.exportExit);process.exit(0);
}
if(process.argv[2]==='--one'){
  const [,, ,name,runsDir]=process.argv;
  const r=ORDER.find(x=>x.name===name);
  if(!r||!runsDir){console.error('usage: evaluate.cjs --one <run name> <runs dir>');process.exit(2);}
  const res=judge(runsDir,r,runTable(runsDir)[name]);
  const ok=CONTINUE[r.variant].has(res.category);
  console.log(`${name}: ${res.category}${res.reasons.length?' ('+res.reasons.join('; ')+')':''} -> ${ok?'continue':'STOP'}`);
  process.exit(ok?0:1);
}

const [runsDir,blockFile,netFile,out]=process.argv.slice(2);
if(!runsDir||!blockFile||!netFile||!out){console.error('usage: evaluate.cjs <runs dir> <block-check.txt> <network-report.txt> <out dir>');process.exit(2);}
const rows=runTable(runsDir);
const runs=ORDER.map(r=>judge(runsDir,r,rows[r.name]));
const block=readText(blockFile);
const blockPassed=block!==null&&/^result=passed$/m.test(block)&&!/^result=failed$/m.test(block);
const net=readText(netFile)||'';
const m=net.match(/^dropped packets logged during and after the capture: (\d+)$/m);
const drops=m?Number(m[1]):null;
const problems=[];
if(!blockPassed)problems.push('通信遮断の確認が passed でない');
if(drops===null)problems.push('通信の記録で実行中の遮断件数が読めない');
else if(drops>0)problems.push(`実行中に遮断先への送信が ${drops} 件記録された（遮断はされたが「通信なし」ではない）`);
for(const r of runs)if(['infra','keyboard-not-shown'].includes(r.category))problems.push(`${r.name}: ${r.category}（${r.reasons.join('; ')}）`);
const fixRuns=runs.filter(r=>r.variant==='fix'),targetRuns=runs.filter(r=>r.variant==='target');
const fixPassed=fixRuns.every(r=>r.category==='pass');
const targetResolved=targetRuns.every(r=>CONTINUE.target.has(r.category));
const notRun=runs.filter(r=>r.category==='not-run').map(r=>r.name);
const reusedRuns=runs.filter(r=>r.reused).map(r=>({name:r.name,...r.reused,category:r.category}));
const overall=problems.length?'infra-or-setup-problem':!fixPassed?'fix-not-passed':targetResolved?'fix-passed':'fix-passed-target-unresolved';
const LABEL={pass:'合格','expected-fail-zoom':'旧版の想定不合格（拡大を再現）','passed-no-zoom':'旧版でも拡大せず全項目合格',
  fail:'不合格',stopped:'途中停止（記録不足。拡大の後でも許容しない）',undetermined:'拡大の判定不能（合格扱いしない）',
  'keyboard-not-shown':'キーボード未表示（環境の問題の可能性、アプリの判定なし）',infra:'基盤の障害・記録の不備','not-run':'未実行（先の停止による）'};
const lines=['# iOS シミュレータ キーボード試験の判定',
  '署名済み IPA ではない: 同じソースを署名なしでシミュレータ用にビルドし、Supabase を合成データの偽物に差し替え、通信を遮断した試験。',
  '',`総合: ${{'fix-passed':'修正版 2f047a1 は全 4 回合格、旧版 29b5435 の 4 回も判定済み',
    'fix-passed-target-unresolved':'修正版 2f047a1 は全 4 回合格。ただし旧版 29b5435 に判定の付かない回があり、比較は未完了',
    'fix-not-passed':'修正版 2f047a1 に合格しない回、または未実行の回がある','infra-or-setup-problem':'基盤・環境・記録の問題があり判定できない'}[overall]}`,
  `通信遮断の確認: ${blockPassed?'passed':'passed でない'} / 実行中に記録された遮断先への送信: ${drops===null?'不明':drops}`,
  ...(notRun.length?[`想定外の失敗で停止したため未実行: ${notRun.join(' ')}`]:[]),
  ...(reusedRuns.length?[`今回は実行せず前回の結果を再利用（ハッシュ照合のうえ同じ規則で再判定）: ${reusedRuns.map(x=>`${x.name}（run ${x.run}、試験コード ${String(x.testCommit).slice(0,7)}、${LABEL[x.category]}）`).join(' ')}`]:[]),'',
  '| 回 | 判定 | 詳細 |','|---|---|---|',
  ...runs.map(r=>`| ${r.name} | ${LABEL[r.category]} | ${[...r.reasons,r.consequences&&r.consequences.length?'拡大の後の失敗（許容した項目）: '+r.consequences.join(' '):''].filter(Boolean).join(' / ').replace(/\|/g,'/')} |`),
  '',...(problems.length?['## 基盤・環境・記録の問題',...problems.map(p=>'- '+p),'']:[]),
  '拡大の判定: ページ全体の幅と画面の幅の比、およびシートの題と「やめる」の高さのフォーカス前との比を合わせて判定（x や幅だけでは断定しない）。どれにも当てはまらなければ判定不能。',
  '書込み: 各操作の直後と各再起動の前に偽物の拒否件数 0 を必須とし、3 回の起動の合計も 0 を必須とする（旧版でも拡大の副作用として許容しない）。'];
fs.mkdirSync(out,{recursive:true});
fs.writeFileSync(path.join(out,'evaluation.json'),JSON.stringify({overall,blockPassed,dropsDuringRuns:drops,problems,notRun,reused:reusedRuns,required:REQUIRED,runs},null,2)+'\n');
fs.writeFileSync(path.join(out,'summary.md'),lines.join('\n')+'\n');
console.log(lines.join('\n'));
process.exit(overall==='fix-passed'?0:1);
