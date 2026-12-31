// Visor 3D: un solo WebGL fuera de pantalla que dibuja cada Pokémon en su propio lienzo 2D,
// así las animaciones CSS (golpes, saltos, desvanecer) siguen funcionando igual.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';
import { clone as cloneSkinned } from 'three/addons/utils/SkeletonUtils.js';
import dracoJs from '../vendor/examples/jsm/libs/draco/gltf/draco_wasm_wrapper.js.txt';
import dracoWasm from '../vendor/examples/jsm/libs/draco/gltf/draco_decoder.wasm';
import { FIX } from './fix3d';
import { pose, idle as mkIdle } from './rig';
export { sway } from './rig'; export { mkIdle };

export interface Model { root: THREE.Object3D; clips: THREE.AnimationClip[]; size: THREE.Vector3; mid: THREE.Vector3 }
let gl: THREE.WebGLRenderer | null = null, dead = false, loader: GLTFLoader;
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(22, 1, .05, 60);
const hemi = new THREE.HemisphereLight(0xffffff, 0x9a94a8, 2.1), sun = new THREE.DirectionalLight(0xffffff, 1.9); sun.position.set(1.6, 2.6, 3); scene.add(hemi, sun);
export const uTime = { value: 0 };
export function init3d(): boolean {
  if (gl) return true; if (dead) return false;
  try { gl = new THREE.WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'low-power' }); } catch { dead = true; return false; }
  gl.setClearColor(0, 0); gl.outputColorSpace = THREE.SRGBColorSpace;
  gl.domElement.addEventListener('webglcontextlost', e => { e.preventDefault(); });
  const d = new DRACOLoader(); (d as any)._loadLibrary = (u: string) => Promise.resolve(u.endsWith('.wasm') ? dracoWasm.buffer.slice(dracoWasm.byteOffset, dracoWasm.byteOffset + dracoWasm.byteLength) : dracoJs); d.setWorkerLimit(2);
  loader = new GLTFLoader(); loader.setDRACOLoader(d); return true;
}
export async function parse(id: number | string, buf: ArrayBuffer): Promise<Model> {
  init3d(); const g = await loader.parseAsync(buf, ''), root = new THREE.Group(), o = g.scene, fx = FIX[id] || {}; root.add(o);
  const junk: THREE.Object3D[] = [];
  o.traverse((n: any) => {
    if (n.isLight || n.isCamera) junk.push(n); if (!n.isMesh) return; n.frustumCulled = false; if (fx.hide?.includes(n.name)) junk.push(n);
    n.material = Array.isArray(n.material) ? n.material.map(tune) : tune(n.material);
  }); junk.forEach(n => n.parent?.remove(n));
  const clips = g.animations.map((a: THREE.AnimationClip) => { a.tracks = a.tracks.filter(t => !/\.scale$/.test(t.name) || true); return a; });
  const idle = pickClip(clips, 'idle'); if (idle) { const mx = new THREE.AnimationMixer(root); mx.clipAction(idle).play(); mx.update(.01); } else pose(root, +String(id).split('-')[0]);
  if (fx.rx) o.rotation.x += fx.rx * Math.PI / 180; if (fx.ry) root.rotation.y = fx.ry * Math.PI / 180;
  const wrap = new THREE.Group(); wrap.add(root); wrap.updateMatrixWorld(true);
  const b = new THREE.Box3().setFromObject(wrap, true), size = b.getSize(new THREE.Vector3()), mid = b.getCenter(new THREE.Vector3());
  const k = 1 / Math.max(size.x, size.y, size.z, 1e-6); const out = new THREE.Group(); wrap.scale.setScalar(k); wrap.position.set(-mid.x * k, -b.min.y * k, -mid.z * k); out.add(wrap); out.updateMatrixWorld(true);
  return { root: out, clips, size: size.multiplyScalar(k), mid };
}
/** Materiales comunes: sin metal (se vería negro), con respiración y balanceo en el sombreador */
function tune(m: any) {
  if (m.isMeshStandardMaterial) { m.metalness = 0; m.metalnessMap = null; m.roughness = Math.max(.65, m.roughness ?? 1); if ('transmission' in m) m.transmission = 0; if ('clearcoat' in m) m.clearcoat = 0; }
  if (m.map) m.map.anisotropy = 4; return m;
}
const WANT: Record<string, RegExp[]> = { idle: [/battlewait.*loop/i, /defaultwait.*loop/i, /(^|[^a-z])[a-z0-9]*idle/i, /wait|stand|breath/i, /^(armature|take|action)/i], attack: [/attack0?1/i, /attack|fight|impact/i], hurt: [/damage0?1/i, /damage|hurt|hit/i], sleep: [/sleep.*loop/i, /sleep|rest.*loop/i] };
export function pickClip(c: THREE.AnimationClip[], k: string) { for (const r of WANT[k] || []) { const f = c.find(a => r.test(a.name) && a.duration > .15); if (f) return f; } return k === 'idle' && c.length === 1 ? c[0] : undefined; }
export const mkClone = (m: Model) => cloneSkinned(m.root);
export { THREE };

/** Dibuja un modelo en un lienzo 2D */
export function draw(cv: HTMLCanvasElement, obj: THREE.Object3D, size: THREE.Vector3, yaw: number, pitch = .16, zoom = 1, pose: { y?: number; sx?: number; sy?: number; tilt?: number; lean?: number } = {}) {
  if (!gl) return; const w = cv.width, h = cv.height; if (!w || !h) return;
  const cs = gl.getSize(new THREE.Vector2()); if (cs.x < w || cs.y < h) gl.setSize(Math.max(cs.x, w), Math.max(cs.y, h), false);
  const H = gl.domElement.height; gl.setViewport(0, 0, w, h); gl.setScissor(0, 0, w, h); gl.setScissorTest(true);
  const p = new THREE.Group(); p.add(obj); p.rotation.set(pose.lean || 0, yaw, pose.tilt || 0, 'YXZ'); p.scale.set(pose.sx || 1, pose.sy || 1, pose.sx || 1); p.position.y = pose.y || 0; scene.add(p);
  // encuadre: el radio horizontal contempla el giro
  const rx = Math.abs(Math.cos(yaw)) * size.x / 2 + Math.abs(Math.sin(yaw)) * size.z / 2, rz = Math.abs(Math.sin(yaw)) * size.x / 2 + Math.abs(Math.cos(yaw)) * size.z / 2, t = Math.tan(cam.fov * Math.PI / 360), a = w / h;
  const need = Math.max((size.y * Math.cos(pitch) / 2 + rz * Math.sin(pitch)) / t, rx / (t * a)) * 1.07 / zoom + rz;
  cam.aspect = a; cam.updateProjectionMatrix(); const cy = Math.max(size.y / 2, need * t * .93 - Math.sin(pitch) * rz); cam.position.set(0, cy + Math.sin(pitch) * need, Math.cos(pitch) * need); cam.lookAt(0, cy, 0);
  gl.render(scene, cam); scene.remove(p); p.remove(obj);
  const c = cv.getContext('2d')!; c.clearRect(0, 0, w, h); c.drawImage(gl.domElement, 0, H - h, w, h, 0, 0, w, h);
}
