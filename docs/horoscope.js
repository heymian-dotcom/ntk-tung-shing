'use strict';
// Common tropical date ranges, matching the convention used by lunar-javascript.
// An exact solar ingress would require the birth year and time.
const SIGNS=[
  ['白羊',321,'M24 39V21C24 2 5 5 8 18q1 5 6 7M24 21C24 2 43 5 40 18q-1 5-6 7'],
  ['金牛',420,'M6 9c6 0 5 9 18 9s12-9 18-9M35 29a11 11 0 1 1-22 0 11 11 0 0 1 22 0'],
  ['雙子',521,'M10 9q14 6 28 0M10 39q14-6 28 0M17 12v24m14 0V12'],
  ['巨蟹',622,'M40 15C27 5 9 9 8 20a6 6 0 1 0 12 0 6 6 0 0 0-12 0M8 33c13 10 31 6 32-5a6 6 0 1 0-12 0 6 6 0 0 0 12 0'],
  ['獅子',723,'M18 30a6 6 0 1 1-12 0 6 6 0 0 1 12 0c0-5-5-8-5-14C13 3 37 4 35 18c-1 7-10 15-5 20q5 4 11-3'],
  ['處女',823,'M6 11q4 0 4 6v17-16c0-9 9-10 9-1v17-16c0-9 9-10 9-1v9c0 7 4 11 12 13M28 24q3-10 9-7c8 5-1 17-14 22'],
  ['天秤',923,'M6 35h36M7 28h11a10 10 0 1 1 12 0h11'],
  ['天蠍',1024,'M6 11q4 0 4 6v17-16c0-9 9-10 9-1v17-16c0-9 9-10 9-1v11q0 7 8 7h6m-5-5 5 5-5 5'],
  ['射手',1123,'M10 38 38 10M22 10h16v16M10 23l15 15','人馬座'],
  ['摩羯',1222,'M6 13q4-7 8 1l5 17 5-17q4-10 6 1l1 13c1 10 11 8 10 1-1-8-11-5-13 3q-2 7-9 8','山羊座'],
  ['水瓶',120,'M6 21l7-7 6 7 7-7 6 7 8-7M6 34l7-7 6 7 7-7 6 7 8-7'],
  ['雙魚',219,'M10 8q14 16 0 32M38 8q-14 16 0 32M7 24h34']
];
function starIcon(index){
  return '<svg viewBox="0 0 48 48" aria-hidden="true" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2.7">'+
    '<circle cx="24" cy="24" r="23" fill="#e5efe7" stroke="none"/><path d="'+SIGNS[index][2]+'"/>'+
    '<path fill="#b87937" stroke="none" d="M39 1q.5 6 6 6-5.5.5-6 6-.5-5.5-6-6 5.5 0 6-6ZM6 32q0 4 4 4-4 0-4 4 0-4-4-4 4 0 4-4Z"/></svg>';
}
function sunSign(month,day){
  if(!Number.isInteger(month)||month<1||month>12||!Number.isInteger(day)||day<1||
     day>[31,29,31,30,31,30,31,31,30,31,30,31][month-1]){
    throw new Error('請揀有效嘅公曆月份同日子。');
  }
  const start=(month+9)%12;
  return month*100+day>=SIGNS[start][1] ? start : (start+11)%12;
}
function signDates(index){
  const md=SIGNS[index][1],next=SIGNS[(index+1)%12][1];
  const pretty=value=>Math.floor(value/100)+'/'+(value%100);
  return pretty(md)+' – '+pretty(next-1);
}

// Geocentric tropical longitude. Interpolate unwrapped 6-hour Horizons
// samples using four neighbouring values. Avoid interpolating over 0/360°.
function skyPosition(angle,source){
  const longitude=(angle%360+360)%360;
  return {sign:Math.floor(longitude/30),third:Math.floor(longitude%30/10),longitude,source};
}
function jplAt(series,ms,stepHours){
  const index=(ms-Date.UTC(2024,11,30))/(3600000*stepHours);
  const i=Math.floor(index),u=index-i;
  if(i<1||i+2>=series.length)return null;
  const x=series[i]/100000;
  const relative=j=>(series[i+j]/100000-x+540)%360-180;
  const angle=x-relative(-1)*u*(u-1)*(u-2)/6-relative(1)*(u+1)*u*(u-2)/2+relative(2)*(u+1)*u*(u-1)/6;
  return skyPosition(angle,'NASA JPL');
}
function moonAt(ms){
  const moon=typeof MOON_LONGITUDES!=='undefined'&&jplAt(MOON_LONGITUDES,ms,6);
  if(moon)return moon;
  const q=ShouXingUtil;
  const utc=(ms-Date.UTC(2000,0,1,12))/86400000;
  const t=(utc+q.dtT(utc))/36525;
  return skyPosition((q.mLon(t,-1)+q.nutationLon2(t)-3.4e-6)*180/Math.PI,'本機曆算');
}
function planetsAt(ms){
  if(typeof PLANET_LONGITUDES==='undefined')return [];
  const positions=PLANET_LONGITUDES.map(series=>jplAt(series,ms,24));
  if(positions.includes(null))return [];
  return positions.map((position,i)=>({...position,name:['水星','金星','木星'][i]}));
}
function noonMoon({year,month,day}){
  return moonAt(Date.UTC(year,month-1,day,4));
}

