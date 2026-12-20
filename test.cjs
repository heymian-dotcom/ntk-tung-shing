const {Solar}=require('./docs/lunar');
const fs=require('node:fs');
const assert=require('node:assert/strict');
const vm=require('node:vm');
const {dayData,birthdaySign,hongKong,shiftDay,workTip,readingFor,highlights}=vm.runInNewContext(fs.readFileSync('docs/calendar.js','utf8')+'\n({dayData,birthdaySign,hongKong,shiftDay,workTip,readingFor,highlights})',{Solar});
assert.equal(hongKong(new Date('2026-12-18T15:59:59Z')).key,'2026-12-18');
assert.equal(hongKong(new Date('2026-12-18T16:00:00Z')).key,'2026-12-19');
assert.equal(hongKong(new Date('2026-12-18T16:00:00Z')).time,'00:00');
assert.equal(shiftDay('2024-03-01',-1),'2024-02-29');
assert.equal(shiftDay('2026-12-31',1),'2027-01-01');
assert.equal(dayData('2026-12-18').lunar,'農曆十一月初十');
assert.equal(dayData('2025-07-25').lunar,'農曆閏六月初一');
assert.equal(dayData('2026-02-17').lunar,'農曆正月初一');
assert.equal(dayData('2026-12-22').term,'冬至');
assert.equal(birthdaySign(2026,2,16,'2026-02-18'),5);
assert.equal(birthdaySign(2026,2,17,'2026-02-18'),6);
assert.throws(()=>birthdaySign(2026,2,19,'2026-02-18'));
assert.throws(()=>birthdaySign(2026,2,29,'2026-03-02'));
assert.throws(()=>birthdaySign('',1,10,'2026-03-02'));
assert.equal(birthdaySign(2000,2,29,'2026-02-18'),4);
for(const day of ['1901-01-01','1950-02-17','1990-11-07','2025-07-25','2099-12-31','2100-12-31']){
 assert.ok(workTip(dayData(day)));
}
let prev,terms=[];
for(let i=0;i<365;i++){
 const key=shiftDay('2026-01-01',i);
 const data=dayData(key);
 assert.ok(workTip(data));
 assert.ok(highlights(data.yi).length);
 assert.ok(highlights(data.ji).length);
 for(let sign=0;sign<12;sign++){
   const reading=readingFor(sign,data);
   assert.ok(Object.values(reading).every(Boolean));
   if(Math.abs(data.branch-sign)===6)assert.equal(reading.heading,'相沖日');
 }
 assert.equal(data.hours.length,13);
 if(prev)assert.equal(prev.god,data.hours[0].god);
 prev=data.hours[12];
 if(data.term)terms.push([key.slice(5),data.term]);
}
assert.equal(terms.length,24);
console.log(terms.map(([day,term])=>day+term).join(' '));
console.log('PASS boundary dates, time zone, 365 almanacs, 24 terms, 4380 readings and midnight transitions');

// The exporter's sole input should be today's public almanac, even if a
// different date or a personal reading is open.
const sharing=vm.createContext({Solar});
vm.runInContext(fs.readFileSync('docs/calendar.js','utf8')+'\n'+fs.readFileSync('docs/share.js','utf8'),sharing);
sharing.hongKong=()=>({key:'2026-12-18'});
const poster=sharing.publicAlmanac();
assert.deepEqual(Object.keys(poster).sort(),['today','year','month','day','weekday','lunar','ganzhi','yi','ji','officer','wealth','joy','tip'].sort());
assert.equal(poster.today,'2026-12-18');
for(let sign=0;sign<12;sign++){
  Object.assign(sharing,{selected:sign,key:'1993-10-02',data:dayData('1993-10-02')});
  assert.deepEqual(sharing.publicAlmanac(),poster);
}
console.log('PASS public share content is independent of personal choices');

