'use strict';
const fs=require('node:fs'),path=require('node:path');
const {bind}=require('./bind-staging.cjs');
function apply(dir,raw){
 const root=path.join(dir,'ios/App/App/public');
 const names=['index.html','binding.js'];
 const files=Object.fromEntries(names.map(n=>[n,fs.readFileSync(path.join(root,n),'utf8')]));
 const config=JSON.parse(raw);
 const built=bind(files,config);
 for(const name of names){
  const file=path.join(root,name);
  if(!fs.lstatSync(file).isFile())throw Error();
  fs.writeFileSync(file,built[name]);
  if(fs.readFileSync(file,'utf8')!==built[name])throw Error();
 }
}
if(require.main===module){
 try{
  if(!process.env.RUNNER_TEMP||process.env.GITHUB_REF!=='refs/heads/qa/intent-upload-1221'||
     process.env.GITHUB_RUN_ATTEMPT!=='1'||process.env.GITHUB_ACTIONS!=='true'||
     fs.realpathSync(process.cwd())!==fs.realpathSync(path.join(process.env.RUNNER_TEMP,'auth5')))throw Error();
  apply(process.cwd(),process.env.TRANSFER_AUTH_5);
 }catch{console.error('Private binding failed; upload blocked.');process.exitCode=1}
}
module.exports={apply};
