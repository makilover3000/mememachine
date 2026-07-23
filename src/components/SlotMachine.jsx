import { memo, useEffect, useRef, useState } from 'react';
import { gsap } from 'gsap';
import { motion, AnimatePresence } from 'motion/react';
import Panel from './Panel.jsx';
import { emojiFor } from '../lib/memes.js';
import { useStore } from '../store.js';

const FLICKER = ['😱', '😒', '🤩', '😠', '😐', '🐵', '🧽', '❓', '🍔', '🤪', '😎', '🥶'];

/**
 * The per-expression confidence bar. Subscribes to the store on its own so a
 * 10Hz confidence tick re-renders this 2-element bar instead of the whole
 * cabinet. Fills via scaleX — animating `width` would relayout every tick.
 */
const ConfidenceBar = memo(function ConfidenceBar() {
  const confidence = useStore((s) => s.confidence);
  return (
    <div className="mx-auto mt-3 h-3 w-[86%] overflow-hidden rounded-full bg-black/60">
      <div
        className="h-full w-full origin-left rounded-full"
        style={{
          transform: `scaleX(${Math.max(0, Math.min(1, confidence))})`,
          transition: 'transform 100ms linear',
          willChange: 'transform',
          background: 'linear-gradient(90deg, #06d6a0, #f4c430)',
        }}
      />
    </div>
  );
});

/**
 * Right column arcade cabinet with a physical pull lever on its right side.
 * Each round the lever sits UP and glows; pulling it DOWN spins the reel
 * (GSAP flicker + slam) onto a random meme, then the round activates.
 */
