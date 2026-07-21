import { create } from 'zustand';

export const CLASS_NAMES = ['shocked', 'unimpressed', 'excited', 'angry', 'neutral'];

const initialGameState = {
  scores: [], // { expression, confidence, passed }
  totalScore: 0, // 0-10
  timer: 0, // seconds (speed run)
  currentExpressionIndex: 0, // 0-4
  currentMemeImage: null,
  // Live model confidence for the current expression, written 10x/sec by the
  // prediction loop. It lives here rather than in Game's state so only the two
  // components that display it (KelpColaMeter, ConfidenceBar) re-render on a
  // tick — not the whole Game tree.
  confidence: 0,
};

export const useStore = create((set, get) => ({
  // --- flow ---
  currentScreen: 'landing', // landing | packSelect | churner | modeSelect | game | score | leaderboard

  // --- selections ---
  selectedPack: null, // "monkey" | "spongebob" | "wildcard"
  playerName: '',
  gameMode: null, // "speedrun" | "accuracy" | "freeplay"

  // --- model ---
  model: null,
  classNames: CLASS_NAMES,

  // --- game ---
  ...initialGameState,

  // --- actions ---
  goTo: (screen) => set({ currentScreen: screen }),

  setPack: (pack) => set({ selectedPack: pack }),
  setPlayerName: (name) => set({ playerName: name }),
  setGameMode: (mode) => set({ gameMode: mode }),

  setModel: (model, classNames) =>
    set((s) => ({ model, classNames: classNames?.length ? classNames : s.classNames })),

  setConfidence: (c) => set({ confidence: c }),

  setCurrentMeme: (path) => set({ currentMemeImage: path }),
  setCurrentExpressionIndex: (i) => set({ currentExpressionIndex: i }),
  setTimer: (t) => set({ timer: t }),

  recordScore: (entry) =>
    set((s) => ({
      scores: [...s.scores, entry],
      totalScore: entry.passed ? s.totalScore + 2 : s.totalScore,
    })),

  // reset only the round/game state, keep model + selections
  resetGame: () => set({ ...initialGameState }),

  // full reset back to landing (keep model loaded)
  resetAll: () =>
    set({
      ...initialGameState,
      selectedPack: null,
      playerName: '',
      gameMode: null,
      currentScreen: 'landing',
    }),
}));
