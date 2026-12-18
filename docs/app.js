'use strict';
const $=id=>document.getElementById(id);
const put=(id,value)=>{$(id).textContent=value};
const options=(min,max,suffix='')=>Array.from({length:max-min+1},(_,i)=>'<option value="'+(i+min)+'">'+(i+min)+suffix+'</option>').join('');
const list=items=>items.map(i=>'<span>'+i+'</span>').join('');
const pair=(title,line)=>'<div><dt>'+title+'</dt><dd>'+line+'</dd></div>';
const modal=$('dialog');
const content=$('content');
let place={...DEFAULT_PLACE},watch=null,watchId=0,lastFix=null;
let now=localClock(place.zone),key=now.key,data,period,showing='',panel='zodiac';
let personal={zodiac:null,star:null,pillar:null};
let hkoState={status:'pending',key:'',checked:0,lunar:''};
const HKO_API='https://data.weather.gov.hk/weatherAPI/opendata/lunardate.php';
document.querySelectorAll('[data-icon]').forEach(el=>el.innerHTML=icon(el.dataset.icon));

function showDay(value){
  if(value<MIN_DATE||value>MAX_DATE)return;
  key=value;
  data=dayData(key);
  const isToday=key===now.key;
  put('year',data.year+' 年');
  put('month',data.month);
  put('day',data.day);
  put('weekday','星期'+'日一二三四五六'[data.week]);
  put('term',data.term);
  for(const id of ['ganzhi','clash','wealth','joy'])put(id,data[id]);
  put('bookTitle',isToday?'今日通勝':'當日通勝');
  $('yi').innerHTML=list(highlights(data.yi));
  $('ji').innerHTML=list(highlights(data.ji));
  $('today').hidden=isToday;
  $('previous').disabled=value===MIN_DATE;
  $('next').disabled=value===MAX_DATE;
  showLunarSource();
  showHours();
  liveSky();
}
function momentForDay(){
  // The Moon is geocentric. Locations share one sky instant, even across midnight.
  return key===now.key?Math.floor(Date.now()/60000)*60000:localNoon(key,place.zone);
}
function liveSky(){
  const moon=moonAt(momentForDay());
  put('skyLine',(key===now.key?'現時':'當地正午')+'月亮在'+SIGNS[moon.sign][0]+'座，黃經 '+moon.longitude.toFixed(2)+'° · '+moon.source+' 星曆推算');
  if(!$('result').hidden)renderReading();
  if(showing==='sources'&&modal.open)sourceStatus();
}
function updateClock(){
  put('wallClock',now.time+':'+now.seconds);
  put('clock',now.time);
}
function showHours(){
  const today=key===now.key;
  const h=today?now.hour:12;
  const current=today?Math.floor((h+1)/2)%12:-1;
  period=hourDetails(data,h);
  updateClock();
  put('zoneName',place.zone===HK?'香港時間':'當地時間');
  put('periodName',(today?'此刻':'當日正午')+'・'+period.name+'時');
  put('periodLuck',period.luck);
  $('periodLuck').classList.toggle('bad',period.luck==='凶');
  put('periodYi',highlights(period.yi).slice(0,3).join('、'));
  put('periodJi',highlights(period.ji).slice(0,3).join('、'));
  put('workTitle',place.source==='default'||place.name==='牛頭角'?'牛頭角返工貼士':place.name+'生活貼士');
  put('workTip',areaTip(data,place,today?h:null));
  const night=data.hours[12];
  $('times').innerHTML=data.hours.slice(0,12).map((slot,i)=>{
    const {name,luck,god}=h===23&&i===0?night:slot;
    const start=pad((i*2+23)%24),end=pad(i*2+1);
    return '<li class="'+(luck==='吉'?'auspicious':'inauspicious')+'" '+(current===i?'aria-current="time"':'')+' title="'+god+'"><b>'+name+'時</b><span>'+start+'–'+end+'</span><em>'+luck+'</em></li>';
  }).join('');
  put('hourNote',(h===23?'現正踏入下一個子時，表內已顯示新子時':'子時由前一晚 23:00 至當日 01:00。當晚 23:00 起為下一個子時')+'（'+night.god+'・'+night.luck+'）。');
}
function showLunarSource(){
  const live=key===hkoState.key&&hkoState.status==='ok';
  put('lunar',live?hkoState.lunar:data.lunar);
  put('dataLabel',live?'天文台農曆・來源':data.official?'天文台曆表・來源':'曆算資料來源');
}
async function syncLunar(){
  // Only the public Hong Kong calendar day is sent. Never the selected date,
  // local day, coordinates, city, time zone or information from the form.
  const publicDay=hongKong().key;
  const request={key:publicDay,status:'pending',checked:Date.now(),lunar:''};
  hkoState=request;
  if(showing==='sources'&&modal.open)sourceStatus();
  const abort=new AbortController();
  const timeout=setTimeout(()=>abort.abort(),8000);
  try{
    const response=await fetch(HKO_API+'?date='+publicDay,{
      credentials:'omit',cache:'no-store',referrerPolicy:'no-referrer',redirect:'error',signal:abort.signal
    });
    if(!response.ok)throw Error('HKO');
    const body=await response.json();
    if(typeof body.LunarDate!=='string'||!/^閏?[正一二三四五六七八九十冬臘]{1,2}月[初一二三四五六七八九十廿]{2,3}$/.test(body.LunarDate))throw Error('Invalid date');
    request.lunar='農曆'+body.LunarDate;
    request.status='ok';
  }catch{request.status='fallback'}
  finally{
    clearTimeout(timeout);
    if(hkoState===request){
      request.checked=Date.now();
      showLunarSource();
      if(showing==='sources')sourceStatus();
    }
  }
}
function tick(){
  const next=localClock(place.zone),old=now;
  now=next;
  if(old.key!==next.key){
    showDay(key===old.key?now.key:key);
    if(showing==='details'||showing==='picker')modal.close();
  }else{
    if(old.hour!==next.hour)showHours();else updateClock();
    if(old.time!==next.time&&key===now.key)liveSky();
  }
  if(old.time!==next.time&&(hkoState.key!==hongKong().key||Date.now()-hkoState.checked>=(hkoState.status==='fallback'?900000:21600000)))syncLunar();
}
$('previous').onclick=()=>showDay(shiftDay(key,-1));
$('next').onclick=()=>showDay(shiftDay(key,1));
$('today').onclick=()=>showDay(now.key);
setInterval(()=>{if(!document.hidden)tick()},1000);
window.addEventListener('online',()=>{if(hkoState.status==='fallback')syncLunar()});
function clearError(){
  $('birthHint').hidden=false;
  $('error').hidden=true;
  put('error','');
}
function updateBirthFields(){
  const withYear=$('by').value.trim()!=='';
  const hour=$('bh');
  hour.disabled=!withYear;
  if(!withYear)hour.value='';
  hour.options[0].textContent=withYear?'出生時辰（選填，唔知可略過）':'填埋年份就可以揀出生時辰';
  put('birthHint',withYear?'時辰只用嚟推算傳統時柱，唔會影響星座。':'只填月日睇星座，填埋年份可以一齊睇生肖。');
  put('readBirth',withYear?'睇生肖同星座運程':'睇星座運程');
  clearError();
}
function clearForm(){
  $('birthForm').reset();
  for(const id of ['by','bm','bd','bh'])$(id).value='';
  updateBirthFields();
}
function mode(next){
  if(next==='birth'&&panel==='birth')return;
  clearForm();
  panel=next;
  if(panel==='birth')personal={zodiac:null,star:null,pillar:null};
  const hasResult=panel!=='birth'&&personal[panel]!==null;
  for(const id of ['zodiac','star','birth']){
    $(id+'Tab').setAttribute('aria-pressed',String(panel===id));
  }
  const both=personal.zodiac!==null&&personal.star!==null;
  put('zodiacTab',both?'生肖・'+ANIMALS[personal.zodiac]:'生肖運程');
  put('starTab',both?SIGNS[personal.star][0]+'座':'星座運程');
  $('birthForm').hidden=panel!=='birth';
  $('zodiac').hidden=panel!=='zodiac';
  $('star').hidden=panel!=='star';
  $('chooser').hidden=hasResult;
  $('resultShare').hidden=$('result').hidden=!hasResult;
  $('reset').hidden=personal.zodiac===null&&personal.star===null;
  if(hasResult)renderReading();
  else $('result').replaceChildren();
}
function reset(next='zodiac'){
  personal={zodiac:null,star:null,pillar:null};
  mode(next);
}
function renderReading(){
  if(panel==='star'){
    const i=personal.star,name=SIGNS[i][0]+'座';
    const r=horoscope(i,data,momentForDay());
    const planets=r.planets.map(p=>'<span>'+p.name+' · '+SIGNS[p.sign][0]+'座</span>').join('');
    const meta=(SIGNS[i][3]?'即'+SIGNS[i][3]+' · ':'')+signDates(i)+' · '+'火土風水'[i%4]+'象';
    $('result').innerHTML='<div class="reading star-reading">'+starIcon(i)+'<div><strong>'+name+'・'+r.topic+'</strong><p>'+meta+'</p></div></div>'+
      '<dl class="advice">'+pair('工作',r.job)+pair('感情',r.love)+pair('財運',r.money)+'</dl>'+
      '<div class="sky-note"><span><i class="swatch '+r.colour[1]+'"></i>幸運色　'+r.colour[0]+'</span><span>'+(key===now.key?'現時':'正午')+'月亮在'+r.moon+'</span></div>'+
      (planets?'<div class="planet-row">'+planets+'</div>':'')+
      '<p class="compare">本站解讀 · 只供娛樂　<a href="https://astro.click108.com.tw/" target="_blank" rel="noreferrer">其他每日星座 ↗</a></p>';
    return;
  }
  const i=personal.zodiac,r=readingFor(i,data),pillar=personal.pillar;
  $('result').innerHTML='<div class="reading">'+portrait(i)+'<div><strong>屬'+ANIMALS[i]+'・'+r.heading+'</strong><p>'+r.note+'</p></div></div>'+
    '<dl class="advice">'+pair('工作',r.job)+pair('人緣',r.people)+pair('財運',r.money)+(key===now.key?pair('此刻',rightNow(i,period)):'')+'</dl>'+
    (pillar?'<p class="pillar"><strong>時柱 '+pillar+'</strong>　'+pillarNote(pillar,data.branch)+'</p>':'');
}
function choose(kind,index){
  personal[kind]=index;
  mode(kind);
  $('result').focus({preventScroll:true});
}
$('zodiac').innerHTML=Array.from(ANIMALS,(a,i)=>'<button type="button" aria-label="屬'+a+'嘅運程">'+portrait(i)+a+'</button>').join('');
$('star').innerHTML=SIGNS.map(([name,,,alias],i)=>{
  const label=name+'座'+(alias?'（'+alias+'）':'')+' '+signDates(i);
  return '<button type="button" title="'+label+'" aria-label="'+label+'嘅運程">'+starIcon(i)+name+'座</button>';
}).join('');
for(const kind of ['zodiac','star']){
  Array.from($(kind).children).forEach((button,i)=>button.onclick=()=>choose(kind,i));
  $(kind+'Tab').onclick=()=>mode(kind);
}
$('birthTab').onclick=()=>mode('birth');
$('bm').insertAdjacentHTML('beforeend',options(1,12,' 月'));
$('bd').insertAdjacentHTML('beforeend',options(1,31,' 日'));
for(const h of BIRTH_HOURS)$('bh').add(new Option(birthHourLabel(h),String(h)));
$('birthForm').oninput=updateBirthFields;
$('birthForm').onchange=updateBirthFields;
$('birthForm').onsubmit=event=>{
  event.preventDefault();
  tick();
  const y=$('by').value.trim(),m=Number($('bm').value),d=Number($('bd').value),h=$('bh').value;
  try{
    const star=sunSign(m,d);
    const zodiac=y?birthdaySign(y,m,d,now.key):null;
    const pillar=y&&h!==''?hourPillar(Number(y),m,d,Number(h)):null;
    personal={zodiac,star,pillar};
  }catch(err){
    $('birthHint').hidden=true;
    $('error').hidden=false;
    put('error',err.message);
    return;
  }
  mode(y?'zodiac':'star');
  $('result').focus({preventScroll:true});
};
$('reset').onclick=()=>{
  const tab=panel==='star'?'star':'zodiac';
  reset(tab);
  $(tab+'Tab').focus({preventScroll:true});
};
window.addEventListener('pagehide',()=>reset());
window.addEventListener('pageshow',evt=>{if(evt.persisted)reset();tick()});

