function fourTime(d) {
  const h = d.getHours(),
    n = Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000;
  const meal = h === 11 || h === 12 || h === 17,
    work = h === 9 || h === 15 || h === 16;
  if (!meal && !work) return "";
  const seed = Math.imul(n * 24 + h, 2654435761) >>> 0;
  if ((seed >>> 8) % 4 !== Math.floor(d.getMinutes() / 15)) return "";
  return work ? "lift" : ["slice", "bowl", "roll"][(seed >>> 16) % 3];
}
function FourFriends({
  row,
  motion,
  fail
}) {
  const ref = useRef(null),
    [active, setActive] = useState(false),
    [ready, setReady] = useState(false);
  useEffect(() => {
    let live = true,
      seen = true;
    const update = () => setActive(seen && !document.hidden);
    const obs = typeof IntersectionObserver === "function" ? new IntersectionObserver(([e]) => {
      seen = e.isIntersecting;
      update();
    }) : null;
    obs?.observe(ref.current);
    document.addEventListener("visibilitychange", update);
    update();
    Promise.all(["a", "b"].map(k => {
      let i = new Image();
      i.src = "images/group-" + k + ".png";
      return i.decode();
    })).then(() => {
      if (live) setReady(true);
    }, () => {
      if (live) fail(true);
    });
    return () => {
      live = false;
      obs?.disconnect();
      document.removeEventListener("visibilitychange", update);
    };
  }, []);
  return React.createElement("div", {
    ref: ref,
    className: "fourCrew " + (active && motion ? "moving " : "") + (row === 3 ? "lift" : "eat"),
    "data-row": row
  }, !ready ? React.createElement("img", {
    src: window.roomSprite(PJ47_DIR + PJ47_POSES.sit.src),
    style: {
      width: "38%",
      margin: "auto"
    },
    alt: ""
  }) : [0, 1, 2, 3].map(i => React.createElement("div", {
    key: i,
    className: "pal",
    style: {
      "--x": i * 100 / 3 + "%",
      "--y": row * 100 / 3 + "%",
      "--period": (row === 3 ? [5.3, 5, 5.55, 5.9] : [6.7, 5.4, 6.4, 7.2])[i] + "s",
      "--lag": [-.8, -1.25, -.46, -.1][i] + "s"
    }
  }, React.createElement("i", null), React.createElement("b", null))));
}
function NightPair({
  motion,
  fail
}) {
  const ref = useRef(null),
    [running, setRunning] = useState(false),
    [loaded, setLoaded] = useState(false);
  useEffect(() => {
    let seen = true;
    const refresh = () => setRunning(seen && !document.hidden);
    const obs = typeof IntersectionObserver === "function" ? new IntersectionObserver(([e]) => {
      seen = e.isIntersecting;
      refresh();
    }) : null;
    obs?.observe(ref.current);
    document.addEventListener("visibilitychange", refresh);
    refresh();
    return () => {
      obs?.disconnect();
      document.removeEventListener("visibilitychange", refresh);
    };
  }, []);
  return React.createElement("div", {
    ref: ref,
    className: "nightPair" + (running && motion && loaded ? " play" : "") + (motion ? "" : " still")
  }, !loaded && React.createElement("img", {
    alt: "",
    style: {
      width: "100%"
    },
    src: PJ47_DIR + "duo.png"
  }), React.createElement("img", {
    className: "toastSheet",
    alt: "",
    src: "images/toast.png",
    onLoad: () => setLoaded(true),
    onError: () => fail(true)
  }));
}
const {
  useState,
  useEffect,
  useRef,
  createContext,
  useContext
} = React;
const YT_LANG_KEY = 'yurutore_language';
const YT_LANGS = ['ja', 'en'];
function ytDetectLang() {
  try {
    const saved = localStorage.getItem(YT_LANG_KEY);
    if (saved && YT_LANGS.indexOf(saved) >= 0) return saved;
  } catch (e) {}
  try {
    const nav = navigator.languages && navigator.languages[0] || navigator.language || '';
    if (/^ja/i.test(nav)) return 'ja';
  } catch (e) {}
  return 'en';
}
let YT_LANG = ytDetectLang();
const YT_LANG_SUBS = new Set();
function ytGetLang() {
  return YT_LANG;
}
function ytSetLang(l) {
  if (YT_LANGS.indexOf(l) < 0 || l === YT_LANG) return;
  YT_LANG = l;
  try {
    localStorage.setItem(YT_LANG_KEY, l);
  } catch (e) {}
  try {
    document.documentElement.lang = l;
  } catch (e) {}
  YT_LANG_SUBS.forEach(fn => {
    try {
      fn(l);
    } catch (e) {}
  });
}
try {
  document.documentElement.lang = YT_LANG;
} catch (e) {}
function useLang() {
  const [, bump] = useState(0);
  useEffect(() => {
    const fn = () => bump(n => n + 1);
    YT_LANG_SUBS.add(fn);
    return () => {
      YT_LANG_SUBS.delete(fn);
    };
  }, []);
  useEffect(() => {
    try {
      document.title = t('brand.name');
    } catch (e) {}
  });
  return YT_LANG;
}
function ytMonthName(mIndex) {
  const i = (mIndex % 12 + 12) % 12;
  if (ytGetLang() === 'ja') return String(i + 1);
  return ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][i];
}
function t(key, vars) {
  const dig = o => String(key).split('.').reduce((a, k) => a && a[k] !== undefined ? a[k] : undefined, o);
  let v = dig(I18N[YT_LANG]);
  if (v === undefined) v = dig(I18N.ja);
  if (v === undefined) return key;
  if (vars && typeof v === 'string') {
    Object.keys(vars).forEach(k => {
      v = v.split('{' + k + '}').join(vars[k]);
    });
  }
  return v;
}
function tl(o, field) {
  const f = field || 'label';
  if (!o) return '';
  return YT_LANG !== 'ja' && o[f + '_' + YT_LANG] !== undefined ? o[f + '_' + YT_LANG] : o[f];
}
const I18N = {
  ja: {
    mood: {
      q: '今日はどんな気分？',
      qSub: 'まず気分を選ぶだけでOK',
      aiChip: 'AIおすすめ変化',
      check: 'ゆるパンダの気分診断',
      todayRec: '今日のおすすめ：',
      catChange: 'おすすめ種目を変えたい時はこちら',
      todayGoal: '今日の目標',
      catOk: '{cat}の日も、ゆるくてOK',
      catWord: '種目別ひとこと',
      stamps: '🐼 今週のゆる継続スタンプ'
    },
    status: {
      retDone: '今日も記録済み！こういう小さい達成がいちばん強い✨',
      retFirst: '最初の1回は、30秒ストレッチでも合格だよ🐼',
      ret7: '久しぶりでも大丈夫。戻ってきた時点で勝ち！',
      ret3: '少し空いても、再開できる人がいちばん強いよ',
      retStreak7: '7日以上継続中！今日は軽めでも流れは切れないよ',
      retStreak3: 'いい流れきてる！でも無理しないのがゆるいっぽ流',
      retDefault: '今日は「やる気が出たら」でOK。開いた時点で一歩前進！',
      lv4: 'ゆる仙人',
      lv4next: 'もう“続ける人”側にいるよ',
      lv3: 'ゆる達人',
      lv3next: '次は14日継続でゆる仙人！',
      lv2: 'ゆる常連',
      lv2next: '7回記録でゆる達人！',
      lv1: 'ゆる入門',
      lv1next: 'まずは3回記録でゆる常連！',
      b1: 'はじめの一歩',
      b2: '3日ゆる継続',
      b3: '7日チャレンジ',
      b4: 'いろいろ運動',
      b5: 'ゆる常連',
      missionDone: '今日のミッション達成済み',
      missionDoneText: 'えらい！明日のミッションもゆるくいこう🐼',
      pandaPoint: 'パンダポイント',
      roomLink: 'ルーム連動',
      roomLinkText: 'ミッション達成 {n} 回で家具が増えるよ'
    },
    mem: {
      daysMovedTag: '{n}日動いた',
      begin: 'はじまり',
      card: '📖 思い出アルバム',
      album: '思い出アルバム',
      future: 'これから',
      emptyBody: 'ここに「去年の今ごろ」がたまっていくよ。まずは今日の1回を残そう。',
      lastYear: '去年の今ごろ',
      lastYearBody: '{y}年{m}月は、{act}をよくやってたよ。',
      thatDay: 'あの日のあなた',
      thatDayBody: '最初の記録は{date}の{act}。ここからゆるく続いてるよ。',
      thisMonth: '{m}月',
      lastMonth: '先月',
      dayUnit: '日',
      noRecord: 'まだ記録なし',
      exercise: '運動'
    },
    sns: {
      title: 'みんなの記録★',
      sub: '完璧じゃなくていい。続けてる人を応援しよう',
      recordAndPost: '✨ 運動を記録して投稿する',
      autoPost: '{act}をやったよ〜',
      autoPostOther: 'その他をやったよ〜',
      autoPostFallback: 'ちょっとだけ動いた〜',
      reload: '読みこみ直す',
      reloadAgain: 'もう一度よみこむ',
      loading: 'よみこみ中…',
      loadingSub: 'ちょっとだけ待ってね',
      loadErr: 'うまく読めなかったみたい',
      loadErrSub: '電波のいいところで、もう一度ためしてみてね',
      needLogin: 'ログインすると、みんなの投稿が見られるよ',
      needLoginSub: '体験版のあいだは、自分の記録だけを残しておけるよ。\nゆっくりでだいじょうぶ〜',
      noFollowing: 'フォロー中の人の投稿はまだないよ',
      noFollowingSub: '気になる人のアイコンをタップして、フォローしてみよう〜',
      seeAll: 'みんなの投稿を見る',
      noPosts: 'まだ投稿がないよ',
      noPostsSubMe: '今日の“ちょっとだけ”を投稿してみよう。\n1分でも、ストレッチだけでも大歓迎〜',
      noPostsSubOther: 'これからの投稿を待ってみよう〜',
      noPostsSubSelf: '今日の“ちょっとだけ”を投稿してみよう〜',
      end: 'ここまで読んでくれてありがとう 🐼',
      composeTitle: '今日の「ちょっとだけ」を投稿',
      composePh: '今日は10分だけ歩いた〜　など、ひとことでOK',
      post: '投稿する',
      posting: '送信中…',
      posted: '投稿したよ ✨',
      cheered: '応援を送ったよ 🌿',
      deleted: '投稿を削除したよ',
      delete: '削除',
      noComments: 'まだコメントはないよ。最初のひとことをどうぞ🐼',
      commentPh: '応援コメント…',
      send: '送る',
      back: '← もどる',
      profile: 'プロフィール',
      posts: '投稿',
      following: 'フォロー',
      followers: 'フォロワー',
      follow: 'フォローする',
      unfollow: 'フォロー中',
      followed: 'フォローしたよ 🌿',
      unfollowed: 'フォローをやめたよ',
      selfProfile: 'これはあなたのプロフィールだよ🐼',
      ofProfile: 'さんのプロフィール',
      me: '(自分)',
      errConnect: 'いまはSNSにつながらないみたい🐼',
      errSetup: 'SNSの準備がまだのようです（DBのセットアップを確認してね）🐼',
      errDenied: 'この操作はできないみたい🐼',
      errDup: 'すでに登録ずみだよ🐼',
      errProfile: 'プロフィールの準備でつまずいたみたい🐼',
      errProfileRead: 'プロフィールを読めなかったみたい🐼',
      errCount: 'カウントを読めなかったみたい🐼',
      needLoginPost: '投稿するにはログインしてね🐼',
      needLoginReact: 'リアクションするにはログインしてね🐼',
      needLoginComment: 'コメントするにはログインしてね🐼',
      needLoginFollow: 'フォローするにはログインしてね🐼',
      needText: 'ひとことか運動の種類を選んでね🐼',
      needComment: 'コメントを入力してね🐼',
      noSelfFollow: '自分はフォローできないよ🐼',
      friend: 'ゆるいっぽ仲間',
      guestOnly: '体験版だから、いまは自分の記録だけに残したよ🐼',
      reactions: 'ゆるリアクション',
      commentsBtn: '💬 応援コメント',
      postedTL: 'タイムラインに投稿したよ ✨',
      photoAdd: '📷 写真をえらぶ',
      photoChange: '選び直す',
      photoRemove: '写真を外す',
      photoPreparing: '写真を準備中…🐼',
      photoAlt: '投稿の写真',
      photoTypeErr: 'jpg / png / webp の写真を選んでね🐼',
      photoTooBig: '写真が大きすぎるみたい。別の写真を選んでね🐼',
      photoLoadErr: '写真を読み込めなかったよ。別の写真で試してね🐼',
      photoUploadErr: '写真を送れなかったみたい。投稿はまだされていないよ🐼',
      alreadyPosted: 'この記録はもう投稿ずみだよ🐼',
      photoWillShare: '📷 写真も一緒に投稿されるよ'
    },
    week: {
      past7: '過去7日間',
      past1y: '過去1年',
      monthRecords: '{y}年{m}月の記録',
      movedDays: '{n}日動いた / よくやった種目：{top}',
      showAll: 'この月の記録をすべて見る（{n}件）',
      comeback: '🔄 戻ってきた回数',
      comebackUnit: '回',
      comebackNote: '1週間以上空いてからまた動けた回数。',
      comebackNote2: '続かなかった日より、戻ってこれた日の方が大事',
      comebackNote3: 'だよ。',
      dowList: '日,月,火,水,木,金,土',
      calTitle: '{y}年{m}月{d}日{extra}',
      calExtra: ' ・{n}件',
      title: '思い出と記録',
      sub: '1週間・1か月・1年で、ゆるく振り返れるよ',
      t7: '7日間',
      t1m: '1か月',
      t1y: '1年',
      last7: '過去7日間',
      prevMonth: '‹ 前月',
      nextMonth: '次月 ›',
      thisMonth: '今月',
      pickMonth: '表示する年月を選ぶ',
      daysMoved: '日 動けた',
      nostalgia: '🕰 懐かしカード',
      noMonth: 'この月は記録がなかったみたい。そんな月もあるよ🐼',
      breakdown: '🏆 種目の内訳（累計）',
      times: '回',
      close: '閉じる',
      dows: '日月火水木金土',
      ym: '{y}年{m}月',
      ymd: '{y}年{m}月{d}日'
    },
    capsule: {
      letterFrom: '{date}の自分から手紙が届いてる🐼',
      openDate: '開封日：{date}',
      createdAt: '作成日：{date}',
      opened: '{date} 開封',
      title: '📮 タイムカプセル',
      sub: '未来の自分へ、今日の気持ちを届けよう',
      saved: '通保存',
      arrived: 'お届けものだよ〜！',
      readAgain: 'もう一度読む',
      open: '開封する',
      keeping: '🐼 届く日まで、パンダが大事に預かってるよ',
      ph: '例：最近ちょっと疲れてるけど、1年後の自分が笑ってたら嬉しい。',
      needText: '未来の自分への一言を入れてね',
      photoAdd: '写真も入れる',
      photoChange: '写真を変更',
      photoRemove: '写真を外す',
      save: '未来の自分へ保存する 📮',
      keepingList: '預かり中の手紙',
      empty: 'まだ預かり中の手紙はないよ',
      fromPast: '過去の自分から手紙が届いたよ',
      fromPastLine: '🐼「この頃の自分、ちゃんと頑張ってたね〜」',
      altPhoto: 'タイムカプセル写真',
      altMemory: '思い出写真',
      m1: '1ヶ月後',
      m3: '3ヶ月後',
      m6: '半年後',
      m12: '1年後',
      capsuleCount: '⏳ タイムカプセル：{n}通',
      wait: '（開封日を楽しみにね）'
    },
    photo: {
      typeErr: 'jpg / png / webp の画像を選んでね🐼',
      tooBig: '画像が大きすぎるみたい（8MBまで）。別の写真を選んでね🐼',
      readErr: '画像の読み込みに失敗したよ。別の写真で試してね🐼',
      readErr2: '画像の読み込みに失敗したよ🐼',
      pickFile: '画像ファイルを選んでね',
      loadErr: '写真を読み込めなかったよ',
      avatarErr: '画像を読み込めなかったよ🐼',
      saveErr: '保存でつまずいたみたい。もう一度試してね🐼'
    },
    demo: {
      today: '今日',
      yest: '昨日'
    },
    misc: {
      you: 'あなた',
      notSet: '未設定',
      minutes: '{n}分',
      count: '{n}回',
      pt: '現在 {n} pt'
    },
    ui: {
      gotIt: '受け取る',
      close: '閉じる',
      tapToSkip: 'タップで進む',
      rewardTitle: 'ごほうび解放！',
      rewardText: '続けた自分、ちゃんとすごいよ〜🐼',
      roomStatusAria: 'いまは{band} {time}、季節は{season}',
      motionAria: 'パンダの動きを{state}にする',
      soundAria: '効果音を{state}にする',
      on: 'オン',
      off: 'オフ',
      mdGrew: '🐼 部屋がちょっと育ったよ',
      mdFurniture: '🏠 家具一覧',
      mdTalklog: '💬 会話ログ',
      mdAlbum: '📷 思い出アルバム',
      mdSettings: '⚙️ パンダルーム設定',
      mdMission: '🎯 今日のミッション',
      mdGift: '🎁 プレゼント',
      mdShop: '🛒 ショップ',
      minAgo: '{n}分前',
      hourAgo: '{n}時間前',
      dayAgo: '{n}日前',
      pfHeadMsg: '今日もおつかれさま！',
      pfHeadSub: '食べながらでもいいし、ゆるく楽しく続けよう',
      pfNoRecord: 'まだ記録はないけど、今日来てくれた。それだけで十分えらいよ🐼',
      pfStartedToday: '{name}さん、今日、最初の記録ができたね。それだけで十分えらいよ🐼',
      pfSince: '「{days}日前に始めた{name}さん、今日も来てくれた。それだけで十分えらい。」'
    },
    confirm: {
      badge: 'STEP 1 完了',
      title: '確認メールを送信しました',
      to: '{email} 宛に',
      body: '確認メールを送信しました。メール内のリンクを開いて登録を完了してください。',
      resend: '確認メールを再送信する',
      back: 'ログイン画面に戻る',
      spam: 'メールが届かない場合は、迷惑メールフォルダも確認してみてね🐼'
    },
    msg: {
      loading: '読み込み中…',
      emailRequired: 'メールアドレスを入力してください',
      emailInvalid: '正しいメールアドレスを入力してください',
      passRequired: 'パスワードを入力してください',
      passShort: 'パスワードは8文字以上で入力してください',
      serverFail: 'Supabaseの読み込みに失敗しました',
      loginFailed: 'ログインできませんでした。メール・パスワードを確認してね',
      signupOk: '新規登録できたよ！このままプロフィール設定に進んでね🐼',
      alreadyRegistered: 'すでに登録済みのメールかも。ログインを試してね',
      signupFailed: '新規登録できませんでした。時間をおいてもう一度試してね',
      resendOk: '確認メールを再送信したよ🐼',
      resendFail: '再送信に失敗しました。時間をおいて試してね',
      resetSent: 'パスワード再設定メールを送信したよ。メール内のリンクを確認してね🐼',
      resetFail: '送信に失敗しました。時間をおいて試してね',
      googleConfig: 'Googleログインの設定確認が必要です'
    },
    alt: {
      welcomeHero: 'ピザとラーメンを持ったパンジロー。パンジローがあなたを褒めてくれる／パンダルームが育っていく／あなたの記録が未来の自分へのエールになる',
      obWelcome: '手を振って迎えてくれるパンジロー',
      obTalk: 'やさしく話しかけてくれるパンジロー',
      obRoom: 'パンダルームでくつろぐパンジロー',
      panjiro: 'パンジロー',
      room: 'パンダルーム',
      recPhoto: '記録写真',
      pickedPhoto: '選択した写真',
      avatar: 'プロフィール画像'
    },
    header: {
      weekLabel: '今週のゆる継続',
      weekValue: 'いい感じ',
      showedUp: '今日も来ただけでえらい',
      defaultMsg: '今日もおつかれさま！',
      defaultSub: 'ゆるっと続けるあなたが いちばんすごいよ〜！💗'
    },
    common: {
      back: '← 戻る',
      next: '次へ',
      cancel: 'やめる',
      close: '閉じる',
      or: 'または',
      sending: '送信中…',
      checking: '確認中…',
      ok: 'わかった！'
    },
    safety: {
      tooFastPost: '少し待ってからもう一度投稿してください。',
      tooFastComment: '少し待ってからもう一度コメントしてください。',
      blocked: 'この内容は投稿できません。表現を変えてもう一度お試しください。'
    },
    legal: {
      terms: '利用規約',
      privacy: 'プライバシーポリシー',
      guidelines: 'コミュニティガイドライン',
      contact: 'お問い合わせ',
      deletionPage: 'アカウント削除について',
      linksTitle: '規約・プライバシー',
      age13: '私は13歳以上です',
      age13Need: '13歳以上の方のみ登録できます。チェックを入れてね🐼',
      agreePre: '登録することで、',
      agreeMid: 'および',
      agreeSuf: 'に同意します。',
      deleteAccount: 'アカウントを削除',
      del1Title: 'アカウントを削除しますか？',
      del1Body: 'プロフィール、投稿、コメント、運動記録など、このアカウントに関連するデータは削除され、元に戻せません。',
      del1Go: '削除へ進む',
      del2Title: '本当に削除しますか？',
      del2Body: 'この操作は取り消せません。削除すると、同じデータで再開することはできません。',
      del2Confirm: '削除する',
      deleting: '削除中…',
      delFail: 'アカウントを削除できませんでした。通信環境を確認して、もう一度お試しください。',
      delFailContact: '解決しない場合はお問い合わせください',
      delNeedLogin: 'アカウントの削除にはログインが必要だよ🐼',
      delPending: '退会の手続きを受け付けました。削除の確認には少し時間がかかります。',
      delDone: 'アカウントを削除しました。',
      menuAria: 'この投稿のメニュー',
      report: 'この投稿を通報',
      reportComment: 'このコメントを通報',
      reportUser: 'このユーザーを通報',
      reportTitle: '通報する',
      reportSub: 'どんな内容か教えてね。運営だけが確認します。',
      reasonHarassment: '嫌がらせ・誹謗中傷',
      reasonInappropriate: '不適切な内容',
      reasonSpam: 'スパム',
      reasonPersonal: '個人情報',
      reasonDangerous: '危険な内容',
      reasonOther: 'その他',
      reportNotePh: '補足があれば書いてね（任意）',
      reportSend: '通報する',
      reportSending: '送信中…',
      reportDone: '通報を受け付けたよ。ありがとう🐼',
      reportDup: 'この投稿はすでに通報済みだよ🐼',
      reportUserDup: 'このユーザーはすでに通報済みだよ🐼',
      reportFail: '通報を送れなかったみたい。もう一度ためしてね🐼',
      reportNeedReason: '理由をひとつ選んでね🐼',
      block: 'このユーザーをブロック',
      unblock: 'ブロックを解除',
      blockTitle: 'ブロックしますか？',
      blockBody: '{name}さんの投稿やコメントは表示されなくなり、フォロー関係も解除されます。あとから解除できます。',
      blockDo: 'ブロックする',
      blockedToast: 'ブロックしたよ',
      unblockedToast: 'ブロックを解除したよ',
      blockFail: 'ブロックできなかったみたい。もう一度ためしてね🐼',
      blockedUser: 'このユーザーはブロック中だよ',
      blockedHidden: 'ブロック中のため表示していないよ',
      blockList: 'ブロックしたユーザー',
      blockListEmpty: 'ブロックしているユーザーはいないよ',
      blockListOpen: 'ブロックしたユーザーを見る',
      blockListClose: '閉じる',
      blockListLoad: 'よみこみ中…'
    },
    lang: {
      label: '言語 / Language',
      ja: '日本語',
      en: 'English',
      switchAria: '言語を切り替える'
    },
    brand: {
      name: 'ゆるいっぽ倶楽部',
      badge: '🐼 ゆるいっぽ倶楽部',
      panjiro: 'パンジロー'
    },
    welcome: {
      lead: 'ピザもラーメンも楽しみながら、褒められてゆるく続ける運動アプリ。',
      srTitle: '今日もちょっと動いた。それで十分。パンジローと、ゆるいっぽ倶楽部。',
      trialLater: 'ニックネームや好きな運動は、あとでプロフィールから決められるよ🐼',
      ctaStart: '無料ではじめる',
      ctaTrial: 'まずは体験してみる',
      ctaLogin: 'ログイン・新規登録はこちら',
      toRegister: '登録へ進む',
      imgAlt: 'ゆるいっぽパンダ',
      s1tag: 'STEP 1',
      s1title: '今日の気分を選ぶ',
      s1text: '元気でも、疲れててもOK。まずは気分をポチッ。パンダが今日のペースを一緒に考えるよ。',
      s2tag: 'STEP 2',
      s2title: 'ゆるミッションに挑戦',
      s2text: '1日3分からで大丈夫。できたらパンダポイントとごほうびが育つよ。',
      s3tag: 'STEP 3',
      s3title: 'パンダルームを楽しむ',
      s3text: '運動・会話・写真・タイムカプセルで家具や思い出が増えていくよ。'
    },
    auth: {
      resetBadge: 'パスワード再設定',
      resetTitle: 'パスワードを忘れた方へ',
      resetLead: '登録したメールアドレスを入力してね。再設定用のリンクを送るよ🐼',
      sendReset: '再設定メールを送る',
      backToLogin: '← ログインへ戻る',
      title: '一緒にゆるく続けよう',
      leadGate: 'メールアドレスで登録・ログインできるよ。登録せずに体験版から始めることもできるよ🐼',
      leadReg: 'メールアドレスで登録・ログインできるよ。まずは体験版から試してもOK🐼',
      tabRegister: '新規登録',
      tabLogin: 'ログイン',
      email: 'メールアドレス',
      password: 'パスワード',
      passwordPh: '8文字以上',
      passwordPhLogin: 'パスワード',
      forgot: 'パスワードを忘れた方はこちら',
      submitRegister: '✨無料ではじめる✨',
      submitLogin: 'ログインする',
      google: 'Googleでログイン',
      trial: 'メール設定はあとで、体験版で始める',
      toRegisterScreen: '登録画面へ'
    },
    onboard: {
      c1title: '今日もちょっと動いた。それで十分。\nパンジローと、ゆるいっぽ倶楽部。',
      c1text: '頑張りすぎなくていい。褒められながら、ちょっとだけ健康になろう。',
      c1btn: 'はじめる',
      c2title: '疲れた日も、\n食べすぎた日も大丈夫。',
      c2text: 'パンダ相談室が、今日の気分に合わせてやさしく声をかけるよ。',
      c2btn: '次へ',
      c3title: '運動すると\nパンダのお部屋が育つ',
      c3text: '家具を集めて、自分だけのパンダルームを作ろう。',
      c3btn: '無料ではじめる',
      f1: '🌱 1分でもOK',
      f2: '🍜 食べすぎOK',
      f3: '✨ 褒められる'
    },
    setup: {
      ph1: 'はじめまして！',
      ph1sub: 'どんな運動でもOK。ゆるく続けることが大事',
      q1: 'どんな運動が多いですか？',
      q1sub: '複数OK。あとで変えられるよ。',
      q2: '目標頻度は？',
      note: '高い目標はいりません。週1でも十分です。パンダも週1しか運動しない 😂',
      next: '次へ進む',
      ph2: 'もう少しだよ！',
      ph2sub: 'ニックネームを教えてね',
      q3: 'あなたの名前は？',
      nick: 'ニックネーム',
      nickPh: '例：ゆるパンダ',
      bio: 'ひとこと（任意）',
      bioPh: '例: 三日坊主の達人です',
      start: 'はじめる'
    },
    nav: {
      home: 'ホーム',
      community: 'みんな',
      record: '記録',
      weekly: '今週',
      profile: 'プロフ'
    },
    home: {
      greet: 'こんにちは、{name}さん',
      subDone: '今日もおつかれさまでした！ゆるっと続けてえらい',
      subComeback: 'おかえり！また戻ってきてくれてうれしい',
      subDefault: 'ゆるっと続けるあなたが いちばんすごいよ〜！💗',
      roomVisit: '🐼 お部屋に遊びに行く',
      roomBack: '← ホームへ戻る',
      roomTitle: 'パンダのおうち',
      ctaTitle: '今日の運動を記録する',
      ctaSub: '3タップで完了！',
      dailyLabel: '今日のひとこと',
      dailyDay: '365日中 {n}日目',
      comebackTitle: '🐼 おかえりメッセージ',
      comebackText: '少し間があいたみたいだけど、また戻ってきてくれてうれしいよ。今日はストレッチ10分だけでも十分だよ。',
      recentTitle: '📝 最近の記録',
      noRecord: 'まだ記録がないよ',
      aiName: 'ゆるさん',
      photoMark: '📷 写真あり'
    },
    report: {
      title: '今日どんな運動した？',
      titlePost: '記録してタイムラインへ投稿',
      sub: 'ちょっとでもOK。写真も一緒に残せるよ',
      subPost: '記録と同時にみんなに共有されるよ',
      photo: '写真（任意）',
      photoHint: 'ジム・散歩道・ラーメンも思い出に残せるよ',
      photoAdd: '写真を追加',
      photoChange: '写真を変更',
      photoLoading: '写真を小さくして保存準備中…🐼',
      photoCaption: 'この写真が記録と思い出アルバムに残るよ',
      photoCaptionPost: 'この写真は記録に残り、タイムラインにも投稿されるよ',
      note: 'ひとことメモ（任意）',
      notePh: '「今日もよく動いた！」など気軽に',
      submit: '報告する ✓',
      submitPost: '記録して投稿する ✨'
    },
    reaction: {
      recorded: '記録できたね！',
      fromPanjiro: 'パンジローからのひとこと',
      milestone: '🎉 {n}回そろったよ。ゆるくても、ちゃんと続いてる。',
      newFurn: 'あれ……？',
      newFurnGet: 'をゲット！',
      newFurnRoom: 'パンダルームに飾られたよ🐼',
      goRoom: '見に行く',
      postTL: 'タイムラインに\n投稿する',
      goHome: 'ホームへ戻る',
      skip: 'スキップ'
    },
    room: {
      firstGreet: 'まだ何もないお部屋だけど、これから一緒に育てていこうね〜🐼',
      title: '🏠 パンダルーム',
      sub: 'パンダのくつろぎ空間。タップするとお話できるよ',
      tapAria: 'パンジローに声をかける',
      swipe: '← 左右にスワイプしてお部屋を見わたせるよ →',
      missionAria: '今日のゆるミッション',
      missionTitle: '🎯 今日のゆるミッション',
      missionDone: '今日はできたね🐼✨',
      missionBtn: 'できた！',
      log: 'ログを見る',
      closeTalk: '会話を閉じる',
      hsFurniture: '家具一覧',
      hsTalklog: '会話ログ',
      hsGift: 'プレゼント',
      hsAlbum: 'アルバム',
      hsSettings: '設定',
      hsShop: 'ショップ',
      hsMission: 'ミッション',
      hsHome: 'ホームへ',
      peek: '部屋を見てみる！',
      nextFun: '次のたのしみ：',
      memories: '🎗️ 思い出コレクション',
      emptyTalk: 'まだ会話がないよ。',
      emptyTalkSub: 'パンダをタップするとお話できるよ🐼',
      emptyMemory: 'まだ思い出がないよ。',
      emptyMemorySub: '運動を記録すると増えていくよ🐼',
      setMotion: 'パンダの動き',
      setMotionSub: 'タップ演出のオン／オフ',
      setSound: '効果音',
      setSoundSub: 'タップ時の小さな音',
      setNight: '夜間モード',
      setNightSub: '18時〜6時に部屋が夜になるよ',
      setAuto: '自動',
      setBright: '常に明るい',
      setNote: '設定はこの端末に保存されるよ',
      gotItem: 'をゲット！',
      gotItemSub: 'パンダルームに{name}が増えたよ',
      future: 'これから(将来のたのしみ)',
      waiting: '条件クリア！家具は1日1個ずつ届くよ',
      errTitle: 'ごめんね〜、お部屋がちょっと休憩中みたい',
      errSub: 'もう一度開いてみてね',
      errHome: 'ホームへ戻る',
      unlocked: '個 解放',
      missionDoneToday: '今日は達成済み！えらい〜🐼✨',
      missionDoBtn: 'できた！（達成する）',
      missionFromHome: 'ホーム画面から達成できるよ🐼',
      missionTotal: 'いままでの達成：{n}回',
      comingSoon: 'もうすぐオープンするよ🐼',
      comingSoonSub: 'たのしみに待っててね〜',
      hereIsHome: 'ここがホームだよ〜、ゆっくりしてね🐼',
      missionCleared: 'ミッション達成！えらいえらい〜🐼✨'
    },
    profile: {
      nick: 'ニックネーム',
      bio: '自己紹介文（任意）',
      bioPh: '例：三日坊主歴10年。ゆるく再スタート中です🐼',
      oneline: 'ひとこと（任意）',
      onelinePh: '未記入でもOK',
      favActs: '好きな運動（複数OK・任意）',
      pace: '活動ペース（任意）',
      area: '居住地域（任意・都道府県まで）',
      publicOn: 'プロフィールを公開する',
      publicSub: 'オフにすると、他の人にはニックネームだけ表示されるよ',
      edit: '編集',
      keepGoing: '🐼 ゆるいっぽ継続中',
      statDays: '継続日数',
      statCount: '運動回数',
      statCheer: '応援した数',
      recent: '📝 最近の記録',
      logout: 'ログアウト',
      photoChange: '📷 写真を変更',
      photoDelete: '画像を削除する',
      charsLeft: 'あと{n}文字',
      publicAria: '公開設定',
      saving: '保存中…',
      save: '保存',
      since: '2024年2月から参加',
      private: '🔒 非公開',
      savedToast: 'プロフィールを保存しました 🐼',
      imgFail: '画像を保存できなかったよ。入力はそのままなので、もう一度保存してね🐼',
      syncFail: 'プロフィールを保存できなかったよ。もう一度保存してね🐼',
      partUp: '画像は送れたけど、プロフィールを保存できなかったよ。もう一度保存してね🐼',
      partDel: '画像は削除したけど、プロフィールを保存できなかったよ。もう一度保存してね🐼',
      notLoaded: 'サーバーのプロフィールをまだ読み込めていないよ。読み込んでから保存してね🐼',
      reload: 'もう一度読み込む',
      editTitle: 'プロフィール編集',
      editSub: 'ぜんぶ任意だよ。埋めなくても大丈夫🐼'
    }
  },
  en: {
    mood: {
      q: 'How are you feeling today?',
      qSub: 'Picking a mood is enough to start',
      aiChip: 'Suggestions adapt',
      check: 'Mood check with Panjiro',
      todayRec: "Today's idea: ",
      catChange: 'Want a different activity? Tap here',
      todayGoal: "Today's little goal",
      catOk: '{cat} days can be easy too',
      catWord: 'A word for this activity',
      stamps: '🐼 This week, gently'
    },
    status: {
      retDone: 'Logged today. Small wins like this are the strong ones ✨',
      retFirst: 'For your first one, a 30-second stretch is a pass 🐼',
      ret7: 'Been a while? No problem. Coming back is the win.',
      ret3: 'A small gap is fine. Restarting is the skill.',
      retStreak7: 'Seven days and counting. A light one keeps it going.',
      retStreak3: 'Nice rhythm. Still no need to push 🐼',
      retDefault: 'Only if you feel like it today. Opening the app already counts.',
      lv4: 'Yuru sage',
      lv4next: 'You are firmly a "person who keeps going" now',
      lv3: 'Yuru master',
      lv3next: '14 days in a row unlocks Yuru sage',
      lv2: 'Yuru regular',
      lv2next: '7 logs unlocks Yuru master',
      lv1: 'Yuru beginner',
      lv1next: '3 logs unlocks Yuru regular',
      b1: 'First step',
      b2: '3 easy days',
      b3: '7-day try',
      b4: 'Mixed it up',
      b5: 'Regular',
      missionDone: "Today's mission done",
      missionDoneText: "Lovely. Tomorrow's can be easy too 🐼",
      pandaPoint: 'Panda points',
      roomLink: 'Room link',
      roomLinkText: '{n} missions add furniture to your room'
    },
    mem: {
      daysMovedTag: '{n} days moved',
      begin: 'The beginning',
      card: '📖 Memory album',
      album: 'Memory album',
      future: 'Coming up',
      emptyBody: '"This time last year" collects here. Start with one log today.',
      lastYear: 'This time last year',
      lastYearBody: 'In {m} {y} you were doing a lot of {act}.',
      thatDay: 'You, back then',
      thatDayBody: 'Your first log was {act} on {date}. It has kept going gently since.',
      thisMonth: '{m}',
      lastMonth: 'Last month',
      dayUnit: 'd',
      noRecord: 'Nothing yet',
      exercise: 'movement'
    },
    sns: {
      title: 'Community',
      sub: 'No need to be perfect. Cheer on anyone who keeps showing up',
      recordAndPost: '✨ Log a workout and share it',
      autoPost: 'Did some {act} today~',
      autoPostOther: 'Got a little movement in today~',
      autoPostFallback: 'Moved a little today~',
      reload: 'Reload',
      reloadAgain: 'Try again',
      loading: 'Loading…',
      loadingSub: 'Just a moment',
      loadErr: "That didn't load properly",
      loadErrSub: 'Try again where the signal is better',
      needLogin: 'Log in to see everyone\u2019s posts',
      needLoginSub: 'While you are just trying it out, your logs stay with you.\nNo rush at all',
      noFollowing: 'No posts from people you follow yet',
      noFollowingSub: 'Tap someone\u2019s icon to follow them',
      seeAll: 'See all posts',
      noPosts: 'No posts yet',
      noPostsSubMe: 'Share your little bit from today.\nOne minute or a single stretch is very welcome',
      noPostsSubOther: 'Let\u2019s wait and see what they share',
      noPostsSubSelf: 'Share your little bit from today',
      end: 'Thanks for reading this far 🐼',
      composeTitle: 'Share your little bit from today',
      composePh: 'Something like "walked for 10 minutes today"',
      post: 'Post',
      posting: 'Posting…',
      posted: 'Posted ✨',
      cheered: 'Cheer sent 🌿',
      deleted: 'Post deleted',
      delete: 'Delete',
      noComments: 'No comments yet. Say the first hello 🐼',
      commentPh: 'Say something kind…',
      send: 'Send',
      back: '← Back',
      profile: 'Profile',
      posts: 'Posts',
      following: 'Following',
      followers: 'Followers',
      follow: 'Follow',
      unfollow: 'Following',
      followed: 'Followed 🌿',
      unfollowed: 'Unfollowed',
      selfProfile: 'This one is your own profile 🐼',
      ofProfile: "'s profile",
      me: '(you)',
      errConnect: "Can't reach the community right now 🐼",
      errSetup: 'The community is not set up yet (check the database setup) 🐼',
      errDenied: "You can't do that one 🐼",
      errDup: 'Already added 🐼',
      errProfile: 'Something tripped up while setting up your profile 🐼',
      errProfileRead: "Couldn't read that profile 🐼",
      errCount: "Couldn't read the counts 🐼",
      needLoginPost: 'Log in to post 🐼',
      needLoginReact: 'Log in to react 🐼',
      needLoginComment: 'Log in to comment 🐼',
      needLoginFollow: 'Log in to follow 🐼',
      needText: 'Add a few words or pick an activity 🐼',
      needComment: 'Write a comment first 🐼',
      noSelfFollow: "You can't follow yourself 🐼",
      friend: 'YuruIppo friend',
      guestOnly: 'You are in trial mode, so this stayed in your own logs 🐼',
      reactions: 'Gentle reactions',
      commentsBtn: '💬 Comments',
      postedTL: 'Shared to the timeline ✨',
      photoAdd: '📷 Add a photo',
      photoChange: 'Change',
      photoRemove: 'Remove photo',
      photoPreparing: 'Getting your photo ready… 🐼',
      photoAlt: 'Photo in post',
      photoTypeErr: 'Please pick a jpg, png or webp photo 🐼',
      photoTooBig: 'That photo is too big. Try another one 🐼',
      photoLoadErr: "Couldn't load that photo. Try another one 🐼",
      photoUploadErr: "Couldn't send the photo, so nothing was posted yet 🐼",
      alreadyPosted: 'This log has already been shared 🐼',
      photoWillShare: '📷 Your photo will be shared too'
    },
    week: {
      past7: 'Last 7 days',
      past1y: 'Last 12 months',
      monthRecords: 'Logs from {m} {y}',
      movedDays: '{n} days moved / most often: {top}',
      showAll: 'See all {n} logs this month',
      comeback: '🔄 Times you came back',
      comebackUnit: '',
      comebackNote: 'How often you moved again after a week or more away. ',
      comebackNote2: 'Coming back matters more than never stopping',
      comebackNote3: '.',
      dowList: 'Sun,Mon,Tue,Wed,Thu,Fri,Sat',
      calTitle: '{m} {d}, {y}{extra}',
      calExtra: ' · {n}',
      title: 'Memories and logs',
      sub: 'Look back gently by week, month or year',
      t7: '7 days',
      t1m: '1 month',
      t1y: '1 year',
      last7: 'Last 7 days',
      prevMonth: '‹ Prev',
      nextMonth: 'Next ›',
      thisMonth: 'This month',
      pickMonth: 'Pick a month to view',
      daysMoved: 'days moved',
      nostalgia: '🕰 A while back',
      noMonth: 'Nothing logged that month. Those months happen too 🐼',
      breakdown: '🏆 By activity (all time)',
      times: '',
      close: 'Close',
      dows: 'SMTWTFS',
      ym: '{m} {y}',
      ymd: '{m} {d}, {y}'
    },
    capsule: {
      letterFrom: 'A letter from you on {date} 🐼',
      openDate: 'Opens: {date}',
      createdAt: 'Written: {date}',
      opened: 'Opens {date}',
      title: '📮 Time capsule',
      sub: 'Send a note to your future self',
      saved: ' saved',
      arrived: 'A delivery for you!',
      readAgain: 'Read again',
      open: 'Open it',
      keeping: '🐼 Panjiro keeps it safe until the day it opens',
      ph: 'e.g. A bit tired lately, but I hope future me is smiling.',
      needText: 'Write a few words to your future self',
      photoAdd: 'Add a photo',
      photoChange: 'Change photo',
      photoRemove: 'Remove photo',
      save: 'Save it for future you 📮',
      keepingList: 'Letters being kept',
      empty: 'No letters being kept yet',
      fromPast: 'A letter arrived from past you',
      fromPastLine: '🐼 "You were doing just fine back then"',
      altPhoto: 'Time capsule photo',
      altMemory: 'Memory photo',
      m1: 'In 1 month',
      m3: 'In 3 months',
      m6: 'In 6 months',
      m12: 'In 1 year',
      capsuleCount: '⏳ Time capsules: {n}',
      wait: '(the opening day is a treat)'
    },
    photo: {
      typeErr: 'Please pick a jpg, png or webp image 🐼',
      tooBig: 'That image is a bit big (8MB max). Try another one 🐼',
      readErr: "Couldn't read that image. Try a different one 🐼",
      readErr2: "Couldn't read that image 🐼",
      pickFile: 'Please pick an image file',
      loadErr: "Couldn't load that photo",
      avatarErr: "Couldn't load that image 🐼",
      saveErr: "Couldn't save that. Wanna try again? 🐼"
    },
    demo: {
      today: 'Today',
      yest: 'Yesterday'
    },
    misc: {
      you: 'you',
      notSet: 'Not set',
      minutes: '{n} min',
      count: '{n}',
      pt: '{n} pt'
    },
    ui: {
      gotIt: 'Got it',
      close: 'Close',
      tapToSkip: 'Tap to continue',
      rewardTitle: 'Reward unlocked!',
      rewardText: 'You kept going. That is genuinely lovely 🐼',
      roomStatusAria: 'It is {band}, {time}, season: {season}',
      motionAria: 'Turn Panjiro movement {state}',
      soundAria: 'Turn sound {state}',
      on: 'on',
      off: 'off',
      mdGrew: '🐼 Your room grew a little',
      mdFurniture: '🏠 Furniture',
      mdTalklog: '💬 Chat log',
      mdAlbum: '📷 Memory album',
      mdSettings: '⚙️ Panda Room settings',
      mdMission: "🎯 Today's mission",
      mdGift: '🎁 Gifts',
      mdShop: '🛒 Shop',
      minAgo: '{n} min ago',
      hourAgo: '{n} h ago',
      dayAgo: '{n} d ago',
      pfHeadMsg: 'Good to see you today',
      pfHeadSub: 'Snacks are allowed. Keep it easy and enjoyable',
      pfNoRecord: 'No records yet, but you showed up today. That alone is worth celebrating. 🐼',
      pfStartedToday: '{name}, you made your first record today. That alone is worth celebrating. 🐼',
      pfSince: '"{name} started {days} days ago, and came back again today. That alone is plenty."'
    },
    confirm: {
      badge: 'Step 1 done',
      title: 'We sent you a confirmation email.',
      to: 'Sent to {email}',
      body: 'Open the link in the email to finish signing up.',
      resend: 'Resend confirmation email',
      back: 'Back to Log In',
      spam: "If you don't see it, check your spam or junk folder."
    },
    msg: {
      loading: 'Loading...',
      emailRequired: 'Please enter your email address.',
      emailInvalid: 'Please enter a valid email address.',
      passRequired: 'Please enter your password.',
      passShort: 'Your password needs at least 8 characters.',
      serverFail: "We couldn't reach the server. Please try again.",
      loginFailed: "We couldn't log you in. Please check your email and password.",
      signupOk: "You're all set. Let's set up your profile 🐼",
      alreadyRegistered: 'This email may already be registered. Try logging in instead.',
      signupFailed: "We couldn't create your account. Please try again in a moment.",
      resendOk: 'We sent the confirmation email again 🐼',
      resendFail: "We couldn't resend it. Please try again in a moment.",
      resetSent: 'We sent you a password reset email. Open the link inside 🐼',
      resetFail: "We couldn't send it. Please try again in a moment.",
      googleConfig: 'Google sign-in needs to be configured.'
    },
    alt: {
      welcomeHero: 'Panjiro holding pizza and ramen. Panjiro cheers you on, the Panda Room grows, and your logs become encouragement for your future self',
      obWelcome: 'Panjiro waving hello',
      obTalk: 'Panjiro saying something kind',
      obRoom: 'Panjiro relaxing in the Panda Room',
      panjiro: 'Panjiro',
      room: 'Panda Room',
      recPhoto: 'Logged photo',
      pickedPhoto: 'Selected photo',
      avatar: 'Profile photo'
    },
    header: {
      weekLabel: 'This week',
      weekValue: 'Going nicely',
      showedUp: 'Showing up already counts',
      defaultMsg: 'Nice to see you today',
      defaultSub: 'Taking it easy and still showing up. That is the hard part 💗'
    },
    common: {
      back: '← Back',
      next: 'Next',
      cancel: 'Not now',
      close: 'Close',
      or: 'or',
      sending: 'Sending…',
      checking: 'Just a sec…',
      ok: 'Got it!'
    },
    safety: {
      tooFastPost: 'Please wait a moment before posting again.',
      tooFastComment: 'Please wait a moment before commenting again.',
      blocked: "This content can't be posted. Please revise it and try again."
    },
    legal: {
      terms: 'Terms of Service',
      privacy: 'Privacy Policy',
      guidelines: 'Community Guidelines',
      contact: 'Contact',
      deletionPage: 'Account deletion',
      linksTitle: 'Legal & privacy',
      age13: 'I am 13 years of age or older.',
      age13Need: 'You need to be 13 or older to sign up. Please tick the box 🐼',
      agreePre: 'By creating an account, you agree to the ',
      agreeMid: ' and ',
      agreeSuf: '.',
      deleteAccount: 'Delete account',
      del1Title: 'Delete your account?',
      del1Body: 'Your profile, posts, comments, activity logs and everything else tied to this account will be deleted. This cannot be undone.',
      del1Go: 'Continue to delete',
      del2Title: 'Are you sure?',
      del2Body: 'This cannot be undone. Once deleted, there is no way to pick up where you left off.',
      del2Confirm: 'Delete account',
      deleting: 'Deleting…',
      delFail: "We couldn't delete your account. Please check your connection and try again.",
      delFailContact: 'If this keeps happening, please contact us',
      delNeedLogin: 'You need to be signed in to delete an account 🐼',
      delPending: 'We have received your deletion request. Confirming the deletion takes a little time.',
      delDone: 'Your account has been deleted.',
      menuAria: 'Post menu',
      report: 'Report post',
      reportComment: 'Report comment',
      reportUser: 'Report user',
      reportTitle: 'Report',
      reportSub: 'Tell us what the problem is. Only we can see this.',
      reasonHarassment: 'Harassment or abuse',
      reasonInappropriate: 'Inappropriate content',
      reasonSpam: 'Spam',
      reasonPersonal: 'Personal information',
      reasonDangerous: 'Dangerous content',
      reasonOther: 'Something else',
      reportNotePh: 'Anything else you want to add (optional)',
      reportSend: 'Send report',
      reportSending: 'Sending…',
      reportDone: 'Thanks. We have received your report 🐼',
      reportDup: 'You have already reported this 🐼',
      reportUserDup: 'You have already reported this user 🐼',
      reportFail: "We couldn't send that report. Please try again 🐼",
      reportNeedReason: 'Please pick one reason 🐼',
      block: 'Block this user',
      unblock: 'Unblock',
      blockTitle: 'Block this user?',
      blockBody: "You won't see posts or comments from {name} any more, and any follow between you will be removed. You can unblock later.",
      blockDo: 'Block',
      blockedToast: 'Blocked',
      unblockedToast: 'Unblocked',
      blockFail: "We couldn't block that user. Please try again 🐼",
      blockedUser: 'You have blocked this user',
      blockedHidden: 'Hidden because you blocked this user',
      blockList: 'Blocked users',
      blockListEmpty: 'You have not blocked anyone',
      blockListOpen: 'See blocked users',
      blockListClose: 'Close',
      blockListLoad: 'Loading…'
    },
    lang: {
      label: 'Language',
      ja: '日本語',
      en: 'English',
      switchAria: 'Switch language'
    },
    brand: {
      name: 'YuruIppo Club',
      badge: '🐼 YuruIppo Club',
      panjiro: 'Panjiro'
    },
    welcome: {
      lead: 'Pizza, ramen and all. A gentle fitness app that cheers you on instead of pushing you.',
      srTitle: "You moved today. That's enough. Panjiro and the YuruIppo Club.",
      trialLater: 'You can set a nickname and favorite activities later in Profile 🐼',
      ctaStart: 'Start for free',
      ctaTrial: 'Just look around first',
      ctaLogin: 'Log in or sign up',
      toRegister: 'Continue to sign up',
      imgAlt: 'Panjiro the panda',
      s1tag: 'STEP 1',
      s1title: 'Pick how you feel',
      s1text: "Great day or rough day, both are fine. Just tap a mood and Panjiro will find today's pace with you.",
      s2tag: 'STEP 2',
      s2title: 'Try a tiny mission',
      s2text: 'Three minutes is plenty. Finish one and your panda points and rewards grow.',
      s3tag: 'STEP 3',
      s3title: 'Enjoy the Panda Room',
      s3text: 'Moving, chatting, photos and time capsules all add furniture and memories.'
    },
    auth: {
      resetBadge: 'Password reset',
      resetTitle: 'Forgot your password?',
      resetLead: "Pop in the email you signed up with and we'll send you a reset link 🐼",
      sendReset: 'Send reset email',
      backToLogin: '← Back to log in',
      title: "Let's keep it easy together",
      leadGate: 'Sign up or log in with your email. You can also try the demo without an account. 🐼',
      leadReg: 'Sign up or log in with your email. Trying the demo first is fine too. 🐼',
      tabRegister: 'Sign up',
      tabLogin: 'Log in',
      email: 'Email',
      password: 'Password',
      passwordPh: '8 characters or more',
      passwordPhLogin: 'Password',
      forgot: 'Forgot your password?',
      submitRegister: '✨ Start for free ✨',
      submitLogin: 'Log in',
      google: 'Continue with Google',
      trial: 'Skip email, just try it out',
      toRegisterScreen: 'Go to sign up'
    },
    onboard: {
      c1title: "You moved today. That's enough.\nPanjiro and the YuruIppo Club.",
      c1text: 'No need to push. Get a little healthier while someone cheers you on.',
      c1btn: 'Start',
      c2title: 'Tired days and\nate-too-much days are fine.',
      c2text: 'The Panda Room listens and says something kind, whatever mood you are in.',
      c2btn: 'Next',
      c3title: "Move a little and\nPanjiro's room grows",
      c3text: 'Collect furniture and build a Panda Room that is all yours.',
      c3btn: 'Start for free',
      f1: '🌱 A minute counts',
      f2: '🍜 Eating is fine',
      f3: '✨ Always cheered on'
    },
    setup: {
      ph1: 'Nice to meet you!',
      ph1sub: 'Any kind of movement counts. Keeping it easy is the point',
      q1: 'What do you usually do?',
      q1sub: 'Pick as many as you like. You can change this later.',
      q2: 'How often are you aiming for?',
      note: "No big goals needed. Once a week is plenty. Panjiro only moves once a week too 😂",
      next: 'Continue',
      ph2: 'Almost there!',
      ph2sub: 'What should we call you?',
      q3: 'Your name?',
      nick: 'Nickname',
      nickPh: 'e.g. Sleepy Panda',
      bio: 'A few words (optional)',
      bioPh: 'e.g. Expert at quitting on day three',
      start: 'Start'
    },
    nav: {
      home: 'Home',
      community: 'Community',
      record: 'Log',
      weekly: 'This week',
      profile: 'Profile'
    },
    home: {
      greet: 'Hi, {name}',
      subDone: "You showed up and moved today. That already counts",
      subComeback: 'Welcome back. Really glad you came by again',
      subDefault: 'Taking it easy and still showing up. That is the hard part 💗',
      roomVisit: "🐼 Visit Panjiro's room",
      roomBack: '← Back to home',
      roomTitle: "Panjiro's place",
      ctaTitle: "Log today's movement",
      ctaSub: 'Three taps and done',
      dailyLabel: 'Note of the day',
      dailyDay: 'Day {n} of 365',
      comebackTitle: '🐼 Welcome back',
      comebackText: "It has been a little while, and it's lovely to see you. Ten minutes of stretching is plenty for today.",
      recentTitle: '📝 Recent logs',
      noRecord: 'Nothing logged yet',
      aiName: 'Yuru',
      photoMark: '📷 Photo'
    },
    report: {
      title: 'What did you do today?',
      titlePost: 'Log it and share to the timeline',
      sub: 'Anything counts. You can keep a photo with it',
      subPost: 'This gets shared with everyone as you log it',
      photo: 'Photo (optional)',
      photoHint: 'The gym, a walking path, even ramen can be a memory',
      photoAdd: 'Add a photo',
      photoChange: 'Change photo',
      photoLoading: 'Shrinking your photo… 🐼',
      photoCaption: 'This photo stays in your log and memory album',
      photoCaptionPost: 'This photo stays in your log and is also shared on the timeline',
      note: 'A quick note (optional)',
      notePh: 'Something like "moved a lot today!"',
      submit: 'Log it ✓',
      submitPost: 'Log and share ✨'
    },
    reaction: {
      recorded: 'logged. Nice one!',
      fromPanjiro: 'A word from Panjiro',
      milestone: '🎉 That makes {n}. Easygoing, and still going.',
      newFurn: 'Oh…?',
      newFurnGet: ' arrived!',
      newFurnRoom: "It's in the Panda Room now 🐼",
      goRoom: 'Go see it',
      postTL: 'Share to\ntimeline',
      goHome: 'Back to home',
      skip: 'Skip'
    },
    room: {
      firstGreet: "The room's still empty, but we'll fill it up together 🐼",
      title: '🏠 Panda Room',
      sub: "Panjiro's cosy space. Tap him to say hello",
      tapAria: 'Say hello to Panjiro',
      swipe: '← Swipe left and right to look around →',
      missionAria: "Today's tiny mission",
      missionTitle: "🎯 Today's tiny mission",
      missionDone: 'Done for today 🐼✨',
      missionBtn: 'Did it!',
      log: 'See the log',
      closeTalk: 'Close the chat',
      hsFurniture: 'Furniture',
      hsTalklog: 'Chat log',
      hsGift: 'Gifts',
      hsAlbum: 'Album',
      hsSettings: 'Settings',
      hsShop: 'Shop',
      hsMission: 'Mission',
      hsHome: 'Home',
      peek: 'Take a look inside',
      nextFun: 'Coming up next: ',
      memories: '🎗️ Memory collection',
      emptyTalk: 'No chats yet.',
      emptyTalkSub: 'Tap Panjiro and he will say something 🐼',
      emptyMemory: 'No memories yet.',
      emptyMemorySub: 'They grow as you log your movement 🐼',
      setMotion: 'Panjiro movement',
      setMotionSub: 'Turn tap effects on or off',
      setSound: 'Sound',
      setSoundSub: 'A small sound when you tap',
      setNight: 'Night mode',
      setNightSub: 'The room turns to evening from 6pm to 6am',
      setAuto: 'Auto',
      setBright: 'Always bright',
      setNote: 'Settings are saved on this device',
      gotItem: ' arrived!',
      gotItemSub: '{name} is in the Panda Room now',
      future: 'Coming later',
      waiting: 'Unlocked! New furniture arrives one piece a day',
      errTitle: 'Sorry, the room is taking a little break',
      errSub: 'Try opening it once more',
      errHome: 'Back to home',
      unlocked: 'unlocked',
      missionDoneToday: 'Already done today. Lovely 🐼✨',
      missionDoBtn: 'Done!',
      missionFromHome: 'You can finish this from the home screen 🐼',
      missionTotal: 'Finished so far: {n}',
      comingSoon: 'Opening soon 🐼',
      comingSoonSub: 'Something to look forward to',
      hereIsHome: 'This is home. Make yourself comfy 🐼',
      missionCleared: 'Mission done! Lovely work 🐼✨'
    },
    profile: {
      nick: 'Nickname',
      bio: 'About you (optional)',
      bioPh: 'e.g. Ten years of quitting on day three. Starting again, gently 🐼',
      oneline: 'A few words (optional)',
      onelinePh: 'Leaving this empty is fine',
      favActs: 'What you enjoy (optional)',
      pace: 'Your pace (optional)',
      area: 'Where you are (optional)',
      publicOn: 'Show my profile to others',
      publicSub: 'Turn this off and others will only see your nickname',
      edit: 'Edit',
      keepGoing: '🐼 Taking it easy, still going',
      statDays: 'Day streak',
      statCount: 'Sessions',
      statCheer: 'Cheers given',
      recent: '📝 Recent logs',
      logout: 'Log out',
      photoChange: '📷 Change photo',
      photoDelete: 'Remove photo',
      charsLeft: '{n} characters left',
      publicAria: 'Profile visibility',
      saving: 'Saving...',
      save: 'Save',
      since: 'Member since Feb 2024',
      private: '🔒 Private',
      savedToast: 'Profile saved 🐼',
      imgFail: "Couldn't save the photo. Your changes are still here, so please save again 🐼",
      syncFail: "Couldn't save your profile. Please save again 🐼",
      partUp: "The photo was sent, but your profile wasn't saved. Please save again 🐼",
      partDel: "The photo was removed, but your profile wasn't saved. Please save again 🐼",
      notLoaded: "Your profile hasn't loaded from the server yet. Load it before saving 🐼",
      reload: 'Load again',
      editTitle: 'Edit profile',
      editSub: 'All optional. Leave anything blank 🐼'
    }
  }
};
const SUPABASE_URL = 'https://offline.invalid';
const SUPABASE_ANON_KEY = 'sb_publishable_OFFLINE_ONLY_NOT_REAL';
const YT_RECOVERY_RETURN = (() => {
  try {
    return new URLSearchParams(location.hash.slice(1)).get('type') === 'recovery';
  } catch (e) {
    return false;
  }
})();
function ytRecoveryRemember(uid) {
  try {
    if (uid) sessionStorage.setItem('yt-password-recovery-user', uid);else sessionStorage.removeItem('yt-password-recovery-user');
  } catch (e) {}
}
function ytRecoveryPending(uid) {
  try {
    return !!uid && sessionStorage.getItem('yt-password-recovery-user') === uid;
  } catch (e) {
    return false;
  }
}
const supabaseClient = window.supabase ? window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY, window.YT_NATIVE.clientOptions(SUPABASE_URL)) : null;
if (supabaseClient) window.YT_NATIVE.attach(supabaseClient);
const APP_PUBLIC_URL = 'https://yurutore-club.netlify.app/';
const LEGAL_URLS = {
  terms: '/terms/',
  privacy: '/privacy/',
  guidelines: '/community-guidelines/',
  contact: '/contact/',
  deletion: '/account-deletion/'
};
const LEGAL_EFFECTIVE_DATE = '2026-09-08';
const REPORT_REASONS = [{
  id: 'harassment',
  key: 'legal.reasonHarassment'
}, {
  id: 'inappropriate',
  key: 'legal.reasonInappropriate'
}, {
  id: 'spam',
  key: 'legal.reasonSpam'
}, {
  id: 'personal_info',
  key: 'legal.reasonPersonal'
}, {
  id: 'dangerous',
  key: 'legal.reasonDangerous'
}, {
  id: 'other',
  key: 'legal.reasonOther'
}];
function authRedirectTo() {
  return window.YT_NATIVE.redirectUrl;
  try {
    const h = location.hostname || '';
    const isLocal = h === 'localhost' || h === '127.0.0.1' || h === '::1' || h === '' || h.endsWith('.local');
    if (isLocal) return location.origin + location.pathname;
    return APP_PUBLIC_URL;
  } catch (e) {
    return APP_PUBLIC_URL;
  }
}
function cleanAuthUrl() {
  try {
    const url = new URL(location.href);
    let dirty = false;
    ['code', 'error', 'error_description', 'error_code', 'state', 'provider_token'].forEach(k => {
      if (url.searchParams.has(k)) {
        url.searchParams.delete(k);
        dirty = true;
      }
    });
    if (/access_token|refresh_token|provider_token/.test(url.hash || '')) {
      url.hash = '';
      dirty = true;
    }
    if (dirty) history.replaceState({}, document.title, url.pathname + (url.search || '') + (url.hash || ''));
  } catch (e) {}
}
function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email || '').trim());
}
function validateAuthInput(email, pass, mode) {
  const e = String(email || '').trim();
  const p = String(pass || '');
  if (!e) return t('msg.emailRequired');
  if (!isValidEmail(e)) return t('msg.emailInvalid');
  if (!p) return t('msg.passRequired');
  if (mode !== 'login' && p.length < 8) return t('msg.passShort');
  return null;
}
const ACTS = [{
  id: 'walk',
  label: 'ウォーキング',
  icon: '🚶',
  label_en: 'Walking',
  post_en: 'walking'
}, {
  id: 'run',
  label: 'ランニング',
  icon: '🏃',
  label_en: 'Running',
  post_en: 'running'
}, {
  id: 'stretch',
  label: 'ストレッチ',
  icon: '🧘',
  label_en: 'Stretching',
  post_en: 'stretching'
}, {
  id: 'gym',
  label: 'ジム',
  icon: '🏋️',
  label_en: 'Gym',
  post_en: 'gym training'
}, {
  id: 'home',
  label: '自宅トレ',
  icon: '💪',
  label_en: 'Home workout',
  post_en: 'home workout'
}, {
  id: 'other',
  label: 'その他',
  icon: '✨',
  label_en: 'Something else'
}];
const FREQS = [{
  id: '1-2',
  label: '週1〜2回',
  label_en: 'Once or twice a week'
}, {
  id: '3-4',
  label: '週3〜4回',
  label_en: 'Three or four times a week'
}, {
  id: 'daily',
  label: '毎日少しずつ',
  label_en: 'A little every day'
}];
const SUPPORT_CATS = [{
  id: 'walk',
  label: 'ウォーキング',
  icon: '🚶',
  label_en: 'Walking'
}, {
  id: 'run',
  label: 'ランニング',
  icon: '🏃',
  label_en: 'Running'
}, {
  id: 'gym',
  label: 'ジム',
  icon: '🏋️',
  label_en: 'Gym'
}, {
  id: 'home',
  label: '自宅トレ',
  icon: '💪',
  label_en: 'Home workout'
}, {
  id: 'stretch',
  label: 'ストレッチ',
  icon: '🧘',
  label_en: 'Stretching'
}, {
  id: 'other',
  label: 'その他',
  icon: '✨',
  label_en: 'Something else'
}];
const MOODS = [{
  id: 'genki',
  emoji: '😊',
  panda: 'happy',
  label: '元気！',
  tone: 'やる気まんまん',
  message: 'やる気まんまん！今日もいけるよ〜🐼✨',
  goal: 'いつもより＋3分だけ動いてみる',
  cat: 'walk',
  label_en: 'Good!',
  tone_en: 'Feeling it',
  message_en: 'Nice energy today. Use a little of it 🐼✨',
  goal_en: 'Add 3 minutes to whatever you do'
}, {
  id: 'tired',
  emoji: '😵',
  panda: 'tired',
  label: '疲れた…',
  tone: 'ゆるっといこ',
  message: '無理しなくて大丈夫〜。開いただけで、もうえらいよ〜',
  goal: '肩回し30秒か深呼吸だけ',
  cat: 'stretch',
  label_en: 'Tired…',
  tone_en: 'Take it easy',
  message_en: 'No need to push. You showed up, and that already counts 🐼',
  goal_en: '30 seconds of shoulder rolls, or just breathe'
}, {
  id: 'sleepy',
  emoji: '😴',
  panda: 'sleepy',
  label: '眠い…',
  tone: '軽めでOK',
  message: 'ねむねむモード…。今日は軽めでOK〜。寝る準備もゆるいっぽだよ💤',
  goal: '寝る前ストレッチ1分',
  cat: 'stretch',
  label_en: 'Sleepy…',
  tone_en: 'Light is fine',
  message_en: 'Sleepy mode. Light is perfect today. Getting ready for bed counts too 💤',
  goal_en: 'One minute of stretching before bed'
}, {
  id: 'ate',
  emoji: '🍜',
  panda: 'food',
  label: '食べすぎた！',
  tone: 'チャラでOK',
  message: 'おいしいものは正義〜。3分歩けば今日は大勝利🍜',
  goal: '食後に3分だけ歩く',
  cat: 'walk',
  label_en: 'Ate too much!',
  tone_en: 'All square',
  message_en: 'Tasty things are never wrong. A 3-minute walk and today is a win 🍜',
  goal_en: 'A 3-minute walk after eating'
}];
function moodInfo(id) {
  return MOODS.find(m => m.id === id) || MOODS[0];
}
function timeBand() {
  const h = new Date().getHours();
  if (h >= 5 && h < 10) return 'morning';
  if (h >= 10 && h < 17) return 'day';
  if (h >= 17 && h < 22) return 'night';
  return 'late';
}
function pandaEmotion({
  moodId,
  streak = 0,
  visits = 1,
  todayDone = false,
  isComeback = false
}) {
  const band = timeBand();
  if (todayDone) return {
    variant: 'done',
    title: 'ごきげんパンダ',
    tag: '記録完了！',
    line: '気持ちよかった〜！今日の記録ありがとう。ゆるパンダ、かなり喜んでるよ〜',
    tip: '今日はもう合格。追加するならストレッチ1分だけでOK',
    bg: 'linear-gradient(135deg,#fff7d8,#e9fff5)',
    border: '#f0d98c'
  };
  if (isComeback) return {
    variant: 'comeback',
    title: 'おかえりパンダ',
    tag: '待ってたよ〜',
    line: '少し空いても大丈夫。また来てくれたのが一番うれしいよ。',
    tip: '今日は30秒だけで十分。戻れた自分を褒めよう',
    bg: 'linear-gradient(135deg,#fff1ed,#fff8e8)',
    border: '#ffc9b5'
  };
  if (moodId === 'sleepy' || band === 'late') return {
    variant: 'sleepy',
    title: 'ねむねむパンダ',
    tag: '回復優先',
    line: 'ねむねむモード…。今日は軽めでOK〜。寝る準備も立派なゆるいっぽだよ。',
    tip: 'おすすめは寝る前ストレッチ1分だけ',
    bg: 'linear-gradient(135deg,#eef4ff,#fff7fb)',
    border: '#cbd8ff'
  };
  if (moodId === 'tired') return {
    variant: 'tired',
    title: 'よりそいパンダ',
    tag: 'ゆるっといこ',
    line: '疲れてるのに開いたの、ほんと偉い。無理しなくて大丈夫〜',
    tip: '肩回し・深呼吸・水を飲むだけでも勝ち',
    bg: 'linear-gradient(135deg,#f2fff9,#fffdf4)',
    border: '#cfeee0'
  };
  if (moodId === 'ate') return {
    variant: 'food',
    title: 'もぐもぐパンダ',
    tag: '罪悪感ゼロ',
    line: 'おいしいものは正義〜。動いたらチャラだよ〜！',
    tip: '食後に3分だけ歩くか、記録だけ残そう',
    bg: 'linear-gradient(135deg,#fff7e8,#fff1f1)',
    border: '#ffd79d'
  };
  if (streak >= 7) return {
    variant: 'crown',
    title: '常連パンダ',
    tag: 'かなり継続中',
    line: 'このペース、もう習慣の入口にいるよ。無理せず続けるのが強い！',
    tip: '今日は流れを切らない程度に軽くでOK',
    bg: 'linear-gradient(135deg,#eafff6,#f2fff0)',
    border: '#b7ead2'
  };
  if (streak >= 3) return {
    variant: 'happy',
    title: '応援パンダ',
    tag: 'いい流れ',
    line: 'いい感じに続いてるね。今日はちょっとだけ動けたら最高！',
    tip: 'いつもより＋1分だけやってみよう',
    bg: 'linear-gradient(135deg,#f4fff9,#fffdf2)',
    border: '#d7efd5'
  };
  if (band === 'morning') return {
    variant: 'morning',
    title: '朝活パンダ',
    tag: 'おはよ〜',
    line: '朝に開けたのすごい！今日もいい日になるよ〜',
    tip: '外の空気を吸うだけでも合格',
    bg: 'linear-gradient(135deg,#fff8d8,#eafff8)',
    border: '#f1dc8c'
  };
  if (band === 'night') return {
    variant: 'night',
    title: '夜の見守りパンダ',
    tag: 'おつかれさま',
    line: '今日も一日おつかれさま。夜は軽めに整えるだけで十分だよ。',
    tip: '寝る前に首・肩をゆっくり回そう',
    bg: 'linear-gradient(135deg,#eef4ff,#f6fff9)',
    border: '#ccd8ff'
  };
  return {
    variant: 'comeback',
    title: 'おかえりパンダ',
    tag: `来店${visits || 1}日目`,
    line: '今日も来てくれてうれしい！まずは気分を選ぶだけで一歩前進だよ。',
    tip: '30秒ストレッチか、記録だけでもOK',
    bg: 'linear-gradient(135deg,#ffffff,#f4fff9)',
    border: '#dceee8'
  };
}
function PandaMascot({
  variant = 'happy',
  size = 'lg'
}) {
  return React.createElement("div", {
    className: `panda-mascot panda-${variant} panda-${size}`,
    "aria-hidden": "true"
  }, React.createElement("div", {
    className: "panda-ear left"
  }), React.createElement("div", {
    className: "panda-ear right"
  }), React.createElement("div", {
    className: "panda-head"
  }, React.createElement("div", {
    className: "panda-eye-patch left"
  }, React.createElement("span", null)), React.createElement("div", {
    className: "panda-eye-patch right"
  }, React.createElement("span", null)), React.createElement("div", {
    className: "panda-blush left"
  }), React.createElement("div", {
    className: "panda-blush right"
  }), React.createElement("div", {
    className: "panda-nose"
  }), React.createElement("div", {
    className: "panda-mouth"
  })), React.createElement("div", {
    className: "panda-body"
  }, React.createElement("div", {
    className: "panda-belly"
  })), React.createElement("div", {
    className: "panda-paw left"
  }), React.createElement("div", {
    className: "panda-paw right"
  }), React.createElement("div", {
    className: "panda-prop"
  }), React.createElement("div", {
    className: "panda-badge-mark"
  }));
}
function MoodPandaFace({
  variant = 'happy'
}) {
  return React.createElement("div", {
    className: `mood-panda-face mood-face-${variant}`
  }, React.createElement(PandaMascot, {
    variant: variant,
    size: "sm"
  }));
}
function PandaEmotionCard({
  emotion
}) {
  return React.createElement("div", {
    className: "panda-emotion-card fade-up",
    style: {
      background: emotion.bg,
      borderColor: emotion.border
    }
  }, React.createElement("div", {
    className: "panda-emotion-face-wrap"
  }, React.createElement(PandaMascot, {
    key: emotion.variant,
    variant: emotion.variant,
    size: "lg"
  }), React.createElement("div", {
    className: "panda-emotion-sparkle"
  }, "\u2728")), React.createElement("div", {
    style: {
      flex: 1,
      minWidth: 0
    }
  }, React.createElement("div", {
    style: {
      display: 'flex',
      alignItems: 'center',
      gap: 6,
      marginBottom: 4,
      flexWrap: 'wrap'
    }
  }, React.createElement("div", {
    className: "panda-emotion-title"
  }, emotion.title), React.createElement("span", {
    className: "panda-emotion-tag"
  }, emotion.tag)), React.createElement("div", {
    className: "panda-emotion-line"
  }, emotion.line), React.createElement("div", {
    className: "panda-emotion-tip"
  }, "\u6B21\u306E\u4E00\u6B69\uFF1A", emotion.tip)));
}
const DAILY_SUPPORT = {
  walk: [{
    goal: '外の空気を吸えたらOK',
    word: 'ちょっと歩いただけでも、ちゃんと前進してるよ🐼'
  }, {
    goal: '5分だけでも外に出る',
    word: '玄関出た時点で今日は勝ち！'
  }, {
    goal: '景色を1つ見つける',
    word: '空見ただけでもリフレッシュ☁️'
  }, {
    goal: '無理せず歩く',
    word: 'ゆっくりでも続けるのが最強！'
  }, {
    goal: 'コンビニまで歩く',
    word: 'その一歩、ちゃんと意味あるよ🐼'
  }, {
    goal: 'イヤホンつけて気分転換',
    word: '好きな音楽と歩く日も大事🎧'
  }, {
    goal: '少し体を動かす',
    word: '0より1がえらい！'
  }, {
    goal: '疲れる前にやめる',
    word: '今日は“続けるための日”✨'
  }, {
    goal: '太陽を浴びる',
    word: '日光浴びるだけでも体喜んでる☀️'
  }, {
    goal: 'のんびり散歩する',
    word: '競争しない運動も最高だよ🐼'
  }],
  run: [{
    goal: 'ゆっくり走ってみる',
    word: '速さより、今日走ったことが大事🏃‍♂️'
  }, {
    goal: '5分だけ走る',
    word: '短くてもちゃんと積み上がってる！'
  }, {
    goal: '無理せずペース維持',
    word: '今日は“気持ちよく”が正解🐼'
  }, {
    goal: '外の風を感じる',
    word: '走ると頭もスッキリするね🌿'
  }, {
    goal: '疲れる前に終わる',
    word: '続けられる走り方が最強！'
  }, {
    goal: '音楽と一緒に走る',
    word: 'お気に入りBGMで気分アップ🎧'
  }, {
    goal: 'フォームを意識する',
    word: '今日は丁寧ランニングDAY✨'
  }, {
    goal: '景色を楽しむ',
    word: 'タイムより景色派でもいい🐼'
  }, {
    goal: '少し汗をかく',
    word: '今日もちゃんと動けてえらい！'
  }, {
    goal: '明日も走れる程度にする',
    word: '燃え尽きないのが“ゆるいっぽ流”🏃'
  }],
  gym: [{
    goal: '行けたら100点',
    word: 'ジム来ただけで強い！'
  }, {
    goal: '1種目だけやる',
    word: '今日は軽めでも全然OK👌'
  }, {
    goal: 'マシン1個触る',
    word: '継続してる自分がすごい！'
  }, {
    goal: '無理しない',
    word: '追い込みすぎないのも大事🐼'
  }, {
    goal: '着替えて来る',
    word: 'その行動力がもう偉い！'
  }, {
    goal: '少し汗かく',
    word: '体動かしただけで優勝🏆'
  }, {
    goal: 'ストレッチだけでもOK',
    word: '今日は回復デーでもある✨'
  }, {
    goal: '気楽にやる',
    word: 'ガチ勢にならなくて大丈夫！'
  }, {
    goal: '1回でも動く',
    word: '続ける人が最後に勝つ🐼'
  }, {
    goal: '来月も続ける',
    word: '短期より“ずっと”が強い！'
  }],
  home: [{
    goal: '1種目だけやる',
    word: '1回でもやれば今日は勝ち🐼'
  }, {
    goal: '5分だけ動く',
    word: '短時間でもちゃんと意味ある！'
  }, {
    goal: 'スクワット少しやる',
    word: '未来の自分が感謝してる🦵'
  }, {
    goal: '寝転ぶ前に軽く運動',
    word: 'そのひと踏ん張りがえらい✨'
  }, {
    goal: '動画1本だけやる',
    word: '再生ボタン押した時点で優勝🏆'
  }, {
    goal: 'ストレッチ混ぜる',
    word: 'ゆるく続けるの大事！'
  }, {
    goal: 'ながら運動する',
    word: 'テレビ見ながらでもOK📺'
  }, {
    goal: '筋肉に挨拶する',
    word: '今日は“起こすだけ”でも十分🐼'
  }, {
    goal: '無理しない範囲でやる',
    word: '継続できる強さが一番！'
  }, {
    goal: '終わったら自分を褒める',
    word: 'その習慣、かなり大事✨'
  }],
  stretch: [{
    goal: '深呼吸する',
    word: '呼吸だけでも整うよ🌿'
  }, {
    goal: '肩をゆるめる',
    word: 'がんばりすぎてない？🐼'
  }, {
    goal: '5分だけ伸ばす',
    word: '少しでも体は喜ぶ！'
  }, {
    goal: '体をほぐす',
    word: '今日は回復の日✨'
  }, {
    goal: '首を回してみる',
    word: 'スマホ疲れ、たまってるかも📱'
  }, {
    goal: '寝る前にゆっくり',
    word: 'いい睡眠にもつながるよ💤'
  }, {
    goal: '姿勢を整える',
    word: '背筋伸びると気分も変わる！'
  }, {
    goal: '痛気持ちいい所まで',
    word: '無理は禁止ね🐼'
  }, {
    goal: '足を伸ばす',
    word: '今日も一日おつかれさま！'
  }, {
    goal: '自分を甘やかす',
    word: '休ませるのもトレーニング✨'
  }],
  other: [{
    goal: 'ピザーラを楽しむ🍕',
    word: '今日はチートデーってことで！'
  }, {
    goal: 'ラーメン二郎で生還する',
    word: '全マシマシは戦い⚔️'
  }, {
    goal: '海外旅行を満喫する✈️',
    word: 'それ、移動だけで運動説ある🐼'
  }, {
    goal: 'お布団と仲良くする',
    word: '今日は布団が離してくれない！'
  }, {
    goal: 'アイスを食べる🍨',
    word: 'たまには甘やかしも必要✨'
  }, {
    goal: 'Netflixを見すぎる',
    word: '次の話、止まらないやつだ📺'
  }, {
    goal: 'ファミチキを食べる',
    word: 'タンパク質だから実質トレーニング🐼'
  }, {
    goal: 'ゲームで夜更かしする🎮',
    word: 'ラスボス前で寝れない！'
  }, {
    goal: '何もしない',
    word: '逆に高度な技かもしれない…'
  }, {
    goal: '好き勝手に生きる',
    word: 'ゆるいっぽは自由でOK🐼'
  }]
};
function dailySupport(cat) {
  const list = DAILY_SUPPORT[cat] || DAILY_SUPPORT.walk;
  const todayKey = Math.floor(Date.now() / 86400000);
  return list[todayKey % list.length];
}
const DAILY_365_MESSAGES = ["新年はゆるく始めればOK🎍 🐼", "寒い日は部屋ストレッチで合格 🐼", "お正月明けは戻れたら勝ち 🐼", "寒さに勝たなくていい、室内でOK 🐼", "バレンタインの甘さも人生の栄養🍫 🐼", "春を待ちながら肩回し 🐼", "春の気配、散歩チャンス🌸 🐼", "年度末は疲れて当然、深呼吸しよ 🐼", "花粉の日は無理せず室内で 🐼", "新年度は1分習慣から🌱 🐼", "春の散歩はそれだけでごほうび 🐼", "環境が変わる時こそゆるく 🐼", "新緑を見たら健康ポイント🌿 🐼", "連休明けは開いただけでえらい 🐼", "気持ちいい季節、3分だけ外へ 🐼", "雨の日は室内ストレッチでOK☔ 🐼", "梅雨は気分も重くて普通だよ 🐼", "湿気に負けず深呼吸だけ 🐼", "暑い日は涼しい場所でゆるいっぽ☀️ 🐼", "夏は水分補給も運動の仲間 🐼", "汗をかく前に休んでもOK 🐼", "真夏は無理しないのが正解 🐼", "アイスの日も人生には必要🍨 🐼", "涼しい時間に1分だけ 🐼", "秋の始まり、散歩が気持ちいい🍂 🐼", "夏疲れはゆっくり回復 🐼", "夜風を感じたら大成功 🐼", "秋は食べても歩けば優勝🍜 🐼", "ハロウィン前に肩回し🎃 🐼", "気温がいい日は外の空気だけ 🐼", "寒くなる前に体をほぐそう 🐼", "秋の終わりは温かくしてOK 🐼", "年末前のゆる習慣づくり 🐼", "年末は生きてるだけで偉い🎄 🐼", "忙しい日は30秒で合格 🐼", "今年の自分に拍手しよう 🐼", "今日は1分だけでも勝ち🐼✨", "昨日より一歩で十分🐼✨", "開いただけでえらい🐼✨", "深呼吸できたら合格🐼✨", "歩けたら天才、歩けなくても大丈夫🐼✨", "体を伸ばせたら優勝🐼✨", "ゆるく続ける人が最強🐼✨", "休むのも立派な作戦🐼✨", "食べた分、幸せも増えた🐼✨", "ラーメンは明日の元気🐼✨", "ピザの日も人生には必要🐼✨", "水を一口飲んだら健康ポイント🐼✨", "肩を回したらもう前進🐼✨", "今日は自分に甘くてOK🐼✨", "三日坊主でも四日目に戻れば勝ち🐼✨", "サボっても帰ってきたら大優勝🐼✨", "5分歩けば伝説🐼✨", "布団から出ただけでえらい🐼✨", "完璧じゃなくて続くほうが強い🐼✨", "ゆっくりでも前進🐼✨", "小さな運動が未来を変える🐼✨", "今日の自分を責めない🐼✨", "軽めに動く日も大切🐼✨", "食後の3分散歩で実質勝利🐼✨", "気分が乗らない日こそ30秒🐼✨", "夜は整えるだけでOK🐼✨", "朝に伸びたら一日が始まる🐼✨", "疲れた日は回復のプロ🐼✨", "スマホ置いて首を回そう🐼✨", "階段1回でこっそり勝利🐼✨", "コンビニまで歩いたら英雄🐼✨", "ストレッチだけでも十分🐼✨", "ジムに行けたら拍手🐼✨", "家トレ1回で花丸🐼✨", "ランニングはゆっくりでOK🐼✨", "今日は心のウォーミングアップ🐼✨", "笑えたらそれも健康🐼✨", "ごほうび先行でもOK🐼✨", "自分のペースがいちばん🐼✨", "ゆるパンダは今日も味方🐼✨", "今日は1分だけでも勝ち。それでいいんだよ〜", "昨日より一歩で十分。それでいいんだよ〜", "開いただけでえらい。それでいいんだよ〜", "深呼吸できたら合格。それでいいんだよ〜", "歩けたら天才、歩けなくても大丈夫。それでいいんだよ〜", "体を伸ばせたら優勝。それでいいんだよ〜", "ゆるく続ける人が最強。それでいいんだよ〜", "休むのも立派な作戦。それでいいんだよ〜", "食べた分、幸せも増えた。それでいいんだよ〜", "ラーメンは明日の元気。それでいいんだよ〜", "ピザの日も人生には必要。それでいいんだよ〜", "水を一口飲んだら健康ポイント。それでいいんだよ〜", "肩を回したらもう前進。それでいいんだよ〜", "今日は自分に甘くてOK。それでいいんだよ〜", "三日坊主でも四日目に戻れば勝ち。それでいいんだよ〜", "サボっても帰ってきたら大優勝。それでいいんだよ〜", "5分歩けば伝説。それでいいんだよ〜", "布団から出ただけでえらい。それでいいんだよ〜", "完璧じゃなくて続くほうが強い。それでいいんだよ〜", "ゆっくりでも前進。それでいいんだよ〜", "小さな運動が未来を変える。それでいいんだよ〜", "今日の自分を責めない。それでいいんだよ〜", "軽めに動く日も大切。それでいいんだよ〜", "食後の3分散歩で実質勝利。それでいいんだよ〜", "気分が乗らない日こそ30秒。それでいいんだよ〜", "夜は整えるだけでOK。それでいいんだよ〜", "朝に伸びたら一日が始まる。それでいいんだよ〜", "疲れた日は回復のプロ。それでいいんだよ〜", "スマホ置いて首を回そう。それでいいんだよ〜", "階段1回でこっそり勝利。それでいいんだよ〜", "コンビニまで歩いたら英雄。それでいいんだよ〜", "ストレッチだけでも十分。それでいいんだよ〜", "ジムに行けたら拍手。それでいいんだよ〜", "家トレ1回で花丸。それでいいんだよ〜", "ランニングはゆっくりでOK。それでいいんだよ〜", "今日は心のウォーミングアップ。それでいいんだよ〜", "笑えたらそれも健康。それでいいんだよ〜", "ごほうび先行でもOK。それでいいんだよ〜", "自分のペースがいちばん。それでいいんだよ〜", "ゆるパンダは今日も味方。それでいいんだよ〜", "今日は1分だけでも勝ち。未来の自分が喜ぶよ", "昨日より一歩で十分。未来の自分が喜ぶよ", "開いただけでえらい。未来の自分が喜ぶよ", "深呼吸できたら合格。未来の自分が喜ぶよ", "歩けたら天才、歩けなくても大丈夫。未来の自分が喜ぶよ", "体を伸ばせたら優勝。未来の自分が喜ぶよ", "ゆるく続ける人が最強。未来の自分が喜ぶよ", "休むのも立派な作戦。未来の自分が喜ぶよ", "食べた分、幸せも増えた。未来の自分が喜ぶよ", "ラーメンは明日の元気。未来の自分が喜ぶよ", "ピザの日も人生には必要。未来の自分が喜ぶよ", "水を一口飲んだら健康ポイント。未来の自分が喜ぶよ", "肩を回したらもう前進。未来の自分が喜ぶよ", "今日は自分に甘くてOK。未来の自分が喜ぶよ", "三日坊主でも四日目に戻れば勝ち。未来の自分が喜ぶよ", "サボっても帰ってきたら大優勝。未来の自分が喜ぶよ", "5分歩けば伝説。未来の自分が喜ぶよ", "布団から出ただけでえらい。未来の自分が喜ぶよ", "完璧じゃなくて続くほうが強い。未来の自分が喜ぶよ", "ゆっくりでも前進。未来の自分が喜ぶよ", "小さな運動が未来を変える。未来の自分が喜ぶよ", "今日の自分を責めない。未来の自分が喜ぶよ", "軽めに動く日も大切。未来の自分が喜ぶよ", "食後の3分散歩で実質勝利。未来の自分が喜ぶよ", "気分が乗らない日こそ30秒。未来の自分が喜ぶよ", "夜は整えるだけでOK。未来の自分が喜ぶよ", "朝に伸びたら一日が始まる。未来の自分が喜ぶよ", "疲れた日は回復のプロ。未来の自分が喜ぶよ", "スマホ置いて首を回そう。未来の自分が喜ぶよ", "階段1回でこっそり勝利。未来の自分が喜ぶよ", "コンビニまで歩いたら英雄。未来の自分が喜ぶよ", "ストレッチだけでも十分。未来の自分が喜ぶよ", "ジムに行けたら拍手。未来の自分が喜ぶよ", "家トレ1回で花丸。未来の自分が喜ぶよ", "ランニングはゆっくりでOK。未来の自分が喜ぶよ", "今日は心のウォーミングアップ。未来の自分が喜ぶよ", "笑えたらそれも健康。未来の自分が喜ぶよ", "ごほうび先行でもOK。未来の自分が喜ぶよ", "自分のペースがいちばん。未来の自分が喜ぶよ", "ゆるパンダは今日も味方。未来の自分が喜ぶよ", "今日は1分だけでも勝ち。無理しないでね", "昨日より一歩で十分。無理しないでね", "開いただけでえらい。無理しないでね", "深呼吸できたら合格。無理しないでね", "歩けたら天才、歩けなくても大丈夫。無理しないでね", "体を伸ばせたら優勝。無理しないでね", "ゆるく続ける人が最強。無理しないでね", "休むのも立派な作戦。無理しないでね", "食べた分、幸せも増えた。無理しないでね", "ラーメンは明日の元気。無理しないでね", "ピザの日も人生には必要。無理しないでね", "水を一口飲んだら健康ポイント。無理しないでね", "肩を回したらもう前進。無理しないでね", "今日は自分に甘くてOK。無理しないでね", "三日坊主でも四日目に戻れば勝ち。無理しないでね", "サボっても帰ってきたら大優勝。無理しないでね", "5分歩けば伝説。無理しないでね", "布団から出ただけでえらい。無理しないでね", "完璧じゃなくて続くほうが強い。無理しないでね", "ゆっくりでも前進。無理しないでね", "小さな運動が未来を変える。無理しないでね", "今日の自分を責めない。無理しないでね", "軽めに動く日も大切。無理しないでね", "食後の3分散歩で実質勝利。無理しないでね", "気分が乗らない日こそ30秒。無理しないでね", "夜は整えるだけでOK。無理しないでね", "朝に伸びたら一日が始まる。無理しないでね", "疲れた日は回復のプロ。無理しないでね", "スマホ置いて首を回そう。無理しないでね", "階段1回でこっそり勝利。無理しないでね", "コンビニまで歩いたら英雄。無理しないでね", "ストレッチだけでも十分。無理しないでね", "ジムに行けたら拍手。無理しないでね", "家トレ1回で花丸。無理しないでね", "ランニングはゆっくりでOK。無理しないでね", "今日は心のウォーミングアップ。無理しないでね", "笑えたらそれも健康。無理しないでね", "ごほうび先行でもOK。無理しないでね", "自分のペースがいちばん。無理しないでね", "ゆるパンダは今日も味方。無理しないでね", "今日は1分だけでも勝ち。ゆるいっぽ的には満点", "昨日より一歩で十分。ゆるいっぽ的には満点", "開いただけでえらい。ゆるいっぽ的には満点", "深呼吸できたら合格。ゆるいっぽ的には満点", "歩けたら天才、歩けなくても大丈夫。ゆるいっぽ的には満点", "体を伸ばせたら優勝。ゆるいっぽ的には満点", "ゆるく続ける人が最強。ゆるいっぽ的には満点", "休むのも立派な作戦。ゆるいっぽ的には満点", "食べた分、幸せも増えた。ゆるいっぽ的には満点", "ラーメンは明日の元気。ゆるいっぽ的には満点", "ピザの日も人生には必要。ゆるいっぽ的には満点", "水を一口飲んだら健康ポイント。ゆるいっぽ的には満点", "肩を回したらもう前進。ゆるいっぽ的には満点", "今日は自分に甘くてOK。ゆるいっぽ的には満点", "三日坊主でも四日目に戻れば勝ち。ゆるいっぽ的には満点", "サボっても帰ってきたら大優勝。ゆるいっぽ的には満点", "5分歩けば伝説。ゆるいっぽ的には満点", "布団から出ただけでえらい。ゆるいっぽ的には満点", "完璧じゃなくて続くほうが強い。ゆるいっぽ的には満点", "ゆっくりでも前進。ゆるいっぽ的には満点", "小さな運動が未来を変える。ゆるいっぽ的には満点", "今日の自分を責めない。ゆるいっぽ的には満点", "軽めに動く日も大切。ゆるいっぽ的には満点", "食後の3分散歩で実質勝利。ゆるいっぽ的には満点", "気分が乗らない日こそ30秒。ゆるいっぽ的には満点", "夜は整えるだけでOK。ゆるいっぽ的には満点", "朝に伸びたら一日が始まる。ゆるいっぽ的には満点", "疲れた日は回復のプロ。ゆるいっぽ的には満点", "スマホ置いて首を回そう。ゆるいっぽ的には満点", "階段1回でこっそり勝利。ゆるいっぽ的には満点", "コンビニまで歩いたら英雄。ゆるいっぽ的には満点", "ストレッチだけでも十分。ゆるいっぽ的には満点", "ジムに行けたら拍手。ゆるいっぽ的には満点", "家トレ1回で花丸。ゆるいっぽ的には満点", "ランニングはゆっくりでOK。ゆるいっぽ的には満点", "今日は心のウォーミングアップ。ゆるいっぽ的には満点", "笑えたらそれも健康。ゆるいっぽ的には満点", "ごほうび先行でもOK。ゆるいっぽ的には満点", "自分のペースがいちばん。ゆるいっぽ的には満点", "ゆるパンダは今日も味方。ゆるいっぽ的には満点", "今日は1分だけでも勝ち。ちゃんと積み上がってる", "昨日より一歩で十分。ちゃんと積み上がってる", "開いただけでえらい。ちゃんと積み上がってる", "深呼吸できたら合格。ちゃんと積み上がってる", "歩けたら天才、歩けなくても大丈夫。ちゃんと積み上がってる", "体を伸ばせたら優勝。ちゃんと積み上がってる", "ゆるく続ける人が最強。ちゃんと積み上がってる", "休むのも立派な作戦。ちゃんと積み上がってる", "食べた分、幸せも増えた。ちゃんと積み上がってる", "ラーメンは明日の元気。ちゃんと積み上がってる", "ピザの日も人生には必要。ちゃんと積み上がってる", "水を一口飲んだら健康ポイント。ちゃんと積み上がってる", "肩を回したらもう前進。ちゃんと積み上がってる", "今日は自分に甘くてOK。ちゃんと積み上がってる", "三日坊主でも四日目に戻れば勝ち。ちゃんと積み上がってる", "サボっても帰ってきたら大優勝。ちゃんと積み上がってる", "5分歩けば伝説。ちゃんと積み上がってる", "布団から出ただけでえらい。ちゃんと積み上がってる", "完璧じゃなくて続くほうが強い。ちゃんと積み上がってる", "ゆっくりでも前進。ちゃんと積み上がってる", "小さな運動が未来を変える。ちゃんと積み上がってる", "今日の自分を責めない。ちゃんと積み上がってる", "軽めに動く日も大切。ちゃんと積み上がってる", "食後の3分散歩で実質勝利。ちゃんと積み上がってる", "気分が乗らない日こそ30秒。ちゃんと積み上がってる", "夜は整えるだけでOK。ちゃんと積み上がってる", "朝に伸びたら一日が始まる。ちゃんと積み上がってる", "疲れた日は回復のプロ。ちゃんと積み上がってる", "スマホ置いて首を回そう。ちゃんと積み上がってる", "階段1回でこっそり勝利。ちゃんと積み上がってる", "コンビニまで歩いたら英雄。ちゃんと積み上がってる", "ストレッチだけでも十分。ちゃんと積み上がってる", "ジムに行けたら拍手。ちゃんと積み上がってる", "家トレ1回で花丸。ちゃんと積み上がってる", "ランニングはゆっくりでOK。ちゃんと積み上がってる", "今日は心のウォーミングアップ。ちゃんと積み上がってる", "笑えたらそれも健康。ちゃんと積み上がってる", "ごほうび先行でもOK。ちゃんと積み上がってる", "自分のペースがいちばん。ちゃんと積み上がってる", "ゆるパンダは今日も味方。ちゃんと積み上がってる", "今日は1分だけでも勝ち。今日はそれだけで十分", "昨日より一歩で十分。今日はそれだけで十分", "開いただけでえらい。今日はそれだけで十分", "深呼吸できたら合格。今日はそれだけで十分", "歩けたら天才、歩けなくても大丈夫。今日はそれだけで十分", "体を伸ばせたら優勝。今日はそれだけで十分", "ゆるく続ける人が最強。今日はそれだけで十分", "休むのも立派な作戦。今日はそれだけで十分", "食べた分、幸せも増えた。今日はそれだけで十分", "ラーメンは明日の元気。今日はそれだけで十分", "ピザの日も人生には必要。今日はそれだけで十分", "水を一口飲んだら健康ポイント。今日はそれだけで十分", "肩を回したらもう前進。今日はそれだけで十分", "今日は自分に甘くてOK。今日はそれだけで十分", "三日坊主でも四日目に戻れば勝ち。今日はそれだけで十分", "サボっても帰ってきたら大優勝。今日はそれだけで十分", "5分歩けば伝説。今日はそれだけで十分", "布団から出ただけでえらい。今日はそれだけで十分", "完璧じゃなくて続くほうが強い。今日はそれだけで十分", "ゆっくりでも前進。今日はそれだけで十分", "小さな運動が未来を変える。今日はそれだけで十分", "今日の自分を責めない。今日はそれだけで十分", "軽めに動く日も大切。今日はそれだけで十分", "食後の3分散歩で実質勝利。今日はそれだけで十分", "気分が乗らない日こそ30秒。今日はそれだけで十分", "夜は整えるだけでOK。今日はそれだけで十分", "朝に伸びたら一日が始まる。今日はそれだけで十分", "疲れた日は回復のプロ。今日はそれだけで十分", "スマホ置いて首を回そう。今日はそれだけで十分", "階段1回でこっそり勝利。今日はそれだけで十分", "コンビニまで歩いたら英雄。今日はそれだけで十分", "ストレッチだけでも十分。今日はそれだけで十分", "ジムに行けたら拍手。今日はそれだけで十分", "家トレ1回で花丸。今日はそれだけで十分", "ランニングはゆっくりでOK。今日はそれだけで十分", "今日は心のウォーミングアップ。今日はそれだけで十分", "笑えたらそれも健康。今日はそれだけで十分", "ごほうび先行でもOK。今日はそれだけで十分", "自分のペースがいちばん。今日はそれだけで十分", "ゆるパンダは今日も味方。今日はそれだけで十分", "今日は1分だけでも勝ち。焦らずいこう", "昨日より一歩で十分。焦らずいこう", "開いただけでえらい。焦らずいこう", "深呼吸できたら合格。焦らずいこう", "歩けたら天才、歩けなくても大丈夫。焦らずいこう", "体を伸ばせたら優勝。焦らずいこう", "ゆるく続ける人が最強。焦らずいこう", "休むのも立派な作戦。焦らずいこう", "食べた分、幸せも増えた。焦らずいこう", "ラーメンは明日の元気。焦らずいこう", "ピザの日も人生には必要。焦らずいこう", "水を一口飲んだら健康ポイント。焦らずいこう", "肩を回したらもう前進。焦らずいこう", "今日は自分に甘くてOK。焦らずいこう", "三日坊主でも四日目に戻れば勝ち。焦らずいこう", "サボっても帰ってきたら大優勝。焦らずいこう", "5分歩けば伝説。焦らずいこう", "布団から出ただけでえらい。焦らずいこう", "完璧じゃなくて続くほうが強い。焦らずいこう", "ゆっくりでも前進。焦らずいこう", "小さな運動が未来を変える。焦らずいこう", "今日の自分を責めない。焦らずいこう", "軽めに動く日も大切。焦らずいこう", "食後の3分散歩で実質勝利。焦らずいこう", "気分が乗らない日こそ30秒。焦らずいこう", "夜は整えるだけでOK。焦らずいこう", "朝に伸びたら一日が始まる。焦らずいこう", "疲れた日は回復のプロ。焦らずいこう", "スマホ置いて首を回そう。焦らずいこう", "階段1回でこっそり勝利。焦らずいこう", "コンビニまで歩いたら英雄。焦らずいこう", "ストレッチだけでも十分。焦らずいこう", "ジムに行けたら拍手。焦らずいこう", "家トレ1回で花丸。焦らずいこう", "ランニングはゆっくりでOK。焦らずいこう", "今日は心のウォーミングアップ。焦らずいこう", "笑えたらそれも健康。焦らずいこう", "ごほうび先行でもOK。焦らずいこう", "自分のペースがいちばん。焦らずいこう", "ゆるパンダは今日も味方。焦らずいこう", "今日は1分だけでも勝ち。大丈夫、戻れるから", "昨日より一歩で十分。大丈夫、戻れるから", "開いただけでえらい。大丈夫、戻れるから", "深呼吸できたら合格。大丈夫、戻れるから", "歩けたら天才、歩けなくても大丈夫。大丈夫、戻れるから", "体を伸ばせたら優勝。大丈夫、戻れるから", "ゆるく続ける人が最強。大丈夫、戻れるから", "休むのも立派な作戦。大丈夫、戻れるから", "食べた分、幸せも増えた。大丈夫、戻れるから"];
function getDayOfYear(date = new Date()) {
  const start = new Date(date.getFullYear(), 0, 0);
  const diff = date - start;
  const oneDay = 1000 * 60 * 60 * 24;
  return Math.floor(diff / oneDay);
}
const DAILY_365_MESSAGES_EN = ["A gentle start to the year is still a start 🎍 🐼", "Cold days? Indoor stretching passes 🐼", "Getting back after the holidays is the win 🐼", "No need to beat the cold. Inside is fine 🐼", "New year, same easygoing you. Perfect 🐼", "One glass of water counts as self-care 🐼", "Slow January is still January 🐼", "Under a blanket is a valid location 🐼", "You opened the app. That is today's win 🐼", "Winter mornings are hard. Be kind to you 🐼", "A short walk in cold air wakes everything up 🐼", "Resolutions are optional here 🐼", "Warm socks, warm drink, done 🐼", "One stretch beats none, always 🐼", "Quiet days count too 🐼", "Nothing dramatic needed today 🐼", "Your pace is the right pace 🐼", "Tired is allowed in January 🐼", "Small and repeatable beats big and once 🐼", "Standing up is technically movement 🐼", "Deep breath. That is enough for now 🐼", "Even Panjiro moves once a week 🐼", "You are further along than you think 🐼", "Rest is part of the plan 🐼", "A minute of stretching is a whole minute 🐼", "Cold hands, warm heart, gentle day 🐼", "Nothing to prove today 🐼", "January is long. Go slow 🐼", "Showing up beats perfect 🐼", "One tiny thing is plenty 🐼", "End of January, and you are still here 🐼", "February is short. So is a 3-minute walk 🐼", "Something sweet is nutrition for the soul 🍫 🐼", "Cold snap? Indoor day, decided 🐼", "Shoulders up, shoulders down. Done 🐼", "You came back. That is the whole thing 🐼", "A slow week is still a week 🐼", "Chocolate counts as fuel, I have decided 🍫 🐼", "No pressure today. Really 🐼", "One breath, one stretch, one win 🐼", "Warm drink, quiet minute 🐼", "Spring is coming. No rush 🐼", "Tiny effort, tiny reward, still a reward 🐼", "Being kind to yourself is training too 🐼", "Half done is still done 🐼", "Movement does not need a name 🐼", "Today can be a soft day 🐼", "Look out the window. That counts as a break 🐼", "You do not owe anyone a workout 🐼", "The bar is on the floor. Step over it 🐼", "Late February light feels different 🐼", "Small steps, quietly repeated 🐼", "Sleepy days deserve gentle plans 🐼", "Stretch while the kettle boils 🐼", "Enough is a real amount 🐼", "You are allowed a slow month 🐼", "One log is one log 🐼", "Almost spring. Almost is fine 🐼", "Wrapping up February, gently 🐼", "March air is easier to walk in 🌸 🐼", "A little sunshine, a little stretch 🐼", "Spring makes short walks nicer 🐼", "New season, same gentle pace 🐼", "Pollen day? Indoors is a fine choice 🐼", "Open a window instead 🐼", "You showed up. Counting it 🐼", "Small and often, that is the trick 🐼", "Cherry blossoms are worth a slow walk 🌸 🐼", "Do less, more often 🐼", "One minute outside changes the day 🐼", "Warm afternoons are for wandering 🐼", "No goals needed today 🐼", "Your body likes gentle 🐼", "Stretching in sunlight is elite 🐼", "A short walk is a complete walk 🐼", "Spring cleaning counts as movement 🐼", "Rest days are training days 🐼", "Nothing heroic required 🐼", "Notice one nice thing today 🐼", "Slow is still moving 🐼", "Take the long way once 🐼", "You are doing fine 🐼", "A stretch before bed helps 🐼", "End of the fiscal year? Breathe 🐼", "One glass of water, whenever 🐼", "Tired is information, not failure 🐼", "Blossom watching is cardio for the heart 🌸 🐼", "Small wins stack quietly 🐼", "Almost April. Still gentle 🐼", "You made it through March 🐼", "New starts do not need to be big 🌱 🐼", "Fresh season, same easy pace 🐼", "Walk somewhere slightly new today 🐼", "One step outside is a whole mission 🐼", "April light is good for stretching 🐼", "Take it slow this week 🐼", "Change is tiring. Rest counts 🐼", "A gentle habit beats a strict one 🐼", "Green everywhere. Go look at some 🌿 🐼", "You do not need a plan 🐼", "Little by little, quietly 🐼", "A short stroll fixes a lot 🐼", "Being here is enough 🐼", "Stretch your shoulders. There 🐼", "New shoes not required 🐼", "Sit tall for ten seconds 🐼", "Warm days invite slow walks 🐼", "No comparison needed 🐼", "One breath at a time 🐼", "Naps are underrated 🐼", "Movement without a target is still movement 🐼", "You came back. Nice 🐼", "Golden week is close. Go easy 🐼", "Do the smallest version 🐼", "A little is plenty 🐼", "Fresh air, five minutes 🐼", "Kindness first, effort second 🐼", "Today can be quiet 🐼", "One log, one small win 🐼", "End of April, still going 🐼", "Fresh green season. Walk slowly 🌿 🐼", "Holidays are for resting too 🐼", "A slow week is allowed 🐼", "Sunshine and a short stretch 🐼", "Do nothing beautifully today 🐼", "Back to routine? Ease in 🐼", "May breeze is free medicine 🐼", "One stretch, then tea 🐼", "You are allowed to go slow 🐼", "Small movement, big kindness 🐼", "Look up at the sky once 🐼", "Stairs, once, if you fancy 🐼", "Tired after the holidays is normal 🐼", "Gentle beats intense 🐼", "A walk without a destination 🐼", "Rest is not laziness 🐼", "You showed up again. Lovely 🐼", "Short and sweet works 🐼", "Roll your ankles. Done 🐼", "A minute counts 🐼", "Warm evenings are for strolling 🐼", "No streak pressure here 🐼", "Do the easy version 🐼", "Water, then a breath 🐼", "Being consistent-ish is fine 🐼", "Nothing to catch up on 🐼", "A little sun on your face 🐼", "Stretch before sleep 🐼", "You are doing better than you think 🐼", "Almost June. Still easy 🐼", "May done, gently 🐼", "Rainy days are indoor days 🌧 🐼", "Stretching by the window works 🐼", "Humidity is tiring. Go slow 🐼", "One breath, one shoulder roll 🐼", "Rain sounds are good company 🐼", "Indoor walking counts 🐼", "Low energy days are real 🐼", "Do half. Half is fine 🐼", "Warm drink on a grey day ☕ 🐼", "Your effort still counts today 🐼", "A quick stretch beats none 🐼", "Rest properly, then move a bit 🐼", "No need to fight the weather 🐼", "Small habit, low pressure 🐼", "You are here. That counts 🐼", "Tidy one corner, call it movement 🐼", "Slow days are still days 🐼", "Toe lifts while the kettle boils 🐼", "Rain is a fine excuse to rest 🐼", "One glass of water 🐼", "Gentle is the whole point 🐼", "Do the tiny version today 🐼", "Breathe out slowly 🐼", "Nothing needs to be impressive 🐼", "Halfway through the year, still going 🐼", "Stretch your neck, gently 🐼", "Being kind to you is the plan 🐼", "Short walk between showers 🐼", "You came back again. Nice 🐼", "June, done gently 🐼", "Hot day? Resting is winning 🐼", "Water first, movement second 💧 🐼", "Early morning is the cool hour 🐼", "Indoor stretching, air con on 🐼", "Summer tired is a real thing 🐼", "Short and shady walks only 🐼", "Ice cream is allowed 🍨 🐼", "One minute of movement, plenty 🐼", "Do not fight the heat 🐼", "Hydrate. That is today's mission 💧 🐼", "Slow summer pace suits us 🐼", "Evening air is kinder 🐼", "You showed up in this heat? Amazing 🐼", "Rest in the afternoon 🐼", "Stretch where it is cool 🐼", "A little is more than enough 🐼", "Cold drink, deep breath 🐼", "Naps are summer training 🐼", "Nothing strenuous today 🐼", "Your pace, your day 🐼", "Festival food counts as joy 🎆 🐼", "Move gently, or not at all 🐼", "One stretch in the cool room 🐼", "Sleep is the best recovery 🐼", "Summer nights are for strolling 🐼", "You are allowed to slow down 🐼", "Sweating counts, even a bit 🐼", "Watermelon is basically hydration 🍉 🐼", "Gentle days, gentle wins 🐼", "End of July, still here 🐼", "Take it easy tomorrow too 🐼", "Peak summer. Rest is the move 🐼", "Cool room, slow stretch 🐼", "Hydration is the whole mission 💧 🐼", "Doing less is smart right now 🐼", "Evening walk, if it is cooler 🐼", "Naps are allowed. Encouraged 🐼", "Ramen even in summer? Respect 🍜 🐼", "One minute is a real minute 🐼", "You came by. That is plenty 🐼", "Slow is the correct speed 🐼", "Air con and ankle circles 🐼", "Do not push in this heat 🐼", "Cold drink and a deep breath 🐼", "Holiday brain is fine 🐼", "Rest days are the strategy 🐼", "A gentle stretch before bed 🐼", "Summer will pass. So will this 🐼", "Small movement, big kindness 🐼", "Nothing to prove in August 🐼", "Sit tall for ten seconds 🐼", "Fireworks are worth staying up for 🎆 🐼", "A little walk at dusk 🐼", "Tired? Then rest. Simple 🐼", "You are doing fine 🐼", "Late summer light is lovely 🐼", "One log, quietly 🐼", "Cool shower counts as self-care 🐼", "Autumn is coming. No rush 🐼", "Gentle beats heroic 🐼", "Still showing up. Nice 🐼", "August, survived 🐼", "Cooler air makes walks nicer 🍂 🐼", "Autumn appetite is valid 🐼", "Ease back into things 🐼", "One short walk in the cool air 🐼", "Good sleeping weather 🐼", "A little stretch, a little tea 🐼", "Nothing dramatic needed 🐼", "Slow autumn suits us 🐼", "Food tastes better now. Enjoy it 🍜 🐼", "Short walk, big difference 🐼", "You came back. Counting it 🐼", "Gentle habits last longer 🐼", "Roll your shoulders once 🐼", "Cool evenings are for strolling 🐼", "Rest is still progress 🐼", "One glass of water 🐼", "Autumn sky is worth a look 🐼", "Do the easy version 🐼", "Small and steady 🐼", "No pressure, ever 🐼", "Stretch before bed tonight 🐼", "A minute outside helps 🐼", "Being here counts 🐼", "Take the stairs once, maybe 🐼", "Your pace is fine 🐼", "Sweater weather walking 🐼", "Kindness first 🐼", "One tiny thing today 🐼", "Still going, gently 🐼", "September, done softly 🐼", "Perfect walking weather 🍁 🐼", "Crisp air, short stroll 🐼", "Autumn light is generous 🐼", "One stretch in the morning 🐼", "Cool days are kind to us 🐼", "A little movement, a lot of calm 🐼", "You showed up. Nice 🐼", "Do the small version 🐼", "Leaves are changing. So are you 🐼", "Slow walks are the best walks 🐼", "Warm drink season ☕ 🐼", "Rest is allowed, always 🐼", "One breath, one step 🐼", "Sit tall for a moment 🐼", "Nothing needs to be big 🐼", "Evening air is lovely now 🐼", "Small habits, quiet wins 🐼", "You are doing enough 🐼", "Roasted sweet potato counts as fuel 🍠 🐼", "Stretch your ankles 🐼", "Gentle days are good days 🐼", "No comparison needed 🐼", "A short walk clears the head 🐼", "Rest, then a tiny bit 🐼", "Autumn is for slow things 🐼", "One log, one win 🐼", "Cosy is a valid goal 🐼", "Halloween treats are allowed 🎃 🐼", "You came back again 🐼", "Still gentle, still going 🐼", "October, wrapped up softly 🐼", "Cooler now. Warm up slowly 🐼", "Short days, small goals 🐼", "A blanket and a stretch 🐼", "Rest is the smart choice 🐼", "One minute of movement 🐼", "Warm drink, quiet moment ☕ 🐼", "You are here. That counts 🐼", "Gentle beats intense, always 🐼", "Cold hands? Move them a bit 🐼", "Autumn leaves are worth a detour 🍁 🐼", "Do the easy thing today 🐼", "Early nights are allowed 🐼", "Stretch before you sleep 🐼", "Nothing heroic required 🐼", "Small steps in the cold 🐼", "Your pace is the right one 🐼", "A slow walk still counts 🐼", "Warm socks are self-care 🐼", "One breath, slowly 🐼", "Being kind to you first 🐼", "Rest days build the habit 🐼", "Look at the sky once 🐼", "You came back. Lovely 🐼", "Hot soup counts as care 🍲 🐼", "Tiny effort, still effort 🐼", "Do less, more often 🐼", "Almost December. Go slow 🐼", "Quiet days are good days 🐼", "One log is enough 🐼", "November, done gently 🐼", "Busy season. Rest counts double 🐼", "30 seconds is a pass today 🐼", "Cold days are indoor days 🐼", "Warm drink, small stretch ☕ 🐼", "Do not add pressure this month 🐼", "One breath in the middle of it all 🐼", "You showed up. Amazing 🐼", "Year-end tired is real 🐼", "A short walk between errands 🐼", "Rest properly. Then a little 🐼", "Party food is allowed 🐼", "Gentle is still the plan 🐼", "Stretch your shoulders once 🐼", "Nothing needs finishing today 🐼", "Warm bath counts as recovery 🐼", "Small and quiet wins 🐼", "You made it this far 🐼", "One tiny thing, that is all 🐼", "Cold air, short walk 🐼", "Being here is enough 🐼", "Sleep is the best gift 🐼", "Take the easy route 🐼", "Winter light is soft. So can you be 🐼", "One glass of water 🐼", "Enjoy the food. Truly 🍜 🐼", "Rest between the busy bits 🐼", "Almost through the year 🐼", "Look back kindly 🐼", "You kept coming back. That is the win 🐼", "Last stretch of the year, gently 🐼", "Thank you for this year 🐼"];
function daily365Message(date = new Date()) {
  const idx = (getDayOfYear(date) - 1) % DAILY_365_MESSAGES.length;
  const en = ytGetLang() !== 'ja' && Array.isArray(DAILY_365_MESSAGES_EN) && DAILY_365_MESSAGES_EN.length === DAILY_365_MESSAGES.length;
  return {
    text: en ? DAILY_365_MESSAGES_EN[idx] : DAILY_365_MESSAGES[idx],
    day: idx + 1,
    total: DAILY_365_MESSAGES.length
  };
}
const DAILY_365_MISSIONS = [{
  id: 'ym001',
  icon: '🚶',
  title: '新年ゆる始動',
  text: '外の空気を吸いながら3分だけ歩く',
  points: 5,
  cat: 'walk',
  title_en: "A gentle start",
  text_en: "How about 3 minutes of fresh air?"
}, {
  id: 'ym002',
  icon: '🧘',
  title: '肩まわし',
  text: '肩を前後に10回ずつ回す',
  points: 5,
  cat: 'stretch',
  title_en: "Shoulder rolls",
  text_en: "Roll your shoulders 10 times each way"
}, {
  id: 'ym003',
  icon: '💧',
  title: '水分チャージ',
  text: '水をコップ1杯飲む',
  points: 5,
  cat: 'health',
  title_en: "Water break",
  text_en: "A glass of water, whenever"
}, {
  id: 'ym004',
  icon: '🌿',
  title: '深呼吸',
  text: 'ゆっくり深呼吸を3回する',
  points: 5,
  cat: 'mental',
  title_en: "Three breaths",
  text_en: "Three slow breaths, that's it"
}, {
  id: 'ym005',
  icon: '🍜',
  title: '食後リセット',
  text: '食後に1分だけ立つ',
  points: 5,
  cat: 'food',
  title_en: "After eating",
  text_en: "Stand up for a minute after your meal"
}, {
  id: 'ym006',
  icon: '🪜',
  title: '階段チャレンジ',
  text: '1回だけ階段を使う',
  points: 5,
  cat: 'walk',
  title_en: "Stairs, once",
  text_en: "Maybe take the stairs once today?"
}, {
  id: 'ym007',
  icon: '😴',
  title: '早寝準備',
  text: '寝る前にスマホを1分置く',
  points: 5,
  cat: 'rest',
  title_en: "Winding down",
  text_en: "Put the phone down for one minute before bed"
}, {
  id: 'ym008',
  icon: '🐼',
  title: '自分ほめ',
  text: '今日の自分を1つ褒める',
  points: 5,
  cat: 'mental',
  title_en: "One kind thought",
  text_en: "Say one nice thing about yourself today"
}, {
  id: 'ym009',
  icon: '🦶',
  title: '足首ぐるぐる',
  text: '足首を左右10回ずつ回す',
  points: 5,
  cat: 'stretch',
  title_en: "Ankle circles",
  text_en: "Circle each ankle 10 times"
}, {
  id: 'ym010',
  icon: '🚪',
  title: '玄関ミッション',
  text: '玄関の外に一歩だけ出る',
  points: 5,
  cat: 'walk',
  title_en: "One step out",
  text_en: "Step outside your door, just one step"
}, {
  id: 'ym011',
  icon: '🍵',
  title: '一息タイム',
  text: '温かい飲み物で一息つく',
  points: 5,
  cat: 'rest',
  title_en: "Warm drink",
  text_en: "Take a breather with something warm"
}, {
  id: 'ym012',
  icon: '📸',
  title: '思い出メモ＋',
  text: '今日の気分を一言メモする',
  points: 5,
  cat: 'memory',
  title_en: "A little note",
  text_en: "Jot down how today felt"
}, {
  id: 'ym013',
  icon: '🧍',
  title: '姿勢リセット',
  text: '背筋を伸ばして10秒キープ',
  points: 5,
  cat: 'health',
  title_en: "Posture reset",
  text_en: "Sit tall and hold it for 10 seconds"
}, {
  id: 'ym014',
  icon: '🍚',
  title: 'よく噛む',
  text: '最初の一口だけゆっくり味わう',
  points: 5,
  cat: 'food',
  title_en: "First bite",
  text_en: "Take the first bite slowly"
}, {
  id: 'ym015',
  icon: '🌙',
  title: '夜のゆる伸び',
  text: '寝る前に首を左右に倒す',
  points: 5,
  cat: 'stretch',
  title_en: "Bedtime stretch",
  text_en: "Tip your head side to side before bed"
}, {
  id: 'ym016',
  icon: '👏',
  title: '誰か応援',
  text: '心の中で誰かにおつかれと言う',
  points: 5,
  cat: 'social',
  title_en: "Quiet cheer",
  text_en: "Wish someone well, quietly"
}, {
  id: 'ym017',
  icon: '🧦',
  title: 'つま先上げ',
  text: 'つま先を10回上げ下げする',
  points: 5,
  cat: 'health',
  title_en: "Toe lifts",
  text_en: "Lift your toes 10 times"
}, {
  id: 'ym018',
  icon: '🛌',
  title: '寒い日は室内でOK',
  text: '今日は無理しないと決める',
  points: 5,
  cat: 'rest',
  title_en: "Cold day pass",
  text_en: "Decide today is a take-it-easy day"
}, {
  id: 'ym019',
  icon: '🏠',
  title: '部屋ちょい歩き',
  text: '部屋の中を30秒だけ歩く',
  points: 5,
  cat: 'walk',
  title_en: "Indoor wander",
  text_en: "Walk around the room for 30 seconds"
}, {
  id: 'ym020',
  icon: '✨',
  title: '記録だけ',
  text: '運動ゼロでも気分だけ残す',
  points: 5,
  cat: 'memory',
  title_en: "Just log it",
  text_en: "Zero movement is fine. Log the mood"
}, {
  id: 'ym021',
  icon: '🚶',
  title: '3分さんぽ',
  text: '外の空気を吸いながら3分だけ歩く',
  points: 5,
  cat: 'walk',
  title_en: "3-minute walk",
  text_en: "How about a 3-minute walk?"
}, {
  id: 'ym022',
  icon: '🧘',
  title: '肩まわし',
  text: '肩を前後に10回ずつ回す',
  points: 5,
  cat: 'stretch',
  title_en: "Shoulder rolls",
  text_en: "Roll your shoulders 10 times each way"
}, {
  id: 'ym023',
  icon: '💧',
  title: '水分チャージ＋',
  text: '水をコップ1杯飲む',
  points: 5,
  cat: 'health',
  title_en: "Water, again",
  text_en: "One glass of water"
}, {
  id: 'ym024',
  icon: '🌿',
  title: '深呼吸',
  text: 'ゆっくり深呼吸を3回する',
  points: 5,
  cat: 'mental',
  title_en: "Three breaths",
  text_en: "Three slow breaths, that's it"
}, {
  id: 'ym025',
  icon: '🍜',
  title: '食後リセット',
  text: '食後に1分だけ立つ',
  points: 5,
  cat: 'food',
  title_en: "After eating",
  text_en: "Stand up for a minute after your meal"
}, {
  id: 'ym026',
  icon: '🪜',
  title: '階段チャレンジ',
  text: '1回だけ階段を使う',
  points: 5,
  cat: 'walk',
  title_en: "Stairs, once",
  text_en: "Maybe take the stairs once today?"
}, {
  id: 'ym027',
  icon: '😴',
  title: '早寝準備',
  text: '寝る前にスマホを1分置く',
  points: 5,
  cat: 'rest',
  title_en: "Winding down",
  text_en: "Put the phone down for one minute before bed"
}, {
  id: 'ym028',
  icon: '🐼',
  title: '自分ほめ',
  text: '今日の自分を1つ褒める',
  points: 5,
  cat: 'mental',
  title_en: "One kind thought",
  text_en: "Say one nice thing about yourself today"
}, {
  id: 'ym029',
  icon: '🦶',
  title: '足首ぐるぐる',
  text: '足首を左右10回ずつ回す',
  points: 5,
  cat: 'stretch',
  title_en: "Ankle circles",
  text_en: "Circle each ankle 10 times"
}, {
  id: 'ym030',
  icon: '🚪',
  title: '玄関ミッション',
  text: '玄関の外に一歩だけ出る',
  points: 5,
  cat: 'walk',
  title_en: "One step out",
  text_en: "Step outside your door, just one step"
}, {
  id: 'ym031',
  icon: '🍵',
  title: '一息タイム',
  text: '温かい飲み物で一息つく',
  points: 5,
  cat: 'rest',
  title_en: "Warm drink",
  text_en: "Take a breather with something warm"
}, {
  id: 'ym032',
  icon: '📸',
  title: '思い出メモ',
  text: '今日の気分を一言メモする',
  points: 5,
  cat: 'memory',
  title_en: "Mood note",
  text_en: "One line about today"
}, {
  id: 'ym033',
  icon: '🧍',
  title: '姿勢リセット',
  text: '背筋を伸ばして10秒キープ',
  points: 5,
  cat: 'health',
  title_en: "Posture reset",
  text_en: "Sit tall and hold it for 10 seconds"
}, {
  id: 'ym034',
  icon: '🍚',
  title: 'よく噛む＋',
  text: '最初の一口だけゆっくり味わう',
  points: 5,
  cat: 'food',
  title_en: "Slow first bite",
  text_en: "Really taste the first mouthful"
}, {
  id: 'ym035',
  icon: '🌙',
  title: 'チョコ分ほぐし',
  text: '寝る前に首を左右に倒す',
  points: 5,
  cat: 'stretch',
  title_en: "Post-chocolate stretch",
  text_en: "Tip your head side to side before bed"
}, {
  id: 'ym036',
  icon: '👏',
  title: '誰か応援',
  text: '心の中で誰かにおつかれと言う',
  points: 5,
  cat: 'social',
  title_en: "Quiet cheer",
  text_en: "Wish someone well, quietly"
}, {
  id: 'ym037',
  icon: '🧦',
  title: 'つま先上げ',
  text: 'つま先を10回上げ下げする',
  points: 5,
  cat: 'health',
  title_en: "Toe lifts",
  text_en: "Lift your toes 10 times"
}, {
  id: 'ym038',
  icon: '🛌',
  title: '回復宣言',
  text: '今日は無理しないと決める',
  points: 5,
  cat: 'rest',
  title_en: "Recovery day",
  text_en: "Officially a no-pushing day"
}, {
  id: 'ym039',
  icon: '🏠',
  title: '部屋ちょい歩き',
  text: '部屋の中を30秒だけ歩く',
  points: 5,
  cat: 'walk',
  title_en: "Indoor wander",
  text_en: "Walk around the room for 30 seconds"
}, {
  id: 'ym040',
  icon: '✨',
  title: '記録だけ',
  text: '運動ゼロでも気分だけ残す',
  points: 5,
  cat: 'memory',
  title_en: "Just log it",
  text_en: "Zero movement is fine. Log the mood"
}, {
  id: 'ym041',
  icon: '🚶',
  title: '3分さんぽ',
  text: '外の空気を吸いながら3分だけ歩く',
  points: 5,
  cat: 'walk',
  title_en: "3-minute walk",
  text_en: "How about a 3-minute walk?"
}, {
  id: 'ym042',
  icon: '🧘',
  title: '肩まわし',
  text: '肩を前後に10回ずつ回す',
  points: 5,
  cat: 'stretch',
  title_en: "Shoulder rolls",
  text_en: "Roll your shoulders 10 times each way"
}, {
  id: 'ym043',
  icon: '💧',
  title: '水分チャージ',
  text: '水をコップ1杯飲む',
  points: 5,
  cat: 'health',
  title_en: "Water break",
  text_en: "A glass of water, whenever"
}, {
  id: 'ym044',
  icon: '🌿',
  title: '深呼吸',
  text: 'ゆっくり深呼吸を3回する',
  points: 5,
  cat: 'mental',
  title_en: "Three breaths",
  text_en: "Three slow breaths, that's it"
}, {
  id: 'ym045',
  icon: '🍜',
  title: '食後リセット＋',
  text: '食後に1分だけ立つ',
  points: 5,
  cat: 'food',
  title_en: "Stand a minute",
  text_en: "One minute on your feet after eating"
}, {
  id: 'ym046',
  icon: '🪜',
  title: '階段チャレンジ',
  text: '1回だけ階段を使う',
  points: 5,
  cat: 'walk',
  title_en: "Stairs, once",
  text_en: "Maybe take the stairs once today?"
}, {
  id: 'ym047',
  icon: '😴',
  title: '早寝準備',
  text: '寝る前にスマホを1分置く',
  points: 5,
  cat: 'rest',
  title_en: "Winding down",
  text_en: "Put the phone down for one minute before bed"
}, {
  id: 'ym048',
  icon: '🐼',
  title: '自分ほめ',
  text: '今日の自分を1つ褒める',
  points: 5,
  cat: 'mental',
  title_en: "One kind thought",
  text_en: "Say one nice thing about yourself today"
}, {
  id: 'ym049',
  icon: '🦶',
  title: '足首ぐるぐる',
  text: '足首を左右10回ずつ回す',
  points: 5,
  cat: 'stretch',
  title_en: "Ankle circles",
  text_en: "Circle each ankle 10 times"
}, {
  id: 'ym050',
  icon: '🚪',
  title: '玄関ミッション',
  text: '玄関の外に一歩だけ出る',
  points: 5,
  cat: 'walk',
  title_en: "One step out",
  text_en: "Step outside your door, just one step"
}, {
  id: 'ym051',
  icon: '🍵',
  title: '一息タイム',
  text: '温かい飲み物で一息つく',
  points: 5,
  cat: 'rest',
  title_en: "Warm drink",
  text_en: "Take a breather with something warm"
}, {
  id: 'ym052',
  icon: '📸',
  title: '冬の肩こりを逃がそう',
  text: '今日の気分を一言メモする',
  points: 5,
  cat: 'memory',
  title_en: "Winter shoulders",
  text_en: "Note how your shoulders feel today"
}, {
  id: 'ym053',
  icon: '🧍',
  title: '姿勢リセット',
  text: '背筋を伸ばして10秒キープ',
  points: 5,
  cat: 'health',
  title_en: "Posture reset",
  text_en: "Sit tall and hold it for 10 seconds"
}, {
  id: 'ym054',
  icon: '🍚',
  title: 'よく噛む',
  text: '最初の一口だけゆっくり味わう',
  points: 5,
  cat: 'food',
  title_en: "First bite",
  text_en: "Take the first bite slowly"
}, {
  id: 'ym055',
  icon: '🌙',
  title: '夜のゆる伸び',
  text: '寝る前に首を左右に倒す',
  points: 5,
  cat: 'stretch',
  title_en: "Bedtime stretch",
  text_en: "Tip your head side to side before bed"
}, {
  id: 'ym056',
  icon: '👏',
  title: '誰か応援＋',
  text: '心の中で誰かにおつかれと言う',
  points: 5,
  cat: 'social',
  title_en: "Send a cheer",
  text_en: "Think a kind thought toward someone"
}, {
  id: 'ym057',
  icon: '🧦',
  title: 'つま先上げ',
  text: 'つま先を10回上げ下げする',
  points: 5,
  cat: 'health',
  title_en: "Toe lifts",
  text_en: "Lift your toes 10 times"
}, {
  id: 'ym058',
  icon: '🛌',
  title: '回復宣言',
  text: '今日は無理しないと決める',
  points: 5,
  cat: 'rest',
  title_en: "Recovery day",
  text_en: "Officially a no-pushing day"
}, {
  id: 'ym059',
  icon: '🏠',
  title: '部屋ちょい歩き',
  text: '部屋の中を30秒だけ歩く',
  points: 5,
  cat: 'walk',
  title_en: "Indoor wander",
  text_en: "Walk around the room for 30 seconds"
}, {
  id: 'ym060',
  icon: '✨',
  title: '記録だけ',
  text: '運動ゼロでも気分だけ残す',
  points: 5,
  cat: 'memory',
  title_en: "Just log it",
  text_en: "Zero movement is fine. Log the mood"
}, {
  id: 'ym061',
  icon: '🚶',
  title: '3分さんぽ',
  text: '外の空気を吸いながら3分だけ歩く',
  points: 5,
  cat: 'walk',
  title_en: "3-minute walk",
  text_en: "How about a 3-minute walk?"
}, {
  id: 'ym062',
  icon: '🧘',
  title: '肩まわし',
  text: '肩を前後に10回ずつ回す',
  points: 5,
  cat: 'stretch',
  title_en: "Shoulder rolls",
  text_en: "Roll your shoulders 10 times each way"
}, {
  id: 'ym063',
  icon: '💧',
  title: '水分チャージ',
  text: '水をコップ1杯飲む',
  points: 5,
  cat: 'health',
  title_en: "Water break",
  text_en: "A glass of water, whenever"
}, {
  id: 'ym064',
  icon: '🌿',
  title: '深呼吸',
  text: 'ゆっくり深呼吸を3回する',
  points: 5,
  cat: 'mental',
  title_en: "Three breaths",
  text_en: "Three slow breaths, that's it"
}, {
  id: 'ym065',
  icon: '🍜',
  title: '食後リセット',
  text: '食後に1分だけ立つ',
  points: 5,
  cat: 'food',
  title_en: "After eating",
  text_en: "Stand up for a minute after your meal"
}, {
  id: 'ym066',
  icon: '🪜',
  title: '階段チャレンジ',
  text: '1回だけ階段を使う',
  points: 5,
  cat: 'walk',
  title_en: "Stairs, once",
  text_en: "Maybe take the stairs once today?"
}, {
  id: 'ym067',
  icon: '😴',
  title: '早寝準備＋',
  text: '寝る前にスマホを1分置く',
  points: 5,
  cat: 'rest',
  title_en: "Early night",
  text_en: "Phone down one minute before sleep"
}, {
  id: 'ym068',
  icon: '🐼',
  title: '自分ほめ',
  text: '今日の自分を1つ褒める',
  points: 5,
  cat: 'mental',
  title_en: "One kind thought",
  text_en: "Say one nice thing about yourself today"
}, {
  id: 'ym069',
  icon: '🦶',
  title: '春待ち深呼吸',
  text: '足首を左右10回ずつ回す',
  points: 5,
  cat: 'stretch',
  title_en: "Waiting for spring",
  text_en: "Circle each ankle 10 times"
}, {
  id: 'ym070',
  icon: '🚪',
  title: '玄関ミッション',
  text: '玄関の外に一歩だけ出る',
  points: 5,
  cat: 'walk',
  title_en: "One step out",
  text_en: "Step outside your door, just one step"
}, {
  id: 'ym071',
  icon: '🍵',
  title: '一息タイム',
  text: '温かい飲み物で一息つく',
  points: 5,
  cat: 'rest',
  title_en: "Warm drink",
  text_en: "Take a breather with something warm"
}, {
  id: 'ym072',
  icon: '📸',
  title: '思い出メモ',
  text: '今日の気分を一言メモする',
  points: 5,
  cat: 'memory',
  title_en: "Mood note",
  text_en: "One line about today"
}, {
  id: 'ym073',
  icon: '🧍',
  title: '姿勢リセット',
  text: '背筋を伸ばして10秒キープ',
  points: 5,
  cat: 'health',
  title_en: "Posture reset",
  text_en: "Sit tall and hold it for 10 seconds"
}, {
  id: 'ym074',
  icon: '🍚',
  title: 'よく噛む',
  text: '最初の一口だけゆっくり味わう',
  points: 5,
  cat: 'food',
  title_en: "First bite",
  text_en: "Take the first bite slowly"
}, {
  id: 'ym075',
  icon: '🌙',
  title: '夜のゆる伸び',
  text: '寝る前に首を左右に倒す',
  points: 5,
  cat: 'stretch',
  title_en: "Bedtime stretch",
  text_en: "Tip your head side to side before bed"
}, {
  id: 'ym076',
  icon: '👏',
  title: '誰か応援',
  text: '心の中で誰かにおつかれと言う',
  points: 5,
  cat: 'social',
  title_en: "Quiet cheer",
  text_en: "Wish someone well, quietly"
}, {
  id: 'ym077',
  icon: '🧦',
  title: 'つま先上げ',
  text: 'つま先を10回上げ下げする',
  points: 5,
  cat: 'health',
  title_en: "Toe lifts",
  text_en: "Lift your toes 10 times"
}, {
  id: 'ym078',
  icon: '🛌',
  title: '回復宣言＋',
  text: '今日は無理しないと決める',
  points: 5,
  cat: 'rest',
  title_en: "Rest, decided",
  text_en: "Today is for resting. That's the mission"
}, {
  id: 'ym079',
  icon: '🏠',
  title: '部屋ちょい歩き',
  text: '部屋の中を30秒だけ歩く',
  points: 5,
  cat: 'walk',
  title_en: "Indoor wander",
  text_en: "Walk around the room for 30 seconds"
}, {
  id: 'ym080',
  icon: '✨',
  title: '記録だけ',
  text: '運動ゼロでも気分だけ残す',
  points: 5,
  cat: 'memory',
  title_en: "Just log it",
  text_en: "Zero movement is fine. Log the mood"
}, {
  id: 'ym081',
  icon: '🚶',
  title: '3分さんぽ',
  text: '外の空気を吸いながら3分だけ歩く',
  points: 5,
  cat: 'walk',
  title_en: "3-minute walk",
  text_en: "How about a 3-minute walk?"
}, {
  id: 'ym082',
  icon: '🧘',
  title: '肩まわし',
  text: '肩を前後に10回ずつ回す',
  points: 5,
  cat: 'stretch',
  title_en: "Shoulder rolls",
  text_en: "Roll your shoulders 10 times each way"
}, {
  id: 'ym083',
  icon: '💧',
  title: '水分チャージ',
  text: '水をコップ1杯飲む',
  points: 5,
  cat: 'health',
  title_en: "Water break",
  text_en: "A glass of water, whenever"
}, {
  id: 'ym084',
  icon: '🌿',
  title: '深呼吸',
  text: 'ゆっくり深呼吸を3回する',
  points: 5,
  cat: 'mental',
  title_en: "Three breaths",
  text_en: "Three slow breaths, that's it"
}, {
  id: 'ym085',
  icon: '🍜',
  title: '食後リセット',
  text: '食後に1分だけ立つ',
  points: 5,
  cat: 'food',
  title_en: "After eating",
  text_en: "Stand up for a minute after your meal"
}, {
  id: 'ym086',
  icon: '🪜',
  title: '花粉の日は室内ミッション',
  text: '1回だけ階段を使う',
  points: 5,
  cat: 'walk',
  title_en: "Indoor day",
  text_en: "Take the stairs once, indoors is fine"
}, {
  id: 'ym087',
  icon: '😴',
  title: '早寝準備',
  text: '寝る前にスマホを1分置く',
  points: 5,
  cat: 'rest',
  title_en: "Winding down",
  text_en: "Put the phone down for one minute before bed"
}, {
  id: 'ym088',
  icon: '🐼',
  title: '自分ほめ',
  text: '今日の自分を1つ褒める',
  points: 5,
  cat: 'mental',
  title_en: "One kind thought",
  text_en: "Say one nice thing about yourself today"
}, {
  id: 'ym089',
  icon: '🦶',
  title: '足首ぐるぐる＋',
  text: '足首を左右10回ずつ回す',
  points: 5,
  cat: 'stretch',
  title_en: "Ankles again",
  text_en: "10 circles each ankle"
}, {
  id: 'ym090',
  icon: '🚪',
  title: '玄関ミッション',
  text: '玄関の外に一歩だけ出る',
  points: 5,
  cat: 'walk',
  title_en: "One step out",
  text_en: "Step outside your door, just one step"
}, {
  id: 'ym091',
  icon: '🍵',
  title: '一息タイム',
  text: '温かい飲み物で一息つく',
  points: 5,
  cat: 'rest',
  title_en: "Warm drink",
  text_en: "Take a breather with something warm"
}, {
  id: 'ym092',
  icon: '📸',
  title: '思い出メモ',
  text: '今日の気分を一言メモする',
  points: 5,
  cat: 'memory',
  title_en: "Mood note",
  text_en: "One line about today"
}, {
  id: 'ym093',
  icon: '🧍',
  title: '姿勢リセット',
  text: '背筋を伸ばして10秒キープ',
  points: 5,
  cat: 'health',
  title_en: "Posture reset",
  text_en: "Sit tall and hold it for 10 seconds"
}, {
  id: 'ym094',
  icon: '🍚',
  title: 'よく噛む',
  text: '最初の一口だけゆっくり味わう',
  points: 5,
  cat: 'food',
  title_en: "First bite",
  text_en: "Take the first bite slowly"
}, {
  id: 'ym095',
  icon: '🌙',
  title: '夜のゆる伸び',
  text: '寝る前に首を左右に倒す',
  points: 5,
  cat: 'stretch',
  title_en: "Bedtime stretch",
  text_en: "Tip your head side to side before bed"
}, {
  id: 'ym096',
  icon: '👏',
  title: '誰か応援',
  text: '心の中で誰かにおつかれと言う',
  points: 5,
  cat: 'social',
  title_en: "Quiet cheer",
  text_en: "Wish someone well, quietly"
}, {
  id: 'ym097',
  icon: '🧦',
  title: 'つま先上げ',
  text: 'つま先を10回上げ下げする',
  points: 5,
  cat: 'health',
  title_en: "Toe lifts",
  text_en: "Lift your toes 10 times"
}, {
  id: 'ym098',
  icon: '🛌',
  title: '回復宣言',
  text: '今日は無理しないと決める',
  points: 5,
  cat: 'rest',
  title_en: "Recovery day",
  text_en: "Officially a no-pushing day"
}, {
  id: 'ym099',
  icon: '🏠',
  title: '部屋ちょい歩き',
  text: '部屋の中を30秒だけ歩く',
  points: 5,
  cat: 'walk',
  title_en: "Indoor wander",
  text_en: "Walk around the room for 30 seconds"
}, {
  id: 'ym100',
  icon: '✨',
  title: '記録だけ＋',
  text: '運動ゼロでも気分だけ残す',
  points: 5,
  cat: 'memory',
  title_en: "Log only",
  text_en: "No movement needed. Just the mood"
}, {
  id: 'ym101',
  icon: '🚶',
  title: '3分さんぽ',
  text: '外の空気を吸いながら3分だけ歩く',
  points: 5,
  cat: 'walk',
  title_en: "3-minute walk",
  text_en: "How about a 3-minute walk?"
}, {
  id: 'ym102',
  icon: '🧘',
  title: '肩まわし',
  text: '肩を前後に10回ずつ回す',
  points: 5,
  cat: 'stretch',
  title_en: "Shoulder rolls",
  text_en: "Roll your shoulders 10 times each way"
}, {
  id: 'ym103',
  icon: '💧',
  title: '新年度リセット',
  text: '水をコップ1杯飲む',
  points: 5,
  cat: 'health',
  title_en: "Fresh start",
  text_en: "Have a glass of water"
}, {
  id: 'ym104',
  icon: '🌿',
  title: '深呼吸',
  text: 'ゆっくり深呼吸を3回する',
  points: 5,
  cat: 'mental',
  title_en: "Three breaths",
  text_en: "Three slow breaths, that's it"
}, {
  id: 'ym105',
  icon: '🍜',
  title: '食後リセット',
  text: '食後に1分だけ立つ',
  points: 5,
  cat: 'food',
  title_en: "After eating",
  text_en: "Stand up for a minute after your meal"
}, {
  id: 'ym106',
  icon: '🪜',
  title: '階段チャレンジ',
  text: '1回だけ階段を使う',
  points: 5,
  cat: 'walk',
  title_en: "Stairs, once",
  text_en: "Maybe take the stairs once today?"
}, {
  id: 'ym107',
  icon: '😴',
  title: '早寝準備',
  text: '寝る前にスマホを1分置く',
  points: 5,
  cat: 'rest',
  title_en: "Winding down",
  text_en: "Put the phone down for one minute before bed"
}, {
  id: 'ym108',
  icon: '🐼',
  title: '自分ほめ',
  text: '今日の自分を1つ褒める',
  points: 5,
  cat: 'mental',
  title_en: "One kind thought",
  text_en: "Say one nice thing about yourself today"
}, {
  id: 'ym109',
  icon: '🦶',
  title: '足首ぐるぐる',
  text: '足首を左右10回ずつ回す',
  points: 5,
  cat: 'stretch',
  title_en: "Ankle circles",
  text_en: "Circle each ankle 10 times"
}, {
  id: 'ym110',
  icon: '🚪',
  title: '玄関ミッション',
  text: '玄関の外に一歩だけ出る',
  points: 5,
  cat: 'walk',
  title_en: "One step out",
  text_en: "Step outside your door, just one step"
}, {
  id: 'ym111',
  icon: '🍵',
  title: '一息タイム＋',
  text: '温かい飲み物で一息つく',
  points: 5,
  cat: 'rest',
  title_en: "Tea break",
  text_en: "Something warm, and a pause"
}, {
  id: 'ym112',
  icon: '📸',
  title: '思い出メモ',
  text: '今日の気分を一言メモする',
  points: 5,
  cat: 'memory',
  title_en: "Mood note",
  text_en: "One line about today"
}, {
  id: 'ym113',
  icon: '🧍',
  title: '姿勢リセット',
  text: '背筋を伸ばして10秒キープ',
  points: 5,
  cat: 'health',
  title_en: "Posture reset",
  text_en: "Sit tall and hold it for 10 seconds"
}, {
  id: 'ym114',
  icon: '🍚',
  title: 'よく噛む',
  text: '最初の一口だけゆっくり味わう',
  points: 5,
  cat: 'food',
  title_en: "First bite",
  text_en: "Take the first bite slowly"
}, {
  id: 'ym115',
  icon: '🌙',
  title: '夜のゆる伸び',
  text: '寝る前に首を左右に倒す',
  points: 5,
  cat: 'stretch',
  title_en: "Bedtime stretch",
  text_en: "Tip your head side to side before bed"
}, {
  id: 'ym116',
  icon: '👏',
  title: '誰か応援',
  text: '心の中で誰かにおつかれと言う',
  points: 5,
  cat: 'social',
  title_en: "Quiet cheer",
  text_en: "Wish someone well, quietly"
}, {
  id: 'ym117',
  icon: '🧦',
  title: 'つま先上げ',
  text: 'つま先を10回上げ下げする',
  points: 5,
  cat: 'health',
  title_en: "Toe lifts",
  text_en: "Lift your toes 10 times"
}, {
  id: 'ym118',
  icon: '🛌',
  title: '回復宣言',
  text: '今日は無理しないと決める',
  points: 5,
  cat: 'rest',
  title_en: "Recovery day",
  text_en: "Officially a no-pushing day"
}, {
  id: 'ym119',
  icon: '🏠',
  title: '部屋ちょい歩き',
  text: '部屋の中を30秒だけ歩く',
  points: 5,
  cat: 'walk',
  title_en: "Indoor wander",
  text_en: "Walk around the room for 30 seconds"
}, {
  id: 'ym120',
  icon: '✨',
  title: '新しい道を1分歩く',
  text: '運動ゼロでも気分だけ残す',
  points: 5,
  cat: 'memory',
  title_en: "A new route",
  text_en: "Or just log how you feel"
}, {
  id: 'ym121',
  icon: '🚶',
  title: '3分さんぽ',
  text: '外の空気を吸いながら3分だけ歩く',
  points: 5,
  cat: 'walk',
  title_en: "3-minute walk",
  text_en: "How about a 3-minute walk?"
}, {
  id: 'ym122',
  icon: '🧘',
  title: '肩まわし＋',
  text: '肩を前後に10回ずつ回す',
  points: 5,
  cat: 'stretch',
  title_en: "Shoulders again",
  text_en: "10 rolls each way"
}, {
  id: 'ym123',
  icon: '💧',
  title: '水分チャージ',
  text: '水をコップ1杯飲む',
  points: 5,
  cat: 'health',
  title_en: "Water break",
  text_en: "A glass of water, whenever"
}, {
  id: 'ym124',
  icon: '🌿',
  title: '深呼吸',
  text: 'ゆっくり深呼吸を3回する',
  points: 5,
  cat: 'mental',
  title_en: "Three breaths",
  text_en: "Three slow breaths, that's it"
}, {
  id: 'ym125',
  icon: '🍜',
  title: '食後リセット',
  text: '食後に1分だけ立つ',
  points: 5,
  cat: 'food',
  title_en: "After eating",
  text_en: "Stand up for a minute after your meal"
}, {
  id: 'ym126',
  icon: '🪜',
  title: '階段チャレンジ',
  text: '1回だけ階段を使う',
  points: 5,
  cat: 'walk',
  title_en: "Stairs, once",
  text_en: "Maybe take the stairs once today?"
}, {
  id: 'ym127',
  icon: '😴',
  title: '早寝準備',
  text: '寝る前にスマホを1分置く',
  points: 5,
  cat: 'rest',
  title_en: "Winding down",
  text_en: "Put the phone down for one minute before bed"
}, {
  id: 'ym128',
  icon: '🐼',
  title: '自分ほめ',
  text: '今日の自分を1つ褒める',
  points: 5,
  cat: 'mental',
  title_en: "One kind thought",
  text_en: "Say one nice thing about yourself today"
}, {
  id: 'ym129',
  icon: '🦶',
  title: '足首ぐるぐる',
  text: '足首を左右10回ずつ回す',
  points: 5,
  cat: 'stretch',
  title_en: "Ankle circles",
  text_en: "Circle each ankle 10 times"
}, {
  id: 'ym130',
  icon: '🚪',
  title: '玄関ミッション',
  text: '玄関の外に一歩だけ出る',
  points: 5,
  cat: 'walk',
  title_en: "One step out",
  text_en: "Step outside your door, just one step"
}, {
  id: 'ym131',
  icon: '🍵',
  title: '一息タイム',
  text: '温かい飲み物で一息つく',
  points: 5,
  cat: 'rest',
  title_en: "Warm drink",
  text_en: "Take a breather with something warm"
}, {
  id: 'ym132',
  icon: '📸',
  title: '思い出メモ',
  text: '今日の気分を一言メモする',
  points: 5,
  cat: 'memory',
  title_en: "Mood note",
  text_en: "One line about today"
}, {
  id: 'ym133',
  icon: '🧍',
  title: '姿勢リセット＋',
  text: '背筋を伸ばして10秒キープ',
  points: 5,
  cat: 'health',
  title_en: "Sit tall",
  text_en: "Straighten up and hold 10 seconds"
}, {
  id: 'ym134',
  icon: '🍚',
  title: 'よく噛む',
  text: '最初の一口だけゆっくり味わう',
  points: 5,
  cat: 'food',
  title_en: "First bite",
  text_en: "Take the first bite slowly"
}, {
  id: 'ym135',
  icon: '🌙',
  title: '夜のゆる伸び',
  text: '寝る前に首を左右に倒す',
  points: 5,
  cat: 'stretch',
  title_en: "Bedtime stretch",
  text_en: "Tip your head side to side before bed"
}, {
  id: 'ym136',
  icon: '👏',
  title: '誰か応援',
  text: '心の中で誰かにおつかれと言う',
  points: 5,
  cat: 'social',
  title_en: "Quiet cheer",
  text_en: "Wish someone well, quietly"
}, {
  id: 'ym137',
  icon: '🧦',
  title: '新緑さんぽ',
  text: 'つま先を10回上げ下げする',
  points: 5,
  cat: 'health',
  title_en: "Green season",
  text_en: "Lift your toes 10 times"
}, {
  id: 'ym138',
  icon: '🛌',
  title: '回復宣言',
  text: '今日は無理しないと決める',
  points: 5,
  cat: 'rest',
  title_en: "Recovery day",
  text_en: "Officially a no-pushing day"
}, {
  id: 'ym139',
  icon: '🏠',
  title: '部屋ちょい歩き',
  text: '部屋の中を30秒だけ歩く',
  points: 5,
  cat: 'walk',
  title_en: "Indoor wander",
  text_en: "Walk around the room for 30 seconds"
}, {
  id: 'ym140',
  icon: '✨',
  title: '記録だけ',
  text: '運動ゼロでも気分だけ残す',
  points: 5,
  cat: 'memory',
  title_en: "Just log it",
  text_en: "Zero movement is fine. Log the mood"
}, {
  id: 'ym141',
  icon: '🚶',
  title: '3分さんぽ',
  text: '外の空気を吸いながら3分だけ歩く',
  points: 5,
  cat: 'walk',
  title_en: "3-minute walk",
  text_en: "How about a 3-minute walk?"
}, {
  id: 'ym142',
  icon: '🧘',
  title: '肩まわし',
  text: '肩を前後に10回ずつ回す',
  points: 5,
  cat: 'stretch',
  title_en: "Shoulder rolls",
  text_en: "Roll your shoulders 10 times each way"
}, {
  id: 'ym143',
  icon: '💧',
  title: '水分チャージ',
  text: '水をコップ1杯飲む',
  points: 5,
  cat: 'health',
  title_en: "Water break",
  text_en: "A glass of water, whenever"
}, {
  id: 'ym144',
  icon: '🌿',
  title: '深呼吸＋',
  text: 'ゆっくり深呼吸を3回する',
  points: 5,
  cat: 'mental',
  title_en: "Breathe",
  text_en: "Three slow breaths"
}, {
  id: 'ym145',
  icon: '🍜',
  title: '食後リセット',
  text: '食後に1分だけ立つ',
  points: 5,
  cat: 'food',
  title_en: "After eating",
  text_en: "Stand up for a minute after your meal"
}, {
  id: 'ym146',
  icon: '🪜',
  title: '階段チャレンジ',
  text: '1回だけ階段を使う',
  points: 5,
  cat: 'walk',
  title_en: "Stairs, once",
  text_en: "Maybe take the stairs once today?"
}, {
  id: 'ym147',
  icon: '😴',
  title: '早寝準備',
  text: '寝る前にスマホを1分置く',
  points: 5,
  cat: 'rest',
  title_en: "Winding down",
  text_en: "Put the phone down for one minute before bed"
}, {
  id: 'ym148',
  icon: '🐼',
  title: '自分ほめ',
  text: '今日の自分を1つ褒める',
  points: 5,
  cat: 'mental',
  title_en: "One kind thought",
  text_en: "Say one nice thing about yourself today"
}, {
  id: 'ym149',
  icon: '🦶',
  title: '足首ぐるぐる',
  text: '足首を左右10回ずつ回す',
  points: 5,
  cat: 'stretch',
  title_en: "Ankle circles",
  text_en: "Circle each ankle 10 times"
}, {
  id: 'ym150',
  icon: '🚪',
  title: '玄関ミッション',
  text: '玄関の外に一歩だけ出る',
  points: 5,
  cat: 'walk',
  title_en: "One step out",
  text_en: "Step outside your door, just one step"
}, {
  id: 'ym151',
  icon: '🍵',
  title: '一息タイム',
  text: '温かい飲み物で一息つく',
  points: 5,
  cat: 'rest',
  title_en: "Warm drink",
  text_en: "Take a breather with something warm"
}, {
  id: 'ym152',
  icon: '📸',
  title: '思い出メモ',
  text: '今日の気分を一言メモする',
  points: 5,
  cat: 'memory',
  title_en: "Mood note",
  text_en: "One line about today"
}, {
  id: 'ym153',
  icon: '🧍',
  title: '姿勢リセット',
  text: '背筋を伸ばして10秒キープ',
  points: 5,
  cat: 'health',
  title_en: "Posture reset",
  text_en: "Sit tall and hold it for 10 seconds"
}, {
  id: 'ym154',
  icon: '🍚',
  title: '雨音を聞きながら伸びる',
  text: '最初の一口だけゆっくり味わう',
  points: 5,
  cat: 'food',
  title_en: "Rainy day",
  text_en: "Savour the first bite slowly"
}, {
  id: 'ym155',
  icon: '🌙',
  title: '夜のゆる伸び＋',
  text: '寝る前に首を左右に倒す',
  points: 5,
  cat: 'stretch',
  title_en: "Night stretch",
  text_en: "Gentle neck tilts before bed"
}, {
  id: 'ym156',
  icon: '👏',
  title: '誰か応援',
  text: '心の中で誰かにおつかれと言う',
  points: 5,
  cat: 'social',
  title_en: "Quiet cheer",
  text_en: "Wish someone well, quietly"
}, {
  id: 'ym157',
  icon: '🧦',
  title: 'つま先上げ',
  text: 'つま先を10回上げ下げする',
  points: 5,
  cat: 'health',
  title_en: "Toe lifts",
  text_en: "Lift your toes 10 times"
}, {
  id: 'ym158',
  icon: '🛌',
  title: '回復宣言',
  text: '今日は無理しないと決める',
  points: 5,
  cat: 'rest',
  title_en: "Recovery day",
  text_en: "Officially a no-pushing day"
}, {
  id: 'ym159',
  icon: '🏠',
  title: '部屋ちょい歩き',
  text: '部屋の中を30秒だけ歩く',
  points: 5,
  cat: 'walk',
  title_en: "Indoor wander",
  text_en: "Walk around the room for 30 seconds"
}, {
  id: 'ym160',
  icon: '✨',
  title: '記録だけ',
  text: '運動ゼロでも気分だけ残す',
  points: 5,
  cat: 'memory',
  title_en: "Just log it",
  text_en: "Zero movement is fine. Log the mood"
}, {
  id: 'ym161',
  icon: '🚶',
  title: '3分さんぽ',
  text: '外の空気を吸いながら3分だけ歩く',
  points: 5,
  cat: 'walk',
  title_en: "3-minute walk",
  text_en: "How about a 3-minute walk?"
}, {
  id: 'ym162',
  icon: '🧘',
  title: '肩まわし',
  text: '肩を前後に10回ずつ回す',
  points: 5,
  cat: 'stretch',
  title_en: "Shoulder rolls",
  text_en: "Roll your shoulders 10 times each way"
}, {
  id: 'ym163',
  icon: '💧',
  title: '水分チャージ',
  text: '水をコップ1杯飲む',
  points: 5,
  cat: 'health',
  title_en: "Water break",
  text_en: "A glass of water, whenever"
}, {
  id: 'ym164',
  icon: '🌿',
  title: '深呼吸',
  text: 'ゆっくり深呼吸を3回する',
  points: 5,
  cat: 'mental',
  title_en: "Three breaths",
  text_en: "Three slow breaths, that's it"
}, {
  id: 'ym165',
  icon: '🍜',
  title: '食後リセット',
  text: '食後に1分だけ立つ',
  points: 5,
  cat: 'food',
  title_en: "After eating",
  text_en: "Stand up for a minute after your meal"
}, {
  id: 'ym166',
  icon: '🪜',
  title: '階段チャレンジ＋',
  text: '1回だけ階段を使う',
  points: 5,
  cat: 'walk',
  title_en: "Stairs again",
  text_en: "One flight, that's all"
}, {
  id: 'ym167',
  icon: '😴',
  title: '早寝準備',
  text: '寝る前にスマホを1分置く',
  points: 5,
  cat: 'rest',
  title_en: "Winding down",
  text_en: "Put the phone down for one minute before bed"
}, {
  id: 'ym168',
  icon: '🐼',
  title: '自分ほめ',
  text: '今日の自分を1つ褒める',
  points: 5,
  cat: 'mental',
  title_en: "One kind thought",
  text_en: "Say one nice thing about yourself today"
}, {
  id: 'ym169',
  icon: '🦶',
  title: '足首ぐるぐる',
  text: '足首を左右10回ずつ回す',
  points: 5,
  cat: 'stretch',
  title_en: "Ankle circles",
  text_en: "Circle each ankle 10 times"
}, {
  id: 'ym170',
  icon: '🚪',
  title: '玄関ミッション',
  text: '玄関の外に一歩だけ出る',
  points: 5,
  cat: 'walk',
  title_en: "One step out",
  text_en: "Step outside your door, just one step"
}, {
  id: 'ym171',
  icon: '🍵',
  title: '梅雨の室内トレ',
  text: '温かい飲み物で一息つく',
  points: 5,
  cat: 'rest',
  title_en: "Rainy season",
  text_en: "A warm drink and a sit down"
}, {
  id: 'ym172',
  icon: '📸',
  title: '思い出メモ',
  text: '今日の気分を一言メモする',
  points: 5,
  cat: 'memory',
  title_en: "Mood note",
  text_en: "One line about today"
}, {
  id: 'ym173',
  icon: '🧍',
  title: '姿勢リセット',
  text: '背筋を伸ばして10秒キープ',
  points: 5,
  cat: 'health',
  title_en: "Posture reset",
  text_en: "Sit tall and hold it for 10 seconds"
}, {
  id: 'ym174',
  icon: '🍚',
  title: 'よく噛む',
  text: '最初の一口だけゆっくり味わう',
  points: 5,
  cat: 'food',
  title_en: "First bite",
  text_en: "Take the first bite slowly"
}, {
  id: 'ym175',
  icon: '🌙',
  title: '夜のゆる伸び',
  text: '寝る前に首を左右に倒す',
  points: 5,
  cat: 'stretch',
  title_en: "Bedtime stretch",
  text_en: "Tip your head side to side before bed"
}, {
  id: 'ym176',
  icon: '👏',
  title: '誰か応援',
  text: '心の中で誰かにおつかれと言う',
  points: 5,
  cat: 'social',
  title_en: "Quiet cheer",
  text_en: "Wish someone well, quietly"
}, {
  id: 'ym177',
  icon: '🧦',
  title: 'つま先上げ＋',
  text: 'つま先を10回上げ下げする',
  points: 5,
  cat: 'health',
  title_en: "Toes again",
  text_en: "10 toe lifts"
}, {
  id: 'ym178',
  icon: '🛌',
  title: '回復宣言',
  text: '今日は無理しないと決める',
  points: 5,
  cat: 'rest',
  title_en: "Recovery day",
  text_en: "Officially a no-pushing day"
}, {
  id: 'ym179',
  icon: '🏠',
  title: '部屋ちょい歩き',
  text: '部屋の中を30秒だけ歩く',
  points: 5,
  cat: 'walk',
  title_en: "Indoor wander",
  text_en: "Walk around the room for 30 seconds"
}, {
  id: 'ym180',
  icon: '✨',
  title: '記録だけ',
  text: '運動ゼロでも気分だけ残す',
  points: 5,
  cat: 'memory',
  title_en: "Just log it",
  text_en: "Zero movement is fine. Log the mood"
}, {
  id: 'ym181',
  icon: '🚶',
  title: '3分さんぽ',
  text: '外の空気を吸いながら3分だけ歩く',
  points: 5,
  cat: 'walk',
  title_en: "3-minute walk",
  text_en: "How about a 3-minute walk?"
}, {
  id: 'ym182',
  icon: '🧘',
  title: '肩まわし',
  text: '肩を前後に10回ずつ回す',
  points: 5,
  cat: 'stretch',
  title_en: "Shoulder rolls",
  text_en: "Roll your shoulders 10 times each way"
}, {
  id: 'ym183',
  icon: '💧',
  title: '水分チャージ',
  text: '水をコップ1杯飲む',
  points: 5,
  cat: 'health',
  title_en: "Water break",
  text_en: "A glass of water, whenever"
}, {
  id: 'ym184',
  icon: '🌿',
  title: '深呼吸',
  text: 'ゆっくり深呼吸を3回する',
  points: 5,
  cat: 'mental',
  title_en: "Three breaths",
  text_en: "Three slow breaths, that's it"
}, {
  id: 'ym185',
  icon: '🍜',
  title: '食後リセット',
  text: '食後に1分だけ立つ',
  points: 5,
  cat: 'food',
  title_en: "After eating",
  text_en: "Stand up for a minute after your meal"
}, {
  id: 'ym186',
  icon: '🪜',
  title: '階段チャレンジ',
  text: '1回だけ階段を使う',
  points: 5,
  cat: 'walk',
  title_en: "Stairs, once",
  text_en: "Maybe take the stairs once today?"
}, {
  id: 'ym187',
  icon: '😴',
  title: '早寝準備',
  text: '寝る前にスマホを1分置く',
  points: 5,
  cat: 'rest',
  title_en: "Winding down",
  text_en: "Put the phone down for one minute before bed"
}, {
  id: 'ym188',
  icon: '🐼',
  title: '暑い日は休むのも勝ち',
  text: '今日の自分を1つ褒める',
  points: 5,
  cat: 'mental',
  title_en: "Hot day, rest wins",
  text_en: "Say one nice thing about yourself"
}, {
  id: 'ym189',
  icon: '🦶',
  title: '足首ぐるぐる',
  text: '足首を左右10回ずつ回す',
  points: 5,
  cat: 'stretch',
  title_en: "Ankle circles",
  text_en: "Circle each ankle 10 times"
}, {
  id: 'ym190',
  icon: '🚪',
  title: '玄関ミッション',
  text: '玄関の外に一歩だけ出る',
  points: 5,
  cat: 'walk',
  title_en: "One step out",
  text_en: "Step outside your door, just one step"
}, {
  id: 'ym191',
  icon: '🍵',
  title: '一息タイム',
  text: '温かい飲み物で一息つく',
  points: 5,
  cat: 'rest',
  title_en: "Warm drink",
  text_en: "Take a breather with something warm"
}, {
  id: 'ym192',
  icon: '📸',
  title: '思い出メモ',
  text: '今日の気分を一言メモする',
  points: 5,
  cat: 'memory',
  title_en: "Mood note",
  text_en: "One line about today"
}, {
  id: 'ym193',
  icon: '🧍',
  title: '姿勢リセット',
  text: '背筋を伸ばして10秒キープ',
  points: 5,
  cat: 'health',
  title_en: "Posture reset",
  text_en: "Sit tall and hold it for 10 seconds"
}, {
  id: 'ym194',
  icon: '🍚',
  title: 'よく噛む',
  text: '最初の一口だけゆっくり味わう',
  points: 5,
  cat: 'food',
  title_en: "First bite",
  text_en: "Take the first bite slowly"
}, {
  id: 'ym195',
  icon: '🌙',
  title: '夜のゆる伸び',
  text: '寝る前に首を左右に倒す',
  points: 5,
  cat: 'stretch',
  title_en: "Bedtime stretch",
  text_en: "Tip your head side to side before bed"
}, {
  id: 'ym196',
  icon: '👏',
  title: '誰か応援',
  text: '心の中で誰かにおつかれと言う',
  points: 5,
  cat: 'social',
  title_en: "Quiet cheer",
  text_en: "Wish someone well, quietly"
}, {
  id: 'ym197',
  icon: '🧦',
  title: 'つま先上げ',
  text: 'つま先を10回上げ下げする',
  points: 5,
  cat: 'health',
  title_en: "Toe lifts",
  text_en: "Lift your toes 10 times"
}, {
  id: 'ym198',
  icon: '🛌',
  title: '回復宣言',
  text: '今日は無理しないと決める',
  points: 5,
  cat: 'rest',
  title_en: "Recovery day",
  text_en: "Officially a no-pushing day"
}, {
  id: 'ym199',
  icon: '🏠',
  title: '部屋ちょい歩き＋',
  text: '部屋の中を30秒だけ歩く',
  points: 5,
  cat: 'walk',
  title_en: "A lap indoors",
  text_en: "30 seconds around the room"
}, {
  id: 'ym200',
  icon: '✨',
  title: '記録だけ',
  text: '運動ゼロでも気分だけ残す',
  points: 5,
  cat: 'memory',
  title_en: "Just log it",
  text_en: "Zero movement is fine. Log the mood"
}, {
  id: 'ym201',
  icon: '🚶',
  title: '3分さんぽ',
  text: '外の空気を吸いながら3分だけ歩く',
  points: 5,
  cat: 'walk',
  title_en: "3-minute walk",
  text_en: "How about a 3-minute walk?"
}, {
  id: 'ym202',
  icon: '🧘',
  title: '肩まわし',
  text: '肩を前後に10回ずつ回す',
  points: 5,
  cat: 'stretch',
  title_en: "Shoulder rolls",
  text_en: "Roll your shoulders 10 times each way"
}, {
  id: 'ym203',
  icon: '💧',
  title: '水分チャージ',
  text: '水をコップ1杯飲む',
  points: 5,
  cat: 'health',
  title_en: "Water break",
  text_en: "A glass of water, whenever"
}, {
  id: 'ym204',
  icon: '🌿',
  title: '深呼吸',
  text: 'ゆっくり深呼吸を3回する',
  points: 5,
  cat: 'mental',
  title_en: "Three breaths",
  text_en: "Three slow breaths, that's it"
}, {
  id: 'ym205',
  icon: '🍜',
  title: '夏の水分補給',
  text: '食後に1分だけ立つ',
  points: 5,
  cat: 'food',
  title_en: "Summer hydration",
  text_en: "Stand for a minute after eating"
}, {
  id: 'ym206',
  icon: '🪜',
  title: '階段チャレンジ',
  text: '1回だけ階段を使う',
  points: 5,
  cat: 'walk',
  title_en: "Stairs, once",
  text_en: "Maybe take the stairs once today?"
}, {
  id: 'ym207',
  icon: '😴',
  title: '早寝準備',
  text: '寝る前にスマホを1分置く',
  points: 5,
  cat: 'rest',
  title_en: "Winding down",
  text_en: "Put the phone down for one minute before bed"
}, {
  id: 'ym208',
  icon: '🐼',
  title: '自分ほめ',
  text: '今日の自分を1つ褒める',
  points: 5,
  cat: 'mental',
  title_en: "One kind thought",
  text_en: "Say one nice thing about yourself today"
}, {
  id: 'ym209',
  icon: '🦶',
  title: '足首ぐるぐる',
  text: '足首を左右10回ずつ回す',
  points: 5,
  cat: 'stretch',
  title_en: "Ankle circles",
  text_en: "Circle each ankle 10 times"
}, {
  id: 'ym210',
  icon: '🚪',
  title: '玄関ミッション＋',
  text: '玄関の外に一歩だけ出る',
  points: 5,
  cat: 'walk',
  title_en: "Door mission",
  text_en: "One step outside"
}, {
  id: 'ym211',
  icon: '🍵',
  title: '一息タイム',
  text: '温かい飲み物で一息つく',
  points: 5,
  cat: 'rest',
  title_en: "Warm drink",
  text_en: "Take a breather with something warm"
}, {
  id: 'ym212',
  icon: '📸',
  title: '思い出メモ',
  text: '今日の気分を一言メモする',
  points: 5,
  cat: 'memory',
  title_en: "Mood note",
  text_en: "One line about today"
}, {
  id: 'ym213',
  icon: '🧍',
  title: '姿勢リセット',
  text: '背筋を伸ばして10秒キープ',
  points: 5,
  cat: 'health',
  title_en: "Posture reset",
  text_en: "Sit tall and hold it for 10 seconds"
}, {
  id: 'ym214',
  icon: '🍚',
  title: 'よく噛む',
  text: '最初の一口だけゆっくり味わう',
  points: 5,
  cat: 'food',
  title_en: "First bite",
  text_en: "Take the first bite slowly"
}, {
  id: 'ym215',
  icon: '🌙',
  title: '夜のゆる伸び',
  text: '寝る前に首を左右に倒す',
  points: 5,
  cat: 'stretch',
  title_en: "Bedtime stretch",
  text_en: "Tip your head side to side before bed"
}, {
  id: 'ym216',
  icon: '👏',
  title: '誰か応援',
  text: '心の中で誰かにおつかれと言う',
  points: 5,
  cat: 'social',
  title_en: "Quiet cheer",
  text_en: "Wish someone well, quietly"
}, {
  id: 'ym217',
  icon: '🧦',
  title: 'つま先上げ',
  text: 'つま先を10回上げ下げする',
  points: 5,
  cat: 'health',
  title_en: "Toe lifts",
  text_en: "Lift your toes 10 times"
}, {
  id: 'ym218',
  icon: '🛌',
  title: '回復宣言',
  text: '今日は無理しないと決める',
  points: 5,
  cat: 'rest',
  title_en: "Recovery day",
  text_en: "Officially a no-pushing day"
}, {
  id: 'ym219',
  icon: '🏠',
  title: '部屋ちょい歩き',
  text: '部屋の中を30秒だけ歩く',
  points: 5,
  cat: 'walk',
  title_en: "Indoor wander",
  text_en: "Walk around the room for 30 seconds"
}, {
  id: 'ym220',
  icon: '✨',
  title: '記録だけ',
  text: '運動ゼロでも気分だけ残す',
  points: 5,
  cat: 'memory',
  title_en: "Just log it",
  text_en: "Zero movement is fine. Log the mood"
}, {
  id: 'ym221',
  icon: '🚶',
  title: '3分さんぽ＋',
  text: '外の空気を吸いながら3分だけ歩く',
  points: 5,
  cat: 'walk',
  title_en: "Another 3 minutes",
  text_en: "3 minutes of outside air"
}, {
  id: 'ym222',
  icon: '🧘',
  title: 'アイス後に1分立つ',
  text: '肩を前後に10回ずつ回す',
  points: 5,
  cat: 'stretch',
  title_en: "After ice cream",
  text_en: "Roll your shoulders 10 times"
}, {
  id: 'ym223',
  icon: '💧',
  title: '水分チャージ',
  text: '水をコップ1杯飲む',
  points: 5,
  cat: 'health',
  title_en: "Water break",
  text_en: "A glass of water, whenever"
}, {
  id: 'ym224',
  icon: '🌿',
  title: '深呼吸',
  text: 'ゆっくり深呼吸を3回する',
  points: 5,
  cat: 'mental',
  title_en: "Three breaths",
  text_en: "Three slow breaths, that's it"
}, {
  id: 'ym225',
  icon: '🍜',
  title: '食後リセット',
  text: '食後に1分だけ立つ',
  points: 5,
  cat: 'food',
  title_en: "After eating",
  text_en: "Stand up for a minute after your meal"
}, {
  id: 'ym226',
  icon: '🪜',
  title: '階段チャレンジ',
  text: '1回だけ階段を使う',
  points: 5,
  cat: 'walk',
  title_en: "Stairs, once",
  text_en: "Maybe take the stairs once today?"
}, {
  id: 'ym227',
  icon: '😴',
  title: '早寝準備',
  text: '寝る前にスマホを1分置く',
  points: 5,
  cat: 'rest',
  title_en: "Winding down",
  text_en: "Put the phone down for one minute before bed"
}, {
  id: 'ym228',
  icon: '🐼',
  title: '自分ほめ',
  text: '今日の自分を1つ褒める',
  points: 5,
  cat: 'mental',
  title_en: "One kind thought",
  text_en: "Say one nice thing about yourself today"
}, {
  id: 'ym229',
  icon: '🦶',
  title: '足首ぐるぐる',
  text: '足首を左右10回ずつ回す',
  points: 5,
  cat: 'stretch',
  title_en: "Ankle circles",
  text_en: "Circle each ankle 10 times"
}, {
  id: 'ym230',
  icon: '🚪',
  title: '玄関ミッション',
  text: '玄関の外に一歩だけ出る',
  points: 5,
  cat: 'walk',
  title_en: "One step out",
  text_en: "Step outside your door, just one step"
}, {
  id: 'ym231',
  icon: '🍵',
  title: '一息タイム',
  text: '温かい飲み物で一息つく',
  points: 5,
  cat: 'rest',
  title_en: "Warm drink",
  text_en: "Take a breather with something warm"
}, {
  id: 'ym232',
  icon: '📸',
  title: '思い出メモ＋',
  text: '今日の気分を一言メモする',
  points: 5,
  cat: 'memory',
  title_en: "A little note",
  text_en: "Jot down how today felt"
}, {
  id: 'ym233',
  icon: '🧍',
  title: '姿勢リセット',
  text: '背筋を伸ばして10秒キープ',
  points: 5,
  cat: 'health',
  title_en: "Posture reset",
  text_en: "Sit tall and hold it for 10 seconds"
}, {
  id: 'ym234',
  icon: '🍚',
  title: 'よく噛む',
  text: '最初の一口だけゆっくり味わう',
  points: 5,
  cat: 'food',
  title_en: "First bite",
  text_en: "Take the first bite slowly"
}, {
  id: 'ym235',
  icon: '🌙',
  title: '夜のゆる伸び',
  text: '寝る前に首を左右に倒す',
  points: 5,
  cat: 'stretch',
  title_en: "Bedtime stretch",
  text_en: "Tip your head side to side before bed"
}, {
  id: 'ym236',
  icon: '👏',
  title: '誰か応援',
  text: '心の中で誰かにおつかれと言う',
  points: 5,
  cat: 'social',
  title_en: "Quiet cheer",
  text_en: "Wish someone well, quietly"
}, {
  id: 'ym237',
  icon: '🧦',
  title: 'つま先上げ',
  text: 'つま先を10回上げ下げする',
  points: 5,
  cat: 'health',
  title_en: "Toe lifts",
  text_en: "Lift your toes 10 times"
}, {
  id: 'ym238',
  icon: '🛌',
  title: '回復宣言',
  text: '今日は無理しないと決める',
  points: 5,
  cat: 'rest',
  title_en: "Recovery day",
  text_en: "Officially a no-pushing day"
}, {
  id: 'ym239',
  icon: '🏠',
  title: '真夏の涼みトレ',
  text: '部屋の中を30秒だけ歩く',
  points: 5,
  cat: 'walk',
  title_en: "Stay cool",
  text_en: "30 seconds of indoor walking"
}, {
  id: 'ym240',
  icon: '✨',
  title: '記録だけ',
  text: '運動ゼロでも気分だけ残す',
  points: 5,
  cat: 'memory',
  title_en: "Just log it",
  text_en: "Zero movement is fine. Log the mood"
}, {
  id: 'ym241',
  icon: '🚶',
  title: '3分さんぽ',
  text: '外の空気を吸いながら3分だけ歩く',
  points: 5,
  cat: 'walk',
  title_en: "3-minute walk",
  text_en: "How about a 3-minute walk?"
}, {
  id: 'ym242',
  icon: '🧘',
  title: '肩まわし',
  text: '肩を前後に10回ずつ回す',
  points: 5,
  cat: 'stretch',
  title_en: "Shoulder rolls",
  text_en: "Roll your shoulders 10 times each way"
}, {
  id: 'ym243',
  icon: '💧',
  title: '水分チャージ＋',
  text: '水をコップ1杯飲む',
  points: 5,
  cat: 'health',
  title_en: "Water, again",
  text_en: "One glass of water"
}, {
  id: 'ym244',
  icon: '🌿',
  title: '深呼吸',
  text: 'ゆっくり深呼吸を3回する',
  points: 5,
  cat: 'mental',
  title_en: "Three breaths",
  text_en: "Three slow breaths, that's it"
}, {
  id: 'ym245',
  icon: '🍜',
  title: '食後リセット',
  text: '食後に1分だけ立つ',
  points: 5,
  cat: 'food',
  title_en: "After eating",
  text_en: "Stand up for a minute after your meal"
}, {
  id: 'ym246',
  icon: '🪜',
  title: '階段チャレンジ',
  text: '1回だけ階段を使う',
  points: 5,
  cat: 'walk',
  title_en: "Stairs, once",
  text_en: "Maybe take the stairs once today?"
}, {
  id: 'ym247',
  icon: '😴',
  title: '早寝準備',
  text: '寝る前にスマホを1分置く',
  points: 5,
  cat: 'rest',
  title_en: "Winding down",
  text_en: "Put the phone down for one minute before bed"
}, {
  id: 'ym248',
  icon: '🐼',
  title: '自分ほめ',
  text: '今日の自分を1つ褒める',
  points: 5,
  cat: 'mental',
  title_en: "One kind thought",
  text_en: "Say one nice thing about yourself today"
}, {
  id: 'ym249',
  icon: '🦶',
  title: '足首ぐるぐる',
  text: '足首を左右10回ずつ回す',
  points: 5,
  cat: 'stretch',
  title_en: "Ankle circles",
  text_en: "Circle each ankle 10 times"
}, {
  id: 'ym250',
  icon: '🚪',
  title: '玄関ミッション',
  text: '玄関の外に一歩だけ出る',
  points: 5,
  cat: 'walk',
  title_en: "One step out",
  text_en: "Step outside your door, just one step"
}, {
  id: 'ym251',
  icon: '🍵',
  title: '一息タイム',
  text: '温かい飲み物で一息つく',
  points: 5,
  cat: 'rest',
  title_en: "Warm drink",
  text_en: "Take a breather with something warm"
}, {
  id: 'ym252',
  icon: '📸',
  title: '思い出メモ',
  text: '今日の気分を一言メモする',
  points: 5,
  cat: 'memory',
  title_en: "Mood note",
  text_en: "One line about today"
}, {
  id: 'ym253',
  icon: '🧍',
  title: '姿勢リセット',
  text: '背筋を伸ばして10秒キープ',
  points: 5,
  cat: 'health',
  title_en: "Posture reset",
  text_en: "Sit tall and hold it for 10 seconds"
}, {
  id: 'ym254',
  icon: '🍚',
  title: 'よく噛む＋',
  text: '最初の一口だけゆっくり味わう',
  points: 5,
  cat: 'food',
  title_en: "Slow first bite",
  text_en: "Really taste the first mouthful"
}, {
  id: 'ym255',
  icon: '🌙',
  title: '夜のゆる伸び',
  text: '寝る前に首を左右に倒す',
  points: 5,
  cat: 'stretch',
  title_en: "Bedtime stretch",
  text_en: "Tip your head side to side before bed"
}, {
  id: 'ym256',
  icon: '👏',
  title: '夏疲れをゆっくり回復',
  text: '心の中で誰かにおつかれと言う',
  points: 5,
  cat: 'social',
  title_en: "Summer tired",
  text_en: "Wish someone well, quietly"
}, {
  id: 'ym257',
  icon: '🧦',
  title: 'つま先上げ',
  text: 'つま先を10回上げ下げする',
  points: 5,
  cat: 'health',
  title_en: "Toe lifts",
  text_en: "Lift your toes 10 times"
}, {
  id: 'ym258',
  icon: '🛌',
  title: '回復宣言',
  text: '今日は無理しないと決める',
  points: 5,
  cat: 'rest',
  title_en: "Recovery day",
  text_en: "Officially a no-pushing day"
}, {
  id: 'ym259',
  icon: '🏠',
  title: '部屋ちょい歩き',
  text: '部屋の中を30秒だけ歩く',
  points: 5,
  cat: 'walk',
  title_en: "Indoor wander",
  text_en: "Walk around the room for 30 seconds"
}, {
  id: 'ym260',
  icon: '✨',
  title: '記録だけ',
  text: '運動ゼロでも気分だけ残す',
  points: 5,
  cat: 'memory',
  title_en: "Just log it",
  text_en: "Zero movement is fine. Log the mood"
}, {
  id: 'ym261',
  icon: '🚶',
  title: '3分さんぽ',
  text: '外の空気を吸いながら3分だけ歩く',
  points: 5,
  cat: 'walk',
  title_en: "3-minute walk",
  text_en: "How about a 3-minute walk?"
}, {
  id: 'ym262',
  icon: '🧘',
  title: '肩まわし',
  text: '肩を前後に10回ずつ回す',
  points: 5,
  cat: 'stretch',
  title_en: "Shoulder rolls",
  text_en: "Roll your shoulders 10 times each way"
}, {
  id: 'ym263',
  icon: '💧',
  title: '水分チャージ',
  text: '水をコップ1杯飲む',
  points: 5,
  cat: 'health',
  title_en: "Water break",
  text_en: "A glass of water, whenever"
}, {
  id: 'ym264',
  icon: '🌿',
  title: '深呼吸',
  text: 'ゆっくり深呼吸を3回する',
  points: 5,
  cat: 'mental',
  title_en: "Three breaths",
  text_en: "Three slow breaths, that's it"
}, {
  id: 'ym265',
  icon: '🍜',
  title: '食後リセット＋',
  text: '食後に1分だけ立つ',
  points: 5,
  cat: 'food',
  title_en: "Stand a minute",
  text_en: "One minute on your feet after eating"
}, {
  id: 'ym266',
  icon: '🪜',
  title: '階段チャレンジ',
  text: '1回だけ階段を使う',
  points: 5,
  cat: 'walk',
  title_en: "Stairs, once",
  text_en: "Maybe take the stairs once today?"
}, {
  id: 'ym267',
  icon: '😴',
  title: '早寝準備',
  text: '寝る前にスマホを1分置く',
  points: 5,
  cat: 'rest',
  title_en: "Winding down",
  text_en: "Put the phone down for one minute before bed"
}, {
  id: 'ym268',
  icon: '🐼',
  title: '自分ほめ',
  text: '今日の自分を1つ褒める',
  points: 5,
  cat: 'mental',
  title_en: "One kind thought",
  text_en: "Say one nice thing about yourself today"
}, {
  id: 'ym269',
  icon: '🦶',
  title: '足首ぐるぐる',
  text: '足首を左右10回ずつ回す',
  points: 5,
  cat: 'stretch',
  title_en: "Ankle circles",
  text_en: "Circle each ankle 10 times"
}, {
  id: 'ym270',
  icon: '🚪',
  title: '玄関ミッション',
  text: '玄関の外に一歩だけ出る',
  points: 5,
  cat: 'walk',
  title_en: "One step out",
  text_en: "Step outside your door, just one step"
}, {
  id: 'ym271',
  icon: '🍵',
  title: '一息タイム',
  text: '温かい飲み物で一息つく',
  points: 5,
  cat: 'rest',
  title_en: "Warm drink",
  text_en: "Take a breather with something warm"
}, {
  id: 'ym272',
  icon: '📸',
  title: '思い出メモ',
  text: '今日の気分を一言メモする',
  points: 5,
  cat: 'memory',
  title_en: "Mood note",
  text_en: "One line about today"
}, {
  id: 'ym273',
  icon: '🧍',
  title: '食欲の秋リセット',
  text: '背筋を伸ばして10秒キープ',
  points: 5,
  cat: 'health',
  title_en: "Autumn appetite",
  text_en: "Sit tall for 10 seconds"
}, {
  id: 'ym274',
  icon: '🍚',
  title: 'よく噛む',
  text: '最初の一口だけゆっくり味わう',
  points: 5,
  cat: 'food',
  title_en: "First bite",
  text_en: "Take the first bite slowly"
}, {
  id: 'ym275',
  icon: '🌙',
  title: '夜のゆる伸び',
  text: '寝る前に首を左右に倒す',
  points: 5,
  cat: 'stretch',
  title_en: "Bedtime stretch",
  text_en: "Tip your head side to side before bed"
}, {
  id: 'ym276',
  icon: '👏',
  title: '誰か応援＋',
  text: '心の中で誰かにおつかれと言う',
  points: 5,
  cat: 'social',
  title_en: "Send a cheer",
  text_en: "Think a kind thought toward someone"
}, {
  id: 'ym277',
  icon: '🧦',
  title: 'つま先上げ',
  text: 'つま先を10回上げ下げする',
  points: 5,
  cat: 'health',
  title_en: "Toe lifts",
  text_en: "Lift your toes 10 times"
}, {
  id: 'ym278',
  icon: '🛌',
  title: '回復宣言',
  text: '今日は無理しないと決める',
  points: 5,
  cat: 'rest',
  title_en: "Recovery day",
  text_en: "Officially a no-pushing day"
}, {
  id: 'ym279',
  icon: '🏠',
  title: '部屋ちょい歩き',
  text: '部屋の中を30秒だけ歩く',
  points: 5,
  cat: 'walk',
  title_en: "Indoor wander",
  text_en: "Walk around the room for 30 seconds"
}, {
  id: 'ym280',
  icon: '✨',
  title: '記録だけ',
  text: '運動ゼロでも気分だけ残す',
  points: 5,
  cat: 'memory',
  title_en: "Just log it",
  text_en: "Zero movement is fine. Log the mood"
}, {
  id: 'ym281',
  icon: '🚶',
  title: '3分さんぽ',
  text: '外の空気を吸いながら3分だけ歩く',
  points: 5,
  cat: 'walk',
  title_en: "3-minute walk",
  text_en: "How about a 3-minute walk?"
}, {
  id: 'ym282',
  icon: '🧘',
  title: '肩まわし',
  text: '肩を前後に10回ずつ回す',
  points: 5,
  cat: 'stretch',
  title_en: "Shoulder rolls",
  text_en: "Roll your shoulders 10 times each way"
}, {
  id: 'ym283',
  icon: '💧',
  title: '水分チャージ',
  text: '水をコップ1杯飲む',
  points: 5,
  cat: 'health',
  title_en: "Water break",
  text_en: "A glass of water, whenever"
}, {
  id: 'ym284',
  icon: '🌿',
  title: '深呼吸',
  text: 'ゆっくり深呼吸を3回する',
  points: 5,
  cat: 'mental',
  title_en: "Three breaths",
  text_en: "Three slow breaths, that's it"
}, {
  id: 'ym285',
  icon: '🍜',
  title: '食後リセット',
  text: '食後に1分だけ立つ',
  points: 5,
  cat: 'food',
  title_en: "After eating",
  text_en: "Stand up for a minute after your meal"
}, {
  id: 'ym286',
  icon: '🪜',
  title: '階段チャレンジ',
  text: '1回だけ階段を使う',
  points: 5,
  cat: 'walk',
  title_en: "Stairs, once",
  text_en: "Maybe take the stairs once today?"
}, {
  id: 'ym287',
  icon: '😴',
  title: '早寝準備＋',
  text: '寝る前にスマホを1分置く',
  points: 5,
  cat: 'rest',
  title_en: "Early night",
  text_en: "Phone down one minute before sleep"
}, {
  id: 'ym288',
  icon: '🐼',
  title: '自分ほめ',
  text: '今日の自分を1つ褒める',
  points: 5,
  cat: 'mental',
  title_en: "One kind thought",
  text_en: "Say one nice thing about yourself today"
}, {
  id: 'ym289',
  icon: '🦶',
  title: '足首ぐるぐる',
  text: '足首を左右10回ずつ回す',
  points: 5,
  cat: 'stretch',
  title_en: "Ankle circles",
  text_en: "Circle each ankle 10 times"
}, {
  id: 'ym290',
  icon: '🚪',
  title: 'ハロウィン前に肩回し',
  text: '玄関の外に一歩だけ出る',
  points: 5,
  cat: 'walk',
  title_en: "Pre-Halloween",
  text_en: "One step out the door"
}, {
  id: 'ym291',
  icon: '🍵',
  title: '一息タイム',
  text: '温かい飲み物で一息つく',
  points: 5,
  cat: 'rest',
  title_en: "Warm drink",
  text_en: "Take a breather with something warm"
}, {
  id: 'ym292',
  icon: '📸',
  title: '思い出メモ',
  text: '今日の気分を一言メモする',
  points: 5,
  cat: 'memory',
  title_en: "Mood note",
  text_en: "One line about today"
}, {
  id: 'ym293',
  icon: '🧍',
  title: '姿勢リセット',
  text: '背筋を伸ばして10秒キープ',
  points: 5,
  cat: 'health',
  title_en: "Posture reset",
  text_en: "Sit tall and hold it for 10 seconds"
}, {
  id: 'ym294',
  icon: '🍚',
  title: 'よく噛む',
  text: '最初の一口だけゆっくり味わう',
  points: 5,
  cat: 'food',
  title_en: "First bite",
  text_en: "Take the first bite slowly"
}, {
  id: 'ym295',
  icon: '🌙',
  title: '夜のゆる伸び',
  text: '寝る前に首を左右に倒す',
  points: 5,
  cat: 'stretch',
  title_en: "Bedtime stretch",
  text_en: "Tip your head side to side before bed"
}, {
  id: 'ym296',
  icon: '👏',
  title: '誰か応援',
  text: '心の中で誰かにおつかれと言う',
  points: 5,
  cat: 'social',
  title_en: "Quiet cheer",
  text_en: "Wish someone well, quietly"
}, {
  id: 'ym297',
  icon: '🧦',
  title: 'つま先上げ',
  text: 'つま先を10回上げ下げする',
  points: 5,
  cat: 'health',
  title_en: "Toe lifts",
  text_en: "Lift your toes 10 times"
}, {
  id: 'ym298',
  icon: '🛌',
  title: '回復宣言＋',
  text: '今日は無理しないと決める',
  points: 5,
  cat: 'rest',
  title_en: "Rest, decided",
  text_en: "Today is for resting. That's the mission"
}, {
  id: 'ym299',
  icon: '🏠',
  title: '部屋ちょい歩き',
  text: '部屋の中を30秒だけ歩く',
  points: 5,
  cat: 'walk',
  title_en: "Indoor wander",
  text_en: "Walk around the room for 30 seconds"
}, {
  id: 'ym300',
  icon: '✨',
  title: '記録だけ',
  text: '運動ゼロでも気分だけ残す',
  points: 5,
  cat: 'memory',
  title_en: "Just log it",
  text_en: "Zero movement is fine. Log the mood"
}, {
  id: 'ym301',
  icon: '🚶',
  title: '3分さんぽ',
  text: '外の空気を吸いながら3分だけ歩く',
  points: 5,
  cat: 'walk',
  title_en: "3-minute walk",
  text_en: "How about a 3-minute walk?"
}, {
  id: 'ym302',
  icon: '🧘',
  title: '肩まわし',
  text: '肩を前後に10回ずつ回す',
  points: 5,
  cat: 'stretch',
  title_en: "Shoulder rolls",
  text_en: "Roll your shoulders 10 times each way"
}, {
  id: 'ym303',
  icon: '💧',
  title: '水分チャージ',
  text: '水をコップ1杯飲む',
  points: 5,
  cat: 'health',
  title_en: "Water break",
  text_en: "A glass of water, whenever"
}, {
  id: 'ym304',
  icon: '🌿',
  title: '深呼吸',
  text: 'ゆっくり深呼吸を3回する',
  points: 5,
  cat: 'mental',
  title_en: "Three breaths",
  text_en: "Three slow breaths, that's it"
}, {
  id: 'ym305',
  icon: '🍜',
  title: '食後リセット',
  text: '食後に1分だけ立つ',
  points: 5,
  cat: 'food',
  title_en: "After eating",
  text_en: "Stand up for a minute after your meal"
}, {
  id: 'ym306',
  icon: '🪜',
  title: '階段チャレンジ',
  text: '1回だけ階段を使う',
  points: 5,
  cat: 'walk',
  title_en: "Stairs, once",
  text_en: "Maybe take the stairs once today?"
}, {
  id: 'ym307',
  icon: '😴',
  title: '冷え対策ほぐし',
  text: '寝る前にスマホを1分置く',
  points: 5,
  cat: 'rest',
  title_en: "Staying warm",
  text_en: "Phone down for a minute before bed"
}, {
  id: 'ym308',
  icon: '🐼',
  title: '自分ほめ',
  text: '今日の自分を1つ褒める',
  points: 5,
  cat: 'mental',
  title_en: "One kind thought",
  text_en: "Say one nice thing about yourself today"
}, {
  id: 'ym309',
  icon: '🦶',
  title: '足首ぐるぐる＋',
  text: '足首を左右10回ずつ回す',
  points: 5,
  cat: 'stretch',
  title_en: "Ankles again",
  text_en: "10 circles each ankle"
}, {
  id: 'ym310',
  icon: '🚪',
  title: '玄関ミッション',
  text: '玄関の外に一歩だけ出る',
  points: 5,
  cat: 'walk',
  title_en: "One step out",
  text_en: "Step outside your door, just one step"
}, {
  id: 'ym311',
  icon: '🍵',
  title: '一息タイム',
  text: '温かい飲み物で一息つく',
  points: 5,
  cat: 'rest',
  title_en: "Warm drink",
  text_en: "Take a breather with something warm"
}, {
  id: 'ym312',
  icon: '📸',
  title: '思い出メモ',
  text: '今日の気分を一言メモする',
  points: 5,
  cat: 'memory',
  title_en: "Mood note",
  text_en: "One line about today"
}, {
  id: 'ym313',
  icon: '🧍',
  title: '姿勢リセット',
  text: '背筋を伸ばして10秒キープ',
  points: 5,
  cat: 'health',
  title_en: "Posture reset",
  text_en: "Sit tall and hold it for 10 seconds"
}, {
  id: 'ym314',
  icon: '🍚',
  title: 'よく噛む',
  text: '最初の一口だけゆっくり味わう',
  points: 5,
  cat: 'food',
  title_en: "First bite",
  text_en: "Take the first bite slowly"
}, {
  id: 'ym315',
  icon: '🌙',
  title: '夜のゆる伸び',
  text: '寝る前に首を左右に倒す',
  points: 5,
  cat: 'stretch',
  title_en: "Bedtime stretch",
  text_en: "Tip your head side to side before bed"
}, {
  id: 'ym316',
  icon: '👏',
  title: '誰か応援',
  text: '心の中で誰かにおつかれと言う',
  points: 5,
  cat: 'social',
  title_en: "Quiet cheer",
  text_en: "Wish someone well, quietly"
}, {
  id: 'ym317',
  icon: '🧦',
  title: 'つま先上げ',
  text: 'つま先を10回上げ下げする',
  points: 5,
  cat: 'health',
  title_en: "Toe lifts",
  text_en: "Lift your toes 10 times"
}, {
  id: 'ym318',
  icon: '🛌',
  title: '回復宣言',
  text: '今日は無理しないと決める',
  points: 5,
  cat: 'rest',
  title_en: "Recovery day",
  text_en: "Officially a no-pushing day"
}, {
  id: 'ym319',
  icon: '🏠',
  title: '部屋ちょい歩き',
  text: '部屋の中を30秒だけ歩く',
  points: 5,
  cat: 'walk',
  title_en: "Indoor wander",
  text_en: "Walk around the room for 30 seconds"
}, {
  id: 'ym320',
  icon: '✨',
  title: '記録だけ＋',
  text: '運動ゼロでも気分だけ残す',
  points: 5,
  cat: 'memory',
  title_en: "Log only",
  text_en: "No movement needed. Just the mood"
}, {
  id: 'ym321',
  icon: '🚶',
  title: '3分さんぽ',
  text: '外の空気を吸いながら3分だけ歩く',
  points: 5,
  cat: 'walk',
  title_en: "3-minute walk",
  text_en: "How about a 3-minute walk?"
}, {
  id: 'ym322',
  icon: '🧘',
  title: '肩まわし',
  text: '肩を前後に10回ずつ回す',
  points: 5,
  cat: 'stretch',
  title_en: "Shoulder rolls",
  text_en: "Roll your shoulders 10 times each way"
}, {
  id: 'ym323',
  icon: '💧',
  title: '水分チャージ',
  text: '水をコップ1杯飲む',
  points: 5,
  cat: 'health',
  title_en: "Water break",
  text_en: "A glass of water, whenever"
}, {
  id: 'ym324',
  icon: '🌿',
  title: '年末前のゆる準備',
  text: 'ゆっくり深呼吸を3回する',
  points: 5,
  cat: 'mental',
  title_en: "Before year-end",
  text_en: "Three slow breaths"
}, {
  id: 'ym325',
  icon: '🍜',
  title: '食後リセット',
  text: '食後に1分だけ立つ',
  points: 5,
  cat: 'food',
  title_en: "After eating",
  text_en: "Stand up for a minute after your meal"
}, {
  id: 'ym326',
  icon: '🪜',
  title: '階段チャレンジ',
  text: '1回だけ階段を使う',
  points: 5,
  cat: 'walk',
  title_en: "Stairs, once",
  text_en: "Maybe take the stairs once today?"
}, {
  id: 'ym327',
  icon: '😴',
  title: '早寝準備',
  text: '寝る前にスマホを1分置く',
  points: 5,
  cat: 'rest',
  title_en: "Winding down",
  text_en: "Put the phone down for one minute before bed"
}, {
  id: 'ym328',
  icon: '🐼',
  title: '自分ほめ',
  text: '今日の自分を1つ褒める',
  points: 5,
  cat: 'mental',
  title_en: "One kind thought",
  text_en: "Say one nice thing about yourself today"
}, {
  id: 'ym329',
  icon: '🦶',
  title: '足首ぐるぐる',
  text: '足首を左右10回ずつ回す',
  points: 5,
  cat: 'stretch',
  title_en: "Ankle circles",
  text_en: "Circle each ankle 10 times"
}, {
  id: 'ym330',
  icon: '🚪',
  title: '玄関ミッション',
  text: '玄関の外に一歩だけ出る',
  points: 5,
  cat: 'walk',
  title_en: "One step out",
  text_en: "Step outside your door, just one step"
}, {
  id: 'ym331',
  icon: '🍵',
  title: '一息タイム＋',
  text: '温かい飲み物で一息つく',
  points: 5,
  cat: 'rest',
  title_en: "Tea break",
  text_en: "Something warm, and a pause"
}, {
  id: 'ym332',
  icon: '📸',
  title: '思い出メモ',
  text: '今日の気分を一言メモする',
  points: 5,
  cat: 'memory',
  title_en: "Mood note",
  text_en: "One line about today"
}, {
  id: 'ym333',
  icon: '🧍',
  title: '姿勢リセット',
  text: '背筋を伸ばして10秒キープ',
  points: 5,
  cat: 'health',
  title_en: "Posture reset",
  text_en: "Sit tall and hold it for 10 seconds"
}, {
  id: 'ym334',
  icon: '🍚',
  title: 'よく噛む',
  text: '最初の一口だけゆっくり味わう',
  points: 5,
  cat: 'food',
  title_en: "First bite",
  text_en: "Take the first bite slowly"
}, {
  id: 'ym335',
  icon: '🌙',
  title: '夜のゆる伸び',
  text: '寝る前に首を左右に倒す',
  points: 5,
  cat: 'stretch',
  title_en: "Bedtime stretch",
  text_en: "Tip your head side to side before bed"
}, {
  id: 'ym336',
  icon: '👏',
  title: '誰か応援',
  text: '心の中で誰かにおつかれと言う',
  points: 5,
  cat: 'social',
  title_en: "Quiet cheer",
  text_en: "Wish someone well, quietly"
}, {
  id: 'ym337',
  icon: '🧦',
  title: 'つま先上げ',
  text: 'つま先を10回上げ下げする',
  points: 5,
  cat: 'health',
  title_en: "Toe lifts",
  text_en: "Lift your toes 10 times"
}, {
  id: 'ym338',
  icon: '🛌',
  title: '回復宣言',
  text: '今日は無理しないと決める',
  points: 5,
  cat: 'rest',
  title_en: "Recovery day",
  text_en: "Officially a no-pushing day"
}, {
  id: 'ym339',
  icon: '🏠',
  title: '部屋ちょい歩き',
  text: '部屋の中を30秒だけ歩く',
  points: 5,
  cat: 'walk',
  title_en: "Indoor wander",
  text_en: "Walk around the room for 30 seconds"
}, {
  id: 'ym340',
  icon: '✨',
  title: '記録だけ',
  text: '運動ゼロでも気分だけ残す',
  points: 5,
  cat: 'memory',
  title_en: "Just log it",
  text_en: "Zero movement is fine. Log the mood"
}, {
  id: 'ym341',
  icon: '🚶',
  title: '今年の自分に拍手',
  text: '外の空気を吸いながら3分だけ歩く',
  points: 5,
  cat: 'walk',
  title_en: "Applause for you",
  text_en: "A 3-minute walk, if you fancy"
}, {
  id: 'ym342',
  icon: '🧘',
  title: '肩まわし＋',
  text: '肩を前後に10回ずつ回す',
  points: 5,
  cat: 'stretch',
  title_en: "Shoulders again",
  text_en: "10 rolls each way"
}, {
  id: 'ym343',
  icon: '💧',
  title: '水分チャージ',
  text: '水をコップ1杯飲む',
  points: 5,
  cat: 'health',
  title_en: "Water break",
  text_en: "A glass of water, whenever"
}, {
  id: 'ym344',
  icon: '🌿',
  title: '深呼吸',
  text: 'ゆっくり深呼吸を3回する',
  points: 5,
  cat: 'mental',
  title_en: "Three breaths",
  text_en: "Three slow breaths, that's it"
}, {
  id: 'ym345',
  icon: '🍜',
  title: '食後リセット',
  text: '食後に1分だけ立つ',
  points: 5,
  cat: 'food',
  title_en: "After eating",
  text_en: "Stand up for a minute after your meal"
}, {
  id: 'ym346',
  icon: '🪜',
  title: '階段チャレンジ',
  text: '1回だけ階段を使う',
  points: 5,
  cat: 'walk',
  title_en: "Stairs, once",
  text_en: "Maybe take the stairs once today?"
}, {
  id: 'ym347',
  icon: '😴',
  title: '早寝準備',
  text: '寝る前にスマホを1分置く',
  points: 5,
  cat: 'rest',
  title_en: "Winding down",
  text_en: "Put the phone down for one minute before bed"
}, {
  id: 'ym348',
  icon: '🐼',
  title: '自分ほめ',
  text: '今日の自分を1つ褒める',
  points: 5,
  cat: 'mental',
  title_en: "One kind thought",
  text_en: "Say one nice thing about yourself today"
}, {
  id: 'ym349',
  icon: '🦶',
  title: '足首ぐるぐる',
  text: '足首を左右10回ずつ回す',
  points: 5,
  cat: 'stretch',
  title_en: "Ankle circles",
  text_en: "Circle each ankle 10 times"
}, {
  id: 'ym350',
  icon: '🚪',
  title: '玄関ミッション',
  text: '玄関の外に一歩だけ出る',
  points: 5,
  cat: 'walk',
  title_en: "One step out",
  text_en: "Step outside your door, just one step"
}, {
  id: 'ym351',
  icon: '🍵',
  title: '一息タイム',
  text: '温かい飲み物で一息つく',
  points: 5,
  cat: 'rest',
  title_en: "Warm drink",
  text_en: "Take a breather with something warm"
}, {
  id: 'ym352',
  icon: '📸',
  title: '思い出メモ',
  text: '今日の気分を一言メモする',
  points: 5,
  cat: 'memory',
  title_en: "Mood note",
  text_en: "One line about today"
}, {
  id: 'ym353',
  icon: '🧍',
  title: '姿勢リセット＋',
  text: '背筋を伸ばして10秒キープ',
  points: 5,
  cat: 'health',
  title_en: "Sit tall",
  text_en: "Straighten up and hold 10 seconds"
}, {
  id: 'ym354',
  icon: '🍚',
  title: 'よく噛む',
  text: '最初の一口だけゆっくり味わう',
  points: 5,
  cat: 'food',
  title_en: "First bite",
  text_en: "Take the first bite slowly"
}, {
  id: 'ym355',
  icon: '🌙',
  title: '夜のゆる伸び',
  text: '寝る前に首を左右に倒す',
  points: 5,
  cat: 'stretch',
  title_en: "Bedtime stretch",
  text_en: "Tip your head side to side before bed"
}, {
  id: 'ym356',
  icon: '👏',
  title: '誰か応援',
  text: '心の中で誰かにおつかれと言う',
  points: 5,
  cat: 'social',
  title_en: "Quiet cheer",
  text_en: "Wish someone well, quietly"
}, {
  id: 'ym357',
  icon: '🧦',
  title: 'つま先上げ',
  text: 'つま先を10回上げ下げする',
  points: 5,
  cat: 'health',
  title_en: "Toe lifts",
  text_en: "Lift your toes 10 times"
}, {
  id: 'ym358',
  icon: '🛌',
  title: '忙しい日は30秒で合格',
  text: '今日は無理しないと決める',
  points: 5,
  cat: 'rest',
  title_en: "Busy day pass",
  text_en: "30 seconds is a pass today"
}, {
  id: 'ym359',
  icon: '🏠',
  title: '部屋ちょい歩き',
  text: '部屋の中を30秒だけ歩く',
  points: 5,
  cat: 'walk',
  title_en: "Indoor wander",
  text_en: "Walk around the room for 30 seconds"
}, {
  id: 'ym360',
  icon: '✨',
  title: '記録だけ',
  text: '運動ゼロでも気分だけ残す',
  points: 5,
  cat: 'memory',
  title_en: "Just log it",
  text_en: "Zero movement is fine. Log the mood"
}, {
  id: 'ym361',
  icon: '🚶',
  title: '3分さんぽ',
  text: '外の空気を吸いながら3分だけ歩く',
  points: 5,
  cat: 'walk',
  title_en: "3-minute walk",
  text_en: "How about a 3-minute walk?"
}, {
  id: 'ym362',
  icon: '🧘',
  title: '肩まわし',
  text: '肩を前後に10回ずつ回す',
  points: 5,
  cat: 'stretch',
  title_en: "Shoulder rolls",
  text_en: "Roll your shoulders 10 times each way"
}, {
  id: 'ym363',
  icon: '💧',
  title: '水分チャージ',
  text: '水をコップ1杯飲む',
  points: 5,
  cat: 'health',
  title_en: "Water break",
  text_en: "A glass of water, whenever"
}, {
  id: 'ym364',
  icon: '🌿',
  title: '深呼吸＋',
  text: 'ゆっくり深呼吸を3回する',
  points: 5,
  cat: 'mental',
  title_en: "Breathe",
  text_en: "Three slow breaths"
}, {
  id: 'ym365',
  icon: '🍜',
  title: '食後リセット',
  text: '食後に1分だけ立つ',
  points: 5,
  cat: 'food',
  title_en: "After eating",
  text_en: "Stand up for a minute after your meal"
}];
function daily365Mission(date = new Date()) {
  const idx = (getDayOfYear(date) - 1) % DAILY_365_MISSIONS.length;
  const m = DAILY_365_MISSIONS[idx];
  return {
    ...m,
    day: idx + 1,
    total: DAILY_365_MISSIONS.length
  };
}
function missionDayKey(date = new Date()) {
  return dk(date);
}
function missionDoneToday(state, date = new Date()) {
  const key = missionDayKey(date);
  return !!(state.completedMissions || {})[key];
}
function missionCount(state) {
  return Object.keys(state.completedMissions || {}).length;
}
function pandaPointCount(state) {
  return state.pandaPoints || 0;
}
const PRAISE_MESSAGES = {
  walk: ['今日も歩けたのえらい！足も心もちゃんと前に進んでるよ🐼', 'その一歩、未来の自分がめっちゃ感謝してる！', 'ゆっくりでもOK！続けてるのが本当にすごい✨', '外に出ただけでも今日は大優勝☀️', '歩いた分だけ、ちゃんとリフレッシュできてるよ！', 'ナイスおさんぽ！パンダも後ろでついて行ってた🐼', '今日も“0じゃない”のが本当に偉い！', '景色見ながら歩くの、最高のゆるいっぽだね🌿', '疲れる前に終われたのもセンスある！', '今日の君、ちゃんと健康ポイント積んでる✨'],
  run: ['走った自分、かなりすごい！🏃‍♂️', '速さより“やった”が大優勝✨', '今日もちゃんと前に進めてるよ🐼', 'その汗、未来の自分への投資だ！', 'ナイスラン！パンダは途中でバテてた🐼💦', '短くても走れた時点で強い！', '呼吸を整えながら走れたの最高👏', '今日は気持ちよく走れた？それが一番大事！', 'ちゃんと継続してるの、本当にかっこいい✨', '無理しすぎないランニング、かなり理想的！'],
  gym: ['ジム行けた時点で今日は勝ち💪', 'マシン1個でも十分えらい！', 'その継続力、かなり強い🐼', '今日も未来の自分を育成中だね✨', 'ちゃんと体動かしてるの最高！', 'ナイス筋トレ！パンダは休憩多めだった🐼', '少しでもやれたなら100点！', '続けてる人が最後に勝つんだよね🏋️', '今日も“やる気待ち”に勝利👏', '追い込みすぎないのも大事な才能✨'],
  home: ['家で動けたの天才すぎる🐼', '誘惑だらけの中でよくやった！', '5分でもやれたら今日は成功✨', '自宅トレ継続勢、かなり強い💪', 'ベッドの誘惑に勝ったね👏', 'ちゃんと体動かしててえらい！', '動画再生した時点で優勝🏆', 'ゆるく続けるのが一番すごい！', '今日もコツコツ積み上げてるね🐼', '“少しだけやる”って実は最強✨'],
  stretch: ['今日も体を大事にできてえらい🌿', 'ほぐせたの最高！体が喜んでる✨', '深呼吸できただけでもナイス🐼', '回復するのも立派なトレーニング！', 'ストレッチ勢、未来で差が出る👏', '無理しない運動、かなり理想的！', '今日の体、少し軽くなったかも✨', 'ちゃんと自分をいたわれてるね🐼', 'コリを倒した！経験値アップ⬆️', 'ゆっくり整える日も大切🌿'],
  other: ['今日は自由枠！ピザでもOK🍕', 'ラーメン全マシマシ、おつかれさま🍜🐼', '海外旅行中かな？移動だけで運動説✈️', '今日は“好き勝手DAY”ってことで✨', 'ファミチキ食べた？タンパク質だからOK🐼', 'ゲームしながらでもアプリ開いたの偉い🎮', 'Netflix止まらない日、あるよね📺', '今日は布団が離してくれなかったか〜🐼', 'アイス食べながら見るゆるいっぽ、最高🍨', '戻ってきてくれただけでパンダ大歓喜🐼🎉']
};
const PRAISE_MESSAGES_EN = {
  walk: ['You went for a walk. That already counts 🐼', 'Every step is a step. Nice one.', 'Slow is fine. Showing up is the hard part.', 'Getting outside was the whole win today.', 'A little fresh air does a lot. Well done.'],
  run: ['You ran. That is plenty for today.', 'Speed does not matter. You did it.', 'Legs moved, day made 🐼', 'That was more than zero. A lot more.', 'Nice pace. Now rest properly.'],
  gym: ['You made it to the gym. Respect.', 'Dear muscles: thank you for today.', 'Even a short session counts.', 'Going at all is the tricky bit. You did it.', 'Good job. Now maybe ramen? 🍜'],
  home: ['Working out at home is the hardest one. Nicely done.', 'No gym, no excuses needed. You just did it.', 'Small space, real movement. That counts.', 'Home workouts are quietly impressive.', 'You moved in your own room. Lovely 🐼'],
  stretch: ['Stretching counts too. Properly.', 'Loosening up is real self-care.', 'Your body says thank you.', 'A gentle one today. Perfect.', 'Easy does it 🐼'],
  other: ['Whatever it was, you moved. I am counting it.', 'That totally counts 🐼', 'A little movement is still movement.', 'You showed up. That is enough for today.', 'No need to overdo it. This was plenty.']
};
function pickPraiseMessage(aid) {
  const src = ytGetLang() !== 'ja' ? PRAISE_MESSAGES_EN : PRAISE_MESSAGES;
  const list = src[aid] || src.other || PRAISE_MESSAGES.other;
  return list[Math.floor(Math.random() * list.length)];
}
const PJ_NORMAL = [{
  id: 'jump',
  anim: 'jump',
  pose: 'happy',
  tag: 'ジャンプ',
  lines: ['やったーーー！！🐼'],
  lines_en: ['Yayyy! 🐼']
}, {
  id: 'clap',
  anim: 'clap',
  pose: 'happy',
  tag: '拍手',
  lines: ['えらい！えらすぎる！'],
  lines_en: ['Nice. Really nice.'],
  props: {
    l: '👏',
    r: '👏'
  }
}, {
  id: 'dash',
  anim: 'dash',
  pose: 'happy',
  tag: 'ダッシュ',
  lines: ['運動したって聞いて', '飛んできた！！'],
  lines_en: ['Heard you moved,', 'came running!'],
  props: {
    l: '💨'
  }
}, {
  id: 'zoom',
  anim: 'zoom',
  pose: 'happy',
  tag: 'ドアップ',
  lines: ['ちょっと待って……', 'えらくない？'],
  lines_en: ['Hold on…', 'that was pretty great, right?'],
  big: true
}, {
  id: 'roll',
  anim: 'roll',
  pose: 'happy',
  tag: 'ゴロゴロ',
  lines: ['嬉しくて転がっちゃう'],
  lines_en: ['So happy I rolled over']
}, {
  id: 'guts',
  anim: 'guts',
  pose: 'normal',
  tag: 'ガッツポーズ',
  lines: ['今日も一歩進んだね！'],
  lines_en: ['One little step today. Counts.'],
  props: {
    r: '✊'
  }
}, {
  id: 'banzai',
  anim: 'banzai',
  pose: 'happy',
  tag: '万歳',
  lines: ['今日の自分、優勝〜！'],
  lines_en: ['Today you win 🐼'],
  props: {
    l: '🙌',
    r: '🙌'
  }
}];
const PJ_BY_ACT = {
  walk: {
    id: 'act_walk',
    anim: 'walk',
    pose: 'normal',
    tag: 'おさんぽ',
    props: {
      r: '🚶'
    },
    lines: ['歩いたの！？', 'それだけでも十分えらい！'],
    lines_en: ['You went for a walk?', 'That totally counts 🐼'],
    alt: [['今日は何歩分の', '冒険したの〜？']],
    alt_en: [['How many steps of', 'adventure today?']]
  },
  run: {
    id: 'act_run',
    anim: 'pant',
    pose: 'happy',
    tag: 'ラン',
    props: {
      l: '💨',
      r: '🏃'
    },
    lines: ['待って……速い……！'],
    lines_en: ['Wait… so fast…!'],
    alt: [['走ったの！？', '今日はもう優勝！']],
    alt_en: [['You ran?', 'That is plenty for today.']]
  },
  stretch: {
    id: 'act_stretch',
    anim: 'stretch',
    pose: 'normal',
    tag: 'ストレッチ',
    props: {
      top: '🧘'
    },
    lines: ['のび〜〜〜🐼'],
    lines_en: ['Streeeetch 🐼'],
    alt: [['体ほぐしただけでも', '大成功！']],
    alt_en: [['Stretching counts too.', 'Nicely done.']]
  },
  gym: {
    id: 'act_gym',
    anim: 'lift',
    pose: 'normal',
    tag: 'ジム',
    props: {
      l: '🏋️',
      r: '💪'
    },
    lines: ['筋肉さん、', 'おつかれさまです！'],
    lines_en: ['Dear muscles,', 'thank you for today.'],
    alt: [['ガチ勢……じゃなくて、', 'ゆる勢発見！']],
    alt_en: [['Not a hardcore type…', 'an easygoing one. Perfect.']]
  },
  home: {
    id: 'act_home',
    anim: 'tiny',
    pose: 'normal',
    tag: '自宅トレ',
    props: {
      r: '🏠'
    },
    lines: ['家でやったの！？', 'それ一番えらいやつ！'],
    lines_en: ['At home?', 'That one is the hardest.'],
    alt: [['おうちでこっそり、', '一番むずかしいのに！']],
    alt_en: [['Quietly, at home.', 'Seriously impressive.']]
  },
  other: {
    id: 'act_other',
    anim: 'guts',
    pose: 'happy',
    tag: 'ゆるいっぽ',
    props: {
      top: '✨'
    },
    lines: ['何したかより、', '動いたことが大事！'],
    lines_en: ['What you did matters less', 'than that you moved.'],
    alt: [['それも立派な', 'ゆるいっぽだよ〜']],
    alt_en: [['That is proper', 'YuruIppo too 🐼']]
  }
};
const PJ_BY_TIME = {
  morning: {
    id: 't_morning',
    anim: 'banzai',
    pose: 'happy',
    tag: '朝',
    props: {
      top: '☀️'
    },
    lines: ['朝から動いたの！？', '今日はいい日になるぞ〜'],
    lines_en: ['Moving in the morning?', 'Today looks good already.']
  },
  noon: {
    id: 't_noon',
    anim: 'walk',
    pose: 'happy',
    tag: '昼',
    props: {
      top: '🌤'
    },
    lines: ['昼に運動！', 'いい流れだね〜'],
    lines_en: ['A midday move.', 'Nice rhythm 🐼']
  },
  night: {
    id: 't_night',
    anim: 'sway',
    pose: 'sleepy',
    tag: '夜',
    props: {
      top: '🌙'
    },
    lines: ['こんな時間に動いたの！？', 'えらい！もう寝よ〜'],
    lines_en: ['You moved at this hour?', 'Lovely. Now go rest.']
  },
  deep: {
    id: 't_deep',
    anim: 'sway',
    pose: 'sleepy',
    tag: '深夜',
    props: {
      top: '😴'
    },
    lines: ['まさか今運動したの！？', 'すごいけど無理はしないでね🐼'],
    lines_en: ['Wait, just now?', 'Amazing. No need to overdo it 🐼']
  }
};
const PJ_COMEBACK = [{
  id: 'cb_dash',
  anim: 'dash',
  pose: 'happy',
  tag: 'おかえり',
  props: {
    l: '💨'
  },
  lines: ['おかえりーーー！！🐼'],
  lines_en: ['You came back! 🐼']
}, {
  id: 'cb_tears',
  anim: 'guts',
  pose: 'happy',
  tag: 'おかえり',
  props: {
    r: '🥹'
  },
  lines: ['待ってたよ！', 'でも休んでたのも全然OK！'],
  lines_en: ['I was waiting!', 'Rest days count too.']
}, {
  id: 'cb_hug',
  anim: 'jump',
  pose: 'happy',
  tag: 'おかえり',
  props: {
    top: '💗'
  },
  lines: ['久しぶりでも、今日動いた。', 'それが最高！'],
  lines_en: ['It has been a while,', 'and you still showed up. Best.']
}];
const PJ_RARE = [{
  id: 'r_passby',
  anim: 'passby',
  pose: 'happy',
  tag: 'レア',
  props: {
    l: '💨'
  },
  lines: ['ごめん！', '嬉しすぎて通り過ぎた！'],
  lines_en: ['Sorry!', 'Got too excited and ran past.']
}, {
  id: 'r_news',
  anim: 'zoom',
  pose: 'normal',
  tag: 'レア',
  big: true,
  lines: ['速報です。', '今日、運動した人がいます。', 'あなたです。'],
  lines_en: ['Breaking news.', 'Someone moved today.', 'It was you.']
}, {
  id: 'r_extra',
  anim: 'jump',
  pose: 'happy',
  tag: 'レア',
  props: {
    l: '🎉',
    r: '🎉'
  },
  lines: ['パンジロー臨時ニュース！', '本日も運動が確認されました！'],
  lines_en: ['Panjiro news flash!', 'Movement confirmed today!']
}, {
  id: 'r_wake',
  anim: 'wake',
  pose: 'sleepy',
  tag: 'レア',
  props: {
    top: '💤'
  },
  lines: ['えっ！？', '運動した！？'],
  lines_en: ['Huh!?', 'You moved!?']
}, {
  id: 'r_ramen',
  anim: 'tiny',
  pose: 'happy',
  tag: 'レア',
  lines: ['動いたあとのごはんは', '世界一おいしいよね🍜'],
  lines_en: ['Food after moving', 'really is the best 🍜']
}];
const PJ_ULTRA = [{
  id: 'u_crown',
  anim: 'crown',
  pose: 'happy',
  tag: '激レア',
  confetti: true,
  props: {
    top: '👑'
  },
  lines: ['本日のMVP、', '決まりました。', 'あなたです🐼'],
  lines_en: ["Today's MVP", "has been decided.", 'It is you 🐼']
}, {
  id: 'u_parade',
  anim: 'jump',
  pose: 'happy',
  tag: '激レア',
  confetti: true,
  props: {
    l: '🎊',
    r: '🎊'
  },
  lines: ['わーーーっ！！', '今日はお祭りだ〜！'],
  lines_en: ['Woooo!', 'Party in the Panda Room!']
}, {
  id: 'u_speechless',
  anim: 'sway',
  pose: 'happy',
  tag: '激レア',
  confetti: true,
  props: {
    top: '✨'
  },
  lines: ['パンジロー、感動のあまり', '言葉が出ない……'],
  lines_en: ['Panjiro is so moved', 'he has no words…']
}];
const PJ_MILESTONES = {
  3: {
    id: 'm3',
    anim: 'guts',
    pose: 'happy',
    tag: '3日',
    props: {
      top: '🌱'
    },
    lines: ['3日そろったよ！', 'いい感じのゆるさ〜'],
    lines_en: ['Three days now.', 'Nicely easygoing 🐼']
  },
  7: {
    id: 'm7',
    anim: 'banzai',
    pose: 'happy',
    tag: '7日',
    props: {
      l: '🎉',
      r: '🎉'
    },
    lines: ['7回も積み重なったよ！', '頑張りすぎてないのに続いてる。', 'これ理想！'],
    lines_en: ['Seven times already.', 'No pushing, and still going.', 'That is the dream.']
  },
  10: {
    id: 'm10',
    anim: 'jump',
    pose: 'happy',
    tag: '10日',
    props: {
      top: '🌟'
    },
    lines: ['10回だって！', '数えてたのパンジローです'],
    lines_en: ['Ten times!', 'Yes, I was counting.']
  },
  30: {
    id: 'm30',
    anim: 'crown',
    pose: 'happy',
    tag: '30日',
    confetti: true,
    props: {
      top: '🧣'
    },
    lines: ['30回……', 'しれっとすごいことしてるよ'],
    lines_en: ['Thirty…', 'You are quietly doing something great.']
  },
  50: {
    id: 'm50',
    anim: 'crown',
    pose: 'happy',
    tag: '50日',
    confetti: true,
    props: {
      top: '🏅'
    },
    lines: ['50回！', 'もう生活の一部だね〜'],
    lines_en: ['Fifty!', 'This is just part of your life now.']
  },
  100: {
    id: 'm100',
    anim: 'crown',
    pose: 'happy',
    tag: '100日',
    confetti: true,
    props: {
      top: '👑'
    },
    lines: ['100回。', '言葉にならないよ🐼'],
    lines_en: ['One hundred.', 'I have no words 🐼']
  }
};
const PJ38_DIR = 'assets/panda-room/v38/';
const PJ38 = {
  normal: 'pj38_normal.webp',
  happy: 'pj38_happy.webp',
  sleepy: 'pj38_sleepy.webp',
  ramen: 'pj38_ramen.webp'
};
const PJ51_DIR = 'assets/panda-room/v51/';
const PJ51 = {
  normal: 'pj51_normal.svg',
  happy: 'pj51_happy.svg',
  guts: 'pj51_guts.svg',
  stretch: 'pj51_stretch.svg',
  sleepy: 'pj51_sleepy.svg',
  ramen: 'pj51_ramen.svg'
};
const PJ51_BY_ID = {
  jump: 'happy',
  clap: 'guts',
  dash: 'happy',
  zoom: 'normal',
  roll: 'sleepy',
  guts: 'guts',
  banzai: 'happy',
  act_walk: 'normal',
  act_run: 'happy',
  act_stretch: 'stretch',
  act_gym: 'guts',
  act_home: 'normal',
  act_other: 'guts',
  t_morning: 'happy',
  t_noon: 'normal',
  t_night: 'sleepy',
  t_deep: 'sleepy',
  cb_dash: 'happy',
  cb_tears: 'guts',
  cb_hug: 'happy',
  r_passby: 'happy',
  r_news: 'normal',
  r_extra: 'happy',
  r_wake: 'sleepy',
  r_ramen: 'ramen',
  u_crown: 'happy',
  u_parade: 'happy',
  u_speechless: 'normal',
  m3: 'guts',
  m7: 'happy',
  m10: 'happy',
  m30: 'happy',
  m50: 'happy',
  m100: 'happy'
};
const PJ51_BY_ANIM = {
  stretch: 'stretch',
  sway: 'sleepy',
  wake: 'sleepy',
  guts: 'guts',
  lift: 'guts',
  clap: 'guts',
  jump: 'happy',
  banzai: 'happy',
  dash: 'happy',
  crown: 'happy',
  passby: 'happy',
  pant: 'happy'
};
function pj51Pose(rx) {
  if (!rx) return 'normal';
  return PJ51_BY_ID[rx.id] || PJ51_BY_ANIM[rx.anim] || (rx.pose === 'sleepy' ? 'sleepy' : rx.pose === 'happy' ? 'happy' : 'normal');
}
const pjRand = arr => arr[Math.floor(Math.random() * arr.length)];
function pjTimeBand(h) {
  if (h >= 5 && h < 11) return 'morning';
  if (h >= 11 && h < 17) return 'noon';
  if (h >= 17 && h < 23) return 'night';
  return 'deep';
}
function pjWithAltLines(base) {
  if (!base) return base;
  const pool = [base.lines].concat(base.alt || []);
  const poolEn = [base.lines_en].concat(base.alt_en || []);
  const i = Math.floor(Math.random() * pool.length);
  return {
    ...base,
    lines: pool[i],
    lines_en: poolEn[i] || base.lines_en
  };
}
function pjLines(rx) {
  if (!rx) return [];
  if (ytGetLang() !== 'ja' && rx.lines_en && rx.lines_en.length) return rx.lines_en;
  return rx.lines || [];
}
function pickPanjiroReaction({
  aid,
  streak,
  ds,
  isComeback,
  hour
}) {
  const h = hour === undefined ? new Date().getHours() : hour;
  if (streak && PJ_MILESTONES[streak]) return {
    ...PJ_MILESTONES[streak],
    kind: 'milestone'
  };
  if (isComeback) return {
    ...pjRand(PJ_COMEBACK),
    kind: 'comeback'
  };
  const r = Math.random();
  if (r < 0.05) return {
    ...pjRand(PJ_ULTRA),
    kind: 'ultra'
  };
  if (r < 0.30) return {
    ...pjRand(PJ_RARE),
    kind: 'rare'
  };
  const band = pjTimeBand(h);
  const timeWeight = band === 'deep' ? 0.55 : band === 'night' ? 0.35 : 0.2;
  const r2 = Math.random();
  if (r2 < timeWeight) return {
    ...PJ_BY_TIME[band],
    kind: 'time'
  };
  if (r2 < timeWeight + 0.45) {
    const act = PJ_BY_ACT[aid] || PJ_BY_ACT.other;
    return {
      ...pjWithAltLines(act),
      kind: 'act'
    };
  }
  return {
    ...pjRand(PJ_NORMAL),
    kind: 'normal'
  };
}
function pjMemoryLine({
  prevReports,
  aid,
  ds
}) {
  const rs = prevReports || [];
  const act = ACTS.find(a => a.id === aid);
  const en = ytGetLang() !== 'ja';
  const label = en ? act && act.label_en || 'movement' : act && act.label || '運動';
  const cands = [];
  const prev = rs.length ? rs[rs.length - 1] : null;
  if (prev && prev.aid === aid) cands.push(en ? `${label} again. Nice rhythm.` : `この前も${label}だったね！`);
  const now = new Date();
  const monthN = rs.filter(r => {
    const d = new Date(r.ts);
    return d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth();
  }).length + 1;
  if (monthN >= 3) cands.push(en ? `That is ${monthN} times this month. Quietly impressive.` : `今月もう${monthN}回目だよ。地味にすごい！`);
  const recent = rs.slice(-5);
  if (recent.length >= 3 && recent.filter(r => r.aid === aid).length >= 3) cands.push(en ? `Lots of ${label} lately 🐼` : `最近${label}多いね〜！`);
  if (ds >= 2 && ds < 4) cands.push(en ? 'Good to see you again!' : 'また会えてうれしい！');
  if (rs.length === 0) cands.push(en ? 'Your very first log. I was watching 🐼' : 'はじめての記録、ちゃんと見てたよ🐼');
  if (!cands.length) return null;
  return Math.random() < 0.7 ? pjRand(cands) : null;
}
const YURU_REACTIONS = [{
  key: 'panda',
  emoji: '🐼',
  label: 'えらすぎ！',
  line: 'えらすぎる〜！その一歩、パンダが見てたよ🐼',
  label_en: 'So proud!',
  line_en: 'So proud of you! Panda saw that little step 🐼'
}, {
  key: 'ramen',
  emoji: '🍜',
  label: '飯テロ',
  line: 'これは飯テロ認定！おいしく食べたら明日ちょい活で優勝🍜',
  label_en: 'Food flex',
  line_en: 'Official food flex! Enjoy it, then a little move tomorrow = a win 🍜'
}, {
  key: 'zero',
  emoji: '🔥',
  label: '実質ゼロ',
  line: '動いたから実質ゼロ！ゆるいっぽ的には完全勝利🔥',
  label_en: 'Basically zero',
  line_en: "You moved, so it basically cancels out! That's a YuruIppo win 🔥"
}, {
  key: 'night',
  emoji: '🌙',
  label: '深夜部',
  line: '深夜部、入部確認！無理せずゆるくいこ〜🌙',
  label_en: 'Night crew',
  line_en: "Welcome to the Night Crew! Keep it easy and don't overdo it 🌙"
}, {
  key: 'yuru',
  emoji: '😴',
  label: 'ゆるくいこ〜',
  line: '今日はゆるくて大正解。休む勇気もトレーニング😴',
  label_en: 'Take it easy~',
  line_en: 'Taking it easy today was the right call. Rest counts too 😴'
}];
const getReaction = key => YURU_REACTIONS.find(r => r.key === key) || YURU_REACTIONS[0];
const suggestReactions = (post, act) => {
  const text = ((post.note || '') + ' ' + (act?.label || '')).toLowerCase();
  const list = [];
  const add = k => {
    if (!list.includes(k)) list.push(k);
  };
  if (/[ラーメン|らーめん|麺|ご飯|飯|ピザ|焼肉|カレー|寿司|スイーツ|ケーキ|アイス|ファミチキ|酒|ビール]/.test(text)) add('ramen');
  if (/[夜|深夜|寝る前|ナイト]/.test(text)) add('night');
  if (/[疲|だる|眠|休|ストレッチ|回復]/.test(text)) add('yuru');
  if (/[ジム|筋トレ|走|ラン|汗|ガチ]/.test(text)) add('zero');
  ['panda', 'ramen', 'zero', 'night', 'yuru'].forEach(add);
  return list.slice(0, 5).map(getReaction);
};
const DEV_SAMPLE_USERS = [{
  id: 'u1',
  name: 'みちこ',
  initial: 'み',
  color: '#5DCBA8'
}, {
  id: 'u2',
  name: 'けんさん',
  initial: 'け',
  color: '#6baed6'
}, {
  id: 'u3',
  name: 'さちこ',
  initial: 'さ',
  color: '#fc8d62'
}];
const DEV_SAMPLE_POSTS = [{
  id: 'p1',
  uid: 'u1',
  aid: 'walk',
  note: '天気がよかったので公園まで歩いた。30分でヘトヘトど気持ちいい笑',
  mago: 9,
  likes: 4,
  comments: []
}, {
  id: 'p2',
  uid: 'u2',
  aid: 'home',
  note: '2週間ぶりに戻ってきました。焦らずやっていきます！それだけでOK！',
  mago: 63,
  likes: 11,
  comments: [{
    name: 'みちこ',
    text: 'おかえりー！'
  }]
}, {
  id: 'p3',
  uid: 'u3',
  aid: 'gym',
  note: '寝る前10分だけ。これぐらいがちょうどいい',
  mago: 142,
  likes: 7,
  comments: []
}];
const DEF = {
  auth: null,
  user: null,
  reports: [],
  likes: {},
  reactions: {},
  myComments: {},
  onboard: false,
  posted: [],
  lastOpen: null,
  visits: 0,
  mood: null,
  pandaChats: [],
  completedMissions: {},
  missionHistory: [],
  pandaPoints: 0,
  timeCapsules: []
};
function storageKey(devId, userId) {
  return 'yurutore-v6-' + devId + '-' + (userId || 'guest');
}
async function loadSt(devId, userId) {
  try {
    const key = storageKey(devId, userId);
    if (window.storage) {
      const r = await window.storage.get(key);
      if (!r || !r.value) return DEF;
      return {
        ...DEF,
        ...JSON.parse(r.value)
      };
    }
    const raw = localStorage.getItem(key);
    if (!raw) return DEF;
    return {
      ...DEF,
      ...JSON.parse(raw)
    };
  } catch {
    return DEF;
  }
}
async function saveSt(devId, userId, s) {
  try {
    const key = storageKey(devId, userId);
    if (window.storage) {
      await window.storage.set(key, JSON.stringify(s));
      return;
    }
    localStorage.setItem(key, JSON.stringify(s));
  } catch {}
  syncStateToSupabase(userId, s);
}
function ytStripLocalPhotos(s) {
  try {
    const mark = p => p && typeof p === 'object' ? {
      w: p.w || null,
      h: p.h || null,
      localOnly: true
    } : p;
    const strip = list => Array.isArray(list) ? list.map(x => x && x.photo ? {
      ...x,
      photo: mark(x.photo)
    } : x) : list;
    return {
      ...s,
      reports: strip(s.reports),
      timeCapsules: strip(s.timeCapsules)
    };
  } catch (e) {
    return null;
  }
}
async function syncStateToSupabase(userId, s) {
  try {
    if (!supabaseClient) return;
    if (!userId || userId === 'guest') return;
    if (window.YT_NATIVE_CONFIG && window.YT_NATIVE_CONFIG.serverSync === false) return;
    const safe = ytStripLocalPhotos(s);
    if (!safe) return;
    await supabaseClient.from('user_progress').upsert({
      user_id: userId,
      data: safe,
      updated_at: new Date().toISOString()
    });
  } catch (e) {}
}
const FAV_ACT_OPTIONS = [{
  id: 'walk',
  label: '🚶 ウォーキング',
  label_en: '🚶 Walking'
}, {
  id: 'stretch',
  label: '🧘 ストレッチ',
  label_en: '🧘 Stretching'
}, {
  id: 'gym',
  label: '🏋️ ジム',
  label_en: '🏋️ Gym'
}, {
  id: 'home',
  label: '🏠 自宅トレ',
  label_en: '🏠 Home workout'
}, {
  id: 'run',
  label: '🏃 ランニング',
  label_en: '🏃 Running'
}, {
  id: 'yoga',
  label: '🧎 ヨガ',
  label_en: '🧎 Yoga'
}, {
  id: 'sports',
  label: '⚽ スポーツ',
  label_en: '⚽ Sports'
}, {
  id: 'other',
  label: '✨ その他',
  label_en: '✨ Something else'
}];
const PACE_OPTIONS = [{
  id: 'whenever',
  label: '気が向いたとき',
  label_en: 'Whenever I feel like it'
}, {
  id: 'weekly1',
  label: '週1回くらい',
  label_en: 'About once a week'
}, {
  id: 'weekly2_3',
  label: '週2〜3回',
  label_en: 'Two or three times a week'
}, {
  id: 'almost_daily',
  label: 'ほぼ毎日',
  label_en: 'Almost every day'
}];
const PREF_LIST = ['未設定', '北海道', '青森県', '岩手県', '宮城県', '秋田県', '山形県', '福島県', '茨城県', '栃木県', '群馬県', '埼玉県', '千葉県', '東京都', '神奈川県', '新潟県', '富山県', '石川県', '福井県', '山梨県', '長野県', '岐阜県', '静岡県', '愛知県', '三重県', '滋賀県', '京都府', '大阪府', '兵庫県', '奈良県', '和歌山県', '鳥取県', '島根県', '岡山県', '広島県', '山口県', '徳島県', '香川県', '愛媛県', '高知県', '福岡県', '佐賀県', '長崎県', '熊本県', '大分県', '宮崎県', '鹿児島県', '沖縄県', '海外'];
const PREF_LABEL_EN = {
  '未設定': 'Not set',
  '北海道': 'Hokkaido',
  '青森県': 'Aomori',
  '岩手県': 'Iwate',
  '宮城県': 'Miyagi',
  '秋田県': 'Akita',
  '山形県': 'Yamagata',
  '福島県': 'Fukushima',
  '茨城県': 'Ibaraki',
  '栃木県': 'Tochigi',
  '群馬県': 'Gunma',
  '埼玉県': 'Saitama',
  '千葉県': 'Chiba',
  '東京都': 'Tokyo',
  '神奈川県': 'Kanagawa',
  '新潟県': 'Niigata',
  '富山県': 'Toyama',
  '石川県': 'Ishikawa',
  '福井県': 'Fukui',
  '山梨県': 'Yamanashi',
  '長野県': 'Nagano',
  '岐阜県': 'Gifu',
  '静岡県': 'Shizuoka',
  '愛知県': 'Aichi',
  '三重県': 'Mie',
  '滋賀県': 'Shiga',
  '京都府': 'Kyoto',
  '大阪府': 'Osaka',
  '兵庫県': 'Hyogo',
  '奈良県': 'Nara',
  '和歌山県': 'Wakayama',
  '鳥取県': 'Tottori',
  '島根県': 'Shimane',
  '岡山県': 'Okayama',
  '広島県': 'Hiroshima',
  '山口県': 'Yamaguchi',
  '徳島県': 'Tokushima',
  '香川県': 'Kagawa',
  '愛媛県': 'Ehime',
  '高知県': 'Kochi',
  '福岡県': 'Fukuoka',
  '佐賀県': 'Saga',
  '長崎県': 'Nagasaki',
  '熊本県': 'Kumamoto',
  '大分県': 'Oita',
  '宮崎県': 'Miyazaki',
  '鹿児島県': 'Kagoshima',
  '沖縄県': 'Okinawa',
  '海外': 'Outside Japan'
};
function prefLabel(p) {
  if (!p) return '';
  if (ytGetLang() === 'ja') return p;
  return PREF_LABEL_EN[p] || p;
}
const AVATAR_MAX_BYTES = 8 * 1024 * 1024;
const AVATAR_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
function readAvatarFile(file) {
  return new Promise((resolve, reject) => {
    if (!file) {
      resolve(null);
      return;
    }
    if (!file.type || !AVATAR_TYPES.includes(file.type)) {
      reject(new Error(t('photo.typeErr')));
      return;
    }
    if (file.size > AVATAR_MAX_BYTES) {
      reject(new Error(t('photo.tooBig')));
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        try {
          const side = Math.min(img.width, img.height);
          const sx = Math.round((img.width - side) / 2);
          const sy = Math.round((img.height - side) / 2);
          const out = 256;
          const canvas = document.createElement('canvas');
          canvas.width = out;
          canvas.height = out;
          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, sx, sy, side, side, 0, 0, out, out);
          resolve(canvas.toDataURL('image/jpeg', 0.85));
        } catch (e) {
          reject(new Error(t('photo.readErr')));
        }
      };
      img.onerror = () => reject(new Error(t('photo.readErr')));
      img.src = reader.result;
    };
    reader.onerror = () => reject(new Error(t('photo.readErr2')));
    reader.readAsDataURL(file);
  });
}
function dataUrlToBlob(dataUrl) {
  const [head, body] = dataUrl.split(',');
  const mime = (head.match(/data:(.*?);/) || [])[1] || 'image/jpeg';
  const bin = atob(body);
  const arr = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
  return new Blob([arr], {
    type: mime
  });
}
const AVATAR_BUCKET = 'avatars';
const AVATAR_UUID = '[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}';
const AVATAR_REF_RE = new RegExp('^avatars/(' + AVATAR_UUID + ')/avatar\\.jpg(?:\\?v=([0-9]{1,16}))?$');
const AVATAR_CACHE_MS = 5 * 60 * 1000;
const AVATAR_FAIL_MS = 10 * 60 * 1000;
const AVATAR_BLOBS = {};
const AVATAR_FAILS = {};
const AVATAR_PENDING = {};
const AVATAR_STATE = {
  viewer: null,
  gen: 0,
  listeners: new Set()
};
function avatarResetCache(viewer) {
  const v = viewer || null;
  if (v === AVATAR_STATE.viewer) return;
  AVATAR_STATE.viewer = v;
  AVATAR_STATE.gen++;
  Object.keys(AVATAR_BLOBS).forEach(k => {
    try {
      URL.revokeObjectURL(AVATAR_BLOBS[k].url);
    } catch (_) {}
    delete AVATAR_BLOBS[k];
  });
  Object.keys(AVATAR_FAILS).forEach(k => {
    delete AVATAR_FAILS[k];
  });
  Object.keys(AVATAR_PENDING).forEach(k => {
    delete AVATAR_PENDING[k];
  });
  AVATAR_STATE.listeners.forEach(fn => {
    try {
      fn();
    } catch (_) {}
  });
}
function avatarRefFromValue(v) {
  if (typeof v !== 'string' || !v) return null;
  let m = v.match(AVATAR_REF_RE);
  if (!m) {
    const pre = SUPABASE_URL + '/storage/v1/object/public/avatars/';
    if (v.indexOf(pre) !== 0) return null;
    m = ('avatars/' + v.slice(pre.length)).match(AVATAR_REF_RE);
    if (!m) return null;
  }
  return {
    path: m[1] + '/avatar.jpg',
    uid: m[1],
    key: m[1] + '/avatar.jpg|' + (m[2] || '')
  };
}
async function loadAvatarEntry(value) {
  const ref = avatarRefFromValue(value);
  if (!ref || !supabaseClient) return {
    url: null,
    exp: 0
  };
  let viewer = null;
  try {
    const {
      data
    } = await supabaseClient.auth.getSession();
    viewer = data && data.session && data.session.user && data.session.user.id || null;
  } catch (_) {}
  avatarResetCache(viewer);
  if (!viewer) return {
    url: null,
    exp: 0
  };
  const gen = AVATAR_STATE.gen;
  const key = viewer + '#' + ref.key;
  const now = Date.now();
  const hit = AVATAR_BLOBS[key];
  if (hit && hit.exp > now) return {
    url: hit.url,
    exp: hit.exp
  };
  if (AVATAR_FAILS[key] && AVATAR_FAILS[key] > now) return {
    url: null,
    exp: AVATAR_FAILS[key]
  };
  if (AVATAR_PENDING[key]) return AVATAR_PENDING[key];
  const job = (async () => {
    try {
      const {
        data,
        error
      } = await supabaseClient.storage.from(AVATAR_BUCKET).download(ref.path, {
        cacheNonce: Date.now() + '-' + Math.random().toString(36).slice(2)
      }, {
        cache: 'no-store'
      });
      if (error || !data) throw error || new Error('no data');
      if (gen !== AVATAR_STATE.gen) return {
        url: null,
        exp: 0
      };
      if (hit && hit.url) {
        try {
          URL.revokeObjectURL(hit.url);
        } catch (_) {}
      }
      const url = URL.createObjectURL(data);
      const exp = Date.now() + AVATAR_CACHE_MS;
      AVATAR_BLOBS[key] = {
        url,
        exp
      };
      delete AVATAR_FAILS[key];
      return {
        url,
        exp
      };
    } catch (e) {
      if (gen !== AVATAR_STATE.gen) return {
        url: null,
        exp: 0
      };
      if (hit && hit.url) {
        try {
          URL.revokeObjectURL(hit.url);
        } catch (_) {}
      }
      delete AVATAR_BLOBS[key];
      const exp = Date.now() + AVATAR_FAIL_MS;
      AVATAR_FAILS[key] = exp;
      return {
        url: null,
        exp
      };
    } finally {
      if (gen === AVATAR_STATE.gen) delete AVATAR_PENDING[key];
    }
  })();
  AVATAR_PENDING[key] = job;
  return job;
}
async function loadAvatarSrc(value) {
  return (await loadAvatarEntry(value)).url;
}
function ytSafeLocalImg(v) {
  return typeof v === 'string' && /^(data:image\/|blob:)/.test(v) ? v : null;
}
function selfAvatarLocal(user) {
  return user ? ytSafeLocalImg(user.avatar) : null;
}
function useAvatarSrc(value, local) {
  local = ytSafeLocalImg(local);
  const ref = local ? null : avatarRefFromValue(value);
  const [src, setSrc] = useState(null);
  const [tick, setTick] = useState(0);
  useEffect(() => {
    const onReset = () => {
      setSrc(null);
      setTick(n => n + 1);
    };
    AVATAR_STATE.listeners.add(onReset);
    return () => {
      AVATAR_STATE.listeners.delete(onReset);
    };
  }, []);
  useEffect(() => {
    if (local || !ref) {
      setSrc(null);
      return;
    }
    let alive = true,
      timer = null;
    loadAvatarEntry(value).then(r => {
      if (!alive) return;
      setSrc(r.url);
      if (r.exp > 0) timer = setTimeout(() => {
        if (alive) setTick(n => n + 1);
      }, Math.max(1000, r.exp - Date.now() + 50));
    });
    return () => {
      alive = false;
      if (timer) clearTimeout(timer);
    };
  }, [value, local, tick]);
  return local || src || null;
}
function SnsAvatar({
  value,
  local,
  className,
  style,
  fallback
}) {
  const src = useAvatarSrc(value, local);
  return src ? React.createElement("img", {
    src: src,
    className: className,
    style: style,
    alt: ""
  }) : fallback;
}
async function uploadAvatarToSupabase(userId, dataUrl) {
  try {
    if (!supabaseClient || !userId || userId === 'guest' || !dataUrl) return null;
    const blob = dataUrlToBlob(dataUrl);
    const path = `${userId}/avatar.jpg`;
    const {
      error
    } = await supabaseClient.storage.from(AVATAR_BUCKET).upload(path, blob, {
      upsert: true,
      contentType: 'image/jpeg',
      cacheControl: '0'
    });
    if (error) return null;
    const ref = `avatars/${path}?v=${Date.now()}`;
    return avatarRefFromValue(ref) ? ref : null;
  } catch (e) {
    return null;
  }
}
async function removeAvatarFromSupabase(userId) {
  try {
    if (!supabaseClient || !userId || userId === 'guest') return true;
    const path = `${userId}/avatar.jpg`;
    const {
      error
    } = await supabaseClient.storage.from(AVATAR_BUCKET).remove([path]);
    if (error) return false;
    Object.keys(AVATAR_BLOBS).forEach(k => {
      if (k.indexOf('#' + path + '|') >= 0) {
        try {
          URL.revokeObjectURL(AVATAR_BLOBS[k].url);
        } catch (_) {}
        delete AVATAR_BLOBS[k];
      }
    });
    return true;
  } catch (e) {
    return false;
  }
}
const SNS_PAGE_SIZE = 30;
const SNS_POST_MAX = 300;
const SNS_COMMENT_MAX = 200;
const SNS_POST_COLS = 'id,user_id,body,activity_type,created_at';
const SNS_POST_COLS_IMG = SNS_POST_COLS + ',image_path';
let SNS_HAS_IMAGE_COL = true;
const SNS_IMG_BUCKET = 'post-images';
const SNS_IMG_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const SNS_IMG_ACCEPT = SNS_IMG_TYPES.join(',');
const SNS_IMG_MAX_INPUT = 20 * 1024 * 1024;
const SNS_IMG_MAX_PIXELS = 60000000;
const SNS_IMG_MAX_EDGE = 1600;
const SNS_IMG_TARGET_BYTES = 1500000;
const SNS_IMG_MAX_UPLOAD = 3 * 1024 * 1024;
const SNS_IMG_URL_TTL = 3600;
const SNS_IMG_PATH_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.jpg$/;
const SNS_IMG_URLS = {};
const SNS_REPORT_POSTING = new Set();
const SNS_REPORT_POSTED = new Set();
function snsIsMissingImageCol(e) {
  const code = String(e && e.code || '');
  const msg = String(e && e.message || '');
  return code === '42703' || code === 'PGRST204' || /image_path/i.test(msg);
}
async function snsSelectPosts(build) {
  if (SNS_HAS_IMAGE_COL) {
    const r = await build(SNS_POST_COLS_IMG);
    if (!r.error || !snsIsMissingImageCol(r.error)) return r;
    SNS_HAS_IMAGE_COL = false;
    try {
      console.warn('[sns] posts.image_path がまだ無いため、写真なしで表示します');
    } catch (_) {}
  }
  return await build(SNS_POST_COLS);
}
function snsIsOwnImagePath(uid, path) {
  return !!(uid && typeof path === 'string' && SNS_IMG_PATH_RE.test(path) && path.indexOf(uid + '/') === 0);
}
function snsSafeImgUrl(u) {
  return typeof u === 'string' && u.indexOf(SUPABASE_URL + '/storage/v1/') === 0;
}
function snsRandomId() {
  try {
    if (window.crypto && crypto.randomUUID) return crypto.randomUUID();
  } catch (e) {}
  const a = new Uint8Array(16);
  crypto.getRandomValues(a);
  a[6] = a[6] & 0x0f | 0x40;
  a[8] = a[8] & 0x3f | 0x80;
  const h = Array.from(a, x => x.toString(16).padStart(2, '0')).join('');
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
}
function snsSniffImage(file) {
  return new Promise(resolve => {
    try {
      const r = new FileReader();
      r.onload = () => {
        const b = new Uint8Array(r.result || new ArrayBuffer(0));
        const at = (i, str) => str.split('').every((c, k) => b[i + k] === c.charCodeAt(0));
        if (b[0] === 0xFF && b[1] === 0xD8 && b[2] === 0xFF) return resolve('image/jpeg');
        if (b[0] === 0x89 && at(1, 'PNG')) return resolve('image/png');
        if (at(0, 'RIFF') && at(8, 'WEBP')) return resolve('image/webp');
        resolve(null);
      };
      r.onerror = () => resolve(null);
      r.readAsArrayBuffer(file.slice(0, 16));
    } catch (e) {
      resolve(null);
    }
  });
}
function snsEncodeImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      try {
        const w = img.naturalWidth || img.width,
          h = img.naturalHeight || img.height;
        if (!w || !h) {
          reject(new Error(t('sns.photoLoadErr')));
          return;
        }
        if (w * h > SNS_IMG_MAX_PIXELS) {
          reject(new Error(t('sns.photoTooBig')));
          return;
        }
        const k = Math.min(1, SNS_IMG_MAX_EDGE / Math.max(w, h));
        const cw = Math.max(1, Math.round(w * k)),
          ch = Math.max(1, Math.round(h * k));
        const c = document.createElement('canvas');
        c.width = cw;
        c.height = ch;
        const ctx = c.getContext('2d');
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, cw, ch);
        ctx.drawImage(img, 0, 0, cw, ch);
        const tryQ = qs => {
          c.toBlob(b => {
            if (!b) {
              reject(new Error(t('sns.photoLoadErr')));
              return;
            }
            if (b.size > SNS_IMG_TARGET_BYTES && qs.length > 1) {
              tryQ(qs.slice(1));
              return;
            }
            if (b.size > SNS_IMG_MAX_UPLOAD) {
              reject(new Error(t('sns.photoTooBig')));
              return;
            }
            resolve({
              blob: b,
              w: cw,
              h: ch
            });
          }, 'image/jpeg', qs[0]);
        };
        tryQ([0.85, 0.75, 0.65]);
      } catch (e) {
        reject(new Error(t('sns.photoLoadErr')));
      }
    };
    img.onerror = () => reject(new Error(t('sns.photoLoadErr')));
    img.src = src;
  });
}
async function snsPrepareImageFromFile(file) {
  if (!file) throw new Error(t('sns.photoLoadErr'));
  if (!SNS_IMG_TYPES.includes(String(file.type || '').toLowerCase())) throw new Error(t('sns.photoTypeErr'));
  if (!file.size || file.size > SNS_IMG_MAX_INPUT) throw new Error(t('sns.photoTooBig'));
  const real = await snsSniffImage(file);
  if (!real || !SNS_IMG_TYPES.includes(real)) throw new Error(t('sns.photoTypeErr'));
  const src = URL.createObjectURL(file);
  try {
    const out = await snsEncodeImage(src);
    return {
      ...out,
      previewUrl: URL.createObjectURL(out.blob)
    };
  } finally {
    try {
      URL.revokeObjectURL(src);
    } catch (e) {}
  }
}
async function snsPrepareImageFromDataUrl(dataUrl) {
  if (typeof dataUrl !== 'string' || !/^data:image\/(jpeg|png|webp);base64,/i.test(dataUrl)) throw new Error(t('sns.photoTypeErr'));
  return await snsEncodeImage(dataUrl);
}
async function snsUploadPostImage(uid, blob) {
  if (!blob || blob.type !== 'image/jpeg' || blob.size > SNS_IMG_MAX_UPLOAD) throw new Error('invalid image');
  const path = `${uid}/${snsRandomId()}.jpg`;
  const {
    error
  } = await supabaseClient.storage.from(SNS_IMG_BUCKET).upload(path, blob, {
    contentType: 'image/jpeg',
    upsert: false,
    cacheControl: '3600'
  });
  if (error) throw error;
  return path;
}
async function snsRemovePostImage(uid, path) {
  if (!supabaseClient || !snsIsOwnImagePath(uid, path)) return false;
  try {
    const {
      error
    } = await supabaseClient.storage.from(SNS_IMG_BUCKET).remove([path]);
    if (error) throw error;
    delete SNS_IMG_URLS[path];
    return true;
  } catch (e) {
    try {
      console.warn('[sns] image remove', e);
    } catch (_) {}
    return false;
  }
}
async function snsSignImagePaths(paths) {
  if (!supabaseClient) return;
  const now = Date.now();
  const need = [...new Set((paths || []).filter(p => SNS_IMG_PATH_RE.test(p || '')))].filter(p => !(SNS_IMG_URLS[p] && SNS_IMG_URLS[p].exp > now + 60000));
  if (!need.length) return;
  try {
    const {
      data,
      error
    } = await supabaseClient.storage.from(SNS_IMG_BUCKET).createSignedUrls(need, SNS_IMG_URL_TTL);
    if (error) throw error;
    (data || []).forEach(d => {
      if (d && !d.error && d.path && snsSafeImgUrl(d.signedUrl)) SNS_IMG_URLS[d.path] = {
        url: d.signedUrl,
        exp: now + SNS_IMG_URL_TTL * 1000
      };
    });
  } catch (e) {
    try {
      console.warn('[sns] image url', e);
    } catch (_) {}
  }
}
function snsErrMsg(e, fallback) {
  try {
    if (e) console.warn('[sns]', e);
  } catch (_) {}
  const code = e && (e.code || e.status) || '';
  const msg = String(e && e.message || '');
  if (!supabaseClient) return t('sns.errConnect');
  if (code === '42P01' || /relation .* does not exist|Could not find the table/i.test(msg)) return t('sns.errSetup');
  if (code === '42501' || /row-level security|permission denied/i.test(msg)) return t('sns.errDenied');
  if (code === '23505' || /duplicate key/i.test(msg)) return t('sns.errDup');
  if (/Failed to fetch|NetworkError|network/i.test(msg)) return t('sns.errConnect');
  return fallback || t('sns.loadErr');
}
const snsOk = data => ({
  data,
  error: null
});
const snsNg = (e, fb) => ({
  data: null,
  error: snsErrMsg(e, fb)
});
const SNS_NEED_LOGIN = () => t('sns.needLogin') + '🐼';
function snsGuard(uid) {
  if (!supabaseClient) return t('sns.errConnect');
  if (!uid || uid === 'guest') return SNS_NEED_LOGIN();
  return null;
}
async function ytLoadOwnProfile(uid) {
  try {
    const {
      data,
      error
    } = await supabaseClient.from('profiles').select('nickname,hitokoto,intro,avatar_url,fav_acts,pace,region,is_public').eq('id', uid).maybeSingle();
    return error ? null : {
      row: data || null
    };
  } catch (e) {
    return null;
  }
}
function ytMergeOwnProfile(u, p) {
  if (!p) return {
    ...u,
    ytGuess: 'absent'
  };
  const has = v => typeof v === 'string' && !!v.trim(),
    url = p.avatar_url || null;
  const n = {
    ...u,
    name: has(p.nickname) ? p.nickname.slice(0, 20) : u.name,
    bio: p.hitokoto || '',
    intro: p.intro || '',
    avatar: url && url === u.avatarUrl ? u.avatar : null,
    avatarUrl: url,
    favActs: Array.isArray(p.fav_acts) ? p.fav_acts : [],
    pace: p.pace || null,
    region: p.region || null,
    isPublic: p.is_public !== false,
    ytGuess: 'absent'
  };
  if (has(p.nickname)) delete n.ytGuess;
  return n;
}
let YT_PROFILE_READ = 0;
async function snsEnsureProfile(uid, user, opts) {
  const g = snsGuard(uid);
  if (g) return {
    data: null,
    error: g
  };
  const full = !!(opts && opts.full);
  try {
    const row = {
      id: uid,
      updated_at: new Date().toISOString()
    };
    const put = (key, val, max) => {
      const v = val === null || val === undefined ? null : String(val).slice(0, max);
      if (full) {
        row[key] = v;
        return;
      }
      if (v && v.trim()) row[key] = v;
    };
    const guess = !full && user && user.ytGuess;
    if (guess && guess !== 'absent') return snsOk(true);
    if (user) {
      put('nickname', user.name, 40);
      put('hitokoto', user.bio, 60);
      put('intro', user.intro, 300);
      if (full || user.avatarUrl) row.avatar_url = user.avatarUrl || null;
      if (full || user.region) row.region = user.region || null;
      if (full) {
        row.fav_acts = user.favActs || [];
        row.pace = user.pace || null;
        row.is_public = user.isPublic !== false;
      }
    }
    const {
      error
    } = await supabaseClient.from('profiles').upsert(row, guess ? {
      onConflict: 'id',
      ignoreDuplicates: true
    } : undefined);
    if (error) throw error;
    return snsOk(true);
  } catch (e) {
    return snsNg(e, t('sns.errProfile'));
  }
}
let SNS_HAS_PUBLIC_VIEW = true;
let SNS_HAS_FOLLOW_RPC = true;
function snsIsMissingRelation(e) {
  const code = String(e && e.code || '');
  const msg = String(e && e.message || '');
  return code === '42P01' || code === 'PGRST205' || /relation .* does not exist|Could not find the table/i.test(msg);
}
function snsIsMissingFunction(e) {
  const code = String(e && e.code || '');
  const msg = String(e && e.message || '');
  return code === '42883' || code === 'PGRST202' || /Could not find the function|function .* does not exist/i.test(msg);
}
async function snsFetchPublicProfiles(ids) {
  const out = {};
  const list = [...new Set((ids || []).filter(Boolean))];
  if (!list.length || !supabaseClient) return out;
  if (SNS_HAS_PUBLIC_VIEW) {
    const r = await supabaseClient.from('public_profiles').select('id,nickname,avatar_url').in('id', list);
    if (!r.error) {
      (r.data || []).forEach(x => {
        out[x.id] = x;
      });
      return out;
    }
    if (!snsIsMissingRelation(r.error)) {
      try {
        console.warn('[sns] public_profiles', r.error);
      } catch (_) {}
      return out;
    }
    SNS_HAS_PUBLIC_VIEW = false;
    try {
      console.warn('[sns] public_profiles がまだ無いため profiles から取得します');
    } catch (_) {}
  }
  const r2 = await supabaseClient.from('profiles').select('id,nickname,avatar_url').in('id', list);
  (r2.data || []).forEach(x => {
    out[x.id] = x;
  });
  return out;
}
async function snsFetchFollowCounts(uid, targetId) {
  if (SNS_HAS_FOLLOW_RPC) {
    try {
      const {
        data,
        error
      } = await supabaseClient.rpc('yt_follow_counts', {
        target: targetId
      });
      if (error) throw error;
      const row = Array.isArray(data) ? data[0] : data;
      return {
        following: row && row.following_count || 0,
        followers: row && row.followers_count || 0
      };
    } catch (e) {
      if (!snsIsMissingFunction(e)) {
        try {
          console.warn('[sns] follow counts', e);
        } catch (_) {}
        return {
          following: 0,
          followers: 0
        };
      }
      SNS_HAS_FOLLOW_RPC = false;
      try {
        console.warn('[sns] yt_follow_counts がまだ無いため follows を直接数えます');
      } catch (_) {}
    }
  }
  const H = {
    count: 'exact',
    head: true
  };
  const [fo, fw] = await Promise.all([supabaseClient.from('follows').select('follower_id', H).eq('follower_id', targetId), supabaseClient.from('follows').select('following_id', H).eq('following_id', targetId)]);
  return {
    following: fo.count || 0,
    followers: fw.count || 0
  };
}
async function snsFetchProfile(uid, targetId) {
  const g = snsGuard(uid);
  if (g) return {
    data: null,
    error: g
  };
  try {
    const {
      data,
      error
    } = await supabaseClient.from('profiles').select('id,nickname,avatar_url,intro,hitokoto,region,created_at').eq('id', targetId).maybeSingle();
    if (error) throw error;
    if (data) return snsOk(data);
    const min = await snsFetchPublicProfiles([targetId]);
    return snsOk(min[targetId] || null);
  } catch (e) {
    return snsNg(e, t('sns.errProfileRead'));
  }
}
async function snsFetchUserCounts(uid, targetId) {
  const g = snsGuard(uid);
  if (g) return {
    data: null,
    error: g
  };
  try {
    const H = {
      count: 'exact',
      head: true
    };
    const [p, f] = await Promise.all([supabaseClient.from('posts').select('id', H).eq('user_id', targetId).eq('is_deleted', false), snsFetchFollowCounts(uid, targetId)]);
    if (p.error) throw p.error;
    return snsOk({
      posts: p.count || 0,
      following: f.following,
      followers: f.followers
    });
  } catch (e) {
    return snsNg(e, t('sns.errCount'));
  }
}
async function snsFetchTimeline(uid, mode) {
  const g = snsGuard(uid);
  if (g) return {
    data: null,
    error: g
  };
  try {
    await snsLoadBlocks(uid);
    let userIds = null;
    if (mode === 'following') {
      const f = await supabaseClient.from('follows').select('following_id').eq('follower_id', uid);
      if (f.error) throw f.error;
      userIds = (f.data || []).map(r => r.following_id).filter(id => !snsIsBlockedId(id));
      if (!userIds.length) return snsOk({
        posts: [],
        profiles: {},
        empty: 'following'
      });
    }
    const {
      data: posts,
      error
    } = await snsSelectPosts(cols => {
      let q = supabaseClient.from('posts').select(cols).eq('is_deleted', false).order('created_at', {
        ascending: false
      }).limit(SNS_PAGE_SIZE);
      if (userIds) q = q.in('user_id', userIds);
      return q;
    });
    if (error) throw error;
    const list = (posts || []).filter(p => !snsIsBlockedId(p.user_id));
    if (!list.length) return snsOk({
      posts: [],
      profiles: {},
      empty: mode
    });
    const extra = await snsFetchPostExtras(uid, list);
    return snsOk({
      posts: list,
      ...extra
    });
  } catch (e) {
    return snsNg(e, 'タイムラインを読めなかったみたい🐼');
  }
}
async function snsFetchPostExtras(uid, list) {
  const ids = list.map(p => p.id);
  const authorIds = [...new Set(list.map(p => p.user_id))];
  const [pf, rx, cm] = await Promise.all([supabaseClient.from('profiles').select('id,nickname,avatar_url,region').in('id', authorIds), supabaseClient.from('post_reactions').select('post_id,user_id,reaction_type').in('post_id', ids), supabaseClient.from('comments').select('post_id').in('post_id', ids).eq('is_deleted', false), snsSignImagePaths(list.map(p => p.image_path).filter(Boolean))]);
  const profiles = {};
  (pf.data || []).forEach(r => {
    profiles[r.id] = r;
  });
  const reactions = {};
  (rx.data || []).forEach(r => {
    const m = reactions[r.post_id] || (reactions[r.post_id] = {});
    const c = m[r.reaction_type] || (m[r.reaction_type] = {
      count: 0,
      mine: false
    });
    c.count++;
    if (r.user_id === uid) c.mine = true;
  });
  const commentCounts = {};
  (cm.data || []).forEach(r => {
    commentCounts[r.post_id] = (commentCounts[r.post_id] || 0) + 1;
  });
  return {
    profiles,
    reactions,
    commentCounts
  };
}
async function snsFetchUserPosts(uid, targetId) {
  const g = snsGuard(uid);
  if (g) return {
    data: null,
    error: g
  };
  try {
    const {
      data,
      error
    } = await snsSelectPosts(cols => supabaseClient.from('posts').select(cols).eq('user_id', targetId).eq('is_deleted', false).order('created_at', {
      ascending: false
    }).limit(SNS_PAGE_SIZE));
    if (error) throw error;
    const list = data || [];
    if (!list.length) return snsOk({
      posts: [],
      profiles: {},
      reactions: {},
      commentCounts: {}
    });
    const extra = await snsFetchPostExtras(uid, list);
    return snsOk({
      posts: list,
      ...extra
    });
  } catch (e) {
    return snsNg(e, '投稿を読めなかったみたい🐼');
  }
}
async function snsCreatePost(uid, {
  body,
  activityType,
  imageBlob
}, user) {
  const g = snsGuard(uid);
  if (g) return {
    data: null,
    error: g === SNS_NEED_LOGIN ? t('sns.needLoginPost') : g
  };
  const text = String(body || '').trim().slice(0, SNS_POST_MAX);
  if (!text && !activityType) return {
    data: null,
    error: t('sns.needText')
  };
  if (snsHasDangerPhrase(text)) return {
    data: null,
    error: t('safety.blocked')
  };
  let imagePath = null;
  try {
    const pr = await snsEnsureProfile(uid, user);
    if (pr.error) return {
      data: null,
      error: pr.error
    };
    if (imageBlob) {
      try {
        imagePath = await snsUploadPostImage(uid, imageBlob);
      } catch (e) {
        try {
          console.warn('[sns] image upload', e);
        } catch (_) {}
        return {
          data: null,
          error: t('sns.photoUploadErr')
        };
      }
    }
    const row = {
      user_id: uid,
      body: text,
      activity_type: activityType || null
    };
    if (imagePath) row.image_path = imagePath;
    const {
      data,
      error
    } = await supabaseClient.from('posts').insert(row).select(imagePath ? SNS_POST_COLS_IMG : SNS_POST_COLS).single();
    if (error) throw error;
    return snsOk(data);
  } catch (e) {
    if (imagePath) await snsRemovePostImage(uid, imagePath);
    return snsNg(e, '投稿できなかったみたい🐼');
  }
}
async function snsSoftDeletePost(uid, postId, imagePath) {
  const g = snsGuard(uid);
  if (g) return {
    data: null,
    error: g
  };
  try {
    const own = snsIsOwnImagePath(uid, imagePath);
    if (own && !(await snsRemovePostImage(uid, imagePath))) throw new Error('post image remove failed');
    const patch = own ? {
      is_deleted: true,
      image_path: null
    } : {
      is_deleted: true
    };
    const {
      error
    } = await supabaseClient.from('posts').update(patch).eq('id', postId).eq('user_id', uid);
    if (error) throw error;
    return snsOk(true);
  } catch (e) {
    return snsNg(e, '削除できなかったみたい🐼');
  }
}
async function snsToggleReaction(uid, postId, type, turnOn, user) {
  const g = snsGuard(uid);
  if (g) return {
    data: null,
    error: g === SNS_NEED_LOGIN ? t('sns.needLoginReact') : g
  };
  try {
    if (turnOn) {
      await snsEnsureProfile(uid, user);
      const {
        error
      } = await supabaseClient.from('post_reactions').upsert({
        post_id: postId,
        user_id: uid,
        reaction_type: type
      }, {
        onConflict: 'post_id,user_id,reaction_type',
        ignoreDuplicates: true
      });
      if (error) throw error;
    } else {
      const {
        error
      } = await supabaseClient.from('post_reactions').delete().eq('post_id', postId).eq('user_id', uid).eq('reaction_type', type);
      if (error) throw error;
    }
    return snsOk(true);
  } catch (e) {
    return snsNg(e, 'リアクションを送れなかったみたい🐼');
  }
}
async function snsFetchComments(uid, postId) {
  const g = snsGuard(uid);
  if (g) return {
    data: null,
    error: g
  };
  try {
    const {
      data,
      error
    } = await supabaseClient.from('comments').select('id,post_id,user_id,body,created_at').eq('post_id', postId).eq('is_deleted', false).order('created_at', {
      ascending: true
    }).limit(100);
    if (error) throw error;
    const list = (data || []).filter(c => !snsIsBlockedId(c.user_id));
    let profiles = {};
    if (list.length) {
      profiles = await snsFetchPublicProfiles(list.map(c => c.user_id));
    }
    return snsOk({
      comments: list,
      profiles
    });
  } catch (e) {
    return snsNg(e, 'コメントを読めなかったみたい🐼');
  }
}
async function snsAddComment(uid, postId, body, user) {
  const g = snsGuard(uid);
  if (g) return {
    data: null,
    error: g === SNS_NEED_LOGIN ? t('sns.needLoginComment') : g
  };
  const text = String(body || '').trim().slice(0, SNS_COMMENT_MAX);
  if (!text) return {
    data: null,
    error: t('sns.needComment')
  };
  if (snsHasDangerPhrase(text)) return {
    data: null,
    error: t('safety.blocked')
  };
  try {
    await snsEnsureProfile(uid, user);
    const {
      data,
      error
    } = await supabaseClient.from('comments').insert({
      post_id: postId,
      user_id: uid,
      body: text
    }).select('id,post_id,user_id,body,created_at').single();
    if (error) throw error;
    return snsOk(data);
  } catch (e) {
    return snsNg(e, 'コメントを送れなかったみたい🐼');
  }
}
async function snsSoftDeleteComment(uid, commentId) {
  const g = snsGuard(uid);
  if (g) return {
    data: null,
    error: g
  };
  try {
    const {
      error
    } = await supabaseClient.from('comments').update({
      is_deleted: true
    }).eq('id', commentId).eq('user_id', uid);
    if (error) throw error;
    return snsOk(true);
  } catch (e) {
    return snsNg(e, '削除できなかったみたい🐼');
  }
}
async function snsIsFollowing(uid, targetId) {
  const g = snsGuard(uid);
  if (g) return {
    data: null,
    error: g
  };
  try {
    const {
      data,
      error
    } = await supabaseClient.from('follows').select('follower_id').eq('follower_id', uid).eq('following_id', targetId).maybeSingle();
    if (error) throw error;
    return snsOk(!!data);
  } catch (e) {
    return snsNg(e, 'フォロー状態を読めなかったみたい🐼');
  }
}
async function snsSetFollow(uid, targetId, on, user) {
  const g = snsGuard(uid);
  if (g) return {
    data: null,
    error: g === SNS_NEED_LOGIN ? t('sns.needLoginFollow') : g
  };
  if (uid === targetId) return {
    data: null,
    error: t('sns.noSelfFollow')
  };
  try {
    if (on) {
      await snsEnsureProfile(uid, user);
      const {
        error
      } = await supabaseClient.from('follows').upsert({
        follower_id: uid,
        following_id: targetId
      }, {
        onConflict: 'follower_id,following_id',
        ignoreDuplicates: true
      });
      if (error) throw error;
    } else {
      const {
        error
      } = await supabaseClient.from('follows').delete().eq('follower_id', uid).eq('following_id', targetId);
      if (error) throw error;
    }
    return snsOk(true);
  } catch (e) {
    return snsNg(e, 'フォローを更新できなかったみたい🐼');
  }
}
let YT_BLOCKED_IDS = new Set();
function snsIsBlockedId(id) {
  return YT_BLOCKED_IDS.has(String(id || ''));
}
function snsBlockedCount() {
  return YT_BLOCKED_IDS.size;
}
async function snsLoadBlocks(uid) {
  if (!supabaseClient || !uid || uid === 'guest') {
    YT_BLOCKED_IDS = new Set();
    return snsOk([]);
  }
  try {
    const {
      data,
      error
    } = await supabaseClient.from('blocks').select('blocked_id').eq('blocker_id', uid);
    if (error) throw error;
    YT_BLOCKED_IDS = new Set((data || []).map(r => String(r.blocked_id)));
    return snsOk([...YT_BLOCKED_IDS]);
  } catch (e) {
    try {
      console.warn('[sns/blocks]', e);
    } catch (_) {}
    YT_BLOCKED_IDS = new Set();
    return snsOk([]);
  }
}
async function snsFetchBlockedProfiles(uid) {
  const g = snsGuard(uid);
  if (g) return {
    data: null,
    error: g
  };
  try {
    const {
      data,
      error
    } = await supabaseClient.from('blocks').select('blocked_id,created_at').eq('blocker_id', uid).order('created_at', {
      ascending: false
    }).limit(200);
    if (error) throw error;
    const rows = data || [];
    if (!rows.length) return snsOk({
      rows: [],
      profiles: {}
    });
    const profiles = await snsFetchPublicProfiles(rows.map(r => r.blocked_id));
    return snsOk({
      rows,
      profiles
    });
  } catch (e) {
    return snsNg(e, t('legal.blockFail'));
  }
}
async function snsSetBlock(uid, targetId, on, user) {
  const g = snsGuard(uid);
  if (g) return {
    data: null,
    error: g
  };
  if (!targetId || uid === targetId) return {
    data: null,
    error: t('legal.blockFail')
  };
  try {
    if (on) {
      await snsEnsureProfile(uid, user);
      const {
        error
      } = await supabaseClient.from('blocks').upsert({
        blocker_id: uid,
        blocked_id: targetId
      }, {
        onConflict: 'blocker_id,blocked_id',
        ignoreDuplicates: true
      });
      if (error) throw error;
      try {
        await supabaseClient.from('follows').delete().eq('follower_id', uid).eq('following_id', targetId);
      } catch (_) {}
      try {
        await supabaseClient.from('follows').delete().eq('follower_id', targetId).eq('following_id', uid);
      } catch (_) {}
      YT_BLOCKED_IDS.add(String(targetId));
    } else {
      const {
        error
      } = await supabaseClient.from('blocks').delete().eq('blocker_id', uid).eq('blocked_id', targetId);
      if (error) throw error;
      YT_BLOCKED_IDS.delete(String(targetId));
    }
    return snsOk(true);
  } catch (e) {
    return snsNg(e, t('legal.blockFail'));
  }
}
async function snsCreateReport(uid, {
  targetType,
  targetId,
  reason,
  note
}) {
  const g = snsGuard(uid);
  if (g) return {
    data: null,
    error: g
  };
  if (['post', 'comment', 'user'].indexOf(targetType) < 0) return {
    data: null,
    error: t('legal.reportFail')
  };
  if (targetType === 'user' && String(targetId) === String(uid)) return {
    data: null,
    error: t('legal.reportFail')
  };
  if (!targetId) return {
    data: null,
    error: t('legal.reportFail')
  };
  if (!REPORT_REASONS.some(r => r.id === reason)) return {
    data: null,
    error: t('legal.reportNeedReason')
  };
  try {
    const {
      error
    } = await supabaseClient.from('reports').insert({
      reporter_user_id: uid,
      target_type: targetType,
      target_id: targetId,
      reason: reason,
      note: String(note || '').trim().slice(0, 500) || null
    });
    if (error) throw error;
    return snsOk(true);
  } catch (e) {
    const code = e && (e.code || e.status) || '';
    const msg = String(e && e.message || '');
    if (code === '23505' || /duplicate key/i.test(msg)) return {
      data: null,
      error: t(targetType === 'user' ? 'legal.reportUserDup' : 'legal.reportDup')
    };
    return snsNg(e, t('legal.reportFail'));
  }
}
const SNS_POST_COOLDOWN_MS = 10000;
const SNS_COMMENT_COOLDOWN_MS = 5000;
const YT_LAST_SENT_AT = {
  post: 0,
  comment: 0
};
function snsCooldownLeft(kind) {
  const wait = kind === 'comment' ? SNS_COMMENT_COOLDOWN_MS : SNS_POST_COOLDOWN_MS;
  const last = YT_LAST_SENT_AT[kind] || 0;
  if (!last) return 0;
  const passed = Date.now() - last;
  if (passed < 0) return 0;
  return Math.max(0, wait - passed);
}
function snsMarkSent(kind) {
  YT_LAST_SENT_AT[kind] = Date.now();
}
const SNS_DANGER_PATTERNS = [/殺してやる/, /殺すぞ/, /ぶっ殺/, /殺しに行/, /刺してやる/, /刺しに行/, /死ね(?![ばるま])/, /死んでしまえ/, /自殺しろ/, /首を?[吊つ]れ/, /手首を?切れ/, /リストカットしろ/, /飛び降りろ/, /\bkill\s+your\s?self\b/i, /\bkys\b/i, /\bgo\s+(and\s+)?die\b/i, /\byou\s+should\s+(just\s+)?die\b/i, /\bhang\s+your\s?self\b/i, /\bcut\s+your\s?self\b/i, /\bend\s+your\s+life\b/i, /\bslit\s+your\s+wrists?\b/i, /\bi\s+hope\s+you\s+die\b/i, /\bstab\s+(you|him|her|them)\b/i];
function snsHasDangerPhrase(text) {
  const str = String(text || '');
  if (!str) return false;
  for (let i = 0; i < SNS_DANGER_PATTERNS.length; i++) {
    if (SNS_DANGER_PATTERNS[i].test(str)) return true;
  }
  return false;
}
function snsAutoPostBody(act) {
  if (!act) return t('sns.autoPostFallback');
  if (act.id === 'other') return t('sns.autoPostOther');
  const name = ytGetLang() === 'ja' ? act.label : act.post_en || act.label_en || act.label;
  return t('sns.autoPost', {
    act: name
  });
}
function ytDelAccepted(d) {
  return !!d && d.ok === false && d.accepted === true && d.contract === 'yt-deletion-v1' && /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(String(d.job)) && ['in_progress', 'awaiting_assurance', 'needs_retry', 'needs_operator'].includes(d.status);
}
const YT_DEL_LEGACY_STEPS = [['storage:avatars', /^storage:avatars\(\d{1,6}\)$/], ['storage:post-images', /^storage:post-images\(\d{1,6}\)$/], ['user_progress', /^user_progress$/], ['app_events', /^app_events$/], ['blocks', /^blocks:blocker$/], ['reports', /^reports$/], ['profiles', /^profiles\(\+posts\/comments\/reactions\/follows cascade\)$/]];
function ytDelLegacyDone(d) {
  if (!d || typeof d !== 'object' || Array.isArray(d) || d.ok !== true) return false;
  if (Object.keys(d).some(k => !['ok', 'deleted', 'skipped'].includes(k))) return false;
  const done = d.deleted,
    skip = d.skipped;
  if (!Array.isArray(done) || !Array.isArray(skip) || !done.every(x => typeof x === 'string') || !skip.every(x => typeof x === 'string')) return false;
  if (new Set(done).size !== done.length || new Set(skip).size !== skip.length) return false;
  if (done[done.length - 1] !== 'auth.users(hard delete)') return false;
  const rest = done.slice(0, -1),
    order = [];
  for (const [name, re] of YT_DEL_LEGACY_STEPS) {
    const i = rest.findIndex(x => re.test(x)),
      s = skip.includes(name);
    if (i >= 0 === s) return false;
    if (i >= 0) order.push(i);
    if (name === 'blocks') {
      const j = rest.indexOf('blocks:blocked');
      if (j >= 0) {
        if (i < 0 || j !== i + 1) return false;
        order.push(j);
      }
    }
  }
  if (order.length !== rest.length) return false;
  for (let k = 1; k < order.length; k++) if (order[k] <= order[k - 1]) return false;
  return skip.every(n => YT_DEL_LEGACY_STEPS.some(([x]) => x === n));
}
async function ytDeleteAccount(uid) {
  if (!supabaseClient) return {
    data: null,
    error: t('legal.delFail')
  };
  if (!uid || uid === 'guest') return {
    data: null,
    error: t('legal.delNeedLogin')
  };
  try {
    const {
      data,
      error
    } = await supabaseClient.functions.invoke('delete-account', {
      body: {
        accepts: ['yt-deletion-v1', 'legacy-hard-delete']
      }
    });
    if (error) throw error;
    if (ytDelAccepted(data)) return {
      data,
      pending: true
    };
    if (ytDelLegacyDone(data)) return {
      data,
      done: true
    };
    throw new Error(data && data.error || 'delete not accepted');
  } catch (e) {
    try {
      console.error('[delete-account]', e);
    } catch (_) {}
    return {
      data: null,
      error: t('legal.delFail')
    };
  }
}
function ytClearLocalDataForUser(uid) {
  const id = uid || 'guest';
  const keys = ['yurutore-v6-ios-' + id, 'yurutore-v6-android-' + id, 'yurutore_room_seen_unlocks_v1_' + id, 'yurutore_panda_stats_v1_' + id, 'yurutore_daily_visit_v1_' + id, 'yurutore_room_talklog_v1', 'yurutore_room_talklog_v1_' + id];
  keys.forEach(k => {
    try {
      localStorage.removeItem(k);
    } catch (e) {}
  });
  delete FURN_CACHE[id];
  try {
    if (window.storage && window.storage.remove) {
      window.storage.remove('yurutore-v6-ios-' + id);
      window.storage.remove('yurutore-v6-android-' + id);
    }
  } catch (e) {}
  try {
    sessionStorage.removeItem('yurutore_welcome_seen_v13');
  } catch (e) {}
}
function ytResetGuestRoomIfFresh(s) {
  try {
    const x = s || {};
    const empty = v => !v || (Array.isArray(v) ? v.length === 0 : Object.keys(v).length === 0);
    if (!(empty(x.reports) && empty(x.completedMissions) && empty(x.missionHistory) && !(x.pandaPoints > 0) && empty(x.pandaChats) && empty(x.timeCapsules))) return;
    localStorage.removeItem(roomUnlockKey('guest'));
    delete FURN_CACHE.guest;
    localStorage.removeItem(pandaStatsKey('guest'));
    localStorage.removeItem(roomTalkLogKey('guest'));
  } catch (e) {}
}
function snsDisplayName(prof, fallback) {
  const n = (prof && prof.nickname || '').trim();
  return n || fallback || t('sns.friend');
}
function snsInitial(prof, fallback) {
  const n = snsDisplayName(prof, fallback);
  return n.slice(0, 1);
}
function snsColorOf(id) {
  const palette = ['#5DCBA8', '#6baed6', '#fc8d62', '#b39ddb', '#f2a65a', '#7fb069', '#e8879b', '#69b3c9'];
  return palette[fnv1a(String(id || '')) % palette.length];
}
function snsTimeText(iso) {
  try {
    const t = new Date(iso).getTime();
    if (!Number.isFinite(t)) return '';
    return fmtM(Math.max(0, Math.floor((Date.now() - t) / 60000)));
  } catch (e) {
    return '';
  }
}
function snsDebugOn() {
  try {
    return new URLSearchParams(window.location.search).get('debug') === 'sns';
  } catch (e) {
    return false;
  }
}
const FB = {
  back: ['戻ってきてくれてうれしい。やめなかった、それが一番だよ。', 'おかえり。また動けたのがえらい。'],
  streak: ['続いてるね、その調子でゆるくいこう。', 'コツコツ動ける人、それで十分だよ。'],
  norm: ['今日もちゃんと動けたの、いい感じだね。', 'その一歩が続く人は強いよ。']
};
async function genPraise({
  aid,
  streak,
  ds,
  note
}) {
  return pickPraiseMessage(aid);
}
const dk = ts => {
  const d = new Date(ts);
  return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
};
const tk = () => dk(Date.now());
function calcStreak(rs) {
  if (!rs.length) return 0;
  const s = new Set(rs.map(r => dk(r.ts)));
  let n = 0,
    d = new Date();
  d.setHours(0, 0, 0, 0);
  if (!s.has(dk(d))) {
    d.setDate(d.getDate() - 1);
    if (!s.has(dk(d))) return 0;
  }
  while (s.has(dk(d))) {
    n++;
    d.setDate(d.getDate() - 1);
  }
  return n;
}
const dSince = ts => Math.floor((Date.now() - ts) / 86400000);
const fmtM = m => m < 60 ? t('ui.minAgo', {
  n: m
}) : m < 1440 ? t('ui.hourAgo', {
  n: Math.floor(m / 60)
}) : t('ui.dayAgo', {
  n: Math.floor(m / 1440)
});
const fmtTs = ts => fmtM(Math.floor((Date.now() - ts) / 60000));
const monthKey = ts => {
  const d = new Date(ts);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
};
const fmtDateJP = ts => {
  const d = new Date(ts);
  return t('week.ymd', {
    y: d.getFullYear(),
    m: ytMonthName(d.getMonth()),
    d: d.getDate()
  });
};
function rewardInfo(state, streak) {
  const total = state.reports.length;
  if (streak >= 100) return {
    rank: 'legend',
    emoji: '👑',
    title: '王冠パンダ',
    title_en: 'Crown Panjiro',
    label: '100日級の常連さん',
    label_en: 'A 100-day regular',
    next: '次は365日の思い出づくり',
    color: '#f2c94c'
  };
  if (streak >= 30) return {
    rank: 'scarf',
    emoji: '🧣',
    title: 'マフラーパンダ',
    title_en: 'Scarf Panjiro',
    label: '30日継続のごほうび',
    label_en: 'A reward for 30 days',
    next: '次は100日で王冠パンダ',
    color: '#ff8aa0'
  };
  if (streak >= 7) return {
    rank: 'cheek',
    emoji: '🌸',
    title: 'ほっぺピンクパンダ',
    title_en: 'Pink-cheeked Panjiro',
    label: '7日継続のごほうび',
    label_en: 'A reward for 7 days',
    next: '次は30日でマフラー追加',
    color: '#ff9bb2'
  };
  if (total >= 1) return {
    rank: 'normal',
    emoji: '🐼',
    title: 'ゆるいっぽパンダ',
    title_en: 'YuruIppo Panjiro',
    label: 'はじめの一歩達成',
    label_en: 'First step done',
    next: '7日続くと、ほっぺがピンクに',
    color: '#4DB89E'
  };
  return {
    rank: 'baby',
    emoji: '🥚',
    title: 'たまごパンダ',
    title_en: 'Egg Panjiro',
    label: 'これから育つよ',
    label_en: 'Growing from here',
    next: '最初の記録でパンダ誕生',
    color: '#9bb8b0'
  };
}
function plantInfo(streak, total) {
  if (streak >= 100 || total >= 150) return {
    emoji: '🌳',
    name: 'ゆる大樹',
    msg: '長く続けた証。根っこがしっかり育ってるよ。'
  };
  if (streak >= 30 || total >= 50) return {
    emoji: '🌸',
    name: '満開のゆる花',
    msg: 'かなり育ってきたね。無理せず咲いてる感じが最高。'
  };
  if (streak >= 7 || total >= 15) return {
    emoji: '🌷',
    name: 'ゆる花',
    name_en: 'In flower',
    msg: 'つぼみから花へ。少しずつ生活に馴染んできたよ。',
    msg_en: 'From bud to flower. It is settling into your days.'
  };
  if (total >= 3) return {
    emoji: '🌱',
    name: 'ゆる芽',
    name_en: 'A sprout',
    msg: 'ちゃんと芽が出てるよ。水やり感覚でゆるく続けよう。',
    msg_en: 'A sprout appeared. Water it gently, now and then.'
  };
  return {
    emoji: '🪴',
    name: 'ゆる鉢',
    name_en: 'A little pot',
    msg: 'まだ小さいけど、ここから育つのが楽しみ。',
    msg_en: 'Small for now, and that is the fun part.'
  };
}
function activeDaysInMonth(reports, year, month) {
  const s = new Set(reports.filter(r => {
    const d = new Date(r.ts);
    return d.getFullYear() === year && d.getMonth() === month;
  }).map(r => dk(r.ts)));
  return s.size;
}
function monthActivitySummary(reports, offset = 0) {
  const d = new Date();
  d.setDate(1);
  d.setMonth(d.getMonth() + offset);
  const y = d.getFullYear(),
    m = d.getMonth();
  const rows = reports.filter(r => {
    const x = new Date(r.ts);
    return x.getFullYear() === y && x.getMonth() === m;
  });
  const days = new Set(rows.map(r => dk(r.ts))).size;
  const by = {};
  rows.forEach(r => by[r.aid] = (by[r.aid] || 0) + 1);
  const top = Object.entries(by).sort((a, b) => b[1] - a[1])[0];
  const act = top ? ACTS.find(a => a.id === top[0]) : null;
  return {
    year: y,
    month: m + 1,
    rows,
    days,
    top: act ? `${act.icon} ${tl(act)}` : t('mem.noRecord')
  };
}
function readPhotoFile(file) {
  return new Promise((resolve, reject) => {
    if (!file) {
      resolve(null);
      return;
    }
    if (!file.type || !file.type.startsWith('image/')) {
      reject(new Error(t('photo.pickFile')));
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const max = 900;
        let w = img.width,
          h = img.height;
        if (w > h && w > max) {
          h = Math.round(h * max / w);
          w = max;
        } else if (h >= w && h > max) {
          w = Math.round(w * max / h);
          h = max;
        }
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, w, h);
        const dataUrl = canvas.toDataURL('image/jpeg', 0.78);
        resolve({
          dataUrl,
          name: file.name || 'photo.jpg',
          type: 'image/jpeg',
          w,
          h
        });
      };
      img.onerror = () => reject(new Error(t('photo.loadErr')));
      img.src = reader.result;
    };
    reader.onerror = () => reject(new Error(t('photo.loadErr')));
    reader.readAsDataURL(file);
  });
}
function memoryCard(state) {
  const reports = state.reports || [];
  if (!reports.length) return {
    title: t('mem.album'),
    body: t('mem.emptyBody'),
    tag: t('mem.future')
  };
  const now = new Date();
  const lastYear = reports.filter(r => {
    const d = new Date(r.ts);
    return d.getFullYear() === now.getFullYear() - 1 && d.getMonth() === now.getMonth();
  });
  if (lastYear.length) {
    const by = {};
    lastYear.forEach(r => by[r.aid] = (by[r.aid] || 0) + 1);
    const top = Object.entries(by).sort((a, b) => b[1] - a[1])[0];
    const a = ACTS.find(x => x.id === top?.[0]);
    return {
      title: t('mem.lastYear'),
      body: t('mem.lastYearBody', {
        y: now.getFullYear() - 1,
        m: ytMonthName(now.getMonth()),
        act: a ? a.icon + ' ' + tl(a) : t('mem.exercise')
      }),
      tag: t('mem.daysMovedTag', {
        n: new Set(lastYear.map(r => dk(r.ts))).size
      })
    };
  }
  const old = reports[0];
  const a = ACTS.find(x => x.id === old.aid);
  return {
    title: t('mem.thatDay'),
    body: t('mem.thatDayBody', {
      date: fmtDateJP(old.ts),
      act: a ? a.icon + ' ' + tl(a) : t('mem.exercise')
    }),
    tag: t('mem.begin')
  };
}
function unlockedRewards(state, streak) {
  const total = state.reports.length;
  return [{
    ok: total >= 1,
    icon: '🐼',
    name: 'パンダ誕生',
    name_en: 'Panjiro appears'
  }, {
    ok: streak >= 7,
    icon: '🌸',
    name: 'ほっぺピンク',
    name_en: 'Pink cheeks'
  }, {
    ok: streak >= 30,
    icon: '🧣',
    name: 'マフラー',
    name_en: 'Scarf'
  }, {
    ok: streak >= 100,
    icon: '👑',
    name: '王冠',
    name_en: 'Crown'
  }, {
    ok: activeDaysInMonth(state.reports, new Date().getFullYear(), new Date().getMonth()) >= 10,
    icon: '📖',
    name: '今月の思い出',
    name_en: 'This month remembered'
  }];
}
function Ring({
  pct = 75
}) {
  return React.createElement("div", {
    className: "ring-wrap",
    style: {
      gap: 3
    }
  }, React.createElement("div", {
    style: {
      fontSize: 20,
      lineHeight: 1
    }
  }, "\uD83D\uDC3C"), React.createElement("div", {
    style: {
      fontSize: 9,
      color: '#5a8078',
      fontWeight: 700,
      marginBottom: 0
    }
  }, t('header.weekLabel')), React.createElement("div", {
    style: {
      fontSize: 14,
      fontWeight: 800,
      color: '#1a4838',
      lineHeight: 1.1
    }
  }, t('header.weekValue')), React.createElement("div", {
    className: "ring-label"
  }, t('header.showedUp')));
}
function PH({
  msg,
  sub,
  pct
}) {
  return React.createElement("div", {
    className: "panda-header"
  }, React.createElement("div", {
    className: "ai-banner"
  }, React.createElement("div", {
    className: "ai-inner"
  }, React.createElement("strong", null, msg || t('header.defaultMsg')), React.createElement("span", null, sub || t('header.defaultSub')))), React.createElement(Ring, {
    pct: pct || 75
  }));
}
const DevCtx = createContext('ios');
function AppLogic({
  devId
}) {
  useLang();
  const platform = useContext(DevCtx);
  const [st, setSt] = useState(null);
  const [session, setSession] = useState(null);
  const [passwordRecovery, setPasswordRecovery] = useState(YT_RECOVERY_RETURN);
  const [recoveryUserId, setRecoveryUserId] = useState(null);
  const [authChecked, setAuthChecked] = useState(false);
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState('');
  const [authNotice, setAuthNotice] = useState('');
  const [awaitingConfirmationEmail, setAwaitingConfirmationEmail] = useState(null);
  const authBusyRef = useRef(false);
  const [tab, setTab] = useState('home');
  const [showRep, setShowRep] = useState(false);
  useEffect(() => {
    if (showRep) window.YT_NATIVE_STORAGE.holdPending();
  }, [showRep]);
  const [postAfter, setPostAfter] = useState(false);
  const [snsRefresh, setSnsRefresh] = useState(0);
  const [praise, setPraise] = useState(null);
  const [aiLoad, setAiLoad] = useState(false);
  const [toast, setToast] = useState(null);
  const [reward, setReward] = useState(null);
  const [roomJump, setRoomJump] = useState(0);
  const [snsUser, setSnsUser] = useState(null);
  const [forceAuthScreen, setForceAuthScreen] = useState(false);
  const [showWelcomeGate, setShowWelcomeGate] = useState(() => {
    try {
      ['yurutore_welcome_seen_v8_food', 'yurutore_welcome_seen_v9_food', 'yurutore_welcome_seen_v10_food', 'yurutore_welcome_seen_v12_gate'].forEach(k => localStorage.removeItem(k));
      const force = location.hash === '#welcome' || location.search.includes('welcome=1');
      if (force) {
        sessionStorage.removeItem('yurutore_welcome_seen_v13');
        return true;
      }
      return sessionStorage.getItem('yurutore_welcome_seen_v13') !== '1';
    } catch (e) {
      return true;
    }
  });
  useEffect(() => {
    let alive = true;
    if (!supabaseClient) {
      setSt(DEF);
      setAuthChecked(true);
      return;
    }
    supabaseClient.auth.getSession().then(({
      data
    }) => {
      if (!alive) return;
      const next = data && data.session || null;
      if (next && ytRecoveryPending(next.user.id)) {
        setPasswordRecovery(true);
        setRecoveryUserId(next.user.id);
      }
      setSession(next);
      if (data && data.session) cleanAuthUrl();
    }).catch(() => {}).finally(() => {
      if (alive) setAuthChecked(true);
    });
    const {
      data: {
        subscription
      }
    } = supabaseClient.auth.onAuthStateChange((_event, nextSession) => {
      if (!alive) return;
      if (_event === 'PASSWORD_RECOVERY') {
        setRecoveryUserId(nextSession && nextSession.user && nextSession.user.id);
        ytRecoveryRemember(nextSession && nextSession.user && nextSession.user.id);
        setPasswordRecovery(true);
      } else if (_event === 'SIGNED_OUT') {
        setRecoveryUserId(null);
        ytRecoveryRemember(null);
      }
      avatarResetCache(nextSession && nextSession.user && nextSession.user.id);
      setSession(nextSession || null);
      setAuthChecked(true);
      if (nextSession) cleanAuthUrl();
    });
    return () => {
      alive = false;
      subscription && subscription.unsubscribe();
    };
  }, []);
  useEffect(() => {
    if (!authChecked) return;
    const u = session && session.user || null;
    const userId = u && u.id || 'guest';
    loadSt(devId, userId).then(saved => {
      const today = tk();
      const firstOpenToday = saved.lastOpen !== today;
      let next = {
        ...saved,
        auth: userId,
        lastOpen: today,
        visits: (saved.visits || 0) + (firstOpenToday ? 1 : 0)
      };
      const nu = next.user;
      if (u && (!nu || !next.onboard || nu.ytGuess)) {
        next = {
          ...next,
          user: {
            ...(nu || {}),
            name: (nu && nu.name || t('sns.friend')).slice(0, 20),
            avatar: nu && nu.avatar || null,
            avatarUrl: nu && nu.avatarUrl || null,
            ytGuess: nu && nu.ytGuess || true
          },
          onboard: true
        };
        const seq = ++YT_PROFILE_READ;
        ytLoadOwnProfile(userId).then(p => {
          if (p && seq === YT_PROFILE_READ) setSt(s => s && s.auth === userId && s.user && s.user.ytGuess ? {
            ...s,
            user: ytMergeOwnProfile(s.user, p.row)
          } : s);
        });
      }
      setSt(next);
    });
  }, [authChecked, session?.user?.id, devId]);
  useEffect(() => {
    if (session && session.user) setForceAuthScreen(false);
  }, [session && session.user && session.user.id]);
  useEffect(() => {
    const userId = session?.user?.id || 'guest';
    if (st) saveSt(devId, userId, {
      ...st,
      auth: userId
    });
  }, [st, devId, session?.user?.id]);
  useEffect(() => {
    const userId = session?.user?.id || 'guest';
    if (st && authChecked && st.auth === userId) room30Furniture(st, calcStreak(st.reports || []), true);
  }, [st, authChecked, session?.user?.id]);
  if (!st || !authChecked) return React.createElement("div", {
    style: {
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      height: '100%',
      color: '#4DB89E',
      fontSize: 13
    }
  }, t('msg.loading'));
  if (passwordRecovery) return React.createElement(PasswordRecoveryScreen, {
    session: session?.user?.id === recoveryUserId ? session : null,
    onDone: () => {
      ytRecoveryRemember(null);
      setPasswordRecovery(false);
    }
  });
  const showToast = m => {
    setToast(m);
    setTimeout(() => setToast(cur => cur === m ? null : cur), 1900);
  };
  const publishToSns = async report => {
    if (!report) return false;
    const uid = st.auth;
    if (!uid || uid === 'guest') {
      showToast(t('sns.guestOnly'));
      return false;
    }
    if (snsCooldownLeft('post') > 0) {
      showToast(t('safety.tooFastPost'));
      return false;
    }
    const rkey = report.id ? uid + ':' + report.id : null;
    if (rkey && SNS_REPORT_POSTED.has(rkey)) {
      showToast(t('sns.alreadyPosted'));
      return false;
    }
    if (rkey && SNS_REPORT_POSTING.has(rkey)) return false;
    if (rkey) SNS_REPORT_POSTING.add(rkey);
    try {
      const act = ACTS.find(a => a.id === report.aid);
      const body = report.note && report.note.trim() || snsAutoPostBody(act);
      let imageBlob = null;
      if (report.photo && report.photo.dataUrl) {
        try {
          imageBlob = (await snsPrepareImageFromDataUrl(report.photo.dataUrl)).blob;
        } catch (e) {
          showToast(t('sns.photoUploadErr'));
          return false;
        }
      }
      const r = await snsCreatePost(uid, {
        body,
        activityType: report.aid,
        imageBlob
      }, st.user);
      if (r.error) {
        showToast(r.error);
        return false;
      }
      snsMarkSent('post');
      if (rkey) SNS_REPORT_POSTED.add(rkey);
      setSnsRefresh(Date.now());
      return true;
    } finally {
      if (rkey) SNS_REPORT_POSTING.delete(rkey);
    }
  };
  const handleLogin = async (email, pass) => {
    if (authBusyRef.current) return {
      success: false
    };
    setAuthError('');
    setAuthNotice('');
    const validationError = validateAuthInput(email, pass, 'login');
    if (validationError) {
      setAuthError(validationError);
      return {
        success: false
      };
    }
    if (!supabaseClient) {
      setAuthError(t('msg.serverFail'));
      return {
        success: false
      };
    }
    try {
      authBusyRef.current = true;
      setAuthLoading(true);
      const {
        data,
        error
      } = await supabaseClient.auth.signInWithPassword({
        email: email.trim(),
        password: pass
      });
      if (error) throw error;
      return {
        success: true,
        session: data.session
      };
    } catch (error) {
      setAuthError(t('msg.loginFailed'));
      return {
        success: false
      };
    } finally {
      authBusyRef.current = false;
      setAuthLoading(false);
    }
  };
  const handleRegister = async (email, pass) => {
    if (authBusyRef.current) return {
      success: false
    };
    setAuthError('');
    setAuthNotice('');
    const validationError = validateAuthInput(email, pass, 'signup');
    if (validationError) {
      setAuthError(validationError);
      return {
        success: false
      };
    }
    if (!supabaseClient) {
      setAuthError(t('msg.serverFail'));
      return {
        success: false
      };
    }
    try {
      authBusyRef.current = true;
      setAuthLoading(true);
      const {
        data,
        error
      } = await supabaseClient.auth.signUp({
        email: email.trim(),
        password: pass,
        options: {
          emailRedirectTo: location.origin + location.pathname
        }
      });
      if (error) throw error;
      const needsConfirmation = !data.session;
      if (needsConfirmation) {
        setAwaitingConfirmationEmail(email.trim());
      } else {
        setAuthNotice(t('msg.signupOk'));
      }
      return {
        success: true,
        needsConfirmation
      };
    } catch (error) {
      const msg = error && error.message || '';
      setAuthError(msg.includes('already') ? t('msg.alreadyRegistered') : t('msg.signupFailed'));
      return {
        success: false
      };
    } finally {
      authBusyRef.current = false;
      setAuthLoading(false);
    }
  };
  const handleResendConfirmation = async email => {
    if (authBusyRef.current) return;
    setAuthError('');
    setAuthNotice('');
    if (!supabaseClient || !email) return;
    try {
      authBusyRef.current = true;
      setAuthLoading(true);
      const {
        error
      } = await supabaseClient.auth.resend({
        type: 'signup',
        email
      });
      if (error) throw error;
      setAuthNotice(t('msg.resendOk'));
    } catch (error) {
      setAuthError(t('msg.resendFail'));
    } finally {
      authBusyRef.current = false;
      setAuthLoading(false);
    }
  };
  const handlePasswordReset = async email => {
    if (authBusyRef.current) return {
      success: false
    };
    setAuthError('');
    setAuthNotice('');
    const e = String(email || '').trim();
    if (!e) {
      setAuthError(t('msg.emailRequired'));
      return {
        success: false
      };
    }
    if (!isValidEmail(e)) {
      setAuthError(t('msg.emailInvalid'));
      return {
        success: false
      };
    }
    if (!supabaseClient) {
      setAuthError(t('msg.serverFail'));
      return {
        success: false
      };
    }
    try {
      authBusyRef.current = true;
      setAuthLoading(true);
      const {
        error
      } = await supabaseClient.auth.resetPasswordForEmail(e, {
        redirectTo: authRedirectTo()
      });
      if (error) throw error;
      setAuthNotice(t('msg.resetSent'));
      return {
        success: true
      };
    } catch (error) {
      setAuthError(t('msg.resetFail'));
      return {
        success: false
      };
    } finally {
      authBusyRef.current = false;
      setAuthLoading(false);
    }
  };
  const handleGoogleLogin = async provider => {
    if (!window.YT_NATIVE.oauthEnabled) return;
    if (authBusyRef.current) return;
    setAuthError('');
    if (!supabaseClient) {
      setAuthError(t('msg.serverFail'));
      return;
    }
    try {
      authBusyRef.current = true;
      setAuthLoading(true);
      const {
        error
      } = await window.YT_NATIVE.oauthSignIn(provider === 'apple' ? 'apple' : 'google');
      if (error) throw error;
    } catch (error) {
      setAuthError(provider === 'apple' ? window.YT_NATIVE.text('appleFailed') : t('msg.googleConfig'));
    } finally {
      authBusyRef.current = false;
      setAuthLoading(false);
    }
  };
  const handleLogout = async () => {
    try {
      if (supabaseClient) await supabaseClient.auth.signOut();
    } catch (e) {}
    setSession(null);
    setAwaitingConfirmationEmail(null);
    setAuthError('');
    setAuthNotice('');
    setTab('home');
    setPraise(null);
    setSnsUser(null);
    setShowRep(false);
    setSt({
      ...DEF,
      auth: 'guest'
    });
    setForceAuthScreen(true);
    try {
      sessionStorage.removeItem('yurutore_welcome_seen_v13');
    } catch (e) {}
    setShowWelcomeGate(true);
  };
  const handleDeleteAccount = async () => {
    const uid = session && session.user && session.user.id || null;
    if (!uid) return {
      ok: false,
      error: t('legal.delNeedLogin')
    };
    const r = await ytDeleteAccount(uid);
    if (r.error) return {
      ok: false,
      error: r.error
    };
    try {
      if (supabaseClient) await supabaseClient.auth.signOut();
    } catch (e) {}
    ytClearLocalDataForUser(uid);
    setSession(null);
    setAwaitingConfirmationEmail(null);
    setAuthError('');
    setAuthNotice('');
    setTab('home');
    setPraise(null);
    setSnsUser(null);
    setShowRep(false);
    setSt({
      ...DEF,
      auth: 'guest'
    });
    setForceAuthScreen(true);
    setShowWelcomeGate(true);
    if (r.pending) setAuthNotice(t('legal.delPending'));else if (r.done) setAuthNotice(t('legal.delDone'));
    return {
      ok: true
    };
  };
  const startGuestTrial = () => {
    if (session && session.user) {
      closeWelcomeGate();
      return;
    }
    try {
      sessionStorage.setItem('yurutore_welcome_seen_v13', '1');
    } catch (e) {}
    if (st && st.auth === 'guest') ytResetGuestRoomIfFresh(st);
    setForceAuthScreen(false);
    setShowWelcomeGate(false);
    setSt(s => {
      const g = s && s.auth === 'guest' ? s : {
        ...DEF,
        auth: 'guest'
      };
      return {
        ...g,
        user: g.user && g.onboard ? g.user : {
          name: t('sns.friend').slice(0, 20),
          bio: '',
          email: ''
        },
        onboard: true
      };
    });
    showToast(t('welcome.trialLater'));
  };
  const closeWelcomeGate = () => {
    try {
      sessionStorage.setItem('yurutore_welcome_seen_v13', '1');
    } catch (e) {}
    ;
    setShowWelcomeGate(false);
  };
  const isEmailProviderUser = session?.user?.app_metadata?.provider === 'email' || (session?.user?.app_metadata?.providers || []).includes('email');
  const needsEmailVerification = !!session && isEmailProviderUser && !session.user.email_confirmed_at;
  if (awaitingConfirmationEmail || needsEmailVerification) {
    const pendingEmail = awaitingConfirmationEmail || session?.user?.email;
    return React.createElement(ConfirmEmailScreen, {
      email: pendingEmail,
      loading: authLoading,
      error: authError,
      notice: authNotice,
      onResend: () => handleResendConfirmation(pendingEmail),
      onBackToLogin: async () => {
        setAuthError('');
        setAuthNotice('');
        if (session && supabaseClient) await supabaseClient.auth.signOut();
        setSession(null);
        setAwaitingConfirmationEmail(null);
      }
    });
  }
  const isSignedIn = !!(session && session.user);
  const hasProfile = !!(st.user && st.onboard);
  const isGuestTrial = !isSignedIn && !forceAuthScreen && hasProfile;
  const showAuthFlow = !isSignedIn && !isGuestTrial;
  const welcomeForced = (() => {
    try {
      return location.hash === '#welcome' || location.search.includes('welcome=1');
    } catch (e) {
      return false;
    }
  })();
  if (showAuthFlow || welcomeForced) {
    if (showWelcomeGate) return React.createElement(WelcomeGate, {
      onTrial: startGuestTrial,
      onContinue: closeWelcomeGate,
      onLogin: handleLogin,
      onRegister: handleRegister,
      onGoogleLogin: window.YT_NATIVE.oauthEnabled ? handleGoogleLogin : undefined,
      onResetPassword: handlePasswordReset,
      authLoading: authLoading,
      authError: authError,
      authNotice: authNotice
    });
    if (showAuthFlow) return React.createElement(RegisterScreen, {
      onTrial: startGuestTrial,
      onDone: u => {
        if (!isSignedIn) ytResetGuestRoomIfFresh(st);
        setForceAuthScreen(false);
        setSt(s => ({
          ...s,
          user: u,
          onboard: true
        }));
      },
      onLogin: handleLogin,
      onRegister: handleRegister,
      onGoogleLogin: window.YT_NATIVE.oauthEnabled ? handleGoogleLogin : undefined,
      onResetPassword: handlePasswordReset,
      authLoading: authLoading,
      authError: authError,
      authNotice: authNotice,
      hasSession: !!session
    });
  }
  if (isSignedIn && !hasProfile) return React.createElement("div", {
    style: {
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      height: '100%',
      color: '#4DB89E',
      fontSize: 13
    }
  }, t('msg.loading'));
  if (praise) return React.createElement(PraiseScreen, {
    praise: praise,
    state: st,
    onHome: () => {
      setPraise(null);
      setTab('home');
    },
    onTL: () => {
      const rep = (st.reports || []).find(r => r.id === praise.reportId);
      setSt(s => ({
        ...s,
        posted: [...(s.posted || []), praise.reportId]
      }));
      setPraise(null);
      setTab('timeline');
      if (rep && rep.photo && st.auth && st.auth !== 'guest') showToast(t('sns.posting'));
      publishToSns(rep).then(ok => {
        if (ok) showToast(t('sns.postedTL'));
      });
    },
    onRoom: () => {
      setPraise(null);
      setTab('home');
      setRoomJump(Date.now());
    }
  });
  const submitRep = async ytArgs => {
    const ytPending = window.YT_NATIVE_STORAGE.pendingRecord(ytArgs);
    return ytSubmitRep(ytArgs, ytPending ? {
      ...st,
      reports: st.reports.filter(x => x.id !== ytPending.id)
    } : st, ytPending);
  };
  const ytSubmitRep = async ({
    aid,
    note,
    photo
  }, st, ytPending) => {
    const ts = Date.now();
    const nr = {
      id: 'r' + ts,
      aid,
      note,
      photo: photo || null,
      ts,
      fc: 1
    };
    const nrs = [...st.reports, nr];
    const isFirst = st.reports.length === 0;
    const lastTs = st.reports.length ? st.reports[st.reports.length - 1].ts : ts;
    const ds = isFirst ? 0 : dSince(lastTs);
    const oldStreak = calcStreak(st.reports);
    const streak = calcStreak(nrs);
    const willPost = postAfter;
    const newReward = rewardInfo({
      ...st,
      reports: nrs
    }, streak);
    const oldReward = rewardInfo(st, oldStreak);
    let roomNew = [];
    try {
      const beforeIds = room30Items(st, oldStreak).filter(i => i.ok).map(i => i.id);
      const afterItems = room30Items({
        ...st,
        reports: nrs
      }, streak).filter(i => i.ok);
      roomNew = afterItems.filter(i => beforeIds.indexOf(i.id) < 0 && roomFurnVisible(i.id)).map(i => ({
        id: i.id,
        icon: i.icon,
        name: i.name,
        name_en: i.name_en
      }));
    } catch (e) {
      roomNew = [];
    }
    const isComebackRep = !isFirst && ds >= 3;
    const reaction = pickPanjiroReaction({
      aid,
      streak,
      ds,
      isComeback: isComebackRep
    });
    const memory = pjMemoryLine({
      prevReports: st.reports,
      aid,
      ds: isFirst ? 0 : ds
    });
    setSt(s => {
      const base = ytPending ? s.reports.filter(x => x.id !== ytPending.id) : s.reports;
      return {
        ...s,
        reports: [...base, nr],
        ...(willPost ? {
          posted: [...(s.posted || []).filter(id => !ytPending || id !== ytPending.id), nr.id]
        } : {})
      };
    });
    if (!(await window.YT_NATIVE_STORAGE.whenSaved('yurutore-v6-'))) {
      window.YT_NATIVE_STORAGE.markPending(nr);
      setShowRep(false);
      setPostAfter(false);
      return;
    }
    const snsPostPromise = willPost ? publishToSns(nr) : null;
    trackEvent('exercise_recorded');
    setShowRep(false);
    setPostAfter(false);
    setAiLoad(true);
    if (willPost) {
      setTab('timeline');
    } else {
      setTab('home');
    }
    if (willPost && photo && st.auth && st.auth !== 'guest') showToast(t('sns.posting'));
    const msg = await genPraise({
      aid,
      streak,
      ds,
      note
    });
    setAiLoad(false);
    if (newReward.rank !== oldReward.rank || streak === 7 || streak === 30 || streak === 100) {
      setReward({
        ...newReward,
        streak,
        total: nrs.length
      });
    }
    if (willPost) {
      const posted = await snsPostPromise;
      if (posted) showToast(t('sns.postedTL'));
    } else {
      setPraise({
        msg,
        aid,
        streak,
        ds,
        reportId: nr.id,
        reaction,
        memory,
        roomNew
      });
    }
  };
  const toggleReaction = (id, key) => setSt(s => ({
    ...s,
    reactions: {
      ...s.reactions,
      [id]: s.reactions?.[id] === key ? null : key
    },
    likes: {
      ...s.likes,
      [id]: key === 'panda' ? s.reactions?.[id] !== key : !!s.likes?.[id]
    }
  }));
  const addCmt = (id, txt) => {
    if (!txt.trim()) return;
    setSt(s => ({
      ...s,
      myComments: {
        ...s.myComments,
        [id]: [...(s.myComments[id] || []), {
          txt,
          ts: Date.now()
        }]
      }
    }));
    showToast(t('sns.cheered'));
  };
  const streak = calcStreak(st.reports);
  const pct = Math.min(100, Math.max(5, Math.round(streak / 30 * 100)));
  return React.createElement(React.Fragment, null, React.createElement("div", {
    className: `screen ${platform === 'android' ? 'android' : ''}`
  }, tab === 'home' && React.createElement(HomeScreen, {
    state: st,
    setState: setSt,
    streak: streak,
    pct: pct,
    aiLoad: aiLoad,
    onOpenReport: () => setShowRep(true),
    openRoomSignal: roomJump,
    onRoomOpened: () => setRoomJump(0)
  }), tab === 'timeline' && React.createElement(TimelineScreen, {
    state: st,
    setState: setSt,
    showToast: showToast,
    refreshSignal: snsRefresh,
    onOpenReport: post => {
      setPostAfter(!!post);
      setShowRep(true);
    },
    onOpenUser: id => setSnsUser(id)
  }), tab === 'weekly' && React.createElement(WeeklyScreen, {
    state: st,
    streak: streak,
    pct: pct
  }), tab === 'profile' && React.createElement(ProfileScreen, {
    state: st,
    setState: setSt,
    showToast: showToast,
    onLogout: handleLogout,
    onDeleteAccount: handleDeleteAccount
  }), toast && React.createElement("div", {
    className: "toast"
  }, toast), snsUser && React.createElement(SnsUserScreen, {
    userId: snsUser,
    state: st,
    showToast: showToast,
    onOpenUser: id => setSnsUser(id),
    onClose: () => setSnsUser(null)
  })), React.createElement("nav", {
    className: "nav"
  }, React.createElement("button", {
    className: `nav-btn${tab === 'home' ? ' active' : ''}`,
    onClick: () => setTab('home')
  }, React.createElement("span", {
    className: "nav-icon"
  }, "\uD83C\uDFE0"), React.createElement("span", null, t('nav.home'))), React.createElement("button", {
    className: `nav-btn${tab === 'timeline' ? ' active' : ''}`,
    onClick: () => setTab('timeline')
  }, React.createElement("span", {
    className: "nav-icon"
  }, "\uD83D\uDCAC"), React.createElement("span", null, t('nav.community'))), React.createElement("div", {
    className: "fab-wrap"
  }, React.createElement("button", {
    className: "fab",
    onClick: () => setShowRep(true)
  }, "\uFF0B"), React.createElement("span", {
    className: "fab-label"
  }, t('nav.record'))), React.createElement("button", {
    className: `nav-btn${tab === 'weekly' ? ' active' : ''}`,
    onClick: () => setTab('weekly')
  }, React.createElement("span", {
    className: "nav-icon"
  }, "\uD83D\uDCCA"), React.createElement("span", null, t('nav.weekly'))), React.createElement("button", {
    className: `nav-btn${tab === 'profile' ? ' active' : ''}`,
    onClick: () => setTab('profile')
  }, React.createElement("span", {
    className: "nav-icon"
  }, "\uD83D\uDC64"), React.createElement("span", null, t('nav.profile')))), reward && React.createElement(RewardPopup, {
    reward: reward,
    onClose: () => setReward(null)
  }), showRep && React.createElement("div", {
    className: "overlay",
    onClick: () => {
      setShowRep(false);
      setPostAfter(false);
    }
  }, React.createElement(ReportSheet, {
    onClose: () => {
      setShowRep(false);
      setPostAfter(false);
    },
    onSubmit: submitRep,
    postMode: postAfter
  })));
}
function ConfirmEmailScreen({
  email,
  loading,
  error,
  notice,
  onResend,
  onBackToLogin
}) {
  return React.createElement("div", {
    className: "welcome-screen auth-entry-screen"
  }, React.createElement("div", {
    className: "welcome-bg-orb orb-one"
  }), React.createElement("div", {
    className: "welcome-bg-orb orb-two"
  }), React.createElement("div", {
    className: "auth-entry-card fade-up"
  }, React.createElement("div", {
    className: "welcome-badge"
  }, t('confirm.badge')), React.createElement("div", {
    className: "auth-panda"
  }, "\uD83D\uDC3C\uD83D\uDCE9"), React.createElement("h1", null, t('confirm.title')), React.createElement("p", null, email ? React.createElement(React.Fragment, null, t('confirm.to', {
    email
  }), React.createElement("br", null)) : null, t('confirm.body')), (error || notice) && React.createElement("div", {
    className: `auth-entry-msg ${error ? 'err' : ''}`
  }, error || notice), React.createElement("button", {
    className: "welcome-main-btn",
    disabled: loading,
    onClick: onResend
  }, loading ? t('common.sending') : t('confirm.resend')), React.createElement("button", {
    className: "welcome-sub-btn",
    onClick: onBackToLogin
  }, t('confirm.back')), React.createElement("div", {
    style: {
      textAlign: 'center',
      marginTop: 14,
      fontSize: 11,
      color: '#90a8a0',
      lineHeight: 1.7,
      background: '#f0faf8',
      borderRadius: 12,
      padding: '10px 14px'
    }
  }, t('confirm.spam'))));
}
function AgeConfirmRow({
  checked,
  onChange
}) {
  return React.createElement("label", {
    style: {
      display: 'flex',
      alignItems: 'flex-start',
      gap: 9,
      cursor: 'pointer',
      margin: '2px 0 10px',
      fontSize: 12,
      color: '#5a7a72',
      lineHeight: 1.65
    }
  }, React.createElement("input", {
    type: "checkbox",
    checked: !!checked,
    onChange: e => onChange(e.target.checked),
    style: {
      width: 17,
      height: 17,
      marginTop: 1,
      accentColor: '#4DB89E',
      flexShrink: 0,
      cursor: 'pointer'
    }
  }), React.createElement("span", null, t('legal.age13')));
}
function LegalConsentNote() {
  const a = {
    color: '#2f8a72',
    fontWeight: 700,
    textDecoration: 'underline'
  };
  return React.createElement("div", {
    style: {
      fontSize: 11,
      color: '#7aada0',
      lineHeight: 1.75,
      margin: '0 0 12px'
    }
  }, t('legal.agreePre'), React.createElement("a", {
    href: LEGAL_URLS.terms,
    target: "_blank",
    rel: "noopener noreferrer",
    style: a
  }, t('legal.terms')), t('legal.agreeMid'), React.createElement("a", {
    href: LEGAL_URLS.privacy,
    target: "_blank",
    rel: "noopener noreferrer",
    style: a
  }, t('legal.privacy')), t('legal.agreeSuf'));
}
function LangSwitch({
  compact
}) {
  const lang = useLang();
  return React.createElement("div", {
    className: 'lang-switch' + (compact ? ' compact' : ''),
    role: "group",
    "aria-label": t('lang.switchAria')
  }, React.createElement("button", {
    type: "button",
    className: lang === 'ja' ? 'on' : '',
    onClick: () => ytSetLang('ja'),
    lang: "ja"
  }, "\u65E5\u672C\u8A9E"), React.createElement("span", {
    className: "lang-sep",
    "aria-hidden": "true"
  }, "|"), React.createElement("button", {
    type: "button",
    className: lang === 'en' ? 'on' : '',
    onClick: () => ytSetLang('en'),
    lang: "en"
  }, "English"));
}
function PasswordRecoveryScreen({
  session,
  onDone
}) {
  const ja = ytGetLang() === 'ja';
  const [password, setPassword] = useState(''),
    [confirm, setConfirm] = useState('');
  const [busy, setBusy] = useState(false),
    [error, setError] = useState(''),
    [saved, setSaved] = useState(false);
  const lock = useRef(false);
  const text = (j, e) => ja ? j : e;
  const submit = async e => {
    e.preventDefault();
    if (lock.current) return;
    setError('');
    if (!session || !session.user || !supabaseClient) {
      setError(text('リンクが無効か期限切れです。再設定メールを送り直してください。', 'This link is invalid or expired. Request another reset email.'));
      return;
    }
    if (password.length < 8) {
      setError(text('パスワードは8文字以上で入力してください。', 'Use at least 8 characters.'));
      return;
    }
    if (password !== confirm) {
      setError(text('確認用パスワードが一致しません。', 'Passwords do not match.'));
      return;
    }
    lock.current = true;
    setBusy(true);
    try {
      const {
        error
      } = await supabaseClient.auth.updateUser({
        password
      });
      if (error) throw error;
      setPassword('');
      setConfirm('');
      setSaved(true);
      ytRecoveryRemember(null);
    } catch (e) {
      setError(text('保存できませんでした。通信状態やリンクの期限を確認し、もう一度お試しください。', 'Could not save. Check your connection and link expiry, then try again.'));
    } finally {
      lock.current = false;
      setBusy(false);
    }
  };
  return React.createElement("div", {
    style: {
      padding: 24,
      maxWidth: 420,
      margin: 'auto',
      width: '100%',
      boxSizing: 'border-box'
    }
  }, React.createElement("h1", {
    style: {
      fontSize: 22
    }
  }, text('パスワードを再設定', 'Reset your password')), saved ? React.createElement(React.Fragment, null, React.createElement("p", {
    role: "status"
  }, text('新しいパスワードを保存しました。', 'Your new password has been saved.')), React.createElement("button", {
    className: "btn",
    onClick: onDone
  }, text('続ける', 'Continue'))) : !session?.user ? React.createElement(React.Fragment, null, React.createElement("p", {
    role: "alert"
  }, text('リンクが無効か期限切れです。再設定メールを送り直してください。', 'This link is invalid or expired. Request another reset email.')), React.createElement("button", {
    className: "btn",
    onClick: onDone
  }, text('戻る', 'Back'))) : React.createElement("form", {
    onSubmit: submit
  }, React.createElement("label", {
    className: "lbl",
    htmlFor: "recovery-password"
  }, text('新しいパスワード', 'New password')), React.createElement("input", {
    id: "recovery-password",
    className: "field",
    type: "password",
    autoComplete: "new-password",
    minLength: 8,
    required: true,
    value: password,
    onChange: e => setPassword(e.target.value),
    disabled: busy
  }), React.createElement("label", {
    className: "lbl",
    htmlFor: "recovery-confirm"
  }, text('新しいパスワード（確認）', 'Confirm new password')), React.createElement("input", {
    id: "recovery-confirm",
    className: "field",
    type: "password",
    autoComplete: "new-password",
    minLength: 8,
    required: true,
    value: confirm,
    onChange: e => setConfirm(e.target.value),
    disabled: busy
  }), error && React.createElement("p", {
    role: "alert"
  }, error), React.createElement("button", {
    className: "btn",
    type: "submit",
    disabled: busy
  }, text(busy ? '保存中…' : 'パスワードを保存', busy ? 'Saving…' : 'Save password'))));
}
function WelcomeGate({
  onContinue,
  onTrial,
  onLogin,
  onRegister,
  onGoogleLogin,
  onResetPassword,
  authLoading,
  authError,
  authNotice
}) {
  const [step, setStep] = useState(0);
  const [mode, setMode] = useState('register');
  const [email, setEmail] = useState('');
  const [pass, setPass] = useState('');
  const [localNotice, setLocalNotice] = useState('');
  const [localError, setLocalError] = useState('');
  const [resetMode, setResetMode] = useState(false);
  const [resetEmail, setResetEmail] = useState('');
  const [age13, setAge13] = useState(false);
  const tutorial = [{
    tag: t('welcome.s1tag'),
    icon: '😊',
    title: t('welcome.s1title'),
    text: t('welcome.s1text')
  }, {
    tag: t('welcome.s2tag'),
    icon: '🎯',
    title: t('welcome.s2title'),
    text: t('welcome.s2text')
  }, {
    tag: t('welcome.s3tag'),
    icon: '🏠',
    title: t('welcome.s3title'),
    text: t('welcome.s3text')
  }];
  const pandaSrc = './welcome_panda_food_clean.png';
  const heroSrc = './assets/welcome/welcome_panjiro_v2.webp';
  const heroFallback = './assets/welcome/welcome_panjiro_v2.png';
  if (step === 0) {
    return React.createElement("div", {
      className: "yg8-welcome"
    }, React.createElement("div", {
      className: "yg8-image-wrap"
    }, React.createElement("img", {
      className: "yg8-main-img",
      src: heroSrc,
      onError: e => {
        e.currentTarget.onerror = null;
        e.currentTarget.src = heroFallback;
      },
      alt: t('alt.welcomeHero')
    })), React.createElement("div", {
      className: "yg8-panel"
    }, React.createElement("div", {
      className: "yg8-mini-badge"
    }, t('brand.badge')), React.createElement("h1", {
      className: "yg8-sr-only"
    }, t('welcome.srTitle')), React.createElement("p", null, t('welcome.lead')), authNotice && React.createElement("div", {
      className: "auth-entry-msg"
    }, authNotice), React.createElement("button", {
      className: "yg8-primary",
      onClick: () => setStep(1)
    }, t('welcome.ctaStart')), React.createElement("button", {
      className: "yg8-secondary",
      onClick: onTrial || onContinue
    }, t('welcome.ctaTrial')), React.createElement("button", {
      className: "yg8-linkbtn",
      onClick: () => setStep(4)
    }, t('welcome.ctaLogin')), React.createElement(LangSwitch, null)));
  }
  if (step >= 1 && step <= 3) {
    const c = tutorial[step - 1];
    return React.createElement("div", {
      className: "yg8-welcome yg8-tutorial"
    }, React.createElement("div", {
      className: "yg8-tutorial-img-wrap"
    }, React.createElement("img", {
      className: "yg8-tutorial-img",
      src: pandaSrc,
      onError: e => {
        e.currentTarget.onerror = null;
        e.currentTarget.src = './images/welcome_panda_food_clean.png';
      },
      alt: t('welcome.imgAlt')
    })), React.createElement("div", {
      className: "yg8-panel yg8-card"
    }, React.createElement("div", {
      className: "yg8-step"
    }, c.tag), React.createElement("div", {
      className: "yg8-icon"
    }, c.icon), React.createElement("h1", null, c.title), React.createElement("p", null, c.text), React.createElement("div", {
      className: "yg8-dots"
    }, tutorial.map((_, i) => React.createElement("span", {
      key: i,
      className: i === step - 1 ? 'active' : ''
    }))), React.createElement("button", {
      className: "yg8-primary",
      onClick: () => step < 3 ? setStep(step + 1) : setStep(4)
    }, step < 3 ? t('common.next') : t('welcome.toRegister')), React.createElement("button", {
      className: "yg8-secondary",
      onClick: onTrial || onContinue
    }, t('welcome.ctaTrial')), React.createElement("button", {
      className: "yg8-linkbtn",
      onClick: () => setStep(step - 1)
    }, t('common.back'))));
  }
  if (resetMode) {
    return React.createElement("div", {
      className: "yg8-welcome yg8-auth"
    }, React.createElement("div", {
      className: "yg8-auth-visual"
    }, React.createElement("img", {
      src: pandaSrc,
      onError: e => {
        e.currentTarget.onerror = null;
        e.currentTarget.src = './images/welcome_panda_food_clean.png';
      },
      alt: t('welcome.imgAlt')
    })), React.createElement("div", {
      className: "yg8-panel yg8-auth-panel"
    }, React.createElement("div", {
      className: "yg8-mini-badge"
    }, t('auth.resetBadge')), React.createElement("h1", null, t('auth.resetTitle')), React.createElement("p", null, t('auth.resetLead')), React.createElement("label", {
      className: "lbl"
    }, t('auth.email')), React.createElement("input", {
      className: "field",
      placeholder: "example@email.com",
      value: resetEmail,
      onChange: e => setResetEmail(e.target.value),
      autoCapitalize: "none"
    }), (authError || authNotice) && React.createElement("div", {
      className: `auth-entry-msg ${authError ? 'err' : ''}`
    }, authError || authNotice), React.createElement("button", {
      className: "yg8-primary",
      disabled: authLoading,
      onClick: async () => {
        if (onResetPassword) await onResetPassword(resetEmail);
      }
    }, authLoading ? t('common.sending') : t('auth.sendReset')), React.createElement("button", {
      className: "yg8-linkbtn",
      onClick: () => setResetMode(false)
    }, t('auth.backToLogin'))));
  }
  return React.createElement("div", {
    className: "yg8-welcome yg8-auth"
  }, React.createElement("div", {
    className: "yg8-auth-visual"
  }, React.createElement("img", {
    src: pandaSrc,
    onError: e => {
      e.currentTarget.onerror = null;
      e.currentTarget.src = './images/welcome_panda_food_clean.png';
    },
    alt: t('welcome.imgAlt')
  })), React.createElement("div", {
    className: "yg8-panel yg8-auth-panel"
  }, React.createElement("div", {
    className: "yg8-mini-badge"
  }, "START"), React.createElement("h1", null, t('auth.title')), React.createElement("p", null, t('auth.leadGate')), React.createElement("div", {
    className: "yg8-auth-mode"
  }, React.createElement("button", {
    className: mode === 'register' ? 'sel' : '',
    onClick: () => {
      setMode('register');
      setLocalError('');
    }
  }, t('auth.tabRegister')), React.createElement("button", {
    className: mode === 'login' ? 'sel' : '',
    onClick: () => {
      setMode('login');
      setLocalError('');
    }
  }, t('auth.tabLogin'))), React.createElement("label", {
    className: "lbl"
  }, t('auth.email')), React.createElement("input", {
    className: "field",
    placeholder: "example@email.com",
    value: email,
    onChange: e => setEmail(e.target.value),
    autoCapitalize: "none"
  }), React.createElement("label", {
    className: "lbl"
  }, t('auth.password')), React.createElement("input", {
    className: "field",
    type: "password",
    placeholder: t(mode === 'login' ? 'auth.passwordPhLogin' : 'auth.passwordPh'),
    value: pass,
    onChange: e => setPass(e.target.value)
  }), mode === 'login' && React.createElement("button", {
    className: "yg8-linkbtn",
    style: {
      marginTop: -6,
      marginBottom: 8,
      alignSelf: 'flex-end'
    },
    onClick: () => {
      setResetEmail(email);
      setResetMode(true);
    }
  }, t('auth.forgot')), mode === 'register' && React.createElement(React.Fragment, null, React.createElement(AgeConfirmRow, {
    checked: age13,
    onChange: v => {
      setAge13(v);
      setLocalError('');
    }
  }), React.createElement(LegalConsentNote, null)), (localError || authError || authNotice || localNotice) && React.createElement("div", {
    className: `auth-entry-msg ${localError || authError ? 'err' : ''}`
  }, localError || authError || authNotice || localNotice), React.createElement("button", {
    className: "yg8-primary",
    disabled: authLoading,
    onClick: async () => {
      setLocalNotice('');
      setLocalError('');
      if (mode === 'register' && !age13) {
        setLocalError(t('legal.age13Need'));
        return;
      }
      const validationError = validateAuthInput(email, pass, mode === 'register' ? 'signup' : 'login');
      if (validationError) {
        setLocalError(validationError);
        return;
      }
      if (mode === 'register' && onRegister) {
        const result = await onRegister(email, pass);
        if (!result || !result.success) return;
        if (result.needsConfirmation) {
          return;
        }
        onContinue();
        return;
      }
      if (mode === 'login' && onLogin) {
        const result = await onLogin(email, pass);
        if (!result || !result.success) return;
        onContinue();
      }
    }
  }, authLoading ? t('common.checking') : mode === 'register' ? t('auth.submitRegister') : t('auth.submitLogin')), onGoogleLogin && React.createElement(React.Fragment, null, React.createElement("div", {
    style: {
      display: 'flex',
      alignItems: 'center',
      gap: 8,
      margin: '12px 0'
    }
  }, React.createElement("div", {
    style: {
      flex: 1,
      height: 1,
      background: '#dceee8'
    }
  }), React.createElement("span", {
    style: {
      fontSize: 11,
      color: '#b0c8c0'
    }
  }, t('common.or')), React.createElement("div", {
    style: {
      flex: 1,
      height: 1,
      background: '#dceee8'
    }
  })), mode === 'login' && React.createElement(AgeConfirmRow, {
    checked: age13,
    onChange: v => {
      setAge13(v);
      setLocalError('');
    }
  }), React.createElement("button", {
    className: "yg8-secondary",
    disabled: authLoading,
    onClick: () => {
      if (!age13) {
        setLocalError(t('legal.age13Need'));
        return;
      }
      onGoogleLogin();
    }
  }, t('auth.google')), window.YT_NATIVE.appleEnabled && React.createElement("button", {
    type: "button",
    className: "yt-apple-signin",
    disabled: authLoading,
    onClick: () => {
      if (!age13) {
        setLocalError(t('legal.age13Need'));
        return;
      }
      onGoogleLogin('apple');
    }
  }, window.YT_NATIVE.text('apple'))), React.createElement("button", {
    className: "yg8-secondary",
    onClick: onTrial || onContinue
  }, t('auth.trial')), React.createElement("button", {
    className: "yg8-linkbtn",
    onClick: () => setStep(3)
  }, t('common.back'))));
}
function RegisterScreen({
  onTrial,
  onDone,
  onLogin,
  onRegister,
  onGoogleLogin,
  onResetPassword,
  authLoading,
  authError,
  authNotice,
  hasSession
}) {
  const [step, setStep] = useState(() => hasSession ? 4 : 0);
  const [selActs, setSelActs] = useState([]);
  const [freq, setFreq] = useState(null);
  const [name, setName] = useState('');
  const [bio, setBio] = useState('');
  const [email, setEmail] = useState('');
  const [pass, setPass] = useState('');
  const [mode, setMode] = useState('register');
  const [localNotice, setLocalNotice] = useState('');
  const [localError, setLocalError] = useState('');
  const [resetMode, setResetMode] = useState(false);
  const [resetEmail, setResetEmail] = useState('');
  const [age13, setAge13] = useState(false);
  const toggle = id => setSelActs(s => s.includes(id) ? s.filter(x => x !== id) : [...s, id]);
  const goOnboard = () => setStep(4);
  const startTrial = () => !hasSession && onTrial ? onTrial() : goOnboard();
  const cards = [{
    emoji: '🐼',
    img: './assets/onboarding/panjiro_onboarding_welcome.webp',
    imgFallback: './assets/onboarding/panjiro_onboarding_welcome.png',
    imgAlt: t('alt.obWelcome'),
    kicker: 'WELCOME',
    title: t('onboard.c1title'),
    text: t('onboard.c1text'),
    btn: t('onboard.c1btn')
  }, {
    emoji: '🐼💬',
    img: './assets/onboarding/panjiro_onboarding_talk.webp',
    imgFallback: './assets/onboarding/panjiro_onboarding_talk.png',
    imgAlt: t('alt.obTalk'),
    kicker: 'PANDA TALK',
    title: t('onboard.c2title'),
    text: t('onboard.c2text'),
    btn: t('onboard.c2btn')
  }, {
    emoji: '🐼🏠',
    img: './assets/onboarding/panjiro_onboarding_room.webp',
    imgFallback: './assets/onboarding/panjiro_onboarding_room.png',
    imgAlt: t('alt.obRoom'),
    kicker: 'PANDA ROOM',
    title: t('onboard.c3title'),
    text: t('onboard.c3text'),
    btn: t('onboard.c3btn')
  }];
  if (step < 3) {
    const c = cards[step];
    return React.createElement("div", {
      className: "welcome-screen"
    }, React.createElement("div", {
      className: "welcome-bg-orb orb-one"
    }), React.createElement("div", {
      className: "welcome-bg-orb orb-two"
    }), React.createElement("div", {
      className: "welcome-hero fade-up"
    }, React.createElement("div", {
      className: "welcome-badge"
    }, c.kicker), React.createElement("div", {
      className: c.img ? 'welcome-panda welcome-panda-photo' : 'welcome-panda'
    }, c.img ? React.createElement("img", {
      className: "welcome-panda-img",
      src: c.img,
      onError: e => {
        e.currentTarget.onerror = null;
        e.currentTarget.src = c.imgFallback;
      },
      alt: c.imgAlt
    }) : c.emoji), React.createElement("h1", null, c.title.split('\n').map((t, i) => React.createElement(React.Fragment, {
      key: i
    }, t, i < c.title.split('\n').length - 1 && React.createElement("br", null)))), React.createElement("p", null, c.text), React.createElement("div", {
      className: "welcome-feature-row"
    }, React.createElement("span", null, t('onboard.f1')), React.createElement("span", null, t('onboard.f2')), React.createElement("span", null, t('onboard.f3'))), React.createElement("div", {
      className: "welcome-dots"
    }, cards.map((_, i) => React.createElement("span", {
      key: i,
      className: i === step ? 'active' : ''
    }))), React.createElement("button", {
      className: "welcome-main-btn",
      onClick: () => setStep(step + 1)
    }, c.btn), step === 0 && React.createElement("button", {
      className: "welcome-sub-btn",
      onClick: startTrial
    }, t('welcome.ctaTrial')), step > 0 && React.createElement("button", {
      className: "welcome-sub-btn",
      onClick: () => setStep(step - 1)
    }, t('common.back')), step === 0 && React.createElement("button", {
      className: "welcome-sub-btn",
      onClick: () => setStep(3)
    }, t('auth.toRegisterScreen')), step === 0 && React.createElement(LangSwitch, null)));
  }
  if (step === 3 && resetMode) return React.createElement("div", {
    className: "welcome-screen auth-entry-screen"
  }, React.createElement("div", {
    className: "welcome-bg-orb orb-one"
  }), React.createElement("div", {
    className: "welcome-bg-orb orb-two"
  }), React.createElement("div", {
    className: "auth-entry-card fade-up"
  }, React.createElement("div", {
    className: "welcome-badge"
  }, t('auth.resetBadge')), React.createElement("div", {
    className: "auth-panda"
  }, "\uD83D\uDC3C\uD83D\uDD11"), React.createElement("h1", null, t('auth.resetTitle')), React.createElement("p", null, t('auth.resetLead')), React.createElement("label", {
    className: "lbl"
  }, t('auth.email')), React.createElement("input", {
    className: "field",
    placeholder: "example@email.com",
    value: resetEmail,
    onChange: e => setResetEmail(e.target.value),
    autoCapitalize: "none"
  }), (authError || authNotice) && React.createElement("div", {
    className: `auth-entry-msg ${authError ? 'err' : ''}`
  }, authError || authNotice), React.createElement("button", {
    className: "welcome-main-btn",
    disabled: authLoading,
    onClick: async () => {
      if (onResetPassword) await onResetPassword(resetEmail);
    }
  }, authLoading ? t('common.sending') : t('auth.sendReset')), React.createElement("button", {
    className: "welcome-sub-btn",
    onClick: () => setResetMode(false)
  }, t('auth.backToLogin'))));
  if (step === 3) return React.createElement("div", {
    className: "welcome-screen auth-entry-screen"
  }, React.createElement("div", {
    className: "welcome-bg-orb orb-one"
  }), React.createElement("div", {
    className: "welcome-bg-orb orb-two"
  }), React.createElement("div", {
    className: "auth-entry-card fade-up"
  }, React.createElement("div", {
    className: "welcome-badge"
  }, "START"), React.createElement("div", {
    className: "auth-panda"
  }, "\uD83D\uDC3C\u2728"), React.createElement("h1", null, t('auth.title')), React.createElement("p", null, t('auth.leadReg')), React.createElement("div", {
    className: "auth-mode-row"
  }, React.createElement("button", {
    className: mode === 'register' ? 'sel' : '',
    onClick: () => {
      setMode('register');
      setLocalError('');
    }
  }, t('auth.tabRegister')), React.createElement("button", {
    className: mode === 'login' ? 'sel' : '',
    onClick: () => {
      setMode('login');
      setLocalError('');
    }
  }, t('auth.tabLogin'))), React.createElement("label", {
    className: "lbl"
  }, t('auth.email')), React.createElement("input", {
    className: "field",
    placeholder: "example@email.com",
    value: email,
    onChange: e => setEmail(e.target.value),
    autoCapitalize: "none"
  }), React.createElement("label", {
    className: "lbl"
  }, t('auth.password')), React.createElement("input", {
    className: "field",
    type: "password",
    placeholder: t(mode === 'login' ? 'auth.passwordPhLogin' : 'auth.passwordPh'),
    value: pass,
    onChange: e => setPass(e.target.value)
  }), mode === 'login' && React.createElement("button", {
    className: "welcome-sub-btn",
    style: {
      marginTop: -4,
      marginBottom: 6
    },
    onClick: () => {
      setResetEmail(email);
      setResetMode(true);
    }
  }, t('auth.forgot')), mode === 'register' && React.createElement(React.Fragment, null, React.createElement(AgeConfirmRow, {
    checked: age13,
    onChange: v => {
      setAge13(v);
      setLocalError('');
    }
  }), React.createElement(LegalConsentNote, null)), (localError || authError || authNotice || localNotice) && React.createElement("div", {
    className: `auth-entry-msg ${localError || authError ? 'err' : ''}`
  }, localError || authError || authNotice || localNotice), React.createElement("button", {
    className: "welcome-main-btn",
    disabled: authLoading,
    onClick: async () => {
      setLocalNotice('');
      setLocalError('');
      if (mode === 'register' && !age13) {
        setLocalError(t('legal.age13Need'));
        return;
      }
      const validationError = validateAuthInput(email, pass, mode === 'register' ? 'signup' : 'login');
      if (validationError) {
        setLocalError(validationError);
        return;
      }
      if (mode === 'register' && onRegister) {
        const result = await onRegister(email, pass);
        if (!result || !result.success) return;
        if (result.needsConfirmation) return;
        goOnboard();
        return;
      }
      if (mode === 'login' && onLogin) {
        const result = await onLogin(email, pass);
        if (!result || !result.success) return;
        goOnboard();
      }
    }
  }, authLoading ? t('common.checking') : mode === 'register' ? t('auth.submitRegister') : t('auth.submitLogin')), onGoogleLogin && React.createElement(React.Fragment, null, React.createElement("div", {
    style: {
      display: 'flex',
      alignItems: 'center',
      gap: 8,
      margin: '10px 0'
    }
  }, React.createElement("div", {
    style: {
      flex: 1,
      height: 1,
      background: '#dceee8'
    }
  }), React.createElement("span", {
    style: {
      fontSize: 11,
      color: '#b0c8c0'
    }
  }, t('common.or')), React.createElement("div", {
    style: {
      flex: 1,
      height: 1,
      background: '#dceee8'
    }
  })), mode === 'login' && React.createElement(AgeConfirmRow, {
    checked: age13,
    onChange: v => {
      setAge13(v);
      setLocalError('');
    }
  }), React.createElement("button", {
    className: "welcome-sub-btn",
    disabled: authLoading,
    onClick: () => {
      if (!age13) {
        setLocalError(t('legal.age13Need'));
        return;
      }
      onGoogleLogin();
    }
  }, t('auth.google')), window.YT_NATIVE.appleEnabled && React.createElement("button", {
    type: "button",
    className: "yt-apple-signin",
    disabled: authLoading,
    onClick: () => {
      if (!age13) {
        setLocalError(t('legal.age13Need'));
        return;
      }
      onGoogleLogin('apple');
    }
  }, window.YT_NATIVE.text('apple'))), React.createElement("button", {
    className: "welcome-sub-btn",
    onClick: startTrial
  }, t('auth.trial')), React.createElement("button", {
    className: "welcome-sub-btn",
    onClick: () => setStep(2)
  }, t('common.back'))));
  if (step === 4) return React.createElement("div", {
    style: {
      height: '100%',
      overflowY: 'auto'
    }
  }, React.createElement(PH, {
    msg: t('setup.ph1'),
    sub: t('setup.ph1sub')
  }), React.createElement("div", {
    style: {
      padding: '16px 14px 100px'
    },
    className: "fade-up"
  }, React.createElement("div", {
    className: "step-dots"
  }, React.createElement("div", {
    className: "step-dot done"
  }), React.createElement("div", {
    className: "step-dot"
  })), React.createElement("div", {
    style: {
      fontSize: 10,
      color: '#7aada0',
      fontWeight: 700,
      marginBottom: 3
    }
  }, "STEP 1 / 2"), React.createElement("div", {
    style: {
      fontSize: 18,
      fontWeight: 800,
      color: '#1a4038',
      marginBottom: 3
    }
  }, t('setup.q1')), React.createElement("div", {
    style: {
      fontSize: 12,
      color: '#7aada0',
      marginBottom: 14
    }
  }, t('setup.q1sub')), React.createElement("div", {
    style: {
      display: 'flex',
      flexWrap: 'wrap',
      gap: 8,
      marginBottom: 16
    }
  }, ACTS.map(a => React.createElement("button", {
    key: a.id,
    className: `chip${selActs.includes(a.id) ? ' sel' : ''}`,
    onClick: () => toggle(a.id)
  }, a.icon, " ", tl(a)))), React.createElement("div", {
    style: {
      fontSize: 12,
      color: '#7aada0',
      fontWeight: 700,
      marginBottom: 8
    }
  }, t('setup.q2')), React.createElement("div", {
    style: {
      display: 'flex',
      gap: 8,
      flexWrap: 'wrap',
      marginBottom: 16
    }
  }, FREQS.map(f => React.createElement("button", {
    key: f.id,
    className: `chip${freq === f.id ? ' sel' : ''}`,
    onClick: () => setFreq(f.id),
    style: {
      fontSize: 12,
      padding: '7px 12px'
    }
  }, tl(f)))), React.createElement("div", {
    style: {
      fontSize: 11,
      color: '#7aada0',
      lineHeight: 1.65,
      background: '#e4f5f0',
      borderRadius: 12,
      padding: '10px 13px',
      marginBottom: 16
    }
  }, t('setup.note')), React.createElement("button", {
    className: "btn btn-primary",
    disabled: !selActs.length || !freq,
    onClick: () => setStep(5)
  }, t('setup.next'))));
  return React.createElement("div", {
    style: {
      height: '100%',
      overflowY: 'auto'
    }
  }, React.createElement(PH, {
    msg: t('setup.ph2'),
    sub: t('setup.ph2sub')
  }), React.createElement("div", {
    style: {
      padding: '16px 14px 100px'
    },
    className: "fade-up"
  }, React.createElement("div", {
    className: "step-dots"
  }, React.createElement("div", {
    className: "step-dot done"
  }), React.createElement("div", {
    className: "step-dot done"
  })), React.createElement("div", {
    style: {
      fontSize: 10,
      color: '#7aada0',
      fontWeight: 700,
      marginBottom: 3
    }
  }, "STEP 2 / 2"), React.createElement("div", {
    style: {
      fontSize: 18,
      fontWeight: 800,
      color: '#1a4038',
      marginBottom: 12
    }
  }, t('setup.q3')), React.createElement("label", {
    className: "lbl"
  }, t('setup.nick')), React.createElement("input", {
    className: "field",
    style: {
      marginBottom: 11
    },
    placeholder: t('setup.nickPh'),
    value: name,
    onChange: e => setName(e.target.value),
    maxLength: 20
  }), React.createElement("label", {
    className: "lbl"
  }, t('setup.bio')), React.createElement("input", {
    className: "field",
    style: {
      marginBottom: 18
    },
    placeholder: t('setup.bioPh'),
    value: bio,
    onChange: e => setBio(e.target.value),
    maxLength: 40
  }), React.createElement("button", {
    className: "btn btn-primary",
    disabled: !name.trim(),
    onClick: () => onDone({
      name: name.trim(),
      bio: bio.trim(),
      email: email.trim()
    })
  }, t('setup.start')), React.createElement("button", {
    className: "btn-ghost",
    onClick: () => setStep(4)
  }, t('common.back'))));
}
function levelInfo(state, streak) {
  const total = state.reports.length;
  if (total >= 30 || streak >= 14) return {
    lv: t('status.lv4'),
    emoji: '🧘',
    next: t('status.lv4next')
  };
  if (total >= 15 || streak >= 7) return {
    lv: t('status.lv3'),
    emoji: '🏆',
    next: t('status.lv3next')
  };
  if (total >= 7 || streak >= 3) return {
    lv: t('status.lv2'),
    emoji: '🐼',
    next: t('status.lv2next')
  };
  return {
    lv: t('status.lv1'),
    emoji: '🌱',
    next: t('status.lv1next')
  };
}
function retentionMessage(state, streak, todayDone) {
  if (todayDone) return t('status.retDone');
  if (state.reports.length === 0) return t('status.retFirst');
  const days = dSince(state.reports[state.reports.length - 1].ts);
  if (days >= 7) return t('status.ret7');
  if (days >= 3) return t('status.ret3');
  if (streak >= 7) return t('status.retStreak7');
  if (streak >= 3) return t('status.retStreak3');
  return t('status.retDefault');
}
function badgeList(state, streak) {
  const total = state.reports.length;
  const acts = new Set(state.reports.map(r => r.aid));
  return [{
    ok: total >= 1,
    icon: '🌱',
    name: t('status.b1')
  }, {
    ok: streak >= 3,
    icon: '🔥',
    name: t('status.b2')
  }, {
    ok: streak >= 7,
    icon: '🏆',
    name: t('status.b3')
  }, {
    ok: acts.size >= 3,
    icon: '🎨',
    name: t('status.b4')
  }, {
    ok: total >= 10,
    icon: '🐼',
    name: t('status.b5')
  }];
}
function todayMissions(state) {
  const m = daily365Mission();
  const done = missionDoneToday(state);
  const total = missionCount(state);
  return [{
    ...m,
    done,
    title: done ? t('status.missionDone') : tl(m, 'title'),
    text: done ? t('status.missionDoneText') : tl(m, 'text')
  }, {
    icon: '🐼',
    title: t('status.pandaPoint'),
    text: t('misc.pt', {
      n: pandaPointCount(state)
    })
  }, {
    icon: '🏡',
    title: t('status.roomLink'),
    text: t('status.roomLinkText', {
      n: total
    })
  }];
}
function scrollToGuideTarget(id) {
  const el = document.querySelector(`[data-guide-target="${id}"]`);
  if (el) el.scrollIntoView({
    behavior: 'smooth',
    block: 'start'
  });
}
const HOME_SHOW = {
  guideSteps: false,
  daily365Rich: false,
  statChips: false,
  weekCard: false,
  naviCard: false,
  moodCard: false,
  rewardGarden: false,
  chatRoom: false,
  timeCapsule: false,
  memoryPeek: false,
  legacyCta: false
};
function HomeScreen({
  state,
  setState,
  streak,
  pct,
  aiLoad,
  onOpenReport,
  openRoomSignal,
  onRoomOpened
}) {
  const [showRoomFull, setShowRoomFull] = useState(false);
  useEffect(() => {
    if (openRoomSignal) {
      setShowRoomFull(true);
      onRoomOpened && onRoomOpened();
    }
  }, [openRoomSignal]);
  const homeAnchorRef = useRef(null);
  const [roomLayer, setRoomLayer] = useState(null);
  useEffect(() => {
    setRoomLayer(roomLayerTarget(homeAnchorRef.current));
  }, []);
  const [entryTalk, setEntryTalk] = useState(null);
  useEffect(() => {
    try {
      const v = ensureDailyVisit(state.auth);
      if (v.firstToday) trackEvent('app_open');
      if (v.needReward && setState) {
        setState(s => ({
          ...s,
          pandaPoints: (s.pandaPoints || 0) + 2
        }));
      }
      let talk = buildRoomEntryTalk({
        gap: v.gap,
        needGreet: v.needGreet,
        needReward: v.needReward,
        name: state.user && state.user.name || t('misc.you')
      });
      try {
        const ps = loadPandaStats(state.auth);
        if (!ps.firstRoomGreetingShown) {
          const line = t('room.firstGreet');
          if (talk && talk.lines) talk = {
            ...talk,
            lines: [line].concat(talk.lines)
          };else talk = {
            lines: [line],
            joy: 0
          };
          bumpPandaStats(state.auth, s => {
            s.firstRoomGreetingShown = true;
            return s;
          });
        }
      } catch (e) {}
      if (talk) setEntryTalk(talk);
    } catch (e) {}
  }, []);
  useEffect(() => {
    if (!showRoomFull || !roomLayer || !roomLayer.querySelector) return;
    const scr = roomLayer.querySelector('.screen');
    const prev = scr ? scr.style.overflow : '';
    if (scr) scr.style.overflow = 'hidden';
    return () => {
      if (scr) scr.style.overflow = prev;
    };
  }, [showRoomFull, roomLayer]);
  const [selectedMood, setSelectedMood] = useState(state.mood || 'genki');
  const mood = moodInfo(selectedMood);
  const [supportCat, setSupportCat] = useState(mood.cat || 'walk');
  useEffect(() => {
    setSupportCat(mood.cat || 'walk');
  }, [selectedMood]);
  const support = dailySupport(supportCat);
  const daily365 = daily365Message();
  const dailyMission = daily365Mission();
  const dailyMissionDone = missionDoneToday(state);
  const todayMissionKey = missionDayKey();
  const missionTotal = missionCount(state);
  const pandaPoints = pandaPointCount(state);
  const completeDailyMission = () => {
    trackEvent('mission_completed');
    if (dailyMissionDone) return;
    setState(s => ({
      ...s,
      completedMissions: {
        ...(s.completedMissions || {}),
        [todayMissionKey]: {
          ...dailyMission,
          ts: Date.now()
        }
      },
      missionHistory: [...(s.missionHistory || []), {
        ...dailyMission,
        dayKey: todayMissionKey,
        ts: Date.now()
      }],
      pandaPoints: (s.pandaPoints || 0) + (dailyMission.points || 5)
    }));
  };
  const supportLabel = tl(SUPPORT_CATS.find(c => c.id === supportCat)) || tl(SUPPORT_CATS[0]);
  const days = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    d.setHours(0, 0, 0, 0);
    const k = dk(d);
    days.push({
      k,
      done: state.reports.some(r => dk(r.ts) === k),
      isToday: i === 0,
      lbl: '日月火水木金土'[d.getDay()]
    });
  }
  const todayDone = state.reports.some(r => dk(r.ts) === tk());
  const isComeback = state.reports.length > 0 && dSince(state.reports[state.reports.length - 1].ts) >= 3 && !todayDone;
  const emotion = pandaEmotion({
    moodId: selectedMood,
    streak,
    visits: state.visits || 1,
    todayDone,
    isComeback
  });
  const level = levelInfo(state, streak);
  const badges = badgeList(state, streak);
  const missions = todayMissions(state);
  const rmsg = retentionMessage(state, streak, todayDone);
  return React.createElement("div", {
    className: "fade-up"
  }, React.createElement(PH, {
    msg: t('home.greet', {
      name: state.user.name
    }),
    sub: todayDone ? t('home.subDone') : isComeback ? t('home.subComeback') : t('home.subDefault'),
    pct: pct
  }), React.createElement("div", {
    "data-guide-target": "room",
    style: {
      scrollMarginTop: 12
    }
  }, React.createElement(RoomErrorBoundary, null, React.createElement(PandaRoom, {
    state: state,
    setState: setState,
    streak: streak,
    hero: true,
    entryTalk: entryTalk,
    paused: showRoomFull
  }))), React.createElement("button", {
    type: "button",
    ref: homeAnchorRef,
    className: "room-visit-btn",
    onClick: () => {
      trackEvent('panda_room_open');
      setShowRoomFull(true);
    }
  }, t('home.roomVisit')), showRoomFull && roomLayer && ReactDOM.createPortal(React.createElement("div", {
    className: "room-full-view"
  }, React.createElement("div", {
    className: "room-full-head"
  }, React.createElement("button", {
    type: "button",
    className: "room-full-back",
    "aria-label": t('home.roomBack'),
    onClick: () => setShowRoomFull(false)
  }, t('home.roomBack')), React.createElement("div", {
    className: "room-full-title"
  }, t('home.roomTitle')), React.createElement("div", {
    style: {
      width: 104,
      flexShrink: 0
    }
  })), React.createElement("div", {
    className: "room-full-body"
  }, React.createElement(RoomErrorBoundary, {
    onExit: () => setShowRoomFull(false)
  }, React.createElement(PandaRoom, {
    state: state,
    setState: setState,
    streak: streak,
    fullView: true,
    onExitRoom: () => setShowRoomFull(false)
  })))), roomLayer), React.createElement("div", {
    className: "card home-cta-card",
    onClick: onOpenReport,
    role: "button"
  }, React.createElement("div", {
    className: "home-cta-plus"
  }, "\uFF0B"), React.createElement("div", {
    className: "home-cta-text"
  }, React.createElement("div", {
    className: "home-cta-title"
  }, t('home.ctaTitle')), React.createElement("div", {
    className: "home-cta-sub"
  }, t('home.ctaSub'))), React.createElement("div", {
    className: "home-cta-arrow"
  }, "\u203A")), aiLoad && React.createElement("div", {
    className: "card",
    style: {
      marginTop: 10
    }
  }, React.createElement("div", {
    style: {
      display: 'flex',
      alignItems: 'center',
      gap: 12
    }
  }, React.createElement("div", {
    style: {
      width: 36,
      height: 36,
      borderRadius: '50%',
      background: '#4DB89E',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      fontSize: 18,
      flexShrink: 0
    }
  }, "\uD83D\uDC3C"), React.createElement("div", null, React.createElement("div", {
    style: {
      fontSize: 12,
      color: '#7aada0',
      marginBottom: 4,
      fontWeight: 600
    }
  }, t('home.aiName')), React.createElement("div", {
    className: "dot-anim"
  }, React.createElement("span", null), React.createElement("span", null), React.createElement("span", null))))), React.createElement("div", {
    className: "card home-daily-simple"
  }, React.createElement("div", {
    className: "home-daily-label"
  }, t('home.dailyLabel')), React.createElement("div", {
    className: "home-daily-text"
  }, daily365.text)), isComeback && React.createElement("div", {
    className: "card",
    style: {
      background: 'linear-gradient(135deg,#fff5ed,#ffe4d4)',
      border: '1.5px solid rgba(255,107,107,0.18)'
    }
  }, React.createElement("div", {
    style: {
      fontSize: 13,
      fontWeight: 700,
      color: '#c04040',
      marginBottom: 5
    }
  }, t('home.comebackTitle')), React.createElement("div", {
    style: {
      fontSize: 13,
      color: '#5a3030',
      lineHeight: 1.7
    }
  }, t('home.comebackText'))), state.reports.length > 0 && React.createElement("div", {
    className: "card"
  }, React.createElement("div", {
    className: "card-title"
  }, t('home.recentTitle')), state.reports.slice(-1).reverse().map(r => {
    const a = ACTS.find(x => x.id === r.aid);
    return React.createElement("div", {
      key: r.id,
      className: "rec-row"
    }, React.createElement("div", null, React.createElement("div", {
      style: {
        fontSize: 13,
        fontWeight: 600,
        color: '#1a3030'
      }
    }, a?.icon, " ", tl(a)), r.note && React.createElement("div", {
      style: {
        fontSize: 11,
        color: '#a0b8b0',
        marginTop: 1
      }
    }, r.note), r.photo && React.createElement("div", {
      className: "rec-photo-mark"
    }, t('home.photoMark'))), r.photo && React.createElement("img", {
      src: r.photo.dataUrl,
      className: "rec-thumb",
      alt: t('alt.recPhoto')
    }), React.createElement("span", {
      className: "rec-tag"
    }, fmtTs(r.ts)));
  })), HOME_SHOW.guideSteps && React.createElement("div", {
    className: "card",
    style: {
      marginTop: 10,
      background: 'linear-gradient(135deg,#fff7df,#eafff7)',
      border: '1.5px solid rgba(77,184,158,0.18)',
      boxShadow: '0 8px 22px rgba(77,184,158,0.12)'
    }
  }, React.createElement("div", {
    style: {
      display: 'flex',
      gap: 12,
      alignItems: 'flex-start',
      marginBottom: 12
    }
  }, React.createElement("div", {
    style: {
      width: 52,
      height: 52,
      borderRadius: '20px',
      background: '#ffffff',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      boxShadow: '0 5px 14px rgba(0,0,0,0.07)',
      flexShrink: 0
    }
  }, React.createElement(PandaMascot, {
    variant: "happy",
    size: "xs"
  })), React.createElement("div", {
    style: {
      flex: 1,
      minWidth: 0
    }
  }, React.createElement("div", {
    style: {
      fontSize: 12,
      color: '#4DB89E',
      fontWeight: 900,
      marginBottom: 4
    }
  }, "\u4ECA\u65E5\u306E\u3086\u308B\u9806\u8DEF"), React.createElement("div", {
    style: {
      fontSize: 17,
      color: '#1a5044',
      fontWeight: 900,
      lineHeight: 1.45
    }
  }, "\u8FF7\u3063\u305F\u3089\u3001\u3053\u306E\u9806\u756A\u3067OK\u3060\u3088\u301C\uD83D\uDC3C"), React.createElement("div", {
    style: {
      fontSize: 11,
      color: '#7aada0',
      fontWeight: 700,
      marginTop: 4
    }
  }, "\u307E\u305A\u6C17\u5206\u3001\u6B21\u306B\u30DF\u30C3\u30B7\u30E7\u30F3\u3001\u6700\u5F8C\u306B\u30D1\u30F3\u30C0\u30EB\u30FC\u30E0\u3092\u898B\u306B\u884C\u3053\u3046"))), React.createElement("div", {
    style: {
      display: 'grid',
      gridTemplateColumns: 'repeat(3,1fr)',
      gap: 8
    }
  }, React.createElement("button", {
    onClick: () => scrollToGuideTarget('mood'),
    className: "guide-step-btn",
    style: {
      border: 'none',
      borderRadius: 18,
      padding: '12px 8px',
      background: '#ffffff',
      boxShadow: '0 3px 10px rgba(0,0,0,0.06)',
      cursor: 'pointer',
      textAlign: 'center'
    }
  }, React.createElement("div", {
    style: {
      fontSize: 22,
      marginBottom: 5
    }
  }, "\uD83D\uDE0A"), React.createElement("div", {
    style: {
      fontSize: 10,
      color: '#7aada0',
      fontWeight: 900,
      marginBottom: 3
    }
  }, "STEP 1"), React.createElement("div", {
    style: {
      fontSize: 12,
      color: '#1a5044',
      fontWeight: 900,
      lineHeight: 1.35
    }
  }, "\u4ECA\u65E5\u306E\u6C17\u5206\u3092", React.createElement("br", null), "\u9078\u3093\u3067\u306D\uFF01")), React.createElement("button", {
    onClick: () => scrollToGuideTarget('mission'),
    className: "guide-step-btn",
    style: {
      border: 'none',
      borderRadius: 18,
      padding: '12px 8px',
      background: '#ffffff',
      boxShadow: '0 3px 10px rgba(0,0,0,0.06)',
      cursor: 'pointer',
      textAlign: 'center'
    }
  }, React.createElement("div", {
    style: {
      fontSize: 22,
      marginBottom: 5
    }
  }, "\uD83C\uDFAF"), React.createElement("div", {
    style: {
      fontSize: 10,
      color: '#7aada0',
      fontWeight: 900,
      marginBottom: 3
    }
  }, "STEP 2"), React.createElement("div", {
    style: {
      fontSize: 12,
      color: '#1a5044',
      fontWeight: 900,
      lineHeight: 1.35
    }
  }, "\u30DF\u30C3\u30B7\u30E7\u30F3\u3092", React.createElement("br", null), "\u3084\u3063\u3066\u307F\u3088\u3046\uFF01")), React.createElement("button", {
    onClick: () => scrollToGuideTarget('room'),
    className: "guide-step-btn",
    style: {
      border: 'none',
      borderRadius: 18,
      padding: '12px 8px',
      background: '#ffffff',
      boxShadow: '0 3px 10px rgba(0,0,0,0.06)',
      cursor: 'pointer',
      textAlign: 'center'
    }
  }, React.createElement("div", {
    style: {
      fontSize: 22,
      marginBottom: 5
    }
  }, "\uD83C\uDFE0"), React.createElement("div", {
    style: {
      fontSize: 10,
      color: '#7aada0',
      fontWeight: 900,
      marginBottom: 3
    }
  }, "STEP 3"), React.createElement("div", {
    style: {
      fontSize: 12,
      color: '#1a5044',
      fontWeight: 900,
      lineHeight: 1.35
    }
  }, "\u30D1\u30F3\u30C0\u30EB\u30FC\u30E0\u3092", React.createElement("br", null), "\u898B\u3066\u307F\u3088\u3046\uFF01")))), HOME_SHOW.daily365Rich && React.createElement("div", {
    className: "card daily-365-card",
    style: {
      marginTop: 10,
      background: 'linear-gradient(135deg,#fff8e8,#f2fff9)',
      border: '1.5px solid rgba(240,180,80,0.22)'
    }
  }, React.createElement("div", {
    style: {
      display: 'flex',
      alignItems: 'center',
      gap: 12
    }
  }, React.createElement("div", {
    style: {
      width: 48,
      height: 48,
      borderRadius: '18px',
      background: '#ffffff',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      fontSize: 25,
      boxShadow: '0 4px 12px rgba(0,0,0,0.06)',
      flexShrink: 0
    }
  }, "\uD83D\uDC3C"), React.createElement("div", {
    style: {
      flex: 1,
      minWidth: 0
    }
  }, React.createElement("div", {
    style: {
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 8,
      marginBottom: 5
    }
  }, React.createElement("div", {
    style: {
      fontSize: 12,
      color: '#c29244',
      fontWeight: 900
    }
  }, "\u4ECA\u65E5\u306E\u3072\u3068\u3053\u3068"), React.createElement("div", {
    style: {
      fontSize: 10,
      color: '#4DB89E',
      fontWeight: 900,
      background: '#e9fbf4',
      borderRadius: 999,
      padding: '5px 8px'
    }
  }, t('home.dailyDay', {
    n: daily365.day
  }))), React.createElement("div", {
    style: {
      fontSize: 15,
      color: '#3f4f49',
      lineHeight: 1.65,
      fontWeight: 800
    }
  }, daily365.text), React.createElement("div", {
    style: {
      fontSize: 10,
      color: '#9bb8b0',
      fontWeight: 700,
      marginTop: 6
    }
  }, "\u6BCE\u65E5\u3072\u3068\u3064\u3001\u81EA\u52D5\u3067\u5207\u308A\u66FF\u308F\u308B\u3088")))), HOME_SHOW.statChips && React.createElement("div", {
    style: {
      display: 'flex',
      gap: 8,
      padding: '10px 13px 2px',
      flexWrap: 'wrap'
    }
  }, React.createElement("div", {
    style: {
      background: 'white',
      borderRadius: 999,
      padding: '6px 12px',
      boxShadow: '0 2px 8px rgba(0,0,0,0.07)',
      fontSize: 12,
      fontWeight: 700,
      color: '#e85858'
    }
  }, "\uD83D\uDD25 ", streak, "\u65E5\u7D99\u7D9A"), React.createElement("div", {
    style: {
      background: 'white',
      borderRadius: 999,
      padding: '6px 12px',
      boxShadow: '0 2px 8px rgba(0,0,0,0.07)',
      fontSize: 12,
      fontWeight: 700,
      color: '#e8a820'
    }
  }, "\uD83D\uDCC5 \u4ECA\u9031", days.filter(d => d.done).length, "\u65E5"), React.createElement("div", {
    style: {
      background: 'white',
      borderRadius: 999,
      padding: '6px 12px',
      boxShadow: '0 2px 8px rgba(0,0,0,0.07)',
      fontSize: 12,
      fontWeight: 700,
      color: '#4DB89E'
    }
  }, "\uD83D\uDC3C AI\u8912\u3081\u5F85\u6A5F\u4E2D")), HOME_SHOW.weekCard && React.createElement("div", {
    className: "card",
    style: {
      marginTop: 10
    }
  }, React.createElement("div", {
    className: "card-title"
  }, "\uD83D\uDDD3 \u3053\u306E1\u9031\u9593"), React.createElement("div", {
    className: "week-dots"
  }, days.map(d => React.createElement("div", {
    key: d.k,
    className: `wdot ${d.done ? 'done' : d.isToday ? 'today' : 'empty'}`
  }, d.lbl))), React.createElement("div", {
    style: {
      fontSize: 11,
      color: '#7aada0',
      marginTop: 7,
      textAlign: 'right'
    }
  }, "\u52D5\u3051\u305F\u65E5 ", days.filter(d => d.done).length, " / 7")), HOME_SHOW.naviCard && React.createElement("div", {
    className: "card",
    "data-guide-target": "mission",
    style: {
      scrollMarginTop: 12,
      background: 'linear-gradient(135deg,#fffdf4,#f3fff9)',
      border: '1.5px solid rgba(77,184,158,0.18)'
    }
  }, React.createElement("div", {
    style: {
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 10,
      marginBottom: 10
    }
  }, React.createElement("div", null, React.createElement("div", {
    style: {
      fontSize: 12,
      color: '#7aada0',
      fontWeight: 800
    }
  }, "\u4ECA\u65E5\u306E\u3086\u308B\u30CA\u30D3"), React.createElement("div", {
    style: {
      fontSize: 18,
      fontWeight: 900,
      color: '#1a5044',
      marginTop: 2
    }
  }, level.emoji, " ", level.lv)), React.createElement("div", {
    style: {
      fontSize: 11,
      color: '#4DB89E',
      fontWeight: 800,
      background: '#e9fbf4',
      borderRadius: 999,
      padding: '7px 10px'
    }
  }, "\u6765\u5E97 ", state.visits || 1, "\u65E5\u76EE")), React.createElement("div", {
    style: {
      fontSize: 13,
      color: '#435f58',
      lineHeight: 1.65,
      background: 'white',
      borderRadius: 15,
      padding: '11px 12px',
      border: '1px solid #e8f3ef',
      marginBottom: 12
    }
  }, rmsg), React.createElement("div", {
    style: {
      display: 'grid',
      gridTemplateColumns: 'repeat(3,1fr)',
      gap: 8,
      marginBottom: 12
    }
  }, missions.map((m, i) => React.createElement("div", {
    key: i,
    style: {
      background: '#ffffff',
      border: '1px solid #e8f3ef',
      borderRadius: 15,
      padding: '10px 8px',
      textAlign: 'center'
    }
  }, React.createElement("div", {
    style: {
      fontSize: 20,
      marginBottom: 4
    }
  }, m.icon), React.createElement("div", {
    style: {
      fontSize: 11,
      fontWeight: 900,
      color: '#1a5044',
      marginBottom: 4
    }
  }, tl(m, 'title')), React.createElement("div", {
    style: {
      fontSize: 10,
      color: '#7aada0',
      lineHeight: 1.45
    }
  }, tl(m, 'text'))))), React.createElement("div", {
    style: {
      display: 'flex',
      gap: 6,
      flexWrap: 'wrap'
    }
  }, badges.map((b, i) => React.createElement("span", {
    key: i,
    style: {
      fontSize: 10,
      fontWeight: 800,
      borderRadius: 999,
      padding: '6px 8px',
      background: b.ok ? '#e7f7f1' : '#f4f8f6',
      color: b.ok ? '#3da888' : '#b8c8c2',
      border: '1px solid ' + (b.ok ? '#cdeee2' : '#e4efeb')
    }
  }, b.icon, " ", b.name))), React.createElement("div", {
    style: {
      fontSize: 10,
      color: '#9bb8b0',
      marginTop: 9
    }
  }, "\u6B21\u306E\u76EE\u6A19\uFF1A", level.next)), HOME_SHOW.moodCard && React.createElement("div", {
    className: "card",
    "data-guide-target": "mood",
    style: {
      scrollMarginTop: 12,
      background: 'linear-gradient(135deg,#ffffff,#f4fcf8)',
      border: '1.5px solid rgba(77,184,158,0.16)'
    }
  }, React.createElement("div", {
    style: {
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 8,
      marginBottom: 8
    }
  }, React.createElement("div", null, React.createElement("div", {
    style: {
      fontSize: 12,
      color: '#7aada0',
      fontWeight: 800
    }
  }, t('mood.q')), React.createElement("div", {
    style: {
      fontSize: 10,
      color: '#9bb8b0',
      fontWeight: 700,
      marginTop: 2
    }
  }, t('mood.qSub'))), React.createElement("div", {
    style: {
      fontSize: 10,
      color: '#4DB89E',
      fontWeight: 900,
      background: '#e9fbf4',
      borderRadius: 999,
      padding: '6px 9px'
    }
  }, t('mood.aiChip'))), React.createElement(PandaEmotionCard, {
    emotion: emotion
  }), React.createElement("div", {
    style: {
      display: 'grid',
      gridTemplateColumns: 'repeat(2,1fr)',
      gap: 8,
      marginBottom: 12
    }
  }, MOODS.map(m => React.createElement("button", {
    key: m.id,
    className: `mood-choice-card ${selectedMood === m.id ? 'selected' : ''}`,
    onClick: () => {
      setSelectedMood(m.id);
      setState && setState(s => ({
        ...s,
        mood: m.id
      }));
    }
  }, React.createElement("div", {
    className: "mood-choice-label"
  }, tl(m)), React.createElement(MoodPandaFace, {
    variant: m.panda
  }), React.createElement("div", {
    className: "mood-choice-tone"
  }, tl(m, 'tone'))))), React.createElement("div", {
    key: selectedMood,
    className: "fade-up",
    style: {
      display: 'flex',
      gap: 9,
      alignItems: 'flex-start',
      background: '#fffdf4',
      border: '1.5px solid #f3e4c8',
      borderRadius: 18,
      padding: '12px 12px',
      marginBottom: 12,
      boxShadow: '0 3px 12px rgba(240,180,80,0.08)'
    }
  }, React.createElement("div", {
    style: {
      width: 46,
      height: 46,
      borderRadius: '18px',
      background: '#fff2d5',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      flexShrink: 0
    }
  }, React.createElement(PandaMascot, {
    variant: mood.panda || 'happy',
    size: "xs"
  })), React.createElement("div", null, React.createElement("div", {
    style: {
      fontSize: 11,
      color: '#c29244',
      fontWeight: 900,
      marginBottom: 3
    }
  }, t('mood.check')), React.createElement("div", {
    style: {
      fontSize: 13,
      color: '#4a3a20',
      lineHeight: 1.65,
      fontWeight: 700
    }
  }, tl(mood, 'message')), React.createElement("div", {
    style: {
      fontSize: 11,
      color: '#4DB89E',
      fontWeight: 800,
      marginTop: 6
    }
  }, t('mood.todayRec'), tl(mood, 'goal')))), React.createElement("div", {
    style: {
      fontSize: 11,
      color: '#7aada0',
      fontWeight: 800,
      marginBottom: 7
    }
  }, t('mood.catChange')), React.createElement("div", {
    style: {
      display: 'flex',
      gap: 7,
      flexWrap: 'wrap',
      marginBottom: 12
    }
  }, SUPPORT_CATS.map(c => React.createElement("button", {
    key: c.id,
    className: `chip${supportCat === c.id ? ' sel' : ''}`,
    onClick: () => setSupportCat(c.id),
    style: {
      fontSize: 11,
      padding: '7px 10px'
    }
  }, c.icon, " ", tl(c)))), React.createElement("div", {
    style: {
      display: 'flex',
      gap: 12,
      alignItems: 'stretch'
    }
  }, React.createElement("div", {
    style: {
      flex: 1,
      background: '#f8fffc',
      borderRadius: 16,
      padding: '13px 12px',
      border: '1px solid #dceee8'
    }
  }, React.createElement("div", {
    style: {
      fontSize: 12,
      color: '#7aada0',
      fontWeight: 700,
      marginBottom: 6
    }
  }, t('mood.todayGoal')), React.createElement("div", {
    style: {
      fontSize: 21,
      fontWeight: 800,
      color: '#1a5044',
      lineHeight: 1.35
    }
  }, support.goal), React.createElement("div", {
    style: {
      fontSize: 11,
      color: '#4DB89E',
      marginTop: 8,
      fontWeight: 600
    }
  }, t('mood.catOk', {
    cat: supportLabel
  }))), React.createElement("div", {
    style: {
      flex: 1,
      background: '#fffaf2',
      borderRadius: 16,
      padding: '13px 12px',
      border: '1px solid #f3e4c8'
    }
  }, React.createElement("div", {
    style: {
      fontSize: 12,
      color: '#c29244',
      fontWeight: 700,
      marginBottom: 6
    }
  }, t('mood.catWord')), React.createElement("div", {
    style: {
      fontSize: 13,
      color: '#4a3a20',
      lineHeight: 1.65
    }
  }, support.word))), React.createElement("div", {
    style: {
      marginTop: 12,
      background: 'white',
      borderRadius: 16,
      padding: '12px',
      border: '1px solid #e8f3ef'
    }
  }, React.createElement("div", {
    style: {
      fontSize: 12,
      color: '#7aada0',
      fontWeight: 800,
      marginBottom: 9
    }
  }, t('mood.stamps')), React.createElement("div", {
    style: {
      display: 'grid',
      gridTemplateColumns: 'repeat(7,1fr)',
      gap: 6
    }
  }, days.map(d => React.createElement("div", {
    key: d.k,
    style: {
      textAlign: 'center'
    }
  }, React.createElement("div", {
    style: {
      fontSize: 10,
      color: '#8ab0a8',
      fontWeight: 700,
      marginBottom: 4
    }
  }, d.lbl), React.createElement("div", {
    style: {
      height: 30,
      borderRadius: 12,
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      fontSize: 15,
      fontWeight: 800,
      background: d.done ? '#e7f7f1' : d.isToday ? '#fff3d8' : '#f4f8f6',
      color: d.done ? '#4DB89E' : d.isToday ? '#d6a13a' : '#b8c8c2',
      border: d.isToday ? '1.5px solid #f0d28a' : '1px solid #e4efeb'
    }
  }, d.done ? '◯' : d.isToday ? '△' : '-')))))), HOME_SHOW.rewardGarden && React.createElement(RewardGarden, {
    state: state,
    streak: streak
  }), HOME_SHOW.chatRoom && React.createElement(PandaChatRoom, {
    state: state,
    setState: setState
  }), HOME_SHOW.timeCapsule && React.createElement(TimeCapsuleCard, {
    state: state,
    setState: setState
  }), HOME_SHOW.memoryPeek && React.createElement(MemoryPeek, {
    state: state
  }), HOME_SHOW.legacyCta && React.createElement("div", {
    className: "card",
    onClick: onOpenReport,
    style: {
      background: 'linear-gradient(135deg,#a8d894,#7eb868)',
      border: 'none',
      cursor: 'pointer',
      transition: 'transform 0.15s,box-shadow 0.15s'
    },
    onMouseDown: e => {
      e.currentTarget.style.transform = 'scale(0.98)';
    },
    onMouseUp: e => {
      e.currentTarget.style.transform = 'scale(1)';
    },
    onMouseLeave: e => {
      e.currentTarget.style.transform = 'scale(1)';
    }
  }, React.createElement("div", {
    style: {
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      color: 'white'
    }
  }, React.createElement("div", {
    style: {
      display: 'flex',
      alignItems: 'center',
      gap: 10
    }
  }, React.createElement("div", {
    style: {
      width: 38,
      height: 38,
      borderRadius: '50%',
      background: 'white',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      fontSize: 22,
      color: '#7eb868',
      fontWeight: 700
    }
  }, "\uFF0B"), React.createElement("div", null, React.createElement("div", {
    style: {
      fontSize: 15,
      fontWeight: 800,
      marginBottom: 2
    }
  }, "\u4ECA\u65E5\u306E\u904B\u52D5\u3092\u8A18\u9332\u3059\u308B"), React.createElement("div", {
    style: {
      fontSize: 11,
      opacity: 0.9
    }
  }, "3\u30BF\u30C3\u30D7\u3067\u5B8C\u4E86\uFF01"))), React.createElement("div", {
    style: {
      fontSize: 20
    }
  }, "\u203A"))), React.createElement("div", {
    style: {
      height: 8
    }
  }));
}
const PANDA_CHAT_REPLIES = {
  "tired": ["疲れてるのに来てくれたの、もう満点だよ。深呼吸3回だけしよ🐼", "疲れてるのに来てくれたの、もう満点だよ。水を一口飲んで優勝☕", "疲れてるのに来てくれたの、もう満点だよ。首をゆっくり回したら花丸", "疲れてるのに来てくれたの、もう満点だよ。目を10秒閉じよ〜", "疲れてるのに来てくれたの、もう満点だよ。肩をくるっと1回で十分", "疲れてるのに来てくれたの、もう満点だよ。お風呂でリセットしよ", "疲れてるのに来てくれたの、もう満点だよ。早めに寝る作戦、最強", "疲れてるのに来てくれたの、もう満点だよ。ストレッチは明日の自分に丸投げOK", "疲れてるのに来てくれたの、もう満点だよ。今日は充電日でいこう", "疲れてるのに来てくれたの、もう満点だよ。パンダも隣でゴロゴロするね", "今日は休む才能を発揮する日〜。深呼吸3回だけしよ🐼", "今日は休む才能を発揮する日〜。水を一口飲んで優勝☕", "今日は休む才能を発揮する日〜。首をゆっくり回したら花丸", "今日は休む才能を発揮する日〜。目を10秒閉じよ〜", "今日は休む才能を発揮する日〜。肩をくるっと1回で十分", "今日は休む才能を発揮する日〜。お風呂でリセットしよ", "今日は休む才能を発揮する日〜。早めに寝る作戦、最強", "今日は休む才能を発揮する日〜。ストレッチは明日の自分に丸投げOK", "今日は休む才能を発揮する日〜。今日は充電日でいこう", "今日は休む才能を発揮する日〜。パンダも隣でゴロゴロするね", "肩の力を抜いたら、それだけでゆるいっぽ成功。深呼吸3回だけしよ🐼", "肩の力を抜いたら、それだけでゆるいっぽ成功。水を一口飲んで優勝☕", "肩の力を抜いたら、それだけでゆるいっぽ成功。首をゆっくり回したら花丸", "肩の力を抜いたら、それだけでゆるいっぽ成功。目を10秒閉じよ〜", "肩の力を抜いたら、それだけでゆるいっぽ成功。肩をくるっと1回で十分", "肩の力を抜いたら、それだけでゆるいっぽ成功。お風呂でリセットしよ", "肩の力を抜いたら、それだけでゆるいっぽ成功。早めに寝る作戦、最強", "肩の力を抜いたら、それだけでゆるいっぽ成功。ストレッチは明日の自分に丸投げOK", "肩の力を抜いたら、それだけでゆるいっぽ成功。今日は充電日でいこう", "肩の力を抜いたら、それだけでゆるいっぽ成功。パンダも隣でゴロゴロするね", "無理しない選択、かなりえらい。深呼吸3回だけしよ🐼", "無理しない選択、かなりえらい。水を一口飲んで優勝☕", "無理しない選択、かなりえらい。首をゆっくり回したら花丸", "無理しない選択、かなりえらい。目を10秒閉じよ〜", "無理しない選択、かなりえらい。肩をくるっと1回で十分", "無理しない選択、かなりえらい。お風呂でリセットしよ", "無理しない選択、かなりえらい。早めに寝る作戦、最強", "無理しない選択、かなりえらい。ストレッチは明日の自分に丸投げOK", "無理しない選択、かなりえらい。今日は充電日でいこう", "無理しない選択、かなりえらい。パンダも隣でゴロゴロするね", "今日は低速モードでいこう。深呼吸3回だけしよ🐼", "今日は低速モードでいこう。水を一口飲んで優勝☕", "今日は低速モードでいこう。首をゆっくり回したら花丸", "今日は低速モードでいこう。目を10秒閉じよ〜", "今日は低速モードでいこう。肩をくるっと1回で十分", "今日は低速モードでいこう。お風呂でリセットしよ", "今日は低速モードでいこう。早めに寝る作戦、最強", "今日は低速モードでいこう。ストレッチは明日の自分に丸投げOK", "今日は低速モードでいこう。今日は充電日でいこう", "今日は低速モードでいこう。パンダも隣でゴロゴロするね"],
  "food": ["食べた幸せはちゃんと栄養〜。食後に1分立てば実質ゼロ🔥", "食べた幸せはちゃんと栄養〜。3分歩いたら伝説にしよ", "食べた幸せはちゃんと栄養〜。水を飲んでゆるリセット", "食べた幸せはちゃんと栄養〜。明日ちょい歩きで帳尻OK", "食べた幸せはちゃんと栄養〜。幸せカロリーはパンダが預かるね", "食べた幸せはちゃんと栄養〜。罪悪感はゴミ箱へぽい", "食べた幸せはちゃんと栄養〜。お腹をさすって深呼吸しよ", "食べた幸せはちゃんと栄養〜。今日は味わった自分を褒めよ", "食べた幸せはちゃんと栄養〜。写真撮ったなら飯テロ認定", "食べた幸せはちゃんと栄養〜。次の一歩はコンビニ遠回りでOK", "ラーメンは文化、反省はいらない🍜。食後に1分立てば実質ゼロ🔥", "ラーメンは文化、反省はいらない🍜。3分歩いたら伝説にしよ", "ラーメンは文化、反省はいらない🍜。水を飲んでゆるリセット", "ラーメンは文化、反省はいらない🍜。明日ちょい歩きで帳尻OK", "ラーメンは文化、反省はいらない🍜。幸せカロリーはパンダが預かるね", "ラーメンは文化、反省はいらない🍜。罪悪感はゴミ箱へぽい", "ラーメンは文化、反省はいらない🍜。お腹をさすって深呼吸しよ", "ラーメンは文化、反省はいらない🍜。今日は味わった自分を褒めよ", "ラーメンは文化、反省はいらない🍜。写真撮ったなら飯テロ認定", "ラーメンは文化、反省はいらない🍜。次の一歩はコンビニ遠回りでOK", "ピザを楽しめる人生、いいじゃん。食後に1分立てば実質ゼロ🔥", "ピザを楽しめる人生、いいじゃん。3分歩いたら伝説にしよ", "ピザを楽しめる人生、いいじゃん。水を飲んでゆるリセット", "ピザを楽しめる人生、いいじゃん。明日ちょい歩きで帳尻OK", "ピザを楽しめる人生、いいじゃん。幸せカロリーはパンダが預かるね", "ピザを楽しめる人生、いいじゃん。罪悪感はゴミ箱へぽい", "ピザを楽しめる人生、いいじゃん。お腹をさすって深呼吸しよ", "ピザを楽しめる人生、いいじゃん。今日は味わった自分を褒めよ", "ピザを楽しめる人生、いいじゃん。写真撮ったなら飯テロ認定", "ピザを楽しめる人生、いいじゃん。次の一歩はコンビニ遠回りでOK", "焼肉の日は心のタンパク質の日。食後に1分立てば実質ゼロ🔥", "焼肉の日は心のタンパク質の日。3分歩いたら伝説にしよ", "焼肉の日は心のタンパク質の日。水を飲んでゆるリセット", "焼肉の日は心のタンパク質の日。明日ちょい歩きで帳尻OK", "焼肉の日は心のタンパク質の日。幸せカロリーはパンダが預かるね", "焼肉の日は心のタンパク質の日。罪悪感はゴミ箱へぽい", "焼肉の日は心のタンパク質の日。お腹をさすって深呼吸しよ", "焼肉の日は心のタンパク質の日。今日は味わった自分を褒めよ", "焼肉の日は心のタンパク質の日。写真撮ったなら飯テロ認定", "焼肉の日は心のタンパク質の日。次の一歩はコンビニ遠回りでOK", "スイーツは心のストレッチ。食後に1分立てば実質ゼロ🔥", "スイーツは心のストレッチ。3分歩いたら伝説にしよ", "スイーツは心のストレッチ。水を飲んでゆるリセット", "スイーツは心のストレッチ。明日ちょい歩きで帳尻OK", "スイーツは心のストレッチ。幸せカロリーはパンダが預かるね", "スイーツは心のストレッチ。罪悪感はゴミ箱へぽい", "スイーツは心のストレッチ。お腹をさすって深呼吸しよ", "スイーツは心のストレッチ。今日は味わった自分を褒めよ", "スイーツは心のストレッチ。写真撮ったなら飯テロ認定", "スイーツは心のストレッチ。次の一歩はコンビニ遠回りでOK"],
  "praise": ["今日も来てくれて本当にえらい。パンダが拍手してる👏", "今日も来てくれて本当にえらい。花丸を3つあげるね🌸", "今日も来てくれて本当にえらい。今日はごほうびの顔していい", "今日も来てくれて本当にえらい。胸を張って水飲も〜", "今日も来てくれて本当にえらい。小さくガッツポーズしよ", "今日も来てくれて本当にえらい。ゆるいっぽ界のスターだよ✨", "今日も来てくれて本当にえらい。未来の自分が喜んでる", "今日も来てくれて本当にえらい。その調子でゆるくいこ", "今日も来てくれて本当にえらい。えらすぎ警報発令中🐼", "今日も来てくれて本当にえらい。今夜は自分に優しくね", "ケンタロさん、ちゃんと前に進んでるよ。パンダが拍手してる👏", "ケンタロさん、ちゃんと前に進んでるよ。花丸を3つあげるね🌸", "ケンタロさん、ちゃんと前に進んでるよ。今日はごほうびの顔していい", "ケンタロさん、ちゃんと前に進んでるよ。胸を張って水飲も〜", "ケンタロさん、ちゃんと前に進んでるよ。小さくガッツポーズしよ", "ケンタロさん、ちゃんと前に進んでるよ。ゆるいっぽ界のスターだよ✨", "ケンタロさん、ちゃんと前に進んでるよ。未来の自分が喜んでる", "ケンタロさん、ちゃんと前に進んでるよ。その調子でゆるくいこ", "ケンタロさん、ちゃんと前に進んでるよ。えらすぎ警報発令中🐼", "ケンタロさん、ちゃんと前に進んでるよ。今夜は自分に優しくね", "続ける才能より戻る才能がすごい。パンダが拍手してる👏", "続ける才能より戻る才能がすごい。花丸を3つあげるね🌸", "続ける才能より戻る才能がすごい。今日はごほうびの顔していい", "続ける才能より戻る才能がすごい。胸を張って水飲も〜", "続ける才能より戻る才能がすごい。小さくガッツポーズしよ", "続ける才能より戻る才能がすごい。ゆるいっぽ界のスターだよ✨", "続ける才能より戻る才能がすごい。未来の自分が喜んでる", "続ける才能より戻る才能がすごい。その調子でゆるくいこ", "続ける才能より戻る才能がすごい。えらすぎ警報発令中🐼", "続ける才能より戻る才能がすごい。今夜は自分に優しくね", "小さな行動を積める人は強い。パンダが拍手してる👏", "小さな行動を積める人は強い。花丸を3つあげるね🌸", "小さな行動を積める人は強い。今日はごほうびの顔していい", "小さな行動を積める人は強い。胸を張って水飲も〜", "小さな行動を積める人は強い。小さくガッツポーズしよ", "小さな行動を積める人は強い。ゆるいっぽ界のスターだよ✨", "小さな行動を積める人は強い。未来の自分が喜んでる", "小さな行動を積める人は強い。その調子でゆるくいこ", "小さな行動を積める人は強い。えらすぎ警報発令中🐼", "小さな行動を積める人は強い。今夜は自分に優しくね", "自分を責めずに来たのえらい。パンダが拍手してる👏", "自分を責めずに来たのえらい。花丸を3つあげるね🌸", "自分を責めずに来たのえらい。今日はごほうびの顔していい", "自分を責めずに来たのえらい。胸を張って水飲も〜", "自分を責めずに来たのえらい。小さくガッツポーズしよ", "自分を責めずに来たのえらい。ゆるいっぽ界のスターだよ✨", "自分を責めずに来たのえらい。未来の自分が喜んでる", "自分を責めずに来たのえらい。その調子でゆるくいこ", "自分を責めずに来たのえらい。えらすぎ警報発令中🐼", "自分を責めずに来たのえらい。今夜は自分に優しくね"],
  "skip": ["サボったんじゃなくて充電してたんだよ。今日は記録だけでOK🌱", "サボったんじゃなくて充電してたんだよ。1分だけ動けば再起動完了", "サボったんじゃなくて充電してたんだよ。パンダはずっと待ってたよ", "サボったんじゃなくて充電してたんだよ。また会えてうれしい🐼", "サボったんじゃなくて充電してたんだよ。深呼吸から始めよ", "サボったんじゃなくて充電してたんだよ。明日じゃなく今ここで復帰成功", "サボったんじゃなくて充電してたんだよ。責めるの禁止でいこう", "サボったんじゃなくて充電してたんだよ。小さく戻れば大勝利", "サボったんじゃなくて充電してたんだよ。今日はログインだけで花丸", "サボったんじゃなくて充電してたんだよ。ゆるく再開ボタン押そ", "戻ってきた時点で勝ち〜。今日は記録だけでOK🌱", "戻ってきた時点で勝ち〜。1分だけ動けば再起動完了", "戻ってきた時点で勝ち〜。パンダはずっと待ってたよ", "戻ってきた時点で勝ち〜。また会えてうれしい🐼", "戻ってきた時点で勝ち〜。深呼吸から始めよ", "戻ってきた時点で勝ち〜。明日じゃなく今ここで復帰成功", "戻ってきた時点で勝ち〜。責めるの禁止でいこう", "戻ってきた時点で勝ち〜。小さく戻れば大勝利", "戻ってきた時点で勝ち〜。今日はログインだけで花丸", "戻ってきた時点で勝ち〜。ゆるく再開ボタン押そ", "空白もちゃんと人生ログ。今日は記録だけでOK🌱", "空白もちゃんと人生ログ。1分だけ動けば再起動完了", "空白もちゃんと人生ログ。パンダはずっと待ってたよ", "空白もちゃんと人生ログ。また会えてうれしい🐼", "空白もちゃんと人生ログ。深呼吸から始めよ", "空白もちゃんと人生ログ。明日じゃなく今ここで復帰成功", "空白もちゃんと人生ログ。責めるの禁止でいこう", "空白もちゃんと人生ログ。小さく戻れば大勝利", "空白もちゃんと人生ログ。今日はログインだけで花丸", "空白もちゃんと人生ログ。ゆるく再開ボタン押そ", "休んだ分だけ再開がえらい。今日は記録だけでOK🌱", "休んだ分だけ再開がえらい。1分だけ動けば再起動完了", "休んだ分だけ再開がえらい。パンダはずっと待ってたよ", "休んだ分だけ再開がえらい。また会えてうれしい🐼", "休んだ分だけ再開がえらい。深呼吸から始めよ", "休んだ分だけ再開がえらい。明日じゃなく今ここで復帰成功", "休んだ分だけ再開がえらい。責めるの禁止でいこう", "休んだ分だけ再開がえらい。小さく戻れば大勝利", "休んだ分だけ再開がえらい。今日はログインだけで花丸", "休んだ分だけ再開がえらい。ゆるく再開ボタン押そ", "途切れても終わりじゃないよ。今日は記録だけでOK🌱", "途切れても終わりじゃないよ。1分だけ動けば再起動完了", "途切れても終わりじゃないよ。パンダはずっと待ってたよ", "途切れても終わりじゃないよ。また会えてうれしい🐼", "途切れても終わりじゃないよ。深呼吸から始めよ", "途切れても終わりじゃないよ。明日じゃなく今ここで復帰成功", "途切れても終わりじゃないよ。責めるの禁止でいこう", "途切れても終わりじゃないよ。小さく戻れば大勝利", "途切れても終わりじゃないよ。今日はログインだけで花丸", "途切れても終わりじゃないよ。ゆるく再開ボタン押そ"],
  "done": ["動いたの最高すぎる。パンダが全力拍手👏", "動いたの最高すぎる。今日はごきげんパンダだよ", "動いたの最高すぎる。ごほうびに水飲も", "動いたの最高すぎる。記録に残してニヤニヤしよ", "動いたの最高すぎる。明日はもっとゆるくてOK", "動いたの最高すぎる。運動貯金入りました✨", "動いたの最高すぎる。花がちょっと育った気がする", "動いたの最高すぎる。自信ポイント追加〜", "動いたの最高すぎる。その調子、でも無理なしで", "動いたの最高すぎる。今日は勝利のストレッチしよ", "今日の一歩、ちゃんと積み上がったよ。パンダが全力拍手👏", "今日の一歩、ちゃんと積み上がったよ。今日はごきげんパンダだよ", "今日の一歩、ちゃんと積み上がったよ。ごほうびに水飲も", "今日の一歩、ちゃんと積み上がったよ。記録に残してニヤニヤしよ", "今日の一歩、ちゃんと積み上がったよ。明日はもっとゆるくてOK", "今日の一歩、ちゃんと積み上がったよ。運動貯金入りました✨", "今日の一歩、ちゃんと積み上がったよ。花がちょっと育った気がする", "今日の一歩、ちゃんと積み上がったよ。自信ポイント追加〜", "今日の一歩、ちゃんと積み上がったよ。その調子、でも無理なしで", "今日の一歩、ちゃんと積み上がったよ。今日は勝利のストレッチしよ", "運動したあなた、まぶしい。パンダが全力拍手👏", "運動したあなた、まぶしい。今日はごきげんパンダだよ", "運動したあなた、まぶしい。ごほうびに水飲も", "運動したあなた、まぶしい。記録に残してニヤニヤしよ", "運動したあなた、まぶしい。明日はもっとゆるくてOK", "運動したあなた、まぶしい。運動貯金入りました✨", "運動したあなた、まぶしい。花がちょっと育った気がする", "運動したあなた、まぶしい。自信ポイント追加〜", "運動したあなた、まぶしい。その調子、でも無理なしで", "運動したあなた、まぶしい。今日は勝利のストレッチしよ", "小さくても体を動かしたの偉大。パンダが全力拍手👏", "小さくても体を動かしたの偉大。今日はごきげんパンダだよ", "小さくても体を動かしたの偉大。ごほうびに水飲も", "小さくても体を動かしたの偉大。記録に残してニヤニヤしよ", "小さくても体を動かしたの偉大。明日はもっとゆるくてOK", "小さくても体を動かしたの偉大。運動貯金入りました✨", "小さくても体を動かしたの偉大。花がちょっと育った気がする", "小さくても体を動かしたの偉大。自信ポイント追加〜", "小さくても体を動かしたの偉大。その調子、でも無理なしで", "小さくても体を動かしたの偉大。今日は勝利のストレッチしよ", "未来の自分にプレゼントしたね。パンダが全力拍手👏", "未来の自分にプレゼントしたね。今日はごきげんパンダだよ", "未来の自分にプレゼントしたね。ごほうびに水飲も", "未来の自分にプレゼントしたね。記録に残してニヤニヤしよ", "未来の自分にプレゼントしたね。明日はもっとゆるくてOK", "未来の自分にプレゼントしたね。運動貯金入りました✨", "未来の自分にプレゼントしたね。花がちょっと育った気がする", "未来の自分にプレゼントしたね。自信ポイント追加〜", "未来の自分にプレゼントしたね。その調子、でも無理なしで", "未来の自分にプレゼントしたね。今日は勝利のストレッチしよ"],
  "sleepy": ["眠い日は寝る準備が最優先。深呼吸3回で閉店しよ😴", "眠い日は寝る準備が最優先。スマホ置いたら大勝利", "眠い日は寝る準備が最優先。布団に入る準備しよ", "眠い日は寝る準備が最優先。明日の自分にバトン渡そ", "眠い日は寝る準備が最優先。肩だけ回して寝よ", "眠い日は寝る準備が最優先。水を一口飲んでおやすみ", "眠い日は寝る準備が最優先。今日は寝落ち許可証発行", "眠い日は寝る準備が最優先。パンダも隣で寝るね", "眠い日は寝る準備が最優先。5分早く寝たら優勝", "眠い日は寝る準備が最優先。おやすみ前に自分を褒めよ", "眠気が来たなら体の正直サイン。深呼吸3回で閉店しよ😴", "眠気が来たなら体の正直サイン。スマホ置いたら大勝利", "眠気が来たなら体の正直サイン。布団に入る準備しよ", "眠気が来たなら体の正直サイン。明日の自分にバトン渡そ", "眠気が来たなら体の正直サイン。肩だけ回して寝よ", "眠気が来たなら体の正直サイン。水を一口飲んでおやすみ", "眠気が来たなら体の正直サイン。今日は寝落ち許可証発行", "眠気が来たなら体の正直サイン。パンダも隣で寝るね", "眠気が来たなら体の正直サイン。5分早く寝たら優勝", "眠気が来たなら体の正直サイン。おやすみ前に自分を褒めよ", "今日は布団に勝たなくていい。深呼吸3回で閉店しよ😴", "今日は布団に勝たなくていい。スマホ置いたら大勝利", "今日は布団に勝たなくていい。布団に入る準備しよ", "今日は布団に勝たなくていい。明日の自分にバトン渡そ", "今日は布団に勝たなくていい。肩だけ回して寝よ", "今日は布団に勝たなくていい。水を一口飲んでおやすみ", "今日は布団に勝たなくていい。今日は寝落ち許可証発行", "今日は布団に勝たなくていい。パンダも隣で寝るね", "今日は布団に勝たなくていい。5分早く寝たら優勝", "今日は布団に勝たなくていい。おやすみ前に自分を褒めよ", "寝るのも立派な回復トレ。深呼吸3回で閉店しよ😴", "寝るのも立派な回復トレ。スマホ置いたら大勝利", "寝るのも立派な回復トレ。布団に入る準備しよ", "寝るのも立派な回復トレ。明日の自分にバトン渡そ", "寝るのも立派な回復トレ。肩だけ回して寝よ", "寝るのも立派な回復トレ。水を一口飲んでおやすみ", "寝るのも立派な回復トレ。今日は寝落ち許可証発行", "寝るのも立派な回復トレ。パンダも隣で寝るね", "寝るのも立派な回復トレ。5分早く寝たら優勝", "寝るのも立派な回復トレ。おやすみ前に自分を褒めよ", "眠い自分を責めなくてOK。深呼吸3回で閉店しよ😴", "眠い自分を責めなくてOK。スマホ置いたら大勝利", "眠い自分を責めなくてOK。布団に入る準備しよ", "眠い自分を責めなくてOK。明日の自分にバトン渡そ", "眠い自分を責めなくてOK。肩だけ回して寝よ", "眠い自分を責めなくてOK。水を一口飲んでおやすみ", "眠い自分を責めなくてOK。今日は寝落ち許可証発行", "眠い自分を責めなくてOK。パンダも隣で寝るね", "眠い自分を責めなくてOK。5分早く寝たら優勝", "眠い自分を責めなくてOK。おやすみ前に自分を褒めよ"]
};
function pandaChatCategory(text, type) {
  const raw = text || type || '';
  if (type && PANDA_CHAT_REPLIES[type]) return type;
  if (/疲|しんど|だる|無理|つら|きつ|限界|へとへと|おつかれ|疲労/.test(raw)) return 'tired';
  if (/ラーメン|らーめん|麺|ピザ|焼肉|寿司|カレー|飯|食べ|飲み|酒|ビール|スイーツ|ケーキ|甘い|お菓子|🍜|🍕|🍰/.test(raw)) return 'food';
  if (/褒|ほめ|えら|偉|認め|励ま|自信|頑張|がんば/.test(raw)) return 'praise';
  if (/サボ|休|できな|やってない|忘れ|空い|空白|途切/.test(raw)) return 'skip';
  if (/歩|ジム|運動|筋トレ|走|ランニング|ストレッチ|できた|やった|散歩|ウォーキング/.test(raw)) return 'done';
  if (/眠|ねむ|寝|睡眠|布団|徹夜|夜更かし/.test(raw)) return 'sleepy';
  return 'praise';
}
function pickPandaChatReply(cat) {
  const arr = PANDA_CHAT_REPLIES[cat] || PANDA_CHAT_REPLIES.praise;
  const key = 'yurutore_last_panda_reply_' + cat;
  let last = -1;
  try {
    last = parseInt(localStorage.getItem(key) || '-1', 10);
  } catch (e) {}
  let idx = Math.floor(Math.random() * arr.length);
  if (arr.length > 1 && idx === last) idx = (idx + 1 + Math.floor(Math.random() * (arr.length - 1))) % arr.length;
  try {
    localStorage.setItem(key, String(idx));
  } catch (e) {}
  return arr[idx];
}
function pandaChatReply(text, type) {
  const cat = pandaChatCategory(text, type);
  return pickPandaChatReply(cat);
}
function PandaChatRoom({
  state,
  setState
}) {
  const [input, setInput] = useState('');
  const chats = (state.pandaChats || []).slice(-4).reverse();
  const quicks = [{
    id: 'tired',
    icon: '😵',
    label: '疲れた'
  }, {
    id: 'food',
    icon: '🍜',
    label: '食べすぎた'
  }, {
    id: 'praise',
    icon: '🐼',
    label: '褒めて'
  }, {
    id: 'skip',
    icon: '🌱',
    label: 'サボった'
  }, {
    id: 'done',
    icon: '✨',
    label: '運動した'
  }, {
    id: 'sleepy',
    icon: '😴',
    label: '眠い'
  }];
  const sendChat = (type, label) => {
    const text = (label || input || '').trim();
    if (!text) return;
    const reply = pandaChatReply(text, type);
    const item = {
      id: 'pc' + Date.now(),
      type: type || 'free',
      text,
      reply,
      ts: Date.now()
    };
    setState(s => ({
      ...s,
      pandaChats: [...(s.pandaChats || []), item]
    }));
    setInput('');
  };
  const xp = (state.pandaChats || []).length;
  const level = xp >= 30 ? '親友パンダ' : xp >= 15 ? 'なかよしパンダ' : xp >= 5 ? '相談なかま' : 'はじめまして';
  return React.createElement("div", {
    className: "card panda-chat-card"
  }, React.createElement("div", {
    className: "panda-chat-head"
  }, React.createElement("div", null, React.createElement("div", {
    className: "card-title",
    style: {
      marginBottom: 2
    }
  }, "\uD83D\uDC3C \u30D1\u30F3\u30C0\u76F8\u8AC7\u5BA4"), React.createElement("div", {
    className: "panda-chat-sub"
  }, "\u6C17\u6301\u3061\u3092\u62BC\u3059\u3060\u3051\u3067\u3082OK\u3002300\u901A\u308A\u306E\u3086\u308B\u8FD4\u7B54\u3067\u8FD4\u3059\u3088")), React.createElement("div", {
    className: "panda-chat-level"
  }, level, React.createElement("span", null, "\u4F1A\u8A71 ", xp))), React.createElement("div", {
    className: "panda-chat-hero"
  }, React.createElement("div", {
    className: "panda-chat-face"
  }, React.createElement(PandaMascot, {
    variant: "happy",
    size: "xs"
  })), React.createElement("div", {
    className: "panda-chat-bubble"
  }, chats[0]?.reply || 'いまの気持ち、パンダにちょっとだけ教えて〜。運動の話じゃなくても大丈夫だよ🐼')), React.createElement("div", {
    className: "panda-chat-quick-grid"
  }, quicks.map(q => React.createElement("button", {
    key: q.id,
    className: "panda-chat-quick",
    onClick: () => sendChat(q.id, q.label)
  }, React.createElement("span", null, q.icon), q.label))), React.createElement("div", {
    className: "panda-chat-input-row"
  }, React.createElement("input", {
    value: input,
    onChange: e => setInput(e.target.value),
    onKeyDown: e => {
      if (e.key === 'Enter') sendChat(null, null);
    },
    placeholder: "\u4F8B\uFF1A\u4ECA\u65E5\u30E9\u30FC\u30E1\u30F3\u98DF\u3079\u3059\u304E\u305F\u2026"
  }), React.createElement("button", {
    onClick: () => sendChat(null, null)
  }, "\u8A71\u3059")), chats.length > 0 && React.createElement("div", {
    className: "panda-chat-log"
  }, chats.map(c => React.createElement("div", {
    key: c.id,
    className: "panda-chat-log-item"
  }, React.createElement("div", {
    className: "panda-chat-me"
  }, "\u3042\u306A\u305F\uFF1A", c.text), React.createElement("div", {
    className: "panda-chat-panda"
  }, "\uD83D\uDC3C ", c.reply)))));
}
function RewardGarden({
  state,
  streak
}) {
  const reward = rewardInfo(state, streak);
  const plant = plantInfo(streak, state.reports.length);
  const items = unlockedRewards(state, streak);
  return React.createElement("div", {
    className: "card reward-garden"
  }, React.createElement("div", {
    className: "card-title"
  }, "\uD83C\uDF81 \u3054\u307B\u3046\u3073\u30AC\u30FC\u30C7\u30F3"), React.createElement("div", {
    className: "reward-main"
  }, React.createElement("div", {
    className: "reward-panda"
  }, React.createElement("div", {
    className: `reward-panda-face ${reward.rank}`
  }, reward.emoji), React.createElement("div", null, React.createElement("div", {
    className: "reward-title"
  }, reward.title), React.createElement("div", {
    className: "reward-label"
  }, reward.label), React.createElement("div", {
    className: "reward-next"
  }, reward.next))), React.createElement("div", {
    className: "plant-box"
  }, React.createElement("div", {
    className: "plant-emoji"
  }, plant.emoji), React.createElement("div", {
    className: "plant-name"
  }, plant.name), React.createElement("div", {
    className: "plant-msg"
  }, plant.msg))), React.createElement("div", {
    className: "reward-list"
  }, items.map((it, i) => React.createElement("div", {
    key: i,
    className: `reward-chip ${it.ok ? 'ok' : ''}`
  }, React.createElement("span", null, it.icon), React.createElement("b", null, tl(it, 'name'))))));
}
function MemoryPeek({
  state
}) {
  const mem = memoryCard(state);
  const current = monthActivitySummary(state.reports, 0);
  const prev = monthActivitySummary(state.reports, -1);
  return React.createElement("div", {
    className: "card memory-card"
  }, React.createElement("div", {
    className: "card-title"
  }, t('mem.card')), React.createElement("div", {
    className: "memory-hero"
  }, React.createElement("div", null, React.createElement("div", {
    className: "memory-tag"
  }, mem.tag), React.createElement("div", {
    className: "memory-title"
  }, mem.title), React.createElement("div", {
    className: "memory-body"
  }, mem.body)), React.createElement("div", {
    className: "memory-panda"
  }, "\uD83D\uDC3C")), React.createElement("div", {
    className: "memory-months"
  }, React.createElement("div", null, React.createElement("b", null, t('mem.thisMonth', {
    m: ytMonthName(current.month - 1)
  })), React.createElement("span", null, current.days, t('mem.dayUnit'), " / ", current.top)), React.createElement("div", null, React.createElement("b", null, t('mem.lastMonth')), React.createElement("span", null, prev.days, t('mem.dayUnit'), " / ", prev.top))));
}
function roomStats(state, streak) {
  const reports = state.reports || [];
  const text = (reports.map(r => `${r.note || ''} ${r.aid || ''}`).join(' ') + ' ' + (state.posted || []).join(' ')).toLowerCase();
  const foodCount = reports.filter(r => /ラーメン|らーめん|麺|ピザ|pizza|焼肉|寿司|カレー|スイーツ|ケーキ|飯|ごはん|食べ|🍜|🍕/.test(r.note || '')).length;
  const walkCount = reports.filter(r => ['walk', 'run'].includes(r.aid)).length;
  const gymCount = reports.filter(r => ['gym', 'home', 'stretch'].includes(r.aid)).length;
  const photoCount = reports.filter(r => r.photo).length;
  const reactionKeys = Object.values(state.reactions || {}).filter(Boolean);
  const ramenReaction = reactionKeys.filter(k => k === 'food' || k === 'ramen' || k === 'zero').length;
  const nightCount = reports.filter(r => new Date(r.ts).getHours() >= 21 || new Date(r.ts).getHours() < 5).length;
  const morningCount = reports.filter(r => {
    const h = new Date(r.ts).getHours();
    return h >= 5 && h < 11;
  }).length;
  const stretchCount = reports.filter(r => r.aid === 'stretch').length;
  const chatCount = (state.pandaChats || []).length;
  const missionDone = missionCount(state);
  const pandaPoints = pandaPointCount(state);
  return {
    total: reports.length,
    foodCount,
    walkCount,
    gymCount,
    photoCount,
    ramenReaction,
    nightCount,
    morningCount,
    stretchCount,
    streak,
    chatCount,
    missionDone,
    pandaPoints
  };
}
function roomSeasonIcon() {
  const m = new Date().getMonth() + 1;
  if ([3, 4, 5].includes(m)) return '🌸';
  if ([6, 7, 8].includes(m)) return '🎐';
  if ([9, 10, 11].includes(m)) return '🍁';
  return '⛄';
}
function roomPandaMood() {
  const h = new Date().getHours();
  if (h >= 22 || h < 5) return {
    pose: 'sleepy',
    label: 'ねむねむ中',
    label_en: 'Getting sleepy'
  };
  if (h >= 5 && h < 11) return {
    pose: 'happy',
    label: '朝のんびり',
    label_en: 'Slow morning'
  };
  if (h >= 17) return {
    pose: 'proud',
    label: '夜の休憩',
    label_en: 'Evening break'
  };
  return {
    pose: 'happy',
    label: 'お部屋番',
    label_en: 'Minding the room'
  };
}
const ROOM_TALK_DB = {
  greet: {
    longAway: ['{name}さんだ〜！！会いたかったよ〜🐼💕', 'わ〜！{name}さんが来てくれた！うれしくてころがっちゃう〜', 'おかえり〜！{name}さんの顔を見たら元気100倍だよ〜🌸', 'ずっとここで待ってたよ〜。来てくれて本当にうれしい🐼', '{name}さ〜ん！今日はいっしょにゆっくりしようね〜☕'],
    shortAway: ['あ、{name}さんだ！また会えてうれしいな〜🐼', 'おかえり〜！{name}さんが来ると部屋が明るくなるよ🌼', '{name}さん、いらっしゃ〜い。ゆっくりしていってね〜', '来てくれてありがとう〜。パンダ、しっぽふっちゃう🐼', 'わーい、{name}さんだ〜。今日もこの部屋でまったりしよ〜'],
    firstToday: ['{name}さん、今日も来てくれてうれしいよ〜🐼', 'やっほ〜{name}さん！今日もよろしくね〜', '{name}さんが来ると、なんだか安心するんだ〜🌿', 'いらっしゃ〜い！お茶でもどうぞ〜☕', '今日の{name}さんに会えた〜。それだけでいい日だよ🐼', 'こんにちは〜！今日ものんびりいこうね〜'],
    revisit: ['あ、また来てくれた〜。うれしいな🐼', 'おかえり〜。さっきぶりだね〜', 'なんどでも大かんげいだよ〜🌸', 'ふふ、気に入ってくれた？この部屋〜', 'いつでもここにいるからね〜🐼']
  },
  reward: ['{name}さん、来てくれてありがとう〜🐼 木の実を2つ見つけたから、はんぶんこ🌰', 'そうだ！さっき窓の外で木の実を2つひろったんだ〜。{name}さんにあげる🌰', '来てくれた記念に、とっておきの木の実を2つどうぞ〜🌰🐼', 'じゃーん、木の実2つ発見〜！{name}さんと分けたかったんだ🌰'],
  time: {
    morning: ['おはよ〜☀️ まだちょっとねむいね〜', '朝のおひさま、気持ちいいね〜🌤️', '朝ごはん、なに食べた〜？パンダは笹パンだよ🍞', 'ん〜、おはようのストレッチ気持ちいい〜', '今日はどんな一日になるかな〜🌸', '朝の空気を深呼吸〜。すぅ〜、はぁ〜🐼'],
    noon: ['おなかすいた〜！お昼なに食べる〜？🍙', 'お昼のひなたぼっこは最高だね〜☀️', '午後もゆる〜くいこうね〜', 'お昼ごはんのあとは、ちょっとおひるね…zzz', 'いいお昼だね〜。窓の外がきらきらしてる〜', 'もぐもぐ…はっ、見てた？おやつタイムだよ🍡'],
    evening: ['夕方だね〜。今日もおつかれさま🌇', 'そろそろ晩ごはんの時間かな〜？🍜', '夕焼けがきれいだよ〜。ちょっと窓を見てみて〜', '一日の終わりは、ゆったりすごそうね〜', 'おふろにゆっくり入ると、ぽかぽかだよ〜♨️', '今日も一日、おつかれさまでした〜🐼'],
    night: ['もう夜だね〜。今日もおつかれさま🌙', 'ねむくなってきちゃった…ふぁ〜🐼', '夜ふかしもたまにはいいけど、ほどほどにね〜⭐', 'おやすみ前は、ゆっくり深呼吸〜', '月がきれいだね〜。いっしょにながめよ〜🌙', '今日も来てくれてありがとう。いい夢みてね〜💤']
  },
  state: {
    done: ['今日は体を動かしたんだね〜！えらいえらい🐼✨', '動いたあとの{name}さん、いい顔してる〜🌸', '今日のぶんはもうばっちりだね〜。あとはのんびりタイム〜', '体を動かすって気持ちいいよね〜。パンダもうれしい💕', 'えらすぎて木の実おかわりあげたいくらいだよ〜🌰', '今日の一歩、ちゃんと見てたよ〜。すてきだったよ🐼', '動けた日も、そうでない日も、{name}さんは{name}さんだよ〜', 'おつかれさま〜。今日はもう、ごほうびタイムでいいと思うな〜🍮'],
    rest: ['今日は休む日でもいいんだよ〜🐼', '深呼吸だけでも花丸だよ〜🌸', 'ソファでゴロゴロするのも、立派な過ごし方だよ〜', 'ここに来てくれただけで、パンダは大満足だよ〜💕', 'のんびりする日があるから、動ける日もあるんだよ〜', '今日はお茶でもどうぞ〜。ゆっくりしていってね☕', '休むのが上手な人は、続けるのも上手なんだって〜🐼', '{name}さんのペースがいちばん。あわてなくて大丈夫〜', '窓の外でもながめて、ぼ〜っとしよ〜🌿']
  },
  weekday: {
    0: ['日曜日はのんびりデー〜🐼', '日曜の夕方って、ちょっとせつないよね〜。お茶でもどうぞ☕'],
    1: ['月曜日か〜。ゆるくスタートでいいんだよ〜', '週のはじまりは、深呼吸からね〜🌸'],
    2: ['火曜日はマイペースデー〜', 'ふふ、火曜日って地味にえらい日だと思うんだ〜🐼'],
    3: ['水曜日、週のまんなか〜。おつかれさま〜', '水曜は水分をたっぷりとる日にしよ〜🥛'],
    4: ['木曜日は木の実の日〜🌰なんちゃって', 'あとちょっとで週末だね〜。ゆるゆるいこ〜'],
    5: ['金曜日〜！今夜はなに食べる〜？🍜', '金曜の夜って、なんだかわくわくするね〜'],
    6: ['土曜日はごほうびデー〜🍮', '土曜のおひるね、最高なんだよね〜zzz']
  },
  themes: [{
    id: 'bread',
    label: 'パン作り',
    lines: ['今日はあとでパンを焼いてみようと思うんだ〜🍞', '笹入りパンのレシピ、考え中〜。おいしいかな〜？', 'パンのいいにおいって、しあわせのにおいだよね〜', 'ふわふわのパン生地、さわってみたいな〜🐼']
  }, {
    id: 'reading',
    label: '読書',
    lines: ['今日は本棚の本を読み返す日にしようかな〜📚', 'さっきまで本を読んでてね、いいお話だったんだ〜', '{name}さんのおすすめの本、今度教えて〜', '本の世界って、部屋にいながら旅ができるんだよ〜🐼']
  }, {
    id: 'clean',
    label: 'そうじ',
    lines: ['今日はおそうじの日〜。棚をぴかぴかにするんだ〜✨', 'ラグのごみをコロコロしてたら、たのしくなっちゃった〜', 'きれいな部屋だと、心もすっきりするね〜', 'そうじのあとのお茶が、またおいしいんだよね〜☕']
  }, {
    id: 'nap',
    label: 'おひるね',
    lines: ['今日はおひるね日和だね〜…ふぁ〜🐼', 'ソファでうとうとしてたら、いい夢みてたよ〜', '15分のおひるねって、魔法みたいに元気になるよね〜', 'ねむいときは、ねるのがいちばん〜zzz']
  }, {
    id: 'plants',
    label: '植物のお世話',
    lines: ['今日は観葉植物にお水をあげる日なんだ〜🪴', '葉っぱが1枚ふえてた！うれしいな〜🌿', '植物ってゆっくり育つでしょ？それでいいんだよね〜', '窓ぎわの子がぐんぐん育ってて、まけてられないな〜🐼']
  }, {
    id: 'music',
    label: '音楽',
    lines: ['今日は音楽をかけてゆったりする日〜🎵', 'さっきから頭の中で、ごきげんな曲が流れてるんだ〜', '{name}さんの好きな曲、今度いっしょに聴きたいな〜', '音楽にあわせてゆらゆらするの、けっこう運動かも？🐼🎵']
  }, {
    id: 'cooking',
    label: '料理',
    lines: ['今日はあとでスープを作ろうと思うんだ〜🍲', 'とっておきのラーメンアレンジ、思いついちゃった〜🍜', 'おいしいごはんは、心の栄養だよね〜', '{name}さんの得意料理はなに〜？こんど教えて🐼']
  }, {
    id: 'stretch',
    label: 'ストレッチ',
    lines: ['今日はのびのびストレッチの気分〜。ん〜〜っ🐼', '背のびするだけで、体がよろこぶんだって〜', '肩をくるくる回すと、ふわ〜って軽くなるよ〜', 'いっしょに首をゆっくり回そ〜。ん〜、気持ちいい〜']
  }, {
    id: 'layout',
    label: '模様替えの空想',
    lines: ['ソファの位置、変えたらどうなるかな〜って空想中〜🛋️', '本棚のとなりに新しい植物を置きたいな〜', '模様替えって、考えてるだけでたのしいよね〜', 'いつかこの部屋、うんとすてきにするんだ〜🐼']
  }, {
    id: 'window',
    label: '外をながめる',
    lines: ['窓の外をぼ〜っとながめるの、好きなんだ〜🌸', '今日の空、いい色してるよ〜。見てみて〜', '鳥さんが窓の前を通ったよ！はやかった〜', '外の景色を見てると、時間がゆっくり流れるね〜🐼']
  }],
  tap: ['えへへ、くすぐったいよ〜🐼', 'なでてくれてありがとう〜💕', '今日も会えてうれしいな〜🌸', 'いっしょにゴロゴロしよ〜', 'パンダ、げんきもりもり〜✨', 'もういっかい？しょうがないな〜🐼💕'],
  generic: ['今日も来てくれてうれしいよ〜🐼', '少し動いたら、それだけで花丸だよ〜🌸', 'ラーメンもピザも、幸せならOK〜🍜🍕', '疲れた日は、この部屋でゆっくりしよ〜☕', 'コツコツすすむ{name}さん、すてきだよ〜✨', '家具が増えると、パンダもごきげんだよ〜🏠']
};
function todayStrLocal(d) {
  const x = d || new Date();
  const p = n => String(n).padStart(2, '0');
  return `${x.getFullYear()}-${p(x.getMonth() + 1)}-${p(x.getDate())}`;
}
function daysBetweenStr(a, b) {
  try {
    const pa = a.split('-').map(Number),
      pb = b.split('-').map(Number);
    const ta = Date.UTC(pa[0], pa[1] - 1, pa[2], 12),
      tb = Date.UTC(pb[0], pb[1] - 1, pb[2], 12);
    return Math.round((tb - ta) / 86400000);
  } catch (e) {
    return 0;
  }
}
function fnv1a(str) {
  let h = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = h * 0x01000193 >>> 0;
  }
  return h >>> 0;
}
function roomThemeOfDay(userId, dayStr) {
  const seed = fnv1a((userId || 'guest') + '|' + (dayStr || todayStrLocal()));
  const _th = roomTalkDB().themes;
  return _th[seed % _th.length];
}
function roomTimeSlot(hour) {
  const h = hour === undefined ? new Date().getHours() : hour;
  if (h >= 5 && h < 11) return 'morning';
  if (h >= 11 && h < 16) return 'noon';
  if (h >= 16 && h < 22) return 'evening';
  return 'night';
}
function roomFillName(line, name) {
  return String(line).split('{name}').join(name || t('misc.you'));
}
function roomPick(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}
function pickRoomTalk({
  userId,
  name,
  todayDone,
  now
}) {
  const d = now || new Date();
  const r = Math.random();
  let pool;
  if (r < 0.30) pool = roomThemeOfDay(userId, todayStrLocal(d)).lines;else if (r < 0.55) pool = roomTalkDB().time[roomTimeSlot(d.getHours())];else if (r < 0.80) pool = todayDone ? roomTalkDB().state.done : roomTalkDB().state.rest;else pool = roomTalkDB().generic.concat(roomTalkDB().weekday[d.getDay()] || []);
  return roomFillName(roomPick(pool), name);
}
function ensureDailyVisit(userId, todayOverride) {
  const today = todayOverride || todayStrLocal();
  const key = 'yurutore_daily_visit_v1_' + (userId || 'guest');
  let rec = null;
  try {
    rec = JSON.parse(localStorage.getItem(key) || 'null');
  } catch (e) {
    rec = null;
  }
  let gap = 0,
    firstToday = false;
  if (!rec || typeof rec !== 'object' || rec.day !== today) {
    gap = rec && rec.day ? Math.max(0, daysBetweenStr(rec.day, today)) : 0;
    firstToday = true;
    rec = {
      day: today,
      gap,
      rewarded: false,
      greeted: false
    };
  } else {
    gap = rec.gap || 0;
  }
  const needReward = !rec.rewarded;
  const needGreet = !rec.greeted;
  rec.rewarded = true;
  rec.greeted = true;
  try {
    localStorage.setItem(key, JSON.stringify(rec));
  } catch (e) {}
  return {
    gap,
    firstToday,
    needReward,
    needGreet,
    day: today
  };
}
function buildRoomEntryTalk({
  gap,
  needGreet,
  needReward,
  name
}) {
  const lines = [];
  let joy = 0;
  if (needGreet) {
    if (gap >= 7) {
      lines.push(roomPick(roomTalkDB().greet.longAway));
      joy = 2;
    } else if (gap >= 2) {
      lines.push(roomPick(roomTalkDB().greet.shortAway));
      joy = 1;
    } else {
      lines.push(roomPick(roomTalkDB().greet.firstToday));
    }
  }
  if (needReward) {
    lines.push(roomPick(roomTalkDB().reward));
  }
  if (!lines.length) return null;
  return {
    lines: lines.map(l => roomFillName(l, name)),
    joy
  };
}
const TRACK_EVENTS = ['app_open', 'panda_room_open', 'panda_tap', 'exercise_recorded', 'mission_completed'];
function trackEvent(ev) {
  try {
    if (!supabaseClient || TRACK_EVENTS.indexOf(ev) < 0) return;
    if (window.YT_NATIVE_CONFIG && window.YT_NATIVE_CONFIG.serverSync === false) return;
    supabaseClient.auth.getSession().then(({
      data
    }) => {
      const uid = data && data.session && data.session.user && data.session.user.id;
      if (!uid) return;
      supabaseClient.from('app_events').insert({
        event: ev
      }).then(() => {}, () => {});
    }, () => {});
  } catch (e) {}
}
const ROOM_BG_SRC = 'room_bg_v29_base.png';
const ROOM_BASE_ITEM_COUNT = 3;
function roomLevelOf(n) {
  if (n <= ROOM_BASE_ITEM_COUNT) return 1;
  if (n <= 4) return 2;
  if (n <= 6) return 3;
  if (n <= 8) return 4;
  if (n <= 10) return 5;
  return 6;
}
function roomDisplayBand(hour) {
  const h = hour === undefined ? new Date().getHours() : hour;
  if (h >= 5 && h < 11) return {
    id: 'morning',
    icon: '🌅',
    label: '朝',
    label_en: 'Morning'
  };
  if (h >= 11 && h < 16) return {
    id: 'noon',
    icon: '☀️',
    label: '昼',
    label_en: 'Afternoon'
  };
  if (h >= 16 && h < 19) return {
    id: 'evening',
    icon: '🌇',
    label: '夕方',
    label_en: 'Evening'
  };
  if (h >= 23 || h < 5) return {
    id: 'deepnight',
    icon: '🌙',
    label: '夜',
    label_en: 'Night'
  };
  return {
    id: 'night',
    icon: '🌙',
    label: '夜',
    label_en: 'Night'
  };
}
function roomSeasonInfo(d) {
  const x = d || new Date();
  const m = x.getMonth() + 1;
  let s;
  if (m >= 3 && m <= 5) s = {
    icon: '🌸',
    label: '春',
    label_en: 'Spring'
  };else if (m >= 6 && m <= 8) s = {
    icon: '🎐',
    label: '夏',
    label_en: 'Summer'
  };else if (m >= 9 && m <= 11) s = {
    icon: '🍁',
    label: '秋',
    label_en: 'Autumn'
  };else s = {
    icon: '⛄',
    label: '冬',
    label_en: 'Winter'
  };
  return {
    ...s,
    dateText: ytGetLang() === 'ja' ? `${m}月${x.getDate()}日` : `${['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][m - 1]} ${x.getDate()}`
  };
}
function roomLightStyle(bandId, settings) {
  if (settings && settings.night === 'bright') return null;
  const shadowRB = 'radial-gradient(120% 120% at 88% 92%, rgba(60,44,24,0.20), rgba(60,44,24,0) 55%)';
  if (bandId === 'morning') {
    return {
      roomOverlay: {
        background: ['linear-gradient(135deg, rgba(255,236,190,0.34) 0%, rgba(255,236,190,0.10) 34%, rgba(255,236,190,0) 60%)', 'radial-gradient(90% 80% at 20% 12%, rgba(255,244,214,0.30), rgba(255,244,214,0) 55%)', shadowRB].join(','),
        mix: 'soft-light'
      },
      warmTop: null,
      windowMask: null
    };
  }
  if (bandId === 'evening') {
    return {
      roomOverlay: {
        background: ['linear-gradient(135deg, rgba(255,178,92,0.40) 0%, rgba(255,168,96,0.16) 36%, rgba(255,150,90,0) 62%)', 'radial-gradient(95% 85% at 22% 14%, rgba(255,198,120,0.34), rgba(255,198,120,0) 58%)', 'radial-gradient(120% 120% at 90% 95%, rgba(120,70,40,0.24), rgba(120,70,40,0) 55%)'].join(','),
        mix: 'soft-light'
      },
      warmTop: null,
      windowMask: null
    };
  }
  if (bandId === 'night' || bandId === 'deepnight') {
    const deep = bandId === 'deepnight';
    const roomOverlay = {
      background: [deep ? 'linear-gradient(180deg, rgba(18,28,68,0.34) 0%, rgba(16,24,58,0.29) 55%, rgba(22,28,56,0.23) 100%)' : 'linear-gradient(180deg, rgba(26,38,86,0.30) 0%, rgba(24,34,74,0.25) 55%, rgba(30,36,70,0.20) 100%)', deep ? 'radial-gradient(130% 130% at 90% 96%, rgba(6,10,32,0.24), rgba(6,10,32,0) 55%)' : 'radial-gradient(130% 130% at 92% 96%, rgba(8,12,40,0.20), rgba(8,12,40,0) 55%)'].join(','),
      mix: 'normal'
    };
    const warmTop = {
      background: 'radial-gradient(52% 46% at 53% 58%, rgba(255,' + (deep ? '208' : '214') + ',154,' + (deep ? '0.20' : '0.24') + '), rgba(255,206,140,0) 66%)',
      mix: 'soft-light'
    };
    const windowMask = {
      background: 'radial-gradient(30% 26% at 39.6% 29.3%, rgba(' + (deep ? '12,18,50' : '18,26,66') + ',' + (deep ? '0.86' : '0.80') + '), rgba(' + (deep ? '12,18,50' : '18,26,66') + ',0.30) 74%, rgba(18,26,66,0) 96%)',
      mix: 'normal'
    };
    return {
      roomOverlay,
      warmTop,
      windowMask
    };
  }
  return null;
}
const ROOM_LOCKED_COVERS = [{
  id: 'sofa',
  icon: '🛋️',
  left: 13.0,
  top: 28.0,
  width: 32.0,
  height: 35.0
}, {
  id: 'cushion',
  icon: '🟡',
  left: 26.5,
  top: 33.0,
  width: 13.0,
  height: 15.0
}, {
  id: 'ramen',
  icon: '🍜',
  left: 75.0,
  top: 15.0,
  width: 18.5,
  height: 36.0
}, {
  id: 'lamp',
  icon: '🌙',
  left: 80.5,
  top: 17.0,
  width: 10.0,
  height: 30.0
}, {
  id: 'plant',
  icon: '🪴',
  left: 78.0,
  top: 50.0,
  width: 15.0,
  height: 28.0
}, {
  id: 'neon',
  icon: '💗',
  left: 64.5,
  top: 14.0,
  width: 16.0,
  height: 20.0
}];
const ROOM_LAMP_GLOW = {
  left: 79.5,
  top: 16.5,
  width: 13,
  height: 22
};
function roomUnlockKey(uid) {
  return 'yurutore_room_seen_unlocks_v1_' + (uid || 'guest');
}
function loadRoomUnlockMemo(uid) {
  try {
    const m = JSON.parse(localStorage.getItem(roomUnlockKey(uid)) || 'null');
    if (m && Array.isArray(m.seen) && Array.isArray(m.everOk)) return m;
  } catch (e) {}
  return null;
}
function saveRoomUnlockMemo(uid, m) {
  try {
    localStorage.setItem(roomUnlockKey(uid), JSON.stringify(m));
    return true;
  } catch (e) {
    return false;
  }
}
const ROOM30_DIR = 'assets/panda-room/v30/';
const ROOM30_BASE = 'room30_base.webp';
const ROOM30_ASSETS_READY = ['rug', 'table', 'zabuton'];
function room30HasAsset(id) {
  return ROOM30_ASSETS_READY.indexOf(id) >= 0;
}
const ROOM41_DIR = 'assets/panda-room/v41/';
const ROOM41_SLOTS = [{
  slot: 'wall_top',
  z: 10,
  pick: [{
    need: ['wall_garland'],
    src: 'r41_garland.webp',
    l: 24.0,
    b: 11.0,
    w: 22.0,
    h: 8.75
  }]
}, {
  slot: 'wall_a',
  z: 11,
  pick: [{
    need: ['poster'],
    src: 'r41_poster.webp',
    l: 64.0,
    b: 22.0,
    w: 7.0,
    h: 13.52
  }, {
    need: ['neon'],
    src: 'r41_neon.webp',
    l: 62.5,
    b: 20.0,
    w: 12.0,
    h: 8.13
  }]
}, {
  slot: 'wall_b',
  z: 11,
  pick: [{
    need: ['wallclock'],
    src: 'r41_clock.webp',
    l: 78.0,
    b: 19.0,
    w: 6.0,
    h: 9.0
  }]
}, {
  slot: 'wall_c',
  z: 12,
  pick: [{
    need: ['wall_shelf'],
    src: 'r41_wallshelf.webp',
    l: 76.0,
    b: 36.0,
    w: 9.0,
    h: 6.65
  }]
}, {
  slot: 'ramen',
  z: 12,
  pick: [{
    need: ['ramen_shelf'],
    src: 'r41_ramen_corner.webp',
    l: 62.0,
    b: 50.0,
    w: 12.0,
    h: 18.0
  }]
}, {
  slot: 'window',
  z: 13,
  pick: [{
    need: ['curtain_charm'],
    src: 'r41_charm.webp',
    l: 55.0,
    b: 40.0,
    w: 3.2,
    h: 8.89
  }]
}, {
  slot: 'lampglow',
  z: 19,
  pick: [{
    need: ['floorlamp'],
    src: 'r41_lampglow.webp',
    l: 11.0,
    b: 86.0,
    w: 22.0,
    h: 33.0
  }]
}, {
  slot: 'floormat',
  z: 20,
  pick: [{
    need: ['small_rug'],
    src: 'r41_rug_b.webp',
    l: 30.0,
    b: 95.0,
    w: 20.0,
    h: 11.61
  }, {
    need: ['pawmat'],
    src: 'r41_rug_c.webp',
    l: 30.0,
    b: 95.0,
    w: 21.0,
    h: 12.19
  }]
}, {
  slot: 'sofa',
  z: 30,
  pick: [{
    need: ['sofa'],
    src: 'r41_sofa_a.webp',
    l: 1.5,
    b: 76.0,
    w: 17.0,
    h: 16.0
  }, {
    need: ['sofa', 'cushion'],
    src: 'r41_sofa_b.webp',
    l: 1.5,
    b: 76.0,
    w: 17.0,
    h: 16.0
  }, {
    need: ['sofa', 'cushion', 'blanket'],
    src: 'r41_sofa_c.webp',
    l: 1.5,
    b: 76.0,
    w: 17.0,
    h: 16.0
  }]
}, {
  slot: 'storage',
  z: 30,
  pick: [{
    need: ['storagebox'],
    src: 'r41_storage_a.webp',
    l: 37.0,
    b: 72.0,
    w: 7.5,
    h: 9.54
  }, {
    need: ['small_cabinet'],
    src: 'r41_storage_b.webp',
    l: 36.5,
    b: 72.0,
    w: 8.0,
    h: 12.92
  }, {
    need: ['sideboard'],
    src: 'r41_storage_c.webp',
    l: 35.0,
    b: 72.0,
    w: 10.0,
    h: 8.84
  }]
}, {
  slot: 'shelf',
  z: 30,
  pick: [{
    need: ['bookshelf'],
    src: 'r41_shelf_a.webp',
    l: 73.0,
    b: 79.0,
    w: 11.5,
    h: 26.07
  }, {
    need: ['bookshelf', 'photoframe'],
    src: 'r41_shelf_b.webp',
    l: 73.0,
    b: 79.0,
    w: 11.5,
    h: 26.07
  }, {
    need: ['bookshelf', 'photoframe', 'plant_small'],
    src: 'r41_shelf_c.webp',
    l: 73.0,
    b: 79.0,
    w: 11.5,
    h: 26.07
  }]
}, {
  slot: 'plant',
  z: 31,
  pick: [{
    need: ['plant_large'],
    src: 'r41_plant_a.webp',
    l: 62.5,
    b: 79.5,
    w: 8.6,
    h: 24.69
  }, {
    need: ['plant_large', 'plant_small'],
    src: 'r41_plant_b.webp',
    l: 62.5,
    b: 79.5,
    w: 9.4,
    h: 26.99
  }]
}, {
  slot: 'floorlamp',
  z: 32,
  pick: [{
    need: ['floorlamp'],
    src: 'r41_floorlamp.webp',
    l: 19.0,
    b: 71.0,
    w: 6.5,
    h: 27.12
  }]
}, {
  slot: 'desklight',
  z: 40,
  onTopOf: 'storage',
  pick: [{
    need: ['desklight'],
    src: 'r41_desklight.webp',
    l: 36.4,
    b: null,
    w: 4.4,
    h: 7.55
  }, {
    need: ['moonlamp'],
    src: 'r41_moonlamp.webp',
    l: 36.4,
    b: null,
    w: 4.2,
    h: 7.66
  }]
}, {
  slot: 'photoframe',
  z: 40,
  not: ['bookshelf'],
  onTopOf: 'storage',
  pick: [{
    need: ['photoframe'],
    src: 'r41_photoframe.webp',
    l: 41.4,
    b: null,
    w: 3.4,
    h: 6.01
  }]
}, {
  slot: 'mug',
  z: 41,
  pick: [{
    need: ['panda_mug'],
    src: 'r41_mug.webp',
    l: 27.5,
    b: 69.0,
    w: 3.6,
    h: 4.78
  }]
}, {
  slot: 'tissue',
  z: 41,
  pick: [{
    need: ['tissuebox'],
    src: 'r41_tissue.webp',
    l: 31.8,
    b: 69.0,
    w: 4.2,
    h: 4.69
  }]
}, {
  slot: 'cushion',
  z: 42,
  not: ['sofa'],
  pick: [{
    need: ['cushion'],
    src: 'r41_cushion.webp',
    l: 36.5,
    b: 84.5,
    w: 8.0,
    h: 8.91
  }]
}, {
  slot: 'buddy',
  z: 50,
  pick: [{
    need: ['crab_plush'],
    src: 'r41_buddy_crab.webp',
    l: 6.5,
    b: 88.0,
    w: 5.8,
    h: 6.92
  }, {
    need: ['croc_plush'],
    src: 'r41_buddy_croc.webp',
    l: 6.0,
    b: 88.0,
    w: 6.8,
    h: 8.16
  }, {
    need: ['panda_plush'],
    src: 'r41_buddy_panda.webp',
    l: 6.2,
    b: 88.0,
    w: 6.0,
    h: 9.51
  }]
}, {
  slot: 'gym',
  z: 50,
  pick: [{
    need: ['dumbbell'],
    src: 'r41_gymcorner.webp',
    l: 66.5,
    b: 93.0,
    w: 9.0,
    h: 7.71
  }, {
    need: ['soccer_ball'],
    src: 'r41_gymcorner.webp',
    l: 66.5,
    b: 93.0,
    w: 9.0,
    h: 7.71
  }]
}, {
  slot: 'slippers',
  z: 51,
  pick: [{
    need: ['slippers'],
    src: 'r41_slippers.webp',
    l: 21.0,
    b: 95.5,
    w: 8.5,
    h: 7.37
  }]
}];
const ROOM41_REFLECTED = function () {
  const s = {};
  ROOM41_SLOTS.forEach(sl => sl.pick.forEach(p => p.need.forEach(id => {
    s[id] = 1;
  })));
  ['rug', 'table', 'zabuton', 'pizza_corner', 'ramen_noren', 'blanket', 'plant_small', 'photoframe', 'cushion'].forEach(id => {
    s[id] = 1;
  });
  return s;
}();
function roomFurnVisible(id) {
  return !!ROOM41_REFLECTED[id];
}
function room41Layers(okSet) {
  const has = id => !!okSet[id];
  const chosen = {};
  ROOM41_SLOTS.forEach(sl => {
    let picked = null;
    for (const p of sl.pick) {
      if (p.need.every(has)) picked = p;
    }
    if (!picked) return;
    if (sl.not && sl.not.some(has)) return;
    chosen[sl.slot] = {
      ...picked,
      z: sl.z,
      onTopOf: sl.onTopOf
    };
  });
  const out = [];
  Object.keys(chosen).forEach(slot => {
    const c = chosen[slot];
    let b = c.b;
    if (c.onTopOf) {
      const parent = chosen[c.onTopOf];
      if (!parent) return;
      b = parent.b - parent.h;
    }
    if (b === null || b === undefined) return;
    out.push({
      key: slot,
      src: c.src,
      l: c.l,
      t: Math.round((b - c.h) * 100) / 100,
      w: c.w,
      z: c.z
    });
  });
  return out.sort((a, b) => a.z - b.z);
}
function room41SlotItemId(slot, okSet) {
  const sl = ROOM41_SLOTS.find(s => s.slot === slot);
  if (!sl) return null;
  let last = null;
  for (const p of sl.pick) {
    if (p.need.every(id => !!okSet[id])) last = p;
  }
  return last ? last.need[last.need.length - 1] : null;
}
const ROOM30_WINDOW_SRC = {
  night: 'room30_window_night.webp',
  deepnight: 'room30_window_deepnight.webp',
  evening: 'room30_window_evening.webp'
};
const ROOM30_WINDOW_READY = ['night', 'deepnight', 'evening'];
const ROOM_WINDOW_VER = '?v=413';
function roomDebugOn() {
  try {
    return new URLSearchParams(window.location.search).get('debug') === '1';
  } catch (e) {
    return false;
  }
}
function roomHourOverride() {
  try {
    const q = new URLSearchParams(window.location.search).get('hour');
    if (q === null) return undefined;
    const n = parseInt(q, 10);
    return Number.isFinite(n) && n >= 0 && n <= 23 ? n : undefined;
  } catch (e) {
    return undefined;
  }
}
function windowNightSrcFor(bandId) {
  if (bandId === 'evening') return ROOM30_WINDOW_READY.indexOf('evening') >= 0 ? ROOM30_WINDOW_SRC.evening : null;
  if (bandId === 'deepnight') {
    if (ROOM30_WINDOW_READY.indexOf('deepnight') >= 0) return ROOM30_WINDOW_SRC.deepnight;
    if (ROOM30_WINDOW_READY.indexOf('night') >= 0) return ROOM30_WINDOW_SRC.night;
    return null;
  }
  if (bandId === 'night' && ROOM30_WINDOW_READY.indexOf('night') >= 0) return ROOM30_WINDOW_SRC.night;
  return null;
}
const PANDA30 = {
  normal: 'panda30_normal.webp',
  happy: 'panda30_happy.webp',
  sleepy: 'panda30_sleepy.webp',
  ramen: 'panda30_ramen.webp'
};
const PANDA30_READY = ['normal', 'happy', 'sleepy', 'ramen'];
function pandaState30Ready(state) {
  return PANDA30_READY.indexOf(state) >= 0;
}
function pandaStatsKey(uid) {
  return 'yurutore_panda_stats_v1_' + (uid || 'guest');
}
const PANDA_STATS_DEFAULT = {
  talkTotal: 0,
  talkDays: [],
  tapTotal: 0,
  roomVisits: 0,
  firstRoomGreetingShown: false
};
function loadPandaStats(uid) {
  try {
    const s = JSON.parse(localStorage.getItem(pandaStatsKey(uid)) || 'null');
    if (s && typeof s === 'object') return {
      ...PANDA_STATS_DEFAULT,
      ...s,
      talkDays: Array.isArray(s.talkDays) ? s.talkDays : []
    };
  } catch (e) {}
  return {
    ...PANDA_STATS_DEFAULT
  };
}
function savePandaStats(uid, s) {
  try {
    localStorage.setItem(pandaStatsKey(uid), JSON.stringify(s));
  } catch (e) {}
}
function bumpPandaStats(uid, patchFn) {
  const s = loadPandaStats(uid);
  const nx = patchFn(s) || s;
  savePandaStats(uid, nx);
  return nx;
}
function recordTalkStat(uid) {
  return bumpPandaStats(uid, s => {
    s.talkTotal = (s.talkTotal || 0) + 1;
    const d = todayStrLocal();
    if (s.talkDays.indexOf(d) < 0) s.talkDays.push(d);
    return s;
  });
}
const ROOM30_ID_MIGRATE = {
  mat: 'pawmat',
  lamp: 'floorlamp',
  photo: 'photoframe',
  ramen: 'ramen_shelf',
  pointStar: 'neon',
  plant: 'plant_large'
};
function migrateUnlockIds(uid) {
  try {
    const memo = loadRoomUnlockMemo(uid);
    if (!memo) return;
    let changed = false;
    for (const arr of [memo.seen, memo.everOk]) {
      for (const oldId in ROOM30_ID_MIGRATE) {
        const nw = ROOM30_ID_MIGRATE[oldId];
        if (arr.indexOf(oldId) >= 0 && arr.indexOf(nw) < 0) {
          arr.push(nw);
          changed = true;
        }
      }
    }
    if (changed) saveRoomUnlockMemo(uid, memo);
  } catch (e) {}
}
function room30Eligibility(state, streak) {
  const st = roomStats(state, streak);
  const ps = loadPandaStats(state && state.auth);
  const month = new Date().getMonth() + 1;
  const seaNote = (state.reports || []).some(r => r.note && /海|うみ|旅行|りょこう/.test(r.note));
  const L = [{
    id: 'rug',
    icon: '🟢',
    name: 'まるいラグ',
    name_en: 'Round rug',
    src: 'room30_rug.webp',
    z: 2,
    always: true,
    cond: '最初からある居場所',
    memory: 'ここ、落ち着くよね〜',
    cond_en: "Here from the start",
    memory_en: "This spot is so comfy",
    hs: {
      l: 28,
      t: 70,
      w: 39,
      h: 14
    },
    ok: true
  }, {
    id: 'table',
    icon: '🪵',
    name: 'ローテーブル',
    name_en: 'Low table',
    src: 'room30_table.webp',
    z: 10,
    always: true,
    cond: '会話と食事の中心',
    memory: '今日は何を置こうかな？',
    cond_en: "The centre of chats and snacks",
    memory_en: "What should we put here today?",
    hs: {
      l: 15,
      t: 63,
      w: 21,
      h: 17
    },
    ok: true
  }, {
    id: 'zabuton',
    icon: '🟡',
    name: 'まるい座布団',
    name_en: 'Round cushion',
    src: 'room30_zabuton.webp',
    z: 12,
    always: true,
    cond: 'パンダの定位置',
    memory: 'ふかふかだよ〜',
    cond_en: "Panjiro's usual spot",
    memory_en: "So soft in here",
    hs: {
      l: 46,
      t: 75,
      w: 16,
      h: 11
    },
    ok: true
  }, {
    id: 'plant_large',
    icon: '🪴',
    name: '観葉植物(大)',
    name_en: 'Big houseplant',
    src: 'room30_plant_large.webp',
    z: 14,
    cond: '初回運動',
    memory: '最初の一歩の記念だよ🐼',
    cond_en: "First workout",
    memory_en: "A memento of your first step 🐼",
    hs: {
      l: 62.5,
      t: 54.07,
      w: 9.0,
      h: 25.43
    },
    ok: st.total >= 1
  }, {
    id: 'cushion',
    icon: '🟩',
    name: 'ドット柄クッション',
    name_en: 'Polka-dot cushion',
    src: 'room30_cushion.webp',
    z: 15,
    cond: '運動3回',
    memory: '運動を3回記録した思い出だよ🐼',
    cond_en: "3 workouts",
    memory_en: "From the day you logged three times 🐼",
    hs: {
      l: 36.0,
      t: 74.73,
      w: 8.5,
      h: 9.27
    },
    ok: st.total >= 3
  }, {
    id: 'pawmat',
    icon: '🐾',
    name: '肉球ラグ',
    name_en: 'Paw-print rug',
    src: 'room30_pawmat.webp',
    z: 3,
    cond: 'ウォーキング1回',
    memory: 'いっしょに歩いた記憶だよ',
    cond_en: "1 walk",
    memory_en: "From the walk we took together",
    hs: {
      l: 30.0,
      t: 84.51,
      w: 20.0,
      h: 11.49
    },
    ok: st.walkCount >= 1
  }, {
    id: 'floorlamp',
    icon: '💡',
    name: 'フロアランプ',
    name_en: 'Floor lamp',
    src: 'room30_floorlamp.webp',
    z: 11,
    cond: '夜の記録1回',
    memory: '夜も戻ってきた日のあかり🌙',
    cond_en: "1 evening log",
    memory_en: "A light from the night you came back 🌙",
    hs: {
      l: 19.5,
      t: 40.71,
      w: 7.0,
      h: 30.29
    },
    ok: st.nightCount >= 1
  }, {
    id: 'photoframe',
    icon: '🖼️',
    name: 'フォトフレーム',
    name_en: 'Photo frame',
    src: 'room30_photoframe.webp',
    z: 7,
    cond: '写真つき記録1回',
    memory: '残した思い出のワンシーン',
    cond_en: "1 log with a photo",
    memory_en: "One scene you decided to keep",
    hs: {
      l: 39.5,
      t: 51.9,
      w: 4.5,
      h: 8.1
    },
    ok: st.photoCount >= 1
  }, {
    id: 'bookshelf',
    icon: '📚',
    name: '本棚',
    name_en: 'Bookshelf',
    src: 'room30_bookshelf.webp',
    z: 4,
    cond: '会話した日数3日',
    memory: '会話が増えた記憶だよ',
    cond_en: "Chatted on 3 days",
    memory_en: "From when our chats started adding up",
    hs: {
      l: 73.0,
      t: 52.73,
      w: 11.5,
      h: 26.27
    },
    ok: (ps.talkDays || []).length >= 3
  }, {
    id: 'small_cabinet',
    icon: '🗄️',
    name: '小さな木製収納棚',
    name_en: 'Little wooden cabinet',
    src: 'room30_small_cabinet.webp',
    z: 5,
    cond: 'ミッション5回',
    memory: '部屋を整えた記憶だよ',
    cond_en: "5 missions",
    memory_en: "From the day you tidied up",
    hs: {
      l: 38.0,
      t: 60.0,
      w: 7.5,
      h: 12.0
    },
    ok: st.missionDone >= 5
  }, {
    id: 'ramen_shelf',
    icon: '🍜',
    name: 'ラーメン棚',
    name_en: 'Ramen shelf',
    src: 'room30_ramen_shelf.webp',
    z: 6,
    cond: '食事メモ1回',
    memory: '食べる楽しみの棚だよ🍜',
    cond_en: "1 food note",
    memory_en: "The shelf of tasty things 🍜",
    hs: {
      l: 63.0,
      t: 22.76,
      w: 10.5,
      h: 10.24
    },
    ok: st.foodCount >= 1
  }, {
    id: 'sofa',
    icon: '🛋️',
    name: 'グリーンソファ',
    name_en: 'Green sofa',
    src: 'room30_sofa.webp',
    z: 9,
    cond: 'ミッション30回',
    memory: '一緒にくつろいだ時間だよ',
    cond_en: "30 missions",
    memory_en: "All the time we spent lounging",
    hs: {
      l: 1.5,
      t: 61.39,
      w: 15.5,
      h: 14.61
    },
    ok: st.missionDone >= 30
  }, {
    id: 'neon',
    icon: '💗',
    name: 'ゆるいっぽネオン',
    name_en: 'YuruIppo neon sign',
    src: 'room30_neon.webp',
    z: 8,
    cond: 'パンダポイント100',
    memory: 'ここが帰る場所の目印🐼',
    cond_en: "100 panda points",
    memory_en: "A sign that this is home 🐼",
    hs: {
      l: 63.0,
      t: 10.68,
      w: 13.0,
      h: 9.32
    },
    ok: (state.pandaPoints || 0) >= 100
  }, {
    id: 'dumbbell',
    icon: '🏋️',
    name: 'ダンベル',
    name_en: 'Dumbbells',
    src: 'room30_dumbbell.webp',
    z: 16,
    cond: 'ジム/筋トレ/ストレッチ1回',
    memory: '軽く動いた記憶だよ',
    cond_en: "1 gym / strength / stretch",
    memory_en: "From a gentle bit of movement",
    hs: {
      l: 52.5,
      t: 87.0,
      w: 8.0,
      h: 6.0
    },
    ok: st.gymCount >= 1
  }, {
    id: 'soccer_ball',
    icon: '⚽',
    name: 'サッカーボール',
    name_en: 'Football',
    src: 'room30_soccer_ball.webp',
    z: 17,
    cond: 'ウォーキング/ラン5回',
    memory: '一緒に遊べそうだね⚽',
    cond_en: "5 walks or runs",
    memory_en: "Looks like fun to play with ⚽",
    hs: {
      l: 66.0,
      t: 86.25,
      w: 4.5,
      h: 6.75
    },
    ok: st.walkCount >= 5
  }, {
    id: 'pizza_corner',
    icon: '🍕',
    name: 'ピザ置き場',
    name_en: 'Pizza corner',
    src: 'room30_pizza_corner.webp',
    z: 18,
    cond: '食事メモ3回',
    memory: 'たまのごほうび時間🍕',
    cond_en: "3 food notes",
    memory_en: "For the occasional treat 🍕",
    hs: {
      l: 27.0,
      t: 63.31,
      w: 6.5,
      h: 5.69
    },
    ok: st.foodCount >= 3
  }, {
    id: 'sideboard',
    icon: '🪑',
    name: 'サイドボード',
    name_en: 'Sideboard',
    src: 'room30_sideboard.webp',
    z: 5,
    cond: '記録10回',
    memory: '暮らしが整った日だよ',
    cond_en: "10 logs",
    memory_en: "From when life felt in order",
    hs: {
      l: 27.0,
      t: 53.46,
      w: 11.0,
      h: 9.54
    },
    ok: st.total >= 10
  }, {
    id: 'wall_shelf',
    icon: '📐',
    name: 'ウォールシェルフ',
    name_en: 'Wall shelf',
    src: 'room30_wall_shelf.webp',
    z: 7,
    cond: 'お部屋に5回あそびに来る',
    memory: '飾りたくなった気持ち',
    cond_en: "5 room visits",
    memory_en: "The urge to decorate a little",
    hs: {
      l: 75.5,
      t: 44.42,
      w: 8.0,
      h: 5.58
    },
    ok: (ps.roomVisits || 0) >= 5
  }, {
    id: 'croc_plush',
    icon: '🐊',
    name: 'ワニのぬいぐるみ',
    name_en: 'Crocodile plushie',
    src: 'room30_croc_plush.webp',
    z: 19,
    cond: 'お部屋に10回あそびに来る',
    memory: 'ちょっと不思議な仲間だよ',
    cond_en: "10 room visits",
    memory_en: "A slightly odd little friend",
    hs: {
      l: 1.0,
      t: 79.6,
      w: 7.0,
      h: 8.4
    },
    ok: (ps.roomVisits || 0) >= 10
  }, {
    id: 'crab_plush',
    icon: '🦀',
    name: 'カニのぬいぐるみ',
    name_en: 'Crab plushie',
    src: 'room30_crab_plush.webp',
    z: 20,
    cond: '海や旅行のメモ1回',
    memory: '夏の気分の仲間だよ🦀',
    cond_en: "1 sea or travel note",
    memory_en: "A summery little friend 🦀",
    hs: {
      l: 90.0,
      t: 88.57,
      w: 5.5,
      h: 6.43
    },
    ok: seaNote
  }, {
    id: 'plant_small',
    icon: '🌱',
    name: '観葉植物(小)',
    name_en: 'Small houseplant',
    src: 'room30_plant_small.webp',
    z: 13,
    cond: '記録20回',
    memory: '長く育てた時間だよ',
    cond_en: "20 logs",
    memory_en: "Time you spent growing something",
    hs: {
      l: 85.5,
      t: 77.2,
      w: 5.5,
      h: 10.8
    },
    ok: st.total >= 20
  }, {
    id: 'storagebox',
    icon: '📦',
    name: 'パンダ収納箱',
    name_en: 'Panda storage box',
    src: 'room30_storagebox.webp',
    z: 21,
    cond: '家具5点解放',
    memory: '思い出をしまう場所だよ',
    cond_en: "5 pieces of furniture",
    memory_en: "A place to keep memories",
    hs: {
      l: 8.0,
      t: 77.27,
      w: 7.0,
      h: 8.73
    },
    ok: false
  }, {
    id: 'blanket',
    icon: '🧣',
    name: 'チェック柄ブランケット',
    name_en: 'Checked blanket',
    src: 'room30_blanket.webp',
    z: 22,
    cond: '冬に来店する',
    memory: '温かく過ごした時間',
    cond_en: "Visit in winter",
    memory_en: "Time spent keeping warm",
    hs: {
      l: 9.0,
      t: 64.78,
      w: 6.0,
      h: 6.22
    },
    ok: (month === 12 || month <= 2) && (ps.roomVisits || 0) >= 1
  }, {
    id: 'panda_mug',
    icon: '☕',
    name: 'パンダのマグカップ',
    name_en: 'Panda mug',
    src: 'room30_panda_mug.webp',
    z: 23,
    cond: 'ミッション10回',
    memory: 'ほっと一息のマグだよ',
    cond_en: "10 missions",
    memory_en: "A mug for a proper breather",
    hs: {
      l: 34.0,
      t: 63.56,
      w: 3.6,
      h: 4.94
    },
    ok: st.missionDone >= 10
  }, {
    id: 'moonlamp',
    icon: '🌙',
    name: '月のランプ',
    name_en: 'Moon lamp',
    src: 'room30_moonlamp.webp',
    z: 24,
    cond: '記録30回',
    memory: '眠れない夜の灯りだよ',
    cond_en: "30 logs",
    memory_en: "A light for sleepless nights",
    hs: {
      l: 77.0,
      t: 35.25,
      w: 5.0,
      h: 9.15
    },
    ok: st.total >= 30
  }, {
    id: 'slippers',
    icon: '🩴',
    name: 'ルームスリッパ',
    name_en: 'Room slippers',
    src: 'f39_slippers.webp',
    z: 31,
    cond: '記録5回',
    memory: 'ただいまの合図だよ',
    cond_en: "5 logs",
    memory_en: "The little sign of coming home",
    hs: {
      l: 20.0,
      t: 87.32,
      w: 9.0,
      h: 7.68
    },
    ok: st.total >= 5
  }, {
    id: 'small_rug',
    icon: '🟪',
    name: '小さなラグ',
    name_en: 'Small rug',
    src: 'f39_small_rug.webp',
    z: 14,
    cond: 'ストレッチ5回',
    memory: 'のびのびした時間の記憶',
    cond_en: "5 stretches",
    memory_en: "From time spent stretching out",
    hs: {
      l: 63.0,
      t: 85.94,
      w: 14.0,
      h: 9.06
    },
    ok: st.stretchCount >= 5
  }, {
    id: 'desklight',
    icon: '🔆',
    name: '卓上ライト',
    name_en: 'Desk light',
    src: 'f39_desklight.webp',
    z: 26,
    cond: '夜の記録5回',
    memory: '夜のお供のあかり',
    cond_en: "5 evening logs",
    memory_en: "A light that keeps you company at night",
    hs: {
      l: 28.5,
      t: 44.78,
      w: 5.0,
      h: 8.42
    },
    ok: st.nightCount >= 5
  }, {
    id: 'poster',
    icon: '🖼',
    name: 'パンダポスター',
    name_en: 'Panda poster',
    src: 'f39_poster.webp',
    z: 6,
    cond: '朝の運動5回',
    memory: '朝が気持ちよかった日の記憶☀️',
    cond_en: "5 morning workouts",
    memory_en: "From a morning that felt good ☀️",
    hs: {
      l: 76.5,
      t: 20.7,
      w: 7.0,
      h: 13.3
    },
    ok: st.morningCount >= 5
  }, {
    id: 'ramen_noren',
    icon: '🏮',
    name: 'ラーメンのれん',
    name_en: 'Ramen curtain',
    src: 'f39_ramen_noren.webp',
    z: 6,
    cond: '食事メモ5回',
    memory: 'おいしい記憶が増えてきた🍜',
    cond_en: "5 food notes",
    memory_en: "Tasty memories are piling up 🍜",
    hs: {
      l: 63.0,
      t: 39.66,
      w: 8.0,
      h: 7.34
    },
    ok: st.foodCount >= 5
  }, {
    id: 'wallclock',
    icon: '🕐',
    name: 'まるい壁時計',
    name_en: 'Round wall clock',
    src: 'f39_wallclock.webp',
    z: 6,
    cond: '7日つづけて記録',
    memory: '続いた日々の記憶だよ',
    cond_en: "7 days in a row",
    memory_en: "From days that kept going",
    hs: {
      l: 77.5,
      t: 10.25,
      w: 6.5,
      h: 9.75
    },
    ok: streak >= 7
  }, {
    id: 'tissuebox',
    icon: '🧻',
    name: 'ティッシュ箱',
    name_en: 'Tissue box',
    src: 'f39_tissuebox.webp',
    z: 27,
    cond: '記録15回',
    memory: '生活感がちょっと増えたね',
    cond_en: "15 logs",
    memory_en: "A bit more lived-in now",
    hs: {
      l: 34.0,
      t: 48.29,
      w: 4.5,
      h: 4.91
    },
    ok: st.total >= 15
  }, {
    id: 'curtain_charm',
    icon: '🔔',
    name: 'カーテンのチャーム',
    name_en: 'Curtain charm',
    src: 'f39_curtain_charm.webp',
    z: 6,
    cond: 'お部屋に20回あそびに来る',
    memory: 'よく来てくれる人へのお礼🐼',
    cond_en: "20 room visits",
    memory_en: "A thank you for coming by so often 🐼",
    hs: {
      l: 55.5,
      t: 31.23,
      w: 3.2,
      h: 8.77
    },
    ok: (ps.roomVisits || 0) >= 20
  }, {
    id: 'panda_plush',
    icon: '🧸',
    name: 'パンダのぬいぐるみ',
    name_en: 'Panda plushie',
    src: 'f39_panda_plush.webp',
    z: 28,
    cond: '記録50回',
    memory: 'ずっと一緒にいた証だよ',
    cond_en: "50 logs",
    memory_en: "Proof we have been together all along",
    hs: {
      l: 3.0,
      t: 60.77,
      w: 5.5,
      h: 8.73
    },
    ok: st.total >= 50
  }, {
    id: 'wall_garland',
    icon: '🎀',
    name: 'お祝いガーランド',
    name_en: 'Party garland',
    src: 'f39_wall_garland.webp',
    z: 1,
    cond: '記録100回',
    memory: '100回。もう立派な習慣だね🎉',
    cond_en: "100 logs",
    memory_en: "One hundred. A proper habit now 🎉",
    hs: {
      l: 24.0,
      t: 0.55,
      w: 22.0,
      h: 10.45
    },
    ok: st.total >= 100
  }];
  return L;
}
const FURN_CACHE = {};
function furnDayNum(ts) {
  const d = new Date(ts);
  return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate();
}
function room30Furniture(state, streak, commit) {
  const L = room30Eligibility(state, streak);
  const uid = state && state.auth,
    key = uid || 'guest',
    c = FURN_CACHE[key];
  const grown = L.filter(i => !i.always);
  const sb = L.find(i => i.id === 'storagebox');
  let memo = null,
    changed = false;
  let saved = null;
  try {
    saved = loadRoomUnlockMemo(uid);
  } catch (e) {}
  if (c && (c.failed || !saved)) {
    memo = JSON.parse(JSON.stringify(c.memo));
    if (saved) {
      for (const f of ['seen', 'everOk']) (saved[f] || []).forEach(id => {
        if (memo[f].indexOf(id) < 0) memo[f].push(id);
      });
      if (Array.isArray(saved.owned)) saved.owned.forEach(o => {
        if (!memo.owned.some(x => x.id === o.id)) memo.owned.push(o);
      });
      memo.lastGrantDay = Math.max(Number(memo.lastGrantDay) || 0, Number(saved.lastGrantDay) || 0);
    }
  } else memo = saved;
  if (!memo || !Array.isArray(memo.owned)) {
    const legacy = {},
      old = (state.reports || []).filter(r => !r.fc);
    (memo && memo.everOk || []).forEach(id => {
      legacy[ROOM30_ID_MIGRATE[id] || id] = true;
    });
    if (memo || old.length) {
      const E = room30Eligibility({
        ...state,
        reports: old
      }, calcStreak(old)).filter(i => !i.always);
      const esb = E.find(i => i.id === 'storagebox');
      esb.ok = E.filter(i => i.id !== 'storagebox' && i.ok).length >= 5;
      E.forEach(i => {
        if (i.ok) legacy[i.id] = true;
      });
    }
    const owned = grown.filter(i => legacy[i.id]).map(i => ({
      id: i.id,
      day: 0
    }));
    memo = {
      seen: memo ? memo.seen : L.filter(i => i.always).map(i => i.id).concat(owned.map(o => o.id)),
      everOk: (memo ? memo.everOk : []).slice(),
      owned,
      lastGrantDay: 0
    };
    changed = true;
  }
  for (const o of memo.owned) if (memo.everOk.indexOf(o.id) < 0) {
    memo.everOk.push(o.id);
    changed = true;
  }
  const base = JSON.parse(JSON.stringify(memo));
  const has = {};
  memo.owned.forEach(o => {
    has[o.id] = true;
  });
  sb.ok = grown.filter(i => i.id !== 'storagebox' && has[i.id]).length >= 5;
  const today = furnDayNum(Date.now());
  const last = Number(memo.lastGrantDay) || 0;
  if ((commit || !(c && c.failed)) && today > last && !memo.owned.some(o => o.day === today)) {
    const pick = grown.find(i => i.ok && !i.future && !has[i.id]);
    if (pick) {
      memo.owned.push({
        id: pick.id,
        day: today
      });
      memo.everOk.push(pick.id);
      memo.lastGrantDay = today;
      has[pick.id] = true;
      changed = true;
    }
  }
  if (commit && (changed || c && c.failed)) {
    if (saveRoomUnlockMemo(uid, memo)) FURN_CACHE[key] = {
      memo
    };else {
      FURN_CACHE[key] = {
        memo: base,
        failed: true
      };
      memo = base;
      for (const k in has) delete has[k];
      base.owned.forEach(o => {
        has[o.id] = true;
      });
    }
  }
  return L.map(i => {
    const owned = !!(i.always || has[i.id]);
    return {
      ...i,
      ok: owned,
      waiting: !owned && !!i.ok && !i.future
    };
  });
}
function room30Items(state, streak) {
  return room30Furniture(state, streak, false);
}
function room30Memories(state, streak) {
  const st = roomStats(state, streak);
  const ps = loadPandaStats(state && state.auth);
  return [{
    id: 'chat',
    icon: '💬',
    name: 'はじめての会話',
    name_en: 'First chat',
    cond: 'パンダと1回お話',
    cond_en: 'Chat with Panjiro once',
    ok: (ps.talkTotal || 0) >= 1
  }, {
    id: 'timecapsule',
    icon: '⏳',
    name: '未来への手紙',
    name_en: 'Letter to the future',
    cond: 'タイムカプセル1通',
    cond_en: 'Save one time capsule',
    ok: (state.timeCapsules || []).length >= 1
  }, {
    id: 'missionPlant',
    icon: '🌿',
    name: 'ミッション若葉',
    name_en: 'Mission sprout',
    cond: 'ミッション5回',
    cond_en: '5 missions done',
    ok: st.missionDone >= 5
  }, {
    id: 'crown',
    icon: '👑',
    name: '常連の王冠',
    name_en: "A regular's crown",
    cond: '7日続けて会えた記念',
    cond_en: '7 days of visits',
    ok: st.streak >= 7
  }].map(m => {
    try {
      const memo = loadRoomUnlockMemo(state && state.auth);
      if (memo && memo.everOk.indexOf(m.id) >= 0) m.ok = true;
    } catch (e) {}
    return m;
  });
}
function pandaImgFor(temp, ramenOk, hour) {
  const h = hour === undefined ? new Date().getHours() : hour;
  let st = 'normal';
  if (temp === 'happy') st = 'happy';else if (temp === 'ramen') st = 'ramen';else if (h >= 23 || h < 5) st = 'sleepy';
  if (!pandaState30Ready(st)) st = 'normal';
  return PANDA30[st];
}
const ROOM_TALKLOG_KEY = 'yurutore_room_talklog_v1';
const ROOM_SETTINGS_KEY = 'yurutore_room_settings_v1';
const ROOM_SETTINGS_DEFAULT = {
  motion: true,
  sound: true,
  night: 'auto'
};
function roomTodaySeed() {
  const d = new Date();
  return d.getFullYear() * 10000 + d.getMonth() * 100 + d.getDate();
}
const ROOM_TODAY_MONOLOGUE = {
  morning: ['あさの ひかり、きもちいいな〜', 'ふぁ〜、よく ねむれたなぁ。', 'きょうは いい てんきみたい。', 'まどの そと、あかるくなってきたね。', 'んー、そろそろ おきようかな。', 'あさの くうき、すきだなぁ。', 'カーテン あけると うれしくなるね。'],
  noon: ['きょうは まどべで ぼーっとする ひ。', 'ざぶとん、やっぱり おちつくなぁ。', 'おひるって なんだか のんびりするね。', 'ゆかが あったかくて きもちいい〜', 'ふふ、なんだか ごきげんだなぁ。', 'すこし おなか すいたかも。', 'くび かしげると せかいが かたむくね。'],
  evening: ['ゆうやけ、きれいだなぁ。', 'いちにち、あっというまだったね。', 'そろそろ ゆうがたかぁ。', 'あかねいろの へや、すきだなぁ。', 'かぜが すこし ひんやりしてきたね。', 'んーっと、せのび いっかい。'],
  night: ['よるの へやって しずかで いいね。', 'あかりの そば、あったかいなぁ。', 'ほし、みえるかな〜。', 'よるは のんびり できるね。', 'ぬくぬく、しあわせだなぁ。', 'ふぁ〜、ちょっと ねむいかも。'],
  deepnight: ['そろそろ ねむくなってきたかも。', 'ん〜、まぶたが おもいなぁ。', 'しずかな よる、すきだよ。', 'ゆめ、みられるかな〜。', 'すぅ…すぅ…。']
};
const ROOM_TODAY_MONOLOGUE_EN = {
  morning: ['Morning light. Nice.', 'Mmm… slept well.', 'Looks like a good day out there.', 'Getting brighter outside.', 'Maybe I should get up. Maybe.', 'I like the air in the morning.', 'Opening the curtains always helps.'],
  noon: ['Today is a window-staring day.', 'This cushion. Perfect.', 'Afternoons are for going slow.', 'The floor is warm right here.', 'Feeling quite pleased with things.', 'Bit peckish, maybe.', 'Tilt your head and the world tilts too.'],
  evening: ['The sunset is doing something nice.', 'That day went fast.', 'Evening already.', 'I like the room this colour.', 'Air is getting cooler.', 'One stretch. There.'],
  night: ['Quiet in here tonight.', 'Warm near the lamp.', 'Wonder if the stars are out.', 'Nights are easy.', 'Cosy. Very cosy.', 'Mmm… a bit sleepy.'],
  deepnight: ['Getting sleepy now.', 'Eyelids are heavy.', 'I like quiet nights.', 'Hope I dream about ramen.', 'zzz…']
};
function roomTodayMonologue(bandId) {
  const DB = ytGetLang() !== 'ja' ? ROOM_TODAY_MONOLOGUE_EN : ROOM_TODAY_MONOLOGUE;
  const pool = DB[bandId] || DB.noon;
  const off = {
    morning: 0,
    noon: 1,
    evening: 2,
    night: 3,
    deepnight: 4
  }[bandId] || 0;
  return pool[(roomTodaySeed() + off * 3) % pool.length];
}
const PANDA42_DIR = 'assets/panda-room/v42/';
const PANDA42_STATES = ['normal', 'window', 'eat', 'relax_floor', 'workout', 'sofa'];
const PANDA42_READY = ['normal', 'window', 'eat', 'pizza', 'relax_floor', 'workout', 'sofa', 'beer'];
const PANDA42_ACTIONS = {
  normal: {
    src: 'panda42_normal.webp',
    fallback: 'normal',
    left: 46.7,
    top: 53.5,
    width: 13.8,
    height: 31.08,
    tapLeft: 45.7,
    tapTop: 52.5,
    tapWidth: 15.8,
    tapHeight: 33.08,
    zIndex: 4,
    hide: []
  },
  window: {
    src: 'panda42_window.webp',
    fallback: 'normal',
    left: 31.5,
    top: 51.9,
    width: 13.0,
    height: 32.14,
    tapLeft: 30.5,
    tapTop: 50.9,
    tapWidth: 15.0,
    tapHeight: 34.14,
    zIndex: 4,
    hide: []
  },
  eat: {
    src: 'panda42_eat.webp',
    fallback: 'ramen',
    left: 32.0,
    top: 53.2,
    width: 20.0,
    height: 31.76,
    tapLeft: 35.0,
    tapTop: 52.2,
    tapWidth: 18.0,
    tapHeight: 31.22,
    zIndex: 4,
    hide: ['table', 'mug', 'tissue']
  },
  pizza: {
    src: 'panda42_pizza.webp',
    fallback: 'ramen',
    left: 31.0,
    top: 52.1,
    width: 25.0,
    height: 34.9,
    tapLeft: 37.0,
    tapTop: 51.1,
    tapWidth: 20.0,
    tapHeight: 35.15,
    zIndex: 4,
    hide: ['table', 'mug', 'tissue']
  },
  relax_floor: {
    src: 'panda42_relax_floor.webp',
    fallback: 'sleepy',
    left: 33.0,
    top: 60.0,
    width: 27.0,
    height: 30.44,
    tapLeft: 33.62,
    tapTop: 64.48,
    tapWidth: 19.82,
    tapHeight: 26.35,
    zIndex: 4,
    hide: []
  },
  workout: {
    src: 'panda42_workout.webp',
    fallback: 'normal',
    left: 50.0,
    top: 54.2,
    width: 19.0,
    height: 31.85,
    tapLeft: 50.52,
    tapTop: 53.2,
    tapWidth: 19.48,
    tapHeight: 33.85,
    zIndex: 4,
    hide: ['gym']
  },
  sofa: {
    src: 'panda42_sofa.webp',
    fallback: 'normal',
    left: 29.5,
    top: 48.7,
    width: 22.0,
    height: 28.76,
    tapLeft: 30.26,
    tapTop: 48.56,
    tapWidth: 16.74,
    tapHeight: 24.72,
    zIndex: 4,
    hide: ['sofa']
  },
  beer: {
    src: 'panda42_beer.webp',
    fallback: 'normal',
    left: 32.0,
    top: 60.7,
    width: 31.0,
    height: 31.34,
    tapLeft: 39.06,
    tapTop: 60.33,
    tapWidth: 24.01,
    tapHeight: 32.71,
    zIndex: 4,
    hide: ['table', 'mug', 'tissue']
  }
};
const ROOM42_FRONT_LAYERS = [];
const PANDA42_WEIGHTS = {
  morning: {
    window: 40,
    normal: 30,
    workout: 20,
    sofa: 10
  },
  noon: {
    workout: 30,
    normal: 25,
    window: 15,
    eat: 15,
    relax_floor: 15
  },
  evening: {
    eat: 35,
    window: 25,
    sofa: 20,
    normal: 10,
    relax_floor: 10
  },
  night: {
    sofa: 40,
    relax_floor: 25,
    eat: 15,
    window: 10,
    normal: 10
  },
  deepnight: {
    relax_floor: 60,
    sofa: 30,
    normal: 10
  }
};
const PANDA42_BLOCK_MIN = 60;
function panda42FallbackAction(action, bandId, okSet) {
  if (action === 'sofa' && !(okSet && okSet.sofa)) return bandId === 'morning' ? 'normal' : 'relax_floor';
  if (action === 'workout' && !(okSet && okSet.dumbbell)) return 'normal';
  return action;
}
function panda42BoostShare(pool, key, factor, cap) {
  if (!pool[key]) return;
  const total = Object.keys(pool).reduce((s, k) => s + pool[k], 0);
  const rest = total - pool[key];
  if (rest <= 0) return;
  const target = Math.min(pool[key] / total * factor, cap === undefined ? 0.5 : cap);
  pool[key] = Math.max(1, Math.round(target * rest / (1 - target)));
}
function panda42PickAction({
  bandId,
  okSet,
  userId,
  now,
  exercisedToday,
  ramenOk
}) {
  const d = now || new Date();
  const weights = PANDA42_WEIGHTS[bandId] || PANDA42_WEIGHTS.noon;
  const pool = {};
  Object.keys(weights).forEach(act => {
    const to = panda42FallbackAction(act, bandId, okSet);
    pool[to] = (pool[to] || 0) + weights[act];
  });
  if (exercisedToday) panda42BoostShare(pool, 'workout', 1.5, 0.5);
  if (ramenOk) panda42BoostShare(pool, 'eat', 1.15, 0.5);
  const keys = Object.keys(pool).filter(k => pool[k] > 0);
  if (!keys.length) return 'normal';
  const total = keys.reduce((s, k) => s + pool[k], 0);
  const block = Math.floor((d.getHours() * 60 + d.getMinutes()) / PANDA42_BLOCK_MIN);
  const seed = fnv1a([userId || 'guest', todayStrLocal(d), bandId, String(block)].join('|'));
  let r = seed % total;
  for (const k of keys) {
    r -= pool[k];
    if (r < 0) return k;
  }
  return keys[keys.length - 1];
}
const PANDA42_EAT_PIZZA_PCT = 25;
const PANDA42_BEER_PCT=0;
const PANDA42_BEER_BANDS = ['night'];
const PANDA42_BEER_BASE = ['sofa', 'eat'];
function panda42BlockRoll(salt, userId, now, bandId) {
  const d = now || new Date();
  const block = Math.floor((d.getHours() * 60 + d.getMinutes()) / PANDA42_BLOCK_MIN);
  return fnv1a([salt, userId || 'guest', todayStrLocal(d), bandId, String(block)].join('|')) % 100;
}
function panda42PickPose({
  action,
  bandId,
  userId,
  now
}) {
  if (PANDA42_BEER_BANDS.indexOf(bandId) >= 0 && PANDA42_BEER_BASE.indexOf(action) >= 0) {
    if (panda42BlockRoll('beer', userId, now, bandId) < PANDA42_BEER_PCT) return 'beer';
  }
  if (action === 'eat') {
    return panda42BlockRoll('meal', userId, now, bandId) < PANDA42_EAT_PIZZA_PCT ? 'pizza' : 'eat';
  }
  return action;
}
function roomActionOverride() {
  try {
    const q = new URLSearchParams(window.location.search).get('action');
    return q && PANDA42_STATES.indexOf(q) >= 0 ? q : null;
  } catch (e) {
    return null;
  }
}
const PANDA42_VARIANT_POSE = {
  ramen: 'eat',
  pizza: 'pizza'
};
function roomVariantOverride() {
  try {
    const q = new URLSearchParams(window.location.search).get('variant');
    return q && PANDA42_VARIANT_POSE[q] ? PANDA42_VARIANT_POSE[q] : null;
  } catch (e) {
    return null;
  }
}
function roomMiniFast() {
  try {
    return new URLSearchParams(window.location.search).get('mini') === '1';
  } catch (e) {
    return false;
  }
}
const PANDA42_MINI = {
  normal: {
    first: [3000, 8000],
    delay: [9000, 22000],
    acts: [{
      id: 'blink',
      cls: 'mini-blink',
      dur: 440,
      w: 4
    }, {
      id: 'tilt',
      cls: 'mini-tilt',
      dur: 1500,
      w: 3
    }, {
      id: 'wave',
      cls: 'mini-wave',
      dur: 1300,
      w: 2
    }]
  },
  window: {
    first: [5000, 10000],
    delay: [15000, 30000],
    acts: [{
      id: 'gaze',
      cls: 'mini-gaze',
      dur: 2400,
      w: 3
    }, {
      id: 'lean',
      cls: 'mini-lean',
      dur: 2800,
      w: 2
    }]
  },
  eat: {
    first: [3000, 7000],
    delay: [8000, 18000],
    acts: [{
      id: 'slurp',
      cls: 'mini-slurp',
      dur: 900,
      w: 5,
      fx: 'ズズ…',
      fxChance: 0.35,
      fxDur: 1300,
      fxAt: {
        left: 58,
        top: -4
      }
    }, {
      id: 'blink',
      cls: 'mini-blink',
      dur: 440,
      w: 2
    }]
  },
  pizza: {
    first: [3000, 7000],
    delay: [8000, 18000],
    acts: [{
      id: 'bite',
      cls: 'mini-bite',
      dur: 950,
      w: 5,
      fx: '🍕',
      fxEmoji: true,
      fxChance: 0.22,
      fxDur: 1300,
      fxAt: {
        left: 62,
        top: -7
      }
    }, {
      id: 'munch',
      cls: 'mini-bite',
      dur: 950,
      w: 3
    }, {
      id: 'blink',
      cls: 'mini-blink',
      dur: 440,
      w: 2
    }]
  },
  relax_floor: {
    first: [5000, 10000],
    delay: [12000, 28000],
    acts: [{
      id: 'breathe',
      cls: 'mini-breathe',
      dur: 3200,
      w: 4
    }, {
      id: 'sleepz',
      cls: 'mini-breathe',
      dur: 3200,
      w: 2,
      fx: 'Z z',
      fxChance: 1,
      fxDur: 3000,
      fxAt: {
        left: 74,
        top: -6
      },
      fxSlow: true
    }]
  },
  workout: {
    first: [3000, 8000],
    delay: [10000, 25000],
    acts: [{
      id: 'reps',
      cls: 'mini-reps',
      dur: 2600,
      w: 1,
      fx: '💦',
      fxEmoji: true,
      fxChance: 0.3,
      fxDur: 1500,
      fxAt: {
        left: 48,
        top: -10
      }
    }]
  },
  sofa: {
    first: [4000, 9000],
    delay: [12000, 28000],
    acts: [{
      id: 'shift',
      cls: 'mini-shift',
      dur: 1900,
      w: 3
    }, {
      id: 'sigh',
      cls: 'mini-sigh',
      dur: 1700,
      w: 2,
      fx: 'ふぅ〜',
      fxChance: 0.3,
      fxDur: 1400,
      fxAt: {
        left: 46,
        top: -10
      }
    }]
  },
  beer: {
    first: [4000, 9000],
    delay: [15000, 30000],
    acts: [{
      id: 'cheers',
      cls: 'mini-cheers',
      dur: 1000,
      w: 4,
      fx: 'ぷは〜',
      fxChance: 0.25,
      fxDur: 1400,
      fxAt: {
        left: 30,
        top: -11
      }
    }, {
      id: 'blink',
      cls: 'mini-blink',
      dur: 440,
      w: 2
    }]
  }
};
function usePanjiroMiniAction({
  pose,
  enabled,
  fast
}) {
  const [mini, setMini] = useState(null);
  const timerRef = useRef(null);
  const restartRef = useRef(null);
  useEffect(() => {
    const stop = () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
        timerRef.current = null;
      }
    };
    stop();
    setMini(null);
    restartRef.current = null;
    const cfg = PANDA42_MINI[pose];
    if (!enabled || !cfg || !cfg.acts || !cfg.acts.length) return stop;
    let alive = true,
      turn = 0;
    const rnd = (lo, hi) => lo + Math.random() * (hi - lo);
    const pick = () => {
      if (fast) return cfg.acts[turn++ % cfg.acts.length];
      const tot = cfg.acts.reduce((n, a) => n + (a.w || 1), 0);
      let r = Math.random() * tot;
      for (const a of cfg.acts) {
        r -= a.w || 1;
        if (r < 0) return a;
      }
      return cfg.acts[cfg.acts.length - 1];
    };
    const schedule = first => {
      if (!alive) return;
      const range = first ? cfg.first : cfg.delay;
      const wait = fast ? rnd(800, 2400) : rnd(range[0], range[1]);
      stop();
      timerRef.current = setTimeout(run, wait);
    };
    const run = () => {
      if (!alive) return;
      const a = pick();
      const showFx = !!(a.fx && (fast || Math.random() < (a.fxChance || 0)));
      setMini({
        id: a.id,
        cls: a.cls,
        fx: showFx ? a.fx : null,
        fxAt: a.fxAt,
        fxSlow: !!a.fxSlow,
        fxEmoji: !!a.fxEmoji
      });
      const dur = Math.max(a.dur || 1000, showFx ? a.fxDur || 1400 : 0);
      stop();
      timerRef.current = setTimeout(() => {
        if (!alive) return;
        setMini(null);
        schedule(false);
      }, dur);
    };
    restartRef.current = () => {
      if (!alive) return;
      stop();
      setMini(null);
      schedule(false);
    };
    schedule(true);
    return () => {
      alive = false;
      restartRef.current = null;
      stop();
    };
  }, [pose, enabled, fast]);
  const interrupt = () => {
    if (restartRef.current) restartRef.current();
  };
  return {
    mini,
    interrupt
  };
}
function prefersReducedMotion() {
  try {
    return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion:reduce)').matches);
  } catch (e) {
    return false;
  }
}
function useRoomOnScreen(ref, paused) {
  const [visible, setVisible] = useState(true);
  const [inView, setInView] = useState(true);
  useEffect(() => {
    const onVis = () => setVisible(document.visibilityState !== 'hidden');
    onVis();
    document.addEventListener('visibilitychange', onVis);
    return () => document.removeEventListener('visibilitychange', onVis);
  }, []);
  useEffect(() => {
    const el = ref && ref.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver(es => {
      if (es && es.length) setInView(es[es.length - 1].isIntersecting);
    }, {
      threshold: 0.01
    });
    io.observe(el);
    return () => io.disconnect();
  }, [ref]);
  return visible && inView && !paused;
}
function panda42AssetReady(action) {
  return PANDA42_READY.indexOf(action) >= 0;
}
function panda42FallbackImg(action, temp) {
  if (temp === 'happy' && pandaState30Ready('happy')) return PANDA30.happy;
  const a = PANDA42_ACTIONS[action] || PANDA42_ACTIONS.normal;
  let st = a.fallback || 'normal';
  if (!pandaState30Ready(st)) st = 'normal';
  return PANDA30[st];
}
const ROOM_TALK_DB_EN = {
  greet: {
    longAway: ["{name}! I missed you 🐼💕", "Ah, {name} is here! I rolled over from happiness", "Welcome back. Seeing you made my whole day 🌸", "I was right here waiting. So glad you came 🐼", "{name}, let's just take it easy together today ☕"],
    shortAway: ["Oh, {name}! Good to see you again 🐼", "Welcome back. The room feels brighter now 🌼", "Come on in, {name}. Stay as long as you like", "Thanks for coming by. Tail wagging over here 🐼", "Yay, {name} is here. Let's be cosy today"],
    firstToday: ["Happy you came by today, {name} 🐼", "Hey {name}. Let's have a gentle one", "Something about you being here is calming 🌿", "Come in, come in. Tea? ☕", "Today's {name} looks good to me"],
    revisit: ["Back again? Always welcome 🌸", "Twice in one day. I'm honoured 🐼", "Oh, hello again", "You can come as often as you like"]
  },
  reward: ["Something new turned up in the room. Have a look 🎁", "The room grew a little. Go on, take a peek", "A little gift arrived for you 🐼"],
  time: {
    morning: ["Morning light feels nice, doesn't it 🌅", "Just woke up. Still a bit fuzzy 🐼", "No rush this morning. Take your time"],
    noon: ["Afternoons make me sleepy ☀️", "Halfway through the day. Doing fine", "Lunch was good. Now, a little lie down"],
    evening: ["The light turns orange around now 🌇", "Evening already. That went quick", "Thinking about ramen. Only thinking 🍜"],
    night: ["Nice and quiet tonight 🌙", "Late already. Don't stay up too long", "Sleepy… but glad you're here 🐼"]
  },
  state: {
    done: ["You moved today. I saw it 🐼", "Today's done. Rest is allowed now", "That was plenty. Really"],
    rest: ["No pressure today. Just visiting is fine", "Rest days count too 🐼", "Nothing needs doing right now"]
  },
  weekday: {
    0: ["Sundays are for slow things 🐼", "Sunday evenings feel a bit soft. Tea? ☕"],
    1: ["Monday. A gentle start is fine", "Begin the week with a deep breath 🌸"],
    2: ["Tuesdays go at their own pace", "Tuesday is quietly impressive, I think 🐼"],
    3: ["Wednesday, middle of the week. Well done", "Wednesday is a good day for water 🥛"],
    4: ["Thursday. Nearly there", "Weekend is close. Easy does it"],
    5: ["Friday! The best evening of the week 🌙", "Made it to Friday. Nice one"],
    6: ["Saturday. Nowhere to be 🐼", "Saturdays were made for lying down"]
  },
  themes: [{
    id: 'bread',
    label: 'Baking',
    lines: ["Thinking of baking some bread later 🍞", "Still working on my bamboo bread recipe", "Warm bread smell is basically happiness", "I'd like to poke some soft dough 🐼"]
  }, {
    id: 'reading',
    label: 'Reading',
    lines: ["Might reread something from the shelf today 📚", "Was just reading. It was a good one", "Recommend me a book sometime, {name}", "Books let you travel without leaving the room 🐼"]
  }, {
    id: 'clean',
    label: 'Tidying',
    lines: ["Tidied one corner today. One is enough", "Wiped the table. Big achievement 🐼", "A tidy room makes naps better", "Tomorrow I'll do another corner. Maybe"]
  }, {
    id: 'ramen',
    label: 'Ramen',
    lines: ["Craving ramen a little 🍜", "Ramen counts as culture, I've decided", "Someday let's have ramen together, {name}", "Thinking about noodles. As usual 🐼"]
  }, {
    id: 'nap',
    label: 'Napping',
    lines: ["Perfect napping weather today 😴", "Naps are a skill. I'm quite good", "The floor is warm right here", "Five more minutes. Then five more 🐼"]
  }, {
    id: 'window',
    label: 'Window watching',
    lines: ["Been watching the clouds go by", "The view from here is nice today 🌿", "Doing nothing is a fine plan", "Sky's a good colour, isn't it"]
  }],
  tap: ["Hm? Did you call? 🐼", "That tickles", "One more pat, please", "Hello there", "I was just resting my eyes 🐼", "Yes? I'm listening"],
  generic: ["Nothing much happening. That's the good part 🐼", "Just being here counts, you know", "Take it easy today, {name}", "I'm not going anywhere", "Snack? I mean, if you want", "Slow is still moving 🐼"]
};
function roomTalkDB() {
  return ytGetLang() !== 'ja' ? ROOM_TALK_DB_EN : ROOM_TALK_DB;
}
const PANDA42_TALK = {
  normal: ['よんだ〜？🐼', 'ここでのんびりしてたよ〜', 'なんにもしてない時間、すきだなぁ'],
  window: ['ぼーっとする時間も大事だよ〜', '外、いい天気だね🐼', '何も考えない時間も好き〜'],
  eat: ['一口いる？🍜', '運動のあとのごはん最高〜', 'これは飯テロじゃないよ…たぶん'],
  relax_floor: ['床と仲良くしてた〜', '今日はここから動かないかも', 'ゴロゴロも立派な予定です🐼'],
  workout: ['もう1回だけやろっかな', 'がんばりすぎは禁止〜', 'ちょっとだけ動いた！えらい！'],
  sofa: ['ここ、落ち着く〜', '今日はゆっくりしよ', '座ったら動けなくなった🐼'],
  pizza: ['ピザは別腹だよ〜🍕', '一枚だけのつもりだったんだけど…', 'チーズ伸びすぎ〜！', '運動したからゼロカロリー…ってことで🐼'],
  beer: ['今日はおつかれさま〜🐼', 'ぷは〜……って言ってみたかった', '枝豆も欲しくなってきた…', '今日はのんびり夜です']
};
const PJ47_ENABLED = true;
const PJ47_DIR = 'assets/panda-room/v47/';
const PJ47_POSES = {
  normal: {
    src: '01_panjiro_room_normal.svg',
    left: 42.76,
    top: 50.46,
    width: 21.05,
    height: 34.83,
    tapLeft: 43.39,
    tapTop: 49.83,
    tapWidth: 19.21,
    tapHeight: 35.64,
    zIndex: 4,
    hide: []
  },
  side: {
    src: '02_panjiro_room_side.svg',
    left: 43.35,
    top: 50.46,
    width: 18.99,
    height: 34.24,
    tapLeft: 45.09,
    tapTop: 49.83,
    tapWidth: 15.83,
    tapHeight: 35.64,
    zIndex: 4,
    hide: []
  },
  back: {
    src: '03_panjiro_room_back.svg',
    left: 42.44,
    top: 48.95,
    width: 21.15,
    height: 38.13,
    tapLeft: 43.65,
    tapTop: 49.83,
    tapWidth: 18.7,
    tapHeight: 35.64,
    zIndex: 4,
    hide: []
  },
  sit: {
    src: '04_panjiro_room_sit.svg',
    left: 44.59,
    top: 56.14,
    width: 16.75,
    height: 30.2,
    tapLeft: 44.66,
    tapTop: 56.57,
    tapWidth: 16.68,
    tapHeight: 28.91,
    zIndex: 4,
    hide: []
  },
  mug: {
    src: '05_panjiro_room_mug.svg',
    left: 44.84,
    top: 56.46,
    width: 16.54,
    height: 29.82,
    tapLeft: 44.71,
    tapTop: 56.57,
    tapWidth: 16.58,
    tapHeight: 28.91,
    zIndex: 4,
    hide: []
  },
  phone: {
    src: '06_panjiro_room_phone.svg',
    left: 44.82,
    top: 56.44,
    width: 16.48,
    height: 29.72,
    tapLeft: 44.69,
    tapTop: 56.57,
    tapWidth: 16.62,
    tapHeight: 28.91,
    zIndex: 4,
    hide: []
  },
  goron: {
    src: '07_panjiro_room_goron.svg',
    left: 37.71,
    top: 61.81,
    width: 24.77,
    height: 24.77,
    tapLeft: 37.4,
    tapTop: 62.19,
    tapWidth: 25.2,
    tapHeight: 23.29,
    zIndex: 4,
    hide: []
  },
  drowsy: {
    src: '08_panjiro_room_drowsy.svg',
    left: 43.46,
    top: 56.61,
    width: 16.63,
    height: 29.98,
    tapLeft: 43.49,
    tapTop: 56.57,
    tapWidth: 17.02,
    tapHeight: 28.91,
    zIndex: 4,
    hide: []
  },
  sleep: {
    src: '09_panjiro_room_sleep.svg',
    left: 37.27,
    top: 59.88,
    width: 25.29,
    height: 25.29,
    tapLeft: 37.0,
    tapTop: 59.94,
    tapWidth: 26.0,
    tapHeight: 25.54,
    zIndex: 4,
    hide: []
  },
  stretch: {
    src: '10_panjiro_room_stretch.svg',
    left: 42.03,
    top: 52.94,
    width: 22.48,
    height: 33.72,
    tapLeft: 42.32,
    tapTop: 53.2,
    tapWidth: 21.37,
    tapHeight: 32.28,
    zIndex: 4,
    hide: []
  },
  window: {
    src: '11_panjiro_room_window.svg',
    left: 28.76,
    top: 56.72,
    width: 18.0,
    height: 28.78,
    tapLeft: 31.06,
    tapTop: 56.01,
    tapWidth: 15.88,
    tapHeight: 29.47,
    zIndex: 4,
    hide: []
  },
  training: {
    src: '12_panjiro_training.svg',
    left: 42.44,
    top: 56.87,
    width: 20.68,
    height: 28.34,
    tapLeft: 42.52,
    tapTop: 56.01,
    tapWidth: 20.97,
    tapHeight: 29.47,
    zIndex: 4,
    hide: []
  },
  question: {
    src: '13_panjiro_room_question.svg',
    left: 42.65,
    top: 55.07,
    width: 20.87,
    height: 31.31,
    tapLeft: 43.29,
    tapTop: 56.57,
    tapWidth: 19.43,
    tapHeight: 28.91,
    zIndex: 4,
    hide: []
  },
  cheer: {
    src: '14_panjiro_room_cheer.svg',
    left: 40.28,
    top: 51.93,
    width: 24.35,
    height: 33.38,
    tapLeft: 41.87,
    tapTop: 50.96,
    tapWidth: 22.25,
    tapHeight: 34.52,
    zIndex: 4,
    hide: []
  },
  ramen: {
    src: '15_panjiro_room_ramen.svg',
    left: 42.72,
    top: 56.42,
    width: 20.55,
    height: 28.17,
    tapLeft: 42.79,
    tapTop: 55.45,
    tapWidth: 20.43,
    tapHeight: 30.03,
    zIndex: 4,
    hide: []
  }
};
const PJ47_IDLE = ['normal', 'sit', 'side', 'back'];
const PJ47_IDLE_W = {
  normal: 40,
  sit: 34,
  side: 16,
  back: 10
};
const PJ47_ENTRY_W = {
  normal: 34,
  sit: 28,
  side: 16,
  back: 12,
  mug: 5,
  phone: 5
};
const PJ47_TIER_OF = {
  side: 'light',
  back: 'light',
  sit: 'light',
  stretch: 'light',
  question: 'light',
  mug: 'daily',
  phone: 'daily',
  window: 'daily',
  training: 'daily',
  cheer: 'daily',
  goron: 'big',
  drowsy: 'big',
  sleep: 'big',
  ramen: 'big'
};
const PJ47_TIERS = {
  light: {
    gap: [10000, 20000],
    hold: [5000, 9000]
  },
  daily: {
    gap: [20000, 40000],
    hold: [8000, 15000]
  },
  big: {
    gap: [35000, 70000],
    hold: [12000, 25000]
  }
};
const PJ47_HOLD = {
  goron: [12000, 22000],
  drowsy: [12000, 22000],
  sleep: [20000, 35000],
  ramen: [12000, 20000],
  window: [10000, 18000],
  phone: [8000, 15000],
  mug: [8000, 15000],
  question: [1500, 3000]
};
const PJ47_FIRST_GAP = [6000, 12000];
const PJ47_WEIGHTS = {
  morning: {
    stretch: 16,
    sit: 14,
    mug: 14,
    side: 10,
    window: 8,
    back: 8,
    phone: 6,
    question: 6,
    training: 5,
    goron: 4,
    cheer: 3,
    drowsy: 3,
    ramen: 2,
    sleep: 1
  },
  noon: {
    phone: 14,
    training: 12,
    window: 12,
    side: 12,
    stretch: 8,
    sit: 8,
    mug: 7,
    question: 6,
    back: 6,
    goron: 6,
    cheer: 3,
    drowsy: 3,
    ramen: 2,
    sleep: 1
  },
  evening: {
    sit: 13,
    window: 13,
    phone: 12,
    ramen: 12,
    mug: 8,
    side: 8,
    stretch: 6,
    question: 6,
    goron: 6,
    back: 5,
    training: 4,
    cheer: 3,
    drowsy: 3,
    sleep: 1
  },
  night: {
    goron: 14,
    mug: 12,
    phone: 12,
    ramen: 11,
    drowsy: 10,
    sit: 8,
    side: 6,
    question: 5,
    window: 5,
    back: 4,
    stretch: 4,
    sleep: 4,
    cheer: 3,
    training: 2
  },
  deepnight: {
    drowsy: 20,
    sleep: 20,
    goron: 18,
    sit: 8,
    mug: 5,
    phone: 5,
    question: 4,
    side: 4,
    back: 4,
    stretch: 3,
    ramen: 3,
    window: 3,
    cheer: 1
  }
};
const PJ47_EX_BOOST = {
  training: 2.2,
  cheer: 2.0,
  ramen: 1.8
};
const PJ47_TALK = {
  normal: ['よんだ〜？🐼', 'ここでのんびりしてたよ〜', 'なんにもしてない時間、すきだなぁ'],
  side: ['ん〜、どうしよっかな', 'なんとなく、そっち見てた', 'ひまだね〜'],
  back: ['ふりむくのが めんどくさい…🐼', 'ちょっと考えごと〜', 'あっ、いたんだ！'],
  sit: ['ぺたん。ここが定位置〜', '座ってるだけでも えらい', 'おかえり〜🐼'],
  mug: ['あったかいの飲むと おちつく〜', 'ひと息ついてたとこ☕', 'いっしょに休憩する？'],
  phone: ['みんなの投稿みてたよ〜📱', 'スマホ見てたら 時間とけた', 'だらだらタイム中〜'],
  goron: ['ゴロン…このままでいい〜', '床、きもちいいんだよ〜', 'うごきたくない日もある🐼'],
  drowsy: ['ねむい…でもだいじょうぶ', 'うとうとしてた〜', 'まぶた、おもい…'],
  sleep: ['すぴー…🐼', 'ん…もうちょっと寝かせて〜', 'いい夢みてた〜'],
  stretch: ['んーーっ！のびた〜', '体うごかすと きもちいいね', 'これも立派な運動だよ🐼'],
  window: ['外、ながめてた〜', 'ぼーっとする時間も大事だよ', '今日はどんな日かな〜'],
  training: ['ちょっとだけ やってみた💪', 'むりはしないよ〜', 'いっしょにやる？ゆるくね'],
  question: ['ん？よんだ？🐼', 'どうしたの〜？', 'なになに〜？'],
  cheer: ['えらいっ！よくきた〜🎉', '今日のあなた、さいこう！', 'うれしいなぁ〜🐼'],
  ramen: ['ラーメンは正義🍜', 'うごいたあとの一杯、格別〜', '食べてもいいんだよ〜']
};
const PJ47_TALK_EN = {
  normal: ['You called? 🐼', 'Just hanging about here', 'I like doing nothing, honestly'],
  side: ['Hmm, what to do…', 'Was just looking that way', 'A bit bored, in a nice way'],
  back: ['Turning around sounds like effort… 🐼', 'Just thinking', 'Oh! You were there'],
  sit: ['Plonk. This is my spot', 'Sitting still counts too', 'Welcome back 🐼'],
  mug: ['Warm drinks fix a lot ☕', 'Was taking a breather', 'Want to rest with me?'],
  phone: ['Reading what everyone posted 📱', 'Scrolled and lost an hour', 'Doing nothing, professionally'],
  goron: ['Flop… staying here', 'The floor is great, honestly', 'Some days are lying-down days 🐼'],
  drowsy: ['Sleepy… but fine', 'Was drifting off', 'Eyelids… heavy…'],
  sleep: ['zzz… 🐼', 'Five more minutes', 'Was having a good dream'],
  stretch: ['Nnngh! That felt good', 'Moving a bit feels nice', 'This counts as exercise 🐼'],
  window: ['Watching outside', 'Staring into space is important', 'Wonder what kind of day it is'],
  training: ['Did a tiny bit 💪', 'Not overdoing it', 'Join me? Gently, though'],
  question: ['Hm? Did you call? 🐼', 'What is it?', 'Yes, hello?'],
  cheer: ['You came! Well done 🎉', 'Today you are the best', 'This makes me happy 🐼'],
  ramen: ['Ramen is correct 🍜', 'Best bowl is after moving', 'Eating is allowed, you know']
};
function pj47Rnd(r) {
  return r[0] + Math.random() * (r[1] - r[0]);
}
function pj47WeightedPick(pool) {
  const keys = Object.keys(pool).filter(k => pool[k] > 0);
  if (!keys.length) return null;
  const total = keys.reduce((s, k) => s + pool[k], 0);
  let r = Math.random() * total;
  for (const k of keys) {
    r -= pool[k];
    if (r < 0) return k;
  }
  return keys[keys.length - 1];
}
function pj47Preload(id) {
  try {
    const d = PJ47_POSES[id];
    if (!d) return;
    if (!pj47Preload._c) pj47Preload._c = {};
    if (pj47Preload._c[id]) return;
    pj47Preload._c[id] = 1;
    const im = new Image();
    im.src = window.roomSprite(PJ47_DIR + d.src);
  } catch (e) {}
}
function pj47PickAction({
  bandId,
  exercisedToday,
  last,
  broken,
  lightOnly
}) {
  const w = PJ47_WEIGHTS[bandId] || PJ47_WEIGHTS.noon;
  const pool = {};
  Object.keys(w).forEach(k => {
    if (!PJ47_POSES[k]) return;
    if (broken && broken[k]) return;
    if (k === last) return;
    if (lightOnly && PJ47_TIER_OF[k] !== 'light') return;
    let v = w[k];
    if (exercisedToday && PJ47_EX_BOOST[k]) v *= PJ47_EX_BOOST[k];
    pool[k] = v;
  });
  return pj47WeightedPick(pool) || 'sit';
}
function pj47NextIdle(prev) {
  const pool = {};
  PJ47_IDLE.forEach(k => {
    if (k !== prev) pool[k] = PJ47_IDLE_W[k] || 1;
  });
  return pj47WeightedPick(pool) || 'normal';
}
function pj47PickEntry(bandId, justRecorded) {
  if (justRecorded) return 'cheer';
  return pj47WeightedPick({
    ...PJ47_ENTRY_W
  }) || 'normal';
}
function pj47RecordedRecently(state) {
  try {
    const rs = state && state.reports || [];
    let latest = 0;
    for (let i = 0; i < rs.length; i++) {
      const t = new Date(rs[i] && rs[i].ts).getTime();
      if (!isNaN(t) && t > latest) latest = t;
    }
    return latest > 0 && Date.now() - latest < 10 * 60 * 1000;
  } catch (e) {
    return false;
  }
}
function pj47PoseOverride() {
  try {
    const q = new URLSearchParams(location.search).get('pose');
    return q && PJ47_POSES[q] ? q : null;
  } catch (e) {
    return null;
  }
}
function usePanjiro47Life({
  bandId,
  enabled,
  exercisedToday,
  justRecorded,
  forcePose
}) {
  const [pose, setPose] = useState(() => forcePose || pj47PickEntry(bandId, justRecorded));
  const timerRef = useRef(null);
  const lastRef = useRef(null);
  if (lastRef.current === null) lastRef.current = pose;
  const brokenRef = useRef({});
  const cfgRef = useRef({
    bandId,
    exercisedToday
  });
  const stepRef = useRef(null);
  const firstRef = useRef(true);
  cfgRef.current = {
    bandId,
    exercisedToday
  };
  useEffect(() => {
    const stop = () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
        timerRef.current = null;
      }
    };
    stop();
    if (!enabled || forcePose) {
      stepRef.current = null;
      return stop;
    }
    let alive = true;
    const step = () => {
      if (!alive) return;
      const c = cfgRef.current;
      const isFirst = firstRef.current;
      const act = pj47PickAction({
        bandId: c.bandId,
        exercisedToday: c.exercisedToday,
        last: lastRef.current,
        broken: brokenRef.current,
        lightOnly: isFirst
      });
      firstRef.current = false;
      const tier = PJ47_TIERS[PJ47_TIER_OF[act]] || PJ47_TIERS.light;
      pj47Preload(act);
      timerRef.current = setTimeout(() => {
        if (!alive) return;
        lastRef.current = act;
        setPose(act);
        const hold = pj47Rnd(PJ47_HOLD[act] || tier.hold);
        timerRef.current = setTimeout(() => {
          if (!alive) return;
          setPose(pj47NextIdle(act));
          step();
        }, hold);
      }, pj47Rnd(isFirst ? PJ47_FIRST_GAP : tier.gap));
    };
    stepRef.current = step;
    step();
    const onVis = () => {
      if (document.hidden) {
        stop();
      } else if (alive && !timerRef.current) {
        step();
      }
    };
    document.addEventListener('visibilitychange', onVis);
    return () => {
      alive = false;
      stepRef.current = null;
      stop();
      document.removeEventListener('visibilitychange', onVis);
    };
  }, [bandId, enabled, exercisedToday, forcePose]);
  return {
    pose,
    showPose(id, ms) {
      if (!PJ47_POSES[id] || brokenRef.current[id] || forcePose) return;
      if (timerRef.current) {
        clearTimeout(timerRef.current);
        timerRef.current = null;
      }
      lastRef.current = id;
      setPose(id);
      timerRef.current = setTimeout(() => {
        setPose(pj47NextIdle(id));
        if (stepRef.current) stepRef.current();
      }, ms);
    },
    markBroken(id) {
      brokenRef.current = {
        ...brokenRef.current,
        [id]: 1
      };
      if (id !== 'normal') setPose('normal');
    }
  };
}
const ROOM_TODAY_ACCENT_TARGETS = ['rug', 'zabuton', 'table'];
function roomTodayAccentTarget() {
  return ROOM_TODAY_ACCENT_TARGETS[roomTodaySeed() % ROOM_TODAY_ACCENT_TARGETS.length];
}
function roomTodayAccentClass(id) {
  return 'accent-' + id;
}
function roomTalkLogKey(uid) {
  return ROOM_TALKLOG_KEY + '_' + (uid || 'guest');
}
function loadRoomTalkLog(uid) {
  try {
    const a = JSON.parse(localStorage.getItem(roomTalkLogKey(uid)) || '[]');
    return Array.isArray(a) ? a : [];
  } catch (e) {
    return [];
  }
}
function pushRoomTalkLog(text, uid) {
  try {
    const a = loadRoomTalkLog(uid);
    a.unshift({
      text: String(text || ''),
      ts: Date.now()
    });
    localStorage.setItem(roomTalkLogKey(uid), JSON.stringify(a.slice(0, 30)));
  } catch (e) {}
}
function loadRoomSettings() {
  try {
    const s = JSON.parse(localStorage.getItem(ROOM_SETTINGS_KEY) || '{}');
    return {
      ...ROOM_SETTINGS_DEFAULT,
      ...(s && typeof s === 'object' ? s : {})
    };
  } catch (e) {
    return {
      ...ROOM_SETTINGS_DEFAULT
    };
  }
}
function saveRoomSettings(s) {
  try {
    localStorage.setItem(ROOM_SETTINGS_KEY, JSON.stringify(s));
  } catch (e) {}
}
function isRoomNightNow() {
  const h = new Date().getHours();
  return h >= 18 || h < 6;
}
function playRoomPop() {
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    if (!playRoomPop._ctx) playRoomPop._ctx = new AC();
    const ctx = playRoomPop._ctx;
    if (ctx.state === 'suspended') ctx.resume();
    const o = ctx.createOscillator(),
      g = ctx.createGain();
    o.type = 'sine';
    o.frequency.setValueAtTime(660, ctx.currentTime);
    o.frequency.exponentialRampToValueAtTime(330, ctx.currentTime + 0.12);
    g.gain.setValueAtTime(0.05, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.15);
    o.connect(g);
    g.connect(ctx.destination);
    o.start();
    o.stop(ctx.currentTime + 0.16);
  } catch (e) {}
}
const ROOM_HOTSPOTS = [{
  id: 'talklog',
  label: '会話ログ',
  label_en: 'Chat log',
  left: 59.0,
  top: 1.5,
  width: 8.6,
  height: 12.5
}, {
  id: 'gift',
  label: 'プレゼント',
  label_en: 'Gifts',
  left: 67.6,
  top: 1.5,
  width: 7.7,
  height: 12.5
}, {
  id: 'album',
  label: '思い出アルバム',
  label_en: 'Album',
  left: 75.3,
  top: 1.5,
  width: 8.0,
  height: 12.5
}, {
  id: 'settings',
  label: '設定',
  label_en: 'Settings',
  left: 83.3,
  top: 1.5,
  width: 6.7,
  height: 12.5
}, {
  id: 'shop',
  label: 'ショップ',
  label_en: 'Shop',
  left: 91.5,
  top: 16.0,
  width: 8.5,
  height: 12.0
}, {
  id: 'mission',
  label: 'ミッション',
  label_en: 'Mission',
  left: 90.0,
  top: 32.0,
  width: 10.0,
  height: 26.0
}, {
  id: 'gohome',
  label: 'ホームへ',
  label_en: 'Home',
  left: 88.0,
  top: 86.0,
  width: 12.0,
  height: 12.0
}];
const ROOM_PANDA_SPOT = {
  left: 47,
  top: 53,
  width: 14,
  height: 31
};
function roomLayerTarget(fromEl) {
  try {
    const t = fromEl && fromEl.closest && fromEl.closest('.frame-ios,.frame-android');
    if (t) return t;
  } catch (e) {}
  return document.body;
}
class RoomErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = {
      err: false
    };
  }
  static getDerivedStateFromError() {
    return {
      err: true
    };
  }
  componentDidCatch(e) {
    try {
      console.error('PandaRoom error:', e);
    } catch (_) {}
  }
  render() {
    if (this.state.err) {
      return React.createElement("div", {
        className: "card",
        style: {
          textAlign: 'center',
          padding: '24px 16px'
        }
      }, React.createElement("div", {
        style: {
          fontSize: 36,
          marginBottom: 8
        }
      }, "\uD83D\uDC3C"), React.createElement("div", {
        style: {
          fontSize: 14,
          fontWeight: 800,
          color: '#1a5044',
          marginBottom: 6
        }
      }, t('room.errTitle')), React.createElement("div", {
        style: {
          fontSize: 12,
          color: '#7aada0',
          marginBottom: 14
        }
      }, t('room.errSub')), this.props.onExit && React.createElement("button", {
        type: "button",
        className: "room-modal-btn",
        onClick: this.props.onExit
      }, t('room.errHome')));
    }
    return this.props.children;
  }
}
function RoomModal({
  title,
  onClose,
  children,
  target
}) {
  const body = React.createElement("div", {
    className: "room-modal-backdrop",
    onClick: onClose
  }, React.createElement("div", {
    className: "room-modal",
    role: "dialog",
    "aria-label": title,
    onClick: e => e.stopPropagation()
  }, React.createElement("div", {
    className: "room-modal-head"
  }, React.createElement("div", {
    className: "room-modal-title"
  }, title), React.createElement("button", {
    type: "button",
    className: "room-modal-close",
    "aria-label": t('ui.close'),
    onClick: onClose
  }, "\xD7")), React.createElement("div", {
    className: "room-modal-body"
  }, children)));
  if (target && ReactDOM.createPortal) return ReactDOM.createPortal(body, target);
  return body;
}
function PandaRoom({
  state,
  setState,
  streak,
  hero,
  fullView,
  onExitRoom,
  entryTalk,
  paused
}) {
  const [selected, setSelected] = useState(null);
  const [pandaTalk, setPandaTalk] = useState(() => {
    try {
      const name = state && state.user && state.user.name || t('misc.you');
      if (Math.random() < 0.5) return roomFillName(roomPick(roomTalkDB().greet.revisit), name);
      return pickRoomTalk({
        userId: state && state.auth,
        name,
        todayDone: (state.reports || []).some(r => dk(r.ts) === tk())
      });
    } catch (e) {
      return 'おなかすいた〜！ラーメン最高だよ〜！💕';
    }
  });
  const [talkKey, setTalkKey] = useState(0);
  const [fxKey, setFxKey] = useState(0);
  const [modal, setModal] = useState(null);
  const [talkLog, setTalkLog] = useState([]);
  const [rs, setRs] = useState(loadRoomSettings);
  const greetedRef = useRef(false);
  const fxTimerRef = useRef(null);
  const cardRef = useRef(null);
  const [layerT, setLayerT] = useState(null);
  useEffect(() => {
    setLayerT(roomLayerTarget(cardRef.current));
  }, []);
  const [nowT, setNowT] = useState(() => new Date());
  useEffect(() => {
    let t;
    const refresh = () => {
      clearTimeout(t);
      const d = new Date();
      setNowT(d);
      t = setTimeout(refresh, 60000 - d.getSeconds() * 1000 - d.getMilliseconds());
    };
    refresh();
    window.addEventListener("pageshow", refresh);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      clearTimeout(t);
      window.removeEventListener("pageshow", refresh);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, []);
  const [unlockQueue, setUnlockQueue] = useState([]);
  const [revealId, setRevealId] = useState(null);
  const [revealKey, setRevealKey] = useState(null);
  const revealTimerRef = useRef(null);
  useEffect(() => () => {
    if (revealTimerRef.current) clearTimeout(revealTimerRef.current);
  }, []);
  const worldRef = useRef(null);
  useEffect(() => {
    const el = worldRef.current;
    if (!el) return;
    const center = () => {
      const dx = (el.scrollWidth - el.clientWidth) / 2;
      if (dx > 0) el.scrollLeft = dx;
    };
    center();
    const img = el.querySelector('img');
    if (img && !img.complete) {
      img.addEventListener('load', center, {
        once: true
      });
    }
  }, []);
  const spokenRef = useRef(null);
  if (!spokenRef.current) spokenRef.current = new Set();
  const speak = text => {
    setPandaTalk(text);
    setTalkKey(k => k + 1);
    setSpeechOpen(true);
    if (!spokenRef.current.has(text)) {
      spokenRef.current.add(text);
      pushRoomTalkLog(text, state && state.auth);
      recordTalkStat(state && state.auth);
    }
  };
  const talkCtx = () => ({
    userId: state && state.auth,
    name: state && state.user && state.user.name || t('misc.you'),
    todayDone: (state.reports || []).some(r => dk(r.ts) === tk())
  });
  const entryTimersRef = useRef([]);
  const entryDoneRef = useRef(false);
  useEffect(() => {
    if (entryDoneRef.current) return;
    if (!entryTalk || !entryTalk.lines || !entryTalk.lines.length) return;
    entryDoneRef.current = true;
    speak(entryTalk.lines[0]);
    if (entryTalk.joy > 0 && rs.motion) {
      setFxKey(Date.now());
      entryTimersRef.current.push(setTimeout(() => setFxKey(0), 950));
    }
    entryTalk.lines.slice(1).forEach((line, i) => {
      entryTimersRef.current.push(setTimeout(() => speak(line), 2400 * (i + 1)));
    });
  }, [entryTalk]);
  useEffect(() => () => {
    entryTimersRef.current.forEach(clearTimeout);
    entryTimersRef.current = [];
  }, []);
  useEffect(() => {
    if (!fullView) return;
    const t = setTimeout(() => {
      if (greetedRef.current) return;
      greetedRef.current = true;
      if (entryTalk && entryTalk.lines && entryTalk.lines.length) return;
      const c = talkCtx();
      const line = Math.random() < 0.5 ? roomFillName(roomPick(roomTalkDB().greet.revisit), c.name) : pickRoomTalk(c);
      speak(line);
    }, 3000);
    return () => clearTimeout(t);
  }, [fullView]);
  useEffect(() => () => {
    if (fxTimerRef.current) clearTimeout(fxTimerRef.current);
  }, []);
  const items = room30Items(state, streak);
  const memoryItems = room30Memories(state, streak);
  const unlocked = items.filter(i => i.ok);
  const next = items.find(i => !i.ok && !i.future);
  const level = roomLevelOf(unlocked.length);
  const okIds = unlocked.map(i => i.id);
  const okSet = {};
  okIds.forEach(id => {
    okSet[id] = true;
  });
  useEffect(() => {
    migrateUnlockIds(state && state.auth);
  }, []);
  const visitBumpedRef = useRef(false);
  useEffect(() => {
    if (fullView && !visitBumpedRef.current) {
      visitBumpedRef.current = true;
      bumpPandaStats(state && state.auth, s => {
        s.roomVisits = (s.roomVisits || 0) + 1;
        return s;
      });
    }
  }, [fullView]);
  const [pandaTemp, setPandaTemp] = useState(null);
  const pandaTempTimerRef = useRef(null);
  const setTempState = (st, ms) => {
    if (!rs.motion && st === 'happy') {}
    setPandaTemp(st);
    if (pandaTempTimerRef.current) clearTimeout(pandaTempTimerRef.current);
    if (ms) pandaTempTimerRef.current = setTimeout(() => setPandaTemp(null), ms);
  };
  useEffect(() => () => {
    if (pandaTempTimerRef.current) clearTimeout(pandaTempTimerRef.current);
  }, []);
  const ramenOk = okIds.indexOf('ramen_shelf') >= 0;
  const [hiddenLayers, setHiddenLayers] = useState([]);
  const hideLayer = id => setHiddenLayers(h => h.indexOf(id) < 0 ? h.concat(id) : h);
  const [baseFallback, setBaseFallback] = useState(false);
  const [panda42Failed, setPanda42Failed] = useState({});
  const reduceMotionRef = useRef(null);
  if (reduceMotionRef.current === null) reduceMotionRef.current = prefersReducedMotion();
  const markPanda42Failed = src => setPanda42Failed(m => m[src] ? m : {
    ...m,
    [src]: 1
  });
  const [windowImgOk, setWindowImgOk] = useState(true);
  const winSrcKey = windowNightSrcFor(roomDisplayBand(roomHourOverride()).id) || '';
  useEffect(() => {
    setWindowImgOk(true);
  }, [winSrcKey]);
  const [speechOpen, setSpeechOpen] = useState(false);
  const [pandaIntro, setPandaIntro] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setPandaIntro(true), 400);
    const t2 = setTimeout(() => setPandaIntro(false), 2400);
    return () => {
      clearTimeout(t);
      clearTimeout(t2);
    };
  }, []);
  const [monologueOn, setMonologueOn] = useState(false);
  useEffect(() => {
    if (fullView) return;
    const tin = setTimeout(() => setMonologueOn(true), 700);
    const tout = setTimeout(() => setMonologueOn(false), 4700);
    return () => {
      clearTimeout(tin);
      clearTimeout(tout);
    };
  }, [fullView]);
  useEffect(() => {
    const t = setTimeout(() => {
      try {
        items.filter(i => !i.ok && !i.future && roomFurnVisible(i.id) && room30HasAsset(i.id)).slice(0, 2).forEach(i => {
          const im = new Image();
          im.src = ROOM30_DIR + i.src;
        });
      } catch (e) {}
    }, 3000);
    return () => clearTimeout(t);
  }, [okIds.join(',')]);
  useEffect(() => {
    try {
      const uid = state && state.auth;
      room30Furniture(state, streak, true);
      let memo = loadRoomUnlockMemo(uid);
      if (!memo) {
        saveRoomUnlockMemo(uid, {
          seen: okIds.slice(),
          everOk: okIds.slice()
        });
        return;
      }
      let changed = false;
      for (const id of okIds) {
        if (memo.everOk.indexOf(id) < 0) {
          memo.everOk.push(id);
          changed = true;
        }
      }
      const newly = okIds.filter(id => memo.seen.indexOf(id) < 0 && roomFurnVisible(id));
      if (changed) saveRoomUnlockMemo(uid, memo);
      if (newly.length) {
        setUnlockQueue(q => {
          const add = newly.filter(id => q.indexOf(id) < 0);
          return add.length ? q.concat(add) : q;
        });
      }
    } catch (e) {}
  }, [okIds.join(',')]);
  const closeUnlockModal = () => {
    const id = unlockQueue[0];
    try {
      const uid = state && state.auth;
      const memo = loadRoomUnlockMemo(uid) || {
        seen: [],
        everOk: okIds.slice()
      };
      if (memo.seen.indexOf(id) < 0) {
        memo.seen.push(id);
        saveRoomUnlockMemo(uid, memo);
      }
    } catch (e) {}
    setUnlockQueue(q => q.slice(1));
    setTempState('happy', 1600);
    if (rs.motion) {
      setRevealId(id);
      const sl = ROOM41_SLOTS.find(s => s.pick.some(p => p.need.indexOf(id) >= 0));
      setRevealKey(sl ? sl.slot : null);
      if (revealTimerRef.current) clearTimeout(revealTimerRef.current);
      revealTimerRef.current = setTimeout(() => {
        setRevealId(null);
        setRevealKey(null);
      }, 1000);
    }
  };
  const hourOverride = roomHourOverride();
  const hasHour = hourOverride !== null && hourOverride !== undefined;
  const effHour = hasHour ? hourOverride : nowT.getHours();
  const band = roomDisplayBand(effHour);
  const season = roomSeasonInfo(nowT);
  const lightBg = roomLightStyle(band.id, rs);
  const exercisedToday = (state.reports || []).some(r => dk(r.ts) === tk());
  const actionOverride = roomActionOverride();
  const livingAction = actionOverride || panda42PickAction({
    bandId: band.id,
    okSet,
    userId: state && state.auth,
    now: hasHour ? new Date(nowT.getFullYear(), nowT.getMonth(), nowT.getDate(), effHour, nowT.getMinutes()) : nowT,
    exercisedToday,
    ramenOk
  });
  const variantOverride = roomVariantOverride();
  const livingPose = variantOverride || panda42PickPose({
    action: livingAction,
    bandId: band.id,
    userId: state && state.auth,
    now: hasHour ? new Date(nowT.getFullYear(), nowT.getMonth(), nowT.getDate(), effHour, nowT.getMinutes()) : nowT
  });
  function guests(d) {
    const h = d.getHours();
    if (h < 8 || h >= 18) return "";
    const day = Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000;
    const mix = n => {
      n = Math.imul(n ^ n >>> 16, 0x45d9f3b);
      return (n ^ n >>> 16) >>> 0;
    };
    if (mix(day + 197) % 3 !== 0 || mix(day * 24 + h) % 4 !== Math.floor(d.getMinutes() / 15)) return "";
    return h >= 12 && h < 16 ? "rest" : "reading";
  }
  function visit(d) {
  const h = d.getHours();
  if (h < 18 || h >= 22) return false;
  const day = Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000);
  // Two evenings per month
  return [7, 22].includes(d.getDate()) && (h - 18) * 4 + Math.floor(d.getMinutes() / 15) === Math.imul(day >>> 0, 2654435761) >>> 28;
}
const meals = ["pizza", "sushi", "noodles"],
  isJP = /[ぁ-ヿ]/.test(t("room.title")),
  mealLabels = isJP ? ["ピザ", "寿司", "ラーメン"] : ["Pizza", "Sushi", "Ramen"];
const [selectedMeal, setMeal] = useState("");
const meal = meals.includes(selectedMeal) ? selectedMeal : "";
const [failedSlot, markFailed] = useState(null),
  visitSlot = Math.floor(nowT.getTime() / 900000);
const noVisit = failedSlot === visitSlot,
  hideVisit = () => markFailed(visitSlot);
const groupNames = ["slice", "bowl", "roll", "lift"];
const [toastSlot, showToast] = useState(null);
const eligible = !noVisit && !meal && visit(nowT);
useEffect(() => {
  if (!eligible || !navigator.locks || document.hidden) {
    showToast(null);
    return;
  }
  let off = false,
    timer;
  const stop = () => {
    off = true;
    clearTimeout(timer);
    showToast(null);
  };
  const hide = () => {
    if (document.hidden) stop();
  };
  window.addEventListener("pagehide", stop);
  document.addEventListener("visibilitychange", hide);
  const key = "room.qa.lastToast";
  navigator.locks.request(key, () => {
    const now = Date.now();
    if (off || document.hidden || Math.floor(now / 900000) !== visitSlot || !visit(new Date(now))) return;
    if (!(Number(localStorage.getItem(key)) < visitSlot)) return;
    localStorage.setItem(key, String(visitSlot));
    if (localStorage.getItem(key) !== String(visitSlot)) return;
    showToast(visitSlot);
    timer = setTimeout(stop, Math.min(9000, 900000 - now % 900000));
  }).catch(stop);
  return () => {
    off = true;
    clearTimeout(timer);
    window.removeEventListener("pagehide", stop);
    document.removeEventListener("visibilitychange", hide);
  };
}, [eligible, visitSlot]);
const visitor = !noVisit && !meal ? fourTime(nowT) || (eligible && toastSlot === visitSlot ? "duo" : guests(nowT)) : "";
const groupRow = groupNames.indexOf(visitor),
    group = groupRow >= 0;
  const together = !!visitor;
  const pj47Force = pj47PoseOverride();
  const pj47 = usePanjiro47Life({
    bandId: band.id,
    enabled: !!(PJ47_ENABLED && !paused && rs.motion && !reduceMotionRef.current),
    exercisedToday,
    justRecorded: pj47RecordedRecently(state),
    forcePose: pj47Force
  });
  const useV47 = !!PJ47_ENABLED;
  const v42Def = PANDA42_ACTIONS[livingPose] || PANDA42_ACTIONS.normal;
  const daytime = visitor === "reading" || visitor === "rest";
  const actionDef = group ? {
    ...PJ47_POSES.sit,
    left: 14,
    top: 49,
    width: 72,
    height: 36,
    tapLeft: 15,
    tapTop: 57,
    tapWidth: 70,
    tapHeight: 28
  } : daytime ? {
    ...PJ47_POSES.sit,
    src: visitor + ".png",
    left: 45,
    top: 54,
    width: 35,
    height: 32,
    tapLeft: 26,
    tapTop: 47,
    tapWidth: 54,
    tapHeight: 39
  } : together ? {
    ...PJ47_POSES.ramen,
    src: visitor + ".png",
    left: 32,
    top: 47,
    width: 41,
    height: 39,
    tapLeft: 32,
    tapTop: 47,
    tapWidth: 41,
    tapHeight: 39
  } : meal ? {
    ...PJ47_POSES.ramen,
    src: meal + ".svg"
  } : useV47 ? PJ47_POSES[pj47.pose] || PJ47_POSES.normal : v42Def;
  React.useLayoutEffect(() => {
    const w = worldRef.current,
      s = w?.querySelector('.room-v3-stage');
    if (!s) return;
    const fit = () => {
      const a = s.clientWidth,
        b = Math.min(w.clientWidth, a);
      if (!a || b <= 32) return;
      const x = Math.max(0, Math.min(a - b, w.scrollLeft)),
        edge = 16;
      const span = Math.min(b - 2 * edge, a * (group ? .86 : daytime ? .59 : .43), s.clientHeight * (group ? 2.05 : daytime ? .94 : .60));
      const left = Math.min(x + b - edge - span, Math.max(x + edge, (a - span) / 2 + (visitor === 'duo' ? 10 : 0)));
      s.style.setProperty('--cast-left', left + 'px');
      s.style.setProperty('--cast-width', span + 'px');
    };
    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(w);
    observer.observe(s);
    w.addEventListener('scroll', fit, {
      passive: true
    });
    return () => {
      observer.disconnect();
      w.removeEventListener('scroll', fit);
    };
  }, [visitor, group, daytime]);
  const actionAssetOk = useV47 ? true : panda42AssetReady(livingPose);
  const poseImgOk = useV47 ? true : actionAssetOk && !panda42Failed[actionDef.src];
  const actionHide = poseImgOk ? actionDef.hide || [] : [];
  const isHiddenByAction = key => actionHide.indexOf(key) >= 0;
  const roomOnScreen = useRoomOnScreen(cardRef, !!paused);
  const miniFast = roomMiniFast();
  const miniEnabled = !!(!useV47 && poseImgOk && rs.motion && !reduceMotionRef.current && roomOnScreen);
  const {
    mini: miniAct,
    interrupt: interruptMini
  } = usePanjiroMiniAction({
    pose: livingPose,
    enabled: miniEnabled,
    fast: miniFast
  });
  const lampOk = okIds.indexOf('lamp') >= 0;
  const clockText = hasHour ? `${effHour}:00` : `${nowT.getHours()}:${String(nowT.getMinutes()).padStart(2, '0')}`;
  const pickTalkForNow = c => {
    const b = roomDisplayBand(new Date().getHours());
    if (b.id === 'deepnight' && Math.random() < 0.5) {
      return roomFillName(roomPick(roomTalkDB().time.night), c.name);
    }
    return pickRoomTalk(c);
  };
  const chooseTalk = () => {
    const c = talkCtx();
    let line = pickTalkForNow(c);
    if (line === pandaTalk) line = pickTalkForNow(c);
    speak(line);
  };
  const onPandaTap = e => {
    if (together) {
      e.stopPropagation();
      speak(group ? (isJP ? ["チーズ、のびるね！", "ふうふう、熱いよ！", "次は何にする？", "せーの、いち！　ひと休み。"] : ["Look at that cheese!", "Careful, it’s hot!", "What’s next?", "One together! Now rest."])[groupRow] : visitor === "reading" ? isJP ? "次のページ、いっしょにめくろう。" : "Let’s turn the page together." : visitor === "rest" ? isJP ? "すやすや……そっとしておこう。" : "Shh… let them rest." : isJP ? "あの頃の話、まだ覚えてる？" : "Remember our school days?");
      return;
    }
    e.stopPropagation();
    trackEvent('panda_tap');
    interruptMini();
    if (useV47) pj47.showPose('question', 1500 + Math.random() * 1500);
    setTempState('happy', 1200);
    bumpPandaStats(state && state.auth, s => {
      s.tapTotal = (s.tapTotal || 0) + 1;
      return s;
    });
    const c = talkCtx();
    const r = Math.random();
    const TALK = ytGetLang() !== 'ja' ? PJ47_TALK_EN : PJ47_TALK;
    const actLines = useV47 ? TALK[pj47.pose] || TALK.normal : PANDA42_TALK[livingPose] || PANDA42_TALK[livingAction] || PANDA42_TALK.normal;
    const line = r < 0.40 ? roomFillName(roomPick(actLines), c.name) : r < 0.70 ? roomFillName(roomPick(roomTalkDB().tap), c.name) : pickTalkForNow(c);
    speak(line);
    if (rs.sound) playRoomPop();
    if (rs.motion) {
      setFxKey(Date.now());
      if (fxTimerRef.current) clearTimeout(fxTimerRef.current);
      fxTimerRef.current = setTimeout(() => setFxKey(0), 950);
    }
  };
  const onHotspot = (e, id) => {
    e.stopPropagation();
    if (id === 'talklog') {
      setTalkLog(loadRoomTalkLog(state && state.auth));
      setModal('talklog');
      return;
    }
    if (id === 'album') {
      setModal('album');
      return;
    }
    if (id === 'settings') {
      setModal('settings');
      return;
    }
    if (id === 'mission') {
      setModal('mission');
      return;
    }
    if (id === 'items') {
      setModal('items');
      return;
    }
    if (id === 'gift' || id === 'shop') {
      setModal(id);
      return;
    }
    if (id === 'gohome') {
      if (onExitRoom) {
        onExitRoom();
      } else {
        speak(t('room.hereIsHome'));
      }
      return;
    }
  };
  const updateRs = patch => {
    const nx = {
      ...rs,
      ...patch
    };
    setRs(nx);
    saveRoomSettings(nx);
  };
  const activeItems = [{
    key: 'sofa',
    icon: '🛋️',
    name: 'ソファ',
    desc: 'くつろぎの場所。今日はここで一息つこう〜'
  }, {
    key: 'ramen',
    icon: '🍜',
    name: 'ラーメン棚',
    desc: '飯テロの証！今日もおいしそう〜'
  }, {
    key: 'plant',
    icon: '🪴',
    name: '観葉植物',
    desc: 'みんなの応援ですくすく成長中♪'
  }, {
    key: 'neon',
    icon: '💗',
    name: 'ネオン看板',
    desc: 'ゆるいっぽ倶楽部のシンボルだよ！'
  }, {
    key: 'bed',
    icon: '🛏️',
    name: 'ベッド',
    desc: '夜はここでゆっくり休もう〜'
  }];
  const pickItem = it => {
    setSelected(it);
    speak(`${it.icon} ${tl(it, 'name')}：${tl(it, 'desc')}`);
  };
  const memories = (state.reports || []).filter(r => r.photo || r.note).slice(-20).reverse();
  const capsules = state.timeCapsules || [];
  const dailyMission = daily365Mission();
  const dailyMissionDone = missionDoneToday(state);
  const missionTotalCount = missionCount(state);
  const completeMissionFromRoom = () => {
    if (dailyMissionDone || !setState) return;
    trackEvent('mission_completed');
    const key = missionDayKey();
    setState(s => ({
      ...s,
      completedMissions: {
        ...(s.completedMissions || {}),
        [key]: {
          ...dailyMission,
          ts: Date.now()
        }
      },
      missionHistory: [...(s.missionHistory || []), {
        ...dailyMission,
        dayKey: key,
        ts: Date.now()
      }],
      pandaPoints: (s.pandaPoints || 0) + (dailyMission.points || 5)
    }));
    speak(t('room.missionCleared'));
    if (rs.sound) playRoomPop();
  };
  return React.createElement("div", {
    ref: cardRef,
    className: `card panda-room-card room-v3-card${hero || fullView ? ' room-v3-hero' : ''}`
  }, React.createElement("div", {
    className: "room-v3-head"
  }, React.createElement("div", null, React.createElement("div", {
    className: "room-v3-title"
  }, t('room.title'), " ", React.createElement("span", null, "\uD83C\uDF3F")), !(hero || fullView) && React.createElement("div", {
    className: "room-v3-sub"
  }, t('room.sub'))), React.createElement("div", {
    className: "room-v3-level"
  }, "Lv.", level, React.createElement("small", null, unlocked.length, "/", items.length))), React.createElement("div", {
    className: "room-v3-world",
    ref: worldRef,
    onClick: chooseTalk
  }, React.createElement("div", {
    "data-cast": visitor || undefined,
    className: `room-v3-stage room-v30-stage${band.id === 'night' || band.id === 'deepnight' ? ' is-night' : ''}`
  }, React.createElement("img", {
    src: baseFallback ? 'panda_room_v3_world.png' : ROOM30_DIR + ROOM30_BASE,
    className: "room-base-img",
    alt: t('alt.room'),
    onError: e => {
      if (!baseFallback) setBaseFallback(true);
    }
  }), !baseFallback && (band.id === 'night' || band.id === 'deepnight' || band.id === 'evening') && windowNightSrcFor(band.id) && windowImgOk && React.createElement("img", {
    src: ROOM30_DIR + windowNightSrcFor(band.id) + ROOM_WINDOW_VER,
    alt: "",
    className: "room-layer room-window-night",
    onError: e => {
      try {
        console.warn('[panda-room] 窓の夜景素材を読み込めませんでした:', e && e.currentTarget && e.currentTarget.src);
      } catch (_) {}
      setWindowImgOk(false);
    }
  }), !baseFallback && lightBg && lightBg.windowMask && !(windowNightSrcFor(band.id) && windowImgOk) && React.createElement("div", {
    className: "room-window-mask",
    "aria-hidden": "true",
    style: {
      background: lightBg.windowMask.background,
      mixBlendMode: lightBg.windowMask.mix
    }
  }), !baseFallback && items.filter(i => i.ok && room30HasAsset(i.id) && hiddenLayers.indexOf(i.id) < 0 && !isHiddenByAction(i.id)).slice().sort((a, b) => (a.z || 10) - (b.z || 10)).map(it => React.createElement("img", {
    key: it.id,
    src: ROOM30_DIR + it.src,
    alt: "",
    className: 'room-layer' + (revealId === it.id && rs.motion ? ' fur-appear' : '') + (rs.motion && it.id === roomTodayAccentTarget() ? ' ' + roomTodayAccentClass(it.id) : ''),
    onError: () => hideLayer(it.id)
  })), !baseFallback && React.createElement("div", {
    className: "room-furn41-layer",
    "aria-hidden": "true"
  }, room41Layers(okSet).filter(f => hiddenLayers.indexOf(f.key) < 0 && !isHiddenByAction(f.key)).map(f => React.createElement("img", {
    key: f.key,
    src: ROOM41_DIR + f.src,
    alt: "",
    className: 'room-furn41' + (f.key === 'lampglow' ? ' glow' : '') + (revealKey === f.key && rs.motion ? ' fur-appear' : ''),
    style: {
      left: f.l + '%',
      top: f.t + '%',
      width: f.w + '%',
      zIndex: f.z
    },
    onError: () => hideLayer(f.key)
  }))), !baseFallback && lightBg && lightBg.roomOverlay && React.createElement("div", {
    className: "room-night-overlay",
    "aria-hidden": "true",
    style: {
      background: lightBg.roomOverlay.background,
      mixBlendMode: lightBg.roomOverlay.mix
    }
  }), !baseFallback && (() => {
    const isNight = (band.id === 'night' || band.id === 'deepnight') && !!lightBg;
    const midCls = 'room-panda-mid' + (pandaIntro && rs.motion ? ' anim-intro' : '');
    const nightCls = isNight ? rs.motion ? ' is-night' : ' is-night-static' : '';
    if (poseImgOk) {
      const tapping = !together && !!(fxKey && rs.motion);
      const bodyCls = tapping ? 'mini-tap' : miniAct && miniAct.cls && miniAct.cls !== 'mini-blink' ? miniAct.cls : '';
      const blinking = !tapping && !!(miniAct && miniAct.cls === 'mini-blink');
      const wrapCls = together ? "room-panda42-wrap" : "room-panda42-wrap" + (bodyCls ? ' ' + bodyCls : '');
      const imgCls = 'room-panda42-img' + (blinking ? ' mini-blink' : '') + nightCls;
      const fx = !together && !tapping && miniAct && miniAct.fx ? miniAct : null;
      return React.createElement("div", {
        className: wrapCls,
        "aria-hidden": "true",
        style: {
          left: actionDef.left + '%',
          top: actionDef.top + '%',
          width: actionDef.width + '%',
          height: actionDef.height + '%',
          zIndex: actionDef.zIndex || 4
        }
      }, visitor === "duo" ? React.createElement(NightPair, {
        motion: rs.motion,
        fail: hideVisit
      }) : group ? React.createElement(FourFriends, {
        row: groupRow,
        motion: rs.motion,
        fail: hideVisit
      }) : React.createElement(React.Fragment, null, daytime && React.createElement("img", {
        className: "visit-host",
        src: window.roomSprite(PJ47_DIR + PJ47_POSES.sit.src),
        onError: () => hideVisit(true),
        alt: "",
        style: {
          position: "absolute",
          right: "99%",
          bottom: 0,
          width: "55%",
          maxWidth: "none",
          height: "122%",
          objectFit: "contain",
          objectPosition: "center bottom"
        }
      }), React.createElement("div", {
        className: together ? "room-panda-mid" : midCls,
        style: {
          position: 'absolute',
          inset: 0
        }
      }, React.createElement("img", {
        key: visitor || meal || (useV47 ? pj47.pose : actionDef.src),
        src: window.roomSprite((useV47 ? PJ47_DIR : PANDA42_DIR) + actionDef.src),
        className: imgCls + (useV47 ? ' room-panda47-img' : ''),
        alt: "",
        onError: e => {
          if (together) {
            hideVisit(true);
            return;
          }
          if (meal) {
            setMeal("");
            return;
          }
          if (useV47) {
            pj47.markBroken(pj47.pose);
          } else {
            markPanda42Failed(actionDef.src);
          }
        }
      }))), fx && React.createElement("span", {
        className: 'pj-mini-fx' + (fx.fxSlow ? ' slow' : '') + (fx.fxEmoji ? ' emo' : ''),
        "aria-hidden": "true",
        style: {
          left: (fx.fxAt && fx.fxAt.left || 60) + '%',
          top: (fx.fxAt && fx.fxAt.top || 0) + '%'
        }
      }, fx.fx));
    }
    const imgCls = 'room-layer room-panda-img' + (rs.motion ? ' anim-blink' : '') + (rs.motion && isNight ? ' is-night' : '') + (!rs.motion && isNight ? ' is-night-static' : '');
    return React.createElement("div", {
      className: "room-panda-wrap",
      "aria-hidden": "true"
    }, React.createElement("div", {
      className: midCls
    }, React.createElement("img", {
      src: ROOM30_DIR + panda42FallbackImg(livingPose, pandaTemp),
      className: imgCls,
      alt: "",
      onError: e => {
        const el = e.currentTarget;
        if (!el.dataset.fb) {
          el.dataset.fb = '1';
          el.src = ROOM30_DIR + PANDA30.normal;
        } else {
          el.style.display = 'none';
        }
      }
    })));
  })(), !baseFallback && ROOM42_FRONT_LAYERS.length > 0 && React.createElement("div", {
    className: "room-furn42-front",
    "aria-hidden": "true"
  }, ROOM42_FRONT_LAYERS.filter(f => hiddenLayers.indexOf(f.key) < 0).map(f => React.createElement("img", {
    key: 'fr-' + f.key,
    src: ROOM41_DIR + f.src,
    alt: "",
    className: "room-furn41",
    style: {
      left: f.l + '%',
      top: f.t + '%',
      width: f.w + '%',
      zIndex: f.z || 1
    },
    onError: () => hideLayer(f.key)
  }))), !baseFallback && lightBg && lightBg.warmTop && React.createElement("div", {
    className: "room-warm-top",
    "aria-hidden": "true",
    style: {
      background: lightBg.warmTop.background,
      mixBlendMode: lightBg.warmTop.mix
    }
  }), room41Layers(okSet).filter(f => f.key !== 'lampglow' && hiddenLayers.indexOf(f.key) < 0 && !isHiddenByAction(f.key)).map(f => {
    const iid = room41SlotItemId(f.key, okSet);
    const it = items.find(x => x.id === iid) || {
      name: '',
      memory: '',
      icon: '🐼'
    };
    const hh = (ROOM41_SLOTS.find(s => s.slot === f.key) || {}).pick;
    const ph = hh && hh.find(p => p.src === f.src) || {
      h: 8
    };
    return React.createElement("button", {
      key: 'hs-' + f.key,
      type: "button",
      className: "room-hotspot furn-hotspot",
      "aria-label": tl(it, 'name'),
      style: {
        left: f.l + '%',
        top: f.t + '%',
        width: f.w + '%',
        height: ph.h + '%'
      },
      onClick: e => {
        e.stopPropagation();
        speak(`${it.icon} ${tl(it, 'name')}：${tl(it, 'memory')}`);
      }
    });
  }), React.createElement("button", {
    type: "button",
    className: "room-hotspot room-panda-btn",
    "aria-label": together ? isJP ? "遊びに来た仲間の会話" : "Hear from the visitors" : t("room.tapAria"),
    style: poseImgOk ? {
      left: actionDef.tapLeft + '%',
      top: actionDef.tapTop + '%',
      width: actionDef.tapWidth + '%',
      height: actionDef.tapHeight + '%'
    } : {
      left: ROOM_PANDA_SPOT.left + '%',
      top: ROOM_PANDA_SPOT.top + '%',
      width: ROOM_PANDA_SPOT.width + '%',
      height: ROOM_PANDA_SPOT.height + '%'
    },
    onClick: onPandaTap
  }, fxKey && rs.motion ? React.createElement("span", {
    className: "panda-tap-fx",
    "aria-hidden": "true"
  }, ['💕', '🎵', '✨'].map((ic, i) => React.createElement("i", {
    key: i,
    className: "panda-float",
    style: {
      left: `${18 + i * 22}%`,
      animationDelay: `${i * 0.09}s`
    }
  }, ic))) : null), !baseFallback && lightBg && (band.id === 'night' || band.id === 'deepnight') && React.createElement("div", {
    className: "room-ceiling-glow",
    "aria-hidden": "true"
  }), okIds.indexOf('floorlamp') >= 0 && roomFurnVisible('floorlamp') && hiddenLayers.indexOf('floorlamp') < 0 && !isHiddenByAction('floorlamp') && lightBg && (band.id === 'night' || band.id === 'deepnight') && React.createElement("div", {
    className: "room-lamp-glow",
    "aria-hidden": "true",
    style: {
      left: '70%',
      top: '36%',
      width: '14%',
      height: '26%'
    }
  }), !baseFallback && !fullView && monologueOn && !speechOpen && React.createElement("div", {
    className: "room-today-monologue",
    "aria-live": "off"
  }, roomTodayMonologue(band.id)), React.createElement("div", {
    className: "room-status-chip",
    "aria-label": t('ui.roomStatusAria', {
      band: tl(band),
      time: clockText,
      season: tl(season)
    })
  }, React.createElement("span", null, band.icon, " ", tl(band), " ", clockText), React.createElement("span", {
    className: "rsc-season"
  }, season.icon, " ", tl(season), " ", season.dateText)))), roomDebugOn() && React.createElement("div", {
    className: "room-debug"
  }, `hour: ${effHour} / band: ${band.id}\nwindow: ${windowNightSrcFor(band.id) || '(なし)'}\nwindowImgOk: ${windowImgOk} / baseFallback: ${baseFallback} / night: ${rs.night}\naction: ${livingAction}${actionOverride ? ' (?action=強制)' : ''}\npose: ${livingPose}${variantOverride ? ' (?variant=強制)' : ''} / hide: ${actionHide.join(',') || '(なし)'}\nmini: ${miniEnabled ? miniAct ? miniAct.id + (miniAct.fx ? ' +' + miniAct.fx : '') : '静止中' : '停止(motion/画面外)'}${miniFast ? ' [?mini=1]' : ''}\nasset42: ${actionAssetOk ? poseImgOk ? 'あり' : '読込失敗→v30' : '未配置→v30'} / 当日運動: ${exercisedToday ? 'あり' : 'なし'}\nsofa: ${okSet.sofa ? '解放' : '未解放'} / dumbbell: ${okSet.dumbbell ? '解放' : '未解放'} / ramen_shelf: ${ramenOk ? '解放' : '未解放'}`), together && React.createElement("div", {
    role: "status",
    style: {
      fontSize: 13,
      color: "#654428",
      textAlign: "center",
      paddingTop: 6
    }
  }, group ? (isJP ? ["4人でピザを分けっこ。", "みんなで、つるつるラーメン。", "今日はみんなでお寿司！", "せーの！ 4人でゆるっと筋トレ。"] : ["Sharing a pizza.", "Noodles for four.", "Sushi with friends!", "A few easy reps together."])[groupRow] : visitor === "reading" ? isJP ? "パンシローの読書に、泥棒ネコも夢中。" : "Panshiro and the little thief cat share a story." : visitor === "rest" ? isJP ? "パンシローと泥棒ネコ、ふたりでひと休み。" : "Panshiro and the little thief cat take a break." : isJP ? "今夜は、同級生のワニさんとのんびり。" : "Relaxing with my old classmate Wani."), React.createElement("details", {
    className: "dining",
    onToggle: e => {
      if (e.currentTarget.open) e.currentTarget.scrollIntoView({
        block: "center"
      });
    }
  }, React.createElement("summary", null, isJP ? "パンジローの食卓" : "At the table with Panjiro"), React.createElement("div", null, meals.map((id, i) => React.createElement("button", {
    type: "button",
    key: id,
    "data-meal": id,
    "aria-pressed": meal === id,
    onClick: () => setMeal(meal === id ? "" : id)
  }, mealLabels[i]))), React.createElement("button", {
    type: "button",
    "data-meal": "reset",
    onClick: () => setMeal("")
  }, isJP ? "いつもの姿に戻す" : "Back to normal")), React.createElement("div", {
    className: "room-v3-swipe-hint"
  }, t('room.swipe')), React.createElement("div", {
    className: "room30-mission-card",
    role: "button",
    tabIndex: 0,
    "aria-label": t('room.missionAria'),
    onClick: e => onHotspot(e, 'mission'),
    onKeyDown: e => {
      if (e.key === 'Enter' || e.key === ' ') onHotspot(e, 'mission');
    }
  }, React.createElement("div", {
    className: "rm30-head"
  }, t('room.missionTitle')), dailyMissionDone ? React.createElement("div", {
    className: "rm30-done"
  }, t('room.missionDone')) : React.createElement("div", {
    className: "rm30-row"
  }, React.createElement("div", {
    className: "rm30-text"
  }, tl(dailyMission, 'title') || tl(dailyMission, 'text')), setState && React.createElement("button", {
    type: "button",
    className: "rm30-btn",
    onClick: e => {
      e.stopPropagation();
      completeMissionFromRoom();
    }
  }, t('room.missionBtn')))), speechOpen && React.createElement("div", {
    className: "room30-speech",
    key: talkKey
  }, React.createElement("span", {
    className: "rs30-avatar",
    "aria-hidden": "true"
  }, "\uD83D\uDC3C"), React.createElement("div", {
    className: "rs30-body"
  }, React.createElement("div", {
    className: "rs30-name"
  }, t('brand.panjiro')), React.createElement("div", {
    className: "room-v3-speech rs30-text"
  }, pandaTalk), React.createElement("button", {
    type: "button",
    className: "rs30-log",
    onClick: e => onHotspot(e, 'talklog')
  }, t('room.log'))), React.createElement("button", {
    type: "button",
    className: "rs30-close",
    "aria-label": t('room.closeTalk'),
    onClick: () => setSpeechOpen(false)
  }, "\xD7")), React.createElement("div", {
    className: "room-menu-bar"
  }, [{
    id: 'items',
    icon: '🏠',
    label: '家具一覧',
    label_en: 'Furniture'
  }, {
    id: 'talklog',
    icon: '💬',
    label: '会話ログ',
    label_en: 'Chat log'
  }, {
    id: 'gift',
    icon: '🎁',
    label: 'プレゼント',
    label_en: 'Gifts'
  }, {
    id: 'album',
    icon: '📷',
    label: 'アルバム',
    label_en: 'Album'
  }, {
    id: 'settings',
    icon: '⚙️',
    label: '設定',
    label_en: 'Settings'
  }, {
    id: 'shop',
    icon: '🛒',
    label: 'ショップ',
    label_en: 'Shop'
  }, {
    id: 'mission',
    icon: '🎯',
    label: 'ミッション',
    label_en: 'Mission'
  }].concat(fullView ? [{
    id: 'gohome',
    icon: '🚪',
    label: 'ホームへ',
    label_en: 'Home'
  }] : []).map(b => React.createElement("button", {
    key: b.id,
    type: "button",
    className: "room-menu-btn",
    "aria-label": tl(b),
    onClick: e => onHotspot(e, b.id)
  }, React.createElement("span", {
    className: "rm-ic"
  }, b.icon), tl(b)))), unlockQueue.length > 0 && (() => {
    const it = items.find(x => x.id === unlockQueue[0]);
    if (!it) return null;
    return React.createElement("section", {
      className: "room-award-inline",
      "aria-live": "polite",
      style: {
        padding: 12,
        background: "#fff8ea",
        borderRadius: 18
      }
    }, React.createElement("strong", null, t("ui.mdGrew")), React.createElement("div", {
      style: {
        textAlign: 'center',
        padding: '10px 0 4px'
      }
    }, React.createElement("div", {
      style: {
        fontSize: 40,
        marginBottom: 6
      },
      className: "unlock-pop"
    }, it.icon), React.createElement("div", {
      style: {
        fontWeight: 900,
        fontSize: 16,
        color: '#6a431f',
        marginBottom: 2
      }
    }, it.icon, " ", tl(it, 'name'), t('room.gotItem')), React.createElement("div", {
      style: {
        fontWeight: 800,
        fontSize: 13,
        color: '#3d8f78',
        marginBottom: 6
      }
    }, t('room.gotItemSub', {
      name: tl(it, 'name')
    })), React.createElement("div", {
      style: {
        fontSize: 12,
        color: '#9b7a4b',
        marginBottom: 4
      }
    }, tl(it, 'cond')), React.createElement("div", {
      style: {
        fontSize: 13,
        color: '#4a3a20'
      }
    }, tl(it, 'memory'))), React.createElement("button", {
      type: "button",
      className: "room-modal-btn",
      onClick: closeUnlockModal
    }, isJP ? '確認したよ' : 'Got it'));
  })(), modal === 'items' && React.createElement(RoomModal, {
    target: layerT,
    title: t('ui.mdFurniture'),
    onClose: () => setModal(null)
  }, React.createElement("div", {
    className: "room-progress room-v3-progress",
    style: {
      marginTop: 0
    }
  }, React.createElement("div", null, React.createElement("b", null, unlocked.length), " / ", items.length, " ", t('room.unlocked')), React.createElement("div", {
    className: "room-progress-bar"
  }, React.createElement("span", {
    style: {
      width: `${Math.round(unlocked.length / items.length * 100)}%`
    }
  }))), next && React.createElement("div", {
    className: "next-room-item room-v3-next"
  }, t('room.nextFun'), React.createElement("b", null, next.icon, " ", tl(next, 'name')), React.createElement("span", null, tl(next, 'cond'))), React.createElement("div", {
    className: "items30-list"
  }, items.map(it => React.createElement("div", {
    key: it.id,
    className: 'items30-row' + (it.ok ? ' ok' : '')
  }, React.createElement("span", {
    className: "i30-ic"
  }, it.ok ? it.icon : '🔒'), React.createElement("span", {
    className: "i30-name"
  }, tl(it, 'name')), React.createElement("span", {
    className: "i30-sub"
  }, it.ok ? tl(it, 'memory') : it.future ? t('room.future') : it.waiting ? t('room.waiting') : tl(it, 'cond'))))), React.createElement("div", {
    style: {
      fontWeight: 950,
      color: '#6a431f',
      margin: '12px 0 6px',
      fontSize: 13
    }
  }, t('room.memories')), React.createElement("div", {
    className: "items30-list"
  }, memoryItems.map(mm => React.createElement("div", {
    key: mm.id,
    className: 'items30-row' + (mm.ok ? ' ok' : '')
  }, React.createElement("span", {
    className: "i30-ic"
  }, mm.ok ? mm.icon : '🔒'), React.createElement("span", {
    className: "i30-name"
  }, tl(mm, 'name')), React.createElement("span", {
    className: "i30-sub"
  }, tl(mm, 'cond')))))), modal === 'talklog' && React.createElement(RoomModal, {
    target: layerT,
    title: t('ui.mdTalklog'),
    onClose: () => setModal(null)
  }, talkLog.length === 0 && React.createElement("div", {
    style: {
      textAlign: 'center',
      padding: '14px 0',
      color: '#9b7a4b'
    }
  }, t('room.emptyTalk'), React.createElement("br", null), t('room.emptyTalkSub')), talkLog.map((l, i) => React.createElement("div", {
    key: i,
    className: "room-log-row"
  }, React.createElement("div", null, "\uD83D\uDC3C ", l.text), React.createElement("div", {
    className: "room-log-time"
  }, fmtTs(l.ts))))), modal === 'album' && React.createElement(RoomModal, {
    target: layerT,
    title: t('ui.mdAlbum'),
    onClose: () => setModal(null)
  }, memories.length === 0 && capsules.length === 0 ? React.createElement("div", {
    style: {
      textAlign: 'center',
      padding: '16px 0',
      color: '#9b7a4b'
    }
  }, t('room.emptyMemory'), React.createElement("br", null), t('room.emptyMemorySub')) : React.createElement(React.Fragment, null, capsules.length > 0 && React.createElement("div", {
    className: "room-log-row",
    style: {
      background: '#fff7e9'
    }
  }, t('capsule.capsuleCount', {
    n: capsules.length
  }), React.createElement("span", {
    style: {
      fontSize: 11,
      color: '#9b7a4b'
    }
  }, t('capsule.wait'))), memories.map(r => {
    const a = ACTS.find(x => x.id === r.aid);
    return React.createElement("div", {
      key: r.id,
      className: "room-log-row",
      style: {
        display: 'flex',
        gap: 10,
        alignItems: 'flex-start'
      }
    }, React.createElement("div", {
      style: {
        flex: 1,
        minWidth: 0
      }
    }, React.createElement("div", {
      style: {
        fontWeight: 800
      }
    }, a ? a.icon : '🏃', " ", a ? tl(a) : t('mem.exercise')), r.note && React.createElement("div", {
      style: {
        marginTop: 3
      }
    }, r.note), React.createElement("div", {
      className: "room-log-time"
    }, fmtTs(r.ts))), r.photo && r.photo.dataUrl && React.createElement("img", {
      src: r.photo.dataUrl,
      alt: t('capsule.altMemory'),
      style: {
        width: 56,
        height: 56,
        objectFit: 'cover',
        borderRadius: 12,
        flexShrink: 0
      }
    }));
  }))), modal === 'settings' && React.createElement(RoomModal, {
    target: layerT,
    title: t('ui.mdSettings'),
    onClose: () => setModal(null)
  }, React.createElement("div", {
    className: "room-setting-row"
  }, React.createElement("div", null, t('room.setMotion'), React.createElement("small", null, t('room.setMotionSub'))), React.createElement("button", {
    type: "button",
    className: `pf-toggle${rs.motion ? ' on' : ''}`,
    "aria-label": t('ui.motionAria', {
      state: rs.motion ? t('ui.off') : t('ui.on')
    }),
    onClick: () => updateRs({
      motion: !rs.motion
    })
  }, React.createElement("span", null))), React.createElement("div", {
    className: "room-setting-row"
  }, React.createElement("div", null, t('room.setSound'), React.createElement("small", null, t('room.setSoundSub'))), React.createElement("button", {
    type: "button",
    className: `pf-toggle${rs.sound ? ' on' : ''}`,
    "aria-label": t('ui.soundAria', {
      state: rs.sound ? t('ui.off') : t('ui.on')
    }),
    onClick: () => updateRs({
      sound: !rs.sound
    })
  }, React.createElement("span", null))), React.createElement("div", {
    className: "room-setting-row",
    style: {
      alignItems: 'flex-start'
    }
  }, React.createElement("div", null, t('room.setNight'), React.createElement("small", null, t('room.setNightSub'))), React.createElement("div", {
    style: {
      display: 'flex',
      gap: 6
    }
  }, React.createElement("button", {
    type: "button",
    className: `room-night-chip${rs.night === 'auto' ? ' sel' : ''}`,
    onClick: () => updateRs({
      night: 'auto'
    })
  }, t('room.setAuto')), React.createElement("button", {
    type: "button",
    className: `room-night-chip${rs.night === 'bright' ? ' sel' : ''}`,
    onClick: () => updateRs({
      night: 'bright'
    })
  }, t('room.setBright')))), React.createElement("div", {
    style: {
      fontSize: 11,
      color: '#b39a6a',
      marginTop: 8
    }
  }, t('room.setNote')), React.createElement("div", {
    className: "room-setting-row",
    style: {
      marginTop: 6
    }
  }, React.createElement("div", null, t('lang.label')), React.createElement(LangSwitch, {
    compact: true
  }))), modal === 'mission' && React.createElement(RoomModal, {
    target: layerT,
    title: t('ui.mdMission'),
    onClose: () => setModal(null)
  }, React.createElement("div", {
    className: "room-log-row",
    style: {
      background: '#f3fff9'
    }
  }, React.createElement("div", {
    style: {
      fontWeight: 900,
      fontSize: 14
    }
  }, dailyMission.icon || '🎯', " ", tl(dailyMission, 'title') || tl(dailyMission, 'text')), dailyMission.text && dailyMission.title && React.createElement("div", {
    style: {
      marginTop: 3
    }
  }, tl(dailyMission, 'text'))), dailyMissionDone ? React.createElement("div", {
    style: {
      textAlign: 'center',
      padding: '8px 0',
      color: '#3da888',
      fontWeight: 900
    }
  }, t('room.missionDoneToday')) : setState ? React.createElement("button", {
    type: "button",
    className: "room-modal-btn",
    onClick: completeMissionFromRoom
  }, t('room.missionDoBtn')) : React.createElement("div", {
    style: {
      textAlign: 'center',
      padding: '8px 0',
      color: '#9b7a4b'
    }
  }, t('room.missionFromHome')), React.createElement("div", {
    style: {
      fontSize: 11,
      color: '#9b7a4b',
      textAlign: 'center',
      marginTop: 8
    }
  }, t('room.missionTotal', {
    n: missionTotalCount
  }))), (modal === 'gift' || modal === 'shop') && React.createElement(RoomModal, {
    target: layerT,
    title: modal === 'gift' ? t('ui.mdGift') : t('ui.mdShop'),
    onClose: () => setModal(null)
  }, React.createElement("div", {
    style: {
      textAlign: 'center',
      padding: '18px 0 8px'
    }
  }, React.createElement("div", {
    style: {
      fontSize: 34,
      marginBottom: 8
    }
  }, "\uD83D\uDC3C\uD83D\uDD28"), React.createElement("div", {
    style: {
      fontWeight: 900,
      color: '#6a431f',
      marginBottom: 4
    }
  }, t('room.comingSoon')), React.createElement("div", {
    style: {
      fontSize: 12,
      color: '#9b7a4b'
    }
  }, t('room.comingSoonSub'))), React.createElement("button", {
    type: "button",
    className: "room-modal-btn",
    onClick: () => setModal(null)
  }, t('common.ok'))));
}
function addMonthsFromNow(months) {
  const d = new Date();
  d.setMonth(d.getMonth() + months);
  d.setHours(9, 0, 0, 0);
  return d.getTime();
}
function fmtCapsuleDate(ts) {
  const d = new Date(ts);
  return t('week.ymd', {
    y: d.getFullYear(),
    m: ytMonthName(d.getMonth()),
    d: d.getDate()
  });
}
const TIME_CAPSULE_OPTIONS = [{
  months: 1,
  label: '1ヶ月後',
  label_en: 'In 1 month',
  icon: '🌱'
}, {
  months: 3,
  label: '3ヶ月後',
  label_en: 'In 3 months',
  icon: '🌷'
}, {
  months: 6,
  label: '半年後',
  label_en: 'In 6 months',
  icon: '🌸'
}, {
  months: 12,
  label: '1年後',
  label_en: 'In 1 year',
  icon: '🎁'
}];
function TimeCapsuleCard({
  state,
  setState
}) {
  const [msg, setMsg] = useState('');
  const [months, setMonths] = useState(1);
  const [photo, setPhoto] = useState(null);
  const [photoErr, setPhotoErr] = useState('');
  const [photoLoading, setPhotoLoading] = useState(false);
  const [selected, setSelected] = useState(null);
  const fileRef = useRef(null);
  const capsules = [...(state.timeCapsules || [])].sort((a, b) => (a.openAt || 0) - (b.openAt || 0));
  const now = Date.now();
  const ready = capsules.filter(c => (c.openAt || 0) <= now).sort((a, b) => (b.openAt || 0) - (a.openAt || 0));
  const sealed = capsules.filter(c => (c.openAt || 0) > now).slice(0, 3);
  const opt = TIME_CAPSULE_OPTIONS.find(o => o.months === Number(months)) || TIME_CAPSULE_OPTIONS[0];
  const openAt = addMonthsFromNow(Number(months));
  const pickPhoto = async e => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    setPhotoErr('');
    setPhotoLoading(true);
    try {
      setPhoto(await readPhotoFile(file));
    } catch (err) {
      setPhotoErr(err.message || t('photo.loadErr'));
    } finally {
      setPhotoLoading(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  };
  const createCapsule = () => {
    const text = msg.trim();
    if (!text) {
      setPhotoErr(t('capsule.needText'));
      return;
    }
    const cap = {
      id: 'tc' + Date.now(),
      message: text,
      photo: photo || null,
      createdAt: Date.now(),
      openAt,
      delayLabel: opt.label,
      opened: false
    };
    setState(s => ({
      ...s,
      timeCapsules: [...(s.timeCapsules || []), cap]
    }));
    setMsg('');
    setPhoto(null);
    setPhotoErr('');
  };
  const openCapsule = cap => {
    setSelected(cap);
    setState(s => ({
      ...s,
      timeCapsules: (s.timeCapsules || []).map(c => c.id === cap.id ? {
        ...c,
        opened: true,
        openedAt: Date.now()
      } : c)
    }));
  };
  const latestReady = ready[0];
  return React.createElement("div", {
    className: "card time-capsule-card"
  }, React.createElement("div", {
    className: "tc-head"
  }, React.createElement("div", null, React.createElement("div", {
    className: "card-title",
    style: {
      marginBottom: 2
    }
  }, t('capsule.title')), React.createElement("div", {
    className: "tc-sub"
  }, t('capsule.sub'))), React.createElement("div", {
    className: "tc-count"
  }, React.createElement("b", null, capsules.length), React.createElement("span", null, t('capsule.saved')))), latestReady ? React.createElement("div", {
    className: `tc-delivery ${latestReady.opened ? 'opened' : ''}`
  }, React.createElement("div", {
    className: "tc-envelope"
  }, "\u2709\uFE0F"), React.createElement("div", {
    style: {
      flex: 1,
      minWidth: 0
    }
  }, React.createElement("div", {
    className: "tc-delivery-title"
  }, t('capsule.arrived')), React.createElement("div", {
    className: "tc-delivery-text"
  }, t('capsule.letterFrom', {
    date: fmtCapsuleDate(latestReady.createdAt)
  }))), React.createElement("button", {
    className: "tc-open-btn",
    onClick: () => openCapsule(latestReady)
  }, latestReady.opened ? t('capsule.readAgain') : t('capsule.open'))) : React.createElement("div", {
    className: "tc-waiting"
  }, t('capsule.keeping')), React.createElement("div", {
    className: "tc-form"
  }, React.createElement("textarea", {
    value: msg,
    onChange: e => setMsg(e.target.value),
    placeholder: t('capsule.ph'),
    maxLength: 180
  }), React.createElement("div", {
    className: "tc-row"
  }, TIME_CAPSULE_OPTIONS.map(o => React.createElement("button", {
    key: o.months,
    type: "button",
    className: `tc-option ${Number(months) === o.months ? 'sel' : ''}`,
    onClick: () => setMonths(o.months)
  }, o.icon, React.createElement("span", null, tl(o))))), React.createElement("div", {
    className: "tc-photo-actions"
  }, React.createElement("input", {
    ref: fileRef,
    type: "file",
    accept: "image/*",
    onChange: pickPhoto,
    style: {
      display: 'none'
    }
  }), React.createElement("button", {
    type: "button",
    className: "tc-photo-btn",
    onClick: () => fileRef.current && fileRef.current.click(),
    disabled: photoLoading
  }, photoLoading ? t('msg.loading') : photo ? t('capsule.photoChange') : t('capsule.photoAdd')), photo && React.createElement("button", {
    type: "button",
    className: "tc-remove-btn",
    onClick: () => setPhoto(null)
  }, t('capsule.photoRemove')), React.createElement("span", {
    className: "tc-open-date"
  }, t('capsule.openDate', {
    date: fmtCapsuleDate(openAt)
  }))), photo && React.createElement("img", {
    className: "tc-photo-preview",
    src: photo.dataUrl,
    alt: t('capsule.altPhoto')
  }), photoErr && React.createElement("div", {
    className: "tc-error"
  }, photoErr), React.createElement("button", {
    className: "tc-save-btn",
    onClick: createCapsule
  }, t('capsule.save'))), React.createElement("div", {
    className: "tc-list"
  }, React.createElement("div", {
    className: "tc-list-title"
  }, t('capsule.keepingList')), sealed.length ? sealed.map(c => React.createElement("div", {
    key: c.id,
    className: "tc-sealed-item"
  }, React.createElement("span", null, "\uD83D\uDD12 ", c.delayLabel), React.createElement("b", null, t('capsule.opened', {
    date: fmtCapsuleDate(c.openAt)
  })))) : React.createElement("div", {
    className: "tc-empty"
  }, t('capsule.empty'))), selected && React.createElement("div", {
    className: "tc-modal-back",
    onClick: () => setSelected(null)
  }, React.createElement("div", {
    className: "tc-modal",
    onClick: e => e.stopPropagation()
  }, React.createElement("div", {
    className: "tc-modal-envelope"
  }, "\uD83D\uDC8C"), React.createElement("div", {
    className: "tc-modal-title"
  }, t('capsule.fromPast')), React.createElement("div", {
    className: "tc-modal-date"
  }, t('capsule.createdAt', {
    date: fmtCapsuleDate(selected.createdAt)
  })), selected.photo && React.createElement("img", {
    className: "tc-modal-photo",
    src: selected.photo.dataUrl,
    alt: t('capsule.altMemory')
  }), React.createElement("div", {
    className: "tc-modal-message"
  }, selected.message), React.createElement("div", {
    className: "tc-modal-panda"
  }, t('capsule.fromPastLine')), React.createElement("button", {
    className: "tc-save-btn",
    onClick: () => setSelected(null)
  }, t('common.close')))));
}
function RewardPopup({
  reward,
  onClose
}) {
  return React.createElement("div", {
    className: "overlay",
    onClick: onClose
  }, React.createElement("div", {
    className: "reward-popup",
    onClick: e => e.stopPropagation()
  }, React.createElement("div", {
    className: "confetti"
  }, "\u2728 \uD83C\uDF38 \u2728 \uD83C\uDF81 \u2728"), React.createElement("div", {
    className: "reward-big"
  }, reward.emoji), React.createElement("div", {
    className: "reward-popup-title"
  }, t('ui.rewardTitle')), React.createElement("div", {
    className: "reward-popup-name"
  }, tl(reward, 'title')), React.createElement("div", {
    className: "reward-popup-text"
  }, tl(reward, 'label'), React.createElement("br", null), t('ui.rewardText')), React.createElement("button", {
    className: "btn btn-primary",
    onClick: onClose
  }, t('ui.gotIt'))));
}
function ReportSheet({
  onClose,
  onSubmit,
  postMode
}) {
  const [aid, setAid] = useState(null);
  const [note, setNote] = useState('');
  const [photo, setPhoto] = useState(null);
  const [photoErr, setPhotoErr] = useState('');
  const [photoLoading, setPhotoLoading] = useState(false);
  const fileRef = useRef(null);
  const pickPhoto = async e => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    setPhotoErr('');
    setPhotoLoading(true);
    try {
      const data = await readPhotoFile(file);
      setPhoto(data);
    } catch (err) {
      setPhotoErr(err.message || t('photo.loadErr'));
    } finally {
      setPhotoLoading(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  };
  return React.createElement("div", {
    className: "sheet",
    onClick: e => e.stopPropagation()
  }, React.createElement("div", {
    className: "grab"
  }), React.createElement("div", {
    style: {
      display: 'flex',
      alignItems: 'center',
      gap: 9,
      marginBottom: 14
    }
  }, React.createElement("button", {
    onClick: onClose,
    style: {
      color: '#a0b8b0',
      fontSize: 22,
      background: 'none',
      border: 'none',
      cursor: 'pointer',
      lineHeight: 1,
      padding: 0
    }
  }, "\u2039"), React.createElement("div", {
    style: {
      fontSize: 16,
      fontWeight: 800,
      color: '#1a4038'
    }
  }, postMode ? t('report.titlePost') : t('report.title'))), React.createElement("div", {
    style: {
      fontSize: 12,
      color: '#7aada0',
      marginBottom: 2
    }
  }, postMode ? t('report.subPost') : t('report.sub')), React.createElement("div", {
    className: "act-grid"
  }, ACTS.map(a => React.createElement("button", {
    key: a.id,
    className: `act-btn${aid === a.id ? ' sel' : ''}`,
    onClick: () => setAid(a.id)
  }, React.createElement("span", {
    className: "act-icon"
  }, a.icon), React.createElement("span", {
    className: "act-lbl"
  }, tl(a))))), React.createElement("div", {
    className: "photo-picker-box"
  }, React.createElement("div", {
    style: {
      display: 'flex',
      justifyContent: 'space-between',
      alignItems: 'center',
      gap: 10,
      marginBottom: 8
    }
  }, React.createElement("div", null, React.createElement("div", {
    className: "lbl",
    style: {
      marginBottom: 2
    }
  }, t('report.photo')), React.createElement("div", {
    style: {
      fontSize: 11,
      color: '#8ab0a8',
      lineHeight: 1.5
    }
  }, t('report.photoHint'))), React.createElement("button", {
    type: "button",
    className: "mini-btn",
    onClick: () => fileRef.current && fileRef.current.click()
  }, photo ? t('report.photoChange') : t('report.photoAdd'))), React.createElement("input", {
    ref: fileRef,
    type: "file",
    accept: "image/*",
    onChange: pickPhoto,
    style: {
      display: 'none'
    }
  }), photoLoading && React.createElement("div", {
    className: "photo-loading"
  }, t('report.photoLoading')), photoErr && React.createElement("div", {
    className: "photo-error"
  }, photoErr), photo && React.createElement("div", {
    className: "photo-preview-wrap"
  }, React.createElement("img", {
    src: photo.dataUrl,
    className: "photo-preview",
    alt: t('alt.pickedPhoto')
  }), React.createElement("button", {
    type: "button",
    className: "photo-remove",
    onClick: () => setPhoto(null)
  }, "\xD7"), React.createElement("div", {
    className: "photo-caption"
  }, postMode ? t('report.photoCaptionPost') : t('report.photoCaption')))), React.createElement("div", {
    style: {
      marginBottom: 14
    }
  }, React.createElement("label", {
    className: "lbl"
  }, t('report.note')), React.createElement("textarea", {
    className: "field",
    placeholder: t('report.notePh'),
    value: note,
    onChange: e => setNote(e.target.value),
    maxLength: 140
  })), React.createElement("button", {
    className: "btn btn-primary",
    disabled: !aid || photoLoading,
    onClick: () => onSubmit({
      aid,
      note: note.trim(),
      photo
    })
  }, postMode ? t('report.submitPost') : t('report.submit')), React.createElement("button", {
    className: "btn-ghost",
    onClick: onClose
  }, t('common.cancel')));
}
function PraiseScreen({
  praise,
  state,
  onHome,
  onTL,
  onRoom
}) {
  const act = ACTS.find(a => a.id === praise.aid);
  const rx = praise.reaction || {
    id: 'jump',
    anim: 'jump',
    pose: 'happy',
    tag: 'ゆるいっぽ',
    lines: ['やったーーー！！🐼'],
    lines_en: ['Yayyy! 🐼']
  };
  const [phase, setPhase] = useState(0);
  const [imgStep, setImgStep] = useState(0);
  const timersRef = useRef([]);
  useEffect(() => {
    let reduce = false;
    try {
      reduce = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion:reduce)').matches);
    } catch (e) {}
    if (reduce) {
      setPhase(3);
      return;
    }
    const t = [setTimeout(() => setPhase(1), 260), setTimeout(() => setPhase(2), 760), setTimeout(() => setPhase(3), 2460)];
    timersRef.current = t;
    return () => t.forEach(clearTimeout);
  }, []);
  const skip = () => {
    timersRef.current.forEach(clearTimeout);
    setPhase(3);
  };
  const poseSrc = PJ51[pj51Pose(rx)] || PJ51.normal;
  const settled = phase >= 3;
  const animCls = settled ? 'settled' : phase === 0 ? '' : phase === 1 ? 'pj-a-enter' : 'pj-a-' + (rx.anim || 'jump');
  const props = rx.props || {};
  const roomNew = praise.roomNew || [];
  return React.createElement("div", {
    className: "pj-stage",
    onClick: skip,
    role: "button",
    "aria-label": t('ui.tapToSkip')
  }, phase === 0 && React.createElement("div", {
    className: "pj-flash",
    "aria-hidden": "true"
  }), rx.confetti && phase >= 2 && React.createElement("div", {
    className: "pj-confetti",
    "aria-hidden": "true"
  }, ['#ffd76a', '#8dd8c0', '#ff9bb2', '#9ec9ff', '#ffb480', '#c6e78d', '#f4a7d6', '#7fd8e8'].map((c, i) => React.createElement("i", {
    key: i,
    style: {
      left: `${6 + i * 11.5}%`,
      background: c,
      animationDuration: `${1.9 + i % 4 * 0.35}s`,
      animationDelay: `${i * 0.12}s`
    }
  }))), phase < 3 && React.createElement("button", {
    type: "button",
    className: "pj-skip",
    onClick: e => {
      e.stopPropagation();
      skip();
    }
  }, t('reaction.skip')), React.createElement("div", {
    className: "pj-wrap"
  }, React.createElement("div", {
    className: "pj-tag"
  }, React.createElement("span", null, act?.icon), React.createElement("span", null, tl(act), " ", t('reaction.recorded'))), React.createElement("div", {
    className: `pj-panda-box${settled ? ' settled' : ''}`
  }, props.top && phase >= 2 && React.createElement("span", {
    className: "pj-prop top",
    "aria-hidden": "true"
  }, props.top), props.l && phase >= 2 && React.createElement("span", {
    className: "pj-prop l",
    "aria-hidden": "true"
  }, props.l), props.r && phase >= 2 && React.createElement("span", {
    className: "pj-prop r",
    "aria-hidden": "true"
  }, props.r), imgStep < 2 ? React.createElement("img", {
    src: window.roomSprite(PJ51_DIR + (imgStep === 0 ? poseSrc : PJ51.normal)),
    className: `pj-panda${rx.big ? ' big' : ''} ${animCls}`,
    alt: t('alt.panjiro'),
    onError: () => setImgStep(s => s + 1)
  }) : React.createElement("div", {
    className: `pj-emoji ${animCls}`,
    "aria-hidden": "true"
  }, "\uD83D\uDC3C")), React.createElement("div", {
    className: "pj-lines"
  }, phase >= 2 && pjLines(rx).map((ln, i) => React.createElement("div", {
    key: i,
    className: `pj-line${i > 0 ? ' sm' : ''}`,
    style: {
      animationDelay: `${i * 0.34}s`
    }
  }, ln))), phase >= 3 && React.createElement(React.Fragment, null, React.createElement("div", {
    className: "pj-msg-card"
  }, React.createElement("div", {
    className: "pj-msg-act"
  }, React.createElement("span", null, "\uD83D\uDCAC"), React.createElement("span", null, t('reaction.fromPanjiro'))), React.createElement("div", {
    className: "pj-msg"
  }, praise.msg), praise.memory && React.createElement("div", {
    className: "pj-memory"
  }, "\uD83D\uDC3C ", praise.memory), rx.kind === 'milestone' && React.createElement("div", {
    className: "pj-milestone"
  }, t('reaction.milestone', {
    n: praise.streak
  })), roomNew.length > 0 && React.createElement("div", {
    className: "pj-room"
  }, React.createElement("div", {
    className: "pj-room-t"
  }, t('reaction.newFurn'), React.createElement("br", null), roomNew.map(f => `${f.icon} ${tl(f, 'name')}`).join('・'), t('reaction.newFurnGet'), React.createElement("br", null), t('reaction.newFurnRoom')), React.createElement("button", {
    type: "button",
    className: "pj-room-btn",
    onClick: e => {
      e.stopPropagation();
      onRoom && onRoom();
    }
  }, t('reaction.goRoom')))), !!((state && state.reports || []).find(r => r.id === praise.reportId) || {}).photo && React.createElement("div", {
    className: "pj-photo-note"
  }, t('sns.photoWillShare')), React.createElement("div", {
    className: "pj-btns"
  }, React.createElement("button", {
    className: "pj-btn ghost",
    onClick: e => {
      e.stopPropagation();
      onTL();
    }
  }, t('reaction.postTL').split('\n').map((x, i) => React.createElement(React.Fragment, {
    key: i
  }, i > 0 && React.createElement("br", null), x))), React.createElement("button", {
    className: "pj-btn main",
    onClick: e => {
      e.stopPropagation();
      onHome();
    }
  }, t('reaction.goHome'))))));
}
const SNS_FEEDS = [{
  id: 'all',
  label: 'みんな',
  label_en: 'All'
}, {
  id: 'following',
  label: 'フォロー中',
  label_en: 'Following'
}];
function LegalLinks() {
  const item = {
    fontSize: 11.5,
    color: '#7aada0',
    textDecoration: 'none',
    fontWeight: 700,
    whiteSpace: 'nowrap'
  };
  const link = (href, label) => React.createElement("a", {
    key: href,
    href: href,
    target: "_blank",
    rel: "noopener noreferrer",
    style: item
  }, label);
  return React.createElement("div", {
    style: {
      padding: '14px 2px 4px',
      borderTop: '1px solid #e6f2ee',
      marginTop: 4
    }
  }, React.createElement("div", {
    style: {
      fontSize: 10.5,
      color: '#a0b8b0',
      fontWeight: 800,
      marginBottom: 9,
      letterSpacing: 0.4
    }
  }, t('legal.linksTitle')), React.createElement("div", {
    style: {
      display: 'flex',
      flexWrap: 'wrap',
      gap: '9px 16px'
    }
  }, link(LEGAL_URLS.terms, t('legal.terms')), link(LEGAL_URLS.privacy, t('legal.privacy')), link(LEGAL_URLS.guidelines, t('legal.guidelines')), link(LEGAL_URLS.contact, t('legal.contact'))));
}
function SafetySheetLayerV50({
  children,
  onClose
}) {
  const a = useRef(null),
    [to, setTo] = useState(null);
  React.useLayoutEffect(() => setTo(roomLayerTarget(a.current)), []);
  return React.createElement(React.Fragment, null, React.createElement("i", {
    ref: a,
    hidden: true
  }), to && ReactDOM.createPortal(React.createElement("div", {
    className: "overlay",
    style: {
      zIndex: 260,
      position: to === document.body ? 'fixed' : undefined
    },
    onClick: e => {
      e.stopPropagation();
      onClose();
    }
  }, children), to));
}
function ConfirmSheetV50({
  title,
  body,
  confirmLabel,
  busyLabel,
  danger,
  busy,
  error,
  note,
  onConfirm,
  onClose
}) {
  return React.createElement(SafetySheetLayerV50, {
    onClose: () => {
      if (!busy && onClose) onClose();
    }
  }, React.createElement("div", {
    className: "sheet",
    onClick: e => e.stopPropagation()
  }, React.createElement("div", {
    style: {
      fontSize: 16,
      fontWeight: 900,
      color: '#1a4038',
      marginBottom: 8
    }
  }, title), React.createElement("div", {
    style: {
      fontSize: 13,
      color: '#5a7a72',
      lineHeight: 1.8,
      marginBottom: 14
    }
  }, body), note && React.createElement("div", {
    style: {
      fontSize: 11.5,
      color: '#8aa8a0',
      lineHeight: 1.7,
      background: '#f0faf8',
      borderRadius: 12,
      padding: '10px 13px',
      marginBottom: 12
    }
  }, note), error && React.createElement("div", {
    style: {
      fontSize: 12,
      color: '#c2683f',
      lineHeight: 1.7,
      background: '#fff5f0',
      borderRadius: 12,
      padding: '10px 13px',
      marginBottom: 12
    }
  }, error), React.createElement("button", {
    type: "button",
    className: "btn",
    disabled: busy,
    onClick: onConfirm,
    style: {
      width: '100%',
      border: 'none',
      borderRadius: 14,
      padding: '13px',
      fontSize: 14,
      fontWeight: 900,
      fontFamily: 'inherit',
      cursor: busy ? 'default' : 'pointer',
      color: '#fff',
      marginBottom: 9,
      background: busy ? '#c9bdb8' : danger ? '#c2563f' : 'linear-gradient(135deg,#5DCBA8,#3da888)'
    }
  }, busy ? busyLabel || t('legal.deleting') : confirmLabel), React.createElement("button", {
    type: "button",
    className: "btn-ghost",
    disabled: busy,
    onClick: onClose
  }, t('common.cancel'))));
}
function ReportSheetV50({
  targetType,
  targetId,
  me,
  onClose,
  showToast
}) {
  const [reason, setReason] = useState(null);
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const send = async () => {
    if (busy) return;
    if (!reason) {
      setErr(t('legal.reportNeedReason'));
      return;
    }
    setBusy(true);
    setErr('');
    const r = await snsCreateReport(me, {
      targetType,
      targetId,
      reason,
      note
    });
    setBusy(false);
    if (r.error) {
      setErr(r.error);
      return;
    }
    if (showToast) showToast(t('legal.reportDone'));
    onClose && onClose();
  };
  return React.createElement(SafetySheetLayerV50, {
    onClose: () => {
      if (!busy && onClose) onClose();
    }
  }, React.createElement("div", {
    className: "sheet",
    onClick: e => e.stopPropagation()
  }, React.createElement("div", {
    style: {
      fontSize: 16,
      fontWeight: 900,
      color: '#1a4038',
      marginBottom: 5
    }
  }, t('legal.reportTitle')), React.createElement("div", {
    style: {
      fontSize: 12,
      color: '#7aada0',
      lineHeight: 1.7,
      marginBottom: 13
    }
  }, t('legal.reportSub')), React.createElement("div", {
    style: {
      display: 'flex',
      flexWrap: 'wrap',
      gap: 7,
      marginBottom: 13
    }
  }, REPORT_REASONS.map(r => React.createElement("button", {
    key: r.id,
    type: "button",
    onClick: () => {
      setReason(r.id);
      setErr('');
    },
    style: {
      border: '1.5px solid ' + (reason === r.id ? '#4DB89E' : '#dceee8'),
      background: reason === r.id ? '#eafaf4' : '#fff',
      color: reason === r.id ? '#2f8a72' : '#6d8a83',
      borderRadius: 999,
      padding: '8px 13px',
      fontSize: 12,
      fontWeight: 800,
      cursor: 'pointer',
      fontFamily: 'inherit'
    }
  }, t(r.key)))), React.createElement("textarea", {
    className: "field",
    rows: 3,
    maxLength: 500,
    placeholder: t('legal.reportNotePh'),
    value: note,
    onChange: e => setNote(e.target.value.slice(0, 500)),
    style: {
      width: '100%',
      resize: 'vertical',
      lineHeight: 1.6,
      fontFamily: 'inherit',
      marginBottom: 10
    }
  }), err && React.createElement("div", {
    style: {
      fontSize: 12,
      color: '#c2683f',
      lineHeight: 1.7,
      marginBottom: 10
    }
  }, err), React.createElement("button", {
    type: "button",
    disabled: busy,
    onClick: send,
    style: {
      width: '100%',
      border: 'none',
      borderRadius: 14,
      padding: '13px',
      fontSize: 14,
      fontWeight: 900,
      fontFamily: 'inherit',
      cursor: busy ? 'default' : 'pointer',
      color: '#fff',
      marginBottom: 9,
      background: busy ? '#bcd9cf' : 'linear-gradient(135deg,#5DCBA8,#3da888)'
    }
  }, busy ? t('legal.reportSending') : t('legal.reportSend')), React.createElement("button", {
    type: "button",
    className: "btn-ghost",
    disabled: busy,
    onClick: onClose
  }, t('common.cancel'))));
}
function PostMenuSheetV50({
  onReport,
  onBlock,
  onClose,
  canBlock
}) {
  const row = {
    width: '100%',
    background: '#fff',
    border: '1.5px solid #e6f2ee',
    borderRadius: 14,
    padding: '13px 15px',
    fontSize: 13.5,
    fontWeight: 800,
    textAlign: 'left',
    cursor: 'pointer',
    fontFamily: 'inherit',
    marginBottom: 9,
    color: '#4a6860'
  };
  return React.createElement(SafetySheetLayerV50, {
    onClose: onClose
  }, React.createElement("div", {
    className: "sheet",
    onClick: e => e.stopPropagation()
  }, React.createElement("button", {
    type: "button",
    style: row,
    onClick: onReport
  }, "\uD83D\uDEA9 ", t('legal.report')), canBlock && React.createElement("button", {
    type: "button",
    style: {
      ...row,
      color: '#b9603f'
    },
    onClick: onBlock
  }, "\uD83D\uDEAB ", t('legal.block')), React.createElement("button", {
    type: "button",
    className: "btn-ghost",
    onClick: onClose
  }, t('common.cancel'))));
}
function BlockedUsersPanelV50({
  state,
  showToast
}) {
  const me = state && state.auth;
  const [open, setOpen] = useState(false);
  const [status, setStatus] = useState('idle');
  const [rows, setRows] = useState([]);
  const [profiles, setProfiles] = useState({});
  const [busyId, setBusyId] = useState(null);
  const [err, setErr] = useState('');
  const load = async () => {
    setStatus('loading');
    setErr('');
    const r = await snsFetchBlockedProfiles(me);
    if (r.error) {
      setErr(r.error);
      setStatus('error');
      return;
    }
    setRows(r.data.rows || []);
    setProfiles(r.data.profiles || {});
    setStatus('ready');
  };
  const toggleOpen = () => {
    const next = !open;
    setOpen(next);
    if (next && status === 'idle') load();
  };
  const unblock = async id => {
    if (busyId) return;
    setBusyId(id);
    const r = await snsSetBlock(me, id, false, state.user);
    setBusyId(null);
    if (r.error) {
      setErr(r.error);
      return;
    }
    setRows(list => list.filter(x => x.blocked_id !== id));
    if (showToast) showToast(t('legal.unblockedToast'));
  };
  if (!me || me === 'guest') return null;
  return React.createElement("div", {
    style: {
      marginTop: 10
    }
  }, React.createElement("button", {
    type: "button",
    onClick: toggleOpen,
    style: {
      width: '100%',
      padding: '11px',
      borderRadius: 14,
      border: '1.5px solid #dceee8',
      background: '#fff',
      color: '#7aada0',
      fontSize: 12.5,
      fontWeight: 700,
      cursor: 'pointer',
      fontFamily: 'inherit'
    }
  }, open ? t('legal.blockListClose') : t('legal.blockListOpen')), open && React.createElement("div", {
    className: "card",
    style: {
      marginTop: 9
    }
  }, React.createElement("div", {
    className: "card-title"
  }, t('legal.blockList')), status === 'loading' && React.createElement("div", {
    style: {
      fontSize: 12,
      color: '#a0b8b0'
    }
  }, t('legal.blockListLoad')), status === 'error' && React.createElement("div", {
    style: {
      fontSize: 12,
      color: '#c2683f'
    }
  }, err), status === 'ready' && rows.length === 0 && React.createElement("div", {
    style: {
      fontSize: 12,
      color: '#a0b8b0',
      lineHeight: 1.7
    }
  }, t('legal.blockListEmpty')), status === 'ready' && rows.map(r => {
    const p = profiles[r.blocked_id];
    const nm = snsDisplayName(p, null);
    return React.createElement("div", {
      key: r.blocked_id,
      style: {
        display: 'flex',
        alignItems: 'center',
        gap: 9,
        padding: '8px 0',
        borderTop: '1px solid #f0f7f5'
      }
    }, React.createElement(SnsAvatar, {
      value: p && p.avatar_url,
      className: "avatar",
      style: {
        objectFit: 'cover'
      },
      fallback: React.createElement("div", {
        className: "avatar",
        style: {
          background: snsColorOf(r.blocked_id)
        }
      }, snsInitial(p, nm))
    }), React.createElement("div", {
      style: {
        flex: 1,
        minWidth: 0,
        fontSize: 13,
        fontWeight: 700,
        color: '#1a4038',
        overflow: 'hidden',
        textOverflow: 'ellipsis',
        whiteSpace: 'nowrap'
      }
    }, nm), React.createElement("button", {
      type: "button",
      disabled: busyId === r.blocked_id,
      onClick: () => unblock(r.blocked_id),
      style: {
        border: '1.5px solid #d0ede5',
        background: '#fff',
        color: '#4DB89E',
        borderRadius: 999,
        padding: '6px 13px',
        fontSize: 11.5,
        fontWeight: 800,
        cursor: 'pointer',
        fontFamily: 'inherit'
      }
    }, t('legal.unblock')));
  }), status === 'ready' && err && React.createElement("div", {
    style: {
      fontSize: 11.5,
      color: '#c2683f',
      marginTop: 8
    }
  }, err)));
}
function SnsNotice({
  icon,
  title,
  sub,
  actionLabel,
  onAction
}) {
  return React.createElement("div", {
    className: "card",
    style: {
      textAlign: 'center',
      padding: '26px 18px'
    }
  }, React.createElement("div", {
    style: {
      fontSize: 34,
      marginBottom: 8
    }
  }, icon || '🐼'), React.createElement("div", {
    style: {
      fontSize: 14,
      fontWeight: 800,
      color: '#1a5044',
      marginBottom: 6,
      lineHeight: 1.6
    }
  }, title), sub && React.createElement("div", {
    style: {
      fontSize: 12,
      color: '#7aada0',
      lineHeight: 1.7,
      marginBottom: actionLabel ? 14 : 0
    }
  }, sub), actionLabel && onAction && React.createElement("button", {
    type: "button",
    onClick: onAction,
    style: {
      background: '#fff',
      color: '#4DB89E',
      border: '2px solid #d0ede5',
      borderRadius: 14,
      padding: '10px 20px',
      fontSize: 13,
      fontWeight: 800,
      cursor: 'pointer',
      fontFamily: 'inherit'
    }
  }, actionLabel));
}
function SnsComposer({
  state,
  onPosted,
  showToast
}) {
  const [body, setBody] = useState('');
  const [aid, setAid] = useState(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [photo, setPhoto] = useState(null);
  const [photoBusy, setPhotoBusy] = useState(false);
  const fileRef = useRef(null);
  const busyRef = useRef(false);
  useEffect(() => () => {
    if (photo && photo.previewUrl) {
      try {
        URL.revokeObjectURL(photo.previewUrl);
      } catch (e) {}
    }
  }, [photo]);
  const pickPhoto = async e => {
    const file = e.target.files && e.target.files[0];
    if (fileRef.current) fileRef.current.value = '';
    if (!file) return;
    setErr('');
    setPhotoBusy(true);
    try {
      setPhoto(await snsPrepareImageFromFile(file));
    } catch (ex) {
      setErr(ex && ex.message || t('sns.photoLoadErr'));
    } finally {
      setPhotoBusy(false);
    }
  };
  const uid = state && state.auth;
  const send = async () => {
    if (busy || busyRef.current || photoBusy) return;
    if (snsCooldownLeft('post') > 0) {
      setErr(t('safety.tooFastPost'));
      return;
    }
    busyRef.current = true;
    setBusy(true);
    setErr('');
    const r = await snsCreatePost(uid, {
      body,
      activityType: aid,
      imageBlob: photo && photo.blob
    }, state.user);
    busyRef.current = false;
    setBusy(false);
    if (r.error) {
      setErr(r.error);
      return;
    }
    snsMarkSent('post');
    setBody('');
    setAid(null);
    setPhoto(null);
    if (showToast) showToast(t('sns.posted'));
    if (onPosted) onPosted(r.data);
  };
  return React.createElement("div", {
    className: "card",
    style: {
      marginBottom: 12
    }
  }, React.createElement("div", {
    style: {
      fontSize: 12.5,
      fontWeight: 900,
      color: '#1a5044',
      marginBottom: 8
    }
  }, t('sns.composeTitle')), React.createElement("textarea", {
    className: "field",
    rows: 2,
    maxLength: SNS_POST_MAX,
    placeholder: t('sns.composePh'),
    value: body,
    onChange: e => setBody(e.target.value),
    style: {
      width: '100%',
      resize: 'vertical',
      fontSize: 13,
      lineHeight: 1.6,
      fontFamily: 'inherit'
    }
  }), React.createElement("div", {
    style: {
      display: 'flex',
      flexWrap: 'wrap',
      gap: 6,
      margin: '9px 0 4px'
    }
  }, ACTS.map(a => React.createElement("button", {
    key: a.id,
    type: "button",
    onClick: () => setAid(aid === a.id ? null : a.id),
    style: {
      border: '1.5px solid ' + (aid === a.id ? '#4DB89E' : '#dceee8'),
      background: aid === a.id ? '#eafaf4' : '#fff',
      color: aid === a.id ? '#2f8a72' : '#6d8a83',
      borderRadius: 999,
      padding: '6px 11px',
      fontSize: 11.5,
      fontWeight: 800,
      cursor: 'pointer',
      fontFamily: 'inherit'
    }
  }, a.icon, " ", tl(a)))), React.createElement("div", {
    className: "sns-compose-photo"
  }, React.createElement("input", {
    ref: fileRef,
    type: "file",
    accept: SNS_IMG_ACCEPT,
    onChange: pickPhoto,
    style: {
      display: 'none'
    }
  }), photo && React.createElement("div", {
    className: "sns-compose-thumb-wrap"
  }, React.createElement("img", {
    src: photo.previewUrl,
    className: "sns-compose-thumb",
    alt: t('alt.pickedPhoto')
  }), React.createElement("button", {
    type: "button",
    className: "sns-compose-thumb-x",
    "aria-label": t('sns.photoRemove'),
    disabled: busy,
    onClick: () => setPhoto(null)
  }, "\xD7")), React.createElement("button", {
    type: "button",
    className: "sns-compose-photo-btn",
    disabled: busy || photoBusy,
    onClick: () => fileRef.current && fileRef.current.click()
  }, photoBusy ? t('sns.photoPreparing') : photo ? t('sns.photoChange') : t('sns.photoAdd'))), err && React.createElement("div", {
    style: {
      fontSize: 11.5,
      color: '#c2683f',
      marginTop: 6
    }
  }, err), React.createElement("div", {
    style: {
      display: 'flex',
      alignItems: 'center',
      gap: 10,
      marginTop: 10
    }
  }, React.createElement("div", {
    style: {
      flex: 1,
      fontSize: 10.5,
      color: '#a0b8b0'
    }
  }, body.length, "/", SNS_POST_MAX), React.createElement("button", {
    type: "button",
    onClick: send,
    disabled: busy || photoBusy,
    style: {
      background: busy ? '#bcd9cf' : 'linear-gradient(135deg,#5DCBA8,#3da888)',
      color: '#fff',
      border: 'none',
      borderRadius: 999,
      padding: '9px 20px',
      fontSize: 12.5,
      fontWeight: 900,
      cursor: busy ? 'default' : 'pointer',
      fontFamily: 'inherit',
      boxShadow: '0 4px 12px rgba(77,184,158,0.35)'
    }
  }, busy ? t('sns.posting') : t('sns.post'))));
}
function TimelineScreen({
  state,
  setState,
  showToast,
  onOpenReport,
  onOpenUser,
  refreshSignal
}) {
  const uid = state && state.auth;
  const [feed, setFeed] = useState('all');
  const [status, setStatus] = useState('loading');
  const [err, setErr] = useState('');
  const [feedData, setFeedData] = useState({
    posts: [],
    profiles: {},
    reactions: {},
    commentCounts: {}
  });
  const [reloadKey, setReloadKey] = useState(0);
  const aliveRef = useRef(true);
  useEffect(() => () => {
    aliveRef.current = false;
  }, []);
  useEffect(() => {
    let alive = true;
    if (!uid || uid === 'guest') {
      setStatus('guest');
      return;
    }
    setStatus('loading');
    snsFetchTimeline(uid, feed).then(r => {
      if (!alive) return;
      if (r.error) {
        setErr(r.error);
        setStatus('error');
        return;
      }
      setFeedData({
        posts: r.data.posts || [],
        profiles: r.data.profiles || {},
        reactions: r.data.reactions || {},
        commentCounts: r.data.commentCounts || {}
      });
      setStatus('ready');
    });
    return () => {
      alive = false;
    };
  }, [uid, feed, reloadKey]);
  const seenSignalRef = useRef(refreshSignal);
  useEffect(() => {
    if (refreshSignal === seenSignalRef.current) return;
    seenSignalRef.current = refreshSignal;
    if (!uid || uid === 'guest') return;
    let alive = true;
    snsFetchTimeline(uid, feed).then(r => {
      if (!alive || r.error) return;
      setFeedData({
        posts: r.data.posts || [],
        profiles: r.data.profiles || {},
        reactions: r.data.reactions || {},
        commentCounts: r.data.commentCounts || {}
      });
      setStatus('ready');
    });
    return () => {
      alive = false;
    };
  }, [refreshSignal]);
  const reload = () => setReloadKey(k => k + 1);
  const onPosted = post => {
    if (!post) return;
    setFeedData(t => ({
      ...t,
      posts: [post, ...t.posts]
    }));
    setState && setState(s => ({
      ...s,
      snsPostCount: (s.snsPostCount || 0) + 1
    }));
  };
  return React.createElement("div", {
    className: "fade-up"
  }, React.createElement(PH, {
    msg: t('sns.title'),
    sub: t('sns.sub'),
    pct: 75
  }), React.createElement("div", {
    style: {
      display: 'flex',
      gap: 7,
      padding: '12px 13px 0'
    }
  }, SNS_FEEDS.map(f => React.createElement("button", {
    key: f.id,
    type: "button",
    onClick: () => setFeed(f.id),
    style: {
      border: '1.5px solid ' + (feed === f.id ? '#4DB89E' : '#dceee8'),
      background: feed === f.id ? '#eafaf4' : '#fff',
      color: feed === f.id ? '#2f8a72' : '#7aada0',
      borderRadius: 999,
      padding: '7px 15px',
      fontSize: 12,
      fontWeight: 900,
      cursor: 'pointer',
      fontFamily: 'inherit'
    }
  }, tl(f))), React.createElement("div", {
    style: {
      flex: 1
    }
  }), React.createElement("button", {
    type: "button",
    onClick: reload,
    "aria-label": t('sns.reload'),
    style: {
      border: '1.5px solid #dceee8',
      background: '#fff',
      color: '#7aada0',
      borderRadius: 999,
      padding: '7px 12px',
      fontSize: 12,
      fontWeight: 900,
      cursor: 'pointer',
      fontFamily: 'inherit'
    }
  }, "\u21BB")), React.createElement("div", {
    style: {
      padding: '12px 13px 0'
    }
  }, status !== 'guest' && React.createElement(SnsComposer, {
    state: state,
    onPosted: onPosted,
    showToast: showToast
  }), status === 'guest' && React.createElement(SnsNotice, {
    icon: "\uD83D\uDC3C",
    title: t('sns.needLogin'),
    sub: t('sns.needLoginSub')
  }), status === 'loading' && React.createElement(SnsNotice, {
    icon: "\uD83C\uDF3F",
    title: t('sns.loading'),
    sub: t('sns.loadingSub')
  }), status === 'error' && React.createElement(SnsNotice, {
    icon: "\uD83D\uDC3C",
    title: err || t('sns.loadErr'),
    sub: t('sns.loadErrSub'),
    actionLabel: t('sns.reloadAgain'),
    onAction: reload
  }), status === 'ready' && feedData.posts.length === 0 && (feed === 'following' ? React.createElement(SnsNotice, {
    icon: "\uD83C\uDF31",
    title: t('sns.noFollowing'),
    sub: t('sns.noFollowingSub'),
    actionLabel: t('sns.seeAll'),
    onAction: () => setFeed('all')
  }) : React.createElement(SnsNotice, {
    icon: "\uD83D\uDC3C",
    title: t('sns.noPosts'),
    sub: t('sns.noPostsSubMe')
  }))), status === 'ready' && feedData.posts.length > 0 && React.createElement("div", {
    style: {
      padding: '4px 0 0'
    }
  }, feedData.posts.map(p => React.createElement(SnsPostCard, {
    key: p.id,
    post: p,
    me: uid,
    state: state,
    author: feedData.profiles[p.user_id],
    initialReactions: feedData.reactions[p.id] || {},
    initialCommentCount: feedData.commentCounts[p.id] || 0,
    onOpenUser: onOpenUser,
    showToast: showToast,
    onDeleted: () => setFeedData(t => ({
      ...t,
      posts: t.posts.filter(x => x.id !== p.id)
    }))
  })), React.createElement("div", {
    style: {
      textAlign: 'center',
      padding: '14px',
      fontSize: 11,
      color: '#a0c0b8'
    }
  }, t('sns.end'))), status === 'ready' && React.createElement("div", {
    style: {
      padding: '0 13px 8px'
    }
  }, React.createElement("button", {
    type: "button",
    onClick: () => onOpenReport && onOpenReport(true),
    style: {
      width: '100%',
      background: '#fff',
      color: '#4DB89E',
      border: '2px solid #d0ede5',
      borderRadius: 14,
      padding: '12px',
      fontSize: 13,
      fontWeight: 800,
      cursor: 'pointer',
      fontFamily: 'inherit'
    }
  }, t('sns.recordAndPost'))), snsDebugOn() && React.createElement(DevSnsDebug, {
    state: state,
    feed: feed,
    status: status,
    err: err,
    feedData: feedData
  }));
}
function SnsPostImage({
  path
}) {
  const cached = () => {
    const c = SNS_IMG_URLS[path];
    return c && c.exp > Date.now() ? c.url : null;
  };
  const [url, setUrl] = useState(cached);
  const [failed, setFailed] = useState(false);
  const retriedRef = useRef(false);
  const aliveRef = useRef(true);
  useEffect(() => {
    aliveRef.current = true;
    return () => {
      aliveRef.current = false;
    };
  }, []);
  const resolve = () => {
    snsSignImagePaths([path]).then(() => {
      if (!aliveRef.current) return;
      const u = cached();
      if (u) setUrl(u);else setFailed(true);
    });
  };
  useEffect(() => {
    if (!url && !failed) resolve();
  }, [path]);
  if (failed || !SNS_IMG_PATH_RE.test(path || '')) return null;
  if (!url) return React.createElement("div", {
    className: "sns-post-photo-wrap loading",
    "aria-hidden": "true"
  });
  return React.createElement("div", {
    className: "sns-post-photo-wrap"
  }, React.createElement("img", {
    className: "sns-post-photo",
    src: url,
    alt: t('sns.photoAlt'),
    loading: "lazy",
    decoding: "async",
    onError: () => {
      if (retriedRef.current) {
        setFailed(true);
        return;
      }
      retriedRef.current = true;
      delete SNS_IMG_URLS[path];
      setUrl(null);
      resolve();
    }
  }));
}
function SnsPostCard({
  post,
  me,
  state,
  author,
  initialReactions,
  initialCommentCount,
  onOpenUser,
  showToast,
  onDeleted
}) {
  const act = ACTS.find(x => x.id === post.activity_type);
  const isMine = post.user_id === me;
  const [rx, setRx] = useState(initialReactions || {});
  const [busyType, setBusyType] = useState(null);
  const [open, setOpen] = useState(false);
  const [cmts, setCmts] = useState(null);
  const [cmtProfiles, setCmtProfiles] = useState({});
  const [cmtCount, setCmtCount] = useState(initialCommentCount || 0);
  const [inp, setInp] = useState('');
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');
  const [cmtErr, setCmtErr] = useState('');
  const [menuOpen, setMenuOpen] = useState(false);
  const [reportTarget, setReportTarget] = useState(null);
  const [blockAsk, setBlockAsk] = useState(false);
  const [blockBusy, setBlockBusy] = useState(false);
  const [blockErr, setBlockErr] = useState('');
  const name = snsDisplayName(author, isMine ? state.user && state.user.name : null);
  const avatar = useAvatarSrc(author && author.avatar_url || isMine && state.user && state.user.avatarUrl || null, isMine ? selfAvatarLocal(state.user) : null);
  const toggle = async r => {
    if (busyType) return;
    const cur = rx[r.key] || {
      count: 0,
      mine: false
    };
    const turnOn = !cur.mine;
    setBusyType(r.key);
    setRx(m => ({
      ...m,
      [r.key]: {
        count: Math.max(0, cur.count + (turnOn ? 1 : -1)),
        mine: turnOn
      }
    }));
    const res = await snsToggleReaction(me, post.id, r.key, turnOn, state.user);
    setBusyType(null);
    if (res.error) {
      setRx(m => ({
        ...m,
        [r.key]: cur
      }));
      setErr(res.error);
      setTimeout(() => setErr(''), 2600);
      return;
    }
    if (turnOn) {
      setMsg(tl(r, 'line'));
      setTimeout(() => setMsg(''), 2200);
    }
  };
  const openComments = async () => {
    const next = !open;
    setOpen(next);
    if (next && cmts === null) {
      const r = await snsFetchComments(me, post.id);
      if (r.error) {
        setCmtErr(r.error);
        setCmts([]);
        return;
      }
      setCmts(r.data.comments);
      setCmtProfiles(r.data.profiles);
      setCmtCount(r.data.comments.length);
    }
  };
  const sendComment = async () => {
    const txt = inp.trim();
    if (!txt) return;
    if (snsCooldownLeft('comment') > 0) {
      setCmtErr(t('safety.tooFastComment'));
      return;
    }
    setCmtErr('');
    const r = await snsAddComment(me, post.id, txt, state.user);
    if (r.error) {
      setCmtErr(r.error);
      return;
    }
    snsMarkSent('comment');
    setCmts(list => [...(list || []), r.data]);
    setCmtProfiles(m => ({
      ...m,
      [me]: m[me] || {
        id: me,
        nickname: state.user && state.user.name || '',
        avatar_url: state.user && state.user.avatarUrl || null
      }
    }));
    setCmtCount(c => c + 1);
    setInp('');
    if (showToast) showToast(t('sns.cheered'));
  };
  const removePost = async () => {
    const r = await snsSoftDeletePost(me, post.id, post.image_path);
    if (r.error) {
      setErr(r.error);
      return;
    }
    if (showToast) showToast(t('sns.deleted'));
    onDeleted && onDeleted();
  };
  const doBlock = async () => {
    if (blockBusy) return;
    setBlockBusy(true);
    setBlockErr('');
    const r = await snsSetBlock(me, post.user_id, true, state.user);
    setBlockBusy(false);
    if (r.error) {
      setBlockErr(r.error);
      return;
    }
    setBlockAsk(false);
    if (showToast) showToast(t('legal.blockedToast'));
    onDeleted && onDeleted();
  };
  const total = Object.keys(rx).reduce((n, k) => n + (rx[k] && rx[k].count || 0), 0);
  return React.createElement("div", {
    className: "post"
  }, React.createElement("div", {
    className: "post-head"
  }, React.createElement("button", {
    type: "button",
    onClick: () => onOpenUser && onOpenUser(post.user_id),
    "aria-label": name + t('sns.ofProfile'),
    style: {
      background: 'none',
      border: 0,
      padding: 0,
      cursor: 'pointer',
      display: 'flex',
      alignItems: 'center',
      gap: 9,
      flex: 1,
      minWidth: 0,
      textAlign: 'left',
      fontFamily: 'inherit'
    }
  }, avatar ? React.createElement("img", {
    src: avatar,
    className: "avatar",
    style: {
      objectFit: 'cover'
    },
    alt: ""
  }) : React.createElement("div", {
    className: "avatar",
    style: {
      background: snsColorOf(post.user_id)
    }
  }, snsInitial(author, name)), React.createElement("div", {
    style: {
      flex: 1,
      minWidth: 0
    }
  }, React.createElement("div", {
    className: "post-name"
  }, name, isMine && React.createElement("span", {
    style: {
      color: '#4DB89E',
      fontSize: 10,
      marginLeft: 4
    }
  }, t('sns.me'))), React.createElement("div", {
    className: "post-sub"
  }, snsTimeText(post.created_at)))), act && React.createElement("span", {
    className: "act-tag"
  }, act.icon, " ", tl(act)), !isMine && me && me !== 'guest' && React.createElement("button", {
    type: "button",
    onClick: () => setMenuOpen(true),
    "aria-label": t('legal.menuAria'),
    style: {
      background: 'none',
      border: 0,
      padding: '2px 4px',
      marginLeft: 6,
      cursor: 'pointer',
      color: '#b0c8c0',
      fontSize: 16,
      lineHeight: 1,
      fontFamily: 'inherit',
      flexShrink: 0
    }
  }, "\u2026")), post.body && React.createElement("div", {
    className: "post-body"
  }, post.body), post.image_path && React.createElement(SnsPostImage, {
    key: post.image_path,
    path: post.image_path
  }), React.createElement("div", {
    className: "reaction-panel"
  }, React.createElement("div", {
    className: "reaction-title"
  }, t('sns.reactions'), " ", total > 0 && React.createElement("span", null, total)), React.createElement("div", {
    className: "yuru-reactions"
  }, YURU_REACTIONS.map(r => {
    const c = rx[r.key] || {
      count: 0,
      mine: false
    };
    return React.createElement("button", {
      key: r.key,
      type: "button",
      title: tl(r, 'line'),
      className: `yuru-reaction ${c.mine ? 'active' : ''}`,
      onClick: () => toggle(r)
    }, React.createElement("span", {
      className: "reaction-emoji"
    }, r.emoji), React.createElement("span", {
      className: "reaction-label"
    }, tl(r), c.count > 0 ? ` ${c.count}` : ''));
  })), msg && React.createElement("div", {
    className: "reaction-bubble"
  }, "\uD83D\uDC3C ", msg), err && React.createElement("div", {
    className: "reaction-mini",
    style: {
      color: '#c2683f'
    }
  }, err)), React.createElement("div", {
    className: "post-foot"
  }, React.createElement("button", {
    type: "button",
    onClick: openComments
  }, t('sns.commentsBtn'), cmtCount > 0 ? ` ${cmtCount}` : ''), isMine && React.createElement("button", {
    type: "button",
    onClick: removePost,
    style: {
      marginLeft: 'auto',
      color: '#b98a7a'
    }
  }, t('sns.delete'))), open && React.createElement("div", {
    style: {
      marginTop: 7
    }
  }, cmts === null && React.createElement("div", {
    style: {
      fontSize: 11.5,
      color: '#a0b8b0',
      padding: '6px 0'
    }
  }, t('sns.loading')), cmts && cmts.length === 0 && !cmtErr && React.createElement("div", {
    style: {
      fontSize: 11.5,
      color: '#a0b8b0',
      padding: '6px 0'
    }
  }, t('sns.noComments')), (cmts || []).map(c => React.createElement("div", {
    key: c.id,
    style: {
      fontSize: 12,
      color: '#4a6860',
      padding: '5px 0',
      borderTop: '1px solid #f0f7f5'
    }
  }, React.createElement("button", {
    type: "button",
    onClick: () => onOpenUser && onOpenUser(c.user_id),
    style: {
      background: 'none',
      border: 0,
      padding: 0,
      marginRight: 5,
      cursor: 'pointer',
      fontFamily: 'inherit',
      color: '#1a4038',
      fontWeight: 800,
      fontSize: 12
    }
  }, snsDisplayName(cmtProfiles[c.user_id], c.user_id === me ? state.user && state.user.name : null)), c.body, c.user_id !== me && me && me !== 'guest' && React.createElement("button", {
    type: "button",
    onClick: () => setReportTarget({
      type: 'comment',
      id: c.id
    }),
    style: {
      background: 'none',
      border: 0,
      padding: '0 0 0 6px',
      cursor: 'pointer',
      fontFamily: 'inherit',
      color: '#c0d4ce',
      fontWeight: 700,
      fontSize: 10.5
    }
  }, t('legal.reportComment')))), cmtErr && React.createElement("div", {
    style: {
      fontSize: 11.5,
      color: '#c2683f',
      padding: '6px 0'
    }
  }, cmtErr), React.createElement("div", {
    style: {
      display: 'flex',
      gap: 7,
      marginTop: 9,
      paddingTop: 7,
      borderTop: '1px solid #f0f7f5'
    }
  }, React.createElement("input", {
    className: "field",
    style: {
      flex: 1,
      padding: '7px 11px',
      fontSize: 12
    },
    placeholder: t('sns.commentPh'),
    value: inp,
    onChange: e => setInp(e.target.value),
    onKeyDown: e => e.key === 'Enter' && sendComment(),
    maxLength: SNS_COMMENT_MAX
  }), React.createElement("button", {
    type: "button",
    onClick: sendComment,
    style: {
      color: '#4DB89E',
      fontWeight: 700,
      fontSize: 13,
      background: 'none',
      border: 'none',
      cursor: 'pointer',
      fontFamily: 'inherit'
    }
  }, t('sns.send')))), menuOpen && React.createElement(PostMenuSheetV50, {
    canBlock: !isMine,
    onReport: () => {
      setMenuOpen(false);
      setReportTarget({
        type: 'post',
        id: post.id
      });
    },
    onBlock: () => {
      setMenuOpen(false);
      setBlockErr('');
      setBlockAsk(true);
    },
    onClose: () => setMenuOpen(false)
  }), reportTarget && React.createElement(ReportSheetV50, {
    targetType: reportTarget.type,
    targetId: reportTarget.id,
    me: me,
    showToast: showToast,
    onClose: () => setReportTarget(null)
  }), blockAsk && React.createElement(ConfirmSheetV50, {
    title: t('legal.blockTitle'),
    body: t('legal.blockBody', {
      name
    }),
    confirmLabel: t('legal.blockDo'),
    busyLabel: t('common.sending'),
    danger: true,
    busy: blockBusy,
    error: blockErr,
    onConfirm: doBlock,
    onClose: () => {
      if (!blockBusy) setBlockAsk(false);
    }
  }));
}
function SnsUserScreen({
  userId,
  state,
  onClose,
  onOpenUser,
  showToast
}) {
  const me = state && state.auth;
  const isMe = userId === me;
  const [status, setStatus] = useState('loading');
  const [err, setErr] = useState('');
  const [prof, setProf] = useState(null);
  const [counts, setCounts] = useState({
    posts: 0,
    following: 0,
    followers: 0
  });
  const [following, setFollowing] = useState(false);
  const [followBusy, setFollowBusy] = useState(false);
  const [feedData, setFeedData] = useState({
    posts: [],
    profiles: {},
    reactions: {},
    commentCounts: {}
  });
  const [reloadKey, setReloadKey] = useState(0);
  const [blocked, setBlocked] = useState(() => snsIsBlockedId(userId));
  const [reportUserOpen, setReportUserOpen] = useState(false);
  const [blockAsk, setBlockAsk] = useState(false);
  const [blockBusy, setBlockBusy] = useState(false);
  const [blockErr, setBlockErr] = useState('');
  useEffect(() => {
    let alive = true;
    setStatus('loading');
    Promise.all([snsFetchProfile(me, userId), snsFetchUserCounts(me, userId), snsFetchUserPosts(me, userId), isMe ? Promise.resolve({
      data: false,
      error: null
    }) : snsIsFollowing(me, userId)]).then(([p, c, posts, f]) => {
      if (!alive) return;
      const bad = p.error || c.error || posts.error;
      if (bad) {
        setErr(bad);
        setStatus('error');
        return;
      }
      setProf(p.data);
      setCounts(c.data);
      setFeedData({
        posts: posts.data.posts || [],
        profiles: posts.data.profiles || {},
        reactions: posts.data.reactions || {},
        commentCounts: posts.data.commentCounts || {}
      });
      setFollowing(!!f.data);
      setStatus('ready');
    });
    snsLoadBlocks(me).then(() => {
      if (alive) setBlocked(snsIsBlockedId(userId));
    });
    return () => {
      alive = false;
    };
  }, [userId, me, reloadKey]);
  const doSetBlock = async on => {
    if (blockBusy || isMe) return;
    setBlockBusy(true);
    setBlockErr('');
    const r = await snsSetBlock(me, userId, on, state.user);
    setBlockBusy(false);
    if (r.error) {
      setBlockErr(r.error);
      return;
    }
    setBlocked(on);
    setBlockAsk(false);
    if (on) {
      setFollowing(false);
    }
    if (showToast) showToast(on ? t('legal.blockedToast') : t('legal.unblockedToast'));
  };
  const toggleFollow = async () => {
    if (followBusy || isMe) return;
    setFollowBusy(true);
    const next = !following;
    setFollowing(next);
    setCounts(c => ({
      ...c,
      followers: Math.max(0, c.followers + (next ? 1 : -1))
    }));
    const r = await snsSetFollow(me, userId, next, state.user);
    setFollowBusy(false);
    if (r.error) {
      setFollowing(!next);
      setCounts(c => ({
        ...c,
        followers: Math.max(0, c.followers + (next ? -1 : 1))
      }));
      setErr(r.error);
      setTimeout(() => setErr(''), 2600);
      return;
    }
    if (showToast) showToast(next ? t('sns.followed') : t('sns.unfollowed'));
  };
  const name = snsDisplayName(prof, isMe ? state.user && state.user.name : null);
  const avatar = useAvatarSrc(prof && prof.avatar_url || isMe && state.user && state.user.avatarUrl || null, isMe ? selfAvatarLocal(state.user) : null);
  return React.createElement("div", {
    className: "room-full-view"
  }, React.createElement("div", {
    className: "room-full-head"
  }, React.createElement("button", {
    type: "button",
    className: "room-full-back",
    onClick: onClose
  }, t('sns.back')), React.createElement("div", {
    className: "room-full-title"
  }, t('sns.profile')), React.createElement("div", {
    style: {
      width: 104,
      flexShrink: 0
    }
  })), React.createElement("div", {
    className: "room-full-body"
  }, status === 'loading' && React.createElement(SnsNotice, {
    icon: "\uD83C\uDF3F",
    title: t('sns.loading')
  }), status === 'error' && React.createElement(SnsNotice, {
    icon: "\uD83D\uDC3C",
    title: err || t('sns.loadErr'),
    sub: t('sns.loadErrSub'),
    actionLabel: t('sns.reloadAgain'),
    onAction: () => setReloadKey(k => k + 1)
  }), status === 'ready' && React.createElement(React.Fragment, null, React.createElement("div", {
    className: "card",
    style: {
      textAlign: 'center'
    }
  }, avatar ? React.createElement("img", {
    src: avatar,
    alt: "",
    style: {
      width: 76,
      height: 76,
      borderRadius: '50%',
      objectFit: 'cover',
      margin: '0 auto 8px',
      display: 'block'
    }
  }) : React.createElement("div", {
    style: {
      width: 76,
      height: 76,
      borderRadius: '50%',
      margin: '0 auto 8px',
      background: snsColorOf(userId),
      color: '#fff',
      fontSize: 30,
      fontWeight: 900,
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center'
    }
  }, snsInitial(prof, name)), React.createElement("div", {
    style: {
      fontSize: 16,
      fontWeight: 900,
      color: '#1a4038'
    }
  }, name), prof && prof.region && React.createElement("div", {
    style: {
      fontSize: 11.5,
      color: '#7aada0',
      marginTop: 3
    }
  }, "\uD83D\uDCCD ", prof.region), prof && (prof.intro || prof.hitokoto) && React.createElement("div", {
    style: {
      fontSize: 12.5,
      color: '#4a6860',
      lineHeight: 1.7,
      marginTop: 9,
      whiteSpace: 'pre-wrap',
      textAlign: 'left'
    }
  }, prof.intro || prof.hitokoto), React.createElement("div", {
    style: {
      display: 'flex',
      justifyContent: 'center',
      gap: 22,
      marginTop: 14
    }
  }, [[t('sns.posts'), counts.posts], [t('sns.following'), counts.following], [t('sns.followers'), counts.followers]].map(([l, v]) => React.createElement("div", {
    key: l,
    style: {
      textAlign: 'center'
    }
  }, React.createElement("div", {
    style: {
      fontSize: 15,
      fontWeight: 900,
      color: '#2f8a72'
    }
  }, v), React.createElement("div", {
    style: {
      fontSize: 10.5,
      color: '#a0b8b0',
      marginTop: 1
    }
  }, l)))), !isMe && React.createElement("button", {
    type: "button",
    onClick: toggleFollow,
    disabled: followBusy,
    style: {
      marginTop: 14,
      width: '100%',
      borderRadius: 14,
      padding: '11px',
      fontSize: 13,
      fontWeight: 900,
      cursor: followBusy ? 'default' : 'pointer',
      fontFamily: 'inherit',
      border: following ? '2px solid #d0ede5' : 'none',
      background: following ? '#fff' : 'linear-gradient(135deg,#5DCBA8,#3da888)',
      color: following ? '#4DB89E' : '#fff'
    }
  }, following ? t('sns.unfollow') : t('sns.follow')), isMe && React.createElement("div", {
    style: {
      marginTop: 12,
      fontSize: 11.5,
      color: '#a0b8b0'
    }
  }, t('sns.selfProfile')), !isMe && me && me !== 'guest' && React.createElement("button", {
    type: "button",
    disabled: blockBusy,
    onClick: () => {
      if (blocked) doSetBlock(false);else {
        setBlockErr('');
        setBlockAsk(true);
      }
    },
    style: {
      marginTop: 9,
      width: '100%',
      borderRadius: 14,
      padding: '10px',
      fontSize: 12,
      fontWeight: 800,
      cursor: blockBusy ? 'default' : 'pointer',
      fontFamily: 'inherit',
      border: '1.5px solid #ecdcd4',
      background: '#fff',
      color: '#b9603f'
    }
  }, blocked ? t('legal.unblock') : t('legal.block')), !isMe && me && me !== 'guest' && React.createElement("button", {
    type: "button",
    onClick: () => setReportUserOpen(true),
    style: {
      marginTop: 9,
      width: '100%',
      borderRadius: 14,
      padding: '10px',
      fontSize: 12,
      fontWeight: 800,
      cursor: 'pointer',
      fontFamily: 'inherit',
      border: '1.5px solid #ecdcd4',
      background: '#fff',
      color: '#b9603f'
    }
  }, "\uD83D\uDEA9 ", t('legal.reportUser')), blockErr && React.createElement("div", {
    style: {
      fontSize: 11.5,
      color: '#c2683f',
      marginTop: 8
    }
  }, blockErr), err && React.createElement("div", {
    style: {
      fontSize: 11.5,
      color: '#c2683f',
      marginTop: 8
    }
  }, err)), blocked ? React.createElement(SnsNotice, {
    icon: "\uD83D\uDEAB",
    title: t('legal.blockedUser'),
    sub: t('legal.blockedHidden')
  }) : feedData.posts.length === 0 ? React.createElement(SnsNotice, {
    icon: "\uD83C\uDF31",
    title: t('sns.noPosts'),
    sub: isMe ? t('sns.noPostsSubSelf') : t('sns.noPostsSubOther')
  }) : feedData.posts.map(p => React.createElement(SnsPostCard, {
    key: p.id,
    post: p,
    me: me,
    state: state,
    author: feedData.profiles[p.user_id] || prof,
    initialReactions: feedData.reactions[p.id] || {},
    initialCommentCount: feedData.commentCounts[p.id] || 0,
    onOpenUser: onOpenUser,
    showToast: showToast,
    onDeleted: () => setFeedData(t => ({
      ...t,
      posts: t.posts.filter(x => x.id !== p.id)
    }))
  })), React.createElement("div", {
    style: {
      height: 24
    }
  }))), reportUserOpen && React.createElement(ReportSheetV50, {
    targetType: "user",
    targetId: userId,
    me: me,
    showToast: showToast,
    onClose: () => setReportUserOpen(false)
  }), blockAsk && React.createElement(ConfirmSheetV50, {
    title: t('legal.blockTitle'),
    body: t('legal.blockBody', {
      name
    }),
    confirmLabel: t('legal.blockDo'),
    busyLabel: t('common.sending'),
    danger: true,
    busy: blockBusy,
    error: blockErr,
    onConfirm: () => doSetBlock(true),
    onClose: () => {
      if (!blockBusy) setBlockAsk(false);
    }
  }));
}
function DevSnsDebug({
  state,
  feed,
  status,
  err,
  feedData
}) {
  const uid = state && state.auth || '(未ログイン)';
  const lines = ['uid: ' + uid, 'supabase: ' + (supabaseClient ? '接続あり' : 'なし'), 'feed: ' + feed + ' / status: ' + status, 'posts: ' + (feedData && feedData.posts && feedData.posts.length || 0) + ' / authors: ' + Object.keys(feedData && feedData.profiles || {}).length, 'reactions付き投稿: ' + Object.keys(feedData && feedData.reactions || {}).length, 'error: ' + (err || '(なし)')].join('\n');
  return React.createElement("div", {
    style: {
      padding: '0 13px 12px'
    }
  }, React.createElement("div", {
    className: "room-debug",
    style: {
      position: 'static',
      whiteSpace: 'pre-wrap'
    }
  }, lines), React.createElement("div", {
    className: "card",
    style: {
      marginTop: 8
    }
  }, React.createElement("div", {
    style: {
      fontSize: 11.5,
      fontWeight: 900,
      color: '#8a7a5a',
      marginBottom: 6
    }
  }, "\u958B\u767A\u7528\u30C7\u30E2\u6295\u7A3F\uFF08v42\u307E\u3067\u306E\u30C0\u30DF\u30FC\u3002\u672C\u756A\u30BF\u30A4\u30E0\u30E9\u30A4\u30F3\u306B\u306F\u51FA\u307E\u305B\u3093\uFF09"), DEV_SAMPLE_POSTS.map(p => {
    const u = DEV_SAMPLE_USERS.find(x => x.id === p.uid);
    const a = ACTS.find(x => x.id === p.aid);
    return React.createElement("div", {
      key: p.id,
      style: {
        fontSize: 11.5,
        color: '#6d8a83',
        padding: '5px 0',
        borderTop: '1px solid #f0f7f5'
      }
    }, React.createElement("strong", {
      style: {
        color: '#1a4038'
      }
    }, u && u.name), " ", a && a.icon, " ", p.note);
  })));
}
function WeeklyScreen({
  state,
  streak,
  pct
}) {
  const [mode, setMode] = useState('week');
  const [monthOffset, setMonthOffset] = useState(0);
  const [showAllMonth, setShowAllMonth] = useState(false);
  const days = [];
  if (mode !== 'month') {
    const span = mode === 'week' ? 7 : 365;
    for (let i = span - 1; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      d.setHours(0, 0, 0, 0);
      const k = dk(d);
      const cnt = state.reports.filter(r => dk(r.ts) === k).length;
      days.push({
        k,
        cnt,
        done: cnt > 0,
        lbl: mode === 'week' ? t('week.dows')[d.getDay()] : d.getDate(),
        isToday: i === 0
      });
    }
  }
  const maxC = Math.max(1, ...days.map(d => d.cnt));
  const bd = {};
  state.reports.forEach(r => {
    bd[r.aid] = (bd[r.aid] || 0) + 1;
  });
  const bl = Object.entries(bd).sort((a, b) => b[1] - a[1]).map(([id, cnt]) => ({
    ...ACTS.find(a => a.id === id),
    cnt
  }));
  let comeback = 0;
  for (let i = 1; i < state.reports.length; i++) {
    if ((state.reports[i].ts - state.reports[i - 1].ts) / 86400000 >= 7) comeback++;
  }
  const ms = monthActivitySummary(state.reports, monthOffset);
  const monthRows = state.reports.filter(r => monthKey(r.ts) === `${ms.year}-${String(ms.month).padStart(2, '0')}`).sort((a, b) => b.ts - a.ts);
  const mem = memoryCard(state);
  const monthCounts = {};
  monthRows.forEach(r => {
    const dd = new Date(r.ts).getDate();
    monthCounts[dd] = (monthCounts[dd] || 0) + 1;
  });
  const firstDow = new Date(ms.year, ms.month - 1, 1).getDay();
  const lastDate = new Date(ms.year, ms.month, 0).getDate();
  const calCells = [];
  for (let i = 0; i < firstDow; i++) calCells.push(null);
  for (let d = 1; d <= lastDate; d++) calCells.push(d);
  while (calCells.length % 7 !== 0) calCells.push(null);
  const nowD = new Date();
  const isThisMonth = nowD.getFullYear() === ms.year && nowD.getMonth() + 1 === ms.month;
  const todayDate = nowD.getDate();
  const curY = nowD.getFullYear(),
    curM = nowD.getMonth();
  let minOffset = 0;
  if (state.reports.length) {
    const oldest = new Date(Math.min(...state.reports.map(r => r.ts)));
    minOffset = Math.min(0, (oldest.getFullYear() - curY) * 12 + (oldest.getMonth() - curM));
  }
  const monthOptions = [];
  for (let o = 0; o >= minOffset; o--) {
    const t2 = new Date(curY, curM + o, 1);
    monthOptions.push({
      v: o,
      label: t('week.ym', {
        y: t2.getFullYear(),
        m: ytMonthName(t2.getMonth())
      })
    });
  }
  const goMonth = o => {
    setMonthOffset(Math.max(minOffset, Math.min(0, o)));
    setShowAllMonth(false);
  };
  const monthNav = React.createElement("div", {
    className: "month-nav"
  }, React.createElement("button", {
    className: "mini-btn",
    onClick: () => goMonth(monthOffset - 1),
    disabled: monthOffset <= minOffset
  }, t('week.prevMonth')), React.createElement("select", {
    className: "month-select",
    value: monthOffset,
    onChange: e => goMonth(Number(e.target.value)),
    "aria-label": t('week.pickMonth')
  }, monthOptions.map(o => React.createElement("option", {
    key: o.v,
    value: o.v
  }, o.label))), React.createElement("button", {
    className: "mini-btn",
    onClick: () => goMonth(monthOffset + 1),
    disabled: monthOffset >= 0
  }, t('week.nextMonth')), monthOffset !== 0 && React.createElement("button", {
    className: "mini-btn month-today-btn",
    onClick: () => goMonth(0)
  }, t('week.thisMonth')));
  const doneDays = mode === 'month' ? ms.days : days.filter(d => d.done).length;
  return React.createElement("div", {
    className: "fade-up"
  }, React.createElement(PH, {
    msg: t('week.title'),
    sub: t('week.sub'),
    pct: pct
  }), React.createElement("div", {
    style: {
      padding: '10px 13px 0'
    }
  }, React.createElement("div", {
    className: "period-tabs"
  }, [['week', t('week.t7')], ['month', t('week.t1m')], ['year', t('week.t1y')]].map(([id, label]) => React.createElement("button", {
    key: id,
    className: mode === id ? 'active' : '',
    onClick: () => setMode(id)
  }, label)))), React.createElement("div", {
    style: {
      padding: '0 0 0'
    }
  }, React.createElement("div", {
    className: "card"
  }, React.createElement("div", {
    className: "card-title"
  }, "\uD83D\uDCC5 ", mode === 'week' ? t('week.past7') : mode === 'month' ? t('week.ym', {
    y: ms.year,
    m: ytMonthName(ms.month - 1)
  }) : t('week.past1y')), mode === 'month' && monthNav, React.createElement("div", {
    style: {
      display: 'flex',
      alignItems: 'baseline',
      gap: 8,
      marginBottom: 11
    }
  }, React.createElement("span", {
    style: {
      fontSize: 36,
      fontWeight: 800,
      color: '#4DB89E'
    }
  }, doneDays), React.createElement("span", {
    style: {
      fontSize: 14,
      color: '#7aada0'
    }
  }, t('week.daysMoved'))), mode === 'month' ? React.createElement("div", {
    className: "month-cal"
  }, React.createElement("div", {
    className: "cal-dow-row"
  }, t('week.dowList').split(',').map((w, i) => React.createElement("div", {
    key: w,
    className: `cal-dow${i === 0 ? ' sun' : i === 6 ? ' sat' : ''}`
  }, w))), React.createElement("div", {
    className: "cal-grid"
  }, calCells.map((d, i) => {
    if (d === null) return React.createElement("div", {
      key: `e${i}`,
      className: "cal-cell empty"
    });
    const c = monthCounts[d] || 0;
    const isToday = isThisMonth && d === todayDate;
    return React.createElement("div", {
      key: d,
      className: `cal-cell${c > 0 ? ' done' : ''}${isToday ? ' today' : ''}`,
      title: t('week.calTitle', {
        y: ms.year,
        m: ytMonthName(ms.month - 1),
        d: d,
        extra: c > 0 ? t('week.calExtra', {
          n: c
        }) : ''
      })
    }, React.createElement("span", {
      className: "cal-num"
    }, d), c === 1 && React.createElement("span", {
      className: "cal-dot"
    }), c > 1 && React.createElement("span", {
      className: "cal-cnt"
    }, c));
  }))) : React.createElement("div", {
    className: mode === 'year' ? 'year-heatmap' : 'week-bars'
  }, days.map((d, i) => mode === 'week' ? React.createElement("div", {
    key: d.k,
    style: {
      flex: 1,
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      gap: 3
    }
  }, React.createElement("div", {
    style: {
      width: '100%',
      borderRadius: '6px 6px 0 0',
      height: `${d.done ? d.cnt / maxC * 66 + 13 : 5}px`,
      background: d.done ? d.isToday ? '#4DB89E' : '#8dd8c0' : '#dceee8',
      transition: 'height 0.5s ease'
    }
  }), React.createElement("div", {
    style: {
      fontSize: 10,
      color: d.isToday ? '#4DB89E' : '#a0b8b0',
      fontWeight: d.isToday ? 700 : 500
    }
  }, d.lbl)) : React.createElement("div", {
    key: d.k,
    title: d.k,
    className: `heat-dot ${d.done ? 'done' : ''} ${d.isToday ? 'today' : ''}`
  })))), React.createElement("div", {
    className: "card memory-card"
  }, React.createElement("div", {
    className: "card-title"
  }, t('week.nostalgia')), React.createElement("div", {
    className: "memory-hero"
  }, React.createElement("div", null, React.createElement("div", {
    className: "memory-tag"
  }, mem.tag), React.createElement("div", {
    className: "memory-title"
  }, mem.title), React.createElement("div", {
    className: "memory-body"
  }, mem.body)), React.createElement("div", {
    className: "memory-panda"
  }, "\uD83D\uDCD6"))), React.createElement("div", {
    className: "card"
  }, React.createElement("div", {
    className: "card-title",
    style: {
      marginBottom: 4
    }
  }, "\uD83D\uDDD3 ", t('week.monthRecords', {
    y: ms.year,
    m: ytMonthName(ms.month - 1)
  })), React.createElement("div", {
    style: {
      fontSize: 12,
      color: '#7aada0',
      marginBottom: 10
    }
  }, t('week.movedDays', {
    n: ms.days,
    top: ms.top
  })), monthRows.length === 0 ? React.createElement("div", {
    style: {
      fontSize: 12,
      color: '#9bb8b0',
      lineHeight: 1.7,
      background: '#f8fffc',
      borderRadius: 14,
      padding: 12
    }
  }, t('week.noMonth')) : React.createElement(React.Fragment, null, (showAllMonth ? monthRows : monthRows.slice(0, 8)).map(r => {
    const a = ACTS.find(x => x.id === r.aid);
    return React.createElement("div", {
      key: r.id,
      className: "rec-row"
    }, React.createElement("div", null, React.createElement("div", {
      style: {
        fontSize: 13,
        fontWeight: 700,
        color: '#1a3030'
      }
    }, a?.icon, " ", tl(a)), r.note && React.createElement("div", {
      style: {
        fontSize: 11,
        color: '#a0b8b0',
        marginTop: 1
      }
    }, r.note), r.photo && React.createElement("div", {
      className: "rec-photo-mark"
    }, t('home.photoMark'))), r.photo && React.createElement("img", {
      src: r.photo.dataUrl,
      className: "rec-thumb",
      alt: t('alt.recPhoto')
    }), React.createElement("span", {
      className: "rec-tag"
    }, fmtDateJP(r.ts)));
  }), monthRows.length > 8 && React.createElement("button", {
    className: "month-more-btn",
    onClick: () => setShowAllMonth(v => !v)
  }, showAllMonth ? t('week.close') : t('week.showAll', {
    n: monthRows.length
  })))), bl.length > 0 && React.createElement("div", {
    className: "card"
  }, React.createElement("div", {
    className: "card-title"
  }, t('week.breakdown')), bl.map(b => {
    const p = Math.round(b.cnt / state.reports.length * 100);
    return React.createElement("div", {
      key: b.id,
      style: {
        marginBottom: 11
      }
    }, React.createElement("div", {
      style: {
        display: 'flex',
        justifyContent: 'space-between',
        marginBottom: 4
      }
    }, React.createElement("span", {
      style: {
        fontSize: 13,
        fontWeight: 600,
        color: '#1a3030'
      }
    }, b.icon, " ", tl(b)), React.createElement("span", {
      style: {
        fontSize: 12,
        color: '#7aada0'
      }
    }, b.cnt, t('week.times'), " (", p, "%)")), React.createElement("div", {
      style: {
        height: 7,
        background: '#e4f0ec',
        borderRadius: 4
      }
    }, React.createElement("div", {
      style: {
        height: '100%',
        background: 'linear-gradient(90deg,#5DCBA8,#3da888)',
        borderRadius: 4,
        width: `${p}%`,
        transition: 'width 0.6s ease'
      }
    })));
  })), React.createElement("div", {
    className: "card"
  }, React.createElement("div", {
    className: "card-title"
  }, t('week.comeback')), React.createElement("div", {
    style: {
      display: 'flex',
      alignItems: 'baseline',
      gap: 6,
      marginBottom: 7
    }
  }, React.createElement("span", {
    style: {
      fontSize: 36,
      fontWeight: 800,
      color: '#ff6b6b'
    }
  }, comeback), React.createElement("span", {
    style: {
      fontSize: 14,
      color: '#7aada0'
    }
  }, t('week.comebackUnit'))), React.createElement("div", {
    style: {
      fontSize: 12,
      color: '#4a7060',
      lineHeight: 1.75,
      background: '#fff5f5',
      borderRadius: 12,
      padding: '9px 13px'
    }
  }, t('week.comebackNote'), React.createElement("br", null), React.createElement("strong", null, t('week.comebackNote2')), t('week.comebackNote3')))));
}
function ProfileScreen({
  state,
  setState,
  showToast,
  onLogout,
  onDeleteAccount
}) {
  const [editing, setEditing] = useState(false);
  const [delStep, setDelStep] = useState(0);
  const [delBusy, setDelBusy] = useState(false);
  const [delErr, setDelErr] = useState('');
  const [name, setName] = useState(state.user.name);
  const [bio, setBio] = useState(state.user.bio || '');
  const [intro, setIntro] = useState(state.user.intro || '');
  const [avatar, setAvatar] = useState(state.user.avatar || null);
  const [favActs, setFavActs] = useState(state.user.favActs || []);
  const [pace, setPace] = useState(state.user.pace || '');
  const [region, setRegion] = useState(state.user.region || '未設定');
  const [isPublic, setIsPublic] = useState(state.user.isPublic !== false);
  const [avatarErr, setAvatarErr] = useState('');
  const [avatarOp, setAvatarOp] = useState('keep');
  const shown = useAvatarSrc(state.user.avatarUrl || null, state.user.avatar || null);
  const [saving, setSaving] = useState(false);
  const busy = useRef(false);
  const avatarFileRef = useRef(null);
  const total = state.reports.length;
  const streak = calcStreak(state.reports);
  const since = state.reports.length ? dSince(state.reports[0].ts) : 0;
  const pct = Math.min(100, Math.max(5, Math.round(streak / 30 * 100)));
  const startEdit = () => {
    setName(state.user.name);
    setBio(state.user.bio || '');
    setIntro(state.user.intro || '');
    setAvatar(state.user.avatar || null);
    setFavActs(state.user.favActs || []);
    setPace(state.user.pace || '');
    setRegion(state.user.region || '未設定');
    setIsPublic(state.user.isPublic !== false);
    setAvatarErr('');
    setAvatarOp('keep');
    setEditing(true);
  };
  const pickAvatar = async e => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    setAvatarErr('');
    try {
      setAvatar(await readAvatarFile(file));
      setAvatarOp('replace');
    } catch (err) {
      setAvatarErr(err.message || t('photo.avatarErr'));
    } finally {
      if (avatarFileRef.current) avatarFileRef.current.value = '';
    }
  };
  const toggleFav = id => setFavActs(list => list.includes(id) ? list.filter(x => x !== id) : [...list, id]);
  const save = async () => {
    if (!name.trim() || busy.current) return;
    const uid = state.auth,
      online = !!(supabaseClient && uid && uid !== 'guest');
    if (online && state.user.ytGuess === true) {
      setAvatarErr(t('profile.notLoaded'));
      return;
    }
    busy.current = true;
    setSaving(true);
    setAvatarErr('');
    try {
      let avatarUrl = state.user.avatarUrl || null,
        av = state.user.avatar || null,
        part = '';
      if (online) {
        const {
          error
        } = await supabaseClient.from('profiles').upsert({
          id: uid
        }, {
          onConflict: 'id',
          ignoreDuplicates: true
        });
        if (error) {
          setAvatarErr(t('profile.syncFail'));
          return;
        }
      }
      if (avatarOp === 'replace') {
        if (online) {
          avatarUrl = await uploadAvatarToSupabase(uid, avatar);
          if (!avatarUrl) {
            setAvatarErr(t('profile.imgFail'));
            return;
          }
          part = 'partUp';
        }
        av = avatar;
      } else if (avatarOp === 'remove') {
        if (online) {
          if (!(await removeAvatarFromSupabase(uid))) {
            setAvatarErr(t('photo.saveErr'));
            return;
          }
          part = 'partDel';
        }
        av = null;
        avatarUrl = null;
      }
      const nextUser = {
        ...state.user,
        name: name.trim(),
        bio: bio.trim(),
        intro: intro.trim(),
        avatar: av,
        avatarUrl,
        favActs,
        pace: pace || null,
        region: region === '未設定' ? null : region,
        isPublic,
        ytGuess: false
      };
      if (online && (await snsEnsureProfile(uid, nextUser, {
        full: true
      })).error) {
        setAvatarErr(t('profile.' + (part || 'syncFail')));
        return;
      }
      setState(s => s.auth === uid ? {
        ...s,
        user: nextUser
      } : s);
      setEditing(false);
      setAvatarOp('keep');
      showToast(t('profile.savedToast'));
    } catch (e) {
      setAvatarErr(t('photo.saveErr'));
    } finally {
      busy.current = false;
      setSaving(false);
    }
  };
  const reload = async () => {
    const uid = state.auth,
      p = await ytLoadOwnProfile(uid);
    if (!p) {
      setAvatarErr(t('profile.notLoaded'));
      return;
    }
    setState(s => s.auth === uid && s.user && s.user.ytGuess ? {
      ...s,
      user: ytMergeOwnProfile(s.user, p.row)
    } : s);
    setAvatarErr('');
    setEditing(false);
  };
  const preview = avatarOp === 'replace' ? avatar : avatarOp === 'remove' ? null : shown;
  const runDelete = async () => {
    if (delBusy || !onDeleteAccount) return;
    setDelBusy(true);
    setDelErr('');
    const r = await onDeleteAccount();
    setDelBusy(false);
    if (!r || !r.ok) {
      setDelErr(r && r.error || t('legal.delFail'));
      return;
    }
  };
  if (editing) return React.createElement("div", {
    className: "fade-up"
  }, React.createElement(PH, {
    msg: t('profile.editTitle'),
    sub: t('profile.editSub'),
    pct: pct
  }), React.createElement("div", {
    style: {
      padding: '13px 0 100px'
    }
  }, React.createElement("div", {
    className: "card"
  }, React.createElement("div", {
    className: "pf-avatar-wrap"
  }, preview ? React.createElement("img", {
    src: preview,
    className: "pf-avatar",
    alt: t('alt.avatar')
  }) : React.createElement("div", {
    className: "pf-avatar-fallback"
  }, name.trim() ? name.trim()[0] : '🐼'), React.createElement("button", {
    type: "button",
    className: "pf-avatar-btn",
    onClick: () => avatarFileRef.current && avatarFileRef.current.click()
  }, t('profile.photoChange')), preview && React.createElement("button", {
    type: "button",
    className: "pf-avatar-del",
    onClick: () => {
      setAvatar(null);
      setAvatarOp('remove');
      setAvatarErr('');
    }
  }, t('profile.photoDelete')), React.createElement("input", {
    ref: avatarFileRef,
    type: "file",
    accept: "image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp",
    style: {
      display: 'none'
    },
    onChange: pickAvatar
  })), avatarErr && React.createElement("div", {
    className: "pf-err"
  }, avatarErr), state.user.ytGuess === true && state.auth !== 'guest' && React.createElement("button", {
    type: "button",
    className: "btn-ghost",
    onClick: reload
  }, t('profile.reload')), React.createElement("label", {
    className: "lbl"
  }, t('profile.nick')), React.createElement("input", {
    className: "field",
    style: {
      marginBottom: 11
    },
    value: name,
    onChange: e => setName(e.target.value),
    maxLength: 20
  }), React.createElement("label", {
    className: "lbl"
  }, t('profile.bio')), React.createElement("textarea", {
    className: "pf-textarea",
    value: intro,
    onChange: e => setIntro(e.target.value.slice(0, 150)),
    maxLength: 150,
    placeholder: t('profile.bioPh')
  }), React.createElement("div", {
    className: `pf-counter${150 - intro.length <= 10 ? ' warn' : ''}`
  }, t('profile.charsLeft', {
    n: 150 - intro.length
  })), React.createElement("label", {
    className: "lbl"
  }, t('profile.oneline')), React.createElement("input", {
    className: "field",
    style: {
      marginBottom: 16
    },
    value: bio,
    onChange: e => setBio(e.target.value),
    maxLength: 40,
    placeholder: t('profile.onelinePh')
  }), React.createElement("label", {
    className: "lbl"
  }, t('profile.favActs')), React.createElement("div", {
    className: "pf-chips"
  }, FAV_ACT_OPTIONS.map(o => React.createElement("button", {
    key: o.id,
    type: "button",
    className: `pf-chip${favActs.includes(o.id) ? ' on' : ''}`,
    onClick: () => toggleFav(o.id)
  }, tl(o)))), React.createElement("label", {
    className: "lbl"
  }, t('profile.pace')), React.createElement("div", {
    className: "pf-chips"
  }, PACE_OPTIONS.map(o => React.createElement("button", {
    key: o.id,
    type: "button",
    className: `pf-chip${pace === o.id ? ' on' : ''}`,
    onClick: () => setPace(p => p === o.id ? '' : o.id)
  }, tl(o)))), React.createElement("label", {
    className: "lbl"
  }, t('profile.area')), React.createElement("select", {
    className: "pf-select",
    value: region,
    onChange: e => setRegion(e.target.value)
  }, PREF_LIST.map(p => React.createElement("option", {
    key: p,
    value: p
  }, p === '未設定' ? t('misc.notSet') : prefLabel(p)))), React.createElement("div", {
    className: "pf-toggle-row"
  }, React.createElement("div", null, React.createElement("div", {
    className: "pf-toggle-label"
  }, t('profile.publicOn')), React.createElement("div", {
    className: "pf-toggle-sub"
  }, t('profile.publicSub'))), React.createElement("button", {
    type: "button",
    className: `pf-toggle${isPublic ? ' on' : ''}`,
    onClick: () => setIsPublic(v => !v),
    "aria-label": t('profile.publicAria')
  }, React.createElement("span", null))), React.createElement("button", {
    className: "btn btn-primary",
    onClick: save,
    disabled: !name.trim() || saving
  }, saving ? t('profile.saving') : t('profile.save')), React.createElement("button", {
    className: "btn-ghost",
    disabled: saving,
    onClick: () => {
      setEditing(false);
      setAvatarErr('');
    }
  }, t('common.cancel')))));
  return React.createElement("div", {
    className: "fade-up"
  }, React.createElement(PH, {
    msg: t('ui.pfHeadMsg'),
    sub: t('ui.pfHeadSub'),
    pct: pct
  }), React.createElement("div", {
    style: {
      padding: '14px 13px 0',
      textAlign: 'center'
    }
  }, shown ? React.createElement("img", {
    src: shown,
    alt: t('alt.avatar'),
    style: {
      width: 88,
      height: 88,
      borderRadius: '50%',
      objectFit: 'cover',
      margin: '0 auto 9px',
      display: 'block',
      boxShadow: '0 8px 24px rgba(77,184,158,0.38)',
      border: '3px solid #fff'
    }
  }) : React.createElement("div", {
    style: {
      width: 88,
      height: 88,
      borderRadius: '50%',
      background: 'linear-gradient(145deg,#5DCBA8,#3da888)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      fontSize: 34,
      fontWeight: 700,
      color: 'white',
      margin: '0 auto 9px',
      boxShadow: '0 8px 24px rgba(77,184,158,0.38)'
    }
  }, state.user.name[0]), React.createElement("div", {
    style: {
      fontSize: 20,
      fontWeight: 800,
      color: '#1a4038'
    }
  }, state.user.name), since > 0 && React.createElement("div", {
    style: {
      fontSize: 11,
      color: '#7aada0',
      marginTop: 2
    }
  }, t('profile.since')), state.user.bio && React.createElement("div", {
    style: {
      fontSize: 12,
      color: '#7aada0',
      marginTop: 3
    }
  }, state.user.bio), state.user.intro && React.createElement("div", {
    style: {
      fontSize: 12,
      color: '#4a6a60',
      marginTop: 7,
      lineHeight: 1.7,
      padding: '0 20px',
      whiteSpace: 'pre-wrap'
    }
  }, state.user.intro), ((state.user.favActs || []).length > 0 || state.user.pace || state.user.region || state.user.isPublic === false) && React.createElement("div", {
    className: "pf-tags"
  }, (state.user.favActs || []).map(id => {
    const o = FAV_ACT_OPTIONS.find(x => x.id === id);
    return o ? React.createElement("span", {
      key: id,
      className: "pf-tag"
    }, tl(o)) : null;
  }), state.user.pace && React.createElement("span", {
    className: "pf-tag"
  }, "\uD83D\uDDD3 ", tl(PACE_OPTIONS.find(x => x.id === state.user.pace))), state.user.region && React.createElement("span", {
    className: "pf-tag"
  }, "\uD83D\uDCCD ", prefLabel(state.user.region)), state.user.isPublic === false && React.createElement("span", {
    className: "pf-tag",
    style: {
      background: '#f4f4f0',
      borderColor: '#e0e0d8',
      color: '#8a8a80'
    }
  }, t('profile.private'))), React.createElement("div", {
    style: {
      marginTop: 9,
      display: 'flex',
      gap: 7,
      justifyContent: 'center',
      flexWrap: 'wrap'
    }
  }, React.createElement("button", {
    onClick: startEdit,
    style: {
      padding: '5px 16px',
      border: '2px solid #4DB89E',
      borderRadius: 999,
      color: '#4DB89E',
      fontWeight: 700,
      fontSize: 12,
      background: 'white',
      cursor: 'pointer',
      fontFamily: 'inherit'
    }
  }, t('profile.edit')), React.createElement("div", {
    style: {
      padding: '6px 14px',
      borderRadius: 999,
      background: 'linear-gradient(135deg,#4DB89E,#3da888)',
      color: 'white',
      fontWeight: 700,
      fontSize: 12
    }
  }, t('profile.keepGoing')))), React.createElement("div", {
    style: {
      padding: '0 13px'
    }
  }, React.createElement("div", {
    className: "stat-row"
  }, React.createElement("div", {
    className: "stat-box"
  }, React.createElement("div", {
    className: "stat-num"
  }, since), React.createElement("div", {
    className: "stat-unit"
  }, t('profile.statDays'))), React.createElement("div", {
    className: "stat-box"
  }, React.createElement("div", {
    className: "stat-num"
  }, total), React.createElement("div", {
    className: "stat-unit"
  }, t('profile.statCount'))), React.createElement("div", {
    className: "stat-box"
  }, React.createElement("div", {
    className: "stat-num"
  }, Object.values(state.likes).filter(Boolean).length), React.createElement("div", {
    className: "stat-unit"
  }, t('profile.statCheer')))), React.createElement("div", {
    className: "card",
    style: {
      background: 'linear-gradient(135deg,#ecfaf5,#d4f0e8)'
    }
  }, React.createElement("div", {
    style: {
      fontSize: 13,
      color: '#1a3030',
      lineHeight: 1.8,
      fontStyle: 'italic',
      textAlign: 'center'
    }
  }, total === 0 ? t('ui.pfNoRecord') : since === 0 ? t('ui.pfStartedToday', {
    name: state.user.name
  }) : t('ui.pfSince', {
    days: since,
    name: state.user.name
  }))), React.createElement("div", {
    className: "card"
  }, React.createElement("div", {
    className: "card-title"
  }, t('home.recentTitle')), state.reports.length === 0 ? React.createElement("div", {
    style: {
      fontSize: 13,
      color: '#a0b8b0',
      padding: '12px 0'
    }
  }, t('home.noRecord')) : state.reports.slice(-4).reverse().map(r => {
    const a = ACTS.find(x => x.id === r.aid);
    return React.createElement("div", {
      key: r.id,
      className: "rec-row"
    }, React.createElement("div", null, React.createElement("div", {
      style: {
        fontSize: 13,
        fontWeight: 600,
        color: '#1a3030'
      }
    }, a?.icon, " ", tl(a)), r.note && React.createElement("div", {
      style: {
        fontSize: 11,
        color: '#a0b8b0',
        marginTop: 1
      }
    }, r.note), r.photo && React.createElement("div", {
      className: "rec-photo-mark"
    }, t('home.photoMark'))), r.photo && React.createElement("img", {
      src: r.photo.dataUrl,
      className: "rec-thumb",
      alt: t('alt.recPhoto')
    }), React.createElement("span", {
      className: "rec-tag"
    }, fmtTs(r.ts)));
  })), React.createElement("button", {
    onClick: onLogout,
    style: {
      width: '100%',
      padding: 12,
      borderRadius: 14,
      border: '1.5px solid #dceee8',
      background: 'white',
      color: '#a0b8b0',
      fontSize: 13,
      cursor: 'pointer',
      fontFamily: 'inherit',
      marginBottom: 4
    }
  }, t('profile.logout')), React.createElement(BlockedUsersPanelV50, {
    state: state,
    showToast: showToast
  }), React.createElement(LegalLinks, null), state.auth && state.auth !== 'guest' && React.createElement("button", {
    type: "button",
    onClick: () => {
      setDelErr('');
      setDelStep(1);
    },
    style: {
      width: '100%',
      padding: 11,
      borderRadius: 14,
      border: '1px solid #f0e2da',
      background: 'white',
      color: '#c08a78',
      fontSize: 12,
      cursor: 'pointer',
      fontFamily: 'inherit',
      marginTop: 6,
      marginBottom: 22
    }
  }, t('legal.deleteAccount')), (!state.auth || state.auth === 'guest') && React.createElement("div", {
    style: {
      height: 18
    }
  })), delStep === 1 && React.createElement(ConfirmSheetV50, {
    title: t('legal.del1Title'),
    body: t('legal.del1Body'),
    confirmLabel: t('legal.del1Go'),
    danger: true,
    busy: false,
    error: delErr,
    onConfirm: () => {
      setDelErr('');
      setDelStep(2);
    },
    onClose: () => setDelStep(0)
  }), delStep === 2 && React.createElement(ConfirmSheetV50, {
    title: t('legal.del2Title'),
    body: t('legal.del2Body'),
    confirmLabel: t('legal.del2Confirm'),
    danger: true,
    busy: delBusy,
    error: delErr,
    note: delErr ? t('legal.delFailContact') : null,
    onConfirm: runDelete,
    onClose: () => {
      if (!delBusy) setDelStep(0);
    }
  }));
}
function IOSDevice() {
  return React.createElement("div", {
    className: "frame-ios"
  }, React.createElement("div", {
    className: "ios-island"
  }), React.createElement("div", {
    className: "ios-statusbar",
    style: {
      paddingTop: 14
    }
  }), React.createElement(DevCtx.Provider, {
    value: "ios"
  }, React.createElement(AppLogic, {
    devId: "ios"
  })));
}
function AndroidDevice() {
  return React.createElement("div", {
    className: "frame-android"
  }, React.createElement("div", {
    className: "android-camera"
  }), React.createElement("div", {
    className: "android-statusbar"
  }), React.createElement(DevCtx.Provider, {
    value: "android"
  }, React.createElement(AppLogic, {
    devId: "android"
  })), React.createElement("div", {
    className: "android-navbar"
  }, React.createElement("span", {
    className: "android-nav-btn"
  }, "\u25C0"), React.createElement("span", {
    className: "android-nav-btn",
    style: {
      fontSize: 22
    }
  }, "\u2B24"), React.createElement("span", {
    className: "android-nav-btn"
  }, "\u25A0")));
}
const getDeviceOS = () => {
  const userAgent = navigator.userAgent || '';
  const platform = navigator.platform || '';
  if (/android/i.test(userAgent)) {
    return 'android';
  }
  const isIOS = /iPad|iPhone|iPod/.test(userAgent) || platform === 'MacIntel' && navigator.maxTouchPoints > 1;
  if (isIOS) {
    return 'ios';
  }
  return 'desktop';
};
const APP_BUILD = 'v44';
try {
  window.__YURUTORE_BUILD__ = APP_BUILD;
  console.log('[ゆるいっぽ倶楽部] build ' + APP_BUILD + ' / device-preview: production disabled');
} catch (e) {}
function buildStampOn() {
  try {
    return new URLSearchParams(window.location.search).get('build') === '1';
  } catch (e) {
    return false;
  }
}
function isLocalDevHost() {
  try {
    const h = (window.location.hostname || '').toLowerCase();
    return h === '' || h === 'localhost' || h === '127.0.0.1' || h === '::1' || h === '[::1]' || h.endsWith('.local');
  } catch (e) {
    return false;
  }
}
function devPreviewOn() {
  try {
    if (!isLocalDevHost()) return false;
    return new URLSearchParams(window.location.search).get('preview') === '1';
  } catch (e) {
    return false;
  }
}
function Root() {
  const [deviceOS] = useState(getDeviceOS);
  const [preview] = useState(devPreviewOn);
  const [stamp] = useState(buildStampOn);
  useEffect(() => {
    if (preview) return;
    if (deviceOS === 'android' || deviceOS === 'ios') {
      document.body.classList.add('is-real-device');
      return () => document.body.classList.remove('is-real-device');
    }
  }, [deviceOS, preview]);
  if (preview) {
    return React.createElement("div", null, React.createElement("div", {
      className: "page-title"
    }, "\u3086\u308B\u3044\u3063\u307D\u5036\u697D\u90E8 \u2014 \u30C7\u30D0\u30A4\u30B9\u30D7\u30EC\u30D3\u30E5\u30FC\uFF08\u958B\u767A\u74B0\u5883\u9650\u5B9A ?preview=1\uFF09"), React.createElement("div", {
      className: "devices-row"
    }, React.createElement("div", {
      className: "device-col"
    }, React.createElement("div", {
      className: "device-label"
    }, "iPhone (iOS)"), React.createElement(IOSDevice, null)), React.createElement("div", {
      className: "device-col"
    }, React.createElement("div", {
      className: "device-label"
    }, "Android"), React.createElement(AndroidDevice, null))));
  }
  if (deviceOS === 'android') {
    return React.createElement("div", {
      className: "real-device"
    }, React.createElement(AndroidDevice, null), stamp && React.createElement(BuildStamp, null));
  }
  return React.createElement("div", {
    className: deviceOS === 'ios' ? 'real-device' : ''
  }, React.createElement(IOSDevice, null), stamp && React.createElement(BuildStamp, null));
}
function BuildStamp() {
  return React.createElement("div", {
    style: {
      position: 'fixed',
      right: 6,
      bottom: 6,
      zIndex: 99999,
      pointerEvents: 'none',
      background: 'rgba(0,0,0,.55)',
      color: '#fff',
      fontSize: 10,
      lineHeight: '14px',
      padding: '2px 6px',
      borderRadius: 7,
      fontFamily: 'inherit'
    }
  }, "build ", APP_BUILD);
}
ReactDOM.createRoot(document.getElementById('root')).render(React.createElement(Root, null));