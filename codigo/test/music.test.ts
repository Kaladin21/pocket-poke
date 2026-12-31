// node test/music.test.ts
import assert from 'node:assert';
import { SONGS, hz } from '../src/music.ts';
for (const [name, { tune, chords }] of Object.entries(SONGS)) {
  assert.equal(tune.length, 16); assert.equal(chords.length, 16);
  tune.forEach((b, i) => assert.equal(b.reduce((a, n) => a + n[1], 0), 8, `${name}, compás ${i + 1}`));
  for (const k of [...tune.flat().map(n => n[0]).filter(k => k !== '-'), ...chords.flat()]) assert.ok(hz(k) > 80 && hz(k) < 1300, k);
}
assert.equal(hz('A4'), 440); assert.ok(Math.abs(hz('C#5') - 554.37) < .01);
console.log('música OK');
