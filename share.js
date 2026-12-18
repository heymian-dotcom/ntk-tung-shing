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

// Redraw only the public card on a clean surface. No screen or DOM capture.
function drawCard(ctx,card,art){
  const ink='#183f3b',green='#1c7261',red='#c44428',cream='#fff3d5',muted='#596b60';
  const serif='Almanac, "Songti TC", "Noto Serif CJK HK", serif';
  const sans='"PingFang HK", "Microsoft JhengHei", "Noto Sans CJK HK", sans-serif';
  const text=(s,x,y,size,colour=ink,align='left',max=980,face=sans,weight=500)=>{
    ctx.fillStyle=colour;
    ctx.font=weight+' '+size+'px '+face;
    ctx.textBaseline='middle';ctx.textAlign=align;
    ctx.fillText(s,x,y,max);
  };
  function box(x,y,w,h,r,fill){
    ctx.fillStyle=fill;
    ctx.beginPath();
    ctx.moveTo(x+r,y);
    ctx.arcTo(x+w,y,x+w,y+h,r);ctx.arcTo(x+w,y+h,x,y+h,r);
    ctx.arcTo(x,y+h,x,y,r);ctx.arcTo(x,y,x+w,y,r);
    ctx.closePath();ctx.fill();
  }
  ctx.fillStyle='#fffefa';ctx.fillRect(0,0,1080,1350);
  const phase=phaseAt(Date.parse(card.today+'T12:00:00+08:00'));
  const dial=paintAlmanacSky(ctx,1080,555,phase);
  if(art.mark)ctx.drawImage(art.mark,62,58,61,61);
  text('牛頭角日曆',art.mark?144:62,92,43,cream,'left',355,serif,700);
  text(card.year+' 年',65,199,42,'#f5d391','left',235,serif,600);
  text(card.month+'月'+card.day+'日',55,301,103,cream,'left',490,serif,700);
  const right=Math.min(490,ctx.measureText(card.month+'月'+card.day+'日').width)+81;
  box(right,241,50,115,8,red);
  [...card.weekday].forEach((s,i)=>text(s,right+25,265+34*i,30,'#fffefa','center',46,serif,700));
  text(card.lunar,62,420,46,cream,'left',495,sans,600);
  text(card.ganzhi,64,486,35,'#d3e4dc','left',525);
  text(phase.label,dial.x,dial.y+20,37,'#f8dea4','center',238,serif,600);
  ctx.fillStyle='#d6b775';ctx.fillRect(0,555,1080,4);
  function row(label,items,y,colour){
    box(60,y-42,84,84,42,colour);
    text(label,102,y,51,'#fffefa','center',75,serif,700);
    text(items.join('　'),182,y,52,ink,'left',840,sans,600);
  }
  row('宜',card.yi,677,green);row('忌',card.ji,795,red);
  ctx.fillStyle='#dbddcf';ctx.fillRect(60,876,960,2);
  [['值日',card.officer],['財神',card.wealth],['喜神',card.joy]].forEach(([label,value],i)=>{
    const x=82+i*337;
    text(label,x,941,37,muted);
    text(value,x+108,941,45,ink,'left',130,sans,700);
    if(i<2){ctx.fillStyle='#d7d9cb';ctx.fillRect(x+286,919,2,42)}
  });
  box(50,1002,980,253,26,'#fcf1dc');
  if(art.tea)ctx.drawImage(art.tea,77,1052,143,137);
  const start=art.tea?250:93;
  text('牛頭角返工貼士',start,1052,41,'#984322','left',720,serif,700);
  const lines=[];
  let part='';
  for(const char of card.tip){
    if(part.length>=19&&!/[。！？，、」]/.test(char)){
      lines.push(part);part='';
    }
    part+=char;
  }
  if(part)lines.push(part);
  lines.forEach((s,i)=>text(s,start,(lines.length<3?1123:1110)+i*51,38,'#4d4536','left',993-start));
  text('香港時間',60,1300,31,muted);
  text('通勝宜忌節錄・只供民俗參考',1020,1300,31,muted,'right');
}
async function renderPublicPNG(card){
  const loadArt=source=>new Promise(resolve=>{
    const img=new Image();
    img.onload=()=>resolve(img);
    img.onerror=()=>resolve(null);
    img.src=source;
  });
  const [mark,tea]=await Promise.all([loadArt('mark.svg'),loadArt('tea.svg'),document.fonts?.ready]);
  const canvas=document.createElement('canvas');
  canvas.width=1080;canvas.height=1350;
  const ctx=canvas.getContext('2d',{alpha:false});
  if(!ctx)throw new Error('Canvas unavailable');
  drawCard(ctx,card,{mark,tea});
  return new Promise((resolve,reject)=>{
    canvas.toBlob(blob=>blob?resolve(blob):reject(new Error('PNG unavailable')),'image/png');
  });
}
