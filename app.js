function fourTime(d){
 const h=d.getHours(),n=Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())/86400000;
 const meal=h===11||h===12||h===17,work=h===9||h===15||h===16;
 if(!meal&&!work)return "";
 const seed=Math.imul(n*24+h,2654435761)>>>0;
 if(((seed>>>8)%4)!==Math.floor(d.getMinutes()/15))return "";
 return work?"lift":["slice","bowl","roll"][(seed>>>16)%3]
}
function loadRoomImage(image,src){
 return new Promise((resolve,reject)=>{
  if(typeof image.decode==="function"){
   image.src=src;
   resolve(image.decode());
  }else{
   image.onload=()=>image.naturalWidth>0?resolve():reject(new Error("Empty room image"));
   image.onerror=reject;
   image.src=src;
  }
 });
}
function FourFriends({row,motion,fail}){
 const ref=useRef(null),[active,setActive]=useState(false),[ready,setReady]=useState(false);
 useEffect(()=>{let live=true,seen=true;
 const update=()=>setActive(seen&&!document.hidden);
 const obs=typeof IntersectionObserver==="function"?new IntersectionObserver(([e])=>{seen=e.isIntersecting;update()}):null;
 obs?.observe(ref.current);document.addEventListener("visibilitychange",update);update();
 Promise.all(["a","b"].map(k=>{return loadRoomImage(new Image(),"images/group-"+k+".png")})).then(()=>{if(live)setReady(true)},()=>{if(live)fail(true)});
 return()=>{live=false;obs?.disconnect();document.removeEventListener("visibilitychange",update)}
 },[]);
 return <div ref={ref} className={"fourCrew "+(active&&motion?"moving ":"")+(row===3?"lift":"eat")} data-row={row}>
 {!ready?<img src={PJ47_DIR+PJ47_POSES.sit.src} style={{width:"38%",margin:"auto"}} alt=""/>:
 [0,1,2,3].map(i=><div key={i} className="pal" style={{"--x":i*100/3+"%","--y":row*100/3+"%","--period":(row===3?[5.3,5,5.55,5.9]:[6.7,5.4,6.4,7.2])[i]+"s","--lag":[-.8,-1.25,-.46,-.1][i]+"s"}}><i/><b/></div>)}
 </div>
}
function NightPair({motion,fail}){
 const ref=useRef(null),[running,setRunning]=useState(false),[loaded,setLoaded]=useState(false);
 useEffect(()=>{let seen=true;
 const refresh=()=>setRunning(seen&&!document.hidden);
 const obs=typeof IntersectionObserver==="function"?new IntersectionObserver(([e])=>{seen=e.isIntersecting;refresh()}):null;
 obs?.observe(ref.current);document.addEventListener("visibilitychange",refresh);refresh();
 return()=>{obs?.disconnect();document.removeEventListener("visibilitychange",refresh)}
 },[]);
 return <div ref={ref} className={"nightPair"+(running&&motion&&loaded?" play":"")+(motion?"":" still")}>
 {!loaded&&<img alt="" style={{width:"100%"}} src={PJ47_DIR+"duo.png"}/>}
 <img className="toastSheet" alt="" src="images/toast.png" onLoad={()=>setLoaded(true)} onError={()=>fail(true)}/>
 </div>
}

/* app.js — index.html のインラインと同一（v51.4.2 パスワード8文字（新規登録のみ））本番は inline 版。 */
const {useState,useEffect,useRef,createContext,useContext}=React;


const YT_LANG_KEY='yurutore_language';     // ← v48で新規に増えた唯一のキー
const YT_LANGS=['ja','en'];                // 将来ここに 'ko','zh' などを足せる
function ytDetectLang(){
  try{
    const saved=localStorage.getItem(YT_LANG_KEY);
    if(saved&&YT_LANGS.indexOf(saved)>=0)return saved;   // ①ユーザーの選択を最優先
  }catch(e){}
  try{
    const nav=(navigator.languages&&navigator.languages[0])||navigator.language||'';
    if(/^ja/i.test(nav))return 'ja';                     // ②端末が日本語なら ja
  }catch(e){}
  return 'en';                                           // ③それ以外は en
}
let YT_LANG=ytDetectLang();
const YT_LANG_SUBS=new Set();
function ytGetLang(){return YT_LANG;}
function ytSetLang(l){
  if(YT_LANGS.indexOf(l)<0||l===YT_LANG)return;
  YT_LANG=l;
  try{localStorage.setItem(YT_LANG_KEY,l);}catch(e){}
  try{document.documentElement.lang=l;}catch(e){}
  YT_LANG_SUBS.forEach(fn=>{try{fn(l);}catch(e){}});
}
try{document.documentElement.lang=YT_LANG;}catch(e){}
/* 言語が変わったら再描画するためのフック。アプリの根(AppLogic)で1回使えば全体に効く。 */
function useLang(){
  const [,bump]=useState(0);
  useEffect(()=>{
    const fn=()=>bump(n=>n+1);
    YT_LANG_SUBS.add(fn);
    return()=>{YT_LANG_SUBS.delete(fn);};
  },[]);
  useEffect(()=>{ try{document.title=t('brand.name');}catch(e){} });
  return YT_LANG;
}
/* 辞書引き。t('home.ctaTitle') / t('home.greet',{name:'けんたろう'}) */
/* 【v49】月名。日本語は数字のまま（既存の「{y}年{m}月」表記を崩さない）、英語は短縮名。
   日付の内部値・保存形式には一切触れていない（表示専用）。 */
function ytMonthName(mIndex){
  const i=((mIndex%12)+12)%12;
  if(ytGetLang()==='ja')return String(i+1);
  return ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'][i];
}
function t(key,vars){
  const dig=(o)=>String(key).split('.').reduce((a,k)=>(a&&a[k]!==undefined)?a[k]:undefined,o);
  let v=dig(I18N[YT_LANG]);
  if(v===undefined)v=dig(I18N.ja);          // 未翻訳は日本語で表示(空にしない)
  if(v===undefined)return key;
  if(vars&&typeof v==='string'){
    Object.keys(vars).forEach(k=>{v=v.split('{'+k+'}').join(vars[k]);});
  }
  return v;
}
/* 既存の配列データ(ACTS など)のラベルを言語に合わせて返す。
   配列そのものは書き換えないので、id・アイコン・既存ロジックは無変更のまま。 */
function tl(o,field){
  const f=field||'label';
  if(!o)return '';
  return (YT_LANG!=='ja'&&o[f+'_'+YT_LANG]!==undefined)?o[f+'_'+YT_LANG]:o[f];
}

const I18N={
ja:{
  mood:{q:'今日はどんな気分？', qSub:'まず気分を選ぶだけでOK', aiChip:'AIおすすめ変化',
    check:'ゆるパンダの気分診断', todayRec:'今日のおすすめ：', catChange:'おすすめ種目を変えたい時はこちら',
    todayGoal:'今日の目標', catOk:'{cat}の日も、ゆるくてOK', catWord:'種目別ひとこと', stamps:'🐼 今週のゆる継続スタンプ'},
  status:{retDone:'今日も記録済み！こういう小さい達成がいちばん強い✨',
    retFirst:'最初の1回は、30秒ストレッチでも合格だよ🐼',
    ret7:'久しぶりでも大丈夫。戻ってきた時点で勝ち！',
    ret3:'少し空いても、再開できる人がいちばん強いよ',
    retStreak7:'7日以上継続中！今日は軽めでも流れは切れないよ',
    retStreak3:'いい流れきてる！でも無理しないのがゆるいっぽ流',
    retDefault:'今日は「やる気が出たら」でOK。開いた時点で一歩前進！',
    lv4:'ゆる仙人', lv4next:'もう“続ける人”側にいるよ',
    lv3:'ゆる達人', lv3next:'次は14日継続でゆる仙人！',
    lv2:'ゆる常連', lv2next:'7回記録でゆる達人！',
    lv1:'ゆる入門', lv1next:'まずは3回記録でゆる常連！',
    b1:'はじめの一歩', b2:'3日ゆる継続', b3:'7日チャレンジ', b4:'いろいろ運動', b5:'ゆる常連',
    missionDone:'今日のミッション達成済み', missionDoneText:'えらい！明日のミッションもゆるくいこう🐼',
    pandaPoint:'パンダポイント', roomLink:'ルーム連動', roomLinkText:'ミッション達成 {n} 回で家具が増えるよ'},
  mem:{
    daysMovedTag:'{n}日動いた', begin:'はじまり',
    card:'📖 思い出アルバム', album:'思い出アルバム', future:'これから',
    emptyBody:'ここに「去年の今ごろ」がたまっていくよ。まずは今日の1回を残そう。',
    lastYear:'去年の今ごろ', lastYearBody:'{y}年{m}月は、{act}をよくやってたよ。',
    thatDay:'あの日のあなた', thatDayBody:'最初の記録は{date}の{act}。ここからゆるく続いてるよ。',
    thisMonth:'{m}月', lastMonth:'先月', dayUnit:'日', noRecord:'まだ記録なし', exercise:'運動'},
  sns:{title:'みんなの記録★', sub:'完璧じゃなくていい。続けてる人を応援しよう',
    recordAndPost:'✨ 運動を記録して投稿する',   /* 【v50.1】タイムライン下部のボタン */
    /* 【v50.2】「記録して投稿」の自動生成本文。日本語の出来上がりは v50.1 と同一 */
    autoPost:'{act}をやったよ〜', autoPostOther:'その他をやったよ〜',
    autoPostFallback:'ちょっとだけ動いた〜',
    reload:'読みこみ直す', reloadAgain:'もう一度よみこむ', loading:'よみこみ中…', loadingSub:'ちょっとだけ待ってね',
    loadErr:'うまく読めなかったみたい', loadErrSub:'電波のいいところで、もう一度ためしてみてね',
    needLogin:'ログインすると、みんなの投稿が見られるよ',
    needLoginSub:'体験版のあいだは、自分の記録だけを残しておけるよ。\nゆっくりでだいじょうぶ〜',
    noFollowing:'フォロー中の人の投稿はまだないよ', noFollowingSub:'気になる人のアイコンをタップして、フォローしてみよう〜',
    seeAll:'みんなの投稿を見る', noPosts:'まだ投稿がないよ',
    noPostsSubMe:'今日の“ちょっとだけ”を投稿してみよう。\n1分でも、ストレッチだけでも大歓迎〜',
    noPostsSubOther:'これからの投稿を待ってみよう〜', noPostsSubSelf:'今日の“ちょっとだけ”を投稿してみよう〜',
    end:'ここまで読んでくれてありがとう 🐼',
    composeTitle:'今日の「ちょっとだけ」を投稿', composePh:'今日は10分だけ歩いた〜　など、ひとことでOK',
    post:'投稿する', posting:'送信中…', posted:'投稿したよ ✨',
    cheered:'応援を送ったよ 🌿', deleted:'投稿を削除したよ', delete:'削除',
    noComments:'まだコメントはないよ。最初のひとことをどうぞ🐼', commentPh:'応援コメント…', send:'送る',
    back:'← もどる', profile:'プロフィール', posts:'投稿', following:'フォロー', followers:'フォロワー',
    follow:'フォローする', unfollow:'フォロー中', followed:'フォローしたよ 🌿', unfollowed:'フォローをやめたよ',
    selfProfile:'これはあなたのプロフィールだよ🐼', ofProfile:'さんのプロフィール', me:'(自分)',
    errConnect:'いまはSNSにつながらないみたい🐼', errSetup:'SNSの準備がまだのようです（DBのセットアップを確認してね）🐼',
    errDenied:'この操作はできないみたい🐼', errDup:'すでに登録ずみだよ🐼',
    errProfile:'プロフィールの準備でつまずいたみたい🐼', errProfileRead:'プロフィールを読めなかったみたい🐼',
    errCount:'カウントを読めなかったみたい🐼',
    needLoginPost:'投稿するにはログインしてね🐼', needLoginReact:'リアクションするにはログインしてね🐼',
    needLoginComment:'コメントするにはログインしてね🐼', needLoginFollow:'フォローするにはログインしてね🐼',
    needText:'ひとことか運動の種類を選んでね🐼', needComment:'コメントを入力してね🐼', noSelfFollow:'自分はフォローできないよ🐼',
    friend:'ゆるいっぽ仲間', guestOnly:'体験版だから、いまは自分の記録だけに残したよ🐼',
    reactions:'ゆるリアクション', commentsBtn:'💬 応援コメント',
    postedTL:'タイムラインに投稿したよ ✨',
    /* 【v51.2】SNS投稿写真 */
    photoAdd:'📷 写真をえらぶ', photoChange:'選び直す', photoRemove:'写真を外す',
    photoPreparing:'写真を準備中…🐼', photoAlt:'投稿の写真',
    photoTypeErr:'jpg / png / webp の写真を選んでね🐼',
    photoTooBig:'写真が大きすぎるみたい。別の写真を選んでね🐼',
    photoLoadErr:'写真を読み込めなかったよ。別の写真で試してね🐼',
    photoUploadErr:'写真を送れなかったみたい。投稿はまだされていないよ🐼',
    alreadyPosted:'この記録はもう投稿ずみだよ🐼', photoWillShare:'📷 写真も一緒に投稿されるよ'},
  week:{
    past7:'過去7日間', past1y:'過去1年', monthRecords:'{y}年{m}月の記録',
    movedDays:'{n}日動いた / よくやった種目：{top}', showAll:'この月の記録をすべて見る（{n}件）',
    comeback:'🔄 戻ってきた回数', comebackUnit:'回',
    comebackNote:'1週間以上空いてからまた動けた回数。', comebackNote2:'続かなかった日より、戻ってこれた日の方が大事', comebackNote3:'だよ。',
    dowList:'日,月,火,水,木,金,土', calTitle:'{y}年{m}月{d}日{extra}', calExtra:' ・{n}件',
    title:'思い出と記録', sub:'1週間・1か月・1年で、ゆるく振り返れるよ',
    t7:'7日間', t1m:'1か月', t1y:'1年', last7:'過去7日間', prevMonth:'‹ 前月', nextMonth:'次月 ›',
    thisMonth:'今月', pickMonth:'表示する年月を選ぶ', daysMoved:'日 動けた',
    nostalgia:'🕰 懐かしカード', noMonth:'この月は記録がなかったみたい。そんな月もあるよ🐼',
    breakdown:'🏆 種目の内訳（累計）', times:'回', close:'閉じる',
    dows:'日月火水木金土', ym:'{y}年{m}月', ymd:'{y}年{m}月{d}日'},
  capsule:{
    letterFrom:'{date}の自分から手紙が届いてる🐼', openDate:'開封日：{date}', createdAt:'作成日：{date}', opened:'{date} 開封',
    title:'📮 タイムカプセル', sub:'未来の自分へ、今日の気持ちを届けよう', saved:'通保存',
    arrived:'お届けものだよ〜！', readAgain:'もう一度読む', open:'開封する',
    keeping:'🐼 届く日まで、パンダが大事に預かってるよ',
    ph:'例：最近ちょっと疲れてるけど、1年後の自分が笑ってたら嬉しい。',
    needText:'未来の自分への一言を入れてね', photoAdd:'写真も入れる', photoChange:'写真を変更',
    photoRemove:'写真を外す', save:'未来の自分へ保存する 📮', keepingList:'預かり中の手紙',
    empty:'まだ預かり中の手紙はないよ', fromPast:'過去の自分から手紙が届いたよ',
    fromPastLine:'🐼「この頃の自分、ちゃんと頑張ってたね〜」', altPhoto:'タイムカプセル写真', altMemory:'思い出写真',
    m1:'1ヶ月後', m3:'3ヶ月後', m6:'半年後', m12:'1年後', capsuleCount:'⏳ タイムカプセル：{n}通', wait:'（開封日を楽しみにね）'},
  photo:{typeErr:'jpg / png / webp の画像を選んでね🐼', tooBig:'画像が大きすぎるみたい（8MBまで）。別の写真を選んでね🐼',
    readErr:'画像の読み込みに失敗したよ。別の写真で試してね🐼', readErr2:'画像の読み込みに失敗したよ🐼',
    pickFile:'画像ファイルを選んでね', loadErr:'写真を読み込めなかったよ', avatarErr:'画像を読み込めなかったよ🐼',
    saveErr:'保存でつまずいたみたい。もう一度試してね🐼'},
  demo:{today:'今日', yest:'昨日'},
  misc:{you:'あなた', notSet:'未設定', minutes:'{n}分', count:'{n}回', pt:'現在 {n} pt'},
  ui:{gotIt:'受け取る', close:'閉じる', tapToSkip:'タップで進む',
    rewardTitle:'ごほうび解放！', rewardText:'続けた自分、ちゃんとすごいよ〜🐼',
    roomStatusAria:'いまは{band} {time}、季節は{season}',
    motionAria:'パンダの動きを{state}にする', soundAria:'効果音を{state}にする', on:'オン', off:'オフ',
    mdGrew:'🐼 部屋がちょっと育ったよ', mdFurniture:'🏠 家具一覧', mdTalklog:'💬 会話ログ',
    mdAlbum:'📷 思い出アルバム', mdSettings:'⚙️ パンダルーム設定', mdMission:'🎯 今日のミッション',
    mdGift:'🎁 プレゼント', mdShop:'🛒 ショップ',
    minAgo:'{n}分前', hourAgo:'{n}時間前', dayAgo:'{n}日前',
    pfHeadMsg:'今日もおつかれさま！', pfHeadSub:'食べながらでもいいし、ゆるく楽しく続けよう',
    pfNoRecord:'まだ記録はないけど、今日来てくれた。それだけで十分えらいよ🐼',
    pfStartedToday:'{name}さん、今日、最初の記録ができたね。それだけで十分えらいよ🐼',
    pfSince:'「{days}日前に始めた{name}さん、今日も来てくれた。それだけで十分えらい。」'},
  confirm:{badge:'STEP 1 完了', title:'確認メールを送信しました',
    to:'{email} 宛に', body:'確認メールを送信しました。メール内のリンクを開いて登録を完了してください。',
    resend:'確認メールを再送信する', back:'ログイン画面に戻る',
    spam:'メールが届かない場合は、迷惑メールフォルダも確認してみてね。'},
  msg:{loading:'読み込み中…',
    emailRequired:'メールアドレスを入力してください', emailInvalid:'正しいメールアドレスを入力してください',
    passRequired:'パスワードを入力してください', passShort:'パスワードは8文字以上で入力してください',
    serverFail:'Supabaseの読み込みに失敗しました',
    loginFailed:'ログインできませんでした。メール・パスワードを確認してね',
    signupOk:'新規登録できたよ！このままプロフィール設定に進んでね🐼',
    alreadyRegistered:'すでに登録済みのメールかも。ログインを試してね',
    signupFailed:'新規登録できませんでした。時間をおいてもう一度試してね',
    resendOk:'確認メールを再送信したよ🐼', resendFail:'再送信に失敗しました。時間をおいて試してね',
    resetSent:'パスワード再設定メールを送信したよ。メール内のリンクを確認してね🐼',
    resetFail:'送信に失敗しました。時間をおいて試してね',
    googleConfig:'Googleログインの設定確認が必要です'},
  alt:{welcomeHero:'ピザとラーメンを持ったパンジロー。パンジローがあなたを褒めてくれる／パンダルームが育っていく／あなたの記録が未来の自分へのエールになる',
    obWelcome:'手を振って迎えてくれるパンジロー', obTalk:'やさしく話しかけてくれるパンジロー',
    obRoom:'パンダルームでくつろぐパンジロー', panjiro:'パンジロー', room:'パンダルーム', recPhoto:'記録写真',
    pickedPhoto:'選択した写真', avatar:'プロフィール画像'},
  header:{weekLabel:'今週のゆる継続', weekValue:'いい感じ', showedUp:'今日も来ただけでえらい',
    defaultMsg:'今日もおつかれさま！', defaultSub:'ゆるっと続けるあなたが いちばんすごいよ〜！💗'},
  common:{back:'← 戻る', next:'次へ', cancel:'やめる', close:'閉じる', or:'または',
    sending:'送信中…', checking:'確認中…', ok:'わかった！'},
  /* ═══════ 【v50.1新規追加】投稿前の安全対策の文言 ═══════ */
  safety:{
    tooFastPost:'少し待ってからもう一度投稿してください。',
    tooFastComment:'少し待ってからもう一度コメントしてください。',
    blocked:'この内容は投稿できません。表現を変えてもう一度お試しください。'
  },
  /* ═══════ 【v50新規追加】Legal / Safety 文言 ═══════
     既存キーは1つも変更・削除していない。ja / en は同じキー集合。 */
  legal:{
    terms:'利用規約', privacy:'プライバシーポリシー', guidelines:'コミュニティガイドライン',
    contact:'お問い合わせ', deletionPage:'アカウント削除について',
    linksTitle:'規約・プライバシー',
    age13:'私は13歳以上です',
    age13Need:'13歳以上の方のみ登録できます。チェックを入れてね🐼',
    agreePre:'登録することで、', agreeMid:'および', agreeSuf:'に同意します。',
    deleteAccount:'アカウントを削除',
    del1Title:'アカウントを削除しますか？',
    del1Body:'プロフィール、投稿、コメント、運動記録など、このアカウントに関連するデータは削除され、元に戻せません。',
    del1Go:'削除へ進む',
    del2Title:'本当に削除しますか？',
    del2Body:'この操作は取り消せません。削除すると、同じデータで再開することはできません。',
    del2Confirm:'削除する',
    deleting:'削除中…',
    delFail:'アカウントを削除できませんでした。通信環境を確認して、もう一度お試しください。',
    delFailContact:'解決しない場合はお問い合わせください',
    delNeedLogin:'アカウントの削除にはログインが必要だよ🐼',
    delPending:'退会の手続きを受け付けました。削除の確認には少し時間がかかります。',
    delDone:'アカウントを削除しました。',
    menuAria:'この投稿のメニュー',
    report:'この投稿を通報', reportComment:'このコメントを通報', reportUser:'このユーザーを通報',
    reportTitle:'通報する', reportSub:'どんな内容か教えてね。運営だけが確認します。',
    reasonHarassment:'嫌がらせ・誹謗中傷', reasonInappropriate:'不適切な内容',
    reasonSpam:'スパム', reasonPersonal:'個人情報',
    reasonDangerous:'危険な内容', reasonOther:'その他',
    reportNotePh:'補足があれば書いてね（任意）',
    reportSend:'通報する', reportSending:'送信中…',
    reportDone:'通報を受け付けたよ。ありがとう🐼',
    reportDup:'この投稿はすでに通報済みだよ🐼', reportUserDup:'このユーザーはすでに通報済みだよ🐼',
    reportFail:'通報を送れなかったみたい。もう一度ためしてね🐼',
    reportNeedReason:'理由をひとつ選んでね🐼',
    block:'このユーザーをブロック', unblock:'ブロックを解除',
    blockTitle:'ブロックしますか？',
    blockBody:'{name}さんの投稿やコメントは表示されなくなり、フォロー関係も解除されます。あとから解除できます。',
    blockDo:'ブロックする',
    blockedToast:'ブロックしたよ', unblockedToast:'ブロックを解除したよ',
    blockFail:'ブロックできなかったみたい。もう一度ためしてね🐼',
    blockedUser:'このユーザーはブロック中だよ',
    blockedHidden:'ブロック中のため表示していないよ',
    blockList:'ブロックしたユーザー', blockListEmpty:'ブロックしているユーザーはいないよ',
    blockListOpen:'ブロックしたユーザーを見る', blockListClose:'閉じる',
    blockListLoad:'よみこみ中…'
  },
  lang:{label:'言語 / Language', ja:'日本語', en:'English', switchAria:'言語を切り替える'},
  brand:{name:'ゆるいっぽ倶楽部', badge:'🐼 ゆるいっぽ倶楽部', panjiro:'パンジロー'},
  welcome:{
    lead:'ピザもラーメンも楽しみながら、褒められてゆるく続ける運動アプリ。',
    srTitle:'今日もちょっと動いた。それで十分。パンジローと、ゆるいっぽ倶楽部。',
    trialLater:'ニックネームや好きな運動は、あとでプロフィールから決められるよ🐼',
    ctaStart:'無料ではじめる', ctaTrial:'まずは体験してみる', ctaLogin:'ログイン・新規登録はこちら',
    toRegister:'登録へ進む', imgAlt:'ゆるいっぽパンダ',
    s1tag:'STEP 1', s1title:'今日の気分を選ぶ', s1text:'元気でも、疲れててもOK。まずは気分をポチッ。パンダが今日のペースを一緒に考えるよ。',
    s2tag:'STEP 2', s2title:'ゆるミッションに挑戦', s2text:'1日3分からで大丈夫。できたらパンダポイントとごほうびが育つよ。',
    s3tag:'STEP 3', s3title:'パンダルームを楽しむ', s3text:'運動・会話・写真・タイムカプセルで家具や思い出が増えていくよ。'
  },
  auth:{
    resetBadge:'パスワード再設定', resetTitle:'パスワードを忘れた方へ',
    resetLead:'登録したメールアドレスを入力してね。再設定用のリンクを送るよ🐼',
    sendReset:'再設定メールを送る', backToLogin:'← ログインへ戻る',
    title:'一緒にゆるく続けよう',
    leadGate:'メールアドレスで登録・ログインできるよ。登録せずに体験版から始めることもできるよ🐼',
    leadReg:'メールアドレスで登録・ログインできるよ。まずは体験版から試してもOK🐼',
    tabRegister:'新規登録', tabLogin:'ログイン',
    email:'メールアドレス', password:'パスワード', passwordPh:'8文字以上', passwordPhLogin:'パスワード',
    forgot:'パスワードを忘れた方はこちら',
    submitRegister:'✨無料ではじめる✨', submitLogin:'ログインする',
    google:'Googleでログイン', trial:'メール設定はあとで、体験版で始める', toRegisterScreen:'登録画面へ'
  },
  onboard:{
    c1title:'今日もちょっと動いた。それで十分。\nパンジローと、ゆるいっぽ倶楽部。',
    c1text:'頑張りすぎなくていい。褒められながら、ちょっとだけ健康になろう。', c1btn:'はじめる',
    c2title:'疲れた日も、\n食べすぎた日も大丈夫。',
    c2text:'パンダ相談室が、今日の気分に合わせてやさしく声をかけるよ。', c2btn:'次へ',
    c3title:'運動すると\nパンダのお部屋が育つ',
    c3text:'家具を集めて、自分だけのパンダルームを作ろう。', c3btn:'無料ではじめる',
    f1:'🌱 1分でもOK', f2:'🍜 食べすぎOK', f3:'✨ 褒められる'
  },
  setup:{
    ph1:'はじめまして！', ph1sub:'どんな運動でもOK。ゆるく続けることが大事',
    q1:'どんな運動が多いですか？', q1sub:'複数OK。あとで変えられるよ。',
    q2:'目標頻度は？', note:'高い目標はいりません。週1でも十分です。パンダも週1しか運動しない 😂',
    next:'次へ進む',
    ph2:'もう少しだよ！', ph2sub:'ニックネームを教えてね',
    q3:'あなたの名前は？', nick:'ニックネーム', nickPh:'例：ゆるパンダ',
    bio:'ひとこと（任意）', bioPh:'例: 三日坊主の達人です', start:'はじめる'
  },
  nav:{home:'ホーム', community:'みんな', record:'記録', weekly:'今週', profile:'プロフ'},
  home:{
    greet:'こんにちは、{name}さん',
    subDone:'今日もおつかれさまでした！ゆるっと続けてえらい',
    subComeback:'おかえり！また戻ってきてくれてうれしい',
    subDefault:'ゆるっと続けるあなたが いちばんすごいよ〜！💗',
    roomVisit:'🐼 お部屋に遊びに行く', roomBack:'← ホームへ戻る', roomTitle:'パンダのおうち',
    ctaTitle:'今日の運動を記録する', ctaSub:'3タップで完了！',
    dailyLabel:'今日のひとこと', dailyDay:'365日中 {n}日目',
    comebackTitle:'🐼 おかえりメッセージ',
    comebackText:'少し間があいたみたいだけど、また戻ってきてくれてうれしいよ。今日はストレッチ10分だけでも十分だよ。',
    recentTitle:'📝 最近の記録', noRecord:'まだ記録がないよ', aiName:'ゆるさん', photoMark:'📷 写真あり'
  },
  report:{
    title:'今日どんな運動した？', titlePost:'記録してタイムラインへ投稿',
    sub:'ちょっとでもOK。写真も一緒に残せるよ', subPost:'記録と同時にみんなに共有されるよ',
    photo:'写真（任意）', photoHint:'ジム・散歩道・ラーメンも思い出に残せるよ',
    photoAdd:'写真を追加', photoChange:'写真を変更', photoLoading:'写真を小さくして保存準備中…🐼',
    photoCaption:'この写真が記録と思い出アルバムに残るよ',
    photoCaptionPost:'この写真は記録に残り、タイムラインにも投稿されるよ',   /* 【v51.2】 */
    note:'ひとことメモ（任意）', notePh:'「今日もよく動いた！」など気軽に',
    submit:'報告する ✓', submitPost:'記録して投稿する ✨'
  },
  reaction:{
    recorded:'記録できたね！', fromPanjiro:'パンジローからのひとこと',
    milestone:'🎉 {n}回そろったよ。ゆるくても、ちゃんと続いてる。',
    newFurn:'あれ……？', newFurnGet:'をゲット！', newFurnRoom:'パンダルームに飾られたよ🐼',
    goRoom:'見に行く', postTL:'タイムラインに\n投稿する', goHome:'ホームへ戻る', skip:'スキップ'
  },
  room:{
    firstGreet:'まだ何もないお部屋だけど、これから一緒に育てていこうね〜🐼',
    title:'🏠 パンダルーム', sub:'パンダのくつろぎ空間。タップするとお話できるよ',
    tapAria:'パンジローに声をかける', swipe:'← 左右にスワイプしてお部屋を見わたせるよ →',
    missionAria:'今日のゆるミッション', missionTitle:'🎯 今日のゆるミッション',
    missionDone:'今日はできたね🐼✨', missionBtn:'できた！',
    log:'ログを見る', closeTalk:'会話を閉じる',
    hsFurniture:'家具一覧', hsTalklog:'会話ログ', hsGift:'プレゼント', hsAlbum:'アルバム',
    hsSettings:'設定', hsShop:'ショップ', hsMission:'ミッション', hsHome:'ホームへ',
    peek:'部屋を見てみる！', nextFun:'次のたのしみ：', memories:'🎗️ 思い出コレクション',
    emptyTalk:'まだ会話がないよ。', emptyTalkSub:'パンダをタップするとお話できるよ🐼',
    emptyMemory:'まだ思い出がないよ。', emptyMemorySub:'運動を記録すると増えていくよ🐼',
    setMotion:'パンダの動き', setMotionSub:'タップ演出のオン／オフ',
    setSound:'効果音', setSoundSub:'タップ時の小さな音',
    setNight:'夜間モード', setNightSub:'18時〜6時に部屋が夜になるよ',
    setAuto:'自動', setBright:'常に明るい', setNote:'設定はこの端末に保存されるよ',
    gotItem:'をゲット！', gotItemSub:'パンダルームに{name}が増えたよ', future:'これから(将来のたのしみ)', waiting:'条件クリア！家具は1日1個ずつ届くよ',
    errTitle:'ごめんね〜、お部屋がちょっと休憩中みたい', errSub:'もう一度開いてみてね', errHome:'ホームへ戻る',
    unlocked:'個 解放', missionDoneToday:'今日は達成済み！えらい〜🐼✨', missionDoBtn:'できた！（達成する）',
    missionFromHome:'ホーム画面から達成できるよ🐼', missionTotal:'いままでの達成：{n}回',
    comingSoon:'もうすぐオープンするよ🐼', comingSoonSub:'たのしみに待っててね〜',
    hereIsHome:'ここがホームだよ〜、ゆっくりしてね🐼', missionCleared:'ミッション達成！えらいえらい〜🐼✨'
  },
  profile:{
    nick:'ニックネーム', bio:'自己紹介文（任意）', bioPh:'例：三日坊主歴10年。ゆるく再スタート中です🐼',
    oneline:'ひとこと（任意）', onelinePh:'未記入でもOK',
    favActs:'好きな運動（複数OK・任意）', pace:'活動ペース（任意）', area:'居住地域（任意・都道府県まで）',
    publicOn:'プロフィールを公開する', publicSub:'オフにすると、他の人にはニックネームだけ表示されるよ',
    edit:'編集', keepGoing:'🐼 ゆるいっぽ継続中',
    statDays:'継続日数', statCount:'運動回数', statCheer:'応援した数',
    recent:'📝 最近の記録', logout:'ログアウト', photoChange:'📷 写真を変更', photoDelete:'画像を削除する',
    charsLeft:'あと{n}文字', publicAria:'公開設定', saving:'保存中…', save:'保存',
    since:'2024年2月から参加', private:'🔒 非公開', savedToast:'プロフィールを保存しました 🐼',
    imgFail:'画像を保存できなかったよ。入力はそのままなので、もう一度保存してね🐼', syncFail:'プロフィールを保存できなかったよ。もう一度保存してね🐼',
    partUp:'画像は送れたけど、プロフィールを保存できなかったよ。もう一度保存してね🐼', partDel:'画像は削除したけど、プロフィールを保存できなかったよ。もう一度保存してね🐼',
    notLoaded:'サーバーのプロフィールをまだ読み込めていないよ。読み込んでから保存してね🐼', reload:'もう一度読み込む',
    editTitle:'プロフィール編集', editSub:'ぜんぶ任意だよ。埋めなくても大丈夫🐼'
  }
},
en:{
  mood:{q:'How are you feeling today?', qSub:'Picking a mood is enough to start', aiChip:'Suggestions adapt',
    check:'Mood check with Panjiro', todayRec:"Today's idea: ", catChange:'Want a different activity? Tap here',
    todayGoal:"Today's little goal", catOk:'{cat} days can be easy too', catWord:'A word for this activity', stamps:'🐼 This week, gently'},
  status:{retDone:'Logged today. Small wins like this are the strong ones ✨',
    retFirst:'For your first one, a 30-second stretch is a pass 🐼',
    ret7:'Been a while? No problem. Coming back is the win.',
    ret3:'A small gap is fine. Restarting is the skill.',
    retStreak7:'Seven days and counting. A light one keeps it going.',
    retStreak3:'Nice rhythm. Still no need to push 🐼',
    retDefault:'Only if you feel like it today. Opening the app already counts.',
    lv4:'Yuru sage', lv4next:'You are firmly a "person who keeps going" now',
    lv3:'Yuru master', lv3next:'14 days in a row unlocks Yuru sage',
    lv2:'Yuru regular', lv2next:'7 logs unlocks Yuru master',
    lv1:'Yuru beginner', lv1next:'3 logs unlocks Yuru regular',
    b1:'First step', b2:'3 easy days', b3:'7-day try', b4:'Mixed it up', b5:'Regular',
    missionDone:"Today's mission done", missionDoneText:"Lovely. Tomorrow's can be easy too 🐼",
    pandaPoint:'Panda points', roomLink:'Room link', roomLinkText:'{n} missions add furniture to your room'},
  mem:{
    daysMovedTag:'{n} days moved', begin:'The beginning',
    card:'📖 Memory album', album:'Memory album', future:'Coming up',
    emptyBody:'"This time last year" collects here. Start with one log today.',
    lastYear:'This time last year', lastYearBody:'In {m} {y} you were doing a lot of {act}.',
    thatDay:'You, back then', thatDayBody:'Your first log was {act} on {date}. It has kept going gently since.',
    thisMonth:'{m}', lastMonth:'Last month', dayUnit:'d', noRecord:'Nothing yet', exercise:'movement'},
  sns:{title:'Community', sub:'No need to be perfect. Cheer on anyone who keeps showing up',
    recordAndPost:'✨ Log a workout and share it',   /* v50.1 */
    /* v50.2: auto-generated body for "log and share" */
    autoPost:'Did some {act} today~', autoPostOther:'Got a little movement in today~',
    autoPostFallback:'Moved a little today~',
    reload:'Reload', reloadAgain:'Try again', loading:'Loading…', loadingSub:'Just a moment',
    loadErr:"That didn't load properly", loadErrSub:'Try again where the signal is better',
    needLogin:'Log in to see everyone\u2019s posts',
    needLoginSub:'While you are just trying it out, your logs stay with you.\nNo rush at all',
    noFollowing:'No posts from people you follow yet', noFollowingSub:'Tap someone\u2019s icon to follow them',
    seeAll:'See all posts', noPosts:'No posts yet',
    noPostsSubMe:'Share your little bit from today.\nOne minute or a single stretch is very welcome',
    noPostsSubOther:'Let\u2019s wait and see what they share', noPostsSubSelf:'Share your little bit from today',
    end:'Thanks for reading this far 🐼',
    composeTitle:'Share your little bit from today', composePh:'Something like "walked for 10 minutes today"',
    post:'Post', posting:'Posting…', posted:'Posted ✨',
    cheered:'Cheer sent 🌿', deleted:'Post deleted', delete:'Delete',
    noComments:'No comments yet. Say the first hello 🐼', commentPh:'Say something kind…', send:'Send',
    back:'← Back', profile:'Profile', posts:'Posts', following:'Following', followers:'Followers',
    follow:'Follow', unfollow:'Following', followed:'Followed 🌿', unfollowed:'Unfollowed',
    selfProfile:'This one is your own profile 🐼', ofProfile:"'s profile", me:'(you)',
    errConnect:"Can't reach the community right now 🐼", errSetup:'The community is not set up yet (check the database setup) 🐼',
    errDenied:"You can't do that one 🐼", errDup:'Already added 🐼',
    errProfile:'Something tripped up while setting up your profile 🐼', errProfileRead:"Couldn't read that profile 🐼",
    errCount:"Couldn't read the counts 🐼",
    needLoginPost:'Log in to post 🐼', needLoginReact:'Log in to react 🐼',
    needLoginComment:'Log in to comment 🐼', needLoginFollow:'Log in to follow 🐼',
    needText:'Add a few words or pick an activity 🐼', needComment:'Write a comment first 🐼', noSelfFollow:"You can't follow yourself 🐼",
    friend:'YuruIppo friend', guestOnly:'You are in trial mode, so this stayed in your own logs 🐼',
    reactions:'Gentle reactions', commentsBtn:'💬 Comments',
    postedTL:'Shared to the timeline ✨',
    /* v51.2: photos in posts */
    photoAdd:'📷 Add a photo', photoChange:'Change', photoRemove:'Remove photo',
    photoPreparing:'Getting your photo ready… 🐼', photoAlt:'Photo in post',
    photoTypeErr:'Please pick a jpg, png or webp photo 🐼',
    photoTooBig:'That photo is too big. Try another one 🐼',
    photoLoadErr:"Couldn't load that photo. Try another one 🐼",
    photoUploadErr:"Couldn't send the photo, so nothing was posted yet 🐼",
    alreadyPosted:'This log has already been shared 🐼', photoWillShare:'📷 Your photo will be shared too'},
  week:{
    past7:'Last 7 days', past1y:'Last 12 months', monthRecords:'Logs from {m} {y}',
    movedDays:'{n} days moved / most often: {top}', showAll:'See all {n} logs this month',
    comeback:'🔄 Times you came back', comebackUnit:'',
    comebackNote:'How often you moved again after a week or more away. ', comebackNote2:'Coming back matters more than never stopping', comebackNote3:'.',
    dowList:'Sun,Mon,Tue,Wed,Thu,Fri,Sat', calTitle:'{m} {d}, {y}{extra}', calExtra:' · {n}',
    title:'Memories and logs', sub:'Look back gently by week, month or year',
    t7:'7 days', t1m:'1 month', t1y:'1 year', last7:'Last 7 days', prevMonth:'‹ Prev', nextMonth:'Next ›',
    thisMonth:'This month', pickMonth:'Pick a month to view', daysMoved:'days moved',
    nostalgia:'🕰 A while back', noMonth:'Nothing logged that month. Those months happen too 🐼',
    breakdown:'🏆 By activity (all time)', times:'', close:'Close',
    dows:'SMTWTFS', ym:'{m} {y}', ymd:'{m} {d}, {y}'},
  capsule:{
    letterFrom:'A letter from you on {date} 🐼', openDate:'Opens: {date}', createdAt:'Written: {date}', opened:'Opens {date}',
    title:'📮 Time capsule', sub:'Send a note to your future self', saved:' saved',
    arrived:'A delivery for you!', readAgain:'Read again', open:'Open it',
    keeping:'🐼 Panjiro keeps it safe until the day it opens',
    ph:'e.g. A bit tired lately, but I hope future me is smiling.',
    needText:'Write a few words to your future self', photoAdd:'Add a photo', photoChange:'Change photo',
    photoRemove:'Remove photo', save:'Save it for future you 📮', keepingList:'Letters being kept',
    empty:'No letters being kept yet', fromPast:'A letter arrived from past you',
    fromPastLine:'🐼 "You were doing just fine back then"', altPhoto:'Time capsule photo', altMemory:'Memory photo',
    m1:'In 1 month', m3:'In 3 months', m6:'In 6 months', m12:'In 1 year', capsuleCount:'⏳ Time capsules: {n}', wait:'(the opening day is a treat)'},
  photo:{typeErr:'Please pick a jpg, png or webp image 🐼', tooBig:'That image is a bit big (8MB max). Try another one 🐼',
    readErr:"Couldn't read that image. Try a different one 🐼", readErr2:"Couldn't read that image 🐼",
    pickFile:'Please pick an image file', loadErr:"Couldn't load that photo", avatarErr:"Couldn't load that image 🐼",
    saveErr:"Couldn't save that. Wanna try again? 🐼"},
  demo:{today:'Today', yest:'Yesterday'},
  misc:{you:'you', notSet:'Not set', minutes:'{n} min', count:'{n}', pt:'{n} pt'},
  ui:{gotIt:'Got it', close:'Close', tapToSkip:'Tap to continue',
    rewardTitle:'Reward unlocked!', rewardText:'You kept going. That is genuinely lovely 🐼',
    roomStatusAria:'It is {band}, {time}, season: {season}',
    motionAria:'Turn Panjiro movement {state}', soundAria:'Turn sound {state}', on:'on', off:'off',
    mdGrew:'🐼 Your room grew a little', mdFurniture:'🏠 Furniture', mdTalklog:'💬 Chat log',
    mdAlbum:'📷 Memory album', mdSettings:'⚙️ Panda Room settings', mdMission:"🎯 Today's mission",
    mdGift:'🎁 Gifts', mdShop:'🛒 Shop',
    minAgo:'{n} min ago', hourAgo:'{n} h ago', dayAgo:'{n} d ago',
    pfHeadMsg:'Good to see you today', pfHeadSub:'Snacks are allowed. Keep it easy and enjoyable',
    pfNoRecord:'No records yet, but you showed up today. That alone is worth celebrating. 🐼',
    pfStartedToday:'{name}, you made your first record today. That alone is worth celebrating. 🐼',
    pfSince:'"{name} started {days} days ago, and came back again today. That alone is plenty."'},
  confirm:{badge:'Step 1 done', title:'We sent you a confirmation email.',
    to:'Sent to {email}', body:'Open the link in the email to finish signing up.',
    resend:'Resend confirmation email', back:'Back to Log In',
    spam:"If you don't see it, check your spam or junk folder."},
  msg:{loading:'Loading...',
    emailRequired:'Please enter your email address.', emailInvalid:'Please enter a valid email address.',
    passRequired:'Please enter your password.', passShort:'Your password needs at least 8 characters.',
    serverFail:"We couldn't reach the server. Please try again.",
    loginFailed:"We couldn't log you in. Please check your email and password.",
    signupOk:"You're all set. Let's set up your profile 🐼",
    alreadyRegistered:'This email may already be registered. Try logging in instead.',
    signupFailed:"We couldn't create your account. Please try again in a moment.",
    resendOk:'We sent the confirmation email again 🐼', resendFail:"We couldn't resend it. Please try again in a moment.",
    resetSent:'We sent you a password reset email. Open the link inside 🐼',
    resetFail:"We couldn't send it. Please try again in a moment.",
    googleConfig:'Google sign-in needs to be configured.'},
  alt:{welcomeHero:'Panjiro holding pizza and ramen. Panjiro cheers you on, the Panda Room grows, and your logs become encouragement for your future self',
    obWelcome:'Panjiro waving hello', obTalk:'Panjiro saying something kind',
    obRoom:'Panjiro relaxing in the Panda Room', panjiro:'Panjiro', room:'Panda Room', recPhoto:'Logged photo',
    pickedPhoto:'Selected photo', avatar:'Profile photo'},
  header:{weekLabel:'This week', weekValue:'Going nicely', showedUp:'Showing up already counts',
    defaultMsg:'Nice to see you today', defaultSub:'Taking it easy and still showing up. That is the hard part 💗'},
  common:{back:'← Back', next:'Next', cancel:'Not now', close:'Close', or:'or',
    sending:'Sending…', checking:'Just a sec…', ok:'Got it!'},
  /* ═══════ v50.1: pre-post safety strings (same key set as ja) ═══════ */
  safety:{
    tooFastPost:'Please wait a moment before posting again.',
    tooFastComment:'Please wait a moment before commenting again.',
    blocked:"This content can't be posted. Please revise it and try again."
  },
  /* ═══════ v50: Legal / Safety strings (same key set as ja) ═══════ */
  legal:{
    terms:'Terms of Service', privacy:'Privacy Policy', guidelines:'Community Guidelines',
    contact:'Contact', deletionPage:'Account deletion',
    linksTitle:'Legal & privacy',
    age13:'I am 13 years of age or older.',
    age13Need:'You need to be 13 or older to sign up. Please tick the box 🐼',
    agreePre:'By creating an account, you agree to the ', agreeMid:' and ', agreeSuf:'.',
    deleteAccount:'Delete account',
    del1Title:'Delete your account?',
    del1Body:'Your profile, posts, comments, activity logs and everything else tied to this account will be deleted. This cannot be undone.',
    del1Go:'Continue to delete',
    del2Title:'Are you sure?',
    del2Body:'This cannot be undone. Once deleted, there is no way to pick up where you left off.',
    del2Confirm:'Delete account',
    deleting:'Deleting…',
    delFail:"We couldn't delete your account. Please check your connection and try again.",
    delFailContact:'If this keeps happening, please contact us',
    delNeedLogin:'You need to be signed in to delete an account 🐼',
    delPending:'We have received your deletion request. Confirming the deletion takes a little time.',
    delDone:'Your account has been deleted.',
    menuAria:'Post menu',
    report:'Report post', reportComment:'Report comment', reportUser:'Report user',
    reportTitle:'Report', reportSub:'Tell us what the problem is. Only we can see this.',
    reasonHarassment:'Harassment or abuse', reasonInappropriate:'Inappropriate content',
    reasonSpam:'Spam', reasonPersonal:'Personal information',
    reasonDangerous:'Dangerous content', reasonOther:'Something else',
    reportNotePh:'Anything else you want to add (optional)',
    reportSend:'Send report', reportSending:'Sending…',
    reportDone:'Thanks. We have received your report 🐼',
    reportDup:'You have already reported this 🐼', reportUserDup:'You have already reported this user 🐼',
    reportFail:"We couldn't send that report. Please try again 🐼",
    reportNeedReason:'Please pick one reason 🐼',
    block:'Block this user', unblock:'Unblock',
    blockTitle:'Block this user?',
    blockBody:"You won't see posts or comments from {name} any more, and any follow between you will be removed. You can unblock later.",
    blockDo:'Block',
    blockedToast:'Blocked', unblockedToast:'Unblocked',
    blockFail:"We couldn't block that user. Please try again 🐼",
    blockedUser:'You have blocked this user',
    blockedHidden:'Hidden because you blocked this user',
    blockList:'Blocked users', blockListEmpty:'You have not blocked anyone',
    blockListOpen:'See blocked users', blockListClose:'Close',
    blockListLoad:'Loading…'
  },
  lang:{label:'Language', ja:'日本語', en:'English', switchAria:'Switch language'},
  brand:{name:'YuruIppo Club', badge:'🐼 YuruIppo Club', panjiro:'Panjiro'},
  welcome:{
    lead:'Pizza, ramen and all. A gentle fitness app that cheers you on instead of pushing you.',
    srTitle:"You moved today. That's enough. Panjiro and the YuruIppo Club.",
    trialLater:'You can set a nickname and favorite activities later in Profile 🐼',
    ctaStart:'Start for free', ctaTrial:'Just look around first', ctaLogin:'Log in or sign up',
    toRegister:'Continue to sign up', imgAlt:'Panjiro the panda',
    s1tag:'STEP 1', s1title:'Pick how you feel', s1text:"Great day or rough day, both are fine. Just tap a mood and Panjiro will find today's pace with you.",
    s2tag:'STEP 2', s2title:'Try a tiny mission', s2text:'Three minutes is plenty. Finish one and your panda points and rewards grow.',
    s3tag:'STEP 3', s3title:'Enjoy the Panda Room', s3text:'Moving, chatting, photos and time capsules all add furniture and memories.'
  },
  auth:{
    resetBadge:'Password reset', resetTitle:'Forgot your password?',
    resetLead:"Pop in the email you signed up with and we'll send you a reset link 🐼",
    sendReset:'Send reset email', backToLogin:'← Back to log in',
    title:"Let's keep it easy together",
    leadGate:'Sign up or log in with your email. You can also try the demo without an account. 🐼',
    leadReg:'Sign up or log in with your email. Trying the demo first is fine too. 🐼',
    tabRegister:'Sign up', tabLogin:'Log in',
    email:'Email', password:'Password', passwordPh:'8 characters or more', passwordPhLogin:'Password',
    forgot:'Forgot your password?',
    submitRegister:'✨ Start for free ✨', submitLogin:'Log in',
    google:'Continue with Google', trial:'Skip email, just try it out', toRegisterScreen:'Go to sign up'
  },
  onboard:{
    c1title:"You moved today. That's enough.\nPanjiro and the YuruIppo Club.",
    c1text:'No need to push. Get a little healthier while someone cheers you on.', c1btn:'Start',
    c2title:'Tired days and\nate-too-much days are fine.',
    c2text:'The Panda Room listens and says something kind, whatever mood you are in.', c2btn:'Next',
    c3title:"Move a little and\nPanjiro's room grows",
    c3text:'Collect furniture and build a Panda Room that is all yours.', c3btn:'Start for free',
    f1:'🌱 A minute counts', f2:'🍜 Eating is fine', f3:'✨ Always cheered on'
  },
  setup:{
    ph1:'Nice to meet you!', ph1sub:'Any kind of movement counts. Keeping it easy is the point',
    q1:'What do you usually do?', q1sub:'Pick as many as you like. You can change this later.',
    q2:'How often are you aiming for?', note:"No big goals needed. Once a week is plenty. Panjiro only moves once a week too 😂",
    next:'Continue',
    ph2:'Almost there!', ph2sub:'What should we call you?',
    q3:'Your name?', nick:'Nickname', nickPh:'e.g. Sleepy Panda',
    bio:'A few words (optional)', bioPh:'e.g. Expert at quitting on day three', start:'Start'
  },
  nav:{home:'Home', community:'Community', record:'Log', weekly:'This week', profile:'Profile'},
  home:{
    greet:'Hi, {name}',
    subDone:"You showed up and moved today. That already counts",
    subComeback:'Welcome back. Really glad you came by again',
    subDefault:'Taking it easy and still showing up. That is the hard part 💗',
    roomVisit:"🐼 Visit Panjiro's room", roomBack:'← Back to home', roomTitle:"Panjiro's place",
    ctaTitle:"Log today's movement", ctaSub:'Three taps and done',
    dailyLabel:'Note of the day', dailyDay:'Day {n} of 365',
    comebackTitle:'🐼 Welcome back',
    comebackText:"It has been a little while, and it's lovely to see you. Ten minutes of stretching is plenty for today.",
    recentTitle:'📝 Recent logs', noRecord:'Nothing logged yet', aiName:'Yuru', photoMark:'📷 Photo'
  },
  report:{
    title:'What did you do today?', titlePost:'Log it and share to the timeline',
    sub:'Anything counts. You can keep a photo with it', subPost:'This gets shared with everyone as you log it',
    photo:'Photo (optional)', photoHint:'The gym, a walking path, even ramen can be a memory',
    photoAdd:'Add a photo', photoChange:'Change photo', photoLoading:'Shrinking your photo… 🐼',
    photoCaption:'This photo stays in your log and memory album',
    photoCaptionPost:'This photo stays in your log and is also shared on the timeline',   /* v51.2 */
    note:'A quick note (optional)', notePh:'Something like "moved a lot today!"',
    submit:'Log it ✓', submitPost:'Log and share ✨'
  },
  reaction:{
    recorded:'logged. Nice one!', fromPanjiro:'A word from Panjiro',
    milestone:'🎉 That makes {n}. Easygoing, and still going.',
    newFurn:'Oh…?', newFurnGet:' arrived!', newFurnRoom:"It's in the Panda Room now 🐼",
    goRoom:'Go see it', postTL:'Share to\ntimeline', goHome:'Back to home', skip:'Skip'
  },
  room:{
    firstGreet:"The room's still empty, but we'll fill it up together 🐼",
    title:'🏠 Panda Room', sub:"Panjiro's cosy space. Tap him to say hello",
    tapAria:'Say hello to Panjiro', swipe:'← Swipe left and right to look around →',
    missionAria:"Today's tiny mission", missionTitle:"🎯 Today's tiny mission",
    missionDone:'Done for today 🐼✨', missionBtn:'Did it!',
    log:'See the log', closeTalk:'Close the chat',
    hsFurniture:'Furniture', hsTalklog:'Chat log', hsGift:'Gifts', hsAlbum:'Album',
    hsSettings:'Settings', hsShop:'Shop', hsMission:'Mission', hsHome:'Home',
    peek:'Take a look inside', nextFun:'Coming up next: ', memories:'🎗️ Memory collection',
    emptyTalk:'No chats yet.', emptyTalkSub:'Tap Panjiro and he will say something 🐼',
    emptyMemory:'No memories yet.', emptyMemorySub:'They grow as you log your movement 🐼',
    setMotion:'Panjiro movement', setMotionSub:'Turn tap effects on or off',
    setSound:'Sound', setSoundSub:'A small sound when you tap',
    setNight:'Night mode', setNightSub:'The room turns to evening from 6pm to 6am',
    setAuto:'Auto', setBright:'Always bright', setNote:'Settings are saved on this device',
    gotItem:' arrived!', gotItemSub:'{name} is in the Panda Room now', future:'Coming later', waiting:'Unlocked! New furniture arrives one piece a day',
    errTitle:'Sorry, the room is taking a little break', errSub:'Try opening it once more', errHome:'Back to home',
    unlocked:'unlocked', missionDoneToday:'Already done today. Lovely 🐼✨', missionDoBtn:'Done!',
    missionFromHome:'You can finish this from the home screen 🐼', missionTotal:'Finished so far: {n}',
    comingSoon:'Opening soon 🐼', comingSoonSub:'Something to look forward to',
    hereIsHome:'This is home. Make yourself comfy 🐼', missionCleared:'Mission done! Lovely work 🐼✨'
  },
  profile:{
    nick:'Nickname', bio:'About you (optional)', bioPh:'e.g. Ten years of quitting on day three. Starting again, gently 🐼',
    oneline:'A few words (optional)', onelinePh:'Leaving this empty is fine',
    favActs:'What you enjoy (optional)', pace:'Your pace (optional)', area:'Where you are (optional)',
    publicOn:'Show my profile to others', publicSub:'Turn this off and others will only see your nickname',
    edit:'Edit', keepGoing:'🐼 Taking it easy, still going',
    statDays:'Day streak', statCount:'Sessions', statCheer:'Cheers given',
    recent:'📝 Recent logs', logout:'Log out', photoChange:'📷 Change photo', photoDelete:'Remove photo',
    charsLeft:'{n} characters left', publicAria:'Profile visibility', saving:'Saving...', save:'Save',
    since:'Member since Feb 2024', private:'🔒 Private', savedToast:'Profile saved 🐼',
    imgFail:"Couldn't save the photo. Your changes are still here, so please save again 🐼", syncFail:"Couldn't save your profile. Please save again 🐼",
    partUp:"The photo was sent, but your profile wasn't saved. Please save again 🐼", partDel:"The photo was removed, but your profile wasn't saved. Please save again 🐼",
    notLoaded:"Your profile hasn't loaded from the server yet. Load it before saving 🐼", reload:'Load again',
    editTitle:'Edit profile', editSub:'All optional. Leave anything blank 🐼'
  }
}
};



/* ═══ Supabase設定 ═══ */
// ここにはSupabaseの「Anon(Public) Key」だけを書いてください。
// Service Role Key（秘密鍵）は絶対にフロントエンドのコードに書かないでください。
const SUPABASE_URL='https://eszheiabjwehcbrteqza.supabase.co';
const SUPABASE_ANON_KEY='sb_publishable_XINCdNEKIrUVQJY8tZlOPw_wp8eJ7CW';
// Capture recovery intent before the SDK consumes the callback URL. No tokens are stored.
const YT_RECOVERY_RETURN=(()=>{try{return new URLSearchParams(location.hash.slice(1)).get('type')==='recovery';}catch(e){return false;}})();
function ytRecoveryRemember(uid){try{if(uid)sessionStorage.setItem('yt-password-recovery-user',uid);else sessionStorage.removeItem('yt-password-recovery-user');}catch(e){}}
function ytRecoveryPending(uid){try{return !!uid&&sessionStorage.getItem('yt-password-recovery-user')===uid;}catch(e){return false;}}
const supabaseClient = window.supabase ? window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY) : null;


const APP_PUBLIC_URL='https://yurutore-club.netlify.app/';


const LEGAL_URLS={
  terms:'/terms/',
  privacy:'/privacy/',
  guidelines:'/community-guidelines/',
  contact:'/contact/',
  deletion:'/account-deletion/'
};
/* 制定日（表示は i18n 側ではなく固定値。日英どちらも同じ日付） */
const LEGAL_EFFECTIVE_DATE='2026-09-08';
/* 通報理由。id は reports テーブルの CHECK 制約と同じ値にすること */
const REPORT_REASONS=[
  {id:'harassment',    key:'legal.reasonHarassment'},
  {id:'inappropriate', key:'legal.reasonInappropriate'},
  {id:'spam',          key:'legal.reasonSpam'},
  {id:'personal_info', key:'legal.reasonPersonal'},
  {id:'dangerous',     key:'legal.reasonDangerous'},
  {id:'other',         key:'legal.reasonOther'}
];
function authRedirectTo(){
  try{
    const h=location.hostname||'';
    const isLocal=(h==='localhost'||h==='127.0.0.1'||h==='::1'||h===''||h.endsWith('.local'));
    if(isLocal)return location.origin+location.pathname;   // クエリは付けない（?code= の二重付与を防ぐ）
    return APP_PUBLIC_URL;
  }catch(e){return APP_PUBLIC_URL;}
}

/* OAuthから戻ってきた直後、URLに残る ?code= / #access_token= を消す。
   残したままリロードすると認証コードの再交換に失敗して混乱するため、
   セッションを取得できた時点で1度だけURLをきれいにする。 */
function cleanAuthUrl(){
  try{
    const url=new URL(location.href);
    let dirty=false;
    ['code','error','error_description','error_code','state','provider_token'].forEach(k=>{
      if(url.searchParams.has(k)){url.searchParams.delete(k);dirty=true;}
    });
    if(/access_token|refresh_token|provider_token/.test(url.hash||'')){url.hash='';dirty=true;}
    if(dirty)history.replaceState({},document.title,url.pathname+(url.search||'')+(url.hash||''));
  }catch(e){}
}

/* ═══ 認証: 入力チェック（新規追加） ═══ */
// 【修正内容】メールアドレス・パスワードのチェックをこの2つの関数に集約しました。
// 登録画面・ログイン画面のどちらからも、この関数を呼ぶだけでチェックできます。

// メールアドレスの形式が正しいかどうかを判定する簡易チェック
function isValidEmail(email){
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email||'').trim());
}

// メールアドレスとパスワードの入力内容をチェックし、
// 問題があればエラーメッセージの文字列を返す。問題なければ null を返す。
function validateAuthInput(email,pass,mode){
  const e=String(email||'').trim();
  const p=String(pass||'');
  if(!e) return t('msg.emailRequired');
  if(!isValidEmail(e)) return t('msg.emailInvalid');
  if(!p) return t('msg.passRequired');
  
  if(mode!=='login' && p.length<8) return t('msg.passShort');
  return null;
}


/* ═══ 定数 ═══ */
/* 【v48】label_en を足しただけ。id・icon・並び順・既存ロジックは一切変更していない。
   表示側は tl(a) を通すと、いまの言語のラベルが返る。 */
/* 【v50.2】post_en … 「記録して投稿」の英語本文に差し込む名前だけを追加。
   既存の label / label_en は1文字も変えていない（画面表示はこれまでどおり）。
   'other' は英文そのものが変わるため、専用キー sns.autoPostOther を使う。 */
const ACTS=[
  {id:'walk',   label:'ウォーキング',icon:'🚶', label_en:'Walking',        post_en:'walking'},
  {id:'run',    label:'ランニング',  icon:'🏃', label_en:'Running',        post_en:'running'},
  {id:'stretch',label:'ストレッチ',  icon:'🧘', label_en:'Stretching',     post_en:'stretching'},
  {id:'gym',    label:'ジム',       icon:'🏋️', label_en:'Gym',            post_en:'gym training'},
  {id:'home',   label:'自宅トレ',    icon:'💪', label_en:'Home workout',   post_en:'home workout'},
  {id:'other',  label:'その他',      icon:'✨', label_en:'Something else'},
];
const FREQS=[
  {id:'1-2',  label:'週1〜2回',    label_en:'Once or twice a week'},
  {id:'3-4',  label:'週3〜4回',    label_en:'Three or four times a week'},
  {id:'daily',label:'毎日少しずつ', label_en:'A little every day'}
];

const SUPPORT_CATS=[
  {id:'walk',label:'ウォーキング',icon:'🚶', label_en:'Walking'},
  {id:'run',label:'ランニング',icon:'🏃', label_en:'Running'},
  {id:'gym',label:'ジム',icon:'🏋️', label_en:'Gym'},
  {id:'home',label:'自宅トレ',icon:'💪', label_en:'Home workout'},
  {id:'stretch',label:'ストレッチ',icon:'🧘', label_en:'Stretching'},
  {id:'other',label:'その他',icon:'✨', label_en:'Something else'},
];



/* 【v49】label_en / tone_en / message_en / goal_en を足しただけ。
   id・panda・cat・並び順・判定ロジックは一切変更していない。 */
const MOODS=[
  {id:'genki',emoji:'😊',panda:'happy',label:'元気！',tone:'やる気まんまん',message:'やる気まんまん！今日もいけるよ〜🐼✨',goal:'いつもより＋3分だけ動いてみる',cat:'walk',
   label_en:'Good!',tone_en:'Feeling it',message_en:'Nice energy today. Use a little of it 🐼✨',goal_en:'Add 3 minutes to whatever you do'},
  {id:'tired',emoji:'😵',panda:'tired',label:'疲れた…',tone:'ゆるっといこ',message:'無理しなくて大丈夫〜。開いただけで、もうえらいよ〜',goal:'肩回し30秒か深呼吸だけ',cat:'stretch',
   label_en:'Tired…',tone_en:'Take it easy',message_en:'No need to push. You showed up, and that already counts 🐼',goal_en:'30 seconds of shoulder rolls, or just breathe'},
  {id:'sleepy',emoji:'😴',panda:'sleepy',label:'眠い…',tone:'軽めでOK',message:'ねむねむモード…。今日は軽めでOK〜。寝る準備もゆるいっぽだよ💤',goal:'寝る前ストレッチ1分',cat:'stretch',
   label_en:'Sleepy…',tone_en:'Light is fine',message_en:'Sleepy mode. Light is perfect today. Getting ready for bed counts too 💤',goal_en:'One minute of stretching before bed'},
  {id:'ate',emoji:'🍜',panda:'food',label:'食べすぎた！',tone:'チャラでOK',message:'おいしいものは正義〜。3分歩けば今日は大勝利🍜',goal:'食後に3分だけ歩く',cat:'walk',
   label_en:'Ate too much!',tone_en:'All square',message_en:'Tasty things are never wrong. A 3-minute walk and today is a win 🍜',goal_en:'A 3-minute walk after eating'},
];

function moodInfo(id){return MOODS.find(m=>m.id===id)||MOODS[0];}


function timeBand(){
  const h=new Date().getHours();
  if(h>=5&&h<10)return 'morning';
  if(h>=10&&h<17)return 'day';
  if(h>=17&&h<22)return 'night';
  return 'late';
}
function pandaEmotion({moodId,streak=0,visits=1,todayDone=false,isComeback=false}){
  const band=timeBand();
  if(todayDone)return{variant:'done',title:'ごきげんパンダ',tag:'記録完了！',line:'気持ちよかった〜！今日の記録ありがとう。ゆるパンダ、かなり喜んでるよ〜',tip:'今日はもう合格。追加するならストレッチ1分だけでOK',bg:'linear-gradient(135deg,#fff7d8,#e9fff5)',border:'#f0d98c'};
  if(isComeback)return{variant:'comeback',title:'おかえりパンダ',tag:'待ってたよ〜',line:'少し空いても大丈夫。また来てくれたのが一番うれしいよ。',tip:'今日は30秒だけで十分。戻れた自分を褒めよう',bg:'linear-gradient(135deg,#fff1ed,#fff8e8)',border:'#ffc9b5'};
  if(moodId==='sleepy'||band==='late')return{variant:'sleepy',title:'ねむねむパンダ',tag:'回復優先',line:'ねむねむモード…。今日は軽めでOK〜。寝る準備も立派なゆるいっぽだよ。',tip:'おすすめは寝る前ストレッチ1分だけ',bg:'linear-gradient(135deg,#eef4ff,#fff7fb)',border:'#cbd8ff'};
  if(moodId==='tired')return{variant:'tired',title:'よりそいパンダ',tag:'ゆるっといこ',line:'疲れてるのに開いたの、ほんと偉い。無理しなくて大丈夫〜',tip:'肩回し・深呼吸・水を飲むだけでも勝ち',bg:'linear-gradient(135deg,#f2fff9,#fffdf4)',border:'#cfeee0'};
  if(moodId==='ate')return{variant:'food',title:'もぐもぐパンダ',tag:'罪悪感ゼロ',line:'おいしいものは正義〜。動いたらチャラだよ〜！',tip:'食後に3分だけ歩くか、記録だけ残そう',bg:'linear-gradient(135deg,#fff7e8,#fff1f1)',border:'#ffd79d'};
  if(streak>=7)return{variant:'crown',title:'常連パンダ',tag:'かなり継続中',line:'このペース、もう習慣の入口にいるよ。無理せず続けるのが強い！',tip:'今日は流れを切らない程度に軽くでOK',bg:'linear-gradient(135deg,#eafff6,#f2fff0)',border:'#b7ead2'};
  if(streak>=3)return{variant:'happy',title:'応援パンダ',tag:'いい流れ',line:'いい感じに続いてるね。今日はちょっとだけ動けたら最高！',tip:'いつもより＋1分だけやってみよう',bg:'linear-gradient(135deg,#f4fff9,#fffdf2)',border:'#d7efd5'};
  if(band==='morning')return{variant:'morning',title:'朝活パンダ',tag:'おはよ〜',line:'朝に開けたのすごい！今日もいい日になるよ〜',tip:'外の空気を吸うだけでも合格',bg:'linear-gradient(135deg,#fff8d8,#eafff8)',border:'#f1dc8c'};
  if(band==='night')return{variant:'night',title:'夜の見守りパンダ',tag:'おつかれさま',line:'今日も一日おつかれさま。夜は軽めに整えるだけで十分だよ。',tip:'寝る前に首・肩をゆっくり回そう',bg:'linear-gradient(135deg,#eef4ff,#f6fff9)',border:'#ccd8ff'};
  return{variant:'comeback',title:'おかえりパンダ',tag:`来店${visits||1}日目`,line:'今日も来てくれてうれしい！まずは気分を選ぶだけで一歩前進だよ。',tip:'30秒ストレッチか、記録だけでもOK',bg:'linear-gradient(135deg,#ffffff,#f4fff9)',border:'#dceee8'};
}
function PandaMascot({variant='happy',size='lg'}){
  return (
    <div className={`panda-mascot panda-${variant} panda-${size}`} aria-hidden="true">
      <div className="panda-ear left"></div><div className="panda-ear right"></div>
      <div className="panda-head">
        <div className="panda-eye-patch left"><span></span></div><div className="panda-eye-patch right"><span></span></div>
        <div className="panda-blush left"></div><div className="panda-blush right"></div>
        <div className="panda-nose"></div><div className="panda-mouth"></div>
      </div>
      <div className="panda-body"><div className="panda-belly"></div></div>
      <div className="panda-paw left"></div><div className="panda-paw right"></div>
      <div className="panda-prop"></div><div className="panda-badge-mark"></div>
    </div>
  );
}

function MoodPandaFace({variant='happy'}){
  return (
    <div className={`mood-panda-face mood-face-${variant}`}>
      <PandaMascot variant={variant} size="sm"/>
    </div>
  );
}

function PandaEmotionCard({emotion}){
  return(
    <div className="panda-emotion-card fade-up" style={{background:emotion.bg,borderColor:emotion.border}}>
      <div className="panda-emotion-face-wrap">
        <PandaMascot key={emotion.variant} variant={emotion.variant} size="lg"/>
        <div className="panda-emotion-sparkle">✨</div>
      </div>
      <div style={{flex:1,minWidth:0}}>
        <div style={{display:'flex',alignItems:'center',gap:6,marginBottom:4,flexWrap:'wrap'}}>
          <div className="panda-emotion-title">{emotion.title}</div>
          <span className="panda-emotion-tag">{emotion.tag}</span>
        </div>
        <div className="panda-emotion-line">{emotion.line}</div>
        <div className="panda-emotion-tip">次の一歩：{emotion.tip}</div>
      </div>
    </div>
  );
}

const DAILY_SUPPORT={
  walk:[
    {goal:'外の空気を吸えたらOK',word:'ちょっと歩いただけでも、ちゃんと前進してるよ🐼'},
    {goal:'5分だけでも外に出る',word:'玄関出た時点で今日は勝ち！'},
    {goal:'景色を1つ見つける',word:'空見ただけでもリフレッシュ☁️'},
    {goal:'無理せず歩く',word:'ゆっくりでも続けるのが最強！'},
    {goal:'コンビニまで歩く',word:'その一歩、ちゃんと意味あるよ🐼'},
    {goal:'イヤホンつけて気分転換',word:'好きな音楽と歩く日も大事🎧'},
    {goal:'少し体を動かす',word:'0より1がえらい！'},
    {goal:'疲れる前にやめる',word:'今日は“続けるための日”✨'},
    {goal:'太陽を浴びる',word:'日光浴びるだけでも体喜んでる☀️'},
    {goal:'のんびり散歩する',word:'競争しない運動も最高だよ🐼'},
  ],
  run:[
    {goal:'ゆっくり走ってみる',word:'速さより、今日走ったことが大事🏃‍♂️'},
    {goal:'5分だけ走る',word:'短くてもちゃんと積み上がってる！'},
    {goal:'無理せずペース維持',word:'今日は“気持ちよく”が正解🐼'},
    {goal:'外の風を感じる',word:'走ると頭もスッキリするね🌿'},
    {goal:'疲れる前に終わる',word:'続けられる走り方が最強！'},
    {goal:'音楽と一緒に走る',word:'お気に入りBGMで気分アップ🎧'},
    {goal:'フォームを意識する',word:'今日は丁寧ランニングDAY✨'},
    {goal:'景色を楽しむ',word:'タイムより景色派でもいい🐼'},
    {goal:'少し汗をかく',word:'今日もちゃんと動けてえらい！'},
    {goal:'明日も走れる程度にする',word:'燃え尽きないのが“ゆるいっぽ流”🏃'},
  ],
  gym:[
    {goal:'行けたら100点',word:'ジム来ただけで強い！'},
    {goal:'1種目だけやる',word:'今日は軽めでも全然OK👌'},
    {goal:'マシン1個触る',word:'継続してる自分がすごい！'},
    {goal:'無理しない',word:'追い込みすぎないのも大事🐼'},
    {goal:'着替えて来る',word:'その行動力がもう偉い！'},
    {goal:'少し汗かく',word:'体動かしただけで優勝🏆'},
    {goal:'ストレッチだけでもOK',word:'今日は回復デーでもある✨'},
    {goal:'気楽にやる',word:'ガチ勢にならなくて大丈夫！'},
    {goal:'1回でも動く',word:'続ける人が最後に勝つ🐼'},
    {goal:'来月も続ける',word:'短期より“ずっと”が強い！'},
  ],
  home:[
    {goal:'1種目だけやる',word:'1回でもやれば今日は勝ち🐼'},
    {goal:'5分だけ動く',word:'短時間でもちゃんと意味ある！'},
    {goal:'スクワット少しやる',word:'未来の自分が感謝してる🦵'},
    {goal:'寝転ぶ前に軽く運動',word:'そのひと踏ん張りがえらい✨'},
    {goal:'動画1本だけやる',word:'再生ボタン押した時点で優勝🏆'},
    {goal:'ストレッチ混ぜる',word:'ゆるく続けるの大事！'},
    {goal:'ながら運動する',word:'テレビ見ながらでもOK📺'},
    {goal:'筋肉に挨拶する',word:'今日は“起こすだけ”でも十分🐼'},
    {goal:'無理しない範囲でやる',word:'継続できる強さが一番！'},
    {goal:'終わったら自分を褒める',word:'その習慣、かなり大事✨'},
  ],
  stretch:[
    {goal:'深呼吸する',word:'呼吸だけでも整うよ🌿'},
    {goal:'肩をゆるめる',word:'がんばりすぎてない？🐼'},
    {goal:'5分だけ伸ばす',word:'少しでも体は喜ぶ！'},
    {goal:'体をほぐす',word:'今日は回復の日✨'},
    {goal:'首を回してみる',word:'スマホ疲れ、たまってるかも📱'},
    {goal:'寝る前にゆっくり',word:'いい睡眠にもつながるよ💤'},
    {goal:'姿勢を整える',word:'背筋伸びると気分も変わる！'},
    {goal:'痛気持ちいい所まで',word:'無理は禁止ね🐼'},
    {goal:'足を伸ばす',word:'今日も一日おつかれさま！'},
    {goal:'自分を甘やかす',word:'休ませるのもトレーニング✨'},
  ],
  other:[
    {goal:'ピザーラを楽しむ🍕',word:'今日はチートデーってことで！'},
    {goal:'ラーメン二郎で生還する',word:'全マシマシは戦い⚔️'},
    {goal:'海外旅行を満喫する✈️',word:'それ、移動だけで運動説ある🐼'},
    {goal:'お布団と仲良くする',word:'今日は布団が離してくれない！'},
    {goal:'アイスを食べる🍨',word:'たまには甘やかしも必要✨'},
    {goal:'Netflixを見すぎる',word:'次の話、止まらないやつだ📺'},
    {goal:'ファミチキを食べる',word:'タンパク質だから実質トレーニング🐼'},
    {goal:'ゲームで夜更かしする🎮',word:'ラスボス前で寝れない！'},
    {goal:'何もしない',word:'逆に高度な技かもしれない…'},
    {goal:'好き勝手に生きる',word:'ゆるいっぽは自由でOK🐼'},
  ],
};


function dailySupport(cat){
  const list = DAILY_SUPPORT[cat] || DAILY_SUPPORT.walk;
  const todayKey = Math.floor(Date.now() / 86400000);
  return list[todayKey % list.length];
}


const DAILY_365_MESSAGES = [
  "新年はゆるく始めればOK🎍 🐼",
  "寒い日は部屋ストレッチで合格 🐼",
  "お正月明けは戻れたら勝ち 🐼",
  "寒さに勝たなくていい、室内でOK 🐼",
  "バレンタインの甘さも人生の栄養🍫 🐼",
  "春を待ちながら肩回し 🐼",
  "春の気配、散歩チャンス🌸 🐼",
  "年度末は疲れて当然、深呼吸しよ 🐼",
  "花粉の日は無理せず室内で 🐼",
  "新年度は1分習慣から🌱 🐼",
  "春の散歩はそれだけでごほうび 🐼",
  "環境が変わる時こそゆるく 🐼",
  "新緑を見たら健康ポイント🌿 🐼",
  "連休明けは開いただけでえらい 🐼",
  "気持ちいい季節、3分だけ外へ 🐼",
  "雨の日は室内ストレッチでOK☔ 🐼",
  "梅雨は気分も重くて普通だよ 🐼",
  "湿気に負けず深呼吸だけ 🐼",
  "暑い日は涼しい場所でゆるいっぽ☀️ 🐼",
  "夏は水分補給も運動の仲間 🐼",
  "汗をかく前に休んでもOK 🐼",
  "真夏は無理しないのが正解 🐼",
  "アイスの日も人生には必要🍨 🐼",
  "涼しい時間に1分だけ 🐼",
  "秋の始まり、散歩が気持ちいい🍂 🐼",
  "夏疲れはゆっくり回復 🐼",
  "夜風を感じたら大成功 🐼",
  "秋は食べても歩けば優勝🍜 🐼",
  "ハロウィン前に肩回し🎃 🐼",
  "気温がいい日は外の空気だけ 🐼",
  "寒くなる前に体をほぐそう 🐼",
  "秋の終わりは温かくしてOK 🐼",
  "年末前のゆる習慣づくり 🐼",
  "年末は生きてるだけで偉い🎄 🐼",
  "忙しい日は30秒で合格 🐼",
  "今年の自分に拍手しよう 🐼",
  "今日は1分だけでも勝ち🐼✨",
  "昨日より一歩で十分🐼✨",
  "開いただけでえらい🐼✨",
  "深呼吸できたら合格🐼✨",
  "歩けたら天才、歩けなくても大丈夫🐼✨",
  "体を伸ばせたら優勝🐼✨",
  "ゆるく続ける人が最強🐼✨",
  "休むのも立派な作戦🐼✨",
  "食べた分、幸せも増えた🐼✨",
  "ラーメンは明日の元気🐼✨",
  "ピザの日も人生には必要🐼✨",
  "水を一口飲んだら健康ポイント🐼✨",
  "肩を回したらもう前進🐼✨",
  "今日は自分に甘くてOK🐼✨",
  "三日坊主でも四日目に戻れば勝ち🐼✨",
  "サボっても帰ってきたら大優勝🐼✨",
  "5分歩けば伝説🐼✨",
  "布団から出ただけでえらい🐼✨",
  "完璧じゃなくて続くほうが強い🐼✨",
  "ゆっくりでも前進🐼✨",
  "小さな運動が未来を変える🐼✨",
  "今日の自分を責めない🐼✨",
  "軽めに動く日も大切🐼✨",
  "食後の3分散歩で実質勝利🐼✨",
  "気分が乗らない日こそ30秒🐼✨",
  "夜は整えるだけでOK🐼✨",
  "朝に伸びたら一日が始まる🐼✨",
  "疲れた日は回復のプロ🐼✨",
  "スマホ置いて首を回そう🐼✨",
  "階段1回でこっそり勝利🐼✨",
  "コンビニまで歩いたら英雄🐼✨",
  "ストレッチだけでも十分🐼✨",
  "ジムに行けたら拍手🐼✨",
  "家トレ1回で花丸🐼✨",
  "ランニングはゆっくりでOK🐼✨",
  "今日は心のウォーミングアップ🐼✨",
  "笑えたらそれも健康🐼✨",
  "ごほうび先行でもOK🐼✨",
  "自分のペースがいちばん🐼✨",
  "ゆるパンダは今日も味方🐼✨",
  "今日は1分だけでも勝ち。それでいいんだよ〜",
  "昨日より一歩で十分。それでいいんだよ〜",
  "開いただけでえらい。それでいいんだよ〜",
  "深呼吸できたら合格。それでいいんだよ〜",
  "歩けたら天才、歩けなくても大丈夫。それでいいんだよ〜",
  "体を伸ばせたら優勝。それでいいんだよ〜",
  "ゆるく続ける人が最強。それでいいんだよ〜",
  "休むのも立派な作戦。それでいいんだよ〜",
  "食べた分、幸せも増えた。それでいいんだよ〜",
  "ラーメンは明日の元気。それでいいんだよ〜",
  "ピザの日も人生には必要。それでいいんだよ〜",
  "水を一口飲んだら健康ポイント。それでいいんだよ〜",
  "肩を回したらもう前進。それでいいんだよ〜",
  "今日は自分に甘くてOK。それでいいんだよ〜",
  "三日坊主でも四日目に戻れば勝ち。それでいいんだよ〜",
  "サボっても帰ってきたら大優勝。それでいいんだよ〜",
  "5分歩けば伝説。それでいいんだよ〜",
  "布団から出ただけでえらい。それでいいんだよ〜",
  "完璧じゃなくて続くほうが強い。それでいいんだよ〜",
  "ゆっくりでも前進。それでいいんだよ〜",
  "小さな運動が未来を変える。それでいいんだよ〜",
  "今日の自分を責めない。それでいいんだよ〜",
  "軽めに動く日も大切。それでいいんだよ〜",
  "食後の3分散歩で実質勝利。それでいいんだよ〜",
  "気分が乗らない日こそ30秒。それでいいんだよ〜",
  "夜は整えるだけでOK。それでいいんだよ〜",
  "朝に伸びたら一日が始まる。それでいいんだよ〜",
  "疲れた日は回復のプロ。それでいいんだよ〜",
  "スマホ置いて首を回そう。それでいいんだよ〜",
  "階段1回でこっそり勝利。それでいいんだよ〜",
  "コンビニまで歩いたら英雄。それでいいんだよ〜",
  "ストレッチだけでも十分。それでいいんだよ〜",
  "ジムに行けたら拍手。それでいいんだよ〜",
  "家トレ1回で花丸。それでいいんだよ〜",
  "ランニングはゆっくりでOK。それでいいんだよ〜",
  "今日は心のウォーミングアップ。それでいいんだよ〜",
  "笑えたらそれも健康。それでいいんだよ〜",
  "ごほうび先行でもOK。それでいいんだよ〜",
  "自分のペースがいちばん。それでいいんだよ〜",
  "ゆるパンダは今日も味方。それでいいんだよ〜",
  "今日は1分だけでも勝ち。未来の自分が喜ぶよ",
  "昨日より一歩で十分。未来の自分が喜ぶよ",
  "開いただけでえらい。未来の自分が喜ぶよ",
  "深呼吸できたら合格。未来の自分が喜ぶよ",
  "歩けたら天才、歩けなくても大丈夫。未来の自分が喜ぶよ",
  "体を伸ばせたら優勝。未来の自分が喜ぶよ",
  "ゆるく続ける人が最強。未来の自分が喜ぶよ",
  "休むのも立派な作戦。未来の自分が喜ぶよ",
  "食べた分、幸せも増えた。未来の自分が喜ぶよ",
  "ラーメンは明日の元気。未来の自分が喜ぶよ",
  "ピザの日も人生には必要。未来の自分が喜ぶよ",
  "水を一口飲んだら健康ポイント。未来の自分が喜ぶよ",
  "肩を回したらもう前進。未来の自分が喜ぶよ",
  "今日は自分に甘くてOK。未来の自分が喜ぶよ",
  "三日坊主でも四日目に戻れば勝ち。未来の自分が喜ぶよ",
  "サボっても帰ってきたら大優勝。未来の自分が喜ぶよ",
  "5分歩けば伝説。未来の自分が喜ぶよ",
  "布団から出ただけでえらい。未来の自分が喜ぶよ",
  "完璧じゃなくて続くほうが強い。未来の自分が喜ぶよ",
  "ゆっくりでも前進。未来の自分が喜ぶよ",
  "小さな運動が未来を変える。未来の自分が喜ぶよ",
  "今日の自分を責めない。未来の自分が喜ぶよ",
  "軽めに動く日も大切。未来の自分が喜ぶよ",
  "食後の3分散歩で実質勝利。未来の自分が喜ぶよ",
  "気分が乗らない日こそ30秒。未来の自分が喜ぶよ",
  "夜は整えるだけでOK。未来の自分が喜ぶよ",
  "朝に伸びたら一日が始まる。未来の自分が喜ぶよ",
  "疲れた日は回復のプロ。未来の自分が喜ぶよ",
  "スマホ置いて首を回そう。未来の自分が喜ぶよ",
  "階段1回でこっそり勝利。未来の自分が喜ぶよ",
  "コンビニまで歩いたら英雄。未来の自分が喜ぶよ",
  "ストレッチだけでも十分。未来の自分が喜ぶよ",
  "ジムに行けたら拍手。未来の自分が喜ぶよ",
  "家トレ1回で花丸。未来の自分が喜ぶよ",
  "ランニングはゆっくりでOK。未来の自分が喜ぶよ",
  "今日は心のウォーミングアップ。未来の自分が喜ぶよ",
  "笑えたらそれも健康。未来の自分が喜ぶよ",
  "ごほうび先行でもOK。未来の自分が喜ぶよ",
  "自分のペースがいちばん。未来の自分が喜ぶよ",
  "ゆるパンダは今日も味方。未来の自分が喜ぶよ",
  "今日は1分だけでも勝ち。無理しないでね",
  "昨日より一歩で十分。無理しないでね",
  "開いただけでえらい。無理しないでね",
  "深呼吸できたら合格。無理しないでね",
  "歩けたら天才、歩けなくても大丈夫。無理しないでね",
  "体を伸ばせたら優勝。無理しないでね",
  "ゆるく続ける人が最強。無理しないでね",
  "休むのも立派な作戦。無理しないでね",
  "食べた分、幸せも増えた。無理しないでね",
  "ラーメンは明日の元気。無理しないでね",
  "ピザの日も人生には必要。無理しないでね",
  "水を一口飲んだら健康ポイント。無理しないでね",
  "肩を回したらもう前進。無理しないでね",
  "今日は自分に甘くてOK。無理しないでね",
  "三日坊主でも四日目に戻れば勝ち。無理しないでね",
  "サボっても帰ってきたら大優勝。無理しないでね",
  "5分歩けば伝説。無理しないでね",
  "布団から出ただけでえらい。無理しないでね",
  "完璧じゃなくて続くほうが強い。無理しないでね",
  "ゆっくりでも前進。無理しないでね",
  "小さな運動が未来を変える。無理しないでね",
  "今日の自分を責めない。無理しないでね",
  "軽めに動く日も大切。無理しないでね",
  "食後の3分散歩で実質勝利。無理しないでね",
  "気分が乗らない日こそ30秒。無理しないでね",
  "夜は整えるだけでOK。無理しないでね",
  "朝に伸びたら一日が始まる。無理しないでね",
  "疲れた日は回復のプロ。無理しないでね",
  "スマホ置いて首を回そう。無理しないでね",
  "階段1回でこっそり勝利。無理しないでね",
  "コンビニまで歩いたら英雄。無理しないでね",
  "ストレッチだけでも十分。無理しないでね",
  "ジムに行けたら拍手。無理しないでね",
  "家トレ1回で花丸。無理しないでね",
  "ランニングはゆっくりでOK。無理しないでね",
  "今日は心のウォーミングアップ。無理しないでね",
  "笑えたらそれも健康。無理しないでね",
  "ごほうび先行でもOK。無理しないでね",
  "自分のペースがいちばん。無理しないでね",
  "ゆるパンダは今日も味方。無理しないでね",
  "今日は1分だけでも勝ち。ゆるいっぽ的には満点",
  "昨日より一歩で十分。ゆるいっぽ的には満点",
  "開いただけでえらい。ゆるいっぽ的には満点",
  "深呼吸できたら合格。ゆるいっぽ的には満点",
  "歩けたら天才、歩けなくても大丈夫。ゆるいっぽ的には満点",
  "体を伸ばせたら優勝。ゆるいっぽ的には満点",
  "ゆるく続ける人が最強。ゆるいっぽ的には満点",
  "休むのも立派な作戦。ゆるいっぽ的には満点",
  "食べた分、幸せも増えた。ゆるいっぽ的には満点",
  "ラーメンは明日の元気。ゆるいっぽ的には満点",
  "ピザの日も人生には必要。ゆるいっぽ的には満点",
  "水を一口飲んだら健康ポイント。ゆるいっぽ的には満点",
  "肩を回したらもう前進。ゆるいっぽ的には満点",
  "今日は自分に甘くてOK。ゆるいっぽ的には満点",
  "三日坊主でも四日目に戻れば勝ち。ゆるいっぽ的には満点",
  "サボっても帰ってきたら大優勝。ゆるいっぽ的には満点",
  "5分歩けば伝説。ゆるいっぽ的には満点",
  "布団から出ただけでえらい。ゆるいっぽ的には満点",
  "完璧じゃなくて続くほうが強い。ゆるいっぽ的には満点",
  "ゆっくりでも前進。ゆるいっぽ的には満点",
  "小さな運動が未来を変える。ゆるいっぽ的には満点",
  "今日の自分を責めない。ゆるいっぽ的には満点",
  "軽めに動く日も大切。ゆるいっぽ的には満点",
  "食後の3分散歩で実質勝利。ゆるいっぽ的には満点",
  "気分が乗らない日こそ30秒。ゆるいっぽ的には満点",
  "夜は整えるだけでOK。ゆるいっぽ的には満点",
  "朝に伸びたら一日が始まる。ゆるいっぽ的には満点",
  "疲れた日は回復のプロ。ゆるいっぽ的には満点",
  "スマホ置いて首を回そう。ゆるいっぽ的には満点",
  "階段1回でこっそり勝利。ゆるいっぽ的には満点",
  "コンビニまで歩いたら英雄。ゆるいっぽ的には満点",
  "ストレッチだけでも十分。ゆるいっぽ的には満点",
  "ジムに行けたら拍手。ゆるいっぽ的には満点",
  "家トレ1回で花丸。ゆるいっぽ的には満点",
  "ランニングはゆっくりでOK。ゆるいっぽ的には満点",
  "今日は心のウォーミングアップ。ゆるいっぽ的には満点",
  "笑えたらそれも健康。ゆるいっぽ的には満点",
  "ごほうび先行でもOK。ゆるいっぽ的には満点",
  "自分のペースがいちばん。ゆるいっぽ的には満点",
  "ゆるパンダは今日も味方。ゆるいっぽ的には満点",
  "今日は1分だけでも勝ち。ちゃんと積み上がってる",
  "昨日より一歩で十分。ちゃんと積み上がってる",
  "開いただけでえらい。ちゃんと積み上がってる",
  "深呼吸できたら合格。ちゃんと積み上がってる",
  "歩けたら天才、歩けなくても大丈夫。ちゃんと積み上がってる",
  "体を伸ばせたら優勝。ちゃんと積み上がってる",
  "ゆるく続ける人が最強。ちゃんと積み上がってる",
  "休むのも立派な作戦。ちゃんと積み上がってる",
  "食べた分、幸せも増えた。ちゃんと積み上がってる",
  "ラーメンは明日の元気。ちゃんと積み上がってる",
  "ピザの日も人生には必要。ちゃんと積み上がってる",
  "水を一口飲んだら健康ポイント。ちゃんと積み上がってる",
  "肩を回したらもう前進。ちゃんと積み上がってる",
  "今日は自分に甘くてOK。ちゃんと積み上がってる",
  "三日坊主でも四日目に戻れば勝ち。ちゃんと積み上がってる",
  "サボっても帰ってきたら大優勝。ちゃんと積み上がってる",
  "5分歩けば伝説。ちゃんと積み上がってる",
  "布団から出ただけでえらい。ちゃんと積み上がってる",
  "完璧じゃなくて続くほうが強い。ちゃんと積み上がってる",
  "ゆっくりでも前進。ちゃんと積み上がってる",
  "小さな運動が未来を変える。ちゃんと積み上がってる",
  "今日の自分を責めない。ちゃんと積み上がってる",
  "軽めに動く日も大切。ちゃんと積み上がってる",
  "食後の3分散歩で実質勝利。ちゃんと積み上がってる",
  "気分が乗らない日こそ30秒。ちゃんと積み上がってる",
  "夜は整えるだけでOK。ちゃんと積み上がってる",
  "朝に伸びたら一日が始まる。ちゃんと積み上がってる",
  "疲れた日は回復のプロ。ちゃんと積み上がってる",
  "スマホ置いて首を回そう。ちゃんと積み上がってる",
  "階段1回でこっそり勝利。ちゃんと積み上がってる",
  "コンビニまで歩いたら英雄。ちゃんと積み上がってる",
  "ストレッチだけでも十分。ちゃんと積み上がってる",
  "ジムに行けたら拍手。ちゃんと積み上がってる",
  "家トレ1回で花丸。ちゃんと積み上がってる",
  "ランニングはゆっくりでOK。ちゃんと積み上がってる",
  "今日は心のウォーミングアップ。ちゃんと積み上がってる",
  "笑えたらそれも健康。ちゃんと積み上がってる",
  "ごほうび先行でもOK。ちゃんと積み上がってる",
  "自分のペースがいちばん。ちゃんと積み上がってる",
  "ゆるパンダは今日も味方。ちゃんと積み上がってる",
  "今日は1分だけでも勝ち。今日はそれだけで十分",
  "昨日より一歩で十分。今日はそれだけで十分",
  "開いただけでえらい。今日はそれだけで十分",
  "深呼吸できたら合格。今日はそれだけで十分",
  "歩けたら天才、歩けなくても大丈夫。今日はそれだけで十分",
  "体を伸ばせたら優勝。今日はそれだけで十分",
  "ゆるく続ける人が最強。今日はそれだけで十分",
  "休むのも立派な作戦。今日はそれだけで十分",
  "食べた分、幸せも増えた。今日はそれだけで十分",
  "ラーメンは明日の元気。今日はそれだけで十分",
  "ピザの日も人生には必要。今日はそれだけで十分",
  "水を一口飲んだら健康ポイント。今日はそれだけで十分",
  "肩を回したらもう前進。今日はそれだけで十分",
  "今日は自分に甘くてOK。今日はそれだけで十分",
  "三日坊主でも四日目に戻れば勝ち。今日はそれだけで十分",
  "サボっても帰ってきたら大優勝。今日はそれだけで十分",
  "5分歩けば伝説。今日はそれだけで十分",
  "布団から出ただけでえらい。今日はそれだけで十分",
  "完璧じゃなくて続くほうが強い。今日はそれだけで十分",
  "ゆっくりでも前進。今日はそれだけで十分",
  "小さな運動が未来を変える。今日はそれだけで十分",
  "今日の自分を責めない。今日はそれだけで十分",
  "軽めに動く日も大切。今日はそれだけで十分",
  "食後の3分散歩で実質勝利。今日はそれだけで十分",
  "気分が乗らない日こそ30秒。今日はそれだけで十分",
  "夜は整えるだけでOK。今日はそれだけで十分",
  "朝に伸びたら一日が始まる。今日はそれだけで十分",
  "疲れた日は回復のプロ。今日はそれだけで十分",
  "スマホ置いて首を回そう。今日はそれだけで十分",
  "階段1回でこっそり勝利。今日はそれだけで十分",
  "コンビニまで歩いたら英雄。今日はそれだけで十分",
  "ストレッチだけでも十分。今日はそれだけで十分",
  "ジムに行けたら拍手。今日はそれだけで十分",
  "家トレ1回で花丸。今日はそれだけで十分",
  "ランニングはゆっくりでOK。今日はそれだけで十分",
  "今日は心のウォーミングアップ。今日はそれだけで十分",
  "笑えたらそれも健康。今日はそれだけで十分",
  "ごほうび先行でもOK。今日はそれだけで十分",
  "自分のペースがいちばん。今日はそれだけで十分",
  "ゆるパンダは今日も味方。今日はそれだけで十分",
  "今日は1分だけでも勝ち。焦らずいこう",
  "昨日より一歩で十分。焦らずいこう",
  "開いただけでえらい。焦らずいこう",
  "深呼吸できたら合格。焦らずいこう",
  "歩けたら天才、歩けなくても大丈夫。焦らずいこう",
  "体を伸ばせたら優勝。焦らずいこう",
  "ゆるく続ける人が最強。焦らずいこう",
  "休むのも立派な作戦。焦らずいこう",
  "食べた分、幸せも増えた。焦らずいこう",
  "ラーメンは明日の元気。焦らずいこう",
  "ピザの日も人生には必要。焦らずいこう",
  "水を一口飲んだら健康ポイント。焦らずいこう",
  "肩を回したらもう前進。焦らずいこう",
  "今日は自分に甘くてOK。焦らずいこう",
  "三日坊主でも四日目に戻れば勝ち。焦らずいこう",
  "サボっても帰ってきたら大優勝。焦らずいこう",
  "5分歩けば伝説。焦らずいこう",
  "布団から出ただけでえらい。焦らずいこう",
  "完璧じゃなくて続くほうが強い。焦らずいこう",
  "ゆっくりでも前進。焦らずいこう",
  "小さな運動が未来を変える。焦らずいこう",
  "今日の自分を責めない。焦らずいこう",
  "軽めに動く日も大切。焦らずいこう",
  "食後の3分散歩で実質勝利。焦らずいこう",
  "気分が乗らない日こそ30秒。焦らずいこう",
  "夜は整えるだけでOK。焦らずいこう",
  "朝に伸びたら一日が始まる。焦らずいこう",
  "疲れた日は回復のプロ。焦らずいこう",
  "スマホ置いて首を回そう。焦らずいこう",
  "階段1回でこっそり勝利。焦らずいこう",
  "コンビニまで歩いたら英雄。焦らずいこう",
  "ストレッチだけでも十分。焦らずいこう",
  "ジムに行けたら拍手。焦らずいこう",
  "家トレ1回で花丸。焦らずいこう",
  "ランニングはゆっくりでOK。焦らずいこう",
  "今日は心のウォーミングアップ。焦らずいこう",
  "笑えたらそれも健康。焦らずいこう",
  "ごほうび先行でもOK。焦らずいこう",
  "自分のペースがいちばん。焦らずいこう",
  "ゆるパンダは今日も味方。焦らずいこう",
  "今日は1分だけでも勝ち。大丈夫、戻れるから",
  "昨日より一歩で十分。大丈夫、戻れるから",
  "開いただけでえらい。大丈夫、戻れるから",
  "深呼吸できたら合格。大丈夫、戻れるから",
  "歩けたら天才、歩けなくても大丈夫。大丈夫、戻れるから",
  "体を伸ばせたら優勝。大丈夫、戻れるから",
  "ゆるく続ける人が最強。大丈夫、戻れるから",
  "休むのも立派な作戦。大丈夫、戻れるから",
  "食べた分、幸せも増えた。大丈夫、戻れるから"
];


function getDayOfYear(date=new Date()){
  const start=new Date(date.getFullYear(),0,0);
  const diff=date-start;
  const oneDay=1000*60*60*24;
  return Math.floor(diff/oneDay);
}

/* 【v49新規追加】今日のひとこと（英語版・365日）。
   日本語の DAILY_365_MESSAGES は1文字も変更していない。要素数も365で一致させてあり、
   日番号(day/total)の計算は日本語版の配列長をそのまま使うので表示がズレない。
   トーン: 短く / やさしく / 追い込まない（Panjiro English Character Bible準拠）。 */
const DAILY_365_MESSAGES_EN = [
  "A gentle start to the year is still a start 🎍 🐼",
  "Cold days? Indoor stretching passes 🐼",
  "Getting back after the holidays is the win 🐼",
  "No need to beat the cold. Inside is fine 🐼",
  "New year, same easygoing you. Perfect 🐼",
  "One glass of water counts as self-care 🐼",
  "Slow January is still January 🐼",
  "Under a blanket is a valid location 🐼",
  "You opened the app. That is today's win 🐼",
  "Winter mornings are hard. Be kind to you 🐼",
  "A short walk in cold air wakes everything up 🐼",
  "Resolutions are optional here 🐼",
  "Warm socks, warm drink, done 🐼",
  "One stretch beats none, always 🐼",
  "Quiet days count too 🐼",
  "Nothing dramatic needed today 🐼",
  "Your pace is the right pace 🐼",
  "Tired is allowed in January 🐼",
  "Small and repeatable beats big and once 🐼",
  "Standing up is technically movement 🐼",
  "Deep breath. That is enough for now 🐼",
  "Even Panjiro moves once a week 🐼",
  "You are further along than you think 🐼",
  "Rest is part of the plan 🐼",
  "A minute of stretching is a whole minute 🐼",
  "Cold hands, warm heart, gentle day 🐼",
  "Nothing to prove today 🐼",
  "January is long. Go slow 🐼",
  "Showing up beats perfect 🐼",
  "One tiny thing is plenty 🐼",
  "End of January, and you are still here 🐼",
  "February is short. So is a 3-minute walk 🐼",
  "Something sweet is nutrition for the soul 🍫 🐼",
  "Cold snap? Indoor day, decided 🐼",
  "Shoulders up, shoulders down. Done 🐼",
  "You came back. That is the whole thing 🐼",
  "A slow week is still a week 🐼",
  "Chocolate counts as fuel, I have decided 🍫 🐼",
  "No pressure today. Really 🐼",
  "One breath, one stretch, one win 🐼",
  "Warm drink, quiet minute 🐼",
  "Spring is coming. No rush 🐼",
  "Tiny effort, tiny reward, still a reward 🐼",
  "Being kind to yourself is training too 🐼",
  "Half done is still done 🐼",
  "Movement does not need a name 🐼",
  "Today can be a soft day 🐼",
  "Look out the window. That counts as a break 🐼",
  "You do not owe anyone a workout 🐼",
  "The bar is on the floor. Step over it 🐼",
  "Late February light feels different 🐼",
  "Small steps, quietly repeated 🐼",
  "Sleepy days deserve gentle plans 🐼",
  "Stretch while the kettle boils 🐼",
  "Enough is a real amount 🐼",
  "You are allowed a slow month 🐼",
  "One log is one log 🐼",
  "Almost spring. Almost is fine 🐼",
  "Wrapping up February, gently 🐼",
  "March air is easier to walk in 🌸 🐼",
  "A little sunshine, a little stretch 🐼",
  "Spring makes short walks nicer 🐼",
  "New season, same gentle pace 🐼",
  "Pollen day? Indoors is a fine choice 🐼",
  "Open a window instead 🐼",
  "You showed up. Counting it 🐼",
  "Small and often, that is the trick 🐼",
  "Cherry blossoms are worth a slow walk 🌸 🐼",
  "Do less, more often 🐼",
  "One minute outside changes the day 🐼",
  "Warm afternoons are for wandering 🐼",
  "No goals needed today 🐼",
  "Your body likes gentle 🐼",
  "Stretching in sunlight is elite 🐼",
  "A short walk is a complete walk 🐼",
  "Spring cleaning counts as movement 🐼",
  "Rest days are training days 🐼",
  "Nothing heroic required 🐼",
  "Notice one nice thing today 🐼",
  "Slow is still moving 🐼",
  "Take the long way once 🐼",
  "You are doing fine 🐼",
  "A stretch before bed helps 🐼",
  "End of the fiscal year? Breathe 🐼",
  "One glass of water, whenever 🐼",
  "Tired is information, not failure 🐼",
  "Blossom watching is cardio for the heart 🌸 🐼",
  "Small wins stack quietly 🐼",
  "Almost April. Still gentle 🐼",
  "You made it through March 🐼",
  "New starts do not need to be big 🌱 🐼",
  "Fresh season, same easy pace 🐼",
  "Walk somewhere slightly new today 🐼",
  "One step outside is a whole mission 🐼",
  "April light is good for stretching 🐼",
  "Take it slow this week 🐼",
  "Change is tiring. Rest counts 🐼",
  "A gentle habit beats a strict one 🐼",
  "Green everywhere. Go look at some 🌿 🐼",
  "You do not need a plan 🐼",
  "Little by little, quietly 🐼",
  "A short stroll fixes a lot 🐼",
  "Being here is enough 🐼",
  "Stretch your shoulders. There 🐼",
  "New shoes not required 🐼",
  "Sit tall for ten seconds 🐼",
  "Warm days invite slow walks 🐼",
  "No comparison needed 🐼",
  "One breath at a time 🐼",
  "Naps are underrated 🐼",
  "Movement without a target is still movement 🐼",
  "You came back. Nice 🐼",
  "Golden week is close. Go easy 🐼",
  "Do the smallest version 🐼",
  "A little is plenty 🐼",
  "Fresh air, five minutes 🐼",
  "Kindness first, effort second 🐼",
  "Today can be quiet 🐼",
  "One log, one small win 🐼",
  "End of April, still going 🐼",
  "Fresh green season. Walk slowly 🌿 🐼",
  "Holidays are for resting too 🐼",
  "A slow week is allowed 🐼",
  "Sunshine and a short stretch 🐼",
  "Do nothing beautifully today 🐼",
  "Back to routine? Ease in 🐼",
  "May breeze is free medicine 🐼",
  "One stretch, then tea 🐼",
  "You are allowed to go slow 🐼",
  "Small movement, big kindness 🐼",
  "Look up at the sky once 🐼",
  "Stairs, once, if you fancy 🐼",
  "Tired after the holidays is normal 🐼",
  "Gentle beats intense 🐼",
  "A walk without a destination 🐼",
  "Rest is not laziness 🐼",
  "You showed up again. Lovely 🐼",
  "Short and sweet works 🐼",
  "Roll your ankles. Done 🐼",
  "A minute counts 🐼",
  "Warm evenings are for strolling 🐼",
  "No streak pressure here 🐼",
  "Do the easy version 🐼",
  "Water, then a breath 🐼",
  "Being consistent-ish is fine 🐼",
  "Nothing to catch up on 🐼",
  "A little sun on your face 🐼",
  "Stretch before sleep 🐼",
  "You are doing better than you think 🐼",
  "Almost June. Still easy 🐼",
  "May done, gently 🐼",
  "Rainy days are indoor days 🌧 🐼",
  "Stretching by the window works 🐼",
  "Humidity is tiring. Go slow 🐼",
  "One breath, one shoulder roll 🐼",
  "Rain sounds are good company 🐼",
  "Indoor walking counts 🐼",
  "Low energy days are real 🐼",
  "Do half. Half is fine 🐼",
  "Warm drink on a grey day ☕ 🐼",
  "Your effort still counts today 🐼",
  "A quick stretch beats none 🐼",
  "Rest properly, then move a bit 🐼",
  "No need to fight the weather 🐼",
  "Small habit, low pressure 🐼",
  "You are here. That counts 🐼",
  "Tidy one corner, call it movement 🐼",
  "Slow days are still days 🐼",
  "Toe lifts while the kettle boils 🐼",
  "Rain is a fine excuse to rest 🐼",
  "One glass of water 🐼",
  "Gentle is the whole point 🐼",
  "Do the tiny version today 🐼",
  "Breathe out slowly 🐼",
  "Nothing needs to be impressive 🐼",
  "Halfway through the year, still going 🐼",
  "Stretch your neck, gently 🐼",
  "Being kind to you is the plan 🐼",
  "Short walk between showers 🐼",
  "You came back again. Nice 🐼",
  "June, done gently 🐼",
  "Hot day? Resting is winning 🐼",
  "Water first, movement second 💧 🐼",
  "Early morning is the cool hour 🐼",
  "Indoor stretching, air con on 🐼",
  "Summer tired is a real thing 🐼",
  "Short and shady walks only 🐼",
  "Ice cream is allowed 🍨 🐼",
  "One minute of movement, plenty 🐼",
  "Do not fight the heat 🐼",
  "Hydrate. That is today's mission 💧 🐼",
  "Slow summer pace suits us 🐼",
  "Evening air is kinder 🐼",
  "You showed up in this heat? Amazing 🐼",
  "Rest in the afternoon 🐼",
  "Stretch where it is cool 🐼",
  "A little is more than enough 🐼",
  "Cold drink, deep breath 🐼",
  "Naps are summer training 🐼",
  "Nothing strenuous today 🐼",
  "Your pace, your day 🐼",
  "Festival food counts as joy 🎆 🐼",
  "Move gently, or not at all 🐼",
  "One stretch in the cool room 🐼",
  "Sleep is the best recovery 🐼",
  "Summer nights are for strolling 🐼",
  "You are allowed to slow down 🐼",
  "Sweating counts, even a bit 🐼",
  "Watermelon is basically hydration 🍉 🐼",
  "Gentle days, gentle wins 🐼",
  "End of July, still here 🐼",
  "Take it easy tomorrow too 🐼",
  "Peak summer. Rest is the move 🐼",
  "Cool room, slow stretch 🐼",
  "Hydration is the whole mission 💧 🐼",
  "Doing less is smart right now 🐼",
  "Evening walk, if it is cooler 🐼",
  "Naps are allowed. Encouraged 🐼",
  "Ramen even in summer? Respect 🍜 🐼",
  "One minute is a real minute 🐼",
  "You came by. That is plenty 🐼",
  "Slow is the correct speed 🐼",
  "Air con and ankle circles 🐼",
  "Do not push in this heat 🐼",
  "Cold drink and a deep breath 🐼",
  "Holiday brain is fine 🐼",
  "Rest days are the strategy 🐼",
  "A gentle stretch before bed 🐼",
  "Summer will pass. So will this 🐼",
  "Small movement, big kindness 🐼",
  "Nothing to prove in August 🐼",
  "Sit tall for ten seconds 🐼",
  "Fireworks are worth staying up for 🎆 🐼",
  "A little walk at dusk 🐼",
  "Tired? Then rest. Simple 🐼",
  "You are doing fine 🐼",
  "Late summer light is lovely 🐼",
  "One log, quietly 🐼",
  "Cool shower counts as self-care 🐼",
  "Autumn is coming. No rush 🐼",
  "Gentle beats heroic 🐼",
  "Still showing up. Nice 🐼",
  "August, survived 🐼",
  "Cooler air makes walks nicer 🍂 🐼",
  "Autumn appetite is valid 🐼",
  "Ease back into things 🐼",
  "One short walk in the cool air 🐼",
  "Good sleeping weather 🐼",
  "A little stretch, a little tea 🐼",
  "Nothing dramatic needed 🐼",
  "Slow autumn suits us 🐼",
  "Food tastes better now. Enjoy it 🍜 🐼",
  "Short walk, big difference 🐼",
  "You came back. Counting it 🐼",
  "Gentle habits last longer 🐼",
  "Roll your shoulders once 🐼",
  "Cool evenings are for strolling 🐼",
  "Rest is still progress 🐼",
  "One glass of water 🐼",
  "Autumn sky is worth a look 🐼",
  "Do the easy version 🐼",
  "Small and steady 🐼",
  "No pressure, ever 🐼",
  "Stretch before bed tonight 🐼",
  "A minute outside helps 🐼",
  "Being here counts 🐼",
  "Take the stairs once, maybe 🐼",
  "Your pace is fine 🐼",
  "Sweater weather walking 🐼",
  "Kindness first 🐼",
  "One tiny thing today 🐼",
  "Still going, gently 🐼",
  "September, done softly 🐼",
  "Perfect walking weather 🍁 🐼",
  "Crisp air, short stroll 🐼",
  "Autumn light is generous 🐼",
  "One stretch in the morning 🐼",
  "Cool days are kind to us 🐼",
  "A little movement, a lot of calm 🐼",
  "You showed up. Nice 🐼",
  "Do the small version 🐼",
  "Leaves are changing. So are you 🐼",
  "Slow walks are the best walks 🐼",
  "Warm drink season ☕ 🐼",
  "Rest is allowed, always 🐼",
  "One breath, one step 🐼",
  "Sit tall for a moment 🐼",
  "Nothing needs to be big 🐼",
  "Evening air is lovely now 🐼",
  "Small habits, quiet wins 🐼",
  "You are doing enough 🐼",
  "Roasted sweet potato counts as fuel 🍠 🐼",
  "Stretch your ankles 🐼",
  "Gentle days are good days 🐼",
  "No comparison needed 🐼",
  "A short walk clears the head 🐼",
  "Rest, then a tiny bit 🐼",
  "Autumn is for slow things 🐼",
  "One log, one win 🐼",
  "Cosy is a valid goal 🐼",
  "Halloween treats are allowed 🎃 🐼",
  "You came back again 🐼",
  "Still gentle, still going 🐼",
  "October, wrapped up softly 🐼",
  "Cooler now. Warm up slowly 🐼",
  "Short days, small goals 🐼",
  "A blanket and a stretch 🐼",
  "Rest is the smart choice 🐼",
  "One minute of movement 🐼",
  "Warm drink, quiet moment ☕ 🐼",
  "You are here. That counts 🐼",
  "Gentle beats intense, always 🐼",
  "Cold hands? Move them a bit 🐼",
  "Autumn leaves are worth a detour 🍁 🐼",
  "Do the easy thing today 🐼",
  "Early nights are allowed 🐼",
  "Stretch before you sleep 🐼",
  "Nothing heroic required 🐼",
  "Small steps in the cold 🐼",
  "Your pace is the right one 🐼",
  "A slow walk still counts 🐼",
  "Warm socks are self-care 🐼",
  "One breath, slowly 🐼",
  "Being kind to you first 🐼",
  "Rest days build the habit 🐼",
  "Look at the sky once 🐼",
  "You came back. Lovely 🐼",
  "Hot soup counts as care 🍲 🐼",
  "Tiny effort, still effort 🐼",
  "Do less, more often 🐼",
  "Almost December. Go slow 🐼",
  "Quiet days are good days 🐼",
  "One log is enough 🐼",
  "November, done gently 🐼",
  "Busy season. Rest counts double 🐼",
  "30 seconds is a pass today 🐼",
  "Cold days are indoor days 🐼",
  "Warm drink, small stretch ☕ 🐼",
  "Do not add pressure this month 🐼",
  "One breath in the middle of it all 🐼",
  "You showed up. Amazing 🐼",
  "Year-end tired is real 🐼",
  "A short walk between errands 🐼",
  "Rest properly. Then a little 🐼",
  "Party food is allowed 🐼",
  "Gentle is still the plan 🐼",
  "Stretch your shoulders once 🐼",
  "Nothing needs finishing today 🐼",
  "Warm bath counts as recovery 🐼",
  "Small and quiet wins 🐼",
  "You made it this far 🐼",
  "One tiny thing, that is all 🐼",
  "Cold air, short walk 🐼",
  "Being here is enough 🐼",
  "Sleep is the best gift 🐼",
  "Take the easy route 🐼",
  "Winter light is soft. So can you be 🐼",
  "One glass of water 🐼",
  "Enjoy the food. Truly 🍜 🐼",
  "Rest between the busy bits 🐼",
  "Almost through the year 🐼",
  "Look back kindly 🐼",
  "You kept coming back. That is the win 🐼",
  "Last stretch of the year, gently 🐼",
  "Thank you for this year 🐼"
];

function daily365Message(date=new Date()){
  /* 【v49】日番号(day/total)は日本語版の配列長で計算する（表示がズレないように）。
     文面だけ、英語のときは同じ番号の英語版を返す。 */
  const idx=(getDayOfYear(date)-1)%DAILY_365_MESSAGES.length;
  const en=(ytGetLang()!=='ja')&&Array.isArray(DAILY_365_MESSAGES_EN)&&DAILY_365_MESSAGES_EN.length===DAILY_365_MESSAGES.length;
  return {text:(en?DAILY_365_MESSAGES_EN[idx]:DAILY_365_MESSAGES[idx]), day:idx+1, total:DAILY_365_MESSAGES.length};
}

const DAILY_365_MISSIONS = [
  {id:'ym001',icon:'🚶',title:'新年ゆる始動',text:'外の空気を吸いながら3分だけ歩く',points:5,cat:'walk',title_en:"A gentle start",text_en:"How about 3 minutes of fresh air?"},
  {id:'ym002',icon:'🧘',title:'肩まわし',text:'肩を前後に10回ずつ回す',points:5,cat:'stretch',title_en:"Shoulder rolls",text_en:"Roll your shoulders 10 times each way"},
  {id:'ym003',icon:'💧',title:'水分チャージ',text:'水をコップ1杯飲む',points:5,cat:'health',title_en:"Water break",text_en:"A glass of water, whenever"},
  {id:'ym004',icon:'🌿',title:'深呼吸',text:'ゆっくり深呼吸を3回する',points:5,cat:'mental',title_en:"Three breaths",text_en:"Three slow breaths, that's it"},
  {id:'ym005',icon:'🍜',title:'食後リセット',text:'食後に1分だけ立つ',points:5,cat:'food',title_en:"After eating",text_en:"Stand up for a minute after your meal"},
  {id:'ym006',icon:'🪜',title:'階段チャレンジ',text:'1回だけ階段を使う',points:5,cat:'walk',title_en:"Stairs, once",text_en:"Maybe take the stairs once today?"},
  {id:'ym007',icon:'😴',title:'早寝準備',text:'寝る前にスマホを1分置く',points:5,cat:'rest',title_en:"Winding down",text_en:"Put the phone down for one minute before bed"},
  {id:'ym008',icon:'🐼',title:'自分ほめ',text:'今日の自分を1つ褒める',points:5,cat:'mental',title_en:"One kind thought",text_en:"Say one nice thing about yourself today"},
  {id:'ym009',icon:'🦶',title:'足首ぐるぐる',text:'足首を左右10回ずつ回す',points:5,cat:'stretch',title_en:"Ankle circles",text_en:"Circle each ankle 10 times"},
  {id:'ym010',icon:'🚪',title:'玄関ミッション',text:'玄関の外に一歩だけ出る',points:5,cat:'walk',title_en:"One step out",text_en:"Step outside your door, just one step"},
  {id:'ym011',icon:'🍵',title:'一息タイム',text:'温かい飲み物で一息つく',points:5,cat:'rest',title_en:"Warm drink",text_en:"Take a breather with something warm"},
  {id:'ym012',icon:'📸',title:'思い出メモ＋',text:'今日の気分を一言メモする',points:5,cat:'memory',title_en:"A little note",text_en:"Jot down how today felt"},
  {id:'ym013',icon:'🧍',title:'姿勢リセット',text:'背筋を伸ばして10秒キープ',points:5,cat:'health',title_en:"Posture reset",text_en:"Sit tall and hold it for 10 seconds"},
  {id:'ym014',icon:'🍚',title:'よく噛む',text:'最初の一口だけゆっくり味わう',points:5,cat:'food',title_en:"First bite",text_en:"Take the first bite slowly"},
  {id:'ym015',icon:'🌙',title:'夜のゆる伸び',text:'寝る前に首を左右に倒す',points:5,cat:'stretch',title_en:"Bedtime stretch",text_en:"Tip your head side to side before bed"},
  {id:'ym016',icon:'👏',title:'誰か応援',text:'心の中で誰かにおつかれと言う',points:5,cat:'social',title_en:"Quiet cheer",text_en:"Wish someone well, quietly"},
  {id:'ym017',icon:'🧦',title:'つま先上げ',text:'つま先を10回上げ下げする',points:5,cat:'health',title_en:"Toe lifts",text_en:"Lift your toes 10 times"},
  {id:'ym018',icon:'🛌',title:'寒い日は室内でOK',text:'今日は無理しないと決める',points:5,cat:'rest',title_en:"Cold day pass",text_en:"Decide today is a take-it-easy day"},
  {id:'ym019',icon:'🏠',title:'部屋ちょい歩き',text:'部屋の中を30秒だけ歩く',points:5,cat:'walk',title_en:"Indoor wander",text_en:"Walk around the room for 30 seconds"},
  {id:'ym020',icon:'✨',title:'記録だけ',text:'運動ゼロでも気分だけ残す',points:5,cat:'memory',title_en:"Just log it",text_en:"Zero movement is fine. Log the mood"},
  {id:'ym021',icon:'🚶',title:'3分さんぽ',text:'外の空気を吸いながら3分だけ歩く',points:5,cat:'walk',title_en:"3-minute walk",text_en:"How about a 3-minute walk?"},
  {id:'ym022',icon:'🧘',title:'肩まわし',text:'肩を前後に10回ずつ回す',points:5,cat:'stretch',title_en:"Shoulder rolls",text_en:"Roll your shoulders 10 times each way"},
  {id:'ym023',icon:'💧',title:'水分チャージ＋',text:'水をコップ1杯飲む',points:5,cat:'health',title_en:"Water, again",text_en:"One glass of water"},
  {id:'ym024',icon:'🌿',title:'深呼吸',text:'ゆっくり深呼吸を3回する',points:5,cat:'mental',title_en:"Three breaths",text_en:"Three slow breaths, that's it"},
  {id:'ym025',icon:'🍜',title:'食後リセット',text:'食後に1分だけ立つ',points:5,cat:'food',title_en:"After eating",text_en:"Stand up for a minute after your meal"},
  {id:'ym026',icon:'🪜',title:'階段チャレンジ',text:'1回だけ階段を使う',points:5,cat:'walk',title_en:"Stairs, once",text_en:"Maybe take the stairs once today?"},
  {id:'ym027',icon:'😴',title:'早寝準備',text:'寝る前にスマホを1分置く',points:5,cat:'rest',title_en:"Winding down",text_en:"Put the phone down for one minute before bed"},
  {id:'ym028',icon:'🐼',title:'自分ほめ',text:'今日の自分を1つ褒める',points:5,cat:'mental',title_en:"One kind thought",text_en:"Say one nice thing about yourself today"},
  {id:'ym029',icon:'🦶',title:'足首ぐるぐる',text:'足首を左右10回ずつ回す',points:5,cat:'stretch',title_en:"Ankle circles",text_en:"Circle each ankle 10 times"},
  {id:'ym030',icon:'🚪',title:'玄関ミッション',text:'玄関の外に一歩だけ出る',points:5,cat:'walk',title_en:"One step out",text_en:"Step outside your door, just one step"},
  {id:'ym031',icon:'🍵',title:'一息タイム',text:'温かい飲み物で一息つく',points:5,cat:'rest',title_en:"Warm drink",text_en:"Take a breather with something warm"},
  {id:'ym032',icon:'📸',title:'思い出メモ',text:'今日の気分を一言メモする',points:5,cat:'memory',title_en:"Mood note",text_en:"One line about today"},
  {id:'ym033',icon:'🧍',title:'姿勢リセット',text:'背筋を伸ばして10秒キープ',points:5,cat:'health',title_en:"Posture reset",text_en:"Sit tall and hold it for 10 seconds"},
  {id:'ym034',icon:'🍚',title:'よく噛む＋',text:'最初の一口だけゆっくり味わう',points:5,cat:'food',title_en:"Slow first bite",text_en:"Really taste the first mouthful"},
  {id:'ym035',icon:'🌙',title:'チョコ分ほぐし',text:'寝る前に首を左右に倒す',points:5,cat:'stretch',title_en:"Post-chocolate stretch",text_en:"Tip your head side to side before bed"},
  {id:'ym036',icon:'👏',title:'誰か応援',text:'心の中で誰かにおつかれと言う',points:5,cat:'social',title_en:"Quiet cheer",text_en:"Wish someone well, quietly"},
  {id:'ym037',icon:'🧦',title:'つま先上げ',text:'つま先を10回上げ下げする',points:5,cat:'health',title_en:"Toe lifts",text_en:"Lift your toes 10 times"},
  {id:'ym038',icon:'🛌',title:'回復宣言',text:'今日は無理しないと決める',points:5,cat:'rest',title_en:"Recovery day",text_en:"Officially a no-pushing day"},
  {id:'ym039',icon:'🏠',title:'部屋ちょい歩き',text:'部屋の中を30秒だけ歩く',points:5,cat:'walk',title_en:"Indoor wander",text_en:"Walk around the room for 30 seconds"},
  {id:'ym040',icon:'✨',title:'記録だけ',text:'運動ゼロでも気分だけ残す',points:5,cat:'memory',title_en:"Just log it",text_en:"Zero movement is fine. Log the mood"},
  {id:'ym041',icon:'🚶',title:'3分さんぽ',text:'外の空気を吸いながら3分だけ歩く',points:5,cat:'walk',title_en:"3-minute walk",text_en:"How about a 3-minute walk?"},
  {id:'ym042',icon:'🧘',title:'肩まわし',text:'肩を前後に10回ずつ回す',points:5,cat:'stretch',title_en:"Shoulder rolls",text_en:"Roll your shoulders 10 times each way"},
  {id:'ym043',icon:'💧',title:'水分チャージ',text:'水をコップ1杯飲む',points:5,cat:'health',title_en:"Water break",text_en:"A glass of water, whenever"},
  {id:'ym044',icon:'🌿',title:'深呼吸',text:'ゆっくり深呼吸を3回する',points:5,cat:'mental',title_en:"Three breaths",text_en:"Three slow breaths, that's it"},
  {id:'ym045',icon:'🍜',title:'食後リセット＋',text:'食後に1分だけ立つ',points:5,cat:'food',title_en:"Stand a minute",text_en:"One minute on your feet after eating"},
  {id:'ym046',icon:'🪜',title:'階段チャレンジ',text:'1回だけ階段を使う',points:5,cat:'walk',title_en:"Stairs, once",text_en:"Maybe take the stairs once today?"},
  {id:'ym047',icon:'😴',title:'早寝準備',text:'寝る前にスマホを1分置く',points:5,cat:'rest',title_en:"Winding down",text_en:"Put the phone down for one minute before bed"},
  {id:'ym048',icon:'🐼',title:'自分ほめ',text:'今日の自分を1つ褒める',points:5,cat:'mental',title_en:"One kind thought",text_en:"Say one nice thing about yourself today"},
  {id:'ym049',icon:'🦶',title:'足首ぐるぐる',text:'足首を左右10回ずつ回す',points:5,cat:'stretch',title_en:"Ankle circles",text_en:"Circle each ankle 10 times"},
  {id:'ym050',icon:'🚪',title:'玄関ミッション',text:'玄関の外に一歩だけ出る',points:5,cat:'walk',title_en:"One step out",text_en:"Step outside your door, just one step"},
  {id:'ym051',icon:'🍵',title:'一息タイム',text:'温かい飲み物で一息つく',points:5,cat:'rest',title_en:"Warm drink",text_en:"Take a breather with something warm"},
  {id:'ym052',icon:'📸',title:'冬の肩こりを逃がそう',text:'今日の気分を一言メモする',points:5,cat:'memory',title_en:"Winter shoulders",text_en:"Note how your shoulders feel today"},
  {id:'ym053',icon:'🧍',title:'姿勢リセット',text:'背筋を伸ばして10秒キープ',points:5,cat:'health',title_en:"Posture reset",text_en:"Sit tall and hold it for 10 seconds"},
  {id:'ym054',icon:'🍚',title:'よく噛む',text:'最初の一口だけゆっくり味わう',points:5,cat:'food',title_en:"First bite",text_en:"Take the first bite slowly"},
  {id:'ym055',icon:'🌙',title:'夜のゆる伸び',text:'寝る前に首を左右に倒す',points:5,cat:'stretch',title_en:"Bedtime stretch",text_en:"Tip your head side to side before bed"},
  {id:'ym056',icon:'👏',title:'誰か応援＋',text:'心の中で誰かにおつかれと言う',points:5,cat:'social',title_en:"Send a cheer",text_en:"Think a kind thought toward someone"},
  {id:'ym057',icon:'🧦',title:'つま先上げ',text:'つま先を10回上げ下げする',points:5,cat:'health',title_en:"Toe lifts",text_en:"Lift your toes 10 times"},
  {id:'ym058',icon:'🛌',title:'回復宣言',text:'今日は無理しないと決める',points:5,cat:'rest',title_en:"Recovery day",text_en:"Officially a no-pushing day"},
  {id:'ym059',icon:'🏠',title:'部屋ちょい歩き',text:'部屋の中を30秒だけ歩く',points:5,cat:'walk',title_en:"Indoor wander",text_en:"Walk around the room for 30 seconds"},
  {id:'ym060',icon:'✨',title:'記録だけ',text:'運動ゼロでも気分だけ残す',points:5,cat:'memory',title_en:"Just log it",text_en:"Zero movement is fine. Log the mood"},
  {id:'ym061',icon:'🚶',title:'3分さんぽ',text:'外の空気を吸いながら3分だけ歩く',points:5,cat:'walk',title_en:"3-minute walk",text_en:"How about a 3-minute walk?"},
  {id:'ym062',icon:'🧘',title:'肩まわし',text:'肩を前後に10回ずつ回す',points:5,cat:'stretch',title_en:"Shoulder rolls",text_en:"Roll your shoulders 10 times each way"},
  {id:'ym063',icon:'💧',title:'水分チャージ',text:'水をコップ1杯飲む',points:5,cat:'health',title_en:"Water break",text_en:"A glass of water, whenever"},
  {id:'ym064',icon:'🌿',title:'深呼吸',text:'ゆっくり深呼吸を3回する',points:5,cat:'mental',title_en:"Three breaths",text_en:"Three slow breaths, that's it"},
  {id:'ym065',icon:'🍜',title:'食後リセット',text:'食後に1分だけ立つ',points:5,cat:'food',title_en:"After eating",text_en:"Stand up for a minute after your meal"},
  {id:'ym066',icon:'🪜',title:'階段チャレンジ',text:'1回だけ階段を使う',points:5,cat:'walk',title_en:"Stairs, once",text_en:"Maybe take the stairs once today?"},
  {id:'ym067',icon:'😴',title:'早寝準備＋',text:'寝る前にスマホを1分置く',points:5,cat:'rest',title_en:"Early night",text_en:"Phone down one minute before sleep"},
  {id:'ym068',icon:'🐼',title:'自分ほめ',text:'今日の自分を1つ褒める',points:5,cat:'mental',title_en:"One kind thought",text_en:"Say one nice thing about yourself today"},
  {id:'ym069',icon:'🦶',title:'春待ち深呼吸',text:'足首を左右10回ずつ回す',points:5,cat:'stretch',title_en:"Waiting for spring",text_en:"Circle each ankle 10 times"},
  {id:'ym070',icon:'🚪',title:'玄関ミッション',text:'玄関の外に一歩だけ出る',points:5,cat:'walk',title_en:"One step out",text_en:"Step outside your door, just one step"},
  {id:'ym071',icon:'🍵',title:'一息タイム',text:'温かい飲み物で一息つく',points:5,cat:'rest',title_en:"Warm drink",text_en:"Take a breather with something warm"},
  {id:'ym072',icon:'📸',title:'思い出メモ',text:'今日の気分を一言メモする',points:5,cat:'memory',title_en:"Mood note",text_en:"One line about today"},
  {id:'ym073',icon:'🧍',title:'姿勢リセット',text:'背筋を伸ばして10秒キープ',points:5,cat:'health',title_en:"Posture reset",text_en:"Sit tall and hold it for 10 seconds"},
  {id:'ym074',icon:'🍚',title:'よく噛む',text:'最初の一口だけゆっくり味わう',points:5,cat:'food',title_en:"First bite",text_en:"Take the first bite slowly"},
  {id:'ym075',icon:'🌙',title:'夜のゆる伸び',text:'寝る前に首を左右に倒す',points:5,cat:'stretch',title_en:"Bedtime stretch",text_en:"Tip your head side to side before bed"},
  {id:'ym076',icon:'👏',title:'誰か応援',text:'心の中で誰かにおつかれと言う',points:5,cat:'social',title_en:"Quiet cheer",text_en:"Wish someone well, quietly"},
  {id:'ym077',icon:'🧦',title:'つま先上げ',text:'つま先を10回上げ下げする',points:5,cat:'health',title_en:"Toe lifts",text_en:"Lift your toes 10 times"},
  {id:'ym078',icon:'🛌',title:'回復宣言＋',text:'今日は無理しないと決める',points:5,cat:'rest',title_en:"Rest, decided",text_en:"Today is for resting. That's the mission"},
  {id:'ym079',icon:'🏠',title:'部屋ちょい歩き',text:'部屋の中を30秒だけ歩く',points:5,cat:'walk',title_en:"Indoor wander",text_en:"Walk around the room for 30 seconds"},
  {id:'ym080',icon:'✨',title:'記録だけ',text:'運動ゼロでも気分だけ残す',points:5,cat:'memory',title_en:"Just log it",text_en:"Zero movement is fine. Log the mood"},
  {id:'ym081',icon:'🚶',title:'3分さんぽ',text:'外の空気を吸いながら3分だけ歩く',points:5,cat:'walk',title_en:"3-minute walk",text_en:"How about a 3-minute walk?"},
  {id:'ym082',icon:'🧘',title:'肩まわし',text:'肩を前後に10回ずつ回す',points:5,cat:'stretch',title_en:"Shoulder rolls",text_en:"Roll your shoulders 10 times each way"},
  {id:'ym083',icon:'💧',title:'水分チャージ',text:'水をコップ1杯飲む',points:5,cat:'health',title_en:"Water break",text_en:"A glass of water, whenever"},
  {id:'ym084',icon:'🌿',title:'深呼吸',text:'ゆっくり深呼吸を3回する',points:5,cat:'mental',title_en:"Three breaths",text_en:"Three slow breaths, that's it"},
  {id:'ym085',icon:'🍜',title:'食後リセット',text:'食後に1分だけ立つ',points:5,cat:'food',title_en:"After eating",text_en:"Stand up for a minute after your meal"},
  {id:'ym086',icon:'🪜',title:'花粉の日は室内ミッション',text:'1回だけ階段を使う',points:5,cat:'walk',title_en:"Indoor day",text_en:"Take the stairs once, indoors is fine"},
  {id:'ym087',icon:'😴',title:'早寝準備',text:'寝る前にスマホを1分置く',points:5,cat:'rest',title_en:"Winding down",text_en:"Put the phone down for one minute before bed"},
  {id:'ym088',icon:'🐼',title:'自分ほめ',text:'今日の自分を1つ褒める',points:5,cat:'mental',title_en:"One kind thought",text_en:"Say one nice thing about yourself today"},
  {id:'ym089',icon:'🦶',title:'足首ぐるぐる＋',text:'足首を左右10回ずつ回す',points:5,cat:'stretch',title_en:"Ankles again",text_en:"10 circles each ankle"},
  {id:'ym090',icon:'🚪',title:'玄関ミッション',text:'玄関の外に一歩だけ出る',points:5,cat:'walk',title_en:"One step out",text_en:"Step outside your door, just one step"},
  {id:'ym091',icon:'🍵',title:'一息タイム',text:'温かい飲み物で一息つく',points:5,cat:'rest',title_en:"Warm drink",text_en:"Take a breather with something warm"},
  {id:'ym092',icon:'📸',title:'思い出メモ',text:'今日の気分を一言メモする',points:5,cat:'memory',title_en:"Mood note",text_en:"One line about today"},
  {id:'ym093',icon:'🧍',title:'姿勢リセット',text:'背筋を伸ばして10秒キープ',points:5,cat:'health',title_en:"Posture reset",text_en:"Sit tall and hold it for 10 seconds"},
  {id:'ym094',icon:'🍚',title:'よく噛む',text:'最初の一口だけゆっくり味わう',points:5,cat:'food',title_en:"First bite",text_en:"Take the first bite slowly"},
  {id:'ym095',icon:'🌙',title:'夜のゆる伸び',text:'寝る前に首を左右に倒す',points:5,cat:'stretch',title_en:"Bedtime stretch",text_en:"Tip your head side to side before bed"},
  {id:'ym096',icon:'👏',title:'誰か応援',text:'心の中で誰かにおつかれと言う',points:5,cat:'social',title_en:"Quiet cheer",text_en:"Wish someone well, quietly"},
  {id:'ym097',icon:'🧦',title:'つま先上げ',text:'つま先を10回上げ下げする',points:5,cat:'health',title_en:"Toe lifts",text_en:"Lift your toes 10 times"},
  {id:'ym098',icon:'🛌',title:'回復宣言',text:'今日は無理しないと決める',points:5,cat:'rest',title_en:"Recovery day",text_en:"Officially a no-pushing day"},
  {id:'ym099',icon:'🏠',title:'部屋ちょい歩き',text:'部屋の中を30秒だけ歩く',points:5,cat:'walk',title_en:"Indoor wander",text_en:"Walk around the room for 30 seconds"},
  {id:'ym100',icon:'✨',title:'記録だけ＋',text:'運動ゼロでも気分だけ残す',points:5,cat:'memory',title_en:"Log only",text_en:"No movement needed. Just the mood"},
  {id:'ym101',icon:'🚶',title:'3分さんぽ',text:'外の空気を吸いながら3分だけ歩く',points:5,cat:'walk',title_en:"3-minute walk",text_en:"How about a 3-minute walk?"},
  {id:'ym102',icon:'🧘',title:'肩まわし',text:'肩を前後に10回ずつ回す',points:5,cat:'stretch',title_en:"Shoulder rolls",text_en:"Roll your shoulders 10 times each way"},
  {id:'ym103',icon:'💧',title:'新年度リセット',text:'水をコップ1杯飲む',points:5,cat:'health',title_en:"Fresh start",text_en:"Have a glass of water"},
  {id:'ym104',icon:'🌿',title:'深呼吸',text:'ゆっくり深呼吸を3回する',points:5,cat:'mental',title_en:"Three breaths",text_en:"Three slow breaths, that's it"},
  {id:'ym105',icon:'🍜',title:'食後リセット',text:'食後に1分だけ立つ',points:5,cat:'food',title_en:"After eating",text_en:"Stand up for a minute after your meal"},
  {id:'ym106',icon:'🪜',title:'階段チャレンジ',text:'1回だけ階段を使う',points:5,cat:'walk',title_en:"Stairs, once",text_en:"Maybe take the stairs once today?"},
  {id:'ym107',icon:'😴',title:'早寝準備',text:'寝る前にスマホを1分置く',points:5,cat:'rest',title_en:"Winding down",text_en:"Put the phone down for one minute before bed"},
  {id:'ym108',icon:'🐼',title:'自分ほめ',text:'今日の自分を1つ褒める',points:5,cat:'mental',title_en:"One kind thought",text_en:"Say one nice thing about yourself today"},
  {id:'ym109',icon:'🦶',title:'足首ぐるぐる',text:'足首を左右10回ずつ回す',points:5,cat:'stretch',title_en:"Ankle circles",text_en:"Circle each ankle 10 times"},
  {id:'ym110',icon:'🚪',title:'玄関ミッション',text:'玄関の外に一歩だけ出る',points:5,cat:'walk',title_en:"One step out",text_en:"Step outside your door, just one step"},
  {id:'ym111',icon:'🍵',title:'一息タイム＋',text:'温かい飲み物で一息つく',points:5,cat:'rest',title_en:"Tea break",text_en:"Something warm, and a pause"},
  {id:'ym112',icon:'📸',title:'思い出メモ',text:'今日の気分を一言メモする',points:5,cat:'memory',title_en:"Mood note",text_en:"One line about today"},
  {id:'ym113',icon:'🧍',title:'姿勢リセット',text:'背筋を伸ばして10秒キープ',points:5,cat:'health',title_en:"Posture reset",text_en:"Sit tall and hold it for 10 seconds"},
  {id:'ym114',icon:'🍚',title:'よく噛む',text:'最初の一口だけゆっくり味わう',points:5,cat:'food',title_en:"First bite",text_en:"Take the first bite slowly"},
  {id:'ym115',icon:'🌙',title:'夜のゆる伸び',text:'寝る前に首を左右に倒す',points:5,cat:'stretch',title_en:"Bedtime stretch",text_en:"Tip your head side to side before bed"},
  {id:'ym116',icon:'👏',title:'誰か応援',text:'心の中で誰かにおつかれと言う',points:5,cat:'social',title_en:"Quiet cheer",text_en:"Wish someone well, quietly"},
  {id:'ym117',icon:'🧦',title:'つま先上げ',text:'つま先を10回上げ下げする',points:5,cat:'health',title_en:"Toe lifts",text_en:"Lift your toes 10 times"},
  {id:'ym118',icon:'🛌',title:'回復宣言',text:'今日は無理しないと決める',points:5,cat:'rest',title_en:"Recovery day",text_en:"Officially a no-pushing day"},
  {id:'ym119',icon:'🏠',title:'部屋ちょい歩き',text:'部屋の中を30秒だけ歩く',points:5,cat:'walk',title_en:"Indoor wander",text_en:"Walk around the room for 30 seconds"},
  {id:'ym120',icon:'✨',title:'新しい道を1分歩く',text:'運動ゼロでも気分だけ残す',points:5,cat:'memory',title_en:"A new route",text_en:"Or just log how you feel"},
  {id:'ym121',icon:'🚶',title:'3分さんぽ',text:'外の空気を吸いながら3分だけ歩く',points:5,cat:'walk',title_en:"3-minute walk",text_en:"How about a 3-minute walk?"},
  {id:'ym122',icon:'🧘',title:'肩まわし＋',text:'肩を前後に10回ずつ回す',points:5,cat:'stretch',title_en:"Shoulders again",text_en:"10 rolls each way"},
  {id:'ym123',icon:'💧',title:'水分チャージ',text:'水をコップ1杯飲む',points:5,cat:'health',title_en:"Water break",text_en:"A glass of water, whenever"},
  {id:'ym124',icon:'🌿',title:'深呼吸',text:'ゆっくり深呼吸を3回する',points:5,cat:'mental',title_en:"Three breaths",text_en:"Three slow breaths, that's it"},
  {id:'ym125',icon:'🍜',title:'食後リセット',text:'食後に1分だけ立つ',points:5,cat:'food',title_en:"After eating",text_en:"Stand up for a minute after your meal"},
  {id:'ym126',icon:'🪜',title:'階段チャレンジ',text:'1回だけ階段を使う',points:5,cat:'walk',title_en:"Stairs, once",text_en:"Maybe take the stairs once today?"},
  {id:'ym127',icon:'😴',title:'早寝準備',text:'寝る前にスマホを1分置く',points:5,cat:'rest',title_en:"Winding down",text_en:"Put the phone down for one minute before bed"},
  {id:'ym128',icon:'🐼',title:'自分ほめ',text:'今日の自分を1つ褒める',points:5,cat:'mental',title_en:"One kind thought",text_en:"Say one nice thing about yourself today"},
  {id:'ym129',icon:'🦶',title:'足首ぐるぐる',text:'足首を左右10回ずつ回す',points:5,cat:'stretch',title_en:"Ankle circles",text_en:"Circle each ankle 10 times"},
  {id:'ym130',icon:'🚪',title:'玄関ミッション',text:'玄関の外に一歩だけ出る',points:5,cat:'walk',title_en:"One step out",text_en:"Step outside your door, just one step"},
  {id:'ym131',icon:'🍵',title:'一息タイム',text:'温かい飲み物で一息つく',points:5,cat:'rest',title_en:"Warm drink",text_en:"Take a breather with something warm"},
  {id:'ym132',icon:'📸',title:'思い出メモ',text:'今日の気分を一言メモする',points:5,cat:'memory',title_en:"Mood note",text_en:"One line about today"},
  {id:'ym133',icon:'🧍',title:'姿勢リセット＋',text:'背筋を伸ばして10秒キープ',points:5,cat:'health',title_en:"Sit tall",text_en:"Straighten up and hold 10 seconds"},
  {id:'ym134',icon:'🍚',title:'よく噛む',text:'最初の一口だけゆっくり味わう',points:5,cat:'food',title_en:"First bite",text_en:"Take the first bite slowly"},
  {id:'ym135',icon:'🌙',title:'夜のゆる伸び',text:'寝る前に首を左右に倒す',points:5,cat:'stretch',title_en:"Bedtime stretch",text_en:"Tip your head side to side before bed"},
  {id:'ym136',icon:'👏',title:'誰か応援',text:'心の中で誰かにおつかれと言う',points:5,cat:'social',title_en:"Quiet cheer",text_en:"Wish someone well, quietly"},
  {id:'ym137',icon:'🧦',title:'新緑さんぽ',text:'つま先を10回上げ下げする',points:5,cat:'health',title_en:"Green season",text_en:"Lift your toes 10 times"},
  {id:'ym138',icon:'🛌',title:'回復宣言',text:'今日は無理しないと決める',points:5,cat:'rest',title_en:"Recovery day",text_en:"Officially a no-pushing day"},
  {id:'ym139',icon:'🏠',title:'部屋ちょい歩き',text:'部屋の中を30秒だけ歩く',points:5,cat:'walk',title_en:"Indoor wander",text_en:"Walk around the room for 30 seconds"},
  {id:'ym140',icon:'✨',title:'記録だけ',text:'運動ゼロでも気分だけ残す',points:5,cat:'memory',title_en:"Just log it",text_en:"Zero movement is fine. Log the mood"},
  {id:'ym141',icon:'🚶',title:'3分さんぽ',text:'外の空気を吸いながら3分だけ歩く',points:5,cat:'walk',title_en:"3-minute walk",text_en:"How about a 3-minute walk?"},
  {id:'ym142',icon:'🧘',title:'肩まわし',text:'肩を前後に10回ずつ回す',points:5,cat:'stretch',title_en:"Shoulder rolls",text_en:"Roll your shoulders 10 times each way"},
  {id:'ym143',icon:'💧',title:'水分チャージ',text:'水をコップ1杯飲む',points:5,cat:'health',title_en:"Water break",text_en:"A glass of water, whenever"},
  {id:'ym144',icon:'🌿',title:'深呼吸＋',text:'ゆっくり深呼吸を3回する',points:5,cat:'mental',title_en:"Breathe",text_en:"Three slow breaths"},
  {id:'ym145',icon:'🍜',title:'食後リセット',text:'食後に1分だけ立つ',points:5,cat:'food',title_en:"After eating",text_en:"Stand up for a minute after your meal"},
  {id:'ym146',icon:'🪜',title:'階段チャレンジ',text:'1回だけ階段を使う',points:5,cat:'walk',title_en:"Stairs, once",text_en:"Maybe take the stairs once today?"},
  {id:'ym147',icon:'😴',title:'早寝準備',text:'寝る前にスマホを1分置く',points:5,cat:'rest',title_en:"Winding down",text_en:"Put the phone down for one minute before bed"},
  {id:'ym148',icon:'🐼',title:'自分ほめ',text:'今日の自分を1つ褒める',points:5,cat:'mental',title_en:"One kind thought",text_en:"Say one nice thing about yourself today"},
  {id:'ym149',icon:'🦶',title:'足首ぐるぐる',text:'足首を左右10回ずつ回す',points:5,cat:'stretch',title_en:"Ankle circles",text_en:"Circle each ankle 10 times"},
  {id:'ym150',icon:'🚪',title:'玄関ミッション',text:'玄関の外に一歩だけ出る',points:5,cat:'walk',title_en:"One step out",text_en:"Step outside your door, just one step"},
  {id:'ym151',icon:'🍵',title:'一息タイム',text:'温かい飲み物で一息つく',points:5,cat:'rest',title_en:"Warm drink",text_en:"Take a breather with something warm"},
  {id:'ym152',icon:'📸',title:'思い出メモ',text:'今日の気分を一言メモする',points:5,cat:'memory',title_en:"Mood note",text_en:"One line about today"},
  {id:'ym153',icon:'🧍',title:'姿勢リセット',text:'背筋を伸ばして10秒キープ',points:5,cat:'health',title_en:"Posture reset",text_en:"Sit tall and hold it for 10 seconds"},
  {id:'ym154',icon:'🍚',title:'雨音を聞きながら伸びる',text:'最初の一口だけゆっくり味わう',points:5,cat:'food',title_en:"Rainy day",text_en:"Savour the first bite slowly"},
  {id:'ym155',icon:'🌙',title:'夜のゆる伸び＋',text:'寝る前に首を左右に倒す',points:5,cat:'stretch',title_en:"Night stretch",text_en:"Gentle neck tilts before bed"},
  {id:'ym156',icon:'👏',title:'誰か応援',text:'心の中で誰かにおつかれと言う',points:5,cat:'social',title_en:"Quiet cheer",text_en:"Wish someone well, quietly"},
  {id:'ym157',icon:'🧦',title:'つま先上げ',text:'つま先を10回上げ下げする',points:5,cat:'health',title_en:"Toe lifts",text_en:"Lift your toes 10 times"},
  {id:'ym158',icon:'🛌',title:'回復宣言',text:'今日は無理しないと決める',points:5,cat:'rest',title_en:"Recovery day",text_en:"Officially a no-pushing day"},
  {id:'ym159',icon:'🏠',title:'部屋ちょい歩き',text:'部屋の中を30秒だけ歩く',points:5,cat:'walk',title_en:"Indoor wander",text_en:"Walk around the room for 30 seconds"},
  {id:'ym160',icon:'✨',title:'記録だけ',text:'運動ゼロでも気分だけ残す',points:5,cat:'memory',title_en:"Just log it",text_en:"Zero movement is fine. Log the mood"},
  {id:'ym161',icon:'🚶',title:'3分さんぽ',text:'外の空気を吸いながら3分だけ歩く',points:5,cat:'walk',title_en:"3-minute walk",text_en:"How about a 3-minute walk?"},
  {id:'ym162',icon:'🧘',title:'肩まわし',text:'肩を前後に10回ずつ回す',points:5,cat:'stretch',title_en:"Shoulder rolls",text_en:"Roll your shoulders 10 times each way"},
  {id:'ym163',icon:'💧',title:'水分チャージ',text:'水をコップ1杯飲む',points:5,cat:'health',title_en:"Water break",text_en:"A glass of water, whenever"},
  {id:'ym164',icon:'🌿',title:'深呼吸',text:'ゆっくり深呼吸を3回する',points:5,cat:'mental',title_en:"Three breaths",text_en:"Three slow breaths, that's it"},
  {id:'ym165',icon:'🍜',title:'食後リセット',text:'食後に1分だけ立つ',points:5,cat:'food',title_en:"After eating",text_en:"Stand up for a minute after your meal"},
  {id:'ym166',icon:'🪜',title:'階段チャレンジ＋',text:'1回だけ階段を使う',points:5,cat:'walk',title_en:"Stairs again",text_en:"One flight, that's all"},
  {id:'ym167',icon:'😴',title:'早寝準備',text:'寝る前にスマホを1分置く',points:5,cat:'rest',title_en:"Winding down",text_en:"Put the phone down for one minute before bed"},
  {id:'ym168',icon:'🐼',title:'自分ほめ',text:'今日の自分を1つ褒める',points:5,cat:'mental',title_en:"One kind thought",text_en:"Say one nice thing about yourself today"},
  {id:'ym169',icon:'🦶',title:'足首ぐるぐる',text:'足首を左右10回ずつ回す',points:5,cat:'stretch',title_en:"Ankle circles",text_en:"Circle each ankle 10 times"},
  {id:'ym170',icon:'🚪',title:'玄関ミッション',text:'玄関の外に一歩だけ出る',points:5,cat:'walk',title_en:"One step out",text_en:"Step outside your door, just one step"},
  {id:'ym171',icon:'🍵',title:'梅雨の室内トレ',text:'温かい飲み物で一息つく',points:5,cat:'rest',title_en:"Rainy season",text_en:"A warm drink and a sit down"},
  {id:'ym172',icon:'📸',title:'思い出メモ',text:'今日の気分を一言メモする',points:5,cat:'memory',title_en:"Mood note",text_en:"One line about today"},
  {id:'ym173',icon:'🧍',title:'姿勢リセット',text:'背筋を伸ばして10秒キープ',points:5,cat:'health',title_en:"Posture reset",text_en:"Sit tall and hold it for 10 seconds"},
  {id:'ym174',icon:'🍚',title:'よく噛む',text:'最初の一口だけゆっくり味わう',points:5,cat:'food',title_en:"First bite",text_en:"Take the first bite slowly"},
  {id:'ym175',icon:'🌙',title:'夜のゆる伸び',text:'寝る前に首を左右に倒す',points:5,cat:'stretch',title_en:"Bedtime stretch",text_en:"Tip your head side to side before bed"},
  {id:'ym176',icon:'👏',title:'誰か応援',text:'心の中で誰かにおつかれと言う',points:5,cat:'social',title_en:"Quiet cheer",text_en:"Wish someone well, quietly"},
  {id:'ym177',icon:'🧦',title:'つま先上げ＋',text:'つま先を10回上げ下げする',points:5,cat:'health',title_en:"Toes again",text_en:"10 toe lifts"},
  {id:'ym178',icon:'🛌',title:'回復宣言',text:'今日は無理しないと決める',points:5,cat:'rest',title_en:"Recovery day",text_en:"Officially a no-pushing day"},
  {id:'ym179',icon:'🏠',title:'部屋ちょい歩き',text:'部屋の中を30秒だけ歩く',points:5,cat:'walk',title_en:"Indoor wander",text_en:"Walk around the room for 30 seconds"},
  {id:'ym180',icon:'✨',title:'記録だけ',text:'運動ゼロでも気分だけ残す',points:5,cat:'memory',title_en:"Just log it",text_en:"Zero movement is fine. Log the mood"},
  {id:'ym181',icon:'🚶',title:'3分さんぽ',text:'外の空気を吸いながら3分だけ歩く',points:5,cat:'walk',title_en:"3-minute walk",text_en:"How about a 3-minute walk?"},
  {id:'ym182',icon:'🧘',title:'肩まわし',text:'肩を前後に10回ずつ回す',points:5,cat:'stretch',title_en:"Shoulder rolls",text_en:"Roll your shoulders 10 times each way"},
  {id:'ym183',icon:'💧',title:'水分チャージ',text:'水をコップ1杯飲む',points:5,cat:'health',title_en:"Water break",text_en:"A glass of water, whenever"},
  {id:'ym184',icon:'🌿',title:'深呼吸',text:'ゆっくり深呼吸を3回する',points:5,cat:'mental',title_en:"Three breaths",text_en:"Three slow breaths, that's it"},
  {id:'ym185',icon:'🍜',title:'食後リセット',text:'食後に1分だけ立つ',points:5,cat:'food',title_en:"After eating",text_en:"Stand up for a minute after your meal"},
  {id:'ym186',icon:'🪜',title:'階段チャレンジ',text:'1回だけ階段を使う',points:5,cat:'walk',title_en:"Stairs, once",text_en:"Maybe take the stairs once today?"},
  {id:'ym187',icon:'😴',title:'早寝準備',text:'寝る前にスマホを1分置く',points:5,cat:'rest',title_en:"Winding down",text_en:"Put the phone down for one minute before bed"},
  {id:'ym188',icon:'🐼',title:'暑い日は休むのも勝ち',text:'今日の自分を1つ褒める',points:5,cat:'mental',title_en:"Hot day, rest wins",text_en:"Say one nice thing about yourself"},
  {id:'ym189',icon:'🦶',title:'足首ぐるぐる',text:'足首を左右10回ずつ回す',points:5,cat:'stretch',title_en:"Ankle circles",text_en:"Circle each ankle 10 times"},
  {id:'ym190',icon:'🚪',title:'玄関ミッション',text:'玄関の外に一歩だけ出る',points:5,cat:'walk',title_en:"One step out",text_en:"Step outside your door, just one step"},
  {id:'ym191',icon:'🍵',title:'一息タイム',text:'温かい飲み物で一息つく',points:5,cat:'rest',title_en:"Warm drink",text_en:"Take a breather with something warm"},
  {id:'ym192',icon:'📸',title:'思い出メモ',text:'今日の気分を一言メモする',points:5,cat:'memory',title_en:"Mood note",text_en:"One line about today"},
  {id:'ym193',icon:'🧍',title:'姿勢リセット',text:'背筋を伸ばして10秒キープ',points:5,cat:'health',title_en:"Posture reset",text_en:"Sit tall and hold it for 10 seconds"},
  {id:'ym194',icon:'🍚',title:'よく噛む',text:'最初の一口だけゆっくり味わう',points:5,cat:'food',title_en:"First bite",text_en:"Take the first bite slowly"},
  {id:'ym195',icon:'🌙',title:'夜のゆる伸び',text:'寝る前に首を左右に倒す',points:5,cat:'stretch',title_en:"Bedtime stretch",text_en:"Tip your head side to side before bed"},
  {id:'ym196',icon:'👏',title:'誰か応援',text:'心の中で誰かにおつかれと言う',points:5,cat:'social',title_en:"Quiet cheer",text_en:"Wish someone well, quietly"},
  {id:'ym197',icon:'🧦',title:'つま先上げ',text:'つま先を10回上げ下げする',points:5,cat:'health',title_en:"Toe lifts",text_en:"Lift your toes 10 times"},
  {id:'ym198',icon:'🛌',title:'回復宣言',text:'今日は無理しないと決める',points:5,cat:'rest',title_en:"Recovery day",text_en:"Officially a no-pushing day"},
  {id:'ym199',icon:'🏠',title:'部屋ちょい歩き＋',text:'部屋の中を30秒だけ歩く',points:5,cat:'walk',title_en:"A lap indoors",text_en:"30 seconds around the room"},
  {id:'ym200',icon:'✨',title:'記録だけ',text:'運動ゼロでも気分だけ残す',points:5,cat:'memory',title_en:"Just log it",text_en:"Zero movement is fine. Log the mood"},
  {id:'ym201',icon:'🚶',title:'3分さんぽ',text:'外の空気を吸いながら3分だけ歩く',points:5,cat:'walk',title_en:"3-minute walk",text_en:"How about a 3-minute walk?"},
  {id:'ym202',icon:'🧘',title:'肩まわし',text:'肩を前後に10回ずつ回す',points:5,cat:'stretch',title_en:"Shoulder rolls",text_en:"Roll your shoulders 10 times each way"},
  {id:'ym203',icon:'💧',title:'水分チャージ',text:'水をコップ1杯飲む',points:5,cat:'health',title_en:"Water break",text_en:"A glass of water, whenever"},
  {id:'ym204',icon:'🌿',title:'深呼吸',text:'ゆっくり深呼吸を3回する',points:5,cat:'mental',title_en:"Three breaths",text_en:"Three slow breaths, that's it"},
  {id:'ym205',icon:'🍜',title:'夏の水分補給',text:'食後に1分だけ立つ',points:5,cat:'food',title_en:"Summer hydration",text_en:"Stand for a minute after eating"},
  {id:'ym206',icon:'🪜',title:'階段チャレンジ',text:'1回だけ階段を使う',points:5,cat:'walk',title_en:"Stairs, once",text_en:"Maybe take the stairs once today?"},
  {id:'ym207',icon:'😴',title:'早寝準備',text:'寝る前にスマホを1分置く',points:5,cat:'rest',title_en:"Winding down",text_en:"Put the phone down for one minute before bed"},
  {id:'ym208',icon:'🐼',title:'自分ほめ',text:'今日の自分を1つ褒める',points:5,cat:'mental',title_en:"One kind thought",text_en:"Say one nice thing about yourself today"},
  {id:'ym209',icon:'🦶',title:'足首ぐるぐる',text:'足首を左右10回ずつ回す',points:5,cat:'stretch',title_en:"Ankle circles",text_en:"Circle each ankle 10 times"},
  {id:'ym210',icon:'🚪',title:'玄関ミッション＋',text:'玄関の外に一歩だけ出る',points:5,cat:'walk',title_en:"Door mission",text_en:"One step outside"},
  {id:'ym211',icon:'🍵',title:'一息タイム',text:'温かい飲み物で一息つく',points:5,cat:'rest',title_en:"Warm drink",text_en:"Take a breather with something warm"},
  {id:'ym212',icon:'📸',title:'思い出メモ',text:'今日の気分を一言メモする',points:5,cat:'memory',title_en:"Mood note",text_en:"One line about today"},
  {id:'ym213',icon:'🧍',title:'姿勢リセット',text:'背筋を伸ばして10秒キープ',points:5,cat:'health',title_en:"Posture reset",text_en:"Sit tall and hold it for 10 seconds"},
  {id:'ym214',icon:'🍚',title:'よく噛む',text:'最初の一口だけゆっくり味わう',points:5,cat:'food',title_en:"First bite",text_en:"Take the first bite slowly"},
  {id:'ym215',icon:'🌙',title:'夜のゆる伸び',text:'寝る前に首を左右に倒す',points:5,cat:'stretch',title_en:"Bedtime stretch",text_en:"Tip your head side to side before bed"},
  {id:'ym216',icon:'👏',title:'誰か応援',text:'心の中で誰かにおつかれと言う',points:5,cat:'social',title_en:"Quiet cheer",text_en:"Wish someone well, quietly"},
  {id:'ym217',icon:'🧦',title:'つま先上げ',text:'つま先を10回上げ下げする',points:5,cat:'health',title_en:"Toe lifts",text_en:"Lift your toes 10 times"},
  {id:'ym218',icon:'🛌',title:'回復宣言',text:'今日は無理しないと決める',points:5,cat:'rest',title_en:"Recovery day",text_en:"Officially a no-pushing day"},
  {id:'ym219',icon:'🏠',title:'部屋ちょい歩き',text:'部屋の中を30秒だけ歩く',points:5,cat:'walk',title_en:"Indoor wander",text_en:"Walk around the room for 30 seconds"},
  {id:'ym220',icon:'✨',title:'記録だけ',text:'運動ゼロでも気分だけ残す',points:5,cat:'memory',title_en:"Just log it",text_en:"Zero movement is fine. Log the mood"},
  {id:'ym221',icon:'🚶',title:'3分さんぽ＋',text:'外の空気を吸いながら3分だけ歩く',points:5,cat:'walk',title_en:"Another 3 minutes",text_en:"3 minutes of outside air"},
  {id:'ym222',icon:'🧘',title:'アイス後に1分立つ',text:'肩を前後に10回ずつ回す',points:5,cat:'stretch',title_en:"After ice cream",text_en:"Roll your shoulders 10 times"},
  {id:'ym223',icon:'💧',title:'水分チャージ',text:'水をコップ1杯飲む',points:5,cat:'health',title_en:"Water break",text_en:"A glass of water, whenever"},
  {id:'ym224',icon:'🌿',title:'深呼吸',text:'ゆっくり深呼吸を3回する',points:5,cat:'mental',title_en:"Three breaths",text_en:"Three slow breaths, that's it"},
  {id:'ym225',icon:'🍜',title:'食後リセット',text:'食後に1分だけ立つ',points:5,cat:'food',title_en:"After eating",text_en:"Stand up for a minute after your meal"},
  {id:'ym226',icon:'🪜',title:'階段チャレンジ',text:'1回だけ階段を使う',points:5,cat:'walk',title_en:"Stairs, once",text_en:"Maybe take the stairs once today?"},
  {id:'ym227',icon:'😴',title:'早寝準備',text:'寝る前にスマホを1分置く',points:5,cat:'rest',title_en:"Winding down",text_en:"Put the phone down for one minute before bed"},
  {id:'ym228',icon:'🐼',title:'自分ほめ',text:'今日の自分を1つ褒める',points:5,cat:'mental',title_en:"One kind thought",text_en:"Say one nice thing about yourself today"},
  {id:'ym229',icon:'🦶',title:'足首ぐるぐる',text:'足首を左右10回ずつ回す',points:5,cat:'stretch',title_en:"Ankle circles",text_en:"Circle each ankle 10 times"},
  {id:'ym230',icon:'🚪',title:'玄関ミッション',text:'玄関の外に一歩だけ出る',points:5,cat:'walk',title_en:"One step out",text_en:"Step outside your door, just one step"},
  {id:'ym231',icon:'🍵',title:'一息タイム',text:'温かい飲み物で一息つく',points:5,cat:'rest',title_en:"Warm drink",text_en:"Take a breather with something warm"},
  {id:'ym232',icon:'📸',title:'思い出メモ＋',text:'今日の気分を一言メモする',points:5,cat:'memory',title_en:"A little note",text_en:"Jot down how today felt"},
  {id:'ym233',icon:'🧍',title:'姿勢リセット',text:'背筋を伸ばして10秒キープ',points:5,cat:'health',title_en:"Posture reset",text_en:"Sit tall and hold it for 10 seconds"},
  {id:'ym234',icon:'🍚',title:'よく噛む',text:'最初の一口だけゆっくり味わう',points:5,cat:'food',title_en:"First bite",text_en:"Take the first bite slowly"},
  {id:'ym235',icon:'🌙',title:'夜のゆる伸び',text:'寝る前に首を左右に倒す',points:5,cat:'stretch',title_en:"Bedtime stretch",text_en:"Tip your head side to side before bed"},
  {id:'ym236',icon:'👏',title:'誰か応援',text:'心の中で誰かにおつかれと言う',points:5,cat:'social',title_en:"Quiet cheer",text_en:"Wish someone well, quietly"},
  {id:'ym237',icon:'🧦',title:'つま先上げ',text:'つま先を10回上げ下げする',points:5,cat:'health',title_en:"Toe lifts",text_en:"Lift your toes 10 times"},
  {id:'ym238',icon:'🛌',title:'回復宣言',text:'今日は無理しないと決める',points:5,cat:'rest',title_en:"Recovery day",text_en:"Officially a no-pushing day"},
  {id:'ym239',icon:'🏠',title:'真夏の涼みトレ',text:'部屋の中を30秒だけ歩く',points:5,cat:'walk',title_en:"Stay cool",text_en:"30 seconds of indoor walking"},
  {id:'ym240',icon:'✨',title:'記録だけ',text:'運動ゼロでも気分だけ残す',points:5,cat:'memory',title_en:"Just log it",text_en:"Zero movement is fine. Log the mood"},
  {id:'ym241',icon:'🚶',title:'3分さんぽ',text:'外の空気を吸いながら3分だけ歩く',points:5,cat:'walk',title_en:"3-minute walk",text_en:"How about a 3-minute walk?"},
  {id:'ym242',icon:'🧘',title:'肩まわし',text:'肩を前後に10回ずつ回す',points:5,cat:'stretch',title_en:"Shoulder rolls",text_en:"Roll your shoulders 10 times each way"},
  {id:'ym243',icon:'💧',title:'水分チャージ＋',text:'水をコップ1杯飲む',points:5,cat:'health',title_en:"Water, again",text_en:"One glass of water"},
  {id:'ym244',icon:'🌿',title:'深呼吸',text:'ゆっくり深呼吸を3回する',points:5,cat:'mental',title_en:"Three breaths",text_en:"Three slow breaths, that's it"},
  {id:'ym245',icon:'🍜',title:'食後リセット',text:'食後に1分だけ立つ',points:5,cat:'food',title_en:"After eating",text_en:"Stand up for a minute after your meal"},
  {id:'ym246',icon:'🪜',title:'階段チャレンジ',text:'1回だけ階段を使う',points:5,cat:'walk',title_en:"Stairs, once",text_en:"Maybe take the stairs once today?"},
  {id:'ym247',icon:'😴',title:'早寝準備',text:'寝る前にスマホを1分置く',points:5,cat:'rest',title_en:"Winding down",text_en:"Put the phone down for one minute before bed"},
  {id:'ym248',icon:'🐼',title:'自分ほめ',text:'今日の自分を1つ褒める',points:5,cat:'mental',title_en:"One kind thought",text_en:"Say one nice thing about yourself today"},
  {id:'ym249',icon:'🦶',title:'足首ぐるぐる',text:'足首を左右10回ずつ回す',points:5,cat:'stretch',title_en:"Ankle circles",text_en:"Circle each ankle 10 times"},
  {id:'ym250',icon:'🚪',title:'玄関ミッション',text:'玄関の外に一歩だけ出る',points:5,cat:'walk',title_en:"One step out",text_en:"Step outside your door, just one step"},
  {id:'ym251',icon:'🍵',title:'一息タイム',text:'温かい飲み物で一息つく',points:5,cat:'rest',title_en:"Warm drink",text_en:"Take a breather with something warm"},
  {id:'ym252',icon:'📸',title:'思い出メモ',text:'今日の気分を一言メモする',points:5,cat:'memory',title_en:"Mood note",text_en:"One line about today"},
  {id:'ym253',icon:'🧍',title:'姿勢リセット',text:'背筋を伸ばして10秒キープ',points:5,cat:'health',title_en:"Posture reset",text_en:"Sit tall and hold it for 10 seconds"},
  {id:'ym254',icon:'🍚',title:'よく噛む＋',text:'最初の一口だけゆっくり味わう',points:5,cat:'food',title_en:"Slow first bite",text_en:"Really taste the first mouthful"},
  {id:'ym255',icon:'🌙',title:'夜のゆる伸び',text:'寝る前に首を左右に倒す',points:5,cat:'stretch',title_en:"Bedtime stretch",text_en:"Tip your head side to side before bed"},
  {id:'ym256',icon:'👏',title:'夏疲れをゆっくり回復',text:'心の中で誰かにおつかれと言う',points:5,cat:'social',title_en:"Summer tired",text_en:"Wish someone well, quietly"},
  {id:'ym257',icon:'🧦',title:'つま先上げ',text:'つま先を10回上げ下げする',points:5,cat:'health',title_en:"Toe lifts",text_en:"Lift your toes 10 times"},
  {id:'ym258',icon:'🛌',title:'回復宣言',text:'今日は無理しないと決める',points:5,cat:'rest',title_en:"Recovery day",text_en:"Officially a no-pushing day"},
  {id:'ym259',icon:'🏠',title:'部屋ちょい歩き',text:'部屋の中を30秒だけ歩く',points:5,cat:'walk',title_en:"Indoor wander",text_en:"Walk around the room for 30 seconds"},
  {id:'ym260',icon:'✨',title:'記録だけ',text:'運動ゼロでも気分だけ残す',points:5,cat:'memory',title_en:"Just log it",text_en:"Zero movement is fine. Log the mood"},
  {id:'ym261',icon:'🚶',title:'3分さんぽ',text:'外の空気を吸いながら3分だけ歩く',points:5,cat:'walk',title_en:"3-minute walk",text_en:"How about a 3-minute walk?"},
  {id:'ym262',icon:'🧘',title:'肩まわし',text:'肩を前後に10回ずつ回す',points:5,cat:'stretch',title_en:"Shoulder rolls",text_en:"Roll your shoulders 10 times each way"},
  {id:'ym263',icon:'💧',title:'水分チャージ',text:'水をコップ1杯飲む',points:5,cat:'health',title_en:"Water break",text_en:"A glass of water, whenever"},
  {id:'ym264',icon:'🌿',title:'深呼吸',text:'ゆっくり深呼吸を3回する',points:5,cat:'mental',title_en:"Three breaths",text_en:"Three slow breaths, that's it"},
  {id:'ym265',icon:'🍜',title:'食後リセット＋',text:'食後に1分だけ立つ',points:5,cat:'food',title_en:"Stand a minute",text_en:"One minute on your feet after eating"},
  {id:'ym266',icon:'🪜',title:'階段チャレンジ',text:'1回だけ階段を使う',points:5,cat:'walk',title_en:"Stairs, once",text_en:"Maybe take the stairs once today?"},
  {id:'ym267',icon:'😴',title:'早寝準備',text:'寝る前にスマホを1分置く',points:5,cat:'rest',title_en:"Winding down",text_en:"Put the phone down for one minute before bed"},
  {id:'ym268',icon:'🐼',title:'自分ほめ',text:'今日の自分を1つ褒める',points:5,cat:'mental',title_en:"One kind thought",text_en:"Say one nice thing about yourself today"},
  {id:'ym269',icon:'🦶',title:'足首ぐるぐる',text:'足首を左右10回ずつ回す',points:5,cat:'stretch',title_en:"Ankle circles",text_en:"Circle each ankle 10 times"},
  {id:'ym270',icon:'🚪',title:'玄関ミッション',text:'玄関の外に一歩だけ出る',points:5,cat:'walk',title_en:"One step out",text_en:"Step outside your door, just one step"},
  {id:'ym271',icon:'🍵',title:'一息タイム',text:'温かい飲み物で一息つく',points:5,cat:'rest',title_en:"Warm drink",text_en:"Take a breather with something warm"},
  {id:'ym272',icon:'📸',title:'思い出メモ',text:'今日の気分を一言メモする',points:5,cat:'memory',title_en:"Mood note",text_en:"One line about today"},
  {id:'ym273',icon:'🧍',title:'食欲の秋リセット',text:'背筋を伸ばして10秒キープ',points:5,cat:'health',title_en:"Autumn appetite",text_en:"Sit tall for 10 seconds"},
  {id:'ym274',icon:'🍚',title:'よく噛む',text:'最初の一口だけゆっくり味わう',points:5,cat:'food',title_en:"First bite",text_en:"Take the first bite slowly"},
  {id:'ym275',icon:'🌙',title:'夜のゆる伸び',text:'寝る前に首を左右に倒す',points:5,cat:'stretch',title_en:"Bedtime stretch",text_en:"Tip your head side to side before bed"},
  {id:'ym276',icon:'👏',title:'誰か応援＋',text:'心の中で誰かにおつかれと言う',points:5,cat:'social',title_en:"Send a cheer",text_en:"Think a kind thought toward someone"},
  {id:'ym277',icon:'🧦',title:'つま先上げ',text:'つま先を10回上げ下げする',points:5,cat:'health',title_en:"Toe lifts",text_en:"Lift your toes 10 times"},
  {id:'ym278',icon:'🛌',title:'回復宣言',text:'今日は無理しないと決める',points:5,cat:'rest',title_en:"Recovery day",text_en:"Officially a no-pushing day"},
  {id:'ym279',icon:'🏠',title:'部屋ちょい歩き',text:'部屋の中を30秒だけ歩く',points:5,cat:'walk',title_en:"Indoor wander",text_en:"Walk around the room for 30 seconds"},
  {id:'ym280',icon:'✨',title:'記録だけ',text:'運動ゼロでも気分だけ残す',points:5,cat:'memory',title_en:"Just log it",text_en:"Zero movement is fine. Log the mood"},
  {id:'ym281',icon:'🚶',title:'3分さんぽ',text:'外の空気を吸いながら3分だけ歩く',points:5,cat:'walk',title_en:"3-minute walk",text_en:"How about a 3-minute walk?"},
  {id:'ym282',icon:'🧘',title:'肩まわし',text:'肩を前後に10回ずつ回す',points:5,cat:'stretch',title_en:"Shoulder rolls",text_en:"Roll your shoulders 10 times each way"},
  {id:'ym283',icon:'💧',title:'水分チャージ',text:'水をコップ1杯飲む',points:5,cat:'health',title_en:"Water break",text_en:"A glass of water, whenever"},
  {id:'ym284',icon:'🌿',title:'深呼吸',text:'ゆっくり深呼吸を3回する',points:5,cat:'mental',title_en:"Three breaths",text_en:"Three slow breaths, that's it"},
  {id:'ym285',icon:'🍜',title:'食後リセット',text:'食後に1分だけ立つ',points:5,cat:'food',title_en:"After eating",text_en:"Stand up for a minute after your meal"},
  {id:'ym286',icon:'🪜',title:'階段チャレンジ',text:'1回だけ階段を使う',points:5,cat:'walk',title_en:"Stairs, once",text_en:"Maybe take the stairs once today?"},
  {id:'ym287',icon:'😴',title:'早寝準備＋',text:'寝る前にスマホを1分置く',points:5,cat:'rest',title_en:"Early night",text_en:"Phone down one minute before sleep"},
  {id:'ym288',icon:'🐼',title:'自分ほめ',text:'今日の自分を1つ褒める',points:5,cat:'mental',title_en:"One kind thought",text_en:"Say one nice thing about yourself today"},
  {id:'ym289',icon:'🦶',title:'足首ぐるぐる',text:'足首を左右10回ずつ回す',points:5,cat:'stretch',title_en:"Ankle circles",text_en:"Circle each ankle 10 times"},
  {id:'ym290',icon:'🚪',title:'ハロウィン前に肩回し',text:'玄関の外に一歩だけ出る',points:5,cat:'walk',title_en:"Pre-Halloween",text_en:"One step out the door"},
  {id:'ym291',icon:'🍵',title:'一息タイム',text:'温かい飲み物で一息つく',points:5,cat:'rest',title_en:"Warm drink",text_en:"Take a breather with something warm"},
  {id:'ym292',icon:'📸',title:'思い出メモ',text:'今日の気分を一言メモする',points:5,cat:'memory',title_en:"Mood note",text_en:"One line about today"},
  {id:'ym293',icon:'🧍',title:'姿勢リセット',text:'背筋を伸ばして10秒キープ',points:5,cat:'health',title_en:"Posture reset",text_en:"Sit tall and hold it for 10 seconds"},
  {id:'ym294',icon:'🍚',title:'よく噛む',text:'最初の一口だけゆっくり味わう',points:5,cat:'food',title_en:"First bite",text_en:"Take the first bite slowly"},
  {id:'ym295',icon:'🌙',title:'夜のゆる伸び',text:'寝る前に首を左右に倒す',points:5,cat:'stretch',title_en:"Bedtime stretch",text_en:"Tip your head side to side before bed"},
  {id:'ym296',icon:'👏',title:'誰か応援',text:'心の中で誰かにおつかれと言う',points:5,cat:'social',title_en:"Quiet cheer",text_en:"Wish someone well, quietly"},
  {id:'ym297',icon:'🧦',title:'つま先上げ',text:'つま先を10回上げ下げする',points:5,cat:'health',title_en:"Toe lifts",text_en:"Lift your toes 10 times"},
  {id:'ym298',icon:'🛌',title:'回復宣言＋',text:'今日は無理しないと決める',points:5,cat:'rest',title_en:"Rest, decided",text_en:"Today is for resting. That's the mission"},
  {id:'ym299',icon:'🏠',title:'部屋ちょい歩き',text:'部屋の中を30秒だけ歩く',points:5,cat:'walk',title_en:"Indoor wander",text_en:"Walk around the room for 30 seconds"},
  {id:'ym300',icon:'✨',title:'記録だけ',text:'運動ゼロでも気分だけ残す',points:5,cat:'memory',title_en:"Just log it",text_en:"Zero movement is fine. Log the mood"},
  {id:'ym301',icon:'🚶',title:'3分さんぽ',text:'外の空気を吸いながら3分だけ歩く',points:5,cat:'walk',title_en:"3-minute walk",text_en:"How about a 3-minute walk?"},
  {id:'ym302',icon:'🧘',title:'肩まわし',text:'肩を前後に10回ずつ回す',points:5,cat:'stretch',title_en:"Shoulder rolls",text_en:"Roll your shoulders 10 times each way"},
  {id:'ym303',icon:'💧',title:'水分チャージ',text:'水をコップ1杯飲む',points:5,cat:'health',title_en:"Water break",text_en:"A glass of water, whenever"},
  {id:'ym304',icon:'🌿',title:'深呼吸',text:'ゆっくり深呼吸を3回する',points:5,cat:'mental',title_en:"Three breaths",text_en:"Three slow breaths, that's it"},
  {id:'ym305',icon:'🍜',title:'食後リセット',text:'食後に1分だけ立つ',points:5,cat:'food',title_en:"After eating",text_en:"Stand up for a minute after your meal"},
  {id:'ym306',icon:'🪜',title:'階段チャレンジ',text:'1回だけ階段を使う',points:5,cat:'walk',title_en:"Stairs, once",text_en:"Maybe take the stairs once today?"},
  {id:'ym307',icon:'😴',title:'冷え対策ほぐし',text:'寝る前にスマホを1分置く',points:5,cat:'rest',title_en:"Staying warm",text_en:"Phone down for a minute before bed"},
  {id:'ym308',icon:'🐼',title:'自分ほめ',text:'今日の自分を1つ褒める',points:5,cat:'mental',title_en:"One kind thought",text_en:"Say one nice thing about yourself today"},
  {id:'ym309',icon:'🦶',title:'足首ぐるぐる＋',text:'足首を左右10回ずつ回す',points:5,cat:'stretch',title_en:"Ankles again",text_en:"10 circles each ankle"},
  {id:'ym310',icon:'🚪',title:'玄関ミッション',text:'玄関の外に一歩だけ出る',points:5,cat:'walk',title_en:"One step out",text_en:"Step outside your door, just one step"},
  {id:'ym311',icon:'🍵',title:'一息タイム',text:'温かい飲み物で一息つく',points:5,cat:'rest',title_en:"Warm drink",text_en:"Take a breather with something warm"},
  {id:'ym312',icon:'📸',title:'思い出メモ',text:'今日の気分を一言メモする',points:5,cat:'memory',title_en:"Mood note",text_en:"One line about today"},
  {id:'ym313',icon:'🧍',title:'姿勢リセット',text:'背筋を伸ばして10秒キープ',points:5,cat:'health',title_en:"Posture reset",text_en:"Sit tall and hold it for 10 seconds"},
  {id:'ym314',icon:'🍚',title:'よく噛む',text:'最初の一口だけゆっくり味わう',points:5,cat:'food',title_en:"First bite",text_en:"Take the first bite slowly"},
  {id:'ym315',icon:'🌙',title:'夜のゆる伸び',text:'寝る前に首を左右に倒す',points:5,cat:'stretch',title_en:"Bedtime stretch",text_en:"Tip your head side to side before bed"},
  {id:'ym316',icon:'👏',title:'誰か応援',text:'心の中で誰かにおつかれと言う',points:5,cat:'social',title_en:"Quiet cheer",text_en:"Wish someone well, quietly"},
  {id:'ym317',icon:'🧦',title:'つま先上げ',text:'つま先を10回上げ下げする',points:5,cat:'health',title_en:"Toe lifts",text_en:"Lift your toes 10 times"},
  {id:'ym318',icon:'🛌',title:'回復宣言',text:'今日は無理しないと決める',points:5,cat:'rest',title_en:"Recovery day",text_en:"Officially a no-pushing day"},
  {id:'ym319',icon:'🏠',title:'部屋ちょい歩き',text:'部屋の中を30秒だけ歩く',points:5,cat:'walk',title_en:"Indoor wander",text_en:"Walk around the room for 30 seconds"},
  {id:'ym320',icon:'✨',title:'記録だけ＋',text:'運動ゼロでも気分だけ残す',points:5,cat:'memory',title_en:"Log only",text_en:"No movement needed. Just the mood"},
  {id:'ym321',icon:'🚶',title:'3分さんぽ',text:'外の空気を吸いながら3分だけ歩く',points:5,cat:'walk',title_en:"3-minute walk",text_en:"How about a 3-minute walk?"},
  {id:'ym322',icon:'🧘',title:'肩まわし',text:'肩を前後に10回ずつ回す',points:5,cat:'stretch',title_en:"Shoulder rolls",text_en:"Roll your shoulders 10 times each way"},
  {id:'ym323',icon:'💧',title:'水分チャージ',text:'水をコップ1杯飲む',points:5,cat:'health',title_en:"Water break",text_en:"A glass of water, whenever"},
  {id:'ym324',icon:'🌿',title:'年末前のゆる準備',text:'ゆっくり深呼吸を3回する',points:5,cat:'mental',title_en:"Before year-end",text_en:"Three slow breaths"},
  {id:'ym325',icon:'🍜',title:'食後リセット',text:'食後に1分だけ立つ',points:5,cat:'food',title_en:"After eating",text_en:"Stand up for a minute after your meal"},
  {id:'ym326',icon:'🪜',title:'階段チャレンジ',text:'1回だけ階段を使う',points:5,cat:'walk',title_en:"Stairs, once",text_en:"Maybe take the stairs once today?"},
  {id:'ym327',icon:'😴',title:'早寝準備',text:'寝る前にスマホを1分置く',points:5,cat:'rest',title_en:"Winding down",text_en:"Put the phone down for one minute before bed"},
  {id:'ym328',icon:'🐼',title:'自分ほめ',text:'今日の自分を1つ褒める',points:5,cat:'mental',title_en:"One kind thought",text_en:"Say one nice thing about yourself today"},
  {id:'ym329',icon:'🦶',title:'足首ぐるぐる',text:'足首を左右10回ずつ回す',points:5,cat:'stretch',title_en:"Ankle circles",text_en:"Circle each ankle 10 times"},
  {id:'ym330',icon:'🚪',title:'玄関ミッション',text:'玄関の外に一歩だけ出る',points:5,cat:'walk',title_en:"One step out",text_en:"Step outside your door, just one step"},
  {id:'ym331',icon:'🍵',title:'一息タイム＋',text:'温かい飲み物で一息つく',points:5,cat:'rest',title_en:"Tea break",text_en:"Something warm, and a pause"},
  {id:'ym332',icon:'📸',title:'思い出メモ',text:'今日の気分を一言メモする',points:5,cat:'memory',title_en:"Mood note",text_en:"One line about today"},
  {id:'ym333',icon:'🧍',title:'姿勢リセット',text:'背筋を伸ばして10秒キープ',points:5,cat:'health',title_en:"Posture reset",text_en:"Sit tall and hold it for 10 seconds"},
  {id:'ym334',icon:'🍚',title:'よく噛む',text:'最初の一口だけゆっくり味わう',points:5,cat:'food',title_en:"First bite",text_en:"Take the first bite slowly"},
  {id:'ym335',icon:'🌙',title:'夜のゆる伸び',text:'寝る前に首を左右に倒す',points:5,cat:'stretch',title_en:"Bedtime stretch",text_en:"Tip your head side to side before bed"},
  {id:'ym336',icon:'👏',title:'誰か応援',text:'心の中で誰かにおつかれと言う',points:5,cat:'social',title_en:"Quiet cheer",text_en:"Wish someone well, quietly"},
  {id:'ym337',icon:'🧦',title:'つま先上げ',text:'つま先を10回上げ下げする',points:5,cat:'health',title_en:"Toe lifts",text_en:"Lift your toes 10 times"},
  {id:'ym338',icon:'🛌',title:'回復宣言',text:'今日は無理しないと決める',points:5,cat:'rest',title_en:"Recovery day",text_en:"Officially a no-pushing day"},
  {id:'ym339',icon:'🏠',title:'部屋ちょい歩き',text:'部屋の中を30秒だけ歩く',points:5,cat:'walk',title_en:"Indoor wander",text_en:"Walk around the room for 30 seconds"},
  {id:'ym340',icon:'✨',title:'記録だけ',text:'運動ゼロでも気分だけ残す',points:5,cat:'memory',title_en:"Just log it",text_en:"Zero movement is fine. Log the mood"},
  {id:'ym341',icon:'🚶',title:'今年の自分に拍手',text:'外の空気を吸いながら3分だけ歩く',points:5,cat:'walk',title_en:"Applause for you",text_en:"A 3-minute walk, if you fancy"},
  {id:'ym342',icon:'🧘',title:'肩まわし＋',text:'肩を前後に10回ずつ回す',points:5,cat:'stretch',title_en:"Shoulders again",text_en:"10 rolls each way"},
  {id:'ym343',icon:'💧',title:'水分チャージ',text:'水をコップ1杯飲む',points:5,cat:'health',title_en:"Water break",text_en:"A glass of water, whenever"},
  {id:'ym344',icon:'🌿',title:'深呼吸',text:'ゆっくり深呼吸を3回する',points:5,cat:'mental',title_en:"Three breaths",text_en:"Three slow breaths, that's it"},
  {id:'ym345',icon:'🍜',title:'食後リセット',text:'食後に1分だけ立つ',points:5,cat:'food',title_en:"After eating",text_en:"Stand up for a minute after your meal"},
  {id:'ym346',icon:'🪜',title:'階段チャレンジ',text:'1回だけ階段を使う',points:5,cat:'walk',title_en:"Stairs, once",text_en:"Maybe take the stairs once today?"},
  {id:'ym347',icon:'😴',title:'早寝準備',text:'寝る前にスマホを1分置く',points:5,cat:'rest',title_en:"Winding down",text_en:"Put the phone down for one minute before bed"},
  {id:'ym348',icon:'🐼',title:'自分ほめ',text:'今日の自分を1つ褒める',points:5,cat:'mental',title_en:"One kind thought",text_en:"Say one nice thing about yourself today"},
  {id:'ym349',icon:'🦶',title:'足首ぐるぐる',text:'足首を左右10回ずつ回す',points:5,cat:'stretch',title_en:"Ankle circles",text_en:"Circle each ankle 10 times"},
  {id:'ym350',icon:'🚪',title:'玄関ミッション',text:'玄関の外に一歩だけ出る',points:5,cat:'walk',title_en:"One step out",text_en:"Step outside your door, just one step"},
  {id:'ym351',icon:'🍵',title:'一息タイム',text:'温かい飲み物で一息つく',points:5,cat:'rest',title_en:"Warm drink",text_en:"Take a breather with something warm"},
  {id:'ym352',icon:'📸',title:'思い出メモ',text:'今日の気分を一言メモする',points:5,cat:'memory',title_en:"Mood note",text_en:"One line about today"},
  {id:'ym353',icon:'🧍',title:'姿勢リセット＋',text:'背筋を伸ばして10秒キープ',points:5,cat:'health',title_en:"Sit tall",text_en:"Straighten up and hold 10 seconds"},
  {id:'ym354',icon:'🍚',title:'よく噛む',text:'最初の一口だけゆっくり味わう',points:5,cat:'food',title_en:"First bite",text_en:"Take the first bite slowly"},
  {id:'ym355',icon:'🌙',title:'夜のゆる伸び',text:'寝る前に首を左右に倒す',points:5,cat:'stretch',title_en:"Bedtime stretch",text_en:"Tip your head side to side before bed"},
  {id:'ym356',icon:'👏',title:'誰か応援',text:'心の中で誰かにおつかれと言う',points:5,cat:'social',title_en:"Quiet cheer",text_en:"Wish someone well, quietly"},
  {id:'ym357',icon:'🧦',title:'つま先上げ',text:'つま先を10回上げ下げする',points:5,cat:'health',title_en:"Toe lifts",text_en:"Lift your toes 10 times"},
  {id:'ym358',icon:'🛌',title:'忙しい日は30秒で合格',text:'今日は無理しないと決める',points:5,cat:'rest',title_en:"Busy day pass",text_en:"30 seconds is a pass today"},
  {id:'ym359',icon:'🏠',title:'部屋ちょい歩き',text:'部屋の中を30秒だけ歩く',points:5,cat:'walk',title_en:"Indoor wander",text_en:"Walk around the room for 30 seconds"},
  {id:'ym360',icon:'✨',title:'記録だけ',text:'運動ゼロでも気分だけ残す',points:5,cat:'memory',title_en:"Just log it",text_en:"Zero movement is fine. Log the mood"},
  {id:'ym361',icon:'🚶',title:'3分さんぽ',text:'外の空気を吸いながら3分だけ歩く',points:5,cat:'walk',title_en:"3-minute walk",text_en:"How about a 3-minute walk?"},
  {id:'ym362',icon:'🧘',title:'肩まわし',text:'肩を前後に10回ずつ回す',points:5,cat:'stretch',title_en:"Shoulder rolls",text_en:"Roll your shoulders 10 times each way"},
  {id:'ym363',icon:'💧',title:'水分チャージ',text:'水をコップ1杯飲む',points:5,cat:'health',title_en:"Water break",text_en:"A glass of water, whenever"},
  {id:'ym364',icon:'🌿',title:'深呼吸＋',text:'ゆっくり深呼吸を3回する',points:5,cat:'mental',title_en:"Breathe",text_en:"Three slow breaths"},
  {id:'ym365',icon:'🍜',title:'食後リセット',text:'食後に1分だけ立つ',points:5,cat:'food',title_en:"After eating",text_en:"Stand up for a minute after your meal"}
];

function daily365Mission(date=new Date()){
  const idx=(getDayOfYear(date)-1)%DAILY_365_MISSIONS.length;
  const m=DAILY_365_MISSIONS[idx];
  return {...m, day:idx+1, total:DAILY_365_MISSIONS.length};
}
function missionDayKey(date=new Date()){
  return dk(date);
}
function missionDoneToday(state,date=new Date()){
  const key=missionDayKey(date);
  return !!(state.completedMissions||{})[key];
}
function missionCount(state){
  return Object.keys(state.completedMissions||{}).length;
}
function pandaPointCount(state){
  return state.pandaPoints||0;
}



const PRAISE_MESSAGES={
  walk:[
    '今日も歩けたのえらい！足も心もちゃんと前に進んでるよ🐼',
    'その一歩、未来の自分がめっちゃ感謝してる！',
    'ゆっくりでもOK！続けてるのが本当にすごい✨',
    '外に出ただけでも今日は大優勝☀️',
    '歩いた分だけ、ちゃんとリフレッシュできてるよ！',
    'ナイスおさんぽ！パンダも後ろでついて行ってた🐼',
    '今日も“0じゃない”のが本当に偉い！',
    '景色見ながら歩くの、最高のゆるいっぽだね🌿',
    '疲れる前に終われたのもセンスある！',
    '今日の君、ちゃんと健康ポイント積んでる✨',
  ],
  run:[
    '走った自分、かなりすごい！🏃‍♂️',
    '速さより“やった”が大優勝✨',
    '今日もちゃんと前に進めてるよ🐼',
    'その汗、未来の自分への投資だ！',
    'ナイスラン！パンダは途中でバテてた🐼💦',
    '短くても走れた時点で強い！',
    '呼吸を整えながら走れたの最高👏',
    '今日は気持ちよく走れた？それが一番大事！',
    'ちゃんと継続してるの、本当にかっこいい✨',
    '無理しすぎないランニング、かなり理想的！',
  ],
  gym:[
    'ジム行けた時点で今日は勝ち💪',
    'マシン1個でも十分えらい！',
    'その継続力、かなり強い🐼',
    '今日も未来の自分を育成中だね✨',
    'ちゃんと体動かしてるの最高！',
    'ナイス筋トレ！パンダは休憩多めだった🐼',
    '少しでもやれたなら100点！',
    '続けてる人が最後に勝つんだよね🏋️',
    '今日も“やる気待ち”に勝利👏',
    '追い込みすぎないのも大事な才能✨',
  ],
  home:[
    '家で動けたの天才すぎる🐼',
    '誘惑だらけの中でよくやった！',
    '5分でもやれたら今日は成功✨',
    '自宅トレ継続勢、かなり強い💪',
    'ベッドの誘惑に勝ったね👏',
    'ちゃんと体動かしててえらい！',
    '動画再生した時点で優勝🏆',
    'ゆるく続けるのが一番すごい！',
    '今日もコツコツ積み上げてるね🐼',
    '“少しだけやる”って実は最強✨',
  ],
  stretch:[
    '今日も体を大事にできてえらい🌿',
    'ほぐせたの最高！体が喜んでる✨',
    '深呼吸できただけでもナイス🐼',
    '回復するのも立派なトレーニング！',
    'ストレッチ勢、未来で差が出る👏',
    '無理しない運動、かなり理想的！',
    '今日の体、少し軽くなったかも✨',
    'ちゃんと自分をいたわれてるね🐼',
    'コリを倒した！経験値アップ⬆️',
    'ゆっくり整える日も大切🌿',
  ],
  other:[
    '今日は自由枠！ピザでもOK🍕',
    'ラーメン全マシマシ、おつかれさま🍜🐼',
    '海外旅行中かな？移動だけで運動説✈️',
    '今日は“好き勝手DAY”ってことで✨',
    'ファミチキ食べた？タンパク質だからOK🐼',
    'ゲームしながらでもアプリ開いたの偉い🎮',
    'Netflix止まらない日、あるよね📺',
    '今日は布団が離してくれなかったか〜🐼',
    'アイス食べながら見るゆるいっぽ、最高🍨',
    '戻ってきてくれただけでパンダ大歓喜🐼🎉',
  ],
};

/* 【v48.1新規追加】英語版の褒めメッセージ。
   日本語の PRAISE_MESSAGES は1文字も変更していない。英語のときだけこちらを使う。
   トーン: gentle / warm / never pushy（Push harder 系は使わない）。 */
const PRAISE_MESSAGES_EN={
  walk:[
    'You went for a walk. That already counts 🐼',
    'Every step is a step. Nice one.',
    'Slow is fine. Showing up is the hard part.',
    'Getting outside was the whole win today.',
    'A little fresh air does a lot. Well done.',
  ],
  run:[
    'You ran. That is plenty for today.',
    'Speed does not matter. You did it.',
    'Legs moved, day made 🐼',
    'That was more than zero. A lot more.',
    'Nice pace. Now rest properly.',
  ],
  gym:[
    'You made it to the gym. Respect.',
    'Dear muscles: thank you for today.',
    'Even a short session counts.',
    'Going at all is the tricky bit. You did it.',
    'Good job. Now maybe ramen? 🍜',
  ],
  home:[
    'Working out at home is the hardest one. Nicely done.',
    'No gym, no excuses needed. You just did it.',
    'Small space, real movement. That counts.',
    'Home workouts are quietly impressive.',
    'You moved in your own room. Lovely 🐼',
  ],
  stretch:[
    'Stretching counts too. Properly.',
    'Loosening up is real self-care.',
    'Your body says thank you.',
    'A gentle one today. Perfect.',
    'Easy does it 🐼',
  ],
  other:[
    'Whatever it was, you moved. I am counting it.',
    'That totally counts 🐼',
    'A little movement is still movement.',
    'You showed up. That is enough for today.',
    'No need to overdo it. This was plenty.',
  ],
};
function pickPraiseMessage(aid){
  /* 【v48.1】英語のときだけ英語プールから選ぶ。抽選のしかたと戻り値の形は無変更。 */
  const src=(ytGetLang()!=='ja')?PRAISE_MESSAGES_EN:PRAISE_MESSAGES;
  const list=src[aid]||src.other||PRAISE_MESSAGES.other;
  return list[Math.floor(Math.random()*list.length)];
}






/* 通常リアクション（7種） */
const PJ_NORMAL=[
  {id:'jump',   anim:'jump',  pose:'happy', tag:'ジャンプ',   lines:['やったーーー！！🐼'],lines_en:['Yayyy! 🐼']},
  {id:'clap',   anim:'clap',  pose:'happy', tag:'拍手',       lines:['えらい！えらすぎる！'],lines_en:['Nice. Really nice.'],props:{l:'👏',r:'👏'}},
  {id:'dash',   anim:'dash',  pose:'happy', tag:'ダッシュ',   lines:['運動したって聞いて','飛んできた！！'],lines_en:['Heard you moved,','came running!'],props:{l:'💨'}},
  {id:'zoom',   anim:'zoom',  pose:'happy', tag:'ドアップ',   lines:['ちょっと待って……','えらくない？'],lines_en:['Hold on…','that was pretty great, right?'],big:true},
  {id:'roll',   anim:'roll',  pose:'happy', tag:'ゴロゴロ',   lines:['嬉しくて転がっちゃう'],lines_en:['So happy I rolled over']},
  {id:'guts',   anim:'guts',  pose:'normal',tag:'ガッツポーズ',lines:['今日も一歩進んだね！'],lines_en:['One little step today. Counts.'],props:{r:'✊'}},
  {id:'banzai', anim:'banzai',pose:'happy', tag:'万歳',       lines:['今日の自分、優勝〜！'],lines_en:['Today you win 🐼'],props:{l:'🙌',r:'🙌'}},
];

/* 運動種類別リアクション（6種／ACTSのidと対応） */
const PJ_BY_ACT={
  walk:   {id:'act_walk',   anim:'walk',   pose:'normal',tag:'おさんぽ',  props:{r:'🚶'},lines:['歩いたの！？','それだけでも十分えらい！'],lines_en:['You went for a walk?','That totally counts 🐼'],alt:[['今日は何歩分の','冒険したの〜？']],alt_en:[['How many steps of','adventure today?']]},
  run:    {id:'act_run',    anim:'pant',   pose:'happy', tag:'ラン',      props:{l:'💨',r:'🏃'},lines:['待って……速い……！'],lines_en:['Wait… so fast…!'],alt:[['走ったの！？','今日はもう優勝！']],alt_en:[['You ran?','That is plenty for today.']]},
  stretch:{id:'act_stretch',anim:'stretch',pose:'normal',tag:'ストレッチ',props:{top:'🧘'},lines:['のび〜〜〜🐼'],lines_en:['Streeeetch 🐼'],alt:[['体ほぐしただけでも','大成功！']],alt_en:[['Stretching counts too.','Nicely done.']]},
  gym:    {id:'act_gym',    anim:'lift',   pose:'normal',tag:'ジム',      props:{l:'🏋️',r:'💪'},lines:['筋肉さん、','おつかれさまです！'],lines_en:['Dear muscles,','thank you for today.'],alt:[['ガチ勢……じゃなくて、','ゆる勢発見！']],alt_en:[['Not a hardcore type…','an easygoing one. Perfect.']]},
  home:   {id:'act_home',   anim:'tiny',   pose:'normal',tag:'自宅トレ',  props:{r:'🏠'},lines:['家でやったの！？','それ一番えらいやつ！'],lines_en:['At home?','That one is the hardest.'],alt:[['おうちでこっそり、','一番むずかしいのに！']],alt_en:[['Quietly, at home.','Seriously impressive.']]},
  other:  {id:'act_other',  anim:'guts',   pose:'happy', tag:'ゆるいっぽ',  props:{top:'✨'},lines:['何したかより、','動いたことが大事！'],lines_en:['What you did matters less','than that you moved.'],alt:[['それも立派な','ゆるいっぽだよ〜']],alt_en:[['That is proper','YuruIppo too 🐼']]},
};

/* 時間帯リアクション（4種） */
const PJ_BY_TIME={
  morning:{id:'t_morning',anim:'banzai',pose:'happy', tag:'朝',  props:{top:'☀️'},lines:['朝から動いたの！？','今日はいい日になるぞ〜'],lines_en:['Moving in the morning?','Today looks good already.']},
  noon:   {id:'t_noon',   anim:'walk',  pose:'happy', tag:'昼',  props:{top:'🌤'},lines:['昼に運動！','いい流れだね〜'],lines_en:['A midday move.','Nice rhythm 🐼']},
  night:  {id:'t_night',  anim:'sway',  pose:'sleepy',tag:'夜',  props:{top:'🌙'},lines:['こんな時間に動いたの！？','えらい！もう寝よ〜'],lines_en:['You moved at this hour?','Lovely. Now go rest.']},
  deep:   {id:'t_deep',   anim:'sway',  pose:'sleepy',tag:'深夜',props:{top:'😴'},lines:['まさか今運動したの！？','すごいけど無理はしないでね🐼'],lines_en:['Wait, just now?','Amazing. No need to overdo it 🐼']},
};

/* 久しぶりリアクション（3種・絶対に責めない） */
const PJ_COMEBACK=[
  {id:'cb_dash', anim:'dash', pose:'happy',tag:'おかえり',props:{l:'💨'},lines:['おかえりーーー！！🐼'],lines_en:['You came back! 🐼']},
  {id:'cb_tears',anim:'guts', pose:'happy',tag:'おかえり',props:{r:'🥹'},lines:['待ってたよ！','でも休んでたのも全然OK！'],lines_en:['I was waiting!','Rest days count too.']},
  {id:'cb_hug',  anim:'jump', pose:'happy',tag:'おかえり',props:{top:'💗'},lines:['久しぶりでも、今日動いた。','それが最高！'],lines_en:['It has been a while,','and you still showed up. Best.']},
];

/* レアリアクション（約25%） */
const PJ_RARE=[
  {id:'r_passby',anim:'passby',pose:'happy', tag:'レア',props:{l:'💨'},lines:['ごめん！','嬉しすぎて通り過ぎた！'],lines_en:['Sorry!','Got too excited and ran past.']},
  {id:'r_news',  anim:'zoom',  pose:'normal',tag:'レア',big:true,lines:['速報です。','今日、運動した人がいます。','あなたです。'],lines_en:['Breaking news.','Someone moved today.','It was you.']},
  {id:'r_extra', anim:'jump',  pose:'happy', tag:'レア',props:{l:'🎉',r:'🎉'},lines:['パンジロー臨時ニュース！','本日も運動が確認されました！'],lines_en:['Panjiro news flash!','Movement confirmed today!']},
  {id:'r_wake',  anim:'wake',  pose:'sleepy',tag:'レア',props:{top:'💤'},lines:['えっ！？','運動した！？'],lines_en:['Huh!?','You moved!?']},
  /* 【v51追加】ごほうび／飯テロ枠。v51で用意した6枚のうち RAMEN を出すための1枠。
     既存4つのセリフ・id・演出は一切変更していない（動きは揺れの小さい tiny）。 */
  {id:'r_ramen', anim:'tiny',  pose:'happy', tag:'レア',lines:['動いたあとのごはんは','世界一おいしいよね🍜'],lines_en:['Food after moving','really is the best 🍜']},
];

/* 激レアリアクション（約5%・紙吹雪あり。派手すぎないよう短く） */
const PJ_ULTRA=[
  {id:'u_crown',   anim:'crown',pose:'happy',tag:'激レア',confetti:true,props:{top:'👑'},lines:['本日のMVP、','決まりました。','あなたです🐼'],lines_en:["Today's MVP","has been decided.",'It is you 🐼']},
  {id:'u_parade',  anim:'jump', pose:'happy',tag:'激レア',confetti:true,props:{l:'🎊',r:'🎊'},lines:['わーーーっ！！','今日はお祭りだ〜！'],lines_en:['Woooo!','Party in the Panda Room!']},
  {id:'u_speechless',anim:'sway',pose:'happy',tag:'激レア',confetti:true,props:{top:'✨'},lines:['パンジロー、感動のあまり','言葉が出ない……'],lines_en:['Panjiro is so moved','he has no words…']},
];

/* 節目リアクション（連続記録の節目だけ特別。切れてもネガティブ表示はしない） */
const PJ_MILESTONES={
  3:  {id:'m3',  anim:'guts',  pose:'happy',tag:'3日',  props:{top:'🌱'},lines:['3日そろったよ！','いい感じのゆるさ〜'],lines_en:['Three days now.','Nicely easygoing 🐼']},
  7:  {id:'m7',  anim:'banzai',pose:'happy',tag:'7日',  props:{l:'🎉',r:'🎉'},lines:['7回も積み重なったよ！','頑張りすぎてないのに続いてる。','これ理想！'],lines_en:['Seven times already.','No pushing, and still going.','That is the dream.']},
  10: {id:'m10', anim:'jump',  pose:'happy',tag:'10日', props:{top:'🌟'},lines:['10回だって！','数えてたのパンジローです'],lines_en:['Ten times!','Yes, I was counting.']},
  30: {id:'m30', anim:'crown', pose:'happy',tag:'30日', confetti:true,props:{top:'🧣'},lines:['30回……','しれっとすごいことしてるよ'],lines_en:['Thirty…','You are quietly doing something great.']},
  50: {id:'m50', anim:'crown', pose:'happy',tag:'50日', confetti:true,props:{top:'🏅'},lines:['50回！','もう生活の一部だね〜'],lines_en:['Fifty!','This is just part of your life now.']},
  100:{id:'m100',anim:'crown', pose:'happy',tag:'100日',confetti:true,props:{top:'👑'},lines:['100回。','言葉にならないよ🐼'],lines_en:['One hundred.','I have no words 🐼']},
};


const PJ38_DIR='assets/panda-room/v38/';
const PJ38={normal:'pj38_normal.webp',happy:'pj38_happy.webp',sleepy:'pj38_sleepy.webp',ramen:'pj38_ramen.webp'};
/* ※v38素材は削除していない。万一v51の見た目に問題が出たときは、
   PraiseScreen の PJ51_DIR / PJ51 を PJ38_DIR / PJ38 に戻すだけで元に戻せる。 */


const PJ51_DIR='assets/panda-room/v51/';
const PJ51={normal:'pj51_normal.svg',happy:'pj51_happy.svg',guts:'pj51_guts.svg',
            stretch:'pj51_stretch.svg',sleepy:'pj51_sleepy.svg',ramen:'pj51_ramen.svg'};
/* 既存リアクションのid → v51画像。リアクション名・セリフ・出現率は据え置き。
   通常/優しい褒め=normal、大喜び=happy、応援・えらすぎ=guts、
   のび=stretch、深夜・まったり=sleepy、ごほうび=ramen。 */
const PJ51_BY_ID={
  /* 通常 */
  jump:'happy', clap:'guts', dash:'happy', zoom:'normal', roll:'sleepy', guts:'guts', banzai:'happy',
  /* 種目別 */
  act_walk:'normal', act_run:'happy', act_stretch:'stretch', act_gym:'guts', act_home:'normal', act_other:'guts',
  /* 時間帯 */
  t_morning:'happy', t_noon:'normal', t_night:'sleepy', t_deep:'sleepy',
  /* 久しぶり */
  cb_dash:'happy', cb_tears:'guts', cb_hug:'happy',
  /* レア */
  r_passby:'happy', r_news:'normal', r_extra:'happy', r_wake:'sleepy', r_ramen:'ramen',
  /* 激レア */
  u_crown:'happy', u_parade:'happy', u_speechless:'normal',
  /* 節目 */
  m3:'guts', m7:'happy', m10:'happy', m30:'happy', m50:'happy', m100:'happy',
};
/* 対応表に無いリアクションが将来増えても崩れないように、しぐさ→画像で寄せる保険。 */
const PJ51_BY_ANIM={stretch:'stretch',sway:'sleepy',wake:'sleepy',
  guts:'guts',lift:'guts',clap:'guts',
  jump:'happy',banzai:'happy',dash:'happy',crown:'happy',passby:'happy',pant:'happy'};
function pj51Pose(rx){
  if(!rx)return 'normal';
  return PJ51_BY_ID[rx.id]
      || PJ51_BY_ANIM[rx.anim]
      || (rx.pose==='sleepy'?'sleepy':(rx.pose==='happy'?'happy':'normal'));
}

const pjRand=arr=>arr[Math.floor(Math.random()*arr.length)];
function pjTimeBand(h){
  if(h>=5&&h<11)return 'morning';
  if(h>=11&&h<17)return 'noon';
  if(h>=17&&h<23)return 'night';
  return 'deep';
}
/* 種目別リアクションはセリフのバリエーションをその場で差し替える */
function pjWithAltLines(base){
  if(!base)return base;
  /* 【v48.1】日本語と英語で同じ番号のセリフを選ぶ（ja/enがずれないようにする）。
     抽選のしかた(均等ランダム)と既存の戻り値の形は変えていない。 */
  const pool=[base.lines].concat(base.alt||[]);
  const poolEn=[base.lines_en].concat(base.alt_en||[]);
  const i=Math.floor(Math.random()*pool.length);
  return {...base,lines:pool[i],lines_en:(poolEn[i]||base.lines_en)};
}
/* 【v48.1】表示するセリフを言語で選ぶ。英語が未用意のリアクションは日本語のまま出す。 */
function pjLines(rx){
  if(!rx)return [];
  if(ytGetLang()!=='ja'&&rx.lines_en&&rx.lines_en.length)return rx.lines_en;
  return rx.lines||[];
}

/* リアクション抽選。
   優先順位: 節目 → 久しぶり → 激レア(5%) → レア(25%) → 通常(種目/時間帯/汎用)
   ※完全ランダムではなく、運動種類・時間帯・継続状態で出方が変わる */
function pickPanjiroReaction({aid,streak,ds,isComeback,hour}){
  const h=(hour===undefined?new Date().getHours():hour);
  if(streak&&PJ_MILESTONES[streak])return {...PJ_MILESTONES[streak],kind:'milestone'};
  if(isComeback)return {...pjRand(PJ_COMEBACK),kind:'comeback'};
  const r=Math.random();
  if(r<0.05)return {...pjRand(PJ_ULTRA),kind:'ultra'};
  if(r<0.30)return {...pjRand(PJ_RARE),kind:'rare'};
  const band=pjTimeBand(h);
  // 深夜・夜は時間帯リアクションを出やすくする（深夜は煽らない文言のみ）
  const timeWeight=(band==='deep')?0.55:(band==='night'?0.35:0.2);
  const r2=Math.random();
  if(r2<timeWeight)return {...PJ_BY_TIME[band],kind:'time'};
  if(r2<timeWeight+0.45){
    const act=PJ_BY_ACT[aid]||PJ_BY_ACT.other;
    return {...pjWithAltLines(act),kind:'act'};
  }
  return {...pjRand(PJ_NORMAL),kind:'normal'};
}

/* パンジローが覚えていてくれる「ひとこと」。
   監視感を出さないよう短文・1つだけ・毎回は出さない。 */
function pjMemoryLine({prevReports,aid,ds}){
  /* 【v48.1】言語ごとに文面を出し分ける。条件・確率・戻り値の形はv48.1でも一切変えていない。 */
  const rs=prevReports||[];
  const act=ACTS.find(a=>a.id===aid);
  const en=(ytGetLang()!=='ja');
  const label=en?((act&&act.label_en)||'movement'):((act&&act.label)||'運動');
  const cands=[];
  const prev=rs.length?rs[rs.length-1]:null;
  if(prev&&prev.aid===aid)cands.push(en?`${label} again. Nice rhythm.`:`この前も${label}だったね！`);
  const now=new Date();
  const monthN=rs.filter(r=>{const d=new Date(r.ts);return d.getFullYear()===now.getFullYear()&&d.getMonth()===now.getMonth();}).length+1;
  if(monthN>=3)cands.push(en?`That is ${monthN} times this month. Quietly impressive.`:`今月もう${monthN}回目だよ。地味にすごい！`);
  const recent=rs.slice(-5);
  if(recent.length>=3&&recent.filter(r=>r.aid===aid).length>=3)cands.push(en?`Lots of ${label} lately 🐼`:`最近${label}多いね〜！`);
  if(ds>=2&&ds<4)cands.push(en?'Good to see you again!':'また会えてうれしい！');
  if(rs.length===0)cands.push(en?'Your very first log. I was watching 🐼':'はじめての記録、ちゃんと見てたよ🐼');
  if(!cands.length)return null;
  return Math.random()<0.7?pjRand(cands):null;
}

/* 【v50.2】label_en / line_en を追加。既存の label / line は無変更。
   表示側は既存の tl() で切り替える（日本語モードは従来どおり label / line を使う）。 */
const YURU_REACTIONS=[
  {key:'panda',emoji:'🐼',label:'えらすぎ！',line:'えらすぎる〜！その一歩、パンダが見てたよ🐼',
    label_en:'So proud!',      line_en:'So proud of you! Panda saw that little step 🐼'},
  {key:'ramen',emoji:'🍜',label:'飯テロ',line:'これは飯テロ認定！おいしく食べたら明日ちょい活で優勝🍜',
    label_en:'Food flex',      line_en:'Official food flex! Enjoy it, then a little move tomorrow = a win 🍜'},
  {key:'zero',emoji:'🔥',label:'実質ゼロ',line:'動いたから実質ゼロ！ゆるいっぽ的には完全勝利🔥',
    label_en:'Basically zero', line_en:"You moved, so it basically cancels out! That's a YuruIppo win 🔥"},
  {key:'night',emoji:'🌙',label:'深夜部',line:'深夜部、入部確認！無理せずゆるくいこ〜🌙',
    label_en:'Night crew',     line_en:"Welcome to the Night Crew! Keep it easy and don't overdo it 🌙"},
  {key:'yuru',emoji:'😴',label:'ゆるくいこ〜',line:'今日はゆるくて大正解。休む勇気もトレーニング😴',
    label_en:'Take it easy~',  line_en:'Taking it easy today was the right call. Rest counts too 😴'},
];
const getReaction=(key)=>YURU_REACTIONS.find(r=>r.key===key)||YURU_REACTIONS[0];
/* 【v43メモ】投稿内容から出すリアクションを絞り込む関数。
   v43のタイムラインは YURU_REACTIONS の5つを常に並べる形にしたため未使用。
   将来「この投稿に合うリアクションを上に出す」を戻したくなったとき用に残している。 */
const suggestReactions=(post,act)=>{
  const text=((post.note||'')+' '+(act?.label||'')).toLowerCase();
  const list=[];
  const add=k=>{if(!list.includes(k))list.push(k)};
  if(/[ラーメン|らーめん|麺|ご飯|飯|ピザ|焼肉|カレー|寿司|スイーツ|ケーキ|アイス|ファミチキ|酒|ビール]/.test(text)) add('ramen');
  if(/[夜|深夜|寝る前|ナイト]/.test(text)) add('night');
  if(/[疲|だる|眠|休|ストレッチ|回復]/.test(text)) add('yuru');
  if(/[ジム|筋トレ|走|ラン|汗|ガチ]/.test(text)) add('zero');
  ['panda','ramen','zero','night','yuru'].forEach(add);
  return list.slice(0,5).map(getReaction);
};


const DEV_SAMPLE_USERS=[
  {id:'u1',name:'みちこ', initial:'み',color:'#5DCBA8'},
  {id:'u2',name:'けんさん',initial:'け',color:'#6baed6'},
  {id:'u3',name:'さちこ', initial:'さ',color:'#fc8d62'},
];
const DEV_SAMPLE_POSTS=[
  {id:'p1',uid:'u1',aid:'walk', note:'天気がよかったので公園まで歩いた。30分でヘトヘトど気持ちいい笑',mago:9, likes:4, comments:[]},
  {id:'p2',uid:'u2',aid:'home', note:'2週間ぶりに戻ってきました。焦らずやっていきます！それだけでOK！',mago:63,likes:11,comments:[{name:'みちこ',text:'おかえりー！'}]},
  {id:'p3',uid:'u3',aid:'gym',  note:'寝る前10分だけ。これぐらいがちょうどいい',mago:142,likes:7,comments:[]},
];

/* ═══ ストレージ ═══ */
const DEF={auth:null,user:null,reports:[],likes:{},reactions:{},myComments:{},onboard:false,posted:[],lastOpen:null,visits:0,mood:null,pandaChats:[],completedMissions:{},missionHistory:[],pandaPoints:0,timeCapsules:[]};
function storageKey(devId,userId){
  return 'yurutore-v6-'+devId+'-'+(userId||'guest');
}
async function loadSt(devId,userId){
  try{
    const key=storageKey(devId,userId);
    if(window.storage){
      const r=await window.storage.get(key);
      if(!r||!r.value)return DEF;
      return{...DEF,...JSON.parse(r.value)};
    }
    const raw=localStorage.getItem(key);
    if(!raw)return DEF;
    return{...DEF,...JSON.parse(raw)};
  }catch{return DEF;}
}
async function saveSt(devId,userId,s){
  try{
    const key=storageKey(devId,userId);
    if(window.storage){await window.storage.set(key,JSON.stringify(s));return;}
    localStorage.setItem(key,JSON.stringify(s));
  }catch{}
  // 【新規追加】ログイン中のユーザー（guest以外）は、可能ならSupabaseにも保存しておく。
  // "user_progress" テーブルが未作成の場合はエラーになるが、try/catchで無視するので
  // 既存のlocalStorage/window.storage保存には影響しない（アプリは壊れない）。
  syncStateToSupabase(userId,s);
}

/* 【v51.2新規追加】運動記録・タイムカプセルの写真の中身(dataURL)は端末の中だけに置く。
   状態の控え(user_progress)には「写真あり」の目印(縦横サイズ)だけを送る。
   端末内の保存データ(localStorage)は一切変更しない。 */
function ytStripLocalPhotos(s){
  try{
    const mark=p=>(p&&typeof p==='object')?{w:p.w||null,h:p.h||null,localOnly:true}:p;
    const strip=(list)=>Array.isArray(list)?list.map(x=>(x&&x.photo)?{...x,photo:mark(x.photo)}:x):list;
    return {...s,reports:strip(s.reports),timeCapsules:strip(s.timeCapsules)};
  }catch(e){return null;}
}

// 【新規追加】認証済みユーザーの運動記録などをSupabaseへ保存する関数（将来の移行用）。
// Supabase側で以下のテーブルを作成すると有効になります（README参照）。
//   create table user_progress (
//     user_id uuid primary key references auth.users(id),
//     data jsonb,
//     updated_at timestamptz default now()
//   );
async function syncStateToSupabase(userId,s){
  try{
    if(!supabaseClient)return;
    if(!userId||userId==='guest')return; // 体験版（未ログイン）は同期しない
    const safe=ytStripLocalPhotos(s);   // 【v51.2】写真の中身は送らない
    if(!safe)return;
    await supabaseClient.from('user_progress').upsert({
      user_id:userId,
      data:safe,
      updated_at:new Date().toISOString()
    });
  }catch(e){
    // テーブル未作成など想定される失敗は静かに無視する（既存動作に影響させない）
  }
}

/* ═══ 【v25新規追加】プロフィール ═══ */
// 好きな運動の選択肢（複数選択可）
const FAV_ACT_OPTIONS=[
  {id:'walk',label:'🚶 ウォーキング',label_en:'🚶 Walking'},
  {id:'stretch',label:'🧘 ストレッチ',label_en:'🧘 Stretching'},
  {id:'gym',label:'🏋️ ジム',label_en:'🏋️ Gym'},
  {id:'home',label:'🏠 自宅トレ',label_en:'🏠 Home workout'},
  {id:'run',label:'🏃 ランニング',label_en:'🏃 Running'},
  {id:'yoga',label:'🧎 ヨガ',label_en:'🧎 Yoga'},
  {id:'sports',label:'⚽ スポーツ',label_en:'⚽ Sports'},
  {id:'other',label:'✨ その他',label_en:'✨ Something else'}
];
// 活動ペースの選択肢（単一選択）
const PACE_OPTIONS=[
  {id:'whenever',label:'気が向いたとき',label_en:'Whenever I feel like it'},
  {id:'weekly1',label:'週1回くらい',label_en:'About once a week'},
  {id:'weekly2_3',label:'週2〜3回',label_en:'Two or three times a week'},
  {id:'almost_daily',label:'ほぼ毎日',label_en:'Almost every day'}
];
// 居住地域（任意・都道府県まで）
const PREF_LIST=['未設定','北海道','青森県','岩手県','宮城県','秋田県','山形県','福島県','茨城県','栃木県','群馬県','埼玉県','千葉県','東京都','神奈川県','新潟県','富山県','石川県','福井県','山梨県','長野県','岐阜県','静岡県','愛知県','三重県','滋賀県','京都府','大阪府','兵庫県','奈良県','和歌山県','鳥取県','島根県','岡山県','広島県','山口県','徳島県','香川県','愛媛県','高知県','福岡県','佐賀県','長崎県','熊本県','大分県','宮崎県','鹿児島県','沖縄県','海外'];


/* 【v49】都道府県の英語表示ラベル。
   保存される値（state.user.region）は日本語のままなので、既存データも設定も一切変わらない。
   英語モードのときだけ、表示だけをローマ字表記に置き換える。 */
const PREF_LABEL_EN={
  '未設定':'Not set',
  '北海道':'Hokkaido',
  '青森県':'Aomori',
  '岩手県':'Iwate',
  '宮城県':'Miyagi',
  '秋田県':'Akita',
  '山形県':'Yamagata',
  '福島県':'Fukushima',
  '茨城県':'Ibaraki',
  '栃木県':'Tochigi',
  '群馬県':'Gunma',
  '埼玉県':'Saitama',
  '千葉県':'Chiba',
  '東京都':'Tokyo',
  '神奈川県':'Kanagawa',
  '新潟県':'Niigata',
  '富山県':'Toyama',
  '石川県':'Ishikawa',
  '福井県':'Fukui',
  '山梨県':'Yamanashi',
  '長野県':'Nagano',
  '岐阜県':'Gifu',
  '静岡県':'Shizuoka',
  '愛知県':'Aichi',
  '三重県':'Mie',
  '滋賀県':'Shiga',
  '京都府':'Kyoto',
  '大阪府':'Osaka',
  '兵庫県':'Hyogo',
  '奈良県':'Nara',
  '和歌山県':'Wakayama',
  '鳥取県':'Tottori',
  '島根県':'Shimane',
  '岡山県':'Okayama',
  '広島県':'Hiroshima',
  '山口県':'Yamaguchi',
  '徳島県':'Tokushima',
  '香川県':'Kagawa',
  '愛媛県':'Ehime',
  '高知県':'Kochi',
  '福岡県':'Fukuoka',
  '佐賀県':'Saga',
  '長崎県':'Nagasaki',
  '熊本県':'Kumamoto',
  '大分県':'Oita',
  '宮崎県':'Miyazaki',
  '鹿児島県':'Kagoshima',
  '沖縄県':'Okinawa',
  '海外':'Outside Japan'
};
function prefLabel(p){
  if(!p)return '';
  if(ytGetLang()==='ja')return p;
  return PREF_LABEL_EN[p]||p;
}

// プロフィール画像の読み込み処理。
// ・jpg / jpeg / png / webp のみ対応
// ・8MBを超える画像はエラー（日本語メッセージ）
// ・中央を正方形にトリミング → 256pxに縮小 → JPEGに圧縮（丸型アイコン用）
const AVATAR_MAX_BYTES=8*1024*1024;
const AVATAR_TYPES=['image/jpeg','image/png','image/webp'];
function readAvatarFile(file){
  return new Promise((resolve,reject)=>{
    if(!file){resolve(null);return;}
    if(!file.type||!AVATAR_TYPES.includes(file.type)){reject(new Error(t('photo.typeErr')));return;}
    if(file.size>AVATAR_MAX_BYTES){reject(new Error(t('photo.tooBig')));return;}
    const reader=new FileReader();
    reader.onload=()=>{
      const img=new Image();
      img.onload=()=>{
        try{
          // 中央を正方形に切り出す
          const side=Math.min(img.width,img.height);
          const sx=Math.round((img.width-side)/2);
          const sy=Math.round((img.height-side)/2);
          const out=256; // アイコン用なので256pxで十分（容量も小さくなる）
          const canvas=document.createElement('canvas');
          canvas.width=out;canvas.height=out;
          const ctx=canvas.getContext('2d');
          ctx.drawImage(img,sx,sy,side,side,0,0,out,out);
          resolve(canvas.toDataURL('image/jpeg',0.85));
        }catch(e){reject(new Error(t('photo.readErr')));}
      };
      img.onerror=()=>reject(new Error(t('photo.readErr')));
      img.src=reader.result;
    };
    reader.onerror=()=>reject(new Error(t('photo.readErr2')));
    reader.readAsDataURL(file);
  });
}

// dataURL → Blob 変換（Supabase Storageアップロード用）
function dataUrlToBlob(dataUrl){
  const [head,body]=dataUrl.split(',');
  const mime=(head.match(/data:(.*?);/)||[])[1]||'image/jpeg';
  const bin=atob(body);
  const arr=new Uint8Array(bin.length);
  for(let i=0;i<bin.length;i++)arr[i]=bin.charCodeAt(i);
  return new Blob([arr],{type:mime});
}

/* v51.4.7: Private avatars; authenticated downloads and viewer-scoped caches. */
const AVATAR_BUCKET='avatars';
const AVATAR_UUID='[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}';
const AVATAR_REF_RE=new RegExp('^avatars/('+AVATAR_UUID+')/avatar\\.jpg(?:\\?v=([0-9]{1,16}))?$');
const AVATAR_CACHE_MS=5*60*1000;        // 取得できた画像を使い回す時間（過ぎたら RLS で再判定）
const AVATAR_FAIL_MS=10*60*1000;        // 取得できなかった画像を再試行しない時間
const AVATAR_BLOBS={};                  // key -> {url, exp}（メモリ上だけ）
const AVATAR_FAILS={};                  // key -> 再試行してよい時刻
const AVATAR_PENDING={};                // key -> Promise（同じ画像の同時取得をまとめる）
/* 【v51.4.7追加修正】キャッシュは「見ている人（ログイン中のユーザー）」ごと。
   key は「閲覧者ID#画像パス|版」。閲覧者が変わったら（ログアウト・別ユーザーでログイン）全部捨てる。 */
const AVATAR_STATE={viewer:null,gen:0,listeners:new Set()};
function avatarResetCache(viewer){
  const v=viewer||null;
  if(v===AVATAR_STATE.viewer)return;
  AVATAR_STATE.viewer=v; AVATAR_STATE.gen++;
  Object.keys(AVATAR_BLOBS).forEach(k=>{ try{URL.revokeObjectURL(AVATAR_BLOBS[k].url);}catch(_){} delete AVATAR_BLOBS[k]; });
  Object.keys(AVATAR_FAILS).forEach(k=>{ delete AVATAR_FAILS[k]; });
  Object.keys(AVATAR_PENDING).forEach(k=>{ delete AVATAR_PENDING[k]; });
  AVATAR_STATE.listeners.forEach(fn=>{ try{fn();}catch(_){} });   // 表示中の画像を外して取り直させる
}
/* avatar_url の値から Storage 上のパスを取り出す。対象外の値は null。 */
function avatarRefFromValue(v){
  if(typeof v!=='string'||!v)return null;
  let m=v.match(AVATAR_REF_RE);
  if(!m){
    const pre=SUPABASE_URL+'/storage/v1/object/public/avatars/';
    if(v.indexOf(pre)!==0)return null;
    m=('avatars/'+v.slice(pre.length)).match(AVATAR_REF_RE);
    if(!m)return null;
  }
  return {path:m[1]+'/avatar.jpg', uid:m[1], key:m[1]+'/avatar.jpg|'+(m[2]||'')};
}
/* 画像本体を取得する。戻り値 {url, exp}：url は blob URL（取得できなければ null＝既定アイコン）、
   exp はこの結果を使ってよい期限（成功＝キャッシュ期限、失敗＝再試行してよい時刻）。 */
async function loadAvatarEntry(value){
  const ref=avatarRefFromValue(value);
  if(!ref||!supabaseClient)return {url:null,exp:0};
  // 閲覧者は「ダウンロードに使われるセッション」と同じものから決める
  let viewer=null;
  try{ const {data}=await supabaseClient.auth.getSession(); viewer=(data&&data.session&&data.session.user&&data.session.user.id)||null; }catch(_){}
  avatarResetCache(viewer);
  if(!viewer)return {url:null,exp:0};                     // 未ログインでは取得しない
  const gen=AVATAR_STATE.gen;
  const key=viewer+'#'+ref.key;
  const now=Date.now();
  const hit=AVATAR_BLOBS[key];
  if(hit&&hit.exp>now)return {url:hit.url,exp:hit.exp};
  if(AVATAR_FAILS[key]&&AVATAR_FAILS[key]>now)return {url:null,exp:AVATAR_FAILS[key]};
  if(AVATAR_PENDING[key])return AVATAR_PENDING[key];
  const job=(async()=>{
    try{
      const {data,error}=await supabaseClient.storage.from(AVATAR_BUCKET).download(ref.path,{cacheNonce:Date.now()+'-'+Math.random().toString(36).slice(2)},{cache:'no-store'});
      if(error||!data)throw error||new Error('no data');
      if(gen!==AVATAR_STATE.gen)return {url:null,exp:0};    // 取得中に閲覧者が変わった → 破棄
      if(hit&&hit.url){ try{URL.revokeObjectURL(hit.url);}catch(_){} }
      const url=URL.createObjectURL(data);
      const exp=Date.now()+AVATAR_CACHE_MS;
      AVATAR_BLOBS[key]={url,exp};
      delete AVATAR_FAILS[key];
      return {url,exp};
    }catch(e){
      if(gen!==AVATAR_STATE.gen)return {url:null,exp:0};
      if(hit&&hit.url){ try{URL.revokeObjectURL(hit.url);}catch(_){} }
      delete AVATAR_BLOBS[key];
      const exp=Date.now()+AVATAR_FAIL_MS;
      AVATAR_FAILS[key]=exp;
      return {url:null,exp};
    }finally{ if(gen===AVATAR_STATE.gen)delete AVATAR_PENDING[key]; }
  })();
  AVATAR_PENDING[key]=job;
  return job;
}
async function loadAvatarSrc(value){ return (await loadAvatarEntry(value)).url; }
/* 端末の画像として出すのは端末内の data:image / blob: だけ。外部URL（旧版のGoogle画像など）は読み込まず既定アイコン。値は消さない */
function ytSafeLocalImg(v){return (typeof v==='string'&&/^(data:image\/|blob:)/.test(v))?v:null;}
function selfAvatarLocal(user){return user?ytSafeLocalImg(user.avatar):null;}
/* 表示用フック。local（本人の端末画像）があればそれを優先し、通信しない。
   【v51.4.7追加修正】表示中も、結果の期限（成功＝キャッシュ期限／失敗＝再試行時刻）が来たら取り直す。
   非公開に切り替わっていれば、その時点で画像を外して既定アイコンにする。
   初回表示でキャッシュを同期的に読まない（閲覧者の確認前に別の人のキャッシュを出さないため）。 */
function useAvatarSrc(value,local){
  local=ytSafeLocalImg(local);
  const ref=local?null:avatarRefFromValue(value);
  const [src,setSrc]=useState(null);
  const [tick,setTick]=useState(0);
  useEffect(()=>{
    const onReset=()=>{ setSrc(null); setTick(n=>n+1); };
    AVATAR_STATE.listeners.add(onReset);
    return()=>{ AVATAR_STATE.listeners.delete(onReset); };
  },[]);
  useEffect(()=>{
    if(local||!ref){setSrc(null);return;}
    let alive=true, timer=null;
    loadAvatarEntry(value).then(r=>{
      if(!alive)return;
      setSrc(r.url);
      if(r.exp>0)timer=setTimeout(()=>{ if(alive)setTick(n=>n+1); },Math.max(1000,r.exp-Date.now()+50));
    });
    return()=>{alive=false; if(timer)clearTimeout(timer);};
  },[value,local,tick]);
  return local||src||null;
}
/* 繰り返し表示（一覧）用の小さな部品。取得できなければ fallback を表示する。 */
function SnsAvatar({value,local,className,style,fallback}){
  const src=useAvatarSrc(value,local);
  return src?<img src={src} className={className} style={style} alt=""/>:fallback;
}

// プロフィール画像をSupabase Storage（avatarsバケット）へアップロードする。
// バケット未作成・未ログイン時は null を返し、アプリ側はローカル画像(dataURL)で動き続ける。
// 【v51.4.7】公開URLは取得・保存しない。戻り値は参照「avatars/{uid}/avatar.jpg?v=時刻」。
async function uploadAvatarToSupabase(userId,dataUrl){
  try{
    if(!supabaseClient||!userId||userId==='guest'||!dataUrl)return null;
    const blob=dataUrlToBlob(dataUrl);
    const path=`${userId}/avatar.jpg`; // 本人フォルダ配下のみ書き込み可（RLSで制限）
    const {error}=await supabaseClient.storage.from(AVATAR_BUCKET).upload(path,blob,{upsert:true,contentType:'image/jpeg',cacheControl:'0'});
    if(error)return null;
    const ref=`avatars/${path}?v=${Date.now()}`;
    return avatarRefFromValue(ref)?ref:null;
  }catch(e){return null;}
}
/* 【v51.4.7】プロフィール画像の削除。Storage のファイルも消す（参照を外すだけにしない）。
   成功（ファイルが元から無い場合を含む）なら true。失敗なら false（呼び出し元は保存を中止する）。 */
async function removeAvatarFromSupabase(userId){
  try{
    if(!supabaseClient||!userId||userId==='guest')return true;
    const path=`${userId}/avatar.jpg`;
    const {error}=await supabaseClient.storage.from(AVATAR_BUCKET).remove([path]);
    if(error)return false;
    Object.keys(AVATAR_BLOBS).forEach(k=>{ if(k.indexOf('#'+path+'|')>=0){ try{URL.revokeObjectURL(AVATAR_BLOBS[k].url);}catch(_){} delete AVATAR_BLOBS[k]; } });
    return true;
  }catch(e){return false;}
}
// プロフィールをSupabaseのprofilesテーブルへ保存する処理は snsEnsureProfile(full) にまとめた（保存を待って結果を見る）



const SNS_PAGE_SIZE=30;              // タイムライン1ページの件数
const SNS_POST_MAX=300;              // 投稿本文の上限(DBのCHECKと同じ)
const SNS_COMMENT_MAX=200;           // コメントの上限(DBのCHECKと同じ)


const SNS_POST_COLS='id,user_id,body,activity_type,created_at';
const SNS_POST_COLS_IMG=SNS_POST_COLS+',image_path';
let   SNS_HAS_IMAGE_COL=true;
const SNS_IMG_BUCKET='post-images';
const SNS_IMG_TYPES=['image/jpeg','image/png','image/webp'];   // SVG・GIF・HEIC等は受け付けない
const SNS_IMG_ACCEPT=SNS_IMG_TYPES.join(',');
const SNS_IMG_MAX_INPUT=20*1024*1024;   // 選べる元画像の上限（20MB）
const SNS_IMG_MAX_PIXELS=60000000;      // 元画像の画素数の上限（6000万画素）
const SNS_IMG_MAX_EDGE=1600;            // 送る画像の長辺
const SNS_IMG_TARGET_BYTES=1500000;     // これを超えたら画質を下げて作り直す
const SNS_IMG_MAX_UPLOAD=3*1024*1024;   // 送る画像の上限（バケットの上限と同じ3MB）
const SNS_IMG_URL_TTL=3600;             // 署名URLの有効期間（秒）
const SNS_IMG_PATH_RE=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.jpg$/;
const SNS_IMG_URLS={};                  // path -> {url, exp}（メモリ上だけ。保存キーは増やさない）
/* 同じ運動記録の二重投稿防止（メモリ上だけ。送信中／送信済み） */
const SNS_REPORT_POSTING=new Set();
const SNS_REPORT_POSTED=new Set();

function snsIsMissingImageCol(e){
  const code=String((e&&e.code)||''); const msg=String((e&&e.message)||'');
  return code==='42703'||code==='PGRST204'||/image_path/i.test(msg);
}
/* build(cols) は select(cols) を含むクエリを返す関数。image_path 列が無い環境では従来の列で読み直す */
async function snsSelectPosts(build){
  if(SNS_HAS_IMAGE_COL){
    const r=await build(SNS_POST_COLS_IMG);
    if(!r.error||!snsIsMissingImageCol(r.error))return r;
    SNS_HAS_IMAGE_COL=false;
    try{ console.warn('[sns] posts.image_path がまだ無いため、写真なしで表示します'); }catch(_){}
  }
  return await build(SNS_POST_COLS);
}
function snsIsOwnImagePath(uid,path){
  return !!(uid&&typeof path==='string'&&SNS_IMG_PATH_RE.test(path)&&path.indexOf(uid+'/')===0);
}
function snsSafeImgUrl(u){
  return typeof u==='string'&&u.indexOf(SUPABASE_URL+'/storage/v1/')===0;
}
function snsRandomId(){
  try{ if(window.crypto&&crypto.randomUUID)return crypto.randomUUID(); }catch(e){}
  const a=new Uint8Array(16); crypto.getRandomValues(a);
  a[6]=(a[6]&0x0f)|0x40; a[8]=(a[8]&0x3f)|0x80;
  const h=Array.from(a,x=>x.toString(16).padStart(2,'0')).join('');
  return `${h.slice(0,8)}-${h.slice(8,12)}-${h.slice(12,16)}-${h.slice(16,20)}-${h.slice(20)}`;
}
/* ファイル先頭のバイトで本当に jpg / png / webp かを確かめる（拡張子のすり替え対策） */
function snsSniffImage(file){
  return new Promise(resolve=>{
    try{
      const r=new FileReader();
      r.onload=()=>{
        const b=new Uint8Array(r.result||new ArrayBuffer(0));
        const at=(i,str)=>str.split('').every((c,k)=>b[i+k]===c.charCodeAt(0));
        if(b[0]===0xFF&&b[1]===0xD8&&b[2]===0xFF)return resolve('image/jpeg');
        if(b[0]===0x89&&at(1,'PNG'))return resolve('image/png');
        if(at(0,'RIFF')&&at(8,'WEBP'))return resolve('image/webp');
        resolve(null);
      };
      r.onerror=()=>resolve(null);
      r.readAsArrayBuffer(file.slice(0,16));
    }catch(e){resolve(null);}
  });
}
/* 画像を長辺1600px以下のJPEGに作り直す。src は blob: か data: のURL */
function snsEncodeImage(src){
  return new Promise((resolve,reject)=>{
    const img=new Image();
    img.onload=()=>{
      try{
        const w=img.naturalWidth||img.width, h=img.naturalHeight||img.height;
        if(!w||!h){reject(new Error(t('sns.photoLoadErr')));return;}
        if(w*h>SNS_IMG_MAX_PIXELS){reject(new Error(t('sns.photoTooBig')));return;}
        const k=Math.min(1,SNS_IMG_MAX_EDGE/Math.max(w,h));
        const cw=Math.max(1,Math.round(w*k)), ch=Math.max(1,Math.round(h*k));
        const c=document.createElement('canvas'); c.width=cw; c.height=ch;
        const ctx=c.getContext('2d');
        ctx.fillStyle='#ffffff'; ctx.fillRect(0,0,cw,ch);   // 透過PNGの背景を白にする
        ctx.drawImage(img,0,0,cw,ch);
        const tryQ=(qs)=>{
          c.toBlob(b=>{
            if(!b){reject(new Error(t('sns.photoLoadErr')));return;}
            if(b.size>SNS_IMG_TARGET_BYTES&&qs.length>1){tryQ(qs.slice(1));return;}
            if(b.size>SNS_IMG_MAX_UPLOAD){reject(new Error(t('sns.photoTooBig')));return;}
            resolve({blob:b,w:cw,h:ch});
          },'image/jpeg',qs[0]);
        };
        tryQ([0.85,0.75,0.65]);
      }catch(e){reject(new Error(t('sns.photoLoadErr')));}
    };
    img.onerror=()=>reject(new Error(t('sns.photoLoadErr')));
    img.src=src;
  });
}
/* タイムラインで選んだファイル → 送信用の画像 */
async function snsPrepareImageFromFile(file){
  if(!file)throw new Error(t('sns.photoLoadErr'));
  if(!SNS_IMG_TYPES.includes(String(file.type||'').toLowerCase()))throw new Error(t('sns.photoTypeErr'));
  if(!file.size||file.size>SNS_IMG_MAX_INPUT)throw new Error(t('sns.photoTooBig'));
  const real=await snsSniffImage(file);
  if(!real||!SNS_IMG_TYPES.includes(real))throw new Error(t('sns.photoTypeErr'));
  const src=URL.createObjectURL(file);
  try{
    const out=await snsEncodeImage(src);
    return {...out,previewUrl:URL.createObjectURL(out.blob)};
  }finally{ try{URL.revokeObjectURL(src);}catch(e){} }
}
/* 運動記録に保存済みの写真(dataURL) → 送信用の画像 */
async function snsPrepareImageFromDataUrl(dataUrl){
  if(typeof dataUrl!=='string'||!/^data:image\/(jpeg|png|webp);base64,/i.test(dataUrl))throw new Error(t('sns.photoTypeErr'));
  return await snsEncodeImage(dataUrl);
}
async function snsUploadPostImage(uid,blob){
  if(!blob||blob.type!=='image/jpeg'||blob.size>SNS_IMG_MAX_UPLOAD)throw new Error('invalid image');
  const path=`${uid}/${snsRandomId()}.jpg`;
  const {error}=await supabaseClient.storage.from(SNS_IMG_BUCKET)
    .upload(path,blob,{contentType:'image/jpeg',upsert:false,cacheControl:'3600'});
  if(error)throw error;
  return path;
}
/* 自分の画像だけを消す。失敗しても呼び出し元の処理は止めない（戻り値で分かる） */
async function snsRemovePostImage(uid,path){
  if(!supabaseClient||!snsIsOwnImagePath(uid,path))return false;
  try{
    const {error}=await supabaseClient.storage.from(SNS_IMG_BUCKET).remove([path]);
    if(error)throw error;
    delete SNS_IMG_URLS[path];
    return true;
  }catch(e){ try{console.warn('[sns] image remove',e);}catch(_){} return false; }
}
/* まとめて署名URLを発行してメモリに置く（見る権限の無い画像はURLが発行されない） */
async function snsSignImagePaths(paths){
  if(!supabaseClient)return;
  const now=Date.now();
  const need=[...new Set((paths||[]).filter(p=>SNS_IMG_PATH_RE.test(p||'')))]
    .filter(p=>!(SNS_IMG_URLS[p]&&SNS_IMG_URLS[p].exp>now+60000));
  if(!need.length)return;
  try{
    const {data,error}=await supabaseClient.storage.from(SNS_IMG_BUCKET).createSignedUrls(need,SNS_IMG_URL_TTL);
    if(error)throw error;
    (data||[]).forEach(d=>{
      if(d&&!d.error&&d.path&&snsSafeImgUrl(d.signedUrl))
        SNS_IMG_URLS[d.path]={url:d.signedUrl,exp:now+SNS_IMG_URL_TTL*1000};
    });
  }catch(e){ try{console.warn('[sns] image url',e);}catch(_){} }
}

/* Supabaseのエラーを、ユーザーに見せる短い日本語へ変換する。
   原因の詳細はコンソールにだけ出す(画面には出さない)。 */
function snsErrMsg(e,fallback){
  try{ if(e)console.warn('[sns]',e); }catch(_){}
  const code=(e&&(e.code||e.status))||'';
  const msg=String((e&&e.message)||'');
  if(!supabaseClient)return t('sns.errConnect');
  if(code==='42P01'||/relation .* does not exist|Could not find the table/i.test(msg))
    return t('sns.errSetup');
  if(code==='42501'||/row-level security|permission denied/i.test(msg))
    return t('sns.errDenied');
  if(code==='23505'||/duplicate key/i.test(msg))
    return t('sns.errDup');
  if(/Failed to fetch|NetworkError|network/i.test(msg))
    return t('sns.errConnect');
  return fallback||t('sns.loadErr');
}
const snsOk =(data)=>({data,error:null});
const snsNg =(e,fb)=>({data:null,error:snsErrMsg(e,fb)});
/* ログインしていない(体験版)ときの共通の返し方 */
const SNS_NEED_LOGIN=()=>t('sns.needLogin')+'🐼';
function snsGuard(uid){
  if(!supabaseClient)return t('sns.errConnect');
  if(!uid||uid==='guest')return SNS_NEED_LOGIN();
  return null;
}


// Own profile row for a device without one: {row} (row may be null) once read, null when the read failed.
async function ytLoadOwnProfile(uid){
  try{const {data,error}=await supabaseClient.from('profiles').select('nickname,hitokoto,intro,avatar_url,fav_acts,pace,region,is_public').eq('id',uid).maybeSingle();
    return error?null:{row:data||null};}catch(e){return null;}
}
// A server row wins, cleared values too. ytGuess 'absent': read, no nickname, insert-only; other truthy: unread, send nothing.
function ytMergeOwnProfile(u,p){
  if(!p)return {...u,ytGuess:'absent'};
  const has=v=>typeof v==='string'&&!!v.trim(),url=p.avatar_url||null;
  const n={...u,name:has(p.nickname)?p.nickname.slice(0,20):u.name,bio:p.hitokoto||'',intro:p.intro||'',
    avatar:url&&url===u.avatarUrl?u.avatar:null,avatarUrl:url,favActs:Array.isArray(p.fav_acts)?p.fav_acts:[],
    pace:p.pace||null,region:p.region||null,isPublic:p.is_public!==false,ytGuess:'absent'};
  if(has(p.nickname))delete n.ytGuess;
  return n;
}
let YT_PROFILE_READ=0;   // newest read-back only
async function snsEnsureProfile(uid,user,opts){
  const g=snsGuard(uid); if(g)return {data:null,error:g};
  const full=!!(opts&&opts.full);
  try{
    const row={id:uid,updated_at:new Date().toISOString()};
    const put=(key,val,max)=>{
      const v=(val===null||val===undefined)?null:String(val).slice(0,max);
      if(full){row[key]=v;return;}
      if(v&&v.trim())row[key]=v;      // 中身があるときだけ書く（空で上書きしない）
    };
    const guess=!full&&user&&user.ytGuess;
    if(guess&&guess!=='absent')return snsOk(true);   // own row not read yet: never create or overwrite it
    if(user){
      put('nickname',user.name,40);
      put('hitokoto',user.bio,60);
      put('intro',user.intro,300);
      if(full||user.avatarUrl)row.avatar_url=user.avatarUrl||null;
      if(full||user.region)row.region=user.region||null;   // 都道府県まで。任意
      if(full){row.fav_acts=user.favActs||[];row.pace=user.pace||null;row.is_public=user.isPublic!==false;}
    }
    const {error}=await supabaseClient.from('profiles').upsert(row,guess?{onConflict:'id',ignoreDuplicates:true}:undefined);
    if(error)throw error;
    return snsOk(true);
  }catch(e){return snsNg(e,t('sns.errProfile'));}
}


let SNS_HAS_PUBLIC_VIEW=true;
let SNS_HAS_FOLLOW_RPC=true;
function snsIsMissingRelation(e){
  const code=String((e&&e.code)||''); const msg=String((e&&e.message)||'');
  return code==='42P01'||code==='PGRST205'||/relation .* does not exist|Could not find the table/i.test(msg);
}
function snsIsMissingFunction(e){
  const code=String((e&&e.code)||''); const msg=String((e&&e.message)||'');
  return code==='42883'||code==='PGRST202'||/Could not find the function|function .* does not exist/i.test(msg);
}
/* 表示に必要な最小情報（名前・アイコン）だけを、人数分まとめて取る */
async function snsFetchPublicProfiles(ids){
  const out={};
  const list=[...new Set((ids||[]).filter(Boolean))];
  if(!list.length||!supabaseClient)return out;
  if(SNS_HAS_PUBLIC_VIEW){
    const r=await supabaseClient.from('public_profiles').select('id,nickname,avatar_url').in('id',list);
    if(!r.error){ (r.data||[]).forEach(x=>{out[x.id]=x;}); return out; }
    if(!snsIsMissingRelation(r.error)){ try{console.warn('[sns] public_profiles',r.error);}catch(_){} return out; }
    SNS_HAS_PUBLIC_VIEW=false;
    try{ console.warn('[sns] public_profiles がまだ無いため profiles から取得します'); }catch(_){}
  }
  const r2=await supabaseClient.from('profiles').select('id,nickname,avatar_url').in('id',list);
  (r2.data||[]).forEach(x=>{out[x.id]=x;});
  return out;
}
/* フォロー数・フォロワー数（件数だけ。誰がフォローしているかは取得しない） */
async function snsFetchFollowCounts(uid,targetId){
  if(SNS_HAS_FOLLOW_RPC){
    try{
      const {data,error}=await supabaseClient.rpc('yt_follow_counts',{target:targetId});
      if(error)throw error;
      const row=Array.isArray(data)?data[0]:data;
      return {following:(row&&row.following_count)||0, followers:(row&&row.followers_count)||0};
    }catch(e){
      if(!snsIsMissingFunction(e)){ try{console.warn('[sns] follow counts',e);}catch(_){} return {following:0,followers:0}; }
      SNS_HAS_FOLLOW_RPC=false;
      try{ console.warn('[sns] yt_follow_counts がまだ無いため follows を直接数えます'); }catch(_){}
    }
  }
  const H={count:'exact',head:true};
  const [fo,fw]=await Promise.all([
    supabaseClient.from('follows').select('follower_id',H).eq('follower_id',targetId),
    supabaseClient.from('follows').select('following_id',H).eq('following_id',targetId)
  ]);
  return {following:fo.count||0, followers:fw.count||0};
}

async function snsFetchProfile(uid,targetId){
  const g=snsGuard(uid); if(g)return {data:null,error:g};
  try{
    const {data,error}=await supabaseClient.from('profiles')
      .select('id,nickname,avatar_url,intro,hitokoto,region,created_at')
      .eq('id',targetId).maybeSingle();
    if(error)throw error;
    if(data)return snsOk(data);
    /* 【v51.4】非公開アカウントの詳細は取得できない。名前とアイコンだけ表示する */
    const min=await snsFetchPublicProfiles([targetId]);
    return snsOk(min[targetId]||null);
  }catch(e){return snsNg(e,t('sns.errProfileRead'));}
}

/* 投稿数・フォロー数・フォロワー数。3つまとめて数える。 */
async function snsFetchUserCounts(uid,targetId){
  const g=snsGuard(uid); if(g)return {data:null,error:g};
  try{
    const H={count:'exact',head:true};
    /* 【v51.4】フォロー数は件数だけを返す関数から取る（行そのものは本人しか読めない） */
    const [p,f]=await Promise.all([
      supabaseClient.from('posts').select('id',H).eq('user_id',targetId).eq('is_deleted',false),
      snsFetchFollowCounts(uid,targetId)
    ]);
    if(p.error)throw p.error;
    return snsOk({posts:p.count||0, following:f.following, followers:f.followers});
  }catch(e){return snsNg(e,t('sns.errCount'));}
}


async function snsFetchTimeline(uid,mode){
  const g=snsGuard(uid); if(g)return {data:null,error:g};
  try{
    await snsLoadBlocks(uid);   // 【v50】ブロック中の人を除外するため先に読む
    let userIds=null;
    if(mode==='following'){
      const f=await supabaseClient.from('follows').select('following_id').eq('follower_id',uid);
      if(f.error)throw f.error;
      userIds=(f.data||[]).map(r=>r.following_id).filter(id=>!snsIsBlockedId(id)); // 【v50】ブロック中は除く
      if(!userIds.length)return snsOk({posts:[],profiles:{},empty:'following'});
    }
    /* 【v51.2】image_path も読む（列が無い環境では従来の列だけで読み直す） */
    const {data:posts,error}=await snsSelectPosts(cols=>{
      let q=supabaseClient.from('posts')
        .select(cols)
        .eq('is_deleted',false)
        .order('created_at',{ascending:false})
        .limit(SNS_PAGE_SIZE);
      if(userIds)q=q.in('user_id',userIds);
      return q;
    });
    if(error)throw error;
    /* 【v50】ブロック中のユーザーの投稿は表示しない（自分の画面からだけ消える） */
    const list=(posts||[]).filter(p=>!snsIsBlockedId(p.user_id));
    if(!list.length)return snsOk({posts:[],profiles:{},empty:mode});
    const extra=await snsFetchPostExtras(uid,list);
    return snsOk({posts:list,...extra});
  }catch(e){return snsNg(e,'タイムラインを読めなかったみたい🐼');}
}

/* 投稿一覧に付ける「投稿者・リアクション・コメント数」をまとめて取る。
   投稿ページ(最大30件)ぶんだけをまとめて引くので、N+1にならない。 */
async function snsFetchPostExtras(uid,list){
  const ids=list.map(p=>p.id);
  const authorIds=[...new Set(list.map(p=>p.user_id))];
  const [pf,rx,cm]=await Promise.all([
    supabaseClient.from('profiles').select('id,nickname,avatar_url,region').in('id',authorIds),
    supabaseClient.from('post_reactions').select('post_id,user_id,reaction_type').in('post_id',ids),
    supabaseClient.from('comments').select('post_id').in('post_id',ids).eq('is_deleted',false),
    /* 【v51.2】写真つき投稿の署名URLを1回でまとめて発行（失敗しても投稿は表示する） */
    snsSignImagePaths(list.map(p=>p.image_path).filter(Boolean))
  ]);
  const profiles={};
  (pf.data||[]).forEach(r=>{profiles[r.id]=r;});
  const reactions={};   // postId -> {type:{count,mine}}
  (rx.data||[]).forEach(r=>{
    const m=reactions[r.post_id]||(reactions[r.post_id]={});
    const c=m[r.reaction_type]||(m[r.reaction_type]={count:0,mine:false});
    c.count++; if(r.user_id===uid)c.mine=true;
  });
  const commentCounts={};
  (cm.data||[]).forEach(r=>{commentCounts[r.post_id]=(commentCounts[r.post_id]||0)+1;});
  return {profiles,reactions,commentCounts};
}

/* あるユーザーの投稿一覧（プロフィール画面用） */
async function snsFetchUserPosts(uid,targetId){
  const g=snsGuard(uid); if(g)return {data:null,error:g};
  try{
    /* 【v51.2】image_path も読む（列が無い環境では従来の列だけで読み直す） */
    const {data,error}=await snsSelectPosts(cols=>supabaseClient.from('posts')
      .select(cols)
      .eq('user_id',targetId).eq('is_deleted',false)
      .order('created_at',{ascending:false}).limit(SNS_PAGE_SIZE));
    if(error)throw error;
    const list=data||[];
    if(!list.length)return snsOk({posts:[],profiles:{},reactions:{},commentCounts:{}});
    const extra=await snsFetchPostExtras(uid,list);
    return snsOk({posts:list,...extra});
  }catch(e){return snsNg(e,'投稿を読めなかったみたい🐼');}
}

/* ── 投稿 ───
   user_id はクライアントから渡すが、RLSの with check (user_id = auth.uid())
   により、他人になりすました投稿はサーバー側で必ず弾かれる。 */
async function snsCreatePost(uid,{body,activityType,imageBlob},user){
  const g=snsGuard(uid); if(g)return {data:null,error:(g===SNS_NEED_LOGIN?t('sns.needLoginPost'):g)};
  const text=String(body||'').trim().slice(0,SNS_POST_MAX);
  if(!text&&!activityType)return {data:null,error:t('sns.needText')};
  /* 【v50.1新規追加】明白に危険な表現はDBへ送らない（既存のtrim判定はそのまま） */
  if(snsHasDangerPhrase(text))return {data:null,error:t('safety.blocked')};
  let imagePath=null;   /* 【v51.2】 */
  try{
    const pr=await snsEnsureProfile(uid,user);   // プロフィール行が無いと外部キーで失敗するため
    if(pr.error)return {data:null,error:pr.error};
    /* 【v51.2】写真があるときは「写真を送る → 投稿を作る」の順。
       写真が送れなかったら投稿は作らない（写真なしの不完全な投稿を残さない）。 */
    if(imageBlob){
      try{ imagePath=await snsUploadPostImage(uid,imageBlob); }
      catch(e){
        try{ console.warn('[sns] image upload',e); }catch(_){}
        return {data:null,error:t('sns.photoUploadErr')};
      }
    }
    const row={user_id:uid,body:text,activity_type:activityType||null};
    if(imagePath)row.image_path=imagePath;
    const {data,error}=await supabaseClient.from('posts')
      .insert(row)
      .select(imagePath?SNS_POST_COLS_IMG:SNS_POST_COLS).single();
    if(error)throw error;
    return snsOk(data);
  }catch(e){
    /* 【v51.2】投稿の保存に失敗したら、先に送った写真を消して置き去りにしない */
    if(imagePath)await snsRemovePostImage(uid,imagePath);
    return snsNg(e,'投稿できなかったみたい🐼');
  }
}

/* 投稿の削除は物理削除ではなく is_deleted を立てる（ソフトデリート・§14）。 */
async function snsSoftDeletePost(uid,postId,imagePath){
  const g=snsGuard(uid); if(g)return {data:null,error:g};
  try{
    
    const own=snsIsOwnImagePath(uid,imagePath);
    if(own&&!(await snsRemovePostImage(uid,imagePath)))
      throw new Error('post image remove failed');
    const patch=own?{is_deleted:true,image_path:null}:{is_deleted:true};
    const {error}=await supabaseClient.from('posts')
      .update(patch).eq('id',postId).eq('user_id',uid);
    if(error)throw error;
    return snsOk(true);
  }catch(e){return snsNg(e,'削除できなかったみたい🐼');}
}

/* ── ゆるリアクション ───
   付ける/外すのトグル。同じ種類の連打はDBの主キー(post_id,user_id,reaction_type)
   で弾かれるので、二重に増えることはない。種類が違えば複数つけられる。 */
async function snsToggleReaction(uid,postId,type,turnOn,user){
  const g=snsGuard(uid); if(g)return {data:null,error:(g===SNS_NEED_LOGIN?t('sns.needLoginReact'):g)};
  try{
    if(turnOn){
      await snsEnsureProfile(uid,user);
      const {error}=await supabaseClient.from('post_reactions')
        .upsert({post_id:postId,user_id:uid,reaction_type:type},
                {onConflict:'post_id,user_id,reaction_type',ignoreDuplicates:true});
      if(error)throw error;
    }else{
      const {error}=await supabaseClient.from('post_reactions')
        .delete().eq('post_id',postId).eq('user_id',uid).eq('reaction_type',type);
      if(error)throw error;
    }
    return snsOk(true);
  }catch(e){return snsNg(e,'リアクションを送れなかったみたい🐼');}
}

/* ── コメント ───
   v43では返信ツリーなし（フラットな一覧）。 */
async function snsFetchComments(uid,postId){
  const g=snsGuard(uid); if(g)return {data:null,error:g};
  try{
    const {data,error}=await supabaseClient.from('comments')
      .select('id,post_id,user_id,body,created_at')
      .eq('post_id',postId).eq('is_deleted',false)
      .order('created_at',{ascending:true}).limit(100);
    if(error)throw error;
    /* 【v50】ブロック中のユーザーのコメントは表示しない */
    const list=(data||[]).filter(c=>!snsIsBlockedId(c.user_id));
    let profiles={};
    if(list.length){
      /* 【v51.4】非公開アカウントの人がコメントしていても名前が消えないようにする */
      profiles=await snsFetchPublicProfiles(list.map(c=>c.user_id));
    }
    return snsOk({comments:list,profiles});
  }catch(e){return snsNg(e,'コメントを読めなかったみたい🐼');}
}

async function snsAddComment(uid,postId,body,user){
  const g=snsGuard(uid); if(g)return {data:null,error:(g===SNS_NEED_LOGIN?t('sns.needLoginComment'):g)};
  const text=String(body||'').trim().slice(0,SNS_COMMENT_MAX);
  if(!text)return {data:null,error:t('sns.needComment')};
  /* 【v50.1新規追加】明白に危険な表現はDBへ送らない（既存のtrim判定はそのまま） */
  if(snsHasDangerPhrase(text))return {data:null,error:t('safety.blocked')};
  try{
    await snsEnsureProfile(uid,user);
    const {data,error}=await supabaseClient.from('comments')
      .insert({post_id:postId,user_id:uid,body:text})
      .select('id,post_id,user_id,body,created_at').single();
    if(error)throw error;
    return snsOk(data);
  }catch(e){return snsNg(e,'コメントを送れなかったみたい🐼');}
}

async function snsSoftDeleteComment(uid,commentId){
  const g=snsGuard(uid); if(g)return {data:null,error:g};
  try{
    const {error}=await supabaseClient.from('comments')
      .update({is_deleted:true}).eq('id',commentId).eq('user_id',uid);
    if(error)throw error;
    return snsOk(true);
  }catch(e){return snsNg(e,'削除できなかったみたい🐼');}
}

/* ── フォロー ───
   重複フォローは主キー、自分自身のフォローはCHECK制約とRLSで禁止済み。
   画面側でもボタンを出さないが、二重に防いでいる。 */
async function snsIsFollowing(uid,targetId){
  const g=snsGuard(uid); if(g)return {data:null,error:g};
  try{
    const {data,error}=await supabaseClient.from('follows')
      .select('follower_id').eq('follower_id',uid).eq('following_id',targetId).maybeSingle();
    if(error)throw error;
    return snsOk(!!data);
  }catch(e){return snsNg(e,'フォロー状態を読めなかったみたい🐼');}
}

async function snsSetFollow(uid,targetId,on,user){
  const g=snsGuard(uid); if(g)return {data:null,error:(g===SNS_NEED_LOGIN?t('sns.needLoginFollow'):g)};
  if(uid===targetId)return {data:null,error:t('sns.noSelfFollow')};
  try{
    if(on){
      await snsEnsureProfile(uid,user);
      const {error}=await supabaseClient.from('follows')
        .upsert({follower_id:uid,following_id:targetId},
                {onConflict:'follower_id,following_id',ignoreDuplicates:true});
      if(error)throw error;
    }else{
      const {error}=await supabaseClient.from('follows')
        .delete().eq('follower_id',uid).eq('following_id',targetId);
      if(error)throw error;
    }
    return snsOk(true);
  }catch(e){return snsNg(e,'フォローを更新できなかったみたい🐼');}
}



/* ブロック中のユーザーIDの一覧。タイムライン取得のたびに読み直す。
   Setはモジュール内に1つだけ持ち、描画側は snsIsBlockedId() で見るだけにする。 */
let YT_BLOCKED_IDS=new Set();
function snsIsBlockedId(id){ return YT_BLOCKED_IDS.has(String(id||'')); }
function snsBlockedCount(){ return YT_BLOCKED_IDS.size; }

/* ブロック一覧の読み込み。テーブルが無い環境ではブロック0件として続行する
   （SNSを壊さないため、ここではエラーを画面へ出さない）。 */
async function snsLoadBlocks(uid){
  if(!supabaseClient||!uid||uid==='guest'){ YT_BLOCKED_IDS=new Set(); return snsOk([]); }
  try{
    const {data,error}=await supabaseClient.from('blocks')
      .select('blocked_id').eq('blocker_id',uid);
    if(error)throw error;
    YT_BLOCKED_IDS=new Set((data||[]).map(r=>String(r.blocked_id)));
    return snsOk([...YT_BLOCKED_IDS]);
  }catch(e){
    try{ console.warn('[sns/blocks]',e); }catch(_){}
    YT_BLOCKED_IDS=new Set();
    return snsOk([]);   // ブロック未設定として続行（既存SNSを壊さない）
  }
}

/* ブロックしたユーザーのプロフィール（解除画面用） */
async function snsFetchBlockedProfiles(uid){
  const g=snsGuard(uid); if(g)return {data:null,error:g};
  try{
    const {data,error}=await supabaseClient.from('blocks')
      .select('blocked_id,created_at').eq('blocker_id',uid)
      .order('created_at',{ascending:false}).limit(200);
    if(error)throw error;
    const rows=data||[];
    if(!rows.length)return snsOk({rows:[],profiles:{}});
    /* 【v51.4】ブロックした相手が非公開アカウントでも名前を出せるようにする */
    const profiles=await snsFetchPublicProfiles(rows.map(r=>r.blocked_id));
    return snsOk({rows,profiles});
  }catch(e){return snsNg(e,t('legal.blockFail'));}
}

/* ブロックの追加 / 解除。
   追加のときは、あわせてフォロー関係も外す（§12）。
   ・自分→相手 のフォローは自分で削除できる
   ・相手→自分 のフォローはRLS上クライアントから削除できないため、
     削除は試みるだけ（0件でもエラーにしない）。相手の投稿は自分側で非表示になる。 */
async function snsSetBlock(uid,targetId,on,user){
  const g=snsGuard(uid); if(g)return {data:null,error:g};
  if(!targetId||uid===targetId)return {data:null,error:t('legal.blockFail')};
  try{
    if(on){
      await snsEnsureProfile(uid,user);
      const {error}=await supabaseClient.from('blocks')
        .upsert({blocker_id:uid,blocked_id:targetId},
                {onConflict:'blocker_id,blocked_id',ignoreDuplicates:true});
      if(error)throw error;
      /* フォロー関係の解除（失敗しても、ブロック自体は成立させる） */
      try{ await supabaseClient.from('follows').delete()
             .eq('follower_id',uid).eq('following_id',targetId); }catch(_){}
      try{ await supabaseClient.from('follows').delete()
             .eq('follower_id',targetId).eq('following_id',uid); }catch(_){}
      YT_BLOCKED_IDS.add(String(targetId));
    }else{
      const {error}=await supabaseClient.from('blocks')
        .delete().eq('blocker_id',uid).eq('blocked_id',targetId);
      if(error)throw error;
      YT_BLOCKED_IDS.delete(String(targetId));
    }
    return snsOk(true);
  }catch(e){return snsNg(e,t('legal.blockFail'));}
}

/* 通報の送信。
   ・reporter_user_id はDBの既定値 auth.uid() に任せてもよいが、
     RLSの with check と揃えるため明示的に渡す（他人の名義では書き込めない）
   ・同じ対象を2回通報した場合は unique index で弾かれる → 専用の文言を返す */
async function snsCreateReport(uid,{targetType,targetId,reason,note}){
  const g=snsGuard(uid); if(g)return {data:null,error:g};
  if(['post','comment','user'].indexOf(targetType)<0)return {data:null,error:t('legal.reportFail')};
  if(targetType==='user'&&String(targetId)===String(uid))return {data:null,error:t('legal.reportFail')};
  if(!targetId)return {data:null,error:t('legal.reportFail')};
  if(!REPORT_REASONS.some(r=>r.id===reason))return {data:null,error:t('legal.reportNeedReason')};
  try{
    const {error}=await supabaseClient.from('reports').insert({
      reporter_user_id:uid,
      target_type:targetType,
      target_id:targetId,
      reason:reason,
      note:String(note||'').trim().slice(0,500)||null
    });
    if(error)throw error;
    return snsOk(true);
  }catch(e){
    const code=(e&&(e.code||e.status))||'';
    const msg=String((e&&e.message)||'');
    if(code==='23505'||/duplicate key/i.test(msg))return {data:null,error:t(targetType==='user'?'legal.reportUserDup':'legal.reportDup')};
    return snsNg(e,t('legal.reportFail'));
  }
}



/* ── ① 連投防止 ───
   保存はメモリ上だけ。localStorage には新しいキーを増やさない。
   そのためページを再読み込みすれば必ず投稿できる状態に戻り、
   「異常な投稿不能状態」に陥ることがない。 */
const SNS_POST_COOLDOWN_MS=10000;      // 投稿：10秒
const SNS_COMMENT_COOLDOWN_MS=5000;    // コメント：5秒
const YT_LAST_SENT_AT={post:0,comment:0};
function snsCooldownLeft(kind){
  const wait=(kind==='comment')?SNS_COMMENT_COOLDOWN_MS:SNS_POST_COOLDOWN_MS;
  const last=YT_LAST_SENT_AT[kind]||0;
  if(!last)return 0;
  const passed=Date.now()-last;
  if(passed<0)return 0;                // 端末の時計が巻き戻ったときは止めない
  return Math.max(0,wait-passed);
}
/* 送信が「成功したときだけ」呼ぶ。失敗した投稿でクールダウンさせない。 */
function snsMarkSent(kind){ YT_LAST_SENT_AT[kind]=Date.now(); }


const SNS_DANGER_PATTERNS=[
  /* ── 日本語 ── */
  /殺してやる/,            // A（「殺された」「殺しにくる」は対象外）
  /殺すぞ/,                // A
  /ぶっ殺/,                // A
  /殺しに行/,              // A（「殺しにくる」は運動アプリの比喩なので対象外）
  /刺してやる/,            // A
  /刺しに行/,              // A
  /死ね(?![ばるま])/,      // B/C（「死ねば」「死ねる」「死ねます」は対象外）
  /死んでしまえ/,          // C
  /自殺しろ/,              // B
  /首を?[吊つ]れ/,         // B
  /手首を?切れ/,           // B
  /リストカットしろ/,      // B
  /飛び降りろ/,            // B
  /* ── English ── */
  /\bkill\s+your\s?self\b/i,        // B
  /\bkys\b/i,                        // B
  /\bgo\s+(and\s+)?die\b/i,          // C（"going to die" は \bgo\b に一致しない）
  /\byou\s+should\s+(just\s+)?die\b/i, // C
  /\bhang\s+your\s?self\b/i,        // B
  /\bcut\s+your\s?self\b/i,         // B
  /\bend\s+your\s+life\b/i,         // B
  /\bslit\s+your\s+wrists?\b/i,     // B
  /\bi\s+hope\s+you\s+die\b/i,      // C
  /\bstab\s+(you|him|her|them)\b/i   // A
  /* ※「This workout is killing me」「死ぬほどキツい」などは
       どのパターンにも一致しないので、通常の会話は妨げない。 */
];
function snsHasDangerPhrase(text){
  const str=String(text||'');
  if(!str)return false;
  for(let i=0;i<SNS_DANGER_PATTERNS.length;i++){
    if(SNS_DANGER_PATTERNS[i].test(str))return true;
  }
  return false;
}


function snsAutoPostBody(act){
  if(!act)return t('sns.autoPostFallback');
  if(act.id==='other')return t('sns.autoPostOther');
  /* 日本語は従来どおり label を使う。英語は post_en（無ければ label_en）を使う。 */
  const name=(ytGetLang()==='ja')?act.label:(act.post_en||act.label_en||act.label);
  return t('sns.autoPost',{act:name});
}


/* U1 の受付の応答（完了ではない。ok:true との組み合わせは拒否） */
function ytDelAccepted(d){return !!d&&d.ok===false&&d.accepted===true&&d.contract==='yt-deletion-v1'&&/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(String(d.job))&&['in_progress','awaiting_assurance','needs_retry','needs_operator'].includes(d.status);}
/* 旧い本番の完了の応答: 既知の手順が各1回（実行かスキップ）・決まった順・最後が auth.users(hard delete)・ほかの項目なし */
const YT_DEL_LEGACY_STEPS=[['storage:avatars',/^storage:avatars\(\d{1,6}\)$/],['storage:post-images',/^storage:post-images\(\d{1,6}\)$/],
  ['user_progress',/^user_progress$/],['app_events',/^app_events$/],['blocks',/^blocks:blocker$/],['reports',/^reports$/],
  ['profiles',/^profiles\(\+posts\/comments\/reactions\/follows cascade\)$/]];
function ytDelLegacyDone(d){
  if(!d||typeof d!=='object'||Array.isArray(d)||d.ok!==true)return false;
  if(Object.keys(d).some(k=>!['ok','deleted','skipped'].includes(k)))return false;
  const done=d.deleted,skip=d.skipped;
  if(!Array.isArray(done)||!Array.isArray(skip)||!done.every(x=>typeof x==='string')||!skip.every(x=>typeof x==='string'))return false;
  if(new Set(done).size!==done.length||new Set(skip).size!==skip.length)return false;
  if(done[done.length-1]!=='auth.users(hard delete)')return false;
  const rest=done.slice(0,-1),order=[];
  for(const [name,re] of YT_DEL_LEGACY_STEPS){
    const i=rest.findIndex(x=>re.test(x)),s=skip.includes(name);
    if((i>=0)===s)return false; // 実行とスキップの両方か、どちらもない
    if(i>=0)order.push(i);
    if(name==='blocks'){const j=rest.indexOf('blocks:blocked');if(j>=0){if(i<0||j!==i+1)return false;order.push(j);}}
  }
  if(order.length!==rest.length)return false; // 知らない手順
  for(let k=1;k<order.length;k++)if(order[k]<=order[k-1])return false;
  return skip.every(n=>YT_DEL_LEGACY_STEPS.some(([x])=>x===n));
}async function ytDeleteAccount(uid){
  if(!supabaseClient)return {data:null,error:t('legal.delFail')};
  if(!uid||uid==='guest')return {data:null,error:t('legal.delNeedLogin')};
  try{
    /* accepts: 理解できる応答の形（ない要求は処理の前に拒否される） */
    const {data,error}=await supabaseClient.functions.invoke('delete-account',{body:{accepts:['yt-deletion-v1','legacy-hard-delete']}});
    if(error)throw error;
    if(ytDelAccepted(data))return {data,pending:true}; // U1 の受付
    if(ytDelLegacyDone(data))return {data,done:true}; // 旧い本番の完了
    throw new Error((data&&data.error)||'delete not accepted');
  }catch(e){
    try{ console.error('[delete-account]',e); }catch(_){}
    return {data:null,error:t('legal.delFail')};
  }
}

/* 削除成功後に消す「そのユーザーに属する端末内の保存キー」。
   localStorage.clear() は絶対に使わない（他ユーザー・言語設定まで消してしまうため）。
   yurutore_language は残す（§22）。 */
function ytClearLocalDataForUser(uid){
  const id=uid||'guest';
  const keys=[
    'yurutore-v6-ios-'+id,
    'yurutore-v6-android-'+id,
    'yurutore_room_seen_unlocks_v1_'+id,
    'yurutore_panda_stats_v1_'+id,
    'yurutore_daily_visit_v1_'+id,
    'yurutore_room_talklog_v1',    // 旧・共通の会話ログ（v51.4.5以降は読み込まない。退会時は従来どおり削除）
    'yurutore_room_talklog_v1_'+id // 【v51.4.5】退会した本人の会話ログ（ユーザー別キー）
  ];
  keys.forEach(k=>{ try{ localStorage.removeItem(k); }catch(e){} });delete FURN_CACHE[id];
  try{ if(window.storage&&window.storage.remove){
    window.storage.remove('yurutore-v6-ios-'+id);
    window.storage.remove('yurutore-v6-android-'+id);
  } }catch(e){}
  /* セッション系（ウェルカム画面をもう一度出す） */
  try{ sessionStorage.removeItem('yurutore_welcome_seen_v13'); }catch(e){}
}


function ytResetGuestRoomIfFresh(s){
  try{
    const x=s||{};
    const empty=v=>!v||(Array.isArray(v)?v.length===0:Object.keys(v).length===0);
    if(!(empty(x.reports)&&empty(x.completedMissions)&&empty(x.missionHistory)&&!(x.pandaPoints>0)&&empty(x.pandaChats)&&empty(x.timeCapsules)))return;
    localStorage.removeItem(roomUnlockKey('guest'));delete FURN_CACHE.guest;
    localStorage.removeItem(pandaStatsKey('guest'));
    localStorage.removeItem(roomTalkLogKey('guest')); // 【v51.4.5】前回の体験版の会話ログも片付ける
  }catch(e){}
}

/* 表示用の小さなヘルパー */
function snsDisplayName(prof,fallback){
  const n=(prof&&prof.nickname||'').trim();
  return n||fallback||t('sns.friend');
}
function snsInitial(prof,fallback){
  const n=snsDisplayName(prof,fallback);
  return n.slice(0,1);
}
/* user_idから安定した色を作る（アバター未設定でも人ごとに色が変わる） */
function snsColorOf(id){
  const palette=['#5DCBA8','#6baed6','#fc8d62','#b39ddb','#f2a65a','#7fb069','#e8879b','#69b3c9'];
  return palette[fnv1a(String(id||''))%palette.length];
}
function snsTimeText(iso){
  try{
    const t=new Date(iso).getTime();
    if(!Number.isFinite(t))return '';
    return fmtM(Math.max(0,Math.floor((Date.now()-t)/60000)));
  }catch(e){return '';}
}
/* 【開発用】?debug=sns のときだけSNSの状態を画面隅に出す。本番UIには出さない。 */
function snsDebugOn(){
  try{return new URLSearchParams(window.location.search).get('debug')==='sns';}catch(e){return false;}
}

/* ═══ AI ═══ */
const FB={
  back:['戻ってきてくれてうれしい。やめなかった、それが一番だよ。','おかえり。また動けたのがえらい。'],
  streak:['続いてるね、その調子でゆるくいこう。','コツコツ動ける人、それで十分だよ。'],
  norm:['今日もちゃんと動けたの、いい感じだね。','その一歩が続く人は強いよ。'],
};
async function genPraise({aid,streak,ds,note}){
  return pickPraiseMessage(aid);
}

/* ═══ ユーティリティ ═══ */
const dk=ts=>{const d=new Date(ts);return`${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`};
const tk=()=>dk(Date.now());
function calcStreak(rs){
  if(!rs.length)return 0;
  const s=new Set(rs.map(r=>dk(r.ts)));
  let n=0,d=new Date();d.setHours(0,0,0,0);
  if(!s.has(dk(d))){d.setDate(d.getDate()-1);if(!s.has(dk(d)))return 0;}
  while(s.has(dk(d))){n++;d.setDate(d.getDate()-1);}
  return n;
}
const dSince=ts=>Math.floor((Date.now()-ts)/86400000);
const fmtM=m=>m<60?t('ui.minAgo',{n:m}):m<1440?t('ui.hourAgo',{n:Math.floor(m/60)}):t('ui.dayAgo',{n:Math.floor(m/1440)});
const fmtTs=ts=>fmtM(Math.floor((Date.now()-ts)/60000));

const monthKey=ts=>{const d=new Date(ts);return`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}`;};
const fmtDateJP=ts=>{const d=new Date(ts);return t('week.ymd',{y:d.getFullYear(),m:ytMonthName(d.getMonth()),d:d.getDate()});};
function rewardInfo(state,streak){
  const total=state.reports.length;
  if(streak>=100)return {rank:'legend',emoji:'👑',title:'王冠パンダ',title_en:'Crown Panjiro',label:'100日級の常連さん',label_en:'A 100-day regular',next:'次は365日の思い出づくり',color:'#f2c94c'};
  if(streak>=30)return {rank:'scarf',emoji:'🧣',title:'マフラーパンダ',title_en:'Scarf Panjiro',label:'30日継続のごほうび',label_en:'A reward for 30 days',next:'次は100日で王冠パンダ',color:'#ff8aa0'};
  if(streak>=7)return {rank:'cheek',emoji:'🌸',title:'ほっぺピンクパンダ',title_en:'Pink-cheeked Panjiro',label:'7日継続のごほうび',label_en:'A reward for 7 days',next:'次は30日でマフラー追加',color:'#ff9bb2'};
  if(total>=1)return {rank:'normal',emoji:'🐼',title:'ゆるいっぽパンダ',title_en:'YuruIppo Panjiro',label:'はじめの一歩達成',label_en:'First step done',next:'7日続くと、ほっぺがピンクに',color:'#4DB89E'};
  return {rank:'baby',emoji:'🥚',title:'たまごパンダ',title_en:'Egg Panjiro',label:'これから育つよ',label_en:'Growing from here',next:'最初の記録でパンダ誕生',color:'#9bb8b0'};
}
function plantInfo(streak,total){
  if(streak>=100||total>=150)return{emoji:'🌳',name:'ゆる大樹',msg:'長く続けた証。根っこがしっかり育ってるよ。'};
  if(streak>=30||total>=50)return{emoji:'🌸',name:'満開のゆる花',msg:'かなり育ってきたね。無理せず咲いてる感じが最高。'};
  if(streak>=7||total>=15)return{emoji:'🌷',name:'ゆる花',name_en:'In flower',msg:'つぼみから花へ。少しずつ生活に馴染んできたよ。',msg_en:'From bud to flower. It is settling into your days.'};
  if(total>=3)return{emoji:'🌱',name:'ゆる芽',name_en:'A sprout',msg:'ちゃんと芽が出てるよ。水やり感覚でゆるく続けよう。',msg_en:'A sprout appeared. Water it gently, now and then.'};
  return{emoji:'🪴',name:'ゆる鉢',name_en:'A little pot',msg:'まだ小さいけど、ここから育つのが楽しみ。',msg_en:'Small for now, and that is the fun part.'};
}
function activeDaysInMonth(reports,year,month){
  const s=new Set(reports.filter(r=>{const d=new Date(r.ts);return d.getFullYear()===year&&d.getMonth()===month;}).map(r=>dk(r.ts)));
  return s.size;
}
function monthActivitySummary(reports,offset=0){
  const d=new Date();d.setDate(1);d.setMonth(d.getMonth()+offset);
  const y=d.getFullYear(),m=d.getMonth();
  const rows=reports.filter(r=>{const x=new Date(r.ts);return x.getFullYear()===y&&x.getMonth()===m;});
  const days=new Set(rows.map(r=>dk(r.ts))).size;
  const by={};rows.forEach(r=>by[r.aid]=(by[r.aid]||0)+1);
  const top=Object.entries(by).sort((a,b)=>b[1]-a[1])[0];
  const act=top?ACTS.find(a=>a.id===top[0]):null;
  return {year:y,month:m+1,rows,days,top:act?`${act.icon} ${tl(act)}`:t('mem.noRecord')};
}

function readPhotoFile(file){
  return new Promise((resolve,reject)=>{
    if(!file){resolve(null);return;}
    if(!file.type||!file.type.startsWith('image/')){reject(new Error(t('photo.pickFile')));return;}
    const reader=new FileReader();
    reader.onload=()=>{
      const img=new Image();
      img.onload=()=>{
        const max=900;
        let w=img.width,h=img.height;
        if(w>h&&w>max){h=Math.round(h*max/w);w=max;}
        else if(h>=w&&h>max){w=Math.round(w*max/h);h=max;}
        const canvas=document.createElement('canvas');
        canvas.width=w;canvas.height=h;
        const ctx=canvas.getContext('2d');
        ctx.drawImage(img,0,0,w,h);
        const dataUrl=canvas.toDataURL('image/jpeg',0.78);
        resolve({dataUrl,name:file.name||'photo.jpg',type:'image/jpeg',w,h});
      };
      img.onerror=()=>reject(new Error(t('photo.loadErr')));
      img.src=reader.result;
    };
    reader.onerror=()=>reject(new Error(t('photo.loadErr')));
    reader.readAsDataURL(file);
  });
}

function memoryCard(state){
  const reports=state.reports||[];
  if(!reports.length)return{title:t('mem.album'),body:t('mem.emptyBody'),tag:t('mem.future')};
  const now=new Date();
  const lastYear=reports.filter(r=>{const d=new Date(r.ts);return d.getFullYear()===now.getFullYear()-1&&d.getMonth()===now.getMonth();});
  if(lastYear.length){
    const by={};lastYear.forEach(r=>by[r.aid]=(by[r.aid]||0)+1);
    const top=Object.entries(by).sort((a,b)=>b[1]-a[1])[0];
    const a=ACTS.find(x=>x.id===top?.[0]);
    return{title:t('mem.lastYear'),body:t('mem.lastYearBody',{y:now.getFullYear()-1,m:ytMonthName(now.getMonth()),act:(a?a.icon+' '+tl(a):t('mem.exercise'))}),tag:t('mem.daysMovedTag',{n:new Set(lastYear.map(r=>dk(r.ts))).size})};
  }
  const old=reports[0];
  const a=ACTS.find(x=>x.id===old.aid);
  return{title:t('mem.thatDay'),body:t('mem.thatDayBody',{date:fmtDateJP(old.ts),act:(a?a.icon+' '+tl(a):t('mem.exercise'))}),tag:t('mem.begin')};
}
function unlockedRewards(state,streak){
  const total=state.reports.length;
  return [
    {ok:total>=1,icon:'🐼',name:'パンダ誕生',name_en:'Panjiro appears'},
    {ok:streak>=7,icon:'🌸',name:'ほっぺピンク',name_en:'Pink cheeks'},
    {ok:streak>=30,icon:'🧣',name:'マフラー',name_en:'Scarf'},
    {ok:streak>=100,icon:'👑',name:'王冠',name_en:'Crown'},
    {ok:activeDaysInMonth(state.reports,new Date().getFullYear(),new Date().getMonth())>=10,icon:'📖',name:'今月の思い出',name_en:'This month remembered'}
  ];
}


/* ═══ 進捗リング ═══ */
function Ring({pct=75}){
  return(
    <div className="ring-wrap" style={{gap:3}}>
      <div style={{fontSize:20,lineHeight:1}}>🐼</div>
      <div style={{fontSize:9,color:'#5a8078',fontWeight:700,marginBottom:0}}>{t('header.weekLabel')}</div>
      <div style={{fontSize:14,fontWeight:800,color:'#1a4838',lineHeight:1.1}}>{t('header.weekValue')}</div>
      <div className="ring-label">{t('header.showedUp')}</div>
    </div>
  );
}

/* ═══ パンダヘッダー ═══ */
function PH({msg,sub,pct}){
  return(
    <div className="panda-header">
      <div className="ai-banner">
        <div className="ai-inner">
          <strong>{msg||t('header.defaultMsg')}</strong>
          <span>{sub||t('header.defaultSub')}</span>
        </div>
      </div>
      <Ring pct={pct||75}/>
    </div>
  );
}

/* ═══ デバイスコンテキスト ═══ */
const DevCtx=createContext('ios');




/* ═══ アプリロジック ═══ */
function AppLogic({devId}){
  /* 【v48】言語が変わったらアプリ全体を再描画する。ここ1箇所で全画面に効く。 */
  useLang();
  const platform=useContext(DevCtx);
  const [st,setSt]=useState(null);
  const [session,setSession]=useState(null);
  const [passwordRecovery,setPasswordRecovery]=useState(YT_RECOVERY_RETURN);
  const [recoveryUserId,setRecoveryUserId]=useState(null);
  const [authChecked,setAuthChecked]=useState(false);
  const [authLoading,setAuthLoading]=useState(false);
  const [authError,setAuthError]=useState('');
  const [authNotice,setAuthNotice]=useState('');
  // 【新規追加】新規登録直後、確認メールの返信待ちであることを示す状態（メールアドレスを保持）
  const [awaitingConfirmationEmail,setAwaitingConfirmationEmail]=useState(null);
  // 【修正】認証処理の二重実行防止ガード。
  // authLoading(state)は画面表示用、authBusyRef(ref)は「連打の瞬間」の即時ガード用。
  // stateの更新は非同期なので、連打されるとstateだけでは防げないケースがあるため。
  // ※必ず他のフックと同じ場所（早期returnより前）で宣言すること（Reactのルール）
  const authBusyRef=useRef(false);
  const [tab,setTab]=useState('home');
  const [showRep,setShowRep]=useState(false);
  const [postAfter,setPostAfter]=useState(false);
  const [snsRefresh,setSnsRefresh]=useState(0);   // 【v51.2】記録から投稿した後にタイムラインを読み直す合図
  const [praise,setPraise]=useState(null);
  const [aiLoad,setAiLoad]=useState(false);
  const [toast,setToast]=useState(null);
  const [reward,setReward]=useState(null);
  // 【v38新規追加】記録後の「見に行く」からパンダルームを全画面で開くための合図（0以外になったら開く）
  const [roomJump,setRoomJump]=useState(0);
  // 【v43新規追加】タイムラインからユーザーをタップしたとき開くプロフィール画面（userId or null）
  const [snsUser,setSnsUser]=useState(null);
  /* 【v43.1】ログアウト直後は、必ずウェルカム／認証画面から始める。
     体験版のローカルデータ（guestバケット）が残っていてもホームへ素通りさせない。 */
  const [forceAuthScreen,setForceAuthScreen]=useState(false);
  const [returnToLogin,setReturnToLogin]=useState(false);
  const [showWelcomeGate,setShowWelcomeGate]=useState(()=>{try{['yurutore_welcome_seen_v8_food','yurutore_welcome_seen_v9_food','yurutore_welcome_seen_v10_food','yurutore_welcome_seen_v12_gate'].forEach(k=>localStorage.removeItem(k));const force=(location.hash==='#welcome'||location.search.includes('welcome=1'));if(force){sessionStorage.removeItem('yurutore_welcome_seen_v13');return true;}return sessionStorage.getItem('yurutore_welcome_seen_v13')!=='1';}catch(e){return true;}});

  useEffect(()=>{
    let alive=true;
    if(!supabaseClient){setSt(DEF);setAuthChecked(true);return;}
    supabaseClient.auth.getSession()
      .then(({data})=>{
        if(!alive)return;
        const next=(data&&data.session)||null;
        if(next&&ytRecoveryPending(next.user.id)){setPasswordRecovery(true);setRecoveryUserId(next.user.id);}
        setSession(next);
        if(data&&data.session)cleanAuthUrl();   // OAuthから戻った直後のURLを整える
      })
      .catch(()=>{})
      .finally(()=>{ if(alive)setAuthChecked(true); });
    const {data:{subscription}}=supabaseClient.auth.onAuthStateChange((_event,nextSession)=>{
      if(!alive)return;
      if(_event==='PASSWORD_RECOVERY'){
        setRecoveryUserId(nextSession&&nextSession.user&&nextSession.user.id);
        ytRecoveryRemember(nextSession&&nextSession.user&&nextSession.user.id);
        setPasswordRecovery(true);
      }else if(_event==='SIGNED_OUT'){
        setRecoveryUserId(null);
        ytRecoveryRemember(null);
      }
      avatarResetCache(nextSession&&nextSession.user&&nextSession.user.id);   // 【v51.4.7】別の人の画像キャッシュを持ち越さない
      setSession(nextSession||null);
      setAuthChecked(true);
      if(nextSession)cleanAuthUrl();
    });
    return()=>{alive=false;subscription&&subscription.unsubscribe();};
  },[]);

  useEffect(()=>{
    if(!authChecked)return;
    const u=(session&&session.user)||null;
    const userId=(u&&u.id)||'guest';
    loadSt(devId,userId).then(saved=>{
      const today=tk();
      const firstOpenToday=saved.lastOpen!==today;
      let next={...saved,auth:userId,lastOpen:today,visits:(saved.visits||0)+(firstOpenToday?1:0)};
      /* 【v43.1】ログイン済みで端末にプロフィールが無い（Googleログイン直後・機種変更など）ときは、
         個人情報を含まない既定名でホームへ入れ、自分のプロフィールを読み戻す（読めるまで起動ごとに再試行）。 */
      const nu=next.user;
      if(u&&(!nu||!next.onboard||nu.ytGuess)){
        next={...next,user:{...(nu||{}),name:((nu&&nu.name)||t('sns.friend')).slice(0,20),
          avatar:(nu&&nu.avatar)||null,avatarUrl:(nu&&nu.avatarUrl)||null,ytGuess:(nu&&nu.ytGuess)||true},onboard:true};
        const seq=++YT_PROFILE_READ;
        ytLoadOwnProfile(userId).then(p=>{if(p&&seq===YT_PROFILE_READ)setSt(s=>(s&&s.auth===userId&&s.user&&s.user.ytGuess)?{...s,user:ytMergeOwnProfile(s.user,p.row)}:s);});
      }
      setSt(next);
    });
  },[authChecked,session?.user?.id,devId]);

  /* 【v43.1】ログインが成立したら「認証画面を出す」フラグを必ず下ろす。
     （ログアウト直後に立てたフラグを、次のログインで確実に解除するため） */
  useEffect(()=>{
    if(session&&session.user)setForceAuthScreen(false);
  },[session&&session.user&&session.user.id]);

  useEffect(()=>{
    const userId=session?.user?.id||'guest';
    if(st)saveSt(devId,userId,{...st,auth:userId});
  },[st,devId,session?.user?.id]);

  // 【家具1日1個】状態が変わるたびに獲得を確定(持ち主一致時のみ)
  useEffect(()=>{
    const userId=session?.user?.id||'guest';
    if(st&&authChecked&&st.auth===userId)room30Furniture(st,calcStreak(st.reports||[]),true);
  },[st,authChecked,session?.user?.id]);

  if(!st||!authChecked)return<div style={{display:'flex',alignItems:'center',justifyContent:'center',height:'100%',color:'#4DB89E',fontSize:13}}>{t('msg.loading')}</div>;

  if(passwordRecovery)return <PasswordRecoveryScreen session={session?.user?.id===recoveryUserId?session:null} onDone={()=>{ytRecoveryRemember(null);setPasswordRecovery(false);}}/>;

  const showToast=m=>{setToast(m);setTimeout(()=>setToast(cur=>cur===m?null:cur),1900)};   /* 【v51.2】別のトーストは消さない */

  /* 【v43新規追加】運動記録を1件、SNSの実投稿として送る。
     本文はメモ（無ければ運動名）。失敗しても運動記録そのものは必ず残る。
     ※ 褒め画面(PraiseScreen)は途中の early return で描画されるため、
        この関数は必ず early return より前で定義しておくこと。 */
  /* 【v50.2】成否を返すようにした（呼び出し側で成功トーストを出し分けるため）。
     処理そのものの流れは v50.1 と同じで、戻り値と下記2点だけを足している。 */
  const publishToSns=async(report)=>{
    if(!report)return false;
    const uid=st.auth;
    if(!uid||uid==='guest'){
      showToast(t('sns.guestOnly'));
      return false;
    }
    /* 【v50.2】通常のSNS投稿と共通の10秒クールダウン。DBへ送る前に判定する。
       通常投稿 → 自動投稿、自動投稿 → 通常投稿 のどちらの順でも同じ10秒が効く。 */
    if(snsCooldownLeft('post')>0){
      showToast(t('safety.tooFastPost'));
      return false;
    }
    /* 【v51.2】同じ記録の二重投稿を防ぐ（送信中は無視、送信済みは案内だけ） */
    const rkey=report.id?uid+':'+report.id:null;
    if(rkey&&SNS_REPORT_POSTED.has(rkey)){showToast(t('sns.alreadyPosted'));return false;}
    if(rkey&&SNS_REPORT_POSTING.has(rkey))return false;
    if(rkey)SNS_REPORT_POSTING.add(rkey);
    try{
      const act=ACTS.find(a=>a.id===report.aid);
      const body=(report.note&&report.note.trim())||snsAutoPostBody(act);   /* 【v50.2】日英対応 */
      /* 【v51.2】記録に写真があれば、ここで初めてSNS用に作り直して送る。
         記録しただけの写真は端末の中から出ない。 */
      let imageBlob=null;
      if(report.photo&&report.photo.dataUrl){
        try{ imageBlob=(await snsPrepareImageFromDataUrl(report.photo.dataUrl)).blob; }
        catch(e){ showToast(t('sns.photoUploadErr')); return false; }
      }
      const r=await snsCreatePost(uid,{body,activityType:report.aid,imageBlob},st.user);
      if(r.error){showToast(r.error);return false;}
      snsMarkSent('post');   /* 【v50.2】成功したときだけ記録する（失敗では待たせない） */
      if(rkey)SNS_REPORT_POSTED.add(rkey);
      setSnsRefresh(Date.now());   /* 【v51.2】タイムラインに今の投稿を出す */
      return true;
    }finally{
      if(rkey)SNS_REPORT_POSTING.delete(rkey);
    }
  };

  const handleLogin=async(email,pass)=>{
    if(authBusyRef.current)return{success:false}; // 連打防止：処理中なら何もしない
    setAuthError('');
    setAuthNotice('');
    const validationError=validateAuthInput(email,pass,'login');   /* 【v51.4.2】ログインは文字数で弾かない */
    if(validationError){setAuthError(validationError);return{success:false};}
    if(!supabaseClient){setAuthError(t('msg.serverFail'));return{success:false};}
    try{
      authBusyRef.current=true;
      setAuthLoading(true);
      const {data,error}=await supabaseClient.auth.signInWithPassword({email:email.trim(),password:pass});
      if(error)throw error;
      return{success:true,session:data.session};
    }catch(error){
      setAuthError(t('msg.loginFailed'));
      return{success:false};
    }finally{
      authBusyRef.current=false;
      setAuthLoading(false); // 成功でも失敗でも例外でも、必ずローディング解除
    }
  };

  const handleRegister=async(email,pass)=>{
    if(authBusyRef.current)return{success:false}; // 連打防止：処理中なら何もしない
    setAuthError('');
    setAuthNotice('');
    const validationError=validateAuthInput(email,pass,'signup');   /* 【v51.4.2】新規登録は8文字以上 */
    if(validationError){setAuthError(validationError);return{success:false};}
    if(!supabaseClient){setAuthError(t('msg.serverFail'));return{success:false};}
    try{
      authBusyRef.current=true;
      setAuthLoading(true);
      // emailRedirectTo: 確認メール内のリンクを押した後に戻ってくるURL。
      // 今アプリを開いているURL（Netlify本番URLなど）を自動で指定します。
      // ※Supabase側の「Redirect URLs」にもこのURLが登録されている必要があります。
      const {data,error}=await supabaseClient.auth.signUp({
        email:email.trim(),
        password:pass,
        options:{emailRedirectTo:location.origin+location.pathname}
      });
      if(error)throw error;
      // data.session がある＝Supabase側の「メール確認」設定がオフで、すぐ使える状態
      const needsConfirmation=!data.session;
      if(needsConfirmation){
        // 確認メール送信完了 → 確認待ち専用画面へ切り替え（画面切り替えは親のrender側で行う）
        setAwaitingConfirmationEmail(email.trim());
      }else{
        setAuthNotice(t('msg.signupOk'));
      }
      return{success:true,needsConfirmation};
    }catch(error){
      const msg=(error&&error.message)||'';
      setAuthError(msg.includes('already')?t('msg.alreadyRegistered'):t('msg.signupFailed'));
      return{success:false};
    }finally{
      authBusyRef.current=false;
      setAuthLoading(false); // 成功でも失敗でも例外でも、必ずローディング解除
    }
  };

  // 【修正】確認メールの再送信（try/catch/finally化＋連打防止）
  const handleResendConfirmation=async(email)=>{
    if(authBusyRef.current)return;
    setAuthError('');
    setAuthNotice('');
    if(!supabaseClient||!email)return;
    try{
      authBusyRef.current=true;
      setAuthLoading(true);
      const {error}=await supabaseClient.auth.resend({type:'signup',email});
      if(error)throw error;
      setAuthNotice(t('msg.resendOk'));
    }catch(error){
      setAuthError(t('msg.resendFail'));
    }finally{
      authBusyRef.current=false;
      setAuthLoading(false);
    }
  };

  // 【修正】パスワード再設定メールの送信（try/catch/finally化＋連打防止）
  const handlePasswordReset=async(email)=>{
    if(authBusyRef.current)return{success:false};
    setAuthError('');
    setAuthNotice('');
    const e=String(email||'').trim();
    if(!e){setAuthError(t('msg.emailRequired'));return{success:false};}
    if(!isValidEmail(e)){setAuthError(t('msg.emailInvalid'));return{success:false};}
    if(!supabaseClient){setAuthError(t('msg.serverFail'));return{success:false};}
    try{
      authBusyRef.current=true;
      setAuthLoading(true);
      const {error}=await supabaseClient.auth.resetPasswordForEmail(e,{redirectTo:authRedirectTo()});
      if(error)throw error;
      setAuthNotice(t('msg.resetSent'));
      return{success:true};
    }catch(error){
      setAuthError(t('msg.resetFail'));
      return{success:false};
    }finally{
      authBusyRef.current=false;
      setAuthLoading(false);
    }
  };

  // 【修正】Googleログイン（try/catch/finally化）
  // Supabase側でGoogle Providerが未設定でも、エラーメッセージが出るだけでアプリは壊れない
  const handleGoogleLogin=async()=>{
    if(authBusyRef.current)return;
    setAuthError('');
    if(!supabaseClient){setAuthError(t('msg.serverFail'));return;}
    try{
      authBusyRef.current=true;
      setAuthLoading(true);
      const {error}=await supabaseClient.auth.signInWithOAuth({
        provider:'google',
        options:{redirectTo:authRedirectTo()}
      });
      if(error)throw error;
    }catch(error){
      setAuthError(t('msg.googleConfig'));
    }finally{
      authBusyRef.current=false;
      setAuthLoading(false);
    }
  };

  const handleLogout=async()=>{
    try{ if(supabaseClient)await supabaseClient.auth.signOut(); }catch(e){}
    setSession(null);
    setAwaitingConfirmationEmail(null);
    setAuthError(''); setAuthNotice('');
    setTab('home');
    setPraise(null);
    setSnsUser(null);
    setShowRep(false);
    setSt({...DEF,auth:'guest'});
    setForceAuthScreen(true);
    try{ sessionStorage.removeItem('yurutore_welcome_seen_v13'); }catch(e){}
    setReturnToLogin(false);setShowWelcomeGate(true);
  };

  /* アカウント削除: 受付済み（ytDelAccepted）なら signOut→本人の端末キーだけ削除→ウェルカムへ。それ以外は端末を変えずにエラー */
  const handleDeleteAccount=async()=>{
    const uid=(session&&session.user&&session.user.id)||null;
    if(!uid)return {ok:false,error:t('legal.delNeedLogin')};
    const r=await ytDeleteAccount(uid);
    if(r.error)return {ok:false,error:r.error};      // ← 失敗を握り潰さない
    try{ if(supabaseClient)await supabaseClient.auth.signOut(); }catch(e){}
    ytClearLocalDataForUser(uid);                    // 該当ユーザーのキーだけ削除
    setSession(null);
    setAwaitingConfirmationEmail(null);
    setAuthError(''); setAuthNotice('');
    setTab('home');
    setPraise(null);
    setSnsUser(null);
    setShowRep(false);
    setSt({...DEF,auth:'guest'});
    setForceAuthScreen(true);
    setReturnToLogin(false);setShowWelcomeGate(true);
    if(r.pending)setAuthNotice(t('legal.delPending'));
    else if(r.done)setAuthNotice(t('legal.delDone'));
    return {ok:true};
  };

  const startGuestTrial=()=>{
    if(session&&session.user){closeWelcomeGate();return;}
    try{sessionStorage.setItem('yurutore_welcome_seen_v13','1');}catch(e){}
    if(st&&st.auth==='guest')ytResetGuestRoomIfFresh(st);
    setForceAuthScreen(false);setShowWelcomeGate(false);
    setSt(s=>{const g=(s&&s.auth==='guest')?s:{...DEF,auth:'guest'};
      return {...g,user:(g.user&&g.onboard)?g.user:{name:t('sns.friend').slice(0,20),bio:'',email:''},onboard:true};});
    showToast(t('welcome.trialLater'));
  };
  const closeWelcomeGate=()=>{try{sessionStorage.setItem('yurutore_welcome_seen_v13','1');}catch(e){};setShowWelcomeGate(false);};

  const isEmailProviderUser=session?.user?.app_metadata?.provider==='email'||(session?.user?.app_metadata?.providers||[]).includes('email');
  const needsEmailVerification=!!session&&isEmailProviderUser&&!session.user.email_confirmed_at;
  if(awaitingConfirmationEmail||needsEmailVerification){
    const pendingEmail=awaitingConfirmationEmail||session?.user?.email;
    return<ConfirmEmailScreen
      email={pendingEmail}
      loading={authLoading}
      error={authError}
      notice={authNotice}
      onResend={()=>handleResendConfirmation(pendingEmail)}
      onBackToLogin={async()=>{
        setAuthError('');setAuthNotice('');
        if(session&&supabaseClient)await supabaseClient.auth.signOut();
        setSession(null);
        setForceAuthScreen(true);setReturnToLogin(true);setShowWelcomeGate(true);
        setAwaitingConfirmationEmail(null);
      }}
    />;
  }

  /* ═══ 【v43.1】画面の入口はここ1か所で決める ═══
       ログイン済み（Supabaseのセッションあり） → ホーム
       未ログイン                               → ウェルカム／認証画面
       体験版（ログインせずに始めた人）だけは、これまでどおりホームを見られる

     判定に使うのは次の3つだけ。ほかの場所で認証状態を判定しない。
       isSignedIn    : Supabaseのセッションがあるか（唯一の「ログイン済み」の定義）
       isGuestTrial  : ログインしていないが、体験版として設定を終えている人
       showAuthFlow  : true ならウェルカム／認証画面を出す
     ───
     ※ ウェルカム画面は削除していません。未ログインの人には必ず最初に出ます。
        ?welcome=1 / #welcome を付ければ、ログイン済みでもいつでも見られます。 */
  const isSignedIn=!!(session&&session.user);
  const hasProfile=!!(st.user&&st.onboard);          // この端末で使えるプロフィールがあるか
  const isGuestTrial=!isSignedIn&&!forceAuthScreen&&hasProfile;
  const showAuthFlow=!isSignedIn&&!isGuestTrial;
  const welcomeForced=(()=>{try{
    return location.hash==='#welcome'||location.search.includes('welcome=1');
  }catch(e){return false;}})();

  if(showAuthFlow||welcomeForced){
    // ① 初回の入口とメール確認後のログイン
    if(showWelcomeGate)return<WelcomeGate loginFirst={returnToLogin} onLeaveLogin={()=>setReturnToLogin(false)} onTrial={startGuestTrial} onContinue={closeWelcomeGate} onLogin={handleLogin} onRegister={handleRegister} onGoogleLogin={handleGoogleLogin} onResetPassword={handlePasswordReset} authLoading={authLoading} clearAuth={()=>{setAuthError('');setAuthNotice('');}} authError={authError} authNotice={authNotice}/>;
    // ② 登録／ログイン／初期設定
    if(showAuthFlow)return<RegisterScreen onTrial={startGuestTrial} onDone={u=>{if(!isSignedIn)ytResetGuestRoomIfFresh(st);setForceAuthScreen(false);setSt(s=>({...s,user:u,onboard:true}));}} onLogin={handleLogin} onRegister={handleRegister} onGoogleLogin={handleGoogleLogin} onResetPassword={handlePasswordReset} authLoading={authLoading} clearAuth={()=>{setAuthError('');setAuthNotice('');}} authError={authError} authNotice={authNotice} hasSession={!!session}/>;
  }

  if(isSignedIn&&!hasProfile)return<div style={{display:'flex',alignItems:'center',justifyContent:'center',height:'100%',color:'#4DB89E',fontSize:13}}>{t('msg.loading')}</div>;
  if(praise)return<PraiseScreen praise={praise} state={st} onHome={()=>{setPraise(null);setTab('home');}} onTL={()=>{const rep=(st.reports||[]).find(r=>r.id===praise.reportId);setSt(s=>({...s,posted:[...(s.posted||[]),praise.reportId]}));setPraise(null);setTab('timeline');/* 【v51.2】保存済みの記録をそのまま投稿し、結果を知らせる */if(rep&&rep.photo&&st.auth&&st.auth!=='guest')showToast(t('sns.posting'));publishToSns(rep).then(ok=>{if(ok)showToast(t('sns.postedTL'));});}} onRoom={()=>{setPraise(null);setTab('home');setRoomJump(Date.now());}}/>;

  const submitRep=async({aid,note,photo})=>{
    const ts=Date.now();
    const nr={id:'r'+ts,aid,note,photo:photo||null,ts,fc:1};
    const nrs=[...st.reports,nr];
    const isFirst=st.reports.length===0;
    const lastTs=st.reports.length?st.reports[st.reports.length-1].ts:ts;
    const ds=isFirst?0:dSince(lastTs);
    const oldStreak=calcStreak(st.reports);
    const streak=calcStreak(nrs);
    const willPost=postAfter;
    const newReward = rewardInfo({...st,reports:nrs},streak);
    const oldReward = rewardInfo(st,oldStreak);
    // 【v38新規追加】パンダルームの家具解放を「記録の前後」で比較して、新しく増えた分だけ拾う。
    // 解放条件・保存キー・部屋側の演出は既存のまま（ここでは差分を見るだけ）。
    let roomNew=[];
    try{
      const beforeIds=room30Items(st,oldStreak).filter(i=>i.ok).map(i=>i.id);
      const afterItems=room30Items({...st,reports:nrs},streak).filter(i=>i.ok);
      // 【v39修正】実際に部屋へ置ける家具だけを対象にし、名前も一緒に渡す
      roomNew=afterItems.filter(i=>beforeIds.indexOf(i.id)<0&&roomFurnVisible(i.id))
                        .map(i=>({id:i.id,icon:i.icon,name:i.name,name_en:i.name_en}));
    }catch(e){roomNew=[];}
    // 【v38新規追加】パンジローのリアクション抽選（運動種類・時間帯・久しぶり・節目で変化）
    const isComebackRep=!isFirst&&ds>=3;
    const reaction=pickPanjiroReaction({aid,streak,ds,isComeback:isComebackRep});
    const memory=pjMemoryLine({prevReports:st.reports,aid,ds:isFirst?0:ds});
    setSt(s=>({...s,reports:nrs,...(willPost?{posted:[...(s.posted||[]),nr.id]}:{})}));
    /* 【v43新規追加】「記録して投稿」を選んだときは、SNSにも実投稿を作る。
       ログインしていない体験版では作らず、これまでどおり手元の記録だけ残る。
       ここが失敗しても運動記録そのものは必ず保存される（既存動作を壊さない）。 */
    /* 【v50.2】結果を受け取れるように保持する（開始タイミングは v50.1 と同じ） */
    const snsPostPromise=willPost?publishToSns(nr):null;
    trackEvent('exercise_recorded'); // 【v28新規追加】計測(失敗しても体験に影響なし)
    setShowRep(false);setPostAfter(false);setAiLoad(true);
    if(willPost){setTab('timeline');}else{setTab('home');}
    if(willPost&&photo&&st.auth&&st.auth!=='guest')showToast(t('sns.posting'));   /* 【v51.2】写真の送信には数秒かかるため */
    const msg=await genPraise({aid,streak,ds,note});
    setAiLoad(false);
    if(newReward.rank!==oldReward.rank || streak===7 || streak===30 || streak===100){
      setReward({...newReward,streak,total:nrs.length});
    }
    if(willPost){
      /* 【v50.2】投稿できたときだけ成功トーストを出す。
         クールダウンや通信エラーで止まった場合は publishToSns 側の案内をそのまま残す
         （以前は「タイムラインに投稿したよ」で上書きされ、理由が見えなかった）。 */
      const posted=await snsPostPromise;
      if(posted)showToast(t('sns.postedTL'));
    }else{
      setPraise({msg,aid,streak,ds,reportId:nr.id,reaction,memory,roomNew});
    }
  };

  /* 【v43メモ】下の toggleReaction / addCmt は、v42までのローカル保存のリアクション/コメント
     （state.reactions / state.likes / state.myComments）を書き換える関数。
     SNSがSupabaseの実データへ移行したのでタイムラインからは呼ばれなくなったが、
     既存ユーザーの保存データ構造を変えないため、関数と保存キーはそのまま残している。 */
  const toggleReaction=(id,key)=>setSt(s=>({
    ...s,
    reactions:{...s.reactions,[id]:s.reactions?.[id]===key?null:key},
    likes:{...s.likes,[id]:key==='panda'?s.reactions?.[id]!==key:!!s.likes?.[id]}
  }));
  const addCmt=(id,txt)=>{
    if(!txt.trim())return;
    setSt(s=>({...s,myComments:{...s.myComments,[id]:[...(s.myComments[id]||[]),{txt,ts:Date.now()}]}}));
    showToast(t('sns.cheered'));
  };

  const streak=calcStreak(st.reports);
  const pct=Math.min(100,Math.max(5,Math.round((streak/30)*100)));

  return(
    <>
      <div className={`screen ${platform==='android'?'android':''}`}>
        {tab==='home'    &&<HomeScreen allowEveningPair={canShowEveningPair(authChecked,session,st.auth)} state={st} setState={setSt} streak={streak} pct={pct} aiLoad={aiLoad} onOpenReport={()=>setShowRep(true)} openRoomSignal={roomJump} onRoomOpened={()=>setRoomJump(0)}/>}
        {tab==='timeline'&&<TimelineScreen state={st} setState={setSt} showToast={showToast} refreshSignal={snsRefresh}
            onOpenReport={(post)=>{setPostAfter(!!post);setShowRep(true);}}
            onOpenUser={(id)=>setSnsUser(id)}/>}
        {tab==='weekly'  &&<WeeklyScreen   state={st} streak={streak} pct={pct}/>}
        {tab==='profile' &&<ProfileScreen  state={st} setState={setSt} showToast={showToast} onLogout={handleLogout} onDeleteAccount={handleDeleteAccount}/>}
        {toast&&<div className="toast">{toast}</div>}
        {/* 【v43新規追加】ほかの人のプロフィール（タイムラインからタップして開く） */}
        {snsUser&&(
          <SnsUserScreen userId={snsUser} state={st} showToast={showToast}
            onOpenUser={(id)=>setSnsUser(id)} onClose={()=>setSnsUser(null)}/>
        )}
      </div>
      <nav className="nav">
        <button className={`nav-btn${tab==='home'?' active':''}`} onClick={()=>setTab('home')}>
          <span className="nav-icon">🏠</span><span>{t('nav.home')}</span>
        </button>
        <button className={`nav-btn${tab==='timeline'?' active':''}`} onClick={()=>setTab('timeline')}>
          <span className="nav-icon">💬</span><span>{t('nav.community')}</span>
        </button>
        <div className="fab-wrap">
          <button className="fab" onClick={()=>setShowRep(true)}>＋</button>
          <span className="fab-label">{t('nav.record')}</span>
        </div>
        <button className={`nav-btn${tab==='weekly'?' active':''}`} onClick={()=>setTab('weekly')}>
          <span className="nav-icon">📊</span><span>{t('nav.weekly')}</span>
        </button>
        <button className={`nav-btn${tab==='profile'?' active':''}`} onClick={()=>setTab('profile')}>
          <span className="nav-icon">👤</span><span>{t('nav.profile')}</span>
        </button>
      </nav>
      {reward&&(
        <RewardPopup reward={reward} onClose={()=>setReward(null)}/>
      )}
      {showRep&&(
        <div className="overlay" onClick={()=>{setShowRep(false);setPostAfter(false);}}>
          <ReportSheet onClose={()=>{setShowRep(false);setPostAfter(false);}} onSubmit={submitRep} postMode={postAfter}/>
        </div>
      )}
    </>
  );
}

/* 【削除】未使用だった古いLoginScreenコンポーネントを削除しました（どこからも呼ばれていない死にコードでした） */

/* ═══ 新規登録 ═══ */




/* ═══ 確認メール送信画面（新規追加） ═══ */
// 新規登録直後、または「メール未確認のセッションがある」場合に必ず表示する画面。
// この画面が出ている間は、プロフィール設定やホーム画面には進めない。
function EntryPanda(){
  return <img className="entry-panda" alt="" src="./assets/panda-room/v51/pj51_happy.svg"/>;
}
function EntryChoices({choose,trial,notice,guide}){
  const ja=useLang()==='ja';
  return <div className="entry-scroll"><div className="entry-box">
    <div className="entry-art"><h1>{t('brand.name')}</h1>
    <p>{ja?'今日も、ゆるくいこう。':'One little step at a time.'}</p>
    <img src="./images/friends.png" alt=""/></div>
    <div className="entry-options">
      {notice&&<div role="status" className="auth-entry-msg">{notice}</div>}
      <button className="entry-new" onClick={()=>choose('register')}>
        <small>{ja?'はじめての方':'New here?'}</small>{ja?'無料で新規登録':'Create a free account'}</button>
      <button className="entry-return" onClick={()=>choose('login')}>
        <small>{ja?'登録済みの方・機種変更の方':'Already have an account?'}</small>{ja?'ログイン':'Log in'}</button>
      <button className="entry-trial" onClick={trial}>{ja?'登録せずに体験する':'Try without an account'}</button>
      {guide&&<button className="entry-guide" onClick={guide}>{ja?'使い方を見る':'How it works'}</button>}
      <LangSwitch/>
    </div>
  </div></div>;
}
function ConfirmEmailScreen({email,loading,error,notice,onResend,onBackToLogin}){
  return(
    <div className="welcome-screen auth-entry-screen">
      <div className="auth-entry-card entry-static">
        <EntryPanda/>
        <h1>{t('confirm.title')}</h1>
        <p>
          {email?<>{t('confirm.to',{email})}<br/></>:null}
          {t('confirm.body')}
        </p>
        {(error||notice)&&<div className={`auth-entry-msg ${error?'err':''}`}>{error||notice}</div>}
        <button className="welcome-main-btn" disabled={loading} onClick={onResend}>{loading?t('common.sending'):t('confirm.resend')}</button>
        <button className="welcome-sub-btn" onClick={onBackToLogin}>{t('confirm.back')}</button>
        <div style={{textAlign:'center',marginTop:14,fontSize:13,color:'#47695e',lineHeight:1.7,background:'#f0faf8',borderRadius:12,padding:'10px 14px'}}>
          {t('confirm.spam')}<br/>{ytGetLang()==='ja'?'届かない場合は、すでに登録済みかもしれません。ログイン画面でパスワードの再設定もできます。':'No email? You may already have an account. You can reset your password on the login screen.'}
        </div>
      </div>
    </div>
  );
}

/* ═══ 【v48新規追加】言語切替 ═══
   ウェルカム画面と、パンダルームの設定から呼ぶ小さな切替。
   押した瞬間に ytSetLang() が全画面へ通知するので、リロードは不要。 */
/* ═══ 【v50新規追加】登録時の必要最低限の同意表示 ═══
   ・「私は13歳以上です」のチェック（新規登録と、ログイン側のGoogleボタンの上に表示）
   ・「登録することで、利用規約およびプライバシーポリシーに同意します。」
   生年月日・年齢の数値は取得も保存もしない。プロフィール項目も増やしていない。
   リンクは新しいタブで開く（アプリの状態を壊さないため）。 */
function AgeConfirmRow({checked,onChange}){
  return(
    <label style={{display:'flex',alignItems:'flex-start',gap:9,cursor:'pointer',
                   margin:'2px 0 10px',fontSize:14,color:'#425f55',lineHeight:1.65}}>
      <input type="checkbox" checked={!!checked} onChange={e=>onChange(e.target.checked)}
        style={{width:17,height:17,marginTop:1,accentColor:'#4DB89E',flexShrink:0,cursor:'pointer'}}/>
      <span>{t('legal.age13')}</span>
    </label>
  );
}
function LegalConsentNote(){
  const a={color:'#135f4c',fontWeight:700,textDecoration:'underline'};
  return(
    <div style={{fontSize:13,color:'#425f55',lineHeight:1.75,margin:'0 0 12px'}}>
      {t('legal.agreePre')}
      <a href={LEGAL_URLS.terms} target="_blank" rel="noopener noreferrer" style={a}>{t('legal.terms')}</a>
      {t('legal.agreeMid')}
      <a href={LEGAL_URLS.privacy} target="_blank" rel="noopener noreferrer" style={a}>{t('legal.privacy')}</a>
      {t('legal.agreeSuf')}
    </div>
  );
}

function LangSwitch({compact}){
  const lang=useLang();
  return(
    <div className={'lang-switch'+(compact?' compact':'')} role="group" aria-label={t('lang.switchAria')}>
      <button type="button" className={lang==='ja'?'on':''} onClick={()=>ytSetLang('ja')} lang="ja">日本語</button>
      <span className="lang-sep" aria-hidden="true">|</span>
      <button type="button" className={lang==='en'?'on':''} onClick={()=>ytSetLang('en')} lang="en">English</button>
    </div>
  );
}

// Recovery is handled before home/onboarding; the SDK validates the authenticated update.
function PasswordRecoveryScreen({session,onDone}){
  const ja=ytGetLang()==='ja';
  const [password,setPassword]=useState(''),[confirm,setConfirm]=useState('');
  const [busy,setBusy]=useState(false),[error,setError]=useState(''),[saved,setSaved]=useState(false);
  const lock=useRef(false);
  const text=(j,e)=>ja?j:e;
  const submit=async e=>{
    e.preventDefault();if(lock.current)return;setError('');
    if(!session||!session.user||!supabaseClient){setError(text('リンクが無効か期限切れです。再設定メールを送り直してください。','This link is invalid or expired. Request another reset email.'));return;}
    if(password.length<8){setError(text('パスワードは8文字以上で入力してください。','Use at least 8 characters.'));return;}
    if(password!==confirm){setError(text('確認用パスワードが一致しません。','Passwords do not match.'));return;}
    lock.current=true;setBusy(true);
    try{
      const {error}=await supabaseClient.auth.updateUser({password});
      if(error)throw error;
      setPassword('');setConfirm('');setSaved(true);ytRecoveryRemember(null);
    }catch(e){setError(text('保存できませんでした。通信状態やリンクの期限を確認し、もう一度お試しください。','Could not save. Check your connection and link expiry, then try again.'));}
    finally{lock.current=false;setBusy(false);}
  };
  return <div style={{padding:24,maxWidth:420,margin:'auto',width:'100%',boxSizing:'border-box'}}>
    <h1 style={{fontSize:22}}>{text('パスワードを再設定','Reset your password')}</h1>
    {saved?<><p role="status">{text('新しいパスワードを保存しました。','Your new password has been saved.')}</p><button className="btn" onClick={onDone}>{text('続ける','Continue')}</button></>:
    !session?.user?<><p role="alert">{text('リンクが無効か期限切れです。再設定メールを送り直してください。','This link is invalid or expired. Request another reset email.')}</p><button className="btn" onClick={onDone}>{text('戻る','Back')}</button></>:
    <form onSubmit={submit}>
      <label className="lbl" htmlFor="recovery-password">{text('新しいパスワード','New password')}</label>
      <input id="recovery-password" className="field" type="password" autoComplete="new-password" minLength={8} required value={password} onChange={e=>setPassword(e.target.value)} disabled={busy}/>
      <label className="lbl" htmlFor="recovery-confirm">{text('新しいパスワード（確認）','Confirm new password')}</label>
      <input id="recovery-confirm" className="field" type="password" autoComplete="new-password" minLength={8} required value={confirm} onChange={e=>setConfirm(e.target.value)} disabled={busy}/>
      {error&&<p role="alert">{error}</p>}
      <button className="btn" type="submit" disabled={busy}>{text(busy?'保存中…':'パスワードを保存',busy?'Saving…':'Save password')}</button>
    </form>}
  </div>;
}

function WelcomeGate({loginFirst,onLeaveLogin,onContinue,onTrial,onLogin,onRegister,onGoogleLogin,onResetPassword,authLoading,clearAuth,authError,authNotice}){
  const [step,setStep]=useState(loginFirst?4:0);
  const [mode,setMode]=useState(loginFirst?'login':'register');
  const [email,setEmail]=useState('');
  const [pass,setPass]=useState('');
  const [localNotice,setLocalNotice]=useState('');
  const [localError,setLocalError]=useState('');
  // 【新規追加】パスワードを忘れた方向けの再設定モード
  const [resetMode,setResetMode]=useState(false);
  const [resetEmail,setResetEmail]=useState('');
  // 【v50新規追加】13歳以上の確認（新規登録のときだけ使う。画面の中だけの状態で、保存はしない）
  const [age13,setAge13]=useState(false);
  const tutorial=[
    {tag:t('welcome.s1tag'),icon:'😊',title:t('welcome.s1title'),text:t('welcome.s1text')},
    {tag:t('welcome.s2tag'),icon:'🎯',title:t('welcome.s2title'),text:t('welcome.s2text')},
    {tag:t('welcome.s3tag'),icon:'🏠',title:t('welcome.s3title'),text:t('welcome.s3text')}
  ];
  const pandaSrc='./assets/panda-room/v51/pj51_happy.svg';
  if(step===0)return <EntryChoices notice={authNotice} trial={onTrial||onContinue} guide={()=>setStep(1)}
    choose={next=>{clearAuth();setMode(next);setStep(4);}}/>;

  if(step>=1&&step<=3){
    const c=tutorial[step-1];
    return(
      <div className="yg8-welcome yg8-tutorial">
        <div className="yg8-tutorial-img-wrap">
          <img className="yg8-tutorial-img" src={pandaSrc} onError={(e)=>{e.currentTarget.onerror=null;e.currentTarget.src='./images/welcome_panda_food_clean.png';}} alt={t('welcome.imgAlt')}/>
        </div>
        <div className="yg8-panel yg8-card">
          <div className="yg8-step">{c.tag}</div>
          <div className="yg8-icon">{c.icon}</div>
          <h1>{c.title}</h1>
          <p>{c.text}</p>
          <div className="yg8-dots">{tutorial.map((_,i)=><span key={i} className={i===step-1?'active':''}/>)}</div>
          <button className="yg8-primary" onClick={()=>step<3?setStep(step+1):(setMode('register'),setStep(4))}>{step<3?t('common.next'):t('welcome.toRegister')}</button>
          <button className="yg8-secondary" onClick={onTrial||onContinue}>{t('welcome.ctaTrial')}</button>
          <button className="yg8-linkbtn" onClick={()=>setStep(step-1)}>{t('common.back')}</button>
        </div>
      </div>
    );
  }

  // 【新規追加】パスワード再設定モードの画面
  if(resetMode){
    return(
      <div className="yg8-welcome yg8-auth">
        <div className="yg8-panel yg8-auth-panel entry-static"><EntryPanda/>

          <h1>{t('auth.resetTitle')}</h1>
          <p>{t('auth.resetLead')}</p>
          <label className="lbl" htmlFor="entry-email">{t('auth.email')}</label>
          <input id="entry-email" type="email" inputMode="email" autoComplete="email" className="field" placeholder="example@email.com" value={resetEmail} onChange={e=>setResetEmail(e.target.value)} autoCapitalize="none"/>
          {(authError||authNotice)&&<div className={`auth-entry-msg ${authError?'err':''}`}>{authError||authNotice}</div>}
          <button className="yg8-primary" disabled={authLoading} onClick={async()=>{
            if(onResetPassword)await onResetPassword(resetEmail);
          }}>{authLoading?t('common.sending'):t('auth.sendReset')}</button>
          <button className="yg8-linkbtn" disabled={authLoading} onClick={()=>{clearAuth();setResetMode(false);}}>{t('auth.backToLogin')}</button>
        </div>
      </div>
    );
  }

  return(
    <div className="yg8-welcome yg8-auth">
      <div className="yg8-panel yg8-auth-panel entry-static"><EntryPanda/>

        <h1>{mode==='login'?t('auth.tabLogin'):t('auth.tabRegister')}</h1>
        <p>{mode==='login'?(ytGetLang()==='ja'?'登録したメールアドレスでログインしてください。':'Use the email you signed up with.'):(ytGetLang()==='ja'?'メールアドレスでアカウントを作ります。':'Create an account with your email.')}</p>
        <label className="lbl" htmlFor="entry-email">{t('auth.email')}</label>
        <input id="entry-email" type="email" inputMode="email" autoComplete="email" className="field" placeholder="example@email.com" value={email} onChange={e=>setEmail(e.target.value)} autoCapitalize="none"/>
        <label className="lbl" htmlFor="entry-password">{t('auth.password')}</label>
        <input id="entry-password" autoComplete={mode==='login'?'current-password':'new-password'} className="field" type="password" placeholder={t(mode==='login'?'auth.passwordPhLogin':'auth.passwordPh')} value={pass} onChange={e=>setPass(e.target.value)}/>
        {mode==='login'&&<button className="yg8-linkbtn" style={{marginTop:-6,marginBottom:8,alignSelf:'flex-end'}} disabled={authLoading} onClick={()=>{clearAuth();setLocalError('');setLocalNotice('');setPass('');setResetEmail(email);setResetMode(true);}}>{t('auth.forgot')}</button>}
        {/* 【v50新規追加】新規登録のときだけ、13歳以上の確認と規約同意を表示する */}
        {mode==='register'&&<><AgeConfirmRow checked={age13} onChange={v=>{setAge13(v);setLocalError('');}}/><LegalConsentNote/></>}
        {(localError||authError||authNotice||localNotice)&&<div className={`auth-entry-msg ${(localError||authError)?'err':''}`}>{localError||authError||authNotice||localNotice}</div>}
        {/* 【修正】入力チェックを必ず行い、Supabaseでの成功・失敗に応じて画面を切り替える。
            以前は結果を確認せずに必ず先へ進んでいたが、それを廃止した。 */}
        <button className="yg8-primary" disabled={authLoading} onClick={async()=>{
          setLocalNotice('');setLocalError('');
          /* 【v50新規追加】13歳未満はアカウントを作成できない。
             ここで止めるだけで、認証処理そのもの（onRegister）は無変更。 */
          if(mode==='register'&&!age13){setLocalError(t('legal.age13Need'));return;}
          /* 【v51.4.2】新規登録のときだけ8文字以上を必須にする（ログインは文字数で弾かない） */
          const validationError=validateAuthInput(email,pass,mode==='register'?'signup':'login');
          if(validationError){setLocalError(validationError);return;}
          if(mode==='register'&&onRegister){
            const result=await onRegister(email,pass);
            if(!result||!result.success)return; // エラーはauthErrorで表示される
            if(result.needsConfirmation){
              // 確認メール送信画面へ（親コンポーネント側で表示を切り替える）
              return;
            }
            onContinue();
            return;
          }
          if(mode==='login'&&onLogin){
            const result=await onLogin(email,pass);
            if(!result||!result.success)return; // エラーはauthErrorで表示される
            onContinue();
          }
        }}>{authLoading?t('common.checking'):mode==='register'?(ytGetLang()==='ja'?'無料で登録する':'Create account'):t('auth.submitLogin')}</button>
        {onGoogleLogin&&<>
          <div style={{display:'flex',alignItems:'center',gap:8,margin:'12px 0'}}>
            <div style={{flex:1,height:1,background:'#dceee8'}}/><span style={{fontSize:11,color:'#b0c8c0'}}>{t('common.or')}</span>
            <div style={{flex:1,height:1,background:'#dceee8'}}/>
          </div>
          {mode==='login'&&<AgeConfirmRow checked={age13} onChange={v=>{setAge13(v);setLocalError('');}}/>}
          <button className="yg8-secondary" disabled={authLoading} onClick={()=>{
            /* 【v51.5】Googleはログインのタブからも新規登録になりうる。OAuth開始前にどちらのタブでも13歳以上を確認する */
            if(!age13){setLocalError(t('legal.age13Need'));return;}
            onGoogleLogin();
          }}>{t('auth.google')}</button>
        </>}
        {!onGoogleLogin&&mode==='login'&&<p className="entry-help">{ytGetLang()==='ja'?'以前Googleを使っていた方は、登録時と同じメールアドレスでパスワードの再設定をお試しください。':'Used Google before? Reset your password with the same email address instead of creating a new account.'}</p>}
        <button className="entry-switch" disabled={authLoading} onClick={()=>{
          clearAuth();setMode(mode==='login'?'register':'login');setLocalError('');setLocalNotice('');setPass('');setAge13(false);
        }}>{mode==='login'?(ytGetLang()==='ja'?'はじめての方は新規登録':'New here? Create an account'):(ytGetLang()==='ja'?'登録済みの方はログイン':'Already registered? Log in')}</button>
        <button className="entry-guide" disabled={authLoading} onClick={()=>{clearAuth();setPass('');setAge13(false);setLocalNotice('');setLocalError('');onLeaveLogin?.();setStep(0);}}>{t('common.back')}</button>
      </div>
    </div>
  );
}



function RegisterScreen({onTrial,onDone,onLogin,onRegister,onGoogleLogin,onResetPassword,authLoading,clearAuth,authError,authNotice,hasSession}){
  // 【修正】すでにSupabaseのログイン済み(hasSession)なら、マーケティング画面や認証フォームは
  // 不要なので、最初からプロフィール設定(step4)を表示する。
  const [step,setStep]=useState(()=>hasSession?4:0);
  const [selActs,setSelActs]=useState([]);
  const [freq,setFreq]=useState(null);
  const [name,setName]=useState('');
  const [bio,setBio]=useState('');
  const [email,setEmail]=useState('');
  const [pass,setPass]=useState('');
  const [mode,setMode]=useState('register');
  const [localNotice,setLocalNotice]=useState('');
  const [localError,setLocalError]=useState('');
  // 【新規追加】パスワードを忘れた方向けの再設定モード
  const [resetMode,setResetMode]=useState(false);
  const [resetEmail,setResetEmail]=useState('');
  // 【v50新規追加】13歳以上の確認（新規登録のときだけ使う。保存はしない）
  const [age13,setAge13]=useState(false);
  const toggle=id=>setSelActs(s=>s.includes(id)?s.filter(x=>x!==id):[...s,id]);
  const goOnboard=()=>setStep(4);
  const startTrial=()=>(!hasSession&&onTrial)?onTrial():goOnboard();
  const cards=[
    {emoji:'🐼',img:'./assets/onboarding/panjiro_onboarding_welcome.webp',imgFallback:'./assets/onboarding/panjiro_onboarding_welcome.png',imgAlt:t('alt.obWelcome'),kicker:'WELCOME',title:t('onboard.c1title'),text:t('onboard.c1text'),btn:t('onboard.c1btn')},
    {emoji:'🐼💬',img:'./assets/onboarding/panjiro_onboarding_talk.webp',imgFallback:'./assets/onboarding/panjiro_onboarding_talk.png',imgAlt:t('alt.obTalk'),kicker:'PANDA TALK',title:t('onboard.c2title'),text:t('onboard.c2text'),btn:t('onboard.c2btn')},
    {emoji:'🐼🏠',img:'./assets/onboarding/panjiro_onboarding_room.webp',imgFallback:'./assets/onboarding/panjiro_onboarding_room.png',imgAlt:t('alt.obRoom'),kicker:'PANDA ROOM',title:t('onboard.c3title'),text:t('onboard.c3text'),btn:t('onboard.c3btn')}
  ];

  if(step===0)return <EntryChoices trial={startTrial} notice={authNotice} choose={next=>{clearAuth();setMode(next);setStep(3);}}/>;
  if(step<3){
    const c=cards[step];
    return(
      <div className="welcome-screen">
        <div className="welcome-bg-orb orb-one"/><div className="welcome-bg-orb orb-two"/>
        <div className="welcome-hero fade-up">
          <div className="welcome-badge">{c.kicker}</div>
          {/* 【v46.3】絵文字パンダ→パンジロー画像。画像が無い場合は従来どおり絵文字を表示 */}
          <div className={c.img?'welcome-panda welcome-panda-photo':'welcome-panda'}>
            {c.img?<img className="welcome-panda-img" src={c.img} onError={(e)=>{e.currentTarget.onerror=null;e.currentTarget.src=c.imgFallback;}} alt={c.imgAlt}/>:c.emoji}
          </div>
          <h1>{c.title.split('\n').map((t,i)=><React.Fragment key={i}>{t}{i<c.title.split('\n').length-1&&<br/>}</React.Fragment>)}</h1>
          <p>{c.text}</p>
          <div className="welcome-feature-row">
            <span>{t('onboard.f1')}</span><span>{t('onboard.f2')}</span><span>{t('onboard.f3')}</span>
          </div>
          <div className="welcome-dots">{cards.map((_,i)=><span key={i} className={i===step?'active':''}/>)}</div>
          <button className="welcome-main-btn" onClick={()=>setStep(step+1)}>{c.btn}</button>
          {step===0&&<button className="welcome-sub-btn" onClick={startTrial}>{t('welcome.ctaTrial')}</button>}
          {step>0&&<button className="welcome-sub-btn" onClick={()=>setStep(step-1)}>{t('common.back')}</button>}
          {step===0&&<button className="welcome-sub-btn" onClick={()=>setStep(3)}>{t('auth.toRegisterScreen')}</button>}
          {step===0&&<LangSwitch/>}
        </div>
      </div>
    );
  }

  // 【新規追加】パスワード再設定モードの画面
  if(step===3&&resetMode)return(
    <div className="welcome-screen auth-entry-screen">
      <div className="auth-entry-card entry-static">
        <EntryPanda/>
        <h1>{t('auth.resetTitle')}</h1>
        <p>{t('auth.resetLead')}</p>
        <label className="lbl" htmlFor="entry-email">{t('auth.email')}</label>
        <input id="entry-email" type="email" inputMode="email" autoComplete="email" className="field" placeholder="example@email.com" value={resetEmail} onChange={e=>setResetEmail(e.target.value)} autoCapitalize="none"/>
        {(authError||authNotice)&&<div className={`auth-entry-msg ${authError?'err':''}`}>{authError||authNotice}</div>}
        <button className="welcome-main-btn" disabled={authLoading} onClick={async()=>{
          if(onResetPassword)await onResetPassword(resetEmail);
        }}>{authLoading?t('common.sending'):t('auth.sendReset')}</button>
        <button className="welcome-sub-btn" disabled={authLoading} onClick={()=>{clearAuth();setResetMode(false);}}>{t('auth.backToLogin')}</button>
      </div>
    </div>
  );

  if(step===3)return(
    <div className="welcome-screen auth-entry-screen">
      <div className="auth-entry-card entry-static">
        <EntryPanda/>
        <h1>{mode==='login'?t('auth.tabLogin'):t('auth.tabRegister')}</h1>
        <p>{mode==='login'?(ytGetLang()==='ja'?'登録したメールアドレスでログインしてください。':'Use the email you signed up with.'):(ytGetLang()==='ja'?'メールアドレスでアカウントを作ります。':'Create an account with your email.')}</p>
        <label className="lbl" htmlFor="entry-email">{t('auth.email')}</label>
        <input id="entry-email" type="email" inputMode="email" autoComplete="email" className="field" placeholder="example@email.com" value={email} onChange={e=>setEmail(e.target.value)} autoCapitalize="none"/>
        <label className="lbl" htmlFor="entry-password">{t('auth.password')}</label>
        <input id="entry-password" autoComplete={mode==='login'?'current-password':'new-password'} className="field" type="password" placeholder={t(mode==='login'?'auth.passwordPhLogin':'auth.passwordPh')} value={pass} onChange={e=>setPass(e.target.value)}/>
        {mode==='login'&&<button className="welcome-sub-btn" style={{marginTop:-4,marginBottom:6}} disabled={authLoading} onClick={()=>{clearAuth();setLocalError('');setLocalNotice('');setPass('');setResetEmail(email);setResetMode(true);}}>{t('auth.forgot')}</button>}
        {/* 【v50新規追加】新規登録のときだけ、13歳以上の確認と規約同意を表示する */}
        {mode==='register'&&<><AgeConfirmRow checked={age13} onChange={v=>{setAge13(v);setLocalError('');}}/><LegalConsentNote/></>}
        {(localError||authError||authNotice||localNotice)&&<div className={`auth-entry-msg ${(localError||authError)?'err':''}`}>{localError||authError||authNotice||localNotice}</div>}
        {/* 【修正】入力チェックを必ず行い、Supabaseでの成功・失敗に応じて画面を切り替える。
            以前は結果を確認せずに必ずgoOnboard()していたが、それを廃止した。 */}
        <button className="welcome-main-btn" disabled={authLoading} onClick={async()=>{
          setLocalNotice('');setLocalError('');
          /* 【v50新規追加】13歳未満はアカウントを作成できない。認証処理そのものは無変更。 */
          if(mode==='register'&&!age13){setLocalError(t('legal.age13Need'));return;}
          /* 【v51.4.2】新規登録のときだけ8文字以上を必須にする（ログインは文字数で弾かない） */
          const validationError=validateAuthInput(email,pass,mode==='register'?'signup':'login');
          if(validationError){setLocalError(validationError);return;}
          if(mode==='register'&&onRegister){
            const result=await onRegister(email,pass);
            if(!result||!result.success)return; // エラーはauthErrorで表示される
            if(result.needsConfirmation)return; // 確認メール送信画面へ（親側で切り替わる）
            goOnboard();
            return;
          }
          if(mode==='login'&&onLogin){
            const result=await onLogin(email,pass);
            if(!result||!result.success)return; // エラーはauthErrorで表示される
            goOnboard();
          }
        }}>{authLoading?t('common.checking'):mode==='register'?(ytGetLang()==='ja'?'無料で登録する':'Create account'):t('auth.submitLogin')}</button>
        {onGoogleLogin&&<>
          <div style={{display:'flex',alignItems:'center',gap:8,margin:'10px 0'}}>
            <div style={{flex:1,height:1,background:'#dceee8'}}/><span style={{fontSize:11,color:'#b0c8c0'}}>{t('common.or')}</span>
            <div style={{flex:1,height:1,background:'#dceee8'}}/>
          </div>
          {mode==='login'&&<AgeConfirmRow checked={age13} onChange={v=>{setAge13(v);setLocalError('');}}/>}
          <button className="welcome-sub-btn" disabled={authLoading} onClick={()=>{
            /* 【v51.5】Googleはログインのタブからも新規登録になりうる。OAuth開始前にどちらのタブでも13歳以上を確認する */
            if(!age13){setLocalError(t('legal.age13Need'));return;}
            onGoogleLogin();
          }}>{t('auth.google')}</button>
        </>}
        {!onGoogleLogin&&mode==='login'&&<p className="entry-help">{ytGetLang()==='ja'?'以前Googleを使っていた方は、登録時と同じメールアドレスでパスワードの再設定をお試しください。':'Used Google before? Reset your password with the same email address instead of creating a new account.'}</p>}
        <button className="entry-switch" disabled={authLoading} onClick={()=>{
          clearAuth();setMode(mode==='login'?'register':'login');setLocalError('');setLocalNotice('');setPass('');setAge13(false);
        }}>{mode==='login'?(ytGetLang()==='ja'?'はじめての方は新規登録':'New here? Create an account'):(ytGetLang()==='ja'?'登録済みの方はログイン':'Already registered? Log in')}</button>
        <button className="entry-guide" disabled={authLoading} onClick={()=>{clearAuth();setPass('');setAge13(false);setLocalNotice('');setLocalError('');setStep(0);}}>{t('common.back')}</button>
      </div>
    </div>
  );

  if(step===4)return(
    <div style={{height:'100%',overflowY:'auto'}}>
      <PH msg={t('setup.ph1')} sub={t('setup.ph1sub')}/>
      <div style={{padding:'16px 14px 100px'}} className="fade-up">
        <div className="step-dots"><div className="step-dot done"/><div className="step-dot"/></div>
        <div style={{fontSize:10,color:'#7aada0',fontWeight:700,marginBottom:3}}>STEP 1 / 2</div>
        <div style={{fontSize:18,fontWeight:800,color:'#1a4038',marginBottom:3}}>{t('setup.q1')}</div>
        <div style={{fontSize:12,color:'#7aada0',marginBottom:14}}>{t('setup.q1sub')}</div>
        <div style={{display:'flex',flexWrap:'wrap',gap:8,marginBottom:16}}>
          {ACTS.map(a=><button key={a.id} className={`chip${selActs.includes(a.id)?' sel':''}`} onClick={()=>toggle(a.id)}>{a.icon} {tl(a)}</button>)}
        </div>
        <div style={{fontSize:12,color:'#7aada0',fontWeight:700,marginBottom:8}}>{t('setup.q2')}</div>
        <div style={{display:'flex',gap:8,flexWrap:'wrap',marginBottom:16}}>
          {FREQS.map(f=><button key={f.id} className={`chip${freq===f.id?' sel':''}`} onClick={()=>setFreq(f.id)} style={{fontSize:12,padding:'7px 12px'}}>{tl(f)}</button>)}
        </div>
        <div style={{fontSize:11,color:'#7aada0',lineHeight:1.65,background:'#e4f5f0',borderRadius:12,padding:'10px 13px',marginBottom:16}}>
          {t('setup.note')}
        </div>
        <button className="btn btn-primary" disabled={!selActs.length||!freq} onClick={()=>setStep(5)}>{t('setup.next')}</button>
      </div>
    </div>
  );

  return(
    <div style={{height:'100%',overflowY:'auto'}}>
      <PH msg={t('setup.ph2')} sub={t('setup.ph2sub')}/>
      <div style={{padding:'16px 14px 100px'}} className="fade-up">
        <div className="step-dots"><div className="step-dot done"/><div className="step-dot done"/></div>
        <div style={{fontSize:10,color:'#7aada0',fontWeight:700,marginBottom:3}}>STEP 2 / 2</div>
        <div style={{fontSize:18,fontWeight:800,color:'#1a4038',marginBottom:12}}>{t('setup.q3')}</div>
        <label className="lbl">{t('setup.nick')}</label>
        <input className="field" style={{marginBottom:11}} placeholder={t('setup.nickPh')} value={name} onChange={e=>setName(e.target.value)} maxLength={20}/>
        <label className="lbl">{t('setup.bio')}</label>
        <input className="field" style={{marginBottom:18}} placeholder={t('setup.bioPh')} value={bio} onChange={e=>setBio(e.target.value)} maxLength={40}/>
        <button className="btn btn-primary" disabled={!name.trim()} onClick={()=>onDone({name:name.trim(),bio:bio.trim(),email:email.trim()})}>{t('setup.start')}</button>
        <button className="btn-ghost" onClick={()=>setStep(4)}>{t('common.back')}</button>
      </div>
    </div>
  );
}

/* ═══ ホーム ═══ */

function levelInfo(state,streak){
  const total=state.reports.length;
  if(total>=30||streak>=14)return{lv:t('status.lv4'),emoji:'🧘',next:t('status.lv4next')};
  if(total>=15||streak>=7)return{lv:t('status.lv3'),emoji:'🏆',next:t('status.lv3next')};
  if(total>=7||streak>=3)return{lv:t('status.lv2'),emoji:'🐼',next:t('status.lv2next')};
  return{lv:t('status.lv1'),emoji:'🌱',next:t('status.lv1next')};
}
function retentionMessage(state,streak,todayDone){
  if(todayDone)return t('status.retDone');
  if(state.reports.length===0)return t('status.retFirst');
  const days=dSince(state.reports[state.reports.length-1].ts);
  if(days>=7)return t('status.ret7');
  if(days>=3)return t('status.ret3');
  if(streak>=7)return t('status.retStreak7');
  if(streak>=3)return t('status.retStreak3');
  return t('status.retDefault');
}
function badgeList(state,streak){
  const total=state.reports.length;
  const acts=new Set(state.reports.map(r=>r.aid));
  return[
    {ok:total>=1,icon:'🌱',name:t('status.b1')},
    {ok:streak>=3,icon:'🔥',name:t('status.b2')},
    {ok:streak>=7,icon:'🏆',name:t('status.b3')},
    {ok:acts.size>=3,icon:'🎨',name:t('status.b4')},
    {ok:total>=10,icon:'🐼',name:t('status.b5')},
  ];
}
function todayMissions(state){
  const m=daily365Mission();
  const done=missionDoneToday(state);
  const total=missionCount(state);
  return [
    {...m, done, title:done?t('status.missionDone'):tl(m,'title'), text:done?t('status.missionDoneText'):tl(m,'text')},
    {icon:'🐼',title:t('status.pandaPoint'),text:t('misc.pt',{n:pandaPointCount(state)})},
    {icon:'🏡',title:t('status.roomLink'),text:t('status.roomLinkText',{n:total})}
  ];
}

function scrollToGuideTarget(id){
  const el=document.querySelector(`[data-guide-target="${id}"]`);
  if(el) el.scrollIntoView({behavior:'smooth',block:'start'});
}

/* ═══ 【v26新規追加】ホーム画面 表示設定 ═══
   v26「余白のある、毎日開きたくなるホーム画面」のための表示スイッチです。
   ここを true に戻すだけで、各カードがホーム画面に再表示されます。
   ※コンポーネント・関数・保存データ（localStorage/Supabase）は一切削除していません。 */
const HOME_SHOW={
  guideSteps:false,    // 今日のゆる順路（3つのSTEP案内）
  daily365Rich:false,  // 今日のひとこと（旧・装飾ありカード）※簡潔版を表示中
  statChips:false,     // 継続日数・今週日数・AI褒め待機中のチップ
  weekCard:false,      // この1週間カード
  naviCard:false,      // 今日のゆるナビ（レベル・来店日数・ゆるミッション・バッジ一覧・次の目標）
  moodCard:false,      // 気分診断・種目別おすすめ・今日の目標・今週のゆる継続スタンプ
  rewardGarden:false,  // ゆる花（RewardGarden）※将来コレクション機能で再利用予定
  chatRoom:false,      // パンダ相談室の常時表示 ※将来パンダタップで開く方式へ変更予定
  timeCapsule:false,   // タイムカプセルの常時表示
  memoryPeek:false,    // 思い出表示（MemoryPeek）
  legacyCta:false      // 旧・運動記録ボタン（緑グラデ版）※新デザインで表示中
};

function canShowEveningPair(checked,session,owner){
  const user=session?.user;
  return checked===true && typeof owner==='string' && !!owner.trim() && owner!=='guest'
    && user?.id===owner && !user.is_anonymous;
}
function HomeScreen({allowEveningPair=false,state,setState,streak,pct,aiLoad,onOpenReport,openRoomSignal,onRoomOpened}){
  // 【v27新規追加】パンダルーム専用ビュー(全画面)の表示状態。
  // リロードすると自動的にホームへ戻る(保存しない)ため、再読み込みでアプリが壊れない。
  const [showRoomFull,setShowRoomFull]=useState(false);
  // 【v38新規追加】記録後の「見に行く」を受け取ってパンダルームを全画面で開く。
  // 合図は一度使ったら親側で0に戻すので、あとからホームに戻っても勝手には開かない。
  useEffect(()=>{if(openRoomSignal){setShowRoomFull(true);onRoomOpened&&onRoomOpened();}},[openRoomSignal]);
  const homeAnchorRef=useRef(null);              // ポータル先(デバイス枠)を探すための起点
  const [roomLayer,setRoomLayer]=useState(null);
  useEffect(()=>{setRoomLayer(roomLayerTarget(homeAnchorRef.current));},[]);
  // 【v28新規追加】来店の1日1回判定。
  // ここ(HomeScreenマウント時)で1回だけ行うので、パンダルームの開閉や
  // 全画面の出入り・再読み込みでは木の実が重複付与されない(クレーム方式)。
  const [entryTalk,setEntryTalk]=useState(null);
  useEffect(()=>{
    try{
      const v=ensureDailyVisit(state.auth);
      if(v.firstToday)trackEvent('app_open'); // 計測: 1日1回だけ
      if(v.needReward&&setState){
        // 木の実のおすそわけ = 内部的には pandaPoints +2 (既存構造・既存保存経路のまま)
        setState(s=>({...s,pandaPoints:(s.pandaPoints||0)+2}));
      }
      let talk=buildRoomEntryTalk({gap:v.gap,needGreet:v.needGreet,needReward:v.needReward,name:(state.user&&state.user.name)||t('misc.you')});
      // 【v30新規追加】初回専用発言(アカウントにつき1回だけ・バイブル§5.2)
      try{
        const ps=loadPandaStats(state.auth);
        if(!ps.firstRoomGreetingShown){
          const line=t('room.firstGreet');
          if(talk&&talk.lines)talk={...talk,lines:[line].concat(talk.lines)};
          else talk={lines:[line],joy:0};
          bumpPandaStats(state.auth,s=>{s.firstRoomGreetingShown=true;return s;});
        }
      }catch(e){}
      if(talk)setEntryTalk(talk);
    }catch(e){}
  },[]);
  // 全画面ビュー表示中は、うしろのホーム画面がスクロールしないようにロックする
  useEffect(()=>{
    if(!showRoomFull||!roomLayer||!roomLayer.querySelector)return;
    const scr=roomLayer.querySelector('.screen');
    const prev=scr?scr.style.overflow:'';
    if(scr)scr.style.overflow='hidden';
    return()=>{if(scr)scr.style.overflow=prev;};
  },[showRoomFull,roomLayer]);
  const [selectedMood,setSelectedMood]=useState(state.mood||'genki');
  const mood=moodInfo(selectedMood);
  const [supportCat,setSupportCat]=useState(mood.cat||'walk');
  useEffect(()=>{setSupportCat(mood.cat||'walk');},[selectedMood]);
  const support=dailySupport(supportCat);
  const daily365=daily365Message();
  const dailyMission=daily365Mission();
  const dailyMissionDone=missionDoneToday(state);
  const todayMissionKey=missionDayKey();
  const missionTotal=missionCount(state);
  const pandaPoints=pandaPointCount(state);
  const completeDailyMission=()=>{
    trackEvent('mission_completed'); // 【v28新規追加】計測
    if(dailyMissionDone)return;
    setState(s=>({
      ...s,
      completedMissions:{...(s.completedMissions||{}),[todayMissionKey]:{...dailyMission,ts:Date.now()}},
      missionHistory:[...(s.missionHistory||[]),{...dailyMission,dayKey:todayMissionKey,ts:Date.now()}],
      pandaPoints:(s.pandaPoints||0)+(dailyMission.points||5)
    }));
  };
  const supportLabel=tl(SUPPORT_CATS.find(c=>c.id===supportCat))||tl(SUPPORT_CATS[0]);
  const days=[];
  for(let i=6;i>=0;i--){
    const d=new Date();d.setDate(d.getDate()-i);d.setHours(0,0,0,0);
    const k=dk(d);
    days.push({k,done:state.reports.some(r=>dk(r.ts)===k),isToday:i===0,lbl:'日月火水木金土'[d.getDay()]});
  }
  const todayDone=state.reports.some(r=>dk(r.ts)===tk());
  const isComeback=state.reports.length>0&&dSince(state.reports[state.reports.length-1].ts)>=3&&!todayDone;
  const emotion=pandaEmotion({moodId:selectedMood,streak,visits:state.visits||1,todayDone,isComeback});
  const level=levelInfo(state,streak);
  const badges=badgeList(state,streak);
  const missions=todayMissions(state);
  const rmsg=retentionMessage(state,streak,todayDone);

  return(
    <div className="fade-up">
      {/* ① 挨拶＋ゆるパンダのひとこと（既存PHヘッダーを維持） */}
      <PH msg={t('home.greet',{name:state.user.name})}
          sub={todayDone?t('home.subDone'):isComeback?t('home.subComeback'):t('home.subDefault')}
          pct={pct}/>

      {/* ② パンダルーム（v26：ホーム上部へ移動・主役表示。hero指定で周囲の説明を最小化） */}
      <div data-guide-target="room" style={{scrollMarginTop:12}}>
        <RoomErrorBoundary>
          {/* 【v42.2】全画面パンダルームを開いているあいだは、裏に隠れているこちらの
              ミニアクションのタイマーを止める(二重に動かさない・無駄に動かさない) */}
          <PandaRoom allowEveningPair={allowEveningPair} state={state} setState={setState} streak={streak} hero={true} entryTalk={entryTalk} paused={showRoomFull}/>
        </RoomErrorBoundary>
      </div>

      {/* 【v27新規追加】パンダルーム専用ビュー(全画面)を開くボタン */}
      <button type="button" ref={homeAnchorRef} className="room-visit-btn" onClick={()=>{trackEvent('panda_room_open');setShowRoomFull(true);}}>{t('home.roomVisit')}</button>

      {/* 【v27新規追加】パンダルーム専用ビュー（全画面）。「ホームへ戻る」または画像内の「ホームへ」で閉じる。
          .fade-upのtransformの影響を受けないよう、デバイス枠へポータル描画する */}
      {showRoomFull&&roomLayer&&ReactDOM.createPortal(
        <div className="room-full-view">
          <div className="room-full-head">
            <button type="button" className="room-full-back" aria-label={t('home.roomBack')} onClick={()=>setShowRoomFull(false)}>{t('home.roomBack')}</button>
            <div className="room-full-title">{t('home.roomTitle')}</div>
            <div style={{width:104,flexShrink:0}}/>
          </div>
          <div className="room-full-body">
            <RoomErrorBoundary onExit={()=>setShowRoomFull(false)}>
              <PandaRoom allowEveningPair={allowEveningPair} state={state} setState={setState} streak={streak} fullView={true} onExitRoom={()=>setShowRoomFull(false)}/>
            </RoomErrorBoundary>
          </div>
        </div>
      ,roomLayer)}

      {/* ③ 今日の運動を記録する（v26：主要アクションとして大きく表示。onOpenReportの遷移は従来どおり） */}
      <div className="card home-cta-card" onClick={onOpenReport} role="button">
        <div className="home-cta-plus">＋</div>
        <div className="home-cta-text">
          <div className="home-cta-title">{t('home.ctaTitle')}</div>
          <div className="home-cta-sub">{t('home.ctaSub')}</div>
        </div>
        <div className="home-cta-arrow">›</div>
      </div>

      {/* AI褒めの読み込み表示（記録直後だけ一時的に出る既存機能。常時表示ではないため維持） */}
      {aiLoad&&(
        <div className="card" style={{marginTop:10}}>
          <div style={{display:'flex',alignItems:'center',gap:12}}>
            <div style={{width:36,height:36,borderRadius:'50%',background:'#4DB89E',display:'flex',alignItems:'center',justifyContent:'center',fontSize:18,flexShrink:0}}>🐼</div>
            <div><div style={{fontSize:12,color:'#7aada0',marginBottom:4,fontWeight:600}}>{t('home.aiName')}</div><div className="dot-anim"><span/><span/><span/></div></div>
          </div>
        </div>
      )}

      {/* ④ 今日のひとこと（v26：簡潔版カード。365日データと自動切替処理はそのまま利用） */}
      <div className="card home-daily-simple">
        {/* 【v51.4.4】「365日中○日目」(日英とも)は継続日数と誤解されやすいため表示のみ削除。本文の決定ロジック(daily365Message)は無変更 */}
        <div className="home-daily-label">{t('home.dailyLabel')}</div>
        <div className="home-daily-text">{daily365.text}</div>
      </div>

      {/* おかえりメッセージ（世界観の中核のため維持） */}
      {isComeback&&(
        <div className="card" style={{background:'linear-gradient(135deg,#fff5ed,#ffe4d4)',border:'1.5px solid rgba(255,107,107,0.18)'}}>
          <div style={{fontSize:13,fontWeight:700,color:'#c04040',marginBottom:5}}>{t('home.comebackTitle')}</div>
          <div style={{fontSize:13,color:'#5a3030',lineHeight:1.7}}>{t('home.comebackText')}</div>
        </div>
      )}

      {/* ⑤ 最近の記録（v26：最新1件のみ） */}
      {state.reports.length>0&&(
        <div className="card">
          <div className="card-title">{t('home.recentTitle')}</div>
          {/* 【v26変更】表示は最新1件のみ。元に戻す場合は slice(-1) を slice(-3) に変更 */}
          {state.reports.slice(-1).reverse().map(r=>{
            const a=ACTS.find(x=>x.id===r.aid);
            return(
              <div key={r.id} className="rec-row">
                <div><div style={{fontSize:13,fontWeight:600,color:'#1a3030'}}>{a?.icon} {tl(a)}</div>{r.note&&<div style={{fontSize:11,color:'#a0b8b0',marginTop:1}}>{r.note}</div>}{r.photo&&<div className="rec-photo-mark">{t('home.photoMark')}</div>}</div>
                {r.photo&&<img src={r.photo.dataUrl} className="rec-thumb" alt={t('alt.recPhoto')}/>}
                <span className="rec-tag">{fmtTs(r.ts)}</span>
              </div>
            );
          })}
        </div>
      )}

      {/* ═══
          【v26でホームから非表示にしたカード】
          機能・関数・保存データは一切削除していません。
          下の HOME_SHOW の各フラグを true に戻すだけで再表示できます。
          将来、別画面やメニューへ移設する際もこのブロックを移動するだけです。
         ═══ */}
      {HOME_SHOW.guideSteps&&(
      <div className="card" style={{marginTop:10,background:'linear-gradient(135deg,#fff7df,#eafff7)',border:'1.5px solid rgba(77,184,158,0.18)',boxShadow:'0 8px 22px rgba(77,184,158,0.12)'}}>
        <div style={{display:'flex',gap:12,alignItems:'flex-start',marginBottom:12}}>
          <div style={{width:52,height:52,borderRadius:'20px',background:'#ffffff',display:'flex',alignItems:'center',justifyContent:'center',boxShadow:'0 5px 14px rgba(0,0,0,0.07)',flexShrink:0}}><PandaMascot variant="happy" size="xs"/></div>
          <div style={{flex:1,minWidth:0}}>
            <div style={{fontSize:12,color:'#4DB89E',fontWeight:900,marginBottom:4}}>今日のゆる順路</div>
            <div style={{fontSize:17,color:'#1a5044',fontWeight:900,lineHeight:1.45}}>迷ったら、この順番でOKだよ〜🐼</div>
            <div style={{fontSize:11,color:'#7aada0',fontWeight:700,marginTop:4}}>まず気分、次にミッション、最後にパンダルームを見に行こう</div>
          </div>
        </div>
        <div style={{display:'grid',gridTemplateColumns:'repeat(3,1fr)',gap:8}}>
          <button onClick={()=>scrollToGuideTarget('mood')} className="guide-step-btn" style={{border:'none',borderRadius:18,padding:'12px 8px',background:'#ffffff',boxShadow:'0 3px 10px rgba(0,0,0,0.06)',cursor:'pointer',textAlign:'center'}}>
            <div style={{fontSize:22,marginBottom:5}}>😊</div>
            <div style={{fontSize:10,color:'#7aada0',fontWeight:900,marginBottom:3}}>STEP 1</div>
            <div style={{fontSize:12,color:'#1a5044',fontWeight:900,lineHeight:1.35}}>今日の気分を<br/>選んでね！</div>
          </button>
          <button onClick={()=>scrollToGuideTarget('mission')} className="guide-step-btn" style={{border:'none',borderRadius:18,padding:'12px 8px',background:'#ffffff',boxShadow:'0 3px 10px rgba(0,0,0,0.06)',cursor:'pointer',textAlign:'center'}}>
            <div style={{fontSize:22,marginBottom:5}}>🎯</div>
            <div style={{fontSize:10,color:'#7aada0',fontWeight:900,marginBottom:3}}>STEP 2</div>
            <div style={{fontSize:12,color:'#1a5044',fontWeight:900,lineHeight:1.35}}>ミッションを<br/>やってみよう！</div>
          </button>
          <button onClick={()=>scrollToGuideTarget('room')} className="guide-step-btn" style={{border:'none',borderRadius:18,padding:'12px 8px',background:'#ffffff',boxShadow:'0 3px 10px rgba(0,0,0,0.06)',cursor:'pointer',textAlign:'center'}}>
            <div style={{fontSize:22,marginBottom:5}}>🏠</div>
            <div style={{fontSize:10,color:'#7aada0',fontWeight:900,marginBottom:3}}>STEP 3</div>
            <div style={{fontSize:12,color:'#1a5044',fontWeight:900,lineHeight:1.35}}>パンダルームを<br/>見てみよう！</div>
          </button>
        </div>
      </div>
      )}
      {HOME_SHOW.daily365Rich&&(
      <div className="card daily-365-card" style={{marginTop:10,background:'linear-gradient(135deg,#fff8e8,#f2fff9)',border:'1.5px solid rgba(240,180,80,0.22)'}}>
        <div style={{display:'flex',alignItems:'center',gap:12}}>
          <div style={{width:48,height:48,borderRadius:'18px',background:'#ffffff',display:'flex',alignItems:'center',justifyContent:'center',fontSize:25,boxShadow:'0 4px 12px rgba(0,0,0,0.06)',flexShrink:0}}>🐼</div>
          <div style={{flex:1,minWidth:0}}>
            <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',gap:8,marginBottom:5}}>
              <div style={{fontSize:12,color:'#c29244',fontWeight:900}}>今日のひとこと</div>
              <div style={{fontSize:10,color:'#4DB89E',fontWeight:900,background:'#e9fbf4',borderRadius:999,padding:'5px 8px'}}>{t('home.dailyDay',{n:daily365.day})}</div>
            </div>
            <div style={{fontSize:15,color:'#3f4f49',lineHeight:1.65,fontWeight:800}}>{daily365.text}</div>
            <div style={{fontSize:10,color:'#9bb8b0',fontWeight:700,marginTop:6}}>毎日ひとつ、自動で切り替わるよ</div>
          </div>
        </div>
      </div>
      )}
      {HOME_SHOW.statChips&&(
      <div style={{display:'flex',gap:8,padding:'10px 13px 2px',flexWrap:'wrap'}}>
        <div style={{background:'white',borderRadius:999,padding:'6px 12px',boxShadow:'0 2px 8px rgba(0,0,0,0.07)',fontSize:12,fontWeight:700,color:'#e85858'}}>🔥 {streak}日継続</div>
        <div style={{background:'white',borderRadius:999,padding:'6px 12px',boxShadow:'0 2px 8px rgba(0,0,0,0.07)',fontSize:12,fontWeight:700,color:'#e8a820'}}>📅 今週{days.filter(d=>d.done).length}日</div>
        <div style={{background:'white',borderRadius:999,padding:'6px 12px',boxShadow:'0 2px 8px rgba(0,0,0,0.07)',fontSize:12,fontWeight:700,color:'#4DB89E'}}>🐼 AI褒め待機中</div>
      </div>
      )}
      {HOME_SHOW.weekCard&&(
      <div className="card" style={{marginTop:10}}>
        <div className="card-title">🗓 この1週間</div>
        <div className="week-dots">
          {days.map(d=><div key={d.k} className={`wdot ${d.done?'done':d.isToday?'today':'empty'}`}>{d.lbl}</div>)}
        </div>
        <div style={{fontSize:11,color:'#7aada0',marginTop:7,textAlign:'right'}}>動けた日 {days.filter(d=>d.done).length} / 7</div>
      </div>
      )}
      {HOME_SHOW.naviCard&&(
      <div className="card" data-guide-target="mission" style={{scrollMarginTop:12,background:'linear-gradient(135deg,#fffdf4,#f3fff9)',border:'1.5px solid rgba(77,184,158,0.18)'}}>
        <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',gap:10,marginBottom:10}}>
          <div>
            <div style={{fontSize:12,color:'#7aada0',fontWeight:800}}>今日のゆるナビ</div>
            <div style={{fontSize:18,fontWeight:900,color:'#1a5044',marginTop:2}}>{level.emoji} {level.lv}</div>
          </div>
          <div style={{fontSize:11,color:'#4DB89E',fontWeight:800,background:'#e9fbf4',borderRadius:999,padding:'7px 10px'}}>来店 {state.visits||1}日目</div>
        </div>
        <div style={{fontSize:13,color:'#435f58',lineHeight:1.65,background:'white',borderRadius:15,padding:'11px 12px',border:'1px solid #e8f3ef',marginBottom:12}}>{rmsg}</div>
        <div style={{display:'grid',gridTemplateColumns:'repeat(3,1fr)',gap:8,marginBottom:12}}>
          {missions.map((m,i)=><div key={i} style={{background:'#ffffff',border:'1px solid #e8f3ef',borderRadius:15,padding:'10px 8px',textAlign:'center'}}>
            <div style={{fontSize:20,marginBottom:4}}>{m.icon}</div>
            <div style={{fontSize:11,fontWeight:900,color:'#1a5044',marginBottom:4}}>{tl(m,'title')}</div>
            <div style={{fontSize:10,color:'#7aada0',lineHeight:1.45}}>{tl(m,'text')}</div>
          </div>)}
        </div>
        <div style={{display:'flex',gap:6,flexWrap:'wrap'}}>
          {badges.map((b,i)=><span key={i} style={{fontSize:10,fontWeight:800,borderRadius:999,padding:'6px 8px',background:b.ok?'#e7f7f1':'#f4f8f6',color:b.ok?'#3da888':'#b8c8c2',border:'1px solid '+(b.ok?'#cdeee2':'#e4efeb')}}>{b.icon} {b.name}</span>)}
        </div>
        <div style={{fontSize:10,color:'#9bb8b0',marginTop:9}}>次の目標：{level.next}</div>
      </div>
      )}
      {HOME_SHOW.moodCard&&(
      <div className="card" data-guide-target="mood" style={{scrollMarginTop:12,background:'linear-gradient(135deg,#ffffff,#f4fcf8)',border:'1.5px solid rgba(77,184,158,0.16)'}}>
        <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',gap:8,marginBottom:8}}>
          <div>
            <div style={{fontSize:12,color:'#7aada0',fontWeight:800}}>{t('mood.q')}</div>
            <div style={{fontSize:10,color:'#9bb8b0',fontWeight:700,marginTop:2}}>{t('mood.qSub')}</div>
          </div>
          <div style={{fontSize:10,color:'#4DB89E',fontWeight:900,background:'#e9fbf4',borderRadius:999,padding:'6px 9px'}}>{t('mood.aiChip')}</div>
        </div>
        <PandaEmotionCard emotion={emotion}/>
        <div style={{display:'grid',gridTemplateColumns:'repeat(2,1fr)',gap:8,marginBottom:12}}>
          {MOODS.map(m=><button key={m.id} className={`mood-choice-card ${selectedMood===m.id?'selected':''}`} onClick={()=>{setSelectedMood(m.id);setState&&setState(s=>({...s,mood:m.id}));}}>
            <div className="mood-choice-label">{tl(m)}</div>
            <MoodPandaFace variant={m.panda}/>
            <div className="mood-choice-tone">{tl(m,'tone')}</div>
          </button>)}
        </div>
        <div key={selectedMood} className="fade-up" style={{display:'flex',gap:9,alignItems:'flex-start',background:'#fffdf4',border:'1.5px solid #f3e4c8',borderRadius:18,padding:'12px 12px',marginBottom:12,boxShadow:'0 3px 12px rgba(240,180,80,0.08)'}}>
          <div style={{width:46,height:46,borderRadius:'18px',background:'#fff2d5',display:'flex',alignItems:'center',justifyContent:'center',flexShrink:0}}><PandaMascot variant={mood.panda||'happy'} size="xs"/></div>
          <div>
            <div style={{fontSize:11,color:'#c29244',fontWeight:900,marginBottom:3}}>{t('mood.check')}</div>
            <div style={{fontSize:13,color:'#4a3a20',lineHeight:1.65,fontWeight:700}}>{tl(mood,'message')}</div>
            <div style={{fontSize:11,color:'#4DB89E',fontWeight:800,marginTop:6}}>{t('mood.todayRec')}{tl(mood,'goal')}</div>
          </div>
        </div>
        <div style={{fontSize:11,color:'#7aada0',fontWeight:800,marginBottom:7}}>{t('mood.catChange')}</div>
        <div style={{display:'flex',gap:7,flexWrap:'wrap',marginBottom:12}}>
          {SUPPORT_CATS.map(c=><button key={c.id} className={`chip${supportCat===c.id?' sel':''}`} onClick={()=>setSupportCat(c.id)} style={{fontSize:11,padding:'7px 10px'}}>{c.icon} {tl(c)}</button>)}
        </div>
        <div style={{display:'flex',gap:12,alignItems:'stretch'}}>
          <div style={{flex:1,background:'#f8fffc',borderRadius:16,padding:'13px 12px',border:'1px solid #dceee8'}}>
            <div style={{fontSize:12,color:'#7aada0',fontWeight:700,marginBottom:6}}>{t('mood.todayGoal')}</div>
            <div style={{fontSize:21,fontWeight:800,color:'#1a5044',lineHeight:1.35}}>{support.goal}</div>
            <div style={{fontSize:11,color:'#4DB89E',marginTop:8,fontWeight:600}}>{t('mood.catOk',{cat:supportLabel})}</div>
          </div>
          <div style={{flex:1,background:'#fffaf2',borderRadius:16,padding:'13px 12px',border:'1px solid #f3e4c8'}}>
            <div style={{fontSize:12,color:'#c29244',fontWeight:700,marginBottom:6}}>{t('mood.catWord')}</div>
            <div style={{fontSize:13,color:'#4a3a20',lineHeight:1.65}}>{support.word}</div>
          </div>
        </div>
        <div style={{marginTop:12,background:'white',borderRadius:16,padding:'12px',border:'1px solid #e8f3ef'}}>
          <div style={{fontSize:12,color:'#7aada0',fontWeight:800,marginBottom:9}}>{t('mood.stamps')}</div>
          <div style={{display:'grid',gridTemplateColumns:'repeat(7,1fr)',gap:6}}>
            {days.map(d=><div key={d.k} style={{textAlign:'center'}}>
              <div style={{fontSize:10,color:'#8ab0a8',fontWeight:700,marginBottom:4}}>{d.lbl}</div>
              <div style={{height:30,borderRadius:12,display:'flex',alignItems:'center',justifyContent:'center',fontSize:15,fontWeight:800,background:d.done?'#e7f7f1':d.isToday?'#fff3d8':'#f4f8f6',color:d.done?'#4DB89E':d.isToday?'#d6a13a':'#b8c8c2',border:d.isToday?'1.5px solid #f0d28a':'1px solid #e4efeb'}}>{d.done?'◯':d.isToday?'△':'-'}</div>
            </div>)}
          </div>
        </div>
      </div>
      )}
      {HOME_SHOW.rewardGarden&&<RewardGarden state={state} streak={streak}/>}
      {HOME_SHOW.chatRoom&&<PandaChatRoom state={state} setState={setState}/>}
      {HOME_SHOW.timeCapsule&&<TimeCapsuleCard state={state} setState={setState}/>}
      {HOME_SHOW.memoryPeek&&<MemoryPeek state={state}/>}
      {HOME_SHOW.legacyCta&&(
      <div className="card" onClick={onOpenReport} style={{background:'linear-gradient(135deg,#a8d894,#7eb868)',border:'none',cursor:'pointer',transition:'transform 0.15s,box-shadow 0.15s'}} onMouseDown={e=>{e.currentTarget.style.transform='scale(0.98)';}} onMouseUp={e=>{e.currentTarget.style.transform='scale(1)';}} onMouseLeave={e=>{e.currentTarget.style.transform='scale(1)';}}>
        <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',color:'white'}}>
          <div style={{display:'flex',alignItems:'center',gap:10}}>
            <div style={{width:38,height:38,borderRadius:'50%',background:'white',display:'flex',alignItems:'center',justifyContent:'center',fontSize:22,color:'#7eb868',fontWeight:700}}>＋</div>
            <div>
              <div style={{fontSize:15,fontWeight:800,marginBottom:2}}>今日の運動を記録する</div>
              <div style={{fontSize:11,opacity:0.9}}>3タップで完了！</div>
            </div>
          </div>
          <div style={{fontSize:20}}>›</div>
        </div>
      </div>
      )}

      <div style={{height:8}}/>
    </div>
  );
}



const PANDA_CHAT_REPLIES = {
  "tired": [
    "疲れてるのに来てくれたの、もう満点だよ。深呼吸3回だけしよ🐼",
    "疲れてるのに来てくれたの、もう満点だよ。水を一口飲んで優勝☕",
    "疲れてるのに来てくれたの、もう満点だよ。首をゆっくり回したら花丸",
    "疲れてるのに来てくれたの、もう満点だよ。目を10秒閉じよ〜",
    "疲れてるのに来てくれたの、もう満点だよ。肩をくるっと1回で十分",
    "疲れてるのに来てくれたの、もう満点だよ。お風呂でリセットしよ",
    "疲れてるのに来てくれたの、もう満点だよ。早めに寝る作戦、最強",
    "疲れてるのに来てくれたの、もう満点だよ。ストレッチは明日の自分に丸投げOK",
    "疲れてるのに来てくれたの、もう満点だよ。今日は充電日でいこう",
    "疲れてるのに来てくれたの、もう満点だよ。パンダも隣でゴロゴロするね",
    "今日は休む才能を発揮する日〜。深呼吸3回だけしよ🐼",
    "今日は休む才能を発揮する日〜。水を一口飲んで優勝☕",
    "今日は休む才能を発揮する日〜。首をゆっくり回したら花丸",
    "今日は休む才能を発揮する日〜。目を10秒閉じよ〜",
    "今日は休む才能を発揮する日〜。肩をくるっと1回で十分",
    "今日は休む才能を発揮する日〜。お風呂でリセットしよ",
    "今日は休む才能を発揮する日〜。早めに寝る作戦、最強",
    "今日は休む才能を発揮する日〜。ストレッチは明日の自分に丸投げOK",
    "今日は休む才能を発揮する日〜。今日は充電日でいこう",
    "今日は休む才能を発揮する日〜。パンダも隣でゴロゴロするね",
    "肩の力を抜いたら、それだけでゆるいっぽ成功。深呼吸3回だけしよ🐼",
    "肩の力を抜いたら、それだけでゆるいっぽ成功。水を一口飲んで優勝☕",
    "肩の力を抜いたら、それだけでゆるいっぽ成功。首をゆっくり回したら花丸",
    "肩の力を抜いたら、それだけでゆるいっぽ成功。目を10秒閉じよ〜",
    "肩の力を抜いたら、それだけでゆるいっぽ成功。肩をくるっと1回で十分",
    "肩の力を抜いたら、それだけでゆるいっぽ成功。お風呂でリセットしよ",
    "肩の力を抜いたら、それだけでゆるいっぽ成功。早めに寝る作戦、最強",
    "肩の力を抜いたら、それだけでゆるいっぽ成功。ストレッチは明日の自分に丸投げOK",
    "肩の力を抜いたら、それだけでゆるいっぽ成功。今日は充電日でいこう",
    "肩の力を抜いたら、それだけでゆるいっぽ成功。パンダも隣でゴロゴロするね",
    "無理しない選択、かなりえらい。深呼吸3回だけしよ🐼",
    "無理しない選択、かなりえらい。水を一口飲んで優勝☕",
    "無理しない選択、かなりえらい。首をゆっくり回したら花丸",
    "無理しない選択、かなりえらい。目を10秒閉じよ〜",
    "無理しない選択、かなりえらい。肩をくるっと1回で十分",
    "無理しない選択、かなりえらい。お風呂でリセットしよ",
    "無理しない選択、かなりえらい。早めに寝る作戦、最強",
    "無理しない選択、かなりえらい。ストレッチは明日の自分に丸投げOK",
    "無理しない選択、かなりえらい。今日は充電日でいこう",
    "無理しない選択、かなりえらい。パンダも隣でゴロゴロするね",
    "今日は低速モードでいこう。深呼吸3回だけしよ🐼",
    "今日は低速モードでいこう。水を一口飲んで優勝☕",
    "今日は低速モードでいこう。首をゆっくり回したら花丸",
    "今日は低速モードでいこう。目を10秒閉じよ〜",
    "今日は低速モードでいこう。肩をくるっと1回で十分",
    "今日は低速モードでいこう。お風呂でリセットしよ",
    "今日は低速モードでいこう。早めに寝る作戦、最強",
    "今日は低速モードでいこう。ストレッチは明日の自分に丸投げOK",
    "今日は低速モードでいこう。今日は充電日でいこう",
    "今日は低速モードでいこう。パンダも隣でゴロゴロするね"
  ],
  "food": [
    "食べた幸せはちゃんと栄養〜。食後に1分立てば実質ゼロ🔥",
    "食べた幸せはちゃんと栄養〜。3分歩いたら伝説にしよ",
    "食べた幸せはちゃんと栄養〜。水を飲んでゆるリセット",
    "食べた幸せはちゃんと栄養〜。明日ちょい歩きで帳尻OK",
    "食べた幸せはちゃんと栄養〜。幸せカロリーはパンダが預かるね",
    "食べた幸せはちゃんと栄養〜。罪悪感はゴミ箱へぽい",
    "食べた幸せはちゃんと栄養〜。お腹をさすって深呼吸しよ",
    "食べた幸せはちゃんと栄養〜。今日は味わった自分を褒めよ",
    "食べた幸せはちゃんと栄養〜。写真撮ったなら飯テロ認定",
    "食べた幸せはちゃんと栄養〜。次の一歩はコンビニ遠回りでOK",
    "ラーメンは文化、反省はいらない🍜。食後に1分立てば実質ゼロ🔥",
    "ラーメンは文化、反省はいらない🍜。3分歩いたら伝説にしよ",
    "ラーメンは文化、反省はいらない🍜。水を飲んでゆるリセット",
    "ラーメンは文化、反省はいらない🍜。明日ちょい歩きで帳尻OK",
    "ラーメンは文化、反省はいらない🍜。幸せカロリーはパンダが預かるね",
    "ラーメンは文化、反省はいらない🍜。罪悪感はゴミ箱へぽい",
    "ラーメンは文化、反省はいらない🍜。お腹をさすって深呼吸しよ",
    "ラーメンは文化、反省はいらない🍜。今日は味わった自分を褒めよ",
    "ラーメンは文化、反省はいらない🍜。写真撮ったなら飯テロ認定",
    "ラーメンは文化、反省はいらない🍜。次の一歩はコンビニ遠回りでOK",
    "ピザを楽しめる人生、いいじゃん。食後に1分立てば実質ゼロ🔥",
    "ピザを楽しめる人生、いいじゃん。3分歩いたら伝説にしよ",
    "ピザを楽しめる人生、いいじゃん。水を飲んでゆるリセット",
    "ピザを楽しめる人生、いいじゃん。明日ちょい歩きで帳尻OK",
    "ピザを楽しめる人生、いいじゃん。幸せカロリーはパンダが預かるね",
    "ピザを楽しめる人生、いいじゃん。罪悪感はゴミ箱へぽい",
    "ピザを楽しめる人生、いいじゃん。お腹をさすって深呼吸しよ",
    "ピザを楽しめる人生、いいじゃん。今日は味わった自分を褒めよ",
    "ピザを楽しめる人生、いいじゃん。写真撮ったなら飯テロ認定",
    "ピザを楽しめる人生、いいじゃん。次の一歩はコンビニ遠回りでOK",
    "焼肉の日は心のタンパク質の日。食後に1分立てば実質ゼロ🔥",
    "焼肉の日は心のタンパク質の日。3分歩いたら伝説にしよ",
    "焼肉の日は心のタンパク質の日。水を飲んでゆるリセット",
    "焼肉の日は心のタンパク質の日。明日ちょい歩きで帳尻OK",
    "焼肉の日は心のタンパク質の日。幸せカロリーはパンダが預かるね",
    "焼肉の日は心のタンパク質の日。罪悪感はゴミ箱へぽい",
    "焼肉の日は心のタンパク質の日。お腹をさすって深呼吸しよ",
    "焼肉の日は心のタンパク質の日。今日は味わった自分を褒めよ",
    "焼肉の日は心のタンパク質の日。写真撮ったなら飯テロ認定",
    "焼肉の日は心のタンパク質の日。次の一歩はコンビニ遠回りでOK",
    "スイーツは心のストレッチ。食後に1分立てば実質ゼロ🔥",
    "スイーツは心のストレッチ。3分歩いたら伝説にしよ",
    "スイーツは心のストレッチ。水を飲んでゆるリセット",
    "スイーツは心のストレッチ。明日ちょい歩きで帳尻OK",
    "スイーツは心のストレッチ。幸せカロリーはパンダが預かるね",
    "スイーツは心のストレッチ。罪悪感はゴミ箱へぽい",
    "スイーツは心のストレッチ。お腹をさすって深呼吸しよ",
    "スイーツは心のストレッチ。今日は味わった自分を褒めよ",
    "スイーツは心のストレッチ。写真撮ったなら飯テロ認定",
    "スイーツは心のストレッチ。次の一歩はコンビニ遠回りでOK"
  ],
  "praise": [
    "今日も来てくれて本当にえらい。パンダが拍手してる👏",
    "今日も来てくれて本当にえらい。花丸を3つあげるね🌸",
    "今日も来てくれて本当にえらい。今日はごほうびの顔していい",
    "今日も来てくれて本当にえらい。胸を張って水飲も〜",
    "今日も来てくれて本当にえらい。小さくガッツポーズしよ",
    "今日も来てくれて本当にえらい。ゆるいっぽ界のスターだよ✨",
    "今日も来てくれて本当にえらい。未来の自分が喜んでる",
    "今日も来てくれて本当にえらい。その調子でゆるくいこ",
    "今日も来てくれて本当にえらい。えらすぎ警報発令中🐼",
    "今日も来てくれて本当にえらい。今夜は自分に優しくね",
    "ケンタロさん、ちゃんと前に進んでるよ。パンダが拍手してる👏",
    "ケンタロさん、ちゃんと前に進んでるよ。花丸を3つあげるね🌸",
    "ケンタロさん、ちゃんと前に進んでるよ。今日はごほうびの顔していい",
    "ケンタロさん、ちゃんと前に進んでるよ。胸を張って水飲も〜",
    "ケンタロさん、ちゃんと前に進んでるよ。小さくガッツポーズしよ",
    "ケンタロさん、ちゃんと前に進んでるよ。ゆるいっぽ界のスターだよ✨",
    "ケンタロさん、ちゃんと前に進んでるよ。未来の自分が喜んでる",
    "ケンタロさん、ちゃんと前に進んでるよ。その調子でゆるくいこ",
    "ケンタロさん、ちゃんと前に進んでるよ。えらすぎ警報発令中🐼",
    "ケンタロさん、ちゃんと前に進んでるよ。今夜は自分に優しくね",
    "続ける才能より戻る才能がすごい。パンダが拍手してる👏",
    "続ける才能より戻る才能がすごい。花丸を3つあげるね🌸",
    "続ける才能より戻る才能がすごい。今日はごほうびの顔していい",
    "続ける才能より戻る才能がすごい。胸を張って水飲も〜",
    "続ける才能より戻る才能がすごい。小さくガッツポーズしよ",
    "続ける才能より戻る才能がすごい。ゆるいっぽ界のスターだよ✨",
    "続ける才能より戻る才能がすごい。未来の自分が喜んでる",
    "続ける才能より戻る才能がすごい。その調子でゆるくいこ",
    "続ける才能より戻る才能がすごい。えらすぎ警報発令中🐼",
    "続ける才能より戻る才能がすごい。今夜は自分に優しくね",
    "小さな行動を積める人は強い。パンダが拍手してる👏",
    "小さな行動を積める人は強い。花丸を3つあげるね🌸",
    "小さな行動を積める人は強い。今日はごほうびの顔していい",
    "小さな行動を積める人は強い。胸を張って水飲も〜",
    "小さな行動を積める人は強い。小さくガッツポーズしよ",
    "小さな行動を積める人は強い。ゆるいっぽ界のスターだよ✨",
    "小さな行動を積める人は強い。未来の自分が喜んでる",
    "小さな行動を積める人は強い。その調子でゆるくいこ",
    "小さな行動を積める人は強い。えらすぎ警報発令中🐼",
    "小さな行動を積める人は強い。今夜は自分に優しくね",
    "自分を責めずに来たのえらい。パンダが拍手してる👏",
    "自分を責めずに来たのえらい。花丸を3つあげるね🌸",
    "自分を責めずに来たのえらい。今日はごほうびの顔していい",
    "自分を責めずに来たのえらい。胸を張って水飲も〜",
    "自分を責めずに来たのえらい。小さくガッツポーズしよ",
    "自分を責めずに来たのえらい。ゆるいっぽ界のスターだよ✨",
    "自分を責めずに来たのえらい。未来の自分が喜んでる",
    "自分を責めずに来たのえらい。その調子でゆるくいこ",
    "自分を責めずに来たのえらい。えらすぎ警報発令中🐼",
    "自分を責めずに来たのえらい。今夜は自分に優しくね"
  ],
  "skip": [
    "サボったんじゃなくて充電してたんだよ。今日は記録だけでOK🌱",
    "サボったんじゃなくて充電してたんだよ。1分だけ動けば再起動完了",
    "サボったんじゃなくて充電してたんだよ。パンダはずっと待ってたよ",
    "サボったんじゃなくて充電してたんだよ。また会えてうれしい🐼",
    "サボったんじゃなくて充電してたんだよ。深呼吸から始めよ",
    "サボったんじゃなくて充電してたんだよ。明日じゃなく今ここで復帰成功",
    "サボったんじゃなくて充電してたんだよ。責めるの禁止でいこう",
    "サボったんじゃなくて充電してたんだよ。小さく戻れば大勝利",
    "サボったんじゃなくて充電してたんだよ。今日はログインだけで花丸",
    "サボったんじゃなくて充電してたんだよ。ゆるく再開ボタン押そ",
    "戻ってきた時点で勝ち〜。今日は記録だけでOK🌱",
    "戻ってきた時点で勝ち〜。1分だけ動けば再起動完了",
    "戻ってきた時点で勝ち〜。パンダはずっと待ってたよ",
    "戻ってきた時点で勝ち〜。また会えてうれしい🐼",
    "戻ってきた時点で勝ち〜。深呼吸から始めよ",
    "戻ってきた時点で勝ち〜。明日じゃなく今ここで復帰成功",
    "戻ってきた時点で勝ち〜。責めるの禁止でいこう",
    "戻ってきた時点で勝ち〜。小さく戻れば大勝利",
    "戻ってきた時点で勝ち〜。今日はログインだけで花丸",
    "戻ってきた時点で勝ち〜。ゆるく再開ボタン押そ",
    "空白もちゃんと人生ログ。今日は記録だけでOK🌱",
    "空白もちゃんと人生ログ。1分だけ動けば再起動完了",
    "空白もちゃんと人生ログ。パンダはずっと待ってたよ",
    "空白もちゃんと人生ログ。また会えてうれしい🐼",
    "空白もちゃんと人生ログ。深呼吸から始めよ",
    "空白もちゃんと人生ログ。明日じゃなく今ここで復帰成功",
    "空白もちゃんと人生ログ。責めるの禁止でいこう",
    "空白もちゃんと人生ログ。小さく戻れば大勝利",
    "空白もちゃんと人生ログ。今日はログインだけで花丸",
    "空白もちゃんと人生ログ。ゆるく再開ボタン押そ",
    "休んだ分だけ再開がえらい。今日は記録だけでOK🌱",
    "休んだ分だけ再開がえらい。1分だけ動けば再起動完了",
    "休んだ分だけ再開がえらい。パンダはずっと待ってたよ",
    "休んだ分だけ再開がえらい。また会えてうれしい🐼",
    "休んだ分だけ再開がえらい。深呼吸から始めよ",
    "休んだ分だけ再開がえらい。明日じゃなく今ここで復帰成功",
    "休んだ分だけ再開がえらい。責めるの禁止でいこう",
    "休んだ分だけ再開がえらい。小さく戻れば大勝利",
    "休んだ分だけ再開がえらい。今日はログインだけで花丸",
    "休んだ分だけ再開がえらい。ゆるく再開ボタン押そ",
    "途切れても終わりじゃないよ。今日は記録だけでOK🌱",
    "途切れても終わりじゃないよ。1分だけ動けば再起動完了",
    "途切れても終わりじゃないよ。パンダはずっと待ってたよ",
    "途切れても終わりじゃないよ。また会えてうれしい🐼",
    "途切れても終わりじゃないよ。深呼吸から始めよ",
    "途切れても終わりじゃないよ。明日じゃなく今ここで復帰成功",
    "途切れても終わりじゃないよ。責めるの禁止でいこう",
    "途切れても終わりじゃないよ。小さく戻れば大勝利",
    "途切れても終わりじゃないよ。今日はログインだけで花丸",
    "途切れても終わりじゃないよ。ゆるく再開ボタン押そ"
  ],
  "done": [
    "動いたの最高すぎる。パンダが全力拍手👏",
    "動いたの最高すぎる。今日はごきげんパンダだよ",
    "動いたの最高すぎる。ごほうびに水飲も",
    "動いたの最高すぎる。記録に残してニヤニヤしよ",
    "動いたの最高すぎる。明日はもっとゆるくてOK",
    "動いたの最高すぎる。運動貯金入りました✨",
    "動いたの最高すぎる。花がちょっと育った気がする",
    "動いたの最高すぎる。自信ポイント追加〜",
    "動いたの最高すぎる。その調子、でも無理なしで",
    "動いたの最高すぎる。今日は勝利のストレッチしよ",
    "今日の一歩、ちゃんと積み上がったよ。パンダが全力拍手👏",
    "今日の一歩、ちゃんと積み上がったよ。今日はごきげんパンダだよ",
    "今日の一歩、ちゃんと積み上がったよ。ごほうびに水飲も",
    "今日の一歩、ちゃんと積み上がったよ。記録に残してニヤニヤしよ",
    "今日の一歩、ちゃんと積み上がったよ。明日はもっとゆるくてOK",
    "今日の一歩、ちゃんと積み上がったよ。運動貯金入りました✨",
    "今日の一歩、ちゃんと積み上がったよ。花がちょっと育った気がする",
    "今日の一歩、ちゃんと積み上がったよ。自信ポイント追加〜",
    "今日の一歩、ちゃんと積み上がったよ。その調子、でも無理なしで",
    "今日の一歩、ちゃんと積み上がったよ。今日は勝利のストレッチしよ",
    "運動したあなた、まぶしい。パンダが全力拍手👏",
    "運動したあなた、まぶしい。今日はごきげんパンダだよ",
    "運動したあなた、まぶしい。ごほうびに水飲も",
    "運動したあなた、まぶしい。記録に残してニヤニヤしよ",
    "運動したあなた、まぶしい。明日はもっとゆるくてOK",
    "運動したあなた、まぶしい。運動貯金入りました✨",
    "運動したあなた、まぶしい。花がちょっと育った気がする",
    "運動したあなた、まぶしい。自信ポイント追加〜",
    "運動したあなた、まぶしい。その調子、でも無理なしで",
    "運動したあなた、まぶしい。今日は勝利のストレッチしよ",
    "小さくても体を動かしたの偉大。パンダが全力拍手👏",
    "小さくても体を動かしたの偉大。今日はごきげんパンダだよ",
    "小さくても体を動かしたの偉大。ごほうびに水飲も",
    "小さくても体を動かしたの偉大。記録に残してニヤニヤしよ",
    "小さくても体を動かしたの偉大。明日はもっとゆるくてOK",
    "小さくても体を動かしたの偉大。運動貯金入りました✨",
    "小さくても体を動かしたの偉大。花がちょっと育った気がする",
    "小さくても体を動かしたの偉大。自信ポイント追加〜",
    "小さくても体を動かしたの偉大。その調子、でも無理なしで",
    "小さくても体を動かしたの偉大。今日は勝利のストレッチしよ",
    "未来の自分にプレゼントしたね。パンダが全力拍手👏",
    "未来の自分にプレゼントしたね。今日はごきげんパンダだよ",
    "未来の自分にプレゼントしたね。ごほうびに水飲も",
    "未来の自分にプレゼントしたね。記録に残してニヤニヤしよ",
    "未来の自分にプレゼントしたね。明日はもっとゆるくてOK",
    "未来の自分にプレゼントしたね。運動貯金入りました✨",
    "未来の自分にプレゼントしたね。花がちょっと育った気がする",
    "未来の自分にプレゼントしたね。自信ポイント追加〜",
    "未来の自分にプレゼントしたね。その調子、でも無理なしで",
    "未来の自分にプレゼントしたね。今日は勝利のストレッチしよ"
  ],
  "sleepy": [
    "眠い日は寝る準備が最優先。深呼吸3回で閉店しよ😴",
    "眠い日は寝る準備が最優先。スマホ置いたら大勝利",
    "眠い日は寝る準備が最優先。布団に入る準備しよ",
    "眠い日は寝る準備が最優先。明日の自分にバトン渡そ",
    "眠い日は寝る準備が最優先。肩だけ回して寝よ",
    "眠い日は寝る準備が最優先。水を一口飲んでおやすみ",
    "眠い日は寝る準備が最優先。今日は寝落ち許可証発行",
    "眠い日は寝る準備が最優先。パンダも隣で寝るね",
    "眠い日は寝る準備が最優先。5分早く寝たら優勝",
    "眠い日は寝る準備が最優先。おやすみ前に自分を褒めよ",
    "眠気が来たなら体の正直サイン。深呼吸3回で閉店しよ😴",
    "眠気が来たなら体の正直サイン。スマホ置いたら大勝利",
    "眠気が来たなら体の正直サイン。布団に入る準備しよ",
    "眠気が来たなら体の正直サイン。明日の自分にバトン渡そ",
    "眠気が来たなら体の正直サイン。肩だけ回して寝よ",
    "眠気が来たなら体の正直サイン。水を一口飲んでおやすみ",
    "眠気が来たなら体の正直サイン。今日は寝落ち許可証発行",
    "眠気が来たなら体の正直サイン。パンダも隣で寝るね",
    "眠気が来たなら体の正直サイン。5分早く寝たら優勝",
    "眠気が来たなら体の正直サイン。おやすみ前に自分を褒めよ",
    "今日は布団に勝たなくていい。深呼吸3回で閉店しよ😴",
    "今日は布団に勝たなくていい。スマホ置いたら大勝利",
    "今日は布団に勝たなくていい。布団に入る準備しよ",
    "今日は布団に勝たなくていい。明日の自分にバトン渡そ",
    "今日は布団に勝たなくていい。肩だけ回して寝よ",
    "今日は布団に勝たなくていい。水を一口飲んでおやすみ",
    "今日は布団に勝たなくていい。今日は寝落ち許可証発行",
    "今日は布団に勝たなくていい。パンダも隣で寝るね",
    "今日は布団に勝たなくていい。5分早く寝たら優勝",
    "今日は布団に勝たなくていい。おやすみ前に自分を褒めよ",
    "寝るのも立派な回復トレ。深呼吸3回で閉店しよ😴",
    "寝るのも立派な回復トレ。スマホ置いたら大勝利",
    "寝るのも立派な回復トレ。布団に入る準備しよ",
    "寝るのも立派な回復トレ。明日の自分にバトン渡そ",
    "寝るのも立派な回復トレ。肩だけ回して寝よ",
    "寝るのも立派な回復トレ。水を一口飲んでおやすみ",
    "寝るのも立派な回復トレ。今日は寝落ち許可証発行",
    "寝るのも立派な回復トレ。パンダも隣で寝るね",
    "寝るのも立派な回復トレ。5分早く寝たら優勝",
    "寝るのも立派な回復トレ。おやすみ前に自分を褒めよ",
    "眠い自分を責めなくてOK。深呼吸3回で閉店しよ😴",
    "眠い自分を責めなくてOK。スマホ置いたら大勝利",
    "眠い自分を責めなくてOK。布団に入る準備しよ",
    "眠い自分を責めなくてOK。明日の自分にバトン渡そ",
    "眠い自分を責めなくてOK。肩だけ回して寝よ",
    "眠い自分を責めなくてOK。水を一口飲んでおやすみ",
    "眠い自分を責めなくてOK。今日は寝落ち許可証発行",
    "眠い自分を責めなくてOK。パンダも隣で寝るね",
    "眠い自分を責めなくてOK。5分早く寝たら優勝",
    "眠い自分を責めなくてOK。おやすみ前に自分を褒めよ"
  ]
};


function pandaChatCategory(text,type){
  const raw=(text||type||'');
  if(type && PANDA_CHAT_REPLIES[type])return type;
  if(/疲|しんど|だる|無理|つら|きつ|限界|へとへと|おつかれ|疲労/.test(raw))return 'tired';
  if(/ラーメン|らーめん|麺|ピザ|焼肉|寿司|カレー|飯|食べ|飲み|酒|ビール|スイーツ|ケーキ|甘い|お菓子|🍜|🍕|🍰/.test(raw))return 'food';
  if(/褒|ほめ|えら|偉|認め|励ま|自信|頑張|がんば/.test(raw))return 'praise';
  if(/サボ|休|できな|やってない|忘れ|空い|空白|途切/.test(raw))return 'skip';
  if(/歩|ジム|運動|筋トレ|走|ランニング|ストレッチ|できた|やった|散歩|ウォーキング/.test(raw))return 'done';
  if(/眠|ねむ|寝|睡眠|布団|徹夜|夜更かし/.test(raw))return 'sleepy';
  return 'praise';
}

function pickPandaChatReply(cat){
  const arr=PANDA_CHAT_REPLIES[cat]||PANDA_CHAT_REPLIES.praise;
  const key='yurutore_last_panda_reply_'+cat;
  let last=-1;
  try{last=parseInt(localStorage.getItem(key)||'-1',10);}catch(e){}
  let idx=Math.floor(Math.random()*arr.length);
  if(arr.length>1 && idx===last)idx=(idx+1+Math.floor(Math.random()*(arr.length-1)))%arr.length;
  try{localStorage.setItem(key,String(idx));}catch(e){}
  return arr[idx];
}

function pandaChatReply(text,type){
  const cat=pandaChatCategory(text,type);
  return pickPandaChatReply(cat);
}

function PandaChatRoom({state,setState}){
  const [input,setInput]=useState('');
  const chats=(state.pandaChats||[]).slice(-4).reverse();
  const quicks=[
    {id:'tired',icon:'😵',label:'疲れた'},
    {id:'food',icon:'🍜',label:'食べすぎた'},
    {id:'praise',icon:'🐼',label:'褒めて'},
    {id:'skip',icon:'🌱',label:'サボった'},
    {id:'done',icon:'✨',label:'運動した'},
    {id:'sleepy',icon:'😴',label:'眠い'}
  ];
  const sendChat=(type,label)=>{
    const text=(label||input||'').trim();
    if(!text)return;
    const reply=pandaChatReply(text,type);
    const item={id:'pc'+Date.now(),type:type||'free',text,reply,ts:Date.now()};
    setState(s=>({...s,pandaChats:[...(s.pandaChats||[]),item]}));
    setInput('');
  };
  const xp=(state.pandaChats||[]).length;
  const level=xp>=30?'親友パンダ':xp>=15?'なかよしパンダ':xp>=5?'相談なかま':'はじめまして';
  return(
    <div className="card panda-chat-card">
      <div className="panda-chat-head">
        <div>
          <div className="card-title" style={{marginBottom:2}}>🐼 パンダ相談室</div>
          <div className="panda-chat-sub">気持ちを押すだけでもOK。300通りのゆる返答で返すよ</div>
        </div>
        <div className="panda-chat-level">{level}<span>会話 {xp}</span></div>
      </div>
      <div className="panda-chat-hero">
        <div className="panda-chat-face"><PandaMascot variant="happy" size="xs"/></div>
        <div className="panda-chat-bubble">{chats[0]?.reply || 'いまの気持ち、パンダにちょっとだけ教えて〜。運動の話じゃなくても大丈夫だよ🐼'}</div>
      </div>
      <div className="panda-chat-quick-grid">
        {quicks.map(q=><button key={q.id} className="panda-chat-quick" onClick={()=>sendChat(q.id,q.label)}><span>{q.icon}</span>{q.label}</button>)}
      </div>
      <div className="panda-chat-input-row">
        <input value={input} onChange={e=>setInput(e.target.value)} onKeyDown={e=>{if(e.key==='Enter')sendChat(null,null);}} placeholder="例：今日ラーメン食べすぎた…" />
        <button onClick={()=>sendChat(null,null)}>話す</button>
      </div>
      {chats.length>0&&(
        <div className="panda-chat-log">
          {chats.map(c=><div key={c.id} className="panda-chat-log-item">
            <div className="panda-chat-me">あなた：{c.text}</div>
            <div className="panda-chat-panda">🐼 {c.reply}</div>
          </div>)}
        </div>
      )}
    </div>
  );
}

function RewardGarden({state,streak}){
  const reward=rewardInfo(state,streak);
  const plant=plantInfo(streak,state.reports.length);
  const items=unlockedRewards(state,streak);
  return(
    <div className="card reward-garden">
      <div className="card-title">🎁 ごほうびガーデン</div>
      <div className="reward-main">
        <div className="reward-panda">
          <div className={`reward-panda-face ${reward.rank}`}>{reward.emoji}</div>
          <div>
            <div className="reward-title">{reward.title}</div>
            <div className="reward-label">{reward.label}</div>
            <div className="reward-next">{reward.next}</div>
          </div>
        </div>
        <div className="plant-box">
          <div className="plant-emoji">{plant.emoji}</div>
          <div className="plant-name">{plant.name}</div>
          <div className="plant-msg">{plant.msg}</div>
        </div>
      </div>
      <div className="reward-list">
        {items.map((it,i)=><div key={i} className={`reward-chip ${it.ok?'ok':''}`}><span>{it.icon}</span><b>{tl(it,'name')}</b></div>)}
      </div>
    </div>
  );
}
function MemoryPeek({state}){
  const mem=memoryCard(state);
  const current=monthActivitySummary(state.reports,0);
  const prev=monthActivitySummary(state.reports,-1);
  return(
    <div className="card memory-card">
      <div className="card-title">{t('mem.card')}</div>
      <div className="memory-hero">
        <div>
          <div className="memory-tag">{mem.tag}</div>
          <div className="memory-title">{mem.title}</div>
          <div className="memory-body">{mem.body}</div>
        </div>
        <div className="memory-panda">🐼</div>
      </div>
      <div className="memory-months">
        <div><b>{t('mem.thisMonth',{m:ytMonthName(current.month-1)})}</b><span>{current.days}{t('mem.dayUnit')} / {current.top}</span></div>
        <div><b>{t('mem.lastMonth')}</b><span>{prev.days}{t('mem.dayUnit')} / {prev.top}</span></div>
      </div>
    </div>
  );
}
function roomStats(state,streak){
  const reports=state.reports||[];
  const text=(reports.map(r=>`${r.note||''} ${r.aid||''}`).join(' ')+' '+(state.posted||[]).join(' ')).toLowerCase();
  const foodCount=reports.filter(r=>/ラーメン|らーめん|麺|ピザ|pizza|焼肉|寿司|カレー|スイーツ|ケーキ|飯|ごはん|食べ|🍜|🍕/.test(r.note||'')).length;
  const walkCount=reports.filter(r=>['walk','run'].includes(r.aid)).length;
  const gymCount=reports.filter(r=>['gym','home','stretch'].includes(r.aid)).length;
  const photoCount=reports.filter(r=>r.photo).length;
  const reactionKeys=Object.values(state.reactions||{}).filter(Boolean);
  const ramenReaction=reactionKeys.filter(k=>k==='food'||k==='ramen'||k==='zero').length;
  const nightCount=reports.filter(r=>new Date(r.ts).getHours()>=21 || new Date(r.ts).getHours()<5).length;
  // 【v40新規追加】家具の解放条件を「特定の運動だけ」に偏らせないための集計
  const morningCount=reports.filter(r=>{const h=new Date(r.ts).getHours();return h>=5&&h<11;}).length;
  const stretchCount=reports.filter(r=>r.aid==='stretch').length;
  const chatCount=(state.pandaChats||[]).length;
  const missionDone=missionCount(state);
  const pandaPoints=pandaPointCount(state);
  return {total:reports.length,foodCount,walkCount,gymCount,photoCount,ramenReaction,nightCount,morningCount,stretchCount,streak,chatCount,missionDone,pandaPoints};
}
function roomSeasonIcon(){
  const m=new Date().getMonth()+1;
  if([3,4,5].includes(m))return '🌸';
  if([6,7,8].includes(m))return '🎐';
  if([9,10,11].includes(m))return '🍁';
  return '⛄';
}
function roomPandaMood(){
  const h=new Date().getHours();
  if(h>=22||h<5)return {pose:'sleepy',label:'ねむねむ中',label_en:'Getting sleepy'};
  if(h>=5&&h<11)return {pose:'happy',label:'朝のんびり',label_en:'Slow morning'};
  if(h>=17)return {pose:'proud',label:'夜の休憩',label_en:'Evening break'};
  return {pose:'happy',label:'お部屋番',label_en:'Minding the room'};
}


/* 【v26変更】hero=true のとき、ホーム画面用に周囲の説明文を最小化して部屋を主役に表示します。
   hero を渡さなければ従来どおりの表示です（既存の使い方を壊しません）。 */
/* ═══ 【v27新規追加】パンダルーム インタラクション ═══
   ・画像内に描かれたメニュー(会話ログ/プレゼント/思い出アルバム/設定/ショップ/
     ミッション/ホームへ)の上に透明ボタンを重ね、実際にタップできるようにした
   ・パンダタップ演出 / 会話ログ保存 / ルーム設定 / 入室時の自動リアクションを追加
   ・既存の保存データは変更せず、新しい専用キーのみ追加：
       yurutore_room_talklog_v1  … パンダの会話ログ(最大30件)
       yurutore_room_settings_v1 … ルーム設定(動き/効果音/夜間モード)
   ═══ */
/* ═══ 【v28新規追加】パンダ生活システム ═══
   パンダがユーザーの行動(今日の記録・来店の空き・時間帯・日替わりテーマ)を
   覚えて反応する。圧ゼロ・ペナルティゼロ。
   追加保存キーは yurutore_daily_visit_v1_{userId|guest} の1つだけ。
   ═══ */

/* ---- セリフデータベース ----
   1配列ベタ書きにせず、あいさつ/時間帯/状態/曜日/テーマ/木の実/なでなで/汎用 に分割。
   追加・修正は該当プールに1行足すだけ。{name}はユーザー名に置き換わる。
   NG表現(連続・ログイン・皆勤・未達成・サボ・頑張れ 等)は自動テストで検査する。 */
const ROOM_TALK_DB={
  greet:{
    /* 7日以上ぶり(P1)。よろこびが一番大きい。責める言葉は使わない */
    longAway:[
      '{name}さんだ〜！！会いたかったよ〜🐼💕',
      'わ〜！{name}さんが来てくれた！うれしくてころがっちゃう〜',
      'おかえり〜！{name}さんの顔を見たら元気100倍だよ〜🌸',
      'ずっとここで待ってたよ〜。来てくれて本当にうれしい🐼',
      '{name}さ〜ん！今日はいっしょにゆっくりしようね〜☕'
    ],
    /* 2〜6日ぶり(P2)。あたたかく迎える */
    shortAway:[
      'あ、{name}さんだ！また会えてうれしいな〜🐼',
      'おかえり〜！{name}さんが来ると部屋が明るくなるよ🌼',
      '{name}さん、いらっしゃ〜い。ゆっくりしていってね〜',
      '来てくれてありがとう〜。パンダ、しっぽふっちゃう🐼',
      'わーい、{name}さんだ〜。今日もこの部屋でまったりしよ〜'
    ],
    /* 今日はじめて(P3) */
    firstToday:[
      '{name}さん、今日も来てくれてうれしいよ〜🐼',
      'やっほ〜{name}さん！今日もよろしくね〜',
      '{name}さんが来ると、なんだか安心するんだ〜🌿',
      'いらっしゃ〜い！お茶でもどうぞ〜☕',
      '今日の{name}さんに会えた〜。それだけでいい日だよ🐼',
      'こんにちは〜！今日ものんびりいこうね〜'
    ],
    /* 同日の再入室(P4)。軽く */
    revisit:[
      'あ、また来てくれた〜。うれしいな🐼',
      'おかえり〜。さっきぶりだね〜',
      'なんどでも大かんげいだよ〜🌸',
      'ふふ、気に入ってくれた？この部屋〜',
      'いつでもここにいるからね〜🐼'
    ]
  },
  /* 木の実のおすそわけ(来店ありがとう)。内部でpandaPoints+2。ソシャゲ用語は使わない */
  reward:[
    '{name}さん、来てくれてありがとう〜🐼 木の実を2つ見つけたから、はんぶんこ🌰',
    'そうだ！さっき窓の外で木の実を2つひろったんだ〜。{name}さんにあげる🌰',
    '来てくれた記念に、とっておきの木の実を2つどうぞ〜🌰🐼',
    'じゃーん、木の実2つ発見〜！{name}さんと分けたかったんだ🌰'
  ],
  /* 時間帯: morning 5-10 / noon 11-15 / evening 16-21 / night 22-4 */
  time:{
    morning:[
      'おはよ〜☀️ まだちょっとねむいね〜',
      '朝のおひさま、気持ちいいね〜🌤️',
      '朝ごはん、なに食べた〜？パンダは笹パンだよ🍞',
      'ん〜、おはようのストレッチ気持ちいい〜',
      '今日はどんな一日になるかな〜🌸',
      '朝の空気を深呼吸〜。すぅ〜、はぁ〜🐼'
    ],
    noon:[
      'おなかすいた〜！お昼なに食べる〜？🍙',
      'お昼のひなたぼっこは最高だね〜☀️',
      '午後もゆる〜くいこうね〜',
      'お昼ごはんのあとは、ちょっとおひるね…zzz',
      'いいお昼だね〜。窓の外がきらきらしてる〜',
      'もぐもぐ…はっ、見てた？おやつタイムだよ🍡'
    ],
    evening:[
      '夕方だね〜。今日もおつかれさま🌇',
      'そろそろ晩ごはんの時間かな〜？🍜',
      '夕焼けがきれいだよ〜。ちょっと窓を見てみて〜',
      '一日の終わりは、ゆったりすごそうね〜',
      'おふろにゆっくり入ると、ぽかぽかだよ〜♨️',
      '今日も一日、おつかれさまでした〜🐼'
    ],
    night:[
      'もう夜だね〜。今日もおつかれさま🌙',
      'ねむくなってきちゃった…ふぁ〜🐼',
      '夜ふかしもたまにはいいけど、ほどほどにね〜⭐',
      'おやすみ前は、ゆっくり深呼吸〜',
      '月がきれいだね〜。いっしょにながめよ〜🌙',
      '今日も来てくれてありがとう。いい夢みてね〜💤'
    ]
  },
  /* ユーザー状態: done=今日記録済み(行動をほめる) / rest=未記録(圧ゼロの安らぎだけ) */
  state:{
    done:[
      '今日は体を動かしたんだね〜！えらいえらい🐼✨',
      '動いたあとの{name}さん、いい顔してる〜🌸',
      '今日のぶんはもうばっちりだね〜。あとはのんびりタイム〜',
      '体を動かすって気持ちいいよね〜。パンダもうれしい💕',
      'えらすぎて木の実おかわりあげたいくらいだよ〜🌰',
      '今日の一歩、ちゃんと見てたよ〜。すてきだったよ🐼',
      '動けた日も、そうでない日も、{name}さんは{name}さんだよ〜',
      'おつかれさま〜。今日はもう、ごほうびタイムでいいと思うな〜🍮'
    ],
    rest:[
      '今日は休む日でもいいんだよ〜🐼',
      '深呼吸だけでも花丸だよ〜🌸',
      'ソファでゴロゴロするのも、立派な過ごし方だよ〜',
      'ここに来てくれただけで、パンダは大満足だよ〜💕',
      'のんびりする日があるから、動ける日もあるんだよ〜',
      '今日はお茶でもどうぞ〜。ゆっくりしていってね☕',
      '休むのが上手な人は、続けるのも上手なんだって〜🐼',
      '{name}さんのペースがいちばん。あわてなくて大丈夫〜',
      '窓の外でもながめて、ぼ〜っとしよ〜🌿'
    ]
  },
  /* 曜日の小ネタ(0=日〜6=土) */
  weekday:{
    0:['日曜日はのんびりデー〜🐼','日曜の夕方って、ちょっとせつないよね〜。お茶でもどうぞ☕'],
    1:['月曜日か〜。ゆるくスタートでいいんだよ〜','週のはじまりは、深呼吸からね〜🌸'],
    2:['火曜日はマイペースデー〜','ふふ、火曜日って地味にえらい日だと思うんだ〜🐼'],
    3:['水曜日、週のまんなか〜。おつかれさま〜','水曜は水分をたっぷりとる日にしよ〜🥛'],
    4:['木曜日は木の実の日〜🌰なんちゃって','あとちょっとで週末だね〜。ゆるゆるいこ〜'],
    5:['金曜日〜！今夜はなに食べる〜？🍜','金曜の夜って、なんだかわくわくするね〜'],
    6:['土曜日はごほうびデー〜🍮','土曜のおひるね、最高なんだよね〜zzz']
  },
  /* 日替わりテーマ。吹き出しだけで成立する室内の行動に限定(背景画像と矛盾させない) */
  themes:[
    {id:'bread',label:'パン作り',lines:[
      '今日はあとでパンを焼いてみようと思うんだ〜🍞',
      '笹入りパンのレシピ、考え中〜。おいしいかな〜？',
      'パンのいいにおいって、しあわせのにおいだよね〜',
      'ふわふわのパン生地、さわってみたいな〜🐼'
    ]},
    {id:'reading',label:'読書',lines:[
      '今日は本棚の本を読み返す日にしようかな〜📚',
      'さっきまで本を読んでてね、いいお話だったんだ〜',
      '{name}さんのおすすめの本、今度教えて〜',
      '本の世界って、部屋にいながら旅ができるんだよ〜🐼'
    ]},
    {id:'clean',label:'そうじ',lines:[
      '今日はおそうじの日〜。棚をぴかぴかにするんだ〜✨',
      'ラグのごみをコロコロしてたら、たのしくなっちゃった〜',
      'きれいな部屋だと、心もすっきりするね〜',
      'そうじのあとのお茶が、またおいしいんだよね〜☕'
    ]},
    {id:'nap',label:'おひるね',lines:[
      '今日はおひるね日和だね〜…ふぁ〜🐼',
      'ソファでうとうとしてたら、いい夢みてたよ〜',
      '15分のおひるねって、魔法みたいに元気になるよね〜',
      'ねむいときは、ねるのがいちばん〜zzz'
    ]},
    {id:'plants',label:'植物のお世話',lines:[
      '今日は観葉植物にお水をあげる日なんだ〜🪴',
      '葉っぱが1枚ふえてた！うれしいな〜🌿',
      '植物ってゆっくり育つでしょ？それでいいんだよね〜',
      '窓ぎわの子がぐんぐん育ってて、まけてられないな〜🐼'
    ]},
    {id:'music',label:'音楽',lines:[
      '今日は音楽をかけてゆったりする日〜🎵',
      'さっきから頭の中で、ごきげんな曲が流れてるんだ〜',
      '{name}さんの好きな曲、今度いっしょに聴きたいな〜',
      '音楽にあわせてゆらゆらするの、けっこう運動かも？🐼🎵'
    ]},
    {id:'cooking',label:'料理',lines:[
      '今日はあとでスープを作ろうと思うんだ〜🍲',
      'とっておきのラーメンアレンジ、思いついちゃった〜🍜',
      'おいしいごはんは、心の栄養だよね〜',
      '{name}さんの得意料理はなに〜？こんど教えて🐼'
    ]},
    {id:'stretch',label:'ストレッチ',lines:[
      '今日はのびのびストレッチの気分〜。ん〜〜っ🐼',
      '背のびするだけで、体がよろこぶんだって〜',
      '肩をくるくる回すと、ふわ〜って軽くなるよ〜',
      'いっしょに首をゆっくり回そ〜。ん〜、気持ちいい〜'
    ]},
    {id:'layout',label:'模様替えの空想',lines:[
      'ソファの位置、変えたらどうなるかな〜って空想中〜🛋️',
      '本棚のとなりに新しい植物を置きたいな〜',
      '模様替えって、考えてるだけでたのしいよね〜',
      'いつかこの部屋、うんとすてきにするんだ〜🐼'
    ]},
    {id:'window',label:'外をながめる',lines:[
      '窓の外をぼ〜っとながめるの、好きなんだ〜🌸',
      '今日の空、いい色してるよ〜。見てみて〜',
      '鳥さんが窓の前を通ったよ！はやかった〜',
      '外の景色を見てると、時間がゆっくり流れるね〜🐼'
    ]}
  ],
  /* パンダをなでたとき */
  tap:[
    'えへへ、くすぐったいよ〜🐼',
    'なでてくれてありがとう〜💕',
    '今日も会えてうれしいな〜🌸',
    'いっしょにゴロゴロしよ〜',
    'パンダ、げんきもりもり〜✨',
    'もういっかい？しょうがないな〜🐼💕'
  ],
  /* 汎用 */
  generic:[
    '今日も来てくれてうれしいよ〜🐼',
    '少し動いたら、それだけで花丸だよ〜🌸',
    'ラーメンもピザも、幸せならOK〜🍜🍕',
    '疲れた日は、この部屋でゆっくりしよ〜☕',
    'コツコツすすむ{name}さん、すてきだよ〜✨',
    '家具が増えると、パンダもごきげんだよ〜🏠'
  ]
};

/* ---- 日付・シードのユーティリティ ---- */
function todayStrLocal(d){const x=d||new Date();const p=n=>String(n).padStart(2,'0');return `${x.getFullYear()}-${p(x.getMonth()+1)}-${p(x.getDate())}`;}
function daysBetweenStr(a,b){ // 'YYYY-MM-DD'同士の暦日差(タイムゾーンの影響を受けないようUTC正午で計算)
  try{
    const pa=a.split('-').map(Number),pb=b.split('-').map(Number);
    const ta=Date.UTC(pa[0],pa[1]-1,pa[2],12),tb=Date.UTC(pb[0],pb[1]-1,pb[2],12);
    return Math.round((tb-ta)/86400000);
  }catch(e){return 0;}
}
function fnv1a(str){ // 安定シード用の32bitハッシュ
  let h=0x811c9dc5;
  for(let i=0;i<str.length;i++){h^=str.charCodeAt(i);h=(h*0x01000193)>>>0;}
  return h>>>0;
}
/* 日替わりテーマ: ユーザーID+日付から安定して決まる(同日は再読み込みしても不変、翌日に自動で変わる) */
function roomThemeOfDay(userId,dayStr){
  const seed=fnv1a((userId||'guest')+'|'+(dayStr||todayStrLocal()));
  const _th=roomTalkDB().themes;
  return _th[seed%_th.length];
}
function roomTimeSlot(hour){
  const h=(hour===undefined?new Date().getHours():hour);
  if(h>=5&&h<11)return'morning';
  if(h>=11&&h<16)return'noon';
  if(h>=16&&h<22)return'evening';
  return'night';
}
function roomFillName(line,name){return String(line).split('{name}').join(name||t('misc.you'));}
function roomPick(arr){return arr[Math.floor(Math.random()*arr.length)];}

/* ---- 会話の抽選(テーマ30% / 時間帯25% / 状態25% / 汎用+曜日20%) ---- */
function pickRoomTalk({userId,name,todayDone,now}){
  const d=now||new Date();
  const r=Math.random();
  let pool;
  if(r<0.30)pool=roomThemeOfDay(userId,todayStrLocal(d)).lines;
  else if(r<0.55)pool=roomTalkDB().time[roomTimeSlot(d.getHours())];
  else if(r<0.80)pool=todayDone?roomTalkDB().state.done:roomTalkDB().state.rest;
  else pool=roomTalkDB().generic.concat(roomTalkDB().weekday[d.getDay()]||[]);
  return roomFillName(roomPick(pool),name);
}

/* ---- 来店の1日1回判定(クレーム方式・冪等) ----
   yurutore_daily_visit_v1_{userId|guest} に前回来店日を保持。
   最初に呼んだ側だけ needReward / needGreet が true になり、
   その場でフラグを書き込むため、再読み込み・ルーム開閉・タブ複製でも1回だけ。 */
function ensureDailyVisit(userId,todayOverride){
  const today=todayOverride||todayStrLocal();
  const key='yurutore_daily_visit_v1_'+(userId||'guest');
  let rec=null;
  try{rec=JSON.parse(localStorage.getItem(key)||'null');}catch(e){rec=null;}
  let gap=0,firstToday=false;
  if(!rec||typeof rec!=='object'||rec.day!==today){
    gap=(rec&&rec.day)?Math.max(0,daysBetweenStr(rec.day,today)):0;
    firstToday=true;
    rec={day:today,gap,rewarded:false,greeted:false};
  }else{
    gap=rec.gap||0;
  }
  const needReward=!rec.rewarded;
  const needGreet=!rec.greeted;
  rec.rewarded=true;rec.greeted=true;
  try{localStorage.setItem(key,JSON.stringify(rec));}catch(e){}
  return{gap,firstToday,needReward,needGreet,day:today};
}

/* ---- 入室あいさつの組み立て(優先順位 P1:7日以上 → P2:2〜6日 → P3:今日初回) ----
   joy: 0=通常 / 1=おかえり(中) / 2=おかえり(大)。ハート演出の強さに使う。 */
function buildRoomEntryTalk({gap,needGreet,needReward,name}){
  const lines=[];let joy=0;
  if(needGreet){
    if(gap>=7){lines.push(roomPick(roomTalkDB().greet.longAway));joy=2;}
    else if(gap>=2){lines.push(roomPick(roomTalkDB().greet.shortAway));joy=1;}
    else{lines.push(roomPick(roomTalkDB().greet.firstToday));}
  }
  if(needReward){lines.push(roomPick(roomTalkDB().reward));}
  if(!lines.length)return null;
  return{lines:lines.map(l=>roomFillName(l,name)),joy};
}

/* ---- 計測(最小構成) ----
   5イベントのみ。ログイン中だけ送信し、失敗は無視(体験に影響させない)。
   テーブル定義とRLSは supabase_v28_events.sql を参照。 */
const TRACK_EVENTS=['app_open','panda_room_open','panda_tap','exercise_recorded','mission_completed'];
function trackEvent(ev){
  try{
    if(!supabaseClient||TRACK_EVENTS.indexOf(ev)<0)return;
    supabaseClient.auth.getSession().then(({data})=>{
      const uid=data&&data.session&&data.session.user&&data.session.user.id;
      if(!uid)return; // ゲストは送信しない
      supabaseClient.from('app_events').insert({event:ev}).then(()=>{},()=>{});
    },()=>{});
  }catch(e){}
}

/* ═══ 【v29新規追加】部屋の実データ連動 ═══
   「行動すると、本当に部屋が変わる」。
   ・(v30で置換)背景と家具の描画は room30_* レイヤー方式へ移行
   ・(v30で廃止)未解放家具の「おとどけ包み」表示
   ・レベル/時刻/季節/ライティングを実データ・実時刻に連動
   追加保存キー: yurutore_room_seen_unlocks_v1_{userId|guest}
   ═══ */
/* 【v30で非参照化】v29の加工背景。描画では使用していません(ファイルも残しています)。
   万一v29表示へ戻したい場合のロールバック用に定数だけ残置。 */
const ROOM_BG_SRC='room_bg_v29_base.png';

/* レベル計算の統一関数(これ以外の場所でレベルを計算しない)
   【v51.4.4】n には最初からある基本3点(ラグ・ローテーブル・座布団)が必ず含まれるため、
   旧判定(n<=2でLv.1)では実績0件の新規ユーザーでも n=3 → Lv.2 から始まっていた。
   基本3点だけ(=実績0件)の状態を Lv.1 とする。n>=4(実績1件以上)の判定は従来と完全に同じ。 */
const ROOM_BASE_ITEM_COUNT=3;
function roomLevelOf(n){
  if(n<=ROOM_BASE_ITEM_COUNT)return 1;
  if(n<=4)return 2;
  if(n<=6)return 3;
  if(n<=8)return 4;
  if(n<=10)return 5;
  return 6;
}

/* 表示用の時間帯(仕様§6)。会話用のroomTimeSlot(v28)とは区分が異なるため別関数。 */
function roomDisplayBand(hour){
  const h=(hour===undefined?new Date().getHours():hour);
  if(h>=5&&h<11)return{id:'morning',icon:'🌅',label:'朝',label_en:'Morning'};
  if(h>=11&&h<16)return{id:'noon',icon:'☀️',label:'昼',label_en:'Afternoon'};
  if(h>=16&&h<19)return{id:'evening',icon:'🌇',label:'夕方',label_en:'Evening'};
  if(h>=23||h<5)return{id:'deepnight',icon:'🌙',label:'夜',label_en:'Night'};
  return{id:'night',icon:'🌙',label:'夜',label_en:'Night'};
}
function roomSeasonInfo(d){
  const x=d||new Date();const m=x.getMonth()+1;
  let s;
  if(m>=3&&m<=5)s={icon:'🌸',label:'春',label_en:'Spring'};
  else if(m>=6&&m<=8)s={icon:'🎐',label:'夏',label_en:'Summer'};
  else if(m>=9&&m<=11)s={icon:'🍁',label:'秋',label_en:'Autumn'};
  else s={icon:'⛄',label:'冬',label_en:'Winter'};
  /* 日付表記も言語に合わせる(ロジック・データは変更していない) */
  return{...s,dateText:(ytGetLang()==='ja')?`${m}月${x.getDate()}日`:`${['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'][m-1]} ${x.getDate()}`};
}
/* 時間帯ごとの部屋の光(設定「常に明るい」で無効)。
   【バイブル§3.4 光源ルール厳守】
   ・主光源は常に左上の窓側。影は右下方向。
   ・夕方も「窓側(左上)から」暖色光が入る表現。右下から光を当てない。
   ・単色1枚ではなく複数のCSSグラデーションを重ねて色温度・方向・影を表現。
   ・画像素材の色は変えない。パンダの顔と家具が必ず見える上限を守る(最大不透明度<0.45)。
   戻り値は {background, mix} で、mixはmix-blend-mode。 */
function roomLightStyle(bandId,settings){
  if(settings&&settings.night==='bright')return null;
  // 右下へ落ちる柔らかい影(全時間帯共通の方向性)
  const shadowRB='radial-gradient(120% 120% at 88% 92%, rgba(60,44,24,0.20), rgba(60,44,24,0) 55%)';
  if(bandId==='morning'){
    // 朝: 左上の窓から柔らかな暖色。清々しいが明るすぎない。
    return {roomOverlay:{background:[
      'linear-gradient(135deg, rgba(255,236,190,0.34) 0%, rgba(255,236,190,0.10) 34%, rgba(255,236,190,0) 60%)',
      'radial-gradient(90% 80% at 20% 12%, rgba(255,244,214,0.30), rgba(255,244,214,0) 55%)',
      shadowRB
    ].join(','), mix:'soft-light'}, warmTop:null, windowMask:null};
  }
  if(bandId==='evening'){
    // 夕方: 左上の窓側からオレンジ寄りの光。昼より暖かく落ち着く。
    return {roomOverlay:{background:[
      'linear-gradient(135deg, rgba(255,178,92,0.40) 0%, rgba(255,168,96,0.16) 36%, rgba(255,150,90,0) 62%)',
      'radial-gradient(95% 85% at 22% 14%, rgba(255,198,120,0.34), rgba(255,198,120,0) 58%)',
      'radial-gradient(120% 120% at 90% 95%, rgba(120,70,40,0.24), rgba(120,70,40,0) 55%)'
    ].join(','), mix:'soft-light'}, warmTop:null, windowMask:null};
  }
  if(bandId==='night'||bandId==='deepnight'){
    const deep=bandId==='deepnight';
    // ① 部屋全体の夜色(家具の上・パンダの下=z3)。上ほど暗い。パンダには乗らない。
    const roomOverlay={background:[
      // 【v41.1】窓の外が本物の夜景になったぶん、室内の青みは弱める。
      //  ねらいは「窓の外＝寒色の夜 / 室内＝暖色の安心感」。家具の色が判別できる明るさを残す。
      // 【v41.2】窓の外が本物の夜景になったので、室内の青みはさらに弱める。
      //  夜の見せ場は「外の寒色 × 室内の暖色」のコントラスト。画面全体を青くしない。
      deep
        ? 'linear-gradient(180deg, rgba(18,28,68,0.34) 0%, rgba(16,24,58,0.29) 55%, rgba(22,28,56,0.23) 100%)'
        : 'linear-gradient(180deg, rgba(26,38,86,0.30) 0%, rgba(24,34,74,0.25) 55%, rgba(30,36,70,0.20) 100%)',
      deep
        ? 'radial-gradient(130% 130% at 90% 96%, rgba(6,10,32,0.24), rgba(6,10,32,0) 55%)'
        : 'radial-gradient(130% 130% at 92% 96%, rgba(8,12,40,0.20), rgba(8,12,40,0) 55%)'
    ].join(','), mix:'normal'};
    // ② パンダの上に薄く乗せる暖色(z5)。顔の白を殺さず室内の温かみと一体化。ごく弱く。
    const warmTop={background:
      'radial-gradient(52% 46% at 53% 58%, rgba(255,'+(deep?'208':'214')+',154,'+(deep?'0.20':'0.24')+'), rgba(255,206,140,0) 66%)',
      mix:'soft-light'};
    // ③ CSS窓マスク(公式窓夜景素材が無いときのフォールバック・z1.5)。
    //    窓ガラス内(中心39.6%,29.3% / x26-53%,y10-49%)だけを紺に沈める。
    const windowMask={background:
      'radial-gradient(30% 26% at 39.6% 29.3%, rgba('+(deep?'12,18,50':'18,26,66')+','+(deep?'0.86':'0.80')+'), rgba('+(deep?'12,18,50':'18,26,66')+',0.30) 74%, rgba(18,26,66,0) 96%)',
      mix:'normal'};
    return {roomOverlay, warmTop, windowMask};
  }
  return null; // 昼: 素通し(最も自然でニュートラル)
}

/* 未解放家具の「おとどけ包み」位置(画像に対する%)。
   包みは家具よりひとまわり大きくてよい(重なっても破綻しない)。
   清書イラスト(透過素材)が用意でき次第、同じ座標で個別レイヤーに置き換える。 */
const ROOM_LOCKED_COVERS=[
  {id:'sofa',   icon:'🛋️', left:13.0, top:28.0, width:32.0, height:35.0},
  {id:'cushion',icon:'🟡', left:26.5, top:33.0, width:13.0, height:15.0},
  {id:'ramen',  icon:'🍜', left:75.0, top:15.0, width:18.5, height:36.0},
  {id:'lamp',   icon:'🌙', left:80.5, top:17.0, width:10.0, height:30.0},
  {id:'plant',  icon:'🪴', left:78.0, top:50.0, width:15.0, height:28.0},
  {id:'neon',   icon:'💗', left:64.5, top:14.0, width:16.0, height:20.0}
];
/* 夜のランプ発光位置(ランプ解放時のみ・夜/深夜のみ) */
const ROOM_LAMP_GLOW={left:79.5,top:16.5,width:13,height:22};

/* ---- 解放の記録(演出の1回制御と、達成の永続化) ---- */
function roomUnlockKey(uid){return 'yurutore_room_seen_unlocks_v1_'+(uid||'guest');}
function loadRoomUnlockMemo(uid){
  try{
    const m=JSON.parse(localStorage.getItem(roomUnlockKey(uid))||'null');
    if(m&&Array.isArray(m.seen)&&Array.isArray(m.everOk))return m;
  }catch(e){}
  return null; // 初回(未初期化)
}
function saveRoomUnlockMemo(uid,m){
  try{localStorage.setItem(roomUnlockKey(uid),JSON.stringify(m));return true;}catch(e){return false;}
}

/* ═══ 【v30新規追加】はじまりの部屋 ═══
   デザイン＆実装バイブルv1.0準拠。
   ・家具なし背景 + 解放済み透過レイヤー(未解放はimgを生成しない)
   ・パンダを別レイヤー化(normal/happy/sleepy/ramen、優先順位つき)
   ・会話はステージ外の会話ボックス(発言時のみ)/ミッションカード常時
   ・新規キー: yurutore_panda_stats_v1_{userId|guest}
   ═══ */
const ROOM30_DIR='assets/panda-room/v30/';
const ROOM30_BASE='room30_base.webp';
/* 【重要】いま assets/panda-room/v30/ に入っている家具レイヤー素材のid一覧。
   デザイン素材(room30_{id}.webp)が届いたら、ファイルを同フォルダへ置き、
   この配列にidを1つ追加するだけで部屋に表示されます(コードの他の変更は不要)。
   ここに無いidは「解放はされるが絵はまだ無い」扱いになり、
   imgを生成しないため404も出ず、部屋の表示も崩れません。 */
const ROOM30_ASSETS_READY=['rug','table','zabuton'];
function room30HasAsset(id){return ROOM30_ASSETS_READY.indexOf(id)>=0;}

/* ═══ 【v41】部屋の"定位置"に家具を入れる方式 ═══
   v40は「解放した家具＝1つのオブジェクトを床か壁に置く」構造で、増えるほど散らかっていた。
   v41では部屋に定位置(スロット)を先に決め、解放済みの家具はそこへ入る。
   ・同じ役割の家具は交換（同時に並べない）
   ・小物は親家具の絵に含めるか、家具の上に載せる
   ・壁面装飾は4か所まで
   ・すべてパンダ(z-index:4)より背面の1レイヤー内に描くので、パンダは絶対に隠れない
   アンロック条件・保存・通知・既存ユーザーの復元は v40 のまま変更していない。

   pick は上から順に「下位→上位」。need をすべて解放していれば採用し、最後に採用したものを表示する。
   not: そのidを解放していたら表示しない（例：ソファを持っていたらクッションは床に置かずソファへ）
   onTopOf: 親スロットの天板に載せる（親の高さに合わせて自動で接地位置を決める） */
const ROOM41_DIR='assets/panda-room/v41/';
const ROOM41_SLOTS=[
  {slot:'wall_top',z:10,pick:[
    {need:['wall_garland'],src:'r41_garland.webp',l:24.0,b:11.0,w:22.0,h:8.75},
  ]},
  {slot:'wall_a',z:11,pick:[
    {need:['poster'],src:'r41_poster.webp',l:64.0,b:22.0,w:7.0,h:13.52},
    {need:['neon'],src:'r41_neon.webp',l:62.5,b:20.0,w:12.0,h:8.13},
  ]},
  {slot:'wall_b',z:11,pick:[
    {need:['wallclock'],src:'r41_clock.webp',l:78.0,b:19.0,w:6.0,h:9.0},
  ]},
  {slot:'wall_c',z:12,pick:[
    {need:['wall_shelf'],src:'r41_wallshelf.webp',l:76.0,b:36.0,w:9.0,h:6.65},
  ]},
  {slot:'ramen',z:12,pick:[
    {need:['ramen_shelf'],src:'r41_ramen_corner.webp',l:62.0,b:50.0,w:12.0,h:18.0},
  ]},
  {slot:'window',z:13,pick:[
    {need:['curtain_charm'],src:'r41_charm.webp',l:55.0,b:40.0,w:3.2,h:8.89},
  ]},
  {slot:'lampglow',z:19,pick:[
    {need:['floorlamp'],src:'r41_lampglow.webp',l:11.0,b:86.0,w:22.0,h:33.0},
  ]},
  {slot:'floormat',z:20,pick:[
    {need:['small_rug'],src:'r41_rug_b.webp',l:30.0,b:95.0,w:20.0,h:11.61},
    {need:['pawmat'],src:'r41_rug_c.webp',l:30.0,b:95.0,w:21.0,h:12.19},
  ]},
  {slot:'sofa',z:30,pick:[
    {need:['sofa'],src:'r41_sofa_a.webp',l:1.5,b:76.0,w:17.0,h:16.0},
    {need:['sofa','cushion'],src:'r41_sofa_b.webp',l:1.5,b:76.0,w:17.0,h:16.0},
    {need:['sofa','cushion','blanket'],src:'r41_sofa_c.webp',l:1.5,b:76.0,w:17.0,h:16.0},
  ]},
  {slot:'storage',z:30,pick:[
    {need:['storagebox'],src:'r41_storage_a.webp',l:37.0,b:72.0,w:7.5,h:9.54},
    {need:['small_cabinet'],src:'r41_storage_b.webp',l:36.5,b:72.0,w:8.0,h:12.92},
    {need:['sideboard'],src:'r41_storage_c.webp',l:35.0,b:72.0,w:10.0,h:8.84},
  ]},
  {slot:'shelf',z:30,pick:[
    {need:['bookshelf'],src:'r41_shelf_a.webp',l:73.0,b:79.0,w:11.5,h:26.07},
    {need:['bookshelf','photoframe'],src:'r41_shelf_b.webp',l:73.0,b:79.0,w:11.5,h:26.07},
    {need:['bookshelf','photoframe','plant_small'],src:'r41_shelf_c.webp',l:73.0,b:79.0,w:11.5,h:26.07},
  ]},
  {slot:'plant',z:31,pick:[
    {need:['plant_large'],src:'r41_plant_a.webp',l:62.5,b:79.5,w:8.6,h:24.69},
    {need:['plant_large','plant_small'],src:'r41_plant_b.webp',l:62.5,b:79.5,w:9.4,h:26.99},
  ]},
  {slot:'floorlamp',z:32,pick:[
    {need:['floorlamp'],src:'r41_floorlamp.webp',l:19.0,b:71.0,w:6.5,h:27.12},
  ]},
  {slot:'desklight',z:40,onTopOf:'storage',pick:[
    {need:['desklight'],src:'r41_desklight.webp',l:36.4,b:null,w:4.4,h:7.55},
    {need:['moonlamp'],src:'r41_moonlamp.webp',l:36.4,b:null,w:4.2,h:7.66},
  ]},
  {slot:'photoframe',z:40,not:['bookshelf'],onTopOf:'storage',pick:[
    {need:['photoframe'],src:'r41_photoframe.webp',l:41.4,b:null,w:3.4,h:6.01},
  ]},
  {slot:'mug',z:41,pick:[
    {need:['panda_mug'],src:'r41_mug.webp',l:27.5,b:69.0,w:3.6,h:4.78},
  ]},
  {slot:'tissue',z:41,pick:[
    {need:['tissuebox'],src:'r41_tissue.webp',l:31.8,b:69.0,w:4.2,h:4.69},
  ]},
  {slot:'cushion',z:42,not:['sofa'],pick:[
    {need:['cushion'],src:'r41_cushion.webp',l:36.5,b:84.5,w:8.0,h:8.91},
  ]},
  {slot:'buddy',z:50,pick:[
    {need:['crab_plush'],src:'r41_buddy_crab.webp',l:6.5,b:88.0,w:5.8,h:6.92},
    {need:['croc_plush'],src:'r41_buddy_croc.webp',l:6.0,b:88.0,w:6.8,h:8.16},
    {need:['panda_plush'],src:'r41_buddy_panda.webp',l:6.2,b:88.0,w:6.0,h:9.51},
  ]},
  {slot:'gym',z:50,pick:[
    {need:['dumbbell'],src:'r41_gymcorner.webp',l:66.5,b:93.0,w:9.0,h:7.71},
    {need:['soccer_ball'],src:'r41_gymcorner.webp',l:66.5,b:93.0,w:9.0,h:7.71},
  ]},
  {slot:'slippers',z:51,pick:[
    {need:['slippers'],src:'r41_slippers.webp',l:21.0,b:95.5,w:8.5,h:7.37},
  ]},
];

/* 部屋に反映される家具のid（通知の対象）。
   単独表示・交換・親家具の絵への統合、いずれかで必ず部屋に現れるものを列挙する。 */
const ROOM41_REFLECTED=(function(){
  const s={};
  ROOM41_SLOTS.forEach(sl=>sl.pick.forEach(p=>p.need.forEach(id=>{s[id]=1;})));
  // 親家具の絵に描き込まれて反映されるもの
  ['rug','table','zabuton','pizza_corner','ramen_noren','blanket','plant_small','photoframe','cushion'].forEach(id=>{s[id]=1;});
  return s;
})();
function roomFurnVisible(id){return !!ROOM41_REFLECTED[id];}

/* 解放済みidの集合から、実際に描くレイヤーを組み立てる。 */
function room41Layers(okSet){
  const has=id=>!!okSet[id];
  const chosen={};
  ROOM41_SLOTS.forEach(sl=>{
    let picked=null;
    for(const p of sl.pick){
      if(p.need.every(has))picked=p;   // 後ろほど上位なので上書きしていく
    }
    if(!picked)return;
    if(sl.not&&sl.not.some(has))return;
    chosen[sl.slot]={...picked,z:sl.z,onTopOf:sl.onTopOf};
  });
  const out=[];
  Object.keys(chosen).forEach(slot=>{
    const c=chosen[slot];
    let b=c.b;
    if(c.onTopOf){                      // 親家具の天板へ載せる
      const parent=chosen[c.onTopOf];
      if(!parent)return;                // 親が無ければ置かない
      b=parent.b-parent.h;
    }
    if(b===null||b===undefined)return;
    out.push({key:slot,src:c.src,l:c.l,t:Math.round((b-c.h)*100)/100,w:c.w,z:c.z});
  });
  return out.sort((a,b)=>a.z-b.z);
}
/* 家具をタップしたときに出す情報（スロット→代表の家具id） */
function room41SlotItemId(slot,okSet){
  const sl=ROOM41_SLOTS.find(s=>s.slot===slot);
  if(!sl)return null;
  let last=null;
  for(const p of sl.pick){ if(p.need.every(id=>!!okSet[id]))last=p; }
  return last?last.need[last.need.length-1]:null;
}

/* 【窓夜景レイヤーの受け皿】公式の透過素材(1536×1024・窓ガラス内だけ夜景)を
   将来ここに置くだけで有効化されます。ファイルは assets/panda-room/v30/ に置き、
   対応する時間帯のキーを ROOM30_WINDOW_READY に追加してください(コード変更不要)。
   ・room30_window_night.webp     … 夜(night)
   ・room30_window_deepnight.webp … 深夜(deepnight。無ければ night 用で代用)
   READY に無い間は img を生成せず、CSS窓マスク(暫定フォールバック)を使います。
   ※Claude側で仮の夜景画像は作成しません(公式素材のみ)。 */
const ROOM30_WINDOW_SRC={night:'room30_window_night.webp',deepnight:'room30_window_deepnight.webp',evening:'room30_window_evening.webp'};
/* 【v41.1】夜・深夜の公式夜景素材が入ったので有効化。
   窓ガラスの内側だけを覆う透過WebP（1536x1024・room30_base.webpと完全一致）。
   夕方(evening)も同じ仕組みで動くようにしてあり、room30_window_evening.webp を置いて
   この配列に 'evening' を足すだけで有効になる（コード変更不要）。 */
const ROOM30_WINDOW_READY=['night','deepnight','evening'];
/* 【v41.2】窓景色の素材を差し替えたので、CDN/ブラウザが古い画像を掴んだままにならないよう
   URLにバージョンを付ける。素材を作り直したときはこの数字を上げるだけでよい。 */
const ROOM_WINDOW_VER='?v=413';
/* 【v41.2fix】?hour=0〜23 の開発用時刻上書き。コンポーネント内外どちらからも使えるよう関数化。 */
/* 【v41.2fix】?debug=1 のときだけ、部屋の状態を画面隅に出す（本番では非表示） */
function roomDebugOn(){
  try{return new URLSearchParams(window.location.search).get('debug')==='1';}catch(e){return false;}
}
function roomHourOverride(){
  try{
    const q=new URLSearchParams(window.location.search).get('hour');
    if(q===null)return undefined;
    const n=parseInt(q,10);
    return (Number.isFinite(n)&&n>=0&&n<=23)?n:undefined;
  }catch(e){return undefined;}
}
function windowNightSrcFor(bandId){
  // 【v41.1】夕方の窓素材（将来用）。ROOM30_WINDOW_READY に 'evening' を足せば有効になる。
  if(bandId==='evening')return ROOM30_WINDOW_READY.indexOf('evening')>=0?ROOM30_WINDOW_SRC.evening:null;
  // deepnight素材が無ければ night素材で代用(READYにあるものだけ返す)
  if(bandId==='deepnight'){
    if(ROOM30_WINDOW_READY.indexOf('deepnight')>=0)return ROOM30_WINDOW_SRC.deepnight;
    if(ROOM30_WINDOW_READY.indexOf('night')>=0)return ROOM30_WINDOW_SRC.night;
    return null;
  }
  if(bandId==='night'&&ROOM30_WINDOW_READY.indexOf('night')>=0)return ROOM30_WINDOW_SRC.night;
  return null;
}

/* パンダ状態画像。
   いま用意できている状態のidを PANDA30_READY に入れる。
   sleepy / ramen の素材(panda30_sleepy.webp / panda30_ramen.webp)が届いたら、
   ファイルを assets/panda-room/v30/ に置き、下の配列にidを足すだけで有効化されます。
   未着の状態は normal で表示します(切替ロジックは常に安全側=normalへフォールバック)。 */
const PANDA30={normal:'panda30_normal.webp',happy:'panda30_happy.webp',sleepy:'panda30_sleepy.webp',ramen:'panda30_ramen.webp'};
// 【v39変更】sleepy(深夜) / ramen(昼の食事イベント) の素材は揃っているので有効化する。
// 切替の条件そのもの(pandaImgFor)は変更していないため、頻繁に入れ替わることはない。
const PANDA30_READY=['normal','happy','sleepy','ramen'];
function pandaState30Ready(state){return PANDA30_READY.indexOf(state)>=0;}

/* ---- パンダ統計キー(バイブル§10.1) ---- */
function pandaStatsKey(uid){return 'yurutore_panda_stats_v1_'+(uid||'guest');}
const PANDA_STATS_DEFAULT={talkTotal:0,talkDays:[],tapTotal:0,roomVisits:0,firstRoomGreetingShown:false};
function loadPandaStats(uid){
  try{
    const s=JSON.parse(localStorage.getItem(pandaStatsKey(uid))||'null');
    if(s&&typeof s==='object')return {...PANDA_STATS_DEFAULT,...s,talkDays:Array.isArray(s.talkDays)?s.talkDays:[]};
  }catch(e){}
  return {...PANDA_STATS_DEFAULT};
}
function savePandaStats(uid,s){try{localStorage.setItem(pandaStatsKey(uid),JSON.stringify(s));}catch(e){}}
function bumpPandaStats(uid,patchFn){
  const s=loadPandaStats(uid);
  const nx=patchFn(s)||s;
  savePandaStats(uid,nx);
  return nx;
}
/* 会話統計: talkTotal+1。talkDaysは同じ日を二重追加しない(連打で日数が増えない) */
function recordTalkStat(uid){
  return bumpPandaStats(uid,s=>{
    s.talkTotal=(s.talkTotal||0)+1;
    const d=todayStrLocal();
    if(s.talkDays.indexOf(d)<0)s.talkDays.push(d);
    return s;
  });
}

/* ---- 旧ID移行(バイブル§10.3)。解放記録(everOk/seen)の旧IDを新IDへ写す ---- */
const ROOM30_ID_MIGRATE={mat:'pawmat',lamp:'floorlamp',photo:'photoframe',ramen:'ramen_shelf',pointStar:'neon',plant:'plant_large'};
function migrateUnlockIds(uid){
  try{
    const memo=loadRoomUnlockMemo(uid);
    if(!memo)return;
    let changed=false;
    for(const arr of [memo.seen,memo.everOk]){
      for(const oldId in ROOM30_ID_MIGRATE){
        const nw=ROOM30_ID_MIGRATE[oldId];
        if(arr.indexOf(oldId)>=0&&arr.indexOf(nw)<0){arr.push(nw);changed=true;}
      }
    }
    if(changed)saveRoomUnlockMemo(uid,memo);
  }catch(e){}
}

/* ---- 家具レジストリ(表示条件の唯一の判定元・バイブル§6/§10.4) ----
   src: assets/panda-room/v30/ 内のファイル名。素材未着の家具はsrcのままでよい。
   読み込み失敗時はそのレイヤーだけ非表示(部屋は壊れない)。
   unlock: (st,ps,extra)=>bool。st=roomStats, ps=pandaStats。'future'=条件は将来確定(一覧に「これから」表示) */
/* 【家具1日1個】ok=条件達成のみ。獲得済みは room30Furniture */
function room30Eligibility(state,streak){
  const st=roomStats(state,streak);
  const ps=loadPandaStats(state&&state.auth);
  const month=new Date().getMonth()+1;
  const seaNote=(state.reports||[]).some(r=>r.note&&/海|うみ|旅行|りょこう/.test(r.note));
  const L=[
    // 基本3点(常時)
    {id:'rug',icon:'🟢',name:'まるいラグ',name_en:'Round rug',src:'room30_rug.webp',z:2,always:true,cond:'最初からある居場所',memory:'ここ、落ち着くよね〜',cond_en:"Here from the start",memory_en:"This spot is so comfy",hs:{l:28,t:70,w:39,h:14},ok:true},
    {id:'table',icon:'🪵',name:'ローテーブル',name_en:'Low table',src:'room30_table.webp',z:10,always:true,cond:'会話と食事の中心',memory:'今日は何を置こうかな？',cond_en:"The centre of chats and snacks",memory_en:"What should we put here today?",hs:{l:15,t:63,w:21,h:17},ok:true},
    {id:'zabuton',icon:'🟡',name:'まるい座布団',name_en:'Round cushion',src:'room30_zabuton.webp',z:12,always:true,cond:'パンダの定位置',memory:'ふかふかだよ〜',cond_en:"Panjiro's usual spot",memory_en:"So soft in here",hs:{l:46,t:75,w:16,h:11},ok:true},
    // 成長家具(バイブル6.3)
    {id:'plant_large',icon:'🪴',name:'観葉植物(大)',name_en:'Big houseplant',src:'room30_plant_large.webp',z:14,cond:'初回運動',memory:'最初の一歩の記念だよ🐼',cond_en:"First workout",memory_en:"A memento of your first step 🐼",hs:{l:62.5,t:54.07,w:9.0,h:25.43},ok:st.total>=1},
    {id:'cushion',icon:'🟩',name:'ドット柄クッション',name_en:'Polka-dot cushion',src:'room30_cushion.webp',z:15,cond:'運動3回',memory:'運動を3回記録した思い出だよ🐼',cond_en:"3 workouts",memory_en:"From the day you logged three times 🐼",hs:{l:36.0,t:74.73,w:8.5,h:9.27},ok:st.total>=3},
    {id:'pawmat',icon:'🐾',name:'肉球ラグ',name_en:'Paw-print rug',src:'room30_pawmat.webp',z:3,cond:'ウォーキング1回',memory:'いっしょに歩いた記憶だよ',cond_en:"1 walk",memory_en:"From the walk we took together",hs:{l:30.0,t:84.51,w:20.0,h:11.49},ok:st.walkCount>=1},
    {id:'floorlamp',icon:'💡',name:'フロアランプ',name_en:'Floor lamp',src:'room30_floorlamp.webp',z:11,cond:'夜の記録1回',memory:'夜も戻ってきた日のあかり🌙',cond_en:"1 evening log",memory_en:"A light from the night you came back 🌙",hs:{l:19.5,t:40.71,w:7.0,h:30.29},ok:st.nightCount>=1},
    {id:'photoframe',icon:'🖼️',name:'フォトフレーム',name_en:'Photo frame',src:'room30_photoframe.webp',z:7,cond:'写真つき記録1回',memory:'残した思い出のワンシーン',cond_en:"1 log with a photo",memory_en:"One scene you decided to keep",hs:{l:39.5,t:51.9,w:4.5,h:8.1},ok:st.photoCount>=1},
    {id:'bookshelf',icon:'📚',name:'本棚',name_en:'Bookshelf',src:'room30_bookshelf.webp',z:4,cond:'会話した日数3日',memory:'会話が増えた記憶だよ',cond_en:"Chatted on 3 days",memory_en:"From when our chats started adding up",hs:{l:73.0,t:52.73,w:11.5,h:26.27},ok:(ps.talkDays||[]).length>=3},
    {id:'small_cabinet',icon:'🗄️',name:'小さな木製収納棚',name_en:'Little wooden cabinet',src:'room30_small_cabinet.webp',z:5,cond:'ミッション5回',memory:'部屋を整えた記憶だよ',cond_en:"5 missions",memory_en:"From the day you tidied up",hs:{l:38.0,t:60.0,w:7.5,h:12.0},ok:st.missionDone>=5},
    {id:'ramen_shelf',icon:'🍜',name:'ラーメン棚',name_en:'Ramen shelf',src:'room30_ramen_shelf.webp',z:6,cond:'食事メモ1回',memory:'食べる楽しみの棚だよ🍜',cond_en:"1 food note",memory_en:"The shelf of tasty things 🍜",hs:{l:63.0,t:22.76,w:10.5,h:10.24},ok:st.foodCount>=1},
    {id:'sofa',icon:'🛋️',name:'グリーンソファ',name_en:'Green sofa',src:'room30_sofa.webp',z:9,cond:'ミッション30回',memory:'一緒にくつろいだ時間だよ',cond_en:"30 missions",memory_en:"All the time we spent lounging",hs:{l:1.5,t:61.39,w:15.5,h:14.61},ok:st.missionDone>=30},
    {id:'neon',icon:'💗',name:'ゆるいっぽネオン',name_en:'YuruIppo neon sign',src:'room30_neon.webp',z:8,cond:'パンダポイント100',memory:'ここが帰る場所の目印🐼',cond_en:"100 panda points",memory_en:"A sign that this is home 🐼",hs:{l:63.0,t:10.68,w:13.0,h:9.32},ok:(state.pandaPoints||0)>=100},
    {id:'dumbbell',icon:'🏋️',name:'ダンベル',name_en:'Dumbbells',src:'room30_dumbbell.webp',z:16,cond:'ジム/筋トレ/ストレッチ1回',memory:'軽く動いた記憶だよ',cond_en:"1 gym / strength / stretch",memory_en:"From a gentle bit of movement",hs:{l:52.5,t:87.0,w:8.0,h:6.0},ok:st.gymCount>=1},
    {id:'soccer_ball',icon:'⚽',name:'サッカーボール',name_en:'Football',src:'room30_soccer_ball.webp',z:17,cond:'ウォーキング/ラン5回',memory:'一緒に遊べそうだね⚽',cond_en:"5 walks or runs",memory_en:"Looks like fun to play with ⚽",hs:{l:66.0,t:86.25,w:4.5,h:6.75},ok:st.walkCount>=5},
    {id:'pizza_corner',icon:'🍕',name:'ピザ置き場',name_en:'Pizza corner',src:'room30_pizza_corner.webp',z:18,cond:'食事メモ3回',memory:'たまのごほうび時間🍕',cond_en:"3 food notes",memory_en:"For the occasional treat 🍕",hs:{l:27.0,t:63.31,w:6.5,h:5.69},ok:st.foodCount>=3},
    {id:'sideboard',icon:'🪑',name:'サイドボード',name_en:'Sideboard',src:'room30_sideboard.webp',z:5,cond:'記録10回',memory:'暮らしが整った日だよ',cond_en:"10 logs",memory_en:"From when life felt in order",hs:{l:27.0,t:53.46,w:11.0,h:9.54},ok:st.total>=10},
    {id:'wall_shelf',icon:'📐',name:'ウォールシェルフ',name_en:'Wall shelf',src:'room30_wall_shelf.webp',z:7,cond:'お部屋に5回あそびに来る',memory:'飾りたくなった気持ち',cond_en:"5 room visits",memory_en:"The urge to decorate a little",hs:{l:75.5,t:44.42,w:8.0,h:5.58},ok:(ps.roomVisits||0)>=5},
    {id:'croc_plush',icon:'🐊',name:'ワニのぬいぐるみ',name_en:'Crocodile plushie',src:'room30_croc_plush.webp',z:19,cond:'お部屋に10回あそびに来る',memory:'ちょっと不思議な仲間だよ',cond_en:"10 room visits",memory_en:"A slightly odd little friend",hs:{l:1.0,t:79.6,w:7.0,h:8.4},ok:(ps.roomVisits||0)>=10},
    {id:'crab_plush',icon:'🦀',name:'カニのぬいぐるみ',name_en:'Crab plushie',src:'room30_crab_plush.webp',z:20,cond:'海や旅行のメモ1回',memory:'夏の気分の仲間だよ🦀',cond_en:"1 sea or travel note",memory_en:"A summery little friend 🦀",hs:{l:90.0,t:88.57,w:5.5,h:6.43},ok:seaNote},
    {id:'plant_small',icon:'🌱',name:'観葉植物(小)',name_en:'Small houseplant',src:'room30_plant_small.webp',z:13,cond:'記録20回',memory:'長く育てた時間だよ',cond_en:"20 logs",memory_en:"Time you spent growing something",hs:{l:85.5,t:77.2,w:5.5,h:10.8},ok:st.total>=20},
    {id:'storagebox',icon:'📦',name:'パンダ収納箱',name_en:'Panda storage box',src:'room30_storagebox.webp',z:21,cond:'家具5点解放',memory:'思い出をしまう場所だよ',cond_en:"5 pieces of furniture",memory_en:"A place to keep memories",hs:{l:8.0,t:77.27,w:7.0,h:8.73},ok:false /* 後段で計算 */},
    {id:'blanket',icon:'🧣',name:'チェック柄ブランケット',name_en:'Checked blanket',src:'room30_blanket.webp',z:22,cond:'冬に来店する',memory:'温かく過ごした時間',cond_en:"Visit in winter",memory_en:"Time spent keeping warm",hs:{l:9.0,t:64.78,w:6.0,h:6.22},ok:(month===12||month<=2)&&(ps.roomVisits||0)>=1},
    {id:'panda_mug',icon:'☕',name:'パンダのマグカップ',name_en:'Panda mug',src:'room30_panda_mug.webp',z:23,cond:'ミッション10回',memory:'ほっと一息のマグだよ',cond_en:"10 missions",memory_en:"A mug for a proper breather",hs:{l:34.0,t:63.56,w:3.6,h:4.94},ok:st.missionDone>=10},
    {id:'moonlamp',icon:'🌙',name:'月のランプ',name_en:'Moon lamp',src:'room30_moonlamp.webp',z:24,cond:'記録30回',memory:'眠れない夜の灯りだよ',cond_en:"30 logs",memory_en:"A light for sleepless nights",hs:{l:77.0,t:35.25,w:5.0,h:9.15},ok:st.total>=30},
    /* ── 【v40新規追加】小物家具10点。行動の種類を散らして、ゆっくり増えるようにした ── */
    {id:'slippers',icon:'🩴',name:'ルームスリッパ',name_en:'Room slippers',src:'f39_slippers.webp',z:31,cond:'記録5回',memory:'ただいまの合図だよ',cond_en:"5 logs",memory_en:"The little sign of coming home",hs:{l:20.0,t:87.32,w:9.0,h:7.68},ok:st.total>=5},
    {id:'small_rug',icon:'🟪',name:'小さなラグ',name_en:'Small rug',src:'f39_small_rug.webp',z:14,cond:'ストレッチ5回',memory:'のびのびした時間の記憶',cond_en:"5 stretches",memory_en:"From time spent stretching out",hs:{l:63.0,t:85.94,w:14.0,h:9.06},ok:st.stretchCount>=5},
    {id:'desklight',icon:'🔆',name:'卓上ライト',name_en:'Desk light',src:'f39_desklight.webp',z:26,cond:'夜の記録5回',memory:'夜のお供のあかり',cond_en:"5 evening logs",memory_en:"A light that keeps you company at night",hs:{l:28.5,t:44.78,w:5.0,h:8.42},ok:st.nightCount>=5},
    {id:'poster',icon:'🖼',name:'パンダポスター',name_en:'Panda poster',src:'f39_poster.webp',z:6,cond:'朝の運動5回',memory:'朝が気持ちよかった日の記憶☀️',cond_en:"5 morning workouts",memory_en:"From a morning that felt good ☀️",hs:{l:76.5,t:20.7,w:7.0,h:13.3},ok:st.morningCount>=5},
    {id:'ramen_noren',icon:'🏮',name:'ラーメンのれん',name_en:'Ramen curtain',src:'f39_ramen_noren.webp',z:6,cond:'食事メモ5回',memory:'おいしい記憶が増えてきた🍜',cond_en:"5 food notes",memory_en:"Tasty memories are piling up 🍜",hs:{l:63.0,t:39.66,w:8.0,h:7.34},ok:st.foodCount>=5},
    {id:'wallclock',icon:'🕐',name:'まるい壁時計',name_en:'Round wall clock',src:'f39_wallclock.webp',z:6,cond:'7日つづけて記録',memory:'続いた日々の記憶だよ',cond_en:"7 days in a row",memory_en:"From days that kept going",hs:{l:77.5,t:10.25,w:6.5,h:9.75},ok:streak>=7},
    {id:'tissuebox',icon:'🧻',name:'ティッシュ箱',name_en:'Tissue box',src:'f39_tissuebox.webp',z:27,cond:'記録15回',memory:'生活感がちょっと増えたね',cond_en:"15 logs",memory_en:"A bit more lived-in now",hs:{l:34.0,t:48.29,w:4.5,h:4.91},ok:st.total>=15},
    {id:'curtain_charm',icon:'🔔',name:'カーテンのチャーム',name_en:'Curtain charm',src:'f39_curtain_charm.webp',z:6,cond:'お部屋に20回あそびに来る',memory:'よく来てくれる人へのお礼🐼',cond_en:"20 room visits",memory_en:"A thank you for coming by so often 🐼",hs:{l:55.5,t:31.23,w:3.2,h:8.77},ok:(ps.roomVisits||0)>=20},
    {id:'panda_plush',icon:'🧸',name:'パンダのぬいぐるみ',name_en:'Panda plushie',src:'f39_panda_plush.webp',z:28,cond:'記録50回',memory:'ずっと一緒にいた証だよ',cond_en:"50 logs",memory_en:"Proof we have been together all along",hs:{l:3.0,t:60.77,w:5.5,h:8.73},ok:st.total>=50},
    {id:'wall_garland',icon:'🎀',name:'お祝いガーランド',name_en:'Party garland',src:'f39_wall_garland.webp',z:1,cond:'記録100回',memory:'100回。もう立派な習慣だね🎉',cond_en:"100 logs",memory_en:"One hundred. A proper habit now 🎉",hs:{l:24.0,t:0.55,w:22.0,h:10.45},ok:st.total>=100}
  ];
  return L;
}
/* 【家具1日1個】新規獲得は1日1個・獲得済みは保持(仕様はtests/furniture-daily-cap.test.cjs)。
   移行は印(fc)のない旧記録だけ。保存できない間は新しい家具を渡さず、セッション内の状態はFURN_CACHEに残す。
   保存済みの記録を優先し、FURN_CACHEは保存失敗中だけ使う(保存済みのseen/everOk/ownedは合流させる) */
const FURN_CACHE={};
function furnDayNum(ts){const d=new Date(ts);return d.getFullYear()*10000+(d.getMonth()+1)*100+d.getDate();}
function room30Furniture(state,streak,commit){
  const L=room30Eligibility(state,streak);
  const uid=state&&state.auth,key=uid||'guest',c=FURN_CACHE[key];
  const grown=L.filter(i=>!i.always);
  const sb=L.find(i=>i.id==='storagebox');
  let memo=null,changed=false;
  let saved=null;try{saved=loadRoomUnlockMemo(uid);}catch(e){}
  if(c&&(c.failed||!saved)){
    memo=JSON.parse(JSON.stringify(c.memo));
    if(saved){
      for(const f of ['seen','everOk'])(saved[f]||[]).forEach(id=>{if(memo[f].indexOf(id)<0)memo[f].push(id);});
      if(Array.isArray(saved.owned))saved.owned.forEach(o=>{if(!memo.owned.some(x=>x.id===o.id))memo.owned.push(o);});
      memo.lastGrantDay=Math.max(Number(memo.lastGrantDay)||0,Number(saved.lastGrantDay)||0);
    }
  }else memo=saved;
  if(!memo||!Array.isArray(memo.owned)){
    const legacy={},old=(state.reports||[]).filter(r=>!r.fc);
    ((memo&&memo.everOk)||[]).forEach(id=>{legacy[ROOM30_ID_MIGRATE[id]||id]=true;});
    if(memo||old.length){
      const E=room30Eligibility({...state,reports:old},calcStreak(old)).filter(i=>!i.always);
      const esb=E.find(i=>i.id==='storagebox');esb.ok=E.filter(i=>i.id!=='storagebox'&&i.ok).length>=5;
      E.forEach(i=>{if(i.ok)legacy[i.id]=true;});
    }
    const owned=grown.filter(i=>legacy[i.id]).map(i=>({id:i.id,day:0}));
    memo={seen:memo?memo.seen:L.filter(i=>i.always).map(i=>i.id).concat(owned.map(o=>o.id)),everOk:(memo?memo.everOk:[]).slice(),owned,lastGrantDay:0};
    changed=true;
  }
  for(const o of memo.owned)if(memo.everOk.indexOf(o.id)<0){memo.everOk.push(o.id);changed=true;}
  const base=JSON.parse(JSON.stringify(memo));
  const has={};memo.owned.forEach(o=>{has[o.id]=true;});
  sb.ok=grown.filter(i=>i.id!=='storagebox'&&has[i.id]).length>=5;   // 獲得済み5点
  const today=furnDayNum(Date.now());
  const last=Number(memo.lastGrantDay)||0;
  if((commit||!(c&&c.failed))&&today>last&&!memo.owned.some(o=>o.day===today)){
    const pick=grown.find(i=>i.ok&&!i.future&&!has[i.id]);
    if(pick){memo.owned.push({id:pick.id,day:today});memo.everOk.push(pick.id);memo.lastGrantDay=today;has[pick.id]=true;changed=true;}
  }
  if(commit&&(changed||(c&&c.failed))){
    if(saveRoomUnlockMemo(uid,memo))FURN_CACHE[key]={memo};
    else{FURN_CACHE[key]={memo:base,failed:true};memo=base;for(const k in has)delete has[k];base.owned.forEach(o=>{has[o.id]=true;});}
  }
  return L.map(i=>{
    const owned=!!(i.always||has[i.id]);
    return {...i,ok:owned,waiting:!owned&&!!i.ok&&!i.future};
  });
}
function room30Items(state,streak){
  return room30Furniture(state,streak,false);
}
/* 思い出コレクション(部屋には出ない・一覧のみ。旧v29項目の互換) */
function room30Memories(state,streak){
  const st=roomStats(state,streak);
  const ps=loadPandaStats(state&&state.auth);
  return [
    {id:'chat',icon:'💬',name:'はじめての会話',name_en:'First chat',cond:'パンダと1回お話',cond_en:'Chat with Panjiro once',ok:(ps.talkTotal||0)>=1},
    {id:'timecapsule',icon:'⏳',name:'未来への手紙',name_en:'Letter to the future',cond:'タイムカプセル1通',cond_en:'Save one time capsule',ok:(state.timeCapsules||[]).length>=1},
    {id:'missionPlant',icon:'🌿',name:'ミッション若葉',name_en:'Mission sprout',cond:'ミッション5回',cond_en:'5 missions done',ok:st.missionDone>=5},
    {id:'crown',icon:'👑',name:'常連の王冠',name_en:"A regular's crown",cond:'7日続けて会えた記念',cond_en:'7 days of visits',ok:st.streak>=7}
  ].map(m=>{
    try{
      const memo=loadRoomUnlockMemo(state&&state.auth);
      if(memo&&memo.everOk.indexOf(m.id)>=0)m.ok=true;
    }catch(e){}
    return m;
  });
}
/* パンダ画像の決定(バイブル§7.3の優先順位)。tempは'happy'等の一時状態 */
function pandaImgFor(temp,ramenOk,hour){
  const h=(hour===undefined?new Date().getHours():hour);
  // バイブル§7.3の優先順位。未着状態は normal にフォールバックする。
  let st='normal';
  if(temp==='happy')st='happy';                 // 1,2: 解放/タップの喜ぶ
  else if(temp==='ramen')st='ramen';            // 3: 生活イベント(昼)
  else if(h>=23||h<5)st='sleepy';               // 4: 深夜
  if(!pandaState30Ready(st))st='normal';        // 素材未着なら通常へ
  return PANDA30[st];
}

const ROOM_TALKLOG_KEY='yurutore_room_talklog_v1';
const ROOM_SETTINGS_KEY='yurutore_room_settings_v1';
const ROOM_SETTINGS_DEFAULT={motion:true,sound:true,night:'auto'};

/* ───
   「今日はパンジロー何してる？」= 毎日少しだけ変化する世界。
   すべて通日シード(today)から決定的に選ぶので、保存もstateも増やしません。
   会話ではなく“独り言・行動描写”。ユーザーに行動を促す表現や圧は入れません。
   素材追加なし・localStorage不変・CSSと既存ロジックのみ。
   ─── */
/* 通日シード。端末のローカル日付が変わる深夜0時に切り替わるようにする。
   UTC基準(Date.now()/86400000)だと日本では朝9時に日替わりしてしまうため、
   既存の日付キー生成(dk = ローカルの年-月-日)を流用して数値シードを作る。
   ※新しいlocalStorageキーは追加しない(その場で計算するだけ)。 */
function roomTodaySeed(){
  // dk(既存): `${getFullYear()}-${getMonth()}-${getDate()}` はローカル日付。
  // これを決定的な整数へ畳み込む(同じ日は同じ値・日付が変われば必ず変わる)。
  const d=new Date();
  return d.getFullYear()*10000 + d.getMonth()*100 + d.getDate();
}

/* 今日のひとり言(パンジロー本人の自然な独り言・全ひらがな)。時間帯ごとの生活の一場面。
   ユーザーへの命令・運動の促し・継続日数・評価・励ましは入れない。 */
const ROOM_TODAY_MONOLOGUE={
  morning:[
    'あさの ひかり、きもちいいな〜',
    'ふぁ〜、よく ねむれたなぁ。',
    'きょうは いい てんきみたい。',
    'まどの そと、あかるくなってきたね。',
    'んー、そろそろ おきようかな。',
    'あさの くうき、すきだなぁ。',
    'カーテン あけると うれしくなるね。'
  ],
  noon:[
    'きょうは まどべで ぼーっとする ひ。',
    'ざぶとん、やっぱり おちつくなぁ。',
    'おひるって なんだか のんびりするね。',
    'ゆかが あったかくて きもちいい〜',
    'ふふ、なんだか ごきげんだなぁ。',
    'すこし おなか すいたかも。',
    'くび かしげると せかいが かたむくね。'
  ],
  evening:[
    'ゆうやけ、きれいだなぁ。',
    'いちにち、あっというまだったね。',
    'そろそろ ゆうがたかぁ。',
    'あかねいろの へや、すきだなぁ。',
    'かぜが すこし ひんやりしてきたね。',
    'んーっと、せのび いっかい。'
  ],
  night:[
    'よるの へやって しずかで いいね。',
    'あかりの そば、あったかいなぁ。',
    'ほし、みえるかな〜。',
    'よるは のんびり できるね。',
    'ぬくぬく、しあわせだなぁ。',
    'ふぁ〜、ちょっと ねむいかも。'
  ],
  deepnight:[
    'そろそろ ねむくなってきたかも。',
    'ん〜、まぶたが おもいなぁ。',
    'しずかな よる、すきだよ。',
    'ゆめ、みられるかな〜。',
    'すぅ…すぅ…。'
  ]
};

/* 【v49新規追加】部屋の独り言の英語版。日本語版(ROOM_TODAY_MONOLOGUE)は無変更。
   ひらがなのやわらかさは直訳せず、英語で自然にゆるく感じられる短文にしている。 */
const ROOM_TODAY_MONOLOGUE_EN={
  morning:[
    'Morning light. Nice.',
    'Mmm… slept well.',
    'Looks like a good day out there.',
    'Getting brighter outside.',
    'Maybe I should get up. Maybe.',
    'I like the air in the morning.',
    'Opening the curtains always helps.'
  ],
  noon:[
    'Today is a window-staring day.',
    'This cushion. Perfect.',
    'Afternoons are for going slow.',
    'The floor is warm right here.',
    'Feeling quite pleased with things.',
    'Bit peckish, maybe.',
    'Tilt your head and the world tilts too.'
  ],
  evening:[
    'The sunset is doing something nice.',
    'That day went fast.',
    'Evening already.',
    'I like the room this colour.',
    'Air is getting cooler.',
    'One stretch. There.'
  ],
  night:[
    'Quiet in here tonight.',
    'Warm near the lamp.',
    'Wonder if the stars are out.',
    'Nights are easy.',
    'Cosy. Very cosy.',
    'Mmm… a bit sleepy.'
  ],
  deepnight:[
    'Getting sleepy now.',
    'Eyelids are heavy.',
    'I like quiet nights.',
    'Hope I dream about ramen.',
    'zzz…'
  ]
};

function roomTodayMonologue(bandId){
  /* 【v49】英語のときだけ英語プールを使う。抽選のしかた(seed+オフセット)は無変更。 */
  const DB=(ytGetLang()!=='ja')?ROOM_TODAY_MONOLOGUE_EN:ROOM_TODAY_MONOLOGUE;
  const pool=DB[bandId]||DB.noon;
  const off={morning:0,noon:1,evening:2,night:3,deepnight:4}[bandId]||0;
  return pool[(roomTodaySeed()+off*3)%pool.length];
}

/* ═══ 【v42新規追加】パンジロー生活システム ═══
   v41までの「常時ゆらす待機アニメーション」(pose-lean-l / pose-lean-r / pose-sway /
   pose-tilt / ROOM_TODAY_POSE / roomTodayPose)は廃止した。
   パンジローは"常に動いているキャラクター"ではなく、
   「静かに過ごしている → ときどき別のことをしている」存在として扱う。

   ・生活状態は6つ(normal / window / eat / relax_floor / workout / sofa)
   ・時間帯(既存の roomDisplayBand の band.id)ごとに出現確率を変える
   ・一定時間(既定60分)は同じ行動を維持する(開き直しても基本は変わらない)
   ・家具が未解放なら、その家具を使う行動は選ばない(安全な行動へ振り替える)
   ・素材(assets/panda-room/v42/)が未配置なら既存のv30立ち絵へフォールバックする
     ※CSSで回転させて「寝ている風」にはしない。404も出さない。
   ═══ */
const PANDA42_DIR='assets/panda-room/v42/';
const PANDA42_STATES=['normal','window','eat','relax_floor','workout','sofa'];

/* 【素材の追加手順】
   透明WebP(1536×1024基準で切り出した各行動の立ち絵)を assets/panda-room/v42/ に置き、
   下の PANDA42_READY へ id を1つ足すだけで有効になる(コードの他の変更は不要)。
   READY に無い行動は img を v42 のパスで生成しないため、404は1件も出ない。 */
/* 【v42.1】生活画像を正式実装したので、8ポーズすべてを有効化した。
   ここに無いキーは v42 のパスへ img を生成しないため、404は出ない。 */
const PANDA42_READY=['normal','window','eat','pizza','relax_floor','workout','sofa','beer'];

/* 各行動の表示位置とタップ領域(ステージ画像に対する%)。
   数値だけを後から調整できるよう、JSXへは絶対にベタ書きしない。
   left/top/width/height … 立ち絵の表示ボックス
   tapLeft/tapTop/tapWidth/tapHeight … タップ領域(立ち絵より少し広め)
   zIndex … 家具レイヤー(z2)より前・暖色レイヤー(z5)より後ろ。基本は4のまま。
   anim  … 動きのCSSクラス(§10。激しく動かさない) */
/* 各ポーズの表示位置・タップ領域・隠す家具(ステージ画像に対する%)。
   数値だけを後から調整できるよう、JSXへは絶対にベタ書きしない。
     left/top/width/height   … 立ち絵の表示ボックス
     tapLeft/tapTop/tapWidth/tapHeight … タップ領域。
       横長ポーズ(relax_floor / pizza / beer / sofa)は立ち絵用の固定領域を流用せず、
       その絵の中で「パンジロー本体」が写っている範囲に合わせて個別に持たせている。
     zIndex … 家具レイヤー(z2)より前・暖色レイヤー(z5)より後ろ。基本は4。
     ※【v42.2】常時ループの動き(anim)はこの表から廃止した。
       仕草は PANDA42_MINI（ミニアクション）が担当する。基本は完全に静止。
     hide   … このポーズのあいだ描かない家具。素材の中に同じ家具が描かれている場合の
              二重表示を防ぐ。v30アイテムid / v41スロットkey のどちらでも書ける。
   ※ 数値は 1536×1024 の部屋画像に対する%。?action= で1つずつ固定表示して調整できる。 */
/* 各ポーズの表示位置・タップ領域・隠す家具(部屋画像 1536x1024 に対する%)。
   数値だけを後から調整できるよう、JSXへは絶対にベタ書きしない。
     left/top/width/height … 立ち絵の表示ボックス
     tapLeft/tapTop/tapWidth/tapHeight … タップ領域。
       横長ポーズ(relax_floor / pizza / beer / sofa)は立ち絵用の固定領域を流用せず、
       その絵の中で「パンジロー本体」が写っている範囲に合わせて個別に持たせている。
     zIndex … 家具レイヤー(z2)より前・暖色レイヤー(z5)より後ろ。基本は4。
     anim   … 動きのCSSクラス(激しく動かさない)
     hide   … このポーズのあいだ描かない家具。素材の中に同じ家具が描かれている場合の
              二重表示を防ぐ。v30アイテムid / v41スロットkey のどちらでも書ける。

   【重要・セーフバンド】スマホでは部屋(比1.5)がカードより横に広く、中央寄せで
   横スクロールする。実測で 320px 幅の端末が最初に見せるのは stage の 28.6%〜71.4% だけ。
   そのため全ポーズの表示ボックスを left>=29% / right<=71% に収めている。
   位置を変えるときも、この範囲から出さないこと(出すと初期表示でキャラが切れる)。
   ?action= / ?variant= で1つずつ固定表示しながら調整できる。 */
const PANDA42_ACTIONS={
  normal:{
    // 部屋のまんなか(ざぶとん付近)で立って過ごす。立ち絵のみ
    src:'panda42_normal.webp', fallback:'normal',
    left:46.7, top:53.5, width:13.8, height:31.08,
    tapLeft:45.7, tapTop:52.5, tapWidth:15.8, tapHeight:33.08, zIndex:4,
    hide:[]
  },
  window:{
    // 窓ガラスの手前に立ち、後ろ姿で外を眺める
    src:'panda42_window.webp', fallback:'normal',
    left:31.5, top:51.9, width:13.0, height:32.14,
    tapLeft:30.5, tapTop:50.9, tapWidth:15.0, tapHeight:34.14, zIndex:4,
    hide:[]
  },
  eat:{
    // ラーメン。素材に小さなテーブルが描かれているので、部屋のテーブルと、
    // その上に載っているマグ・ティッシュを隠す(隠さないと宙に浮いて見える)
    src:'panda42_eat.webp', fallback:'ramen',
    left:32.0, top:53.2, width:20.0, height:31.76,
    tapLeft:35.0, tapTop:52.2, tapWidth:18.0, tapHeight:31.22, zIndex:4,
    hide:['table','mug','tissue']
  },
  pizza:{
    // eat のレアバリエーション(25%)。ピザ箱とドリンクつきで横に広い
    src:'panda42_pizza.webp', fallback:'ramen',
    left:31.0, top:52.1, width:25.0, height:34.9,
    tapLeft:37.0, tapTop:51.1, tapWidth:20.0, tapHeight:35.15, zIndex:4,
    hide:['table','mug','tissue']
  },
  relax_floor:{
    // ラグの上でゴロ寝。素材のラグは部屋のラグに重なって自然に見えるので何も隠さない
    src:'panda42_relax_floor.webp', fallback:'sleepy',
    left:33.0, top:60.0, width:27.0, height:30.44,
    tapLeft:33.62, tapTop:64.48, tapWidth:19.82, tapHeight:26.35, zIndex:4,
    hide:[]
  },
  workout:{
    // 筋トレ。素材にダンベルと水筒が描かれているので、部屋のジムコーナー(gym)は隠す
    src:'panda42_workout.webp', fallback:'normal',
    left:50.0, top:54.2, width:19.0, height:31.85,
    tapLeft:50.52, tapTop:53.2, tapWidth:19.48, tapHeight:33.85, zIndex:4,
    hide:['gym']
  },
  sofa:{
    // ソファでくつろぐ。素材にソファ本体が描かれているので、部屋のソファ(sofaスロット)は隠す
    // これで「ソファの前に立っている」ようにも「ソファが二重」にも見えない
    src:'panda42_sofa.webp', fallback:'normal',
    left:29.5, top:48.7, width:22.0, height:28.76,
    tapLeft:30.26, tapTop:48.56, tapWidth:16.74, tapHeight:24.72, zIndex:4,
    hide:['sofa']
  },
  beer:{
    // 【夜限定レア】19〜23時に sofa / eat が選ばれた夜だけ、まれに出る
    // 通常行動ではないので PANDA42_WEIGHTS には入れない
    src:'panda42_beer.webp', fallback:'normal',
    left:32.0, top:60.7, width:31.0, height:31.34,
    tapLeft:39.06, tapTop:60.33, tapWidth:24.01, tapHeight:32.71, zIndex:4,
    hide:['table','mug','tissue']
  }
};

/* 【§9 前後関係の将来対応】パンダより手前に描く家具パーツ(例: ソファの前面)。
   透過素材が用意できたら {key,src,l,t,w,z} を足すだけでパンダの前に重なる。
   いまは空配列なので描画も読み込みも一切発生しない(既存のレイヤー構造は無変更)。 */
const ROOM42_FRONT_LAYERS=[];

/* 時間帯ごとの出現確率(§4)。キーは既存の band.id をそのまま使う。
   新しい時間判定システムは作らない(roomDisplayBand が唯一の判定元)。
     morning(5-11) / noon(11-16) / evening(16-19) / night(19-23) / deepnight(23-5) */
const PANDA42_WEIGHTS={
  morning:  {window:40, normal:30, workout:20, sofa:10},
  noon:     {workout:30, normal:25, window:15, eat:15, relax_floor:15},
  evening:  {eat:35, window:25, sofa:20, normal:10, relax_floor:10},
  night:    {sofa:40, relax_floor:25, eat:15, window:10, normal:10},
  deepnight:{relax_floor:60, sofa:30, normal:10}   // 深夜に workout は出さない
};

/* 生活状態を固定する時間の長さ(分)。§5「30〜90分程度」。
   同じブロックの間は、画面を閉じて開き直しても同じ行動のまま。 */
const PANDA42_BLOCK_MIN=60;

/* 家具が未解放のときの振り替え先(§6)。
   ・sofa    … 未解放なら relax_floor(朝だけは normal のほうが自然)
   ・workout … dumbbell 未解放なら normal
   ・eat     … テーブルは初期家具なので常に可能 */
function panda42FallbackAction(action,bandId,okSet){
  if(action==='sofa'&&!(okSet&&okSet.sofa))return (bandId==='morning')?'normal':'relax_floor';
  if(action==='workout'&&!(okSet&&okSet.dumbbell))return 'normal';
  return action;
}

/* 生活状態の決定(§5 決定的な選択)。
   seed = ユーザーID + ローカル日付 + 時間帯 + 時間ブロック
   → 同じ時間ブロックの間は必ず同じ行動。日付が変われば必ず変わる。
   保存キーは増やさない(その場で計算するだけ・localStorageは一切さわらない)。 */
/* 出現「率」を factor 倍にする(重みを factor 倍にするのとは違う点に注意)。
   重みだけ増やすと母数も一緒に増えてしまい、30%→45%にしたつもりが39%にしかならない。
   ここでは他の候補の重みは動かさず、目的の出現率になるよう当該の重みだけを解き直す。 */
function panda42BoostShare(pool,key,factor,cap){
  if(!pool[key])return;
  const total=Object.keys(pool).reduce((s,k)=>s+pool[k],0);
  const rest=total-pool[key];
  if(rest<=0)return;
  const target=Math.min(pool[key]/total*factor,(cap===undefined?0.5:cap));
  pool[key]=Math.max(1,Math.round(target*rest/(1-target)));
}

function panda42PickAction({bandId,okSet,userId,now,exercisedToday,ramenOk}){
  const d=now||new Date();
  const weights=PANDA42_WEIGHTS[bandId]||PANDA42_WEIGHTS.noon;
  // ① 家具の解放状態に合わせて候補を振り替える(重みは振り替え先へ合算)
  const pool={};
  Object.keys(weights).forEach(act=>{
    const to=panda42FallbackAction(act,bandId,okSet);
    pool[to]=(pool[to]||0)+weights[act];
  });
  /* ② 運動記録との連動(§7)。当日の運動記録があれば workout の出現率を1.5倍にする。
        (例: 昼 30% → 45%)。「ユーザーが運動したからパンジローも少しやる気になった」
        くらいの表現にとどめ、競争・連続記録・煽りにはしない。
        ダンベル未解放のときは①で workout が候補から消えているので、何も起きない。 */
  if(exercisedToday)panda42BoostShare(pool,'workout',1.5,0.5);
  /* ③ ラーメン棚を解放していたら、食事の出現率を少しだけ上げる(§6。35%→約41%) */
  if(ramenOk)panda42BoostShare(pool,'eat',1.15,0.5);
  const keys=Object.keys(pool).filter(k=>pool[k]>0);
  if(!keys.length)return 'normal';
  const total=keys.reduce((s,k)=>s+pool[k],0);
  // ④ 決定的な乱数(同じブロック内は同じ値・日付/時間帯/ブロックが変われば必ず変わる)
  const block=Math.floor((d.getHours()*60+d.getMinutes())/PANDA42_BLOCK_MIN);
  const seed=fnv1a([(userId||'guest'),todayStrLocal(d),bandId,String(block)].join('|'));
  let r=seed%total;
  for(const k of keys){ r-=pool[k]; if(r<0)return k; }
  return keys[keys.length-1];
}

/* ═══ 【v42.1新規追加】食事バリエーションと夜限定レア ═══
   生活状態(6つ)の決定ロジックは v42 のまま一切作り直していない。
   ここは「選ばれた生活状態を、どの絵で見せるか」だけを決める後段の処理。

   ・eat  … ラーメン75% / ピザ25%
   ・beer … 夜(19〜23時)に sofa または eat が選ばれたときだけ、12%で置き換わる
            朝・昼・夕方・深夜は0%。毎晩は出さない。ユーザーが選ぶUIは作らない。
   どちらも v42 と同じ「日付＋時間帯＋時間ブロック」のシードから決定的に選ぶので、
   同じ時間帯に閉じて開き直しても変わらない。localStorageは増やさない。
   ═══ */
const PANDA42_EAT_PIZZA_PCT=25;   // eat のうちピザになる割合(%)
const PANDA42_BEER_PCT=0;        // 夜に sofa / eat がビールへ置き換わる割合(%)
const PANDA42_BEER_BANDS=['night'];       // 既存の band.id をそのまま使う。night=19〜23時
const PANDA42_BEER_BASE=['sofa','eat'];   // この行動が選ばれた夜だけ候補になる

/* v42のブロックシードに「用途ごとの塩」を足して、独立だが決定的な0〜99を作る。
   同じ時間ブロックの間は必ず同じ値になり、ブロック/日付が変われば変わる。 */
function panda42BlockRoll(salt,userId,now,bandId){
  const d=now||new Date();
  const block=Math.floor((d.getHours()*60+d.getMinutes())/PANDA42_BLOCK_MIN);
  return fnv1a([salt,(userId||'guest'),todayStrLocal(d),bandId,String(block)].join('|'))%100;
}

/* 生活状態 → 実際に表示するポーズ(PANDA42_ACTIONS のキー)を決める。
   生活状態そのものは panda42PickAction が決めており、ここでは変えない。 */
function panda42PickPose({action,bandId,userId,now}){
  // ① 夜限定レア: ビール。ここが唯一の出現経路(通常行動を置き換える)
  if(PANDA42_BEER_BANDS.indexOf(bandId)>=0 && PANDA42_BEER_BASE.indexOf(action)>=0){
    if(panda42BlockRoll('beer',userId,now,bandId)<PANDA42_BEER_PCT)return 'beer';
  }
  // ② 食事の中身: ラーメン or ピザ
  if(action==='eat'){
    return (panda42BlockRoll('meal',userId,now,bandId)<PANDA42_EAT_PIZZA_PCT)?'pizza':'eat';
  }
  return action;
}

/* 【開発用】?action=window などで生活状態を強制表示する。本番UIには一切表示されない。 */
function roomActionOverride(){
  try{
    const q=new URLSearchParams(window.location.search).get('action');
    return (q&&PANDA42_STATES.indexOf(q)>=0)?q:null;
  }catch(e){return null;}
}
/* 【開発用】?variant=ramen / pizza / beer で、表示するポーズを直接指定する。
   位置合わせ用の強制表示なので、時間帯や家具の条件は無視する。本番UIには出さない。 */
const PANDA42_VARIANT_POSE={ramen:'eat',pizza:'pizza'};
function roomVariantOverride(){
  try{
    const q=new URLSearchParams(window.location.search).get('variant');
    return (q&&PANDA42_VARIANT_POSE[q])?PANDA42_VARIANT_POSE[q]:null;
  }catch(e){return null;}
}
/* 【開発用】?mini=1 でミニアクションの待ち時間を短縮し、候補を順番に再生する。
   位置合わせ・動作確認用。本番UIには一切出さない。 */
function roomMiniFast(){
  try{return new URLSearchParams(window.location.search).get('mini')==='1';}catch(e){return false;}
}

/* ═══ 【v42.2新規追加】ミニアクション ═══
   考え方: パンジローは「常に動いているキャラクター」ではない。
   基本は完全に静止していて、ときどき短い仕草をして、また静止へ戻る。
   → v42/v42.1 にあった常時ループのCSSアニメーション
      (act-normal / act-window / act-eat / act-relax / act-workout / act-sofa,
       および常時まばたきの anim-blink42) は廃止した。
      いまはJS側のタイマーが、一定間隔で「1回だけ再生されるCSSクラス」を
      短時間だけ付け外しする方式になっている。

   データの意味:
     first  … 部屋を開いてから最初のミニアクションまでの待ち時間 [最小ms, 最大ms]
              (開いた瞬間に動かさないための助走)
     delay  … 2回目以降の間隔 [最小ms, 最大ms] (毎回ランダムなので同じ秒数にならない)
     acts   … 候補。w=抽選の重み / dur=動く時間(ms) / cls=1回だけ再生するCSSクラス
              fx      … 一瞬だけ出る小さな文字(任意)
              fxEmoji … 絵文字のときtrue(チップ背景を付けず、そのまま出す)
              fxChance… その文字が出る確率(毎回は出さない)
              fxDur   … 文字が消えるまでのms
              fxAt    … 立ち絵のボックスに対する表示位置(%)
   ※ここの数値を変えるだけで頻度・強さを調整できる。JSXにはベタ書きしない。
   ═══ */
const PANDA42_MINI={
  /* 通常立ち。基本は静止。まばたき/小さく首を傾ける/片手を小さく上げる */
  normal:{
    first:[3000,8000], delay:[9000,22000],
    acts:[
      {id:'blink', cls:'mini-blink', dur:440,  w:4},
      {id:'tilt',  cls:'mini-tilt',  dur:1500, w:3},
      {id:'wave',  cls:'mini-wave',  dur:1300, w:2}
    ]
  },
  /* 窓。いちばん静か。「外を見ながらぼーっとしている」感じを優先する。
     動かすのはパンジローの立ち絵だけで、窓の景色やカーテンには触れない。 */
  window:{
    first:[5000,10000], delay:[15000,30000],
    acts:[
      {id:'gaze', cls:'mini-gaze', dur:2400, w:3},   // 頭をほんの少し傾ける
      {id:'lean', cls:'mini-lean', dur:2800, w:2}    // 体を2〜3pxだけ横へ寄せてすぐ戻る
    ]
  },
  /* ラーメン。ほんの少し上下して「一口すする」。ズズ…はたまにだけ。 */
  eat:{
    first:[3000,7000], delay:[8000,18000],
    acts:[
      {id:'slurp', cls:'mini-slurp', dur:900, w:5,
       fx:'ズズ…', fxChance:0.35, fxDur:1300, fxAt:{left:58,top:-4}},
      {id:'blink', cls:'mini-blink', dur:440, w:2}
    ]
  },
  /* ピザ。持っている側(絵の左)を軽く上げて「もぐ」。画像全体は大きく動かさない。 */
  pizza:{
    first:[3000,7000], delay:[8000,18000],
    acts:[
      {id:'bite',  cls:'mini-bite',  dur:950, w:5,
       fx:'🍕', fxEmoji:true, fxChance:0.22, fxDur:1300, fxAt:{left:62,top:-7}},
      {id:'munch', cls:'mini-bite',  dur:950, w:3},
      {id:'blink', cls:'mini-blink', dur:440, w:2}
    ]
  },
  /* ゴロ寝。いちばん動かさない状態。呼吸と、たまにZが1〜2個だけ。 */
  relax_floor:{
    first:[5000,10000], delay:[12000,28000],
    acts:[
      {id:'breathe', cls:'mini-breathe', dur:3200, w:4},
      {id:'sleepz',  cls:'mini-breathe', dur:3200, w:2,
       fx:'Z z', fxChance:1, fxDur:3000, fxAt:{left:74,top:-6}, fxSlow:true}
    ]
  },
  /* 筋トレ。ここだけ少し動く。2〜3回上げたら止まって、次まで10〜25秒休む。 */
  workout:{
    first:[3000,8000], delay:[10000,25000],
    acts:[
      {id:'reps', cls:'mini-reps', dur:2600, w:1,
       fx:'💦', fxEmoji:true, fxChance:0.3, fxDur:1500, fxAt:{left:48,top:-10}}
    ]
  },
  /* ソファ。ほぼ静止。少し姿勢を変える / 小さく息をつく。 */
  sofa:{
    first:[4000,9000], delay:[12000,28000],
    acts:[
      {id:'shift', cls:'mini-shift', dur:1900, w:3},
      {id:'sigh',  cls:'mini-sigh',  dur:1700, w:2,
       fx:'ふぅ〜', fxChance:0.3, fxDur:1400, fxAt:{left:46,top:-10}}
    ]
  },
  /* ビール。ジョッキを少し持ち上げて、すぐ戻す。コミカルな晩酌の範囲に留める。
     酔ってフラフラする・何杯も飲む・常時ジョッキを振る表現はしない。 */
  beer:{
    first:[4000,9000], delay:[15000,30000],
    acts:[
      {id:'cheers', cls:'mini-cheers', dur:1000, w:4,
       fx:'ぷは〜', fxChance:0.25, fxDur:1400, fxAt:{left:30,top:-11}},
      {id:'blink',  cls:'mini-blink', dur:440, w:2}
    ]
  }
};

/* ミニアクションのタイマー。
   ・setInterval は使わない。setTimeout → 実行 → 次の setTimeout の連鎖方式。
   ・タイマーIDは常に1つだけ(timerRef)。張り替える前に必ず clearTimeout する。
   ・pose / enabled が変わったら作り直す。アンマウント時は必ず止める(多重・リークなし)。
   ・enabled=false(モーション低減 / 部屋を離れた / タブが非表示 など)では
     タイマーを1本も走らせない。生活画像そのものは表示したままになる。 */
function usePanjiroMiniAction({pose,enabled,fast}){
  const [mini,setMini]=useState(null);
  const timerRef=useRef(null);
  const restartRef=useRef(null);
  useEffect(()=>{
    const stop=()=>{ if(timerRef.current){clearTimeout(timerRef.current);timerRef.current=null;} };
    stop(); setMini(null); restartRef.current=null;
    const cfg=PANDA42_MINI[pose];
    if(!enabled||!cfg||!cfg.acts||!cfg.acts.length)return stop;
    let alive=true, turn=0;
    const rnd=(lo,hi)=>lo+Math.random()*(hi-lo);
    const pick=()=>{
      // ?mini=1 のときは候補を順番に回して、全部の仕草をすぐ確認できるようにする
      if(fast)return cfg.acts[(turn++)%cfg.acts.length];
      const tot=cfg.acts.reduce((n,a)=>n+(a.w||1),0);
      let r=Math.random()*tot;
      for(const a of cfg.acts){ r-=(a.w||1); if(r<0)return a; }
      return cfg.acts[cfg.acts.length-1];
    };
    const schedule=(first)=>{
      if(!alive)return;
      const range=first?cfg.first:cfg.delay;
      // 通常は8〜30秒。?mini=1 のときだけ 0.8〜2.4秒まで短縮する(開発用)
      const wait=fast?rnd(800,2400):rnd(range[0],range[1]);
      stop();
      timerRef.current=setTimeout(run,wait);
    };
    const run=()=>{
      if(!alive)return;
      const a=pick();
      const showFx=!!(a.fx&&(fast||Math.random()<(a.fxChance||0)));
      setMini({id:a.id,cls:a.cls,fx:showFx?a.fx:null,fxAt:a.fxAt,fxSlow:!!a.fxSlow,fxEmoji:!!a.fxEmoji});
      // 仕草が終わったら必ず静止へ戻す → そのあと次の待ち時間へ
      const dur=Math.max(a.dur||1000, showFx?(a.fxDur||1400):0);
      stop();
      timerRef.current=setTimeout(()=>{
        if(!alive)return;
        setMini(null);
        schedule(false);
      },dur);
    };
    // タップされたとき用: 進行中の仕草をすぐ止めて、次の間隔から仕切り直す
    restartRef.current=()=>{ if(!alive)return; stop(); setMini(null); schedule(false); };
    schedule(true);
    return ()=>{ alive=false; restartRef.current=null; stop(); };
  },[pose,enabled,fast]);
  const interrupt=()=>{ if(restartRef.current)restartRef.current(); };
  return {mini,interrupt};
}

/* 端末の「動きを減らす」設定。matchMedia が無い環境でも落ちないようにする。 */
function prefersReducedMotion(){
  try{return !!(window.matchMedia&&window.matchMedia('(prefers-reduced-motion:reduce)').matches);}catch(e){return false;}
}

/* 部屋が実際に画面に出ているあいだだけ true。
   ・タブが非表示 → false
   ・スクロールで画面外 → false
   ・全画面パンダルームに隠れている(paused) → false
   これでパンダルーム以外ではタイマーが1本も動かない。 */
function useRoomOnScreen(ref,paused){
  const [visible,setVisible]=useState(true);
  const [inView,setInView]=useState(true);
  useEffect(()=>{
    const onVis=()=>setVisible(document.visibilityState!=='hidden');
    onVis();
    document.addEventListener('visibilitychange',onVis);
    return ()=>document.removeEventListener('visibilitychange',onVis);
  },[]);
  useEffect(()=>{
    const el=ref&&ref.current;
    if(!el||typeof IntersectionObserver==='undefined')return;
    const io=new IntersectionObserver(es=>{ if(es&&es.length)setInView(es[es.length-1].isIntersecting); },{threshold:0.01});
    io.observe(el);
    return ()=>io.disconnect();
  },[ref]);
  return visible&&inView&&!paused;
}

/* 素材未配置のときのフォールバック(§3)。
   v42素材が無い行動は、既存の assets/panda-room/v30/ の立ち絵をそのまま使う。
   ・回転や横倒しは一切しない(CSSで「寝ている風」に加工しない)
   ・v30素材は1536×1024の全面レイヤーなので、全面表示＋既存のタップ領域で描く */
function panda42AssetReady(action){return PANDA42_READY.indexOf(action)>=0;}
function panda42FallbackImg(action,temp){
  if(temp==='happy'&&pandaState30Ready('happy'))return PANDA30.happy;
  const a=PANDA42_ACTIONS[action]||PANDA42_ACTIONS.normal;
  let st=a.fallback||'normal';
  if(!pandaState30Ready(st))st='normal';
  return PANDA30[st];
}


/* 【v49新規追加】パンダルーム会話の英語版。
   日本語の ROOM_TALK_DB は1文字も変更していない。英語のときだけこちらを使う。
   構造(キー)は日本語版と同じなので、抽選ロジック(pickRoomTalk / buildRoomEntryTalk /
   roomThemeOfDay)は一切変更せず、参照先を切り替えるだけで動く。
   トーン: gentle / warm / slightly lazy / never pushy（Panjiro English Character Bible準拠）。 */
const ROOM_TALK_DB_EN={
  greet:{
    longAway:[
      "{name}! I missed you 🐼💕",
      "Ah, {name} is here! I rolled over from happiness",
      "Welcome back. Seeing you made my whole day 🌸",
      "I was right here waiting. So glad you came 🐼",
      "{name}, let's just take it easy together today ☕"
    ],
    shortAway:[
      "Oh, {name}! Good to see you again 🐼",
      "Welcome back. The room feels brighter now 🌼",
      "Come on in, {name}. Stay as long as you like",
      "Thanks for coming by. Tail wagging over here 🐼",
      "Yay, {name} is here. Let's be cosy today"
    ],
    firstToday:[
      "Happy you came by today, {name} 🐼",
      "Hey {name}. Let's have a gentle one",
      "Something about you being here is calming 🌿",
      "Come in, come in. Tea? ☕",
      "Today's {name} looks good to me"
    ],
    revisit:[
      "Back again? Always welcome 🌸",
      "Twice in one day. I'm honoured 🐼",
      "Oh, hello again",
      "You can come as often as you like"
    ]
  },
  reward:[
    "Something new turned up in the room. Have a look 🎁",
    "The room grew a little. Go on, take a peek",
    "A little gift arrived for you 🐼"
  ],
  time:{
    morning:[
      "Morning light feels nice, doesn't it 🌅",
      "Just woke up. Still a bit fuzzy 🐼",
      "No rush this morning. Take your time"
    ],
    noon:[
      "Afternoons make me sleepy ☀️",
      "Halfway through the day. Doing fine",
      "Lunch was good. Now, a little lie down"
    ],
    evening:[
      "The light turns orange around now 🌇",
      "Evening already. That went quick",
      "Thinking about ramen. Only thinking 🍜"
    ],
    night:[
      "Nice and quiet tonight 🌙",
      "Late already. Don't stay up too long",
      "Sleepy… but glad you're here 🐼"
    ]
  },
  state:{
    done:[
      "You moved today. I saw it 🐼",
      "Today's done. Rest is allowed now",
      "That was plenty. Really"
    ],
    rest:[
      "No pressure today. Just visiting is fine",
      "Rest days count too 🐼",
      "Nothing needs doing right now"
    ]
  },
  weekday:{
    0:["Sundays are for slow things 🐼","Sunday evenings feel a bit soft. Tea? ☕"],
    1:["Monday. A gentle start is fine","Begin the week with a deep breath 🌸"],
    2:["Tuesdays go at their own pace","Tuesday is quietly impressive, I think 🐼"],
    3:["Wednesday, middle of the week. Well done","Wednesday is a good day for water 🥛"],
    4:["Thursday. Nearly there","Weekend is close. Easy does it"],
    5:["Friday! The best evening of the week 🌙","Made it to Friday. Nice one"],
    6:["Saturday. Nowhere to be 🐼","Saturdays were made for lying down"]
  },
  themes:[
    {id:'bread',label:'Baking',lines:[
      "Thinking of baking some bread later 🍞",
      "Still working on my bamboo bread recipe",
      "Warm bread smell is basically happiness",
      "I'd like to poke some soft dough 🐼"
    ]},
    {id:'reading',label:'Reading',lines:[
      "Might reread something from the shelf today 📚",
      "Was just reading. It was a good one",
      "Recommend me a book sometime, {name}",
      "Books let you travel without leaving the room 🐼"
    ]},
    {id:'clean',label:'Tidying',lines:[
      "Tidied one corner today. One is enough",
      "Wiped the table. Big achievement 🐼",
      "A tidy room makes naps better",
      "Tomorrow I'll do another corner. Maybe"
    ]},
    {id:'ramen',label:'Ramen',lines:[
      "Craving ramen a little 🍜",
      "Ramen counts as culture, I've decided",
      "Someday let's have ramen together, {name}",
      "Thinking about noodles. As usual 🐼"
    ]},
    {id:'nap',label:'Napping',lines:[
      "Perfect napping weather today 😴",
      "Naps are a skill. I'm quite good",
      "The floor is warm right here",
      "Five more minutes. Then five more 🐼"
    ]},
    {id:'window',label:'Window watching',lines:[
      "Been watching the clouds go by",
      "The view from here is nice today 🌿",
      "Doing nothing is a fine plan",
      "Sky's a good colour, isn't it"
    ]}
  ],
  tap:[
    "Hm? Did you call? 🐼",
    "That tickles",
    "One more pat, please",
    "Hello there",
    "I was just resting my eyes 🐼",
    "Yes? I'm listening"
  ],
  generic:[
    "Nothing much happening. That's the good part 🐼",
    "Just being here counts, you know",
    "Take it easy today, {name}",
    "I'm not going anywhere",
    "Snack? I mean, if you want",
    "Slow is still moving 🐼"
  ]
};
/* 言語に応じた会話DBを返す。抽選のしかたは日本語版と同じ。 */
function roomTalkDB(){ return (ytGetLang()!=='ja')?ROOM_TALK_DB_EN:ROOM_TALK_DB; }

/* 行動別のセリフ(§13)。既存の会話DB(ROOM_TALK_DB)は消さず、これと混ぜて使う。 */
const PANDA42_TALK={
  normal:[
    'よんだ〜？🐼',
    'ここでのんびりしてたよ〜',
    'なんにもしてない時間、すきだなぁ'
  ],
  window:[
    'ぼーっとする時間も大事だよ〜',
    '外、いい天気だね🐼',
    '何も考えない時間も好き〜'
  ],
  eat:[
    '一口いる？🍜',
    '運動のあとのごはん最高〜',
    'これは飯テロじゃないよ…たぶん'
  ],
  relax_floor:[
    '床と仲良くしてた〜',
    '今日はここから動かないかも',
    'ゴロゴロも立派な予定です🐼'
  ],
  workout:[
    'もう1回だけやろっかな',
    'がんばりすぎは禁止〜',
    'ちょっとだけ動いた！えらい！'
  ],
  sofa:[
    'ここ、落ち着く〜',
    '今日はゆっくりしよ',
    '座ったら動けなくなった🐼'
  ],
  /* 【v42.1】ピザの日だけのセリフ */
  pizza:[
    'ピザは別腹だよ〜🍕',
    '一枚だけのつもりだったんだけど…',
    'チーズ伸びすぎ〜！',
    '運動したからゼロカロリー…ってことで🐼'
  ],
  /* 【v42.1】夜限定レア。ねぎらいと「のんびり」だけにして、
     お酒をすすめる表現・健康効果を示唆する表現は入れない。 */
  beer:[
    '今日はおつかれさま〜🐼',
    'ぷは〜……って言ってみたかった',
    '枝豆も欲しくなってきた…',
    '今日はのんびり夜です'
  ]
};


/* ═══ 【v47新規追加】パンジロー 生活エンジン ═══
   目的: 「ゲームのキャラが置いてある」ではなく「パンジローがこの部屋で暮らしている」。

   考え方(v42の設計思想はそのまま引き継ぐ):
     ・座標・タップ領域はこのテーブルだけが持つ。JSXにはベタ書きしない
     ・派手な演出はしない。切替は 0.2秒の弱いフェードのみ(回転・ズーム・点滅は禁止)
     ・タイマーは常に1本(timerRef)。張り替える前に必ず clearTimeout する
     ・タブが裏に回ったら止め、戻ったら再開する

   v42との違い:
     v42は「60分ブロックで1つの生活状態に固定」だった。パンダルームは短時間しか
     滞在しない画面なので、v47では「数秒〜数十秒でちょこちょこ行動が変わる」方式にした。
     v42のコード(PANDA42_*)は消していない。PJ47_ENABLED=false で元の挙動へ戻せる。

   接地のそろえ方:
     全ポーズとも「絵の下端＝床(ステージの84.5%)」に来るよう top/height を算出済み。
     画像ごとに縦横比が違っても、箱の縦横比を画像と同じにしてあるので
     object-fit:contain で歪まず、ポーズが変わっても足元が上下に跳ねない。
   ═══ */
const PJ47_ENABLED=true;                      // false にすると v42 の挙動へ戻る
const PJ47_DIR='assets/panda-room/v47/';

/* 15アセットの表示位置(部屋画像 1536x1024 に対する%)。
   ★セーフバンド: スマホは stage の 28.6%〜71.4% しか初期表示されない。
     全ポーズの実体をこの範囲に収めてある(算出済み・変更時は要確認)。 */
const PJ47_POSES={
  normal:{
    // 部屋のまんなかで正面を向いて立っている
    src:'01_panjiro_room_normal.svg',
    left:42.76, top:50.46, width:21.05, height:34.83,
    tapLeft:43.39, tapTop:49.83, tapWidth:19.21, tapHeight:35.64,
    zIndex:4, hide:[]
  },
  side:{
    // 横を向いて立っている
    src:'02_panjiro_room_side.svg',
    left:43.35, top:50.46, width:18.99, height:34.24,
    tapLeft:45.09, tapTop:49.83, tapWidth:15.83, tapHeight:35.64,
    zIndex:4, hide:[]
  },
  back:{
    // 後ろ姿で立っている
    src:'03_panjiro_room_back.svg',
    left:42.44, top:48.95, width:21.15, height:38.13,
    tapLeft:43.65, tapTop:49.83, tapWidth:18.7, tapHeight:35.64,
    zIndex:4, hide:[]
  },
  sit:{
    // ぺたんと座っている
    src:'04_panjiro_room_sit.svg',
    left:44.59, top:56.14, width:16.75, height:30.2,
    tapLeft:44.66, tapTop:56.57, tapWidth:16.68, tapHeight:28.91,
    zIndex:4, hide:[]
  },
  mug:{
    // 座ってマグカップを飲んでいる
    src:'05_panjiro_room_mug.svg',
    left:44.84, top:56.46, width:16.54, height:29.82,
    tapLeft:44.71, tapTop:56.57, tapWidth:16.58, tapHeight:28.91,
    zIndex:4, hide:[]
  },
  phone:{
    // 座ってスマホを見ている
    src:'06_panjiro_room_phone.svg',
    left:44.82, top:56.44, width:16.48, height:29.72,
    tapLeft:44.69, tapTop:56.57, tapWidth:16.62, tapHeight:28.91,
    zIndex:4, hide:[]
  },
  goron:{
    // 床にゴロンと寝転がっている
    src:'07_panjiro_room_goron.svg',
    left:37.71, top:61.81, width:24.77, height:24.77,
    tapLeft:37.4, tapTop:62.19, tapWidth:25.2, tapHeight:23.29,
    zIndex:4, hide:[]
  },
  drowsy:{
    // 座ったままウトウトしている
    src:'08_panjiro_room_drowsy.svg',
    left:43.46, top:56.61, width:16.63, height:29.98,
    tapLeft:43.49, tapTop:56.57, tapWidth:17.02, tapHeight:28.91,
    zIndex:4, hide:[]
  },
  sleep:{
    // ふとんで寝ている
    src:'09_panjiro_room_sleep.svg',
    left:37.27, top:59.88, width:25.29, height:25.29,
    tapLeft:37.0, tapTop:59.94, tapWidth:26.0, tapHeight:25.54,
    zIndex:4, hide:[]
  },
  stretch:{
    // 座ったまま両腕を上げて伸びをしている
    src:'10_panjiro_room_stretch.svg',
    left:42.03, top:52.94, width:22.48, height:33.72,
    tapLeft:42.32, tapTop:53.2, tapWidth:21.37, tapHeight:32.28,
    zIndex:4, hide:[]
  },
  window:{
    // 座った後ろ姿で窓の外を眺めている(窓寄りに配置)
    src:'11_panjiro_room_window.svg',
    left:28.76, top:56.72, width:18.0, height:28.78,
    tapLeft:31.06, tapTop:56.01, tapWidth:15.88, tapHeight:29.47,
    zIndex:4, hide:[]
  },
  training:{
    // 座ってダンベルでトレーニング
    src:'12_panjiro_training.svg',
    left:42.44, top:56.87, width:20.68, height:28.34,
    tapLeft:42.52, tapTop:56.01, tapWidth:20.97, tapHeight:29.47,
    zIndex:4, hide:[]
  },
  question:{
    // 「ん？」とこちらを見ている(タップ反応)
    src:'13_panjiro_room_question.svg',
    left:42.65, top:55.07, width:20.87, height:31.31,
    tapLeft:43.29, tapTop:56.57, tapWidth:19.43, tapHeight:28.91,
    zIndex:4, hide:[]
  },
  cheer:{
    // よろこんで応援している(運動記録連動)
    src:'14_panjiro_room_cheer.svg',
    left:40.28, top:51.93, width:24.35, height:33.38,
    tapLeft:41.87, tapTop:50.96, tapWidth:22.25, tapHeight:34.52,
    zIndex:4, hide:[]
  },
  ramen:{
    // 座ってラーメンを食べている
    src:'15_panjiro_room_ramen.svg',
    left:42.72, top:56.42, width:20.55, height:28.17,
    tapLeft:42.79, tapTop:55.45, tapWidth:20.43, tapHeight:30.03,
    zIndex:4, hide:[]
  }
};

/* 待機ポーズ(行動が終わったら必ずここへ戻る)。落ち着いたものだけ */
const PJ47_IDLE=['normal','sit','side','back'];
const PJ47_IDLE_W={normal:40,sit:34,side:16,back:10};

/* 入室直後の初期ポーズ。いきなりラーメン/睡眠/トレーニングにはしない */
const PJ47_ENTRY_W={normal:34,sit:28,side:16,back:12,mug:5,phone:5};

/* 行動の3段階。gap=次の行動までの待ち時間 / hold=その行動を続ける時間(ms) */
const PJ47_TIER_OF={
  side:'light', back:'light', sit:'light', stretch:'light', question:'light',
  mug:'daily', phone:'daily', window:'daily', training:'daily', cheer:'daily',
  goron:'big', drowsy:'big', sleep:'big', ramen:'big'
};
const PJ47_TIERS={
  light:{gap:[10000,20000], hold:[5000,9000]},    // 軽い仕草
  daily:{gap:[20000,40000], hold:[8000,15000]},   // 日常行動
  big:  {gap:[35000,70000], hold:[12000,25000]}   // 大きな生活行動
};
/* ポーズ個別の継続時間(上のtierより優先)。
   question だけはタップへの返事なので短いまま(1.5〜3秒)にしている。 */
const PJ47_HOLD={
  goron:[12000,22000], drowsy:[12000,22000], sleep:[20000,35000],
  ramen:[12000,20000], window:[10000,18000], phone:[8000,15000], mug:[8000,15000],
  question:[1500,3000]
};
/* 入室後、最初の軽い仕草までの待ち時間。
   通常のペース(light gap 10〜20秒)だと入った直後に何も起きない時間が長く感じるので、
   1回目だけ少し早める。2回目からは上の PJ47_TIERS のゆっくりしたペースになる。 */
const PJ47_FIRST_GAP=[6000,12000];

/* 時間帯別の出現しやすさ。キーは既存の band.id をそのまま使う
   (時間帯の判定ロジックは roomDisplayBand のまま。新しい判定は作らない)。
     morning(5-11) / noon(11-16) / evening(16-19) / night(19-23) / deepnight(23-5)
   完全固定にはせず、どの時間帯でも他の行動が低確率で出るようにしてある。 */
const PJ47_WEIGHTS={
  morning:  {stretch:16,sit:14,mug:14,side:10,window:8,back:8,phone:6,question:6,training:5,goron:4,cheer:3,drowsy:3,ramen:2,sleep:1},
  noon:     {phone:14,training:12,window:12,side:12,stretch:8,sit:8,mug:7,question:6,back:6,goron:6,cheer:3,drowsy:3,ramen:2,sleep:1},
  evening:  {sit:13,window:13,phone:12,ramen:12,mug:8,side:8,stretch:6,question:6,goron:6,back:5,training:4,cheer:3,drowsy:3,sleep:1},
  night:    {goron:14,mug:12,phone:12,ramen:11,drowsy:10,sit:8,side:6,question:5,window:5,back:4,stretch:4,sleep:4,cheer:3,training:2},
  deepnight:{drowsy:20,sleep:20,goron:18,sit:8,mug:5,phone:5,question:4,side:4,back:4,stretch:3,ramen:3,window:3,cheer:1}
};

/* 当日に運動記録があるときの倍率(§8/§9)。
   運動した日は training / cheer が出やすくなり、ラーメンも少しだけ出やすくなる。
   「運動したあとにパンジローがラーメンを食べている」を狙うが、レア感は残す。 */
const PJ47_EX_BOOST={training:2.2, cheer:2.0, ramen:1.8};

/* 行動別のひとこと(タップ時に混ぜる)。既存の会話DBは消していない */
const PJ47_TALK={
  normal:['よんだ〜？🐼','ここでのんびりしてたよ〜','なんにもしてない時間、すきだなぁ'],
  side:['ん〜、どうしよっかな','なんとなく、そっち見てた','ひまだね〜'],
  back:['ふりむくのが めんどくさい…🐼','ちょっと考えごと〜','あっ、いたんだ！'],
  sit:['ぺたん。ここが定位置〜','座ってるだけでも えらい','おかえり〜🐼'],
  mug:['あったかいの飲むと おちつく〜','ひと息ついてたとこ☕','いっしょに休憩する？'],
  phone:['みんなの投稿みてたよ〜📱','スマホ見てたら 時間とけた','だらだらタイム中〜'],
  goron:['ゴロン…このままでいい〜','床、きもちいいんだよ〜','うごきたくない日もある🐼'],
  drowsy:['ねむい…でもだいじょうぶ','うとうとしてた〜','まぶた、おもい…'],
  sleep:['すぴー…🐼','ん…もうちょっと寝かせて〜','いい夢みてた〜'],
  stretch:['んーーっ！のびた〜','体うごかすと きもちいいね','これも立派な運動だよ🐼'],
  window:['外、ながめてた〜','ぼーっとする時間も大事だよ','今日はどんな日かな〜'],
  training:['ちょっとだけ やってみた💪','むりはしないよ〜','いっしょにやる？ゆるくね'],
  question:['ん？よんだ？🐼','どうしたの〜？','なになに〜？'],
  cheer:['えらいっ！よくきた〜🎉','今日のあなた、さいこう！','うれしいなぁ〜🐼'],
  ramen:['ラーメンは正義🍜','うごいたあとの一杯、格別〜','食べてもいいんだよ〜'],
};


/* 【v49新規追加】パンジローをタップしたときのセリフ（英語版）。日本語版は無変更。 */
const PJ47_TALK_EN={
  normal:['You called? 🐼','Just hanging about here','I like doing nothing, honestly'],
  side:['Hmm, what to do…','Was just looking that way','A bit bored, in a nice way'],
  back:['Turning around sounds like effort… 🐼','Just thinking','Oh! You were there'],
  sit:['Plonk. This is my spot','Sitting still counts too','Welcome back 🐼'],
  mug:['Warm drinks fix a lot ☕','Was taking a breather','Want to rest with me?'],
  phone:['Reading what everyone posted 📱','Scrolled and lost an hour','Doing nothing, professionally'],
  goron:['Flop… staying here','The floor is great, honestly','Some days are lying-down days 🐼'],
  drowsy:['Sleepy… but fine','Was drifting off','Eyelids… heavy…'],
  sleep:['zzz… 🐼','Five more minutes','Was having a good dream'],
  stretch:['Nnngh! That felt good','Moving a bit feels nice','This counts as exercise 🐼'],
  window:['Watching outside','Staring into space is important','Wonder what kind of day it is'],
  training:['Did a tiny bit 💪','Not overdoing it','Join me? Gently, though'],
  question:['Hm? Did you call? 🐼','What is it?','Yes, hello?'],
  cheer:['You came! Well done 🎉','Today you are the best','This makes me happy 🐼'],
  ramen:['Ramen is correct 🍜','Best bowl is after moving','Eating is allowed, you know'],
};

function pj47Rnd(r){return r[0]+Math.random()*(r[1]-r[0]);}
function pj47WeightedPick(pool){
  const keys=Object.keys(pool).filter(k=>pool[k]>0);
  if(!keys.length)return null;
  const total=keys.reduce((s,k)=>s+pool[k],0);
  let r=Math.random()*total;
  for(const k of keys){ r-=pool[k]; if(r<0)return k; }
  return keys[keys.length-1];
}
/* 画像の先読み。行動を決めた時点で読み込んでおくので、切替時に一瞬消えない */
function pj47Preload(id){
  try{
    const d=PJ47_POSES[id]; if(!d)return;
    if(!pj47Preload._c)pj47Preload._c={};
    if(pj47Preload._c[id])return;
    pj47Preload._c[id]=1;
    const im=new Image(); im.src=PJ47_DIR+d.src;
  }catch(e){}
}
/* 次の行動を選ぶ。
   ・直前と同じ行動は選ばない(機械的なループにしない)
   ・入室後の1回目だけは軽い仕草に限定する(3〜8秒で最初の変化が起きるように)
   ・読み込みに失敗したポーズは候補から外す */
function pj47PickAction({bandId,exercisedToday,last,broken,lightOnly}){
  const w=PJ47_WEIGHTS[bandId]||PJ47_WEIGHTS.noon;
  const pool={};
  Object.keys(w).forEach(k=>{
    if(!PJ47_POSES[k])return;
    if(broken&&broken[k])return;
    if(k===last)return;
    if(lightOnly&&PJ47_TIER_OF[k]!=='light')return;
    let v=w[k];
    if(exercisedToday&&PJ47_EX_BOOST[k])v*=PJ47_EX_BOOST[k];
    pool[k]=v;
  });
  return pj47WeightedPick(pool)||'sit';
}
/* 行動が終わったあとに戻る待機ポーズ(直前と同じにはしない) */
function pj47NextIdle(prev){
  const pool={};
  PJ47_IDLE.forEach(k=>{ if(k!==prev)pool[k]=PJ47_IDLE_W[k]||1; });
  return pj47WeightedPick(pool)||'normal';
}
/* 入室直後のポーズ。運動記録の直後に入ってきたときだけ cheer で迎える */
function pj47PickEntry(bandId,justRecorded){
  if(justRecorded)return 'cheer';
  return pj47WeightedPick({...PJ47_ENTRY_W})||'normal';
}
/* 「運動記録の直後に部屋へ来たか」を既存データ(state.reports)を読むだけで判定する。
   データ構造は一切変更しない。10分以内に記録があれば直後とみなす。 */
function pj47RecordedRecently(state){
  try{
    const rs=(state&&state.reports)||[]; let latest=0;
    for(let i=0;i<rs.length;i++){
      const t=new Date(rs[i]&&rs[i].ts).getTime();
      if(!isNaN(t)&&t>latest)latest=t;
    }
    return latest>0&&(Date.now()-latest)<10*60*1000;
  }catch(e){return false;}
}
/* 開発用: ?pose=goron のように付けると、そのポーズだけを固定表示できる(本番UIには何も出ない) */
function pj47PoseOverride(){
  try{
    const q=new URLSearchParams(location.search).get('pose');
    return (q&&PJ47_POSES[q])?q:null;
  }catch(e){return null;}
}

/* 生活タイマー本体。
   ・setInterval は使わない。setTimeout の連鎖のみ
   ・タイマーIDは常に1つ(timerRef)。張り替える前に必ず clearTimeout
   ・enabled=false / アンマウント / タブ非表示 では1本も走らせない
   ・再入室を繰り返しても二重に走らない(useEffectのcleanupで必ず止める) */
function usePanjiro47Life({bandId,enabled,exercisedToday,justRecorded,forcePose}){
  const [pose,setPose]=useState(()=>forcePose||pj47PickEntry(bandId,justRecorded));
  const timerRef=useRef(null);
  /* 入室時のポーズを「直前の行動」として覚えておく。
     これをしないと1回目に同じポーズを引いてしまい、最初の変化が遅れて見える。 */
  const lastRef=useRef(null);
  if(lastRef.current===null)lastRef.current=pose;
  const brokenRef=useRef({});
  const cfgRef=useRef({bandId,exercisedToday});
  const stepRef=useRef(null);
  const firstRef=useRef(true);
  cfgRef.current={bandId,exercisedToday};

  useEffect(()=>{
    const stop=()=>{ if(timerRef.current){clearTimeout(timerRef.current);timerRef.current=null;} };
    stop();
    if(!enabled||forcePose){ stepRef.current=null; return stop; }
    let alive=true;
    const step=()=>{
      if(!alive)return;
      const c=cfgRef.current;
      const isFirst=firstRef.current;
      const act=pj47PickAction({
        bandId:c.bandId, exercisedToday:c.exercisedToday,
        last:lastRef.current, broken:brokenRef.current, lightOnly:isFirst
      });
      firstRef.current=false;
      const tier=PJ47_TIERS[PJ47_TIER_OF[act]]||PJ47_TIERS.light;
      pj47Preload(act);                                  // 表示の数秒前に読み込んでおく
      timerRef.current=setTimeout(()=>{
        if(!alive)return;
        lastRef.current=act;
        setPose(act);
        const hold=pj47Rnd(PJ47_HOLD[act]||tier.hold);
        timerRef.current=setTimeout(()=>{
          if(!alive)return;
          setPose(pj47NextIdle(act));                    // 自然な待機状態へ戻す
          step();
        },hold);
      },pj47Rnd(isFirst?PJ47_FIRST_GAP:tier.gap));   // 1回目だけ6〜12秒、以降は通常ペース
    };
    stepRef.current=step;
    step();
    // タブが裏に回ったら行動更新を止める。戻ったら再開する
    const onVis=()=>{ if(document.hidden){stop();} else if(alive&&!timerRef.current){step();} };
    document.addEventListener('visibilitychange',onVis);
    return ()=>{ alive=false; stepRef.current=null; stop(); document.removeEventListener('visibilitychange',onVis); };
  },[bandId,enabled,exercisedToday,forcePose]);

  return {
    pose,
    /* タップなどで一時的に別ポーズを出す。連鎖は止めて、終わったら再開する */
    showPose(id,ms){
      if(!PJ47_POSES[id]||brokenRef.current[id]||forcePose)return;
      if(timerRef.current){clearTimeout(timerRef.current);timerRef.current=null;}
      lastRef.current=id;
      setPose(id);
      timerRef.current=setTimeout(()=>{
        setPose(pj47NextIdle(id));
        if(stepRef.current)stepRef.current();
      },ms);
    },
    /* 画像の読み込みに失敗したら、そのポーズを候補から外して normal へ戻す
       (旧パンジローへは戻さない。混在させない) */
    markBroken(id){
      brokenRef.current={...brokenRef.current,[id]:1};
      if(id!=='normal')setPose('normal');
    }
  };
}

/* 今日の小物変化(1か所だけ)。通日シードは「今日どの家具が動くか」だけを選ぶ。
   動きの種類は家具ごとにCSS側で固定(rug=呼吸 / zabuton=沈む / table=明るさ)。 */
const ROOM_TODAY_ACCENT_TARGETS=['rug','zabuton','table'];
function roomTodayAccentTarget(){return ROOM_TODAY_ACCENT_TARGETS[roomTodaySeed()%ROOM_TODAY_ACCENT_TARGETS.length];}
function roomTodayAccentClass(id){return 'accent-'+id;} // 家具idから固定クラス
/* 【v51.4.5】会話ログをユーザー別キーに分離: yurutore_room_talklog_v1_{userId|guest}
   旧共通キー(ROOM_TALKLOG_KEY そのもの)は誰のログか判別できないため、読み込まず・移行もしない。 */
function roomTalkLogKey(uid){return ROOM_TALKLOG_KEY+'_'+(uid||'guest');}
function loadRoomTalkLog(uid){try{const a=JSON.parse(localStorage.getItem(roomTalkLogKey(uid))||'[]');return Array.isArray(a)?a:[];}catch(e){return[];}}
function pushRoomTalkLog(text,uid){try{const a=loadRoomTalkLog(uid);a.unshift({text:String(text||''),ts:Date.now()});localStorage.setItem(roomTalkLogKey(uid),JSON.stringify(a.slice(0,30)));}catch(e){}}
function loadRoomSettings(){try{const s=JSON.parse(localStorage.getItem(ROOM_SETTINGS_KEY)||'{}');return{...ROOM_SETTINGS_DEFAULT,...(s&&typeof s==='object'?s:{})};}catch(e){return{...ROOM_SETTINGS_DEFAULT};}}
function saveRoomSettings(s){try{localStorage.setItem(ROOM_SETTINGS_KEY,JSON.stringify(s));}catch(e){}}
function isRoomNightNow(){const h=new Date().getHours();return h>=18||h<6;}
// 小さな「ポン」という効果音（音声ファイル不使用・WebAudioで生成。失敗しても無視）
function playRoomPop(){
  try{
    const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;
    if(!playRoomPop._ctx)playRoomPop._ctx=new AC();
    const ctx=playRoomPop._ctx;if(ctx.state==='suspended')ctx.resume();
    const o=ctx.createOscillator(),g=ctx.createGain();
    o.type='sine';o.frequency.setValueAtTime(660,ctx.currentTime);
    o.frequency.exponentialRampToValueAtTime(330,ctx.currentTime+0.12);
    g.gain.setValueAtTime(0.05,ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001,ctx.currentTime+0.15);
    o.connect(g);g.connect(ctx.destination);o.start();o.stop(ctx.currentTime+0.16);
  }catch(e){}
}
/* 画像(panda_room_v3_world.png 1536x1024)内に描かれたボタンの位置。
   画像に対する%指定なので、表示サイズや横スワイプに関係なく画像と一緒に動く。 */
const ROOM_HOTSPOTS=[
  {id:'talklog', label:'会話ログ',       label_en:'Chat log', left:59.0, top:1.5,  width:8.6,  height:12.5},
  {id:'gift',    label:'プレゼント',     label_en:'Gifts',    left:67.6, top:1.5,  width:7.7,  height:12.5},
  {id:'album',   label:'思い出アルバム', label_en:'Album',    left:75.3, top:1.5,  width:8.0,  height:12.5},
  {id:'settings',label:'設定',           label_en:'Settings', left:83.3, top:1.5,  width:6.7,  height:12.5},
  {id:'shop',    label:'ショップ',       label_en:'Shop',     left:91.5, top:16.0, width:8.5,  height:12.0},
  {id:'mission', label:'ミッション',     label_en:'Mission',  left:90.0, top:32.0, width:10.0, height:26.0},
  {id:'gohome',  label:'ホームへ',       label_en:'Home',     left:88.0, top:86.0, width:12.0, height:12.0}
];
const ROOM_PANDA_SPOT={left:47,top:53,width:14,height:31};

/* 【v27新規追加】全画面ビュー/モーダルの描画先。
   ホーム画面のカードは .fade-up(アニメのtransform)の中にあり、
   その中で position:absolute/fixed を使うと基準がずれてしまう。
   そこでReactのポータルで「デバイス枠(.frame-ios/.frame-android)」直下へ描画する。
   （既存の記録シート .overlay と同じ基準に揃える） */
function roomLayerTarget(fromEl){
  try{
    const t=fromEl&&fromEl.closest&&fromEl.closest('.frame-ios,.frame-android');
    if(t)return t;
  }catch(e){}
  return document.body;
}

/* エラー時に画面全体が白くならないための保険（やさしいパンダのエラー表示） */
class RoomErrorBoundary extends React.Component{
  constructor(props){super(props);this.state={err:false};}
  static getDerivedStateFromError(){return{err:true};}
  componentDidCatch(e){try{console.error('PandaRoom error:',e);}catch(_){}}
  render(){
    if(this.state.err){
      return(
        <div className="card" style={{textAlign:'center',padding:'24px 16px'}}>
          <div style={{fontSize:36,marginBottom:8}}>🐼</div>
          <div style={{fontSize:14,fontWeight:800,color:'#1a5044',marginBottom:6}}>{t('room.errTitle')}</div>
          <div style={{fontSize:12,color:'#7aada0',marginBottom:14}}>{t('room.errSub')}</div>
          {this.props.onExit&&<button type="button" className="room-modal-btn" onClick={this.props.onExit}>{t('room.errHome')}</button>}
        </div>
      );
    }
    return this.props.children;
  }
}

/* 共通モーダル（パンダルーム内メニュー用）。targetが渡されたらそこへポータル描画する */
function RoomModal({title,onClose,children,target}){
  const body=(
    <div className="room-modal-backdrop" onClick={onClose}>
      <div className="room-modal" role="dialog" aria-label={title} onClick={e=>e.stopPropagation()}>
        <div className="room-modal-head">
          <div className="room-modal-title">{title}</div>
          <button type="button" className="room-modal-close" aria-label={t('ui.close')} onClick={onClose}>×</button>
        </div>
        <div className="room-modal-body">{children}</div>
      </div>
    </div>
  );
  if(target&&ReactDOM.createPortal)return ReactDOM.createPortal(body,target);
  return body;
}

function PandaRoom({allowEveningPair=false,state,setState,streak,hero,fullView,onExitRoom,entryTalk,paused}){
  const [selected,setSelected]=useState(null);
  // 【v28変更】初期セリフも状況(同日再入室=P4/テーマ/時間帯)に応じて選ぶ
  const [pandaTalk,setPandaTalk]=useState(()=>{
    try{
      const name=(state&&state.user&&state.user.name)||t('misc.you');
      if(Math.random()<0.5)return roomFillName(roomPick(roomTalkDB().greet.revisit),name);
      return pickRoomTalk({userId:state&&state.auth,name,todayDone:(state.reports||[]).some(r=>dk(r.ts)===tk())});
    }catch(e){return 'おなかすいた〜！ラーメン最高だよ〜！💕';}
  });
  const [talkKey,setTalkKey]=useState(0);        // 吹き出しのscaleアニメ再生用
  const [fxKey,setFxKey]=useState(0);            // パンダタップ演出の再生用
  const [modal,setModal]=useState(null);         // 開いているモーダル
  const [talkLog,setTalkLog]=useState([]);       // 会話ログ(モーダル表示用)
  const [rs,setRs]=useState(loadRoomSettings);   // ルーム設定
  const greetedRef=useRef(false);                // 入室あいさつは1回だけ
  const fxTimerRef=useRef(null);
  const cardRef=useRef(null);                    // モーダルのポータル先を探すための起点
  const [layerT,setLayerT]=useState(null);       // モーダルの描画先(デバイス枠)
  useEffect(()=>{setLayerT(roomLayerTarget(cardRef.current));},[]);
  // 【v29新規追加】現在時刻(表示チップとライティング用)。60秒ごとに更新
  const [nowT,setNowT]=useState(()=>new Date());
  useEffect(()=>{
    let t;const refresh=()=>{clearTimeout(t);const d=new Date();setNowT(d);t=setTimeout(refresh,60000-d.getSeconds()*1000-d.getMilliseconds())};refresh();window.addEventListener("pageshow",refresh);document.addEventListener("visibilitychange",refresh);
    return()=>{clearTimeout(t);window.removeEventListener("pageshow",refresh);document.removeEventListener("visibilitychange",refresh)};
  },[]);
  // 【v29新規追加】家具解放の演出キューと開封ハイライト
  const [unlockQueue,setUnlockQueue]=useState([]);
  const [revealId,setRevealId]=useState(null);
  // 【v41】新しく入った家具のスロットを一瞬だけ光らせる
  const [revealKey,setRevealKey]=useState(null);
  const revealTimerRef=useRef(null);
  useEffect(()=>()=>{if(revealTimerRef.current)clearTimeout(revealTimerRef.current);},[]);
  // 【v25新規追加】スマホ実機では部屋を大きく表示し、横スワイプで見わたせる（案A）。
  // 初期表示は部屋の中央（パンダのいる位置）にスクロールしておく。
  const worldRef=useRef(null);
  useEffect(()=>{
    const el=worldRef.current;
    if(!el)return;
    const center=()=>{
      const dx=(el.scrollWidth-el.clientWidth)/2;
      if(dx>0)el.scrollLeft=dx;
    };
    center();
    // 画像読み込み完了後にも中央合わせ（読み込み前はscrollWidthが確定しないため）
    const img=el.querySelector('img');
    if(img&&!img.complete){img.addEventListener('load',center,{once:true});}
  },[]);
  // 【v27新規追加】パンダの発言はここを必ず通す（吹き出しアニメ＋会話ログ保存）
  // 【v28変更】同一入室中に同じ文言を何度もログへ保存しない(表示はする)
  const spokenRef=useRef(null);
  if(!spokenRef.current)spokenRef.current=new Set();
  const speak=(text)=>{
    setPandaTalk(text);
    setTalkKey(k=>k+1);
    setSpeechOpen(true); // 【v30】発言時のみ会話ボックスを表示
    if(!spokenRef.current.has(text)){
      spokenRef.current.add(text);
      pushRoomTalkLog(text,state&&state.auth); // 【v51.4.5】ユーザー別キーへ保存
      recordTalkStat(state&&state.auth); // 【v30】talkTotal+1 / talkDaysは同日1回
    }
  };
  // 【v28新規追加】会話抽選に使う状況コンテキスト
  const talkCtx=()=>({
    userId:state&&state.auth,
    name:(state&&state.user&&state.user.name)||t('misc.you'),
    todayDone:(state.reports||[]).some(r=>dk(r.ts)===tk())
  });
  // 【v28新規追加】入室あいさつ(P1〜P3)＋木の実のおすそわけを順番に話す。
  // entryTalkはHomeScreenが1日1回だけ組み立てて渡す(ルーム開閉では再発火しない)。
  // propの到着が非同期のため、到着を監視しつつrefで「1マウント1回だけ」再生する。
  const entryTimersRef=useRef([]);
  const entryDoneRef=useRef(false);
  useEffect(()=>{
    if(entryDoneRef.current)return;
    if(!entryTalk||!entryTalk.lines||!entryTalk.lines.length)return;
    entryDoneRef.current=true;
    speak(entryTalk.lines[0]);
    if(entryTalk.joy>0&&rs.motion){ // おかえりのよろこび(ハート演出を流用)
      setFxKey(Date.now());
      entryTimersRef.current.push(setTimeout(()=>setFxKey(0),950));
    }
    entryTalk.lines.slice(1).forEach((line,i)=>{
      entryTimersRef.current.push(setTimeout(()=>speak(line),2400*(i+1)));
    });
  },[entryTalk]);
  useEffect(()=>()=>{entryTimersRef.current.forEach(clearTimeout);entryTimersRef.current=[];},[]);
  // 【v27新規追加/v28変更】全画面を開いて3秒後に1回だけ、軽いあいさつ(P4)や近況を表示
  useEffect(()=>{
    if(!fullView)return;
    const t=setTimeout(()=>{
      if(greetedRef.current)return;
      greetedRef.current=true;
      if(entryTalk&&entryTalk.lines&&entryTalk.lines.length)return; // 入室あいさつ済みなら重ねない
      const c=talkCtx();
      const line=Math.random()<0.5
        ?roomFillName(roomPick(roomTalkDB().greet.revisit),c.name)
        :pickRoomTalk(c);
      speak(line);
    },3000);
    return()=>clearTimeout(t);
  },[fullView]);
  useEffect(()=>()=>{if(fxTimerRef.current)clearTimeout(fxTimerRef.current);},[]);
  // 【v30変更】家具レジストリ(room30Items)が表示条件の唯一の判定元
  const items=room30Items(state,streak);
  const memoryItems=room30Memories(state,streak); // 思い出コレクション(一覧のみ)
  const unlocked=items.filter(i=>i.ok);
  const next=items.find(i=>!i.ok&&!i.future);
  const level=roomLevelOf(unlocked.length);
  const okIds=unlocked.map(i=>i.id);
  // 【v41】スロット判定用の集合（解放済みidを { id:true } にしただけ）
  const okSet={};okIds.forEach(id=>{okSet[id]=true;});
  // 【v30新規追加】旧ID(mat/lamp/photo/ramen/pointStar/plant)の解放記録を新IDへ移行
  useEffect(()=>{migrateUnlockIds(state&&state.auth);},[]);
  // 【v30新規追加】全画面入室でroomVisits+1(1マウント1回)
  const visitBumpedRef=useRef(false);
  useEffect(()=>{
    if(fullView&&!visitBumpedRef.current){
      visitBumpedRef.current=true;
      bumpPandaStats(state&&state.auth,s=>{s.roomVisits=(s.roomVisits||0)+1;return s;});
    }
  },[fullView]);
  // 【v30新規追加】パンダの一時状態(happy/ramen)。終了後は時刻に適した状態へ自動復帰
  const [pandaTemp,setPandaTemp]=useState(null);
  const pandaTempTimerRef=useRef(null);
  const setTempState=(st,ms)=>{
    if(!rs.motion&&st==='happy'){/* 動きを減らす設定でも表情変化自体は許可 */}
    setPandaTemp(st);
    if(pandaTempTimerRef.current)clearTimeout(pandaTempTimerRef.current);
    if(ms)pandaTempTimerRef.current=setTimeout(()=>setPandaTemp(null),ms);
  };
  useEffect(()=>()=>{if(pandaTempTimerRef.current)clearTimeout(pandaTempTimerRef.current);},[]);
  /* 【v42変更】昼の一時イベント(ramenEventRef)は、生活行動 'eat' に統合した。
     ラーメン棚を解放していると eat の出現率が少し上がる(panda42PickAction の ramenOk)。 */
  const ramenOk=okIds.indexOf('ramen_shelf')>=0;
  // 【v30新規追加】レイヤー読み込み失敗の管理(その家具だけ非表示)
  const [hiddenLayers,setHiddenLayers]=useState([]);
  const hideLayer=(id)=>setHiddenLayers(h=>h.indexOf(id)<0?h.concat(id):h);
  const [baseFallback,setBaseFallback]=useState(false);
  // 【v42新規追加/v42.1変更】v42の生活立ち絵が読み込めなかったときだけ、v30立ち絵へ戻す保険。
  // READY方式で通常は404自体が出ないが、配信ミスなどでも部屋が壊れないようにする。
  // 失敗は「ファイル単位」で覚える。1枚だけ配信に失敗しても、他のポーズまでv30に落ちない。
  const [panda42Failed,setPanda42Failed]=useState({});
  // 【v42.2】端末のモーション低減設定。マウント時に1度だけ判定する(途中で変わらない前提)
  const reduceMotionRef=useRef(null);
  if(reduceMotionRef.current===null)reduceMotionRef.current=prefersReducedMotion();
  const markPanda42Failed=(src)=>setPanda42Failed(m=>m[src]?m:{...m,[src]:1});
  // 窓夜景の公式素材が読み込めたか(失敗したらCSS窓マスクへフォールバック)。
  const [windowImgOk,setWindowImgOk]=useState(true);
  // 【v41.2fix】一度読み込みに失敗すると windowImgOk が false のまま固定され、
  // 時間帯が変わっても夜景が出なくなるため、srcが変わったら必ず true へ戻す。
  const winSrcKey=windowNightSrcFor(roomDisplayBand(roomHourOverride()).id)||'';
  useEffect(()=>{setWindowImgOk(true);},[winSrcKey]);

  // 【v30新規追加】会話ボックスの開閉(発言時のみ表示)
  const [speechOpen,setSpeechOpen]=useState(false);
  // 【v30-polish/B1】初回入室のみ、パンダに一度だけ控えめなハイライト(視線誘導)
  const [pandaIntro,setPandaIntro]=useState(false);
  useEffect(()=>{
    const t=setTimeout(()=>setPandaIntro(true),400);
    const t2=setTimeout(()=>setPandaIntro(false),2400); // 約2秒で自然に終了(1回のみ)
    return()=>{clearTimeout(t);clearTimeout(t2);};
  },[]);
  // 【今日のひとり言】入室後だけ静かに表示→フェードアウト。常時表示にはしない。
  //   保存キーは増やさない(開くたびに出てよい)。会話ボックスが開いたら即座に隠す。
  // 【今日の独り言の表示範囲】
  //  ・ホーム内のパンダルーム(hero)…今日の独り言を約4秒表示。
  //  ・全画面パンダルーム(fullView)…既存の入室あいさつ(speak)を優先し、独り言は出さない。
  //    (fullViewでは entryTalk による自動あいさつが動くため、重複・早期消失を避ける)
  const [monologueOn,setMonologueOn]=useState(false);
  useEffect(()=>{
    if(fullView)return; // 全画面では独り言を起動しない(入室あいさつ優先)
    const tin=setTimeout(()=>setMonologueOn(true),700);   // 入室して少し落ち着いてから
    const tout=setTimeout(()=>setMonologueOn(false),4700); // 約4秒表示してフェードアウト
    return()=>{clearTimeout(tin);clearTimeout(tout);};
  },[fullView]);
  // 次の解放候補1〜2点をアイドル時にプリロード(バイブル§9.6)
  useEffect(()=>{
    const t=setTimeout(()=>{
      try{
        /* 【v42修正】v30フォルダに実体がある素材だけを先読みする。
           以前は素材の無い家具(room30_croc_plush.webp 等・実体はv41側のr41_*.webp)まで
           先読みしていたため、部屋を開くたびに404が2件出ていた。表示には影響しないが、
           「404を出さない」方針にそろえるためガードを1つ足す(挙動は変えていない)。 */
        items.filter(i=>!i.ok&&!i.future&&roomFurnVisible(i.id)&&room30HasAsset(i.id)).slice(0,2).forEach(i=>{
          const im=new Image(); im.src=ROOM30_DIR+i.src;
        });
      }catch(e){}
    },3000);
    return()=>clearTimeout(t);
  },[okIds.join(',')]);
  // 【v29新規追加】解放の記録。
  // ・初回(キー未作成)は現時点の解放分をまとめて記録し、演出は出さない(連発防止)
  // ・以降は「新しくokになった家具」だけをeverOkへ追記し、未演出なら演出キューへ
  useEffect(()=>{
    try{
      const uid=state&&state.auth;
      room30Furniture(state,streak,true);
      let memo=loadRoomUnlockMemo(uid);
      if(!memo){
        saveRoomUnlockMemo(uid,{seen:okIds.slice(),everOk:okIds.slice()});
        return;
      }
      let changed=false;
      for(const id of okIds){
        if(memo.everOk.indexOf(id)<0){memo.everOk.push(id);changed=true;}
      }
      // 【v39修正】実際に部屋へ描画できる家具だけ通知する（通知だけ出て部屋が変わらない状態を防ぐ）
      const newly=okIds.filter(id=>memo.seen.indexOf(id)<0&&roomFurnVisible(id));
      if(changed)saveRoomUnlockMemo(uid,memo);
      if(newly.length){
        setUnlockQueue(q=>{
          const add=newly.filter(id=>q.indexOf(id)<0);
          return add.length?q.concat(add):q;
        });
      }
    }catch(e){}
  },[okIds.join(',')]);
  // 演出モーダルを閉じたとき: seenに記録し、包みが開くハイライトを表示
  const closeUnlockModal=()=>{
    const id=unlockQueue[0];
    try{
      const uid=state&&state.auth;
      const memo=loadRoomUnlockMemo(uid)||{seen:[],everOk:okIds.slice()};
      if(memo.seen.indexOf(id)<0){memo.seen.push(id);saveRoomUnlockMemo(uid,memo);}
    }catch(e){}
    setUnlockQueue(q=>q.slice(1));
    setTempState('happy',1600); // 【v30】家具解放の喜ぶは1.6秒(バイブル§7.3-1)
    if(rs.motion){
      setRevealId(id);
      // 【v41】その家具が入るスロットを1秒だけ光らせる（交換で姿が変わる家具にも対応）
      const sl=ROOM41_SLOTS.find(s=>s.pick.some(p=>p.need.indexOf(id)>=0));
      setRevealKey(sl?sl.slot:null);
      if(revealTimerRef.current)clearTimeout(revealTimerRef.current);
      revealTimerRef.current=setTimeout(()=>{setRevealId(null);setRevealKey(null);},1000);
    }
  };
  // 【v29新規追加】表示用の時間帯・季節・ライティング
  // 【v30-polish/A3】開発時の時刻上書き: URLに ?hour=0〜23 があればその時刻で
  //   時間帯ライティングを確認できる(本番UIには何も表示しない・会話等の実ロジックは実時刻のまま)。
  const hourOverride=roomHourOverride();
  /* 【v42修正】roomHourOverride() は ?hour= が無いとき undefined を返すが、
     以前の判定が (!==null) だったため、通常時に effHour が undefined になり
     時刻チップが「undefined:00」と表示されていた。判定を hasHour に統一して直す。 */
  const hasHour=(hourOverride!==null&&hourOverride!==undefined);
  const effHour=hasHour?hourOverride:nowT.getHours();
  const band=roomDisplayBand(effHour);
  const season=roomSeasonInfo(nowT);
  const lightBg=roomLightStyle(band.id,rs);
  /* ═══ 【v42新規追加】パンジローの生活状態 ═══
     ・時間帯(band.id)＋家具の解放状態＋当日の運動記録から決定的に選ぶ
     ・同じ時間ブロック(既定60分)の間は、開き直しても同じ行動のまま
     ・?action=... があれば開発用に強制表示(本番UIには何も出さない) */
  const exercisedToday=(state.reports||[]).some(r=>dk(r.ts)===tk());
  const actionOverride=roomActionOverride();
  const livingAction=actionOverride||panda42PickAction({
    bandId:band.id, okSet, userId:state&&state.auth,
    now:hasHour?new Date(nowT.getFullYear(),nowT.getMonth(),nowT.getDate(),effHour,nowT.getMinutes()):nowT,
    exercisedToday, ramenOk
  });
  /* 【v42.1】生活状態(6つ)から、実際に表示するポーズ(8つ)を決める。
     eat → ラーメン / ピザ、夜の sofa・eat → まれにビール。
     ?variant=ramen|pizza|beer があれば開発用にそれを強制表示する。 */
  const variantOverride=roomVariantOverride();
  const livingPose=variantOverride||panda42PickPose({
    action:livingAction, bandId:band.id, userId:state&&state.auth,
    now:hasHour?new Date(nowT.getFullYear(),nowT.getMonth(),nowT.getDate(),effHour,nowT.getMinutes()):nowT
  });
  /* ═══ 【v47】パンジロー生活エンジン ═══
     PJ47_ENABLED のときは、表示ポーズ・位置・タップ領域・隠す家具を v47 のテーブルへ
     差し替える。差し替えるのは actionDef だけなので、下流のコード(家具の非表示・
     タップ領域・会話)は v46.3 のまま一切変更していない。
     PJ47_ENABLED=false にすれば、v42 の挙動(60分ブロック)へそのまま戻る。 */
  function guests(d){
 const h=d.getHours();
 if(h<8||h>=18)return "";
 const day=Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())/86400000;
 const mix=n=>{n=Math.imul(n^(n>>>16),0x45d9f3b);return (n^(n>>>16))>>>0};
 if(mix(day+197)%3!==0||mix(day*24+h)%4!==Math.floor(d.getMinutes()/15))return "";
 return h>=12&&h<16?"rest":"reading";
}
function visit(d){
 const h=d.getHours();
 if(h<18||h>=22)return false;
 const day=Math.floor(Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())/86400000);
 // Two evenings per month
 return [7,22].includes(d.getDate()) && (h-18)*4+Math.floor(d.getMinutes()/15)===Math.imul(day>>>0,2654435761)>>>28;
}
const meals=["pizza","sushi","noodles"],isJP=/[ぁ-ヿ]/.test(t("room.title")),mealLabels=isJP?["ピザ","寿司","ラーメン"]:["Pizza","Sushi","Ramen"];
const [selectedMeal,setMeal]=useState("");
const meal=meals.includes(selectedMeal)?selectedMeal:"";
const [failedSlot,markFailed]=useState(null),visitSlot=Math.floor(nowT.getTime()/900000);
const noVisit=failedSlot===visitSlot,hideVisit=()=>markFailed(visitSlot);
const groupNames=["slice","bowl","roll","lift"];
const [toastSlot,showToast]=useState(null);
const eligible=allowEveningPair&&!noVisit&&!meal&&visit(nowT);
React.useLayoutEffect(()=>{
 const room=worldRef.current;
 if(!eligible||paused||!room||!navigator.locks||typeof IntersectionObserver!=="function"){showToast(null);return}
 const key="room.qa.lastToast";
 let live=true,seen=false,busy=false,claimed=false,timer,ready=false;
 const image=new Image();
 const visible=()=>{
   const r=room.getBoundingClientRect();
   if(!live||!seen||document.hidden||!room.isConnected||!r.width||!r.height)return false;
   const x=r.left+r.width/2,y=r.top+r.height*.65;
   return room.contains(document.elementFromPoint(x,y));
 };
 const stop=()=>{clearTimeout(timer);showToast(null)};
 const check=()=>{
   if(!visible()){if(claimed)stop();return}
   if(claimed||busy||!ready)return;
   busy=true;
   navigator.locks.request(key,()=>{
     const now=Date.now();
     if(!visible()||Math.floor(now/900000)!==visitSlot||!visit(new Date(now)))return;
     if(!(Number(localStorage.getItem(key))<visitSlot))return;
     localStorage.setItem(key,String(visitSlot));
     if(localStorage.getItem(key)!==String(visitSlot))return;
     claimed=true;showToast(visitSlot);
     timer=setTimeout(stop,Math.min(9000,900000-now%900000));
   }).catch(()=>{if(live)stop()}).finally(()=>{busy=false});
 };
 const observer=new IntersectionObserver(([e])=>{seen=e.isIntersecting;check()},{threshold:[0,.25,.5,.75,1]});
 observer.observe(room);
 const hide=()=>{seen=false;stop()};
 const resume=()=>{observer.unobserve(room);observer.observe(room)};
 window.addEventListener("pagehide",hide);window.addEventListener("pageshow",resume);
 document.addEventListener("visibilitychange",check);
 loadRoomImage(image,"images/toast.png").then(()=>{if(live){ready=true;check()}}).catch(()=>{if(live)stop()});
 return ()=>{live=false;clearTimeout(timer);observer.disconnect();window.removeEventListener("pagehide",hide);window.removeEventListener("pageshow",resume);document.removeEventListener("visibilitychange",check);showToast(null)};
},[eligible,visitSlot,paused]);
const visitor=!noVisit&&!meal?fourTime(nowT)||(eligible&&toastSlot===visitSlot?"duo":guests(nowT)):"";

const groupRow=groupNames.indexOf(visitor),group=groupRow>=0;const together=!!visitor;const pj47Force=pj47PoseOverride();
  const pj47=usePanjiro47Life({
    bandId:band.id,
    enabled:!!(PJ47_ENABLED&&!paused&&rs.motion&&!reduceMotionRef.current),
    exercisedToday,
    justRecorded:pj47RecordedRecently(state),
    forcePose:pj47Force
  });
  const useV47=!!PJ47_ENABLED;
  const v42Def=PANDA42_ACTIONS[livingPose]||PANDA42_ACTIONS.normal;
  const daytime=visitor==="reading"||visitor==="rest";const actionDef=group?{...PJ47_POSES.sit,left:14,top:49,width:72,height:36,tapLeft:15,tapTop:57,tapWidth:70,tapHeight:28}:daytime?{...PJ47_POSES.sit,src:visitor+".png",left:45,top:54,width:35,height:32,tapLeft:26,tapTop:47,tapWidth:54,tapHeight:39}:together?{...PJ47_POSES.ramen,src:visitor+".png",left:32,top:47,width:41,height:39,tapLeft:32,tapTop:47,tapWidth:41,tapHeight:39}:meal?{...PJ47_POSES.ramen,src:meal+".svg"}:useV47?(PJ47_POSES[pj47.pose]||PJ47_POSES.normal):v42Def;
    React.useLayoutEffect(()=>{
    const w=worldRef.current,s=w?.querySelector('.room-v3-stage');
    if(!s)return;
    const fit=()=>{
      const a=s.clientWidth,b=Math.min(w.clientWidth,a);
      if(!a||b<=32)return;
      const x=Math.max(0,Math.min(a-b,w.scrollLeft)),edge=16;
      const span=Math.min(b-2*edge,a*(group?.86:daytime?.59:.43),s.clientHeight*(group?2.05:daytime?.94:.60));
      const left=Math.min(x+b-edge-span,Math.max(x+edge,(a-span)/2+(visitor==='duo'?10:0)));
      s.style.setProperty('--cast-left',left+'px');
      s.style.setProperty('--cast-width',span+'px');
    };
    fit();const observer=typeof ResizeObserver==="function"?new ResizeObserver(fit):null;observer?.observe(w);observer?.observe(s);window.addEventListener("resize",fit);
    w.addEventListener('scroll',fit,{passive:true});
    return ()=>{observer?.disconnect();window.removeEventListener("resize",fit);w.removeEventListener("scroll",fit)};
  },[visitor,group,daytime]);
const actionAssetOk=useV47?true:panda42AssetReady(livingPose);
  /* このポーズのあいだ描かない家具(素材の中に同じ家具が描かれている場合の二重表示対策)。
     素材へフォールバックしているとき(v30立ち絵)は家具を隠す理由がないので何も隠さない。
     v47の15枚は家具を描き込んでいないので hide は全ポーズ空(=家具の描画は無変更)。 */
  const poseImgOk=useV47?true:(actionAssetOk&&!panda42Failed[actionDef.src]);
  const actionHide=poseImgOk?(actionDef.hide||[]):[];
  const isHiddenByAction=(key)=>actionHide.indexOf(key)>=0;
  /* ═══ 【v42.2】ミニアクション ═══
     基本は静止。8〜30秒に1回だけ短い仕草をして、また静止へ戻る。
     タイマーを動かすのは、次のすべてを満たすときだけ:
       ・部屋の絵が v42素材で出ている(poseImgOk)
       ・アプリの「動きを減らす」設定がオフ(rs.motion)
       ・端末の prefers-reduced-motion が reduce でない
       ・パンダルームが実際に画面に出ている(タブ表示中・画面内・全画面に隠れていない) */
  const roomOnScreen=useRoomOnScreen(cardRef,!!paused);
  const miniFast=roomMiniFast();                       // ?mini=1（開発用）
  /* 【v47】生活エンジンがポーズそのものを切り替えるので、v42のミニアクションは走らせない
     (タイマーを二重に持たないため。PJ47_ENABLED=false のときは従来どおり動く) */
  const miniEnabled=!!(!useV47&&poseImgOk&&rs.motion&&!reduceMotionRef.current&&roomOnScreen);
  const {mini:miniAct,interrupt:interruptMini}=usePanjiroMiniAction({
    pose:livingPose, enabled:miniEnabled, fast:miniFast
  });
  const lampOk=okIds.indexOf('lamp')>=0;
  const clockText=hasHour
    ? `${effHour}:00`
    : `${nowT.getHours()}:${String(nowT.getMinutes()).padStart(2,'0')}`;
  // 【v28変更】固定プールをやめ、テーマ/時間帯/状態/汎用の重み抽選に。
  // (旧talkPoolの文言はROOM_TALK_DB.genericへ移動し、名前も{name}で置換されるよう修正)
  // 【v29新規追加】深夜(23時〜4時)は眠そうな会話を優先する
  const pickTalkForNow=(c)=>{
    const b=roomDisplayBand(new Date().getHours());
    if(b.id==='deepnight'&&Math.random()<0.5){
      return roomFillName(roomPick(roomTalkDB().time.night),c.name);
    }
    return pickRoomTalk(c);
  };
  const chooseTalk=()=>{
    const c=talkCtx();
    let line=pickTalkForNow(c);
    if(line===pandaTalk)line=pickTalkForNow(c); // 直前と同じなら1回だけ引き直す
    speak(line);
  };
  // 【v27新規追加】パンダ本体をタップした時の演出＋会話
  const onPandaTap=(e)=>{if(together){e.stopPropagation();speak(group?(isJP?["チーズ、のびるね！","ふうふう、熱いよ！","次は何にする？","せーの、いち！　ひと休み。"]:["Look at that cheese!","Careful, it’s hot!","What’s next?","One together! Now rest."])[groupRow]:visitor==="reading"?(isJP?"次のページ、いっしょにめくろう。":"Let’s turn the page together."):visitor==="rest"?(isJP?"すやすや……そっとしておこう。":"Shh… let them rest."):(isJP?"あの頃の話、まだ覚えてる？":"Remember our school days?"));return;}
    e.stopPropagation(); // 背景の会話変更と二重発火しないように
    trackEvent('panda_tap');
    /* 【v42.2】自動ミニアクションとタップリアクションが重なったら、タップを優先する。
       進行中の仕草をその場で止め、次の間隔から仕切り直す(タイマーは増やさない)。 */
    interruptMini();
    /* 【v47】タップされたら「ん？」とこちらを見る(1.5〜3秒)。
       連打されても画像は点滅しない(showPose がタイマーを張り替えるだけ)。
       既存の演出・セリフ・タップ回数の記録(bumpPandaStats)は従来どおり残している。 */
    if(useV47)pj47.showPose('question',1500+Math.random()*1500);
    setTempState('happy',1200); // 【v30】タップで喜ぶ→1.2秒後に時刻状態へ復帰
    bumpPandaStats(state&&state.auth,s=>{s.tapTotal=(s.tapTotal||0)+1;return s;});
    const c=talkCtx();
    /* 【v42変更】いま何をしていたか(生活状態)に応じた専用セリフを混ぜる。
       既存の会話DB(ROOM_TALK_DB)は削除していない。
         行動別セリフ 40% / なでなで反応 30% / 状況にあわせた会話 30% */
    const r=Math.random();
    /* 【v49】英語のときは英語のセリフ集を使う（抽選のしかたは無変更） */
    const TALK=(ytGetLang()!=='ja')?PJ47_TALK_EN:PJ47_TALK;
    const actLines=useV47
      ?(TALK[pj47.pose]||TALK.normal)
      :(PANDA42_TALK[livingPose]||PANDA42_TALK[livingAction]||PANDA42_TALK.normal);
    const line=(r<0.40)?roomFillName(roomPick(actLines),c.name)
              :(r<0.70)?roomFillName(roomPick(roomTalkDB().tap),c.name)
              :pickTalkForNow(c);
    speak(line);
    if(rs.sound)playRoomPop();
    if(rs.motion){
      setFxKey(Date.now());
      if(fxTimerRef.current)clearTimeout(fxTimerRef.current);
      fxTimerRef.current=setTimeout(()=>setFxKey(0),950);
    }
  };
  // 【v27新規追加】画像内メニューのタップ処理
  const onHotspot=(e,id)=>{
    e.stopPropagation(); // 背景の会話変更と二重発火しないように
    if(id==='talklog'){setTalkLog(loadRoomTalkLog(state&&state.auth));setModal('talklog');return;}
    if(id==='album'){setModal('album');return;}
    if(id==='settings'){setModal('settings');return;}
    if(id==='mission'){setModal('mission');return;}
    if(id==='items'){setModal('items');return;} // 【v30新規追加】家具一覧
    if(id==='gift'||id==='shop'){setModal(id);return;} // 準備中モーダル
    if(id==='gohome'){
      if(onExitRoom){onExitRoom();}
      else{speak(t('room.hereIsHome'));}
      return;
    }
  };
  const updateRs=(patch)=>{const nx={...rs,...patch};setRs(nx);saveRoomSettings(nx);};
  /* 【v29変更】旧nightOn(18時判定)は時間帯バンド方式(roomDisplayBand+roomLightStyle)へ統合 */
  const activeItems=[
    {key:'sofa',icon:'🛋️',name:'ソファ',desc:'くつろぎの場所。今日はここで一息つこう〜'},
    {key:'ramen',icon:'🍜',name:'ラーメン棚',desc:'飯テロの証！今日もおいしそう〜'},
    {key:'plant',icon:'🪴',name:'観葉植物',desc:'みんなの応援ですくすく成長中♪'},
    {key:'neon',icon:'💗',name:'ネオン看板',desc:'ゆるいっぽ倶楽部のシンボルだよ！'},
    {key:'bed',icon:'🛏️',name:'ベッド',desc:'夜はここでゆっくり休もう〜'}
  ];
  const pickItem=(it)=>{setSelected(it);speak(`${it.icon} ${tl(it,'name')}：${tl(it,'desc')}`)};
  // 思い出アルバム用：既存の運動記録(写真/メモ)とタイムカプセルをまとめる（保存構造は変更しない）
  const memories=(state.reports||[]).filter(r=>r.photo||r.note).slice(-20).reverse();
  const capsules=(state.timeCapsules||[]);
  const dailyMission=daily365Mission();
  const dailyMissionDone=missionDoneToday(state);
  const missionTotalCount=missionCount(state);
  const completeMissionFromRoom=()=>{
    if(dailyMissionDone||!setState)return;
    trackEvent('mission_completed'); // 【v28新規追加】計測
    const key=missionDayKey();
    setState(s=>({
      ...s,
      completedMissions:{...(s.completedMissions||{}),[key]:{...dailyMission,ts:Date.now()}},
      missionHistory:[...(s.missionHistory||[]),{...dailyMission,dayKey:key,ts:Date.now()}],
      pandaPoints:(s.pandaPoints||0)+(dailyMission.points||5)
    }));
    speak(t('room.missionCleared'));
    if(rs.sound)playRoomPop();
  };
  return(
    <div ref={cardRef} className={`card panda-room-card room-v3-card${(hero||fullView)?' room-v3-hero':''}`}>
      <div className="room-v3-head">
        <div>
          <div className="room-v3-title">{t('room.title')} <span>🌿</span></div>
          {/* 【v26変更】hero/全画面モードでは説明文を省略して部屋を主役に */}
          {!(hero||fullView)&&<div className="room-v3-sub">{t('room.sub')}</div>}
        </div>
        <div className="room-v3-level">Lv.{level}<small>{unlocked.length}/{items.length}</small></div>
      </div>

      <div className="room-v3-viewport">
      <div className="room-v3-world" ref={worldRef} onClick={chooseTalk}>
        {/* 【v30変更】家具なし背景+解放済み透過レイヤー方式(バイブル§9.4)。
            背景imgが通常フローでステージの大きさを決め、各レイヤーはinset:0で完全に追従する。
            未解放家具はimgタグ自体を生成しない。読み込み失敗はその家具のみ非表示。 */}
        <div data-cast={visitor||undefined} className={`room-v3-stage room-v30-stage${(band.id==='night'||band.id==='deepnight')?' is-night':''}`}>
          {/* z0: 背景 */}
          <img src={baseFallback?'panda_room_v3_world.png':(ROOM30_DIR+ROOM30_BASE)}
            className="room-base-img" alt={t('alt.room')}
            onError={e=>{if(!baseFallback)setBaseFallback(true);}}/>
          {/* z1: 窓夜景レイヤー(公式素材が来たら表示)。night/deepnightのみ。
              素材が無い/読み込み失敗のときは img を作らず、③CSS窓マスクへフォールバック。
              バイブル§9.5どおり他レイヤーと同じ inset:0 / 全面透過で重ねる。 */}
          {/* 【v41.2fix】窓の外＝外の世界なので、室内の明るさ設定(rs.night)とは切り離す。
              以前は lightBg(=室内ライティング)が無いと夜景が出ない条件になっていて、
              「常に明るい」設定のときに窓だけ昼のまま残るケースがあった。 */}
          {!baseFallback&&(band.id==='night'||band.id==='deepnight'||band.id==='evening')&&windowNightSrcFor(band.id)&&windowImgOk&&(
            <img src={ROOM30_DIR+windowNightSrcFor(band.id)+ROOM_WINDOW_VER} alt="" className="room-layer room-window-night"
              onError={e=>{try{console.warn('[panda-room] 窓の夜景素材を読み込めませんでした:',e&&e.currentTarget&&e.currentTarget.src);}catch(_){}setWindowImgOk(false);}}/>
          )}
          {/* z1.5: CSS窓マスク(公式窓夜景が無い/失敗のときだけ)。窓ガラス内だけ紺に沈める。
              公式素材が正常表示のときは重ねない(二重に暗くしない)。 */}
          {!baseFallback&&lightBg&&lightBg.windowMask&&!(windowNightSrcFor(band.id)&&windowImgOk)&&(
            <div className="room-window-mask" aria-hidden="true"
              style={{background:lightBg.windowMask.background,mixBlendMode:lightBg.windowMask.mix}}/>
          )}
          {/* z2: 家具レイヤー。今日の小物(1か所)にだけ微細なゆらぎクラスを日替わりで付ける。 */}
          {!baseFallback&&items.filter(i=>i.ok&&room30HasAsset(i.id)&&hiddenLayers.indexOf(i.id)<0&&!isHiddenByAction(i.id))
            .slice().sort((a,b)=>(a.z||10)-(b.z||10))
            .map(it=>(
              <img key={it.id} src={ROOM30_DIR+it.src} alt=""
                className={'room-layer'+(revealId===it.id&&rs.motion?' fur-appear':'')+((rs.motion&&it.id===roomTodayAccentTarget())?' '+roomTodayAccentClass(it.id):'')}
                onError={()=>hideLayer(it.id)}/>
          ))}
          {/* 【v39新規追加】獲得した家具を、家具ごとの固定位置に実際に描画する。
              ここが無かったため「通知は出るのに部屋が変わらない」状態になっていた。 */}
          {!baseFallback&&(
            /* 【v41】家具は1つのレイヤー(z-index:2)にまとめる。中の重ね順は z のとおり。
               容器が重ね合わせコンテキストを作るので、パンダ(z-index:4)より前には出ない。 */
            <div className="room-furn41-layer" aria-hidden="true">
              {room41Layers(okSet).filter(f=>hiddenLayers.indexOf(f.key)<0&&!isHiddenByAction(f.key)).map(f=>(
                <img key={f.key} src={ROOM41_DIR+f.src} alt=""
                  className={'room-furn41'+(f.key==='lampglow'?' glow':'')+(revealKey===f.key&&rs.motion?' fur-appear':'')}
                  style={{left:f.l+'%',top:f.t+'%',width:f.w+'%',zIndex:f.z}}
                  onError={()=>hideLayer(f.key)}/>
              ))}
            </div>
          )}
          {/* z3: 部屋全体の夜色/光(家具の上・パンダの下)。パンダには直接被せない。 */}
          {!baseFallback&&lightBg&&lightBg.roomOverlay&&(
            <div className="room-night-overlay" aria-hidden="true"
              style={{background:lightBg.roomOverlay.background,mixBlendMode:lightBg.roomOverlay.mix}}/>
          )}
          {/* パンダ本体レイヤー(状態で切替。読み込み失敗はnormalへ)。
              【B1視線誘導】rs.motion時はごく小さな待機呼吸。初回入室のみ1度だけ
              控えめなハイライト(intro-breathe)で「主役=パンダ」をそっと示す。 */}
          {/* z4: パンダ本体。夜は roomOverlay を被せず、代わりに顔の白を守るため
              night時のみごく弱い明度調整クラス(room-panda-night)を付ける(青黒くしない)。 */}
          {/* z4: パンダ本体。アニメーション競合を避けるため3層ラッパーに分離。
              外=しぐさ(rotate/translate) / 中=初回演出(drop-shadow) / 内=呼吸(scale)+まばたき&夜間補正(filter)。
              rs.motion=false のときは動きを付けず、夜間補正だけ静的に当てる。 */}
          {/* 【v42変更】常時ゆれる待機アニメーション(pose-sway等)は廃止。
              いまの生活状態(livingAction)にあわせて、絵・位置・ごく小さな動きを切り替える。
              v42素材が未配置の行動は、既存のv30立ち絵を全面レイヤーのまま表示する
              (回転・横倒しなどの加工は一切しない)。 */}
          {!baseFallback&&(()=>{
            const isNight=(band.id==='night'||band.id==='deepnight')&&!!lightBg;
            const midCls='room-panda-mid'+(pandaIntro&&rs.motion?' anim-intro':'');
            const nightCls=(isNight?(rs.motion?' is-night':' is-night-static'):'');
            // ── ① v42素材あり: 行動ごとの位置に、切り出した立ち絵を置く ──
            if(poseImgOk){
              /* 【v42.2】常時ループのアニメーションは廃止。基本は class なし＝完全に静止。
                 ミニアクション中だけ、1回再生のクラスが短時間ついて、また外れる。
                 タップ反応(mini-tap)は自動ミニアクションより優先する(同時に付けない)。 */
              const tapping=!together&&!!(fxKey&&rs.motion);
              const bodyCls=tapping?'mini-tap':((miniAct&&miniAct.cls&&miniAct.cls!=='mini-blink')?miniAct.cls:'');
              const blinking=!tapping&&!!(miniAct&&miniAct.cls==='mini-blink');
              const wrapCls=together?"room-panda42-wrap":"room-panda42-wrap"+(bodyCls?' '+bodyCls:'');
              const imgCls='room-panda42-img'+(blinking?' mini-blink':'')+nightCls;
              const fx=(!together&&!tapping&&miniAct&&miniAct.fx)?miniAct:null;
              return (
                <div className={wrapCls} aria-hidden="true"
                  style={{left:actionDef.left+'%',top:actionDef.top+'%',width:actionDef.width+'%',height:actionDef.height+'%',zIndex:actionDef.zIndex||4}}>
                  {visitor==="duo"?<NightPair motion={rs.motion} fail={hideVisit}/>:group?<FourFriends row={groupRow} motion={rs.motion} fail={hideVisit}/>:<>{daytime&&<img className="visit-host" src={PJ47_DIR+PJ47_POSES.sit.src} onError={()=>hideVisit(true)} alt="" style={{position:"absolute",right:"99%",bottom:0,width:"55%",maxWidth:"none",height:"122%",objectFit:"contain",objectPosition:"center bottom"}}/>}<div className={together?"room-panda-mid":midCls} style={{position:'absolute',inset:0}}>
                    <img key={visitor||meal||(useV47?pj47.pose:actionDef.src)}
                      src={(useV47?PJ47_DIR:PANDA42_DIR)+actionDef.src}
                      className={imgCls+(useV47?' room-panda47-img':'')} alt=""
                      onError={e=>{ if(together){hideVisit(true);return;}if(meal){setMeal("");return;}if(useV47){pj47.markBroken(pj47.pose);} else {markPanda42Failed(actionDef.src);} }}/>
                  </div></>}
                  {/* 一瞬だけ出る小さな文字(ズズ… / 💦 / Z z など)。毎回は出さない。
                      JS側のタイマーで必ず消すので、画面に残り続けることはない。 */}
                  {fx&&(
                    <span className={'pj-mini-fx'+(fx.fxSlow?' slow':'')+(fx.fxEmoji?' emo':'')} aria-hidden="true"
                      style={{left:((fx.fxAt&&fx.fxAt.left)||60)+'%',top:((fx.fxAt&&fx.fxAt.top)||0)+'%'}}>{fx.fx}</span>
                  )}
                </div>
              );
            }
            // ── ② 素材未配置(または読み込み失敗): 既存v30立ち絵へ安全にフォールバック ──
            const imgCls='room-layer room-panda-img'
              +(rs.motion?' anim-blink':'')
              +(rs.motion&&isNight?' is-night':'')
              +(!rs.motion&&isNight?' is-night-static':'');
            return (
              <div className="room-panda-wrap" aria-hidden="true">
                <div className={midCls}>
                  <img src={ROOM30_DIR+panda42FallbackImg(livingPose,pandaTemp)}
                    className={imgCls} alt=""
                    onError={e=>{const el=e.currentTarget;if(!el.dataset.fb){el.dataset.fb='1';el.src=ROOM30_DIR+PANDA30.normal;}else{el.style.display='none';}}}/>
                </div>
              </div>
            );
          })()}
          {/* 【v42・§9】将来のソファ前面など「パンダより手前に描く家具パーツ」の受け皿。
              ROOM42_FRONT_LAYERS が空のあいだは何も描画しない(既存レイヤー構造は無変更)。 */}
          {!baseFallback&&ROOM42_FRONT_LAYERS.length>0&&(
            <div className="room-furn42-front" aria-hidden="true">
              {ROOM42_FRONT_LAYERS.filter(f=>hiddenLayers.indexOf(f.key)<0).map(f=>(
                <img key={'fr-'+f.key} src={ROOM41_DIR+f.src} alt="" className="room-furn41"
                  style={{left:f.l+'%',top:f.t+'%',width:f.w+'%',zIndex:f.z||1}}
                  onError={()=>hideLayer(f.key)}/>
              ))}
            </div>
          )}
          {/* z5: パンダ周辺のごく弱い暖色(顔の白を殺さず室内の温かみと一体化)。夜のみ。 */}
          {!baseFallback&&lightBg&&lightBg.warmTop&&(
            <div className="room-warm-top" aria-hidden="true"
              style={{background:lightBg.warmTop.background,mixBlendMode:lightBg.warmTop.mix}}/>
          )}
          {/* 解放済み家具のタップ(名前+入手理由を会話ボックスへ)。未解放にはホットスポットを作らない */}
          {room41Layers(okSet).filter(f=>f.key!=='lampglow'&&hiddenLayers.indexOf(f.key)<0&&!isHiddenByAction(f.key)).map(f=>{
            const iid=room41SlotItemId(f.key,okSet);
            const it=items.find(x=>x.id===iid)||{name:'',memory:'',icon:'🐼'};
            const hh=(ROOM41_SLOTS.find(s=>s.slot===f.key)||{}).pick;
            const ph=(hh&&hh.find(p=>p.src===f.src))||{h:8};
            return (
            <button key={'hs-'+f.key} type="button" className="room-hotspot furn-hotspot" aria-label={tl(it,'name')}
              style={{left:f.l+'%',top:f.t+'%',width:f.w+'%',height:ph.h+'%'}}
              onClick={e=>{e.stopPropagation();speak(`${it.icon} ${tl(it,'name')}：${tl(it,'memory')}`);}}/>
          );})}
          {/* パンダのタップボタン(従来どおり・演出つき)。
              【v42変更】パンジローがどこにいてもタップできるよう、
              いまの生活状態の tap 領域へ一緒に移動させる。
              v42素材が無い(=v30立ち絵を全面表示している)ときは、従来の
              ROOM_PANDA_SPOT をそのまま使う(絵と領域がずれないようにするため)。 */}
          <button type="button" className="room-hotspot room-panda-btn" aria-label={together?(isJP?"遊びに来た仲間の会話":"Hear from the visitors"):t("room.tapAria")}
            style={poseImgOk
              ?{left:actionDef.tapLeft+'%',top:actionDef.tapTop+'%',width:actionDef.tapWidth+'%',height:actionDef.tapHeight+'%'}
              :{left:ROOM_PANDA_SPOT.left+'%',top:ROOM_PANDA_SPOT.top+'%',width:ROOM_PANDA_SPOT.width+'%',height:ROOM_PANDA_SPOT.height+'%'}}
            onClick={onPandaTap}>
            {fxKey&&rs.motion?<span className="panda-tap-fx" aria-hidden="true">{['💕','🎵','✨'].map((ic,i)=><i key={i} className="panda-float" style={{left:`${18+i*22}%`,animationDelay:`${i*0.09}s`}}>{ic}</i>)}</span>:null}
          </button>
          {/* z5: 天井照明の基本照明(floorlamp未解放でも夜だけ点く・背景の天井ライト由来)。
              派手な発光や大きな光輪は作らない。上部中央からのごく淡い暖色のみ。
              「外は暗いが室内は安心できる」を最低限つくる。 */}
          {!baseFallback&&lightBg&&(band.id==='night'||band.id==='deepnight')&&(
            <div className="room-ceiling-glow" aria-hidden="true"/>
          )}
          {/* フロアランプの発光(解放済み+読み込み成功+夜/深夜のみ・こちらは追加の点光源) */}
          {okIds.indexOf('floorlamp')>=0&&roomFurnVisible('floorlamp')&&hiddenLayers.indexOf('floorlamp')<0&&!isHiddenByAction('floorlamp')&&lightBg&&(band.id==='night'||band.id==='deepnight')&&(
            <div className="room-lamp-glow" aria-hidden="true"
              style={{left:'70%',top:'36%',width:'14%',height:'26%'}}/>
          )}
          {/* 今日のひとり言(パンジロー本人の独り言)。入室後4秒だけ静かに出てフェードアウト。
              会話ボックスが開いたら隠す。保存キーは増やさない(開くたびに出てよい)。 */}
          {!baseFallback&&!fullView&&monologueOn&&!speechOpen&&(
            <div className="room-today-monologue" aria-live="off">{roomTodayMonologue(band.id)}</div>
          )}
        </div>
      </div>
          {/* 時刻・季節チップ(小さく・部屋を隠さない) */}
          <div className="room-status-chip" aria-label={t('ui.roomStatusAria',{band:tl(band),time:clockText,season:tl(season)})}>
            <span>{band.icon} {tl(band)} {clockText}</span>
            <span className="rsc-season">{season.icon} {tl(season)} {season.dateText}</span>
          </div>
      </div>
      {/* 【v41.2fix】自己診断表示。URLに ?debug=1 を付けたときだけ出る（通常は一切表示されない）。
          実機で「夜にならない」ときは、どの値が想定と違うかをここで確認できる。 */}
      {roomDebugOn()&&(
        <div className="room-debug">
          {`hour: ${effHour} / band: ${band.id}\nwindow: ${windowNightSrcFor(band.id)||'(なし)'}\nwindowImgOk: ${windowImgOk} / baseFallback: ${baseFallback} / night: ${rs.night}\naction: ${livingAction}${actionOverride?' (?action=強制)':''}\npose: ${livingPose}${variantOverride?' (?variant=強制)':''} / hide: ${actionHide.join(',')||'(なし)'}\nmini: ${miniEnabled?(miniAct?miniAct.id+(miniAct.fx?' +'+miniAct.fx:''):'静止中'):'停止(motion/画面外)'}${miniFast?' [?mini=1]':''}\nasset42: ${actionAssetOk?(poseImgOk?'あり':'読込失敗→v30'):'未配置→v30'} / 当日運動: ${exercisedToday?'あり':'なし'}\nsofa: ${okSet.sofa?'解放':'未解放'} / dumbbell: ${okSet.dumbbell?'解放':'未解放'} / ramen_shelf: ${ramenOk?'解放':'未解放'}`}
        </div>
      )}
      {/* 【v25新規追加】スマホ実機のみCSSで表示される横スワイプの案内 */}
      {together&&<div role="status" style={{fontSize:13,color:"#654428",textAlign:"center",paddingTop:6}}>{group?(isJP?["4人でピザを分けっこ。","みんなで、つるつるラーメン。","今日はみんなでお寿司！","せーの！ 4人でゆるっと筋トレ。"]:["Sharing a pizza.","Noodles for four.","Sushi with friends!","A few easy reps together."])[groupRow]:visitor==="reading"?(isJP?"パンシローの読書に、泥棒ネコも夢中。":"Panshiro and the little thief cat share a story."):visitor==="rest"?(isJP?"パンシローと泥棒ネコ、ふたりでひと休み。":"Panshiro and the little thief cat take a break."):isJP?"今夜は、同級生のワニさんとのんびり。":"Relaxing with my old classmate Wani."}</div>}<details className="dining" onToggle={e=>{if(e.currentTarget.open)e.currentTarget.scrollIntoView({block:"center"})}}><summary>{isJP?"パンジローの食卓":"At the table with Panjiro"}</summary><div>{meals.map((id,i)=><button type="button" key={id} data-meal={id} aria-pressed={meal===id} onClick={()=>setMeal(meal===id?"":id)}>{mealLabels[i]}</button>)}</div><button type="button" data-meal="reset" onClick={()=>setMeal("")}>{isJP?"いつもの姿に戻す":"Back to normal"}</button></details><div className="room-v3-swipe-hint">{t('room.swipe')}</div>

      {/* 【v30新規追加】今日のゆるミッションカード(常時・ステージ直下・バイブル§8.3)。
          「できた！」はstopPropagationでカード本体タップ(モーダル)と二重発火させない。
          達成はmissionDoneTodayで冪等(連打・再読み込みで二重付与なし)。 */}
      <div className="room30-mission-card" role="button" tabIndex={0} aria-label={t('room.missionAria')}
        onClick={e=>onHotspot(e,'mission')}
        onKeyDown={e=>{if(e.key==='Enter'||e.key===' ')onHotspot(e,'mission');}}>
        <div className="rm30-head">{t('room.missionTitle')}</div>
        {dailyMissionDone?(
          <div className="rm30-done">{t('room.missionDone')}</div>
        ):(
          <div className="rm30-row">
            <div className="rm30-text">{tl(dailyMission,'title')||tl(dailyMission,'text')}</div>
            {setState&&<button type="button" className="rm30-btn"
              onClick={e=>{e.stopPropagation();completeMissionFromRoom();}}>{t('room.missionBtn')}</button>}
          </div>
        )}
      </div>

      {/* 【v30新規追加】会話ボックス(ステージ外・発言時のみ・バイブル§8.4) */}
      {speechOpen&&(
        <div className="room30-speech" key={talkKey}>
          <span className="rs30-avatar" aria-hidden="true">🐼</span>
          <div className="rs30-body">
            <div className="rs30-name">{t('brand.panjiro')}</div>
            <div className="room-v3-speech rs30-text">{pandaTalk}</div>
            <button type="button" className="rs30-log" onClick={e=>onHotspot(e,'talklog')}>{t('room.log')}</button>
          </div>
          <button type="button" className="rs30-close" aria-label={t('room.closeTalk')} onClick={()=>setSpeechOpen(false)}>×</button>
        </div>
      )}

      {/* メニュー(実HTMLボタン)。v30で🏠家具一覧を追加 */}
      <div className="room-menu-bar">
        {[
          {id:'items',icon:'🏠',label:'家具一覧',label_en:'Furniture'},
          {id:'talklog',icon:'💬',label:'会話ログ',label_en:'Chat log'},
          {id:'gift',icon:'🎁',label:'プレゼント',label_en:'Gifts'},
          {id:'album',icon:'📷',label:'アルバム',label_en:'Album'},
          {id:'settings',icon:'⚙️',label:'設定',label_en:'Settings'},
          {id:'shop',icon:'🛒',label:'ショップ',label_en:'Shop'},
          {id:'mission',icon:'🎯',label:'ミッション',label_en:'Mission'}
        ].concat(fullView?[{id:'gohome',icon:'🚪',label:'ホームへ',label_en:'Home'}]:[]).map(b=>(
          <button key={b.id} type="button" className="room-menu-btn" aria-label={tl(b)}
            onClick={e=>onHotspot(e,b.id)}>
            <span className="rm-ic">{b.icon}</span>{tl(b)}
          </button>
        ))}
      </div>

      {/* 【v30変更】家具チップ・進捗・次の解放は常時表示をやめ、🏠家具一覧モーダルへ移動(部屋を大きく保つ) */}

      {/* ═══ 【v29新規追加】家具解放の演出モーダル(1家具につき1回だけ) ═══ */}
      {unlockQueue.length>0&&(()=>{
        const it=items.find(x=>x.id===unlockQueue[0]);
        if(!it)return null;
        return(
          <section className="room-award-inline" aria-live="polite" style={{padding:12,background:"#fff8ea",borderRadius:18}}><strong>{t("ui.mdGrew")}</strong>
            <div style={{textAlign:'center',padding:'10px 0 4px'}}>
              <div style={{fontSize:40,marginBottom:6}} className="unlock-pop">{it.icon}</div>
              <div style={{fontWeight:900,fontSize:16,color:'#6a431f',marginBottom:2}}>{it.icon} {tl(it,'name')}{t('room.gotItem')}</div>
              <div style={{fontWeight:800,fontSize:13,color:'#3d8f78',marginBottom:6}}>{t('room.gotItemSub',{name:tl(it,'name')})}</div>
              <div style={{fontSize:12,color:'#9b7a4b',marginBottom:4}}>{tl(it,'cond')}</div>
              <div style={{fontSize:13,color:'#4a3a20'}}>{tl(it,'memory')}</div>
            </div>
            <button type="button" className="room-modal-btn" onClick={closeUnlockModal}>{isJP?'確認したよ':'Got it'}</button>
          </section>
        );
      })()}

      {/* ═══ 【v30新規追加】🏠家具一覧モーダル(解放済み=思い出/未解放=🔒条件/将来=これから) ═══ */}
      {modal==='items'&&(
        <RoomModal target={layerT} title={t('ui.mdFurniture')} onClose={()=>setModal(null)}>
          <div className="room-progress room-v3-progress" style={{marginTop:0}}>
            <div><b>{unlocked.length}</b> / {items.length} {t('room.unlocked')}</div>
            <div className="room-progress-bar"><span style={{width:`${Math.round(unlocked.length/items.length*100)}%`}}/></div>
          </div>
          {next&&<div className="next-room-item room-v3-next">{t('room.nextFun')}<b>{next.icon} {tl(next,'name')}</b><span>{tl(next,'cond')}</span></div>}
          <div className="items30-list">
            {items.map(it=>(
              <div key={it.id} className={'items30-row'+(it.ok?' ok':'')}>
                <span className="i30-ic">{it.ok?it.icon:'🔒'}</span>
                <span className="i30-name">{tl(it,'name')}</span>
                <span className="i30-sub">{it.ok?tl(it,'memory'):(it.future?t('room.future'):(it.waiting?t('room.waiting'):tl(it,'cond')))}</span>
              </div>
            ))}
          </div>
          <div style={{fontWeight:950,color:'#6a431f',margin:'12px 0 6px',fontSize:13}}>{t('room.memories')}</div>
          <div className="items30-list">
            {memoryItems.map(mm=>(
              <div key={mm.id} className={'items30-row'+(mm.ok?' ok':'')}>
                <span className="i30-ic">{mm.ok?mm.icon:'🔒'}</span>
                <span className="i30-name">{tl(mm,'name')}</span>
                <span className="i30-sub">{tl(mm,'cond')}</span>
              </div>
            ))}
          </div>
        </RoomModal>
      )}

      {/* ═══ 【v27新規追加】メニューから開くモーダル群 ═══ */}
      {modal==='talklog'&&(
        <RoomModal target={layerT} title={t('ui.mdTalklog')} onClose={()=>setModal(null)}>
          {talkLog.length===0&&<div style={{textAlign:'center',padding:'14px 0',color:'#9b7a4b'}}>{t('room.emptyTalk')}<br/>{t('room.emptyTalkSub')}</div>}
          {talkLog.map((l,i)=>(
            <div key={i} className="room-log-row">
              <div>🐼 {l.text}</div>
              <div className="room-log-time">{fmtTs(l.ts)}</div>
            </div>
          ))}
        </RoomModal>
      )}
      {modal==='album'&&(
        <RoomModal target={layerT} title={t('ui.mdAlbum')} onClose={()=>setModal(null)}>
          {(memories.length===0&&capsules.length===0)?(
            <div style={{textAlign:'center',padding:'16px 0',color:'#9b7a4b'}}>{t('room.emptyMemory')}<br/>{t('room.emptyMemorySub')}</div>
          ):(
            <>
              {capsules.length>0&&(
                <div className="room-log-row" style={{background:'#fff7e9'}}>
                  {t('capsule.capsuleCount',{n:capsules.length})}<span style={{fontSize:11,color:'#9b7a4b'}}>{t('capsule.wait')}</span>
                </div>
              )}
              {memories.map(r=>{
                const a=ACTS.find(x=>x.id===r.aid);
                return(
                  <div key={r.id} className="room-log-row" style={{display:'flex',gap:10,alignItems:'flex-start'}}>
                    <div style={{flex:1,minWidth:0}}>
                      <div style={{fontWeight:800}}>{a?a.icon:'🏃'} {a?tl(a):t('mem.exercise')}</div>
                      {r.note&&<div style={{marginTop:3}}>{r.note}</div>}
                      <div className="room-log-time">{fmtTs(r.ts)}</div>
                    </div>
                    {r.photo&&r.photo.dataUrl&&<img src={r.photo.dataUrl} alt={t('capsule.altMemory')} style={{width:56,height:56,objectFit:'cover',borderRadius:12,flexShrink:0}}/>}
                  </div>
                );
              })}
            </>
          )}
        </RoomModal>
      )}
      {modal==='settings'&&(
        <RoomModal target={layerT} title={t('ui.mdSettings')} onClose={()=>setModal(null)}>
          <div className="room-setting-row">
            <div>{t('room.setMotion')}<small>{t('room.setMotionSub')}</small></div>
            <button type="button" className={`pf-toggle${rs.motion?' on':''}`} aria-label={t('ui.motionAria',{state:rs.motion?t('ui.off'):t('ui.on')})} onClick={()=>updateRs({motion:!rs.motion})}><span/></button>
          </div>
          <div className="room-setting-row">
            <div>{t('room.setSound')}<small>{t('room.setSoundSub')}</small></div>
            <button type="button" className={`pf-toggle${rs.sound?' on':''}`} aria-label={t('ui.soundAria',{state:rs.sound?t('ui.off'):t('ui.on')})} onClick={()=>updateRs({sound:!rs.sound})}><span/></button>
          </div>
          <div className="room-setting-row" style={{alignItems:'flex-start'}}>
            <div>{t('room.setNight')}<small>{t('room.setNightSub')}</small></div>
            <div style={{display:'flex',gap:6}}>
              <button type="button" className={`room-night-chip${rs.night==='auto'?' sel':''}`} onClick={()=>updateRs({night:'auto'})}>{t('room.setAuto')}</button>
              <button type="button" className={`room-night-chip${rs.night==='bright'?' sel':''}`} onClick={()=>updateRs({night:'bright'})}>{t('room.setBright')}</button>
            </div>
          </div>
          <div style={{fontSize:11,color:'#b39a6a',marginTop:8}}>{t('room.setNote')}</div>
          {/* 【v48】言語切替（設定からいつでも変更できる） */}
          <div className="room-setting-row" style={{marginTop:6}}>
            <div>{t('lang.label')}</div>
            <LangSwitch compact/>
          </div>
        </RoomModal>
      )}
      {modal==='mission'&&(
        <RoomModal target={layerT} title={t('ui.mdMission')} onClose={()=>setModal(null)}>
          <div className="room-log-row" style={{background:'#f3fff9'}}>
            <div style={{fontWeight:900,fontSize:14}}>{dailyMission.icon||'🎯'} {tl(dailyMission,'title')||tl(dailyMission,'text')}</div>
            {dailyMission.text&&dailyMission.title&&<div style={{marginTop:3}}>{tl(dailyMission,'text')}</div>}
          </div>
          {dailyMissionDone?(
            <div style={{textAlign:'center',padding:'8px 0',color:'#3da888',fontWeight:900}}>{t('room.missionDoneToday')}</div>
          ):(
            setState?<button type="button" className="room-modal-btn" onClick={completeMissionFromRoom}>{t('room.missionDoBtn')}</button>
            :<div style={{textAlign:'center',padding:'8px 0',color:'#9b7a4b'}}>{t('room.missionFromHome')}</div>
          )}
          <div style={{fontSize:11,color:'#9b7a4b',textAlign:'center',marginTop:8}}>{t('room.missionTotal',{n:missionTotalCount})}</div>
        </RoomModal>
      )}
      {(modal==='gift'||modal==='shop')&&(
        <RoomModal target={layerT} title={modal==='gift'?t('ui.mdGift'):t('ui.mdShop')} onClose={()=>setModal(null)}>
          <div style={{textAlign:'center',padding:'18px 0 8px'}}>
            <div style={{fontSize:34,marginBottom:8}}>🐼🔨</div>
            <div style={{fontWeight:900,color:'#6a431f',marginBottom:4}}>{t('room.comingSoon')}</div>
            <div style={{fontSize:12,color:'#9b7a4b'}}>{t('room.comingSoonSub')}</div>
          </div>
          <button type="button" className="room-modal-btn" onClick={()=>setModal(null)}>{t('common.ok')}</button>
        </RoomModal>
      )}
    </div>
  );
}

function addMonthsFromNow(months){
  const d=new Date();
  d.setMonth(d.getMonth()+months);
  d.setHours(9,0,0,0);
  return d.getTime();
}
function fmtCapsuleDate(ts){
  /* 【v49】表示だけ言語に合わせる。保存値(ts)は一切変更していない。 */
  const d=new Date(ts);
  return t('week.ymd',{y:d.getFullYear(),m:ytMonthName(d.getMonth()),d:d.getDate()});
}
const TIME_CAPSULE_OPTIONS=[
  {months:1,label:'1ヶ月後',label_en:'In 1 month',icon:'🌱'},
  {months:3,label:'3ヶ月後',label_en:'In 3 months',icon:'🌷'},
  {months:6,label:'半年後',label_en:'In 6 months',icon:'🌸'},
  {months:12,label:'1年後',label_en:'In 1 year',icon:'🎁'}
];
function TimeCapsuleCard({state,setState}){
  const [msg,setMsg]=useState('');
  const [months,setMonths]=useState(1);
  const [photo,setPhoto]=useState(null);
  const [photoErr,setPhotoErr]=useState('');
  const [photoLoading,setPhotoLoading]=useState(false);
  const [selected,setSelected]=useState(null);
  const fileRef=useRef(null);
  const capsules=[...(state.timeCapsules||[])].sort((a,b)=>(a.openAt||0)-(b.openAt||0));
  const now=Date.now();
  const ready=capsules.filter(c=>(c.openAt||0)<=now).sort((a,b)=>(b.openAt||0)-(a.openAt||0));
  const sealed=capsules.filter(c=>(c.openAt||0)>now).slice(0,3);
  const opt=TIME_CAPSULE_OPTIONS.find(o=>o.months===Number(months))||TIME_CAPSULE_OPTIONS[0];
  const openAt=addMonthsFromNow(Number(months));
  const pickPhoto=async(e)=>{
    const file=e.target.files&&e.target.files[0];
    if(!file)return;
    setPhotoErr('');
    setPhotoLoading(true);
    try{setPhoto(await readPhotoFile(file));}
    catch(err){setPhotoErr(err.message||t('photo.loadErr'));}
    finally{setPhotoLoading(false);if(fileRef.current)fileRef.current.value='';}
  };
  const createCapsule=()=>{
    const text=msg.trim();
    if(!text){setPhotoErr(t('capsule.needText'));return;}
    const cap={id:'tc'+Date.now(),message:text,photo:photo||null,createdAt:Date.now(),openAt,delayLabel:opt.label,opened:false};
    setState(s=>({...s,timeCapsules:[...(s.timeCapsules||[]),cap]}));
    setMsg('');setPhoto(null);setPhotoErr('');
  };
  const openCapsule=(cap)=>{
    setSelected(cap);
    setState(s=>({...s,timeCapsules:(s.timeCapsules||[]).map(c=>c.id===cap.id?{...c,opened:true,openedAt:Date.now()}:c)}));
  };
  const latestReady=ready[0];
  return(
    <div className="card time-capsule-card">
      <div className="tc-head">
        <div>
          <div className="card-title" style={{marginBottom:2}}>{t('capsule.title')}</div>
          <div className="tc-sub">{t('capsule.sub')}</div>
        </div>
        <div className="tc-count"><b>{capsules.length}</b><span>{t('capsule.saved')}</span></div>
      </div>
      {latestReady?(
        <div className={`tc-delivery ${latestReady.opened?'opened':''}`}>
          <div className="tc-envelope">✉️</div>
          <div style={{flex:1,minWidth:0}}>
            <div className="tc-delivery-title">{t('capsule.arrived')}</div>
            <div className="tc-delivery-text">{t('capsule.letterFrom',{date:fmtCapsuleDate(latestReady.createdAt)})}</div>
          </div>
          <button className="tc-open-btn" onClick={()=>openCapsule(latestReady)}>{latestReady.opened?t('capsule.readAgain'):t('capsule.open')}</button>
        </div>
      ):(
        <div className="tc-waiting">{t('capsule.keeping')}</div>
      )}
      <div className="tc-form">
        <textarea value={msg} onChange={e=>setMsg(e.target.value)} placeholder={t('capsule.ph')} maxLength={180}/>
        <div className="tc-row">
          {TIME_CAPSULE_OPTIONS.map(o=><button key={o.months} type="button" className={`tc-option ${Number(months)===o.months?'sel':''}`} onClick={()=>setMonths(o.months)}>{o.icon}<span>{tl(o)}</span></button>)}
        </div>
        <div className="tc-photo-actions">
          <input ref={fileRef} type="file" accept="image/*" onChange={pickPhoto} style={{display:'none'}}/>
          <button type="button" className="tc-photo-btn" onClick={()=>fileRef.current&&fileRef.current.click()} disabled={photoLoading}>{photoLoading?t('msg.loading'):photo?t('capsule.photoChange'):t('capsule.photoAdd')}</button>
          {photo&&<button type="button" className="tc-remove-btn" onClick={()=>setPhoto(null)}>{t('capsule.photoRemove')}</button>}
          <span className="tc-open-date">{t('capsule.openDate',{date:fmtCapsuleDate(openAt)})}</span>
        </div>
        {photo&&<img className="tc-photo-preview" src={photo.dataUrl} alt={t('capsule.altPhoto')}/>}
        {photoErr&&<div className="tc-error">{photoErr}</div>}
        <button className="tc-save-btn" onClick={createCapsule}>{t('capsule.save')}</button>
      </div>
      <div className="tc-list">
        <div className="tc-list-title">{t('capsule.keepingList')}</div>
        {sealed.length?sealed.map(c=><div key={c.id} className="tc-sealed-item"><span>🔒 {c.delayLabel}</span><b>{t('capsule.opened',{date:fmtCapsuleDate(c.openAt)})}</b></div>):<div className="tc-empty">{t('capsule.empty')}</div>}
      </div>
      {selected&&(
        <div className="tc-modal-back" onClick={()=>setSelected(null)}>
          <div className="tc-modal" onClick={e=>e.stopPropagation()}>
            <div className="tc-modal-envelope">💌</div>
            <div className="tc-modal-title">{t('capsule.fromPast')}</div>
            <div className="tc-modal-date">{t('capsule.createdAt',{date:fmtCapsuleDate(selected.createdAt)})}</div>
            {selected.photo&&<img className="tc-modal-photo" src={selected.photo.dataUrl} alt={t('capsule.altMemory')}/>}
            <div className="tc-modal-message">{selected.message}</div>
            <div className="tc-modal-panda">{t('capsule.fromPastLine')}</div>
            <button className="tc-save-btn" onClick={()=>setSelected(null)}>{t('common.close')}</button>
          </div>
        </div>
      )}
    </div>
  );
}

function RewardPopup({reward,onClose}){
  return(
    <div className="overlay" onClick={onClose}>
      <div className="reward-popup" onClick={e=>e.stopPropagation()}>
        <div className="confetti">✨ 🌸 ✨ 🎁 ✨</div>
        <div className="reward-big">{reward.emoji}</div>
        <div className="reward-popup-title">{t('ui.rewardTitle')}</div>
        <div className="reward-popup-name">{tl(reward,'title')}</div>
        <div className="reward-popup-text">{tl(reward,'label')}<br/>{t('ui.rewardText')}</div>
        <button className="btn btn-primary" onClick={onClose}>{t('ui.gotIt')}</button>
      </div>
    </div>
  );
}

function ReportSheet({onClose,onSubmit,postMode}){
  const [aid,setAid]=useState(null);
  const [note,setNote]=useState('');
  const [photo,setPhoto]=useState(null);
  const [photoErr,setPhotoErr]=useState('');
  const [photoLoading,setPhotoLoading]=useState(false);
  const fileRef=useRef(null);
  const pickPhoto=async(e)=>{
    const file=e.target.files&&e.target.files[0];
    if(!file)return;
    setPhotoErr('');
    setPhotoLoading(true);
    try{
      const data=await readPhotoFile(file);
      setPhoto(data);
    }catch(err){
      setPhotoErr(err.message||t('photo.loadErr'));
    }finally{
      setPhotoLoading(false);
      if(fileRef.current)fileRef.current.value='';
    }
  };
  return(
    <div className="sheet" onClick={e=>e.stopPropagation()}>
      <div className="grab"/>
      <div style={{display:'flex',alignItems:'center',gap:9,marginBottom:14}}>
        <button onClick={onClose} style={{color:'#a0b8b0',fontSize:22,background:'none',border:'none',cursor:'pointer',lineHeight:1,padding:0}}>‹</button>
        <div style={{fontSize:16,fontWeight:800,color:'#1a4038'}}>{postMode?t('report.titlePost'):t('report.title')}</div>
      </div>
      <div style={{fontSize:12,color:'#7aada0',marginBottom:2}}>{postMode?t('report.subPost'):t('report.sub')}</div>
      <div className="act-grid">
        {ACTS.map(a=>(
          <button key={a.id} className={`act-btn${aid===a.id?' sel':''}`} onClick={()=>setAid(a.id)}>
            <span className="act-icon">{a.icon}</span>
            <span className="act-lbl">{tl(a)}</span>
          </button>
        ))}
      </div>
      <div className="photo-picker-box">
        <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',gap:10,marginBottom:8}}>
          <div>
            <div className="lbl" style={{marginBottom:2}}>{t('report.photo')}</div>
            <div style={{fontSize:11,color:'#8ab0a8',lineHeight:1.5}}>{t('report.photoHint')}</div>
          </div>
          <button type="button" className="mini-btn" onClick={()=>fileRef.current&&fileRef.current.click()}>{photo?t('report.photoChange'):t('report.photoAdd')}</button>
        </div>
        <input ref={fileRef} type="file" accept="image/*" onChange={pickPhoto} style={{display:'none'}}/>
        {photoLoading&&<div className="photo-loading">{t('report.photoLoading')}</div>}
        {photoErr&&<div className="photo-error">{photoErr}</div>}
        {photo&&(
          <div className="photo-preview-wrap">
            <img src={photo.dataUrl} className="photo-preview" alt={t('alt.pickedPhoto')}/>
            <button type="button" className="photo-remove" onClick={()=>setPhoto(null)}>×</button>
            <div className="photo-caption">{postMode?t('report.photoCaptionPost'):t('report.photoCaption')}</div>
          </div>
        )}
      </div>
      <div style={{marginBottom:14}}>
        <label className="lbl">{t('report.note')}</label>
        <textarea className="field" placeholder={t('report.notePh')} value={note} onChange={e=>setNote(e.target.value)} maxLength={140}/>
      </div>
      <button className="btn btn-primary" disabled={!aid||photoLoading} onClick={()=>onSubmit({aid,note:note.trim(),photo})}>{postMode?t('report.submitPost'):t('report.submit')}</button>
      <button className="btn-ghost" onClick={onClose}>{t('common.cancel')}</button>
    </div>
  );
}

/* 【v38全面刷新】記録直後のごほうび画面。
   フェーズ: 0=軽いフラッシュ → 1=パンジロー登場 → 2=リアクション → 3=褒めメッセージ＋導線
   ・画面のどこをタップしても最後まで飛ばせる（タップでスキップ）
   ・既存の「タイムラインに投稿する」「ホームへ戻る」導線はそのまま維持 */
function PraiseScreen({praise,state,onHome,onTL,onRoom}){
  const act=ACTS.find(a=>a.id===praise.aid);
  const rx=praise.reaction||{id:'jump',anim:'jump',pose:'happy',tag:'ゆるいっぽ',lines:['やったーーー！！🐼'],lines_en:['Yayyy! 🐼']};
  const [phase,setPhase]=useState(0);
  const [imgStep,setImgStep]=useState(0); // 0=指定ポーズ 1=normalへ 2=絵文字へ
  const timersRef=useRef([]);
  useEffect(()=>{
    let reduce=false;
    try{reduce=!!(window.matchMedia&&window.matchMedia('(prefers-reduced-motion:reduce)').matches);}catch(e){}
    if(reduce){setPhase(3);return;}
    const t=[
      setTimeout(()=>setPhase(1),260),   // 登場 0.26秒
      setTimeout(()=>setPhase(2),760),   // リアクション（約1.7秒／全アニメがこの中で必ず動き終わる）
      setTimeout(()=>setPhase(3),2460)   // メッセージ（以降パンジローは静止）
    ];
    timersRef.current=t;
    return()=>t.forEach(clearTimeout);
  },[]);
  const skip=()=>{timersRef.current.forEach(clearTimeout);setPhase(3);};

  /* 【v51】表示する画像だけをv51（ベージュTシャツ版）に差し替え。
     rx（抽選結果・セリフ・props・confetti）には一切手を入れていない。 */
  const poseSrc=PJ51[pj51Pose(rx)]||PJ51.normal;
  // メッセージ表示(phase 3)に入ったらアニメーションを外し、静かに落ち着かせる
  const settled=phase>=3;
  const animCls=settled?'settled':(phase===0?'':(phase===1?'pj-a-enter':'pj-a-'+(rx.anim||'jump')));
  const props=rx.props||{};
  const roomNew=praise.roomNew||[];

  return(
    <div className="pj-stage" onClick={skip} role="button" aria-label={t('ui.tapToSkip')}>
      {phase===0&&<div className="pj-flash" aria-hidden="true"/>}
      {rx.confetti&&phase>=2&&(
        <div className="pj-confetti" aria-hidden="true">
          {['#ffd76a','#8dd8c0','#ff9bb2','#9ec9ff','#ffb480','#c6e78d','#f4a7d6','#7fd8e8'].map((c,i)=>(
            <i key={i} style={{left:`${6+i*11.5}%`,background:c,animationDuration:`${1.9+(i%4)*0.35}s`,animationDelay:`${i*0.12}s`}}/>
          ))}
        </div>
      )}
      {phase<3&&<button type="button" className="pj-skip" onClick={e=>{e.stopPropagation();skip();}}>{t('reaction.skip')}</button>}

      <div className="pj-wrap">
        <div className="pj-tag"><span>{act?.icon}</span><span>{tl(act)} {t('reaction.recorded')}</span></div>

        <div className={`pj-panda-box${settled?' settled':''}`}>
          {props.top&&phase>=2&&<span className="pj-prop top" aria-hidden="true">{props.top}</span>}
          {props.l&&phase>=2&&<span className="pj-prop l" aria-hidden="true">{props.l}</span>}
          {props.r&&phase>=2&&<span className="pj-prop r" aria-hidden="true">{props.r}</span>}
          {imgStep<2?(
            <img
              src={PJ51_DIR+(imgStep===0?poseSrc:PJ51.normal)}
              className={`pj-panda${rx.big?' big':''} ${animCls}`}
              alt={t('alt.panjiro')}
              onError={()=>setImgStep(s=>s+1)}/>
          ):(
            <div className={`pj-emoji ${animCls}`} aria-hidden="true">🐼</div>
          )}
        </div>

        <div className="pj-lines">
          {phase>=2&&pjLines(rx).map((ln,i)=>(
            <div key={i} className={`pj-line${i>0?' sm':''}`} style={{animationDelay:`${i*0.34}s`}}>{ln}</div>
          ))}
        </div>

        {phase>=3&&(
          <>
            <div className="pj-msg-card">
              <div className="pj-msg-act"><span>💬</span><span>{t('reaction.fromPanjiro')}</span></div>
              <div className="pj-msg">{praise.msg}</div>
              {praise.memory&&<div className="pj-memory">🐼 {praise.memory}</div>}
              {rx.kind==='milestone'&&(
                <div className="pj-milestone">{t('reaction.milestone',{n:praise.streak})}</div>
              )}
              {roomNew.length>0&&(
                <div className="pj-room">
                  {/* 【v39修正】通知だけで終わらせず、増えた家具の名前をそのまま伝える */}
                  <div className="pj-room-t">{t('reaction.newFurn')}<br/>{roomNew.map(f=>`${f.icon} ${tl(f,'name')}`).join('・')}{t('reaction.newFurnGet')}<br/>{t('reaction.newFurnRoom')}</div>
                  <button type="button" className="pj-room-btn" onClick={e=>{e.stopPropagation();onRoom&&onRoom();}}>{t('reaction.goRoom')}</button>
                </div>
              )}
            </div>
            {/* 【v51.2】写真つきの記録なら、投稿すると写真も共有されることを伝える */}
            {!!(((state&&state.reports)||[]).find(r=>r.id===praise.reportId)||{}).photo&&(
              <div className="pj-photo-note">{t('sns.photoWillShare')}</div>
            )}
            <div className="pj-btns">
              <button className="pj-btn ghost" onClick={e=>{e.stopPropagation();onTL();}}>{t('reaction.postTL').split('\n').map((x,i)=><React.Fragment key={i}>{i>0&&<br/>}{x}</React.Fragment>)}</button>
              <button className="pj-btn main" onClick={e=>{e.stopPropagation();onHome();}}>{t('reaction.goHome')}</button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

/* ═══
   【v43】タイムライン — 実ユーザーの実投稿を表示する

   ・Supabaseの posts から新着順に取得（ダミー投稿は混ぜない）
   ・「みんな」＝全体 / 「フォロー中」＝フォローした人だけ
     将来「おすすめ」「地域」を足すときも、snsFetchTimeline に mode を増やして
     ここのタブに1つ足すだけで済む構造にしてある(§10)
   ・投稿ゼロ・未ログイン・通信失敗のどれでも真っ白にしない(§16 §17)
   ═══ */
const SNS_FEEDS=[
  {id:'all',      label:'みんな', label_en:'All'},
  {id:'following',label:'フォロー中', label_en:'Following'}
];

/* 通信中・空・エラーの共通表示。パンジローが一言そえる。 */
/* ═══ 【v50新規追加】リーガルリンク ═══
   プロフィール画面の下部に置く、小さなリンク群。
   公開ページは静的HTMLなので、新しいタブで開く。既存デザインは変えない。 */
function LegalLinks(){
  const item={fontSize:11.5,color:'#7aada0',textDecoration:'none',fontWeight:700,whiteSpace:'nowrap'};
  const link=(href,label)=>(
    <a key={href} href={href} target="_blank" rel="noopener noreferrer" style={item}>{label}</a>
  );
  return(
    <div style={{padding:'14px 2px 4px',borderTop:'1px solid #e6f2ee',marginTop:4}}>
      <div style={{fontSize:10.5,color:'#a0b8b0',fontWeight:800,marginBottom:9,letterSpacing:0.4}}>
        {t('legal.linksTitle')}
      </div>
      <div style={{display:'flex',flexWrap:'wrap',gap:'9px 16px'}}>
        {link(LEGAL_URLS.terms,t('legal.terms'))}
        {link(LEGAL_URLS.privacy,t('legal.privacy'))}
        {link(LEGAL_URLS.guidelines,t('legal.guidelines'))}
        {link(LEGAL_URLS.contact,t('legal.contact'))}
      </div>
    </div>
  );
}

/* ═══ 【v50新規追加】確認シート（共通） ═══
   ブロック確認・アカウント削除確認で使い回す。
   ワンタップで実行される導線は作らない（必ずこのシートを挟む）。 */
/* 【v51.5】確認シートは端末枠へ(z260>プロフ250) */
function SafetySheetLayerV50({children,onClose}){
  const a=useRef(null),[to,setTo]=useState(null);
  React.useLayoutEffect(()=>setTo(roomLayerTarget(a.current)),[]);
  return <><i ref={a} hidden/>{to&&ReactDOM.createPortal(<div className="overlay" style={{zIndex:260,position:to===document.body?'fixed':undefined}} onClick={e=>{e.stopPropagation();onClose();}}>{children}</div>,to)}</>;
}

function ConfirmSheetV50({title,body,confirmLabel,busyLabel,danger,busy,error,note,onConfirm,onClose}){
  return(
    <SafetySheetLayerV50 onClose={()=>{ if(!busy&&onClose)onClose(); }}>
      <div className="sheet" onClick={e=>e.stopPropagation()}>
        <div style={{fontSize:16,fontWeight:900,color:'#1a4038',marginBottom:8}}>{title}</div>
        <div style={{fontSize:13,color:'#5a7a72',lineHeight:1.8,marginBottom:14}}>{body}</div>
        {note&&<div style={{fontSize:11.5,color:'#8aa8a0',lineHeight:1.7,background:'#f0faf8',
                            borderRadius:12,padding:'10px 13px',marginBottom:12}}>{note}</div>}
        {error&&<div style={{fontSize:12,color:'#c2683f',lineHeight:1.7,background:'#fff5f0',
                             borderRadius:12,padding:'10px 13px',marginBottom:12}}>{error}</div>}
        <button type="button" className="btn" disabled={busy} onClick={onConfirm}
          style={{width:'100%',border:'none',borderRadius:14,padding:'13px',fontSize:14,fontWeight:900,
                  fontFamily:'inherit',cursor:busy?'default':'pointer',color:'#fff',marginBottom:9,
                  background:busy?'#c9bdb8':(danger?'#c2563f':'linear-gradient(135deg,#5DCBA8,#3da888)')}}>
          {busy?(busyLabel||t('legal.deleting')):confirmLabel}
        </button>
        <button type="button" className="btn-ghost" disabled={busy} onClick={onClose}>{t('common.cancel')}</button>
      </div>
    </SafetySheetLayerV50>
  );
}

/* ═══ 【v50新規追加】通報シート ═══
   投稿・コメントの両方から開く。理由は必須、補足は任意。
   通報の内容は運営だけが確認する（reportsはクライアントからSELECTできない）。 */
function ReportSheetV50({targetType,targetId,me,onClose,showToast}){
  const [reason,setReason]=useState(null);
  const [note,setNote]=useState('');
  const [busy,setBusy]=useState(false);
  const [err,setErr]=useState('');
  const send=async()=>{
    if(busy)return;
    if(!reason){setErr(t('legal.reportNeedReason'));return;}
    setBusy(true);setErr('');
    const r=await snsCreateReport(me,{targetType,targetId,reason,note});
    setBusy(false);
    if(r.error){setErr(r.error);return;}
    if(showToast)showToast(t('legal.reportDone'));
    onClose&&onClose();
  };
  return(
    <SafetySheetLayerV50 onClose={()=>{ if(!busy&&onClose)onClose(); }}>
      <div className="sheet" onClick={e=>e.stopPropagation()}>
        <div style={{fontSize:16,fontWeight:900,color:'#1a4038',marginBottom:5}}>{t('legal.reportTitle')}</div>
        <div style={{fontSize:12,color:'#7aada0',lineHeight:1.7,marginBottom:13}}>{t('legal.reportSub')}</div>
        <div style={{display:'flex',flexWrap:'wrap',gap:7,marginBottom:13}}>
          {REPORT_REASONS.map(r=>(
            <button key={r.id} type="button" onClick={()=>{setReason(r.id);setErr('');}}
              style={{border:'1.5px solid '+(reason===r.id?'#4DB89E':'#dceee8'),
                      background:reason===r.id?'#eafaf4':'#fff',
                      color:reason===r.id?'#2f8a72':'#6d8a83',
                      borderRadius:999,padding:'8px 13px',fontSize:12,fontWeight:800,
                      cursor:'pointer',fontFamily:'inherit'}}>{t(r.key)}</button>
          ))}
        </div>
        <textarea className="field" rows={3} maxLength={500}
          placeholder={t('legal.reportNotePh')} value={note}
          onChange={e=>setNote(e.target.value.slice(0,500))}
          style={{width:'100%',resize:'vertical',lineHeight:1.6,fontFamily:'inherit',marginBottom:10}}/>
        {err&&<div style={{fontSize:12,color:'#c2683f',lineHeight:1.7,marginBottom:10}}>{err}</div>}
        <button type="button" disabled={busy} onClick={send}
          style={{width:'100%',border:'none',borderRadius:14,padding:'13px',fontSize:14,fontWeight:900,
                  fontFamily:'inherit',cursor:busy?'default':'pointer',color:'#fff',marginBottom:9,
                  background:busy?'#bcd9cf':'linear-gradient(135deg,#5DCBA8,#3da888)'}}>
          {busy?t('legal.reportSending'):t('legal.reportSend')}
        </button>
        <button type="button" className="btn-ghost" disabled={busy} onClick={onClose}>{t('common.cancel')}</button>
      </div>
    </SafetySheetLayerV50>
  );
}

/* ═══ 【v50新規追加】投稿のメニュー（「…」） ═══
   既存の投稿カードの見た目を大きく変えないよう、ドロップダウンではなく
   下からのシートで開く。中身は「通報」と「ブロック」だけ。 */
function PostMenuSheetV50({onReport,onBlock,onClose,canBlock}){
  const row={width:'100%',background:'#fff',border:'1.5px solid #e6f2ee',borderRadius:14,
             padding:'13px 15px',fontSize:13.5,fontWeight:800,textAlign:'left',
             cursor:'pointer',fontFamily:'inherit',marginBottom:9,color:'#4a6860'};
  return(
    <SafetySheetLayerV50 onClose={onClose}>
      <div className="sheet" onClick={e=>e.stopPropagation()}>
        <button type="button" style={row} onClick={onReport}>🚩 {t('legal.report')}</button>
        {canBlock&&<button type="button" style={{...row,color:'#b9603f'}} onClick={onBlock}>🚫 {t('legal.block')}</button>}
        <button type="button" className="btn-ghost" onClick={onClose}>{t('common.cancel')}</button>
      </div>
    </SafetySheetLayerV50>
  );
}

/* ═══ 【v50新規追加】ブロックしたユーザーの解除画面 ═══
   プロフィール画面の下部から開く、必要最低限のUI。SNS全体の再設計はしない。 */
function BlockedUsersPanelV50({state,showToast}){
  const me=state&&state.auth;
  const [open,setOpen]=useState(false);
  const [status,setStatus]=useState('idle');
  const [rows,setRows]=useState([]);
  const [profiles,setProfiles]=useState({});
  const [busyId,setBusyId]=useState(null);
  const [err,setErr]=useState('');

  const load=async()=>{
    setStatus('loading');setErr('');
    const r=await snsFetchBlockedProfiles(me);
    if(r.error){setErr(r.error);setStatus('error');return;}
    setRows(r.data.rows||[]);setProfiles(r.data.profiles||{});setStatus('ready');
  };
  const toggleOpen=()=>{
    const next=!open;setOpen(next);
    if(next&&status==='idle')load();
  };
  const unblock=async(id)=>{
    if(busyId)return;
    setBusyId(id);
    const r=await snsSetBlock(me,id,false,state.user);
    setBusyId(null);
    if(r.error){setErr(r.error);return;}
    setRows(list=>list.filter(x=>x.blocked_id!==id));
    if(showToast)showToast(t('legal.unblockedToast'));
  };

  if(!me||me==='guest')return null;

  return(
    <div style={{marginTop:10}}>
      <button type="button" onClick={toggleOpen}
        style={{width:'100%',padding:'11px',borderRadius:14,border:'1.5px solid #dceee8',background:'#fff',
                color:'#7aada0',fontSize:12.5,fontWeight:700,cursor:'pointer',fontFamily:'inherit'}}>
        {open?t('legal.blockListClose'):t('legal.blockListOpen')}
      </button>
      {open&&(
        <div className="card" style={{marginTop:9}}>
          <div className="card-title">{t('legal.blockList')}</div>
          {status==='loading'&&<div style={{fontSize:12,color:'#a0b8b0'}}>{t('legal.blockListLoad')}</div>}
          {status==='error'&&<div style={{fontSize:12,color:'#c2683f'}}>{err}</div>}
          {status==='ready'&&rows.length===0&&(
            <div style={{fontSize:12,color:'#a0b8b0',lineHeight:1.7}}>{t('legal.blockListEmpty')}</div>
          )}
          {status==='ready'&&rows.map(r=>{
            const p=profiles[r.blocked_id];
            const nm=snsDisplayName(p,null);
            return(
              <div key={r.blocked_id} style={{display:'flex',alignItems:'center',gap:9,padding:'8px 0',
                                              borderTop:'1px solid #f0f7f5'}}>
                <SnsAvatar value={p&&p.avatar_url} className="avatar" style={{objectFit:'cover'}}
                  fallback={<div className="avatar" style={{background:snsColorOf(r.blocked_id)}}>{snsInitial(p,nm)}</div>}/>
                <div style={{flex:1,minWidth:0,fontSize:13,fontWeight:700,color:'#1a4038',
                             overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap'}}>{nm}</div>
                <button type="button" disabled={busyId===r.blocked_id} onClick={()=>unblock(r.blocked_id)}
                  style={{border:'1.5px solid #d0ede5',background:'#fff',color:'#4DB89E',borderRadius:999,
                          padding:'6px 13px',fontSize:11.5,fontWeight:800,cursor:'pointer',fontFamily:'inherit'}}>
                  {t('legal.unblock')}
                </button>
              </div>
            );
          })}
          {status==='ready'&&err&&<div style={{fontSize:11.5,color:'#c2683f',marginTop:8}}>{err}</div>}
        </div>
      )}
    </div>
  );
}

function SnsNotice({icon,title,sub,actionLabel,onAction}){
  return(
    <div className="card" style={{textAlign:'center',padding:'26px 18px'}}>
      <div style={{fontSize:34,marginBottom:8}}>{icon||'🐼'}</div>
      <div style={{fontSize:14,fontWeight:800,color:'#1a5044',marginBottom:6,lineHeight:1.6}}>{title}</div>
      {sub&&<div style={{fontSize:12,color:'#7aada0',lineHeight:1.7,marginBottom:actionLabel?14:0}}>{sub}</div>}
      {actionLabel&&onAction&&(
        <button type="button" onClick={onAction}
          style={{background:'#fff',color:'#4DB89E',border:'2px solid #d0ede5',borderRadius:14,
                  padding:'10px 20px',fontSize:13,fontWeight:800,cursor:'pointer',fontFamily:'inherit'}}>
          {actionLabel}
        </button>
      )}
    </div>
  );
}

/* 投稿づくり。競争を煽る表現・数字は出さない(§6 §15)。 */
function SnsComposer({state,onPosted,showToast}){
  const [body,setBody]=useState('');
  const [aid,setAid]=useState(null);
  const [busy,setBusy]=useState(false);
  const [err,setErr]=useState('');
  /* 【v51.2】写真（任意・1枚） */
  const [photo,setPhoto]=useState(null);          // {blob,previewUrl,w,h}
  const [photoBusy,setPhotoBusy]=useState(false);
  const fileRef=useRef(null);
  const busyRef=useRef(false);                    // 連打の瞬間でも二重送信しない
  useEffect(()=>()=>{ if(photo&&photo.previewUrl){ try{URL.revokeObjectURL(photo.previewUrl);}catch(e){} } },[photo]);
  const pickPhoto=async(e)=>{
    const file=e.target.files&&e.target.files[0];
    if(fileRef.current)fileRef.current.value='';
    if(!file)return;
    setErr('');setPhotoBusy(true);
    try{ setPhoto(await snsPrepareImageFromFile(file)); }
    catch(ex){ setErr((ex&&ex.message)||t('sns.photoLoadErr')); }
    finally{ setPhotoBusy(false); }
  };
  const uid=state&&state.auth;
  const send=async()=>{
    if(busy||busyRef.current||photoBusy)return;
    /* 【v50.1新規追加】連投防止。前回の投稿成功から10秒あける */
    if(snsCooldownLeft('post')>0){setErr(t('safety.tooFastPost'));return;}
    busyRef.current=true;
    setBusy(true);setErr('');
    const r=await snsCreatePost(uid,{body,activityType:aid,imageBlob:photo&&photo.blob},state.user);
    busyRef.current=false;
    setBusy(false);
    if(r.error){setErr(r.error);return;}
    snsMarkSent('post');   /* 【v50.1】成功したときだけ記録する */
    setBody('');setAid(null);setPhoto(null);
    if(showToast)showToast(t('sns.posted'));
    if(onPosted)onPosted(r.data);
  };
  return(
    <div className="card" style={{marginBottom:12}}>
      <div style={{fontSize:12.5,fontWeight:900,color:'#1a5044',marginBottom:8}}>{t('sns.composeTitle')}</div>
      <textarea className="field" rows={2} maxLength={SNS_POST_MAX}
        placeholder={t('sns.composePh')}
        value={body} onChange={e=>setBody(e.target.value)}
        style={{width:'100%',resize:'vertical',fontSize:13,lineHeight:1.6,fontFamily:'inherit'}}/>
      <div style={{display:'flex',flexWrap:'wrap',gap:6,margin:'9px 0 4px'}}>
        {ACTS.map(a=>(
          <button key={a.id} type="button" onClick={()=>setAid(aid===a.id?null:a.id)}
            style={{border:'1.5px solid '+(aid===a.id?'#4DB89E':'#dceee8'),
                    background:aid===a.id?'#eafaf4':'#fff',color:aid===a.id?'#2f8a72':'#6d8a83',
                    borderRadius:999,padding:'6px 11px',fontSize:11.5,fontWeight:800,
                    cursor:'pointer',fontFamily:'inherit'}}>
            {a.icon} {tl(a)}
          </button>
        ))}
      </div>
      {/* 【v51.2】写真（任意・1枚）。選ぶと小さなプレビューが出る */}
      <div className="sns-compose-photo">
        <input ref={fileRef} type="file" accept={SNS_IMG_ACCEPT} onChange={pickPhoto} style={{display:'none'}}/>
        {photo&&(
          <div className="sns-compose-thumb-wrap">
            <img src={photo.previewUrl} className="sns-compose-thumb" alt={t('alt.pickedPhoto')}/>
            <button type="button" className="sns-compose-thumb-x" aria-label={t('sns.photoRemove')}
              disabled={busy} onClick={()=>setPhoto(null)}>×</button>
          </div>
        )}
        <button type="button" className="sns-compose-photo-btn" disabled={busy||photoBusy}
          onClick={()=>fileRef.current&&fileRef.current.click()}>
          {photoBusy?t('sns.photoPreparing'):(photo?t('sns.photoChange'):t('sns.photoAdd'))}
        </button>
      </div>
      {err&&<div style={{fontSize:11.5,color:'#c2683f',marginTop:6}}>{err}</div>}
      <div style={{display:'flex',alignItems:'center',gap:10,marginTop:10}}>
        <div style={{flex:1,fontSize:10.5,color:'#a0b8b0'}}>{body.length}/{SNS_POST_MAX}</div>
        <button type="button" onClick={send} disabled={busy||photoBusy}
          style={{background:busy?'#bcd9cf':'linear-gradient(135deg,#5DCBA8,#3da888)',color:'#fff',border:'none',
                  borderRadius:999,padding:'9px 20px',fontSize:12.5,fontWeight:900,
                  cursor:busy?'default':'pointer',fontFamily:'inherit',
                  boxShadow:'0 4px 12px rgba(77,184,158,0.35)'}}>
          {busy?t('sns.posting'):t('sns.post')}
        </button>
      </div>
    </div>
  );
}

function TimelineScreen({state,setState,showToast,onOpenReport,onOpenUser,refreshSignal}){
  const uid=state&&state.auth;
  const [feed,setFeed]=useState('all');
  const [status,setStatus]=useState('loading'); // loading | ready | error | guest
  const [err,setErr]=useState('');
  const [feedData,setFeedData]=useState({posts:[],profiles:{},reactions:{},commentCounts:{}});
  const [reloadKey,setReloadKey]=useState(0);
  const aliveRef=useRef(true);
  useEffect(()=>()=>{aliveRef.current=false;},[]);

  useEffect(()=>{
    let alive=true;
    if(!uid||uid==='guest'){setStatus('guest');return;}
    setStatus('loading');
    snsFetchTimeline(uid,feed).then(r=>{
      if(!alive)return;
      if(r.error){setErr(r.error);setStatus('error');return;}
      setFeedData({posts:r.data.posts||[],profiles:r.data.profiles||{},
             reactions:r.data.reactions||{},commentCounts:r.data.commentCounts||{}});
      setStatus('ready');
    });
    return ()=>{alive=false;};
  },[uid,feed,reloadKey]);

  /* 【v51.2】記録から投稿できたら、「読みこみ中」を出さずに静かに読み直す */
  const seenSignalRef=useRef(refreshSignal);
  useEffect(()=>{
    if(refreshSignal===seenSignalRef.current)return;
    seenSignalRef.current=refreshSignal;
    if(!uid||uid==='guest')return;
    let alive=true;
    snsFetchTimeline(uid,feed).then(r=>{
      if(!alive||r.error)return;
      setFeedData({posts:r.data.posts||[],profiles:r.data.profiles||{},
             reactions:r.data.reactions||{},commentCounts:r.data.commentCounts||{}});
      setStatus('ready');
    });
    return ()=>{alive=false;};
  },[refreshSignal]);

  const reload=()=>setReloadKey(k=>k+1);
  /* 投稿直後は、通信を待たずに先頭へ差し込む（体感を軽くする） */
  const onPosted=(post)=>{
    if(!post)return;
    setFeedData(t=>({...t,posts:[post,...t.posts]}));
    setState&&setState(s=>({...s,snsPostCount:(s.snsPostCount||0)+1}));
  };

  return(
    <div className="fade-up">
      <PH msg={t('sns.title')} sub={t('sns.sub')} pct={75}/>

      {/* タブ（将来「おすすめ」「地域」を足せる） */}
      <div style={{display:'flex',gap:7,padding:'12px 13px 0'}}>
        {SNS_FEEDS.map(f=>(
          <button key={f.id} type="button" onClick={()=>setFeed(f.id)}
            style={{border:'1.5px solid '+(feed===f.id?'#4DB89E':'#dceee8'),
                    background:feed===f.id?'#eafaf4':'#fff',color:feed===f.id?'#2f8a72':'#7aada0',
                    borderRadius:999,padding:'7px 15px',fontSize:12,fontWeight:900,
                    cursor:'pointer',fontFamily:'inherit'}}>{tl(f)}</button>
        ))}
        <div style={{flex:1}}/>
        <button type="button" onClick={reload} aria-label={t('sns.reload')}
          style={{border:'1.5px solid #dceee8',background:'#fff',color:'#7aada0',borderRadius:999,
                  padding:'7px 12px',fontSize:12,fontWeight:900,cursor:'pointer',fontFamily:'inherit'}}>↻</button>
      </div>

      <div style={{padding:'12px 13px 0'}}>
        {status!=='guest'&&<SnsComposer state={state} onPosted={onPosted} showToast={showToast}/>}

        {status==='guest'&&(
          <SnsNotice icon="🐼" title={t('sns.needLogin')} sub={t('sns.needLoginSub')}/>
        )}
        {status==='loading'&&(
          <SnsNotice icon="🌿" title={t('sns.loading')} sub={t('sns.loadingSub')}/>
        )}
        {status==='error'&&(
          <SnsNotice icon="🐼" title={err||t('sns.loadErr')}
            sub={t('sns.loadErrSub')}
            actionLabel={t('sns.reloadAgain')} onAction={reload}/>
        )}
        {status==='ready'&&feedData.posts.length===0&&(
          feed==='following'
            ? <SnsNotice icon="🌱" title={t('sns.noFollowing')}
                sub={t('sns.noFollowingSub')}
                actionLabel={t('sns.seeAll')} onAction={()=>setFeed('all')}/>
            : <SnsNotice icon="🐼" title={t('sns.noPosts')}
                sub={t('sns.noPostsSubMe')}/>
        )}
      </div>

      {status==='ready'&&feedData.posts.length>0&&(
        <div style={{padding:'4px 0 0'}}>
          {feedData.posts.map(p=>(
            <SnsPostCard key={p.id} post={p} me={uid} state={state}
              author={feedData.profiles[p.user_id]}
              initialReactions={feedData.reactions[p.id]||{}}
              initialCommentCount={feedData.commentCounts[p.id]||0}
              onOpenUser={onOpenUser} showToast={showToast}
              onDeleted={()=>setFeedData(t=>({...t,posts:t.posts.filter(x=>x.id!==p.id)}))}/>
          ))}
          <div style={{textAlign:'center',padding:'14px',fontSize:11,color:'#a0c0b8'}}>{t('sns.end')}</div>
        </div>
      )}

      {/* 記録から投稿したい人向けの導線（既存の記録シートを開くだけ） */}
      {status==='ready'&&(
        <div style={{padding:'0 13px 8px'}}>
          <button type="button" onClick={()=>onOpenReport&&onOpenReport(true)}
            style={{width:'100%',background:'#fff',color:'#4DB89E',border:'2px solid #d0ede5',borderRadius:14,
                    padding:'12px',fontSize:13,fontWeight:800,cursor:'pointer',fontFamily:'inherit'}}>
            {t('sns.recordAndPost')}
          </button>
        </div>
      )}

      {snsDebugOn()&&<DevSnsDebug state={state} feed={feed} status={status} err={err} feedData={feedData}/>}
    </div>
  );
}

/* ═══ 【v51.2新規追加】投稿の写真 ═══
   署名URLはメモリのキャッシュを使い、無ければ1件だけ発行する。
   期限切れなどで読めなかったら1回だけURLを取り直し、それでもだめなら非表示にする。 */
function SnsPostImage({path}){
  const cached=()=>{ const c=SNS_IMG_URLS[path]; return (c&&c.exp>Date.now())?c.url:null; };
  const [url,setUrl]=useState(cached);
  const [failed,setFailed]=useState(false);
  const retriedRef=useRef(false);
  const aliveRef=useRef(true);
  useEffect(()=>{ aliveRef.current=true; return ()=>{aliveRef.current=false;}; },[]);
  const resolve=()=>{
    snsSignImagePaths([path]).then(()=>{
      if(!aliveRef.current)return;
      const u=cached();
      if(u)setUrl(u); else setFailed(true);
    });
  };
  useEffect(()=>{ if(!url&&!failed)resolve(); },[path]);
  if(failed||!SNS_IMG_PATH_RE.test(path||''))return null;
  if(!url)return <div className="sns-post-photo-wrap loading" aria-hidden="true"/>;
  return(
    <div className="sns-post-photo-wrap">
      <img className="sns-post-photo" src={url} alt={t('sns.photoAlt')} loading="lazy" decoding="async"
        onError={()=>{
          if(retriedRef.current){setFailed(true);return;}
          retriedRef.current=true;
          delete SNS_IMG_URLS[path];
          setUrl(null);
          resolve();
        }}/>
    </div>
  );
}

/* ═══ 【v43】投稿カード（実データ版） ═══ */
function SnsPostCard({post,me,state,author,initialReactions,initialCommentCount,onOpenUser,showToast,onDeleted}){
  const act=ACTS.find(x=>x.id===post.activity_type);
  const isMine=post.user_id===me;
  const [rx,setRx]=useState(initialReactions||{});
  const [busyType,setBusyType]=useState(null);
  const [open,setOpen]=useState(false);
  const [cmts,setCmts]=useState(null);        // null=未取得
  const [cmtProfiles,setCmtProfiles]=useState({});
  const [cmtCount,setCmtCount]=useState(initialCommentCount||0);
  const [inp,setInp]=useState('');
  const [msg,setMsg]=useState('');
  const [err,setErr]=useState('');
  const [cmtErr,setCmtErr]=useState('');
  /* 【v50新規追加】通報・ブロックの画面状態（既存stateは変更していない） */
  const [menuOpen,setMenuOpen]=useState(false);
  const [reportTarget,setReportTarget]=useState(null); // {type,id} or null
  const [blockAsk,setBlockAsk]=useState(false);
  const [blockBusy,setBlockBusy]=useState(false);
  const [blockErr,setBlockErr]=useState('');

  const name=snsDisplayName(author,isMine?(state.user&&state.user.name):null);
  /* 【v51.4.7】他人の画像は Storage から権限つきで取得（取得不可なら既定アイコン）。本人は端末の画像を優先 */
  const avatar=useAvatarSrc((author&&author.avatar_url)||(isMine&&state.user&&state.user.avatarUrl)||null,
                            isMine?selfAvatarLocal(state.user):null);

  const toggle=async(r)=>{
    if(busyType)return;
    const cur=rx[r.key]||{count:0,mine:false};
    const turnOn=!cur.mine;
    setBusyType(r.key);
    // 先に画面へ反映して、失敗したら戻す（連打しても数が二重に増えない）
    setRx(m=>({...m,[r.key]:{count:Math.max(0,cur.count+(turnOn?1:-1)),mine:turnOn}}));
    const res=await snsToggleReaction(me,post.id,r.key,turnOn,state.user);
    setBusyType(null);
    if(res.error){ setRx(m=>({...m,[r.key]:cur})); setErr(res.error); setTimeout(()=>setErr(''),2600); return; }
    if(turnOn){ setMsg(tl(r,'line')); setTimeout(()=>setMsg(''),2200); }   /* 【v50.2】日英対応 */
  };

  const openComments=async()=>{
    const next=!open; setOpen(next);
    if(next&&cmts===null){
      const r=await snsFetchComments(me,post.id);
      if(r.error){setCmtErr(r.error);setCmts([]);return;}
      setCmts(r.data.comments); setCmtProfiles(r.data.profiles); setCmtCount(r.data.comments.length);
    }
  };
  const sendComment=async()=>{
    /* 【v49】ローカル変数名 t が i18n の t() と衝突するため txt へ改名（処理は同一） */
    const txt=inp.trim(); if(!txt)return;
    /* 【v50.1新規追加】連投防止。前回のコメント成功から5秒あける */
    if(snsCooldownLeft('comment')>0){setCmtErr(t('safety.tooFastComment'));return;}
    setCmtErr('');
    const r=await snsAddComment(me,post.id,txt,state.user);
    if(r.error){setCmtErr(r.error);return;}
    snsMarkSent('comment');   /* 【v50.1】成功したときだけ記録する */
    setCmts(list=>[...(list||[]),r.data]);
    setCmtProfiles(m=>({...m,[me]:m[me]||{id:me,nickname:(state.user&&state.user.name)||'',avatar_url:(state.user&&state.user.avatarUrl)||null}}));
    setCmtCount(c=>c+1); setInp('');
    if(showToast)showToast(t('sns.cheered'));
  };
  const removePost=async()=>{
    const r=await snsSoftDeletePost(me,post.id,post.image_path);   /* 【v51.2】写真も削除 */
    if(r.error){setErr(r.error);return;}
    if(showToast)showToast(t('sns.deleted'));
    onDeleted&&onDeleted();
  };

  /* 【v50新規追加】ブロックの実行。成功したら、この投稿は自分の画面から消える。 */
  const doBlock=async()=>{
    if(blockBusy)return;
    setBlockBusy(true);setBlockErr('');
    const r=await snsSetBlock(me,post.user_id,true,state.user);
    setBlockBusy(false);
    if(r.error){setBlockErr(r.error);return;}
    setBlockAsk(false);
    if(showToast)showToast(t('legal.blockedToast'));
    onDeleted&&onDeleted();   // 一覧から取り除く（再読み込みでも消えたままになる）
  };

  const total=Object.keys(rx).reduce((n,k)=>n+((rx[k]&&rx[k].count)||0),0);
  return(
    <div className="post">
      <div className="post-head">
        <button type="button" onClick={()=>onOpenUser&&onOpenUser(post.user_id)}
          aria-label={name+t('sns.ofProfile')}
          style={{background:'none',border:0,padding:0,cursor:'pointer',display:'flex',alignItems:'center',gap:9,flex:1,minWidth:0,textAlign:'left',fontFamily:'inherit'}}>
          {avatar
            ?<img src={avatar} className="avatar" style={{objectFit:'cover'}} alt=""/>
            :<div className="avatar" style={{background:snsColorOf(post.user_id)}}>{snsInitial(author,name)}</div>}
          <div style={{flex:1,minWidth:0}}>
            <div className="post-name">{name}{isMine&&<span style={{color:'#4DB89E',fontSize:10,marginLeft:4}}>{t('sns.me')}</span>}</div>
            <div className="post-sub">{snsTimeText(post.created_at)}</div>
          </div>
        </button>
        {act&&<span className="act-tag">{act.icon} {tl(act)}</span>}
        {/* 【v50新規追加】通報・ブロックのメニュー。自分の投稿には出さない */}
        {!isMine&&me&&me!=='guest'&&(
          <button type="button" onClick={()=>setMenuOpen(true)} aria-label={t('legal.menuAria')}
            style={{background:'none',border:0,padding:'2px 4px',marginLeft:6,cursor:'pointer',
                    color:'#b0c8c0',fontSize:16,lineHeight:1,fontFamily:'inherit',flexShrink:0}}>…</button>
        )}
      </div>

      {post.body&&<div className="post-body">{post.body}</div>}
      {/* 【v51.2】写真つき投稿だけ表示。読めなかったら何も出さない（カードは崩さない） */}
      {post.image_path&&<SnsPostImage key={post.image_path} path={post.image_path}/>}

      <div className="reaction-panel">
        <div className="reaction-title">{t('sns.reactions')} {total>0&&<span>{total}</span>}</div>
        <div className="yuru-reactions">
          {YURU_REACTIONS.map(r=>{
            const c=rx[r.key]||{count:0,mine:false};
            return(
              <button key={r.key} type="button" title={tl(r,'line')}
                className={`yuru-reaction ${c.mine?'active':''}`} onClick={()=>toggle(r)}>
                <span className="reaction-emoji">{r.emoji}</span>
                <span className="reaction-label">{tl(r)}{c.count>0?` ${c.count}`:''}</span>
              </button>
            );
          })}
        </div>
        {msg&&<div className="reaction-bubble">🐼 {msg}</div>}
        {err&&<div className="reaction-mini" style={{color:'#c2683f'}}>{err}</div>}
      </div>

      <div className="post-foot">
        <button type="button" onClick={openComments}>{t('sns.commentsBtn')}{cmtCount>0?` ${cmtCount}`:''}</button>
        {isMine&&<button type="button" onClick={removePost} style={{marginLeft:'auto',color:'#b98a7a'}}>{t('sns.delete')}</button>}
      </div>

      {open&&(
        <div style={{marginTop:7}}>
          {cmts===null&&<div style={{fontSize:11.5,color:'#a0b8b0',padding:'6px 0'}}>{t('sns.loading')}</div>}
          {cmts&&cmts.length===0&&!cmtErr&&(
            <div style={{fontSize:11.5,color:'#a0b8b0',padding:'6px 0'}}>{t('sns.noComments')}</div>
          )}
          {(cmts||[]).map(c=>(
            <div key={c.id} style={{fontSize:12,color:'#4a6860',padding:'5px 0',borderTop:'1px solid #f0f7f5'}}>
              <button type="button" onClick={()=>onOpenUser&&onOpenUser(c.user_id)}
                style={{background:'none',border:0,padding:0,marginRight:5,cursor:'pointer',fontFamily:'inherit',
                        color:'#1a4038',fontWeight:800,fontSize:12}}>
                {snsDisplayName(cmtProfiles[c.user_id],c.user_id===me?(state.user&&state.user.name):null)}
              </button>
              {c.body}
              {/* 【v50新規追加】コメントの通報。自分のコメントには出さない */}
              {c.user_id!==me&&me&&me!=='guest'&&(
                <button type="button" onClick={()=>setReportTarget({type:'comment',id:c.id})}
                  style={{background:'none',border:0,padding:'0 0 0 6px',cursor:'pointer',fontFamily:'inherit',
                          color:'#c0d4ce',fontWeight:700,fontSize:10.5}}>{t('legal.reportComment')}</button>
              )}
            </div>
          ))}
          {cmtErr&&<div style={{fontSize:11.5,color:'#c2683f',padding:'6px 0'}}>{cmtErr}</div>}
          <div style={{display:'flex',gap:7,marginTop:9,paddingTop:7,borderTop:'1px solid #f0f7f5'}}>
            <input className="field" style={{flex:1,padding:'7px 11px',fontSize:12}} placeholder={t('sns.commentPh')}
              value={inp} onChange={e=>setInp(e.target.value)}
              onKeyDown={e=>e.key==='Enter'&&sendComment()} maxLength={SNS_COMMENT_MAX}/>
            <button type="button" onClick={sendComment}
              style={{color:'#4DB89E',fontWeight:700,fontSize:13,background:'none',border:'none',cursor:'pointer',fontFamily:'inherit'}}>{t('sns.send')}</button>
          </div>
        </div>
      )}

      {/* 【v50新規追加】メニュー／通報／ブロック確認 */}
      {menuOpen&&(
        <PostMenuSheetV50 canBlock={!isMine}
          onReport={()=>{setMenuOpen(false);setReportTarget({type:'post',id:post.id});}}
          onBlock={()=>{setMenuOpen(false);setBlockErr('');setBlockAsk(true);}}
          onClose={()=>setMenuOpen(false)}/>
      )}
      {reportTarget&&(
        <ReportSheetV50 targetType={reportTarget.type} targetId={reportTarget.id} me={me}
          showToast={showToast} onClose={()=>setReportTarget(null)}/>
      )}
      {blockAsk&&(
        <ConfirmSheetV50
          title={t('legal.blockTitle')}
          body={t('legal.blockBody',{name})}
          confirmLabel={t('legal.blockDo')} busyLabel={t('common.sending')}
          danger busy={blockBusy} error={blockErr}
          onConfirm={doBlock} onClose={()=>{ if(!blockBusy)setBlockAsk(false); }}/>
      )}
    </div>
  );
}

/* ═══ 【v43】ほかの人のプロフィール ═══
   タイムラインでアイコン／名前をタップすると開く。
   フォロワー数を大きく見せたり、ランキングを出したりはしない(§15)。 */
function SnsUserScreen({userId,state,onClose,onOpenUser,showToast}){
  const me=state&&state.auth;
  const isMe=userId===me;
  const [status,setStatus]=useState('loading');
  const [err,setErr]=useState('');
  const [prof,setProf]=useState(null);
  const [counts,setCounts]=useState({posts:0,following:0,followers:0});
  const [following,setFollowing]=useState(false);
  const [followBusy,setFollowBusy]=useState(false);
  const [feedData,setFeedData]=useState({posts:[],profiles:{},reactions:{},commentCounts:{}});
  const [reloadKey,setReloadKey]=useState(0);
  /* 【v50新規追加】ブロック状態 */
  const [blocked,setBlocked]=useState(()=>snsIsBlockedId(userId));
  const [reportUserOpen,setReportUserOpen]=useState(false);
  const [blockAsk,setBlockAsk]=useState(false);
  const [blockBusy,setBlockBusy]=useState(false);
  const [blockErr,setBlockErr]=useState('');

  useEffect(()=>{
    let alive=true; setStatus('loading');
    Promise.all([
      snsFetchProfile(me,userId),
      snsFetchUserCounts(me,userId),
      snsFetchUserPosts(me,userId),
      isMe?Promise.resolve({data:false,error:null}):snsIsFollowing(me,userId)
    ]).then(([p,c,posts,f])=>{
      if(!alive)return;
      const bad=p.error||c.error||posts.error;
      if(bad){setErr(bad);setStatus('error');return;}
      setProf(p.data); setCounts(c.data);
      setFeedData({posts:posts.data.posts||[],profiles:posts.data.profiles||{},
             reactions:posts.data.reactions||{},commentCounts:posts.data.commentCounts||{}});
      setFollowing(!!f.data); setStatus('ready');
    });
    /* 【v50】最新のブロック状態を読み直す（他画面でブロックした直後にも合う） */
    snsLoadBlocks(me).then(()=>{ if(alive)setBlocked(snsIsBlockedId(userId)); });
    return ()=>{alive=false;};
  },[userId,me,reloadKey]);

  /* 【v50新規追加】ブロックの実行・解除 */
  const doSetBlock=async(on)=>{
    if(blockBusy||isMe)return;
    setBlockBusy(true);setBlockErr('');
    const r=await snsSetBlock(me,userId,on,state.user);
    setBlockBusy(false);
    if(r.error){setBlockErr(r.error);return;}
    setBlocked(on);
    setBlockAsk(false);
    if(on){ setFollowing(false); }
    if(showToast)showToast(on?t('legal.blockedToast'):t('legal.unblockedToast'));
  };

  const toggleFollow=async()=>{
    if(followBusy||isMe)return;
    setFollowBusy(true);
    const next=!following;
    setFollowing(next);
    setCounts(c=>({...c,followers:Math.max(0,c.followers+(next?1:-1))}));
    const r=await snsSetFollow(me,userId,next,state.user);
    setFollowBusy(false);
    if(r.error){
      setFollowing(!next);
      setCounts(c=>({...c,followers:Math.max(0,c.followers+(next?-1:1))}));
      setErr(r.error); setTimeout(()=>setErr(''),2600);
      return;
    }
    if(showToast)showToast(next?t('sns.followed'):t('sns.unfollowed'));
  };

  const name=snsDisplayName(prof,isMe?(state.user&&state.user.name):null);
  /* 【v51.4.7】他人の画像は Storage から権限つきで取得（取得不可なら既定アイコン）。本人は端末の画像を優先 */
  const avatar=useAvatarSrc((prof&&prof.avatar_url)||(isMe&&state.user&&state.user.avatarUrl)||null,
                            isMe?selfAvatarLocal(state.user):null);

  return(
    <div className="room-full-view">
      <div className="room-full-head">
        <button type="button" className="room-full-back" onClick={onClose}>{t('sns.back')}</button>
        <div className="room-full-title">{t('sns.profile')}</div>
        <div style={{width:104,flexShrink:0}}/>
      </div>
      <div className="room-full-body">
        {status==='loading'&&<SnsNotice icon="🌿" title={t('sns.loading')}/>}
        {status==='error'&&(
          <SnsNotice icon="🐼" title={err||t('sns.loadErr')} sub={t('sns.loadErrSub')}
            actionLabel={t('sns.reloadAgain')} onAction={()=>setReloadKey(k=>k+1)}/>
        )}
        {status==='ready'&&(
          <>
            <div className="card" style={{textAlign:'center'}}>
              {avatar
                ?<img src={avatar} alt="" style={{width:76,height:76,borderRadius:'50%',objectFit:'cover',margin:'0 auto 8px',display:'block'}}/>
                :<div style={{width:76,height:76,borderRadius:'50%',margin:'0 auto 8px',background:snsColorOf(userId),
                              color:'#fff',fontSize:30,fontWeight:900,display:'flex',alignItems:'center',justifyContent:'center'}}>
                    {snsInitial(prof,name)}
                 </div>}
              <div style={{fontSize:16,fontWeight:900,color:'#1a4038'}}>{name}</div>
              {prof&&prof.region&&<div style={{fontSize:11.5,color:'#7aada0',marginTop:3}}>📍 {prof.region}</div>}
              {prof&&(prof.intro||prof.hitokoto)&&(
                <div style={{fontSize:12.5,color:'#4a6860',lineHeight:1.7,marginTop:9,whiteSpace:'pre-wrap',textAlign:'left'}}>
                  {prof.intro||prof.hitokoto}
                </div>
              )}
              <div style={{display:'flex',justifyContent:'center',gap:22,marginTop:14}}>
                {[[t('sns.posts'),counts.posts],[t('sns.following'),counts.following],[t('sns.followers'),counts.followers]].map(([l,v])=>(
                  <div key={l} style={{textAlign:'center'}}>
                    <div style={{fontSize:15,fontWeight:900,color:'#2f8a72'}}>{v}</div>
                    <div style={{fontSize:10.5,color:'#a0b8b0',marginTop:1}}>{l}</div>
                  </div>
                ))}
              </div>
              {!isMe&&(
                <button type="button" onClick={toggleFollow} disabled={followBusy}
                  style={{marginTop:14,width:'100%',borderRadius:14,padding:'11px',fontSize:13,fontWeight:900,
                          cursor:followBusy?'default':'pointer',fontFamily:'inherit',
                          border:following?'2px solid #d0ede5':'none',
                          background:following?'#fff':'linear-gradient(135deg,#5DCBA8,#3da888)',
                          color:following?'#4DB89E':'#fff'}}>
                  {following?t('sns.unfollow'):t('sns.follow')}
                </button>
              )}
              {isMe&&<div style={{marginTop:12,fontSize:11.5,color:'#a0b8b0'}}>{t('sns.selfProfile')}</div>}
              {/* 【v50新規追加】ブロック / 解除。控えめな見た目にする */}
              {!isMe&&me&&me!=='guest'&&(
                <button type="button" disabled={blockBusy}
                  onClick={()=>{ if(blocked)doSetBlock(false); else {setBlockErr('');setBlockAsk(true);} }}
                  style={{marginTop:9,width:'100%',borderRadius:14,padding:'10px',fontSize:12,fontWeight:800,
                          cursor:blockBusy?'default':'pointer',fontFamily:'inherit',
                          border:'1.5px solid #ecdcd4',background:'#fff',color:'#b9603f'}}>
                  {blocked?t('legal.unblock'):t('legal.block')}
                </button>
              )}
              {!isMe&&me&&me!=='guest'&&(
                <button type="button" onClick={()=>setReportUserOpen(true)}
                  style={{marginTop:9,width:'100%',borderRadius:14,padding:'10px',fontSize:12,fontWeight:800,
                          cursor:'pointer',fontFamily:'inherit',
                          border:'1.5px solid #ecdcd4',background:'#fff',color:'#b9603f'}}>
                  🚩 {t('legal.reportUser')}
                </button>
              )}
              {blockErr&&<div style={{fontSize:11.5,color:'#c2683f',marginTop:8}}>{blockErr}</div>}
              {err&&<div style={{fontSize:11.5,color:'#c2683f',marginTop:8}}>{err}</div>}
            </div>

            {blocked
              ?<SnsNotice icon="🚫" title={t('legal.blockedUser')} sub={t('legal.blockedHidden')}/>
              :feedData.posts.length===0
              ?<SnsNotice icon="🌱" title={t('sns.noPosts')} sub={isMe?t('sns.noPostsSubSelf'):t('sns.noPostsSubOther')}/>
              :feedData.posts.map(p=>(
                <SnsPostCard key={p.id} post={p} me={me} state={state}
                  author={feedData.profiles[p.user_id]||prof}
                  initialReactions={feedData.reactions[p.id]||{}}
                  initialCommentCount={feedData.commentCounts[p.id]||0}
                  onOpenUser={onOpenUser} showToast={showToast}
                  onDeleted={()=>setFeedData(t=>({...t,posts:t.posts.filter(x=>x.id!==p.id)}))}/>
              ))}
            <div style={{height:24}}/>
          </>
        )}
      </div>
      {reportUserOpen&&(
        <ReportSheetV50 targetType="user" targetId={userId} me={me}
          showToast={showToast} onClose={()=>setReportUserOpen(false)}/>
      )}
      {/* 【v50新規追加】ブロック確認 */}
      {blockAsk&&(
        <ConfirmSheetV50
          title={t('legal.blockTitle')}
          body={t('legal.blockBody',{name})}
          confirmLabel={t('legal.blockDo')} busyLabel={t('common.sending')}
          danger busy={blockBusy} error={blockErr}
          onConfirm={()=>doSetBlock(true)} onClose={()=>{ if(!blockBusy)setBlockAsk(false); }}/>
      )}
    </div>
  );
}

/* ═══ 【開発用】?debug=sns ═══
   本番UIには一切表示しない。URLに ?debug=sns を付けたときだけ出る。
   v42までのダミー投稿も、ここでだけ見られるようにしてある。 */
function DevSnsDebug({state,feed,status,err,feedData}){
  const uid=(state&&state.auth)||'(未ログイン)';
  const lines=[
    'uid: '+uid,
    'supabase: '+(supabaseClient?'接続あり':'なし'),
    'feed: '+feed+' / status: '+status,
    'posts: '+((feedData&&feedData.posts&&feedData.posts.length)||0)+' / authors: '+Object.keys((feedData&&feedData.profiles)||{}).length,
    'reactions付き投稿: '+Object.keys((feedData&&feedData.reactions)||{}).length,
    'error: '+(err||'(なし)')
  ].join('\n');
  return(
    <div style={{padding:'0 13px 12px'}}>
      <div className="room-debug" style={{position:'static',whiteSpace:'pre-wrap'}}>{lines}</div>
      <div className="card" style={{marginTop:8}}>
        <div style={{fontSize:11.5,fontWeight:900,color:'#8a7a5a',marginBottom:6}}>
          開発用デモ投稿（v42までのダミー。本番タイムラインには出ません）
        </div>
        {DEV_SAMPLE_POSTS.map(p=>{
          const u=DEV_SAMPLE_USERS.find(x=>x.id===p.uid);
          const a=ACTS.find(x=>x.id===p.aid);
          return(
            <div key={p.id} style={{fontSize:11.5,color:'#6d8a83',padding:'5px 0',borderTop:'1px solid #f0f7f5'}}>
              <strong style={{color:'#1a4038'}}>{u&&u.name}</strong> {a&&a.icon} {p.note}
            </div>
          );
        })}
      </div>
    </div>
  );
}

function WeeklyScreen({state,streak,pct}){
  const [mode,setMode]=useState('week');
  const [monthOffset,setMonthOffset]=useState(0);
  // 【v36改善】月別記録の「すべて見る」開閉状態（新しい画面は追加しない）
  const [showAllMonth,setShowAllMonth]=useState(false);

  /* ── 7日間・1年のグラフ用データ（従来ロジックのまま維持） ──
     1か月は「今日から過去31日」ではなく暦カレンダーで描くため、ここでは作らない */
  const days=[];
  if(mode!=='month'){
    const span=mode==='week'?7:365;
    for(let i=span-1;i>=0;i--){
      const d=new Date();d.setDate(d.getDate()-i);d.setHours(0,0,0,0);
      const k=dk(d);const cnt=state.reports.filter(r=>dk(r.ts)===k).length;
      days.push({k,cnt,done:cnt>0,lbl:mode==='week'?t('week.dows')[d.getDay()]:d.getDate(),isToday:i===0});
    }
  }
  const maxC=Math.max(1,...days.map(d=>d.cnt));
  const bd={};state.reports.forEach(r=>{bd[r.aid]=(bd[r.aid]||0)+1});
  const bl=Object.entries(bd).sort((a,b)=>b[1]-a[1]).map(([id,cnt])=>({...ACTS.find(a=>a.id===id),cnt}));
  let comeback=0;for(let i=1;i<state.reports.length;i++){if((state.reports[i].ts-state.reports[i-1].ts)/86400000>=7)comeback++;}

  /* ── 表示中の年月（上部カレンダーと下部アルバムで共通） ── */
  const ms=monthActivitySummary(state.reports,monthOffset);
  const monthRows=state.reports.filter(r=>monthKey(r.ts)===`${ms.year}-${String(ms.month).padStart(2,'0')}`).sort((a,b)=>b.ts-a.ts);
  const mem=memoryCard(state);

  /* ── 月間カレンダーの組み立て（日曜始まり・7列） ── */
  const monthCounts={};                                   // 日付ごとの記録件数
  monthRows.forEach(r=>{const dd=new Date(r.ts).getDate();monthCounts[dd]=(monthCounts[dd]||0)+1;});
  const firstDow=new Date(ms.year,ms.month-1,1).getDay(); // その月の1日の曜日（0=日）
  const lastDate=new Date(ms.year,ms.month,0).getDate();  // その月の末日
  const calCells=[];
  for(let i=0;i<firstDow;i++)calCells.push(null);         // 月初の空きマス
  for(let d=1;d<=lastDate;d++)calCells.push(d);
  while(calCells.length%7!==0)calCells.push(null);        // 月末の空きマス（行を揃える）
  const nowD=new Date();
  const isThisMonth=nowD.getFullYear()===ms.year&&(nowD.getMonth()+1)===ms.month;
  const todayDate=nowD.getDate();

  /* ── 年月ナビゲーション（未来月へは移動不可・最古の記録月まで選択可能） ── */
  const curY=nowD.getFullYear(),curM=nowD.getMonth();
  let minOffset=0;
  if(state.reports.length){
    const oldest=new Date(Math.min(...state.reports.map(r=>r.ts)));
    minOffset=Math.min(0,(oldest.getFullYear()-curY)*12+(oldest.getMonth()-curM));
  }
  const monthOptions=[];
  for(let o=0;o>=minOffset;o--){const t2=new Date(curY,curM+o,1);monthOptions.push({v:o,label:t('week.ym',{y:t2.getFullYear(),m:ytMonthName(t2.getMonth())})});}
  const goMonth=(o)=>{setMonthOffset(Math.max(minOffset,Math.min(0,o)));setShowAllMonth(false);};
  const monthNav=(
    <div className="month-nav">
      <button className="mini-btn" onClick={()=>goMonth(monthOffset-1)} disabled={monthOffset<=minOffset}>{t('week.prevMonth')}</button>
      <select className="month-select" value={monthOffset} onChange={e=>goMonth(Number(e.target.value))} aria-label={t('week.pickMonth')}>
        {monthOptions.map(o=><option key={o.v} value={o.v}>{o.label}</option>)}
      </select>
      <button className="mini-btn" onClick={()=>goMonth(monthOffset+1)} disabled={monthOffset>=0}>{t('week.nextMonth')}</button>
      {monthOffset!==0&&<button className="mini-btn month-today-btn" onClick={()=>goMonth(0)}>{t('week.thisMonth')}</button>}
    </div>
  );

  const doneDays=mode==='month'?ms.days:days.filter(d=>d.done).length;

  return(
    <div className="fade-up">
      <PH msg={t('week.title')} sub={t('week.sub')} pct={pct}/>
      <div style={{padding:'10px 13px 0'}}>
        <div className="period-tabs">
          {[
            ['week',t('week.t7')],
            ['month',t('week.t1m')],
            ['year',t('week.t1y')]
          ].map(([id,label])=><button key={id} className={mode===id?'active':''} onClick={()=>setMode(id)}>{label}</button>)}
        </div>
      </div>
      <div style={{padding:'0 0 0'}}>
        <div className="card">
          <div className="card-title">📅 {mode==='week'?t('week.past7'):mode==='month'?t('week.ym',{y:ms.year,m:ytMonthName(ms.month-1)}):t('week.past1y')}</div>
          {mode==='month'&&monthNav}
          <div style={{display:'flex',alignItems:'baseline',gap:8,marginBottom:11}}><span style={{fontSize:36,fontWeight:800,color:'#4DB89E'}}>{doneDays}</span><span style={{fontSize:14,color:'#7aada0'}}>{t('week.daysMoved')}</span></div>
          {mode==='month'?(
            /* 【v36改善】暦どおりの月間カレンダー（日〜土の7列） */
            <div className="month-cal">
              <div className="cal-dow-row">
                {t('week.dowList').split(',').map((w,i)=><div key={w} className={`cal-dow${i===0?' sun':i===6?' sat':''}`}>{w}</div>)}
              </div>
              <div className="cal-grid">
                {calCells.map((d,i)=>{
                  if(d===null)return <div key={`e${i}`} className="cal-cell empty"/>;
                  const c=monthCounts[d]||0;
                  const isToday=isThisMonth&&d===todayDate;
                  return(
                    <div key={d} className={`cal-cell${c>0?' done':''}${isToday?' today':''}`} title={t('week.calTitle',{y:ms.year,m:ytMonthName(ms.month-1),d:d,extra:(c>0?t('week.calExtra',{n:c}):'')})}>
                      <span className="cal-num">{d}</span>
                      {c===1&&<span className="cal-dot"/>}
                      {c>1&&<span className="cal-cnt">{c}</span>}
                    </div>
                  );
                })}
              </div>
            </div>
          ):(
            <div className={mode==='year'?'year-heatmap':'week-bars'}>
              {days.map((d,i)=> mode==='week'?(
                <div key={d.k} style={{flex:1,display:'flex',flexDirection:'column',alignItems:'center',gap:3}}>
                  <div style={{width:'100%',borderRadius:'6px 6px 0 0',height:`${d.done?(d.cnt/maxC)*66+13:5}px`,background:d.done?(d.isToday?'#4DB89E':'#8dd8c0'):'#dceee8',transition:'height 0.5s ease'}}/>
                  <div style={{fontSize:10,color:d.isToday?'#4DB89E':'#a0b8b0',fontWeight:d.isToday?700:500}}>{d.lbl}</div>
                </div>
              ):(
                <div key={d.k} title={d.k} className={`heat-dot ${d.done?'done':''} ${d.isToday?'today':''}`}></div>
              ))}
            </div>
          )}
        </div>
        <div className="card memory-card">
          <div className="card-title">{t('week.nostalgia')}</div>
          <div className="memory-hero">
            <div><div className="memory-tag">{mem.tag}</div><div className="memory-title">{mem.title}</div><div className="memory-body">{mem.body}</div></div>
            <div className="memory-panda">📖</div>
          </div>
        </div>
        <div className="card">
          {/* 【v36調整】年月ナビは月間カレンダーカード側の1か所のみ。ここは見出しだけ表示（monthOffsetで連動） */}
          <div className="card-title" style={{marginBottom:4}}>🗓 {t('week.monthRecords',{y:ms.year,m:ytMonthName(ms.month-1)})}</div>
          <div style={{fontSize:12,color:'#7aada0',marginBottom:10}}>{t('week.movedDays',{n:ms.days,top:ms.top})}</div>
          {monthRows.length===0?(
            <div style={{fontSize:12,color:'#9bb8b0',lineHeight:1.7,background:'#f8fffc',borderRadius:14,padding:12}}>{t('week.noMonth')}</div>
          ):(
            <>
              {(showAllMonth?monthRows:monthRows.slice(0,8)).map(r=>{const a=ACTS.find(x=>x.id===r.aid);return(
                <div key={r.id} className="rec-row">
                  <div><div style={{fontSize:13,fontWeight:700,color:'#1a3030'}}>{a?.icon} {tl(a)}</div>{r.note&&<div style={{fontSize:11,color:'#a0b8b0',marginTop:1}}>{r.note}</div>}{r.photo&&<div className="rec-photo-mark">{t('home.photoMark')}</div>}</div>
                  {r.photo&&<img src={r.photo.dataUrl} className="rec-thumb" alt={t('alt.recPhoto')}/>}
                  <span className="rec-tag">{fmtDateJP(r.ts)}</span>
                </div>
              );})}
              {monthRows.length>8&&(
                <button className="month-more-btn" onClick={()=>setShowAllMonth(v=>!v)}>
                  {showAllMonth?t('week.close'):t('week.showAll',{n:monthRows.length})}
                </button>
              )}
            </>
          )}
        </div>
        {bl.length>0&&(
          <div className="card">
            <div className="card-title">{t('week.breakdown')}</div>
            {bl.map(b=>{const p=Math.round((b.cnt/state.reports.length)*100);return(
              <div key={b.id} style={{marginBottom:11}}>
                <div style={{display:'flex',justifyContent:'space-between',marginBottom:4}}><span style={{fontSize:13,fontWeight:600,color:'#1a3030'}}>{b.icon} {tl(b)}</span><span style={{fontSize:12,color:'#7aada0'}}>{b.cnt}{t('week.times')} ({p}%)</span></div>
                <div style={{height:7,background:'#e4f0ec',borderRadius:4}}><div style={{height:'100%',background:'linear-gradient(90deg,#5DCBA8,#3da888)',borderRadius:4,width:`${p}%`,transition:'width 0.6s ease'}}/></div>
              </div>
            );})}
          </div>
        )}
        <div className="card">
          <div className="card-title">{t('week.comeback')}</div>
          <div style={{display:'flex',alignItems:'baseline',gap:6,marginBottom:7}}><span style={{fontSize:36,fontWeight:800,color:'#ff6b6b'}}>{comeback}</span><span style={{fontSize:14,color:'#7aada0'}}>{t('week.comebackUnit')}</span></div>
          <div style={{fontSize:12,color:'#4a7060',lineHeight:1.75,background:'#fff5f5',borderRadius:12,padding:'9px 13px'}}>{t('week.comebackNote')}<br/><strong>{t('week.comebackNote2')}</strong>{t('week.comebackNote3')}</div>
        </div>
      </div>
    </div>
  );
}

function ProfileScreen({state,setState,showToast,onLogout,onDeleteAccount}){
  const [editing,setEditing]=useState(false);
  /* 【v50新規追加】アカウント削除の確認段階。
     0=閉じている / 1=1回目の確認 / 2=最終確認。ワンタップ即削除はしない。 */
  const [delStep,setDelStep]=useState(0);
  const [delBusy,setDelBusy]=useState(false);
  const [delErr,setDelErr]=useState('');
  const [name,setName]=useState(state.user.name);
  const [bio,setBio]=useState(state.user.bio||'');
  // 【v25新規追加】プロフィール項目の編集用state
  const [intro,setIntro]=useState(state.user.intro||'');            // 自己紹介文（最大150文字）
  const [avatar,setAvatar]=useState(state.user.avatar||null);       // プロフィール画像（dataURL）
  const [favActs,setFavActs]=useState(state.user.favActs||[]);      // 好きな運動（複数選択）
  const [pace,setPace]=useState(state.user.pace||'');               // 活動ペース
  const [region,setRegion]=useState(state.user.region||'未設定');   // 居住地域（任意）
  const [isPublic,setIsPublic]=useState(state.user.isPublic!==false); // 公開設定（初期値：公開）
  const [avatarErr,setAvatarErr]=useState('');
  const [avatarOp,setAvatarOp]=useState('keep');   // keep | replace | remove: what the user did to the photo
  const shown=useAvatarSrc(state.user.avatarUrl||null,state.user.avatar||null);   // device photo, or own Storage photo via the private read
  const [saving,setSaving]=useState(false);
  const busy=useRef(false);   // blocks a second tap before the re-render
  const avatarFileRef=useRef(null);
  const total=state.reports.length;
  const streak=calcStreak(state.reports);
  const since=state.reports.length?dSince(state.reports[0].ts):0;
  const pct=Math.min(100,Math.max(5,Math.round((streak/30)*100)));

  // 編集開始時に最新の保存値をフォームへ反映する
  const startEdit=()=>{
    setName(state.user.name);setBio(state.user.bio||'');
    setIntro(state.user.intro||'');setAvatar(state.user.avatar||null);
    setFavActs(state.user.favActs||[]);setPace(state.user.pace||'');
    setRegion(state.user.region||'未設定');setIsPublic(state.user.isPublic!==false);
    setAvatarErr('');setAvatarOp('keep');setEditing(true);
  };

  // プロフィール画像の選択（スマホの写真フォルダから選択 → 正方形トリミング＆圧縮）
  const pickAvatar=async(e)=>{
    const file=e.target.files&&e.target.files[0];
    if(!file)return;
    setAvatarErr('');
    try{setAvatar(await readAvatarFile(file));setAvatarOp('replace');}
    catch(err){setAvatarErr(err.message||t('photo.avatarErr'));}
    finally{if(avatarFileRef.current)avatarFileRef.current.value='';}
  };

  const toggleFav=(id)=>setFavActs(list=>list.includes(id)?list.filter(x=>x!==id):[...list,id]);

  /* Signed in: profile row ready → photo (only on an explicit replace/remove) → awaited profile save → success.
     A failure keeps the form open and the device profile as it was; a partial success says so. Guests save on the device only. */
  const save=async()=>{
    if(!name.trim()||busy.current)return;
    const uid=state.auth,online=!!(supabaseClient&&uid&&uid!=='guest');
    if(online&&state.user.ytGuess===true){setAvatarErr(t('profile.notLoaded'));return;}   // never overwrite an unread server profile
    busy.current=true;setSaving(true);setAvatarErr('');
    try{
      let avatarUrl=state.user.avatarUrl||null,av=state.user.avatar||null,part='';
      if(online){
        const {error}=await supabaseClient.from('profiles').upsert({id:uid},{onConflict:'id',ignoreDuplicates:true});
        if(error){setAvatarErr(t('profile.syncFail'));return;}
      }
      if(avatarOp==='replace'){
        if(online){avatarUrl=await uploadAvatarToSupabase(uid,avatar);if(!avatarUrl){setAvatarErr(t('profile.imgFail'));return;}part='partUp';}
        av=avatar;
      }else if(avatarOp==='remove'){
        if(online){if(!(await removeAvatarFromSupabase(uid))){setAvatarErr(t('photo.saveErr'));return;}part='partDel';}
        av=null;avatarUrl=null;
      }
      const nextUser={...state.user,name:name.trim(),bio:bio.trim(),intro:intro.trim(),avatar:av,avatarUrl,
        favActs,pace:pace||null,region:region==='未設定'?null:region,isPublic,ytGuess:false};
      if(online&&(await snsEnsureProfile(uid,nextUser,{full:true})).error){setAvatarErr(t('profile.'+(part||'syncFail')));return;}
      setState(s=>s.auth===uid?{...s,user:nextUser}:s);
      setEditing(false);setAvatarOp('keep');
      showToast(t('profile.savedToast'));
    }catch(e){
      setAvatarErr(t('photo.saveErr'));
    }finally{
      busy.current=false;setSaving(false);
    }
  };
  const reload=async()=>{
    const uid=state.auth,p=await ytLoadOwnProfile(uid);
    if(!p){setAvatarErr(t('profile.notLoaded'));return;}
    setState(s=>(s.auth===uid&&s.user&&s.user.ytGuess)?{...s,user:ytMergeOwnProfile(s.user,p.row)}:s);
    setAvatarErr('');setEditing(false);
  };
  const preview=avatarOp==='replace'?avatar:avatarOp==='remove'?null:shown;

  /* 【v50新規追加】アカウント削除の実行（最終確認からのみ呼ばれる） */
  const runDelete=async()=>{
    if(delBusy||!onDeleteAccount)return;
    setDelBusy(true);setDelErr('');
    const r=await onDeleteAccount();
    setDelBusy(false);
    if(!r||!r.ok){
      // 失敗を「削除しました」と言わない。理由と次の行動だけを伝える。
      setDelErr((r&&r.error)||t('legal.delFail'));
      return;
    }
    // 成功時は親（AppLogic）がウェルカム画面へ戻すので、ここでは何もしない
  };

  if(editing)return(
    <div className="fade-up">
      <PH msg={t('profile.editTitle')} sub={t('profile.editSub')} pct={pct}/>
      <div style={{padding:'13px 0 100px'}}><div className="card">

        {/* プロフィール画像（丸型プレビュー） */}
        <div className="pf-avatar-wrap">
          {preview
            ?<img src={preview} className="pf-avatar" alt={t('alt.avatar')}/>
            :<div className="pf-avatar-fallback">{name.trim()?name.trim()[0]:'🐼'}</div>}
          <button type="button" className="pf-avatar-btn" onClick={()=>avatarFileRef.current&&avatarFileRef.current.click()}>{t('profile.photoChange')}</button>
          {preview&&<button type="button" className="pf-avatar-del" onClick={()=>{setAvatar(null);setAvatarOp('remove');setAvatarErr('');}}>{t('profile.photoDelete')}</button>}
          <input ref={avatarFileRef} type="file" accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp" style={{display:'none'}} onChange={pickAvatar}/>
        </div>
        {avatarErr&&<div className="pf-err">{avatarErr}</div>}
        {state.user.ytGuess===true&&state.auth!=='guest'&&<button type="button" className="btn-ghost" onClick={reload}>{t('profile.reload')}</button>}

        <label className="lbl">{t('profile.nick')}</label>
        <input className="field" style={{marginBottom:11}} value={name} onChange={e=>setName(e.target.value)} maxLength={20}/>

        <label className="lbl">{t('profile.bio')}</label>
        <textarea className="pf-textarea" value={intro} onChange={e=>setIntro(e.target.value.slice(0,150))} maxLength={150} placeholder={t('profile.bioPh')}/>
        <div className={`pf-counter${150-intro.length<=10?' warn':''}`}>{t('profile.charsLeft',{n:150-intro.length})}</div>

        <label className="lbl">{t('profile.oneline')}</label>
        <input className="field" style={{marginBottom:16}} value={bio} onChange={e=>setBio(e.target.value)} maxLength={40} placeholder={t('profile.onelinePh')}/>

        <label className="lbl">{t('profile.favActs')}</label>
        <div className="pf-chips">
          {FAV_ACT_OPTIONS.map(o=><button key={o.id} type="button" className={`pf-chip${favActs.includes(o.id)?' on':''}`} onClick={()=>toggleFav(o.id)}>{tl(o)}</button>)}
        </div>

        <label className="lbl">{t('profile.pace')}</label>
        <div className="pf-chips">
          {PACE_OPTIONS.map(o=><button key={o.id} type="button" className={`pf-chip${pace===o.id?' on':''}`} onClick={()=>setPace(p=>p===o.id?'':o.id)}>{tl(o)}</button>)}
        </div>

        <label className="lbl">{t('profile.area')}</label>
        <select className="pf-select" value={region} onChange={e=>setRegion(e.target.value)}>
          {PREF_LIST.map(p=><option key={p} value={p}>{p==='未設定'?t('misc.notSet'):prefLabel(p)}</option>)}
        </select>

        <div className="pf-toggle-row">
          <div>
            <div className="pf-toggle-label">{t('profile.publicOn')}</div>
            <div className="pf-toggle-sub">{t('profile.publicSub')}</div>
          </div>
          <button type="button" className={`pf-toggle${isPublic?' on':''}`} onClick={()=>setIsPublic(v=>!v)} aria-label={t('profile.publicAria')}><span/></button>
        </div>

        <button className="btn btn-primary" onClick={save} disabled={!name.trim()||saving}>{saving?t('profile.saving'):t('profile.save')}</button>
        <button className="btn-ghost" disabled={saving} onClick={()=>{setEditing(false);setAvatarErr('');}}>{t('common.cancel')}</button>
      </div></div>
    </div>
  );

  return(
    <div className="fade-up">
      <PH msg={t('ui.pfHeadMsg')} sub={t('ui.pfHeadSub')} pct={pct}/>
      <div style={{padding:'14px 13px 0',textAlign:'center'}}>
        {/* 【v25変更】プロフィール画像があれば丸型で表示、なければ従来のイニシャル表示 */}
        {shown
          ?<img src={shown} alt={t('alt.avatar')} style={{width:88,height:88,borderRadius:'50%',objectFit:'cover',margin:'0 auto 9px',display:'block',boxShadow:'0 8px 24px rgba(77,184,158,0.38)',border:'3px solid #fff'}}/>
          :<div style={{width:88,height:88,borderRadius:'50%',background:'linear-gradient(145deg,#5DCBA8,#3da888)',display:'flex',alignItems:'center',justifyContent:'center',fontSize:34,fontWeight:700,color:'white',margin:'0 auto 9px',boxShadow:'0 8px 24px rgba(77,184,158,0.38)'}}>{state.user.name[0]}</div>}
        <div style={{fontSize:20,fontWeight:800,color:'#1a4038'}}>{state.user.name}</div>
        {since>0&&<div style={{fontSize:11,color:'#7aada0',marginTop:2}}>{t('profile.since')}</div>}
        {state.user.bio&&<div style={{fontSize:12,color:'#7aada0',marginTop:3}}>{state.user.bio}</div>}
        {state.user.intro&&<div style={{fontSize:12,color:'#4a6a60',marginTop:7,lineHeight:1.7,padding:'0 20px',whiteSpace:'pre-wrap'}}>{state.user.intro}</div>}
        {/* 【v25新規追加】好きな運動・活動ペース・地域・公開設定のタグ表示 */}
        {((state.user.favActs||[]).length>0||state.user.pace||state.user.region||state.user.isPublic===false)&&(
          <div className="pf-tags">
            {(state.user.favActs||[]).map(id=>{const o=FAV_ACT_OPTIONS.find(x=>x.id===id);return o?<span key={id} className="pf-tag">{tl(o)}</span>:null;})}
            {state.user.pace&&<span className="pf-tag">🗓 {tl(PACE_OPTIONS.find(x=>x.id===state.user.pace))}</span>}
            {state.user.region&&<span className="pf-tag">📍 {prefLabel(state.user.region)}</span>}
            {state.user.isPublic===false&&<span className="pf-tag" style={{background:'#f4f4f0',borderColor:'#e0e0d8',color:'#8a8a80'}}>{t('profile.private')}</span>}
          </div>
        )}
        <div style={{marginTop:9,display:'flex',gap:7,justifyContent:'center',flexWrap:'wrap'}}>
          <button onClick={startEdit} style={{padding:'5px 16px',border:'2px solid #4DB89E',borderRadius:999,color:'#4DB89E',fontWeight:700,fontSize:12,background:'white',cursor:'pointer',fontFamily:'inherit'}}>{t('profile.edit')}</button>
          <div style={{padding:'6px 14px',borderRadius:999,background:'linear-gradient(135deg,#4DB89E,#3da888)',color:'white',fontWeight:700,fontSize:12}}>{t('profile.keepGoing')}</div>
        </div>
      </div>
      <div style={{padding:'0 13px'}}>
        <div className="stat-row">
          <div className="stat-box"><div className="stat-num">{since}</div><div className="stat-unit">{t('profile.statDays')}</div></div>
          <div className="stat-box"><div className="stat-num">{total}</div><div className="stat-unit">{t('profile.statCount')}</div></div>
          <div className="stat-box"><div className="stat-num">{Object.values(state.likes).filter(Boolean).length}</div><div className="stat-unit">{t('profile.statCheer')}</div></div>
        </div>
        <div className="card" style={{background:'linear-gradient(135deg,#ecfaf5,#d4f0e8)'}}>
          <div style={{fontSize:13,color:'#1a3030',lineHeight:1.8,fontStyle:'italic',textAlign:'center'}}>{total===0?t('ui.pfNoRecord'):since===0?t('ui.pfStartedToday',{name:state.user.name}):t('ui.pfSince',{days:since,name:state.user.name})}</div>
        </div>
        <div className="card">
          <div className="card-title">{t('home.recentTitle')}</div>
          {state.reports.length===0?(
            <div style={{fontSize:13,color:'#a0b8b0',padding:'12px 0'}}>{t('home.noRecord')}</div>
          ):(
            state.reports.slice(-4).reverse().map(r=>{const a=ACTS.find(x=>x.id===r.aid);return(
              <div key={r.id} className="rec-row">
                <div><div style={{fontSize:13,fontWeight:600,color:'#1a3030'}}>{a?.icon} {tl(a)}</div>{r.note&&<div style={{fontSize:11,color:'#a0b8b0',marginTop:1}}>{r.note}</div>}{r.photo&&<div className="rec-photo-mark">{t('home.photoMark')}</div>}</div>
                {r.photo&&<img src={r.photo.dataUrl} className="rec-thumb" alt={t('alt.recPhoto')}/>}
                <span className="rec-tag">{fmtTs(r.ts)}</span>
              </div>
            );})
          )}
        </div>
        <button onClick={onLogout} style={{width:'100%',padding:12,borderRadius:14,border:'1.5px solid #dceee8',background:'white',color:'#a0b8b0',fontSize:13,cursor:'pointer',fontFamily:'inherit',marginBottom:4}}>{t('profile.logout')}</button>

        {/* ═══ 【v50新規追加】ブロックしたユーザーの解除（必要最低限のUI） ═══ */}
        <BlockedUsersPanelV50 state={state} showToast={showToast}/>

        {/* ═══ 【v50新規追加】規約・プライバシーへのリンク ═══ */}
        <LegalLinks/>

        {/* ═══ 【v50新規追加】アカウント削除。
               ログアウトより目立たせない（枠線だけの控えめな見た目）。 ═══ */}
        {state.auth&&state.auth!=='guest'&&(
          <button type="button" onClick={()=>{setDelErr('');setDelStep(1);}}
            style={{width:'100%',padding:11,borderRadius:14,border:'1px solid #f0e2da',background:'white',
                    color:'#c08a78',fontSize:12,cursor:'pointer',fontFamily:'inherit',
                    marginTop:6,marginBottom:22}}>{t('legal.deleteAccount')}</button>
        )}
        {(!state.auth||state.auth==='guest')&&<div style={{height:18}}/>}
      </div>

      {/* 1回目の確認 */}
      {delStep===1&&(
        <ConfirmSheetV50
          title={t('legal.del1Title')}
          body={t('legal.del1Body')}
          confirmLabel={t('legal.del1Go')}
          danger busy={false} error={delErr}
          onConfirm={()=>{setDelErr('');setDelStep(2);}}
          onClose={()=>setDelStep(0)}/>
      )}
      {/* 最終確認（ここではじめて実行される） */}
      {delStep===2&&(
        <ConfirmSheetV50
          title={t('legal.del2Title')}
          body={t('legal.del2Body')}
          confirmLabel={t('legal.del2Confirm')}
          danger busy={delBusy} error={delErr}
          note={delErr?t('legal.delFailContact'):null}
          onConfirm={runDelete}
          onClose={()=>{ if(!delBusy)setDelStep(0); }}/>
      )}
    </div>
  );
}

/* ═══ デバイスフレーム ═══ */
function IOSDevice(){
  return(
    <div className="frame-ios">
      <div className="ios-island"/>
      <div className="ios-statusbar" style={{paddingTop:14}}/>
      <DevCtx.Provider value="ios"><AppLogic devId="ios"/></DevCtx.Provider>
    </div>
  );
}
function AndroidDevice(){
  return(
    <div className="frame-android">
      <div className="android-camera"/>
      <div className="android-statusbar"/>
      <DevCtx.Provider value="android"><AppLogic devId="android"/></DevCtx.Provider>
      <div className="android-navbar">
        <span className="android-nav-btn">◀</span>
        <span className="android-nav-btn" style={{fontSize:22}}>⬤</span>
        <span className="android-nav-btn">■</span>
      </div>
    </div>
  );
}

/* ═══ OS判定（新規追加） ═══ */
// 【修正内容】アクセスしている端末のOSを判定し、該当する画面だけを表示します。
// ・画面幅では判定しません（OS判定とレスポンシブ対応は別物のため）
// ・iPadOSはMacのようなuserAgentを名乗ることがあるため、
//   「MacIntel かつ タッチ対応」の場合もiOSとして判定します
const getDeviceOS=()=>{
  const userAgent=navigator.userAgent||'';
  const platform=navigator.platform||'';

  // Android判定
  if(/android/i.test(userAgent)){
    return 'android';
  }

  // iOS判定（iPhone / iPad / iPod ＋ デスクトップ表示モードのiPad対策）
  const isIOS=
    /iPad|iPhone|iPod/.test(userAgent)||
    (platform==='MacIntel'&&navigator.maxTouchPoints>1);
  if(isIOS){
    return 'ios';
  }

  // それ以外（Windows / Mac / Linux等のパソコン）
  return 'desktop';
};

/* ═══ 【v44】ビルド番号（どの版が公開されているかの確認用） ═══
   「直したはずなのに直っていない」の多くは、古いビルドが公開されたままか、
   ブラウザに古いページが残っているのが原因。すぐ確認できるように番号を持たせる。
   ・ブラウザのコンソールに 1行出る
   ・window.__YURUTORE_BUILD__ で読める
   ・URLに ?build=1 を付けると画面の右下に小さく出る（通常表示には一切出ない） */
const APP_BUILD='v44';
try{
  window.__YURUTORE_BUILD__=APP_BUILD;
  console.log('[ゆるいっぽ倶楽部] build '+APP_BUILD+' / device-preview: production disabled');
}catch(e){}

function buildStampOn(){
  try{return new URLSearchParams(window.location.search).get('build')==='1';}catch(e){return false;}
}

/* ═══ 【v44】いま開発環境かどうか ═══
   localhost / 127.0.0.1 / ::1 / *.local / file:// を開発環境とみなす。
   Netlify などの本番ホストは、ここで必ず false になる。 */
function isLocalDevHost(){
  try{
    const h=(window.location.hostname||'').toLowerCase();
    return h===''||h==='localhost'||h==='127.0.0.1'||h==='::1'||h==='[::1]'||h.endsWith('.local');
  }catch(e){return false;}
}

/* ═══ 【v44】デバイスプレビュー（iPhone/Androidを左右に並べる確認用画面） ═══
   v43.1 で「?preview=1 を付けたときだけ」に絞ったが、それでも
   ・URLに ?preview=1 が残ったまま共有／ブックマークされた
   ・古いビルドがキャッシュされている
   といった経路で、本番ユーザーに2画面が出てしまう可能性が残っていた。
   → v44 では「開発環境(localhost)で、かつ ?preview=1」の両方が成立したときだけに変更。
     本番ホスト(https://yuruippo-club.netlify.app/ など)では、URLに何を付けても
     2画面のデバイスプレビューは絶対に表示されない。 */
function devPreviewOn(){
  try{
    if(!isLocalDevHost())return false;
    return new URLSearchParams(window.location.search).get('preview')==='1';
  }catch(e){return false;}
}

function Root(){
  // 【修正内容】OS判定は初回レンダー時に1回だけ行う（途中で変わることはないため）
  const [deviceOS]=useState(getDeviceOS);
  const [preview]=useState(devPreviewOn);
  const [stamp]=useState(buildStampOn);

  /* 実機（スマホ）のときはbodyに目印クラスを付け、CSS側で余白を消す。
     PCでは従来どおり枠まわりに余白を残す（見た目を変えないため）。 */
  useEffect(()=>{
    if(preview)return;
    if(deviceOS==='android'||deviceOS==='ios'){
      document.body.classList.add('is-real-device');
      return()=>document.body.classList.remove('is-real-device');
    }
  },[deviceOS,preview]);

  /* ═══ 【v43.1】本番はアプリ1画面だけ ═══
     v43までは、PCからのアクセスだけ「ゆるいっぽ倶楽部 — デバイスプレビュー」という
     iPhone/Androidを2つ並べた確認用ページを表示していた。
     これは開発時の確認用で、本番ユーザー向けの画面ではない。
     しかもアプリ本体(AppLogic)が2つ同時に動くため、
     ログイン・ログアウトの状態が2画面で別々に動いてしまう問題もあった。
     → 本番導線から完全に除外し、どの端末でもアプリを1つだけ表示する。
       Android端末はAndroidの枠、それ以外(iPhone/iPad/PC)はiPhoneの枠を使う。
     ※確認用のプレビューは ?preview=1 を付けたときだけ出る（下） */
  if(preview){
    return(
      <div>
        <div className="page-title">ゆるいっぽ倶楽部 — デバイスプレビュー（開発環境限定 ?preview=1）</div>
        <div className="devices-row">
          <div className="device-col"><div className="device-label">iPhone (iOS)</div><IOSDevice/></div>
          <div className="device-col"><div className="device-label">Android</div><AndroidDevice/></div>
        </div>
      </div>
    );
  }

  /* ═══ 【v44】ここから下は「必ず1台だけ」 ═══
     端末判定(getDeviceOS)は 'android' / 'ios' / 'desktop' の3つしか返さない。
     判定できなかった場合も 'desktop' に落ちるだけで、
     「判定不能なら両方表示する」というフォールバックは存在しない。
     → Android なら Android の枠、それ以外(iPhone/iPad/PC/判定不能)は iPhone の枠。
       どの経路をたどっても、返す端末枠は常に1つ。 */
  if(deviceOS==='android'){
    return(
      <div className="real-device">
        <AndroidDevice/>
        {stamp&&<BuildStamp/>}
      </div>
    );
  }
  // iPhone / iPad / PC / 判定不能 はすべてiPhoneの枠でアプリを1つだけ表示する
  return(
    <div className={deviceOS==='ios'?'real-device':''}>
      <IOSDevice/>
      {stamp&&<BuildStamp/>}
    </div>
  );
}

/* 【v44】?build=1 のときだけ右下に出る、公開中のビルド番号。
   通常の画面には一切表示されないので、デザインへの影響はない。 */
function BuildStamp(){
  return(
    <div style={{position:'fixed',right:6,bottom:6,zIndex:99999,pointerEvents:'none',
      background:'rgba(0,0,0,.55)',color:'#fff',fontSize:10,lineHeight:'14px',
      padding:'2px 6px',borderRadius:7,fontFamily:'inherit'}}>
      build {APP_BUILD}
    </div>
  );
}

ReactDOM.createRoot(document.getElementById('root')).render(<Root/>);
