'use strict';
// The signed-test builder must supply an independently verified, private account binding.
// This module never trusts a UID entered by the tester or an email alone.
const endpoint='https://knftduojdalnawvkbelt.supabase.co';
async function binding(tag,value){
 const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode([endpoint,tag,value].join('|')));
 return Array.from(new Uint8Array(bytes),b=>b.toString(16).padStart(2,'0')).join('');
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
 return await probe({locks:navigator.locks,client:{auth,supabaseUrl:client.supabaseUrl},expected:id,vault:getVault(),storage:localStorage});
}
(()=>{
 const by=id=>document.getElementById(id),button=by('start'),msg=by('msg');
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
   check(!controller.signal.aborted&&['matched','restart','interrupted'].includes(result));
   msg.textContent=result==='interrupted'?'中断試験の準備完了。アプリを終了し、同じ検証アカウントで再度ログインしてください。':result==='matched'?'本人照合・復旧一致':'保存完了。アプリを終了し、同じ検証アカウントで再度ログインしてください。';
  }catch{msg.textContent='確認を停止しました。再インストールせず、担当者へお知らせください。'}
  finally{input.password='';clearTimeout(timer);stop()}
 };
 const config=window.proofConfig;
 if(config&&config.project===endpoint&&/^sb_publishable_[a-zA-Z0-9_-]+$/.test(config.key)&&
   [config.uidTag,config.emailTag].every(tag=>/^[a-f0-9]{64}$/.test(tag))&&navigator.locks?.request){
   try{getVault()}catch{return}
   msg.textContent='検証専用のアカウントでログインしてください。個人用アカウントは使用しないでください。';
   by('account').disabled=by('password').disabled=button.disabled=false;
 }
})();
