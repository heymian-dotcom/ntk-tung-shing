const icons = {
  hide:'<path d="m3 3 18 18M9 5.7c5-2 10 1.2 13 6.3a17 17 0 0 1-3 3.7M6 7A15 15 0 0 0 2 12c4 6 9 8.4 15 5M10 10a3 3 0 0 0 4 4"/>',
  night:'<path d="M20.8 14.2a9 9 0 1 1-11-11 7.8 7.8 0 0 0 11 11Z"/>',
  sun:'<circle cx="12" cy="12" r="4.5"/><path d="M12 1v3m0 16v3M1 12h3m16 0h3M4.2 4.2l2.1 2.1m11.4 11.4 2.1 2.1M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1"/>',
  cloud:'<path d="M6 19a4.6 4.6 0 0 1-.8-9.1 6.5 6.5 0 0 1 12.7 1A4.1 4.1 0 1 1 18 19Z"/>',
  rain:'<path d="M6 15a4 4 0 0 1-.6-8A6 6 0 0 1 17 8a3.6 3.6 0 1 1 1 7M9 14l-2 5m6-5-3 8m7-8-2 5"/>',
  alert:'<path d="M10 4Q12 .8 14 4l8 14q1 2.5-2 2.5H4q-3 0-2-2.5L10 4Z"/><path d="M12 9v4m0 3.4v.1"/>',
  arrow:'<path d="M5 19 19 5M6 5h13v13"/>',
  picture:'<rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="8.5" cy="8.5" r="1.7"/><path d="m3 17 5-4 3 2 5-5 5 5"/>',
  pin:'<path d="M20 10c0 5.5-8 12-8 12S4 15.5 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.7"/>',
  share:'<circle cx="18" cy="5" r="3"/><circle cx="18" cy="19" r="3"/><circle cx="6" cy="12" r="3"/><path d="m8.6 10.5 6.8-4m-6.8 7 6.8 4"/>',
  calendar:'<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M7.5 3v4m9-4v4M3 10h18M7.5 14H8m4 0h.5m4 0h.1M7.5 17.4H8m4 0h.5"/>',
  prev:'<path d="m14.5 5.8-6 6.2 6 6.2"/>',
  next:'<path d="m9.5 5.8 6 6.2-6 6.2"/>',
  book:'<path d="M12 6Q8 3 2 4.5v15q6-1.5 10 1.5 4-3 10-1.5v-15Q16 3 12 6v15M5 9q2-.3 4 .6m-4 3q2-.3 4 .6M15 9.6q2-.9 4-.6m-4 4.2q2-.9 4-.6"/>',
  plus:'<circle cx="12" cy="12" r="9"/><path d="M8 12h8m-4-4v8"/>',
  stars:'<path d="M9.7 4.5c1.3 6.8 2.4 7.8 8.4 9.1-6 1.3-7.1 2.4-8.4 9-1.3-6.6-2.4-7.7-8.4-9 6-1.3 7.1-2.3 8.4-9.1ZM18 1.5c.6 3.3 1.3 4.1 4.5 4.7-3.2.7-3.9 1.4-4.5 4.6-.7-3.2-1.3-3.9-4.5-4.6C16.7 5.6 17.3 4.8 18 1.5Z"/><path d="M19.5 17v4.5m-2.25-2.25h4.5"/>',
  time:'<circle cx="12" cy="12" r="9.4"/><path d="M12 6.5V12l4 2.4"/>',
  lock:'<rect x="4.5" y="10.5" width="15" height="11" rx="2"/><path d="M7 10V7a5 5 0 0 1 10 0v3m-5 5v2"/>',
  info:'<circle cx="12" cy="12" r="9"/><path d="M12 11v5m0-9v.4"/>',
  reset:'<path d="M3.5 10a8.7 8.7 0 1 1 1.3 7M3.5 4v6h6"/>',
  close:'<path d="m6 6 12 12M6 18 18 6"/>',
  copy:'<rect x="8" y="8" width="12" height="13" rx="2"/><path d="M15 5V3H4v13h1"/>'
};
function icon(key){
  return '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">'+icons[key]+'</svg>';
}

