const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const app=fs.readFileSync(path.join(__dirname,'../../app.js'),'utf8');
const gate=vm.runInNewContext('('+app.match(/function canShowEveningPair[\s\S]*?\n}/)[0]+')');
for(const [name,checked,id,owner,anonymous,expected] of [
 ['no session',true,null,'guest',false,false],['guest',true,'guest','guest',false,false],
 ['not checked',false,'a','a',false,false],['missing owner',true,'a',null,false,false],
 ['account change',true,'b','a',false,false],['anonymous',true,'a','a',true,false],
 ['member',true,'a','a',false,true],['blank',true,'','',false,false]
])test('evening pair: '+name,()=>assert.equal(gate(checked,id===null?null:{user:{id,is_anonymous:anonymous}},owner),expected));
