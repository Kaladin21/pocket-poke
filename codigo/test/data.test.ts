import * as E from '../src/engine'; import * as A from '../src/api'; import { route } from './real.mjs';
(globalThis as any).fetch = async (u: string) => { const j = route(u.split('/v2/')[1].replace(/\/$/, '')); return j ? { ok: true, status: 200, json: async () => j } : { ok: false, status: 404 }; };
const uns = new Map<string, number>(), few: any[] = [], noatk: any[] = [], ev: any[] = [], how: any = {};
for (let i = 1; i <= 809; i++) {
  const p = await A.getPoke(i), s = await A.getSpec(i); if (p.base.some(x => !(x > 0)) || !p.types.length || !s.name || !p.learn.length) console.log('RARO', i, p.base, p.types, s.name, p.learn.length);
  for (const n of new Set([...p.learn.map(x => x[1]), ...p.tm])) { const m = await A.getMove(n); if (!E.supported(m)) uns.set(n, (uns.get(n) || 0) + 1); }
  for (const l of [5, 50]) { const mv = await A.movesFor(i, l); if (mv.length < 2 && l > 5) few.push([i, s.name, mv.map(m => m.name)]); if (l > 5 && !mv.some(m => m.cls !== 'status' && m.slug !== 'tackle')) noatk.push(s.name); }
  for (const e of await A.evosOf(i)) { how[e.how] = (how[e.how] || 0) + 1; if (e.lvl < 5 || e.lvl > 60) ev.push([s.name, e]); }
  if (!p.spr.f.includes('showdown') || !p.spr.b.includes('showdown')) ev.push(['sin gif', i]);
}
console.log('no soportados', uns.size, [...uns].sort((a, b) => b[1] - a[1]).map(x => x.join(':')).join(' ')); console.log('pocos', JSON.stringify(few)); console.log('sin ataque propio', noatk.join(', ')); console.log(JSON.stringify(ev), how);
const n = async (i: number) => { const p = await A.getPoke(i), s = await A.getSpec(i); return [s.name, p.types, p.base, (await A.movesFor(i, 40)).map(m => m.name + ' ' + m.power), (await A.evosOf(i)).map(e => e.to + e.how + e.lvl + e.item)]; };
for (const i of [35, 133, 681, 722, 778, 104, 744, 808, 281, 265, 27, 366, 790]) console.log(JSON.stringify(await n(i)));
const F = async () => E.pick((await A.movesFor(1 + E.rnd(809), 50)));
