'use strict';
const $=id=>document.getElementById(id);
const put=(id,value)=>{const el=$(id);if(el.textContent!==String(value))el.textContent=value};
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
  $('pick').setAttribute('aria-label',data.year+'年，選擇日期');
  renderWeek();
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
  showEditions();
  renderFeatured();
  renderOutlook();
  if(showing==='columns'&&modal.open)renderColumns();
}
function momentForDay(){
  // The Moon is geocentric. Locations share one sky instant, even across midnight.
  return key===now.key?Math.floor(Date.now()/60000)*60000:localNoon(key,place.zone);
}
// Keep the same seven buttons so focus stays on the chosen weekday.
function renderWeek(){
  const strip=$('weekStrip');
  const start=shiftDay(key,-((data.week+6)%7));
  for(let i=0;i<7;i++){
    const when=shiftDay(start,i),date=utcDate(when);
    const weekday='一二三四五六日'[i];
    let btn=strip.children[i];
    if(!btn){
      btn=document.createElement('button');
      btn.innerHTML='<span>'+weekday+'</span><b></b>';
      btn.onclick=()=>showDay(btn.dataset.weekDate);
      strip.append(btn);
    }
    btn.dataset.weekDate=when;
    btn.disabled=when<MIN_DATE||when>MAX_DATE;
    btn.lastElementChild.textContent=date.getUTCDate();
    btn.setAttribute('aria-label',(date.getUTCMonth()+1)+'月'+date.getUTCDate()+'日，星期'+weekday);
    btn.setAttribute('aria-pressed',String(when===key));
    if(when===now.key)btn.setAttribute('aria-current','date');
    else btn.removeAttribute('aria-current');
  }
}
function updateDial(){
  const phase=phaseAt(momentForDay());
  const label=$('phaseLabel'),canvas=$('moonDial');
  label.textContent=phase.label;
  label.parentElement.title='月面照明約 '+phase.percent+'%';
  if(!canvas.getBoundingClientRect().width)return;
  const ctx=canvas.getContext('2d');
  if(!ctx)return;
  ctx.clearRect(0,0,canvas.width,canvas.height);
  drawPhase(ctx,canvas.width/2,canvas.height/2,canvas.width*.45,phase);
}
function showSkyLine(){
  const moon=moonAt(momentForDay());
  put('skyLine',(key===now.key?'現時':'當地正午')+'月亮在'+SIGNS[moon.sign][0]+'座，黃經 '+moon.longitude.toFixed(2)+'° · '+moon.source);
}
function liveSky(){
  updateDial();
  if(showing==='hours'&&modal.open)showSkyLine();
  if(!$('result').hidden)renderReading();
  if(showing==='sources'&&modal.open)sourceStatus();
}
function updateClock(){
  put('wallClock',now.time+':'+now.seconds);
  if(showing==='hours'&&modal.open)put('clock',key===now.key?now.time:key);
}
function showHours(){
  const today=key===now.key;
  const h=today?now.hour:12;
  const current=today?Math.floor((h+1)/2)%12:-1;
  period=hourDetails(data,h);
  updateClock();
  put('periodName',(today?'此刻':'正午')+'・'+period.name+'時');
  setPeriodContext();
  put('periodLuck',period.luck);
  $('periodLuck').classList.toggle('bad',period.luck==='凶');
  put('periodYi',highlights(period.yi).slice(0,3).join('、'));
  put('periodJi',highlights(period.ji).slice(0,3).join('、'));
  put('workTitle',place.source==='default'||place.name==='牛頭角'?'牛頭角返工貼士':place.name+'生活貼士');
  put('workTip',areaTip(data,place,today?h:null));
  if(showing!=='hours'||!modal.open)return;
  put('zoneName',place.zone===HK?'香港時間':'當地時間');
  const night=data.hours[12];
  $('times').innerHTML=data.hours.slice(0,12).map((slot,i)=>{
    const {name,luck,god}=h===23&&i===0?night:slot;
    const start=pad((i*2+23)%24),end=pad(i*2+1);
    return '<li class="'+(luck==='吉'?'auspicious':'inauspicious')+'" '+(current===i?'aria-current="time"':'')+' title="'+god+'"><b>'+name+'時</b><span>'+start+'–'+end+'</span><em>'+luck+'</em></li>';
  }).join('');
  put('hourNote',(h===23?'現正踏入下一個子時，表內已顯示新子時':'子時由前一晚 23:00 至當日 01:00。當晚 23:00 起為下一個子時')+'（'+night.god+'・'+night.luck+'）。');
}
$('timeTable').onclick=()=>{
  openDialog('hours','十二時辰吉凶',$('hoursTemplate').innerHTML);
  showHours();
  showSkyLine();
};
function showLunarSource(){
  const live=key===hkoState.key&&hkoState.status==='ok';
  put('lunar',live?hkoState.lunar:data.lunar);
  put('dataLabel',live?'天文台農曆':data.official?'天文台曆表':'曆算資料');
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
    if(old.time!==next.time&&key===now.key){
      liveSky();
      if(showing==='plan'&&modal.open)updatePlanDate();
    }
  }
  if(old.time!==next.time||old.key!==next.key){refreshEditions();refreshMonthly();refreshWeather()}
  if(old.time!==next.time&&(hkoState.key!==hongKong().key||Date.now()-hkoState.checked>=(hkoState.status==='fallback'?900000:21600000)))syncLunar();
}
$('previous').onclick=()=>showDay(shiftDay(key,-1));
$('next').onclick=()=>showDay(shiftDay(key,1));
$('today').onclick=()=>showDay(now.key);
setInterval(()=>{if(!document.hidden)tick()},1000);
window.addEventListener('online',()=>{if(hkoState.status==='fallback')syncLunar();refreshEditions(true);refreshMonthly(true);refreshWeather(true)});
function clearError(){
  if($('error').hidden)return;
  $('birthHint').hidden=false;
  $('error').hidden=true;
  put('error','');
}
function updateBirthFields(){
  const withYear=$('by').value.trim()!=='';
  const hour=$('bh');
  // A change event can fire between touchstart and click on iOS. Avoid
  // replacing the button or select text while a tap is in progress.
  clearError();
  if(hour.disabled===!withYear&&hour.dataset.ready)return;
  hour.dataset.ready='1';
  hour.disabled=!withYear;
  if(!withYear)hour.value='';
  hour.options[0].textContent=withYear?'出生時辰（選填，唔知可略過）':'填埋年份就可以揀出生時辰';
  put('birthHint',withYear?'只喺本機換算。時辰只用嚟推算時柱，唔會改變星座。':'只喺本機換算。填月日睇星座，填埋年份亦可以睇生肖。');
  put('readBirth',withYear?'睇生肖同星座運程':'睇星座運程');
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
  put('zodiacTab',both?'生肖・'+ANIMALS[personal.zodiac]:'生肖');
  put('starTab',both?SIGNS[personal.star][0]+'座':'星座');
  $('birthForm').hidden=panel!=='birth';
  $('zodiac').hidden=panel!=='zodiac';
  $('star').hidden=panel!=='star';
  $('chooser').hidden=hasResult;
  $('readingBody').hidden=$('resultShare').hidden=$('result').hidden=!hasResult;
  $('reset').hidden=panel!=='birth'&&personal.zodiac===null&&personal.star===null;
  $('privateNote').hidden=!$('reset').hidden;
  put('resetText',panel==='birth'?'清除輸入':'收埋結果');
  if(hasResult)renderReading();
  else $('result').replaceChildren();
  showEditions();
}
function reset(next='zodiac'){
  personal={zodiac:null,star:null,pillar:null};
  mode(next);
}
function renderReading(){
  const star=panel==='star',index=personal[panel];
  const r=star?horoscope(index,data,momentForDay()):readingFor(index,data);
  const title=star?SIGNS[index][0]+'座・'+r.topic:'屬'+ANIMALS[index]+'・'+r.heading;
  const logo=star?starIcon(index):portrait(index);
  const note=star?(SIGNS[index][3]?'即'+SIGNS[index][3]+' · ':'')+signDates(index)+' · '+'火土風水'[index%4]+'象':r.note;
  const {lunch,colour}=officeNotes(panel,index,data,r);
  const expanded=$('workNotes')?.open;
  const pillar=personal.pillar;
  const sky=star?'<div class="planet-row"><span>月亮 · '+r.moon+'</span>'+
    r.planets.map(p=>'<span>'+p.name+' · '+SIGNS[p.sign][0]+'座</span>').join('')+'</div>':'';
  $('result').innerHTML='<div class="reading">'+logo+'<div><strong>'+title+'</strong>'+
    '<small>'+data.month+' 月 '+data.day+' 日 · 本站解讀</small></div></div>'+
    '<p class="lead">'+note+'</p><dl class="advice">'+pair('工作',r.job)+
    pair(star?'感情':'人緣',star?r.love:r.people)+pair('財運',r.money)+'</dl>'+
    (!star&&pillar?'<p class="pillar"><strong>時柱 '+pillar+'</strong>　'+pillarNote(pillar,data.branch)+'</p>':'')+
    '<details id="workNotes"'+(expanded?' open':'')+'><summary>返工小貼士<span class="colour"><i class="swatch '+colour[1]+'"></i>幸運色　'+colour[0]+'</span><i class="small-chevron"></i></summary>'+
    '<dl class="advice">'+pair('午餐',lunch)+(!star&&key===now.key?pair('此刻',rightNow(index,period)):'')+'</dl>'+sky+'</details>';
}
function revealReading(){
  $('result').focus({preventScroll:true});
  const section=$('personal').closest('section');
  const top=section.getBoundingClientRect().top;
  if(window.innerWidth<=760&&(top<0||top>window.innerHeight/3)){
    section.scrollIntoView({block:'start'});
  }
}
function choose(kind,index){
  personal[kind]=index;
  mode(kind);
  revealReading();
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
  revealReading();
};
$('reset').onclick=()=>{
  const tab=panel==='star'?'star':'zodiac';
  reset(tab);
  $(tab+'Tab').focus({preventScroll:true});
};
function clearPrivate(){
  if(['columns','outlook'].includes(showing)){
    if(modal.open)modal.close();
    showing='';
    content.replaceChildren();
  }
  if(panel!=='zodiac'||personal.star!==null||personal.zodiac!==null)reset();
  else clearForm();
}
// A native picker can temporarily move focus without hiding the page.
// Erase forms unconditionally on backgrounding, including partially entered dates.
window.addEventListener('blur',()=>{
  if(!['SELECT','INPUT'].includes(document.activeElement?.tagName)&&
    (personal.star!==null||personal.zodiac!==null||['columns','outlook'].includes(showing)))clearPrivate();
});
window.addEventListener('pagehide',clearPrivate);
window.addEventListener('pageshow',evt=>{
  document.body.classList.remove('away');
  if(evt.persisted)clearPrivate();
  tick();
});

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
    '<p class="detail-day"><span>'+data.year+'年'+data.month+'月'+data.day+'日</span><span>'+$('lunar').textContent+'（'+data.sign+'年）</span></p>'+
    '<div class="row"><h3 class="stamp">宜</h3><div>'+list(data.yi)+'</div></div>'+
    '<div class="row"><h3 class="stamp avoid">忌</h3><div>'+list(data.ji)+'</div></div>'+
    '<dl class="more">'+pair('沖煞',data.clash)+pair('吉方','財神在'+data.wealth+'，喜神在'+data.joy)+
    pair('十二值日',data.officer+'日')+pair('值神',data.god)+(data.term?pair('當日節氣',data.term):'')+pair('下個節氣',data.nextTerm)+'</dl>'+
    '<p class="hint">「沖」指同當日地支相對嘅生肖，「煞」指傳統上提醒留意嘅方位。宜忌係民俗參考，返工、出行同重要決定要按實際情況安排。</p>'+
    '<p class="compare">另讀 <a href="https://ecal.click108.com.tw/index.php" target="_blank" rel="noreferrer">科技紫微網今日農民曆 ↗</a></p>');
};
$('about').onclick=()=>{
  openDialog('about','資料來源及私隱',
   '<h3>日曆同通勝</h3><p>預設香港時間，選擇地點後跟當地鐘面時間換日同劃分時辰。以當地公曆日期查香港曆表，節氣依香港日期顯示。支援 1901 至 2100 年。干支、宜忌、沖煞、方位同時辰由 <a href="https://www.npmjs.com/package/lunar-javascript" rel="noreferrer" target="_blank">lunar-javascript 1.7.9</a> 喺本機推算。首頁節錄常用宜忌，撳「詳情」可睇完整清單。唔同版本通勝可能有出入。</p>'+
   '<h3>牛頭角返工貼士</h3><p>香港各區用同一個時區。返工貼士係按十二值日、星期或節氣，配合牛頭角日常生活寫成，並非實時交通消息或辦公室風水測量。</p>'+
   '<h3>生肖同出生時辰</h3><p>生肖以農曆正月初一劃分，配合所選日子嘅地支睇六合、三合、相沖等關係。填埋出生年份同時辰，就會顯示出生時柱，同日支作簡單比較。用出生地鐘面時間，晚子時由 23:00 起按翌日日干推時柱，冇校正真太陽時。</p>'+
   '<h3>星座運程</h3><p>用公曆月日按常見太陽星座日期表換算。交界日可能因年份同出生時間有出入，你可以直接揀已知嘅星座。射手座又叫人馬座，摩羯座又叫山羊座。</p>'+
   '<p>今日用當前時間嘅地心月亮黃經，其他日期用當地正午，推算月亮所在星座，再由你揀嘅星座開始數，配對十二個生活主題。每個星座分三段，每段十度。水星、金星同木星所在嘅段數，分別用嚟揀工作、感情同財運建議。冇行星星曆嘅日期，三項都用月亮嘅段數。幸運色由所選星座同月亮位置配對。</p>'+
   '<p>內容只供娛樂，並非完整八字或出生星盤。未有科學證據證明加入時辰會令運程預測更準。</p>'+
   '<h3>私隱</h3><p>生日同時辰只喺本機換算，成功後即時清空輸入欄。生肖、星座同時柱只暫時留喺呢個分頁。撳「收埋結果」、切換分頁、轉去背景或離開網頁就會清除。未完成嘅生日輸入同名家選擇亦會一齊清走。日曆唔會上傳生日、生肖、時辰或星座。分享圖只用香港今日嘅公開通勝資料，連結只會打開日曆首頁。WhatsApp 早晨訊息有獨立預覽，撳「用 WhatsApp 開啟」先會將公開文字交畀 WhatsApp。你可以自行揀收件人同確認傳送。</p>'+
   '<h3>實時定位同時鐘</h3><p>只會喺你撳「實時定位」後請求權限。地名按附近位置估算，邊界地區可能有誤。時鐘用裝置時間，按所在地時區顯示。轉到背景會暫停，撳「停止定位」或離開頁面會清除定位。座標唔會上傳或儲存。</p>'+
   '<p>地名參考 <a href="https://www.geonames.org/" target="_blank" rel="noreferrer">GeoNames</a> 嘅 cities15000（<a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noreferrer">CC BY 4.0</a>，節錄、四捨五入及補充中文地名），另加香港社區中心點。時區參考 GeoNames 同 <a href="tz-LICENSE.txt" target="_blank" rel="noreferrer">tz-lookup</a>。</p>'+
   '<h3>聯網資料</h3><p>網頁由 GitHub Pages 提供，開啟時、香港換日同每六小時向香港天文台核對香港今日農曆。香港氣溫、警告同預報來自天文台，約每五分鐘更新，唔跟定位改變。另會從 Geomancy.Net、Astrology.com.au、Astrostyle 同 Feng Shui Store 一併讀取公開預測。打開名家運程時會再向 WOFS、Astrology Zone 同 Sally Kirkman 查閱全部生肖及星座嘅月運。網絡服務會收到 IP 地址，天文台查詢只用香港今日日期或固定嘅公開天氣資料類別。網頁唔會將你揀嘅日子或地點傳送出去。</p>'+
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
  const url=PUBLIC_HOME;
  openDialog('share','分享今日通勝',
    '<div class="safe-note">'+icon('lock')+'<p>只分享香港今日嘅通勝，唔會顯示位置、生肖、星座、生日、時辰或個人運程。</p></div>'+
    '<div id="poster"><p class="hint" role="status" id="wait">準備緊分享圖…</p><img id="preview" alt="今日通勝分享圖預覽" hidden></div>'+
    '<button class="primary" id="sendImage" hidden>'+icon('share')+'分享圖片</button>'+
    '<div class="share-options"><a id="download" class="outline" hidden>'+icon('picture')+'下載圖片</a><button class="outline" id="copy">'+icon('copy')+'複製連結</button></div>'+
    '<details id="greeting"><summary>WhatsApp 早晨訊息<i class="small-chevron"></i></summary><p id="greetingText"></p>'+
    '<a id="whatsapp" class="primary" target="_blank" rel="noopener noreferrer">用 WhatsApp 開啟 ↗</a></details>'+
    '<p id="status" class="hint" role="status"></p><input class="link" id="link" aria-label="日曆首頁連結" readonly hidden>');
  document.body.classList.add('sharing');
  const preview=$('preview'),status=$('status'),link=$('link'),send=$('sendImage'),download=$('download');
  const active=()=>modal.open&&$('preview')===preview;
  const greeting=publicGreeting(card);
  put('greetingText',greeting);
  $('whatsapp').href='https://wa.me/?text='+encodeURIComponent(greeting);
  $('greeting').ontoggle=()=>{
    if(active()&&$('greeting').open)$('whatsapp').scrollIntoView({block:'nearest'});
  };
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
  put('areaName',place.source==='default'?'香港':areaCaption());
  if(place.source==='default')$('areaName').append(editionNode('span','（預設）','visually-hidden'));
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
  let latest=0;
  put('locateText','取消定位');
  $('locate').setAttribute('aria-pressed','true');
  geoNotice('定位中… 座標只喺本機配對附近地名，唔會上傳或儲存。');
  try{
    watch=navigator.geolocation.watchPosition(async pos=>{
      if(watchId!==id)return;
      const fix=++latest;
      const loaded=await loadGeo();
      if(watchId!==id||fix!==latest||document.hidden)return;
      if(!loaded){
        choosePlace({...DEFAULT_PLACE});
        geoNotice('未能載入地名表，暫用香港時間。你可以手動揀香港地區，或者稍後再試。');
        return;
      }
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
      latest++;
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
  document.body.classList.toggle('away',document.hidden);
  if(document.hidden){
    clearPrivate();
    resumeLocation=watch!==null;
    if(resumeLocation)stopWatch();
  }else{
    tick();
    refreshEditions();
    refreshMonthly();
    refreshWeather();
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
  const field=$('findCity'),target=$('placeOptions');
  let search=0;
  const draw=(query,status='')=>{
    target.replaceChildren();
    const results=placeSearch(query);
    for(const p of results){
      const button=document.createElement('button');
      const meta=document.createElement('small');
      button.textContent=p.name;
      meta.textContent=regionName(p.country)+' · '+p.zone;
      button.appendChild(meta);
      button.onclick=()=>choosePlace({...p,source:'manual'});
      target.appendChild(button);
    }
    if(status)target.append(editionNode('p',status,'hint'));
    else if(!results.length)target.textContent='搵唔到？試吓城市英文名，或者用裝置時區。';
  };
  const update=async()=>{
    const query=field.value.trim(),id=++search;
    const local=!query||localRows.some(r=>[r[0],r[5]].some(n=>placeKey(n)===placeKey(query)))||query==='香港';
    if(local||hasCities()){draw(query);return}
    draw(query,'載入世界城市中…');
    const ok=await loadCities();
    if(search!==id||!target.isConnected||!modal.open)return;
    draw(query,ok?'':'目前只可以揀香港同澳門地區。請檢查網絡，或使用裝置時區。');
  };
  field.oninput=update;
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
   '<p class="hint">2025 至 2032 年用 NASA JPL Horizons 星曆。月亮每六小時一筆，水星、金星同木星每日一筆，兩筆之間用插值估算。其餘日期用本機曆算月亮位置。首頁月相以日月嘅地心黃經差估算，圖示以北方朝上。星曆同曆表擷取日期為 '+SKY_RETRIEVED+'。</p>'+
   '<h3>通勝同運程</h3><p>宜忌、沖煞同時辰用 lunar-javascript 1.7.9 計算。「本站解讀」由本網站編寫，按當地日期、時辰或月亮位置配對。七日運程採用所選日期起計嘅每日解讀。「按事情揀時辰」會分開列明全日同時辰嘅宜忌，開會、簽約等現代活動由本站配對接近嘅通勝項目。天文台同 NASA 只提供曆法或天文資料，唔會預測運程。</p>'+
   '<h3>查閱原始資料</h3><p class="links"><a target="_blank" rel="noreferrer" href="https://www.hko.gov.hk/tc/gts/time/conversion.htm">天文台曆表</a> · <a target="_blank" rel="noreferrer" href="https://ssd.jpl.nasa.gov/horizons/">JPL Horizons</a> · <a target="_blank" rel="noreferrer" href="https://www.npmjs.com/package/lunar-javascript">曆法程式</a></p>'+
   '<h3>每日專欄</h3><button id="forecastSources" class="text-action">查閱四個預測來源同更新狀態 '+icon('next')+'</button>'+
   '<h3>其他民俗及星座解讀</h3><p class="links"><a target="_blank" rel="noreferrer" href="https://ecal.click108.com.tw/index.php">科技紫微網農民曆</a> · <a href="https://astro.click108.com.tw/" target="_blank" rel="noreferrer">中文每日星座</a> · <a target="_blank" rel="noreferrer" href="https://astrostyle.com/horoscopes/daily/">AstroStyle 每日星座（英文）</a></p><p class="hint">外部網站各有解讀，只供娛樂。連結唔會附帶所選星座、生日或位置。</p>');
  sourceStatus();
  $('refreshHko').onclick=syncLunar;
  $('forecastSources').onclick=$('editionInfo').onclick;
};
function editionNode(tag,label,klass=''){
  const el=document.createElement(tag);
  el.textContent=label;
  if(klass)el.className=klass;
  return el;
}
function editionLink(label,url){
  const a=editionNode('a',label+' ↗');
  a.href=url;
  a.target='_blank';
  a.rel='noopener noreferrer';
  return a;
}
function editionDates(row){
  const short=k=>Number(k.slice(5,7))+'月'+Number(k.slice(8))+'日';
  return short(row.from)+(row.from===row.to?'':'至'+short(row.to));
}
function stampWhen(ms){
  const local=localClock(place.zone,new Date(ms));
  return (local.key===now.key?'':local.key+' ')+local.time;
}
function missingEdition(kind){
  const {records,status}=feeds[kind];
  if(status==='pending')return '正向原站查閱…';
  if(status==='failed')return '暫時讀唔到原站，可以稍後再試。';
  if(kind==='zodiac'&&records[0])return '原站現時提供 '+editionDates(records[0])+' 嘅香港日期評級。';
  if(kind==='chinese'&&records[0])return '澳洲版現時提供 '+editionDates(records[0])+' 嘅星座短摘。';
  if(kind==='star'&&key===now.key&&records[0]&&key>records[0].to){
    return '今日篇章未收到。原站跟紐約時間，最新一期係 '+editionDates(records[0])+'。';
  }
  return '今批資料冇涵蓋所選日期。';
}
function feedHeading(kind,record){
  const source=FORECAST_SOURCES[kind];
  const line=editionNode('div','','edition-head');
  line.append(editionNode('strong',source.name),editionNode('span',record?editionDates(record):''),
    editionLink(record?'原文':'原站',record?.url||source.home));
  return line;
}
function gradeList(row){
  const table=editionNode('dl','','daily-grades');
  for(const [grade,label] of Object.entries(GRADES)){
    const members=Array.from(ANIMALS).filter((_,i)=>row.values[i]===grade);
    if(!members.length)continue;
    const line=editionNode('div','');
    line.append(editionNode('dt',label),editionNode('dd',members.join('、')));
    table.append(line);
  }
  return table;
}
function previewBlock(kind,index){
  const block=editionNode('div','','preview-block');
  const record=editionFor(feeds[kind].records,key);
  block.append(feedHeading(kind,record));
  if(!record){
    block.append(editionNode('small',missingEdition(kind)));
    return block;
  }
  if(kind==='zodiac'){
    const good=Array.from(ANIMALS).filter((_,i)=>['Best','Good'].includes(record.values[i]));
    if(index===null){
      block.append(editionNode('p',good.length?'較順生肖　'+good.join('、'):'揀生肖睇當日評級'));
    }else{
      const grade=record.values[index];
      block.append(editionNode('p','屬'+ANIMALS[index]+' · '+GRADES[grade]+'（'+grade+'）','grade'));
    }
    block.append(editionNode('small','新加坡堪輿團隊 · 十二生肖整體評級'));
  }else if(kind==='chinese'){
    if(index===null){
      block.append(editionNode('small','澳洲 · 揀星座睇繁中短摘'));
    }else{
      block.append(editionNode('p',SIGNS[index][0]+'座 · 繁中短摘','grade'));
      block.append(editionNode('p',record.values[index]));
    }
  }else if(index===null){
    block.append(editionNode('small','美國 · 揀星座睇英文節錄'));
  }else{
    const {quote,topics}=record.values[index];
    const excerpt=editionNode('blockquote',quote);
    excerpt.lang='en';
    block.append(excerpt);
    const label=record.from===record.to?'英文節錄':'週末合刊節錄';
    block.append(editionNode('small',label+(topics.length?'　原文主題 · '+topics.join('、'):'')));
  }
  if(feeds[kind].status==='failed')block.append(editionNode('small','更新失敗，顯示早前取得嘅同日資料。'));
  return block;
}
function expertPreview(kind){
  const target=$('expert');
  target.replaceChildren();
  target.hidden=kind==='birth'||personal[kind]===null;
  if(target.hidden)return;
  if(kind==='star'){
    target.append(previewBlock('chinese',personal.star),previewBlock('star',personal.star));
    if(!editionFor(feeds.star.records,key)&&!editionFor(feeds.chinese.records,key)&&key===now.key&&!refreshActive){
      target.append(editionLink('另讀 TVBS 今日星座','https://woman.tvbs.com.tw/constellation/dailyhoroscopes'));
    }
  }else{
    target.append(previewBlock('zodiac',personal.zodiac));
  }
}
function showEditions(){
  const entry=editionFor(feeds.almanac.records,key);
  const column=$('almanacEdition');
  column.replaceChildren(feedHeading('almanac',entry));
  column.append(editionNode('small',entry?'每日通勝專欄 · 宜忌同生肖圖表（英文）':missingEdition('almanac')));
  if(entry&&feeds.almanac.status==='failed')column.append(editionNode('small','更新失敗，顯示早前取得嘅同日資料。'));
  const zodiac=editionFor(feeds.zodiac.records,key),ratings=$('ratingsOverview');
  ratings.hidden=!zodiac;
  ratings.replaceChildren();
  if(!ratings.hidden){
    ratings.append(editionNode('h3','十二生肖日評'),gradeList(zodiac),
      editionNode('small',editionDates(zodiac)+' · Geomancy.Net'));
  }
  expertPreview(panel);
  $('moreColumns').hidden=$('localCaption').hidden=$('result').hidden;
  put('moreColumns',panel==='star'?'星座名家對照':'生肖名家對照');
  $('moreColumns').insertAdjacentHTML('beforeend',icon('next'));
  const feedsReady=Object.values(feeds).filter(f=>editionFor(f.records,key)).length;
  const failures=Object.values(feeds).filter(f=>f.status==='failed').length;
  put('dailyStatus',refreshActive?'查閱每日專欄中…':failures?'有 '+failures+' 個來源未能更新':feedsReady?'已配對 '+feedsReady+' 份日運專欄':'未有當日專欄');
  if(showing==='columns'&&modal.open)renderDailyPanels();
  $('refreshEditions').disabled=refreshActive;
  const feed=Object.values(feeds).find(f=>f.status==='failed')||feeds.zodiac;
  put('editionTime',refreshActive?'更新中':feed.status==='failed'?'重試':'更新');
  $('refreshEditions').title=feed.checked?'上次查閱 '+stampWhen(feed.checked)+'，重新查閱':'重新查閱';
  if(showing==='editions'&&modal.open)updateSourceList();
}
function updateSourceList(){
  const box=$('editionList');
  box.replaceChildren();
  for(const [kind,source] of Object.entries(FORECAST_SOURCES)){
    const feed=feeds[kind],row=editionFor(feed.records,key);
    const section=document.createElement('section');
    section.append(feedHeading(kind,row));
    const published=row?.published?' · '+stampWhen(row.published)+' 刊登':'';
    section.append(editionNode('p',row?'適用日期 '+editionDates(row)+published:missingEdition(kind)));
    const label=feed.status==='pending'?'查閱中…':feed.status==='ok'?'上次查閱 '+stampWhen(feed.checked):
      (feed.success?'上次取得 '+stampWhen(feed.success)+'，':'')+'最新查閱失敗';
    section.append(editionNode('small',label));
    if(kind==='zodiac'&&row)section.append(gradeList(row));
    box.append(section);
  }
  $('reloadAll').disabled=refreshActive;
}
$('mastersZodiac').onclick=()=>showColumns('zodiac');
$('mastersStar').onclick=()=>showColumns('star');
$('moreColumns').onclick=()=>showColumns(panel);
$('refreshEditions').onclick=()=>refreshEditions(true);
$('editionInfo').onclick=()=>{
  openDialog('editions','每日預測來源',
    '<p>跟你揀嘅公曆日期配對各家預測。查閱同刊登時間以頁頂時區顯示。</p>'+
    '<div id="editionList"></div><button class="text-action" id="reloadAll">'+icon('reset')+'重新查閱全部來源</button>'+
    '<h3>生肖 · Geomancy.Net</h3><p>由新加坡堪輿網站提供十二生肖整體評級，按香港同新加坡日期換日。網站由 <a target="_blank" rel="noreferrer" href="https://www.geomancy.net/content/more/about-master-cecil-lee">Cecil Lee</a> 同 <a target="_blank" rel="noreferrer" href="https://www.geomancy.net/content/more/about-master-robert-lee">Robert Lee</a> 合作發展。評級嘅中文係本站翻譯，唔涉及個人八字。</p>'+
    '<h3>星座 · Astrology.com.au</h3><p>由澳洲占星師 <a href="https://astrology.com.au/about-dadhichi" target="_blank" rel="noreferrer">Dadhichi Toth</a> 創辦，網站提供繁體中文版。所有人都由同一個白羊座頁面讀取十二星座短摘，撳原文會打開全部星座。只顯示日期吻合嘅短摘。</p>'+
    '<h3>星座 · The AstroTwins</h3><p><a href="https://astrostyle.com/astrotwins/" target="_blank" rel="noreferrer">Ophira 同 Tali Edut</a> 喺 Astrostyle 發表嘅每日專欄。原站按紐約時間刊登，香港朝早可能未有今日篇章，週末有時合刊。英文節錄來自所選星座段落，中文主題由本站按原文關鍵詞配對。</p>'+
    '<h3>通勝 · Daniel Hanna</h3><p>按 Feng Shui Store 專欄標題嘅適用日期配對英文通勝，撳「原文」睇圖表。各家計法可能有出入。本站嘅時辰同宜忌繼續用本機曆法推算。</p>'+
    '<h3>名家運程</h3><p>喺首頁「名家運程」撳「生肖風水」或者「星座名家」，可以對照中文週運、月運同年運，亦可以更新三個英文月運來源。</p><p><a href="https://www.masterso.com/life/life12.php" target="_blank" rel="noreferrer">蘇民峰 · 每月生肖運程 ↗</a> 每月更新，按原站列出嘅起訖日期閱讀。</p>'+
    '<h3>更新同私隱</h3><p>開頁同香港換日時查閱，頁面開住時約每半小時再查。網站只會一併下載公開資料，喺本機配對。原站會收到 IP 地址，查詢唔附生肖、星座、生日、位置或所選日期。資料只留喺目前分頁。</p>'+
    '<p class="hint">「本站解讀」由本站編寫。所有運程只供娛樂參考。</p>');
  updateSourceList();
  $('reloadAll').onclick=()=>refreshEditions(true);
};

setupFeatures();
reset();
setPlace({...DEFAULT_PLACE});
syncLunar();
refreshEditions();
refreshWeather();
