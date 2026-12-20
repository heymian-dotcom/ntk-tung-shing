// Optional browser regression tests. Local docs are served in memory, with no
// public network or credentials, including failed remote sources and GPS fixes.
const {chromium,webkit,devices}=require('playwright');
const assert=require('node:assert/strict');
const path=require('node:path');
const fs=require('node:fs');
const root=path.resolve(__dirname,'..','docs');
const home='https://heymian-dotcom.github.io/ntk-tung-shing/';
const apple=process.argv.includes('--webkit');
const engine=apple?webkit:chromium;
const options={headless:true,executablePath:process.env.TEST_BROWSER||undefined};
const mockDate=new Date('2026-12-20T04:00:00.000Z');

async function run(browser){
  const context=await browser.newContext({
    ...devices[apple?'iPhone 13':'Pixel 5'],deviceScaleFactor:1,
    locale:'zh-HK',timezoneId:'Asia/Hong_Kong',colorScheme:'light'
  });
  const page=await context.newPage();
  const $=s=>page.locator(s),tap=s=>$(s).tap(),text=s=>$(s).innerText();
  const errors=[],calls=[];
  page.setDefaultTimeout(6400);
  page.on('pageerror',e=>errors.push(e.message));
  await page.clock.setFixedTime(mockDate);
  // A local object URL is not a network request. WebKit routes it through
  // the interceptor too, so limit the simulated outage to HTTPS.
  await page.route('https://**/*',async route=>{
    const url=new URL(route.request().url());
    calls.push(url.href);
    if(url.href.startsWith(home)){
      const name=url.pathname.slice(new URL(home).pathname.length)||'index.html';
      assert.match(name,/^[a-zA-Z0-9.-]+$/);
      return route.fulfill({path:path.join(root,name)});
    }
    return route.fulfill({status:503,headers:{'Access-Control-Allow-Origin':'*'},body:''});
  });
  await page.goto(home+'?source=test#fragment');
  await page.waitForFunction(()=>!refreshActive&&!weatherState.busy&&hkoState.status!=='pending');
  await page.evaluate(()=>document.fonts.ready);
  const foreign=()=>calls.filter(k=>!k.startsWith(home));
  const count=foreign().length;
  assert.equal(count,8);
  assert.match(await text('#wxHint'),/未能更新/);
  assert.match(await text('#dailyStatus'),/未能更新/);
  for(const [w,h] of [[320,568],[375,667],[390,844],[430,932],[768,1024],[1366,840]]){
    await page.setViewportSize({width:w,height:h});
    for(const group of ['star','zodiac']){
      await tap('#'+group+'Tab');
      const {overflow,count,min}=await page.evaluate(id=>{
        const areas=[...document.querySelectorAll('#'+id+' button')].map(el=>el.getBoundingClientRect());
        return {overflow:document.body.scrollWidth>innerWidth,count:areas.filter(b=>b.top>=0&&b.bottom<=innerHeight).length,min:Math.min(...areas.map(b=>Math.min(b.width,b.height)))};
      },group);
      assert.ok(!overflow&&count===12&&min>=44,JSON.stringify({group,w,h,overflow,count,min}));
    }
  }
  await page.setViewportSize({width:375,height:667});
  for(const group of ['zodiac','star']){
    for(let n=1;n<=12;n++){
      await tap('#'+group+'Tab');
      const choice='#'+group+' button:nth-child('+n+')';
      const sign=await text(choice);
      await tap(choice);
      assert.ok((await text('#result')).includes(sign));
      assert.doesNotMatch(await text('#result'),/undefined|NaN/);
      if(n===4){
        await tap('#workNotes summary');
        assert.ok(await $('#workNotes .advice').isVisible());
        await tap('#outlook');
        assert.equal(await $('#weekList details').count(),7);
        await tap('#weekList details:last-child summary');
        await tap('#weekList details:last-child button');
        assert.equal(await text('#day'),'26');
        await tap('#today');
      }
      await tap('#reset');
      assert.equal(await $('#result').textContent(),'');
      assert.equal(await $('#expert').textContent(),'');
    }
  }
  assert.equal(foreign().length,count);
  console.log('PASS small screens, tap sizes, all signs, offline fallback and seven-day navigation');
  await tap('#plan');
  assert.match(await text('#answer'),/宜祈福/);
  assert.match(await text('#answer'),/忌祈福/);
  assert.match(await text('#answer'),/15:00–17:00/);
  for(let n=1;n<=12;n++){
    await tap('#tasks button:nth-child('+n+')');
    assert.ok((await text('#answer')).length>8);
    assert.doesNotMatch(await text('#answer'),/undefined|NaN/);
    if(n===3)assert.equal(await $('#answer .recommend').count(),0);
    if(n===7)assert.match(await text('#answer'),/立券.*交易/);
  }
  await tap('#allSlots summary');
  assert.equal(await $('#slotTable>div').count(),14);
  assert.equal(await $('#slotTable [aria-current]').count(),1);
  await tap('#planNext');
  assert.match(await text('#planWhen'),/12 月 21 日/);
  assert.equal(await $('#tasks button:last-child').getAttribute('aria-pressed'),'true');
  assert.equal(await $('#slotTable [aria-current]').count(),0);
  await tap('#planPrev');
  assert.match(await text('#planWhen'),/12 月 20 日/);
  await tap('#close');
  await tap('#theme');
  assert.equal(await page.getAttribute('html','data-theme'),'dark');
  await tap('#theme');
  assert.equal(await page.getAttribute('html','data-theme'),'light');
  await tap('#previous');
  assert.match(await $('.master-yang').getAttribute('href'),/68934$/);
  await tap('#next');
  assert.match(await $('.master-yang').getAttribute('href'),/69076$/);
  await tap('#mastersZodiac');
  await $('#columnSign').selectOption('6');
  assert.match(await text('#columnList'),/工作 5\/5/);
  await page.waitForFunction(()=>!monthlyBusy);
  assert.equal(foreign().length,count+3);
  await tap('#close');
  console.log('PASS activity chooser, date changes, dark mode and source archive');

  async function verifyPublic(){
    await tap('#share');
    await $('#preview').waitFor();
    assert.equal(await $('main').isVisible(),false);
    const card=await page.evaluate(async()=>{
      const image=document.getElementById('preview');
      await image.decode();
      const canvas=document.createElement('canvas');
      canvas.width=image.naturalWidth;canvas.height=image.naturalHeight;
      canvas.getContext('2d').drawImage(image,0,0);
      return [image.naturalWidth,image.naturalHeight,canvas.toDataURL('image/png')];
    });
    assert.deepEqual(card.slice(0,2),[1080,1350]);
    assert.equal(await $('#link').inputValue(),home);
    await tap('#greeting summary');
    const greeting=await $('#greetingText').textContent();
    assert.equal(new URL(await $('#whatsapp').getAttribute('href')).searchParams.get('text'),greeting);
    assert.doesNotMatch(greeting,/1993|東京|生肖|星座|時柱|\?|#/);
    assert.ok(greeting.endsWith(home));
    await tap('#close');
    return {png:card[2],greeting};
  }
  const first=await verifyPublic();
  await tap('#birthTab');
  await $('#bm').selectOption('4');
  await $('#bd').selectOption('30');
  await $('#by').fill('1993');
  await $('#bh').selectOption('11');
  await tap('#readBirth');
  await $('#result').waitFor();
  assert.match(await text('#result'),/屬雞/);
  assert.match(await text('#result'),/時柱/);
  for(const id of ['bm','bd','by','bh'])assert.equal(await $('#'+id).inputValue(),'');
  await tap('#starTab');
  assert.match(await text('#result'),/金牛座/);
  assert.ok(!calls.some(u=>/\/(cities|tz)\.js/.test(u)));
  await tap('#where');
  await $('#findCity').fill('牛頭角');
  await tap('#placeOptions button:first-child');
  assert.match(await text('#areaName'),/牛頭角/);
  assert.ok(!calls.some(u=>/\/(cities|tz)\.js/.test(u)));
  await tap('#where');
  await $('#findCity').fill('Tokyo');
  await tap('#placeOptions button:first-child');
  assert.match(await text('#areaName'),/東京/);
  assert.match(await text('#wallClock'),/^13:00:/);
  await tap('#next');
  const second=await verifyPublic();
  assert.equal(first.greeting,second.greeting);
  assert.ok(first.png===second.png,'Public image changed after location or private input');
  assert.ok(!calls.some(u=>/1993|Tokyo|source=test.*\/(?:cities|tz)|04-30/.test(u)));
  assert.equal(foreign().length,count+3);
  assert.deepEqual(await page.evaluate(()=>[localStorage.length,sessionStorage.length]),[0,0]);
  console.log('PASS public image equality, WhatsApp text, form clearing and deferred city search');

  await tap('#moreColumns');
  await page.evaluate(()=>{
    Object.defineProperty(document,'hidden',{configurable:true,value:true});
    document.dispatchEvent(new Event('visibilitychange'));
    delete document.hidden;
    document.dispatchEvent(new Event('visibilitychange'));
  });
  assert.equal(await $('#columnSign').count(),0);
  assert.equal(await $('#result').textContent(),'');
  assert.equal(await $('#expert').textContent(),'');
  assert.equal(await text('#starTab'),'星座');
  await tap('#birthTab');
  await $('#by').fill('1993');
  await page.evaluate(()=>{
    Object.defineProperty(document,'hidden',{configurable:true,value:true});
    document.dispatchEvent(new Event('visibilitychange'));
    delete document.hidden;
    document.dispatchEvent(new Event('visibilitychange'));
  });
  assert.equal(await $('#by').inputValue(),'');
  await context.grantPermissions(['geolocation'],{origin:new URL(home).origin});
  await context.setGeolocation({latitude:22.3154,longitude:114.2192,accuracy:10});
  await tap('#locate');
  await page.waitForFunction(()=>place.source==='gps'&&place.name==='牛頭角');
  await context.setGeolocation({latitude:40.7128,longitude:-74.006,accuracy:10});
  await page.waitForFunction(()=>place.zone==='America/New_York');
  assert.match(await text('#wallClock'),/^23:00:/);
  await tap('#locate');
  assert.match(await text('#areaName'),/香港/);
  assert.ok(calls.filter(u=>/cities\.js/.test(u)).length===1);
  assert.ok(calls.filter(u=>/tz\.js/.test(u)).length===1);
  assert.ok(!calls.some(url=>/22\.3154|114\.2192|40\.7128|74\.006|1993/.test(url)));
  assert.deepEqual(errors,[]);
  console.log('PASS background cleanup, GPS changes, network independence and zero JS errors');
  await context.close();
}
(async()=>{
  if(options.executablePath&&!fs.existsSync(options.executablePath))throw Error('TEST_BROWSER path not found');
  const browser=await engine.launch(options);
  try{await run(browser)}finally{await browser.close()}
})().catch(e=>{console.error(e.stack.slice(0,1100));process.exitCode=1});
