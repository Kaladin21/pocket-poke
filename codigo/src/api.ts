// Cliente de PokéAPI: cola limitada, reintentos, y caché recortada en IndexedDB.
import { MoveData, Mon, Stats, newMon, supported, chooseMoves, moveValue, rnd, pick, rng } from './engine';
const API = 'https://pokeapi.co/api/v2/';
export const ITEM = (s: string) => `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/${s}.png`;
export const MAX = 809;
export const GENS = [[1, 151, 'Kanto'], [152, 251, 'Johto'], [252, 386, 'Hoenn'], [387, 493, 'Sinnoh'], [494, 649, 'Teselia'], [650, 721, 'Kalos'], [722, 809, 'Alola']] as const;
const LEG = new Set([144, 145, 146, 150, 151, 243, 244, 245, 249, 250, 251, 377, 378, 379, 380, 381, 382, 383, 384, 385, 386, 480, 481, 482, 483, 484, 485, 486, 487, 488, 489, 490, 491, 492, 493, 494, ...Array.from({ length: 12 }, (_, i) => 638 + i), 716, 717, 718, 719, 720, 721, 772, 773, ...Array.from({ length: 25 }, (_, i) => 785 + i)]);
const SKIP = new Set([132, 202, 235, 360, 771, 789, 790]); // sin movimientos que el motor pueda ejecutar
export const isLegend = (id: number) => LEG.has(id);

// ---- almacenamiento ----
let db: IDBDatabase | null = null; const mem = new Map<string, any>();
export async function openDb() {
  try { db = await new Promise((ok, no) => { const r = indexedDB.open('poke-pet', 1); r.onupgradeneeded = () => { r.result.createObjectStore('c'); r.result.createObjectStore('s'); }; r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); r.onblocked = () => no(1); }); } catch { db = null; }
}
export const dbGet = (st: string, k: string): Promise<any> => new Promise(ok => { if (!db) return ok(undefined); try { const r = db.transaction(st).objectStore(st).get(k); r.onsuccess = () => ok(r.result); r.onerror = () => ok(undefined); } catch { ok(undefined); } });
export const dbPut = (st: string, k: string, v: any): Promise<boolean> => new Promise(ok => { if (!db) return ok(false); try { const t = db.transaction(st, 'readwrite'); t.objectStore(st).put(v, k); t.oncomplete = () => ok(true); t.onerror = t.onabort = () => ok(false); } catch { ok(false); } });

// ---- red ----
let run = 0; const wait: (() => void)[] = [];
async function net(path: string): Promise<any> {
  if (run >= 6) await new Promise<void>(r => wait.push(r)); run++;
  try {
    for (let i = 0; ; i++) {
      try {
        const c = new AbortController(), t = setTimeout(() => c.abort(), 20000);
        try { const r = await fetch(API + path + '/', { signal: c.signal }); if (r.status === 404) throw new Error('404 ' + path); if (!r.ok) throw new Error('HTTP ' + r.status); return await r.json(); } finally { clearTimeout(t); }
      } catch (e: any) { if (i >= 2 || String(e.message).startsWith('404')) throw e; await new Promise(r => setTimeout(r, 600 * 2 ** i)); }
    }
  } finally { run--; wait.shift()?.(); }
}
const flying = new Map<string, Promise<any>>();
function cached<T>(path: string, trim: (j: any) => T): Promise<T> {
  if (mem.has(path)) return Promise.resolve(mem.get(path));
  let p = flying.get(path);
  if (!p) { p = (async () => { let v = await dbGet('c', R + path); if (v === undefined) { v = trim(await net(path)); dbPut('c', R + path, v); } mem.set(path, v); return v; })().finally(() => flying.delete(path)); flying.set(path, p); }
  return p;
}
const idOf = (u: string) => +u.replace(/\/$/, '').split('/').pop()!;
const es = (a: any[], k = 'name') => { const f = (l: string) => { const x = (a || []).filter(n => n.language.name === l); return x.length ? x[x.length - 1][k] : ''; }; return String(f('es') || f('es-419') || f('en') || '').replace(/[\n\f\u00ad]+/g, ' '); };

export interface Poke { id: number; types: string[]; base: Stats; effort: Stats; exp: number; weight: number; learn: [number, string][]; tm: string[]; spr: Mon['spr']; cry: string; tall: number }
export interface Spec { id: number; name: string; chain: number; from: number | null; growth: string; gender: number; flavor: string; genus: string }
export interface Evo { to: number; lvl: number; how: 'level' | 'item' | 'bond'; item: string; gender: number }
type Chain = Record<number, Evo[]>;

