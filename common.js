// 3 января 2027, 14:00 (UTC+5)
(function(){
  const T = new Date('2027-01-03T14:00:00+05:00');
  const el = id => document.getElementById(id);
  function tick(){
    const s = Math.max(0,(T-Date.now())/1000);
    if(!s){ const c=el('count'); if(c) c.style.display='none'; return; }
    el('d').textContent=Math.floor(s/86400);
    el('h').textContent=Math.floor(s%86400/3600);
    el('m').textContent=Math.floor(s%3600/60);
  }
  if(el('count')){ tick(); setInterval(tick,30000); }
  const cal = el('cal');
  if(cal) cal.addEventListener('click',()=>{
    const ics=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//shildehana//RU','BEGIN:VEVENT',
      'UID:turar-shildehana-20270103','DTSTAMP:20261213T000000Z',
      'DTSTART:20270103T090000Z','DTEND:20270103T130000Z',
      'SUMMARY:Шілдехана Тұрара · 40 шелпек',
      'LOCATION:Ресторан «Мармарис»\\, ул. Куанышбаева 49б',
      'BEGIN:VALARM','TRIGGER:-P1D','ACTION:DISPLAY','DESCRIPTION:Завтра шілдехана Тұрара','END:VALARM',
      'END:VEVENT','END:VCALENDAR'].join('\r\n');
    const a=document.createElement('a');
    a.href=URL.createObjectURL(new Blob([ics],{type:'text/calendar'}));
    a.download='turar-shildehana.ics'; a.click();
  });
})();