function openDialog(kind,title,html){
  showing=kind;
  put('modalTitle',title);
  content.innerHTML=html;
  modal.showModal();
  modal.scrollTop=0;
}
modal.onclose=()=>{if(modal.open)return;disposeShare();content.replaceChildren();showing=''};
$('close').onclick=()=>modal.close();
modal.onclick=event=>{
  if(event.target!==modal)return;
  const rect=modal.getBoundingClientRect();
  if(event.clientX<rect.left||event.clientX>rect.right||event.clientY<rect.top||event.clientY>rect.bottom)modal.close();
};
$('pick').onclick=()=>{
  openDialog('picker','選擇日期',
   '<div class="switch-month"><button class="round" id="monthPrev" aria-label="上個月">'+icon('prev')+'</button>'+
   '<span class="select"><select aria-label="年份" id="yearPick">'+options(1901,2100,' 年')+'</select></span>'+
   '<span class="select"><select aria-label="月份" id="monthPick">'+options(1,12,' 月')+'</select></span>'+
   '<button class="round" id="monthNext" aria-label="下個月">'+icon('next')+'</button></div>'+
   '<div class="week">'+list(Array.from('日一二三四五六'))+'</div><div class="dates" id="dates"></div><button class="primary" id="now">返今日</button>');
  const y=$('yearPick'),m=$('monthPick');
  function renderMonth(yr,mo){
    const normalized=new Date(Date.UTC(yr,mo-1,1));
    const year=normalized.getUTCFullYear(),month=normalized.getUTCMonth()+1;
    const end=new Date(Date.UTC(year,month,0)).getUTCDate();
    y.value=year;m.value=month;
    $('monthPrev').disabled=year===1901&&month===1;
    $('monthNext').disabled=year===2100&&month===12;
    $('dates').innerHTML='<span></span>'.repeat(normalized.getUTCDay())+
     Array.from({length:end},(_,i)=>{
       const when=toKey(year,month,i+1);
       return '<button data-date="'+when+'" aria-label="'+year+'年'+month+'月'+(i+1)+'日" aria-pressed="'+(key===when)+'"'+(when===now.key?' aria-current="date"':'')+'>'+(i+1)+'</button>';
     }).join('');
  }
  function go(date){showDay(date);modal.close()}
  $('dates').onclick=event=>{if(event.target.dataset.date)go(event.target.dataset.date)};
  $('now').onclick=()=>go(now.key);
  $('monthPrev').onclick=()=>renderMonth(+y.value,+m.value-1);
  $('monthNext').onclick=()=>renderMonth(+y.value,+m.value+1);
  y.onchange=m.onchange=()=>renderMonth(+y.value,+m.value);
  renderMonth(data.year,data.month);
};
$('detail').onclick=()=>{
  openDialog('details','通勝詳情',
    '<p>'+data.year+' 年 '+data.month+' 月 '+data.day+' 日 ・ '+$('lunar').textContent+'（'+data.sign+'年）</p>'+
    '<div class="row"><h3 class="stamp">宜</h3><div>'+list(data.yi)+'</div></div>'+
    '<div class="row"><h3 class="stamp avoid">忌</h3><div>'+list(data.ji)+'</div></div>'+
    '<dl class="more">'+pair('沖煞',data.clash)+pair('吉方','財神在'+data.wealth+'，喜神在'+data.joy)+
    pair('十二值日',data.officer+'日')+pair('值神',data.god)+(data.term?pair('當日節氣',data.term):'')+pair('下個節氣',data.nextTerm)+'</dl>'+
    '<p class="hint">「沖」指同當日地支相對嘅生肖，「煞」指傳統上提醒留意嘅方位。宜忌係民俗參考，返工、出行同重要決定要按實際情況安排。</p>'+
    '<p class="compare">另讀 <a href="https://ecal.click108.com.tw/index.php" target="_blank" rel="noreferrer">科技紫微網今日農民曆 ↗</a></p>');
};
$('about').onclick=()=>{
  openDialog('about','資料來源及私隱',
   '<h3>日曆同通勝</h3><p>預設香港時間，選擇地點後跟當地鐘面時間換日同劃分時辰。以當地公曆日期查香港曆表，節氣依香港日期顯示。支援 1901 至 2100 年。干支、宜忌、沖煞、方位同時辰由 <a href="https://www.npmjs.com/package/lunar-javascript" rel="noreferrer" target="_blank">lunar-javascript 1.7.9</a> 喺本機推算。首頁節錄常用宜忌，完整清單見「通勝詳情」。唔同版本通勝可能有出入。</p>'+
   '<h3>牛頭角返工貼士</h3><p>香港各區用同一個時區。返工貼士係按十二值日、星期或節氣，配合牛頭角日常生活寫成，並非實時交通消息或辦公室風水測量。</p>'+
   '<h3>生肖同出生時辰</h3><p>生肖以農曆正月初一劃分，配合所選日子嘅地支睇六合、三合、相沖等關係。填埋出生年份同時辰，就會顯示出生時柱，同日支作簡單比較。用出生地鐘面時間，晚子時由 23:00 起按翌日日干推時柱，冇校正真太陽時。</p>'+
   '<h3>星座運程</h3><p>用公曆月日按常見太陽星座日期表換算。交界日可能因年份同出生時間有出入，你可以直接揀已知嘅星座。射手座又叫人馬座，摩羯座又叫山羊座。</p>'+
   '<p>今日用當前時間嘅地心月亮黃經，其他日期用當地正午，推算月亮所在星座，再由你揀嘅星座開始數，配對十二個生活主題。每個星座分三段，每段十度。水星、金星同木星所在嘅段數，分別用嚟揀工作、感情同財運建議。冇行星星曆嘅日期，三項都用月亮嘅段數。幸運色由所選星座同月亮位置配對。</p>'+
   '<p>內容只供娛樂，並非完整八字或出生星盤。未有科學證據證明加入時辰會令運程預測更準。</p>'+
   '<h3>私隱</h3><p>生日同時辰只喺本機換算，成功後即時清空輸入欄。生肖、星座同時柱只暫時留喺呢個分頁。撳「清除重選」、重新載入或離開就會清除。日曆唔會上傳生日、生肖、時辰或星座。分享圖只用香港今日嘅公開通勝資料，連結只會打開日曆首頁。</p>'+
   '<h3>實時定位同時鐘</h3><p>只會喺你撳「實時定位」後請求權限。地名按附近位置估算，邊界地區可能有誤。時鐘用裝置時間，按所在地時區顯示。轉到背景會暫停，撳「停止定位」或離開頁面會清除定位。座標唔會上傳或儲存。</p>'+
   '<p>地名參考 <a href="https://www.geonames.org/" target="_blank" rel="noreferrer">GeoNames</a> 嘅 cities15000（<a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noreferrer">CC BY 4.0</a>，節錄、四捨五入及補充中文地名），另加香港社區中心點。時區參考 GeoNames 同 <a href="tz-LICENSE.txt" target="_blank" rel="noreferrer">tz-lookup</a>。</p>'+
   '<h3>聯網資料</h3><p>網頁由 GitHub Pages 提供，開啟時、香港換日同每六小時向香港天文台核對香港今日農曆。網絡服務會收到 IP 地址，天文台查詢參數只包括香港今日日期。網頁唔會將你揀嘅日子或地點傳送出去。</p>'+
   '<p class="hint link"><a href="lunar-LICENSE.txt" target="_blank" rel="noreferrer">曆法程式授權</a> · <a href="font-LICENSE.txt" target="_blank" rel="noreferrer">字型授權</a></p>');
};

