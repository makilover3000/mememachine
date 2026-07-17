import { useEffect } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { useStore } from './store.js';
import { unlockAudio } from './lib/sounds.js';

import Landing from './screens/Landing.jsx';
import PackSelect from './screens/PackSelect.jsx';
import Churner from './screens/Churner.jsx';
import ModeSelect from './screens/ModeSelect.jsx';
import Game from './screens/Game.jsx';
import ScoreScreen from './screens/ScoreScreen.jsx';
import Leaderboard from './screens/Leaderboard.jsx';

const SCREENS = {
  landing: Landing,
  packSelect: PackSelect,
  churner: Churner,
  modeSelect: ModeSelect,
  game: Game,
  score: ScoreScreen,
  leaderboard: Leaderboard,
};

// Arcade-style transition: quick fade + slight scale/slide. Exit faster than enter.
const variants = {
  initial: { opacity: 0, scale: 0.98, y: 16 },
  animate: {
    opacity: 1,
    scale: 1,
    y: 0,
    transition: { duration: 0.35, ease: [0.22, 1, 0.36, 1] },
  },
  exit: {
    opacity: 0,
    scale: 1.02,
    y: -12,
    transition: { duration: 0.2, ease: 'easeIn' },
  },
};

export default function App() {
  const currentScreen = useStore((s) => s.currentScreen);
  const Screen = SCREENS[currentScreen] || Landing;

  // Unlock audio on the first user gesture anywhere.
  useEffect(() => {
    const handler = () => unlockAudio();
    window.addEventListener('pointerdown', handler, { once: true });
    window.addEventListener('keydown', handler, { once: true });
    return () => {
      window.removeEventListener('pointerdown', handler);
      window.removeEventListener('keydown', handler);
    };
  }, []);

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-[var(--ocean-deep)]">
      <AnimatePresence mode="wait">
        <motion.div
          key={currentScreen}
          variants={variants}
          initial="initial"
          animate="animate"
          exit="exit"
          className="absolute inset-0"
        >
          <Screen />
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
