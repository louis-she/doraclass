import { create, type StoreApi } from "zustand";
import {
  CHECKPOINT_INTERVAL,
  HISTORY_WINDOW,
} from "./constants";
import { callGenerate, isAnswerCorrect, summarizeQuestion } from "./api";
import { createSession, recordAttempt, updateSessionFocus } from "./firestore";
import type { Attempt, Insight, Question } from "./types";
import type { Locale } from "./i18n/dictionaries";

export type PracticeStatus = "idle" | "loading" | "active" | "error";

export interface AnswerRecord {
  userAnswer: string | string[];
  correct: boolean;
}

interface StartParams {
  prompt: string;
  locale: Locale;
  uid: string | null;
}

interface PracticeState {
  status: PracticeStatus;
  prompt: string;
  locale: Locale;
  uid: string | null;
  sessionId: string | null;

  adaptiveFocus: boolean;

  questions: Question[];
  currentIndex: number;
  results: Record<string, AnswerRecord>;
  attempts: Attempt[];

  insight: Insight | null;
  insightDismissedNote: boolean;
  regenerating: boolean;
  error: string | null;

  start: (p: StartParams) => Promise<void>;
  retry: () => Promise<void>;
  submitAnswer: (answer: string | string[]) => void;
  next: () => void;
  dismissInsight: () => void;
  reset: () => void;
}

const initialState = {
  status: "idle" as PracticeStatus,
  prompt: "",
  locale: "en" as Locale,
  uid: null as string | null,
  sessionId: null as string | null,
  adaptiveFocus: true,
  questions: [] as Question[],
  currentIndex: 0,
  results: {} as Record<string, AnswerRecord>,
  attempts: [] as Attempt[],
  insight: null as Insight | null,
  insightDismissedNote: false,
  regenerating: false,
  error: null as string | null,
};

export const usePracticeStore = create<PracticeState>((set, get) => ({
  ...initialState,

  async start({ prompt, locale, uid }) {
    set({
      ...initialState,
      status: "loading",
      prompt,
      locale,
      uid,
    });
    try {
      const res = await callGenerate({
        prompt,
        adaptiveFocus: true,
        history: [],
        locale,
      });
      // First batch never shows an insight (no history yet).
      set({
        status: "active",
        questions: res.questions,
        currentIndex: 0,
      });
      if (uid) {
        const sessionId = await createSession(uid, prompt, true);
        set({ sessionId });
      }
    } catch (e) {
      set({
        status: "error",
        error: e instanceof Error ? e.message : "Failed to generate questions.",
      });
    }
  },

  async retry() {
    const { prompt, locale, uid } = get();
    await get().start({ prompt, locale, uid });
  },

  submitAnswer(answer) {
    const { questions, currentIndex, results, attempts } = get();
    const q = questions[currentIndex];
    if (!q || results[q.id]) return;

    const correct = isAnswerCorrect(q, answer);
    const attempt: Attempt = {
      questionId: q.id,
      type: q.type,
      questionSummary: summarizeQuestion(q),
      correctAnswer: q.answer,
      userAnswer: answer,
      correct,
      answeredAt: Date.now(),
    };

    const nextAttempts = [...attempts, attempt];
    set({
      results: { ...results, [q.id]: { userAnswer: answer, correct } },
      attempts: nextAttempts,
    });

    const { uid, sessionId } = get();
    if (uid && sessionId) void recordAttempt(uid, sessionId, attempt);

    // Checkpoint: every Nth answered question, kick a background regeneration.
    if (nextAttempts.length % CHECKPOINT_INTERVAL === 0 && !get().regenerating) {
      void get_regenerate(set, get);
    }
  },

  next() {
    const { currentIndex, questions } = get();
    if (currentIndex < questions.length - 1) {
      set({ currentIndex: currentIndex + 1 });
    } else {
      // Reached the end of the queue; advance the pointer so the UI can show a
      // "loading more" state, and ensure a regeneration is in flight.
      set({ currentIndex: currentIndex + 1 });
      if (!get().regenerating) void get_regenerate(set, get);
    }
  },

  dismissInsight() {
    const { uid, sessionId } = get();
    set({ adaptiveFocus: false, insight: null, insightDismissedNote: true });
    if (uid && sessionId) void updateSessionFocus(uid, sessionId, false);
    setTimeout(() => set({ insightDismissedNote: false }), 4000);
  },

  reset() {
    set({ ...initialState });
  },
}));

/**
 * Background regeneration. Produces a fresh batch and swaps in the questions
 * that haven't been started yet — never touching the current question.
 */
async function get_regenerate(
  set: StoreApi<PracticeState>["setState"],
  get: StoreApi<PracticeState>["getState"],
) {
  const { prompt, adaptiveFocus, attempts, locale, regenerating } = get();
  if (regenerating) return;
  set({ regenerating: true });
  try {
    const res = await callGenerate({
      prompt,
      adaptiveFocus,
      history: attempts.slice(-HISTORY_WINDOW),
      locale,
    });

    const state = get();
    // Keep the current question (and everything before it); replace the rest.
    const keepUpTo = Math.min(state.currentIndex, state.questions.length - 1);
    const kept = state.questions.slice(0, keepUpTo + 1);
    const merged = [...kept, ...res.questions];

    const patch: Partial<PracticeState> = {
      questions: merged,
      regenerating: false,
    };
    // Only surface an insight when adaptive focus is still on.
    if (state.adaptiveFocus && res.insight.show) {
      patch.insight = res.insight;
    }
    set(patch);
  } catch {
    // Don't disrupt the user's flow on a failed background refresh.
    set({ regenerating: false });
  }
}
