import * as E from './engine';
import type { Mon, MoveData, Battle, Action, Ev } from './engine';
import * as A from './api';
import * as T from './tower';
import * as D3 from './stage';
import * as BG from './bg';
import * as M from './music';

// ---------- estado ----------
interface Run { floor: number; allies: Mon[]; lead: number; foe: T.Foe; won: boolean }
interface State {
  v: 1; phase: 'new' | 'balls' | 'play'; gens: number[]; balls: Mon[]; open: number[]; pet: Mon | null; nick: string;
  food: number; energy: number; mood: number; clean: number; bond: number; sick: boolean; bad: number; asleep: boolean; poops: number; last: number; born: number;
  coins: number; bag: Record<string, number>; run: Run | null; learn: string[]; rec: { floor: number; runs: number; wins: number; losses: number; clears: number; swaps: number }; snd: boolean; mus: boolean; fast: boolean; d3: boolean; rules: number; bg: string;
}
const fresh = (): State => ({ v: 1, phase: 'new', gens: A.GENS.map((_, i) => i), balls: [], open: [], pet: null, nick: '', food: 80, energy: 100, mood: 80, clean: 100, bond: 20, sick: false, bad: 0, asleep: false, poops: 0, last: Date.now(), born: Date.now(), coins: 300, bag: { 'oran-berry': 5, potion: 3 }, run: null, learn: [], rec: { floor: 0, runs: 0, wins: 0, losses: 0, clears: 0, swaps: 0 }, snd: true, mus: true, fast: false, d3: false, rules: 7, bg: '' });
let S = fresh();
const SHINY = 1 / 40, KEY = 'poke-pet-save';
let saveT = 0, warned = false;
const saveNow = async () => { clearTimeout(saveT); saveT = 0; const j = JSON.stringify(S); let ok = await A.dbPut('s', 'save', j); try { localStorage.setItem(KEY, j); ok = true; } catch { /* sin localStorage */ } if (!ok && !warned) { warned = true; toast('Este navegador no deja guardar aquí. Exporta tu partida desde Ajustes.', 6000); } };
const save = () => { if (!saveT) saveT = window.setTimeout(saveNow, 250); };

const $ = (q: string) => document.querySelector(q) as HTMLElement;
const top = $('#top'), bot = $('#bot');
const esc = (x: any) => String(x).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const clamp = (n: number, a = 0, b = 100) => Math.max(a, Math.min(b, n));
const sleep = (ms: number) => new Promise<void>(r => setTimeout(r, ms));
let toastT = 0; function toast(x: string, ms = 2600) { const t = $('#toast'); t.textContent = x; t.classList.add('on'); clearTimeout(toastT); toastT = window.setTimeout(() => t.classList.remove('on'), ms); }
const petName = () => S.nick || S.pet!.name;

// ---------- sonido ----------
let ac: AudioContext | null = null;
function beep(f: number, d = .1, type: OscillatorType = 'square', to = f, vol = .05) { if (!S.snd) return; try { ac ||= new AudioContext(); if (ac.state === 'suspended') ac.resume(); const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime; o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(Math.max(30, to), t + d); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(g).connect(ac.destination); o.start(); o.stop(t + d); } catch { /* sin audio */ } }
const jingle = (n: number[]) => n.forEach((f, i) => setTimeout(() => beep(f, .14), i * 110));
const music = () => { if (ac) M.play(ac, S.snd && S.mus ? view === 'battle' ? 'battle' : 'calm' : ''); };
function cry(m: Mon) { if (!S.snd || !m.cry) return; try { const a = new Audio(m.cry); a.volume = .25; a.play().catch(() => { }); } catch { /* sin audio */ } }

// ---------- piezas ----------
const TC: Record<string, string> = { normal: '#7d7a68', fire: '#d9541e', water: '#2f6fd6', grass: '#3f9142', electric: '#a87d00', ice: '#2f8f9b', fighting: '#b02e2a', poison: '#8a3f9c', ground: '#a1782e', flying: '#6a6fc4', psychic: '#d13f73', bug: '#758514', rock: '#857239', ghost: '#5c4a87', dragon: '#5733cf', dark: '#4f4038', steel: '#64708a', fairy: '#b8478f', '': '#5b626b' };
const ty = (t: string) => `<span class="ty" style="--c:${TC[t] || TC['']}">${esc(E.TYPE_ES[t] || t)}</span>`;
const STL: Record<string, string> = { par: 'PAR', slp: 'DOR', frz: 'CON', brn: 'QUE', psn: 'ENV', tox: 'ENV' };
const still = (id: number, sh = false, bk = false) => `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/${bk ? 'back/' : ''}${sh ? 'shiny/' : ''}${id}.png`;
const src = (m: Mon, back = false) => m.shiny ? (back ? m.spr.sb : m.spr.s) : back ? m.spr.b : m.spr.f;
/** Sprite animado con escala entera aproximada y respaldo estático */
const img = (m: Mon, h: number, back = false, cls = '', w = h * 1.35, yaw = back ? Math.PI - .6 : 0) => `<span class="m3 ${cls}" data-m="${S.d3 ? esc(A.modelPath(m)) : ''}" data-id="${m.id}" data-n="${esc(m.name)}" data-t="${m.tall || 10}" data-h="${Math.round(h)}" data-w="${Math.round(w)}" data-yaw="${yaw}"><img src="${esc(src(m, back))}" alt="${esc(m.name)}" data-w="${w}" data-h="${h}" data-fb="${esc(still(m.id, m.shiny, back))}" draggable="false"></span>`;
document.addEventListener('load', e => { const i = e.target as HTMLImageElement; if (i.tagName !== 'IMG' || !i.dataset.h) return; const box = +i.dataset.h, n = i.naturalHeight, w = i.naturalWidth; const k = Math.min(3, Math.max(.5, Math.floor(Math.min(box / n, +i.dataset.w! / w) * 2) / 2)); i.style.width = w * k + 'px'; i.style.height = n * k + 'px'; }, true);
document.addEventListener('error', e => { const i = e.target as HTMLImageElement; if (i.tagName !== 'IMG') return; if (i.dataset.fb && i.src !== i.dataset.fb) { i.src = i.dataset.fb; delete i.dataset.fb; } else i.style.visibility = 'hidden'; }, true);
const tr = (p: number, cls = '') => `<div class="tr ${cls}"><i class="${cls ? '' : p < 20 ? 'low' : p < 50 ? 'mid' : ''}" style="width:${clamp(p)}%"></i></div>`;
const hpp = (m: Mon) => m.hp / E.maxHp(m) * 100;
const sex = (m: Mon) => m.gender === 'm' ? ' ♂' : m.gender === 'f' ? ' ♀' : '';
const btn = (a: string, x: string, c = '', d = false) => `<button class="btn ${c}" data-a="${a}" ${d ? 'disabled' : ''}>${x}</button>`;
const ic = (s: string) => `<img src="${A.ITEM(s)}" alt="">`;
const head = (t: string, back = 'go:home') => `<div class="bar"><h2>${esc(t)}</h2>${back ? btn(back, 'Volver') : ''}</div>`;
const mvBtn = (a: string, s: E.Slot, extra = '', d = false) => `<button class="mv" style="--c:${TC[s.m.type] || TC['']}" data-a="${a}" ${d ? 'disabled' : ''}><b>${esc(s.m.name)}</b><span>${esc(E.TYPE_ES[s.m.type] || '')} · ${s.m.cls === 'status' ? 'Estado' : (s.m.cls === 'physical' ? 'Físico ' : 'Especial ') + (s.m.power ?? '')} · PP\u00a0${s.pp}/${s.m.pp}${extra}</span></button>`;
const monCard = (m: Mon, a: string, on = false, note = '') => `<button class="card c ${on ? 'on' : ''}" data-a="${a}"><div class="pk"><img src="${esc(src(m))}" data-fb="${esc(still(m.id, m.shiny))}" alt=""></div><b>${esc(m.name)}${m.shiny ? ' ★' : ''}</b><span class="mute">Nv. ${m.lvl}</span>${tr(hpp(m))}${note ? `<span class="mute">${note}</span>` : ''}</button>`;
const statRows = (m: Mon, full = false) => { const s = E.statsOf(m), u = E.natUp(m.nature), d = E.natDown(m.nature); return s.map((x, i) => `<div class="stat"><span>${E.STAT_ES[i]}${u !== d && i === u ? ' ▲' : u !== d && i === d ? ' ▼' : ''}</span><b>${x}</b>${tr(m.base[i] / 1.6, 'xp')}<span class="mute">${full ? `IV ${m.iv[i]} EV ${m.ev[i]}` : `base ${m.base[i]}`}</span></div>`).join(''); };

/** Partidas de la versión anterior: actualiza tipos, stats, sprites y movimientos a las reglas nuevas */
async function migrate() {
  if (S.rules >= 7) return; const l = [S.pet, ...S.balls, ...(S.run ? [...S.run.allies, ...S.run.foe.team] : [])].filter(Boolean) as Mon[];
  const ok = !l.length || await work('Actualizando tu partida a la nueva versión…', async () => { for (const m of l) await A.refresh(m); return true; });
  if (ok) { S.rules = 7; if (S.gens.length === 4) S.gens = A.GENS.map((_, i) => i); topKey = ''; evoFor = 0; saveNow(); if (l.length) toast('¡Partida actualizada! Ahora hay 7 generaciones y modelos 3D opcionales (en Ajustes).', 4500); }
}
// girar a la mascota arrastrando
let turned = false, dragX: number | null = null, dragSum = 0;
top.addEventListener('pointerdown', e => { const m = (e.target as HTMLElement).closest('.m3') as HTMLElement | null; if (!m || view === 'game') return; dragX = e.clientX; dragSum = 0; turned = false; m.dataset.hold = '1'; const mv = (v: PointerEvent) => { const d = v.clientX - dragX!; dragX = v.clientX; dragSum += Math.abs(d); if (dragSum > 8) turned = true; D3.spin(m, d * .016); }, up = () => { delete m.dataset.hold; removeEventListener('pointermove', mv); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); }; addEventListener('pointermove', mv); addEventListener('pointerup', up); addEventListener('pointercancel', up); });

