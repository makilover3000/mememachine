import { useEffect, useState, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import confetti from 'canvas-confetti';
import OceanScene from '../components/OceanScene.jsx';
import { useStore } from '../store.js';
import { fetchScores, subscribeScores } from '../lib/supabase.js';
import { bubblePop, crowdCheer } from '../lib/sounds.js';

const PACK_BADGE = {
  monkey: { label: 'MONKEY', color: '#f4c430' },
  spongebob: { label: 'SPONGE', color: '#06d6a0' },
  wildcard: { label: 'WILD', color: '#b06bff' },
};

const FLOATERS = ['🍔', '🧀', '🥬', '🍅', '🥩', '🦀', '💰'];

function fmtTime(s) {
  if (!s) return '—';
  const m = Math.floor(s / 60);
  return `${m}:${(s % 60).toString().padStart(2, '0')}`;
}

// Rank by score, then break ties with the faster time.
const rankSort = (a, b) =>
  b.total_score - a.total_score || (a.time_seconds ?? Infinity) - (b.time_seconds ?? Infinity);

export default function Leaderboard() {
  const resetAll = useStore((s) => s.resetAll);
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    fetchScores(20).then((data) => {
      if (!mounted) return;
      setRows([...data].sort(rankSort));
      setLoading(false);
      crowdCheer.play();
      confetti({
        particleCount: 180,
        spread: 100,
        origin: { y: 0.35 },
        colors: ['#f4c430', '#e63946', '#06d6a0', '#00b4d8'],
      });
    });

    const unsub = subscribeScores((row) => {
      let isNew = false;
      setRows((prev) => {
        // The submitting tab both fetches the new row AND receives its INSERT event —
        // dedupe by id so a score never lands on the board twice.
        if (prev.some((r) => r.id === row.id)) return prev;
        isNew = true;
        return [...prev, row].sort(rankSort).slice(0, 20);
      });
      if (isNew) confetti({ particleCount: 60, spread: 60, origin: { y: 0.4 } });
    });

    return () => {
      mounted = false;
      unsub && unsub();
    };
  }, []);

  const home = () => {
    bubblePop.play();
    resetAll();
  };

  return (
    <div className="relative flex h-full w-full flex-col items-center justify-center">
      <OceanScene bubbleCount={22} fishRows={3} jellies={3} />

      {/* floating food */}
      {FLOATERS.map((f, i) => (
        <motion.span
          key={i}
          className="pointer-events-none absolute text-2xl md:text-3xl"
          style={{ left: `${8 + i * 12}%`, top: `${15 + (i % 3) * 22}%` }}
          animate={{ y: [0, -18, 0], rotate: [0, 12, -12, 0] }}
          transition={{ duration: 4 + i * 0.4, repeat: Infinity, ease: 'easeInOut' }}
        >
          {f}
        </motion.span>
      ))}

      <div className="relative z-10 flex w-full flex-col items-center px-4">
        <motion.h1
          initial={{ y: -18, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          className="font-bubble glow-yellow text-4xl md:text-6xl"
        >
          HALL OF MEMES
        </motion.h1>
        <p className="font-pixel mt-2 text-[9px] tracking-widest text-[var(--patty-gold)] md:text-[10px]">
          🍔 KRUSTY KRAB WALL OF FAME 🍔
        </p>

        {/* Cork board */}
        <div
          className="mt-6 w-[min(560px,92vw)] rounded-2xl p-4"
          style={{
            background: 'repeating-linear-gradient(45deg, #8a5a2b, #8a5a2b 6px, #7d5026 6px, #7d5026 12px)',
            border: '6px solid #5c3a1a',
            boxShadow: 'inset 0 0 30px rgba(0,0,0,0.5), 0 16px 40px rgba(0,0,0,0.5)',
          }}
        >
          <div className="max-h-[52vh] space-y-2 overflow-y-auto pr-1 no-scrollbar">
            <AnimatePresence>
              {rows.map((r, i) => {
                const badge = PACK_BADGE[r.pack] || { label: 'MEME', color: '#8a7a5c' };
                const top3 = i < 3;
                return (
                  <motion.div
                    key={r.id || `${r.player_name}-${i}`}
                    initial={{ x: -30, opacity: 0, rotate: -2 }}
                    animate={{ x: 0, opacity: 1, rotate: i % 2 === 0 ? -1 : 1 }}
                    transition={{ delay: Math.min(i * 0.06, 1), type: 'spring', stiffness: 140, damping: 16 }}
                    className="relative flex items-center gap-3 rounded-md px-4 py-3 text-[#2a2118]"
                    style={{ background: '#fdf6e3', fontFamily: "'Press Start 2P', monospace" }}
                  >
                    <span className="absolute -top-1 left-1/2 -translate-x-1/2 text-sm">📌</span>
                    <span className="w-7 text-[11px] text-[#c0392b]">#{i + 1}</span>
                    {top3 && <span className="text-base">👑</span>}
                    <span className="flex-1 truncate text-[11px] uppercase">{r.player_name}</span>
                    <span
                      className="rounded px-2 py-1 text-[7px] text-white"
                      style={{ background: badge.color }}
                    >
                      {badge.label}
                    </span>
                    <span className="w-12 text-right text-[9px] text-[#8a7a5c]">
                      ⏱{fmtTime(r.time_seconds)}
                    </span>
                    <span className="w-14 text-right text-lg text-[#c0392b]">{r.total_score}</span>
                  </motion.div>
                );
              })}
            </AnimatePresence>
            {loading && (
              <p className="font-pixel py-10 text-center text-[9px] tracking-widest text-[#fdf6e3]/70">
                CHECKING THE BOARD...
              </p>
            )}

            {/* Real scores only — nothing is ever seeded, so an empty table shows this. */}
            {!loading && rows.length === 0 && (
              <div
                className="relative flex flex-col items-center gap-3 rounded-md px-4 py-9 text-center text-[#2a2118]"
                style={{ background: '#fdf6e3', fontFamily: "'Press Start 2P', monospace" }}
              >
                <span className="absolute -top-1 left-1/2 -translate-x-1/2 text-sm">📌</span>
                <span className="text-3xl">🍔</span>
                <p className="text-[10px] leading-relaxed text-[#c0392b]">NO SCORES YET</p>
                <p className="text-[8px] leading-relaxed text-[#8a7a5c]">
                  BE THE FIRST TO PLAY!
                </p>
              </div>
            )}
          </div>
        </div>

        <button onClick={home} className="pill pill-blue mt-7 px-10 py-3 text-lg">
          🏠 HOME
        </button>
      </div>
    </div>
  );
}
