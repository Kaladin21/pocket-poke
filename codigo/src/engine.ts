// Motor de combate con reglas de 7.ª generación (sin habilidades ni objetos). No depende del navegador ni de la red.
export type Stats = [number, number, number, number, number, number]; // PS, Ataque, Defensa, At.Esp, Def.Esp, Velocidad
export interface MoveData {
  id: number; slug: string; name: string; type: string; cls: 'physical' | 'special' | 'status';
  power: number | null; acc: number | null; pp: number; prio: number; cat: string; ail: string; ailCh: number;
  crit: number; drain: number; heal: number; flinch: number; statCh: number; stats: [number, number][];
  min: number | null; max: number | null; target: string; desc: string;
}
export interface Slot { m: MoveData; pp: number }
export type Status = '' | 'par' | 'slp' | 'frz' | 'brn' | 'psn' | 'tox';
export interface Mon {
  uid: string; id: number; name: string; types: string[]; base: Stats; nature: number; iv: Stats; ev: Stats;
  lvl: number; exp: number; growth: string; shiny: boolean; gender: 'm' | 'f' | ''; moves: Slot[]; hp: number;
  status: Status; slp: number; yieldExp: number; effort: Stats; weight: number;
  spr: { f: string; b: string; s: string; sb: string }; cry: string; care?: number; bond?: number; tall?: number;
}
interface Vol {
  st: number[]; conf: number; seed: boolean; trap: number; flinch: boolean; prot: boolean; protN: number;
  charge: Slot | null; semi: boolean; recharge: boolean; lock: Slot | null; lockN: number; inf: boolean;
  tox: number; chain: number; last: string; focus: boolean; curse: boolean; turns: number;
}
export interface Side { team: Mon[]; cur: number; v: Vol; reflect: number; light: number; label: string }
export interface Battle { s: [Side, Side]; weather: '' | 'rain' | 'sun' | 'sand' | 'hail'; wt: number; turn: number; over: null | 0 | 1; wild: boolean; seen: number[] }
export type Action = { k: 'move'; i: number } | { k: 'switch'; i: number } | { k: 'item'; name: string; apply: (m: Mon) => void };
export type Ev =
  | { t: 'msg'; x: string } | { t: 'hp'; s: number; hp: number; max: number } | { t: 'atk'; s: number; type: string; cls: string }
  | { t: 'hit'; s: number; eff: number; crit: boolean } | { t: 'faint'; s: number } | { t: 'in'; s: number; i: number; hp: number; status: Status }
  | { t: 'status'; s: number; st: Status } | { t: 'stage'; s: number; up: boolean } | { t: 'weather'; w: string };

export const TYPES = ['normal', 'fire', 'water', 'grass', 'electric', 'ice', 'fighting', 'poison', 'ground', 'flying', 'psychic', 'bug', 'rock', 'ghost', 'dragon', 'dark', 'steel', 'fairy'];
export const TYPE_ES: Record<string, string> = { normal: 'Normal', fire: 'Fuego', water: 'Agua', grass: 'Planta', electric: 'Eléctrico', ice: 'Hielo', fighting: 'Lucha', poison: 'Veneno', ground: 'Tierra', flying: 'Volador', psychic: 'Psíquico', bug: 'Bicho', rock: 'Roca', ghost: 'Fantasma', dragon: 'Dragón', dark: 'Siniestro', steel: 'Acero', fairy: 'Hada' };
// atacante: [supereficaz], [poco eficaz], [sin efecto]. Tabla vigente desde la gen. 6.
const CH: Record<string, [string, string, string]> = {
  normal: ['', 'rock steel', 'ghost'], fire: ['grass ice bug steel', 'fire water rock dragon', ''],
  water: ['fire ground rock', 'water grass dragon', ''], grass: ['water ground rock', 'fire grass poison flying bug dragon steel', ''],
  electric: ['water flying', 'electric grass dragon', 'ground'], ice: ['grass ground flying dragon', 'fire water ice steel', ''],
  fighting: ['normal ice rock dark steel', 'poison flying psychic bug fairy', 'ghost'], poison: ['grass fairy', 'poison ground rock ghost', 'steel'],
  ground: ['fire electric poison rock steel', 'grass bug', 'flying'], flying: ['grass fighting bug', 'electric rock steel', ''],
  psychic: ['fighting poison', 'psychic steel', 'dark'], bug: ['grass psychic dark', 'fire fighting poison flying ghost steel fairy', ''],
  rock: ['fire ice flying bug', 'fighting ground steel', ''], ghost: ['psychic ghost', 'dark', 'normal'],
  dragon: ['dragon', 'steel', 'fairy'], dark: ['psychic ghost', 'fighting dark fairy', ''], steel: ['ice rock fairy', 'fire water electric steel', ''], fairy: ['fighting dragon dark', 'fire poison steel', ''],
};
const CHS: Record<string, string[][]> = {};
for (const k in CH) CHS[k] = CH[k].map(x => x.split(' '));
export function eff1(atk: string, def: string) { const c = CHS[atk]; if (!c) return 1; return c[0].includes(def) ? 2 : c[1].includes(def) ? .5 : c[2].includes(def) ? 0 : 1; }
export function eff(atk: string, defs: string[]) { return defs.reduce((n, d) => n * eff1(atk, d), 1); }

export const STAT_ES = ['PS', 'Ataque', 'Defensa', 'At. Esp.', 'Def. Esp.', 'Velocidad', 'Precisión', 'Evasión'];
export const NATURES = ['Fuerte', 'Huraña', 'Audaz', 'Firme', 'Pícara', 'Osada', 'Dócil', 'Plácida', 'Agitada', 'Floja', 'Miedosa', 'Activa', 'Seria', 'Alegre', 'Ingenua', 'Modesta', 'Afable', 'Mansa', 'Tímida', 'Alocada', 'Serena', 'Amable', 'Grosera', 'Cauta', 'Rara'];
const NS = [1, 2, 5, 3, 4];
export const natUp = (n: number) => NS[Math.floor(n / 5)];
export const natDown = (n: number) => NS[n % 5];
export const natMul = (n: number, s: number) => { const u = natUp(n), d = natDown(n); return u === d ? 1 : s === u ? 1.1 : s === d ? .9 : 1; };

