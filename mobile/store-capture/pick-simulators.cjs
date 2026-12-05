#!/usr/bin/env node
// Picks the newest iOS runtime and, for it, the largest current iPhone (Pro Max) and the 13-inch iPad Pro.
// Usage: node pick-simulators.cjs <simctl list -j devicetypes runtimes output>. Fails instead of substituting another size.
'use strict';
const fs=require('node:fs');
const list=JSON.parse(fs.readFileSync(process.argv[2],'utf8'));
const fail=m=>{console.error('simulator choice failed: '+m);process.exit(1);};
const ver=v=>v.split('.').map(Number);
const newer=(a,b)=>{const x=ver(a),y=ver(b);for(let i=0;i<Math.max(x.length,y.length);i++){if((x[i]||0)!==(y[i]||0))return (x[i]||0)>(y[i]||0);}return false;};
const runtimes=(list.runtimes||[]).filter(r=>r.isAvailable&&r.platform==='iOS');
if(!runtimes.length)fail('no available iOS runtime');
const rt=runtimes.reduce((a,b)=>newer(b.version,a.version)?b:a);
const supported=new Set((rt.supportedDeviceTypes||[]).map(d=>d.identifier));
const types=(list.devicetypes||[]).filter(d=>supported.has(d.identifier));
const best=(re,key)=>{const c=types.map(d=>({d,m:d.name.match(re)})).filter(x=>x.m).sort((a,b)=>Number(b.m[1])-Number(a.m[1]));
  if(!c.length)fail('no '+key+' simulator for '+rt.name);return c[0].d;};
const iphone=best(/^iPhone (\d+) Pro Max$/,'iPhone Pro Max');
const ipad=best(/^iPad Pro 13-inch \(M(\d+)\)$/,'13-inch iPad Pro');
process.stdout.write(JSON.stringify({runtime:{id:rt.identifier,name:rt.name,version:rt.version},
  iphone:{id:iphone.identifier,name:iphone.name},ipad:{id:ipad.identifier,name:ipad.name}},null,2)+'\n');
