import { useState } from 'react';
import { motion } from 'motion/react';
import OceanScene from '../components/OceanScene.jsx';
import { useStore } from '../store.js';
import { bubblePop } from '../lib/sounds.js';

const PACKS = [
  {
    id: 'monkey',
    label: 'MONKEY PACK',
    emoji: '🐵',
    accent: '#06d6a0',
    glowClass: 'glow-green',
    tint: 'rgba(6,214,160,0.10)',
  },
  {
    id: 'spongebob',
    label: 'SPONGEBOB PACK',
    emoji: '🧽',
    accent: '#f4c430',
    glowClass: 'glow-yellow',
    tint: 'rgba(244,196,48,0.14)',
  },
  {
    id: 'wildcard',
    label: 'WILD CARD',
    emoji: '❓',
    accent: '#b967ff',
    glowClass: 'glow-purple',
    tint: 'rgba(185,103,255,0.12)',
  },
];

export default function PackSelect() {
  const goTo = useStore((s) => s.goTo);
  const setPack = useStore((s) => s.setPack);
  const [selected, setSelected] = useState(null);

  const choose = (id) => {
    if (selected) return;
    bubblePop.play();
    setSelected(id);
    setPack(id);
    setTimeout(() => goTo('churner'), 550);
  };

  const back = () => {
    bubblePop.play();
    goTo('landing');
  };

  return (
    <div className="relative flex h-full w-full flex-col items-center justify-center">
      <OceanScene bubbleCount={24} fishRows={3} jellies={4} />

      <div className="relative z-10 flex flex-col items-center px-4">
        <motion.h1
          initial={{ y: -20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          className="font-bubble glow-yellow text-5xl md:text-7xl"
        >
          CHOOSE YOUR CREW
        </motion.h1>
        <p className="font-pixel glow-cyan mt-3 text-[10px] md:text-xs">
          🫧 SELECT A STICKER PACK 🫧
        </p>

        <div className="mt-10 flex flex-wrap items-center justify-center gap-6 md:gap-8">
          {PACKS.map((p, i) => {
            const isSel = selected === p.id;
            const dim = selected && !isSel;
            return (
              <motion.button
                key={p.id}
                onClick={() => choose(p.id)}
                initial={{ y: 40, opacity: 0 }}
                animate={{ y: 0, opacity: dim ? 0.35 : 1, scale: isSel ? 1.08 : 1 }}
                transition={{ delay: 0.08 * i, type: 'spring', stiffness: 140, damping: 15 }}
                whileHover={selected ? {} : { scale: 1.05, y: -6 }}
                whileTap={{ scale: 0.98 }}
                onHoverStart={() => !selected && bubblePop.play()}
                className="relative grid h-[360px] w-[220px] place-items-center rounded-[26px] md:h-[400px] md:w-[250px]"
                style={{
                  background: `linear-gradient(180deg, ${p.tint}, rgba(6,16,26,0.85))`,
                  border: `3px solid ${p.accent}`,
                  boxShadow: isSel
                    ? `0 0 50px ${p.accent}, inset 0 0 40px ${p.tint}`
                    : `0 0 22px ${p.accent}66, inset 0 0 30px ${p.tint}`,
                }}
              >
                {/* corner shell */}
                <span className="absolute left-3 top-3 text-sm opacity-70">🐚</span>
                <span className="absolute right-3 top-3 text-xs opacity-60">🫧</span>

                {/* inner vignette oval */}
                <div
                  className="absolute inset-6 rounded-[999px]"
                  style={{
                    background: 'radial-gradient(closest-side, rgba(0,0,0,0.35), transparent)',
                    boxShadow: `inset 0 0 30px ${p.accent}33`,
                  }}
                />

                <motion.span
                  className="relative text-7xl md:text-8xl"
                  style={{ filter: `drop-shadow(0 0 14px ${p.accent})` }}
                  animate={{ y: [0, -8, 0] }}
                  transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut', delay: i * 0.3 }}
                >
                  {p.emoji}
                </motion.span>

                <span
                  className={`font-bubble ${p.glowClass} absolute bottom-6 text-lg md:text-xl`}
                >
                  {p.label}
                </span>
              </motion.button>
            );
          })}
        </div>

        <p className="font-pixel mt-8 text-[9px] tracking-widest text-white/35 md:text-[10px]">
          MORE PACKS COMING SOON...
        </p>

        <button
          onClick={back}
          className="font-pixel mt-6 rounded-full border border-white/20 bg-white/5 px-6 py-3 text-[10px] text-white/70 transition hover:bg-white/10 hover:text-white"
        >
          ◀ BACK
        </button>
      </div>
    </div>
  );
}
