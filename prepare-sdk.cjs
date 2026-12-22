const fs=require('fs'),path=require('path'),crypto=require('crypto'),assert=require('node:assert/strict');
const source=path.resolve(require.resolve('@supabase/supabase-js'),'../umd/supabase.js');
const sdk=fs.readFileSync(source);
assert.equal(crypto.createHash('sha256').update(sdk).digest('hex'),'ee3be8de192b97cb1d73d1e95d6b82bb1f6b658c0f97c4ef757fc331996ed3d3');
fs.writeFileSync('ios/App/App/public/supabase.js',sdk);