export let rng: () => number = Math.random;
export const setRng = (f: () => number) => { rng = f; };
export const rnd = (n: number) => Math.floor(rng() * n);
export const pick = <T,>(a: T[]): T => a[rnd(a.length)];

export function statsOf(m: Mon): Stats {
  return m.base.map((b, i) => {
    const x = Math.floor((2 * b + m.iv[i] + Math.floor(m.ev[i] / 4)) * m.lvl / 100);
    if (i === 0) return m.id === 292 ? 1 : x + m.lvl + 10;
    return Math.floor((x + 5) * natMul(m.nature, i) + 1e-9);
  }) as Stats;
}
export const maxHp = (m: Mon) => statsOf(m)[0];

export function expAt(g: string, n: number): number {
  if (n <= 1) return 0;
  const c = n ** 3;
  switch (g) {
    case 'fast': return Math.floor(4 * c / 5);
    case 'slow': return Math.floor(5 * c / 4);
    case 'medium-slow': return Math.max(0, Math.floor(6 * c / 5 - 15 * n * n + 100 * n - 140));
    case 'slow-then-very-fast': return Math.floor(n <= 50 ? c * (100 - n) / 50 : n <= 68 ? c * (150 - n) / 100 : n <= 98 ? c * Math.floor((1911 - 10 * n) / 3) / 500 : c * (160 - n) / 100);
    case 'fast-then-very-slow': return Math.floor(n <= 15 ? c * (Math.floor((n + 1) / 3) + 24) / 50 : n <= 36 ? c * (n + 14) / 50 : c * (Math.floor(n / 2) + 32) / 50);
    default: return c;
  }
}
/** Suma experiencia; devuelve los niveles alcanzados. */
export function addExp(m: Mon, n: number): number[] {
  const ups: number[] = [];
  if (m.lvl >= 100) return ups;
  m.exp += n;
  while (m.lvl < 100 && m.exp >= expAt(m.growth, m.lvl + 1)) { const h = maxHp(m); m.lvl++; if (m.hp > 0) m.hp += maxHp(m) - h; ups.push(m.lvl); }
  if (m.lvl >= 100) m.exp = expAt(m.growth, 100);
  return ups;
}
export function addEv(m: Mon, e: Stats, cap = 255) {
  const h = maxHp(m);
  e.forEach((x, i) => { const tot = m.ev.reduce((a, b) => a + b, 0); m.ev[i] += Math.max(0, Math.min(x, cap - m.ev[i], 510 - tot)); });
  if (m.hp > 0) m.hp += maxHp(m) - h;
}
export const expGain = (foe: Mon, trainer: boolean) => Math.max(1, Math.floor((trainer ? 1.5 : 1) * foe.yieldExp * foe.lvl / 7));

export function newMon(sp: Omit<Mon, 'uid' | 'nature' | 'iv' | 'ev' | 'lvl' | 'exp' | 'shiny' | 'gender' | 'moves' | 'hp' | 'status' | 'slp'>, lvl: number, moves: MoveData[], o: { shiny?: boolean; iv?: number; ivMin?: number; ev?: number; gender?: Mon['gender'] } = {}): Mon {
  const six = (f: () => number) => [f(), f(), f(), f(), f(), f()] as Stats;
  const m: Mon = { ...sp, uid: Math.random().toString(36).slice(2, 9), nature: rnd(25), iv: six(() => o.iv ?? (o.ivMin ?? 0) + rnd(32 - (o.ivMin ?? 0))), ev: six(() => o.ev ?? 0), lvl, exp: expAt(sp.growth, lvl), shiny: !!o.shiny, gender: o.gender ?? '', moves: moves.map(x => ({ m: x, pp: x.pp })), hp: 1, status: '', slp: 0 };
  m.hp = maxHp(m); return m;
}
export function healMon(m: Mon, frac = 1) {
  m.hp = Math.min(maxHp(m), Math.floor(m.hp + Math.max(1, maxHp(m) * frac)));
  if (frac >= 1) { m.status = ''; m.slp = 0; }
  for (const s of m.moves) s.pp = Math.min(s.m.pp, s.pp + Math.ceil(s.m.pp * frac));
}

// ---------- qué movimientos sabe ejecutar el motor ----------
const AILS: Record<string, Status> = { paralysis: 'par', sleep: 'slp', freeze: 'frz', burn: 'brn', poison: 'psn' };
const VAILS = ['confusion', 'infatuation', 'leech-seed', 'trap'];
const NOPE = new Set('focus-punch counter mirror-coat metal-burst bide future-sight doom-desire spit-up natural-gift fling last-resort beat-up snore me-first present trump-card feint final-gambit belch shell-trap sky-drop synchronoise rage-fist struggle uproar swallow stockpile nightmare acupressure captivate memento psycho-shift'.split(' '));
const UNIQ = new Set('protect detect rest reflect light-screen rain-dance sunny-day sandstorm hail haze splash belly-drum pain-split focus-energy aromatherapy heal-bell refresh curse kings-shield spiky-shield baneful-bunker shell-smash'.split(' '));
const FIX = new Set('seismic-toss night-shade dragon-rage sonic-boom super-fang psywave low-kick grass-knot return frustration flail reversal eruption water-spout gyro-ball hidden-power magnitude wring-out crush-grip endeavor natures-madness electro-ball heavy-slam heat-crash punishment stored-power power-trip'.split(' '));
const CHARGE = new Set('solar-beam fly dig dive bounce razor-wind sky-attack skull-bash phantom-force shadow-force freeze-shock ice-burn geomancy'.split(' '));
const SEMI = new Set('fly dig dive bounce phantom-force shadow-force'.split(' '));
const RECH = new Set('hyper-beam giga-impact blast-burn hydro-cannon frenzy-plant rock-wrecker roar-of-time prismatic-laser'.split(' '));
const RAMP = new Set('outrage petal-dance thrash'.split(' '));
const SELF = new Set('overheat leaf-storm draco-meteor psycho-boost superpower close-combat hammer-arm v-create clanging-scales dragon-ascent ice-hammer hyperspace-fury fleur-cannon burn-up'.split(' '));
const PROT = new Set(['protect', 'detect', 'kings-shield', 'spiky-shield', 'baneful-bunker']), POWDER = new Set(['sleep-powder', 'stun-spore', 'poison-powder', 'spore', 'cotton-spore']);
const BOOM = new Set(['self-destruct', 'explosion']);
export function supported(m: MoveData): boolean {
  if (NOPE.has(m.slug)) return false;
  if (UNIQ.has(m.slug) || FIX.has(m.slug)) return true;
  if (m.cat === 'ohko') return true;
  if (m.cls !== 'status') return !!m.power;
  if (m.cat === 'heal') return m.heal > 0;
  if (m.cat === 'ailment') return m.ail in AILS || VAILS.includes(m.ail);
  if (m.cat === 'net-good-stats') return m.stats.length > 0;
  return m.cat === 'swagger';
}
const foeTarget = (m: MoveData) => !/^(user|users-field|user-or-ally|user-and-allies|entire-field|ally)$/.test(m.target);

