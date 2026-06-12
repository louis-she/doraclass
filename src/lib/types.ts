// Shared domain types for DoraEar.
// Everything the AI produces and the client renders flows through these shapes.

export type QuestionType =
  | "interval_identification"
  | "chord_identification"
  | "chord_progression";

/** A scientific-pitch note string Tone.js + VexFlow both understand, e.g. "C4", "F#3", "Bb4". */
export type Note = string;

export type Clef = "treble" | "bass";

/** Listen to two notes (low then high) and name the interval. */
export interface IntervalQuestionData {
  clef: Clef;
  /** Notes played in order, low then high. Also drawn on the staff. */
  notes: [Note, Note];
}

/** Listen to a chord (played note-by-note, low to high) and name its quality / inversion. */
export interface ChordQuestionData {
  clef: Clef;
  /** Chord tones, low to high. */
  notes: Note[];
  /** Whether this question also asks for the inversion. */
  askInversion: boolean;
}

/** Listen to a sequence of chords in a key and name the roman-numeral progression. */
export interface ProgressionQuestionData {
  clef: Clef;
  key: string; // e.g. "C major"
  /** Each chord rendered as a stack of notes, played as a block. */
  chords: Note[][];
}

export interface BaseQuestion<T extends QuestionType, D> {
  id: string;
  type: T;
  /** Short instruction shown above the answer area, localized by the AI is avoided — we localize client-side. */
  data: D;
  /** Candidate answers shown as buttons. For progressions these are per-slot option labels. */
  options: string[];
  /** Correct answer. For progressions this is an array (one label per chord slot). */
  answer: string | string[];
}

export type IntervalQuestion = BaseQuestion<
  "interval_identification",
  IntervalQuestionData
>;
export type ChordQuestion = BaseQuestion<
  "chord_identification",
  ChordQuestionData
>;
export type ProgressionQuestion = BaseQuestion<
  "chord_progression",
  ProgressionQuestionData
>;

export type Question = IntervalQuestion | ChordQuestion | ProgressionQuestion;

/** Adaptive insight returned alongside each batch of questions. */
export interface Insight {
  show: boolean;
  /** Localized-ish free text from the AI. Shown verbatim in the banner. */
  text: string;
}

/** The compound payload every AI call returns. */
export interface GenerateResponse {
  questions: Question[];
  insight: Insight;
}

/** One graded answer, persisted for the adaptive loop + history. */
export interface Attempt {
  questionId: string;
  type: QuestionType;
  /** Compact human-readable description of the prompt, e.g. "C4 -> E4". */
  questionSummary: string;
  correctAnswer: string | string[];
  userAnswer: string | string[];
  correct: boolean;
  answeredAt: number; // epoch ms
}

/** Request payload sent to /api/generate. */
export interface GenerateRequest {
  prompt: string;
  adaptiveFocus: boolean;
  /** Recent attempts (most recent last) used to adapt difficulty / focus. */
  history: Attempt[];
  locale: "en" | "zh";
}
