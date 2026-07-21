import { memo } from 'react';
import { motion } from 'motion/react';

const MODE_META = {
  speedrun: { icon: '⚡', label: 'SPEED', color: '#00b4d8' },
  accuracy: { icon: '🎯', label: 'ACCURACY', color: '#e63946' },
  freeplay: { icon: '🐟', label: 'FREE', color: '#06d6a0' },
};

function fmtTime(s) {
  const m = Math.floor(s / 60);
  const sec = s % 60;
  return `${m}:${sec.toString().padStart(2, '0')}`;
}

function TopBar({ mode, passedCount = 0, total = 5, timer = 0, onLeaderboard }) {
  const meta = MODE_META[mode] || MODE_META.freeplay;

  return (
    <div className="metal-panel relative z-10 flex items-center justify-between px-5 py-3">
      <span className="bolt" style={{ top: 6, left: 6 }} />
      <span className="bolt" style={{ top: 6, right: 6 }} />
      <span className="bolt" style={{ bottom: 6, left: 6 }} />
      <span className="bolt" style={{ bottom: 6, right: 6 }} />

      {/* Mode badge */}
      <div className="flex items-center gap-3">
        <div
          className="flex items-center gap-2 rounded-full px-4 py-1.5"
          style={{
            background: `${meta.color}22`,
            border: `2px solid ${meta.color}`,
            boxShadow: `0 0 14px ${meta.color}66`,
          }}
        >
          <span className="text-lg">{meta.icon}</span>
          <span className="font-pixel text-[10px]" style={{ color: meta.color }}>
            {meta.label}
          </span>
        </div>
        {mode === 'speedrun' && (
          <span className="font-pixel text-[11px] text-[var(--patty-gold)]">⏱ {fmtTime(timer)}</span>
        )}
      </div>

      {/* Progress dots */}
      <div className="flex items-center gap-3">
        {Array.from({ length: total }).map((_, i) => {
          const filled = i < passedCount;
          return (
            <motion.span
              key={i}
              className="grid h-6 w-6 place-items-center rounded-full"
              animate={filled ? { scale: [1, 1.3, 1] } : {}}
              transition={{ duration: 0.4 }}
              style={{
                border: `2px solid ${filled ? 'var(--patty-gold)' : 'rgba(255,255,255,0.25)'}`,
                background: filled
                  ? 'radial-gradient(circle at 40% 35%, #ffe488, #f4c430)'
                  : 'rgba(255,255,255,0.04)',
                boxShadow: filled ? '0 0 12px rgba(244,196,48,0.8)' : 'none',
              }}
            />
          );
        })}
      </div>

      {/* Leaderboard */}
      <button
        onClick={onLeaderboard}
        className="grid h-10 w-10 place-items-center rounded-xl text-xl transition hover:scale-110"
        style={{
          background: 'rgba(230,57,70,0.15)',
          border: '2px solid var(--coral-red)',
          boxShadow: '0 0 14px rgba(230,57,70,0.5)',
        }}
        title="Hall of Memes"
      >
        🤖
      </button>
    </div>
  );
}

export default memo(TopBar);
