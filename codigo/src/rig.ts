// Pose y animación por código para modelos que llegan sin animar.
import * as THREE from 'three';
import { FIX } from './fix3d';
const V = THREE.Vector3, Q = THREE.Quaternion;
const X = new V(1, 0, 0), Y = new V(0, 1, 0), Z = new V(0, 0, 1);
/** Aves y murciélagos: sus «brazos» son alas, así que aletean en vez de bajar */
const list = (s: string) => new Set(s.split(' ').flatMap(x => { const [a, b] = x.split('-').map(Number); return Array.from({ length: (b || a) - a + 1 }, (_, i) => a + i); }));
export const WING = list('6 12 15-18 21 22 41 42 49 83-85 123 142 144-146 149 163-169 176-178 187-189 193 198 207 225-227 249 250 266 267 269 276-279 284 291 313 314 329 330 333 334 357 373 380 381 384 396-398 414-416 425-430 441 458 468 469 472 487 519-521 527 528 561 566 567 580 581 587 621 627-631 635 637 641-645 661-663 666 701 707 714 715 717 722-724 731-733 738 741-743 774 785-788 792 797 804');
const NOARM = list('7 23 24 35 36 39 40 46 47 50 51 60 72 73 74 79 81 82 86-91 98-103 109-111 114 116-121 129-131 134-141 170 171 183 185 187-192 194 195 202 204-206 211 213 218-224 230 231 238 268 270 278 283 285 292 299 302 316-328 337-351 358 361-369 374-376 382 390 393-395 400 403-405 408 412 413 420-423 433 436-438 442 446 449-452 455-458 462 476 479-486 488-493 524-526 529 535 537 540 546-552 556-558 565 577-579 582-586 590-610 613 615-618 622 623 632-634 636 638-640 646 649 664 665 667 669-673 676 679-697 698-713 716 719-721 725 728 734-740 744-764 769-784 789-791 793-807');
const SNAKE = new Set([23, 24, 147, 148, 336, 497]);
const key = (n: string) => n.replace(/^.*[|:]/, '').replace(/^\d+[ _]/, '').replace(/(_\d+)+$/, '');
/** Gira un hueso en ejes del mundo */
function rotW(b: THREE.Object3D, ax: THREE.Vector3, a: number) { const p = b.parent!.getWorldQuaternion(new Q()), d = new Q().setFromAxisAngle(ax, a); b.quaternion.premultiply(p.clone().invert().multiply(d).multiply(p)); b.updateMatrixWorld(true); }
const wp = (o: THREE.Object3D) => o.getWorldPosition(new V());
function bones(root: THREE.Object3D) { const m = new Map<string, THREE.Object3D>(); root.traverse((o: any) => { if (o.isBone || o.type === 'Object3D' || o.isGroup) { const k = key(o.name); if (o.isBone && (!m.has(k) || !(m.get(k) as any).isBone)) m.set(k, o); } }); return m; }

export function pose(root: THREE.Object3D, id: number) {
  root.updateMatrixWorld(true); const B = bones(root), fx = FIX[id] || {}; let armed = false;
  for (const [k, b] of B) if (fx.zero && new RegExp(fx.zero).test(k)) b.scale.setScalar(.0001);
  if (fx.coil) return coil(root);
  if (SNAKE.has(id)) { // la cola se tumba y ondula, el cuerpo queda erguido
    const t = [...B].filter(([k]) => /^Tail\d+$/.test(k)).sort((a, b) => +a[0].slice(4) - +b[0].slice(4)).map(x => x[1]);
    t.forEach((b, i) => { if (i < 4) rotW(b, X, Math.PI / 8 * .98); else rotW(b, Y, Math.sin((i - 4) * .95 + .6) * .75); });
    const s = [...B].filter(([k]) => /^Spine\d+$/.test(k)).sort((a, b) => +a[0].slice(5) - +b[0].slice(5)).map(x => x[1]); s.forEach((b, i) => rotW(b, X, (i < s.length / 2 ? -.5 : .42) / s.length * 2)); const h = B.get('Head'); if (h) rotW(h, X, .1);
    return;
  }
  if (WING.has(id) || fx.arms === false) return;
  for (const sd of ['L', 'R']) {
    const a = B.get(sd + 'Arm') || B.get(sd + '_UpperArm') || B.get(sd + 'Arm1') || B.get(sd === 'L' ? 'left_arm' : 'right_arm'); if (!a) continue;
    const f = B.get(sd + 'ForeArm') || B.get(sd + '_Forearm') || B.get(sd + 'Arm2'), h = B.get(sd + 'Hand') || B.get(sd + '_Hand') || f || a.children[0]; if (!h) continue;
    const d = wp(h).sub(wp(a)); if (d.length() < 1e-6) continue; d.normalize(); if (Math.abs(d.x) < .72 || Math.abs(d.y) > .6) continue;
    armed = true; const s = Math.sign(d.x), to = new V(s * .5, -.84, .2).normalize(), q = new Q().setFromUnitVectors(d, to), ax = new V(q.x, q.y, q.z), an = 2 * Math.acos(Math.min(1, q.w)); rotW(a, ax.normalize(), an * (fx.drop ?? 1));
    if (f && f !== a) rotW(f, new V(1, 0, 0), -.32);
  }
  if (!armed && !NOARM.has(id)) bendArms(root);
}
/** Sin esqueleto: localiza los brazos en cruz por la silueta y los baja deformando la malla */
function bendArms(root: THREE.Object3D) {
  const ms: any[] = []; root.traverse((o: any) => { if (o.isMesh) ms.push(o); }); const b = new THREE.Box3().setFromObject(root, true), c = b.getCenter(new V()), W = b.max.x - b.min.x, H = b.max.y - b.min.y; if (W < H * .75) return;
  const N = 24, half = W / 2, lo = Array(N).fill(1e9), hi = Array(N).fill(-1e9), v = new V();
  const each = (f: (v: THREE.Vector3, m: any, i: number) => void) => { for (const m of ms) { const p = m.geometry.attributes.position; for (let i = 0; i < p.count; i++) { if (m.isSkinnedMesh) { m.getVertexPosition(i, v); } else v.fromBufferAttribute(p, i); v.applyMatrix4(m.matrixWorld); f(v, m, i); } } };
  each(p => { const k = Math.min(N - 1, Math.floor(Math.abs(p.x - c.x) / half * N)); lo[k] = Math.min(lo[k], p.y); hi[k] = Math.max(hi[k], p.y); });
  let k = N; while (k > 0 && (hi[k - 1] - lo[k - 1] < H * .3 || hi[k - 1] < lo[k - 1])) k--; if (N - k < N * .22 || k < 3) return;
  const sx = k / N * half, sy = (lo[k] + hi[k]) / 2 || c.y; if (sy < b.min.y + H * .25) return; const ramp = half * .1, A = 1.02;
  const seen = new Set<any>(), done: (() => void)[] = [];
  for (const m of ms) if (!m.isSkinnedMesh && !seen.has(m.geometry)) { seen.add(m.geometry); const g = m.geometry, p = g.attributes.position, inv = m.matrixWorld.clone().invert(), arr = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(m.matrixWorld); const dx = v.x - c.x, s = Math.sign(dx), o = Math.abs(dx) - sx; if (o > -ramp) { const t = Math.min(1, (o + ramp) / (2 * ramp)), a = -s * A * t * t * (3 - 2 * t), px = c.x + s * sx, x = v.x - px, y = v.y - sy; v.x = px + x * Math.cos(a) - y * Math.sin(a); v.y = sy + x * Math.sin(a) + y * Math.cos(a); } v.applyMatrix4(inv).toArray(arr, i * 3); }
    done.push(() => { g.setAttribute('position', new THREE.BufferAttribute(arr, 3)); g.computeVertexNormals(); }); }
  done.forEach(f => f());
}

