'use strict';
// Public, all-sign feeds only. These URLs never depend on the user's selection.
const FORECAST_SOURCES={
  zodiac:{
    name:'Geomancy.Net',home:'https://daily.geomancy.net/',
    url:'https://daily.geomancy.net/',parse:parseGeomancy
  },
  chinese:{
    name:'Astrology.com.au',home:'https://astrology.com.au/zh-TW/horoscopes/daily-horoscopes',
    // The same public page contains a date and all twelve daily previews.
    // The fixed first page is independent of the reader's actual sign.
    url:'https://astrology.com.au/zh-TW/horoscopes/daily-horoscopes/aries',
    parse:parseChineseStars
  },
  star:{
    name:'The AstroTwins',home:'https://astrostyle.com/horoscopes/daily/',
    url:'https://astrostyle.com/wp-json/wp/v2/as_dailies_post_type?per_page=8&_fields=date,date_gmt,link,title,author,content',
    parse:parseAstro
  },
  almanac:{
    name:'Daniel Hanna',home:'https://www.fengshuiweb.co.uk/blog/tongshudailyalmanac/',
    url:'https://www.fengshuiweb.co.uk/wp-json/wp/v2/posts?categories=31&per_page=8&_fields=date,date_gmt,link,title,author',
    parse:parseTongShu
  }
};
const SIGN_NAMES='Aries Taurus Gemini Cancer Leo Virgo Libra Scorpio Sagittarius Capricorn Aquarius Pisces'.split(' ');
const ZODIAC_NAMES='Rat Ox Tiger Rabbit Dragon Snake Horse Ram Monkey Rooster Dog Pig'.split(' ');
const GRADES={Best:'大吉',Good:'較順',Average:'平穩',Bad:'宜留神',Worst:'宜格外留神'};
const MONTH_NAMES='January February March April May June July August September October November December'.split(' ');

