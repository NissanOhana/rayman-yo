/**
 * Procedural sound effects using Web Audio API.
 * No external audio files needed.
 */

let audioCtx: AudioContext | null = null;

function getCtx(): AudioContext {
  if (!audioCtx) {
    audioCtx = new AudioContext();
  }
  return audioCtx;
}

function playTone(
  freq: number,
  duration: number,
  type: OscillatorType = 'square',
  volume = 0.15,
  freqEnd?: number,
): void {
  const ctx = getCtx();
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = type;
  osc.frequency.setValueAtTime(freq, ctx.currentTime);
  if (freqEnd !== undefined) {
    osc.frequency.linearRampToValueAtTime(freqEnd, ctx.currentTime + duration);
  }

  gain.gain.setValueAtTime(volume, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);

  osc.connect(gain);
  gain.connect(ctx.destination);

  osc.start(ctx.currentTime);
  osc.stop(ctx.currentTime + duration);
}

export function playJump(): void {
  playTone(200, 0.15, 'square', 0.1, 400);
}

export function playPunch(): void {
  playTone(150, 0.1, 'sawtooth', 0.12, 80);
}

export function playHit(): void {
  playTone(100, 0.2, 'sawtooth', 0.15, 50);
  setTimeout(() => playTone(80, 0.15, 'square', 0.1, 40), 100);
}

export function playCollect(): void {
  playTone(600, 0.08, 'square', 0.08);
  setTimeout(() => playTone(800, 0.08, 'square', 0.08), 80);
  setTimeout(() => playTone(1000, 0.12, 'square', 0.06), 160);
}

export function playDoor(): void {
  playTone(100, 0.3, 'triangle', 0.12, 200);
}

export function playSwitch(): void {
  playTone(400, 0.05, 'square', 0.1);
  setTimeout(() => playTone(600, 0.08, 'square', 0.08), 60);
}

export function playDeath(): void {
  playTone(400, 0.15, 'square', 0.12, 200);
  setTimeout(() => playTone(200, 0.15, 'square', 0.1, 100), 150);
  setTimeout(() => playTone(100, 0.3, 'square', 0.08, 50), 300);
}

export function playLevelComplete(): void {
  const notes = [523, 659, 784, 1047]; // C E G C
  notes.forEach((freq, i) => {
    setTimeout(() => playTone(freq, 0.15, 'square', 0.08), i * 120);
  });
}

export function playHelicopter(): void {
  playTone(180, 0.08, 'triangle', 0.06, 220);
}

export function playEnemyDeath(): void {
  playTone(300, 0.1, 'sawtooth', 0.1, 100);
  setTimeout(() => playTone(150, 0.15, 'sawtooth', 0.08, 50), 100);
}

export function playStomp(): void {
  playTone(200, 0.05, 'square', 0.1);
  setTimeout(() => playTone(400, 0.1, 'square', 0.08, 600), 50);
}

/** Resume audio context after user gesture (required by browsers). */
export function resumeAudio(): void {
  const ctx = getCtx();
  if (ctx.state === 'suspended') {
    ctx.resume();
  }
}
