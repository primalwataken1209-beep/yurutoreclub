(()=>{
 'use strict';
 const msg=document.getElementById('msg'),button=document.querySelector('button');
 const expected='00000000-0000-4000-8000-0000000000cc';
 const client={supabaseUrl:origin,auth:{
   getSession:async()=>({data:{session:{user:{id:expected}}}}),
   getUser:async()=>({data:{user:{id:expected}}})
 }};
 button.onclick=async()=>{
   if(button.disabled)return;
   button.disabled=true;
   try{
     const result=await probe({locks:navigator.locks,client,expected,vault:getVault(),storage:localStorage});
     check(result==='restart'||result==='matched');
     msg.textContent=result==='restart'?'保存しました。この検証アプリを終了し、開き直してもう一度検査してください。':'照合一致。模擬認証で合成データを復旧できました。';
   }catch{msg.textContent='安全のため停止しました。再インストールせず、担当者にお知らせください。'}
 };
 button.disabled=false;
})();