// ---------- navegación ----------
type View = 'home' | 'bag' | 'shop' | 'stats' | 'train' | 'tower' | 'battle' | 'result' | 'swap' | 'game' | 'opts' | 'learn' | 'tutor' | 'fame';
let view: View = 'home', topKey = '';
function go(v: View) { view = v; render(); }
function setTop(key: string, html: string) { if (topKey === key) return false; topKey = key; top.innerHTML = html; BG.tick(true); return true; }
function setBot(body: string, foot = '') { const old = bot.querySelector('.body'), k = view + S.phase, y = old && bot.dataset.k === k ? old.scrollTop : 0; bot.dataset.k = k; bot.innerHTML = `<div class="body">${body}</div>${foot ? `<div class="foot">${foot}</div>` : ''}`; bot.querySelector('.body')!.scrollTop = y; BG.tick(true); }
let working = false;
async function work<R>(label: string, f: () => Promise<R>): Promise<R | undefined> {
  if (working) return; working = true;
  const o = document.createElement('div'); o.className = 'ov'; o.setAttribute('role', 'status'); o.innerHTML = `<img src="${A.ITEM('poke-ball')}" alt=""><h3>${esc(label)}</h3>`; bot.append(o);
  try {
    for (; ;) {
      try { return await f(); } catch (e) {
        console.error(e); const off = !navigator.onLine;
        o.innerHTML = `<h3>${off ? 'Estás sin conexión' : 'PokéAPI no respondió'}</h3><p>Hace falta internet para cargar Pokémon nuevos. Lo que ya viste queda guardado.</p><div class="row">${btn('', 'Reintentar', 'go')}${btn('', 'Cancelar')}</div>`;
        const again = await new Promise<boolean>(r => { const [a, b] = o.querySelectorAll('button'); a.onclick = () => r(true); b.onclick = () => r(false); });
        if (!again) return; o.innerHTML = `<h3>${esc(label)}</h3>`;
      }
    }
  } finally { working = false; o.remove(); }
}

// ---------- escena ----------
/** Fondo pixel art: lo dibuja bg.ts */
const scene = (id: string) => `<div class="sky">${BG.canvas(id)}</div>`;
const petBg = () => BG.pickFor(S.pet!, S.bg);
const petH = () => top.clientHeight * .52;
function petLine() {
  const p = S.pet!, n = petName();
  if (S.asleep) return `${n} duerme plácidamente`; if (S.sick) return `${n} está enfermo: dale Polvo Curación`; if (S.food < 20) return `${n} tiene mucha hambre`; if (S.clean < 25 || S.poops > 2) return `${n} necesita un baño`; if (S.energy < 15) return `${n} se cae de sueño`; if (hpp(p) < 30) return `${n} está herido`; if (S.mood < 25) return `${n} se aburre`; return S.bond > 80 ? `${n} te adora` : `${n} está contento`;
}
function homeTop() {
  const p = S.pet!, k = `home${p.uid}${p.id}${S.asleep}${S.poops}${petBg()}${p.lvl}${p.shiny}`;
  if (setTop(k, `${scene(petBg())}<div class="tag"><div class="px">${esc(petName())}${sex(p)}${p.shiny ? ' ★' : ''}</div>Nv. ${p.lvl}</div><div class="tag r" id="coins"></div>${Array.from({ length: S.poops }, (_, i) => `<button class="poop" data-a="bath" style="left:${[14, 78, 62, 30][i]}%" aria-label="Limpiar"><svg viewBox="0 0 30 26"><path d="M15 1q7 4 3 8 8 1 5 7 6 2 4 8H3q-3-6 4-8-3-6 4-7 5-3 4-8z" fill="#7a4e2b"/></svg></button>`).join('')}<button class="pet ${S.asleep ? 'zz' : ''}" id="pet" data-a="pat" aria-label="Acariciar">${img(p, petH(), false, '', undefined, -.25)}</button><div class="say" id="say"></div>`)) petX = 50;
  $('#say').textContent = petLine(); $('#coins').textContent = `${S.coins} ₽`;
}
let petX = 50;
setInterval(() => { const e = document.getElementById('pet'); if (!e || S.asleep || document.hidden || Math.random() < .35) return; const x = 24 + Math.random() * 52; const m3 = e.querySelector('.m3') as HTMLElement | null, dir = x > petX ? 1 : -1; e.classList.toggle('flip', dir > 0 && !m3?.classList.contains('ready')); if (m3) { m3.dataset.yaw = String(dir * .95); setTimeout(() => { m3.dataset.yaw = String(dir * .2); }, Math.abs(x - petX) / 18 * 1000); } e.style.transitionDuration = Math.abs(x - petX) / 18 + 's'; e.style.left = x + '%'; petX = x; }, 3200);
function pop(x: string, heart = false) { const p = document.getElementById('pet'); if (!p) return; const a = p.getBoundingClientRect(), t = top.getBoundingClientRect(), d = document.createElement('div'); d.className = heart ? 'heart' : 'fx'; if (heart) d.innerHTML = '<svg viewBox="0 0 20 18"><path d="M10 17L2 9a5 5 0 018-6 5 5 0 018 6z" fill="#e8344e" stroke="#fff" stroke-width="1.5"/></svg>'; else d.textContent = x; d.style.left = a.left - t.left + a.width * (.25 + Math.random() * .4) + 'px'; d.style.top = Math.max(20, a.top - t.top) + 'px'; top.append(d); setTimeout(() => d.remove(), 1100); }
const hop = () => { const p = document.getElementById('pet'); if (p) { p.classList.remove('hop'); void p.offsetWidth; p.classList.add('hop'); } };

// ---------- paso del tiempo ----------
function tick() {
  if (S.phase !== 'play' || !S.pet) { S.last = Date.now(); return; }
  let min = (Date.now() - S.last) / 6e4; if (min < 0) { S.last = Date.now(); return; } if (min < .2) return; S.last = Date.now(); min = Math.min(min, 4320);
  const p = S.pet;
  while (min > 0) {
    const d = Math.min(5, min), z = S.asleep ? .45 : 1; min -= d;
    S.food = clamp(S.food - d * z / 8.4); S.clean = clamp(S.clean - d * z / 14 - S.poops * d / 60); S.mood = clamp(S.mood - d * z / 11);
    S.energy = clamp(S.energy + (S.asleep ? d * 1.2 : -d / 12));
    if (Math.random() < d / 260 * z && S.poops < 4) S.poops++;
    if (S.food <= 0 || S.clean <= 5) { S.bad += d; if (S.bad > 240) S.sick = true; } else S.bad = 0;
    if (S.sick || S.food <= 0) S.bond = clamp(S.bond - d / 120);
    if (!S.sick && view !== 'battle') p.hp = Math.min(E.maxHp(p), p.hp + E.maxHp(p) * d * (S.asleep ? .025 : .004));
    if (S.asleep && S.energy >= 100) S.asleep = false; else if (S.energy <= 0) S.asleep = true;
  }
  p.hp = Math.max(1, Math.floor(p.hp)); if (S.asleep && p.status) p.status = '';
  save();
}
const care = () => S.sick || Math.min(S.food, S.energy, S.mood, S.clean) < 15 ? .9 : Math.min(S.food, S.energy, S.mood, S.clean) >= 65 ? 1.05 : 1;