// Full leap-year coverage for the twelve conventional solar signs.
const {ShouXingUtil,SolarUtil}=require('./docs/lunar');
const astrology=vm.createContext({Solar,ShouXingUtil});
vm.runInContext(fs.readFileSync('docs/calendar.js','utf8')+'\n'+fs.readFileSync('docs/horoscope.js','utf8'),astrology);
const {sunSign,noonMoon,horoscope,hourPillar,pillarNote,birthHourLabel}=astrology;
for(const [month,day,sign] of [[3,20,11],[3,21,0],[12,21,8],[12,22,9],[1,1,9],[2,29,11],[1,20,10]]){
  assert.equal(sunSign(month,day),sign);
}
for(const [month,day] of [[0,1],[13,1],[4,31],[2,30],[1,0],[7,1.5]])assert.throws(()=>sunSign(month,day));
const signs=new Set();
for(let i=0;i<366;i++){
  const [y,m,d]=shiftDay('2024-01-01',i).split('-').map(Number);
  const index=sunSign(m,d);
  assert.equal(SolarUtil.XINGZUO[index],Solar.fromYmd(y,m,d).getXingZuo());
  signs.add(index);
}
assert.equal(signs.size,12);
assert.equal(noonMoon({year:2024,month:4,day:8}).sign,0);
assert.equal(noonMoon({year:2026,month:2,day:17}).sign,10);
const topics=new Set();
for(let i=0;i<365;i++){
  const [year,month,day]=shiftDay('2026-01-01',i).split('-').map(Number);
  const date={year,month,day};
  const all=new Set();
  for(let sign=0;sign<12;sign++){
    const result=horoscope(sign,date);
    for(const value of [result.topic,result.moon,result.job,result.love,result.money,...result.colour])assert.ok(value);
    all.add(result.topic);
    topics.add(result.job);
  }
  assert.equal(all.size,12);
}
assert.equal(topics.size,36);
const hours=vm.runInContext('BIRTH_HOURS',astrology);
assert.equal(hours.length,13);
for(const hour of hours){
  const pillar=hourPillar(2000,2,29,hour);
  assert.equal(pillar.length,2);
  assert.ok(birthHourLabel(hour).includes(pillar[1]+'時'));
  for(let branch=0;branch<12;branch++)assert.ok(pillarNote(pillar,branch));
}
assert.equal(hourPillar(2000,2,29,0),'庚子');
assert.equal(hourPillar(2000,2,29,23),'壬子');
assert.equal(hourPillar(2000,2,29,23),hourPillar(2000,3,1,0));
assert.throws(()=>hourPillar(2000,2,29,24));
console.log('PASS 366 month/day inputs, 4380 daily star readings, all birth hours and both parts of 子時');

