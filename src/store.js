import { create } from 'zustand';

export const CLASS_NAMES = ['shocked', 'unimpressed', 'excited', 'angry', 'neutral'];

const initialGameState = {
  scores: [], // { expression, confidence, passed }
  finalScore: 0, // computed once at game end (no ceiling)
  timer: 0, // total seconds on the stopwatch
  currentExpressionIndex: 0, // 0-4
  currentMemeImage: null,
  // Live model confidence for the current expression, written 10x/sec by the
  // prediction loop. It lives here rather than in Game's state so only the
  // components that display it (KelpColaMeter, ConfidenceBar, MysteryPanel)
  // re-render on a tick — not the whole Game tree.
  confidence: 0,
};

export const useStore = create((set) => ({
  // --- flow ---
  currentScreen: 'landing', // landing | packSelect | churner | game | score | leaderboard

  // --- selections ---
  selectedPack: null, // "monkey" | "spongebob" | "wildcard"
  playerName: '',

  // --- model ---
  model: null,
  classNames: CLASS_NAMES,

  // --- game ---
  ...initialGameState,

  // --- actions ---
  goTo: (screen) => set({ currentScreen: screen }),

  setPack: (pack) => set({ selectedPack: pack }),
  setPlayerName: (name) => set({ playerName: name }),

  setModel: (model, classNames) =>
    set((s) => ({ model, classNames: classNames?.length ? classNames : s.classNames })),

  setConfidence: (c) => set({ confidence: c }),

  setCurrentMeme: (path) => set({ currentMemeImage: path }),
  setCurrentExpressionIndex: (i) => set({ currentExpressionIndex: i }),
  setTimer: (t) => set({ timer: t }),
  setFinalScore: (n) => set({ finalScore: n }),

  // Record one expression result. Score is no longer accumulated per pass —
  // the final score is a function of timing + accuracy computed at game end.
  recordScore: (entry) => set((s) => ({ scores: [...s.scores, entry] })),

  // reset only the round/game state, keep model + selections
  resetGame: () => set({ ...initialGameState }),

  // full reset back to landing (keep model loaded)
  resetAll: () =>
    set({
      ...initialGameState,
      selectedPack: null,
      playerName: '',
      currentScreen: 'landing',
    }),
}));
