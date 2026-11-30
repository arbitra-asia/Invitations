let audioCtx: AudioContext | null = null;
let chimeTimer: number | null = null;

// Pentatonic frequencies inspired by Myanmar classical Saung-gauk tuning
const CHIME_NOTES = [261.63, 293.66, 349.23, 392.0, 440.0, 523.25, 587.33];
const MELODY_PATTERN = [0, 2, 3, 5, 4, 3, 2, 1];

export function startGentleChime(): void {
  stopGentleChime();
  const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return;

  audioCtx = new AudioCtx();
  let step = 0;

  const playNote = () => {
    if (!audioCtx || audioCtx.state === 'closed') return;
    if (audioCtx.state === 'suspended') {
      audioCtx.resume().catch(() => undefined);
    }
    const now = audioCtx.currentTime;
    const freq = CHIME_NOTES[MELODY_PATTERN[step % MELODY_PATTERN.length]];
    step += 1;

    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.06, now + 0.08);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 2.4);

    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start(now);
    osc.stop(now + 2.5);
  };

  playNote();
  chimeTimer = window.setInterval(playNote, 1750);
}

export function stopGentleChime(): void {
  if (chimeTimer !== null) {
    window.clearInterval(chimeTimer);
    chimeTimer = null;
  }
  if (audioCtx) {
    audioCtx.close().catch(() => undefined);
    audioCtx = null;
  }
}
