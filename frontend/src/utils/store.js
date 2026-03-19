import { create } from 'zustand';
import { persist } from 'zustand/middleware';

// ─── Auth Store ────────────────────────────────────────────────────────────
export const useAuthStore = create(
  persist(
    (set) => ({
      user:  null,
      token: null,
      isAuthenticated: false,

      setAuth: (user, token) => {
        localStorage.setItem('mbie_token', token);
        set({ user, token, isAuthenticated: true });
      },

      logout: () => {
        localStorage.removeItem('mbie_token');
        set({ user: null, token: null, isAuthenticated: false });
      },

      updateUser: (updates) => set((s) => ({ user: { ...s.user, ...updates } })),
    }),
    { name: 'mbie-auth', partialize: (s) => ({ user: s.user, token: s.token, isAuthenticated: s.isAuthenticated }) }
  )
);

// ─── Session Store ─────────────────────────────────────────────────────────
export const useSessionStore = create((set, get) => ({
  activeSession:    null,
  sessionTimer:     0,
  timerInterval:    null,

  // Live signals — updated via WebSocket
  signals: {
    vocalConfidence:  0,
    eyeContact:       0,
    stressLevel:      0,
    authenticityIndex: 0,
    wpm:              0,
    fillerRate:       0,
    dominantEmotion:  'neutral',
    emotionBreakdown: {},
    blinkRate:        0,
  },

  // Signal time-series for charts
  signalHistory: [],

  // Current transcript buffer
  liveTranscript: '',
  partialTranscript: '',

  // Active question index
  activeQuestionIdx: 0,

  setActiveSession: (session) => set({ activeSession: session }),

  startTimer: () => {
    const interval = setInterval(() => {
      set((s) => ({ sessionTimer: s.sessionTimer + 1 }));
    }, 1000);
    set({ timerInterval: interval });
  },

  stopTimer: () => {
    const { timerInterval } = get();
    if (timerInterval) clearInterval(timerInterval);
    set({ timerInterval: null });
  },

  resetTimer: () => set({ sessionTimer: 0 }),

  updateSignals: (newSignals) =>
    set((s) => {
      const merged = { ...s.signals, ...newSignals };
      const now    = Date.now();
      const slice  = { ...merged, ts: now };
      const history = [...s.signalHistory, slice].slice(-120); // keep last 120 snapshots
      return { signals: merged, signalHistory: history };
    }),

  setLiveTranscript:    (text) => set({ liveTranscript: text }),
  setPartialTranscript: (text) => set({ partialTranscript: text }),
  appendTranscript:     (chunk) => set((s) => ({ liveTranscript: s.liveTranscript + chunk })),

  setActiveQuestion: (idx) => set({ activeQuestionIdx: idx }),

  reset: () => {
    const { timerInterval } = get();
    if (timerInterval) clearInterval(timerInterval);
    set({
      activeSession:    null,
      sessionTimer:     0,
      timerInterval:    null,
      signals:          { vocalConfidence:0, eyeContact:0, stressLevel:0, authenticityIndex:0, wpm:0, fillerRate:0, dominantEmotion:'neutral', emotionBreakdown:{}, blinkRate:0 },
      signalHistory:    [],
      liveTranscript:   '',
      partialTranscript:'',
      activeQuestionIdx:0,
    });
  },
}));

// ─── UI Store ──────────────────────────────────────────────────────────────
export const useUIStore = create((set) => ({
  sidebarOpen:  true,
  theme:        'dark',
  notifications: [],

  toggleSidebar: () => set((s) => ({ sidebarOpen: !s.sidebarOpen })),

  addNotification: (msg, type = 'info') =>
    set((s) => ({
      notifications: [...s.notifications, { id: Date.now(), msg, type }],
    })),

  removeNotification: (id) =>
    set((s) => ({
      notifications: s.notifications.filter((n) => n.id !== id),
    })),
}));