// ---------- objetos ----------
interface Item { n: string; d: string; p: number; k: 'food' | 'med' | 'boost'; use: (p: Mon) => string | false; battle?: boolean }
const eat = (f: number, m: number, ex?: (p: Mon) => void) => (p: Mon) => { if (S.food >= 98) return false; S.food = clamp(S.food + f); S.mood = clamp(S.mood + m); S.bond = clamp(S.bond + .6); if (S.asleep) S.asleep = false; ex?.(p); return `+${f} hambre`; };
const TASTE: Record<number, string> = { 1: 'cheri-berry', 2: 'aspear-berry', 3: 'chesto-berry', 4: 'rawst-berry', 5: 'pecha-berry' };
const fav = (p: Mon) => E.natUp(p.nature) === E.natDown(p.nature) ? '' : TASTE[E.natUp(p.nature)], hate = (p: Mon) => E.natUp(p.nature) === E.natDown(p.nature) ? '' : TASTE[E.natDown(p.nature)];
const flav = (id: string) => (p: Mon) => { if (S.food >= 98) return false as const; const f = fav(p) === id, h = hate(p) === id; S.food = clamp(S.food + 15); S.mood = clamp(S.mood + (f ? 18 : h ? -6 : 5)); S.bond = clamp(S.bond + (f ? 2.5 : h ? 0 : .7)); return f ? '¡Le encanta!' : h ? 'No le gusta…' : '+15 hambre'; };
const heal = (n: number) => (p: Mon) => { const M = E.maxHp(p); if (p.hp >= M || p.hp <= 0) return false as const; p.hp = Math.min(M, p.hp + n); return `+${n} PS`; };
const vit = (i: number) => (p: Mon) => { const b = p.ev[i]; if (b >= 100) return false as const; const e = [0, 0, 0, 0, 0, 0] as E.Stats; e[i] = 10; E.addEv(p, e, 100); return p.ev[i] > b ? `+${p.ev[i] - b} EV` : false; };
const ITEMS: Record<string, Item> = {
  'oran-berry': { n: 'Baya Aranja', d: 'Comida básica: 18 de hambre', p: 20, k: 'food', use: eat(18, 2) }, 'sitrus-berry': { n: 'Baya Zidra', d: '32 de hambre y algo de PS', p: 45, k: 'food', use: eat(32, 5, p => { p.hp = Math.min(E.maxHp(p), p.hp + Math.floor(E.maxHp(p) / 4)); }) },
  'cheri-berry': { n: 'Baya Zreza', d: 'Sabor picante', p: 30, k: 'food', use: flav('cheri-berry') }, 'chesto-berry': { n: 'Baya Atania', d: 'Sabor seco', p: 30, k: 'food', use: flav('chesto-berry') }, 'pecha-berry': { n: 'Baya Meloc', d: 'Sabor dulce', p: 30, k: 'food', use: flav('pecha-berry') }, 'rawst-berry': { n: 'Baya Safre', d: 'Sabor amargo', p: 30, k: 'food', use: flav('rawst-berry') }, 'aspear-berry': { n: 'Baya Perasi', d: 'Sabor ácido', p: 30, k: 'food', use: flav('aspear-berry') },
  'moomoo-milk': { n: 'Leche Mu-mu', d: '22 de hambre y 10 de energía', p: 80, k: 'food', use: eat(22, 6, () => { S.energy = clamp(S.energy + 10); }) }, 'old-gateau': { n: 'Barrita Plus', d: 'Un capricho: sube mucho el ánimo', p: 120, k: 'food', use: eat(16, 26) },
  potion: { n: 'Poción', d: 'Cura 20 PS', p: 50, k: 'med', use: heal(20), battle: true }, 'super-potion': { n: 'Superpoción', d: 'Cura 50 PS', p: 130, k: 'med', use: heal(50), battle: true }, 'hyper-potion': { n: 'Hiperpoción', d: 'Cura 200 PS', p: 350, k: 'med', use: heal(200), battle: true },
  'full-heal': { n: 'Cura Total', d: 'Quita veneno, quemadura, parálisis…', p: 120, k: 'med', use: p => { if (!p.status) return false; p.status = ''; p.slp = 0; return 'Estado curado'; }, battle: true }, elixir: { n: 'Elixir', d: 'Recupera 10 PP de cada movimiento', p: 150, k: 'med', use: p => { if (p.moves.every(s => s.pp >= s.m.pp)) return false; p.moves.forEach(s => s.pp = Math.min(s.m.pp, s.pp + 10)); return '+10 PP'; }, battle: true },
  'heal-powder': { n: 'Polvo Curación', d: 'Cura la enfermedad de tu mascota', p: 90, k: 'med', use: () => { if (!S.sick) return false; S.sick = false; S.bad = 0; S.mood = clamp(S.mood - 5); return '¡Curado!'; } },
  'rare-candy': { n: 'Caramelo Raro', d: 'Sube un nivel', p: 1500, k: 'boost', use: p => { if (p.lvl >= 100) return false; const f = p.lvl; E.addExp(p, E.expAt(p.growth, p.lvl + 1) - p.exp); afterLevels(p, f); return `¡Nivel ${p.lvl}!`; } },
  'hp-up': { n: 'Más PS', d: '+10 EV de PS (máx. 100)', p: 600, k: 'boost', use: vit(0) }, protein: { n: 'Proteína', d: '+10 EV de Ataque', p: 600, k: 'boost', use: vit(1) }, iron: { n: 'Hierro', d: '+10 EV de Defensa', p: 600, k: 'boost', use: vit(2) }, calcium: { n: 'Calcio', d: '+10 EV de At. Esp.', p: 600, k: 'boost', use: vit(3) }, zinc: { n: 'Zinc', d: '+10 EV de Def. Esp.', p: 600, k: 'boost', use: vit(4) }, carbos: { n: 'Carburante', d: '+10 EV de Velocidad', p: 600, k: 'boost', use: vit(5) },
};
const give = (id: string, n = 1) => { S.bag[id] = (S.bag[id] || 0) + n; };
const take = (id: string) => { if (--S.bag[id] <= 0) delete S.bag[id]; };

/** Aprende lo que toque por nivel. Con 4 movimientos ocupados, pregunta. */
async function afterLevels(p: Mon, from: number) {
  try { for (const m of await A.newMoves(p, from, p.lvl)) { if (p.moves.some(s => s.m.slug === m.slug) || S.learn.includes(m.slug)) continue; if (p.moves.length < 4) { p.moves.push({ m, pp: m.pp }); toast(`${petName()} aprendió ${m.name}`); } else S.learn.push(m.slug); } save(); if (view === 'home') render(); }
  catch { toast('No se pudieron cargar los movimientos nuevos. Los tendrás en el Tutor.'); }
}
const EVN: Record<string, string> = { 'fire-stone': 'Piedra Fuego', 'water-stone': 'Piedra Agua', 'thunder-stone': 'Piedra Trueno', 'leaf-stone': 'Piedra Hoja', 'moon-stone': 'Piedra Lunar', 'sun-stone': 'Piedra Solar', 'shiny-stone': 'Piedra Día', 'dusk-stone': 'Piedra Noche', 'dawn-stone': 'Piedra Alba', 'ice-stone': 'Piedra Hielo' };
let evos: { e: A.Evo; name: string }[] = [], evoFor = 0;
const EVO_COST = 1200;
const evoOk = (e: A.Evo) => (!e.gender || S.pet!.gender === (e.gender === 1 ? 'f' : 'm')) && (e.how === 'level' ? S.pet!.lvl >= e.lvl : e.how === 'bond' ? S.bond >= 70 : S.coins >= EVO_COST);
async function loadEvos() { const p = S.pet!; if (evoFor === p.id) return; try { const id = p.id, l = await A.evosOf(id); evos = await Promise.all(l.map(async e => ({ e, name: (await A.getSpec(e.to)).name }))); evoFor = id; if (view === 'home' || view === 'stats') render(); } catch { /* se reintenta al volver */ } }