const VG = ['ultra-sun-ultra-moon', 'sun-moon', 'omega-ruby-alpha-sapphire', 'lets-go-pikachu-lets-go-eevee'];
const R = '7/'; // versión de reglas: separa la caché antigua
const RAW = 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/';
export function trimPoke(j: any): Poke {
  const six = (k: string) => [...j.stats].sort((a: any, b: any) => idOf(a.stat.url) - idOf(b.stat.url)).slice(0, 6).map((s: any) => s[k]) as Stats;
  const base = six('base_stat');
  // valores antiguos: valen hasta la generación indicada, incluida. Se aplican de nueva a antigua.
  for (const p of (j.past_stats || []).filter((p: any) => idOf(p.generation.url) >= 7).sort((a: any, b: any) => idOf(b.generation.url) - idOf(a.generation.url)))
    for (const s of p.stats) { const i = idOf(s.stat.url) - 1; if (i < 6) base[i] = s.base_stat; }
  const pt = (j.past_types || []).filter((p: any) => idOf(p.generation.url) >= 7).sort((a: any, b: any) => idOf(a.generation.url) - idOf(b.generation.url))[0];
  const types = (pt || j).types.map((t: any) => t.type.name);
  const has = (v: string) => j.moves.some((m: any) => m.version_group_details.some((d: any) => d.version_group.name === v && d.move_learn_method.name === 'level-up'));
  const vg = VG.find(has); const learn: [number, string][] = [], tm = new Set<string>();
  for (const m of j.moves) for (const d of m.version_group_details) {
    if (d.version_group.name === vg && d.move_learn_method.name === 'level-up') learn.push([d.level_learned_at, m.move.name]);
    if (VG.slice(0, vg === VG[3] ? 4 : 2).includes(d.version_group.name) && d.move_learn_method.name === 'machine') tm.add(m.move.name);
  }
  const an = j.sprites?.versions?.['generation-v']?.['black-white']?.animated || {}, sd = j.sprites?.other?.showdown || {}, S = j.sprites || {}, st = RAW + j.id + '.png';
  const f = sd.front_default || an.front_default || S.front_default || st, b = sd.back_default || an.back_default || S.back_default || f;
  return { id: j.id, types, base, effort: six('effort'), exp: j.base_experience || 60, weight: j.weight, learn: learn.sort((a, b) => a[0] - b[0]), tm: [...tm], spr: { f, b, s: sd.front_shiny || an.front_shiny || S.front_shiny || f, sb: sd.back_shiny || an.back_shiny || S.back_shiny || b }, cry: j.cries?.latest || j.cries?.legacy || '', tall: j.height || 10 };
}
export function trimMove(j: any): MoveData {
  // past_values: datos vigentes ANTES de ese grupo de versiones. El 18 es Ultrasol/Ultraluna.
  const pv = (j.past_values || []).map((p: any) => ({ ...p, v: idOf(p.version_group.url) })).filter((p: any) => p.v > 18).sort((a: any, b: any) => a.v - b.v);
  const old = (k: string) => { const p = pv.find((p: any) => p[k] != null); return p ? p[k] : j[k]; };
  const M = j.meta || {}, ty = pv.find((p: any) => p.type)?.type || j.type, IX: Record<string, number> = { attack: 1, defense: 2, 'special-attack': 3, 'special-defense': 4, speed: 5, accuracy: 6, evasion: 7 };
  return {
    id: j.id, slug: j.name, name: es(j.names) || j.name, type: ty.name, cls: j.damage_class?.name || 'status', power: old('power'), acc: old('accuracy'), pp: old('pp') || 5, prio: j.priority || 0,
    cat: M.category?.name || 'unique', ail: M.ailment?.name || 'none', ailCh: M.ailment_chance || 0, crit: M.crit_rate || 0, drain: M.drain || 0, heal: M.healing || 0, flinch: M.flinch_chance || 0, statCh: M.stat_chance || 0,
    stats: (j.stat_changes || []).map((s: any) => [IX[s.stat.name], s.change]).filter((s: any) => s[0]), min: M.min_hits ?? null, max: M.max_hits ?? null, target: j.target?.name || 'selected-pokemon', desc: es(j.flavor_text_entries, 'flavor_text'),
  };
}
export function trimChain(j: any): Chain {
  const out: Chain = {};
  const walk = (n: any) => {
    const id = idOf(n.species.url), l: Evo[] = [];
    for (const c of n.evolves_to || []) {
      const to = idOf(c.species.url);
      if (to <= MAX) {
        const ds: any[] = c.evolution_details || [], D = (f: (d: any) => any) => ds.find(f); let e: Evo;
        const lv = D(d => d.trigger?.name === 'level-up' && d.min_level), it = D(d => d.trigger?.name === 'use-item' && d.item), bo = D(d => d.min_happiness || d.min_affection);
        if (lv) e = { to, lvl: lv.min_level, how: 'level', item: '', gender: lv.gender || 0 };
        else if (it) e = { to, lvl: 30, how: 'item', item: it.item.name, gender: it.gender || 0 };
        else if (bo) e = { to, lvl: 20, how: 'bond', item: '', gender: 0 };
        else e = { to, lvl: 36, how: 'level', item: '', gender: 0 };
        if (!(ds.length && ds.every(d => d.trigger?.name === 'shed'))) l.push(e);
      }
      walk(c);
    }
    if (l.length) out[id] = l;
  };
  walk(j.chain); return out;
}
export const getPoke = (id: number) => cached('pokemon/' + id, trimPoke);
export const getMove = (s: string) => cached('move/' + s, trimMove);
export const getSpec = (id: number) => cached<Spec>('pokemon-species/' + id, j => ({ id: j.id, name: es(j.names) || j.name, chain: idOf(j.evolution_chain.url), from: j.evolves_from_species ? idOf(j.evolves_from_species.url) : null, growth: j.growth_rate?.name || 'medium', gender: j.gender_rate, flavor: es(j.flavor_text_entries, 'flavor_text'), genus: es(j.genera, 'genus') }));
export const getChain = (id: number) => cached('evolution-chain/' + id, trimChain);
const getType = (t: string) => cached<number[]>('type/' + t, j => j.pokemon.map((p: any) => idOf(p.pokemon.url)).filter((n: number) => n <= MAX));
export async function evosOf(id: number): Promise<Evo[]> { const s = await getSpec(id); return (await getChain(s.chain))[id] || []; }

