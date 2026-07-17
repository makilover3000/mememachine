import { motion } from 'motion/react';
import OceanScene from '../components/OceanScene.jsx';
import { useStore } from '../store.js';
import { bubblePop } from '../lib/sounds.js';

export default function Landing() {
  const goTo = useStore((s) => s.goTo);
  const setPack = useStore((s) => s.setPack);
  const setGameMode = useStore((s) => s.setGameMode);
  const setPlayerName = useStore((s) => s.setPlayerName);
  const resetGame = useStore((s) => s.resetGame);

  const start = () => {
    bubblePop.play();
    goTo('packSelect');
  };

  // Jump straight into the game screen for a preview (no model needed).
  const previewGame = () => {
    bubblePop.play();
    resetGame();
    setPack('wildcard');
    setGameMode('freeplay');
    setPlayerName('PREVIEW');
    goTo('game');
  };

  return (
    <div className="relative flex h-full w-full items-center justify-center">
      <OceanScene bubbleCount={28} fishRows={4} jellies={3} />

      {/* Arcade cabinet */}
      <motion.div
        initial={{ y: 40, opacity: 0, scale: 0.9 }}
        animate={{ y: 0, opacity: 1, scale: 1 }}
        transition={{ type: 'spring', stiffness: 120, damping: 16 }}
        className="relative z-10 w-[min(760px,88vw)]"
      >
        {/* Cabinet body */}
        <div
          className="relative rounded-[36px] p-5 md:p-7"
          style={{
            background: 'linear-gradient(165deg, #223247 0%, #16202f 60%, #0e1622 100%)',
            border: '3px solid #33445e',
            boxShadow:
              'inset 0 3px 0 rgba(255,255,255,0.06), inset 0 -10px 30px rgba(0,0,0,0.6), 0 30px 60px rgba(0,0,0,0.6)',
          }}
        >
          {/* Side coin slot + crab */}
          <div
            className="absolute -right-6 top-1/3 hidden h-28 w-12 flex-col items-center justify-between rounded-2xl bg-[#141d2b] py-3 md:flex"
            style={{ boxShadow: 'inset 0 0 10px rgba(0,0,0,0.7)' }}
          >
            <span className="h-6 w-1.5 rounded-full bg-black/70" />
            <span className="text-lg">🦀</span>
          </div>

          {/* Glowing screen */}
          <div
            className="relative overflow-hidden rounded-[22px] px-6 py-10 text-center"
            style={{
              background:
                'radial-gradient(120% 120% at 50% 20%, #12233a 0%, #0a1626 70%, #06101c 100%)',
              border: '4px solid var(--patty-gold)',
              boxShadow:
                '0 0 24px rgba(244,196,48,0.55), inset 0 0 40px rgba(0,0,0,0.7), inset 0 0 12px rgba(244,196,48,0.15)',
            }}
          >
            <span className="bolt" style={{ top: 10, left: 10 }} />
            <span className="bolt" style={{ top: 10, right: 10 }} />
            <span className="bolt" style={{ bottom: 10, left: 10 }} />
            <span className="bolt" style={{ bottom: 10, right: 10 }} />

            <p className="font-pixel glow-green mb-5 text-[10px] tracking-widest md:text-xs">
              🍔 KRUSTY ARCADE PRESENTS 🍔
            </p>

            <motion.h1
              className="font-bubble glow-yellow leading-[0.86] text-6xl md:text-8xl"
              animate={{ scale: [1, 1.02, 1] }}
              transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut' }}
            >
              MEME
              <br />
              MACHINE
            </motion.h1>
            <h2 className="font-bubble glow-cyan mt-1 text-5xl md:text-7xl">3000</h2>

            <p className="font-pixel blink mt-6 text-xs text-white/40 md:text-sm">
              ▶ PRESS START ◀
            </p>
          </div>

          {/* Controls row */}
          <div className="mt-6 flex items-center justify-between gap-3">
            {/* burger coin */}
            <motion.div
              className="grid h-14 w-14 place-items-center rounded-full text-2xl"
              style={{
                background: 'radial-gradient(circle at 40% 35%, #ffe488, #f4c430 60%, #b8890f)',
                boxShadow: '0 0 18px rgba(244,196,48,0.7)',
              }}
              animate={{ rotate: [0, 8, -8, 0] }}
              transition={{ duration: 2.4, repeat: Infinity, ease: 'easeInOut' }}
            >
              🍔
            </motion.div>

            <motion.button
              onClick={start}
              whileTap={{ scale: 0.95 }}
              className="pill pill-red flex-1 max-w-[300px] py-4 text-2xl md:text-3xl"
            >
              START ▶
            </motion.button>

            <div className="w-14 text-right">
              <p className="font-pixel text-[8px] leading-[1.5] text-white/45">
                INSERT
                <br />
                SAND
                <br />
                DOLLAR
              </p>
            </div>
          </div>
        </div>

        {/* Preview shortcut */}
        <div className="mt-4 text-center">
          <button
            onClick={previewGame}
            className="font-pixel rounded-full border border-white/15 bg-white/5 px-5 py-2 text-[8px] text-white/55 transition hover:bg-white/10 hover:text-white"
          >
            👁 PREVIEW GAME (NO MODEL)
          </button>
        </div>
      </motion.div>
    </div>
  );
}
