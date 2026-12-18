'use strict';
const ANIMALS = '鼠牛虎兔龍蛇馬羊猴雞狗豬';
const MIN_DATE='1901-01-01', MAX_DATE='2100-12-31';
const pad = n => String(n).padStart(2,'0');
const toKey = (y,m,d) => [y,pad(m),pad(d)].join('-');
const hkFormat = new Intl.DateTimeFormat('en-GB',{
  timeZone:'Asia/Hong_Kong', year:'numeric',month:'2-digit',day:'2-digit',
  hour:'2-digit',minute:'2-digit',hourCycle:'h23'
});
function hongKong(now=new Date()){
  const {year,month,day,hour,minute}=Object.fromEntries(hkFormat.formatToParts(now).map(({type,value})=>[type,value]));
  return {key:toKey(year,month,day),hour:+hour,time:hour+':'+minute};
}
function utcDate(key){
  const [year,month,day]=key.split('-').map(Number);
  return new Date(Date.UTC(year,month-1,day));
}
function shiftDay(key,delta){
  const date=utcDate(key);
  date.setUTCDate(date.getUTCDate()+delta);
  return date.toISOString().slice(0,10);
}
function birthdaySign(y,m,d,today){
  const key=toKey(y,m,d);
  if(!Number.isInteger(+y)||String(y).length!==4||+y<1901||+y>2100||!(m>=1&&m<=12&&d>=1&&d<=31)||utcDate(key).toISOString().slice(0,10)!==key)
    throw new Error('請填寫有效嘅公曆日期，年份由 1901 年起。');
  if(key>today)throw new Error('出生日期唔可以遲過今日。');
  return Solar.fromYmd(+y,+m,+d).getLunar().getYearZhiIndex();
}
// Traditional forms for the vocabulary used in the almanac.
const glyphs = Object.fromEntries(('开開 塑塑 绘繪 齐齊 斋齋 庙廟 灶灶 谢謝 订訂 纳納 问問 归歸 宁寧 帐帳 进進 坟墳 启啟 钻鑽 寿壽 殓殮 门門 动動 竖豎 坏壞 补補 盖蓋 厕廁 仓倉 涂塗 桥橋 筑築 扫掃 饰飾 墙牆 马馬 挂掛 财財 买買 车車 产產 佣傭 货貨 机機 经經 络絡 酝醞 酿釀 铸鑄 种種 渔漁 结結 网網 养養 习習 艺藝 学學 发髮 见見 贵貴 针針 头頭 猎獵 会會 亲親 医醫 词詞 讼訟 库庫 疗療 诸諸 馀餘 丧喪 断斷 蚁蟻 无無 惊驚 蛰蟄 谷穀 满滿 处處 执執 闭閉 龙龍 鸡雞 猪豬 匮匱 陈陳 东東 闰閏 腊臘').split(' ').map(pair=>[pair[0],pair[1]]));
function trad(value){return Array.from(value,c=>glyphs[c]||c).join('')}
function dayData(key){
  const [year,month,day]=key.split('-').map(Number);
  const l=Solar.fromYmd(year,month,day).getLunar();
  const monthName=trad(l.getMonthInChinese()).replace('冬','十一').replace('臘','十二');
  const next=l.getNextJieQi(true);
  const official=tableDate(key);
  const nextKey=official?Object.keys(HKO_TERMS).find(k=>k>key):null;
  return {
    year,month,day,week:utcDate(key).getUTCDay(),
    lunar:official||'農曆'+monthName+'月'+l.getDayInChinese(),official:!!official,
    ganzhi:l.getYearInGanZhi()+'年 '+l.getMonthInGanZhi()+'月 '+l.getDayInGanZhi()+'日',
    sign:trad(l.getYearShengXiao()),branch:l.getDayZhiIndex(),stem:l.getDayGanIndex(),
    yi:l.getDayYi().map(trad),ji:l.getDayJi().map(trad),
    clash:'沖'+trad(l.getDayChongShengXiao())+' 煞'+trad(l.getDaySha()),
    wealth:trad(l.getDayPositionCaiDesc()),joy:trad(l.getDayPositionXiDesc()),
    term:official?(HKO_TERMS[key]||''):trad(l.getJieQi()), nextTerm:nextKey?HKO_TERMS[nextKey]+'（'+Number(nextKey.slice(5,7))+' 月 '+Number(nextKey.slice(8))+' 日）':trad(next.getName())+'（'+next.getSolar().getMonth()+' 月 '+next.getSolar().getDay()+' 日）',
    officer:trad(l.getZhiXing()),god:trad(l.getDayTianShen())+'（'+l.getDayTianShenLuck()+'）',
    hours:l.getTimes().map(h=>({name:h.getZhi(),luck:h.getTianShenLuck(),god:trad(h.getTianShen())}))
  };
}
const priorities=['諸事不宜','餘事勿取','開市','交易','立券','出行','會親友','求財','納財','嫁娶','祈福','入宅','動土','移徙','修造','安床','掃舍','祭祀','納采','訂盟','解除','破土'];
function highlights(items){
  const frequent=priorities.filter(p=>items.includes(p));
  return frequent.concat(items.filter(p=>!frequent.includes(p))).slice(0,5);
}
// Local editorial interpretations, keyed by the twelve day officers.
const workplace={
  建:['「建日」適合起個頭。約人去牛頭角開會，早啲發埋出口同大廈名，方便大家搵路。','「建日」試新做法。返到牛頭角辦公室，先用十分鐘寫低新計劃嘅第一步。'],
  除:['「除日」啱清雜物。今日返到公司，順手清走枱面啲舊單據同過期餐牌。','「除日」做減法。搭觀塘綫返工途中，試吓揀一件可以取消嘅例行工作。'],
  滿:['「滿日」有收穫嘅意思。約同事去牛頭角食個晏，慶祝吓今個星期做到嘅小事。','「滿日」記得預鬆時間。晏晝去觀塘道見客，兩個約會之間留多一刻鐘。'],
  平:['「平日」講求平衡。食完晏去牛頭角附近散個步，返嚟先處理下一件事。','「平日」宜平分工作。今日午飯前同組員對一對進度，睇吓邊個需要幫手。'],
  定:['「定日」啱落實安排。約客喺牛頭角站見，記得講清楚邊個出口集合。','「定日」適合排好次序。先定低今日最重要嘅一件事，食晏前專心做完佢。'],
  執:['「執日」重在跟進。約咗速遞到牛頭角工廈收件，記得覆核樓層同單位。','「執日」啱做埋手尾。放工行去牛頭角站之前，記得覆埋等緊你確認嘅訊息。'],
  破:['「破日」不妨搵漏洞。由牛頭角出發去見客前，對多次地址同會議時間。','「破日」留神小錯漏。寄文件去觀塘區之前，對清楚街號同大廈全名。'],
  危:['「危日」記住慢一步。牛頭角工廈一帶有貨車出入，過馬路先收起手機。','「危日」做事唔使趕。轉車去牛頭角預鬆一班車時間，行樓梯慢慢嚟。'],
  成:['「成日」啱收尾。放工去搭觀塘綫之前，將今日傾好嘅決定寫低，傳畀同事。','「成日」試吓完成一件擺低咗嘅工作，收工前同一齊幫手嘅同事講聲多謝。'],
  收:['「收日」適合整理。食晏返到辦公室，收好張單，順手處理埋報銷。','「收日」整合意見。今日喺牛頭角開完會，將大家嘅建議分做三點，方便跟進。'],
  開:['「開日」適合交流。午飯約個少見嘅同事，去牛頭角試間新餐廳。','「開日」試吓主動打招呼。新同事未熟路，帶佢行一次由牛頭角站去公司嘅路。'],
  閉:['「閉日」留番少少安靜時間。返到牛頭角辦公室，關半個鐘通知，專心做好一件事。','「閉日」宜整理收尾。放工前收好文件，熄好枱燈，輕輕鬆鬆行去牛頭角站。']
};
function workTip(data){
  const {week,day,month,officer,term}=data;
  if(term==='冬至')return '冬至食團年飯，放工由牛頭角出發記得預鬆車程，早啲同屋企人約好時間。';
  if(week===0||week===6){
    return [
      '週末如果要返工，去牛頭角工廈前先確認大廈出入安排，免得白行一趟。',
      '今日放假嘅話，不妨去觀塘海濱行吓，暫時放低公司啲訊息。',
      '週末約咗同事喺牛頭角食飯，出門前先睇吓餐廳今日嘅營業時間。'
    ][(day+month)%3];
  }
  return workplace[officer][(day+month)%2];
}
const jobs=[
  '手頭有幾件事，先揀一件做完先開下一件。','有新諗法，不妨畫張草圖畀同事睇。','開會前定低一個想傾掂嘅問題。','抽十分鐘，跟進一封未有回音嘅電郵。','將大任務拆細，先交一份初稿。','交文件前再對一次日期同數字。','趁精神好，先做最花心機嗰部分。','今日預留少少時間處理臨時改動。','列明邊個跟進，下次開會就清楚好多。','睇多一次客人嘅要求，先至落手做。','將常用步驟寫低，下次就可以慳時間。','遇到卡住嘅地方，請同事幫眼睇睇。'
];
const people=[
  '主動約同事食晏，可能傾到新話題。','畀對方講完先回應，容易搵到共識。','多謝一位最近幫過你嘅人。','有唔明嘅地方，直接問清楚最省心。','一句真心嘅讚賞，足以令同事開心。','試吓面對面傾，少啲文字誤會。','問吓新同事需唔需要幫手。','同朋友分享一件今日遇到嘅趣事。','回覆前停一停，語氣可以再溫和啲。','約個好耐冇見嘅朋友飲杯茶。','今日做個好聽眾，畀人慢慢講。','分享一個實用小貼士畀隔籬位同事。'
];
const money=[
  '想買新嘢，等聽日再決定。','今日留意吓細額訂閱開支。','約人食飯前先夾好預算。','用少少時間核對今個月嘅賬單。','留意到期優惠，啱用先好買。','午餐揀間合預算嘅小店。','睇吓銀包有冇未用嘅現金券。','買嘢前比較埋運費同取貨時間。','今日試吓記低交通同茶水開支。','收好單據，方便月底對數。','落單前再睇清楚總額。','同朋友夾錢，當日對清數目最輕鬆。'
];
function readingFor(sign,data){
  const day=data.branch;
  const distance=Math.abs(day-sign);
  let heading='平穩向前',note='今日節奏平穩，照自己步伐嚟。';
  if((day+sign)%12===1){heading='六合日';note='適合同拍檔傾計劃，一齊試新嘢。'}
  else if(distance===4||distance===8){heading='三合日';note='適合互相幫手，合力做好一件事。'}
  else if(distance===6){heading='相沖日';note='做事預鬆少少，改動前先問清楚。'}
  else if(distance===0){heading='本生肖日';note='今日同你嘅生肖相同，留啲時間畀自己。'}
  else if((day+sign)%12===7){heading='相害日';note='多聽一句，少啲猜測，溝通會順暢啲。'}
  const n=Math.floor(Date.UTC(data.year,data.month-1,data.day)/86400000);
  const pick=(list,factor,step)=>list[((n*step+sign*factor+data.month*3+data.stem)%12+12)%12];
  return {heading,note,job:pick(jobs,5,2),people:pick(people,7,4),money:pick(money,11,6)};
}