// ---------- vistas ----------
function render() {
  D3.opts.on = S.d3; music();
  if (S.phase === 'new') return vNew(); if (S.phase === 'balls') return vBalls();
  if (view !== 'battle' && view !== 'game') { if (view === 'tower' && S.run) foeTop(); else if (view !== 'swap' && view !== 'result') homeTop(); }
  ({ home: vHome, bag: vBag, shop: vShop, stats: vStats, train: vTrain, tower: vTower, battle: vBattle, result: vResult, swap: vSwap, game: () => { }, opts: vOpts, learn: vLearn, tutor: vTutor, fame: vFame } as Record<View, () => void>)[view]();
}
function vNew() {
  setTop('new', `${scene('normal:0')}<div class="balls">${[0, 1, 2].map(() => `<button tabindex="-1" aria-hidden="true"><img class="ball" src="${A.ITEM('poke-ball')}" alt=""></button>`).join('')}</div>`);
  setBot(`<h1>Tres Poké Balls, una mascota</h1><p>En cada una hay un Pokémon al azar. Ábrelas, míralos con calma y quédate con uno. Con mucha suerte, alguno saldrá shiny.</p><h3>¿De qué regiones pueden salir?</h3><div class="g3">${A.GENS.map((g, i) => `<button class="card ${S.gens.includes(i) ? 'on' : ''}" data-a="gen:${i}" aria-pressed="${S.gens.includes(i)}"><b>${g[2]}</b><span class="mute">${i + 1}.ª gen.</span></button>`).join('')}</div>`, btn('roll', 'Repartir Poké Balls', 'go'));
}
let sel = -1;
function vBalls() {
  setTop('balls' + S.open.join() + sel, `${scene(S.balls[sel] ? BG.pickFor(S.balls[sel]) : 'normal:0')}<div class="balls">${S.balls.map((m, i) => S.open.includes(i) ? `<button class="${sel === i ? 'on' : ''}" data-a="ball:${i}">${img(m, top.clientHeight * .5, false, 'mon', top.clientWidth / 3 - 6)}<em class="${m.shiny ? 'shy' : ''}">${esc(m.name)}${m.shiny ? ' ★' : ''}</em></button>` : `<button data-a="ball:${i}" aria-label="Abrir Poké Ball ${i + 1}"><img class="ball" src="${A.ITEM('poke-ball')}" alt=""></button>`).join('')}</div>`);
  const m = S.balls[sel];
  if (!m) return setBot(`<h2>Toca una Poké Ball</h2><p class="mute">Te quedan ${3 - S.open.length} por abrir. La decisión es para toda la partida.</p>`);
  setBot(`<div class="row"><h2>${esc(m.name)}${sex(m)}</h2>${m.types.map(ty).join('')}${m.shiny ? '<span class="ty" style="--c:#8a6500">Shiny</span>' : ''}</div><p class="mute" id="fl"></p><p>Nivel ${m.lvl} · Naturaleza <b>${E.NATURES[m.nature]}</b></p>${statRows(m)}<h3>Movimientos</h3><div class="g2">${m.moves.map(s => mvBtn('', s)).join('')}</div>${S.open.length < 3 ? `<p class="mute">Aún hay ${3 - S.open.length} sin abrir.</p>` : ''}<label><b>Ponle un mote (opcional)</b><input type="text" id="nick" maxlength="12" placeholder="${esc(m.name)}" autocomplete="off"></label>`, btn('adopt', `Elegir a ${esc(m.name)}`, 'go'));
  A.getSpec(m.id).then(s => { const f = document.getElementById('fl'); if (f) f.textContent = s.flavor; }).catch(() => { });
}
function vHome() {
  loadEvos(); const p = S.pet!, N: [string, number][] = [['Hambre', S.food], ['Energía', S.energy], ['Ánimo', S.mood], ['Higiene', S.clean]], can = evos.some(x => evoFor === p.id && evoOk(x.e) && x.e.how !== 'item');
  setBot(`${S.learn.length ? btn('go:learn', 'Hay un movimiento nuevo por aprender', 'sun') : ''}${can ? btn('go:stats', `¡${esc(petName())} puede evolucionar!`, 'sun') : ''}
  <div>${N.map(([n, v]) => `<div class="need"><span>${n}</span>${tr(v)}<span>${Math.round(v)}</span></div>`).join('')}<div class="need"><span>PS</span>${tr(hpp(p))}<span>${p.hp}</span></div><div class="need"><span>Vínculo</span>${tr(S.bond, 'xp')}<span>${Math.round(S.bond)}</span></div></div>
  <div class="g5">${btn('go:bag', ic('oran-berry') + 'Comer', 'sq')}${btn('play', ic('poke-toy') + 'Jugar', 'sq')}${btn('bath', ic('water-stone') + 'Bañar', 'sq')}${btn('sleep', ic('moon-stone') + (S.asleep ? 'Despertar' : 'Dormir'), 'sq')}${btn('center', ic('potion') + 'Curar', 'sq')}</div>
  <div class="g2">${btn('go:train', 'Entrenar', 'go')}${btn('go:tower', S.run ? `Torre: piso ${S.run.floor}` : 'Torre', 'red')}</div>
  <div class="g3">${btn('go:stats', 'Ficha')}${btn('go:shop', 'Tienda')}${btn('go:opts', 'Ajustes')}</div>`);
}
function itemRow(id: string, right: string) { const x = ITEMS[id]; return `<div class="it">${ic(id)}<div><b>${x.n}${S.bag[id] ? ` ×${S.bag[id]}` : ''}</b><span class="mute">${x.d}</span></div>${right}</div>`; }
let bagTab: Item['k'] = 'food';
const segs = (a: string) => `<div class="seg">${([['food', 'Comida'], ['med', 'Medicina'], ['boost', 'Mejoras']] as const).map(([k, n]) => `<button class="${bagTab === k ? 'on' : ''}" data-a="${a}:${k}">${n}</button>`).join('')}</div>`;
function vBag() { const l = Object.keys(ITEMS).filter(i => ITEMS[i].k === bagTab && S.bag[i]), f = fav(S.pet!); setBot(`${head('Mochila')}${segs('btab')}${bagTab === 'food' && f ? `<p class="mute">Por su naturaleza ${E.NATURES[S.pet!.nature]}, su favorita es la ${ITEMS[f].n}.</p>` : ''}<div>${l.map(i => itemRow(i, btn('use:' + i, k2(i), 'go'))).join('') || '<p>No tienes nada de esto. Pásate por la tienda o juega a atrapar bayas.</p>'}</div>`, btn('go:shop', 'Ir a la tienda')); }
const k2 = (i: string) => ITEMS[i].k === 'food' ? 'Dar' : 'Usar';
function vShop() { setBot(`${head('Tienda')}<p><b class="px">${S.coins} ₽</b> <span class="mute">Se ganan combatiendo y jugando.</span></p>${segs('btab')}<div>${Object.keys(ITEMS).filter(i => ITEMS[i].k === bagTab).map(i => itemRow(i, btn('buy:' + i, ITEMS[i].p + ' ₽', '', S.coins < ITEMS[i].p))).join('')}</div>`, btn('go:bag', 'Ver mochila')); }
function vStats() {
  loadEvos(); const p = S.pet!, a = E.expAt(p.growth, p.lvl), b = E.expAt(p.growth, p.lvl + 1), days = Math.floor((Date.now() - S.born) / 864e5) + 1;
  setBot(`${head(petName())}<div class="row">${p.types.map(ty).join('')}<span>${esc(p.name)} · ${E.NATURES[p.nature]} · Día ${days}</span></div>
  <div><p class="mute">Experiencia: ${p.lvl >= 100 ? 'nivel máximo' : `faltan ${b - p.exp} para el nivel ${p.lvl + 1}`}</p>${tr(p.lvl >= 100 ? 100 : (p.exp - a) / (b - a) * 100, 'xp')}</div><div>${statRows(p, true)}</div>
  <h3>Movimientos</h3><div class="g2">${p.moves.map(s => mvBtn('info:' + s.m.slug, s)).join('')}</div>${btn('tutor', 'Tutor de movimientos')}
  ${evoFor === p.id && evos.length ? `<h3>Evolución</h3>${evos.map(({ e, name }) => `<div class="it" style="grid-template-columns:1fr auto"><div><b>${esc(name)}</b><span class="mute">${e.gender && p.gender !== (e.gender === 1 ? 'f' : 'm') ? `Solo ${e.gender === 1 ? 'hembras' : 'machos'}` : e.how === 'level' ? `Desde el nivel ${e.lvl}` : e.how === 'bond' ? `Vínculo de 70 (tienes ${Math.floor(S.bond)})` : `Usa ${EVN[e.item] || 'un objeto especial'}: ${EVO_COST} ₽`}</span></div>${btn('evolve:' + e.to, 'Evolucionar', 'go', !evoOk(e))}</div>`).join('')}` : ''}
  <h3>Historial</h3><p>Mejor piso: <b>${S.rec.floor}</b> · Torres completas: <b>${S.rec.clears}</b> · Victorias: <b>${S.rec.wins}</b> · Derrotas: <b>${S.rec.losses}</b> · Intercambios: <b>${S.rec.swaps}</b></p>`);
}
function ready(e: number) { if (S.asleep) return 'Está durmiendo. Despiértalo primero.'; if (S.sick) return 'Está enfermo. Dale Polvo Curación.'; if (S.energy < e) return `Necesita ${e} de energía. Déjalo dormir un rato.`; return ''; }
function vTrain() { const p = S.pet!, no = ready(10) || (hpp(p) < 10 ? 'Está muy herido. Cúralo antes.' : ''); setBot(`${head('Entrenar')}<p>Un combate contra un Pokémon salvaje. Da experiencia, ₽ y EVs según el rival.</p>${[['Fácil', -3, 'Rival más débil. Menos recompensa.'], ['Normal', 0, 'Rival de tu nivel.'], ['Difícil', 3, 'Rival más fuerte y listo. El doble de ₽.']].map(([n, d, x]) => `<button class="card" data-a="fight:${d}" ${no ? 'disabled' : ''}><b>${n} · Nv. ${Math.max(2, p.lvl + +d)}</b><span class="mute">${x}</span></button>`).join('')}<p class="mute">${no || `Gasta 8 de energía. ${care() > 1 ? 'Está en plena forma: +5 % de daño.' : care() < 1 ? 'Está descuidado: −10 % de daño.' : 'Con todo por encima de 65 pega un 5 % más.'}`}</p>`); }

// ---------- torre ----------
const team = () => { const r = S.run!, l = [S.pet!, ...r.allies]; return l; };
const floors = (n: number) => `<div class="tower" aria-hidden="true">${Array.from({ length: 10 }, (_, i) => { const f = Math.floor((n - 1) / 10) * 10 + i + 1; return `<i class="${f < n ? 'd' : f === n ? 'now' : ''} ${f % 10 ? '' : 'b'}"></i>`; }).join('')}</div>`;
function face(seed: number, boss: boolean) { // retrato pixelado generado, propio del juego
  const r = (n: number) => { const x = Math.sin(seed * 9.7 + n * 78.2) * 43758.5; return x - Math.floor(x); }, sk = ['#f3cfa6', '#d9a273', '#a8703f', '#74482a'][Math.floor(r(1) * 4)], ha = ['#2b2320', '#7b3f1d', '#d8a231', '#b5402c', '#3d5a8c', '#e4e0d8'][Math.floor(r(2) * 6)], sh = boss ? '#ffc928' : ['#2f6fd6', '#3f9142', '#d9541e', '#8a3f9c', '#2f8f9b'][Math.floor(r(3) * 5)], o: string[] = [], px = (x: number, y: number, w: number, h: number, c: string) => o.push(`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c}"/>`), long = r(4) > .5, cap = r(5) > .6;
  px(0, 0, 16, 16, boss ? '#5f120d' : '#5b4775'); if (long) px(3, 4, 10, 9, ha); px(4, 3, 8, 8, sk); px(7, 11, 2, 1, sk); px(3, 12, 10, 4, sh); px(2, 13, 12, 3, sh); px(7, 12, 2, 1, sk); px(4, 2, 8, 2, ha); px(3, 3, 2, 3 + Math.floor(r(6) * 3), ha); px(11, 3, 2, 3 + Math.floor(r(7) * 3), ha); if (r(8) > .5) px(5, 4, 3, 1, ha); if (cap) { px(3, 1, 10, 3, sh); px(3, 4, 7, 1, '#1f2328'); } px(6, 6, 1, 2, '#1f2328'); px(9, 6, 1, 2, '#1f2328'); px(7, 9, 2, 1, '#a34a3c'); return `<svg viewBox="0 0 16 16" shape-rendering="crispEdges" aria-hidden="true">${o.join('')}</svg>`;
}
function foeTop() { const f = S.run!.foe; setTop('foe' + S.run!.floor + f.seed, `<div class="vs ${f.boss ? 'boss' : ''}">${face(f.seed, f.boss)}<div><p>${esc(f.cls)}</p><h1>${esc(f.name)}</h1><p style="margin:6px 0">«${esc(f.line)}»</p><div class="pk">${f.team.map(m => img(m, Math.min(96, top.clientHeight * .27), false, '', Math.min(110, top.clientWidth * .19), -.3)).join('')}</div></div></div>`); }
function vTower() {
  const r = S.run;
  if (!r) { const no = ready(25); return setBot(`${head('Torre')}<p>50 entrenadores, cada uno con 3 Pokémon. Se te unen 2 al azar, y tras cada victoria puedes cambiar uno de ellos por uno del rival.</p><p>Si pierdes, vuelves al piso 1. ${esc(petName())} conserva su experiencia, pero los compañeros se van.</p><p class="mute">Curación completa cada 5 pisos y del 35 % en los demás. Guardián cada 10. No se usan objetos.</p><p>Mejor piso: <b class="px">${S.rec.floor}</b> · Intentos: <b class="px">${S.rec.runs}</b></p>${no ? `<p><b>${no}</b></p>` : ''}`, btn('enter', 'Entrar a la torre', 'red', !!no)); }
  if (r.won) { view = 'swap'; return vSwap(); }
  setBot(`<div class="bar"><h2>Piso ${r.floor} de 50</h2>${btn('go:home', 'Salir un rato')}</div>${floors(r.floor)}<p>Toca quién sale primero:</p><div class="g3">${team().map((m, i) => monCard(m, 'lead:' + i, r.lead === i, i ? 'Compañero' : 'Tu mascota')).join('')}</div><p class="mute">Rivales: ${r.foe.team.map(m => `${esc(m.name)} Nv. ${m.lvl} (${m.types.map(t => E.TYPE_ES[t]).join('/')})`).join(', ')}.</p>`, btn('duel', 'Combatir', 'red'));
}
let next: Promise<T.Foe> | null = null, nextN = 0;
const prefetch = (n: number) => { if (n > T.TOP || nextN === n) return; nextN = n; next = T.makeFoe(n); next.then(f => f.team.forEach(D3.preload)).catch(() => { }); next.catch(() => { nextN = 0; }); };
const foeFor = async (n: number) => { if (nextN === n && next) { try { return await next; } catch { /* se vuelve a pedir */ } } nextN = 0; return T.makeFoe(n); };

