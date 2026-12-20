'use strict';
// All requests use the same HK-wide endpoints, even when GPS is active.
// Keep station, observation time, issue time and retrieval time distinct.
const WX_PAGE='https://www.hko.gov.hk/tc/index.html';
const WX_ENDPOINT='https://data.weather.gov.hk/weatherAPI/opendata/weather.php?dataType=';
const weatherState={busy:false,checked:0,observed:null,warnings:null,forecast:null};
function recentWeatherTime(iso,clock,maxHours){
  const delta=clock-Date.parse(iso);
  return Number.isFinite(delta)&&delta>=-300000&&delta<maxHours*3600000;
}
function readObservations(raw,ms){
  if(!recentWeatherTime(raw?.temperature?.recordTime,ms,2))return null;
  const find=(set,place,unit)=>set?.data?.find?.(row=>row.place===place&&row.unit===unit&&Number.isFinite(row.value))?.value;
  const temperature=find(raw.temperature,'香港天文台','C');
  if(temperature==null||temperature< -20||temperature>55)return null;
  return {temperature,time:raw.temperature.recordTime,code:raw.icon?.[0],
    humidity:recentWeatherTime(raw.humidity?.recordTime,ms,2)?find(raw.humidity,'香港天文台','percent'):null,
    kwunTong:find(raw.temperature,'觀塘','C')};
}
function readWarnings(raw,ms){
  if(!raw||typeof raw!=='object'||Array.isArray(raw))return null;
  const alerts=[];
  for(const item of Object.values(raw)){
    if(typeof item?.name!=='string'||typeof item.code!=='string'||item.name.length>70)return null;
    if(item.actionCode==='CANCEL'||item.actionCode==='EXPIRE'||Date.parse(item.expireTime)<=ms)continue;
    if(!['ISSUE','REISSUE','UPDATE','EXTEND'].includes(item.actionCode))return null;
    const type=typeof item.type==='string'&&!item.name.includes(item.type)?item.type:'';
    alerts.push({label:type+item.name,code:item.code,time:item.updateTime||item.issueTime});
  }
  const priority=a=>/^WTCS|^WRAIN|^WTSUN|^WFNTSA/.test(a.code)?0:1;
  return alerts.sort((a,b)=>priority(a)-priority(b));
}
function readForecast(raw,ms){
  return recentWeatherTime(raw?.updateTime,ms,12)&&typeof raw.forecastDesc==='string'&&
    raw.forecastDesc.length>0&&raw.forecastDesc.length<1400&&typeof raw.forecastPeriod==='string'?
    {time:raw.updateTime,label:raw.forecastPeriod,desc:raw.forecastDesc}:null;
}
async function weatherRequest(kind,parse){
  const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),9000);
  try{
    const response=await fetch(WX_ENDPOINT+kind+'&lang=tc',{credentials:'omit',cache:'no-store',redirect:'error',referrerPolicy:'no-referrer',signal:controller.signal});
    if(!response.ok)throw Error('Unavailable');
    const received=Date.parse(response.headers.get('date'));
    if(Number.isFinite(received)&&Math.abs(Date.now()-received)>1200000)return null;
    const text=await response.text();
    if(text.length>90000)return null;
    return parse(JSON.parse(text),Date.now());
  }catch{return null}
  finally{clearTimeout(timer)}
}
function wxTime(iso){
  const t=localClock(HK,new Date(iso));
  return (t.key===hongKong().key?'':t.key+' ')+t.time;
}
function displayWeather(){
  const {observed,warnings,forecast,busy,checked}=weatherState;
  const code=observed?.code;
  const art=warnings?.length?'alert':code>=60&&code<70?'rain':code>=50&&code<=52?'sun':'cloud';
  $('weather').classList.toggle('has-warnings',!!warnings?.length);
  $('wxIcon').innerHTML=icon(art);
  put('temperature',observed?' · '+observed.temperature+'°C':'');
  const summary=warnings?.length?warnings[0].label+(warnings.length>1?' · 另有 '+(warnings.length-1)+' 項':''):
    warnings?'天文台預報及警告':busy?'查閱天文台資料中…':'警告資料未能更新，撳入查閱原站';
  put('wxHint',summary);
  if(showing!=='weather'||!modal.open)return;
  const box=$('weatherDetails');
  box.replaceChildren();
  const line=(label,klass='hint')=>box.append(editionNode('p',label,klass));
  line('香港天文台 · 香港時間'+(checked?' '+wxTime(checked)+' 查閱':''));
  if(observed){
    const t=editionNode('div','','weather-now');
    t.append(editionNode('strong',observed.temperature+'°C'),editionNode('span','天文台總部 · '+wxTime(observed.time)+(observed.humidity!=null?'　濕度 '+observed.humidity+'%':'')));
    box.append(t);
    if(observed.kwunTong!=null)line('觀塘氣溫 '+observed.kwunTong+'°C · '+wxTime(observed.time)+' 錄得');
  }else line(busy?'讀取氣溫中…':'未能取得近期氣溫。');
  box.append(editionNode('h3','天氣警告'));
  if(!warnings)line(busy?'查閱警告中…':'暫時未能核對警告，請查閱天文台網站。','negative');
  else if(!warnings.length)line('查閱時天文台冇列出現行警告。');
  else for(const w of warnings){
    const row=editionNode('div','','wx-row');
    row.append(editionNode('strong',w.label));
    if(Number.isFinite(Date.parse(w.time)))row.append(editionNode('small',wxTime(w.time)+' 更新'));
    box.append(row);
  }
  if(forecast){
    box.append(editionNode('h3',forecast.label));
    line(forecast.desc,'forecast');
    line(wxTime(forecast.time)+' 發出');
  }else line(busy?'讀取預報中…':'暫時讀唔到最新預報。');
  line('只顯示香港當前天氣，唔跟所選日期或地點改變。最新警告同安全指引請以天文台為準。','hint fineprint');
  $('reloadWeather').disabled=busy;
}
async function refreshWeather(force=false){
  const w=weatherState;
  if(document.hidden||w.busy)return;
  const age=Date.now()-w.checked;
  if(!force&&w.checked&&age>=0&&age<(w.observed&&w.forecast&&w.warnings?300000:120000))return;
  w.busy=true;
  if(age>600000||age<0){w.observed=w.warnings=w.forecast=null;w.checked=0}
  displayWeather();
  try{
    [w.observed,w.warnings,w.forecast]=await Promise.all([
      weatherRequest('rhrread',readObservations),weatherRequest('warnsum',readWarnings),weatherRequest('flw',readForecast)
    ]);
    w.checked=Date.now();
  }finally{w.busy=false;displayWeather()}
}
function weatherDialog(){
  openDialog('weather','香港天氣','<div id="weatherDetails"></div><div class="weather-links"><a href="'+WX_PAGE+'" target="_blank" rel="noopener noreferrer">香港天文台 ↗</a><button class="text-action" id="reloadWeather">'+icon('reset')+'更新天氣</button></div>');
  $('reloadWeather').onclick=()=>refreshWeather(true);
  displayWeather();
  refreshWeather();
}
