const {test}=require('node:test');
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {startFixture}=require('./fixture.cjs');
const {collectConsole,assertConsoleClean,assertPrivacyVisible}=require('./assertions.cjs');
test('real Chromium: offline guest flow, languages, room, mobile and privacy',{timeout:120000},async t=>{
  const fixture=await startFixture();t.after(()=>fixture.server.close());
  const browser=await chromium.launch({headless:true,chromiumSandbox:true});
  const outside=[];const pageErrors=[];const consoleErrors=[];const diagnosticHistory=[];
  async function context(options={}){
    const ctx=await browser.newContext({locale:'ja-JP',viewport:{width:1000,height:1000},serviceWorkers:'block',...options});
    await ctx.route('**/*',route=>{const url=route.request().url();if(url.startsWith(fixture.origin+'/'))return route.continue();outside.push(url);return route.abort();});
    ctx.on('page',page=>{
      page.on('pageerror',error=>pageErrors.push(error.message));
      page.on('console',message=>{
        collectConsole(message,consoleErrors,diagnosticHistory);
      });
    });
    return ctx;
  }
  const ctx=await context();const page=await ctx.newPage();page.setDefaultTimeout(15000);
  const picture=async(name,p=page)=>{const bytes=await p.screenshot({type:'jpeg',quality:65,fullPage:false});t.diagnostic('BROWSER_IMAGE '+name+' '+bytes.toString('base64'));};
  t.after(async()=>{try{await picture('final-state.jpg');}finally{t.diagnostic('BROWSER_MISSING '+JSON.stringify([...new Set(fixture.missing)]));await browser.close();}});
  await page.goto(fixture.origin+'/',{waitUntil:'networkidle'});
  await t.test('desktop renders once and Japanese/English switching works',async()=>{
    await page.getByRole('button',{name:'まずは体験してみる',exact:true}).waitFor();
    assert.equal(await page.locator('.frame-ios,.frame-android').count(),1);
    await page.getByRole('button',{name:'English',exact:true}).click();
    await page.getByRole('button',{name:'Just look around first',exact:true}).waitFor();
    await page.getByRole('button',{name:'日本語',exact:true}).click();
    await page.getByRole('button',{name:'まずは体験してみる',exact:true}).waitFor();
    await picture('welcome-ja.jpg');
  });
  await t.test('fresh trial reaches home and starts at room Lv.1 with 3/35',async()=>{
    await page.getByRole('button',{name:'まずは体験してみる',exact:true}).click();
    await page.getByRole('button',{name:'まずは体験してみる',exact:true}).click();
    await page.getByRole('button',{name:'🚶 ウォーキング',exact:true}).click();
    await page.getByRole('button',{name:'週1〜2回',exact:true}).click();
    await page.getByRole('button',{name:'次へ進む',exact:true}).click();
    await page.getByPlaceholder('例：ゆるパンダ',{exact:true}).fill('検証パンダ');
    await page.getByRole('button',{name:'はじめる',exact:true}).click();
    await page.getByRole('button',{name:'🐼 お部屋に遊びに行く',exact:true}).waitFor();
    const level=await page.locator('.room-v3-level').first().innerText();
    assert.match(level,/Lv\.1/);assert.match(level,/3\/35/);
    await picture('guest-home.jpg');
    // The room may show its existing "room grew" furniture notice (once per item, depends on date/time).
    // When it covers the room, close it the way a user does, with its own button; nothing else is dismissed.
    const notices=[];
    const grewButton=page.locator('.room-modal-btn',{hasText:'部屋を見てみる！'});
    await page.addLocatorHandler(grewButton,async b=>{notices.push(await page.locator('.room-modal-backdrop').innerText());await b.click();});
    await page.getByRole('button',{name:'🐼 お部屋に遊びに行く',exact:true}).click();
    await page.locator('.room-full-view').waitFor();await picture('guest-room.jpg');
    await page.locator('.room-full-back').click();
    await page.removeLocatorHandler(grewButton);
    t.diagnostic('ROOM_NOTICES '+JSON.stringify(notices.map(s=>s.replace(/\s+/g,' ').slice(0,80))));
    for(const n of notices)assert.match(n,/部屋がちょっと育ったよ/);
    await page.reload({waitUntil:'networkidle'});
    await page.getByRole('button',{name:'🐼 お部屋に遊びに行く',exact:true}).waitFor();
  });
  await t.test('mobile Android has one frame without horizontal overflow',async()=>{
    const mobile=await context({viewport:{width:390,height:844},isMobile:true,hasTouch:true,userAgent:'Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 Chrome/130.0.0.0 Mobile Safari/537.36'});
    const p=await mobile.newPage();await p.goto(fixture.origin+'/',{waitUntil:'networkidle'});
    await p.getByRole('button',{name:'まずは体験してみる',exact:true}).waitFor();
    assert.equal(await p.locator('.frame-android').count(),1);assert.equal(await p.locator('.frame-ios').count(),0);
    assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+1));
    await picture('mobile-welcome.jpg',p);await mobile.close();
  });
  await t.test('privacy renders; no JS failures, CSP violations or external requests',async()=>{
    const legal=await ctx.newPage();await legal.goto(fixture.origin+'/privacy/',{waitUntil:'networkidle'});
    await assertPrivacyVisible(legal);
    await picture('privacy.jpg',legal);
    const diagnostics=JSON.parse(await page.locator('html').getAttribute('data-offline-diagnostics'));
    assert.deepEqual(diagnostics,{errors:[],network:[],policy:[]});
    for(const entry of diagnosticHistory)assert.deepEqual(entry,{errors:[],network:[],policy:[]});
    assert.deepEqual(pageErrors,[]);assertConsoleClean(consoleErrors);assert.deepEqual(outside,[]);
    await legal.close();
  });
});

test('privacy visibility rejects hidden content and opaque overlays',async t=>{
  const browser=await chromium.launch({headless:true,chromiumSandbox:true});
  t.after(()=>browser.close());
  const page=await browser.newPage();page.setDefaultTimeout(400);
  for(const css of ['display:none','visibility:hidden','opacity:0']){
    await page.setContent('<h1 style="'+css+'">プライバシーポリシー</h1>');
    await assert.rejects(()=>assertPrivacyVisible(page));
  }
  await page.setContent('<h1>プライバシーポリシー</h1><div style="position:fixed;inset:0;background:white;z-index:999"></div>');
  await assert.rejects(()=>assertPrivacyVisible(page),/unobstructed/);
  await page.setContent('<h1>プライバシーポリシー</h1>');
  await assertPrivacyVisible(page);
});
