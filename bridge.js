(()=>{
 const c=window.Capacitor;
 if(!c||!c.isNativePlatform()||c.getPlatform()!=='ios'||typeof c.nativePromise!=='function')return;
 const fs=Object.freeze(Object.fromEntries(['readFile','writeFile','deleteFile','stat'].map(name=>[name,opts=>c.nativePromise('Filesystem',name,opts)])));
 c.registerPlugin=name=>name==='Filesystem'?fs:null;
})();