// Twelve small ink portraits, in order of the earthly branches.
function portrait(index) {
  const draw = (line, fill='none') => '<path d="'+line+'" fill="'+fill+'"/>';
  const mint='#dbe9df', cream='#fffcf3', ink='currentColor';
  const reflect = shape => shape+'<g transform="translate(48 0) scale(-1 1)">'+shape+'</g>';
  const eyes = (x,y) => reflect('<ellipse cx="'+x+'" cy="'+y+'" rx="1.6" ry="2.1" fill="currentColor" stroke="none"/>');
  const snout = draw('M21 30Q24 29 27 30L24 33Z',ink)+draw('M24 33q-1 4-5 2m5-2q1 4 5 2');
  const whiskers = reflect(draw('M4 29l9 2M4 35l9-1'));
  const animals = [
    reflect(draw('M11 24C-4 21 2 1 13 5q6 2 7 10',mint)+draw('M8 17q-3-8 5-7'))+
    draw('M24 12C13 12 13 21 9 26s7 14 15 16c8-2 19-11 15-16s-4-14-15-14Z',cream)+eyes(17.5,25.5)+whiskers+draw('M21 34Q24 33 27 34l-3 3Z',ink),
    reflect(draw('M19 14Q10 15 8 5q-5 10 6 14M12 18Q5 15 2 19q4 7 9 4',mint))+
    draw('M11 22c0-9 5-10 13-10s13 1 13 10v9H11Z',cream)+eyes(17,23)+draw('M24 28c6 0 13-2 13 6s-8 8-13 8-13 0-13-8 7-6 13-6Z',mint)+reflect(draw('M17 33l2 2M15 18l3-1')),
    reflect(draw('M8 20Q3 12 12 9q5-1 7 5',mint)+draw('M10 16q1-4 5-3'))+
    draw('M24 12C7 11 5 25 7 32c2 6 9 10 17 10s15-4 17-10c2-7 0-21-17-20Z',cream)+
    draw('M18 16h12m-10 4h8m-4-6v9M7 24l5 2m-6 4 6 1m29-7-5 2m6 4-6 1')+eyes(17,26)+snout,
    draw('M13 22C-1-3 16-4 21 19h6C32-4 49-3 35 22c13 17-1 20-11 20S0 39 13 22Z',cream)+reflect(draw('M12 9l4 9'))+eyes(16,28)+snout,
    reflect(draw('M18 14Q13 12 13 4m1 6q-6 0-7-5M15 17 5 14l5 9-6 5 7 3-3 6q9 0 11-4',mint))+
    draw('M24 12q-14 0-11 19h22q3-19-11-19Z',cream)+draw('M13 20q6-1 8 5m14-5q-6-1-8 5M21 16l3 3 3-3')+eyes(17,24)+
    draw('M16 40Q9 28 24 28t8 12q-8 5-16 0Z',mint)+reflect(draw('M19 33v1m-4 1Q4 29 3 41')),
    draw('M16 36C33 35 2 11 23 6c13-3 21 10 13 15q-3 2-9 1c8 14 6 18-8 17',mint)+
    draw('M23 22q-4 6 2 12m-4-8 4-1m-3 5 4-1M30 15l.1 1M33 23q0 6 6 5m-3-1 2 4')+
    draw('M35 35q-5-5-19-3Q8 33 10 37 4 37 4 32q-5 11 16 10h14q11 0 9-6-1-3-8-1ZM10 37q12 1 25-2',cream),
    draw('M31 12Q44 15 43 37l-5-3v7l-10-5',mint)+
    draw('M13 19 8 6q8 1 11 7h10q3-6 10-7l-5 13-1 17q-1 6-10 6t-11-7Z',cream)+
    draw('M15 16q8-10 18-4-5 8-15 7l4-4Z',mint)+eyes(17,24)+draw('M13 32q11-5 20 0m-15 3 1 1m9-1 1 1'),
    reflect(draw('M16 12C3 2-3 24 10 25q6 0 4-8-4-4-6 0l1 3M14 25l-8 4q4 5 10 2',mint))+
    draw('M12 21C2 15 17 5 20 10Q24 4 29 10 41 8 37 20l-3 14q-10 16-20 0Z',cream)+draw('M13 19q4 5 7 1 4 4 8 0 4 3 8-1')+eyes(18,26)+snout,
    reflect(draw('M11 22Q1 19 2 27q1 6 9 5',cream))+
    draw('M24 42C1 42 3 12 18 11l-2-4q26 1 24 21-1 14-16 14Z',mint)+
    draw('M24 19C15 9 5 22 14 29 4 42 44 42 34 29c9-7-1-20-10-10Z',cream)+eyes(17.5,24)+draw('M20 33q4 3 8 0m-6-5 .4.1m3-.1 .4.1'),
    draw('M14 18Q7 2 20 10q4-13 9 0 11-7 6 8m-16 14c-8 11 5 15 5 6 1 9 13 5 5-6',mint)+
    draw('M24 15Q8 13 8 27l-3 6q7 5 19 1 12 4 19-1l-3-6q0-14-16-12Z',cream)+eyes(16,24)+draw('M18 30l6-4 6 4-6 5Z',mint),
    draw('M24 12Q9 8 9 26t15 15q15 2 15-15T24 12Z',cream)+reflect(draw('M18 12Q7 3 3 24q1 8 6 7 4-2 5-13',mint))+eyes(17,24)+snout,
    reflect(draw('M13 23 5 10q11-3 15 4',mint))+
    draw('M24 13C9 11-6 42 24 42s15-31 0-29Z',cream)+eyes(16,25)+draw('M24 28c11 0 11 11 0 11s-11-11 0-11Z',mint)+reflect(draw('M21 32v2'))
  ];
  return '<svg viewBox="0 0 48 48" aria-hidden="true" stroke="currentColor" stroke-width="2.05" stroke-linecap="round" stroke-linejoin="round" fill="none">'+animals[index]+'</svg>';
}