/** Movimientos por nivel (los últimos 8) más algunas MT */
export async function movesFor(id: number, lvl: number, tms = 0): Promise<MoveData[]> {
  const p = await getPoke(id); let l = p.learn.filter(x => x[0] <= lvl).map(x => x[1]); l = [...new Set(l.reverse())].slice(0, 8);
  const tm = [...p.tm]; for (let i = 0; i < tms && tm.length; i++) l.push(tm.splice(rnd(tm.length), 1)[0]);
  const ok = (await Promise.all(l.map(s => getMove(s).catch(() => null)))).filter(Boolean) as MoveData[];
  let c = chooseMoves(ok, p.types, p.base);
  if (!c.some(m => m.cls !== 'status')) c = [...c.slice(0, 3), await getMove('tackle')];
  return c;
}
const genderOf = (r: number): Mon['gender'] => r < 0 ? '' : rng() < r / 8 ? 'f' : 'm';
export async function buildMon(id: number, lvl: number, o: { shiny?: boolean; ivMin?: number; iv?: number; ev?: number; tms?: number; gender?: Mon['gender'] } = {}): Promise<Mon> {
  const [p, s, mv] = await Promise.all([getPoke(id), getSpec(id), movesFor(id, lvl, o.tms)]);
  return newMon({ id, name: s.name, types: p.types, base: p.base, growth: s.growth, yieldExp: p.exp, effort: p.effort, weight: p.weight, spr: p.spr, cry: p.cry, tall: p.tall }, lvl, mv, { ...o, gender: o.gender ?? genderOf(s.gender) });
}
export const bst = async (id: number) => (await getPoke(id)).base.reduce((a, b) => a + b, 0);
const inGens = (id: number, g?: number[]) => !g?.length || g.some(k => id >= GENS[k][0] && id <= GENS[k][1]);
async function baseOf(id: number, gens?: number[]) { for (let i = 0; i < 3; i++) { const f = (await getSpec(id)).from; if (!f || !inGens(f, gens)) break; id = f; } return id; }
/** Lleva una especie a la etapa que le toca por nivel */
async function stageAt(id: number, lvl: number) { id = await baseOf(id); for (let i = 0; i < 3; i++) { const e = (await evosOf(id)).filter(x => x.lvl <= lvl); if (!e.length) break; id = pick(e).to; } return id; }
export async function randomSpecies(o: { lvl: number; base?: boolean; type?: string; gens?: number[]; legend?: boolean; not?: number[] }): Promise<number> {
  let pool: number[] = o.type ? await getType(o.type) : [];
  if (!pool.length) for (const g of o.gens?.length ? o.gens : GENS.map((_, i) => i)) for (let i: number = GENS[g][0]; i <= GENS[g][1]; i++) pool.push(i);
  pool = pool.filter(i => !SKIP.has(i) && (o.legend ? LEG.has(i) : !LEG.has(i)));
  if (!pool.length) return randomSpecies({ ...o, type: undefined });
  for (let k = 0; k < 6; k++) {
    let id = pick(pool); if (!o.legend) id = o.base ? await baseOf(id, o.gens) : await stageAt(id, o.lvl);
    if (SKIP.has(id) || o.not?.includes(id)) continue; 
    if (!inGens(id, o.gens)) continue;
    return id;
  }
  return pick(pool);
}
/** Transforma la especie conservando identidad, IVs, EVs y movimientos */
export async function evolve(m: Mon, to: number) {
  const [p, s] = await Promise.all([getPoke(to), getSpec(to)]); const f = m.hp / hpMax(m);
  Object.assign(m, { id: to, name: s.name, types: p.types, base: p.base, yieldExp: p.exp, effort: p.effort, weight: p.weight, spr: p.spr, cry: p.cry, tall: p.tall }); m.hp = f > 0 ? Math.max(1, Math.round(hpMax(m) * f)) : 0;
}
import { maxHp as hpMax } from './engine';
/** Movimientos nuevos entre dos niveles */
export async function newMoves(m: Mon, from: number, to: number): Promise<MoveData[]> {
  const p = await getPoke(m.id); const l = [...new Set(p.learn.filter(x => x[0] > from && x[0] <= to).map(x => x[1]))].filter(s => !m.moves.some(k => k.m.slug === s));
  return (await Promise.all(l.map(s => getMove(s).catch(() => null)))).filter((x): x is MoveData => !!x && supported(x));
}
/** Los compañeros aprenden solos si el movimiento mejora el conjunto */
export function autoLearn(m: Mon, mv: MoveData): boolean {
  if (m.moves.length < 4) { m.moves.push({ m: mv, pp: mv.pp }); return true; }
  const all = chooseMoves([...m.moves.map(s => s.m), mv], m.types, m.base); if (!all.includes(mv)) return false;
  const i = m.moves.findIndex(s => !all.includes(s.m)); if (i < 0) return false; m.moves[i] = { m: mv, pp: mv.pp }; return true;
}
export { moveValue };