// ---------- combate ----------
interface Bt { b: Battle; kind: 'wild' | 'tower'; foe: T.Foe | null; diff: number; busy: boolean; tab: 'moves' | 'team' | 'bag'; must: boolean; show: number[]; used: Set<number> }
let bt: Bt | null = null, skip: (() => void) | null = null;
const clone = <X,>(x: X): X => JSON.parse(JSON.stringify(x));
const pause = (ms: number) => new Promise<void>(r => { const t = setTimeout(done, ms * (S.fast ? .45 : 1)); function done() { clearTimeout(t); skip = null; r(); } skip = done; });
function begin(kind: Bt['kind'], mine: Mon[], foes: Mon[], foe: T.Foe | null, lead = 0, diff = 0) {
  const t = clone(mine), f = clone(foes); t[0].care = care(); t[0].bond = S.bond; if (S.nick) t[0].name = S.nick;
  const b = E.newBattle(t, f, kind === 'wild', foe?.name || ''); if (t[lead]?.hp > 0) { b.s[0].cur = lead; b.seen = [lead]; }
  bt = { b, kind, foe, diff, busy: true, tab: 'moves', must: false, show: [b.s[0].cur, 0], used: new Set() }; view = 'battle'; music(); arena(); vBattle(); cry(f[0]);
  (async () => { await line(kind === 'wild' ? `¡Un ${f[0].name} salvaje quiere pelea!` : `¡${foe!.cls} ${foe!.name} saca a ${f[0].name}!`); await line(`¡Adelante, ${E.act(b, 0).name}!`); unlock(); })();
}
function arena() {
  const { b, foe, kind } = bt!; topKey = 'battle';
  top.innerHTML = `<div class="arena ${kind === 'tower' ? foe!.boss ? 'boss' : 'tw' : ''}" id="ar"><div class="plat p1"></div><div class="plat p0"></div><div class="fig f1" id="f1"></div><div class="fig f0" id="f0"></div><div class="hud h1" id="h1"></div><div class="hud h0" id="h0"></div><div class="msg" id="msg" role="status"></div></div>`;
  for (const s of [0, 1]) { fig(s); hud(s, E.act(b, s).hp, E.act(b, s).status); }
}
function fig(s: number) { const m = bt!.b.s[s].team[bt!.show[s]], f = $('#f' + s); f.className = `fig f${s} inn`; f.innerHTML = img(m, top.clientHeight * .5, !s, '', top.clientWidth * .42, s ? -.55 : Math.PI - .6); }
const shown = [{ hp: 0, st: '' as E.Status }, { hp: 0, st: '' as E.Status }];
function hud(s: number, hp = shown[s].hp, st = shown[s].st) {
  shown[s] = { hp, st }; const T0 = bt!.b.s[s].team, m = T0[bt!.show[s]], M = E.maxHp(m), p = hp / M * 100, h = $('#h' + s);
  const inner = `<div class="n"><span>${esc(m.name)}${sex(m)}${m.shiny ? ' ★' : ''}</span><span>Nv. ${m.lvl}</span></div>`; const bar = h.querySelector('.tr i') as HTMLElement | null;
  if (bar && h.dataset.i === m.uid) { bar.style.width = p + '%'; bar.className = p < 20 ? 'low' : p < 50 ? 'mid' : ''; } else { h.dataset.i = m.uid; h.innerHTML = inner + tr(p) + '<div class="n x"></div>'; }
  h.querySelector('.x')!.innerHTML = `<span class="dots">${T0.length > 1 ? T0.map((x, i) => `<i class="${(i === bt!.show[s] ? hp : x.hp) <= 0 ? 'x' : ''}"></i>`).join('') : ''}</span>${st ? `<span class="st">${STL[st]}</span>` : ''}<span>${s ? '' : `${hp}/${M}`}</span>`;
}
async function line(x: string) { const m = document.getElementById('msg'); if (m) m.textContent = x; await pause(420 + x.length * 17); }
const anim = (s: number, c: string) => { const f = $('#f' + s); f.classList.remove('inn', 'hit', 'up', 'dn', 'lun0', 'lun1'); void f.offsetWidth; f.classList.add(c); };
async function playEv(evs: Ev[]) {
  for (const e of evs) switch (e.t) {
    case 'msg': await line(e.x); break;
    case 'hp': hud(e.s, e.hp); await pause(420); break;
    case 'status': hud(e.s, shown[e.s].hp, e.st); break;
    case 'atk': if (e.cls === 'physical') { D3.play($('#f' + e.s + ' .m3'), 'attack'); anim(e.s, 'lun' + e.s); beep(220, .12, 'triangle', 420); await pause(260); } else if (e.cls === 'special') { D3.play($('#f' + e.s + ' .m3'), 'attack'); const d = document.createElement('div'); d.className = 'shot s' + e.s; d.style.setProperty('--c', TC[e.type]); $('#ar').append(d); beep(700, .3, 'sawtooth', 180, .03); await pause(330); d.remove(); } else { beep(520, .2, 'sine', 780); await pause(200); } break;
    case 'hit': D3.play($('#f' + e.s + ' .m3'), 'hurt'); anim(e.s, 'hit'); beep(e.eff > 1 ? 190 : 130, e.crit ? .25 : .15, 'sawtooth', 50, .07); await pause(260); break;
    case 'faint': $('#f' + e.s).classList.add('out'); cry(bt!.b.s[e.s].team[bt!.show[e.s]]); hud(e.s, 0, ''); await pause(600); break;
    case 'in': bt!.show[e.s] = e.i; fig(e.s); hud(e.s, e.hp, e.status); cry(bt!.b.s[e.s].team[e.i]); await pause(400); break;
    case 'stage': anim(e.s, e.up ? 'up' : 'dn'); beep(e.up ? 400 : 500, .25, 'square', e.up ? 800 : 250, .03); await pause(300); break;
    case 'weather': $('#ar').classList.remove('rain', 'sun', 'sand', 'hail'); if (e.w) $('#ar').classList.add(e.w); break;
  }
}
const skillNow = () => bt!.kind === 'tower' ? T.skillAt(S.run!.floor) : bt!.diff > 0 ? .7 : bt!.diff < 0 ? .1 : .35;
function unlock() {
  if (!bt) return; const b = bt.b; if (E.forced(b, 0) && !bt.must) { act({ k: 'move', i: 0 }); return; }
  bt.busy = false; const m = document.getElementById('msg'); if (m) m.textContent = bt.must ? '¿Quién sale ahora?' : `¿Qué debe hacer ${E.act(b, 0).name}?`; vBattle();
}
async function act(a: Action) {
  const B = bt!, b = B.b; B.busy = true; B.tab = 'moves'; vBattle();
  await playEv(E.turn(b, a, E.aiAction(b, 1, skillNow())));
  if (b.over !== null) return finish();
  if (E.act(b, 1).hp <= 0) await playEv(E.switchIn(b, 1, E.aiReplace(b, 1, skillNow())));
  if (E.act(b, 0).hp <= 0) { B.must = true; B.tab = 'team'; }
  unlock();
}
function vBattle() {
  if (!bt) return; const { b, busy, tab, must, kind } = bt, me = E.act(b, 0), foe = E.act(b, 1), d = busy;
  let x = '';
  if (tab === 'moves') { const none = me.moves.every(s => s.pp <= 0); x = `<div class="g2">${me.moves.map((s, i) => { const e = s.m.cls === 'status' ? 1 : E.eff(s.m.type, foe.types); return mvBtn('mv:' + i, s, e > 1 ? ' · Muy eficaz' : e === 0 ? ' · Sin efecto' : e < 1 ? ' · Poco eficaz' : '', d || (s.pp <= 0 && !none)); }).join('')}</div>`; }
  if (tab === 'team') x = `<div class="g3">${b.s[0].team.map((m, i) => monCard(m, 'sw:' + i, i === b.s[0].cur, m.hp <= 0 ? 'Debilitado' : m.types.map(t => E.TYPE_ES[t]).join('/'))).join('')}</div>`;
  if (tab === 'bag') x = Object.keys(ITEMS).filter(i => ITEMS[i].battle && S.bag[i]).map(i => itemRow(i, btn('bitem:' + i, 'Usar', 'go', d))).join('') || '<p>No llevas medicinas. Cómpralas en la tienda.</p>';
  setBot(x, must ? '' : (tab !== 'moves' ? btn('tab:moves', 'Atacar', '', d) : '') + (kind === 'tower' ? (tab !== 'team' ? btn('tab:team', 'Cambiar', '', d) : '') : tab !== 'bag' ? btn('tab:bag', 'Mochila', '', d) : '') + btn('flee', quit ? '¿Seguro?' : kind === 'tower' ? 'Rendirse' : 'Huir', quit ? 'red' : '', d) + btn('fast', S.fast ? 'Rápido' : 'Normal'));
}
let quit = false, res: { title: string; lines: string[]; next: View; btn: string } | null = null;
async function finish(fled = false) {
  const B = bt!, b = B.b, win = b.over === 0, p = S.pet!, L: string[] = [], mine = b.s[0].team; quit = false;
  const base = [p, ...(B.kind === 'tower' ? S.run!.allies : [])];
  base.forEach((m, i) => { m.hp = mine[i].hp; m.status = mine[i].status; m.slp = mine[i].slp; m.moves.forEach((s, k) => { s.pp = mine[i].moves[k].pp; }); });
  const ko = b.s[1].team.filter(m => m.hp <= 0), gain = ko.reduce((x, m) => x + E.expGain(m, B.kind === 'tower'), 0);
  if (gain && !fled) for (let i = 0; i < base.length; i++) {
    const m = base[i], from = m.lvl, seen = b.seen.includes(i), g = Math.floor(gain * (seen ? 1 : .6)); if (seen) ko.forEach(k => E.addEv(m, k.effort)); const up = E.addExp(m, g);
    L.push(`${i ? m.name : petName()} ganó ${g} de experiencia${up.length ? ` y subió al nivel ${m.lvl}` : ''}.`);
    if (up.length) { jingle([523, 659, 784]); if (!i) await afterLevels(m, from); else if (win) try { for (const mv of await A.newMoves(m, from, m.lvl)) if (A.autoLearn(m, mv)) L.push(`${m.name} aprendió ${mv.name}.`); const e = (await A.evosOf(m.id)).find(e => e.how === 'level' && e.lvl <= m.lvl); if (e) { const n = m.name; await A.evolve(m, e.to); L.push(`¡${n} evolucionó a ${m.name}!`); } } catch { /* sin red: seguirá igual */ } }
  }
  S.energy = clamp(S.energy - (B.kind === 'wild' ? 8 : 3)); S.food = clamp(S.food - 3); S.clean = clamp(S.clean - 4);
  if (!fled) { if (win) { S.rec.wins++; S.mood = clamp(S.mood + 4); S.bond = clamp(S.bond + 1); jingle([523, 659, 784, 1047]); } else { S.rec.losses++; S.mood = clamp(S.mood - 7); beep(300, .6, 'square', 90); } }
  if (B.kind === 'wild') {
    if (win) { const c = Math.round((25 + p.lvl * 4) * (B.diff > 0 ? 2 : B.diff < 0 ? .6 : 1)); S.coins += c; L.push(`Encontraste ${c} ₽.`); if (Math.random() < .35) { const i = E.pick(['oran-berry', 'sitrus-berry', fav(p) || 'pecha-berry', 'potion']); give(i); L.push(`Y también: ${ITEMS[i].n}.`); } }
    else if (!fled) L.push(`${petName()} quedó agotado. Dormir o curarlo lo pondrá en forma.`); p.hp = Math.max(1, p.hp);
    res = { title: win ? '¡Victoria!' : fled ? 'Escapaste' : 'Derrota', lines: L, next: 'train', btn: 'Seguir entrenando' };
  } else {
    const r = S.run!, f = r.floor;
    if (win) { const c = (80 + f * 20) * (B.foe!.boss ? 4 : 1); S.coins += c; L.push(`Ganaste ${c} ₽.`); if (B.foe!.boss) { give('rare-candy'); L.push('El guardián te entrega un Caramelo Raro.'); } S.rec.floor = Math.max(S.rec.floor, f); r.won = true;
      if (f >= T.TOP) { S.rec.clears++; S.coins += 10000; give('rare-candy', 5); fame = clone(team()); S.run = null; E.healMon(p); S.bond = 100; res = { title: '¡Conquistaste la torre!', lines: [...L, 'Premio final: 10 000 ₽ y 5 Caramelos Raros.'], next: 'fame', btn: 'Salón de la Fama' }; }
      else res = { title: `Piso ${f} superado`, lines: [`${B.foe!.name}: «${B.foe!.end}»`, ...L], next: 'swap', btn: 'Continuar' }; }
    else { S.run = null; nextN = 0; E.healMon(p); res = { title: 'Fin del ascenso', lines: [`Llegaste al piso ${f}. La próxima vez empezarás desde el 1.`, ...L, `${petName()} vuelve a casa curado.`], next: 'home', btn: 'Volver a casa' }; }
  }
  bt = null; view = 'result'; saveNow(); render();
}
function vResult() { setBot(`<h1>${esc(res!.title)}</h1>${res!.lines.map(x => `<p>${esc(x)}</p>`).join('')}`, btn('go:' + res!.next, res!.btn, 'go')); }
let fame: Mon[] = [];
function vFame() { setTop('fame', `<div class="arena boss"><div class="balls">${fame.map(m => `<button tabindex="-1">${img(m, top.clientHeight * .5, false, '', top.clientWidth / 3 - 6)}<em class="shy">${esc(m.name)}</em></button>`).join('')}</div></div>`); setBot('<h1>Salón de la Fama</h1><p>50 entrenadores, cero derrotas. Este es el equipo que lo logró.</p>', btn('go:home', 'Volver a casa', 'go')); }