// ---------- combate ----------
const vol = (): Vol => ({ st: [0, 0, 0, 0, 0, 0, 0, 0], conf: 0, seed: false, trap: 0, flinch: false, prot: false, protN: 0, charge: null, semi: false, recharge: false, lock: null, lockN: 0, inf: false, tox: 0, chain: 0, last: '', focus: false, curse: false, turns: 0 });
export function newBattle(a: Mon[], b: Mon[], wild: boolean, label = 'rival'): Battle {
  const first = (t: Mon[]) => Math.max(0, t.findIndex(m => m.hp > 0));
  const side = (t: Mon[], l: string): Side => ({ team: t, cur: first(t), v: vol(), reflect: 0, light: 0, label: l });
  const s: [Side, Side] = [side(a, ''), side(b, label)];
  return { s, weather: '', wt: 0, turn: 0, over: null, wild, seen: [s[0].cur] };
}
export const act = (b: Battle, s: number) => b.s[s].team[b.s[s].cur];
const nm = (b: Battle, s: number) => s ? `${act(b, 1).name} ${b.wild ? 'salvaje' : 'rival'}` : act(b, 0).name;
const stg = (n: number) => n >= 0 ? (2 + n) / 2 : 2 / (2 - n);
const stgAcc = (n: number) => n >= 0 ? (3 + n) / 3 : 3 / (3 - n);
export function speed(b: Battle, s: number) { const m = act(b, s); return Math.floor(statsOf(m)[5] * stg(b.s[s].v.st[5]) * (m.status === 'par' ? .5 : 1)); }

export function movePower(b: Battle, s: number, m: MoveData, avg = false): number {
  const a = act(b, s), d = act(b, 1 - s), v = b.s[s].v;
  switch (m.slug) {
    case 'low-kick': case 'grass-knot': { const w = d.weight / 10; return w < 10 ? 20 : w < 25 ? 40 : w < 50 ? 60 : w < 100 ? 80 : w < 200 ? 100 : 120; }
    case 'return': return Math.max(1, Math.floor((a.bond ?? 60) / 100 * 102));
    case 'frustration': return Math.max(1, Math.floor((100 - (a.bond ?? 60)) / 100 * 102));
    case 'flail': case 'reversal': { const r = a.hp / maxHp(a) * 48; return r < 2 ? 200 : r < 5 ? 150 : r < 10 ? 100 : r < 17 ? 80 : r < 33 ? 40 : 20; }
    case 'eruption': case 'water-spout': return Math.max(1, Math.floor(150 * a.hp / maxHp(a)));
    case 'gyro-ball': return Math.min(150, Math.floor(25 * speed(b, 1 - s) / Math.max(1, speed(b, s))) + 1);
    case 'hidden-power': return 60;
    case 'magnitude': { if (avg) return 71; const r = rnd(100); return r < 5 ? 10 : r < 15 ? 30 : r < 35 ? 50 : r < 65 ? 70 : r < 85 ? 90 : r < 95 ? 110 : 150; }
    case 'wring-out': case 'crush-grip': return 1 + Math.floor(120 * d.hp / maxHp(d));
    case 'rollout': case 'ice-ball': case 'fury-cutter': return Math.min(160, (m.power || 30) * 2 ** (v.last === m.slug ? v.chain : 0));
    case 'electro-ball': { const r = speed(b, s) / Math.max(1, speed(b, 1 - s)); return r >= 4 ? 150 : r >= 3 ? 120 : r >= 2 ? 80 : r >= 1 ? 60 : 40; }
    case 'heavy-slam': case 'heat-crash': { const r = a.weight / Math.max(1, d.weight); return r >= 5 ? 120 : r >= 4 ? 100 : r >= 3 ? 80 : r >= 2 ? 60 : 40; }
    case 'punishment': return Math.min(200, 60 + 20 * b.s[1 - s].v.st.reduce((x, y) => x + Math.max(0, y), 0));
    case 'stored-power': case 'power-trip': return 20 + 20 * v.st.reduce((x, y) => x + Math.max(0, y), 0);
    case 'acrobatics': return 110;
    case 'hex': return d.status ? 130 : 65;
    case 'venoshock': return d.status === 'psn' || d.status === 'tox' ? 130 : 65;
    case 'facade': return a.status && a.status !== 'slp' && a.status !== 'frz' ? 140 : 70;
    case 'brine': return d.hp * 2 <= maxHp(d) ? 130 : 65;
    case 'solar-beam': return ['rain', 'sand', 'hail'].includes(b.weather) ? 60 : m.power!;
    case 'wake-up-slap': return d.status === 'slp' ? m.power! * 2 : m.power!;
    case 'smelling-salts': return d.status === 'par' ? m.power! * 2 : m.power!;
  }
  return m.power || 0;
}
/** Fórmula de daño moderna (gen. 5 a 7) con sus redondeos. roll: 85..100 */
export function damage(b: Battle, s: number, m: MoveData, crit: boolean, roll: number, pow = movePower(b, s, m, true)): number {
  const a = act(b, s), d = act(b, 1 - s), as = statsOf(a), ds = statsOf(d), av = b.s[s].v.st, dv = b.s[1 - s].v.st;
  const e = eff(m.type, d.types); if (!e) return 0;
  switch (m.slug) {
    case 'seismic-toss': case 'night-shade': return a.lvl;
    case 'dragon-rage': return 40; case 'sonic-boom': return 20;
    case 'psywave': return Math.max(1, Math.floor(a.lvl * (roll - 42) / 100 * 1.6));
    case 'super-fang': case 'natures-madness': return Math.max(1, Math.floor(d.hp / 2));
    case 'endeavor': return Math.max(0, d.hp - a.hp);
  }
  const ph = m.cls === 'physical', ai = ph ? 1 : 3; let di = ph ? 2 : 4;
  const foul = m.slug === 'foul-play', A0 = foul ? ds[1] : as[ai], Av = foul ? dv[1] : av[ai]; if (['psyshock', 'psystrike', 'secret-sword'].includes(m.slug)) di = 2;
  const A = Math.floor(A0 * stg(crit ? Math.max(0, Av) : Av));
  let D = Math.floor(ds[di] * stg(['chip-away', 'sacred-sword', 'darkest-lariat'].includes(m.slug) ? 0 : crit ? Math.min(0, dv[di]) : dv[di]));
  if (b.weather === 'sand' && !ph && d.types.includes('rock')) D = Math.floor(D * 1.5);
  let x = Math.floor(Math.floor(Math.floor(2 * a.lvl / 5 + 2) * pow * A / Math.max(1, D)) / 50);
  x += 2;
  if (b.weather === 'rain') x = Math.floor(x * (m.type === 'water' ? 1.5 : m.type === 'fire' ? .5 : 1));
  if (b.weather === 'sun') x = Math.floor(x * (m.type === 'fire' ? 1.5 : m.type === 'water' ? .5 : 1));
  if (crit) x = Math.floor(x * 1.5);
  x = Math.floor(x * roll / 100);
  if (a.types.includes(m.type)) x = Math.floor(x * 1.5);
  for (const t of d.types) x = Math.floor(x * eff1(m.type, t));
  if (m.slug === 'freeze-dry' && d.types.includes('water')) x *= 4;
  if (ph && a.status === 'brn' && m.slug !== 'facade') x = Math.floor(x / 2);
  if (!crit && (ph ? b.s[1 - s].reflect : b.s[1 - s].light) > 0) x = Math.floor(x / 2);
  return Math.max(1, Math.floor(x * (a.care ?? 1)));
}
/** Daño medio esperado, para la IA y las pistas */
export function estimate(b: Battle, s: number, m: MoveData): number {
  if (m.cls === 'status') return 0;
  const d = act(b, 1 - s), a = act(b, s);
  if (m.cat === 'ohko') return a.lvl >= d.lvl && eff(m.type, d.types) ? d.hp * .3 : 0;
  if (m.slug === 'dream-eater' && d.status !== 'slp') return 0;
  if ((m.slug === 'fake-out' || m.slug === 'first-impression') && b.s[s].v.turns) return 0;
  let x = damage(b, s, m, false, 92);
  if (m.max) x *= m.max === 5 ? 3 : m.max;
  if ((CHARGE.has(m.slug) && !(m.slug === 'solar-beam' && b.weather === 'sun')) || RECH.has(m.slug)) x *= .6;
  return Math.min(x, d.hp * 1.2) * (m.acc ?? 100) / 100;
}

