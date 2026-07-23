import { memo } from 'react';
import Webcam from 'react-webcam';
import Panel from './Panel.jsx';

const videoConstraints = {
  width: 640,
  height: 480,
  facingMode: 'user',
};

/**
 * Left column, built as a twin of SlotMachine: same panel width, a square
 * camera window (matching the reel), then the player name, score and a bar —
 * so the two side panels line up in size and position.
 *
 * Memoised: all its props are stable (module-level videoConstraints, useCallback'd
 * handlers), so the <Webcam> element is never re-reconciled by unrelated state and
 * the video stays a stable ref for the prediction loop.
 */
function WebcamPanel({
  webcamRef,
  enabled,
  attempt = 0,
  onEnable,
  onUserMedia,
  onUserMediaError,
  name = 'LEGEND',
  matched = 0,
  total = 5,
  className = '',
}) {
  return (
    <div className={`flex flex-col items-center ${className}`}>
      <Panel className="relative w-full max-w-[420px] p-4">
        <p className="font-pixel mb-3 text-center text-[10px] tracking-widest text-[var(--teal-glow)]">
          MEME-CAM
        </p>

        {/* Square camera window — same footprint as the slot reel */}
        <div
          className="relative mx-auto grid aspect-square w-[86%] place-items-center overflow-hidden rounded-xl bg-[#0a1a10]"
          style={{
            border: '4px solid var(--teal-glow)',
            boxShadow: '0 0 22px rgba(0,180,216,0.45), inset 0 0 30px rgba(0,0,0,0.9)',
          }}
        >
          {enabled ? (
            <Webcam
              key={attempt}
              ref={webcamRef}
              audio={false}
              mirrored={false}
              screenshotFormat="image/jpeg"
              videoConstraints={videoConstraints}
              onUserMedia={onUserMedia}
              onUserMediaError={onUserMediaError}
              className="h-full w-full object-cover"
              style={{ transform: 'scaleX(-1)' }}
            />
          ) : (
            <div className="flex h-full w-full flex-col items-center justify-center gap-4 text-center">
              <span className="text-4xl">📷</span>
              <p className="font-bubble glow-green text-lg leading-tight">
                TAP TO ENABLE
                <br />
                MEME-CAM
              </p>
              <button onClick={onEnable} className="pill pill-green px-7 py-2.5 text-base">
                ENABLE
              </button>
            </div>
          )}
        </div>

        {/* Player name (mirrors the slot's expression name) */}
        <p className="font-bubble glow-yellow mt-4 text-center text-3xl uppercase">{name}</p>
        <p className="font-pixel mt-1 text-center text-[10px] text-white/60">
          MATCHED: {matched}/{total}
        </p>

        {/* Progress bar (mirrors the slot's confidence bar) */}
        <div className="mx-auto mt-3 h-3 w-[86%] overflow-hidden rounded-full bg-black/60">
          <div
            className="h-full w-full origin-left rounded-full"
            style={{
              transform: `scaleX(${Math.max(0, Math.min(1, matched / total))})`,
              transition: 'transform 300ms ease',
              background: 'linear-gradient(90deg, #00b4d8, #f4c430)',
            }}
          />
        </div>
      </Panel>
    </div>
  );
}

export default memo(WebcamPanel);
