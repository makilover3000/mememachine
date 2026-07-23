import { memo, useEffect, useState } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'motion/react';
import Panel from './Panel.jsx';
import { Lever } from './SlotMachine.jsx';
import { useStore } from '../store.js';

const WILD = '#b06bff'; // wildcard mystery accent (twins the arcade palette)

/**
 * Wildcard "mystery mode" panel — a CLASSIFIED EVIDENCE FEED. During the hunt the
 * black screen shows only a TEXT CLUE (the model's classes are memes, not
 * emotions, so there's nothing to spoil). The instant the model hits 90%, the
 * meme photo pops in with a celebration + IDENTIFIED stamp. A twin of
 * SlotMachine: same cabinet + pull lever, different reveal.
 */

/** Per-round confidence bar — isolated store subscription so the 10Hz tick only
    re-renders this 2-element bar, not the cabinet. */
const MysteryBar = memo(function MysteryBar() {
  const confidence = useStore((s) => s.confidence);
  return (
    <div className="mx-auto mt-3 h-3 w-[86%] overflow-hidden rounded-full bg-black/60">
      <div
        className="h-full w-full origin-left rounded-full"
        style={{
          transform: `scaleX(${Math.max(0, Math.min(1, confidence))})`,
          transition: 'transform 100ms linear',
          willChange: 'transform',
          background: `linear-gradient(90deg, ${WILD}, #06d6a0)`,
        }}
      />
    </div>
  );
});

