#!/usr/bin/env node
// Checks the generated web bundle of the capture build and prints the hosts the app may contact (one per line).
// Usage: node check-bundle.cjs <ios/App/App/public> <production host> <staging ref> <report dir>
// The host list comes from the bundle's Content-Security-Policy (the WebView enforces it); every other URL found in the
// bundle is written to the report for review, not trusted as complete.
'use strict';
const fs=require('node:fs'),path=require('node:path');
const [pub,prodHost,stagingRef,report]=process.argv.slice(2);
const fail=m=>{console.error('bundle check failed: '+m);process.exit(1);};
if(!pub||!prodHost||!stagingRef||!report)fail('usage');
fs.mkdirSync(report,{recursive:true});

const info=JSON.parse(fs.readFileSync(path.join(pub,'build-info.json'),'utf8'));
if(info.target!=='production')fail('target is not production');
if(info.serverSync!==false)fail('serverSync is not false');
if(info.iosEmailOnly!==true)fail('iosEmailOnly is not true');
if(new URL(info.supabaseUrl).hostname!==prodHost)fail('unexpected supabaseUrl host');
const cfg=fs.readFileSync(path.join(pub,'native-config.js'),'utf8');
if(!cfg.includes('"serverSync":false'))fail('native-config without serverSync:false');
if(!cfg.includes('"oauthProviders":[]'))fail('native-config offers OAuth sign-in');

const files=[];
(function walk(d){for(const e of fs.readdirSync(d,{withFileTypes:true})){const p=path.join(d,e.name);
  if(e.isDirectory())walk(p);else if(/\.(html|js|json|css)$/.test(e.name))files.push(p);}})(pub);
const urls=new Set();
for(const f of files){
  const s=fs.readFileSync(f,'utf8');
  if(s.includes(stagingRef))fail('staging reference in '+path.relative(pub,f));
  for(const m of s.matchAll(/\b(?:https?|wss?):\/\/[a-z0-9.-]+/gi))urls.add(m[0].toLowerCase());
}

const html=fs.readFileSync(path.join(pub,'index.html'),'utf8');
const metas=[...html.matchAll(/<meta http-equiv="Content-Security-Policy" content="([^"]+)"/g)];
if(metas.length!==1)fail('expected one CSP meta tag');
const csp=metas[0][1];
const hosts=new Set();
for(const dir of csp.split(';')){
  for(const tok of dir.trim().split(/\s+/).slice(1)){
    if(/^'|^(data|blob):$/.test(tok))continue;
    let u;try{u=new URL(tok);}catch{fail('CSP source that is not a URL: '+tok);}
    if(!/^(https|wss):$/.test(u.protocol)||u.hostname.includes('*'))fail('CSP source not allowed here: '+tok);
    hosts.add(u.hostname);
  }
}
if(!hosts.has(prodHost))fail('production host missing from CSP');
fs.writeFileSync(path.join(report,'csp.txt'),csp+'\n');
fs.writeFileSync(path.join(report,'urls-in-bundle.txt'),[...urls].sort().join('\n')+'\n');
process.stdout.write([...hosts].sort().join('\n')+'\n');
