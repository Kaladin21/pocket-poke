import * as E from '../src/engine'; import * as A from '../src/api'; import * as T from '../src/tower'; import { route } from './real.mjs'; import assert from 'node:assert';
(globalThis as any).fetch = async (u: string) => { const j = route(u.split('/v2/')[1].replace(/\/$/, '')); return j ? { ok: true, status: 200, json: async () => JSON.parse(JSON.stringify(j)) } : { ok: false, status: 404 }; };
const seed = (s: number) => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
E.setRng(seed(7));
const base = (o: any) => ({ id: 1, name: 'X', types: ['normal'], base: [80, 80, 80, 80, 80, 80], growth: 'medium', yieldExp: 100, effort: [0, 0, 0, 0, 0, 0], weight: 100, spr: {}, cry: '', ...o });
const moves: any = new Proxy({}, { get: (_, k: string) => route('move/' + k) });
// 1. ejemplo clásico: Garchomp Nv.78, base 108/130/95/80/85/102, IV 24/12/30/16/23/5, EV 74/190/91/48/84/23, Firme → 289/278/193/135/171/171
const g = E.newMon(base({ base: [108, 130, 95, 80, 85, 102] }), 78, []); g.iv = [24, 12, 30, 16, 23, 5]; g.ev = [74, 190, 91, 48, 84, 23]; g.nature = 3; assert.deepEqual(E.statsOf(g), [289, 278, 193, 135, 171, 171]);
// 2. ejemplo de daño: Glaceon Nv.75 (At 123) con Colmillo Hielo contra Garchomp (Def 163) → 168 a 196
const ice = { ...A.trimMove(moves.tackle), slug: 'ice-fang', type: 'ice', power: 65 };
const a = E.newMon(base({ types: ['ice'] }), 75, [ice], { iv: 0 }), d = E.newMon(base({ types: ['dragon', 'ground'] }), 75, [ice], { iv: 0 }); a.nature = d.nature = 0;
a.base = [65, 0, 0, 0, 0, 0] as any; for (let b = 1; b < 200; b++) { a.base[1] = b; if (E.statsOf(a)[1] >= 123) break; } a.ev[1] = 0; for (let b = 1; b < 200; b++) { d.base[2] = b; if (E.statsOf(d)[2] >= 163) break; } while (E.statsOf(d)[2] > 163) d.base[2]--; while (E.statsOf(d)[2] < 163) d.iv[2]++; while (E.statsOf(a)[1] > 123) a.base[1]--; while (E.statsOf(a)[1] < 123) a.iv[1]++;
const B = E.newBattle([a], [d], false); assert.equal(E.damage(B, 0, ice, false, 85), 168); assert.equal(E.damage(B, 0, ice, false, 100), 196);
// 3. valores de 4.ª gen
const tk = A.trimMove(moves.tackle); assert.deepEqual([tk.power, tk.acc], [40, 100]);
assert.equal(E.eff('ghost', ['steel']), 1); assert.equal(E.eff('dragon', ['fairy']), 0); assert.equal(E.eff('poison', ['fairy']), 2); assert.equal(E.eff('ground', ['flying', 'fire']), 0); assert.equal(E.eff('ice', ['dragon', 'ground']), 4);
assert.equal(E.expAt('medium-slow', 100), 1059860); assert.equal(E.expAt('slow-then-very-fast', 100), 600000); assert.equal(E.expAt('fast-then-very-slow', 100), 1640000); assert.equal(E.expAt('slow', 100), 1250000);
for (const gr of ['fast', 'slow', 'medium', 'medium-slow', 'slow-then-very-fast', 'fast-then-very-slow']) for (let i = 2; i <= 100; i++) assert(E.expAt(gr, i) > E.expAt(gr, i - 1), gr + i);
// 4. miles de combates al azar sin estados imposibles
const all: any[] = []; for (let i = 1; i <= 742; i++) { const j = route('move/' + i); if (j) { const m = A.trimMove(j); if (E.supported(m)) all.push(m); } }
let maxT = 0;
for (let n = 0; n < 6000; n++) {
  const mk = () => [0, 1, 2].map(() => { const ms: any[] = []; while (ms.length < 4) { const m = E.pick(all); if (!ms.includes(m)) ms.push(m); } return E.newMon(base({ types: [E.pick(E.TYPES)] }), 50, ms, { gender: E.pick(['m', 'f', '']) as any }); });
  const b = E.newBattle(mk(), mk(), false); let t = 0;
  while (b.over === null && t++ < 600) { E.turn(b, E.aiAction(b, 0, E.rng()), E.aiAction(b, 1, E.rng())); for (const s of [0, 1]) { if (b.over === null && E.act(b, s).hp <= 0) E.switchIn(b, s, E.aiReplace(b, s, 1)); for (const m of b.s[s].team) assert(m.hp >= 0 && m.hp <= E.maxHp(m) && Number.isInteger(m.hp), 'hp ' + m.hp); } }
  maxT = Math.max(maxT, t);
}
console.log('motor OK, turnos máx', maxT);
// 5. dificultad: jugador competente, sin entrenar o con ventaja
async function runTower(lv0: number, evs: number, skill: number) {
  const pet = await A.buildMon(await A.randomSpecies({ lvl: lv0 }), lv0, { ivMin: 10, ev: evs }); let team = [pet, await T.makeAlly(lv0, [pet.id]), await T.makeAlly(lv0, [pet.id])];
  for (let f = 1; f <= 50; f++) {
    const foe = await T.makeFoe(f); assert.equal(foe.team.length, 3); const b = E.newBattle(team, foe.team, false); let t = 0;
    while (b.over === null && t++ < 600) { E.turn(b, E.aiAction(b, 0, skill), E.aiAction(b, 1, T.skillAt(f))); for (const s of [0, 1]) if (b.over === null && E.act(b, s).hp <= 0) E.switchIn(b, s, E.aiReplace(b, s, s ? T.skillAt(f) : 1)); }
    if (b.over !== 0) return { f, lv: pet.lvl };
    const g = foe.team.reduce((x, m) => x + E.expGain(m, true), 0);
    for (let i = 0; i < 3; i++) { const m = team[i], l = m.lvl; const ups = E.addExp(m, Math.floor(g * (b.seen.includes(i) ? 1 : .6))); foe.team.forEach(x => E.addEv(m, x.effort)); if (ups.length) { for (const mv of await A.newMoves(m, l, m.lvl)) A.autoLearn(m, mv); const e = (await A.evosOf(m.id)).find(e => e.lvl <= m.lvl); if (e) await A.evolve(m, e.to); } }
    const best = [...foe.team].sort((x, y) => y.base.reduce((p, q) => p + q) - x.base.reduce((p, q) => p + q))[0]; const S = (m: any) => m.base.reduce((p: number, q: number) => p + q); const w = S(team[1]) < S(team[2]) ? 1 : 2; if (S(best) > S(team[w])) team[w] = await T.recruit(best, team[w]);
    team.forEach(m => E.healMon(m, f % 5 === 0 ? 1 : .35));
  }
  return { f: 51, lv: pet.lvl };
}
for (const [l, e] of [[5, 0], [15, 20], [30, 50], [50, 85], [70, 85]]) { const r = []; for (let i = 0; i < 60; i++) r.push(await runTower(l, e, .95)); r.sort((a, b) => a.f - b.f); console.log(`Nv.${l}: pisos p25/p50/p75/max`, r[15].f, r[30].f, r[45].f, r[59].f, 'completas', r.filter(x => x.f > 50).length + '/60', 'nivel final mediano', r[30].lv); }
