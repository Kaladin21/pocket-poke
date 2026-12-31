// Músicas originales generadas por código. Cada compás es una lista de «nota duración»; - es silencio.
// calm: 8 corcheas por compás. battle: 16 semicorcheas; los 4 primeros compases son la entrada y no se repiten.
const song = (bpm: number, steps: number, intro: number, tune: string, chords: string) => ({ bpm, steps, intro, chords: chords.split('|').map(c => c.split(' ')),
  tune: tune.split('|').map(b => (b.match(/\S+ \d+/g) || []).map(n => { const [k, l] = n.split(' '); return [k, +l] as [string, number]; })) });
export const SONGS = {
  calm: song(96, 8, 0, 'A4 2 D5 1 E5 1 F#5 3 E5 1|D5 3 B4 1 D5 4|B4 2 D5 1 G5 1 F#5 2 E5 2|E5 6 - 2|F#5 2 A5 2 G5 1 F#5 1 E5 2|F#5 3 C#5 1 A4 4|B4 1 C#5 1 D5 2 E5 2 D5 2|E5 2 C#5 2 A4 4|G5 3 F#5 1 D5 2 B4 2|E5 3 F#5 1 E5 2 C#5 2|A5 2 F#5 2 C#5 2 F#5 2|D5 6 C#5 1 B4 1|B4 2 G4 2 B4 2 D5 2|C#5 2 E5 2 A5 3 G5 1|F#5 4 E5 2 D5 2|D5 6 - 2',
    'D3 F#3 A3|B2 D3 F#3|G2 B2 D3|A2 C#3 E3|D3 F#3 A3|F#2 A2 C#3|G2 B2 D3|A2 C#3 E3|G2 B2 D3|A2 C#3 E3|F#2 A2 C#3|B2 D3 F#3|G2 B2 D3|A2 C#3 E3|D3 F#3 A3|D3 F#3 A3'),
  battle: song(182, 16, 4, 'C6 1 G5 1 C6 1 F#5 1 C6 1 F5 1 C6 1 D#5 1 C6 1 F5 1 C6 1 F#5 1 C6 1 G5 1 B5 2|C#6 1 G#5 1 C#6 1 G5 1 C#6 1 F5 1 C#6 1 E5 1 C#6 1 F5 1 C#6 1 G5 1 C#6 1 G#5 1 C6 2|D#6 1 C6 1 D#6 1 B5 1 D#6 1 A#5 1 D#6 1 A5 1 D#6 1 G#5 1 D#6 1 G5 1 F#5 2 F5 2|G5 3 G5 3 G5 2 G#5 3 A5 3 B5 2|C5 3 D#5 3 G5 4 F#5 2 G5 2 D#5 2|C5 3 D#5 3 A#5 4 G#5 2 G5 2 F5 2|D#5 3 G#5 3 C6 6 A#5 2 G#5 2|A#5 3 F5 3 D5 4 F5 2 G#5 2 A#5 2|G5 3 C6 3 D#6 4 D6 2 C6 2 G5 2|F5 2 F#5 2 G5 6 D#5 2 D5 2 C5 2|C#5 3 F5 3 G#5 4 C#6 3 B5 3|D6 4 B5 4 G5 4 - 4|C6 3 G5 3 D#6 4 D6 2 C6 2 G5 2|F5 3 G5 3 A#5 6 C6 2 A#5 2|C6 3 D#6 3 G#5 4 A#5 2 C6 2 D#6 2|F6 4 D6 4 A#5 4 D6 4|D#6 6 D6 2 C6 4 G5 4|G5 2 G#5 2 G5 2 F#5 2 G5 8|F6 3 C#6 3 G#5 4 C#6 2 D#6 2 F6 2|D6 3 D6 3 D6 2 D#6 3 D6 3 B5 2|C6 8 G#5 4 F5 4|D6 8 A#5 4 F5 4|D#6 6 D6 2 A#5 4 G5 4|C6 12 G#5 2 A#5 2|C6 6 G#5 2 C6 4 F6 4|D6 6 B5 2 D6 4 G6 4|D#6 3 D6 3 C6 2 G5 3 D#5 3 C5 2|C5 2 D5 2 D#5 2 F5 2 F#5 2 G5 2 A5 2 B5 2|C6 3 C6 3 D#6 6 C6 4|D6 3 D6 3 F6 6 D6 4|G6 6 F6 2 D#6 4 C6 4|D#6 2 D6 2 C6 2 A#5 2 G5 4 D#5 4|G#5 2 C6 2 D#6 4 F6 4 D#6 4|A#5 2 D6 2 F6 4 G6 4 F6 4|G6 1 D6 1 B5 1 G5 1 G6 1 D6 1 B5 1 G5 1 F6 1 D6 1 B5 1 G5 1 F6 1 D6 1 B5 1 G5 1|G5 3 G#5 3 A5 2 A#5 3 B5 3 D6 2',
    'C2 D#4 G4|C#2 F4 G#4|C2 D#4 G4|G2 B3 D4|C2 D#4 G4|C2 D#4 G4|G#2 C4 D#4|A#2 D4 F4|C2 D#4 G4|C2 D#4 G4|C#2 F4 G#4|G2 B3 D4|C2 D#4 G4|C2 D#4 G4|G#2 C4 D#4|A#2 D4 F4|C2 D#4 G4|C2 D#4 G4|C#2 F4 G#4|G2 B3 D4|F2 G#3 C4|A#2 D4 F4|D#2 G4 A#4|G#2 C4 D#4|F2 G#3 C4|G2 B3 D4|C2 D#4 G4|C2 D#4 G4|G#2 C4 D#4|A#2 D4 F4|C2 D#4 G4|C2 D#4 G4|G#2 C4 D#4|A#2 D4 F4|G2 B3 D4|G2 B3 D4'),
};
export type Song = keyof typeof SONGS;
export const hz = (k: string) => 440 * 2 ** (('C C#D D#E F F#G G#A A#B '.indexOf(k.slice(0, -1).padEnd(2)) / 2 - 9) / 12 + +k.slice(-1) - 4);

