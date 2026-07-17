import { motion, AnimatePresence } from 'motion/react';

/**
 * Center column confidence meter (screenshot version): a Krabby Patty that
 * builds layer-by-layer as confidence rises, sitting on a scale platform, with
 * a live %, a red HOLD TO MATCH pill, and a vertical thermometer that tracks
 * confidence. At 90%+ the burger slams together, glows gold and celebrates.
 */

const layer = (c, threshold) => c >= threshold;

function Layer({ show, children, delay = 0 }) {
  return (
    <AnimatePresence>
      {show && (
        <motion.div
          initial={{ scale: 0.2, y: -14, opacity: 0 }}
          animate={{ scale: 1, y: 0, opacity: 1 }}
          exit={{ scale: 0.2, opacity: 0 }}
          transition={{ type: 'spring', stiffness: 500, damping: 14, delay }}
          className="relative"
        >
          {children}
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export default function KrabbyPattyMeter({
  confidence = 0,
  isHolding = false,
  showPass = false,
  holdStart,
  holdEnd,
  disabled = false,
  className = '',
}) {
  const pct = Math.round(confidence * 100);
  const hasPatty = layer(confidence, 0.18);
  const hasCheese = layer(confidence, 0.36);
  const hasVeg = layer(confidence, 0.54);
  const topBun = layer(confidence, 0.72);
  const slam = layer(confidence, 0.9);

  const pctColor =
    confidence >= 0.9 ? 'glow-green' : confidence >= 0.5 ? 'glow-yellow' : 'glow-red';

  return (
    <div className={`relative flex flex-col items-center justify-center ${className}`}>
      <p className="font-pixel mb-3 text-center text-[11px] tracking-widest text-[var(--patty-gold)]">
        CONFIDENCE METER
      </p>

      <div className="relative flex items-center gap-6">
        {/* Burger stack on scale */}
        <div className="relative flex h-[280px] w-[240px] flex-col items-center justify-end">
          {/* gold celebration glow */}
          <AnimatePresence>
            {showPass && (
              <motion.div
                initial={{ opacity: 0, scale: 0.6 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0 }}
                className="pointer-events-none absolute inset-0 z-20 grid place-items-center"
              >
                <div
                  className="absolute inset-0 rounded-full"
                  style={{
                    background:
                      'radial-gradient(circle, rgba(244,196,48,0.5) 0%, transparent 65%)',
                  }}
                />
                <motion.p
                  initial={{ scale: 0.4, rotate: -8 }}
                  animate={{ scale: [0.4, 1.2, 1], rotate: 0 }}
                  transition={{ duration: 0.5, ease: 'backOut' }}
                  className="font-bubble glow-yellow relative text-4xl"
                >
                  NICE ONE! +2
                </motion.p>
              </motion.div>
            )}
          </AnimatePresence>

          <motion.div
            className="relative flex flex-col items-center"
            animate={
              slam
                ? { scale: [1, 1.12, 1], filter: 'drop-shadow(0 0 20px rgba(244,196,48,0.9))' }
                : { scale: 1, filter: 'drop-shadow(0 0 0 rgba(0,0,0,0))' }
            }
            transition={{ duration: 0.4 }}
          >
            {/* Top bun */}
            <Layer show={topBun}>
              <motion.div
                animate={topBun && !slam ? { y: [-6, 2, -6] } : { y: 0 }}
                transition={{ duration: 0.35, repeat: topBun && !slam ? Infinity : 0 }}
                className="relative -mb-2 h-12 w-[150px] rounded-t-[80px]"
                style={{
                  background: 'linear-gradient(180deg, #f0b866 0%, #dc9a48 100%)',
                  boxShadow: 'inset 0 4px 6px rgba(255,255,255,0.35)',
                }}
              >
                {/* sesame */}
                {[30, 60, 90, 120].map((x, i) => (
                  <span
                    key={i}
                    className="absolute h-1.5 w-2.5 rounded-full bg-[#fff6df]"
                    style={{ left: x, top: 8 + (i % 2) * 6, transform: 'rotate(20deg)' }}
                  />
                ))}
              </motion.div>
            </Layer>

            {/* Veg (lettuce + tomato) */}
            <Layer show={hasVeg}>
              <div className="-mb-1 h-3 w-[164px] rounded-full bg-[#6cc24a]" />
              <div className="-mb-2 h-4 w-[150px] rounded-md bg-[#e0433f]" />
            </Layer>

            {/* Cheese */}
            <Layer show={hasCheese}>
              <div
                className="-mb-2 h-4 w-[158px]"
                style={{
                  background: '#f4c430',
                  clipPath:
                    'polygon(0 0,100% 0,100% 55%,88% 100%,72% 55%,55% 100%,38% 55%,22% 100%,8% 55%,0 60%)',
                }}
              />
            </Layer>

            {/* Patty */}
            <Layer show={hasPatty}>
              <div className="-mb-1 h-6 w-[152px] rounded-md bg-[#5a3620]" />
            </Layer>

            {/* Bottom bun (always) */}
            <div
              className="h-8 w-[148px] rounded-b-[40px]"
              style={{
                background: 'linear-gradient(180deg, #e0a458 0%, #c8863c 100%)',
                boxShadow: 'inset 0 -3px 6px rgba(0,0,0,0.25)',
              }}
            />
          </motion.div>

          {/* Scale platform */}
          <div
            className="mt-2 h-4 w-[220px] rounded-[100%]"
            style={{
              background: 'linear-gradient(180deg, #d7dee7, #9aa6b6)',
              boxShadow: '0 6px 14px rgba(0,0,0,0.5)',
            }}
          />
          <div className="h-6 w-2 bg-[#6c7789]" />
        </div>

        {/* Thermometer */}
        <div className="relative flex h-[240px] flex-col items-center">
          <div
            className="relative h-full w-4 overflow-hidden rounded-full"
            style={{ background: 'rgba(255,255,255,0.08)', border: '2px solid #46586f' }}
          >
            <motion.div
              className="absolute bottom-0 left-0 right-0 rounded-full"
              animate={{ height: `${Math.max(6, pct)}%` }}
              transition={{ type: 'spring', stiffness: 120, damping: 18 }}
              style={{ background: 'linear-gradient(180deg, #ff5a67, #e63946)' }}
            />
          </div>
          <div
            className="-mt-1 h-7 w-7 rounded-full"
            style={{
              background: 'radial-gradient(circle at 35% 30%, #ff8a94, #e63946)',
              boxShadow: '0 0 12px rgba(230,57,70,0.8)',
            }}
          />
        </div>
      </div>

      {/* Percent */}
      <motion.p
        key={pct >= 90 ? 'hi' : 'lo'}
        className={`font-pixel ${pctColor} mt-3 text-3xl`}
        animate={{ scale: isHolding ? [1, 1.06, 1] : 1 }}
        transition={{ duration: 0.5, repeat: isHolding ? Infinity : 0 }}
      >
        {pct}%
      </motion.p>

      {/* Hold to match */}
      <button
        disabled={disabled}
        onPointerDown={(e) => {
          e.preventDefault();
          holdStart?.();
        }}
        onPointerUp={holdEnd}
        onPointerLeave={() => isHolding && holdEnd?.()}
        onPointerCancel={holdEnd}
        className={`pill pill-red mt-4 select-none px-8 py-3 text-lg ${
          isHolding ? 'brightness-110' : ''
        }`}
        style={isHolding ? { boxShadow: '0 0 34px rgba(230,57,70,0.9)' } : undefined}
      >
        🫧 HOLD TO MATCH
      </button>
    </div>
  );
}