// ---------- intercambio ----------
let sg = -1, sr = -1;
function vSwap() {
  const r = S.run!; foeTop(); const mine = r.allies[sg], his = r.foe.team[sr];
  const cmp = (m: Mon, lvl = m.lvl) => { const c = clone(m); if (lvl > c.lvl) c.lvl = lvl; return E.statsOf(c); };
  const A1 = mine && cmp(mine), B1 = his && cmp(his, mine?.lvl);
  const mv = (m: Mon) => m.moves.map(s => `${esc(s.m.name)} <span class="mute">(${E.TYPE_ES[s.m.type] || ''}${s.m.power ? ' ' + s.m.power : ''})</span>`).join('<br>');
  setBot(`<h2>¿Quieres hacer un intercambio?</h2><p class="mute">Uno por victoria. ${esc(petName())} es tu mascota y nunca se cambia. El que llega viene curado y, si es de menor nivel, se iguala al que se va.</p>
  <h3>Entregas</h3><div class="g2">${r.allies.map((m, i) => monCard(m, 'sg:' + i, sg === i, m.types.map(t => E.TYPE_ES[t]).join('/'))).join('')}</div><h3>Recibes de ${esc(r.foe.name)}</h3><div class="g3">${r.foe.team.map((m, i) => monCard(m, 'sr:' + i, sr === i, m.types.map(t => E.TYPE_ES[t]).join('/'))).join('')}</div>
  ${his ? `<h3>${mine ? esc(mine.name) + ' → ' : ''}${esc(his.name)}</h3><div>${B1!.map((x, i) => `<div class="stat" style="grid-template-columns:86px 48px 24px 48px 1fr"><span>${E.STAT_ES[i]}</span><b>${A1 ? A1[i] : '·'}</b><span style="text-align:center">→</span><b style="color:${!A1 ? 'inherit' : x > A1[i] ? 'var(--ok)' : x < A1[i] ? 'var(--bad)' : 'inherit'}">${x}</b><span></span></div>`).join('')}</div><div class="g2"><div>${mine ? mv(mine) : ''}</div><div>${mv(his)}</div></div>` : ''}`, btn('climb', 'No cambiar') + btn('trade', 'Intercambiar', 'go', !(mine && his)));
}
async function climb(trade: boolean) {
  const r = S.run!; const f = await work(`Subiendo al piso ${r.floor + 1}…`, () => foeFor(r.floor + 1)); if (!f) return;
  if (trade && r.allies[sg] && r.foe.team[sr]) { const o = r.allies[sg]; r.allies[sg] = await T.recruit(r.foe.team[sr], o); S.rec.swaps++; toast(`¡${o.name} se fue y llegó ${r.allies[sg].name}!`); cry(r.allies[sg]); jingle([440, 660, 880]); }
  const full = r.floor % 5 === 0; team().forEach(m => E.healMon(m, full ? 1 : .35)); r.floor++; r.foe = f; r.won = false; sg = sr = -1; if (full) toast('Descanso: todo el equipo está curado.'); view = 'tower'; saveNow(); render();
}