const RATE = 22050;
function renderCalm() {
  const { bpm, tune, chords } = SONGS.calm, Q = 30 / bpm, BAR = 8 * Q, c = new OfflineAudioContext(1, Math.ceil(BAR * tune.length * 2 * RATE), RATE);
  const note = (f: number, t: number, d: number, type: OscillatorType, vol: number) => {
    const o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.value = f;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .015); g.gain.setTargetAtTime(vol * .45, t + .03, .15); g.gain.setTargetAtTime(0, t + d * .85, .02);
    o.connect(g).connect(c.destination); o.start(t); o.stop(t + d);
  };
  // la segunda vuelta baja la melodía una octava y suaviza el timbre
  for (const v of [0, 1]) tune.forEach((bar, i) => {
    let t = (v * tune.length + i) * BAR; const ch = chords[i].map(hz);
    note(ch[0], t, BAR / 2, 'triangle', .3); note(ch[0], t + BAR / 2, BAR / 2, 'triangle', .25);
    [0, 1, 2, 1, 0, 1, 2, 1].forEach((n, j) => note(ch[n] * 2, t + j * Q, Q, 'triangle', .13));
    for (const [k, l] of bar) { if (k !== '-') note(hz(k) / (v + 1), t, l * Q, v ? 'triangle' : 'square', v ? .3 : .09); t += l * Q; }
  });
  return c.startRendering();
}

