export const VISITOR_ALERT_SOUND_URL =
  "/manus-storage/zioan.UYgBxW_0493b2d7.mp3";

export type VisitorAlertAudio = {
  preload: string;
  volume: number;
  play: () => Promise<unknown>;
};

export function playVisitorAlertSound(
  createAudio: () => VisitorAlertAudio,
): void {
  try {
    const audio = createAudio();
    audio.preload = "auto";
    audio.volume = 0.85;
    const playPromise = audio.play();
    if (playPromise && typeof playPromise.catch === "function") {
      playPromise.catch(() => {
        tryPlayWebAudioChime();
      });
    }
  } catch {
    tryPlayWebAudioChime();
  }
}

export function tryPlayWebAudioChime(): void {
  try {
    if (typeof window === "undefined") return;
    const AudioCtx =
      (window as any).AudioContext || (window as any).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    if (ctx.state === "suspended") {
      void ctx.resume();
    }
    const t = ctx.currentTime;
    const notes: Array<[number, number, number]> = [
      [880, 0.22, 0.3],
      [1174.66, 0.4, 0.35],
    ];
    let noteTime = t;
    for (const [freq, dur, vol] of notes) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, noteTime);
      gain.gain.setValueAtTime(vol, noteTime);
      gain.gain.exponentialRampToValueAtTime(0.0001, noteTime + dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(noteTime);
      osc.stop(noteTime + dur + 0.05);
      noteTime += dur * 0.7;
    }
  } catch {}
}

export function distinctVisitorAlertKinds<T extends string>(
  kinds: readonly T[],
): T[] {
  return Array.from(new Set(kinds));
}