// Each row describes one whole-sign house counted from the sun sign.
// Each advice group has three variants for successive 10° arcs of a body.
// These are editorial prompts for leisure, not measured probabilities.
const THEMES=[
 ['主動出擊',
  ['開會先講你最想落實嗰點，容易帶動討論。','想試新做法，先畀同事睇一個小樣辦。','爭取自己有興趣嘅工作，講清楚可以點幫手。'],
  ['想見邊個就主動約，畀兩個時間對方揀。','直接講自己鍾意點過週末，唔使對方估。','想講多謝就趁今日，一句語音已經夠。'],
  ['留少少預算俾自己，揀一樣真係會用嘅嘢。','見到限時優惠，先睇原本有冇打算買。','計埋每月固定開支，先決定換唔換新機。']],
 ['量入為出',
  ['同時有人搵你幫手，先講清楚手上嘅限期。','報價前列好包括邊幾項，減少來回修改。','記低最花時間嘅工序，下次預時間會易啲。'],
  ['約人食飯，熟悉嘅小店一樣可以好有心思。','留意對方提過嘅小事，問一問近況。','一齊計劃旅行之前，傾好大家舒服嘅預算。'],
  ['睇吓上個月有邊筆自動續費已經用唔着。','入手大件貨品前，計埋送貨同安裝費。','試吓將今個星期嘅零散開支加埋睇。']],
 ['講清心意',
  ['電郵第一句寫低想對方點回覆。','複雜嘅修改用截圖圈出嚟，慳番幾輪對話。','口頭傾好嘅分工，收工前用幾句寫低。'],
  ['一段短訊問候，好過一直等完美時機。','睇唔明訊息嘅語氣，打個電話傾吓。','今晚講一件日常小事，等對方都分享吓。'],
  ['收到報價先對清楚單位同數量。','比較兩個月費計劃時，睇埋合約期。','朋友託你代購，先講好運費點分。']],
 ['安頓身心',
  ['返到公司先執好枱面，留個位畀手頭份文件。','將常用檔案放埋一齊，下次唔使周圍搵。','收工前留低明日第一步，今晚放低公事。'],
  ['早少少約屋企人一齊食餐飯。','同親近嘅人講吓今日有咩令你開心。','收到關心，講聲多謝都可以令對方安心。'],
  ['買日用品前先睇吓屋企仲有幾多存貨。','夾份買家品，先講好邊個負責落單。','對一對水電賬單，留意用量變化。']],
 ['發揮創意',
  ['試用一個生活例子講解複雜概念。','簡報抽走一段長文，換成一張圖。','留十分鐘試新點子，先唔急住評分。'],
  ['約心儀嘅人去行書店，睇吓大家鍾意咩。','分享一首最近成日聽嘅歌。','見到令你諗起對方嘅趣事，影低傳畀佢。'],
  ['為興趣留一筆小預算，先試堂再報長班。','睇表演記得預埋交通同手續費。','買新器材前，問吓朋友可唔可以借嚟試。']],
 ['整理節奏',
  ['將零碎訊息集中一段時間覆，少啲分心。','開工先做最易漏嗰一步，跟住會順手啲。','下次交接要用嘅資料，今日順手整理好。'],
  ['問一句有咩可以幫手，再聽對方點講。','一齊散步買杯嘢飲，輕輕鬆鬆傾幾句。','答應過嘅一件小事，今日就跟進。'],
  ['整理銀包入面嘅單據，睇吓有冇漏報銷。','試吓計一星期外賣嘅送餐費。','核對一筆常用服務嘅月費有冇變。']],
 ['拍住上',
  ['搵拍檔互相睇一次初稿，容易發現盲點。','分工先問大家最就手邊部分。','同事有另一個方案，先對齊大家想要嘅結果。'],
  ['計劃約會，一人揀地方，一人揀活動。','聽完對方想法，先講自己嘅需要。','留少少時間俾對方消化，唔使即刻有答案。'],
  ['夾份食飯，埋單嗰陣先對清楚折扣。','打算一齊買嘢，確認雙方都用得着。','夾錢前講好上限，大家都輕鬆啲。']],
 ['建立信任',
  ['交接時講埋未解決嘅一點，方便對方接手。','發文件前，核對收件人同分享權限。','遇到阻滯，早少少同拍檔交代進度。'],
  ['想深入傾一件事，先問對方依家方唔方便。','對方講心事，先聽完再問需唔需要意見。','講清楚一條自己重視嘅界線。'],
  ['同人分攤月費，記低下次續期日。','睇清楚退款安排，先畀訂金。','一齊去旅行嘅開支，趁記得清楚先對數。']],
 ['擴闊眼界',
  ['問另一組同事會點處理同一個難題。','搵一個行外例子，幫自己換個角度。','學到一個新功能，試喺細任務用一次。'],
  ['約朋友去一個大家都未去過嘅地方。','問吓對方最近最想學咩，可能有共同興趣。','搵一張舊旅行相，同朋友傾吓下一站。'],
  ['外幣價錢記得計埋匯率同手續費。','報讀課程前睇一節試堂，了解程度。','格機票價錢，記得比較埋行李額。']],
 ['展示成果',
  ['匯報先講成果，再補返過程。','將完成咗嘅工作整理成一頁，方便交代。','今日嘅進度用一個實例講清楚。'],
  ['同親近嘅人分享一件令你自豪嘅小事。','欣賞對方嘅努力，具體講出你留意到嘅地方。','忙之前約定幾點再傾，對方會安心啲。'],
  ['整理工作開支，確認邊啲可以申領津貼。','買工作用品前睇吓公司有冇提供。','定一個做得到嘅儲蓄目標，寫低第一步。']],
 ['朋友相助',
  ['群組討論留少少空間畀未發言嘅人。','卡住嗰個問題，試吓請教有經驗嘅同事。','同團隊分享一個幫你慳時間嘅方法。'],
  ['主動搵返一個好耐冇見嘅朋友。','午飯約埋新同事，等佢容易融入。','同朋友約定下次見面嘅日子，唔好淨係講改日。'],
  ['團購前計吓自己真係需要幾多。','同朋友夾份送禮，先定好每人預算。','見到朋友推介優惠，睇清楚有冇附帶條件。']],
 ['休息充電',
  ['關掉通知一陣，專心做完手頭一件事。','開會之間留十分鐘，整理念頭再出發。','收工前清走一項唔再需要嘅待辦事項。'],
  ['想靜吓就坦白講，同時約定幾時再傾。','安靜陪對方坐一陣，唔一定要搵話題。','夜晚留一段冇電話嘅時間俾身邊人。'],
  ['夜晚想網購，先放入購物車，聽朝再睇。','清走幾個促銷通知，減少臨時起意嘅消費。','暫停一項好少用嘅訂閱，留意下月賬單。']]
];
const COLOURS=[['珊瑚紅','coral'],['松柏綠','pine'],['琥珀黃','amber'],['海灣藍','sea'],
  ['柿橙','orange'],['橄欖綠','olive'],['藕粉紅','rose'],['桑紫','plum'],
  ['靛藍','indigo'],['栗棕','chestnut'],['湖水青','aqua'],['丁香紫','lilac']];
