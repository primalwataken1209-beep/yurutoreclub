#!/usr/bin/env node
// Makes the four TEST-ONLY web bundles of the keyboard check: {target, fix} x {ja, en}.
// Usage: node prepare-variants.cjs <target public> <fix public> <mock template> <out dir>
//   <target public> / <fix public>: ios/App/App/public after "cap sync ios" of 29b5435 (1.0(8) source) and 2f047a1.
// Checks first, and stops at anything unexpected (no partial output is used):
//   1 the two bundles have the same files and differ only in app.bundle.js, and there only in the report note field:
//     the target has the inline 13px font, the fix does not (so the run compares exactly that change);
//   2 each test copy differs from its source only in vendor/supabase.js (replaced by the fictional, network-free stand-in)
//     and index.html, where only connect-src of the one Content-Security-Policy changes to 'none'.
// Writes <out>/<variant>-<lang>/ (full public folder) and <out>/variants.json (sizes and SHA-256 of what differs).
'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const [targetPub,fixPub,templateFile,out]=process.argv.slice(2);
const fail=m=>{console.error('variant preparation failed: '+m);process.exit(1);};
if(!targetPub||!fixPub||!templateFile||!out)fail('usage');
if(fs.existsSync(out))fail('output exists: '+out);
const PROD_ORIGIN='https://eszheiabjwehcbrteqza.supabase.co';
const PROD_CONNECT='connect-src '+PROD_ORIGIN;
// <meta ... content="a b; c d"> -> [{name:'a',sources:['b'],text:'a b'}, ...] (names lower-cased, empty directives dropped)
const cspDirectives=meta=>{const m=meta.match(/content="([^"]+)"$/);if(!m)fail('CSP meta without content');
  return m[1].split(';').map(s=>s.trim()).filter(Boolean).map(text=>{const [name,...sources]=text.split(/\s+/);return {name:name.toLowerCase(),sources,text};});};
const TARGET_NOTE=/placeholder: t\('legal\.reportNotePh'\),[\s\S]{0,200}?resize: 'vertical',\s*fontSize: 13,\s*lineHeight: 1\.6,/g;
const FIX_NOTE=/placeholder: t\('legal\.reportNotePh'\),[\s\S]{0,200}?resize: 'vertical',\s*lineHeight: 1\.6,/g;
const sha=b=>crypto.createHash('sha256').update(b).digest('hex');
const list=d=>{const o=[];(function w(p){for(const e of fs.readdirSync(p,{withFileTypes:true})){const q=path.join(p,e.name);
  if(e.isSymbolicLink())fail('symbolic link in bundle: '+q);e.isDirectory()?w(q):o.push(path.relative(d,q).split(path.sep).join('/'));}})(d);return o.sort();};
const read=(d,f)=>fs.readFileSync(path.join(d,f));
const count=(s,re)=>(s.match(re)||[]).length;

// 1 target vs fix
const lt=list(targetPub),lf=list(fixPub);
if(JSON.stringify(lt)!==JSON.stringify(lf))fail('the two bundles do not have the same files');
for(const need of ['index.html','app.bundle.js','vendor/supabase.js'])if(!lt.includes(need))fail('missing '+need);
const differ=lt.filter(f=>!read(targetPub,f).equals(read(fixPub,f)));
if(JSON.stringify(differ)!==JSON.stringify(['app.bundle.js']))fail('bundles differ in '+JSON.stringify(differ)+', expected only app.bundle.js');
const tb=read(targetPub,'app.bundle.js').toString('utf8'),fb=read(fixPub,'app.bundle.js').toString('utf8');
if(count(tb,TARGET_NOTE)!==1||count(tb,FIX_NOTE)!==0)fail('target bundle: report note field is not the 13px one');
if(count(fb,TARGET_NOTE)!==0||count(fb,FIX_NOTE)!==1)fail('fix bundle: report note field still has an inline font size');
if(tb.replace(TARGET_NOTE,m=>m.replace(/fontSize: 13,\s*/,''))!==fb)fail('app.bundle.js differs elsewhere than the note field font size');

