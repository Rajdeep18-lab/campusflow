/**
 * Subtle Web Audio API Reminder Chime for CampusFlow.
 * - Zero external audio assets (works 100% offline).
 * - Never autoplays without prior user gesture.
 * - Enforces minimum cooldown so sounds never play repeatedly.
 */

let sharedAudioCtx = null;
let hasUserInteracted = false;
let lastChimeAt = 0;
const CHIME_COOLDOWN_MS = 3500;

if (typeof window !== 'undefined') {
  const markInteracted = () => {
    hasUserInteracted = true;
  };
  window.addEventListener('pointerdown', markInteracted, { passive: true, capture: true });
  window.addEventListener('keydown', markInteracted, { passive: true, capture: true });
}

const getAudioContext = () => {
  if (typeof window === 'undefined') return null;
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return null;
  if (!sharedAudioCtx) {
    sharedAudioCtx = new Ctx();
  }
  return sharedAudioCtx;
};

/**
 * Plays a gentle, short two-note harmonic chime (C5 -> E5).
 * @param {object} opts
 * @param {number} opts.volume - 0.0 to 1.0
 * @param {boolean} opts.forcePreview - true when explicitly triggered by the Preview button
 * @returns {Promise<boolean>} whether sound actually played
 */
export const playReminderChime = async ({ volume = 0.5, forcePreview = false } = {}) => {
  try {
    if (typeof window === 'undefined') return false;
    const clampedVol = Math.max(0, Math.min(1, Number(volume) || 0));
    if (clampedVol <= 0.01) return false;

    if (!forcePreview) {
      if (!hasUserInteracted) return false;
      if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return false;
      if (Date.now() - lastChimeAt < CHIME_COOLDOWN_MS) return false;
    }

    const ctx = getAudioContext();
    if (!ctx) return false;

    if (ctx.state === 'suspended') {
      if (!forcePreview && !hasUserInteracted) return false;
      await ctx.resume();
    }
    if (ctx.state !== 'running') return false;

    lastChimeAt = Date.now();
    const now = ctx.currentTime;
    const peakGain = clampedVol * 0.14; // Subtle, non-intrusive studio bell level

    const playTone = (freq, startOffset, duration) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + startOffset);

      gain.gain.setValueAtTime(0.0001, now + startOffset);
      gain.gain.linearRampToValueAtTime(peakGain, now + startOffset + 0.018);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + startOffset + duration);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(now + startOffset);
      osc.stop(now + startOffset + duration + 0.02);
    };

    // Warm, calm rising fifth/third interval (C5 -> E5)
    playTone(523.25, 0, 0.24);
    playTone(659.25, 0.09, 0.34);

    return true;
  } catch {
    return false;
  }
};
