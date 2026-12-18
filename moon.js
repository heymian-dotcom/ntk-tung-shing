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

// North-up glyph, with one circular limb and an elliptical terminator.
function drawPhase(ctx,x,y,r,phase){
  ctx.save();
  ctx.translate(x,y);
  ctx.scale(phase.radians<=Math.PI?1:-1,1);
  ctx.fillStyle='#454942';
  ctx.beginPath();
  ctx.arc(0,0,r,0,2*Math.PI);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(0,0,r,-Math.PI/2,Math.PI/2);
  for(let j=0;j<=48;j++){
    const theta=Math.PI*(.5-j/48);
    ctx.lineTo(r*Math.cos(phase.radians)*Math.cos(theta),r*Math.sin(theta));
  }
  ctx.fillStyle='#f5e7c6';
  ctx.fill();
  ctx.beginPath();
  ctx.arc(0,0,r,0,Math.PI*2);
  ctx.strokeStyle='#65665d';
  ctx.lineWidth=.095*r;
  ctx.stroke();
  ctx.restore();
}
