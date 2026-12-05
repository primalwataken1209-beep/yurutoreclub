#!/usr/bin/env node
// Small, testable decisions for the IPv6 part of block-hosts.sh.
//   node check-ipv6.cjs addresses < "ifconfig -a" output
//     prints every IPv6 address that could be a source for traffic leaving the runner (not ::1, not link-local fe80::/10).
//   node check-ipv6.cjs local-refusal <nc exit code> <nc stderr file>
//     exit 0 only when nc failed with an error the kernel or resolver gives before any packet is sent
//     (no usable source address, no route, no IPv6 address for the name). Time-outs, refusals and any success exit 1:
//     they can mean a packet left the runner.
'use strict';
const fs=require('node:fs');
const [mode,...args]=process.argv.slice(2);

function sourceAddresses(text){
  const out=[];
  for(const line of text.split(/\r?\n/)){
    const m=line.match(/^\s*inet6\s+([0-9a-fA-F:.%a-zA-Z0-9]+)/);
    if(!m)continue;
    const a=m[1].split('%')[0].toLowerCase();
    if(a==='::1')continue;
    if(/^fe[89ab][0-9a-f]:/.test(a))continue; // fe80::/10 link-local: cannot be the source for another scope
    out.push(a);
  }
  return [...new Set(out)];
}
const LOCAL=[/Can't assign requested address/i,/No route to host/i,/Network is unreachable/i,
  /nodename nor servname provided/i,/No address associated with nodename/i];
const REMOTE=[/timed out/i,/Connection refused/i,/succeeded/i,/Connection reset/i];
function localRefusal(code,stderr){
  if(!Number.isInteger(code)||code===0)return false;
  if(REMOTE.some(r=>r.test(stderr)))return false;
  return LOCAL.some(r=>r.test(stderr));
}
module.exports={sourceAddresses,localRefusal};

if(require.main===module){
  if(mode==='addresses'){process.stdout.write(sourceAddresses(fs.readFileSync(0,'utf8')).map(a=>a+'\n').join(''));}
  else if(mode==='local-refusal'){process.exit(localRefusal(Number(args[0]),fs.readFileSync(args[1],'utf8'))?0:1);}
  else{console.error('usage');process.exit(2);}
}
