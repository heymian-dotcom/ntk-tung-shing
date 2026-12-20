'use strict';
// Public monthly feeds. Every visitor requests the same three indexes.
// Match the edition named in the headline, even if a post appeared last month.
const MONTHLY_SOURCES={
  wofs:{
    name:'WOFS',byline:'World of Feng Shui 編輯部',
    home:'https://www.wofs.com/category/astrology/',
    url:'https://www.wofs.com/wp-json/wp/v2/posts?search=feng+shui+astrology&per_page=3&_fields=date,date_gmt,link,title,author,content',
    parse:parseWofs
  },
  susan:{
    name:'Susan Miller',byline:'Astrology Zone',
    home:'https://www.astrologyzone.com/horoscopes/',
    url:'https://www.astrologyzone.com/wp-json/wp/v2/forecasts?per_page=24&_fields=date,date_gmt,link,title,author,excerpt',
    parse:raw=>parseMonthlyStars(raw,'susan')
  },
  sally:{
    name:'Sally Kirkman',byline:'Sally Kirkman Astrology',
    home:'https://sallykirkman.com/monthly-horoscopes/',
    url:'https://sallykirkman.com/wp-json/wp/v2/posts?search=horoscope&per_page=28&_fields=date,date_gmt,link,title,author,excerpt',
    parse:raw=>parseMonthlyStars(raw,'sally')
  }
};
const monthlyFeeds=Object.fromEntries(Object.keys(MONTHLY_SOURCES).map(k=>[k,newFeed()]));
function monthRecord(month,year){
  const from=sourceDate(+year,month,1);
  if(!from)return null;
  const to=new Date(Date.UTC(+year,Number(from.slice(5,7)),0)).toISOString().slice(0,10);
  return {from,to,values:Array(12).fill(null)};
}
function parseWofs(raw){
  const names='RAT OX TIGER RABBIT DRAGON SNAKE HORSE SHEEP MONKEY ROOSTER DOG BOAR'.split(' ');
  const entries=[];
  for(const row of remoteRows(raw)){
    const parts=plainText(row.title.rendered).match(/^Feng Shui Astrology for ([A-Za-z]+) (20\d\d)$/);
    if(!parts||row.author!==1||typeof row.content?.rendered!=='string')continue;
    const record=monthRecord(parts[1],parts[2]);
    if(!record||row.link!=='https://www.wofs.com/feng-shui-astrology-for-'+parts[1].toLowerCase()+'-'+parts[2]+'/')continue;
    for(const [,heading] of row.content.rendered.matchAll(/<h4\b[^>]*>([\s\S]*?)<\/h4>/gi)){
      const line=plainText(heading).replace(/\s*(?:19|20)\d\d\b.*/,'').trim();
      const match=line.match(/^([A-Z]+)\s*[–—-]\s*(.{2,95})$/);
      const index=match?names.indexOf(match[1]):-1;
      if(index>=0)record.values[index]={quote:match[2],topics:[]};
    }
    if(record.values.every(Boolean))entries.push({...record,url:row.link});
  }
  return entries;
}
function parseMonthlyStars(raw,source){
  const susan=source==='susan',editions=new Map();
  for(const row of remoteRows(raw,28)){
    if(!susan&&row.author!==2)continue;
    const title=plainText(row.title.rendered);
    const parts=title.match(/^([A-Za-z]+) Horoscope (for )?([A-Za-z]+) (20\d\d)$/);
    if(!parts||Boolean(parts[2])!==susan||typeof row.excerpt?.rendered!=='string')continue;
    const start=susan?'https://www.astrologyzone.com/forecasts/':'https://sallykirkman.com/';
    const slug=title.toLowerCase().replaceAll(' ','-');
    if(row.link!==start+slug+'/'&&!(susan&&row.link===start+slug.slice(0,-5)+'/'))continue;
    const index=SIGN_NAMES.indexOf(parts[1]),meta=monthRecord(parts[3],parts[4]);
    if(index<0||!meta)continue;
    let text=plainText(row.excerpt.rendered).replace(/Read more.*$/i,'').trim().replace(/\[?…\]?$/,'').trim();
    if(text.startsWith(title))text=text.slice(title.length).trim();
    if(text.length<20)continue;
    const record=editions.get(meta.from)||meta;
    if(!record.values[index])record.values[index]=shortForecast(text);
    editions.set(meta.from,record);
  }
  return [...editions.values()].filter(record=>record.values.every(Boolean));
}
let monthlyBusy=false,monthlyStarted=0;
async function refreshMonthly(force=false){
  if(monthlyBusy||document.hidden||showing!=='columns'||!modal.open)return;
  const elapsed=Date.now()-monthlyStarted;
  const retry=Object.values(monthlyFeeds).some(f=>f.status==='failed');
  if(!force&&monthlyStarted&&elapsed>=0&&elapsed<(retry?600000:1800000))return;
  monthlyStarted=Date.now();
  monthlyBusy=true;
  for(const feed of Object.values(monthlyFeeds))feed.status='pending';
  renderMonthly();
  try{
    await Promise.all(Object.keys(MONTHLY_SOURCES).map(async kind=>{
      await loadEdition(kind,MONTHLY_SOURCES,monthlyFeeds);
      renderMonthly();
    }));
  }finally{
    monthlyBusy=false;
    renderMonthly();
  }
}