const STRUGGLE: MoveData = { id: 165, slug: 'struggle', name: 'Forcejeo', type: '', cls: 'physical', power: 50, acc: null, pp: 1, prio: 0, cat: 'damage', ail: 'none', ailCh: 0, crit: 0, drain: 0, heal: 0, flinch: 0, statCh: 0, stats: [], min: null, max: null, target: 'selected-pokemon', desc: '' };
/** Movimiento obligado (carga, furia o recarga) */
export function forced(b: Battle, s: number): Slot | null { const v = b.s[s].v; return v.charge || v.lock || (v.recharge ? { m: STRUGGLE, pp: 1 } : null); }
export const canSwitch = (b: Battle, s: number) => !b.s[s].v.trap && !forced(b, s);

export function turn(b: Battle, a0: Action, a1: Action): Ev[] {
  const ev: Ev[] = [], say = (x: string) => ev.push({ t: 'msg', x });
  const hp = (s: number) => ev.push({ t: 'hp', s, hp: act(b, s).hp, max: maxHp(act(b, s)) });
  const cap = (x: string) => x[0].toUpperCase() + x.slice(1);
  b.turn++;
  const acts = [a0, a1];
  const slotOf = (s: number): Slot | null => { const f = forced(b, s); if (f) return f; const a = acts[s]; if (a.k !== 'move') return null; const sl = act(b, s).moves[a.i]; return sl && sl.pp > 0 ? sl : { m: STRUGGLE, pp: 1 }; };
  const checkFaint = (s: number) => {
    const m = act(b, s); if (m.hp > 0 || b.s[s].v.last === '#ko') return false;
    m.hp = 0; m.status = ''; b.s[s].v = vol(); b.s[s].v.last = '#ko'; const o = b.s[1 - s].v; o.trap = 0; o.inf = false;
    ev.push({ t: 'faint', s }); say(`¡${cap(nm(b, s))} se debilitó!`); return true;
  };
  const dmgTo = (s: number, n: number) => { const m = act(b, s); n = Math.min(m.hp, Math.max(0, Math.floor(n))); m.hp -= n; hp(s); return n; };
  const healTo = (s: number, n: number) => { const m = act(b, s); m.hp = Math.min(maxHp(m), m.hp + Math.max(1, Math.floor(n))); hp(s); };
  const stage = (s: number, list: [number, number][]) => {
    for (const [i, c] of list) {
      const v = b.s[s].v, o = v.st[i]; v.st[i] = Math.max(-6, Math.min(6, o + c)); const d = v.st[i] - o;
      if (!d) { say(`${STAT_ES[i]} de ${nm(b, s)} no puede ${c > 0 ? 'subir' : 'bajar'} más.`); continue; }
      ev.push({ t: 'stage', s, up: d > 0 }); say(`¡${STAT_ES[i]} de ${nm(b, s)} ${d > 0 ? 'subió' : 'bajó'}${Math.abs(d) > 1 ? ' mucho' : ''}!`);
    }
  };
  const STMSG: Record<string, string> = { par: 'está paralizado. Quizá no pueda moverse', slp: 'se quedó dormido', frz: 'fue congelado', brn: 'se quemó', psn: 'fue envenenado', tox: 'fue gravemente envenenado' };
  const inflict = (s: number, st: Status, loud: boolean) => {
    const m = act(b, s), T = m.types; if (m.hp <= 0) return;
    const im = (st === 'brn' && T.includes('fire')) || (st === 'frz' && (T.includes('ice') || b.weather === 'sun')) || (st === 'par' && T.includes('electric')) || ((st === 'psn' || st === 'tox') && (T.includes('poison') || T.includes('steel')));
    if (m.status || im) { if (loud) say(im ? `No afecta a ${nm(b, s)}…` : '¡Pero falló!'); return; }
    m.status = st; if (st === 'slp') m.slp = 2 + rnd(3); b.s[s].v.tox = 0; ev.push({ t: 'status', s, st }); say(`¡${cap(nm(b, s))} ${STMSG[st]}!`);
  };
  const ailment = (s: number, mv: MoveData, loud: boolean) => {
    const v = b.s[s].v, m = act(b, s); if (m.hp <= 0) return;
    if (mv.ail in AILS) return inflict(s, mv.slug === 'toxic' || mv.slug === 'poison-fang' ? 'tox' : AILS[mv.ail], loud);
    if (mv.ail === 'unknown' && mv.slug === 'tri-attack') return inflict(s, pick<Status>(['par', 'brn', 'frz']), false);
    if (mv.ail === 'confusion') { if (v.conf) { if (loud) say('¡Pero falló!'); } else { v.conf = 2 + rnd(4); say(`¡${cap(nm(b, s))} está confuso!`); } }
    else if (mv.ail === 'infatuation') { const o = act(b, 1 - s); if (v.inf || !m.gender || !o.gender || m.gender === o.gender) { if (loud) say('¡Pero falló!'); } else { v.inf = true; say(`¡${cap(nm(b, s))} se enamoró!`); } }
    else if (mv.ail === 'leech-seed') { if (v.seed || m.types.includes('grass')) { if (loud) say(`No afecta a ${nm(b, s)}…`); } else { v.seed = true; say(`¡${cap(nm(b, s))} fue infectado con drenadoras!`); } }
    else if (mv.ail === 'trap') { if (!v.trap) { v.trap = 5 + rnd(2); say(`¡${cap(nm(b, s))} quedó atrapado!`); } }
  };

  const doMove = (s: number, sl: Slot) => {
    const a = act(b, s), v = b.s[s].v, t = 1 - s, d = act(b, t), dv = b.s[t].v; let mv = sl.m;
    if (v.recharge) { v.recharge = false; say(`¡${cap(nm(b, s))} tiene que recuperarse!`); return; }
    const stop = () => { v.charge = null; v.semi = false; v.lock = null; v.chain = 0; v.protN = 0; };
    if (a.status === 'slp') { if (--a.slp <= 0) { a.status = ''; ev.push({ t: 'status', s, st: '' }); say(`¡${cap(nm(b, s))} se despertó!`); } else { say(`${cap(nm(b, s))} está dormido.`); stop(); return; } }
    if (a.status === 'frz') { if (rng() < .2 || mv.slug === 'flame-wheel' || mv.slug === 'sacred-fire' || mv.slug === 'flare-blitz') { a.status = ''; ev.push({ t: 'status', s, st: '' }); say(`¡${cap(nm(b, s))} se descongeló!`); } else { say(`¡${cap(nm(b, s))} está congelado!`); stop(); return; } }
    if (v.flinch) { say(`¡${cap(nm(b, s))} retrocedió!`); stop(); return; }
    if (v.conf) { if (--v.conf <= 0) { v.conf = 0; say(`¡${cap(nm(b, s))} ya no está confuso!`); } else { say(`${cap(nm(b, s))} está confuso.`); if (rng() < 1 / 3) { const st = statsOf(a); say('¡Está tan confuso que se hirió a sí mismo!'); dmgTo(s, Math.floor(Math.floor(Math.floor(2 * a.lvl / 5 + 2) * 40 * st[1] * stg(v.st[1]) / 50) / Math.max(1, st[2] * stg(v.st[2]))) + 2); stop(); checkFaint(s); return; } } }
    if (a.status === 'par' && rng() < .25) { say(`¡${cap(nm(b, s))} está paralizado y no se puede mover!`); stop(); return; }
    if (v.inf && rng() < .5) { say(`¡El amor impide moverse a ${nm(b, s)}!`); stop(); return; }

    const cont = v.charge === sl || v.lock === sl;
    if (!cont) sl.pp = Math.max(0, sl.pp - 1);
    if (mv.slug === 'struggle') say(`¡A ${nm(b, s)} no le quedan movimientos!`);
    if (CHARGE.has(mv.slug) && !v.charge && !(mv.slug === 'solar-beam' && b.weather === 'sun')) {
      v.charge = sl; v.semi = SEMI.has(mv.slug); v.protN = 0;
      const how: Record<string, string> = { fly: 'voló muy alto', 'phantom-force': 'desapareció', 'shadow-force': 'desapareció', geomancy: 'absorbe energía', dig: 'se ocultó bajo tierra', dive: 'se sumergió', bounce: 'saltó muy alto', 'solar-beam': 'absorbe luz' };
      say(`¡${cap(nm(b, s))} ${how[mv.slug] || 'se prepara para atacar'}!`); if (mv.slug === 'skull-bash') stage(s, [[2, 1]]); return;
    }
    v.charge = null; v.semi = false;
    say(`¡${cap(nm(b, s))} usó ${mv.name}!`);
    const same = v.last === mv.slug; v.chain = same ? v.chain + 1 : 0; const prot = PROT.has(mv.slug);
    const rec = () => { v.last = mv.slug; }; if (!prot) v.protN = 0;
    const fail = (x = '¡Pero falló!') => { say(x); v.chain = 0; v.lock = null; rec(); };
    const hits = foeTarget(mv) && mv.slug !== 'curse' && mv.slug !== 'haze';
    if (hits) {
      if (d.hp <= 0) return fail('¡Pero no hay objetivo!');
      if (dv.prot) { fail(`¡${cap(nm(b, t))} se protegió!`); return; }
      if (dv.semi && !(mv.slug === 'earthquake' && dv.charge?.m.slug === 'dig') && !(mv.slug === 'surf' && dv.charge?.m.slug === 'dive')) return fail(`¡El ataque de ${nm(b, s)} falló!`);
      let acc = mv.acc;
      if (mv.cat === 'ohko') { if (a.lvl < d.lvl) return fail(`No afecta a ${nm(b, t)}…`); acc = 30 + a.lvl - d.lvl; }
      else {
        if (mv.slug === 'thunder') acc = b.weather === 'rain' ? null : b.weather === 'sun' ? 50 : acc;
        if (mv.slug === 'blizzard' && b.weather === 'hail') acc = null;
        if (acc != null) acc *= stgAcc(Math.max(-6, Math.min(6, v.st[6] - dv.st[7])));
      }
      if (acc != null && rng() * 100 >= acc) { fail(`¡El ataque de ${nm(b, s)} falló!`); if (BOOM.has(mv.slug)) { dmgTo(s, a.hp); checkFaint(s); } return; }
    }
    ev.push({ t: 'atk', s, type: mv.type || 'normal', cls: mv.cls });

    if (mv.cls !== 'status') {
      if ((mv.slug === 'dream-eater' && d.status !== 'slp') || ((mv.slug === 'fake-out' || mv.slug === 'first-impression') && v.turns) || (mv.slug === 'burn-up' && !a.types.includes('fire'))) return fail();
      const e = eff(mv.type, d.types);
      if (!e) { fail(`No afecta a ${nm(b, t)}…`); if (BOOM.has(mv.slug)) { dmgTo(s, a.hp); checkFaint(s); } return; }
      if (mv.slug === 'brick-break') b.s[t].reflect = b.s[t].light = 0;
      let n = 1; if (mv.max) n = mv.max === 5 ? [2, 2, 2, 3, 3, 3, 4, 5][rnd(8)] : mv.max;
      let tot = 0, k = 0; const pow = movePower(b, s, mv);
      for (; k < n && d.hp > 0; k++) {
        const cs = Math.min(4, mv.crit + (v.focus ? 2 : 0)), cr = !FIXED(mv) && rng() < [1 / 24, 1 / 8, 1 / 2, 1, 1][cs] * ((a.bond ?? 0) >= 90 ? 1.5 : 1);
        let x = mv.cat === 'ohko' ? d.hp : damage(b, s, mv, cr, 85 + rnd(16), mv.slug === 'triple-kick' ? pow * (k + 1) : pow);
        let held = false;
        if (x >= d.hp && mv.slug === 'false-swipe') x = d.hp - 1;
        else if (x >= d.hp && d.hp > 1 && (d.bond ?? 0) >= 80 && d.care && rng() < .1) { x = d.hp - 1; held = true; }
        ev.push({ t: 'hit', s: t, eff: FIXED(mv) ? 1 : e, crit: cr }); tot += dmgTo(t, x);
        if (cr) say('¡Golpe crítico!'); if (held) say(`¡${cap(nm(b, t))} aguantó para no preocuparte!`);
      }
      if (mv.cat === 'ohko') say('¡Fulminado de un golpe!'); else if (!FIXED(mv)) { if (e > 1) say('¡Es muy eficaz!'); if (e < 1) say('No es muy eficaz…'); }
      if (n > 1) say(`Golpes: ${k}.`);
      if (mv.drain > 0 && tot) { healTo(s, tot * mv.drain / 100); say(`¡${cap(nm(b, s))} absorbió energía!`); }
      if (mv.drain < 0 && tot) { dmgTo(s, Math.max(1, tot * -mv.drain / 100)); say(`¡${cap(nm(b, s))} también se hizo daño!`); }
      if (mv.slug === 'struggle') { dmgTo(s, maxHp(a) / 4); }
      if (BOOM.has(mv.slug)) dmgTo(s, a.hp);
      if (d.hp > 0) {
        if (d.status === 'frz' && mv.type === 'fire') { d.status = ''; ev.push({ t: 'status', s: t, st: '' }); say(`¡${cap(nm(b, t))} se descongeló!`); }
        if (mv.ail !== 'none' && rng() * 100 < (mv.ailCh || 100)) ailment(t, mv, false);
        if (mv.flinch && rng() * 100 < mv.flinch) dv.flinch = true;
      }
      if (mv.stats.length && a.hp > 0) {
        const me = SELF.has(mv.slug) || /raise/.test(mv.cat) && !/lower/.test(mv.cat);
        if ((me || d.hp > 0) && rng() * 100 < (mv.statCh || 100)) stage(me ? s : t, mv.stats);
      }
      if (mv.slug === 'rapid-spin') { v.seed = false; v.trap = 0; }
      if (RECH.has(mv.slug) && d.hp > 0) v.recharge = true;
      if (RAMP.has(mv.slug)) { if (v.lock !== sl) { v.lock = sl; v.lockN = 1 + rnd(2); } else if (--v.lockN <= 0) { v.lock = null; if (!v.conf) { v.conf = 2 + rnd(4); say(`¡${cap(nm(b, s))} está confuso por la fatiga!`); } } }
      rec(); checkFaint(t); checkFaint(s); return;
    }
    // movimientos de estado
    const M = maxHp(a);
    const weather = (w: Battle['weather'], x: string) => { if (b.weather === w) return fail(); b.weather = w; b.wt = 5; ev.push({ t: 'weather', w }); say(x); };
    switch (mv.slug) {
      case 'protect': case 'detect': case 'kings-shield': case 'spiky-shield': case 'baneful-bunker': if (rng() < (1 / 3) ** v.protN) { v.prot = true; v.protN++; say(`¡${cap(nm(b, s))} se está protegiendo!`); } else { v.protN = 0; say('¡Pero falló!'); } break;
      case 'rest': if (a.hp >= M) return fail(); healTo(s, M); a.status = 'slp'; a.slp = 3; ev.push({ t: 'status', s, st: 'slp' }); say(`¡${cap(nm(b, s))} durmió y recuperó energía!`); break;
      case 'reflect': case 'light-screen': { const k = mv.slug === 'reflect' ? 'reflect' : 'light'; if (b.s[s][k]) return fail(); b.s[s][k] = 5; say(`¡${mv.name} protege a tu lado del campo!`.replace('tu lado', s ? 'el lado rival' : 'tu lado')); break; }
      case 'rain-dance': weather('rain', '¡Empezó a llover!'); break;
      case 'sunny-day': weather('sun', '¡El sol pega fuerte!'); break;
      case 'sandstorm': weather('sand', '¡Se desató una tormenta de arena!'); break;
      case 'hail': weather('hail', '¡Empezó a granizar!'); break;
      case 'haze': v.st.fill(0); dv.st.fill(0); say('¡Se anularon todos los cambios de características!'); break;
      case 'splash': say('¡Pero no pasó nada!'); break;
      case 'belly-drum': if (a.hp <= M / 2 || v.st[1] >= 6) return fail(); dmgTo(s, M / 2); stage(s, [[1, 12]]); break;
      case 'shell-smash': stage(s, [[2, -1], [4, -1], [1, 2], [3, 2], [5, 2]]); break;
      case 'pain-split': { const x = Math.floor((a.hp + d.hp) / 2); a.hp = Math.min(M, x); d.hp = Math.min(maxHp(d), x); hp(0); hp(1); say('¡Los rivales compartieron sus PS!'); break; }
      case 'focus-energy': if (v.focus) return fail(); v.focus = true; say(`¡${cap(nm(b, s))} se está concentrando!`); break;
      case 'aromatherapy': case 'heal-bell': b.s[s].team.forEach(m => { m.status = ''; }); ev.push({ t: 'status', s, st: '' }); say('¡El equipo se curó de sus problemas de estado!'); break;
      case 'refresh': if (!a.status) return fail(); a.status = ''; ev.push({ t: 'status', s, st: '' }); say(`¡${cap(nm(b, s))} se curó!`); break;
      case 'curse': if (a.types.includes('ghost')) { if (dv.curse || d.hp <= 0) return fail(); dmgTo(s, M / 2); dv.curse = true; say(`¡${cap(nm(b, s))} maldijo a ${nm(b, t)}!`); } else stage(s, [[5, -1], [1, 1], [2, 1]]); break;
      default:
        if (mv.cat === 'heal') { if (a.hp >= M) return fail('¡Los PS ya están al máximo!'); let p = mv.heal; if (['synthesis', 'moonlight', 'morning-sun'].includes(mv.slug)) p = b.weather === 'sun' ? 66 : b.weather ? 25 : 50; healTo(s, M * p / 100); say(`¡${cap(nm(b, s))} recuperó PS!`); }
        else if (mv.cat === 'ailment') { if (mv.slug === 'thunder-wave' && !eff('electric', d.types)) return fail(`No afecta a ${nm(b, t)}…`); if (POWDER.has(mv.slug) && d.types.includes('grass')) return fail(`No afecta a ${nm(b, t)}…`); ailment(t, mv, true); }
        else if (mv.cat === 'swagger') { stage(t, mv.stats); ailment(t, mv, true); }
        else if (mv.cat === 'net-good-stats') { stage(hits ? t : s, mv.stats); if (mv.slug === 'defense-curl') v.chain = 0; }
        else return fail();
    }
    rec(); checkFaint(s); checkFaint(t);
  };

  // cambios y objetos van primero
  for (const s of [0, 1]) { const a = acts[s]; if (forced(b, s)) continue; if (a.k === 'switch') { ev.push(...switchIn(b, s, a.i)); b.s[s].v.turns = -1; } if (a.k === 'item') { say(`Usaste ${a.name}.`); a.apply(act(b, s)); hp(s); ev.push({ t: 'status', s, st: act(b, s).status }); } }
  const q = [0, 1].map(s => ({ s, sl: slotOf(s) })).filter(x => x.sl) as { s: number; sl: Slot }[];
  const tie = rng() < .5 ? 1 : -1;
  q.sort((x, y) => (y.sl.m.prio - x.sl.m.prio) || (speed(b, y.s) - speed(b, x.s)) || tie);
  for (const x of q) if (act(b, x.s).hp > 0) {
    if (x.sl.m.slug === 'sucker-punch') { const o = q.find(y => y.s !== x.s); if (!o || o.sl.m.cls === 'status' || q.indexOf(o) < q.indexOf(x)) { x.sl.pp--; say(`¡${cap(nm(b, x.s))} usó ${x.sl.m.name}!`); say('¡Pero falló!'); continue; } }
    doMove(x.s, x.sl);
    if (dead(b, 0) || dead(b, 1)) break;
  }
  // fin de turno
  if (!dead(b, 0) && !dead(b, 1)) {
    if (b.weather && --b.wt <= 0) { say({ rain: 'Dejó de llover.', sun: 'El sol volvió a la normalidad.', sand: 'La tormenta de arena amainó.', hail: 'Dejó de granizar.' }[b.weather]); b.weather = ''; ev.push({ t: 'weather', w: '' }); }
    const order = speed(b, 0) >= speed(b, 1) ? [0, 1] : [1, 0];
    for (const s of order) {
      const m = act(b, s), v = b.s[s].v, M = maxHp(m), S = b.s[s]; 
      if (S.reflect && !--S.reflect) say('Reflejo se desvaneció.'); if (S.light && !--S.light) say('Pantalla de Luz se desvaneció.');
      const hurt = (n: number, x: string) => { if (m.hp > 0) { say(x); dmgTo(s, Math.max(1, n)); checkFaint(s); } };
      if (m.hp <= 0) continue;
      if (b.weather === 'sand' && !m.types.some(t => ['rock', 'ground', 'steel'].includes(t))) hurt(M / 16, `¡La arena daña a ${nm(b, s)}!`);
      if (b.weather === 'hail' && !m.types.includes('ice')) hurt(M / 16, `¡El granizo daña a ${nm(b, s)}!`);
      if (v.seed && m.hp > 0 && act(b, 1 - s).hp > 0) { const n = Math.min(m.hp, Math.max(1, Math.floor(M / 8))); hurt(n, `¡Las drenadoras restan salud a ${nm(b, s)}!`); healTo(1 - s, n); }
      if (m.status === 'psn') hurt(M / 8, `¡El veneno daña a ${nm(b, s)}!`);
      if (m.status === 'tox') { v.tox = Math.min(15, v.tox + 1); hurt(M * v.tox / 16, `¡El veneno daña a ${nm(b, s)}!`); }
      if (m.status === 'brn') hurt(M / 16, `¡La quemadura daña a ${nm(b, s)}!`);
      if (v.curse) hurt(M / 4, `¡La maldición daña a ${nm(b, s)}!`);
      if (v.trap && m.hp > 0) { if (--v.trap <= 0) { v.trap = 0; say(`¡${cap(nm(b, s))} se liberó!`); } else hurt(M / 8, `¡${cap(nm(b, s))} sigue atrapado!`); }
      if (dead(b, 0) || dead(b, 1)) break;
    }
  }
  for (const s of b.s) { s.v.flinch = false; s.v.prot = false; s.v.turns++; }
  if (dead(b, 0)) b.over = 1; else if (dead(b, 1)) b.over = 0;
  return ev;
}
const FIXED = (m: MoveData) => ['seismic-toss', 'night-shade', 'dragon-rage', 'sonic-boom', 'psywave', 'super-fang', 'natures-madness', 'endeavor'].includes(m.slug);
const dead = (b: Battle, s: number) => b.s[s].team.every(m => m.hp <= 0);
export function switchIn(b: Battle, s: number, i: number): Ev[] {
  const S = b.s[s], old = S.team[S.cur], ev: Ev[] = [];
  if (old.hp > 0) ev.push({ t: 'msg', x: s ? `${S.label} retiró a ${old.name}.` : `¡Vuelve, ${old.name}!` });
  S.cur = i; S.v = vol(); const o = b.s[1 - s].v; o.trap = 0; o.inf = false;
  if (!s && !b.seen.includes(i)) b.seen.push(i);
  ev.push({ t: 'in', s, i, hp: S.team[i].hp, status: S.team[i].status }, { t: 'msg', x: s ? `¡${S.label} sacó a ${S.team[i].name}!` : `¡Adelante, ${S.team[i].name}!` });
  return ev;
}

