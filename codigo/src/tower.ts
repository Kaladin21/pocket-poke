// Torre: 50 entrenadores, equipos de 3, un jefe cada 10.
import { Mon, pick, rnd, rng, maxHp, expAt } from './engine';
import { buildMon, randomSpecies, bst } from './api';
export const TOP = 50;
export const floorLevel = (n: number) => 5 + Math.round((n - 1) * 1.18) + (n % 10 === 0 ? 2 : 0);
export const skillAt = (n: number) => Math.min(1, .1 + n * .018 + (n % 10 === 0 ? .15 : 0));
export interface Foe { name: string; cls: string; type: string; line: string; end: string; seed: number; boss: boolean; team: Mon[] }
const CLS: [string, string][] = [['Cazabichos', 'bug'], ['Pescadora', 'water'], ['Montañero', 'rock'], ['Karateca', 'fighting'], ['Ornitóloga', 'flying'], ['Médium', 'ghost'], ['Domadragones', 'dragon'], ['Jardinera', 'grass'], ['Electricista', 'electric'], ['Fogonero', 'fire'], ['Esquiadora', 'ice'], ['Minero', 'ground'], ['Vidente', 'psychic'], ['Químico', 'poison'], ['Herrera', 'steel'], ['Noctámbulo', 'dark'], ['Cuentacuentos', 'fairy'], ['Campista', ''], ['Estudiante', ''], ['Veterana', ''], ['Trotamundos', ''], ['Artista', ''], ['Científica', '']];
const NAMES = 'Abril Amaro Bruno Candela Ciro Dalia Darío Elián Emilia Fabio Gael Greta Hugo Inés Iván Jimena Joel Kiara Lautaro Leire Lorenzo Luz Mael Mar Mateo Mila Nadia Nico Noa Olmo Paula Ramiro Renata Rocío Samir Selene Tadeo Tania Ulises Vera Violeta Yago Zoe'.split(' ');
const BOSS = [{ name: 'Brisa', cls: 'Guardiana del 10', type: 'flying' }, { name: 'Magno', cls: 'Guardián del 20', type: 'steel' }, { name: 'Ónice', cls: 'Guardiana del 30', type: 'ghost' }, { name: 'Ígor', cls: 'Guardián del 40', type: 'dragon' }, { name: 'Aurora', cls: 'Maestra de la torre', type: '' }];
const LINES = ['¡No pasarás de este piso!', 'Llevo toda la semana esperando un buen combate.', 'Mi equipo está más que listo.', '¿Esa es tu mascota? Se ve bien cuidada.', 'La torre pone a cada uno en su sitio.', 'Prometo no llorar si pierdo. Creo.', 'Subí hasta aquí sin perder ni una vez.', '¡Rápido, que se me enfría el té!'];
const ENDS = ['Vaya… te mereces subir.', 'Se nota que quieres a tu equipo.', 'Me quedo a entrenar un rato más.', 'Elige bien si quieres intercambiar.', '¡Qué combate! Sigue adelante.'];
export async function makeFoe(n: number): Promise<Foe> {
  const boss = n % 10 === 0, L = floorLevel(n), b = boss ? BOSS[n / 10 - 1] : null, c = pick(CLS), type = b ? b.type : c[1], team: Mon[] = [], ids: number[] = [];
  for (let k = 0; k < 3; k++) {
    const legend = boss && k === 2 && n >= 30;
    // cuanto más alto el piso, mejor el candidato que se queda
    const tries = legend ? 1 : boss || n > 12 ? 3 : 2, cand: [number, number][] = [];
    for (let t = 0; t < tries; t++) { const id = await randomSpecies({ lvl: L, type: (!boss && k === 2) || legend ? undefined : type || undefined, legend, not: ids }); cand.push([await bst(id), id]); }
    cand.sort((x, y) => x[0] - y[0]); const id = cand[boss ? cand.length - 1 : n > 25 ? cand.length - 1 : n > 12 ? 1 : 0][1]; ids.push(id);
    team.push(await buildMon(id, L - (k < 2 && !boss ? rnd(2) : 0), { iv: Math.min(31, Math.round(n * .62)), ev: Math.max(0, Math.min(84, (n - 12) * 3)), tms: n > 10 ? 4 : 0, shiny: rng() < .01 }));
  }
  return { name: b?.name ?? pick(NAMES), cls: b?.cls ?? c[0], type, line: boss ? 'Aquí se separa la suerte del trabajo. ¡Adelante!' : pick(LINES), end: boss ? 'Impresionante. La siguiente zona es tuya.' : pick(ENDS), seed: rnd(1e6), boss, team };
}
export async function makeAlly(lvl: number, not: number[]): Promise<Mon> { return buildMon(await randomSpecies({ lvl, not }), lvl, { shiny: rng() < .02, ivMin: 8 }); }
/** El recluta llega curado y al nivel del que se va, si era mayor */
export async function recruit(m: Mon, out: Mon): Promise<Mon> {
  const n: Mon = JSON.parse(JSON.stringify(m)); n.uid = Math.random().toString(36).slice(2, 9);
  if (out.lvl > n.lvl) { n.lvl = out.lvl; n.exp = expAt(n.growth, n.lvl); }
  n.hp = maxHp(n); n.status = ''; n.moves.forEach(s => s.pp = s.m.pp); return n;
}