// Run with the same source tables as the live app. No network or GPS required.
const live=vm.createContext({Solar,ShouXingUtil});
for(const name of ['tz','cities','geo','sky-data','calendar','horoscope']){
  vm.runInContext(fs.readFileSync('docs/'+name+'.js','utf8'),live);
}
assert.equal(live.placeAt(22.3154,114.2192).name,'牛頭角');
assert.equal(live.placeAt(22.2824,114.158).name,'中環');
assert.equal(live.placeAt(40.7128,-74.006).zone,'America/New_York');
assert.equal(live.placeSearch('東京')[0].zone,'Asia/Tokyo');
assert.equal(live.placeSearch('Ngau Tau Kok')[0].name,'牛頭角');
assert.throws(()=>live.placeAt(91,0));
const instant=new Date('2026-12-18T16:15:37Z');
assert.equal(live.localClock('Asia/Hong_Kong',instant).key,'2026-12-19');
assert.equal(live.localClock('Asia/Tokyo',instant).time,'01:15');
assert.equal(live.localClock('America/New_York',instant).key,'2026-12-18');
assert.equal(live.localClock('America/New_York',instant).time,'11:15');
assert.equal(live.localClock('America/New_York',instant).seconds,'37');
assert.equal(live.localNoon('2026-03-08','America/New_York'),Date.parse('2026-03-08T16:00:00Z'));
assert.equal(live.localNoon('2026-11-01','America/New_York'),Date.parse('2026-11-01T17:00:00Z'));
assert.equal(live.localNoon('2026-11-01','Asia/Kathmandu'),Date.parse('2026-11-01T06:15:00Z'));
assert.equal(vm.runInContext('Object.keys(HKO_TERMS).length',live),8*24);
assert.equal(live.tableDate('2025-07-25'),'農曆閏六月初一');
assert.equal(live.tableDate('2026-12-18'),'農曆十一月初十');
assert.equal(live.dayData('2026-12-22').term,'冬至');
assert.equal(live.dayData('2033-01-01').official,false);
const day=live.dayData('2026-12-18');
for(let h=0;h<24;h++){
  const p=live.hourDetails(day,h);
  const slot=day.hours[Math.floor((h+1)/2)];
  assert.equal(p.name,slot.name);
  assert.equal(p.god,slot.god);
  assert.equal(p.luck,slot.luck);
  assert.ok(live.rightNow(0,p).startsWith(slot.name+'時'));
}
// Independent one-minute JPL Horizons query (#31, Moon, centre 500@399).
const observed=live.moonAt(Date.parse('2026-12-18T09:49:00Z'));
assert.equal(observed.source,'NASA JPL');
assert.ok(Math.abs(observed.longitude-10.4320543)<0.00001);
assert.equal(live.moonAt(Date.parse('1902-01-01T00:00:00Z')).source,'本機曆算');
let prevMoon;
for(let t=Date.UTC(2025,0,1);t<Date.UTC(2033,0,1);t+=3*3600000){
  const result=live.moonAt(t);
  assert.equal(result.source,'NASA JPL');
  assert.ok(result.longitude>=0&&result.longitude<360);
  if(prevMoon){
    const step=(result.longitude-prevMoon.longitude+360)%360;
    assert.ok(step>1&&step<2.2,'continuous geocentric longitude across 360°');
  }
  prevMoon=result;
}
console.log('PASS locations, time zones, DST, HKO tables, 24 hours and JPL Moon samples');
const sample=Date.parse('2026-12-18T09:49:00Z');
const planetPositions=live.planetsAt(sample);
assert.equal(planetPositions.length,3);
for(const [i,value] of [258.5058268,220.7268633,146.9772264].entries()){
  assert.ok(Math.abs(planetPositions[i].longitude-value)<0.00001);
}
assert.equal(live.planetsAt(Date.UTC(1902,0)).length,0);
assert.equal(live.horoscope(0,day,sample).planets.length,3);
console.log('PASS Mercury, Venus and Jupiter against separate Horizons samples');

// Synthetic public editions keep regression tests independent of outside services.
vm.runInContext(fs.readFileSync('docs/forecasts.js','utf8'),live);
const zodiacNames=vm.runInContext('ZODIAC_NAMES',live);
const sunNames=vm.runInContext('SIGN_NAMES',live);
const ratings='Daily Horoscope &amp; Ba Zi Feng Shui Forecast '+
  zodiacNames.map((name,i)=>'<div>'+name+'<br><strong>'+['Good','Average','Bad'][i%3]+'</strong></div>').join(' ')+
  '<h2>18 Dec 2026 (Lunar: 2026, 11 month, 10 day) - Information</h2>';
const grades=live.parseGeomancy(ratings);
assert.equal(grades.length,1);
assert.equal(grades[0].values.length,12);
assert.equal(grades[0].values[1],'Average');
assert.equal(live.editionFor(grades,'2026-12-19'),null);
assert.equal(live.parseGeomancy(ratings.replace('Rat','')).length,0);
assert.equal(live.parseGeomancy(ratings.replace('18 Dec','31 Feb')).length,0);
const chinese='<title>每日運勢：2026年12月18日</title><p class="astro-daily-date">18 December 2026</p>'+
  sunNames.map((name,i)=>'<div id="day_'+name.toLowerCase()+'"><h3>'+name+'</h3><p>測試資料第'+i+'行。<img src="unused"></p></div>').reverse().join('');
