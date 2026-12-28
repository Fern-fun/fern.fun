// Short sounds of the game, with the volumes of BattleSound.
const VOICES = 20;
const SHORTEST_GAP = 0.04; // Seconds between two starts of the same sound.
const LASER_GAP = 0.11;
// Bit in the C# enum Sounds: file, decibels, change of pitch.
const BATTLE = [[1, 'laser_union', -17, 0.15], [2, 'laser_swarm', -17, 0.15], [4, 'explosion_small', -12, 0.2], [8, 'explosion_large', -3, 0.1], [16, 'jump', -8, 0.1]];
const OTHERS = ['click', 'battle_won', 'battle_lost', 'victory', 'defeat'];
const KEY = 'drop-the-swarm-demo-muted';

export class SoundPlayer {
  constructor() {
    this.sounds = new Map();
    this.last = new Map();
    this.voices = 0;
    this.nextLaser = 0;
    // Browsers may forbid storage when the page is inside another one, as on itch.io.
    try { this.muted = localStorage.getItem(KEY) === '1'; } catch { this.muted = false; }
  }

  /** Browsers allow sound only after a click, so call this from one. */
  start() {
    if (this.context) return;
    try {
      this.context = new AudioContext();
      this.context.resume();
    } catch { return; }
    this.master = this.context.createGain();
    this.master.connect(this.context.destination);
    this.apply();
    for (const name of [...BATTLE.map(sound => sound[1]), ...OTHERS]) this.load(name);
    document.addEventListener('visibilitychange', () => document.hidden ? this.context.suspend() : this.context.resume());
  }

  async load(name) {
    try {
      const file = await fetch(`audio/${name}.wav`);
      this.sounds.set(name, await this.context.decodeAudioData(await file.arrayBuffer()));
    } catch (error) { console.warn(`No sound ${name}:`, error); }
  }

  toggle() {
    this.muted = !this.muted;
    try { localStorage.setItem(KEY, this.muted ? '1' : '0'); } catch { /* Then it lasts until the page closes. */ }
    this.apply();
  }

  apply() {
    if (this.master) this.master.gain.value = this.muted ? 0 : 1;
  }

  play(name, decibels = 0, spread = 0) {
    const buffer = this.sounds.get(name), now = this.context?.currentTime;
    if (!buffer || this.muted || this.voices >= VOICES || now - (this.last.get(name) ?? -1) < SHORTEST_GAP) return;
    this.last.set(name, now);
    const source = this.context.createBufferSource(), gain = this.context.createGain();
    source.buffer = buffer;
    source.playbackRate.value = 1 + (Math.random() * 2 - 1) * spread;
    gain.gain.value = 10 ** (decibels / 20);
    source.connect(gain).connect(this.master);
    source.onended = () => this.voices--;
    this.voices++;
    source.start();
  }

  playBattle(heard) {
    for (const [bit, name, decibels, spread] of BATTLE) {
      if (!(heard & bit)) continue;
      if (bit <= 2) {
        if (!this.context || this.context.currentTime < this.nextLaser) continue;
        this.nextLaser = this.context.currentTime + LASER_GAP * (0.6 + 0.8 * Math.random());
      }
      this.play(name, decibels, spread);
    }
  }
}
