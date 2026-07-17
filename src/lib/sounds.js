import { Howl, Howler } from 'howler';

/**
 * Sound design. Files live in /public/sounds/. Because the repo ships without
 * audio, every Howl is wrapped so a missing file (load error) becomes a silent
 * no-op instead of throwing. Drop real .mp3s in and they light up automatically.
 */

function safeHowl(opts) {
  let howl = null;
  let failed = false;
  try {
    howl = new Howl({
      ...opts,
      onloaderror: () => {
        failed = true;
      },
    });
  } catch {
    failed = true;
  }
  return {
    play: () => {
      if (failed || !howl) return null;
      try {
        return howl.play();
      } catch {
        return null;
      }
    },
    stop: () => {
      try {
        howl && howl.stop();
      } catch {
        /* noop */
      }
    },
    fade: (from, to, dur) => {
      try {
        howl && howl.fade(from, to, dur);
      } catch {
        /* noop */
      }
    },
    _raw: () => howl,
  };
}

export const ambientOcean = safeHowl({
  src: ['/sounds/underwater_ambient.mp3'],
  loop: true,
  volume: 0.2,
});
export const bubblePop = safeHowl({ src: ['/sounds/bubble_pop.mp3'], volume: 0.6 });
export const machineWhir = safeHowl({ src: ['/sounds/machine_whir.mp3'], loop: true, volume: 0.5 });
export const slotSpin = safeHowl({ src: ['/sounds/slot_spin.mp3'], volume: 0.7 });
export const slotLock = safeHowl({ src: ['/sounds/slot_lock.mp3'], volume: 0.8 });
export const powerCharging = safeHowl({
  src: ['/sounds/power_charge.mp3'],
  loop: true,
  volume: 0.4,
});
export const memeUnlocked = safeHowl({ src: ['/sounds/success_chime.mp3'], volume: 0.9 });
export const coinBurst = safeHowl({ src: ['/sounds/coins.mp3'], volume: 0.7 });
export const modelLoaded = safeHowl({ src: ['/sounds/cash_register.mp3'], volume: 0.8 });
export const crowdCheer = safeHowl({ src: ['/sounds/crowd_cheer.mp3'], volume: 0.6 });

let unlocked = false;
let ambientStarted = false;

/** Browsers block audio until a user gesture — call this on first interaction. */
export function unlockAudio() {
  if (unlocked) return;
  unlocked = true;
  try {
    if (Howler.ctx && Howler.ctx.state === 'suspended') Howler.ctx.resume();
  } catch {
    /* noop */
  }
  if (!ambientStarted) {
    ambientStarted = true;
    ambientOcean.play();
  }
}