// HK civil calendar. The leap month names and month starts are from HKO.
function tableDate(key){
  if(typeof HKO_STARTS==='undefined'||key<'2025-01-01'||key>'2032-12-31')return '';
  const month=Object.keys(HKO_STARTS).reverse().find(k=>k<=key);
  const n=(utcDate(key)-utcDate(month))/86400000+1;
  const numerals='〇一二三四五六七八九十';
  const day=n===30?'三十':n===20?'二十':n<=10?'初'+numerals[n]:(n<20?'十':'廿')+numerals[n%10];
  return '農曆'+HKO_STARTS[month]+day;
}
function hourDetails(date,hour){
  const l=Solar.fromYmdHms(date.year,date.month,date.day,hour,0,0).getLunar();
  const t=l.getTime();
  return {name:t.getZhi(),branch:t.getZhiIndex(),god:trad(t.getTianShen()),luck:t.getTianShenLuck(),
    yi:t.getYi().map(trad),ji:t.getJi().map(trad)};
}
function rightNow(sign,period){
  const diff=Math.abs(sign-period.branch);
  let tip='先完成手頭一件小事。';
  if((sign+period.branch)%12===1)tip='時支六合，適合同拍檔交流。';
  else if(diff===4||diff===8)tip='時支同屬三合局，試吓搵人幫手。';
  else if(diff===6)tip='時支相沖，答覆前對多次細節。';
  else if(diff===0)tip='時支相同，留少少時間畀自己。';
  else if(period.yi.includes('出行'))tip='有外出安排就先睇吓路線。';
  else if(period.yi.includes('交易'))tip='睇清楚條款，遇到唔明就問。';
  else if(period.ji.includes('出行'))tip='出門預鬆車程，唔使趕。';
  return period.name+'時 · '+tip;
}
function areaTip(d,place,hour){
  if(place.source==='default'||place.name==='牛頭角')return workTip(d);
  const daily=['將想做嘅事寫低，揀一樣開始。','清走唔再需要嘅舊檔案。','同一個幫過你嘅人講聲多謝。',
    '工作同休息都預番少少時間。','出發前確認好集合時間同地點。','跟進一件未有回音嘅事。',
    '留意容易漏嘅細節。','過馬路記得收起電話。','將做完嘅事同拍檔交代清楚。',
    '執好單據，方便之後對數。','同朋友分享新發現。','留一段安靜時間畀自己。'];
  const start=hour==null?'':hour<6?'夜深，記得休息。':hour<12?'早晨！':hour<14?'食晏時放低手機，抖一抖。':hour<18?'下晝起身行幾步，鬆一鬆。':'夜晚留時間畀自己。';
  return start+'「'+d.officer+'日」'+daily['建除滿平定執破危成收開閉'.indexOf(d.officer)];
}