// ---------- aprender, tutor, ajustes ----------
let pend: MoveData | null = null, cost = 0;
function vLearn() {
  const slug = S.learn[0]; if (!pend) { if (!slug) { view = 'home'; return render(); } setBot(''); work('Cargando movimiento…', () => A.getMove(slug)).then(m => { if (m) { pend = m; cost = 0; render(); } else go('home'); }); return; }
  setBot(`<h2>${esc(petName())} quiere aprender</h2>${mvBtn('', { m: pend, pp: pend.pp })}<p class="mute">${esc(pend.desc)} ${pend.acc ? `Precisión ${pend.acc}.` : ''}</p><h3>¿Cuál olvida?</h3><div class="g2">${S.pet!.moves.map((s, i) => mvBtn('forget:' + i, s)).join('')}</div>`, btn('nolearn', `No aprender ${esc(pend.name)}`));
}
let tut: { m: MoveData; c: number }[] | null = null;
function vTutor() { if (!tut) return go('stats'); setBot(`${head('Tutor', 'go:stats')}<p><b class="px">${S.coins} ₽</b> <span class="mute">Recordar un movimiento cuesta 200 ₽ y una MT, 800 ₽.</span></p>${tut.map(({ m, c }, i) => `<div class="it" style="grid-template-columns:1fr auto"><div><b>${esc(m.name)}</b>${ty(m.type)} <span class="mute">${m.cls === 'status' ? 'Estado' : `${m.cls === 'physical' ? 'Físico' : 'Especial'}, potencia ${m.power ?? 'variable'}`}${m.acc ? `, precisión ${m.acc}` : ''}</span></div>${btn('teach:' + i, c + ' ₽', 'go', S.coins < c)}</div>`).join('') || '<p>No le queda nada por aprender aquí.</p>'}`); }
let wipe = false;
function vBgs() { const now = petBg(), l = BG.choices(S.pet!.types); return `<h3>Fondo</h3><p class="mute">Se elige solo según el tipo de ${esc(petName())}. Toca otro si te gusta más.</p><div class="g3">${l.map(c => `<button class="card c bgc ${c.id === now ? 'on' : ''}" data-a="bg:${c.id}" aria-pressed="${c.id === now}">${BG.canvas(c.id, 'mini')}<b>${c.n}</b><span class="mute">${E.TYPE_ES[c.t]}</span></button>`).join('')}</div>`; }
function vOpts() { setBot(`${head('Ajustes')}<div class="g2">${btn('snd', S.snd ? 'Sonido: sí' : 'Sonido: no')}${btn('mus', S.mus ? 'Música: sí' : 'Música: no', '', !S.snd)}</div>${btn('fast', S.fast ? 'Combates: rápidos' : 'Combates: normales')}${btn('d3', S.d3 ? 'Modelos 3D: sí' : 'Modelos 3D: no (sprites animados)')}${vBgs()}<h3>Música tranquila</h3><p class="mute">Puedes poner tu propia canción (MP3, OGG o WAV). Solo suena en este navegador: no se sube a ningún sitio.</p>${btn('song', M.hasOwn() ? 'Volver a la música del juego' : 'Usar mi canción')}<input type="file" id="songf" accept="audio/*" hidden><h3>Partida</h3><p class="mute">Se guarda sola en este navegador. Haz una copia si vas a cambiar de aparato o a borrar datos.</p><div class="g2">${btn('exp', 'Descargar copia')}${btn('imp', 'Cargar copia')}</div><input type="file" id="file" accept=".json,application/json" hidden>${btn('wipe', wipe ? 'Toca otra vez para borrar todo' : 'Empezar de cero', wipe ? 'red' : '')}<p class="mute">Datos y sprites de PokéAPI. Modelos del proyecto Pokemon-3D-api. Proyecto personal sin relación con Nintendo, Game Freak ni The Pokémon Company.</p>`); }

// ---------- minijuego ----------
function miniGame() {
  const p = S.pet!; view = 'game'; topKey = 'game'; const H = top.clientHeight, W = top.clientWidth;
  top.innerHTML = `${scene(petBg())}<div class="play" id="pl">${img(p, H * .36, false, 'me')}</div><div class="tag px" id="gs">0 bayas</div><div class="tag r px" id="gt">20</div>`; BG.tick(true);
  setBot('<h2>¡Atrapa las bayas!</h2><p>Arrastra el dedo por la pantalla de arriba o usa las flechas. Las rocas restan 2.</p>');
  const pl = $('#pl'), me = pl.querySelector('.me') as HTMLElement; let x = W / 2, tx = x, score = 0, t0 = performance.now(), last = t0, spawn = 0, end = false; const its: { e: HTMLElement; x: number; y: number; v: number; bad: boolean }[] = [], KS = new Set<string>();
  const mvp = (e: PointerEvent) => { tx = e.clientX - top.getBoundingClientRect().left; }, kd = (e: KeyboardEvent) => { if (e.key.startsWith('Arrow')) { KS.add(e.key); e.preventDefault(); } }, ku = (e: KeyboardEvent) => KS.delete(e.key);
  pl.onpointermove = pl.onpointerdown = mvp; addEventListener('keydown', kd); addEventListener('keyup', ku);
  const loop = (t: number) => {
    const d = Math.min(.05, (t - last) / 1000), el = (t - t0) / 1000; last = t; if (end) return;
    if (KS.has('ArrowLeft')) tx -= 520 * d; if (KS.has('ArrowRight')) tx += 520 * d; tx = clamp(tx, 20, W - 20); const m3 = me as HTMLElement; const o = x; x += (tx - x) * Math.min(1, d * 12); const w = me.offsetWidth || 60; me.style.transform = `translateX(${x - w / 2}px) scaleX(${x - o > .4 && !m3.classList.contains('ready') ? -1 : 1})`; m3.dataset.yaw = String(clamp((x - o) * .25, -1.1, 1.1));
    if ((spawn -= d) <= 0) { spawn = .62 - el * .016; const bad = Math.random() < .24, e = document.createElement('img'); e.className = 'f'; e.alt = ''; e.src = A.ITEM(bad ? 'hard-stone' : E.pick(['oran-berry', 'pecha-berry', 'cheri-berry', 'sitrus-berry'])); pl.append(e); its.push({ e, x: 24 + Math.random() * (W - 48), y: -30, v: H * (.42 + el * .018), bad }); }
    for (let i = its.length; i--;) { const k = its[i]; k.y += k.v * d; k.e.style.transform = `translate(${k.x - 17}px,${k.y}px)`; if (k.y > H * .94 - (me.offsetHeight || 60) && k.y < H * .9 && Math.abs(k.x - x) < w / 2 + 12) { score = Math.max(0, score + (k.bad ? -2 : 1)); beep(k.bad ? 120 : 660 + score * 12, .08); $('#gs').textContent = score + ' bayas'; k.e.remove(); its.splice(i, 1); } else if (k.y > H) { k.e.remove(); its.splice(i, 1); } }
    $('#gt').textContent = String(Math.max(0, Math.ceil(20 - el))); if (el >= 20) return stop(); requestAnimationFrame(loop);
  };
  const stop = () => { end = true; removeEventListener('keydown', kd); removeEventListener('keyup', ku); S.mood = clamp(S.mood + 12 + score); S.energy = clamp(S.energy - 5); S.food = clamp(S.food - 2); S.bond = clamp(S.bond + 1.5); S.coins += score * 5; const n = Math.floor(score / 6); if (n) give('oran-berry', n); topKey = ''; view = 'home'; save(); render(); toast(`${score} bayas: +${score * 5} ₽${n ? ` y ${n} Baya${n > 1 ? 's' : ''} Aranja` : ''}`, 3500); };
  requestAnimationFrame(loop);
}

