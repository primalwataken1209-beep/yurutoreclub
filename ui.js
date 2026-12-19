const msg=document.querySelector('#msg'),button=document.querySelector('button');
function stop(){button.hidden=true;msg.textContent='確認を停止しました。再保存せずにお知らせください。'}
(async()=>{try{
 const ns=window.YT_NATIVE_STORAGE,store=window.localStorage;
 const {keys,pack}=req('./BR-1219-transfer.cjs'),{applyAtBoot}=req('./BR-1219-boot.cjs'),{exact}=req('./BR-1219-exact.cjs');
 const ctx={project:'knftduojdalnawvkbelt',uid:'00000000-0000-0000-0000-000000000000'};
 const [a,b]=keys(ctx.uid,'android'),[dest]=keys(ctx.uid,'ios');
 const slots=()=>Object.keys(store).filter(k=>/^yurutore[-_]/.test(k));
 function check(ok){if(!ok)throw Error()}
 function valid(){return slots().length===2&&exact(JSON.parse(store.getItem(dest)),JSON.parse(store.getItem(b)))}

 async function disk(){
   const gen=ns.status().gen;
   const file=await window.Capacitor.registerPlugin('Filesystem').readFile({directory:'LIBRARY_NO_CLOUD',path:gen%2?'yt-records-b.json':'yt-records-a.json',encoding:'utf8'});
   const snap=JSON.parse(file.data);
   check(snap.format===1&&snap.gen===gen&&Object.keys(snap.keys).length===2&&[dest,b].every(k=>snap.keys[k]===store.getItem(k)));
 }
 const status=ns.status();
 check(ns.platform==='ios'&&window.Capacitor.isNativePlatform()&&!status.blocked);
 if(status.gen>0){
   check(['restored','intact'].includes(status.status)&&valid());
   await disk();msg.textContent='再起動後の照合一致　歩行1件・家具6点';
 }else{
   check(!slots().length&&['empty','intact'].includes(status.status));
   msg.textContent='保存したら、このアプリだけを完全に終了して開き直してください。';
   button.hidden=false;
   button.onclick=async()=>{
    if(button.disabled)return;button.disabled=true;button.hidden=true;
    try{
     const data={[a]:{auth:ctx.uid,pandaPoints:2,reports:[{id:'r1730000000000',ts:1730000000000,aid:'walk',photo:null,note:''}]},[b]:{seen:[],everOk:['rug','table','zabuton','plant_large','pawmat','floorlamp']}};
     const packet=await pack(ctx,{getItem:k=>JSON.stringify(data[k])},'android');
     check(!slots().length&&ns.status().gen===0&&!ns.status().blocked);
     await applyAtBoot({...packet,session:()=>ctx,storage:store,exclusive:true,persist:async()=>{
       const gen=ns.status().gen; await ns.flush();const x=ns.status();return x.status==='saved'&&x.gen>gen&&!x.blocked;
     }});
     check(valid());await disk();msg.textContent='保存完了。このアプリを完全に終了し、もう一度開いてください。';
    }catch{stop()}
   };
 }
}catch{stop()}
})();
