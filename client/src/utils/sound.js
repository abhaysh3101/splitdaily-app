// Pleasant harmonic chimes synthesized via Web Audio API (works 100% offline in PWA/APK)
let audioCtx = null;

function getCtx() {
  if (!audioCtx && typeof window !== 'undefined') {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (Ctx) audioCtx = new Ctx();
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

export function isSoundEnabled() {
  return localStorage.getItem('splitdaily_sound') !== 'off';
}

export function setSoundEnabled(enabled) {
  localStorage.setItem('splitdaily_sound', enabled ? 'on' : 'off');
}

function playTone(freq, startTime, duration, volume = 0.14, type = 'sine') {
  const ctx = getCtx();
  if (!ctx) return;

  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, startTime);

  gain.gain.setValueAtTime(0.0001, startTime);
  gain.gain.exponentialRampToValueAtTime(volume, startTime + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

  osc.connect(gain);
  gain.connect(ctx.destination);

  osc.start(startTime);
  osc.stop(startTime + duration + 0.02);
}

// Crisp, friendly 3-note chime for incoming expense/payment notifications
export function playNotificationSound() {
  if (!isSoundEnabled()) return;
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  playTone(587.33, now, 0.22, 0.14, 'triangle');       // D5
  playTone(880.0, now + 0.09, 0.28, 0.15, 'sine');    // A5
  playTone(1174.66, now + 0.18, 0.42, 0.12, 'sine');  // D6
}

// Quick upward pop when adding an expense
export function playSuccessSound() {
  if (!isSoundEnabled()) return;
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  playTone(523.25, now, 0.14, 0.12, 'sine');          // C5
  playTone(783.99, now + 0.07, 0.25, 0.13, 'sine');   // G5
}

// Warm coin/settle chime
export function playSettleSound() {
  if (!isSoundEnabled()) return;
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  playTone(659.25, now, 0.16, 0.12, 'triangle');      // E5
  playTone(987.77, now + 0.08, 0.18, 0.12, 'sine');   // B5
  playTone(1318.51, now + 0.16, 0.36, 0.13, 'sine');  // E6
}