let shareObjectURL='';
function disposeShare(){
  document.body.classList.remove('sharing');
  if(shareObjectURL)URL.revokeObjectURL(shareObjectURL);
  shareObjectURL='';
}
function shareDialog(){
  tick();
  disposeShare();
  const card=publicAlmanac();
  // Keep the Pages project folder and strip all URL parameters.
  const url=new URL('./',window.location.href).href;
  openDialog('share','分享今日通勝',
    '<div class="safe-note">'+icon('lock')+'<p>只分享香港今日嘅通勝，唔會顯示位置、生肖、星座、生日、時辰或個人運程。</p></div>'+
    '<div id="poster"><p class="hint" role="status" id="wait">準備緊分享圖…</p><img id="preview" alt="今日通勝分享圖預覽" hidden></div>'+
    '<button class="primary" id="sendImage" hidden>'+icon('share')+'分享圖片</button>'+
    '<div class="share-options"><a id="download" class="outline" hidden>'+icon('picture')+'下載圖片</a><button class="outline" id="copy">'+icon('copy')+'複製連結</button></div>'+
    '<p id="status" class="hint" role="status"></p><input class="link" id="link" aria-label="日曆首頁連結" readonly hidden>');
  document.body.classList.add('sharing');
  const preview=$('preview'),status=$('status'),link=$('link'),send=$('sendImage'),download=$('download');
  const active=()=>modal.open&&$('preview')===preview;
  link.value=url;
  link.onclick=()=>link.select();
  $('copy').onclick=async()=>{
    let copied=false;
    try{await navigator.clipboard.writeText(url);copied=true}
    catch{
      if(!active())return;
      link.hidden=false;
      link.select();
      try{copied=document.execCommand('copy')}catch{}
    }
    if(!active())return;
    link.hidden=copied;
    status.textContent=copied?'已複製日曆首頁連結。':'請長按下面條連結，再揀複製。';
  };
  renderPublicPNG(card).then(blob=>{
    if(!active())return;
    const name='ntk-calendar-'+card.today+'.png';
    shareObjectURL=URL.createObjectURL(blob);
    preview.src=shareObjectURL;
    preview.hidden=false;
    $('wait').hidden=true;
    download.href=shareObjectURL;
    download.download=name;
    download.hidden=false;
    download.onclick=()=>{status.textContent='你亦可以長按上面張圖儲存。'};
    if(!navigator.share||typeof File==='undefined')return;
    const file=new File([blob],name,{type:'image/png',lastModified:Date.parse(card.today+'T00:00:00+08:00')});
    const payload={files:[file]};
    try{
      if(!navigator.canShare?.(payload))return;
    }catch{return}
    send.hidden=false;
    send.onclick=async()=>{
      send.disabled=true;
      status.textContent='';
      try{
        await navigator.share(payload);
      }catch(error){
        if(error.name!=='AbortError')status.textContent='呢個瀏覽器未能直接分享，請下載圖片再傳送。';
      }finally{send.disabled=false}
    };
  }).catch(()=>{
    if(!active())return;
    $('wait').textContent='未能製作圖片，仍然可以複製日曆連結。';
  });
}
$('share').onclick=$('resultShare').onclick=shareDialog;

