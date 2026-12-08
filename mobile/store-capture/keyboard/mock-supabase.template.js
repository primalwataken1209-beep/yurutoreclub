/* TEST-ONLY stand-in for vendor/supabase.js in the simulator keyboard check (never in a signed build or the store).
   prepare-variants.cjs writes one copy per language, with the language placeholder below replaced by "ja" or "en".
   No network: it makes no request of any kind (prepare-variants.cjs refuses a stand-in that names one). Reads return fictional data (12 users, 30 long posts, one signed-in
   fictional user); every write, RPC other than the follow counts, function call and upload is refused and counted.
   The count is shown to the UI test as the accessibility label of a 1 pt element: "yt-mock lang=.. writes=N". */
(function(){
  'use strict';
  var LANG='__YT_LANG__';
  try{ localStorage.setItem('yurutore_language',LANG); }catch(e){}
  var ME='00000000-0000-4000-8000-000000000001';
  var users=[],posts=[],i;
  for(i=0;i<12;i++)users.push({id:'00000000-0000-4000-8000-0000000001'+(i<10?'0':'')+i,nickname:'テスト'+(i+1)+' Test',
    avatar_url:null,region:null,intro:'',hitokoto:'',created_at:'2026-11-01T00:00:00Z'});
  var long='長い本文の試験です。This is a long test post body. ';
  for(i=0;i<30;i++)posts.push({id:'00000000-0000-4000-9000-0000000000'+(i<10?'0':'')+i,user_id:users[i%12].id,
    body:'#'+(i+1)+' '+long.repeat(1+(i%4)),activity_type:'walk',
    created_at:new Date(Date.UTC(2026,11,7,12,0,0)-i*3600e3).toISOString(),image_path:null});
  var me={id:ME,nickname:'わたし Me',avatar_url:null,region:null,intro:'',hitokoto:'',created_at:'2026-11-01T00:00:00Z'};
  var profiles=users.concat([me]);
  var writes=[];
  window.__ytMockWrites=writes;
  function showCount(){
    var el=document.getElementById('yt-mock-marker');
    if(!el){
      if(!document.body)return;
      el=document.createElement('div');el.id='yt-mock-marker';el.setAttribute('role','img');
      el.style.cssText='position:fixed;left:0;top:0;width:1px;height:1px;overflow:hidden;opacity:0.02;pointer-events:none;z-index:2147483647';
      document.body.appendChild(el);
    }
    el.setAttribute('aria-label','yt-mock lang='+LANG+' writes='+writes.length);
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',showCount);else showCount();
  function refuse(what){writes.push(what);showCount();return {data:null,error:{message:'TEST: write refused',code:'TEST'}};}
  function rows(table,f){
    if(table==='posts'){
      var p=posts;
      if(f.user_id)p=p.filter(function(x){return x.user_id===f.user_id;});
      if(f.in.user_id)p=p.filter(function(x){return f.in.user_id.indexOf(x.user_id)>=0;});
      return p;
    }
    if(table==='profiles'||table==='public_profiles'){
      var ids=f.in.id||(f.id?[f.id]:null);
      return profiles.filter(function(x){return !ids||ids.indexOf(x.id)>=0;});
    }
    return [];
  }
  function builder(table){
    var f={in:{}},op='select',single=false,head=false,b;
    function self(){return b;}
    b={
      select:function(c,o){if(o&&o.head)head=true;return b;},
      insert:function(){op='insert';return b;},upsert:function(){op='upsert';return b;},
      update:function(){op='update';return b;},delete:function(){op='delete';return b;},
      eq:function(k,v){f[k]=v;return b;},in:function(k,v){f.in[k]=v;return b;},
      neq:self,is:self,order:self,limit:self,range:self,gt:self,lt:self,gte:self,lte:self,or:self,not:self,filter:self,match:self,
      maybeSingle:function(){single=true;return b;},single:function(){single=true;return b;},
      then:function(ok,ng){
        var r;
        if(op!=='select')r=refuse(table+' '+op);
        else{var d=rows(table,f);r=head?{data:null,count:d.length,error:null}:{data:single?(d[0]||null):d,count:d.length,error:null};}
        return Promise.resolve(r).then(ok,ng);
      }
    };
    return b;
  }
  var session={access_token:'test-not-a-token',token_type:'bearer',expires_in:3600,expires_at:4102444800,refresh_token:'test-not-a-token',
    user:{id:ME,email:'me@example.test',email_confirmed_at:'2026-11-01T00:00:00Z',app_metadata:{provider:'email',providers:['email']},user_metadata:{}}};
  function ok(v){return Promise.resolve(v);}
  var client={
    auth:{
      getSession:function(){return ok({data:{session:session},error:null});},
      getUser:function(){return ok({data:{user:session.user},error:null});},
      onAuthStateChange:function(){return {data:{subscription:{unsubscribe:function(){}}}};},
      startAutoRefresh:function(){return ok();},stopAutoRefresh:function(){return ok();},
      refreshSession:function(){return ok({data:{session:session},error:null});},
      signOut:function(){return ok(refuse('auth.signOut'));},
      signInWithPassword:function(){return ok(refuse('auth.signInWithPassword'));},
      signUp:function(){return ok(refuse('auth.signUp'));},
      signInWithOAuth:function(){return ok(refuse('auth.signInWithOAuth'));},
      exchangeCodeForSession:function(){return ok(refuse('auth.exchangeCodeForSession'));},
      resetPasswordForEmail:function(){return ok(refuse('auth.resetPasswordForEmail'));},
      updateUser:function(){return ok(refuse('auth.updateUser'));},
      resend:function(){return ok(refuse('auth.resend'));}
    },
    from:builder,
    rpc:function(name){
      if(name==='yt_follow_counts')return ok({data:[{following_count:0,followers_count:0}],error:null});
      return ok(refuse('rpc '+name));
    },
    functions:{invoke:function(name){return ok(refuse('functions.invoke '+name));}},
    storage:{from:function(){return {
      createSignedUrls:function(){return ok({data:[],error:null});},
      createSignedUrl:function(){return ok({data:null,error:{message:'TEST'}});},
      download:function(){return ok({data:null,error:{message:'TEST'}});},
      upload:function(){return ok(refuse('storage.upload'));},
      remove:function(){return ok(refuse('storage.remove'));}
    };}},
    channel:function(){var c={on:function(){return c;},subscribe:function(){return c;},unsubscribe:function(){}};return c;},
    removeChannel:function(){}
  };
  window.supabase={createClient:function(){return client;}};
})();
