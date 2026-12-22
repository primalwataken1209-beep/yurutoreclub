'use strict';
function check(ok){if(!ok)throw Error('blocked')}
async function probe({locks,client,expected,vault,choose}){
 check(locks?.request&&client.supabaseUrl===endpoint&&/^[0-9a-f-]{36}$/.test(expected));
 return locks.request('transfer-lab-cleanup-v6',{mode:'exclusive',ifAvailable:true},async lock=>{
  check(lock);
  async function same(){
   const s=await client.auth.getSession();
   check(!s.error&&s.data.session?.user.id===expected);
  }
  async function verify(){
   await same();
   const u=await client.auth.getUser();
   check(!u.error&&u.data.user.id===expected);
   await same();
  }
  await verify();
  const has=(await vault.exists()).present;await same();
  let before=(await vault.snapshot()).value;await same();
  check(typeof has==='boolean'&&typeof before==='string');
  const sample={records:['walk','stretch'],furniture:[1,2,3,4,5,6]};
  const owner=await binding('uid',expected);
  const text=JSON.stringify(['lab-cleanup-v6',owner,sample]);
  async function receipt(phase,blob){
   const tag=await binding('completion-v6',JSON.stringify([text,phase,blob]));
   return JSON.stringify({phase,sample,blob,tag});
  }
  async function persist(value){
   await verify();
   check((await vault.replace({before,value})).value===value);
   await same();
   check((await vault.snapshot()).value===value);
   await same();
  }
  if(before===''){
   check(!has);
   const first=await receipt('preparing',null);
   await persist(first);
   before=first;
  }
  if(before===await receipt('preparing',null)){
   if(!await choose())return 'later';
   await verify();
   check((await vault.snapshot()).value===before&&(await vault.exists()).present===has);
   await same();
   const {blob}=await vault.createAndSeal({text,before});
   await same();
   check(typeof blob==='string'&&blob.length>0&&(await vault.open({blob})).text===text);
   await persist(await receipt('committed',blob));
   return 'interrupted';
  }
  const {phase,blob}=JSON.parse(before);
  check(before===await receipt(phase,blob));
  if(phase==='done'){
   check(!has&&blob===null);
   await same();return 'matched';
  }
  check((phase==='deleting'||(phase==='committed'&&has))&&typeof blob==='string'&&blob.length>0);
  if(has){
   check((await vault.open({blob})).text===text);
   if(phase==='committed'){
    const next=await receipt('deleting',blob);
    await persist(next);
    before=next;
   }
   await verify();
   check((await vault.finish({before,text})).done===true);
   await same();
   check((await vault.exists()).present===false);
  }
  await persist(await receipt('done',null));
  return 'matched';
 });
}
