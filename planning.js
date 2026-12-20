'use strict';
// Modern activities are editorial analogies. Keep the terms printed by the
// calendar visible, especially where day and hour use different vocabularies.
const ACTIVITIES=[
  {label:'祈福'},{label:'出行'},{label:'開市'},{label:'嫁娶'},
  {label:'開會',day:'會親友',hour:'見貴'},
  {label:'見客',day:'交易',hour:'見貴'},
  {label:'簽約',day:'立券',hour:'交易'},
  {label:'求財',day:'納財',hour:'求財'},
  {label:'約會',day:'會親友',hour:null},
  {label:'搬屋',day:'移徙',hour:'移徙'},
  {label:'入宅'},{label:'動土'}
];
function activityGrade(row,term){
  if(row.ji.includes('諸事不宜')||row.yi.includes('諸事不宜'))return '忌';
  if(term&&row.ji.includes(term))return '忌';
  if(term&&row.yi.includes(term))return '宜';
  if(row.yi.includes('餘事勿取')||row.ji.includes('餘事勿取'))return '忌';
  return '未列明';
}
// 00–01 and 23–24 refer to distinct 子時. Never carry a recommendation
// across midnight into another date, or show a finished slot as upcoming.
const slotCache=new Map();
function civilSlots(date){
  const k=toKey(date.year,date.month,date.day);
  if(!slotCache.has(k)){
    const rows=BIRTH_HOURS.map(h=>({
      ...hourDetails(date,h),start:h,end:h===0?1:Math.min(h+2,24)
    }));
    if(slotCache.size>=9)slotCache.delete(slotCache.keys().next().value);
    slotCache.set(k,rows);
  }
  return slotCache.get(k);
}
function slotRange(row){
  return pad(row.start)+':00–'+pad(row.end)+':00';
}
function activityPlan(date,activity,hour=null){
  const dayTerm=activity.day||activity.label;
  const hourTerm=activity.hour===undefined?activity.label:activity.hour;
  const overall=activityGrade(date,dayTerm);
  const slots=civilSlots(date).map(s=>({
    ...s,grade:activityGrade(s,hourTerm),
    active:hour!==null&&hour>=s.start&&hour<s.end,
    past:hour!==null&&hour>=s.end
  }));
  const available=slots.filter(s=>!s.past&&s.grade==='宜');
  const best=overall==='忌'?null:available.find(s=>s.luck==='吉')||null;
  const current=slots.find(s=>s.active)||null;
  return {overall,dayTerm,hourTerm,current,best,slots};
}
function firstDifference(date,slot){
  return ACTIVITIES.findIndex(a=>!a.day&&(
    (activityGrade(date,a.label)==='宜'&&activityGrade(slot,a.label)==='忌')||
    (activityGrade(date,a.label)==='忌'&&activityGrade(slot,a.label)==='宜')));
}
const LUNCH_NOTES=[
  '約位平時少傾偈嘅同事一齊食晏，聽吓佢最近忙啲咩。',
  '夾單叫外賣，落單前對一對每個人嘅要求。',
  '食晏揀近公司嘅小店，留返十分鐘慢慢行返去。',
  '今日有飯局，早少少問清楚大家嘅飲食習慣。',
  '午飯後行一小圈，返到座位先覆訊息。',
  '約同事試新餐廳，先睇吓平日午市等位要幾耐。',
  '今日獎勵自己，安靜食完一餐先再諗工作。',
  '有事想請教同事，不妨約佢一齊落樓買杯嘢飲。',
  '午飯時收起電話，專心聽吓身邊人講嘢。',
  '避開午市最繁忙嘅一刻，早少少出發。',
  '食完飯對一對收據，即日夾返餐錢。',
  '下晝有會，食晏前先定好集合時間。'
];
function officeNotes(kind,index,date,reading){
  const shift=(date.branch+date.stem+index+(kind==='star'?5:0))%12;
  return {
    lunch:LUNCH_NOTES[shift],
    colour:reading.colour||COLOURS[(date.stem+date.branch+index)%12]
  };
}
function outlook(kind,index,start,zone){
  const out=[];
  for(let i=0;i<7;i++){
    const k=shiftDay(start,i);
    if(k>MAX_DATE)break;
    const d=dayData(k);
    const r=kind==='star'?horoscope(index,d,localNoon(k,zone)):readingFor(index,d);
    out.push({key:k,day:d.day,month:d.month,week:d.week,heading:r.heading||r.topic,job:r.job,people:r.people||r.love,money:r.money});
  }
  return out;
}
