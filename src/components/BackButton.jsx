import { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { bubblePop } from '../lib/sounds.js';

/**
 * Shared "◀ BACK" control, parked top-left on every screen that isn't the root.
 *
 * `confirmLabel` turns it into a two-step button: the first tap swaps the label
 * and arms it for 3s, the second actually navigates. That's for exits that throw
 * work away — leaving mid-game abandons the run — without resorting to a
 * blocking window.confirm(), which would look nothing like the rest of the
 * cabinet and freezes the prediction loop while it's open.
 */
export default function BackButton({
  onBack,
  label = '◀ BACK',
  confirmLabel = null,
  // `inline` drops the absolute positioning so the button can sit inside an
  // existing bar (the Game screen's TopBar) instead of floating over it.
  inline = false,
  className = '',
}) {
  const [armed, setArmed] = useState(false);
  const timer = useRef(null);

  useEffect(() => () => clearTimeout(timer.current), []);

  const handle = () => {
    bubblePop.play();
    if (!confirmLabel || armed) {
      clearTimeout(timer.current);
      onBack?.();
      return;
    }
    setArmed(true);
    timer.current = setTimeout(() => setArmed(false), 3000);
  };

  const danger = armed && confirmLabel;

  return (
    <motion.button
      onClick={handle}
      whileTap={{ scale: 0.95 }}
      aria-label={danger ? confirmLabel : label}
      className={`font-pixel whitespace-nowrap rounded-full text-[9px] tracking-widest transition ${
        inline
          ? 'px-4 py-2'
          : 'absolute left-3 top-3 z-30 px-5 py-3 md:left-4 md:top-4'
      } ${className}`}
      style={{
        color: danger ? 'var(--coral-red)' : 'rgba(255,255,255,0.7)',
        border: `1.5px solid ${danger ? 'var(--coral-red)' : 'rgba(255,255,255,0.2)'}`,
        background: danger ? 'rgba(230,57,70,0.12)' : 'rgba(255,255,255,0.05)',
        boxShadow: danger ? '0 0 16px rgba(230,57,70,0.45)' : 'none',
      }}
    >
      {danger ? confirmLabel : label}
    </motion.button>
  );
}
