/* בדיקות יחידה לפונקציות הטהורות ב־lib.js — הרצה: node --test tests/ */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const lib = require('../lib.js');

test('esc escapes HTML special chars', () => {
  assert.equal(lib.esc('<a href="x">&\''), '&lt;a href=&quot;x&quot;&gt;&amp;&#39;');
  assert.equal(lib.esc(null), '');
  assert.equal(lib.esc('רגיל'), 'רגיל');
});

test('pad and dateStr', () => {
  assert.equal(lib.pad(3), '03');
  assert.equal(lib.pad(12), '12');
  assert.equal(lib.dateStr(new Date(2026, 0, 5)), '2026-01-05');
  assert.equal(lib.dateStr(new Date(2026, 11, 31)), '2026-12-31');
});

test('parseDate / addDays / diffDays round-trip', () => {
  assert.equal(lib.parseDate(''), null);
  assert.equal(lib.parseDate(null), null);
  assert.equal(lib.addDays('2026-01-31', 1), '2026-02-01');
  assert.equal(lib.addDays('2026-12-31', 1), '2027-01-01');
  assert.equal(lib.addDays('2026-03-01', -1), '2026-02-28');
  assert.equal(lib.addDays(null, 3), null);
  assert.equal(lib.diffDays('2026-01-01', '2026-01-10'), 9);
  assert.equal(lib.diffDays('2026-01-10', '2026-01-01'), -9);
  assert.equal(lib.diffDays('', '2026-01-01'), 0);
});

test('fmtDate handles empty input', () => {
  assert.equal(lib.fmtDate(''), '');
  assert.equal(lib.fmtDate(null), '');
  assert.ok(lib.fmtDate('2026-01-05').includes('2026'));
});

test('careStatus branches', () => {
  assert.equal(lib.careStatus('2026-01-01', 0), null);
  assert.equal(lib.careStatus('2026-01-01', -3), null);
  const never = lib.careStatus(null, 7);
  assert.equal(never.cls, 'due');
  assert.equal(never.never, true);
  const today = lib.todayStr();
  const dueToday = lib.careStatus(lib.addDays(today, -7), 7);
  assert.equal(dueToday.cls, 'due');
  assert.equal(dueToday.dueIn, 0);
  const overdue = lib.careStatus(lib.addDays(today, -10), 7);
  assert.equal(overdue.cls, 'over');
  assert.equal(overdue.dueIn, -3);
  const future = lib.careStatus(today, 5);
  assert.equal(future.cls, 'ok');
  assert.equal(future.dueIn, 5);
});

test('nextZoneRun finds the next scheduled slot', () => {
  // 2026-12-11 is a Friday (day 5). Zone runs Sat(6)+Sun(0) at 06:00.
  const zone = { active: true, days: [6, 0], time: '06:00' };
  const from = new Date(2026, 11, 11, 7, 0); // Friday 07:00
  const next = lib.nextZoneRun(zone, from);
  assert.equal(lib.dateStr(next), '2026-12-12');
  assert.equal(next.getHours(), 6);
  // Same-day later run: Friday zone at 18:00, from Friday 07:00 -> today 18:00
  const zone2 = { active: true, days: [5], time: '18:00' };
  const next2 = lib.nextZoneRun(zone2, from);
  assert.equal(lib.dateStr(next2), '2026-12-11');
  assert.equal(next2.getHours(), 18);
  // Inactive / empty days -> null
  assert.equal(lib.nextZoneRun({ active: false, days: [5], time: '06:00' }, from), null);
  assert.equal(lib.nextZoneRun({ active: true, days: [], time: '06:00' }, from), null);
  assert.equal(lib.nextZoneRun(null, from), null);
});

test('careStatus Hebrew singular/plural text', () => {
  const today = lib.todayStr();
  const oneOver = lib.careStatus(lib.addDays(today, -8), 7);
  assert.equal(oneOver.text, 'באיחור של 1 יום');
  const twoOver = lib.careStatus(lib.addDays(today, -9), 7);
  assert.equal(twoOver.text, 'באיחור של 2 ימים');
  const inOne = lib.careStatus(lib.addDays(today, -6), 7);
  assert.equal(inOne.text, 'בעוד 1 יום');
  const inTwo = lib.careStatus(lib.addDays(today, -5), 7);
  assert.equal(inTwo.text, 'בעוד 2 ימים');
});

test('nextZoneRun wraps to next week when needed', () => {
  // Zone runs only on Fridays (5) at 06:00; from Friday 07:00 the next run is next week's Friday.
  const zone = { active: true, days: [5], time: '06:00' };
  const from = new Date(2026, 11, 11, 7, 0); // Friday 2026-12-11 07:00
  const next = lib.nextZoneRun(zone, from);
  assert.equal(lib.dateStr(next), '2026-12-18');
});

test('tuya name helpers', () => {
  assert.equal(lib.tuyaWeatherName('sunny'), 'שמשי ☀️');
  assert.equal(lib.tuyaWeatherName('RAINY'), 'גשום 🌧️');
  assert.equal(lib.tuyaWeatherName('cloudy'), 'מעונן ☁️');
  assert.equal(lib.tuyaWeatherName('weird'), 'weird');
  assert.equal(lib.tuyaWeatherName(''), '');
  assert.equal(lib.tuyaDelayName('cancel'), 'מבוטלת');
  assert.equal(lib.tuyaDelayName('delay'), 'פעילה');
  assert.equal(lib.tuyaDelayName('running'), 'פעילה');
  assert.equal(lib.tuyaDelayName(null), '');
});

test('fmtCountdown', () => {
  assert.equal(lib.fmtCountdown(0), '');
  assert.equal(lib.fmtCountdown(45), '45 שנ׳');
  assert.equal(lib.fmtCountdown(59), '59 שנ׳');
  assert.equal(lib.fmtCountdown(60), '1 דקות');
  assert.equal(lib.fmtCountdown(600), '10 דקות');
  assert.equal(lib.fmtCountdown('90'), '2 דקות');
  assert.equal(lib.fmtCountdown('abc'), '');
});

test('fmtDateTime formats weekday, date and padded time', () => {
  const s = lib.fmtDateTime(new Date(2026, 0, 5, 9, 7)); // Monday 2026-01-05 09:07
  assert.ok(s.includes('5.1'));
  assert.ok(s.endsWith('בשעה 09:07'));
});

test('addDays across a leap day', () => {
  assert.equal(lib.addDays('2024-02-28', 1), '2024-02-29');
  assert.equal(lib.addDays('2024-02-29', 1), '2024-03-01');
});

test('nextZoneRun default time is 06:00 when time is missing', () => {
  const zone = { active: true, days: [6] }; // Saturdays, no time property
  const from = new Date(2026, 11, 11, 7, 0); // Friday 07:00
  const next = lib.nextZoneRun(zone, from);
  assert.equal(lib.dateStr(next), '2026-12-12');
  assert.equal(next.getHours(), 6);
  assert.equal(next.getMinutes(), 0);
});