// ---------- acciones ----------
let patT = 0;
const ACT: Record<string, (x: string) => any> = {
  go: x => { if (x === 'swap') { sg = sr = -1; } wipe = false; pend = null; go(x as View); },
  gen: x => { const i = +x; S.gens = S.gens.includes(i) ? S.gens.filter(g => g !== i) : [...S.gens, i].sort(); if (!S.gens.length) S.gens = [i]; save(); render(); },
  roll: async () => { const l = await work('Preparando tres Poké Balls…', async () => { const ids: number[] = []; while (ids.length < 3) ids.push(await A.randomSpecies({ lvl: 5, base: true, gens: S.gens, not: ids })); return Promise.all(ids.map(i => A.buildMon(i, 5, { shiny: Math.random() < SHINY, ivMin: 10 }))); }); if (l) { S.balls = l; S.open = []; sel = -1; S.phase = 'balls'; saveNow(); render(); } },
  ball: x => { const i = +x; if (!S.open.includes(i)) { S.open.push(i); save(); const m = S.balls[i]; cry(m); if (m.shiny) { jingle([1047, 1319, 1568, 2093]); toast('¡Es shiny!'); } else beep(500, .15, 'square', 900); } sel = i; render(); },
  adopt: () => { const m = S.balls[sel]; if (!m) return; S.bg = ''; S.nick = (document.getElementById('nick') as HTMLInputElement).value.trim().slice(0, 12); S.pet = m; S.balls = []; S.phase = 'play'; S.born = S.last = Date.now(); view = 'home'; saveNow(); render(); toast(`¡${petName()} ya es tu compañero!`); try { navigator.storage?.persist?.(); } catch { /* opcional */ } },
  pat: () => { if (turned) { turned = false; return; } if (S.asleep) return toast('Shh, está durmiendo.'); hop(); pop('', true); if (Date.now() - patT > 4000) { patT = Date.now(); S.mood = clamp(S.mood + 2); S.bond = clamp(S.bond + .3); beep(700, .08, 'sine', 1000); save(); if (view === 'home') render(); } if (Math.random() < .3) cry(S.pet!); },
  bath: () => { if (S.clean >= 97 && !S.poops) return toast('Ya está reluciente.'); S.clean = 100; S.poops = 0; S.mood = clamp(S.mood + 3); save(); render(); pop('¡Limpio!'); hop(); beep(500, .3, 'sine', 1200); },
  sleep: () => { if (!S.asleep && S.energy > 95) return toast('No tiene sueño.'); S.asleep = !S.asleep; save(); render(); },
  center: () => { const p = S.pet!, ok = p.hp >= E.maxHp(p) && !p.status && !S.sick && p.moves.every(s => s.pp >= s.m.pp); if (ok) return toast('Está sano como una manzana.'); const c = 60; if (S.coins < c) return toast(`Curar cuesta ${c} ₽. Dormir es gratis y también recupera PS.`); S.coins -= c; E.healMon(p); S.sick = false; S.bad = 0; save(); render(); pop('+PS'); jingle([659, 784, 659, 1047]); },
  play: () => { const no = ready(8); if (no) return toast(no); miniGame(); },
  btab: x => { bagTab = x as Item['k']; render(); },
  use: x => { const r = ITEMS[x].use(S.pet!); if (!r) return toast(ITEMS[x].k === 'food' ? 'Está lleno.' : 'No tendría efecto.'); take(x); save(); render(); pop(r); hop(); beep(440, .12, 'triangle', 660); },
  buy: x => { if (S.coins < ITEMS[x].p) return; S.coins -= ITEMS[x].p; give(x); beep(900, .08); save(); render(); homeTop(); },
  info: x => { const m = S.pet!.moves.find(s => s.m.slug === x)?.m; if (m) toast(m.desc || m.name, 4500); },
  fight: async x => { const d = +x, p = S.pet!, l = Math.max(2, p.lvl + d); const m = await work('Buscando rival…', async () => A.buildMon(await A.randomSpecies({ lvl: l }), l, { shiny: Math.random() < SHINY / 2, tms: d > 0 && l > 20 ? 3 : 0 })); if (m) begin('wild', [p], [m], null, 0, d); },
  enter: async () => { const p = S.pet!; const r = await work('Reuniendo a tu equipo…', async () => { const a = await T.makeAlly(Math.max(5, p.lvl), [p.id]), b = await T.makeAlly(Math.max(5, p.lvl), [p.id, a.id]); return { floor: 1, allies: [a, b], lead: 0, won: false, foe: await T.makeFoe(1) } as Run; }); if (!r) return; E.healMon(p); S.energy = clamp(S.energy - 5); S.run = r; S.rec.runs++; saveNow(); render(); toast(`¡Se te unen ${r.allies[0].name} y ${r.allies[1].name}!`, 3500); },
  lead: x => { S.run!.lead = +x; save(); render(); },
  duel: () => { const r = S.run!; const t = team(); if (t[r.lead].hp <= 0) r.lead = 0; r.foe.team.forEach(D3.preload); prefetch(r.floor + 1); begin('tower', t, r.foe.team, r.foe, r.lead); },
  tab: x => { if (!bt!.busy) { bt!.tab = x as Bt['tab']; quit = false; vBattle(); } },
  mv: x => { if (bt && !bt.busy && !bt.must) { quit = false; act({ k: 'move', i: +x }); } },
  sw: async x => { const B = bt!, i = +x, m = B.b.s[0].team[i]; if (B.busy || i === B.b.s[0].cur) return; if (m.hp <= 0) return toast(`${m.name} no puede combatir.`); if (B.must) { B.must = false; B.busy = true; B.tab = 'moves'; vBattle(); await playEv(E.switchIn(B.b, 0, i)); return unlock(); } if (!E.canSwitch(B.b, 0)) return toast('No puede retirarse: está atrapado.'); act({ k: 'switch', i }); },
  bitem: x => { const B = bt!; if (B.busy) return; const c = clone(E.act(B.b, 0)); if (!ITEMS[x].use(c)) return toast('No tendría efecto.'); take(x); save(); act({ k: 'item', name: ITEMS[x].n, apply: m => { ITEMS[x].use(m); } }); },
  flee: () => { if (bt!.busy) return; if (!quit) { quit = true; return vBattle(); } bt!.b.over = 1; finish(bt!.kind === 'wild'); },
  fast: () => { S.fast = !S.fast; save(); render(); }, snd: () => { S.snd = !S.snd; save(); render(); }, mus: () => { S.mus = !S.mus; save(); render(); },
  song: () => {
    if (M.hasOwn()) { M.setOwn(null); A.dbPut('s', 'song', null); return render(); }
    const f = document.getElementById('songf') as HTMLInputElement; f.onchange = async () => { try { const b = await f.files![0].arrayBuffer(); await (ac ||= new AudioContext()).decodeAudioData(b.slice(0)); M.setOwn(b); const ok = await A.dbPut('s', 'song', b); render(); toast(ok ? 'Canción guardada en este navegador.' : 'Suena ahora, pero no se pudo guardar.'); } catch { toast('No se puede leer esa canción. Prueba con MP3, OGG o WAV.', 4500); } }; f.click();
  }, d3: () => { S.d3 = !S.d3; if (S.d3 && !D3.available()) { S.d3 = false; toast('Este navegador no permite gráficos 3D.'); } topKey = ''; save(); render(); }, bg: x => { S.bg = x; save(); render(); },
  sg: x => { sg = +x; vSwap(); }, sr: x => { sr = +x; vSwap(); }, climb: () => climb(false), trade: () => climb(true),
  forget: x => { const s = S.pet!.moves[+x], m = pend!; if (S.coins < cost) return; S.coins -= cost; S.pet!.moves[+x] = { m, pp: m.pp }; S.learn = S.learn.filter(l => l !== m.slug); toast(`Olvidó ${s.m.name} y aprendió ${m.name}.`); pend = null; cost = 0; tut = null; save(); go(S.learn.length ? 'learn' : 'home'); },
  nolearn: () => { S.learn = S.learn.filter(l => l !== pend!.slug); pend = null; save(); go(S.learn.length ? 'learn' : 'home'); },
  tutor: async () => { const p = S.pet!; const l = await work('El tutor prepara la lista…', async () => { const k = await A.getPoke(p.id), a = [...new Set(k.learn.filter(z => z[0] <= p.lvl).map(z => z[1]))], has = (s: string) => p.moves.some(m => m.m.slug === s), get = async (s: string, c: number) => ({ m: await A.getMove(s), c }); return (await Promise.all([...a.filter(s => !has(s)).map(s => get(s, 200)), ...k.tm.filter(s => !has(s) && !a.includes(s)).map(s => get(s, 800))])).filter(z => E.supported(z.m)); }); if (l) { tut = l.sort((a, b) => a.c - b.c || A.moveValue(b.m, p.types, p.base) - A.moveValue(a.m, p.types, p.base)); go('tutor'); } },
  teach: x => { const t = tut![+x], p = S.pet!; if (S.coins < t.c) return; if (p.moves.length < 4) { S.coins -= t.c; p.moves.push({ m: t.m, pp: t.m.pp }); tut = null; toast(`¡Aprendió ${t.m.name}!`); save(); return go('stats'); } pend = t.m; cost = t.c; view = 'learn'; vLearn(); },
  evolve: async x => { const p = S.pet!, e = evos.find(v => v.e.to === +x)?.e; if (!e || !evoOk(e)) return; const n = clone(p); const ok = await work('Algo está pasando…', async () => { await A.evolve(n, e.to); return true; }); if (!ok) return; working = true; topKey = 'evo'; const h = top.clientHeight * .6; top.innerHTML = `<div class="evo">${img(p, h, false, 'w')}</div>`; setBot(`<h2>¡${esc(petName())} está evolucionando!</h2>`); jingle([392, 440, 494, 523, 587, 659]); await sleep(1300); top.innerHTML = `<div class="evo">${img(n, h, false, 'w')}</div>`; await sleep(1200); top.innerHTML = `<div class="evo">${img(n, h)}</div>`; cry(n); jingle([523, 659, 784, 1047]); if (e.how === 'item') S.coins -= EVO_COST; Object.assign(p, n); S.mood = 100; S.bond = clamp(S.bond + 5); evoFor = 0; tut = null; saveNow(); setBot(`<h1>¡Ahora es ${esc(p.name)}!</h1>${statRows(p, true)}`, btn('go:home', 'Genial', 'go')); working = false; },
  exp: () => { const u = URL.createObjectURL(new Blob([JSON.stringify(S)], { type: 'application/json' })), a = document.createElement('a'); a.href = u; a.download = 'partida-mascota.json'; a.click(); setTimeout(() => URL.revokeObjectURL(u), 5000); },
  imp: () => { const f = document.getElementById('file') as HTMLInputElement; f.onchange = async () => { try { const j = JSON.parse(await f.files![0].text()); if (j?.v !== 1 || !j.phase || (j.phase === 'play' && !j.pet?.base)) throw 0; S = { ...fresh(), ...j }; S.last = Math.min(Date.now(), S.last); topKey = ''; evoFor = 0; view = 'home'; if (!j.rules) S.rules = 0; tick(); await migrate(); saveNow(); render(); toast('Partida cargada.'); } catch { toast('Ese archivo no es una partida válida.'); } }; f.click(); },
  wipe: () => { if (!wipe) { wipe = true; return render(); } wipe = false; S = fresh(); sel = -1; topKey = ''; evoFor = 0; nextN = 0; view = 'home'; saveNow(); render(); },
};
document.addEventListener('click', e => {
  const t = (e.target as HTMLElement).closest('[data-a]') as HTMLButtonElement | null; if (!t) { if (skip && (e.target as HTMLElement).closest('#top')) skip(); return; }
  if (t.disabled || working || !t.dataset.a) return; const [a, ...r] = t.dataset.a.split(':'); ACT[a]?.(r.join(':'));
});
let rw = 0; addEventListener('resize', () => { clearTimeout(rw); rw = window.setTimeout(() => { if (view === 'battle' && bt) { for (const s of [0, 1]) if (shown[s].hp > 0) fig(s); } else if (view !== 'game' && !(document.activeElement instanceof HTMLInputElement)) { topKey = ''; render(); } }, 200); });
// los navegadores solo dejan sonar tras un toque; va después del manejador de acciones para ver ya el ajuste nuevo
document.addEventListener('click', () => { if (!ac && !(S.snd && S.mus)) return; try { ac ||= new AudioContext(); if (ac.state !== 'running') ac.resume(); music(); } catch { /* sin audio */ } });
document.addEventListener('visibilitychange', () => { if (document.hidden) ac?.suspend(); else ac?.resume(); if (document.hidden) { tick(); saveNow(); } else if (view === 'home') { tick(); render(); } });
setInterval(() => { tick(); if (view === 'home' && S.phase === 'play' && !working) render(); }, 15000);

(async () => {
  await A.openDb(); let a: State | null = null, b: State | null = null;
  try { const r = await A.dbGet('s', 'save'); if (r) a = JSON.parse(r); } catch { /* ilegible */ } try { const r = localStorage.getItem(KEY); if (r) b = JSON.parse(r); } catch { /* sin localStorage */ }
  const s = a && b ? (a.last >= b.last ? a : b) : a || b; if (s && s.v === 1) { S = { ...fresh(), ...s }; if (!(s as any).rules) S.rules = 0; }
  M.setOwn(await A.dbGet('s', 'song') || null); tick(); render(); await migrate(); render();
})();
