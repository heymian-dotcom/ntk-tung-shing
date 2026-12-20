'use strict';
let activityIndex=0;
function setPeriodContext(){
  const h=key===now.key?now.hour:12;
  const start=h===0?0:h-(h+1)%2;
  put('periodHours',slotRange({start,end:start===0?1:Math.min(start+2,24)}));
  const diff=firstDifference(data,period);
  const item=ACTIVITIES[diff],button=$('difference');
  button.hidden=!item;
  if(item){
    const grade=activityGrade(period,item.label);
    button.textContent='全日'+activityGrade(data,item.label)+item.label+'，'+period.name+'時'+grade+item.label;
    button.append(editionNode('span','點解？'));
    button.onclick=()=>openPlanner(diff);
  }
  if(showing==='plan'&&modal.open)renderPlan();
}
function slotName(s){
  return (s.name==='子'?(s.start===0?'早':'晚'):'')+s.name+'時';
}
function gradeText(grade,term){
  if(grade==='未列明')return grade;
  return term?grade+term:'諸事不宜';
}
function gradeClass(grade){
  return grade==='宜'||grade==='吉'?'positive':grade==='忌'||grade==='凶'?'negative':'neutral';
}
function planLine(caption,text,colour){
  return '<div><dt>'+caption+'</dt><dd class="'+gradeClass(colour)+'">'+text+'</dd></div>';
}
function updatePlanDate(){
  const year=key.slice(0,4)===now.key.slice(0,4)?'':data.year+' 年 ';
  const date=year+data.month+' 月 '+data.day+' 日';
  put('planWhen',date+' · '+place.name+(key===now.key?' '+now.time:' · 全日'));
}
function renderPlan(){
  const a=ACTIVITIES[activityIndex],today=key===now.key;
  const {dayTerm,hourTerm,overall,current,best,slots}=activityPlan(data,a,today?now.hour:null);
  updatePlanDate();
  $('planPrev').disabled=key===MIN_DATE;
  $('planNext').disabled=key===MAX_DATE;
  Array.from($('tasks').children).forEach((btn,i)=>btn.setAttribute('aria-pressed',String(i===activityIndex)));
  let rows=planLine('全日',gradeText(overall,dayTerm),overall);
  if(current)rows+=planLine(slotName(current)+'　'+slotRange(current),gradeText(current.grade,hourTerm),current.grade);
  const analogy=a.day?'<p class="analogy">本站延伸解讀 · 全日參考「'+dayTerm+'」'+(hourTerm?'，時辰參考「'+hourTerm+'」。':'。時辰冇直接對應嘅項目。')+'</p>':'';
  let message='';
  if(overall==='忌'){
    message='全日列為忌。即使個別時辰列為宜，呢日都唔列建議時段。';
  }else if(current&&current.grade==='忌'){
    message=(overall==='宜'?'全日宜'+dayTerm+'，':'全日冇單列'+dayTerm+'，')+'但'+slotName(current)+'忌'+hourTerm+'。全日同時辰分開計。';
  }else if(current&&current.grade==='宜'&&current.luck==='凶'){
    message=slotName(current)+'宜'+hourTerm+'，但整體屬凶。只會揀整體吉、又明確列為宜嘅時段。';
  }else if(overall==='未列明'){
    message='全日冇單列「'+dayTerm+'」。時辰有自己嘅宜忌，唔代表全日都宜。';
  }else if(!hourTerm){
    message='未有對應時辰，只列全日參考同每段時間嘅整體吉凶。';
  }else if(current&&current.grade==='未列明'){
    message=slotName(current)+'冇單列「'+hourTerm+'」，未列明唔代表宜或忌。';
  }
  let recommendation='';
  if(best){
    const prefix=best.active?'而家係':today?'下一個':'當日首個';
    const other=slots.find(s=>!s.past&&s.start<best.start&&s.grade==='宜'&&s.luck==='凶');
    recommendation='<div class="recommend"><span>'+prefix+'宜'+hourTerm+'嘅吉時</span><strong>'+slotName(best)+'　'+slotRange(best)+'</strong>'+
      '<span>整體吉 · 宜'+hourTerm+'</span></div>';
    if(other&&!other.active)recommendation+='<p class="hint earlier">'+slotName(other)+' '+slotRange(other)+' 亦宜'+hourTerm+'，但整體屬凶。</p>';
  }else if(overall!=='忌'&&hourTerm){
    recommendation='<p class="no-slot">'+(today?'今日餘下時間':'當日')+'未有同時列為「吉」同「宜'+hourTerm+'」嘅時段。</p>';
  }
  $('answer').innerHTML=analogy+'<dl class="levels">'+rows+'</dl>'+(message?'<p class="explain">'+message+'</p>':'')+recommendation;
  $('slotTable').innerHTML='<div class="slot-head"><span>時辰</span><span>當地時間</span><span>整體</span><span>'+(hourTerm||'對應')+'</span></div>'+
    slots.map(s=>'<div'+(s.active?' aria-current="time"':'')+'><span>'+slotName(s)+'</span><span>'+slotRange(s)+'</span><span class="'+gradeClass(s.luck)+'">'+s.luck+'</span><span class="'+gradeClass(s.grade)+'">'+s.grade+'</span></div>').join('');
}
function openPlanner(index=0){
  tick();
  activityIndex=index;
  openDialog('plan','按事情揀時辰',$('planTemplate').innerHTML);
  for(const [id,delta,arrow] of [['planPrev',-1,'prev'],['planNext',1,'next']]){
    $(id).innerHTML=icon(arrow);
    $(id).onclick=()=>showDay(shiftDay(key,delta));
  }
  ACTIVITIES.forEach((a,i)=>{
    const btn=editionNode('button',a.label);
    btn.onclick=()=>{activityIndex=i;renderPlan()};
    $('tasks').append(btn);
  });
  renderPlan();
}
function renderOutlook(){
  if(!modal.open||showing!=='outlook'||!$('weekList'))return;
  const index=personal[panel];
  if(index==null)return;
  const star=panel==='star';
  put('weekWho',(star?SIGNS[index][0]+'座':'屬'+ANIMALS[index])+' · 本站解讀');
  const results=outlook(panel,index,key,place.zone);
  const box=$('weekList');
  box.replaceChildren();
  results.forEach(r=>{
    const item=editionNode('details','');
    const summary=editionNode('summary','');
    summary.append(editionNode('span',r.month+' 月 '+r.day+' 日　星期'+'日一二三四五六'[r.week]),
      editionNode('strong',r.heading),editionNode('i','','small-chevron'));
    const link=editionNode('button','睇呢日日曆','text-action important');
    link.innerHTML+=icon('next');
    link.onclick=()=>{showDay(r.key);modal.close();revealReading()};
    const dl=editionNode('dl','','advice');
    dl.innerHTML=pair('工作',r.job)+pair(star?'感情':'人緣',r.people)+pair('財運',r.money);
    item.append(summary,dl,link);
    item.open=r.key===key;
    item.ontoggle=()=>{if(item.open)for(const other of box.children)if(other!==item)other.open=false};
    box.append(item);
  });
  put('weekFoot','由所選日期起計，'+(star?'星座以當地正午嘅星象推算，同實時解讀可能有出入。':'生肖按每日地支配對。')+(results.length<7?'已到曆表最後一日。':'')+'只供娛樂參考。');
}
function openOutlook(){
  tick();
  if(personal[panel]==null)return;
  openDialog('outlook','七日運程','<p id="weekWho"></p><div id="weekList"></div><p id="weekFoot" class="hint"></p>');
  renderOutlook();
}