// Original topic notes for specific print periods. Each has a source, a closing
// date and an evergreen index. Never roll a previous edition into a new one.
const localColumns={
  so:{
    name:'蘇民峰',period:'月運',source:'蘇民峰官網',checked:'2026-12-20',from:'2026-12-07',to:'2027-01-05',
    url:'https://www.masterso.com/life/life12.php',
    extra:['每月風水貼士','https://www.masterso.com/fungshai/fungshai2.php'],
    intro:'今期講年尾工作節奏、進修同生意機會。',
    notes:[
      '月初稍為清閒，其後工作轉忙。講嘢慢一拍，減少誤會。',
      '適合規劃進修，亦可以諗吓下一步想點變。',
      '留意公司內部空缺，主動爭取晉升機會。',
      '人緣幫到工作，可以借機爭取更大嘅發揮空間。',
      '趁年尾檢視進修同投資計劃，諗清楚先作決定。',
      '做生意或者自僱嘅話，可以多留意新客源。',
      '收入係今期重點，接單工作可以主動爭取生意。',
      '有心進修，先預留時間，免得假期打亂安排。',
      '上半月工作量可能突然增加，付出亦有機會帶嚟回報。',
      '工作再度忙起嚟，自僱人士留意增加收入嘅機會。',
      '假期將近，先睇吓原定嘅學習計劃仲配唔配合到。',
      '桃花帶旺人緣，同人合作亦可能比之前順利。'
    ]
  },
  yang:{
    name:'雨揚老師',period:'週運',source:'TVBS 女人我最大',checked:'2026-12-20',from:'2026-12-20',to:'2026-12-26',
    url:'https://woman.tvbs.com.tw/constellation/69076',
    index:'https://woman.tvbs.com.tw/constellation/fortune/page/1',
    intro:'今期整體運勢排頭三位嘅生肖係馬、鼠同狗。',
    ratings:['545','222','544','344','333','233','555','222','433','333','545','343']
  },
  mak:{
    name:'麥玲玲',period:'年運',source:'新假期',checked:'2026-12-20',from:'2026-12-18',to:'2027-12-31',
    title:'2027 羊年',url:'https://www.weekendhk.com/tag/麥玲玲/',
    intro:'羊年十二生肖前瞻，睇工作機遇、人際關係同感情。',
    notes:[
      '人際上有助力，感情方面要花時間認識對方。',
      '管理工作可以發揮所長，遇到變化先穩住步伐。',
      '工作權責有望增加，亦多咗結識新朋友嘅機會。',
      '可留意管理崗位嘅機會，出門在外要保持冷靜。',
      '遇事有幾方面嘅支援，少捲入口舌，多關心親友。',
      '外出有望拓闊發展空間，出發前記得做足準備。',
      '留意升職加薪機會，感情方面要顧及彼此界線。',
      '有機會展現才華，記得多同身邊人交流。',
      '外地發展同新戀情都值得留意。',
      '學業同事業都有機會，忙碌之餘記得關心長輩。',
      '開頭要多花心力，之後漸順。金錢同人情宜分清楚。',
      '工作有望得到前輩提攜，簽文件之前要仔細核對。'
    ]
  },
  meng:{
    name:'小孟老師',period:'月運',source:'TVBS 女人我最大',checked:'2026-12-20',from:'2026-12-01',to:'2026-12-31',
    title:'2026 年 12 月',url:'https://woman.tvbs.com.tw/constellation/68794',
    index:'https://woman.tvbs.com.tw/constellation/horoscopes/page/1',
    intro:'今期揀咗職場重點，完整月運亦有感情同理財分析。',
    notes:[
      '工作限制一時較多，先做好手頭上嘅事，轉工決定可以慢慢諗。',
      '上司同同事較願意聽你嘅意見，開會可以分享新諗法。',
      '有同事願意幫手，先同團隊傾清楚想法再推行新計劃。',
      '上司要求高，將手頭任務逐樣做好，慢慢建立信心。',
      '同事遇到難題容易搵你幫手，記得預留時間做自己嘅工作。',
      '做事有衝勁，同人商量時留多啲餘地。',
      '動力不足嘅時候，先定一個容易完成嘅小目標。',
      '工作缺乏新鮮感，可以由簡單嘅短期任務做起，搵返成就感。',
      '有利進修學新技能，想轉工可以留意外資公司或者海外職位。',
      '合作時有分歧，分工之前預多啲時間傾清楚各自嘅想法。',
      '搵工可以問吓朋友同舊同事，可能會收到合適嘅職位消息。',
      '工作量增加，要識得分擔，畀自己時間休息。'
    ]
  },
  tang:{
    name:'唐綺陽',period:'週運',source:'TVBS 女人我最大',checked:'2026-12-20',from:'2026-12-14',to:'2026-12-20',
    url:'https://woman.tvbs.com.tw/constellation/69070',
    index:'https://woman.tvbs.com.tw/master/jesse/page/1',
    intro:'今期逐個星座睇工作方向同感情相處。',
    notes:[
      '先諗清楚自己想向邊個方向發展，感情方面可以主動啲。',
      '工作同預期有落差，先搵出原因。相處時留返啲空間。',
      '重要工作親自跟進，傾感情時語氣可以放柔啲。',
      '身邊環境容易影響工作狀態，約會安排留啲彈性。',
      '做決定前聽吓自己嘅感受，感情上實際啲。',
      '時機未到可以先休息，相處要畀大家時間磨合。',
      '職場有機會更上一層樓，感情上亦容易受人注意。',
      '有人願意伸出援手，柔和嘅態度對工作同桃花都有利。',
      '臨時幫人解圍可以發揮所長，陪伴亦可能帶嚟新感情。',
      '先補足未熟手嘅部分，感情上用行動表達心意。',
      '獨立處理工作較順手，家人意見可能影響感情決定。',
      '遇到僵局可以先放一放，唔使事事堅持自己嘅做法。'
    ]
  }
};
// Keep the previous published edition available only on its stated dates.
const pastColumns={yang:[{
    name:'雨揚老師',period:'週運',source:'TVBS 女人我最大',checked:'2026-12-20',from:'2026-12-13',to:'2026-12-19',
    url:'https://woman.tvbs.com.tw/constellation/68934',
    index:'https://woman.tvbs.com.tw/constellation/fortune/page/1',
    intro:'今期整體運勢排頭三位嘅生肖係牛、蛇同猴。',
    ratings:['222','555','233','344','534','555','222','433','545','432','434','444']
  }]};