// Never mount external HTML, images or scripts. All output is rendered as text.
function plainText(html){
  const names={amp:'&',lt:'<',gt:'>',apos:"'",quot:'"',nbsp:' ',ndash:'–',mdash:'—',
    hellip:'…',rsquo:'’',lsquo:'‘',rdquo:'”',ldquo:'“'};
  return html.replace(/<script\b[^>]*>[\s\S]*?<\/script>|<style\b[^>]*>[\s\S]*?<\/style>|<!--[\s\S]*?-->/gi,' ')
    .replace(/<[^>]*>/g,' ')
    .replace(/&(#x[a-f0-9]+|#\d+|[a-z]+);/gi,(entity,token)=>{
      if(token[0]!=='#')return Object.hasOwn(names,token)?names[token]:entity;
      const n=Number(token.slice(1).replace(/^x/i,'0x'));
      return n>0&&n<=0x10ffff?String.fromCodePoint(n):'';
    }).replace(/\s+([.,!?;])/g,'$1').replace(/\s+/g,' ').trim();
}
function sourceDate(year,month,day){
  const mm=MONTH_NAMES.findIndex(name=>name===month||name.slice(0,3)===month)+1;
  if(!mm||year<1901||year>2100||!day)return '';
  const date=toKey(year,mm,Number(day));
  return utcDate(date).toISOString().slice(0,10)===date?date:'';
}
function parseGeomancy(raw){
  const text=plainText(raw);
  const heading=/\b(\d{1,2}) ([A-Z][a-z]{2}) (20\d{2}) \(Lunar: [^)]+\)\s*-\s*Information/.exec(text);
  if(!heading)return [];
  const date=sourceDate(+heading[3],heading[2],heading[1]);
  const start=text.lastIndexOf('Daily Horoscope & Ba Zi Feng Shui Forecast',heading.index);
  if(!date||start<0)return [];
  const readings=new Map();
  for(const [,name,grade] of text.slice(start,heading.index).matchAll(/\b([A-Z][a-z]+) (Best|Good|Average|Bad|Worst)\b/g)){
    if(!ZODIAC_NAMES.includes(name))continue;
    if(readings.has(name)&&readings.get(name)!==grade)return [];
    readings.set(name,grade);
  }
  if(readings.size!==12)return [];
  return [{from:date,to:date,url:FORECAST_SOURCES.zodiac.home,values:ZODIAC_NAMES.map(name=>readings.get(name))}];
}
function parseChineseStars(raw){
  const match=raw.match(/<p\b[^>]*\bclass="[^"]*\bastro-daily-date\b[^"]*"[^>]*>\s*(\d{1,2}) ([A-Za-z]+) (20\d{2})\s*<\/p>/i);
  if(!match)return [];
  const date=sourceDate(+match[3],match[2],+match[1]);
  const title=plainText(raw.match(/<title\b[^>]*>([^<]*)<\/title>/i)?.[1]||'');
  const stamp=title.match(/(20\d\d)\s*年\s*(\d{1,2})\s*月\s*(\d{1,2})\s*日/);
  if(!date||!stamp||date!==toKey(+stamp[1],+stamp[2],+stamp[3]))return [];
  const parts=new Map();
  for(const [,name,paragraph] of raw.matchAll(/<div\b[^>]*\bid="day_([a-z]+)"[^>]*>\s*<h3\b[^>]*>[\s\S]{0,800}?<\/h3>\s*<p\b[^>]*>([\s\S]{1,800}?)<\/p>/gi)){
    const text=plainText(paragraph);
    if(!/[\u3400-\u9fff]/.test(text)||text.length>160)continue;
    // Prefer a complete sentence when the site's own preview ends mid-sentence.
    const lastStop=Math.max(text.lastIndexOf('。'),text.lastIndexOf('！'),text.lastIndexOf('？'));
    parts.set(name,lastStop>=12&&text.endsWith('…')?text.slice(0,lastStop+1):text);
  }
  const values=SIGN_NAMES.map(sign=>parts.get(sign.toLowerCase()));
  if(!values.every(Boolean))return [];
  return [{from:date,to:date,url:FORECAST_SOURCES.chinese.home,values}];
}
function remoteRows(raw,limit=12){
  const rows=JSON.parse(raw);
  return Array.isArray(rows)?rows.filter(r=>r&&typeof r.title?.rendered==='string'&&
    typeof r.link==='string'&&/^\d{4}-\d{2}-\d{2}T\d\d:\d\d:\d\d$/.test(r.date||'')&&
    Number.isFinite(Date.parse(r.date_gmt+'Z'))).slice(0,limit):[];
}
// Keep a brief excerpt and topic labels. The full article stays at the publisher.
function shortForecast(value){
  const topics=[
    ['工作',/\b(career|job|business|office|coworkers?|boss|workplace|colleagues?|professional)\b/i],
    ['感情',/\b(romance|romantic|dating|partner|lover|love life|crush|flirting|sweetheart|attraction)\b/i],
    ['家庭',/\b(home|family|relatives?|parents?|siblings?|household|domestic)\b/i],
    ['財務',/\b(budget|savings?|spending|cash|money|income|financial|investments?)\b/i],
    ['人際',/\b(friends?|friendship|social|allies|group|crew|community|networking)\b/i],
    ['溝通',/\b(communication|conversation|discuss|discussions?|messages?|talk|speak|listening|dialogue)\b/i],
    ['合作',/\b(team|collaboration|collaborate|together|partnership|cooperation|duo)\b/i],
    ['出行',/\b(travel|vacation|trip|adventure|journey|overseas)\b/i],
    ['創意',/\b(creative|artistic|creativity|imagination|inspiration|ideas?)\b/i],
    ['休息',/\b(rest|sleep|recharge|relax|downtime|self-care|unwind|breather)\b/i],
    ['直覺',/\b(intuition|instincts?|gut|intuitive)\b/i],
    ['目標',/\b(goals?|ambition|plans?|growth|opportunity|strategy|focus|priorities)\b/i],
    ['私人空間',/\b(personal space|breathing room|independence|alone time|solo|need space)\b/i]
  ].map(([label,re])=>[label,value.search(re)]).filter(([,index])=>index>=0)
    .sort((a,b)=>a[1]-b[1]).slice(0,2).map(([label])=>label);
  const sentences=value.match(/[^.!?]+[.!?][”’"]?/g)||[];
  const full=sentences.slice(0,5).map(s=>s.trim()).find(s=>s.length>=42&&s.length<=145&&!s.endsWith('?')&&/\b(you|your|might|may|could|should|can)\b/i.test(s));
  if(full)return {quote:full,topics};
  const excerpt=value.slice(0,145);
  const ends=Array.from(excerpt.matchAll(/[.!?](?:[”"’])?(?=\s|$)/g),m=>m.index+m[0].length);
  const end=ends.find(n=>n>=55)||ends.pop();
  const quote=end?excerpt.slice(0,end):excerpt.replace(/\s+\S*$/,'')+'…';
  return {quote,topics};
}
function parseAstro(raw){
  const records=[];
  for(const row of remoteRows(raw)){
    if(row.author!==1319||!/^https:\/\/astrostyle\.com\/daily-horoscope\/[a-z0-9-]+\/?$/.test(row.link))continue;
    const title=plainText(row.title.rendered);
    if(!/^Daily Horoscopes? for /.test(title)||typeof row.content?.rendered!=='string')continue;
    const dates=[...title.matchAll(/\b([A-Z][a-z]+) (\d{1,2})(?:st|nd|rd|th)?\b/g)];
    const from=row.date.slice(0,10),year=+from.slice(0,4);
    if(dates.length<1||dates.length>2||sourceDate(year,dates[0][1],dates[0][2])!==from)continue;
    const to=dates.length===2?shiftDay(from,1):from;
    const last=dates[dates.length-1];
    if(sourceDate(+to.slice(0,4),last[1],last[2])!==to||!title.includes(to.slice(0,4)))continue;
    const signs=new Map();
    for(const [,section,paragraph] of row.content.rendered.matchAll(/<h3\b[^>]*>([\s\S]*?)<\/h3>\s*<p\b[^>]*>([\s\S]*?)<\/p>/gi)){
      const name=plainText(section).split(' ')[0],text=plainText(paragraph);
      if(SIGN_NAMES.includes(name)&&text.length>=15)signs.set(name,shortForecast(text));
    }
    if(signs.size===12)records.push({from,to,url:row.link,published:Date.parse(row.date_gmt+'Z'),
      values:SIGN_NAMES.map(name=>signs.get(name))});
  }
  return records;
}
// The UK column often publishes in advance and covers several days per edition.
function parseTongShu(raw){
  const records=[];
  for(const row of remoteRows(raw)){
    if(row.author!==3||!/^https:\/\/www\.fengshuiweb\.co\.uk\/tong-shu-almanac-for-[a-z0-9-]+\/?$/.test(row.link))continue;
    const title=plainText(row.title.rendered);
    if(!/^Tong Shu Almanac for /.test(title))continue;
    const range=title.replace(/^Tong Shu Almanac for /,'').split(/\s*(?:–|—|-| to | & )\s*/i);
    const parts=range.map(s=>s.match(/^\s*(?:[A-Za-z]+,?\s+)?(\d{1,2})(?:st|nd|rd|th)?(?: ([A-Za-z]+))?(?:,? (20\d{2}))?\s*$/i));
    if(parts.length>2||parts.includes(null))continue;
    const [first]=parts,last=parts[parts.length-1];
    if(!last[2]||!last[3])continue;
    const to=sourceDate(+last[3],last[2],last[1]);
    const year=+first[3]||(+last[3]-(first[2]==='December'&&last[2]==='January'?1:0));
    const from=sourceDate(year,first[2]||last[2],first[1]);
    if(from&&to&&from<=to&&to<=shiftDay(from,7)){
      records.push({from,to,url:row.link,published:Date.parse(row.date_gmt+'Z')});
    }
  }
  return records;
}
function editionFor(records,date){
  return records.find(r=>r.from<=date&&r.to>=date)||null;
}

function newFeed(){
  return {records:[],status:'pending',checked:0,success:0};
}
const feeds=Object.fromEntries(Object.keys(FORECAST_SOURCES).map(kind=>[kind,newFeed()]));
let refreshStarted=0,refreshDay='',refreshNewYork='',refreshActive=false;
async function loadEdition(kind,sources=FORECAST_SOURCES,states=feeds){
  const feed=states[kind],source=sources[kind];
  const abort=new AbortController(),timeout=setTimeout(()=>abort.abort(),12000);
  try{
    const response=await fetch(source.url,{credentials:'omit',cache:'no-store',referrerPolicy:'no-referrer',
      redirect:'error',signal:abort.signal});
    if(!response.ok)throw Error('Unavailable');
    const text=await response.text();
    if(text.length>1500000)throw Error('Unexpected size');
    const records=source.parse(text);
    if(!records.length)throw Error('Unrecognised response');
    feed.records=records;
    feed.status='ok';
    feed.success=Date.now();
  }catch{
    // A previous successful response stays in memory for the same edition only.
    feed.status='failed';
  }finally{
    clearTimeout(timeout);
    feed.checked=Date.now();
  }
}
async function refreshEditions(force=false){
  if(refreshActive||document.hidden)return;
  const hk=hongKong().key,ny=localClock('America/New_York');
  const elapsed=Date.now()-refreshStarted;
  // Astrostyle normally publishes just after 00:01 in New York.
  const newUsEdition=ny.time>='00:03'&&refreshNewYork!==ny.key;
  const retry=Object.values(feeds).some(f=>f.status==='failed')||
    !editionFor(feeds.zodiac.records,hk)||!editionFor(feeds.star.records,ny.key);
  if(!force&&refreshDay===hk&&!newUsEdition&&elapsed>=0&&elapsed<(retry?600000:1800000))return;
  refreshDay=hk;
  if(ny.time>='00:03')refreshNewYork=ny.key;
  refreshActive=true;
  refreshStarted=Date.now();
  for(const feed of Object.values(feeds))feed.status='pending';
  showEditions();
  try{
    await Promise.all(Object.keys(feeds).map(async kind=>{
      await loadEdition(kind);
      showEditions();
    }));
  }finally{
    refreshActive=false;
    showEditions();
  }
}
