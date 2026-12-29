const { test } = require('node:test');
const assert = require('node:assert/strict');
const { proximos, ahoraMX, ics, waEnlace } = require('../proximamente/app.js');
const data = JSON.parse(require('node:fs').readFileSync(require('node:path').join(__dirname, '../proximamente/eventos.json'), 'utf8'));
const f = (x, dias) => proximos(data, x, dias).map(d => d.fecha + ':' + d.items.length);

test('martes 15 dic noche: sin hoy, mañana lun/mié expandidos, jueves cine + Cenarma 7 a 8 pm, cata, Mark domingo', () => {
  assert.deepEqual(f({ fecha: '2026-12-15', min: 22 * 60 }, 7), ['2026-12-16:2', '2026-12-17:2', '2026-12-19:1', '2026-12-20:1', '2026-12-21:1']);
});
test('hoy solo si queda algo y nunca días pasados', () => {
  assert.deepEqual(f({ fecha: '2026-12-16', min: 18 * 60 })[0], '2026-12-16:2');
  assert.notEqual(f({ fecha: '2026-12-16', min: 22 * 60 + 1 })[0].slice(0, 10), '2026-12-16');
  assert.ok(f({ fecha: '2026-12-16', min: 0 }).every(s => s.slice(0, 10) >= '2026-12-16'));
});
test('desde, hasta y excepciones', () => {
  const d = { recurrentes: [{ dias_semana: [1], inicio: '10:00', desde: '2026-12-14', hasta: '2026-12-21', excepciones: ['2026-12-21'] }] };
  assert.deepEqual(proximos(d, { fecha: '2026-12-08', min: 0 }, 14).map(x => x.fecha), ['2026-12-14']);
});
test('fuera de 21 días no sale; sin nada, lista vacía', () => {
  assert.deepEqual(proximos({ eventos: data.eventos }, { fecha: '2027-03-01', min: 0 }), []);
  assert.deepEqual(proximos({ eventos: [{ fecha: '2027-01-05', inicio: '10:00' }] }, { fecha: '2026-12-15', min: 0 }), []);
  assert.deepEqual(proximos({ eventos: [{ fecha: '2027-01-04', inicio: '10:00' }] }, { fecha: '2026-12-15', min: 0 }).map(d => d.fecha), ['2027-01-04']);
});
test('ahoraMX da fecha y minutos', () => {
  assert.deepEqual(ahoraMX(new Date('2026-12-16T03:30:00Z')), { fecha: '2026-12-15', min: 21 * 60 + 30 });
});
test('ics: hora local CDMX, fin opcional, escapes y líneas de 75 octetos', () => {
  const x = { titulo: 'Cata creativa: vino, arte; y más', organizador: 'Lule Detalles', inicio: '17:30', nota: 'Opción sin alcohol y kids. '.repeat(5) };
  const t = ics(x, '2026-12-19', 'https://canvas90.mx/novedades/lule-diciembre/', new Date('2026-12-15T12:00:00Z'));
  assert.match(t, /\r\nDTSTART;TZID=America\/Mexico_City:20261219T173000\r\n/);
  assert.match(t, /TZOFFSETTO:-0600/);
  assert.doesNotMatch(t, /DTEND/);
  assert.match(t, /SUMMARY:Cata creativa: vino\\, arte\\; y más/);
  assert.match(t, /DTSTAMP:20261215T120000Z/);
  assert.ok(t.split('\r\n').every(l => Buffer.byteLength(l) <= 75));
  assert.match(ics({ ...x, fin: '20:30' }, '2026-12-19'), /DTEND;TZID=America\/Mexico_City:20261219T203000/);
});
test('WhatsApp del responsable: México 52+10 o EE. UU. 1+10', () => {
  const ev = data.eventos.find(e => e.organizador === 'Lule Detalles');
  const u = waEnlace(ev, '2026-12-19');
  assert.ok(u.startsWith('https://wa.me/525669593861?text='));
  assert.match(decodeURIComponent(u), /Próximamente en Canvas: Cata creativa.*sábado 19 de diciembre a las 5:30 pm/);
  assert.ok(waEnlace(data.recurrentes.find(r => r.organizador === 'Mark García'), '2026-12-16').startsWith('https://wa.me/15596208838?'));
  assert.equal(waEnlace({ whatsapp: '7221234567', titulo: 'x', inicio: '10:00' }, '2026-12-16'), null);
  assert.match(waEnlace({ whatsapp: '527221234567', whatsapp_texto: 'Hola Mike', titulo: 'x', inicio: '10:00' }, '2026-12-16'), /text=Hola%20Mike$/);
});
test('Cenarma: jueves 17/12 de 7:00 a 8:00 pm (por evento)', () => {
  const j = proximos(data, { fecha: '2026-12-17', min: 0 })[0];
  const c = j.items.find(x => x.organizador === 'Cenarma');
  assert.deepEqual([j.fecha, c.inicio, c.fin], ['2026-12-17', '19:00', '20:00']);
});
test('la lista no pasa de hoy+20 (igual que la tira de 21 días)', () => {
  const s = proximos(data, { fecha: '2026-12-16', min: 0 });
  assert.ok(s.every(d => d.fecha <= '2027-01-05'));
});
test('WhatsApp acepta México 52+10 y EE. UU. 1+10', () => {
  const ok = n => waEnlace({ whatsapp: n, titulo: 't', inicio: '19:00' }, '2026-12-16');
  assert.ok(ok('15596208838')); assert.ok(ok('527221228165')); assert.equal(ok('5217221228165'), null);
});
test('Mark lun y mié hasta el 31/01/2027; Cenarma solo por evento', () => {
  assert.ok(proximos(data, { fecha: '2027-01-26', min: 0 }).some(d => d.items.some(x => x.organizador === 'Mark García')));
  assert.ok(!proximos(data, { fecha: '2027-02-01', min: 0 }).some(d => d.items.some(x => x.organizador === 'Mark García')));
  assert.ok(!proximos(data, { fecha: '2026-12-23', min: 0 }).some(d => d.items.some(x => x.organizador === 'Cenarma')));
});
test('cine 17/12 cancelado: sigue en la lista marcado, sin WhatsApp de apartar', () => {
  const c = data.eventos.find(e => /Duro de matar/.test(e.titulo));
  assert.equal(c.cancelado, true);
  assert.ok(proximos(data, { fecha: '2026-12-16', min: 0 }).some(d => d.items.some(x => x.cancelado)));
});
test('Mark también domingos 11:00 am, sin hora de fin', () => {
  const d = proximos(data, { fecha: '2026-12-19', min: 0 }).find(x => x.fecha === '2026-12-20');
  const m = d.items.find(x => x.organizador === 'Mark García');
  assert.deepEqual([m.inicio, m.fin], ['11:00', null]);
});
test('Mark: segundo WhatsApp de México en sus dos recurrentes', () => {
  const m = data.recurrentes.filter(r => r.organizador === 'Mark García');
  assert.equal(m.length, 2);
  m.forEach(r => assert.ok(waEnlace({ ...r, whatsapp: r.whatsapp2 }, '2026-12-16').startsWith('https://wa.me/525662900122?')));
});
test('Allegoría: folklórico 5:30 y dance fitness 6:30 pm, lun y mié desde 11/01/2027, informes por Instagram, sin WhatsApp ni precio', () => {
  const al = (fecha) => proximos(data, { fecha, min: 0 }).flatMap(d => d.items.map(x => ({ ...x, f: d.fecha }))).filter(x => /Allegor/.test(x.organizador));
  assert.deepEqual(al('2027-01-11').filter(x => x.f === '2027-01-11').map(x => x.inicio + '-' + x.fin).sort(), ['17:30-18:30', '18:30-19:30']);
  assert.ok(!al('2027-01-11').some(x => x.f === '2027-01-12')); // martes: sin clases de Allegoría
  assert.equal(al('2026-12-10').length, 0); // hasta hoy+20 = 31/12: nada en diciembre
  const r = data.recurrentes.filter(x => /Allegor/.test(x.organizador));
  assert.equal(r.length, 2);
  r.forEach(x => { assert.equal(x.whatsapp, undefined); assert.match(x.nota, /mensaje a @allegoria\.danza/); assert.ok(!/\$|Inscripciones/.test(x.nota)); });
});
test('3 semanas: el 28/12 se ven Allegoría del 11/01 y Mark, y nada pasa del día 21', () => {
  const r = proximos(data, { fecha: '2026-12-28', min: 0 });
  const o = r.flatMap(d => d.items.map(x => d.fecha + ' ' + x.organizador));
  assert.ok(o.some(x => /^2027-01-11 Allegor/.test(x)));
  assert.ok(o.some(x => /^2027-01-04 Mark/.test(x)));
  assert.ok(r.every(d => d.fecha <= '2027-01-17'));
  assert.ok(r.some(d => d.fecha >= '2027-01-15'));
});
