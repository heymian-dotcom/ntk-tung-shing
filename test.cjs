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
