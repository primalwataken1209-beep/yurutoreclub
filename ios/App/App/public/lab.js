(()=>{const modules={"./BR-1219-exact.cjs":function(module,require,exports){
'use strict';
// BR-1219 検証専用: 固定の合成データ(BR-1219-transfer.cjs の select 出力)だけを true にする。
// 依存・入出力なし。オブジェクトのキー順は問わず、配列の順序・余分なキー・型の違いは拒否。
const UID = '00000000-0000-0000-0000-000000000000';
const STATE = {
  auth: UID,
  reports: [{ id: 'r1730000000000', ts: 1730000000000, aid: 'walk', note: '', photo: null }],
  pandaPoints: 2
};
const ROOM = {
  seen: [],
  everOk: ['rug', 'table', 'zabuton', 'plant_large', 'pawmat', 'floorlamp'],
  owned: [{ id: 'plant_large', day: 0 }, { id: 'pawmat', day: 0 }, { id: 'floorlamp', day: 0 }],
  lastGrantDay: 0
};

function same(v, want) {
  if (want === null || typeof want !== 'object') return Object.is(v, want);
  if (v === null || typeof v !== 'object' || Array.isArray(v) !== Array.isArray(want)) return false;
  if (!Array.isArray(want)) {
    const p = Object.getPrototypeOf(v);
    if (p !== null && Object.getPrototypeOf(p) !== null) return false;
  }
  // 列挙不可・Symbolのキーも数える(配列の length は両側に含まれる)。
  const keys = Reflect.ownKeys(want);
  if (Reflect.ownKeys(v).length !== keys.length) return false;
  return keys.every(k => {
    const d = Object.getOwnPropertyDescriptor(v, k), w = Object.getOwnPropertyDescriptor(want, k);
    return !!d && 'value' in d && d.enumerable === w.enumerable && same(d.value, w.value);
  });
}

function exact(state, room) {
  try { return same(state, STATE) && same(room, ROOM); } catch (e) { return false; }
}

module.exports = { exact };

},"./BR-1219-transfer.cjs":function(module,require,exports){
'use strict';
// Offline prototype. Caller supplies the verified session for the same staging project.
// Transport key must travel separately. Never persist key in the package.
const enc=new TextEncoder(), dec=new TextDecoder('utf-8',{fatal:true});
function check(v,why='invalid'){if(!v)throw Error(why)}
const object=v=>v&&typeof v==='object'&&!Array.isArray(v);
const count=n=>Number.isSafeInteger(n)&&n>=0;
function identity({project,uid}){
 check(project==='knftduojdalnawvkbelt'&&/^[a-f0-9]{8}(-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(uid),'identity');
 return enc.encode(JSON.stringify(['transfer-v1',project,uid]));
}
function keys(uid,device){
 check(['android','ios'].includes(device));
 return ['yurutore-v6-'+device+'-'+uid,'yurutore_room_seen_unlocks_v1_'+uid,'yurutore_panda_stats_v1_'+uid];
}
const strList=a=>Array.isArray(a)&&a.every(x=>typeof x==='string'&&/^[a-z0-9_-]{1,64}$/i.test(x)&&!['constructor','__proto__','prototype'].includes(x));
function select(uid,s,m){
 m=require('./BR-1219-legacy.cjs').normalize(m,s?.reports);
 check(s?.auth===uid&&Array.isArray(s.reports)&&count(s.pandaPoints)&&object(m)&&strList(m.seen)&&strList(m.everOk)&&count(m.lastGrantDay)&&Array.isArray(m.owned));
 const reports=s.reports.map(r=>{
  check(object(r),'unsupported report');
  check(Object.keys(r).every(k=>['id','ts','aid','note','photo','fc'].includes(k)));
  check(count(r.ts)&&r.id==='r'+r.ts&&['walk','run','stretch','gym','home','other'].includes(r.aid)&&typeof r.note==='string'&&(r.fc===1||r.fc===true||!Object.hasOwn(r,'fc')));
  return {id:r.id,ts:r.ts,aid:r.aid,note:r.note,...(Object.hasOwn(r,'fc')?{fc:r.fc}:{}),photo:require('./BR-1219-photo.cjs').photo(r.photo)};
 });
 check(new Set(reports.map(r=>r.id)).size===reports.length);
 const owned=m.owned.map(({id,day})=>{check(strList([id])&&count(day)&&day<=m.lastGrantDay);return {id,day}});
 check(new Set(owned.map(o=>o.id)).size===owned.length);
 check(reports.length||owned.length,'empty');
 return [{auth:uid,reports,pandaPoints:s.pandaPoints},{seen:m.seen,everOk:m.everOk,owned,lastGrantDay:m.lastGrantDay}];
}
async function pack(ctx,storage,device){
 const additionalData=identity(ctx),[a,b]=keys(ctx.uid,device);
 const bytes=enc.encode(JSON.stringify(select(ctx.uid,JSON.parse(storage.getItem(a)),JSON.parse(storage.getItem(b)))));
 check(bytes.length<=4000000);
 const iv=crypto.getRandomValues(new Uint8Array(12)),secret=crypto.getRandomValues(new Uint8Array(32));
 const key=await crypto.subtle.importKey('raw',secret,'AES-GCM',false,['encrypt']);
 const blob=new Uint8Array(12+bytes.length+16);blob.set(iv);
 blob.set(new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData},key,bytes)),12);
 return {blob,secret};
}
async function restore(session,storage,blob,secret,canImport){
 const ctx={...await session()},additionalData=identity(ctx);
 check(blob instanceof Uint8Array&&blob.length<=4000028&&blob.length>28&&secret.length===32);
 const key=await crypto.subtle.importKey('raw',secret,'AES-GCM',false,['decrypt']);
 const plain=await crypto.subtle.decrypt({name:'AES-GCM',additionalData,iv:blob.slice(0,12)},key,blob.slice(12));
 const [state,memo]=select(ctx.uid,...JSON.parse(dec.decode(plain)));
 const now=await session();check(now.uid===ctx.uid&&now.project===ctx.project,'changed');
 const [a,b,c]=keys(ctx.uid,'ios'),marker='yurutore-transfer-v1-'+ctx.uid;
 const read=k=>{const v=storage.getItem(k);if(v===null)return null;const x=JSON.parse(v);check(object(x));return x};
 const prior=read(a),room=read(b),stats=read(c);
 // Existing profile/onboarding are never imported. Preserve them verbatim.
 const inspect=prior?{...prior}:null;
 if(prior){
  check(Array.isArray(prior.reports)&&[0,2].includes(prior.pandaPoints),'state'); inspect.pandaPoints=0; state.pandaPoints=Math.max(prior.pandaPoints,state.pandaPoints);
  if(prior.onboard===true&&object(prior.user)&&typeof prior.user.name==='string'){
   inspect.onboard=false;inspect.user=null;
  }
 }
 // Retain automatic opening greeting statistics in place; no stats are imported.
 const basic=['rug','table','zabuton'];
 const rmCheck=room?{...room}:null;
 if(room&&strList(room.everOk)&&room.everOk.every(id=>basic.includes(id))){
  memo.everOk=[...new Set([...memo.everOk,...room.everOk])];
  rmCheck.everOk=[];
 }
 // Stats stay on this phone. Automatic greetings can increase while awaiting transfer.
 const statsCheck=stats?{...stats}:null;
 if(stats&&count(stats.talkTotal)&&Array.isArray(stats.talkDays)&&stats.talkDays.every(d=>/^\d{4}-\d{2}-\d{2}$/.test(d))&&stats.talkDays.length<=stats.talkTotal){
  statsCheck.talkTotal=0;statsCheck.talkDays=[];
 }
 check(storage.getItem(marker)===null&&(!prior||prior.auth===ctx.uid)&&canImport(inspect,rmCheck,statsCheck)?.ok===true,'conflict');
 // One atomic write to a private staging slot. No writes to live keys.
 const slot=JSON.stringify({[a]:state,[b]:memo});
 storage.setItem(marker,slot);
 check(storage.getItem(marker)===slot,'verify'); return {records:state.reports.length,furniture:memo.owned.length};
}
module.exports={pack,restore,keys};











},"./BR-1219-boot.cjs":function(module,require,exports){
'use strict';
// Isolated boot path only: UI and autosave must be stopped; no production builds.
const {restore,keys}=require('./BR-1219-transfer.cjs');
const {canImport}=require('./BR-1218-transfer-guard.cjs');
const busy=new WeakSet();
async function applyAtBoot({session,storage,blob,secret,persist,exclusive}){
 if(exclusive!==true||busy.has(storage))throw Error('not exclusive');
 busy.add(storage);
 try{
  const who=await session(),[a,b,c]=keys(who.uid,'ios');
  const marker='yurutore-transfer-v1-'+who.uid;
  const old=new Map([a,b,c,marker].map(k=>[k,storage.getItem(k)]));
  const unchanged=()=>[...old].every(([k,v])=>storage.getItem(k)===v);
  const verify=async()=>{const x=await session();if(x.uid!==who.uid||x.project!==who.project)throw Error('changed');return x};
  let scratch;
  const mem={getItem:k=>k===marker&&scratch?scratch:old.get(k),setItem(k,v){if(k!==marker)throw Error('key');scratch=v}};
  const counts=await restore(verify,mem,blob,secret,canImport);
  const result=JSON.parse(scratch);scratch=null;
  const prior=JSON.parse(old.get(a))||{};
  const writes=[[a,JSON.stringify({...prior,...result[a]})],[b,JSON.stringify(result[b])]];
  await verify();
  if(!unchanged())throw Error('concurrent edit');
  const matches=()=>writes.every(([k,v])=>storage.getItem(k)===v);
  try{
   for(const [k,v] of writes)storage.setItem(k,v);
   if(!matches()||await persist()!==true||!matches())throw Error('save failed');
   return counts;
  }catch(e){
   try{
    for(const [k] of writes){
     if(storage.getItem(k)===old.get(k))continue;
     if(old.get(k)===null)storage.removeItem(k);else storage.setItem(k,old.get(k));
    }
    if(!unchanged()||await persist()!==true)throw Error();
   }catch{throw Error('rollback unverified: block startup')}
   throw e;
  }
 }finally{busy.delete(storage)}
}
module.exports={applyAtBoot};

},"./BR-1219-legacy.cjs":function(module,require,exports){
'use strict';
// PR5 stores unlock history but has neither per-item dates nor a daily grant counter.
const basic=new Set(['rug','table','zabuton']);
const memories=new Set(['chat','timecapsule','missionPlant','crown']);
const earned=new Set('plant_large cushion pawmat floorlamp photoframe bookshelf small_cabinet ramen_shelf sofa neon dumbbell soccer_ball pizza_corner sideboard wall_shelf croc_plush crab_plush plant_small storagebox blanket panda_mug moonlamp slippers small_rug desklight poster ramen_noren wallclock tissuebox curtain_charm panda_plush wall_garland'.split(' '));
const aliases=new Map(Object.entries({mat:'pawmat',lamp:'floorlamp',photo:'photoframe',ramen:'ramen_shelf',pointStar:'neon',plant:'plant_large'}));
function normalize(m,reports){
 if(!m||Object.hasOwn(m,'owned'))return m;
 if(!Array.isArray(reports)||reports.some(r=>Object.hasOwn(r,'fc'))||Object.keys(m).sort().join()!=='everOk,seen')throw Error('ambiguous legacy');
 function list(xs){
  if(!Array.isArray(xs))throw Error('legacy missing');
  return [...new Set(xs.map(x=>{
   const id=aliases.get(x)||x;
   if(!basic.has(id)&&!earned.has(id)&&!memories.has(id))throw Error('unknown legacy item');
   return id;
  }))];
 }
 const seen=list(m.seen),everOk=list(m.everOk);
 if(seen.some(x=>!everOk.includes(x))||[...basic].some(x=>!everOk.includes(x)))throw Error('incomplete legacy');
 return {seen,everOk,owned:everOk.filter(id=>earned.has(id)).map(id=>({id,day:0})),lastGrantDay:0};
}
module.exports={normalize};

},"./BR-1219-photo.cjs":function(module,require,exports){
/* BR-1219 運動記録の写真(report.photo)の検査・整形。隔離開発用。
 * 依存なし・同期・ブラウザ/Node両対応(Buffer/atob不使用)。入出力・通信なし。
 * 根拠: build10/app.js readPhotoFile(3600行付近)
 *   保存形式 {dataUrl:'data:image/jpeg;base64,...', name, type:'image/jpeg', w, h}  長辺900px以下
 *   表示側は r.photo.dataUrl を <img src> に直接使う(4841, 8264行)。
 *   snsPrepareImageFromDataUrl は jpeg/png/webp の data URL を受け付ける(2863行)。
 *
 * photo(p)
 *   null/undefined → null
 *   正しい写真     → {dataUrl,name,type,w,h} の新しいオブジェクト(他の項目は捨てる)
 *   それ以外       → throw (外部URL・blob:・サーバー控えの目印{w,h,localOnly}・不正形式・過大サイズ)
 *   エラー文には写真の中身・ファイル名を含めない。
 */
'use strict';

const MAX_SIDE = 900;                    // readPhotoFile の長辺上限
const MAX_DATAURL_CHARS = 2 * 1024 * 1024; // 約1.5MB相当。900px JPEG(品質0.78)には十分な余裕
const MAX_NAME = 120;
const PREFIX = /^data:(image\/(?:jpeg|png|webp));base64,/;
const B64 = /^[A-Za-z0-9+/]+={0,2}$/;
const ALPHA = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';

function fail(msg) { throw new Error('photo: ' + msg); }

function isPlain(v) {
  if (v === null || typeof v !== 'object' || Array.isArray(v)) return false;
  // 別realm(iframe等)の通常オブジェクトも許可。クラスのインスタンスは拒否。
  const p = Object.getPrototypeOf(v);
  return p === null || (Object.getPrototypeOf(p) === null && Object.prototype.toString.call(v) === '[object Object]');
}

// 先頭だけを自前でデコード(依存なし)。
function headBytes(b64, n) {
  const out = [];
  let buf = 0, bits = 0;
  for (let i = 0; i < b64.length && out.length < n; i++) {
    const c = b64[i];
    if (c === '=') break;
    buf = (buf << 6) | ALPHA.indexOf(c); bits += 6;
    if (bits >= 8) { bits -= 8; out.push((buf >> bits) & 0xff); }
  }
  return out;
}

function magicMatches(mime, b) {
  const eq = (off, arr) => arr.every((x, i) => b[off + i] === x);
  if (mime === 'image/jpeg') return eq(0, [0xff, 0xd8, 0xff]);
  if (mime === 'image/png') return eq(0, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  if (mime === 'image/webp') return eq(0, [0x52, 0x49, 0x46, 0x46]) && eq(8, [0x57, 0x45, 0x42, 0x50]);
  return false;
}

function cleanName(n, mime) {
  const fallback = mime === 'image/jpeg' ? 'photo.jpg' : mime === 'image/png' ? 'photo.png' : 'photo.webp';
  if (n === undefined || n === null || n === '') return fallback;
  if (typeof n !== 'string') fail('name の型が不正');
  // パス区切り・制御文字を除き、ファイル名部分だけ残す。
  const base = n.split(/[\\/]/).pop().replace(/[\u0000-\u001f\u007f]/g, '').trim();
  if (!base) return fallback;
  return base.length > MAX_NAME ? base.slice(0, MAX_NAME) : base;
}

function side(v, label) {
  if (!Number.isInteger(v) || v < 1 || v > MAX_SIDE) fail(label + ' が1〜' + MAX_SIDE + 'の整数でない');
  return v;
}

function photo(p) {
  if (p === null || p === undefined) return null;
  if (!isPlain(p)) fail('オブジェクトでない');
  const d = p.dataUrl;
  if (typeof d !== 'string') fail(p.localOnly === true ? 'サーバー控えの目印で写真の中身がない' : 'dataUrl がない');
  if (d.length > MAX_DATAURL_CHARS) fail('サイズが大きすぎる');
  const m = PREFIX.exec(d);
  if (!m) fail('data:image の jpeg/png/webp base64 形式でない(外部URL・blob:を含む)');
  const mime = m[1];
  const body = d.slice(m[0].length);
  if (body.length < 16 || body.length % 4 !== 0 || !B64.test(body)) fail('base64 が不正');
  if (!magicMatches(mime, headBytes(body, 12))) fail('中身が宣言された画像形式と一致しない');
  if (p.type !== undefined && p.type !== mime) fail('type と dataUrl の形式が一致しない');
  const w = side(p.w, 'w'), h = side(p.h, 'h');
  return { dataUrl: d, name: cleanName(p.name, mime), type: mime, w, h };
}

module.exports.photo = photo;

},"./BR-1218-transfer-guard.cjs":function(module,require,exports){
/* BR-1218 移行先(iOS)の保守的な検査。隔離開発用。
 * 入出力なし(ファイル・ストレージ・ネット・暗号を一切扱わない)。純粋関数のみ。
 * 判定の根拠: build10/app.js の DEF / loadRoomUnlockMemo / room30Furniture / PANDA_STATS_DEFAULT。
 * yuruippo-preview版と差異があれば本ファイルの定数を見直すこと(未確認)。
 *
 * canImport(state, memo, stats)
 *   引数: 移行先の同一ユーザー領域を JSON.parse 済みの値。キー自体が無い場合は null/undefined。
 *   戻り値: { ok, code, findings }
 *     code 'EMPTY'   … 3つとも未生成。取込可。
 *     code 'PRISTINE'… ログイン直後の自動生成だけ。取込可。
 *     code 'USED'    … 利用の痕跡あり。取込不可。
 *     code 'UNKNOWN' … 判断不能(型違い・未知の項目など)。取込不可=停止。
 *   USED と UNKNOWN が混在する場合は UNKNOWN を優先する。例外は投げない。
 */
'use strict';

const ROOM_ALWAYS_IDS = ['rug', 'table', 'zabuton'];
const STATE_KEYS = ['auth', 'user', 'reports', 'likes', 'reactions', 'myComments', 'onboard', 'posted',
  'lastOpen', 'visits', 'mood', 'pandaChats', 'completedMissions', 'missionHistory', 'pandaPoints', 'timeCapsules'];
const STATE_EMPTY_ARRAYS = ['reports', 'posted', 'pandaChats', 'missionHistory', 'timeCapsules'];
const STATE_EMPTY_OBJECTS = ['likes', 'reactions', 'myComments', 'completedMissions'];
const MEMO_KEYS = ['seen', 'everOk', 'owned', 'lastGrantDay'];
const STATS_KEYS = ['talkTotal', 'talkDays', 'tapTotal', 'roomVisits', 'firstRoomGreetingShown'];

const has = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
function isPlain(v) {
  if (v === null || typeof v !== 'object' || Array.isArray(v)) return false;
  const p = Object.getPrototypeOf(v);
  return p === Object.prototype || p === null;
}
const absent = v => v === null || v === undefined;
const isCount = v => Number.isInteger(v) && v >= 0;

function checkState(s, out) {
  const used = m => out.push({ part: 'state', kind: 'USED', msg: m });
  const unk = m => out.push({ part: 'state', kind: 'UNKNOWN', msg: m });
  for (const k of Object.keys(s)) if (!STATE_KEYS.includes(k)) unk('未知の項目 ' + k);
  if (typeof s.auth !== 'string' || s.auth === '' || s.auth === 'guest') unk('auth が本人IDとして不正');
  for (const k of STATE_EMPTY_ARRAYS) if (has(s, k)) {
    if (!Array.isArray(s[k])) unk(k + ' が配列でない'); else if (s[k].length) used(k + ' が空でない');
  }
  for (const k of STATE_EMPTY_OBJECTS) if (has(s, k)) {
    if (!isPlain(s[k])) unk(k + ' がオブジェクトでない'); else if (Object.keys(s[k]).length) used(k + ' が空でない');
  }
  if (has(s, 'pandaPoints')) {
    if (typeof s.pandaPoints !== 'number' || !Number.isFinite(s.pandaPoints)) unk('pandaPoints が数値でない');
    else if (s.pandaPoints !== 0) used('pandaPoints が0でない');
  }
  if (has(s, 'mood') && s.mood !== null) used('mood が設定済み');
  if (has(s, 'onboard')) {
    if (typeof s.onboard !== 'boolean') unk('onboard が真偽値でない'); else if (s.onboard) used('onboard 完了済み');
  }
  // user はプロフィール入力と自動設定を区別できないため、null以外は判断不能。
  if (has(s, 'user') && s.user !== null) unk('user が null でない(自動生成か入力か区別不能)');
  // 起動記録は利用データではないので型だけ確認。
  if (has(s, 'visits') && !isCount(s.visits)) unk('visits が非負整数でない');
  if (has(s, 'lastOpen') && !(s.lastOpen === null || typeof s.lastOpen === 'number' || typeof s.lastOpen === 'string')) unk('lastOpen の型が不正');
}

function checkMemo(m, out) {
  const used = x => out.push({ part: 'memo', kind: 'USED', msg: x });
  const unk = x => out.push({ part: 'memo', kind: 'UNKNOWN', msg: x });
  for (const k of Object.keys(m)) if (!MEMO_KEYS.includes(k)) unk('未知の項目 ' + k);
  // loadRoomUnlockMemo は seen/everOk が配列でなければ未初期化扱いにするので、ここでは必須。
  if (!Array.isArray(m.seen) || !Array.isArray(m.everOk)) { unk('seen/everOk が配列でない'); return; }
  if (!m.seen.every(x => typeof x === 'string')) unk('seen に文字列以外');
  else if (m.seen.some(x => !ROOM_ALWAYS_IDS.includes(x))) used('seen に初期家具以外');
  if (m.everOk.length) used('everOk が空でない');
  if (!Array.isArray(m.owned)) unk('owned が配列でない(旧形式・移行処理前の可能性)');
  else if (m.owned.length) used('owned が空でない');
  if (!has(m, 'lastGrantDay') || typeof m.lastGrantDay !== 'number') unk('lastGrantDay が数値でない');
  else if (m.lastGrantDay !== 0) used('lastGrantDay が0でない');
}

function checkStats(t, out) {
  const used = x => out.push({ part: 'stats', kind: 'USED', msg: x });
  const unk = x => out.push({ part: 'stats', kind: 'UNKNOWN', msg: x });
  for (const k of Object.keys(t)) if (!STATS_KEYS.includes(k)) unk('未知の項目 ' + k);
  for (const k of ['talkTotal', 'tapTotal']) if (has(t, k)) {
    if (!isCount(t[k])) unk(k + ' が非負整数でない'); else if (t[k] > 0) used(k + ' が0でない');
  }
  if (has(t, 'talkDays')) {
    if (!Array.isArray(t.talkDays)) unk('talkDays が配列でない'); else if (t.talkDays.length) used('talkDays が空でない');
  }
  // 部屋の表示回数・初回あいさつは画面を開くだけで変わるため、型のみ確認。
  if (has(t, 'roomVisits') && !isCount(t.roomVisits)) unk('roomVisits が非負整数でない');
  if (has(t, 'firstRoomGreetingShown') && typeof t.firstRoomGreetingShown !== 'boolean') unk('firstRoomGreetingShown が真偽値でない');
}

function canImport(state, memo, stats) {
  const findings = [];
  try {
    if (arguments.length !== 3) findings.push({ part: 'args', kind: 'UNKNOWN', msg: '引数は3つ必要' });
    if (absent(state) && absent(memo) && absent(stats) && !findings.length) return { ok: true, code: 'EMPTY', findings };
    const parts = [['state', state, checkState], ['memo', memo, checkMemo], ['stats', stats, checkStats]];
    for (const [name, v, fn] of parts) {
      if (absent(v)) continue;
      if (!isPlain(v)) { findings.push({ part: name, kind: 'UNKNOWN', msg: '解析済みのオブジェクトでない' }); continue; }
      fn(v, findings);
    }
    // 家具・統計だけ存在して本体が無いのは通常の初回生成順と合わないため判断不能。
    if (absent(state) && (!absent(memo) || !absent(stats))) findings.push({ part: 'state', kind: 'UNKNOWN', msg: '本体が無いのに付随データがある' });
  } catch (e) {
    findings.push({ part: 'guard', kind: 'UNKNOWN', msg: '検査中の例外' });
  }
  const code = findings.some(f => f.kind === 'UNKNOWN') ? 'UNKNOWN' : findings.length ? 'USED' : 'PRISTINE';
  return { ok: code === 'PRISTINE', code, findings };
}

module.exports.canImport = canImport;

}};
const cache=new Map();
function req(n){if(!Object.hasOwn(modules,n))throw Error();if(!cache.has(n)){let m={exports:{}};cache.set(n,m);modules[n](m,req,m.exports)}return cache.get(n).exports}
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

})();