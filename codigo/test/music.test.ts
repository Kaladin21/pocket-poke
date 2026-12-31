// node test/music.test.ts
import assert from 'node:assert';
import { SONGS, hz, battleSamples } from '../src/music.ts';
for (const [name, { tune, chords, steps }] of Object.entries(SONGS)) {
  assert.equal(chords.length, tune.length);
  tune.forEach((b, i) => assert.equal(b.reduce((a, n) => a + n[1], 0), steps, `${name}, compás ${i + 1}`));
  for (const k of [...tune.flat().map(n => n[0]).filter(k => k !== '-'), ...chords.flat()]) assert.ok(hz(k) > 60 && hz(k) < 1600, k);
}
assert.equal(hz('A4'), 440); assert.ok(Math.abs(hz('C#5') - 554.37) < .01);
const b = await battleSamples(); assert.ok(b.length > 40 * 22050 && b.every(x => Math.abs(x) < 1)); // sin NaN ni saturación
console.log('música OK');
