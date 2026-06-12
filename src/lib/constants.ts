/** How many questions the AI returns per call. */
export const QUESTIONS_PER_BATCH = 10;

/**
 * After this many answered questions we fire a background regeneration and
 * (re)evaluate whether to show an adaptive insight banner.
 */
export const CHECKPOINT_INTERVAL = 5;

/** How many recent attempts we send back to the AI to inform adaptation. */
export const HISTORY_WINDOW = 20;

export const INTERVAL_OPTIONS = [
  "m2",
  "M2",
  "m3",
  "M3",
  "P4",
  "TT",
  "P5",
  "m6",
  "M6",
  "m7",
  "M7",
  "P8",
] as const;

export const CHORD_QUALITY_OPTIONS = [
  "Major",
  "Minor",
  "Diminished",
  "Augmented",
  "Dominant 7",
  "Major 7",
  "Minor 7",
  "Half-diminished 7",
] as const;

export const ROMAN_NUMERAL_OPTIONS = [
  "I",
  "ii",
  "iii",
  "IV",
  "V",
  "vi",
  "vii°",
] as const;
