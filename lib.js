/* lib.js — פונקציות עזר טהורות של מעקב צמחים (בלי מצב גלובלי ובלי DOM).
   נטען לפני app.js בדפדפן; בבדיקות נטען ישירות ב־Node. */
'use strict';

function esc(s){ return String(s==null?'':s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }

/* ================= תאריכים ================= */
function pad(n){ return String(n).padStart(2,'0'); }
function dateStr(d){ return d.getFullYear() + '-' + pad(d.getMonth()+1) + '-' + pad(d.getDate()); }
function todayStr(){ return dateStr(new Date()); }
function parseDate(s){ if(!s) return null; const p = s.split('-').map(Number); return new Date(p[0], p[1]-1, p[2]); }
function addDays(s, n){ const d = parseDate(s); if(!d) return null; d.setDate(d.getDate()+n); return dateStr(d); }
function diffDays(fromS, toS){ const a = parseDate(fromS), b = parseDate(toS); if(!a||!b) return 0; return Math.round((b - a) / 86400000); }
function fmtDate(s){ const d = parseDate(s); if(!d) return ''; return new Intl.DateTimeFormat('he-IL',{day:'numeric',month:'numeric',year:'numeric'}).format(d); }
function fmtDateTime(dt){ return new Intl.DateTimeFormat('he-IL',{weekday:'long',day:'numeric',month:'numeric'}).format(dt) + ' בשעה ' + pad(dt.getHours()) + ':' + pad(dt.getMinutes()); }

/* ================= לוגיקת טיפול ================= */
function careStatus(last, interval){
  if(!interval || interval <= 0) return null;
  if(!last) return { cls:'due', text:'טרם סומן ביצוע', dueIn:0, never:true };
  const dueDate = addDays(last, interval);
  const d = diffDays(todayStr(), dueDate);
  if(d < 0) return { cls:'over', text:'באיחור של ' + (-d) + (d === -1 ? ' יום' : ' ימים'), dueIn:d };
  if(d === 0) return { cls:'due', text:'היום', dueIn:0 };
  return { cls:'ok', text:'בעוד ' + d + (d === 1 ? ' יום' : ' ימים'), dueIn:d };
}

function nextZoneRun(zone, from){
  if(!zone || !zone.active || !zone.days || zone.days.length === 0) return null;
  const base = from ? new Date(from) : new Date();
  const parts = (zone.time || '06:00').split(':').map(Number);
  for(let i = 0; i < 8; i++){
    const d = new Date(base.getFullYear(), base.getMonth(), base.getDate() + i, parts[0]||0, parts[1]||0, 0, 0);
    if(zone.days.includes(d.getDay()) && d > base) return d;
  }
  return null;
}

/* שמות ידידותיים לנתוני מזג האוויר מהבקר */
function tuyaWeatherName(v){
  const m = { sunny: 'שמשי ☀️', cloudy: 'מעונן ☁️', rainy: 'גשום 🌧️' };
  return m[String(v || '').toLowerCase()] || String(v || '');
}
function tuyaDelayName(v){
  const m = { cancel: 'מבוטלת', delay: 'פעילה', running: 'פעילה' };
  return m[String(v || '').toLowerCase()] || String(v || '');
}
function fmtCountdown(s){
  s = Number(s);
  if(!s) return '';
  if(s >= 60) return Math.round(s / 60) + ' דקות';
  return s + ' שנ׳';
}

/* ייצוא לבדיקות (בדפדפן אין module — נשאר לא פעיל) */
if (typeof module !== 'undefined' && module.exports){
  module.exports = { esc, pad, dateStr, todayStr, parseDate, addDays, diffDays, fmtDate, fmtDateTime, careStatus, nextZoneRun, tuyaWeatherName, tuyaDelayName, fmtCountdown };
}
