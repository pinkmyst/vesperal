'use strict';
// FM-style synth and original tunes. Melody tokens: note, octave, length in 16ths (base 36). '-' is a rest.
const SONGS = {
  title: { bpm: 104, ch: 'Dm Bb F C Dm Bb Gm A Bb C Am Dm Gm Bb A A', bass: 'drive', arp: 'up', dr: 'march', lead: 'brass', mel: 'D52 F52 A58 G54 F54 A54 D68 C64 A58 -4 G54 E54 F54 G5c D54 F54 A54 G54 F54 D58 G54 A#54 A54 G54 E58 C#58 D66 C62 A#54 F54 E54 G54 C64 E64 E66 D62 C64 A54 D6c -4 A#54 G54 D54 G54 F54 D54 A#44 D54 C#58 E58 A5g' },
  town: { bpm: 112, ch: 'C G Am F C G F G Am Em F C Dm G C C', bass: 'bounce', arp: 'pluck', dr: 'soft', lead: 'flute', mel: 'E54 G54 C64 B54 D66 B52 G58 C64 A54 E54 A54 A56 G52 F58 E54 G54 C64 E64 D66 C62 B58 A54 C64 F64 E64 D6c -4 C64 B52 A52 E58 G54 F#52 G52 B58 A54 C64 A54 F54 G5c E54 F54 A54 D64 C64 B54 G54 A54 B54 C6c -4 C6g' },
  ilmar: { bpm: 126, ch: 'Em C D Em Em C D B Am D G C Am B Em Em', bass: 'drive', arp: 'up', dr: 'march', lead: 'brass', mel: 'E54 B54 B56 A52 G54 E54 C54 G54 F#56 G52 A54 F#54 G58 E58 E54 B54 E66 D62 C64 B54 G54 C64 B54 A54 F#54 D54 D#58 B48 C64 B52 A52 E54 A54 A56 F#52 D54 F#54 B54 A52 G52 D54 G54 G56 E52 C58 A54 B54 C64 E64 D#66 C62 B58 E6c -4 E5g' },
  cindra: { bpm: 108, ch: 'E F E F E Dm F E Am Bb Am E F Dm E E', bass: 'drive', arp: 'pluck', dr: 'tribal', lead: 'reed', mel: 'B54 C62 B52 G#54 E54 F56 G#52 A58 B54 C62 D62 C64 B54 A5c -4 E64 D62 C62 B54 G#54 A54 F54 D58 F54 A54 C64 A54 G#5c -4 C64 B52 A52 E58 D64 C62 A#52 F58 E54 A54 C64 E64 E6c D64 C66 B52 A54 F54 F56 E52 D58 E54 F52 G#52 B58 E5g' },
  noct: { bpm: 84, ch: 'Am F C G Am F Dm E F G Em Am F Dm E Am', bass: 'long', arp: 'up', dr: '', lead: 'bell', mel: 'A5c E54 C6c A54 G5c E54 D5c -4 E54 A54 B54 C64 A58 F58 D58 F58 E5g C68 A58 D68 B58 G58 B58 A5g A58 C68 F58 D58 G#58 B58 A5g' },
  dungeon: { bpm: 96, ch: 'Cm Cm Ab G Cm Cm Fm G Fm Fm Cm Cm Ab Ab G G', bass: 'creep', arp: 'odd', dr: 'heart', lead: 'reed', mel: 'C5c D#54 D5c C54 G#4c C54 B4g C54 D#54 G54 F#54 G5c -4 F54 G#54 C64 G#54 G5g C68 G#58 F5c -4 D#58 G58 C5g G#54 G54 D#54 C54 D5c D#54 D58 B48 G4g' },
  deep: { bpm: 82, ch: 'Dm Dm Eb Dm Gm Dm Eb A', bass: 'creep', arp: 'odd', dr: 'heart', lead: 'bell', mel: 'D54 -4 A54 G#54 A58 F58 G5c D#54 D5g A#5c G54 F5c D54 D#58 G58 C#5g' },
  battle: { bpm: 158, ch: 'Am Am F G Am Am F E Dm Am Dm E F G Am Am', bass: 'drive', arp: 'up', dr: 'rock', lead: 'brass', mel: 'A54 C62 B52 A54 E54 A52 B52 C64 E68 F64 E62 C62 A54 C64 D66 B52 G58 A54 C62 B52 A54 E54 E66 D62 C64 A54 F58 A54 C64 B5c G#54 A54 F54 D54 A54 C68 A58 F64 D64 A54 F54 E54 G#54 B54 D64 C66 A52 F54 C64 D66 B52 G54 D64 E6c C64 A5g' },
  boss: { bpm: 172, ch: 'Em F Em F G F# Em B Cm Em Cm Em Am Bb B B', bass: 'drive', arp: 'odd', dr: 'rock', lead: 'brass', mel: 'E52 E52 G54 E52 E52 A#54 A56 F52 C58 E52 E52 G54 B54 E64 F68 C68 B56 D62 G58 A#58 F#58 G54 F#54 E58 D#58 B48 C64 D#54 G54 C64 B54 E54 G58 C64 D#64 D64 C64 B5g C64 A54 E54 A54 A#54 D64 F68 D#6g B5g' },
  shop: { bpm: 122, ch: 'F Bb F C F Bb C F', bass: 'bounce', arp: 'pluck', dr: 'soft', lead: 'flute', mel: 'A54 C62 A52 F54 A54 A#54 D62 A#52 F58 A54 C64 F64 A54 G5c -4 A54 C62 A52 F54 A54 A#54 D64 F64 D64 C64 A#54 G54 E54 F5c -4' },
  sad: { bpm: 72, ch: 'Am G F E Am G F E F C Dm Am F E Am Am', bass: 'long', arp: 'up', dr: '', lead: 'flute', mel: 'E56 A52 C68 B56 G52 D58 C56 F52 A58 G#5c -4 E56 A52 E68 D66 B52 G58 A56 C62 F68 E6c -4 F68 C68 E68 G58 F56 E52 D58 C54 E54 A58 C68 A58 B58 G#58 A5g -g' },
  end: { bpm: 96, ch: 'D A Bm G D A G A G A F#m Bm G A D D', bass: 'bounce', arp: 'up', dr: 'march', lead: 'brass', mel: 'F#54 A54 D66 C#62 E68 C#68 D64 B54 F#54 B54 B56 A52 G58 F#54 A54 D64 F#64 E6c C#64 B54 D64 G64 F#64 E6g G66 F#62 D68 E66 C#62 A58 C#64 E64 A64 E64 D6c -4 B54 D64 G64 B64 A68 C#68 D6g D6g' },
};
const VOICE = { // [carrier ratio, mod ratio, mod depth, attack, decay, sustain, gain]
  brass: [1, 1, 2.6, .02, .25, .55, .15], flute: [1, 2, .7, .03, .2, .6, .17], reed: [1, 3, 1.8, .02, .3, .45, .13], bell: [1, 3.5, 2.2, .003, .9, .12, .17],
  bass: [1, 1, 2.8, .004, .22, .35, .26], pluck: [1, 2, 1.7, .003, .14, .05, .07],
};
const NN = { C: 0, 'C#': 1, D: 2, 'D#': 3, Eb: 3, E: 4, F: 5, 'F#': 6, G: 7, 'G#': 8, Ab: 8, A: 9, 'A#': 10, Bb: 10, B: 11 };
const SND = {
  ac: null, vol: 1, mus: null, want: null, tm: 0,
  start() {
    if (this.ac) { if (this.ac.state === 'suspended') this.ac.resume().catch(() => { }); return; }
    const A = window.AudioContext || window.webkitAudioContext; if (!A) return; try { this.ac = new A(); } catch { return; }
    this.out = this.ac.createDynamicsCompressor(); this.out.connect(this.ac.destination); this.mg = this.ac.createGain(); this.sg = this.ac.createGain(); this.mg.connect(this.out); this.sg.connect(this.out);
    const n = this.ac.createBuffer(1, 22050, 44100), d = n.getChannelData(0), r = rng(1); for (let i = 0; i < d.length; i++) d[i] = r() * 2 - 1; this.nz = n; this.setVol(this.vol); setInterval(() => this.pump(), 60); if (this.want) this.play(this.want, true);
  },
  setVol(v) { this.vol = v; if (this.ac) { this.mg.gain.value = [0, .55, 1][v]; this.sg.gain.value = [0, .6, 1][v]; } },
  fm(v, f, t, len, dst, g = 1) {
    const [cr, mr, dp, at, dc, su, gn] = VOICE[v], a = this.ac, c = a.createOscillator(), m = a.createOscillator(), mg = a.createGain(), e = a.createGain(); c.frequency.value = f * cr; m.frequency.value = f * mr;
    mg.gain.setValueAtTime(f * dp, t); mg.gain.exponentialRampToValueAtTime(max(1, f * dp * .3), t + dc); e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(gn * g, t + at); e.gain.exponentialRampToValueAtTime(max(.001, gn * g * su), t + at + dc); e.gain.setTargetAtTime(0, t + len, .05);
    m.connect(mg); mg.connect(c.frequency); c.connect(e); e.connect(dst); c.start(t); m.start(t); c.stop(t + len + .3); m.stop(t + len + .3);
  },
  noise(t, len, g, hp, dst) { const a = this.ac, s = a.createBufferSource(), e = a.createGain(), f = a.createBiquadFilter(); s.buffer = this.nz; f.type = 'highpass'; f.frequency.value = hp; e.gain.setValueAtTime(g, t); e.gain.exponentialRampToValueAtTime(.001, t + len); s.connect(f); f.connect(e); e.connect(dst); s.start(t); s.stop(t + len); },
  kick(t, g) { const a = this.ac, o = a.createOscillator(), e = a.createGain(); o.frequency.setValueAtTime(130, t); o.frequency.exponentialRampToValueAtTime(38, t + .12); e.gain.setValueAtTime(g, t); e.gain.exponentialRampToValueAtTime(.001, t + .18); o.connect(e); e.connect(this.mg); o.start(t); o.stop(t + .2); },
  parse(n) {
    const s = SONGS[n]; if (s.ev) return s; s.ev = {}; let p = 0; for (const k of s.mel.split(' ')) { const len = parseInt(k[k.length - 1], 36); if (k[0] !== '-') s.ev[p] = [NN[k.slice(0, -2)] + 12 * (+k[k.length - 2] + 1), len]; p += len; }
    s.cs = s.ch.split(' ').map(c => { const m = /^([A-G][b#]?)(m?)$/.exec(c), r = NN[m[1]]; return [r, r + (m[2] ? 3 : 4), r + 7]; }); s.len = s.cs.length * 16; return s;
  },
  play(n, force) { this.want = n; if (!this.ac || (this.mus === n && !force)) return; this.mus = n; this.pos = 0; this.tm = this.ac.currentTime + .08; this.mg.gain.cancelScheduledValues(0); if (this.bus) { const b = this.bus; b.gain.setTargetAtTime(0, this.ac.currentTime, .04); setTimeout(() => b.disconnect(), 400); } this.bus = this.ac.createGain(); this.bus.connect(this.mg); },
  pump() {
    if (!this.mus || this.ac.state !== 'running') return; const s = this.parse(this.mus), st = 60 / s.bpm / 4, hz = n => 440 * 2 ** ((n - 69) / 12); if (this.tm < this.ac.currentTime - .5) this.tm = this.ac.currentTime + .05;
    while (this.tm < this.ac.currentTime + .22) {
      const p = this.pos % s.len, q = p % 16, c = s.cs[p >> 4], t = this.tm, B = this.bus, e = s.ev[p]; if (e) { this.fm(s.lead, hz(e[0]), t, e[1] * st * .92, B); if (s.lead !== 'bell') this.fm(s.lead, hz(e[0]) * 1.004, t + st * .7, e[1] * st * .8, B, .28); }
      const bn = (o, l) => this.fm('bass', hz(36 + o), t, l * st, B);
      if (s.bass === 'drive') { if (!(q & 1)) bn(q % 8 === 6 ? c[2] : q % 4 === 2 ? c[0] + 12 : c[0], 1.6); } else if (s.bass === 'bounce') { if (q === 0 || q === 8) bn(q ? c[2] : c[0], 3); } else if (s.bass === 'long') { if (!q) bn(c[0], 14); } else if (s.bass === 'creep') { if (q === 0 || q === 3 || q === 6 || q === 12) bn(q === 6 ? c[0] + 1 : q === 12 ? c[2] - 12 + (c[2] < 5 ? 12 : 0) : c[0], 2.4); }
      if (s.arp === 'up' && !(q & 1)) this.fm('pluck', hz(60 + c[(q >> 1) % 3] + 0), t, st * 1.6, B); else if (s.arp === 'pluck' && (q % 4 === 2)) { for (const k of c) this.fm('pluck', hz(60 + k), t, st, B, .8); } else if (s.arp === 'odd' && q % 3 === 0) this.fm('pluck', hz(60 + c[q / 3 % 3 | 0]), t, st * 2, B, 1.1);
      const d = s.dr; if (d === 'rock') { if (q % 8 === 0 || q === 10) this.kick(t, .5); if (q % 8 === 4) this.noise(t, .14, .22, 1200, B); if (!(q & 1)) this.noise(t, .03, .07, 7000, B); } else if (d === 'march') { if (q === 0 || q === 8) this.kick(t, .4); if (q === 4 || q === 12 || q === 14 || q === 15) this.noise(t, .09, q > 12 ? .07 : .14, 1800, B); } else if (d === 'soft') { if (q % 8 === 0) this.kick(t, .22); if (q % 4 === 2) this.noise(t, .03, .06, 6000, B); } else if (d === 'tribal') { if ([0, 3, 6, 10, 12].includes(q)) this.kick(t, .36); if (q % 4 === 2) this.noise(t, .04, .08, 5000, B); } else if (d === 'heart') { if (q === 0 || q === 2) this.kick(t, .32); }
      this.pos++; this.tm += st;
    }
  },
  sfx(n) {
    if (!this.ac || this.ac.state !== 'running') return; const t = this.ac.currentTime, o = this.sg, seq = (a, st, v = 'pluck', g = 2) => a.forEach((k, i) => this.fm(v, k, t + i * st, st * .8, o, g));
    const sw = (a, b, l, ty = 'square', g = .12) => { const x = this.ac.createOscillator(), e = this.ac.createGain(); x.type = ty; x.frequency.setValueAtTime(a, t); x.frequency.exponentialRampToValueAtTime(b, t + l); e.gain.setValueAtTime(g, t); e.gain.exponentialRampToValueAtTime(.001, t + l); x.connect(e); e.connect(o); x.start(t); x.stop(t + l); };
    ({ cur: () => sw(880, 900, .03, 'square', .05), ok: () => seq([660, 990], .04), no: () => sw(180, 120, .12), blip: () => sw(520, 500, .015, 'square', .025), step: () => this.noise(t, .05, .07, 500, o), bump: () => sw(90, 60, .08, 'square', .1), hit: () => { this.noise(t, .12, .3, 1500, o); sw(700, 120, .12); }, miss: () => this.noise(t, .16, .12, 4000, o), hurt: () => { this.noise(t, .2, .3, 300, o); sw(240, 60, .2, 'sawtooth'); }, die: () => sw(500, 40, .4, 'sawtooth'), heal: () => seq([523, 659, 784, 1047], .07, 'bell', 1), spell: () => { sw(300, 1800, .35, 'sawtooth', .07); seq([880, 1175, 1568], .08, 'bell', .8); }, boom: () => { this.noise(t, .5, .45, 100, o); sw(200, 30, .5, 'sawtooth', .2); }, door: () => { this.noise(t, .3, .16, 600, o); sw(80, 140, .3, 'sawtooth', .1); }, chest: () => seq([392, 523, 659, 1047], .09, 'brass', 1), level: () => seq([523, 523, 523, 698, 880, 1047], .11, 'brass', 1.1), enc: () => { sw(120, 1400, .25, 'sawtooth', .13); }, fall: () => sw(900, 60, .7, 'square', .1), stairs: () => seq([330, 294, 262, 220], .08), buy: () => seq([1319, 1760], .06, 'bell', 1), ship: () => { this.noise(t, 1.4, .3, 200, o); sw(60, 600, 1.4, 'sawtooth', .1); } }[n] || (() => { }))();
  },
};