function MysteryPanel({
  clue,
  isSpinning,
  awaitingPull = false,
  onPull,
  revealed = false,
  passedCount = 0,
  total = 5,
  className = '',
}) {
  const reduce = useReducedMotion();
  const clueText = clue?.text || 'Guess the meme.';
  const revealImage = clue?.image || null;
  const revealName = clue?.name || '???';

  // A broken reveal path must never leave the player staring at a broken-image
  // icon at the exact moment they win — drop back to the emoji reward instead.
  const [imgFailed, setImgFailed] = useState(false);
  useEffect(() => setImgFailed(false), [revealImage]);

  return (
    <div className={`flex flex-col items-center ${className}`}>
      <div className="relative w-full max-w-[420px]">
        <Panel className="relative w-full p-4">
          {/* Case-file header */}
          <div className="mb-3 flex items-center justify-center gap-2">
            <span className="text-xs" style={{ color: WILD }}>
              🔒
            </span>
            <p className="font-pixel text-center text-[10px] tracking-widest" style={{ color: WILD }}>
              CLASSIFIED · MYSTERY MEME
            </p>
          </div>

          {/* Evidence monitor */}
          <div
            className="relative mx-auto grid aspect-square w-[86%] place-items-center overflow-hidden rounded-xl bg-black"
            style={{
              border: `4px solid ${WILD}`,
              boxShadow: `0 0 22px ${WILD}88, inset 0 0 30px rgba(0,0,0,0.9)`,
            }}
          >
            {/* CRT scanlines + vignette (calmed under reduced-motion) */}
            <div
              className="pointer-events-none absolute inset-0 z-20 mix-blend-overlay"
              style={{
                background:
                  'repeating-linear-gradient(0deg, rgba(255,255,255,0.06) 0px, rgba(255,255,255,0.06) 1px, transparent 2px, transparent 4px)',
              }}
            />
            <div
              className="pointer-events-none absolute inset-0 z-20"
              style={{ boxShadow: 'inset 0 0 60px rgba(0,0,0,0.85)' }}
            />

            {/* corner case tags */}
            <span
              className="font-pixel absolute left-2 top-2 z-30 text-[7px] tracking-widest"
              style={{ color: WILD }}
            >
              CASE #{String((passedCount % total) + 1).padStart(3, '0')}
            </span>
            <motion.span
              className="font-pixel absolute right-2 top-2 z-30 text-[7px] text-[var(--coral-red)]"
              animate={reduce ? {} : { opacity: [1, 0.2, 1] }}
              transition={{ duration: 1.1, repeat: Infinity }}
            >
              ● REC
            </motion.span>

            {/* Reel content */}
            {awaitingPull ? (
              <motion.div
                className="z-10 flex flex-col items-center gap-2 text-center"
                animate={reduce ? {} : { opacity: [0.5, 1, 0.5] }}
                transition={{ duration: 1.4, repeat: Infinity }}
              >
                <span className="text-5xl md:text-6xl">🕵️</span>
                <span className="font-pixel text-[9px]" style={{ color: WILD }}>
                  PULL TO DECRYPT
                </span>
                <span className="font-pixel text-[7px] text-white/40">GUESS THE MEME →</span>
              </motion.div>
            ) : isSpinning ? (
              <motion.span
                className="font-pixel z-10 text-[11px] tracking-[0.3em]"
                style={{ color: WILD }}
                animate={reduce ? {} : { opacity: [0.3, 1, 0.3], x: [-1, 1, 0] }}
                transition={{ duration: 0.5, repeat: Infinity }}
              >
                DECRYPTING…
              </motion.span>
            ) : revealed ? (
              <>
                {/* Instant celebratory reveal of the meme photo (or a fallback
                    emoji until real images are uploaded). */}
                {revealImage && !imgFailed ? (
                  <motion.img
                    key="reveal"
                    src={revealImage}
                    alt={revealName}
                    onError={() => setImgFailed(true)}
                    className="absolute inset-0 h-full w-full object-cover"
                    // These memes are portrait (0.56-0.90) inside a square window,
                    // so a centred crop can cut straight through the faces. `focus`
                    // comes from clues.json per image; object-cover is kept so the
                    // reveal fills the frame like the monkey pack rather than
                    // letterboxing.
                    style={{ objectPosition: clue?.focus || 'center' }}
                    initial={{ scale: 1.3, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={{ type: 'spring', stiffness: 260, damping: 18 }}
                  />
                ) : (
                  <motion.span
                    className="z-10 select-none text-[7rem] leading-none"
                    initial={{ scale: 0.4, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={{ type: 'spring', stiffness: 260, damping: 16 }}
                  >
                    🎭
                  </motion.span>
                )}
                <motion.div
                  initial={{ scale: 2.2, opacity: 0, rotate: -18 }}
                  animate={{ scale: 1, opacity: 1, rotate: -12 }}
                  transition={{ type: 'spring', stiffness: 320, damping: 14 }}
                  className="font-pixel absolute z-30 rounded-md px-3 py-2 text-[11px]"
                  style={{
                    color: '#06d6a0',
                    border: '3px solid #06d6a0',
                    background: 'rgba(0,0,0,0.35)',
                    boxShadow: '0 0 18px rgba(6,214,160,0.6)',
                  }}
                >
                  IDENTIFIED ✓
                </motion.div>
              </>
            ) : (
              // Hunting: the text clue lives INSIDE the black screen.
              <motion.div
                key={clueText}
                className="z-10 flex flex-col items-center gap-2 px-4 text-center"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3 }}
              >
                <span className="font-pixel text-[7px] tracking-[0.35em] text-white/35">THE CLUE</span>
                <p
                  className="font-bubble text-2xl leading-tight md:text-3xl"
                  style={{ color: '#efe6ff', textShadow: `0 0 14px ${WILD}` }}
                >
                  {clueText}
                </p>
                <span className="font-pixel mt-1 text-[7px] tracking-[0.3em] text-white/35">
                  STRIKE THE POSE →
                </span>
              </motion.div>
            )}
          </div>

          {/* Meme name — the answer, revealed only on success */}
          <div className="mt-4 grid h-9 place-items-center">
            <AnimatePresence mode="wait">
              {revealed ? (
                <motion.p
                  key="answer"
                  initial={{ scale: 0.4, opacity: 0, y: 6 }}
                  animate={{ scale: 1, opacity: 1, y: 0 }}
                  transition={{ type: 'spring', stiffness: 420, damping: 16 }}
                  className="font-bubble glow-green text-center text-3xl uppercase"
                >
                  {revealName}
                </motion.p>
              ) : (
                <motion.span
                  key="redacted"
                  animate={reduce ? {} : { opacity: [0.55, 0.9, 0.55] }}
                  transition={{ duration: 1.3, repeat: Infinity }}
                  className="rounded px-4 py-1 font-mono text-2xl tracking-[0.25em] text-transparent"
                  style={{ background: '#14121a', color: '#3a2f4a' }}
                  aria-label="Meme hidden"
                >
                  ▓▓▓▓▓▓
                </motion.span>
              )}
            </AnimatePresence>
          </div>

          <p className="font-pixel mt-1 text-center text-[10px] text-white/60">
            MATCHED: {passedCount}/{total}
          </p>

          <MysteryBar />
        </Panel>

        {/* Same physical pull lever as the arcade cabinet */}
        <Lever awaitingPull={awaitingPull} onPull={onPull} />
      </div>
    </div>
  );
}

export default memo(MysteryPanel);