// ---------- IA ----------
const matchup = (b: Battle, s: number, m: Mon) => { // mayor es mejor para m
  const d = act(b, 1 - s); const best = (x: Mon, y: Mon) => Math.max(.1, ...x.moves.filter(k => k.m.cls !== 'status').map(k => eff(k.m.type, y.types) * (x.types.includes(k.m.type) ? 1.5 : 1) * Math.min(1.2, (k.m.power || 60) / 80)));
  return Math.log(best(m, d) / best(d, m)) + m.hp / maxHp(m) * .5;
};
export function aiReplace(b: Battle, s: number, skill: number): number {
  const o = b.s[s].team.map((m, i) => ({ m, i })).filter(x => x.m.hp > 0 && x.i !== b.s[s].cur);
  if (!o.length) return -1; if (rng() > skill) return o[0].i;
  return o.sort((x, y) => matchup(b, s, y.m) - matchup(b, s, x.m))[0].i;
}
export function aiAction(b: Battle, s: number, skill: number): Action {
  const me = act(b, s), foe = act(b, 1 - s), v = b.s[s].v, dv = b.s[1 - s].v;
  const us = me.moves.map((x, i) => ({ x, i })).filter(o => o.x.pp > 0);
  if (!us.length) return { k: 'move', i: 0 };
  if (rng() > .35 + skill * .65) return { k: 'move', i: pick(us).i };
  const frac = me.hp / maxHp(me);
  const sc = us.map(({ x, i }) => {
    const m = x.m; let p = 0;
    if (m.cls !== 'status') {
      const e = estimate(b, s, m); p = Math.min(1, e / Math.max(1, foe.hp));
      if (e >= foe.hp) p += .5 + (m.prio > 0 ? .3 : 0) + (m.acc ?? 100) / 500;
      if (BOOM.has(m.slug)) p -= frac * .9; if (m.drain > 0) p += (1 - frac) * .15;
    } else if (m.cat === 'heal' || m.slug === 'rest') p = frac < .45 ? .75 : 0;
    else if (m.cat === 'ailment') { const st = AILS[m.ail]; if (st) p = foe.status || (st === 'brn' && foe.types.includes('fire')) || (st === 'psn' && foe.types.some(t => t === 'poison' || t === 'steel')) || (st === 'par' && foe.types.includes('electric')) || (POWDER.has(m.slug) && foe.types.includes('grass')) || (m.slug === 'thunder-wave' && foe.types.includes('ground')) ? 0 : (st === 'slp' ? .6 : .42) * foe.hp / maxHp(foe); else p = (m.ail === 'confusion' && !dv.conf) || (m.ail === 'leech-seed' && !dv.seed && !foe.types.includes('grass')) ? .35 : 0; }
    else if (m.cat === 'net-good-stats') { const up = !foeTarget(m); const st = up ? v.st : dv.st; p = m.stats.some(([k]) => Math.abs(st[k]) >= 2) ? 0 : (up ? .4 : .2) * frac; }
    else if (['reflect', 'light-screen'].includes(m.slug)) p = b.s[s].reflect || b.s[s].light ? 0 : .3;
    else p = .08;
    return { i, p: Math.max(0, p) + rng() * (1 - skill) * .5 + .001 };
  }).sort((x, y) => y.p - x.p);
  if (skill > .6 && canSwitch(b, s) && sc[0].p < .2 && rng() < .5) {
    const r = aiReplace(b, s, 1); if (r >= 0 && matchup(b, s, b.s[s].team[r]) > matchup(b, s, me) + .8) return { k: 'switch', i: r };
  }
  return { k: 'move', i: sc[0].i };
}
/** Cuánto vale un movimiento para un Pokémon: sirve para armar equipos y autoaprender */
export function moveValue(m: MoveData, types: string[], base: Stats): number {
  if (!supported(m) || m.slug === 'splash') return 0;
  if (m.cls === 'status') return m.cat === 'ailment' ? 42 : m.cat === 'heal' ? 45 : m.cat === 'net-good-stats' ? 25 : 12;
  if (BOOM.has(m.slug) || m.cat === 'ohko') return 30;
  const p = (m.power || (FIX.has(m.slug) ? 50 : 0)) * (m.max ? (m.max === 5 ? 3 : m.max) : 1) * (CHARGE.has(m.slug) || RECH.has(m.slug) ? .6 : 1);
  return p * (m.acc ?? 100) / 100 * (types.includes(m.type) ? 1.5 : 1) * (m.cls === 'physical' ? base[1] : base[3]) / Math.max(base[1], base[3]);
}
/** Elige hasta 4 movimientos variados */
export function chooseMoves(pool: MoveData[], types: string[], base: Stats): MoveData[] {
  const p = pool.filter((m, i) => supported(m) && pool.findIndex(x => x.slug === m.slug) === i).sort((a, b) => moveValue(b, types, base) - moveValue(a, types, base));
  const out: MoveData[] = [];
  for (const m of p) if (out.length < 3 && m.cls !== 'status' && !out.some(o => o.type === m.type)) out.push(m);
  const st = p.find(m => m.cls === 'status' && m.slug !== 'splash'); if (st && out.length) out.push(st);
  for (const m of p) if (out.length < 4 && !out.includes(m)) out.push(m);
  return out.slice(0, 4);
}