assert.equal(live.parseChineseStars(chinese)[0].values[11],'測試資料第11行。');
assert.equal(live.parseChineseStars(chinese.replace('18 December','17 December')).length,0);
assert.equal(live.parseChineseStars(chinese.replace('day_virgo','not_a_sign')).length,0);
const article={
 date:'2026-12-12T00:01:00',date_gmt:'2026-12-12T05:01:00',author:1319,
 title:{rendered:'Daily Horoscopes for Saturday December 12 &#8211; Sunday December 13, 2026'},
 link:'https://astrostyle.com/daily-horoscope/example/',
 content:{rendered:sunNames.map((name,i)=>'<h3 class="sign-bg-heading">'+name+' (sample)</h3><p><div>Sample '+i+' for your career. Try sharing your ideas with friends.</div></p>').join('')}
};
const articles=live.parseAstro(JSON.stringify([article]));
assert.equal(live.editionFor(articles,'2026-12-12').values.length,12);
assert.equal(live.editionFor(articles,'2026-12-13').from,'2026-12-12');
assert.match(articles[0].values[9].quote,/Sample 9/);
assert.equal(articles[0].values[9].topics[0],'工作');
assert.equal(live.editionFor(articles,'2026-12-14'),null);
for(const change of [{author:2},{link:'https://example.com/'},{date:'2026-12-13T00:00:00'},{content:{rendered:'Incomplete'}}]){
 assert.equal(live.parseAstro(JSON.stringify([{...article,...change}])).length,0);
}
const column={
 author:3,date:'2026-12-17T16:00:00',date_gmt:'2026-12-17T16:00:00',
 link:'https://www.fengshuiweb.co.uk/tong-shu-almanac-for-example',
 title:{rendered:'Tong Shu Almanac for Saturday 19th &#8211; Monday 21st December 2026'}
};
const publications=live.parseTongShu(JSON.stringify([column]));
assert.equal(live.editionFor(publications,'2026-12-17'),null);
for(const n of [19,20,21])assert.equal(live.editionFor(publications,'2026-12-'+n).from,'2026-12-19');
const crossing={...column,title:{rendered:'Tong Shu Almanac for Thursday 31st December – Saturday 2nd January 2027'}};
assert.equal(live.parseTongShu(JSON.stringify([crossing]))[0].from,'2026-12-31');
assert.equal(live.parseTongShu(JSON.stringify([{...column,author:99}])).length,0);
assert.equal(live.plainText('a<script>other</script> <img src="unused">b &amp; c'),'a b & c');
console.log('PASS daily and weekend editions, source dates, sign matching and invalid feed rejection');

vm.runInContext(fs.readFileSync('docs/moon.js','utf8'),live);
for(const [instant,label,percent] of [
  ['2024-04-08T18:21:00Z','新月',0],['2026-03-03T11:33:00Z','滿月',100],
  ['2026-12-18T09:49:00Z','盈凸月',null]
]){
  const phase=live.phaseAt(Date.parse(instant));
  assert.equal(phase.label,label);
  if(percent!==null)assert.equal(phase.percent,percent);
  assert.ok(phase.radians>=0&&phase.radians<Math.PI*2);
}
console.log('PASS approximate lunar phases with local and JPL positions');

vm.runInContext(fs.readFileSync('docs/columns.js','utf8'),live);
const columns=vm.runInContext('localColumns',live);
for(const c of Object.values(columns)){
  assert.equal(live.columnNote(c,live.shiftDay(c.from,-1),0),null);
  assert.equal(live.columnNote(c,live.shiftDay(c.to,1),0),null);
  assert.equal(live.columnNote(c,c.from,null),c.intro);
  for(let i=0;i<12;i++)assert.ok(live.columnNote(c,c.to,i));
}
assert.equal(live.columnOn('yang','2026-12-19').url,'https://woman.tvbs.com.tw/constellation/68934');
assert.equal(live.columnOn('yang','2026-12-20').url,'https://woman.tvbs.com.tw/constellation/69076');
assert.equal(live.columnOn('yang','2026-12-26').url,'https://woman.tvbs.com.tw/constellation/69076');
assert.equal(live.columnNote(live.columnOn('yang','2026-12-27'),'2026-12-27',1),null);
assert.match(live.columnNote(live.columnOn('yang','2026-12-20'),'2026-12-20',1),/工作 2\/5/);
assert.match(live.columnNote(live.columnOn('yang','2026-12-18'),'2026-12-18',1),/工作 5\/5/);
assert.ok(live.columnNote(columns.so,'2027-01-05',11));
assert.equal(live.columnNote(columns.so,'2027-01-06',11),null);
const pubDate={date:'2024-01-30T19:00:00',date_gmt:'2024-01-30T11:00:00'};
const animals='RAT OX TIGER RABBIT DRAGON SNAKE HORSE SHEEP MONKEY ROOSTER DOG BOAR'.split(' ');
const feng={...pubDate,author:1,title:{rendered:'Feng Shui Astrology for February 2024'},
  link:'https://www.wofs.com/feng-shui-astrology-for-february-2024/',
  content:{rendered:animals.map((a,i)=>'<h4><img src="ignore"><strong>'+a+' &#8211; </strong> Topic '+i+'<br>1948, 1960</h4>').reverse().join('')}};
