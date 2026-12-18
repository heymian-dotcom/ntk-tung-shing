'use strict';
// Sun and Moon apparent ecliptic longitudes. Illumination is an approximation
// based on elongation, shown in the conventional north-up orientation.
function phaseAt(ms){
  const utc=(ms-Date.UTC(2000,0,1,12))/86400000;
  const tt=(utc+ShouXingUtil.dtT(utc))/36525;
  const sun=ShouXingUtil.saLon(tt,-1)*180/Math.PI;
  const degrees=((moonAt(ms).longitude-sun)%360+360)%360;
  const radians=degrees*Math.PI/180;
  const percent=Math.round(50*(1-Math.cos(radians)));
  const label=degrees<6||degrees>=354?'新月':degrees<84?'娥眉月':degrees<96?'上弦月':
    degrees<174?'盈凸月':degrees<186?'滿月':degrees<264?'虧凸月':degrees<276?'下弦月':'殘月';
  return {label,radians,percent};
}

// A small set of geometric marks shared by the calendar and the public poster.
function paintAlmanacSky(ctx,width,height,phase){
  const small=width<=630, tau=Math.PI*2;
  const r=small?Math.min(width*.098,height*.18):Math.min(width*.085,height*.232);
  const x=width*(small?.817:.756),y=height*(small?.38:.46);
  ctx.save();
  const night=ctx.createLinearGradient(0,0,width,height*.6);
  night.addColorStop(0,'#102f30');night.addColorStop(.51,'#164744');night.addColorStop(1,'#0b3034');
  ctx.fillStyle=night;
  ctx.fillRect(0,0,width,height);
  ctx.translate(x,y);
  function circle(x,y,r,fill){
    ctx.fillStyle=fill;ctx.beginPath();ctx.arc(x,y,r,0,tau);ctx.fill();
  }
  function ring(radius,line,colour){
    ctx.lineWidth=line;ctx.strokeStyle=colour;ctx.beginPath();ctx.arc(0,0,radius,0,tau);ctx.stroke();
  }
  function sparkle(a,b,r,c){
    ctx.fillStyle=c;ctx.beginPath();
    ctx.moveTo(a-r,b);ctx.quadraticCurveTo(a,b,a,b-r*1.34);ctx.quadraticCurveTo(a,b,a+r,b);
    ctx.quadraticCurveTo(a,b,a,b+r*1.34);ctx.quadraticCurveTo(a,b,a-r,b);ctx.fill();
  }
  const halo=ctx.createRadialGradient(0,0,r*.35,0,0,r*2.9);
  halo.addColorStop(0,'#cde1c948');halo.addColorStop(.5,'#82c1a116');halo.addColorStop(1,'#90cbb200');
  circle(0,0,r*3,halo);
  let seed=37;
  const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  for(let i=0;i<(small?40:150);i++){
    const a=(random()-.5)*width*.64,b=(random()-.5)*height;
    if(Math.hypot(a,b)<r*1.24||a<-width*(small?.16:.27))continue;
    circle(a,b,(.36+random()*.62)*Math.max(1,r/86),i%3===0?'#f6dc9988':'#cee9dd78');
  }
  ctx.lineWidth=Math.max(.65,r*.008);
  for(const [radius,colour] of [[1.17,'#dbbc777e'],[1.48,'#d8b067a6'],[1.54,'#f4cc863c'],[2.35,'#a6c5ac2f'],[2.86,'#a6c5ac25']]){
    ring(radius*r,ctx.lineWidth,colour);
  }
  ctx.save();
  ctx.rotate(-.28);
  ctx.strokeStyle='#e5be7b66';ctx.lineWidth=Math.max(.6,r*.008);
  ctx.beginPath();ctx.ellipse(0,0,3.22*r,.79*r,0,0,tau);ctx.stroke();
  for(const t of [.4,2.44,3.51,5.9]){
    circle(Math.cos(t)*3.22*r,Math.sin(t)*.79*r,r*.034,'#eec68a');
  }
  ctx.restore();
  for(let i=0;i<120;i++){
    if(small&&i%2)continue;
    const step=i*tau/120,co=Math.cos(step),si=Math.sin(step);
    const len=i%10===0?.15:i%5===0?.095:.045;
    ctx.strokeStyle=i%5?'#dcb97686':'#fedda9';
    ctx.lineWidth=Math.max(.58,r*.011);
    ctx.beginPath();ctx.moveTo(co*r*(1.45-len),si*r*(1.45-len));ctx.lineTo(co*r*1.45,si*r*1.45);ctx.stroke();
  }
  for(const t of [0,Math.PI,Math.PI*1.5])sparkle(1.514*r*Math.cos(t),1.514*r*Math.sin(t),r*.068,'#f9d698');
  for(const [a,b,size] of [[-1.78,-.68,.106],[1.83,.16,.08],[1.26,-1.48,.068],[-2.4,.82,.049],[-1.95,1.11,.057],[2.52,-.96,.038]]){
    sparkle(a*r,b*r,size*r,'#ffdf9e');
  }
  // Trace one circular limb and the elliptical day/night boundary.
  ctx.save();
  ctx.beginPath();ctx.arc(0,0,r,0,tau);ctx.clip();
  const disc=ctx.createRadialGradient(-.3*r,-.46*r,r*.06,0,0,r*1.2);
  disc.addColorStop(0,'#436764');disc.addColorStop(1,'#153637');
  circle(0,0,r,disc);
  const lit=ctx.createLinearGradient(-r*.4,-r,r*.8,r);
  lit.addColorStop(0,'#fff6cb');lit.addColorStop(.62,'#f6d690');lit.addColorStop(1,'#daa453');
  const side=phase.radians<=Math.PI?1:-1;
  ctx.scale(side,1);
  ctx.beginPath();ctx.arc(0,0,r,-Math.PI/2,Math.PI/2);
  for(let j=0;j<=96;j++){
    const theta=Math.PI*(.5-j/96);
    ctx.lineTo(r*Math.cos(phase.radians)*Math.cos(theta),r*Math.sin(theta));
  }
  ctx.closePath();ctx.fillStyle=lit;ctx.fill();
  ctx.scale(side,1);
  // Fine stippling and a few lunar seas, kept in the same place at every phase.
  for(const [u,v,a,b,angle] of [[-.28,-.33,.28,.22,.04],[.26,-.32,.18,.14,-.9],[.42,-.04,.22,.13,.28],[-.59,.1,.19,.31,.35],[-.32,.14,.24,.13,-.16],[.72,-.22,.085,.1,-.14],[-.44,.36,.15,.11,-.38],[.49,.23,.105,.09,0]]){
    ctx.fillStyle='#88552b19';ctx.beginPath();ctx.ellipse(u*r,v*r,a*r,b*r,angle,0,tau);ctx.fill();
  }
  for(let i=0;i<1550;i++){
    circle((random()*2-1)*r,(random()*2-1)*r,.004*r+random()*.016*r,i%2?'#fff8de21':'#92501b0e');
  }
  ctx.restore();
  ring(r,.8,'#fee9b69c');
  ctx.restore();
  return {x,y:y+r*1.76,r};
}