// 2 test copies
const template=fs.readFileSync(templateFile,'utf8');
if(count(template,/__YT_LANG__/g)!==1)fail('template must contain __YT_LANG__ once');
if(/\bfetch\s*\(|XMLHttpRequest|WebSocket|sendBeacon|importScripts/.test(template))fail('the stand-in must not contain network calls');
const manifest={purpose:'TEST ONLY: iOS Simulator keyboard check; not a signed build, not the store build',
  source:{target:{appBundleSha256:sha(Buffer.from(tb))},fix:{appBundleSha256:sha(Buffer.from(fb))}},variants:[]};
fs.mkdirSync(out,{recursive:true});
for(const [variant,src] of [['target',targetPub],['fix',fixPub]]){
  for(const lang of ['ja','en']){
    const dest=path.join(out,`${variant}-${lang}`);
    fs.cpSync(src,dest,{recursive:true,errorOnExist:true,force:false});
    const html=read(src,'index.html').toString('utf8');
    const metas=html.match(/<meta http-equiv="Content-Security-Policy" content="[^"]+"/g)||[];
    if(metas.length!==1)fail('expected one CSP meta tag');
    // Directive by directive (not a text prefix): exactly one connect-src, whose only source is the production origin.
    // 'none' next to any other source would be ignored by the browser, so an extra source must stop the preparation.
    const before=cspDirectives(metas[0]);
    const connect=before.filter(d=>d.name==='connect-src');
    if(connect.length!==1||connect[0].sources.length!==1||connect[0].sources[0]!==PROD_ORIGIN)fail('CSP connect-src is not the production host only');
    const testMeta=metas[0].replace(connect[0].text,"connect-src 'none'");
    const after=cspDirectives(testMeta);
    const ac=after.filter(d=>d.name==='connect-src');
    if(ac.length!==1||JSON.stringify(ac[0].sources)!=="[\"'none'\"]")fail('test CSP connect-src is not exactly \'none\'');
    if(JSON.stringify(after.filter(d=>d.name!=='connect-src'))!==JSON.stringify(before.filter(d=>d.name!=='connect-src')))fail('test CSP changed another directive');
    if(html.split(metas[0]).length!==2)fail('CSP meta tag text is not unique');
    const testHtml=html.replace(metas[0],testMeta);
    fs.writeFileSync(path.join(dest,'index.html'),testHtml);
    const mock=Buffer.from(template.replace('__YT_LANG__',lang),'utf8');
    fs.writeFileSync(path.join(dest,'vendor','supabase.js'),mock);
    // re-check the copy against its source
    const ld=list(dest);
    if(JSON.stringify(ld)!==JSON.stringify(lt))fail(`${variant}-${lang}: file list changed`);
    const changed=ld.filter(f=>!read(src,f).equals(read(dest,f)));
    if(JSON.stringify(changed)!==JSON.stringify(['index.html','vendor/supabase.js']))fail(`${variant}-${lang}: changed ${JSON.stringify(changed)}`);
    if(testHtml.replace("connect-src 'none'",PROD_CONNECT)!==html)fail(`${variant}-${lang}: index.html changed beyond connect-src`);
    manifest.variants.push({name:`${variant}-${lang}`,variant,lang,files:ld.length,changedFromSource:changed,
      indexHtmlSha256:sha(Buffer.from(testHtml)),standInSha256:sha(mock),appBundleSha256:sha(read(dest,'app.bundle.js'))});
  }
}
fs.writeFileSync(path.join(out,'variants.json'),JSON.stringify(manifest,null,2)+'\n');
console.log(manifest.variants.map(v=>`${v.name}: ${v.files} files, changed ${v.changedFromSource.join(' ')}, app.bundle.js ${v.appBundleSha256}`).join('\n'));