function geoNotice(message=''){
  $('geoNotice').hidden=!message;
  put('geoNotice',message);
}
function areaCaption(){
  if(place.source==='default')return '香港（預設）';
  if(place.source==='gps')return place.name+(place.distance>100?'':'附近');
  return place.name;
}
function setPlace(value){
  const follow=key===now.key;
  place=value;
  now=localClock(place.zone);
  put('areaName',areaCaption());
  $('where').title=areaCaption()+' · '+place.zone+'（撳入更改）';
  $('where').setAttribute('aria-label','地點 '+areaCaption()+'，撳入更改');
  showDay(follow?now.key:key);
  if(showing==='location')locationStatus();
}
function stopWatch(){
  watchId++;
  if(watch!==null)navigator.geolocation?.clearWatch(watch);
  watch=null;
  lastFix=null;
  put('locateText','實時定位');
  $('locate').setAttribute('aria-pressed','false');
}
function choosePlace(value){
  if(!validZone(value.zone)){
    put('whereStatus','裝置未支援呢個時區。請揀附近城市，或者跟裝置時區。');
    return;
  }
  stopWatch();
  geoNotice();
  setPlace(value);
  if(showing==='location')modal.close();
}
function locationFailure(code){
  choosePlace({...DEFAULT_PLACE});
  const message=code===1?'未獲定位權限。':code===3?'定位逾時。':'暫時搵唔到你嘅位置。';
  geoNotice(message+'現用香港時間。撳地點名可以手動揀城市。');
}
function beginWatch(){
  stopWatch();
  if(!navigator.geolocation){locationFailure(2);return}
  const id=watchId;
  put('locateText','取消定位');
  $('locate').setAttribute('aria-pressed','true');
  geoNotice('定位中… 座標只喺本機配對附近地名，唔會上傳或儲存。');
  try{
    watch=navigator.geolocation.watchPosition(pos=>{
      if(watchId!==id)return;
      const {latitude,longitude,accuracy}=pos.coords;
      let match;
      try{match=placeAt(latitude,longitude)}catch{locationFailure(2);return}
      lastFix={accuracy:Math.round(accuracy),at:pos.timestamp};
      put('locateText','停止定位');
      geoNotice(accuracy>3000?'定位誤差較大，撳地點名可以手動更改。':'');
      if(place.source!=='gps'||match.name!==place.name||match.zone!==place.zone){
        setPlace({...match,source:'gps'});
      }else if(showing==='location')locationStatus();
    },err=>{
      if(watchId!==id)return;
      if(lastFix&&err.code!==1){
        geoNotice('暫時收唔到定位訊號，顯示緊上次位置。撳地點名可以查看時間。');
      }else locationFailure(err.code);
    },{enableHighAccuracy:false,maximumAge:20000,timeout:20000});
  }catch{locationFailure(2)}
}
function toggleLocation(){
  if(watch!==null){choosePlace({...DEFAULT_PLACE});return}
  if(showing==='location')modal.close();
  beginWatch();
}
$('locate').onclick=toggleLocation;
let resumeLocation=false;
document.addEventListener('visibilitychange',()=>{
  if(document.hidden){
    resumeLocation=watch!==null;
    if(resumeLocation)stopWatch();
  }else{
    tick();
    if(resumeLocation){resumeLocation=false;beginWatch()}
  }
});
window.addEventListener('pagehide',()=>{
  resumeLocation=false;
  stopWatch();
  geoNotice();
  if(showing==='location')modal.close();
  setPlace({...DEFAULT_PLACE});
});
function locationStatus(){
  const region=regionName(place.country);
  const details=(region&&region!==place.name?region+'・':'')+areaCaption()+' · '+place.zone;
  put('whereStatus',details+(lastFix?'。定位於 '+localClock(place.zone,new Date(lastFix.at)).time+'，裝置估計誤差約 '+lastFix.accuracy+' 米。':''));
  put('locateHere',watch!==null?'停止定位，回復香港時間':'開啟實時定位');
}
$('where').onclick=()=>{
  openDialog('location','選擇地點',
   '<p id="whereStatus"></p><p class="hint">地名按附近城市或社區估算。只喺本機配對，唔會上傳座標。離開頁面就會停止定位。</p>'+
   '<button id="locateHere" class="primary"></button><div class="location-actions"><button id="defaultPlace" class="text-action">回復香港時間</button><button id="deviceZone" class="text-action">跟裝置時區</button></div>'+
   '<label for="findCity">手動揀地點</label><input type="search" id="findCity" autocomplete="off" placeholder="香港地區、城市中文或英文名">'+
   '<div id="placeOptions" aria-label="地點搜尋結果"></div>');
  locationStatus();
  $('locateHere').onclick=toggleLocation;
  $('defaultPlace').onclick=()=>choosePlace({...DEFAULT_PLACE});
  $('deviceZone').onclick=()=>choosePlace({source:'device',name:'裝置時區',zone:Intl.DateTimeFormat().resolvedOptions().timeZone||HK});
  const update=()=>{
    const target=$('placeOptions');
    target.replaceChildren();
    const results=placeSearch($('findCity').value.trim());
    for(const p of results){
      const button=document.createElement('button');
      const meta=document.createElement('small');
      button.textContent=p.name;
      meta.textContent=regionName(p.country)+' · '+p.zone;
      button.appendChild(meta);
      button.onclick=()=>choosePlace({...p,source:'manual'});
      target.appendChild(button);
    }
    if(!results.length)target.textContent='搵唔到？試吓城市英文名，或者用裝置時區。';
  };
  $('findCity').oninput=update;
  update();
};

