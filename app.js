'use strict';
const $=id=>document.getElementById(id);
const put=(id,value)=>{$(id).textContent=value};
const options=(min,max,suffix='')=>Array.from({length:max-min+1},(_,i)=>'<option value="'+(i+min)+'">'+(i+min)+suffix+'</option>').join('');
const list=items=>items.map(i=>'<span>'+i+'</span>').join('');
const pair=(title,line)=>'<div><dt>'+title+'</dt><dd>'+line+'</dd></div>';
const modal=$('dialog');
const content=$('content');
let now=hongKong(), key=now.key, data, showing='', panel='zodiac';
let personal={zodiac:null,star:null,pillar:null};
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
  for(const id of ['lunar','ganzhi','clash','wealth','joy'])put(id,data[id]);
  put('bookTitle',isToday?'今日通勝':'當日通勝');
  put('workTip',workTip(data));
  $('yi').innerHTML=list(highlights(data.yi));
  $('ji').innerHTML=list(highlights(data.ji));
  $('today').hidden=isToday;
  $('previous').disabled=value===MIN_DATE;
  $('next').disabled=value===MAX_DATE;
  showHours();
  if(!$('result').hidden)renderReading();
}
function showHours(){
  const today=key===now.key;
  const current=today?Math.floor((now.hour+1)/2):-1;
  put('clock',now.time);
  $('times').innerHTML=data.hours.slice(0,12).map(({name,luck,god},i)=>{
    const start=pad((i*2+23)%24),end=pad(i*2+1);
    return '<li class="'+(luck==='吉'?'auspicious':'inauspicious')+'" '+(current===i?'aria-current="time"':'')+' title="'+god+'"><b>'+name+'時</b><span>'+start+'–'+end+'</span><em>'+luck+'</em></li>';
  }).join('');
  const night=data.hours[12];
  put('hourNote','子時由前一晚 23:00 至當日 01:00。'+(current===12?'現正踏入下一個子時':'當晚 23:00 起為下一個子時')+'（'+night.god+'・'+night.luck+'）。');
}
function tick(){
  const next=hongKong(),old=now;
  now=next;
  if(old.key!==next.key){
    showDay(key===old.key?now.key:key);
    if(showing==='details'||showing==='picker')modal.close();
  }else if(old.hour!==next.hour)showHours();
  else put('clock',now.time);
}
$('previous').onclick=()=>showDay(shiftDay(key,-1));
$('next').onclick=()=>showDay(shiftDay(key,1));
$('today').onclick=()=>showDay(now.key);
setInterval(tick,15000);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)tick()});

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
    const r=horoscope(i,data);
    const meta=(SIGNS[i][3]?'即'+SIGNS[i][3]+' · ':'')+signDates(i)+' · '+'火土風水'[i%4]+'象';
    $('result').innerHTML='<div class="reading star-reading">'+starIcon(i)+'<div><strong>'+name+'・'+r.topic+'</strong><p>'+meta+'</p></div></div>'+
      '<dl class="advice">'+pair('工作',r.job)+pair('感情',r.love)+pair('財運',r.money)+'</dl>'+
      '<div class="sky-note"><span><i class="swatch '+r.colour[1]+'"></i>幸運色　'+r.colour[0]+'</span><span>正午月亮在'+r.moon+'</span></div>';
    return;
  }
  const i=personal.zodiac,r=readingFor(i,data),pillar=personal.pillar;
  $('result').innerHTML='<div class="reading">'+portrait(i)+'<div><strong>屬'+ANIMALS[i]+'・'+r.heading+'</strong><p>'+r.note+'</p></div></div>'+
    '<dl class="advice">'+pair('工作',r.job)+pair('人緣',r.people)+pair('財運',r.money)+'</dl>'+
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
    '<p>'+data.year+' 年 '+data.month+' 月 '+data.day+' 日 ・ '+data.lunar+'（'+data.sign+'年）</p>'+
    '<div class="row"><h3 class="stamp">宜</h3><div>'+list(data.yi)+'</div></div>'+
    '<div class="row"><h3 class="stamp avoid">忌</h3><div>'+list(data.ji)+'</div></div>'+
    '<dl class="more">'+pair('沖煞',data.clash)+pair('吉方','財神在'+data.wealth+'，喜神在'+data.joy)+
    pair('十二值日',data.officer+'日')+pair('值神',data.god)+(data.term?pair('當日節氣',data.term):'')+pair('下個節氣',data.nextTerm)+'</dl>'+
    '<p class="hint">「沖」指同當日地支相對嘅生肖，「煞」指傳統上提醒留意嘅方位。宜忌係民俗參考，返工、出行同重要決定要按實際情況安排。</p>');
};
$('about').onclick=()=>{
  openDialog('about','資料來源及私隱',
   '<h3>日曆同通勝</h3><p>以香港時間（UTC+8）午夜換日，支援 1901 至 2100 年。農曆、干支、節氣、宜忌、沖煞、方位同時辰由 <a href="https://www.npmjs.com/package/lunar-javascript" rel="noreferrer" target="_blank">lunar-javascript 1.7.9</a> 喺本機推算。首頁節錄常用宜忌，完整清單見「通勝詳情」。唔同版本通勝可能有出入。</p>'+
   '<h3>牛頭角返工貼士</h3><p>香港各區用同一個時區。返工貼士係按十二值日、星期或節氣，配合牛頭角日常生活寫成，並非實時交通消息或辦公室風水測量。</p>'+
   '<h3>生肖同出生時辰</h3><p>生肖以農曆正月初一劃分，配合所選日子嘅地支睇六合、三合、相沖等關係。填埋出生年份同時辰，就會顯示出生時柱，同日支作簡單比較。用出生地鐘面時間，晚子時由 23:00 起按翌日日干推時柱，冇校正真太陽時。</p>'+
   '<h3>星座運程</h3><p>用公曆月日按常見太陽星座日期表換算。交界日可能因年份同出生時間有出入，你可以直接揀已知嘅星座。射手座又叫人馬座，摩羯座又叫山羊座。</p>'+
   '<p>每日用香港時間中午十二點嘅月亮黃經推算月亮所在星座，再由你揀嘅星座開始數，配對十二個生活主題。每個星座分三段，每段十度，配搭唔同生活建議同幸運色。呢度嘅月亮位置係所選日子嘅天象。</p>'+
   '<p>內容只供娛樂，並非完整八字或出生星盤。未有科學證據證明加入時辰會令運程預測更準。</p>'+
   '<h3>私隱</h3><p>生日同時辰只喺本機換算，成功後即時清空輸入欄。生肖、星座同時柱只暫時留喺呢個分頁。撳「清除重選」、重新載入或離開就會清除。日曆唔會上傳個人資料或要求定位。分享圖只用香港今日嘅公開通勝資料，連結只會打開日曆首頁。</p>'+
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
    '<div class="safe-note">'+icon('lock')+'<p>只分享香港今日嘅通勝，唔會顯示生肖、星座、生日、時辰或個人運程。</p></div>'+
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
reset();
showDay(now.key);