/** Actualiza un Pokémon guardado con reglas anteriores: tipos, stats, sprites y datos de sus movimientos */
export async function refresh(m: Mon) {
  await evolve(m, m.id); m.moves = await Promise.all(m.moves.map(async s => { const d = await getMove(s.m.slug); return { m: d, pp: Math.min(d.pp, s.pp) }; }));
}
// ---- modelos 3D (GLB) del proyecto Pokemon-3D-api, fijados a una versión concreta ----
const GLB = 'https://raw.githubusercontent.com/Pokemon-3D-api/assets/a363e1b8e30102bdb8ec295f27644b867366aa8e/models/opt/';
const SHINY3D = new Set('2 3 4 5 6 7 8 9 10 11 12 13 14 15 19 20 21 22 23 24 25 26 29 31 35 36 39 40 42 43 44 45 46 47 49 50 51 52 53 54 55 58 59 60 61 62 95 125 129 131 132 134 135 143 144 149 150 151 160 186 194 197 208 210 249 250 251 257 260 270 282 288 330 341 358 376 384 386 465 490 531 577 578 579 645 653 654 655 658 700 708 715 726 731 732 733 747 752 773 788 790 802 804 809'.split(' ').map(Number));
const ALT: Record<number, string> = { 718: 'multiform/718_2', 802: 'sza/802' };
/** Ruta del modelo, o '' si no hay (casi todos los shiny usan el sprite animado) */
export function modelPath(m: { id: number; shiny: boolean; gender?: string }): string {
  if (m.shiny) return SHINY3D.has(m.id) ? 'shiny/' + m.id : '';
  if (ALT[m.id]) return ALT[m.id]; return 'regular/' + m.id + (m.id === 521 || m.id === 668 ? (m.gender === 'f' ? '-F' : '-M') : '');
}
export async function getGlb(path: string): Promise<ArrayBuffer> {
  const k = 'glb/' + path, c = await dbGet('c', k); if (c) return c;
  for (let i = 0; ; i++) try { const r = await fetch(GLB + path + '.glb'); if (!r.ok) throw new Error('HTTP ' + r.status); const b = await r.arrayBuffer(); dbPut('c', k, b); return b; } catch (e) { if (i >= 2) throw e; await new Promise(r => setTimeout(r, 800 * 2 ** i)); }
}