function horoscope(sign,date,instant){
  const moon=instant==null?noonMoon(date):moonAt(instant);
  const house=(moon.sign-sign+12)%12;
  const [topic,job,love,money]=THEMES[house];
  const i=moon.third;
  const planets=planetsAt(instant??Date.UTC(date.year,date.month-1,date.day,4));
  const [mercury=moon,venus=moon,jupiter=moon]=planets;
  return {topic,job:job[mercury.third],love:love[venus.third],money:money[jupiter.third],
    moon:SIGNS[moon.sign][0]+'座',planets,
    colour:COLOURS[(sign+moon.sign+i)%12]};
}

// Split 子 at midnight because the library uses the next day's stem at 23:00.
const BIRTH_HOURS=[0,1,3,5,7,9,11,13,15,17,19,21,23];
function birthHourLabel(h){
  const period=h===0?'早子':h===23?'晚子':'子丑寅卯辰巳午未申酉戌亥'[Math.floor((h+1)/2)];
  return period+'時　'+pad(h)+':00 – '+pad(h===0||h===23?h:h+1)+':59';
}
function hourPillar(year,month,day,hour){
  if(!BIRTH_HOURS.includes(hour))throw new Error('請重新揀出生時辰。');
  return Solar.fromYmdHms(year,month,day,hour,0,0).getLunar().getTimeInGanZhi();
}
function pillarNote(pillar,branch){
  const birth='子丑寅卯辰巳午未申酉戌亥'.indexOf(pillar[1]);
  const delta=Math.abs(birth-branch);
  if((birth+branch)%12===1)return '時支同日支六合，試吓搵人合作。';
  if(delta===6)return '時支同日支相沖，行程預鬆少少。';
  if(delta===0)return '時支同日支相同，按自己步伐做事。';
  if(delta===4||delta===8)return '時支同日支屬同一三合局，可以多交流。';
  return '時支同日支冇直接相沖，照原定計劃就得。';
}