function sourceStatus(){
  const live=hkoState.status==='ok';
  put('sourceDay','所選日期 · '+key);
  put('sourceDayLunar',(key===hkoState.key&&live?hkoState.lunar:data.lunar)+'，'+
    (data.term?'節氣係'+data.term:'下一個節氣係'+data.nextTerm)+'。'+
    (data.official?'香港天文台公曆與農曆對照表涵蓋 2025 至 2032 年。':'呢日使用本機曆算。'));
  const stamp=momentForDay(),moon=moonAt(stamp);
  const planets=planetsAt(stamp);
  put('sourceSky','地心黃經 · '+moon.source);
  put('sourceWhen',(key===now.key?'當地時間 '+now.time+'，每分鐘推算一次':'按所選地點正午推算')+'。');
  $('skyPositions').innerHTML=[{...moon,name:'月亮'},...planets].map(p=>pair(p.name,
    SIGNS[p.sign][0]+'座 · '+p.longitude.toFixed(2)+'°')).join('');
  put('checked',hkoState.status==='pending'?'核對中…':
    live?'已取得資料，香港時間 '+localClock(HK,new Date(hkoState.checked)).time+' 更新。':
    '暫時未能連接天文台，顯示隨網頁提供嘅對照表或本機曆算。');
  put('checkedDate',hkoState.key+(live?' · '+hkoState.lunar:''));
  $('refreshHko').disabled=hkoState.status==='pending';
}
$('sources').onclick=()=>{
  openDialog('sources','資料來源同更新',
   '<h3>香港天文台 · 今日農曆</h3><p id="checkedDate"></p><p id="checked" role="status"></p>'+
   '<button id="refreshHko" class="text-action">'+icon('reset')+'重新核對</button>'+
   '<h3 id="sourceDay"></h3><p id="sourceDayLunar"></p>'+
   '<h3 id="sourceSky"></h3><p id="sourceWhen"></p><dl class="more" id="skyPositions"></dl>'+
   '<p class="hint">2025 至 2032 年用 NASA JPL Horizons 星曆。月亮每六小時一筆，水星、金星同木星每日一筆，兩筆之間用插值估算。其餘日期用本機曆算月亮位置。星曆同曆表擷取日期為 '+SKY_RETRIEVED+'。</p>'+
   '<h3>通勝同運程</h3><p>宜忌、沖煞同時辰用 lunar-javascript 1.7.9 計算。生肖同星座建議由本網站編寫，按當地日期、時辰或月亮位置配對。天文台同 NASA 只提供曆法或天文資料，唔會預測運程。</p>'+
   '<h3>查閱原始資料</h3><p class="links"><a target="_blank" rel="noreferrer" href="https://www.hko.gov.hk/tc/gts/time/conversion.htm">天文台曆表</a> · <a target="_blank" rel="noreferrer" href="https://ssd.jpl.nasa.gov/horizons/">JPL Horizons</a> · <a target="_blank" rel="noreferrer" href="https://www.npmjs.com/package/lunar-javascript">曆法程式</a></p>'+
   '<h3>其他民俗及星座解讀</h3><p class="links"><a target="_blank" rel="noreferrer" href="https://ecal.click108.com.tw/index.php">科技紫微網農民曆</a> · <a href="https://astro.click108.com.tw/" target="_blank" rel="noreferrer">中文每日星座</a> · <a target="_blank" rel="noreferrer" href="https://astrostyle.com/horoscopes/daily/">AstroStyle 每日星座（英文）</a></p><p class="hint">外部網站各有解讀，只供娛樂。連結唔會附帶所選星座、生日或位置。</p>');
  sourceStatus();
  $('refreshHko').onclick=syncLunar;
};
reset();
setPlace({...DEFAULT_PLACE});
syncLunar();