/** Muestras del tema de combate. Se calculan a mano, compás a compás: con nodos de audio tardaba varios segundos */
export async function battleSamples() {
  const { bpm, tune, chords, intro } = SONGS.battle, Q = 15 / bpm, BAR = 16 * Q, N = Math.round(BAR * tune.length * RATE);
  const bus = () => new Float32Array(N), brass = bus(), low = bus(), arp = bus(), perc = bus();
  const blep = (p: number, d: number) => p < d ? (p /= d, p + p - p * p - 1) : p > 1 - d ? (p = (p - 1) / d, p * p + p + p + 1) : 0;
  const saw = (p: number, d: number) => 2 * p - 1 - blep(p, d), WAVE = { saw, pulse: (p: number, d: number) => saw(p, d) - saw((p + .25) % 1, d), sine: (p: number) => Math.sin(p * 2 * Math.PI) };
  const note = (to: Float32Array, f: number, t: number, d: number, w: keyof typeof WAVE, vol: number, bend = 1) => {
    const i0 = Math.round(t * RATE), n = Math.min(Math.round(d * RATE), N - i0), rel = n * .15, wave = WAVE[w]; let p = i0 * .37 % 1;
    for (let i = 0; i < n; i++) {
      const s = i / RATE, df = f * (1 + (bend - 1) * Math.exp(-s * 40)) * (s > .2 && w === 'saw' ? 1 + .006 * Math.sin((s - .2) * 35) : 1) / RATE;
      to[i0 + i] += wave(p, df) * vol * Math.min(1, i / 90) * (.6 + .4 * Math.exp(-s * 12)) * Math.min(1, (n - i) / rel); p = (p + df) % 1;
    }
  };
  const hit = (t: number, vol: number, len: number, bright = false) => { const i0 = Math.round(t * RATE), n = Math.min(Math.round(len * RATE), N - i0); let q = 0; for (let i = 0; i < n; i++) { const r = Math.random() * 2 - 1; perc[i0 + i] += (bright ? (r - q) / 2 : (r + q) / 2) * vol * Math.exp(-5 * i / n); q = r; } };
  const kick = (t: number) => note(perc, 52, t, .15, 'sine', .5, 4), tom = (t: number, f: number) => note(perc, f, t, .15, 'sine', .55, 1.8);
  for (let i = 0; i < tune.length; i++) {
    const t0 = i * BAR, [r, x, y] = chords[i].map(hz), open = i < intro, tones = [x / 2, y / 2, r * 4, x, y, r * 8, x * 2].sort((a, b) => a - b), last = i % 8 === 3 && !open || i === tune.length - 1;
    let t = t0;
    // metales: dos sierras algo desafinadas y una segunda voz en la nota del acorde que queda debajo
    for (const [k, l] of tune[i]) {
      if (k !== '-') { const f = hz(k), d = l * Q, b = l > 2 ? .94 : 1; note(brass, f * 1.003, t, d, 'saw', .28, b); note(brass, f * .996, t, d, 'saw', .25, b); note(brass, tones.filter(n => n < f / 1.18).pop()!, t, d, 'saw', .2); }
      t += l * Q;
    }
    for (let j = 0; j < 16; j++) {
      const at = t0 + j * Q;
      if (open ? j % 8 === 0 : 'x.xxx.xxx.xxx.xx'[j] === 'x') note(low, r * (!open && j % 8 === 6 ? 2 : 1), at, open ? Q * 7 : Q, 'saw', .2);
      if (!open) { note(arp, tones[[3, 4, 5, 4][j % 4]] * 2, at, Q, 'pulse', .08); if (!last || j < 8) hit(at, j % 4 === 2 ? .3 : j % 2 ? .1 : .17, j % 4 === 2 ? .1 : .04, true); }
      if (open ? j % 8 === 0 : 'x.....x.x..x....'[j] === 'x') kick(at);
      if (!open && (j === 4 || j === 12 && !last)) { hit(at, .75, .16); note(perc, 190, at, .08, 'sine', .3, 1.5); }
      if (last && j >= 8) { if (j % 2 === 0) tom(at, 190 - j * 7); hit(at, .25 + j * .03, .07); }
      if (i === intro - 1) hit(at, .1 + j * .04, .08);
    }
    if (i === 0 || !open && (i - intro) % 8 === 0) hit(t0, .5, 1, true);
    if (i % 4 === 3) await new Promise(r => setTimeout(r)); // deja respirar a la interfaz
  }
  const lowpass = (b: Float32Array, f: number) => { const k = 1 - Math.exp(-2 * Math.PI * f / RATE); let p = 0, q = 0; for (let i = 0; i < N; i++) { p += k * (b[i] - p); q += k * (p - q); b[i] = q; } };
  lowpass(brass, 5000); lowpass(low, 900); const echo = Math.round(3 * Q * RATE);
  for (let i = echo; i < N; i++) brass[i] += brass[i - echo] * .2;
  return low.map((v, i) => Math.tanh((v + brass[i] + arp[i] + perc[i]) * 1.1) * .62);
}

const bufs: Partial<Record<Song, Promise<AudioBuffer>>> = {};
let cur: Song | '' = '', out: GainNode | null = null, own: ArrayBuffer | null = null;
export const hasOwn = () => !!own;
/** Canción del jugador para los ratos tranquilos: vive solo en su navegador */
export function setOwn(b: ArrayBuffer | null) { own = b; delete bufs.calm; if (cur === 'calm') stop(); }
function stop() { cur = ''; if (out) { const g = out; out = null; g.gain.setTargetAtTime(0, g.context.currentTime, .1); setTimeout(() => g.disconnect(), 800); } }
const load = (ac: AudioContext, name: Song) => bufs[name] ||= name === 'battle' ? battleSamples().then(d => { const b = ac.createBuffer(1, d.length, RATE); b.getChannelData(0).set(d); return b; }) : own ? ac.decodeAudioData(own.slice(0)).catch(renderCalm) : renderCalm();
export function play(ac: AudioContext, name: Song | '') {
  if (name === cur) return; stop(); if (!name) return;
  cur = name; const g = out = ac.createGain(); g.gain.value = 0; g.connect(ac.destination);
  load(ac, name).then(b => {
    if (out !== g) return; const s = ac.createBufferSource(), { intro, tune } = SONGS[name]; s.buffer = b; s.loop = true; if (intro) { s.loopStart = b.duration * intro / tune.length; s.loopEnd = b.duration; }
    s.connect(g); s.start(); g.gain.setTargetAtTime(.22, ac.currentTime, name === 'battle' ? .01 : .1);
    load(ac, 'battle').catch(() => { delete bufs.battle; }); // lista de antemano: el combate no espera
  }).catch(() => { delete bufs[name]; if (out === g) stop(); });
}
