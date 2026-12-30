#!/usr/bin/env node
// Collects the two screenshots per job exported from the result bundles, checks their pixel sizes against the App Store sizes below,
// and writes images/ and manifest.json. Usage: node collect-images.cjs <capture out dir> <simulators.json> <candidate sha> <dest>
// Sizes (portrait, pixels) from Apple's "Screenshot specifications"; re-check the page before each run.
'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const [src,picksFile,sha,dest]=process.argv.slice(2);
const fail=m=>{console.error('image check failed: '+m);process.exit(1);};
if(!/^[0-9a-f]{40}$/.test(sha||''))fail('candidate sha');
const picks=JSON.parse(fs.readFileSync(picksFile,'utf8'));
const ACCEPTED={iphone:[[1320,2868],[1290,2796],[1260,2736]],ipad:[[2064,2752],[2048,2732]]};
const pngSize=b=>{if(b.readUInt32BE(0)!==0x89504e47||b.toString('ascii',12,16)!=='IHDR')fail('not a PNG');return [b.readUInt32BE(16),b.readUInt32BE(20)];};
const entries=dir=>{const m=JSON.parse(fs.readFileSync(path.join(dir,'manifest.json'),'utf8'));const found=[];
  (function walk(o){if(Array.isArray(o))o.forEach(walk);else if(o&&typeof o==='object'){
    if(typeof o.exportedFileName==='string'&&typeof o.suggestedHumanReadableName==='string')found.push(o);Object.values(o).forEach(walk);}})(m);
  return found;};
fs.mkdirSync(path.join(dest,'images'),{recursive:true});
const out=[];
const {SHOT_DEVICE:dev,SHOT_LANG:lang}=process.env;
if(!['iphone','ipad'].includes(dev)||!['ja','en'].includes(lang))fail('unexpected selection');
{
  const dir=path.join(src,`attachments-${dev}-${lang}`);
  for(const shot of ['1-record','2-room']){
    const want=`${dev}-${lang}-${shot}`;
    const hits=entries(dir).filter(e=>e.suggestedHumanReadableName.startsWith(want)&&/\.png$/i.test(e.exportedFileName));
    if(hits.length!==1)fail(`${want}: ${hits.length} attachments`);
    const buf=fs.readFileSync(path.join(dir,hits[0].exportedFileName));
    const [w,h]=pngSize(buf);
    if(!ACCEPTED[dev].some(([a,b])=>a===w&&b===h))fail(`${want}: ${w}x${h} is not an accepted ${dev} size`);
    const file=`${want}.png`;
    fs.writeFileSync(path.join(dest,'images',file),buf);
    out.push({file,device:dev,simulator:picks[dev].name,runtime:picks.runtime.name,language:lang,screen:shot.slice(2),
      width:w,height:h,sha256:crypto.createHash('sha256').update(buf).digest('hex')});
  }
}
fs.writeFileSync(path.join(dest,'manifest.json'),JSON.stringify({candidate:sha,source:'iOS Simulator (not a device), unsigned Release build, trial with fictional local data',
  createdAt:new Date().toISOString(),images:out},null,2)+'\n');
console.log(out.map(o=>`${o.file} ${o.width}x${o.height} ${o.sha256}`).join('\n'));