function columnOn(id,date){
  return pastColumns[id]?.find(c=>date>=c.from&&date<=c.to)||localColumns[id];
}
function columnRange(c){
  const md=date=>Number(date.slice(5,7))+' 月 '+Number(date.slice(8))+' 日';
  if(c.title)return c.title;
  if(c.from.slice(0,7)===c.to.slice(0,7))return md(c.from)+'至 '+Number(c.to.slice(8))+' 日';
  return md(c.from)+'至'+(c.from.slice(0,4)===c.to.slice(0,4)?'':'翌年 ')+md(c.to);
}
function renderFeatured(){
  const box=$('featured');
  box.replaceChildren();
  for(const [id,kind] of [['so','生肖'],['yang','生肖'],['tang','星座']]){
    const c=columnOn(id,key),matched=key>=c.from&&key<=c.to;
    const link=editionLink('',matched?c.url:c.index||c.url);
    link.className='feature master-'+id;
    const info=editionNode('span','','feature-copy');
    info.append(editionNode('strong',c.name+' · '+kind),editionNode('small',matched?columnRange(c):'呢日未有撮要 · 睇原站'));
    const open=editionNode('span',id==='so'?'官網':matched?'原文':'專欄','feature-open');
    open.insertAdjacentHTML('beforeend',icon('arrow'));
    link.replaceChildren(editionNode('span',c.period,'period-tag '+(id==='so'?'monthly':'')),info,open);
    box.append(link);
  }
}
const dailyStarLinks=[
  ['Jessica Adams','https://www.jessicaadams.com/horoscopes/daily-horoscopes/'],
  ['Georgia Nicols','https://www.georgianicols.com/daily/'],
  ['Oscar Cainer','https://www.cainer.com/daily-horoscope/']
];
function columnNote(column,date,index){
  if(date<column.from||date>column.to)return null;
  if(index===null)return column.intro;
  if(column.ratings){
    const [work,love,money]=column.ratings[index];
    return '工作 '+work+'/5　感情 '+love+'/5　財運 '+money+'/5';
  }
  return column.notes[index];
}

