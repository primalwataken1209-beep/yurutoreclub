'use strict';
function getVault(){
 const c=window.Capacitor;
 check(c&&c.isNativePlatform()&&c.getPlatform()==='ios'&&location.protocol==='capacitor:'&&location.hostname==='localhost');
 const call=(n,o={})=>c.nativePromise('RenameVault',n,o);
 return Object.freeze({
   exists:()=>call('exists'),
   createAndSeal:o=>call('createAndSeal',o),
   resumeSeal:o=>call('resumeSeal',o),
   open:o=>call('open',o)
 });
}
