import { useState } from 'react';
import { motion } from 'motion/react';
import OceanScene from '../components/OceanScene.jsx';
import { useStore } from '../store.js';
import { submitScore } from '../lib/supabase.js';
import { bubblePop } from '../lib/sounds.js';

const MODE_LABEL = { speedrun: 'SPEED RUN', accuracy: 'ACCURACY', freeplay: 'FREE PLAY' };

function fmtTime(s) {
  if (!s) return '—';
  const m = Math.floor(s / 60);
  return `${m}:${(s % 60).toString().padStart(2, '0')}`;
}

export default function ScoreScreen() {
  const goTo = useStore((s) => s.goTo);
  const resetGame = useStore((s) => s.resetGame);
  const setPlayerName = useStore((s) => s.setPlayerName);
  const scores = useStore((s) => s.scores);
  const totalScore = useStore((s) => s.totalScore);
  const storedName = useStore((s) => s.playerName) || 'LEGEND';
  const mode = useStore((s) => s.gameMode);
  const pack = useStore((s) => s.selectedPack);
  const timer = useStore((s) => s.timer);

  const [name, setName] = useState(storedName);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const isFree = mode === 'freeplay';

  const submit = async () => {
    if (submitting) return;
    const finalName = name.trim().toUpperCase() || 'LEGEND';
    bubblePop.play();
    setSubmitting(true);
    setPlayerName(finalName); // persist edited name to the store
    await submitScore(
      finalName,
      totalScore,
      mode,
      mode === 'speedrun' ? timer : null,
      pack
    );
    setSubmitted(true);
    setTimeout(() => goTo('leaderboard'), 400);
  };

  const again = () => {
    bubblePop.play();
    resetGame();
    goTo('modeSelect');
  };

  return (
    <div className="relative flex h-full w-full items-center justify-center">
      <OceanScene bubbleCount={20} fishRows={2} jellies={2} />

      <div className="relative z-10 flex flex-col items-center px-4">
        {/* Receipt */}
        <motion.div
          initial={{ y: 40, opacity: 0, rotate: -1 }}
          animate={{ y: 0, opacity: 1, rotate: 0 }}
          transition={{ type: 'spring', stiffness: 120, damping: 15 }}
          className="relative w-[min(420px,90vw)] px-8 py-8 text-[#2a2118]"
          style={{
            background: '#fdf6e3',
            fontFamily: "'Press Start 2P', monospace",
            boxShadow: '0 20px 50px rgba(0,0,0,0.6)',
            // torn zigzag top & bottom
            clipPath:
              'polygon(0% 3%, 4% 0%, 8% 3%, 12% 0%, 16% 3%, 20% 0%, 24% 3%, 28% 0%, 32% 3%, 36% 0%, 40% 3%, 44% 0%, 48% 3%, 52% 0%, 56% 3%, 60% 0%, 64% 3%, 68% 0%, 72% 3%, 76% 0%, 80% 3%, 84% 0%, 88% 3%, 92% 0%, 96% 3%, 100% 0%, 100% 97%, 96% 100%, 92% 97%, 88% 100%, 84% 97%, 80% 100%, 76% 97%, 72% 100%, 68% 97%, 64% 100%, 60% 97%, 56% 100%, 52% 97%, 48% 100%, 44% 97%, 40% 100%, 36% 97%, 32% 100%, 28% 97%, 24% 100%, 20% 97%, 16% 100%, 12% 97%, 8% 100%, 4% 97%, 0% 100%)',
          }}
        >
          <h2 className="text-center text-lg text-[#c0392b]">★ KRUSTY KRAB ★</h2>
          <p className="mt-3 text-center text-[7px] tracking-wider text-[#8a7a5c]">
            MEME MACHINE 3000 · ORDER RECEIPT
          </p>

          <div className="my-4 border-t border-dashed border-[#c9b997]" />

          {/* Editable player name */}
          <div className="mb-2 flex items-center justify-between gap-3 text-[9px]">
            <span>PLAYER</span>
            <span className="flex items-center gap-1">
              <span className="text-[#c0392b]">✎</span>
              <input
                value={name}
                onChange={(e) => setName(e.target.value.slice(0, 14))}
                disabled={submitted}
                spellCheck={false}
                aria-label="Player name"
                className="w-[130px] bg-transparent text-right text-[9px] uppercase tracking-wide text-[#2a2118] outline-none"
                style={{
                  fontFamily: "'Press Start 2P', monospace",
                  borderBottom: '2px dashed #c9a24a',
                }}
              />
            </span>
          </div>
          <Row label="MODE" value={MODE_LABEL[mode] || '—'} />
          <Row label="TIME" value={mode === 'speedrun' ? fmtTime(timer) : '—'} />

          <div className="my-4 border-t border-dashed border-[#c9b997]" />

          {scores.length === 0 && (
            <p className="text-center text-[8px] text-[#8a7a5c]">NO MEMES MATCHED YET</p>
          )}
          {scores.map((s, i) => (
            <div key={i} className="mb-2 flex items-center justify-between text-[9px]">
              <span className="flex items-center gap-2">
                <span>{s.passed ? '✅' : '❌'}</span>
                <span className="uppercase">{s.expression}</span>
              </span>
              <span>{Math.round(s.confidence * 100)}%</span>
            </div>
          ))}

          <div className="my-3 border-t-2 border-[#2a2118]" />

          <div className="flex items-center justify-between">
            <span className="text-base">TOTAL</span>
            <span className="text-2xl text-[#c0392b]">{totalScore}/10</span>
          </div>

          <div className="mt-4 text-center text-xl">🍔🍔🍔</div>
          <p className="mt-3 text-center text-[7px] tracking-wider text-[#8a7a5c]">
            THANK YOU · COME AGAIN · AAARGH
          </p>
        </motion.div>

        {/* Actions */}
        <div className="mt-7 flex flex-wrap items-center justify-center gap-4">
          <button
            onClick={submit}
            disabled={submitting || submitted}
            className="pill pill-red px-8 py-4 text-lg"
          >
            {submitted
              ? 'SUBMITTED ✓'
              : submitting
                ? 'SUBMITTING...'
                : isFree
                  ? 'WATCH THE LEADERBOARD ▶'
                  : 'SUBMIT TO LEADERBOARD ▶'}
          </button>
          <button onClick={again} className="pill pill-green px-8 py-4 text-lg">
            ↻ AGAIN
          </button>
        </div>
      </div>
    </div>
  );
}

function Row({ label, value }) {
  return (
    <div className="mb-2 flex items-center justify-between text-[9px]">
      <span>{label}</span>
      <span>{value}</span>
    </div>
  );
}
