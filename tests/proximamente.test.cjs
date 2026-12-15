const { test } = require('node:test');
const assert = require('node:assert/strict');
const { proximos, ahoraMX } = require('../proximamente/app.js');
const data = JSON.parse(require('node:fs').readFileSync(require('node:path').join(__dirname, '../proximamente/eventos.json'), 'utf8'));
const f = (x) => proximos(data, x).map(d => d.fecha + ':' + d.items.length);

test('martes 15 dic noche: sin hoy, mañana lun/mié expandidos, cine y cata', () => {
  assert.deepEqual(f({ fecha: '2026-12-15', min: 22 * 60 }), ['2026-12-16:1', '2026-12-17:1', '2026-12-19:1', '2026-12-21:1']);
});
test('hoy solo si queda algo y nunca días pasados', () => {
  assert.deepEqual(f({ fecha: '2026-12-16', min: 18 * 60 })[0], '2026-12-16:1');
  assert.notEqual(f({ fecha: '2026-12-16', min: 20 * 60 + 31 })[0], '2026-12-16:1');
  assert.ok(f({ fecha: '2026-12-16', min: 0 }).every(s => s.slice(0, 10) >= '2026-12-16'));
});
test('desde, hasta y excepciones', () => {
  const d = { recurrentes: [{ dias_semana: [1], inicio: '10:00', desde: '2026-12-14', hasta: '2026-12-21', excepciones: ['2026-12-21'] }] };
  assert.deepEqual(proximos(d, { fecha: '2026-12-08', min: 0 }, 14).map(x => x.fecha), ['2026-12-14']);
});
test('fuera de 7 días no sale; sin nada, lista vacía', () => {
  assert.deepEqual(proximos({ eventos: data.eventos }, { fecha: '2027-03-01', min: 0 }), []);
  assert.deepEqual(proximos({ eventos: [{ fecha: '2026-12-30', inicio: '10:00' }] }, { fecha: '2026-12-15', min: 0 }), []);
});
test('ahoraMX da fecha y minutos', () => {
  assert.deepEqual(ahoraMX(new Date('2026-12-16T03:30:00Z')), { fecha: '2026-12-15', min: 21 * 60 + 30 });
});