const systemTheme=matchMedia('(prefers-color-scheme: dark)');
let themeOverride=null,installPrompt=null;
function updateTheme(){
  const dark=themeOverride??systemTheme.matches;
  document.documentElement.dataset.theme=dark?'dark':'light';
  document.querySelector('meta[name="theme-color"]').content=dark?'#171c1a':'#fcfbf8';
  const btn=$('theme');
  btn.innerHTML=icon(dark?'sun':'night');
  btn.title=dark?'切換淺色模式':'切換深色模式';
  btn.setAttribute('aria-label',btn.title);
}
function instructions(){
  const installed=matchMedia('(display-mode: standalone)').matches||navigator.standalone;
  const ios=/iP(hone|ad|od)/.test(navigator.userAgent)||navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1;
  const apple='<h3>iPhone 或 iPad</h3><p>用 Safari 開啟日曆，撳工具列嘅「分享」，向下揀「加至主畫面」，再撳「加入」。</p>';
  const android='<h3>Android</h3><p>用 Chrome 開啟日曆，撳右上角「⋮」，揀「加至主畫面」或「安裝應用程式」，再確認。</p>';
  openDialog('install','加入主畫面',installed?'<p>你正用緊主畫面版日曆。</p>':
    '<p>將牛頭角日曆放喺手機主畫面，下次可以直接打開。</p>'+
    (installPrompt?'<button class="primary" id="nativeInstall">安裝牛頭角日曆</button>':'')+
    (ios?apple+android:android+apple)+
    '<p class="hint fineprint">如果喺 WhatsApp 或其他程式入面打開，可以先揀「用瀏覽器開啟」。主畫面捷徑唔會記住生日、生肖或星座。</p>');
  if($('nativeInstall'))$('nativeInstall').onclick=async()=>{
    const event=installPrompt;
    installPrompt=null;
    $('nativeInstall').hidden=true;
    try{await event?.prompt()}catch{/* Manual steps remain visible. */}
  };
}
function setupFeatures(){
  $('plan').onclick=()=>openPlanner();
  $('outlook').onclick=openOutlook;
  $('install').onclick=instructions;
  window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();installPrompt=e});
  window.addEventListener('appinstalled',()=>{installPrompt=null;if(showing==='install')modal.close()});
  $('theme').onclick=()=>{themeOverride=document.documentElement.dataset.theme!=='dark';updateTheme()};
  systemTheme.addEventListener?.('change',()=>{themeOverride=null;updateTheme()});
  updateTheme();
  $('weather').onclick=weatherDialog;
}
