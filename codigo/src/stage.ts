// Une el visor 3D con la interfaz: cada <span class="m3"> muestra su sprite animado y,
// cuando el modelo está listo, lo sustituye por el 3D en vivo.
import * as G from './g3d';
import { WING } from './rig';
import { getGlb, modelPath } from './api';

interface Inst { el: HTMLElement; cv: HTMLCanvasElement; m: G.Model; obj: any; mix: any; idle: any; clip: any; yaw: number; drag: number; t0: number; id: number }
const cache = new Map<string, Promise<G.Model>>(), live = new WeakMap<HTMLElement, Inst | 'load' | 'no'>();
export const opts = { on: true };
export const available = () => G.init3d();
function model(path: string, id: number): Promise<G.Model> {
  let p = cache.get(path);
  if (!p) { p = getGlb(path).then(b => G.parse(/-/.test(path) ? path.split('/')[1] : id, b.slice(0))); p.catch(() => cache.delete(path)); }
  cache.delete(path); cache.set(path, p);
  if (cache.size > 10) { const k = cache.keys().next().value as string, old = cache.get(k)!; cache.delete(k); old.then(m => { if (!using.has(m)) free(m); }).catch(() => { }); }
  return p;
}
const using = new Map<G.Model, number>();
function free(m: G.Model) { m.root.traverse((n: any) => { n.geometry?.dispose(); for (const k of [n.material].flat()) if (k) { for (const v of Object.values(k) as any[]) if (v?.isTexture) v.dispose(); k.dispose(); } }); }
/** Adelanta la descarga y preparación de un modelo */
export function preload(m: { id: number; shiny: boolean; gender?: string }) { const p = modelPath(m); if (opts.on && p && G.init3d()) getGlb(p).catch(() => { }); }
async function start(el: HTMLElement) {
  const path = el.dataset.m!, id = +el.dataset.id!; live.set(el, 'load');
  try {
    const m = await model(path, id); if (!el.isConnected) { live.delete(el); return; }
    const obj = G.mkClone(m), cv = document.createElement('canvas'), mix = m.clips.length ? new G.THREE.AnimationMixer(obj) : null, clip = mix && G.pickClip(m.clips, 'idle');
    if (clip) mix.clipAction(clip).play();
    const w = +el.dataset.w!, h = +el.dataset.h!, tall = +el.dataset.t! || 10, k = Math.max(.74, Math.min(1, .76 + .12 * Math.log2(tall / 3))), W = Math.round(w * k), H = Math.round(h * k), r = Math.min(2, devicePixelRatio || 1, 700 / Math.max(W, H));
    cv.width = Math.round(W * r); cv.height = Math.round(H * r); cv.style.cssText = `width:${W}px;height:${H}px`; cv.setAttribute('role', 'img'); cv.setAttribute('aria-label', el.dataset.n || '');
    const y = +el.dataset.yaw!; const I: Inst = { el, cv, m, obj, mix, idle: clip ? null : G.mkIdle(obj, id), clip, yaw: y, drag: 0, t0: Math.random() * 9, id };
    live.set(el, I); using.set(m, (using.get(m) || 0) + 1); all.add(I); paint(I, performance.now() / 1000, 0); el.replaceChildren(cv); el.classList.add('ready');
  } catch (e) { console.warn('Modelo 3D no disponible', path, e); live.set(el, 'no'); }
}
const all = new Set<Inst>();
function paint(I: Inst, t: number, dt: number) {
  const T = t + I.t0, z = !!I.el.closest('.zz'), fly = WING.has(I.id), br = Math.sin(T * (z ? 1.2 : 2.2));
  if (I.mix) I.mix.update(z ? dt * .4 : dt); if (I.idle) G.sway(I.idle, T, z ? .25 : 1);
  const goal = +I.el.dataset.yaw! + I.drag; I.yaw += (goal - I.yaw) * Math.min(1, dt * 7); if (!I.el.dataset.hold) I.drag *= Math.max(0, 1 - dt * .5);
  G.draw(I.cv, I.obj, I.m.size, I.yaw, .16, 1, { sy: 1 + br * .016, sx: 1 - br * .008, y: fly && !I.clip && !z ? .035 + Math.sin(T * 2.4) * .025 : 0, tilt: z ? .06 : 0, lean: z ? .12 : 0 });
}
/** Gira el modelo con el dedo */
export function spin(el: Element | null | undefined, d: number) { const I = el && live.get(el as HTMLElement); if (I && typeof I === 'object') { I.drag += d; I.yaw += d; } }
/** Reproduce una animación propia del modelo, si la trae */
export function play(el: Element | null | undefined, k: 'attack' | 'hurt') {
  const I = el && live.get(el as HTMLElement); if (!I || typeof I !== 'object' || !I.mix) return; const c = G.pickClip(I.m.clips, k); if (!c || c === I.clip) return;
  const a = I.mix.clipAction(c); a.reset(); a.setLoop(G.THREE.LoopOnce, 1); a.timeScale = Math.max(1, c.duration / 1.1); a.fadeIn(.08).play(); setTimeout(() => a.fadeOut(.2), 900);
}
let last = 0, lost = false, gap = 30; // en equipos lentos se dibuja con menos frecuencia para no trabar los controles
function frame(now: number) {
  requestAnimationFrame(frame); if (document.hidden || now - last < gap) return; const dt = Math.min(.1, (now - last) / 1000); last = now;
  if (opts.on) for (const el of document.querySelectorAll<HTMLElement>('.m3[data-m]')) if (el.dataset.m && !live.has(el) && G.init3d()) start(el);
  const t0 = performance.now(); for (const I of all) {
    if (!I.el.isConnected) { all.delete(I); I.mix?.stopAllAction(); const n = (using.get(I.m) || 1) - 1; if (n) using.set(I.m, n); else using.delete(I.m); I.obj.traverse((o: any) => o.skeleton?.dispose?.()); continue; }
    try { paint(I, now / 1000, dt); } catch (e) { if (!lost) { lost = true; console.warn(e); } }
  }
  if (all.size) gap = Math.min(250, Math.max(30, gap * .8 + (performance.now() - t0) * 2.5 * .2));
}
requestAnimationFrame(frame);
