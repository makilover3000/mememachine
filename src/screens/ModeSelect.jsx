import { useState } from 'react';
import { motion } from 'motion/react';
import OceanScene from '../components/OceanScene.jsx';
import { useStore } from '../store.js';
import { bubblePop } from '../lib/sounds.js';

const MODES = [
  {
    id: 'speedrun',
    label: 'SPEED RUN',
    icon: '⚡',
    blurb: 'Beat the clock. Fastest to get all 5 memes wins.',
    accent: '#00b4d8',
    glowClass: 'glow-cyan',
    tint: 'rgba(0,180,216,0.12)',
  },
  {
    id: 'accuracy',
    label: 'ACCURACY',
    icon: '🎯',
    blurb: 'One shot per meme. Your confidence score gets locked in.',
    accent: '#e63946',
    glowClass: 'glow-red',
    tint: 'rgba(230,57,70,0.14)',
  },
  {
    id: 'freeplay',
    label: 'FREE PLAY',
    icon: '🐟',
    blurb: 'No pressure. Just vibes and memes.',
    accent: '#06d6a0',
    glowClass: 'glow-green',
    tint: 'rgba(6,214,160,0.12)',
  },
];

export default function ModeSelect() {
  const goTo = useStore((s) => s.goTo);
  const setGameMode = useStore((s) => s.setGameMode);
  const setPlayerName = useStore((s) => s.setPlayerName);
  const storedName = useStore((s) => s.playerName);

  const [mode, setMode] = useState(null);
  const [name, setName] = useState(storedName || '');

  const ready = mode && name.trim().length > 0;

  const pick = (id) => {
    bubblePop.play();
    setMode(id);
  };

  const start = () => {
    if (!ready) return;
    bubblePop.play();
    setGameMode(mode);
    setPlayerName(name.trim().toUpperCase());
    goTo('game');
  };

  return (
    <div className="relative flex h-full w-full flex-col items-center justify-center">
      <OceanScene bubbleCount={22} fishRows={3} jellies={3} />

      <div className="relative z-10 flex w-full flex-col items-center px-4">
        <motion.h1
          initial={{ y: -18, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          className="font-bubble glow-yellow text-4xl md:text-6xl"
        >
          SELECT YOUR BATTLE MODE
        </motion.h1>

        <div className="mt-8 flex flex-wrap items-stretch justify-center gap-5 md:gap-7">
          {MODES.map((m, i) => {
            const isSel = mode === m.id;
            return (
              <motion.button
                key={m.id}
                onClick={() => pick(m.id)}
                initial={{ y: 36, opacity: 0 }}
                animate={{ y: 0, opacity: 1, scale: isSel ? 1.05 : 1 }}
                transition={{ delay: 0.07 * i, type: 'spring', stiffness: 150, damping: 15 }}
                whileHover={{ scale: isSel ? 1.05 : 1.03, y: -4 }}
                whileTap={{ scale: 0.97 }}
                className="flex h-[230px] w-[250px] flex-col items-center justify-center gap-3 rounded-3xl px-6 text-center"
                style={{
                  background: `linear-gradient(180deg, ${m.tint}, rgba(6,16,26,0.9))`,
                  border: `3px solid ${m.accent}`,
                  boxShadow: isSel
                    ? `0 0 42px ${m.accent}, inset 0 0 34px ${m.tint}`
                    : `0 0 16px ${m.accent}55, inset 0 0 22px ${m.tint}`,
                }}
              >
                <motion.span
                  className="text-5xl"
                  style={{ filter: `drop-shadow(0 0 12px ${m.accent})` }}
                  animate={{ y: [0, -6, 0] }}
                  transition={{ duration: 2.6, repeat: Infinity, delay: i * 0.25 }}
                >
                  {m.icon}
                </motion.span>
                <span className={`font-bubble ${m.glowClass} text-2xl`}>{m.label}</span>
                <span className="font-body text-sm leading-snug text-white/70">{m.blurb}</span>
              </motion.button>
            );
          })}
        </div>

        {/* Name entry */}
        <div className="mt-8 flex flex-col items-center">
          <label className="font-pixel glow-yellow text-[10px] tracking-widest md:text-xs">
            ENTER YOUR NAME, LEGEND:
          </label>
          <input
            value={name}
            onChange={(e) => setName(e.target.value.slice(0, 14))}
            onKeyDown={(e) => e.key === 'Enter' && start()}
            placeholder="LEGEND"
            className="font-pixel mt-3 w-[280px] rounded-lg bg-black/40 px-4 py-3 text-center text-base uppercase tracking-widest text-[var(--algae-green)] outline-none"
            style={{
              border: '2px solid var(--algae-green)',
              boxShadow: '0 0 18px rgba(6,214,160,0.5), inset 0 0 12px rgba(6,214,160,0.2)',
              textShadow: '0 0 8px rgba(6,214,160,0.8)',
            }}
          />

          <motion.button
            onClick={start}
            disabled={!ready}
            animate={ready ? { scale: [1, 1.04, 1] } : { scale: 1 }}
            transition={{ duration: 1.4, repeat: ready ? Infinity : 0 }}
            className="pill pill-gold mt-5 px-10 py-3 text-lg"
          >
            {ready ? 'LET’S GO ▶' : '· SELECT A MODE TO START ·'}
          </motion.button>
        </div>
      </div>
    </div>
  );
}