// Selections in this dialog live only in its select control. They never modify
// the main reading, a request URL, a link to a publisher, or the public poster.
function selectedColumnIndex(){
  const value=$('columnSign').value;
  return value===''?null:Number(value);
}
function columnPanel(name,period,link,url){
  const section=editionNode('section','','column-panel');
  const head=editionNode('div','','column-head');
  head.append(editionNode('h3',name),editionNode('span',period),editionLink(link,url));
  section.append(head);
  return section;
}
function localPanel(id,index){
  const c=columnOn(id,key),note=columnNote(c,key,index);
  const source=!note?'最新專欄':c.index?'原文':'專欄';
  const box=columnPanel(c.name,c.period,source,note?c.url:c.index||c.url);
  if(note){
    const md=date=>Number(date.slice(5,7))+'月'+Number(date.slice(8))+'日';
    const period=c.title||(c.from.slice(0,7)===c.to.slice(0,7)?md(c.from)+'至'+Number(c.to.slice(8))+'日':
      c.from.slice(0,4)+'年'+md(c.from)+'至'+c.to.slice(0,4)+'年'+md(c.to));
    const byline=editionNode('small','','column-byline');
    byline.append(editionNode('span',period),editionNode('span',c.source),
      editionNode('span',c.ratings?'原站評分':'本站撮要'));
    if(c.checked)byline.append(editionNode('span',c.checked+' 核對'));
    box.append(byline,editionNode('p',note));
  }else{
    const reason=key>c.to?'上期已完結':'所選日期未有收錄';
    box.append(editionNode('small',c.source+' · '+reason+'，請到原站睇最新一期。'));
  }
  if(c.extra)box.append(editionLink(...c.extra));
  if(id==='mak'&&note){
    const articles=editionNode('details','','yearly-links');
    articles.append(editionNode('summary','睇《新假期》四篇原文'));
    for(const [group,number] of [['鼠牛虎',3526500],['兔龍蛇',3526537],['馬羊猴',3526377],['雞狗豬',3526524]]){
      articles.append(editionLink(group,'https://www.weekendhk.com/星座運程/麥玲玲-2027羊年生肖運程-屬'+group+'-'+number+'/'));
    }
    box.append(articles);
  }
  return box;
}
function monthlyPanel(id,index){
  const source=MONTHLY_SOURCES[id],feed=monthlyFeeds[id];
  const row=editionFor(feed.records,key);
  const panel=columnPanel(source.name,'月運',row?.url?'原文':'專欄',row?.url||source.home);
  const date=key.slice(0,4)+' 年 '+Number(key.slice(5,7))+' 月';
  if(!row){
    const message=feed.status==='pending'?'向原站查閱中…':feed.status==='failed'?'暫時連唔到原站。':date+' 未有齊全資料。';
    panel.append(editionNode('small',source.byline+' · '+message));
    return panel;
  }
  const isWofs=id==='wofs';
  panel.append(editionNode('small',date+' · '+source.byline+(feed.success?' · '+stampWhen(feed.success)+' 查閱':'')));
  if(index===null){
    panel.append(editionNode('p',isWofs?'揀生肖睇英文月運標題。':'揀星座睇英文月運節錄。','column-empty'));
  }else{
    const {quote,topics}=row.values[index];
    const excerpt=editionNode('p',quote,'column-quote');
    excerpt.lang='en';
    panel.append(excerpt);
    panel.append(editionNode('small',(isWofs?'英文標題':'英文節錄')+(topics.length?' · 主題　'+topics.join('、'):'')));
  }
  if(feed.status==='failed')panel.append(editionNode('small','更新失敗，顯示上次取得嘅同月資料。'));
  return panel;
}
function renderMonthly(){
  if(showing!=='columns'||!modal.open)return;
  const ids=$('columnSign').dataset.kind==='star'?['susan','sally']:['wofs'];
  const index=selectedColumnIndex();
  for(const id of ids)$('slot-'+id).replaceChildren(monthlyPanel(id,index));
  $('reloadMonthly').disabled=monthlyBusy;
  const states=ids.map(id=>monthlyFeeds[id]);
  const time=Math.max(...states.map(f=>f.checked));
  put('columnStatus',monthlyBusy?'查閱緊月運…':time?'上次查閱 '+stampWhen(time):'');
}
function renderDailyPanels(){
  if(showing!=='columns'||!modal.open)return;
  const stars=$('columnSign').dataset.kind==='star',index=selectedColumnIndex();
  const daily=stars?['chinese','star']:['zodiac'];
  $('columnDaily').replaceChildren(...daily.map(id=>previewBlock(id,index)));
}
function renderColumns(){
  const stars=$('columnSign').dataset.kind==='star',index=selectedColumnIndex();
  put('columnDate',key.replaceAll('-',' / '));
  const list=$('columnList');
  list.replaceChildren();
  if(stars){
    list.append(localPanel('tang',index),localPanel('meng',index));
  }else{
    list.append(localPanel('so',index),localPanel('yang',index),localPanel('mak',index));
  }
  for(const id of stars?['susan','sally']:['wofs']){
    const slot=document.createElement('div');
    slot.id='slot-'+id;
    list.append(slot);
  }
  if(!stars){
    const lee=columnPanel('李居明','風水','影片','https://www.likuiming.com/FM/view/wdGDgH2KqH');
    lee.append(editionNode('small','李居明多媒體平台 · 粵語及國語'),editionNode('p','2026 丙午年風水展，講解九宮同六合。'));
    list.append(lee);
  }
  renderMonthly();
  renderDailyPanels();
}
function showColumns(kind){
  const stars=kind==='star';
  openDialog('columns',stars?'星座名家':'生肖風水',
    '<div class="column-picker"><div><small>日曆所選日期</small><strong id="columnDate"></strong></div>'+
    '<span class="select"><select id="columnSign" autocomplete="off"></select></span></div>'+
    '<p class="column-hint">揀一個'+(stars?'星座':'生肖')+'，就可以對照各家運程。唔使填生日。</p>'+
    '<div id="columnList"></div>'+
    '<div class="column-tools"><small id="columnStatus" role="status"></small>'+
    '<button id="reloadMonthly" class="text-action">'+icon('reset')+'更新網上月運</button></div>'+
    '<h3>每日'+(stars?'星座':'生肖')+'運程</h3><div class="expert" id="columnDaily"></div>'+
    '<div id="columnLinks"></div><p class="hint column-hint">中文週運、月運同年運按標示期數人手整理，轉期後請到原站查閱。網上月運會一併查閱 WOFS、Astrology Zone 同 Sally Kirkman，喺本機配對。原站會收到 IP 地址，查詢同連結唔附帶個人選擇。運程只供娛樂。</p>');
  const picker=$('columnSign');
  picker.dataset.kind=kind;
  const label=stars?'揀星座':'揀生肖';
  picker.setAttribute('aria-label',label);
  picker.add(new Option(label,''));
  const names=stars?SIGNS.map(s=>s[0]+'座'):Array.from(ANIMALS,name=>'屬'+name);
  names.forEach((name,i)=>picker.add(new Option(name,String(i))));
  picker.value=String(personal[kind]??'');
  picker.onchange=renderColumns;
  if(stars){
    const links=$('columnLinks');
    links.append(editionNode('h3','其他每日專欄 · 英文'));
    for(const [name,url] of dailyStarLinks)links.append(editionLink(name,url));
  }
  $('reloadMonthly').onclick=()=>refreshMonthly(true);
  renderColumns();
  refreshMonthly();
}
