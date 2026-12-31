export type OrderCue = 'received' | 'delivered';

let context: AudioContext | undefined;

// Los navegadores requieren un gesto antes de reproducir audio en segundo plano.
function unlock() {
  if (!window.AudioContext) return;
  try {
    context ??= new AudioContext();
    if (context.state === 'suspended') void context.resume().catch(() => {});
  } catch {
    // Las notificaciones visuales siguen disponibles si el dispositivo no admite audio.
  }
}

export function enableOrderSounds() {
  document.addEventListener('pointerdown', unlock, true);
  document.addEventListener('keydown', unlock, true);
  return () => {
    document.removeEventListener('pointerdown', unlock, true);
    document.removeEventListener('keydown', unlock, true);
    if (context) void context.close().catch(() => {});
    context = undefined;
  };
}

export function playOrderCue(cue: OrderCue) {
  const ctx = context;
  if (!ctx || ctx.state !== 'running') return;
  const arrival = cue === 'received';
  const notes = arrival ? [392, 493.88, 659.25] : [587.33, 440];
  const start = ctx.currentTime + 0.02;
  notes.forEach((frequency, index) => {
    const at = start + index * (arrival ? 0.145 : 0.19);
    const length = arrival ? 0.92 : 0.62;
    const harmonics = arrival ? [0.112, 0.024, 0.008] : [0.105, 0.034, 0.014];
    harmonics.forEach((volume, h) => {
      const tone = ctx.createOscillator();
      const envelope = ctx.createGain();
      const end = at + length / (1 + h * 0.8);
      tone.frequency.value = frequency * (1 + h);
      envelope.gain.setValueAtTime(0, at);
      envelope.gain.linearRampToValueAtTime(volume, at + (arrival ? 0.018 : 0.009));
      envelope.gain.exponentialRampToValueAtTime(0.0001, end);
      tone.connect(envelope).connect(ctx.destination);
      tone.start(at);
      tone.stop(end + 0.01);
    });
  });
}
