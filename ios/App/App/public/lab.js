'use strict';
// The signed-test builder must supply an independently verified, private account binding.
// This module never trusts a UID entered by the tester or an email alone.
const endpoint='https://knftduojdalnawvkbelt.supabase.co';
async function binding(tag,value){
 const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode([endpoint,tag,value].join('|')));
 return Array.from(new Uint8Array(bytes),b=>b.toString(16).padStart(2,'0')).join('');
}
const en=/^en/i.test(navigator.language);
function chooseRetry(signal){
 check(!signal.aborted&&!document.hidden);
 const el=id=>document.getElementById(id),panel=el('choice'),yes=el('retry'),no=el('later');
 el('msg').textContent=en?'Transfer incomplete. Autosave paused. Retry with sample data?':'移行は未完了です。自動保存を停止中です。合成データで再取り込みしますか？';
 yes.textContent=en?'Retry import':'再取り込み';no.textContent=en?'Later':'後で';
 return new Promise(resolve=>{
  let settled=false;
  function finish(ok){
   if(settled)return;
   settled=true;panel.hidden=true;yes.onclick=no.onclick=null;
   signal.removeEventListener('abort',cancel);
   resolve(ok&&!signal.aborted&&!document.hidden);
  }
  function cancel(){finish(false)}
  yes.onclick=()=>finish(true);no.onclick=cancel;
  signal.addEventListener('abort',cancel,{once:true});
  panel.hidden=false;no.focus();
 });
}
async function inspectIdentity(config,credentials,signal){
 const email=credentials.email.trim().toLowerCase();
 check(config&&config.project===endpoint&&/^sb_publishable_[a-zA-Z0-9_-]+$/.test(config.key));
 check(await binding('email',email)===config.emailTag&&/^[a-f0-9]{64}$/.test(config.uidTag));
 const alive=()=>check(!signal.aborted&&!document.hidden);
 alive();
 const transport=async(input,init={})=>{
  alive();
  const url=String(input);
  check((url===endpoint+'/auth/v1/token?grant_type=password'&&init.method==='POST')||
    (url===endpoint+'/auth/v1/user'&&init.method==='GET'));
  return fetch(url,{...init,credentials:'omit',cache:'no-store',redirect:'error',referrerPolicy:'no-referrer',signal});
 };
 const client=window.supabase.createClient(endpoint,config.key,{
  auth:{autoRefreshToken:false,persistSession:false,detectSessionInUrl:false},
  global:{fetch:transport}
 });
 const signed=await client.auth.signInWithPassword({email,password:credentials.password});
 credentials.password='';
 alive();
 const id=signed.data?.user?.id;
 check(!signed.error&&id&&await binding('uid',id)===config.uidTag);
 const auth={
  async getSession(){alive();const res=await client.auth.getSession();alive();return res},
  async getUser(){
   const res=await client.auth.getUser();alive();
   check(!res.error&&res.data.user?.id===id&&res.data.user.email_confirmed_at&&
    res.data.user.email?.toLowerCase()===email&&res.data.user.is_anonymous===false);
   return res;
  }
 };
 return await probe({locks:navigator.locks,client:{auth,supabaseUrl:client.supabaseUrl},expected:id,vault:getVault(),choose:()=>chooseRetry(signal)});
}
(()=>{
 const by=id=>document.getElementById(id),button=by('start'),msg=by('msg');
 if(en){
  document.documentElement.lang='en';
  document.querySelector('h1').textContent='Test only · Recovery';
  by('account').parentNode.firstChild.textContent='Test email';
  by('password').parentNode.firstChild.textContent='Test password';
  button.textContent='Verify';
  msg.textContent='Offline. Do not enter personal account details.';
 }
 const clear=()=>{by('account').value='';by('password').value=''};
 let controller;
 const stop=()=>{clear();controller?.abort()};
 document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()});
 window.addEventListener('pagehide',stop);
 button.onclick=async()=>{
  if(button.disabled)return;
  button.disabled=true;
  by('account').disabled=by('password').disabled=true;
  controller=new AbortController();
  const timer=setTimeout(stop,30000);
  const input={email:by('account').value,password:by('password').value};clear();
  try{
   check(input.password&&input.email&&window.Capacitor?.isNativePlatform()&&window.Capacitor.getPlatform()==='ios');
   getVault();check(navigator.locks?.request);
   const result=await inspectIdentity(window.proofConfig,input,controller.signal);
   check(!controller.signal.aborted&&['matched','interrupted','later'].includes(result));
   if(result==='later'){
    msg.textContent=en?'Transfer incomplete. Restart and sign in again to retry.':'移行は未完了です。再起動して同じ検証アカウントで再ログインすると再取り込みできます。';
    return;
   }
   if(en){
    msg.textContent=result==='interrupted'?'Sample saved. Restart and sign in again.':'Verified. 2 records, 6 items, no test key.';
    return;
   }
   msg.textContent=result==='interrupted'?'合成記録を保存しました。アプリを終了し、同じ検証アカウントで再度ログインしてください。':'本人照合・復旧一致。記録2件・家具6点、検証鍵なし。';
  }catch{msg.textContent=en?'Stopped. Do not reinstall.':'確認を停止しました。再インストールせず、担当者へお知らせください。'}
  finally{input.password='';clearTimeout(timer);stop()}
 };
 const config=window.proofConfig;
 if(config&&config.project===endpoint&&/^sb_publishable_[a-zA-Z0-9_-]+$/.test(config.key)&&
   [config.uidTag,config.emailTag].every(tag=>/^[a-f0-9]{64}$/.test(tag))&&navigator.locks?.request){
   try{getVault()}catch{return}
   msg.textContent=en?'Sign in with the test account only.':'検証専用のアカウントでログインしてください。個人用アカウントは使用しないでください。';
   by('account').disabled=by('password').disabled=button.disabled=false;
 }
})();
