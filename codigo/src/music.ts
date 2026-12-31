// Música de fondo original: 16 compases de 8 corcheas, generada por código y repetida en bucle.
export const TUNE = `A4 2 D5 1 E5 1 F#5 3 E5 1|D5 3 B4 1 D5 4|B4 2 D5 1 G5 1 F#5 2 E5 2|E5 6 - 2|F#5 2 A5 2 G5 1 F#5 1 E5 2|F#5 3 C#5 1 A4 4|B4 1 C#5 1 D5 2 E5 2 D5 2|E5 2 C#5 2 A4 4|G5 3 F#5 1 D5 2 B4 2|E5 3 F#5 1 E5 2 C#5 2|A5 2 F#5 2 C#5 2 F#5 2|D5 6 C#5 1 B4 1|B4 2 G4 2 B4 2 D5 2|C#5 2 E5 2 A5 3 G5 1|F#5 4 E5 2 D5 2|D5 6 - 2`
  .split('|').map(b => (b.match(/\S+ \d/g) || []).map(n => { const [k, l] = n.split(' '); return [k, +l] as [string, number]; }));
export const CHORDS = 'D3 F#3 A3|B2 D3 F#3|G2 B2 D3|A2 C#3 E3|D3 F#3 A3|F#2 A2 C#3|G2 B2 D3|A2 C#3 E3|G2 B2 D3|A2 C#3 E3|F#2 A2 C#3|B2 D3 F#3|G2 B2 D3|A2 C#3 E3|D3 F#3 A3|D3 F#3 A3'.split('|').map(c => c.split(' '));
export const hz = (k: string) => 440 * 2 ** (('C C#D D#E F F#G G#A A#B '.indexOf(k.slice(0, -1).padEnd(2)) / 2 - 9) / 12 + +k.slice(-1) - 4);

const Q = 60 / 96 / 2, BAR = 8 * Q;
function render() {
  const c = new OfflineAudioContext(1, Math.ceil(BAR * TUNE.length * 2 * 22050), 22050);
  const note = (f: number, t: number, d: number, type: OscillatorType, vol: number) => {
    const o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.value = f;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .015); g.gain.setTargetAtTime(vol * .45, t + .03, .15); g.gain.setTargetAtTime(0, t + d * .85, .02);
    o.connect(g).connect(c.destination); o.start(t); o.stop(t + d);
  };
  // la segunda vuelta baja la melodía una octava y suaviza el timbre
  for (const v of [0, 1]) TUNE.forEach((bar, i) => {
    let t = (v * TUNE.length + i) * BAR; const ch = CHORDS[i].map(hz);
    note(ch[0], t, BAR / 2, 'triangle', .3); note(ch[0], t + BAR / 2, BAR / 2, 'triangle', .25);
    [0, 1, 2, 1, 0, 1, 2, 1].forEach((n, j) => note(ch[n] * 2, t + j * Q, Q, 'triangle', .13));
    for (const [k, l] of bar) { if (k !== '-') note(hz(k) / (v + 1), t, l * Q, v ? 'triangle' : 'square', v ? .3 : .09); t += l * Q; }
  });
  return c.startRendering();
}

let out: GainNode | null = null;
export function play(ac: AudioContext, on: boolean) {
  if (!out) {
    if (!on) return; const g = out = ac.createGain(); g.gain.value = 0; g.connect(ac.destination);
    render().then(b => { const s = ac.createBufferSource(); s.buffer = b; s.loop = true; s.connect(g); s.start(); }).catch(() => { out = null; });
  }
  out.gain.setTargetAtTime(on ? .22 : 0, ac.currentTime, .1);
}
