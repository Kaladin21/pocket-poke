// Coloca y anima los fondos pixel art. La interfaz solo escribe <canvas class="bg" data-bg="tipo:n">.
import { Px, Phase, Put } from './pix';
import { SCENES } from './scenes';

export const phaseDay = (): Phase => { const h = new Date().getHours(); return h < 6 || h >= 20 ? 'night' : h < 9 ? 'dawn' : h >= 18 ? 'dusk' : 'day'; };
/** Fondos posibles para unos tipos, con el tipo principal primero */
export const choices = (types: string[]) => types.flatMap(t => (SCENES[t] || []).map((s, i) => ({ id: `${t}:${i}`, n: s.n, t })));
const hash = (s: string) => { let h = 7; for (const c of s) h = Math.imul(h, 31) + c.charCodeAt(0) | 0; return h >>> 0; };
/** Fondo de un Pokémon: el elegido a mano si encaja con sus tipos o, si no, uno fijo de su tipo principal */
export function pickFor(m: { uid: string; types: string[] }, chosen = ''): string { if (choices(m.types).some(c => c.id === chosen)) return chosen; const t = SCENES[m.types[0]] ? m.types[0] : 'normal'; return `${t}:${hash(m.uid) % SCENES[t].length}`; }
export const canvas = (id: string, cls = '') => `<canvas class="bg ${cls}" data-bg="${id}" aria-hidden="true"></canvas>`;

interface Art { img: ImageData; anim: Px['anim'] }
const arts = new Map<string, Art>();
function art(id: string, W: number, H: number, ph: Phase): Art {
  const k = [id, W, H, ph].join(); let a = arts.get(k); if (a) return a;
  const [t, n] = id.split(':'), s = SCENES[t]?.[+n] || SCENES.normal[0], p = new Px(W, H, ph, hash(id) % 997); s.f(p);
  const img = new ImageData(W, H); img.data.set(p.finish()); a = { img, anim: p.anim }; arts.set(k, a); if (arts.size > 16) arts.delete(arts.keys().next().value!); return a;
}
const css = (c: number) => '#' + c.toString(16).padStart(6, '0');
function paint(cv: HTMLCanvasElement, a: Art, t: number) {
  const g = cv.getContext('2d')!; g.globalAlpha = 1; g.putImageData(a.img, 0, 0);
  const put: Put = (x, y, w, h, c, o = 1) => { g.globalAlpha = o; g.fillStyle = css(c); g.fillRect(x, y, w, h); };
  for (const f of a.anim) f(put, t);
}
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const seen = new WeakMap<HTMLCanvasElement, string>();
export function tick(force = false) {
  if (document.hidden && !force) return; const ph = phaseDay(), t = performance.now() / 1000;
  for (const cv of document.querySelectorAll<HTMLCanvasElement>('canvas.bg')) {
    const w = cv.clientWidth, h = cv.clientHeight; if (!w || !h) continue;
    const mini = cv.classList.contains('mini'), px = mini ? 1 : Math.max(2, Math.round(Math.min(w / 170, h / 170))), W = Math.ceil(w / px), H = Math.ceil(h / px), k = [cv.dataset.bg, W, H, ph].join(), isNew = seen.get(cv) !== k;
    if (!isNew && (mini || calm.matches)) continue;
    if (isNew) { cv.width = W; cv.height = H; seen.set(cv, k); }
    paint(cv, art(cv.dataset.bg!, W, H, ph), calm.matches ? 2 : t);
  }
}
setInterval(tick, 90);