interface Osc { b: THREE.Object3D; q: THREE.Quaternion; ax: THREE.Vector3; a: number; f: number; p: number }
export interface Idle { osc: Osc[]; flap: boolean }
export function idle(root: THREE.Object3D, id: number): Idle {
  root.updateMatrixWorld(true); const osc: Osc[] = [], wing = WING.has(id), B = bones(root);
  const add = (b: THREE.Object3D, w: THREE.Vector3, a: number, f: number, p = 0) => osc.push({ b, q: b.quaternion.clone(), ax: w.clone().applyQuaternion(b.parent!.getWorldQuaternion(new Q()).invert()).normalize(), a, f, p });
  for (const [k, b] of B) {
    let m: RegExpMatchArray | null; const s = /^(L|left)/.test(k) ? 1 : -1;
    if (/^Head$/i.test(k)) add(b, Y, .1, .9); else if (/^Neck\d*$/.test(k)) add(b, X, .035, 1.7, 1); else if (/^Spine\d*$/.test(k)) add(b, X, .022, 2);
    else if ((m = k.match(/^Tail(\d*)$/))) add(b, Y, SNAKE.has(id) ? .07 : .11, 1.8, -(+m[1] || 1) * .55);
    else if (/^(L|R)(_Upper)?(Arm1?|Wing\w*)$/.test(k)) add(b, Z, wing ? .34 * s : .06 * s, wing ? 7 : 2, wing ? 0 : .6); else if (wing && /^(L|R)ForeArm/.test(k)) add(b, Z, .26 * s, 7, -.9);
    else if (/Ear\d*$/.test(k)) add(b, Z, .05 * s, 2.6, 1); else if (/Jaw/.test(k)) add(b, X, .03, 2, .4); else if ((m = k.match(/Feeler\w*?(\d*)$/))) add(b, X, .04, 1.9, -(+m[1] || 1) * .5);
  }
  return { osc, flap: wing };
}
const T = new Q();
export function sway(i: Idle, t: number, k = 1) { for (const o of i.osc) o.b.quaternion.copy(T.setFromAxisAngle(o.ax, Math.sin(t * o.f + o.p) * o.a * k)).multiply(o.q); }

/** Cuerpos alargados sin huesos: la mitad inferior se curva hacia atrás sobre el suelo */
function coil(root: THREE.Object3D) {
  const b = new THREE.Box3().setFromObject(root, true), H = b.max.y - b.min.y, c = b.getCenter(new V()), y0 = b.min.y + H * .5, R = H * .1, v = new V(); const seen = new Set<any>();
  root.traverse((m: any) => { if (!m.isMesh || seen.has(m.geometry)) return; seen.add(m.geometry); const p = m.geometry.attributes.position, inv = m.matrixWorld.clone().invert(), arr = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(m.matrixWorld); const L = y0 - v.y; if (L > 0) { const a = Math.min(L / R, Math.PI / 2), rest = Math.max(0, L - R * Math.PI / 2), z = v.z - c.z; v.y = y0 - R * Math.sin(a) + z * Math.sin(a); v.z = c.z - R * (1 - Math.cos(a)) - rest + z * Math.cos(a); v.x += Math.sin(rest / H * 11) * H * .07; } v.applyMatrix4(inv).toArray(arr, i * 3); }
    m.geometry.setAttribute('position', new THREE.BufferAttribute(arr, 3)); m.geometry.computeVertexNormals(); });
}