const fengRows=live.parseWofs(JSON.stringify([feng]));
assert.equal(live.editionFor(fengRows,'2024-01-31'),null);
assert.equal(live.editionFor(fengRows,'2024-02-29').values[7].quote,'Topic 7');
assert.equal(live.editionFor(fengRows,'2024-03-01'),null);
for(const change of [{author:3},{link:'https://example.com/'},{content:{rendered:feng.content.rendered.replace('BOAR','')}}]){
  assert.equal(live.parseWofs(JSON.stringify([{...feng,...change}])).length,0);
}
for(const source of ['sally','susan']){
  const susan=source==='susan';
  const records=sunNames.map((name,i)=>{
    const title=name+' Horoscope '+(susan?'for ':'')+'February 2024';
    const host=susan?'https://www.astrologyzone.com/forecasts/':'https://sallykirkman.com/';
    return {...pubDate,author:susan?undefined:2,title:{rendered:title},
      link:host+title.toLowerCase().replaceAll(' ','-')+'/',
      excerpt:{rendered:'<p>'+(susan?'':title+' ')+'Example '+i+' for your career and work with friends. <script>ignore()</script> <a>Read more</a></p>'}};
  }).reverse();
  const read=rows=>live.parseMonthlyStars(JSON.stringify(rows),source);
  const months=read([feng,...records]);
  assert.equal(months.length,1);
  assert.equal(live.editionFor(months,'2024-02-01').values[1].quote,'Example 1 for your career and work with friends.');
  assert.equal(live.editionFor(months,'2024-02-29').values[1].topics[0],'工作');
  assert.equal(live.editionFor(months,'2024-03-01'),null);
  assert.equal(read(records.slice(0,11)).length,0);
  for(const change of [{link:'https://example.com/'},{excerpt:{}},{title:{rendered:'Unknown Horoscope February 2024'}}]){
    assert.equal(read([{...records[0],...change},...records.slice(1)]).length,0);
  }
}
console.log('PASS dated Chinese notes, automatic monthly feeds, leap day, links, authors and incomplete editions');

