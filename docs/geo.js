'use strict';
const HK='Asia/Hong_Kong';
const DEFAULT_PLACE={name:'香港',zone:HK,country:'HK',source:'default'};
// Representative neighbourhood centres, not administrative boundaries.
const localCentres=[
 ['牛頭角',22.3154,114.2192,'Ngau Tau Kok'],['觀塘',22.3120,114.2258,'Kwun Tong'],
 ['九龍灣',22.3230,114.2133,'Kowloon Bay'],['彩虹',22.3349,114.2096,'Choi Hung'],
 ['藍田',22.3098,114.2350,'Lam Tin'],['油塘',22.2981,114.2370,'Yau Tong'],
 ['秀茂坪',22.3194,114.2332],['樂富',22.3381,114.1872],['黃大仙',22.3421,114.1938,'Wong Tai Sin'],
 ['鑽石山',22.3404,114.202],['新蒲崗',22.3359,114.197],['啟德',22.3305,114.1998,'Kai Tak'],
 ['九龍城',22.3296,114.1896],['土瓜灣',22.3168,114.1902],['紅磡',22.3056,114.183,'Hung Hom'],
 ['黃埔',22.3052,114.1907],['何文田',22.3139,114.181],['九龍塘',22.337,114.179],
 ['旺角',22.3193,114.1694,'Mong Kok'],['太子',22.3252,114.1682],['油麻地',22.3124,114.17],
 ['佐敦',22.3047,114.1716],['尖沙咀',22.2972,114.1722,'Tsim Sha Tsui'],['西九龍',22.3037,114.16],
 ['大角咀',22.3205,114.1611],['深水埗',22.3306,114.1621,'Sham Shui Po'],['石硤尾',22.3334,114.1688],
 ['長沙灣',22.3355,114.1567],['荔枝角',22.337,114.148],['美孚',22.3377,114.1398],
 ['中環',22.2824,114.158,'Central'],['上環',22.286,114.1504,'Sheung Wan'],['金鐘',22.2786,114.1655,'Admiralty'],
 ['灣仔',22.278,114.1739,'Wan Chai'],['銅鑼灣',22.2808,114.1848,'Causeway Bay'],['跑馬地',22.2698,114.1841],
 ['天后',22.2822,114.1917],['北角',22.2909,114.2005],['鰂魚涌',22.2871,114.2097],['太古',22.285,114.217],
 ['西灣河',22.2823,114.2224],['筲箕灣',22.2791,114.2296],['柴灣',22.2648,114.237],['小西灣',22.265,114.249],
 ['西營盤',22.2861,114.1425],['石塘咀',22.286,114.1325],['堅尼地城',22.2811,114.1273],['山頂',22.2716,114.1499],
 ['薄扶林',22.2597,114.136],['香港仔',22.2484,114.1547,'Aberdeen'],['鴨脷洲',22.2415,114.1555],
 ['黃竹坑',22.2476,114.167],['淺水灣',22.2373,114.197],['赤柱',22.2187,114.2127],['石澳',22.2319,114.2517],
 ['大圍',22.3731,114.1786],['沙田',22.3823,114.1882,'Sha Tin'],['火炭',22.397,114.198],
 ['石門',22.387,114.209],['馬鞍山',22.424,114.2325],['大學站',22.413,114.21],['大埔',22.4503,114.1655,'Tai Po'],
 ['粉嶺',22.492,114.1392],['上水',22.5024,114.1276],['羅湖',22.528,114.113],['落馬洲',22.5143,114.066],
 ['沙頭角',22.546,114.224],['元朗',22.444,114.028,'Yuen Long'],['錦田',22.438,114.065],
 ['天水圍',22.459,114.0015],['屯門',22.3936,113.976,'Tuen Mun'],['深井',22.368,114.057],
 ['青衣',22.354,114.1057],['葵涌',22.3632,114.1321],['葵芳',22.357,114.1277],['荃灣',22.371,114.115,'Tsuen Wan'],
 ['將軍澳',22.3074,114.2591,'Tseung Kwan O'],['寶琳',22.3226,114.2582],['坑口',22.316,114.265],
 ['調景嶺',22.305,114.252],['康城',22.295,114.269],['西貢',22.3836,114.271,'Sai Kung'],['清水灣',22.305,114.289],
 ['東涌',22.2901,113.941,'Tung Chung'],['香港國際機場',22.3089,113.918,'Hong Kong airport'],
 ['愉景灣',22.298,114.016],['大澳',22.255,113.864],['梅窩',22.266,114.001],['長洲',22.209,114.03],
 ['南丫島',22.216,114.118],['坪洲',22.284,114.04],['馬灣',22.349,114.062],
 ['澳門',22.198,113.543,'Macau','MO'],['氹仔',22.158,113.556,'Taipa','MO'],['路環',22.121,113.555,'Coloane','MO']
];
const localRows=localCentres.map(([name,lat,lon,alias,country='HK'])=>[alias||name,lat,lon,country,country==='HK'?HK:'Asia/Macau',name]);
const placeKey=s=>s.toLowerCase().replaceAll('臺','台').replace(/[\s・-]/g,'');
function asPlace(row){
  const [city,,,country,zone,alias]=row;
  return {name:alias||city,country,zone:typeof zone==='string'?zone:CITY_ZONES[zone]};
}
function placeSearch(query){
  const q=placeKey(query);
  if(!q)return ['牛頭角','中環','尖沙咀','旺角','銅鑼灣','沙田','西貢','元朗','東涌','澳門'].map(n=>asPlace(localRows.find(r=>r[5]===n)));
  const exact=[],starts=[],contains=[];
  for(const rows of typeof CITIES==='undefined'?[localRows]:[localRows,CITIES]){
    for(const row of rows){
      const names=[placeKey(row[0])];
      if(row[5])names.push(placeKey(row[5]));
      if(names.includes(q)){if(exact.length<10)exact.push(asPlace(row))}
      else if(starts.length<10&&names.some(n=>n.startsWith(q)))starts.push(asPlace(row));
      else if(contains.length<10&&names.some(n=>n.includes(q)))contains.push(asPlace(row));
    }
  }
  if('香港'.includes(q)||'hongkong'.includes(q))exact.unshift(DEFAULT_PLACE);
  return [...exact,...starts,...contains].slice(0,10);
}
function regionName(code){
  if(!code)return '';
  try{return new Intl.DisplayNames(['zh-HK'],{type:'region'}).of(code)}catch{return code}
}
function validZone(zone){
  try{new Intl.DateTimeFormat('en',{timeZone:zone}).format(0);return !!zone}catch{return false}
}
// Resolve coordinates in memory, never include them in a URL or store them.
function placeAt(lat,lon){
  if(!Number.isFinite(lat)||!Number.isFinite(lon)||Math.abs(lat)>90||Math.abs(lon)>180)throw Error('Invalid position');
  const scale=Math.cos(lat*Math.PI/180);
  const tz=tzlookup(lat,lon);
  let best=null,low=Infinity;
  for(const rows of [localRows,CITIES]){
    for(const row of rows){
      const dy=lat-row[1];
      if(dy*dy>low)continue;
      const gap=Math.abs(lon-row[2]);
      const dx=Math.min(gap,360-gap)*scale;
      const d=dy*dy+dx*dx;
      if(d<low){low=d;best=row}
    }
  }
  let p=asPlace(best);
  const distance=Math.round(111.2*Math.sqrt(low));
  // Prefer the closest city near urban areas, otherwise use the time-zone grid.
  if(distance>25&&validZone(tz))p.zone=tz;
  if(distance<20&&!best[5]&&p.country!=='HK'){
    const metro=CITIES.find(r=>r[5]&&r[3]===p.country&&CITY_ZONES[r[4]]===p.zone&&
      Math.hypot(lat-r[1],(lon-r[2])*scale)*111<16);
    if(metro)p.name=metro[5]+'・'+p.name;
  }
  if(!validZone(p.zone))p.zone=Intl.DateTimeFormat().resolvedOptions().timeZone||HK;
  if(distance>100)return {name:'附近未有地名',country:'',zone:p.zone,distance};
  return {...p,distance};
}
const timeFormats=new Map();
function localClock(zone,instant=new Date()){
  if(!timeFormats.has(zone))timeFormats.set(zone,new Intl.DateTimeFormat('en-GB',{
    timeZone:zone,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',
    second:'2-digit',hourCycle:'h23'
  }));
  const p=Object.fromEntries(timeFormats.get(zone).formatToParts(instant).map(e=>[e.type,e.value]));
  return {key:toKey(p.year,p.month,p.day),hour:+p.hour,minute:+p.minute,time:p.hour+':'+p.minute,seconds:p.second};
}
function localNoon(key,zone){
  const target=utcDate(key).getTime()+12*3600000;
  let utc=target;
  for(let i=0;i<3;i++){
    const inZone=localClock(zone,new Date(utc));
    const error=target-(utcDate(inZone.key).getTime()+(inZone.hour*60+inZone.minute)*60000);
    if(error===0)break;
    utc+=error;
  }
  return utc;
}

// Both files are same-origin static assets. Neither a query nor a position
// goes into the URL. Concurrent searches and GPS fixes reuse one download.
const locationFiles=new Map();
function geoFile(name){
  if(!locationFiles.has(name)){
    const request=new Promise(resolve=>{
      const element=document.createElement('script');
      element.src=name+'.js';
      element.onload=()=>resolve(true);
      element.onerror=()=>{locationFiles.delete(name);element.remove();resolve(false)};
      document.head.append(element);
    });
    locationFiles.set(name,request);
  }
  return locationFiles.get(name);
}
function hasCities(){
  return typeof CITIES!=='undefined'&&typeof CITY_ZONES!=='undefined';
}
async function loadCities(){
  return hasCities()||(await geoFile('cities')&&hasCities());
}
async function loadGeo(){
  const [places,zones]=await Promise.all([loadCities(),geoFile('tz')]);
  return places&&zones&&typeof tzlookup==='function';
}
