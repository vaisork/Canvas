import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { horizontalFov, isLensCompatible, calculateWatts } from '../core.js';

const inventory = JSON.parse(await readFile(new URL('../equipo.json', import.meta.url), 'utf8'));

test('50 mm en full frame da aproximadamente 39.6° horizontal', () => {
  assert.ok(Math.abs(horizontalFov(50, 36) * 180 / Math.PI - 39.6) < 0.1);
});

test('un lente EF-S no se monta en la Canon 5D full frame', () => {
  const efS = inventory.lenses.find(lens => lens.id === 'efs1855');
  assert.equal(isLensCompatible(efS, 'full-frame'), false);
  assert.equal(isLensCompatible(efS, 'canon-aps-c'), true);
});

test('SK400 más dos MS300 suman 1000 W', () => {
  assert.equal(calculateWatts([
    {type:'light',gear:'sk400'},
    {type:'light',gear:'ms300'},
    {type:'light',gear:'ms300'}
  ], inventory), 1000);
});