// Location files are unnecessary on the first visit or for local choices.
const nearby=vm.createContext({});
vm.runInContext(fs.readFileSync('docs/geo.js','utf8'),nearby);
assert.equal(nearby.hasCities(),false);
assert.equal(nearby.placeSearch('牛頭角')[0].zone,'Asia/Hong_Kong');
assert.equal(nearby.placeSearch('中環')[0].name,'中環');
assert.equal(nearby.placeSearch('東京').length,0);
assert.equal(nearby.placeSearch('').length,10);
const greeting=sharing.publicGreeting(poster);
assert.ok(greeting.includes('https://heymian-dotcom.github.io/ntk-tung-shing/'));
assert.ok(!/[?#]|生肖|生日|時柱|星座|出生|個人運程/.test(greeting));
console.log('PASS local location choices and public-only greeting');

vm.runInContext(fs.readFileSync('docs/planning.js','utf8'),live);
const actions=vm.runInContext('ACTIVITIES',live);
assert.equal(actions.length,12);
const holiday=live.dayData('2026-12-20');
const plan=(item,hour)=>live.activityPlan(holiday,actions.find(a=>a.label===item),hour);
assert.equal(plan('祈福',12).overall,'宜');
assert.equal(plan('祈福',12).current.grade,'忌');
assert.equal(plan('祈福',12).best.start,15);
assert.equal(plan('祈福',13).current.grade,'宜');
assert.equal(plan('祈福',13).current.luck,'凶');
assert.equal(plan('祈福',15).best.active,true);
assert.equal(plan('開市',12).overall,'忌');
assert.equal(plan('開市',12).best,null);
assert.equal(plan('約會',12).best,null);
assert.equal(plan('簽約',12).hourTerm,'交易');
assert.equal(plan('簽約',12).dayTerm,'立券');
assert.equal(plan('祈福',null).current,null);
assert.equal(live.activityGrade({yi:['無'],ji:[]},'開市'),'未列明');
assert.equal(live.activityGrade({yi:['開市'],ji:['諸事不宜']},'開市'),'忌');
assert.equal(live.activityGrade({yi:['嫁娶','餘事勿取'],ji:[]},'嫁娶'),'宜');
assert.equal(live.activityGrade({yi:['嫁娶','餘事勿取'],ji:[]},'開市'),'忌');
for(const d of ['1901-01-01','2024-02-29','2026-12-20','2026-12-31','2027-01-01','2100-12-31']){
  const date=live.dayData(d);
  const parts=live.civilSlots(date);
  assert.equal(parts.length,13);
  assert.equal(live.slotRange(parts[0]),'00:00–01:00');
  assert.equal(live.slotRange(parts[12]),'23:00–24:00');
  for(let h=0;h<24;h++){
    const actual=live.hourDetails(date,h);
    for(const activity of actions){
      const {overall,current,best,slots}=live.activityPlan(date,activity,h);
      assert.equal(slots.filter(s=>s.active).length,1);
      assert.equal(current.luck,actual.luck);
      assert.equal(current.name,actual.name);
      assert.ok(current.start<=h&&current.end>h);
      if(best){
        assert.notEqual(overall,'忌');
        assert.ok(best.end>h);
        assert.equal(best.luck,'吉');
        assert.equal(best.grade,'宜');
        assert.ok(!slots.some(s=>s.end>h&&s.start<best.start&&s.luck==='吉'&&s.grade==='宜'));
      }
    }
  }
}
console.log('PASS 12 activities, same-day conflicts, elapsed slots and both halves of 子時');
for(const kind of ['star','zodiac']){
  for(let i=0;i<12;i++){
    const days=live.outlook(kind,i,'2026-12-30','Asia/Hong_Kong');
    assert.equal(days.length,7);
    assert.equal(days.at(-1).key,'2027-01-05');
    for(const result of days)assert.ok(result.heading&&result.job&&result.people&&result.money);
    const notes=live.officeNotes(kind,i,holiday,kind==='star'?live.horoscope(i,holiday):live.readingFor(i,holiday));
    assert.ok(notes.lunch&&notes.colour[0]);
  }
  assert.equal(live.outlook(kind,2,'2100-12-30','Asia/Tokyo').length,2);
}
console.log('PASS workday notes, all 24 signs and seven-day outlook at year boundary');
vm.runInContext(fs.readFileSync('docs/weather.js','utf8'),live);
const clock=Date.parse('2026-12-20T12:15:00+08:00');
const sampleWx={temperature:{recordTime:'2026-12-20T12:00:00+08:00',data:[
  {place:'觀塘',value:15,unit:'C'},{place:'香港天文台',value:13,unit:'C'}]}};
assert.equal(live.readObservations(sampleWx,clock).temperature,13);
assert.equal(live.readObservations(sampleWx,clock).kwunTong,15);
assert.equal(live.readObservations(sampleWx,clock+7200000),null);
assert.equal(live.readObservations({},clock),null);
const cold={code:'WCOLD',actionCode:'ISSUE',name:'寒冷天氣警告'};
const red={name:'紅色暴雨警告信號',code:'WRAINR',actionCode:'REISSUE'};
const warnings=live.readWarnings({cold,red,expired:{...cold,expireTime:'2026-12-19T10:00:00+08:00'},done:{...red,actionCode:'CANCEL'}},clock);
assert.equal(warnings.length,2);
assert.equal(warnings[0].code,'WRAINR');
assert.equal(live.readWarnings({},clock).length,0);
assert.equal(live.readWarnings({unknown:42},clock),null);
assert.equal(live.readForecast({updateTime:'2026-12-10T10:00:00+08:00',forecastDesc:'x',forecastPeriod:'y'},clock),null);
console.log('PASS Hong Kong weather freshness, temperatures, invalid, expired and cancelled warnings');
