'use strict';
const origin="https://knftduojdalnawvkbelt.supabase.co";
const key='lab-resume-v1';
const sample='synthetic-walk-1-furniture-6';
function check(ok){if(!ok)throw Error('blocked')}
async function probe({locks,client,expected,vault,storage}){
 check(locks?.request&&client.supabaseUrl===origin&&/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/.test(expected));
 return locks.request('transfer-lab-auth-v1',{mode:'exclusive',ifAvailable:true},async lock=>{
  check(lock);
  async function same(){
   const local=await client.auth.getSession();
   check(!local.error&&local.data.session?.user.id===expected);
  }
  await same();
  const verified=await client.auth.getUser();
  check(!verified.error&&verified.data.user?.id===expected);
  await same();
  const before=storage.getItem(key),has=(await vault.exists()).present;
  check(typeof has==='boolean'&&(has||before===null));
  const plain=JSON.stringify([origin,expected,sample]);
  await same();
  if(before===null){
   const {blob}=await (has?vault.resumeSeal:vault.createAndSeal)({text:plain});
   check(typeof blob==='string'&&blob.length>0&&!blob.includes(expected)&&!blob.includes(sample));
   await same();
   check((await vault.open({blob})).text===plain);
   await same();check(storage.getItem(key)===null);
   if(!has)return 'interrupted'; // Simulate termination before the first journal write.
   storage.setItem(key,blob);check(storage.getItem(key)===blob);
   return 'restart';
  }
  check((await vault.open({blob:before})).text===plain);
  await same();check(storage.getItem(key)===before);
  return 'matched';
 });
}
