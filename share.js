'use strict';
// An explicit, public-only record. Do not pass page state, form values or
// the selected calendar date into the exporter.
function publicAlmanac(){
  const today=hongKong().key;
  const d=dayData(today);
  return {
    today,year:d.year,month:d.month,day:d.day,weekday:'星期'+'日一二三四五六'[d.week],
    lunar:d.lunar,ganzhi:d.ganzhi,
    yi:highlights(d.yi),ji:highlights(d.ji),
    officer:d.officer+'日',wealth:d.wealth,joy:d.joy,tip:workTip(d)
  };
}

// The greeting uses the same allowlist as the exported image. The project
// homepage is fixed so a query string, selected date or URL fragment cannot leak.
const PUBLIC_HOME='https://heymian-dotcom.github.io/ntk-tung-shing/';
function publicGreeting(card){
  return ['早晨！今日係 '+card.month+' 月 '+card.day+' 日（'+card.weekday+'）',
    card.lunar+' · 香港通勝',
    '宜　'+card.yi.join('、'),'忌　'+card.ji.join('、'),
    '祝你今日事事順利。',PUBLIC_HOME].join('\n');
}

// Redraw only the public card on a clean surface. No screen or DOM capture.
function drawCard(ctx,card,mark){
  const ink='#222722',green='#296953',red='#b4442b',muted='#656961';
  const serif='Almanac, "Songti TC", "Noto Serif CJK HK", serif';
  const sans='"PingFang HK", "Microsoft JhengHei", "Noto Sans CJK HK", sans-serif';
  function text(value,x,y,size,colour=ink,weight=500,face=sans,max=930,align='left',baseline='middle'){
    ctx.fillStyle=colour;
    ctx.font=weight+' '+size+'px '+face;
    ctx.textBaseline=baseline;
    ctx.textAlign=align;
    ctx.fillText(value,x,y,max);
    return Math.min(max,ctx.measureText(value).width);
  }
  function rule(y){
    ctx.fillStyle='#dbdcd5';
    ctx.fillRect(78,y,924,2);
  }
  function seal(x,y,w,h,fill,stroke=false){
    ctx.beginPath();
    const r=12;
    ctx.moveTo(x+r,y);
    ctx.arcTo(x+w,y,x+w,y+h,r);ctx.arcTo(x+w,y+h,x,y+h,r);
    ctx.arcTo(x,y+h,x,y,r);ctx.arcTo(x,y,x+w,y,r);
    ctx.closePath();
    if(stroke){ctx.lineWidth=3;ctx.strokeStyle=fill;ctx.stroke()}
    else{ctx.fillStyle=fill;ctx.fill()}
  }
  ctx.fillStyle='#fcfbf8';
  ctx.fillRect(0,0,1080,1350);
  if(mark)ctx.drawImage(mark,78,62,57,57);
  text('牛頭角日曆',mark?156:78,91,42,ink,700,serif);
  text('香港時間',1002,94,32,muted,400,sans,250,'right');
  rule(167);
  const phase=phaseAt(Date.parse(card.today+'T12:00:00+08:00'));
  text(card.year+' 年',78,253,41,muted);
  const labelWidth=text(phase.label,1002,253,34,muted,400,sans,180,'right');
  drawPhase(ctx,1002-labelWidth-37,252,19,phase);
  let x=72;
  for(const unit of [card.month,'月',card.day,'日']){
    const digit=typeof unit==='number';
    x+=text(String(unit),x,455,digit?166:84,ink,700,serif,digit?233:100,'left','alphabetic')+(digit?15:30);
  }
  seal(x+8,318,63,144,red,true);
  Array.from(card.weekday).forEach((s,i)=>text(s,x+39.5,347+i*42,37,red,700,serif,50,'center'));
  const lunarWidth=text(card.lunar,78,555,43,ink,500,sans,380);
  ctx.fillStyle='#d5d5cc';ctx.fillRect(110+lunarWidth,534,2,42);
  text(card.ganzhi,145+lunarWidth,555,40,muted,400,sans,850-lunarWidth);
  rule(634);
  function row(label,items,y,colour,fill){
    seal(78,y-41,82,82,fill);
    text(label,119,y-2,51,colour,700,serif,65,'center');
    text(items.join('　'),198,y,51,ink,500,sans,804);
  }
  row('宜',card.yi,741,green,'#e9f2ec');
  row('忌',card.ji,869,red,'#f9ede7');
  [['值日',card.officer],['財神',card.wealth],['喜神',card.joy]].forEach(([label,value],i)=>{
    const left=78+i*362;
    text(label,left,997,37,muted);
    text(value,left+100,997,43,ink,600,sans,105);
  });
  rule(1072);
  text('牛頭角返工貼士',78,1146,42,ink,700,serif);
  text('只供民俗參考',1002,1146,30,muted,400,sans,285,'right');
  const lines=[];
  let part='';
  for(const char of card.tip){
    if(part.length>=22&&!/[。！？，、」]/.test(char)){
      lines.push(part);part='';
    }
    part+=char;
  }
  if(part)lines.push(part);
  lines.forEach((s,i)=>text(s,78,1218+i*58,39,'#50554e',400,sans,924));
}
async function renderPublicPNG(card){
  const loadArt=source=>new Promise(resolve=>{
    const img=new Image();
    img.onload=()=>resolve(img);
    img.onerror=()=>resolve(null);
    img.src=source;
  });
  const [mark]=await Promise.all([loadArt('mark.svg'),document.fonts?.ready]);
  const canvas=document.createElement('canvas');
  canvas.width=1080;canvas.height=1350;
  const ctx=canvas.getContext('2d',{alpha:false});
  if(!ctx)throw new Error('Canvas unavailable');
  drawCard(ctx,card,mark);
  return new Promise((resolve,reject)=>{
    canvas.toBlob(blob=>blob?resolve(blob):reject(new Error('PNG unavailable')),'image/png');
  });
}
