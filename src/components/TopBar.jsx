import { memo } from 'react';
import { motion } from 'motion/react';
import BackButton from './BackButton.jsx';

const PACK_META = {
  monkey: { icon: '🐵', label: 'MONKEY', color: '#f4c430' },
  spongebob: { icon: '🧽', label: 'SPONGEBOB', color: '#06d6a0' },
  wildcard: { icon: '❓', label: 'WILD CARD', color: '#b06bff' },
};

function fmtTime(s) {
  const m = Math.floor(s / 60);
  const sec = s % 60;
  return `${m}:${sec.toString().padStart(2, '0')}`;
}

function TopBar({ pack, passedCount = 0, total = 5, timer = 0, onLeaderboard, onBack }) {
  const meta = PACK_META[pack] || PACK_META.monkey;

  return (
    // Three explicit zones rather than justify-between across four children:
    // that stranded the pack badge and timer floating in open space between the
    // back button and the dots. A 1fr/auto/1fr grid keeps the progress dots
    // optically centred no matter how wide the side clusters get.
    <div className="metal-panel relative z-10 grid grid-cols-[1fr_auto_1fr] items-center gap-3 px-5 py-3">
      <span className="bolt" style={{ top: 6, left: 6 }} />
      <span className="bolt" style={{ top: 6, right: 6 }} />
      <span className="bolt" style={{ bottom: 6, left: 6 }} />
      <span className="bolt" style={{ bottom: 6, right: 6 }} />

      {/* Left: exit, then what you're playing and how long you've been at it */}
      <div className="flex min-w-0 items-center gap-3">
        {onBack && (
          <BackButton inline onBack={onBack} label="◀ MODEL" confirmLabel="QUIT RUN?" />
        )}

        <div
          className="flex shrink-0 items-center gap-2 rounded-full px-4 py-1.5"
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

        <span className="font-pixel shrink-0 text-[11px] text-[var(--patty-gold)]">
          ⏱ {fmtTime(timer)}
        </span>
      </div>

      {/* Centre: progress dots */}
      <div className="flex items-center justify-center gap-3">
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

      {/* Right: leaderboard */}
      <div className="flex items-center justify-end">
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
    </div>
  );
}

export default memo(TopBar);
