import { useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { useStore } from '../store.js';

/**
 * Center-column confidence meter: a fizzy Bikini-Bottom "KELP COLA" cup whose
 * liquid level tracks the model's live confidence for the current expression.
 * It rises as the face matches, sinks (with a wobble) when it slips, fizzes
 * harder as it climbs, and overflows + celebrates when it fills to 90% (auto-pass).
 *
 * Props: { confidence 0..1, showPass, active, className }
 */

// Cup interior geometry (px) — bubbles + liquid live inside this box.
const CUP_W = 190;
const CUP_H = 250;

// Colour bands by confidence — flat/murky low, vibrant + gold fizz near a match.
function band(c) {
  if (c >= 0.9)
    return { liquid: 'linear-gradient(180deg,#8ff2d4 0%,#06d6a0 45%,#f4c430 100%)', glow: 'rgba(244,196,48,0.95)', foam: '#fff3c4' };
  if (c >= 0.72)
    return { liquid: 'linear-gradient(180deg,#5ff0c6 0%,#06d6a0 100%)', glow: 'rgba(6,214,160,0.85)', foam: '#c9fff0' };
  if (c >= 0.5)
    return { liquid: 'linear-gradient(180deg,#c3e05a 0%,#7fae2e 100%)', glow: 'rgba(160,200,60,0.6)', foam: '#eaf7bd' };
  return { liquid: 'linear-gradient(180deg,#557d68 0%,#2c4638 100%)', glow: 'rgba(70,100,80,0.4)', foam: '#9fb7a8' };
}

// Fixed bubble seeds so they don't re-randomise every render.
const BUBBLES = Array.from({ length: 10 }, (_, i) => ({
  id: i,
  x: 8 + Math.random() * 84, // % across the cup
  size: 5 + Math.random() * 9,
  delay: Math.random() * 1.6,
  drift: (Math.random() - 0.5) * 14,
}));

export default function KelpColaMeter({ showPass = false, active = false, className = '' }) {
  // Subscribed here rather than passed down, so a 10Hz confidence tick re-renders
  // only this component instead of the entire Game screen.
  const confidence = useStore((s) => s.confidence);

  const c = Math.max(0, Math.min(1, confidence));
  const pct = Math.round(c * 100);
  const { liquid, glow, foam } = band(c);

  const close = c >= 0.72 && c < 0.9;
  const passing = c >= 0.9;
  const pctColor = passing ? 'glow-green' : c >= 0.5 ? 'glow-yellow' : 'glow-red';

  // Fizz intensity: more/faster bubbles as it climbs.
  //
  // Both values are QUANTISED into coarse steps on purpose. They feed Motion's
  // `transition.duration` and the rendered bubble list; if they changed on every
  // 100ms tick, Motion would tear down and restart all 10 bubble animations ten
  // times a second — which both costs frames and looks like jitter.
  const step = Math.round(c * 4) / 4; // 0, .25, .5, .75, 1
  const bubbleCount = Math.min(BUBBLES.length, Math.max(2, Math.round(step * BUBBLES.length)));
  const riseSpeed = 2.3 - step * 1.3; // seconds, faster when higher
  const visible = useMemo(() => BUBBLES.slice(0, bubbleCount), [bubbleCount]);

  return (
    <div className={`relative flex flex-col items-center justify-center ${className}`}>
      <p className="font-pixel mb-3 text-center text-[11px] tracking-widest text-[var(--patty-gold)]">
        KELP&nbsp;COLA&nbsp;METER
      </p>

      <div className="relative" style={{ width: CUP_W + 60, height: CUP_H + 140 }}>
        {/* gold celebration burst on pass */}
        <AnimatePresence>
          {showPass && (
            <motion.div
              initial={{ opacity: 0, scale: 0.6 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              className="pointer-events-none absolute inset-0 z-30 grid place-items-center"
            >
              <div
                className="absolute inset-0"
                style={{ background: 'radial-gradient(circle, rgba(244,196,48,0.5) 0%, transparent 65%)' }}
              />
              <motion.p
                initial={{ scale: 0.4, rotate: -8 }}
                animate={{ scale: [0.4, 1.2, 1], rotate: 0 }}
                transition={{ duration: 0.5, ease: 'backOut' }}
                className="font-bubble glow-yellow relative text-4xl"
              >
                FIZZED IT! +2
              </motion.p>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Cup body (tapered tumbler) */}
        <motion.div
          className="absolute left-1/2 z-10"
          style={{ bottom: 12, width: CUP_W, height: CUP_H, x: '-50%' }}
          animate={
            passing
              ? { scale: [1, 1.05, 1], filter: `drop-shadow(0 0 22px ${glow})` }
              : { scale: 1, filter: `drop-shadow(0 0 10px ${glow})` }
          }
          transition={{ duration: 0.4 }}
        >
          {/* Lid + straw — sits on the cup, then BURSTS off on a 90% pass */}
          <motion.div
            className="absolute left-1/2 z-30"
            style={{ top: -18, width: CUP_W + 18 }}
            animate={
              showPass
                ? { y: -195, x: '-38%', rotate: -34, opacity: [1, 1, 0] }
                : { y: 0, x: '-50%', rotate: 0, opacity: 1 }
            }
            transition={
              showPass
                ? { duration: 0.5, ease: [0.2, 0.85, 0.25, 1] } // fast ease-out launch
                : { type: 'spring', stiffness: 320, damping: 20 }
            }
          >
            {/* domed fast-food lid */}
            <div
              className="relative mx-auto"
              style={{
                width: CUP_W + 18,
                height: 24,
                borderRadius: '13px 13px 7px 7px',
                background: 'linear-gradient(180deg,#eef2f7,#c3ccd8 55%,#8f9bab)',
                boxShadow: '0 4px 8px rgba(0,0,0,0.45), inset 0 2px 3px rgba(255,255,255,0.75)',
              }}
            >
              {/* raised dome */}
              <div
                className="absolute left-1/2 -translate-x-1/2 rounded-[50%]"
                style={{ top: -6, width: CUP_W * 0.55, height: 14, background: 'linear-gradient(180deg,#f6f9fc,#cbd3de)' }}
              />
              {/* straw hole */}
              <div
                className="absolute rounded-[50%]"
                style={{ left: '54%', top: 3, transform: 'translateX(-50%)', width: 18, height: 9, background: '#28303c', boxShadow: 'inset 0 1px 2px rgba(0,0,0,0.7)' }}
              />
            </div>
            {/* striped straw poking through the lid */}
            <div
              className="absolute"
              style={{
                left: '54%',
                bottom: 8,
                width: 12,
                height: 116,
                transform: 'translateX(-50%) rotate(9deg)',
                transformOrigin: 'bottom center',
                borderRadius: 6,
                background: 'repeating-linear-gradient(180deg,#e63946 0 14px,#ffffff 14px 28px)',
                boxShadow: '0 0 4px rgba(0,0,0,0.4)',
              }}
            />
          </motion.div>

          {/* glass with liquid, clipped to a cup silhouette */}
          <div
            className="absolute inset-0 overflow-hidden"
            style={{
              clipPath: 'polygon(6% 0, 94% 0, 84% 100%, 16% 100%)',
              background: 'linear-gradient(90deg, rgba(255,255,255,0.10), rgba(255,255,255,0.02) 30%, rgba(255,255,255,0.14))',
              border: '2px solid rgba(255,255,255,0.18)',
            }}
          >
            {/* Liquid level tracks the model's confidence.
                Split into two compositor-only transforms instead of one animated
                `height`, which would force layout + paint 10x/sec:
                  1. the body scales from the bottom (identical gradient squash), and
                  2. the foam + fizz layer translates down to sit on the surface. */}
            <motion.div
              className="absolute inset-0"
              style={{ background: liquid, originY: 1, willChange: 'transform' }}
              animate={{ scaleY: Math.max(0.04, c) }}
              transition={{ duration: 0.15, ease: 'easeOut' }}
            />

            <motion.div
              className="absolute inset-0 overflow-hidden"
              style={{ willChange: 'transform' }}
              animate={{ y: `${100 - Math.max(4, pct)}%` }}
              transition={{ duration: 0.15, ease: 'easeOut' }}
            >
              {/* wavy surface */}
              <div
                className="absolute left-0 right-0 top-0 h-3"
                style={{ background: foam, opacity: 0.85, borderRadius: '50%', transform: 'translateY(-45%) scaleX(1.2)' }}
              />
              {/* rising bubbles inside the soda — travel on `y`, never `bottom` */}
              {visible.map((b) => (
                <motion.span
                  key={b.id}
                  className="absolute bottom-0 rounded-full"
                  style={{
                    left: `${b.x}%`,
                    width: b.size,
                    height: b.size,
                    background: 'radial-gradient(circle at 35% 30%, rgba(255,255,255,0.95), rgba(255,255,255,0.25))',
                    willChange: 'transform, opacity',
                  }}
                  initial={{ y: '6%', opacity: 0, x: 0 }}
                  animate={{ y: `-${CUP_H}px`, opacity: [0, 0.9, 0.9, 0], x: b.drift }}
                  transition={{ duration: riseSpeed, repeat: Infinity, delay: b.delay, ease: 'easeIn' }}
                />
              ))}
            </motion.div>

            {/* overflow foam when passing */}
            <AnimatePresence>
              {passing && (
                <motion.div
                  className="absolute left-0 right-0 top-0 z-10"
                  initial={{ y: -10, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  exit={{ opacity: 0 }}
                >
                  {[18, 42, 62, 82].map((x, i) => (
                    <motion.span
                      key={x}
                      className="absolute rounded-full bg-white"
                      style={{ left: `${x}%`, width: 22 - (i % 2) * 6, height: 22 - (i % 2) * 6, top: -6 }}
                      animate={{ y: [0, -6, 0] }}
                      transition={{ duration: 0.6, repeat: Infinity, delay: i * 0.08 }}
                    />
                  ))}
                </motion.div>
              )}
            </AnimatePresence>

            {/* vertical glass highlight */}
            <div
              className="pointer-events-none absolute top-2 bottom-2 left-[14%] w-3 rounded-full"
              style={{ background: 'linear-gradient(180deg, rgba(255,255,255,0.5), rgba(255,255,255,0))' }}
            />
          </div>

          {/* fizz eruption out the top when the lid pops */}
          <AnimatePresence>
            {showPass && (
              <div className="pointer-events-none absolute left-0 right-0 z-20" style={{ top: -4 }}>
                {Array.from({ length: 9 }).map((_, i) => {
                  const ang = (i / 8) * Math.PI - Math.PI / 2; // fan upward
                  return (
                    <motion.span
                      key={i}
                      className="absolute left-1/2 rounded-full"
                      style={{ width: 8 + (i % 3) * 4, height: 8 + (i % 3) * 4, background: i % 2 ? '#c9fff0' : '#ffffff' }}
                      initial={{ x: 0, y: 0, opacity: 0, scale: 0.5 }}
                      animate={{
                        x: Math.cos(ang) * 95,
                        y: -Math.abs(Math.sin(ang)) * 135 - 20,
                        opacity: [0, 1, 0],
                        scale: [0.5, 1.1, 0.5],
                      }}
                      transition={{ duration: 0.7, delay: i * 0.02, ease: 'easeOut' }}
                    />
                  );
                })}
              </div>
            )}
          </AnimatePresence>
        </motion.div>

        {/* coaster / scale platform */}
        <div
          className="absolute bottom-0 left-1/2 -translate-x-1/2 rounded-[100%]"
          style={{ width: CUP_W + 40, height: 16, background: 'linear-gradient(180deg,#d7dee7,#9aa6b6)', boxShadow: '0 6px 14px rgba(0,0,0,0.5)' }}
        />
      </div>

      {/* live percent */}
      <motion.p
        key={passing ? 'hi' : 'lo'}
        className={`font-pixel ${pctColor} mt-2 text-3xl`}
        animate={{ scale: close || active ? [1, 1.06, 1] : 1 }}
        transition={{ duration: 0.5, repeat: close || active ? Infinity : 0 }}
      >
        {pct}%
      </motion.p>

      <p className="font-pixel mt-1 h-4 text-[9px] tracking-wide text-white/50">
        {passing ? 'MATCH!' : close ? 'ALMOST — HOLD IT!' : active ? 'MAKE THE FACE →' : ''}
      </p>
    </div>
  );
}
