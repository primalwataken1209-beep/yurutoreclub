#!/usr/bin/env node
// Judges the keyboard check from what the runs left, without turning a failure into a pass.
// Usage: node evaluate.cjs <runs dir (run-keyboard.sh out)> <block-check.txt> <network-report.txt> <out dir>
// Writes <out>/evaluation.json and <out>/summary.md (Japanese, also for the job summary). Exit 0 only when (overall fix-passed):
//   the block check passed, no blocked-host drop was logged during the runs, all 8 runs left a result, the software keyboard
//   appeared in every run, all 4 fix runs (2f047a1) passed every check with zoom "none" at the keyboard and after it, and every
//   target run got one of the two decided outcomes below (otherwise fix-passed-target-unresolved, exit 1: the comparison is incomplete).
// The target (29b5435 = 1.0(8)) is reported, never required to pass:
//   expected-fail-zoom   the page zoomed at the keyboard (the defect the fix is for); later failures are listed as consequences
//   passed-no-zoom       no zoom and every check passed (then the fix may be unnecessary; stated, not hidden)
//   fail-before-zoom     a check failed (or the test stopped) before any zoom was measured: a real failure, not "expected"
// Categories of any run: pass, expected-fail-zoom, passed-no-zoom, fail, fail-before-zoom, stopped, undetermined,
// keyboard-not-shown (setup/simulator problem: nothing about the app is decided), infra (no usable result).
'use strict';
const fs=require('node:fs'),path=require('node:path');
const [runsDir,blockFile,netFile,out]=process.argv.slice(2);
if(!runsDir||!blockFile||!netFile||!out){console.error('usage: evaluate.cjs <runs dir> <block-check.txt> <network-report.txt> <out dir>');process.exit(2);}
const NAMES=[];for(const v of ['target','fix'])for(const d of ['iphone','ipad'])for(const l of ['ja','en'])NAMES.push({name:`${v}-${d}-${l}`,variant:v,device:d,lang:l});
const readText=f=>{try{return fs.readFileSync(f,'utf8');}catch{return null;}};

function attachments(dir){
  const m=readText(path.join(dir,'manifest.json'));if(m===null)return null;
  let j;try{j=JSON.parse(m);}catch{return null;}
  const found=[];(function walk(o){if(Array.isArray(o))o.forEach(walk);else if(o&&typeof o==='object'){
    if(typeof o.exportedFileName==='string'&&typeof o.suggestedHumanReadableName==='string')found.push(o);Object.values(o).forEach(walk);}})(j);
  return found;
}

function runTable(){
  const t=readText(path.join(runsDir,'runs.tsv'));const rows={};
  if(t===null)return rows;
  for(const line of t.split('\n').slice(1)){if(!line.trim())continue;const [name,setup,code,ecode]=line.split('\t');rows[name]={setup,code,ecode};}
  return rows;
}

function judge(r,row){
  const res={name:r.name,variant:r.variant,device:r.device,lang:r.lang,row:row||null,reasons:[]};
  const set=(c,why)=>{res.category=c;if(why)res.reasons.push(why);return res;};
  if(!row)return set('infra','no line in runs.tsv (not run)');
  if(row.setup!=='ok')return set('infra','setup '+row.setup);
  const att=attachments(path.join(runsDir,'attachments-'+r.name));
  if(!att)return set('infra',`no attachments (xcodebuild exit ${row.code}, export exit ${row.ecode})`);
  const hits=att.filter(e=>e.suggestedHumanReadableName.startsWith('keyboard-check-result')&&/\.json$/i.test(e.exportedFileName));
  if(hits.length!==1)return set('infra',`${hits.length} result attachments (xcodebuild exit ${row.code})`);
  let j;try{j=JSON.parse(readText(path.join(runsDir,'attachments-'+r.name,hits[0].exportedFileName)));}catch{return set('infra','result is not JSON');}
  if(j.schema!=='yurutore-keyboard-check-1'||j.variant!==r.variant||j.device!==r.device||j.lang!==r.lang)return set('infra','result does not belong to this run');
  if(!Array.isArray(j.checks)||typeof j.zoom!=='object'||j.zoom===null)return set('infra','result without checks');
  res.completed=j.completed===true;res.stoppedAt=j.stoppedAt||null;res.stopReason=j.stopReason||null;
  res.checks=j.checks;res.zoom=j.zoom;res.window=j.window||null;
  const failed=j.checks.map((c,i)=>({...c,index:i})).filter(c=>c.ok!==true);
  res.failed=failed.map(c=>c.id);
  // The test passing in xcodebuild must agree with the result: a completed result with a failing exit, or the reverse, is not trusted.
  if(res.completed&&row.code!=='0')return set('infra',`result completed but xcodebuild exit ${row.code}`);
  if(!res.completed&&row.code==='0')return set('infra','xcodebuild exit 0 but the result did not complete');
  const kb=j.checks.filter(c=>/KeyboardShown$/.test(c.id));
  if(kb.some(c=>c.ok!==true))return set('keyboard-not-shown',kb.filter(c=>c.ok!==true).map(c=>c.id+': '+c.detail).join('; '));
  const verdicts=Object.entries(j.zoom).map(([k,v])=>({key:k,verdict:v&&v.verdict,index:v&&v.checkIndex}));
  res.verdicts=Object.fromEntries(verdicts.map(v=>[v.key,v.verdict]));
  const zooms=verdicts.filter(v=>v.verdict==='zoom');
  const expectedKeys=res.completed?['feedKeyboard','feedAfterKeyboard','profileKeyboard','profileAfterKeyboard']:[];
  const missing=expectedKeys.filter(k=>!(k in j.zoom));
  if(missing.length)return set('infra','zoom not measured: '+missing.join(' '));
  if(zooms.length){
    const first=Math.min(...zooms.map(v=>typeof v.index==='number'?v.index:Infinity));
    const before=failed.filter(c=>c.index<first);
    res.firstZoom=zooms.find(v=>v.index===first)?.key||zooms[0].key;
    res.consequences=failed.filter(c=>c.index>=first).map(c=>c.id);
    if(!res.completed)res.consequences.push('stopped: '+res.stoppedAt);
    if(r.variant==='fix')return set('fail','fix zoomed at '+res.firstZoom);
    if(before.length||!Number.isFinite(first))return set('fail-before-zoom','failed before the zoom: '+before.map(c=>c.id).join(' '));
    return set('expected-fail-zoom','zoom at '+res.firstZoom);
  }
  if(!res.completed)return set('stopped',`stopped at ${res.stoppedAt}: ${res.stopReason}`);
  if(failed.length)return set(r.variant==='target'?'fail-before-zoom':'fail','failed: '+failed.map(c=>c.id).join(' '));
  if(verdicts.some(v=>v.verdict!=='none'))return set('undetermined','zoom verdicts: '+verdicts.map(v=>v.key+'='+v.verdict).join(' '));
  return set(r.variant==='fix'?'pass':'passed-no-zoom','');
}

