/**
 * Web Audio API synthesizer for prize draw wheel sound effects.
 * Synthesizes realistic mechanical tick clicks and celebratory winner fanfares
 * without external audio file dependencies.
 */

let audioCtx = null;

function getAudioContext() {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (AudioContextClass) {
      audioCtx = new AudioContextClass();
    }
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

export function warmupAudioContext() {
  getAudioContext();
}

/**
 * Plays a single mechanical peg tick sound.
 */
function playTick(pitch = 750, volume = 0.25) {
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  const filter = ctx.createBiquadFilter();

  osc.type = 'triangle';
  osc.frequency.setValueAtTime(pitch, now);
  osc.frequency.exponentialRampToValueAtTime(pitch * 0.4, now + 0.022);

  filter.type = 'bandpass';
  filter.frequency.setValueAtTime(pitch, now);
  filter.Q.setValueAtTime(2.5, now);

  gain.gain.setValueAtTime(volume, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.025);

  osc.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);

  osc.start(now);
  osc.stop(now + 0.028);
}

/**
 * Starts playing decelerating wheel spinning ticks over durationMs.
 * Returns a cleanup/stop function.
 *
 * @param {number} durationMs - Duration of the spin animation (e.g. 6000)
 * @param {boolean} isMuted - Whether audio is muted
 * @returns {() => void} Stop function
 */
export function startSpinTicks(durationMs = 6000, isMuted = false) {
  if (isMuted) return () => {};

  // Play the first mechanical tick synchronously with 0ms delay!
  playTick(900, 0.3);

  let active = true;
  let timerId = null;
  const startTime = Date.now();

  function scheduleNextTick() {
    if (!active) return;
    const elapsed = Date.now() - startTime;
    if (elapsed >= durationMs) {
      // Final solid lock click
      playTick(550, 0.4);
      return;
    }

    // Progress 0..1
    const t = elapsed / durationMs;
    // Cubic deceleration matching the wheel easing
    const interval = 30 + Math.pow(t, 2.5) * 360;
    const pitch = 900 - t * 300;

    playTick(pitch, 0.28 - t * 0.1);

    timerId = setTimeout(scheduleNextTick, interval);
  }

  // Schedule the 2nd tick immediately after the first burst
  timerId = setTimeout(scheduleNextTick, 30);

  return () => {
    active = false;
    if (timerId) clearTimeout(timerId);
  };
}


/**
 * Plays a triumphant winner fanfare and celebration applause.
 *
 * @param {boolean} isMuted - Whether audio is muted
 */
export function playWinnerCelebration(isMuted = false) {
  if (isMuted) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;

  // 1. Triumphant Fanfare Arpeggio: C5 (523), E5 (659), G5 (784), C6 (1046)
  const notes = [
    { freq: 523.25, time: 0.0, dur: 0.18 },
    { freq: 659.25, time: 0.15, dur: 0.18 },
    { freq: 783.99, time: 0.30, dur: 0.22 },
    { freq: 1046.50, time: 0.48, dur: 1.2 },
    // Harmonizing chord with top note
    { freq: 783.99, time: 0.52, dur: 1.15 },
    { freq: 659.25, time: 0.55, dur: 1.1 },
  ];

  notes.forEach(({ freq, time, dur }) => {
    const noteStart = now + time;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, noteStart);

    gain.gain.setValueAtTime(0.001, noteStart);
    gain.gain.linearRampToValueAtTime(0.22, noteStart + 0.04);
    gain.gain.exponentialRampToValueAtTime(0.001, noteStart + dur);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(noteStart);
    osc.stop(noteStart + dur + 0.05);
  });

  // 2. Synthesized Cheer / Applause Shimmer (White Noise Burst)
  try {
    const bufferSize = ctx.sampleRate * 2.0; // 2 seconds
    const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const output = noiseBuffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      output[i] = Math.random() * 2 - 1;
    }

    const whiteNoise = ctx.createBufferSource();
    whiteNoise.buffer = noiseBuffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1200, now + 0.4);
    filter.Q.setValueAtTime(1.5, now + 0.4);

    const noiseGain = ctx.createGain();
    noiseGain.gain.setValueAtTime(0.001, now + 0.4);
    noiseGain.gain.linearRampToValueAtTime(0.15, now + 0.7);
    noiseGain.gain.exponentialRampToValueAtTime(0.001, now + 2.4);

    whiteNoise.connect(filter);
    filter.connect(noiseGain);
    noiseGain.connect(ctx.destination);

    whiteNoise.start(now + 0.4);
    whiteNoise.stop(now + 2.5);
  } catch {
    // Graceful fallback if buffer creation is unsupported
  }
}
