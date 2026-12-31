// node test/music.test.ts
import assert from 'node:assert';
import { TUNE, CHORDS, hz } from '../src/music.ts';
assert.equal(TUNE.length, CHORDS.length);
TUNE.forEach((b, i) => assert.equal(b.reduce((a, n) => a + n[1], 0), 8, `compás ${i + 1}`));
for (const k of [...TUNE.flat().map(n => n[0]).filter(k => k !== '-'), ...CHORDS.flat()]) assert.ok(hz(k) > 80 && hz(k) < 1000, k);
assert.equal(hz('A4'), 440); assert.ok(Math.abs(hz('C#5') - 554.37) < .01);
console.log('música OK');