function SlotMachine({
  expression = 'shocked',
  meme,
  isSpinning,
  awaitingPull = false,
  onPull,
  passedCount = 0,
  total = 5,
  hideLabel = false,
  className = '',
}) {
  // The expression name is a spoiler until the reel slams — it must reveal at
  // the exact moment the meme locks in, never before the pull.
  const locked = !awaitingPull && !isSpinning && !!meme;
  const reelRef = useRef(null);
  const frameRef = useRef(null);
  const [flickerFace, setFlickerFace] = useState('🎰');
  const flickerTimer = useRef(null);

  // If a meme file 404s (bad name, mid-workshop file swap), show the expression
  // emoji rather than a broken-image icon in the middle of the cabinet.
  const [imgFailed, setImgFailed] = useState(false);
  useEffect(() => setImgFailed(false), [meme?.src]);

  // Spin flicker + slam. Every tween is created inside a gsap.context so the
  // cleanup can revert them — otherwise each spin leaves live tweens behind and
  // they stack up over a 5-round game.
  useEffect(() => {
    const ctx = gsap.context(() => {
      if (isSpinning) {
        gsap.to(reelRef.current, { filter: 'blur(6px)', duration: 0.15 });
      } else {
        gsap.to(reelRef.current, { filter: 'blur(0px)', duration: 0.2 });
        // slam
        gsap.fromTo(
          reelRef.current,
          { scale: 1.15 },
          { scale: 1, duration: 0.45, ease: 'elastic.out(1.1, 0.4)' }
        );
        gsap.fromTo(
          frameRef.current,
          { x: -6 },
          { x: 0, duration: 0.4, ease: 'elastic.out(1.2, 0.35)' }
        );
      }
    });

    if (isSpinning) {
      flickerTimer.current = setInterval(() => {
        setFlickerFace(FLICKER[Math.floor(Math.random() * FLICKER.length)]);
      }, 70);
    } else {
      clearInterval(flickerTimer.current);
    }

    return () => {
      clearInterval(flickerTimer.current);
      ctx.kill();
    };
  }, [isSpinning]);

  const lights = ['#e63946', '#06d6a0', '#00b4d8', '#f4c430'];

  return (
    <div className={`flex flex-col items-center ${className}`}>
      <div className="relative w-full max-w-[420px]">
        <Panel ref={frameRef} className="relative w-full p-4">
          <p className="font-pixel mb-3 text-center text-[10px] tracking-widest text-[var(--patty-gold)]">
            CURRENT EXPRESSION
          </p>

          {/* Reel window */}
          <div
            className="relative mx-auto grid aspect-square w-[86%] place-items-center overflow-hidden rounded-xl bg-black"
            style={{
              border: '4px solid var(--patty-gold)',
              boxShadow: '0 0 22px rgba(244,196,48,0.5), inset 0 0 30px rgba(0,0,0,0.9)',
            }}
          >
            {/* RGB traffic lights */}
            <div className="absolute left-3 right-3 top-2 flex justify-between">
              {lights.map((c, i) => (
                <span
                  key={i}
                  className="h-2.5 w-2.5 rounded-full"
                  style={{
                    background: c,
                    boxShadow: `0 0 8px ${c}`,
                    animation: isSpinning ? `blink 0.3s ${i * 0.07}s infinite` : 'none',
                  }}
                />
              ))}
            </div>

            <div ref={reelRef} className="grid h-full w-full place-items-center">
              {awaitingPull ? (
                <motion.div
                  className="flex flex-col items-center gap-2 text-center"
                  animate={{ opacity: [0.5, 1, 0.5] }}
                  transition={{ duration: 1.4, repeat: Infinity }}
                >
                  <span className="text-5xl md:text-6xl">🎰</span>
                  <span className="font-pixel text-[9px] text-[var(--patty-gold)]">
                    PULL THE LEVER
                  </span>
                  <span className="font-pixel text-[7px] text-white/40">TO CHURN A MEME →</span>
                </motion.div>
              ) : isSpinning ? (
                <span className="text-7xl md:text-8xl">{flickerFace}</span>
              ) : meme?.type === 'image' && !imgFailed ? (
                <img
                  src={meme.src}
                  alt={expression}
                  onError={() => setImgFailed(true)}
                  className="reel-img h-full w-full object-cover"
                />
              ) : (
                <span className="text-7xl md:text-8xl">{meme?.emoji || emojiFor(expression)}</span>
              )}
            </div>
          </div>

          {/* Expression name — revealed together with the meme on the slam.
              Fixed-height slot so the panel doesn't jump when it appears. */}
          <div className="mt-4 grid h-9 place-items-center">
            {!hideLabel && (
              <AnimatePresence mode="wait">
                {locked ? (
                  <motion.p
                    key={expression}
                    initial={{ scale: 0.4, opacity: 0, y: 6 }}
                    animate={{ scale: 1, opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    transition={{ type: 'spring', stiffness: 420, damping: 16 }}
                    className="font-bubble glow-green text-center text-3xl uppercase"
                  >
                    {expression}
                  </motion.p>
                ) : (
                  <motion.p
                    key="mystery"
                    animate={{ opacity: [0.25, 0.6, 0.25] }}
                    transition={{ duration: 1.4, repeat: Infinity }}
                    className="font-bubble text-center text-3xl uppercase text-white/30"
                  >
                    ? ? ?
                  </motion.p>
                )}
              </AnimatePresence>
            )}
          </div>
          <p className="font-pixel mt-1 text-center text-[10px] text-white/60">
            MATCHED: {passedCount}/{total}
          </p>

          {/* progress bar (per-expression confidence) */}
          <ConfidenceBar />
        </Panel>

        {/* Pull lever mounted on the right side */}
        <Lever awaitingPull={awaitingPull} onPull={onPull} />
      </div>
    </div>
  );
}

export default memo(SlotMachine);

/**
 * A side-mounted arcade lever that travels straight UP -> DOWN. The ball knob
 * slides down a rail while the shaft telescopes. UP + glowing when a pull is
 * awaited; pulling it fires onPull. Returns to UP when the next round arms it.
 */
const BASE_H = 26; // base plate height
const TRACK = 132; // shaft length when fully up
const KNOB = 34; // ball diameter
const DOWN_SCALE = 0.22; // how far the shaft compresses when pulled

export function Lever({ awaitingPull, onPull }) {
  const [pulling, setPulling] = useState(false);

  const handlePull = () => {
    if (!awaitingPull || pulling) return;
    setPulling(true);
    onPull?.();
    setTimeout(() => setPulling(false), 520);
  };

  const down = pulling || !awaitingPull; // rests DOWN whenever not awaiting a pull
  const glow = awaitingPull && !pulling;

  const upBottom = BASE_H + TRACK - KNOB / 2;
  const downBottom = BASE_H + TRACK * DOWN_SCALE - KNOB / 2;
  const spring = { type: 'spring', stiffness: down ? 520 : 300, damping: down ? 22 : 14 };

  return (
    <div
      className="absolute right-[-19px] top-1/2 -translate-y-1/2"
      style={{ width: 40, height: BASE_H + TRACK + KNOB }}
    >
      {/* base plate bolted to the cabinet side */}
      <div
        className="absolute bottom-0 left-1/2 -translate-x-1/2 rounded-md"
        style={{
          width: 30,
          height: BASE_H,
          background: 'linear-gradient(180deg, #2a3a50, #141d29)',
          border: '2px solid #3d4f6b',
          boxShadow: 'inset 0 0 6px rgba(0,0,0,0.7)',
        }}
      >
        <span className="bolt" style={{ top: 4, left: 3, width: 8, height: 8 }} />
        <span className="bolt" style={{ top: 4, right: 3, width: 8, height: 8 }} />
      </div>

      {/* guide rail behind the shaft */}
      <div
        className="absolute left-1/2 -translate-x-1/2 rounded-full"
        style={{
          bottom: BASE_H,
          width: 4,
          height: TRACK,
          background: 'linear-gradient(90deg, #10161f, #46586f, #10161f)',
          opacity: 0.55,
        }}
      />

      {/* telescoping shaft (anchored at base, scales down when pulled) */}
      <motion.div
        className="absolute left-1/2 -translate-x-1/2 rounded-full"
        style={{
          bottom: BASE_H,
          width: 9,
          height: TRACK,
          transformOrigin: 'bottom center',
          background: 'linear-gradient(90deg, #6b7686, #c8d0da 45%, #808c9d)',
          boxShadow: '0 0 4px rgba(0,0,0,0.4)',
        }}
        animate={{ scaleY: down ? DOWN_SCALE : 1 }}
        transition={spring}
      />

      {/* ball knob — slides straight down the rail.
          Parked at the UP position and moved with `y`; springing `bottom`
          would relayout on every frame of the travel. */}
      <motion.button
        onClick={handlePull}
        onPointerDown={handlePull}
        disabled={!awaitingPull}
        aria-label="Pull lever"
        className="absolute left-1/2 cursor-pointer rounded-full"
        style={{
          width: KNOB,
          height: KNOB,
          bottom: upBottom,
          x: '-50%',
          willChange: 'transform',
          background: 'radial-gradient(circle at 34% 28%, #ff9aa3, #e63946 62%, #9c1b27)',
        }}
        animate={{
          y: down ? upBottom - downBottom : 0,
          boxShadow: glow
            ? '0 0 22px rgba(230,57,70,0.95), 0 0 44px rgba(230,57,70,0.55), inset 0 3px 4px rgba(255,255,255,0.35)'
            : '0 3px 6px rgba(0,0,0,0.55), inset 0 3px 4px rgba(255,255,255,0.3)',
          scale: glow ? [1, 1.1, 1] : 1,
        }}
        transition={{
          y: spring,
          scale: { duration: 1, repeat: glow ? Infinity : 0 },
          boxShadow: { duration: 0.3 },
        }}
      />

      {glow && (
        <motion.span
          className="font-pixel absolute -bottom-4 left-1/2 -translate-x-1/2 whitespace-nowrap text-[7px] text-[var(--coral-red)]"
          animate={{ opacity: [0.4, 1, 0.4] }}
          transition={{ duration: 1.2, repeat: Infinity }}
        >
          PULL ↓
        </motion.span>
      )}
    </div>
  );
}
