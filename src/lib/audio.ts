/**
 * Web Audio API synth engine — generates a tone that maps to volume level.
 * The tone pitch rises and gain increases as volume goes up, making the
 * shake-to-unmute effect audible.
 */

let audioCtx: AudioContext | null = null;
let oscillator: OscillatorNode | null = null;
let gainNode: GainNode | null = null;
let filterNode: BiquadFilterNode | null = null;
let isPlaying = false;

/* Base frequency for the synth tone (Hz) */
const BASE_FREQ = 220;
/* Max frequency offset added at 100% volume */
const MAX_FREQ_OFFSET = 440;

export function initAudio() {
  if (audioCtx) return;
  audioCtx = new AudioContext();

  /* Oscillator → Filter → Gain → Destination */
  oscillator = audioCtx.createOscillator();
  filterNode = audioCtx.createBiquadFilter();
  gainNode = audioCtx.createGain();

  oscillator.type = "sawtooth";
  oscillator.frequency.value = BASE_FREQ;

  filterNode.type = "lowpass";
  filterNode.frequency.value = 800;
  filterNode.Q.value = 5;

  gainNode.gain.value = 0;

  oscillator.connect(filterNode);
  filterNode.connect(gainNode);
  gainNode.connect(audioCtx.destination);

  oscillator.start();
  isPlaying = true;
}

/**
 * Update synth parameters based on current volume (0-100).
 * Higher volume = higher pitch, wider filter, louder output.
 */
export function updateAudio(volume: number) {
  if (!audioCtx || !oscillator || !gainNode || !filterNode) return;

  /* Resume context if suspended (browser autoplay policy) */
  if (audioCtx.state === "suspended") {
    audioCtx.resume();
  }

  const t = audioCtx.currentTime;
  const normalized = volume / 100;

  /* Pitch rises with volume */
  oscillator.frequency.setTargetAtTime(
    BASE_FREQ + normalized * MAX_FREQ_OFFSET,
    t,
    0.05
  );

  /* Filter opens up with volume for richer sound */
  filterNode.frequency.setTargetAtTime(
    400 + normalized * 3600,
    t,
    0.05
  );

  /* Gain maps directly to volume, capped at 0.35 to avoid ear damage */
  gainNode.gain.setTargetAtTime(normalized * 0.35, t, 0.05);
}

/** Mute the synth (volume = 0 state) */
export function muteAudio() {
  if (!audioCtx || !gainNode) return;
  gainNode.gain.setTargetAtTime(0, audioCtx.currentTime, 0.05);
}

/** Clean up audio resources */
export function destroyAudio() {
  if (oscillator) {
    oscillator.stop();
    oscillator.disconnect();
  }
  if (filterNode) filterNode.disconnect();
  if (gainNode) gainNode.disconnect();
  if (audioCtx) audioCtx.close();
  audioCtx = null;
  oscillator = null;
  gainNode = null;
  filterNode = null;
  isPlaying = false;
}

export function isAudioPlaying() {
  return isPlaying;
}
