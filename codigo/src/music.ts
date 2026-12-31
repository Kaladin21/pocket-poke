// Músicas originales de 16 compases de 8 corcheas, generadas por código y repetidas en bucle.
const song = (bpm: number, tune: string, chords: string) => ({ bpm, chords: chords.split('|').map(c => c.split(' ')),
  tune: tune.split('|').map(b => (b.match(/\S+ \d/g) || []).map(n => { const [k, l] = n.split(' '); return [k, +l] as [string, number]; })) });
export const SONGS = {
  calm: song(96, 'A4 2 D5 1 E5 1 F#5 3 E5 1|D5 3 B4 1 D5 4|B4 2 D5 1 G5 1 F#5 2 E5 2|E5 6 - 2|F#5 2 A5 2 G5 1 F#5 1 E5 2|F#5 3 C#5 1 A4 4|B4 1 C#5 1 D5 2 E5 2 D5 2|E5 2 C#5 2 A4 4|G5 3 F#5 1 D5 2 B4 2|E5 3 F#5 1 E5 2 C#5 2|A5 2 F#5 2 C#5 2 F#5 2|D5 6 C#5 1 B4 1|B4 2 G4 2 B4 2 D5 2|C#5 2 E5 2 A5 3 G5 1|F#5 4 E5 2 D5 2|D5 6 - 2',
    'D3 F#3 A3|B2 D3 F#3|G2 B2 D3|A2 C#3 E3|D3 F#3 A3|F#2 A2 C#3|G2 B2 D3|A2 C#3 E3|G2 B2 D3|A2 C#3 E3|F#2 A2 C#3|B2 D3 F#3|G2 B2 D3|A2 C#3 E3|D3 F#3 A3|D3 F#3 A3'),
  battle: song(164, 'E5 1 - 1 E5 1 G5 1 F#5 1 E5 1 B4 2|E5 1 F#5 1 G5 2 B5 3 A5 1|G5 2 E5 1 C5 1 G5 2 E5 2|F#5 2 D5 1 A4 1 F#5 4|B5 1 - 1 B5 1 A5 1 G5 1 F#5 1 E5 2|G5 1 A5 1 B5 2 E5 3 D5 1|C5 2 E5 1 A5 1 G5 1 E5 1 C5 2|D#5 2 F#5 2 B5 4|E5 1 G5 1 C6 2 B5 1 G5 1 E5 2|F#5 1 A5 1 D6 2 C6 1 A5 1 F#5 2|B5 3 D6 1 B5 2 G5 2|E5 4 G5 2 B5 2|A5 1 C6 1 A5 1 E5 1 A5 2 C6 2|G5 1 C6 1 G5 1 E5 1 G5 4|F#5 1 D#5 1 F#5 1 B5 1 A5 1 F#5 1 D#5 2|B4 2 D#5 2 F#5 2 B5 2',
    'E2 B2 G3|E2 B2 G3|C3 G3 E3|D3 A3 F#3|E2 B2 G3|E2 B2 G3|A2 E3 C3|B2 F#3 D#3|C3 G3 E3|D3 A3 F#3|G2 D3 B3|E2 B2 G3|A2 E3 C3|C3 G3 E3|B2 F#3 D#3|B2 F#3 D#3'),
};
export type Song = keyof typeof SONGS;
export const hz = (k: string) => 440 * 2 ** (('C C#D D#E F F#G G#A A#B '.indexOf(k.slice(0, -1).padEnd(2)) / 2 - 9) / 12 + +k.slice(-1) - 4);

function render(name: Song) {
  const { bpm, tune, chords } = SONGS[name], war = name === 'battle', Q = 30 / bpm, BAR = 8 * Q;
  const c = new OfflineAudioContext(1, Math.ceil(BAR * tune.length * 2 * 22050), 22050);
  const note = (f: number, t: number, d: number, type: OscillatorType, vol: number) => {
    const o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.value = f;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .015); g.gain.setTargetAtTime(vol * .45, t + .03, .15); g.gain.setTargetAtTime(0, t + d * .85, .02);
    o.connect(g).connect(c.destination); o.start(t); o.stop(t + d);
  };
  const noise = c.createBuffer(1, 4410, 22050), nd = noise.getChannelData(0); for (let i = 0; i < nd.length; i++) nd[i] = (Math.random() * 2 - 1) * Math.exp(-i / 900);
  const hit = (t: number, vol: number) => { const n = c.createBufferSource(), g = c.createGain(); n.buffer = noise; g.gain.value = vol; n.connect(g).connect(c.destination); n.start(t); };
  // la segunda vuelta baja la melodía una octava y suaviza el timbre
  for (const v of [0, 1]) tune.forEach((bar, i) => {
    let t = (v * tune.length + i) * BAR; const ch = chords[i].map(hz);
    if (war) for (let j = 0; j < 8; j++) { note(ch[0] * (j % 2 + 1), t + j * Q, Q, 'triangle', .34); note(ch[1 + j % 2] * 2, t + j * Q, Q, 'square', .035); hit(t + j * Q, j % 4 === 2 ? .2 : .05); }
    else {
      note(ch[0], t, BAR / 2, 'triangle', .3); note(ch[0], t + BAR / 2, BAR / 2, 'triangle', .25);
      [0, 1, 2, 1, 0, 1, 2, 1].forEach((n, j) => note(ch[n] * 2, t + j * Q, Q, 'triangle', .13));
    }
    for (const [k, l] of bar) { if (k !== '-') note(hz(k) / (v + 1), t, l * Q, v && !war ? 'triangle' : 'square', v && !war ? .3 : .09); t += l * Q; }
  });
  return c.startRendering();
}

const bufs: Partial<Record<Song, Promise<AudioBuffer>>> = {};
let cur: Song | '' = '', out: GainNode | null = null, own: ArrayBuffer | null = null;
export const hasOwn = () => !!own;
/** Canción del jugador para los ratos tranquilos: vive solo en su navegador */
export function setOwn(b: ArrayBuffer | null) { own = b; delete bufs.calm; if (cur === 'calm') stop(); }
function stop() { cur = ''; if (out) { const g = out; out = null; g.gain.setTargetAtTime(0, g.context.currentTime, .1); setTimeout(() => g.disconnect(), 800); } }
export function play(ac: AudioContext, name: Song | '') {
  if (name === cur) return; stop(); if (!name) return;
  cur = name; const g = out = ac.createGain(); g.gain.value = 0; g.connect(ac.destination);
  (bufs[name] ||= name === 'calm' && own ? ac.decodeAudioData(own.slice(0)).catch(() => render(name)) : render(name)).then(b => {
    if (out !== g) return; const s = ac.createBufferSource(); s.buffer = b; s.loop = true; s.connect(g); s.start(); g.gain.setTargetAtTime(.22, ac.currentTime, .1);
  }).catch(() => { delete bufs[name]; if (out === g) stop(); });
}