const rows=runTable();
const runs=NAMES.map(r=>judge(r,rows[r.name]));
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
const infra=problems.length>0;
const targetResolved=targetRuns.every(r=>['expected-fail-zoom','passed-no-zoom'].includes(r.category));
const overall=infra?'infra-or-setup-problem':!fixPassed?'fix-not-passed':targetResolved?'fix-passed':'fix-passed-target-unresolved';
const LABEL={pass:'合格','expected-fail-zoom':'旧版の想定不合格（拡大を再現）','passed-no-zoom':'旧版でも拡大せず全項目合格',
  fail:'不合格','fail-before-zoom':'不合格（拡大の前に失敗）',stopped:'途中停止（原因は記録を確認）',undetermined:'拡大の判定不能（合格扱いしない）',
  'keyboard-not-shown':'キーボード未表示（環境の問題の可能性、アプリの判定なし）',infra:'基盤の障害（結果なし）'};
const lines=['# iOS シミュレータ キーボード試験の判定',
  '署名済み IPA ではない: 同じソースを署名なしでシミュレータ用にビルドし、Supabase を合成データの偽物に差し替え、通信を遮断した試験。',
  '',`総合: ${overall==='fix-passed'?'修正版 2f047a1 は全 4 回合格、旧版 29b5435 の 4 回も判定済み':overall==='fix-passed-target-unresolved'?'修正版 2f047a1 は全 4 回合格。ただし旧版 29b5435 に判定の付かない回があり、比較は未完了':overall==='fix-not-passed'?'修正版 2f047a1 に合格しない回がある':'基盤・環境の問題があり判定できない'}`,
  `通信遮断の確認: ${blockPassed?'passed':'passed でない'} / 実行中に記録された遮断先への送信: ${drops===null?'不明':drops}`,'',
  '| 回 | 判定 | 詳細 |','|---|---|---|',
  ...runs.map(r=>`| ${r.name} | ${LABEL[r.category]} | ${[...r.reasons,r.consequences&&r.consequences.length?'以後の失敗（拡大の結果）: '+r.consequences.join(' '):''].filter(Boolean).join(' / ').replace(/\|/g,'/')} |`),
  '',...(problems.length?['## 基盤・環境の問題',...problems.map(p=>'- '+p),'']:[]),
  '## 旧版 29b5435（1.0(8)）',...targetRuns.map(r=>`- ${r.name}: ${LABEL[r.category]}`),
  '','拡大の判定: ページ全体の幅と画面の幅の比、およびシートの題と「やめる」の高さのフォーカス前との比を合わせて判定（x や幅だけでは断定しない）。どれにも当てはまらなければ判定不能。'];
fs.mkdirSync(out,{recursive:true});
fs.writeFileSync(path.join(out,'evaluation.json'),JSON.stringify({overall,blockPassed,dropsDuringRuns:drops,problems,runs},null,2)+'\n');
fs.writeFileSync(path.join(out,'summary.md'),lines.join('\n')+'\n');
console.log(lines.join('\n'));
process.exit(overall==='fix-passed'?0:1);
