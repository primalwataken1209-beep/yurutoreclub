'use strict';
// In-memory staging package builder. Do not write private outputs to a checkout or CI logs.
const project='https://knftduojdalnawvkbelt.supabase.co';
function bind(files,config){
 if(!config||config.project!==project||!/^sb_publishable_[a-zA-Z0-9_-]{24,}$/.test(config.key)||
    ![config.emailTag,config.uidTag].every(x=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x))||
    config.emailTag===config.uidTag||Object.keys(config).sort().join()!=='emailTag,key,project,uidTag')
   throw Error('Missing or invalid staging binding');
 const src=files['index.html'];
 const placeholder="connect-src 'none'";
 if(files['binding.js'].trim()!=='window.proofConfig=null;'||src.split(placeholder).length!==2)
  throw Error('Not a sealed offline package');
 const allowed=project+'/auth/v1/token '+project+'/auth/v1/user';
 return {...files,'binding.js':'window.proofConfig=Object.freeze('+JSON.stringify(config)+');',
   'index.html':src.replace(placeholder,'connect-src '+allowed).replace('本人確認の予行','本人確認').replace('通信停止中。実際のアカウントは入力しないでください。','準備中です。入力欄が有効になるまでお待ちください。')};
}
module.exports={bind};
