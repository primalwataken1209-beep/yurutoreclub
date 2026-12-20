(()=>{
 const c=window.Capacitor;
 if(!c||!c.isNativePlatform()||c.getPlatform()!=='ios'||typeof c.nativePromise!=='function')return;
 const fs=Object.freeze(Object.fromEntries(['readFile','writeFile','deleteFile','stat'].map(name=>[name,opts=>c.nativePromise('Filesystem',name,opts)])));
 c.registerPlugin=name=>name==='Filesystem'?fs:null;
})();

const connectVault=function vault(plugin){
 const value=async(p,k,t)=>{const v=(await p)?.[k];if(typeof v!==t)throw Error('blocked');return v};
 return {
 exists:()=>value(plugin.exists(),'present','boolean'),
 createAndSeal:text=>value(plugin.createAndSeal({text}),'blob','string'),
 open:blob=>value(plugin.open({blob}),'text','string'),
 drop:async()=>{if(!await value(plugin.drop(),'done','boolean'))throw Error('blocked')}
 };
};

(async()=>{
 const show=text=>document.getElementById('msg').textContent=text;
 if(document.readyState==='loading')await new Promise(r=>document.addEventListener('DOMContentLoaded',r,{once:true}));
 try{
  const c=window.Capacitor;
  if(location.origin!=='capacitor://localhost'&&!(location.protocol==='capacitor:'&&location.host==='localhost'))throw Error();
  if(!c?.isNativePlatform()||c.getPlatform()!=='ios'||!navigator.locks)throw Error();
  await navigator.locks.request('yuruippo-qa-storage-v3',{mode:'exclusive',ifAvailable:true},async lock=>{
   if(!lock){show('別の画面で使用中です');return}
   const call=(n,o={})=>c.nativePromise('LabVault',n,o);
   const v=connectVault({exists:()=>call('exists'),createAndSeal:o=>call('createAndSeal',o),open:o=>call('open',o),drop:()=>call('drop')});
   const id='qa-synthetic-v1',sample='歩行1件 / walk / 6',raw=localStorage.getItem(id);
   // Only synthetic QA data. Never discard an unmarked key.
   const pending='qa:restart-synthetic';
   const mark=value=>{
    localStorage.setItem(id,value);
    if(localStorage.getItem(id)!==value)throw Error();
   };
   const clearKey=async()=>{
    if(await v.exists())await v.drop();
    if(await v.exists())throw Error();
   };
   if(raw===null||raw===pending){
    if(raw===pending)await clearKey();
    if(await v.exists())throw Error();
    mark(pending);
    const blob=await v.createAndSeal(sample);
    if(!blob||blob.includes(':')||await v.open(blob)!==sample)throw Error();
    mark(blob);
    show('検査用の控えを保存しました。この検証アプリだけを終了し、再度開いてください。');
   }else{
    if(!await v.exists()||await v.open(raw)!==sample)throw Error();
    mark(pending);
    await v.drop();if(await v.exists())throw Error();
    localStorage.removeItem(id);
    if(localStorage.getItem(id)!==null)throw Error();
    const s=document.createElement('script');s.src='native-storage.js';document.head.appendChild(s);
   }
   await new Promise(()=>{});
  });
 }catch{show('安全のため検査を停止しました。')}
})();
