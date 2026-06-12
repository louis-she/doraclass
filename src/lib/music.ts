import type { Note } from "./types";

const NOTE_RE = /^([A-Ga-g])([#b]{0,2})(-?\d)$/;

export interface ParsedNote {
  letter: string; // lowercase a-g
  accidental: "" | "#" | "##" | "b" | "bb";
  octave: number;
}

export function parseNote(note: Note): ParsedNote | null {
  const m = NOTE_RE.exec(note.trim());
  if (!m) return null;
  return {
    letter: m[1].toLowerCase(),
    accidental: m[2] as ParsedNote["accidental"],
    octave: parseInt(m[3], 10),
  };
}

/**
 * Convert a scientific pitch note ("F#4") into the pieces VexFlow needs:
 * a key string ("f#/4") and an optional accidental glyph code.
 */
export function noteToVex(note: Note): { key: string; accidental: string | null } {
  const p = parseNote(note);
  if (!p) return { key: "c/4", accidental: null };
  const key = `${p.letter}${p.accidental}/${p.octave}`;
  return { key, accidental: p.accidental || null };
}

const SEMITONE: Record<string, number> = {
  c: 0,
  d: 2,
  e: 4,
  f: 5,
  g: 7,
  a: 9,
  b: 11,
};

/** MIDI-ish absolute semitone value, used only for ordering/validation. */
export function noteToSemitone(note: Note): number {
  const p = parseNote(note);
  if (!p) return 0;
  let v = SEMITONE[p.letter] + (p.octave + 1) * 12;
  for (const ch of p.accidental) v += ch === "#" ? 1 : -1;
  return v;
}

/** Sort notes low to high (defensive; the AI is asked to pre-sort). */
export function sortNotesAscending(notes: Note[]): Note[] {
  return [...notes].sort((a, b) => noteToSemitone(a) - noteToSemitone(b));
}

export function isValidNote(note: Note): boolean {
  return NOTE_RE.test(note.trim());
}

const INTERVAL_BY_SEMITONE: Record<number, string> = {
  1: "m2",
  2: "M2",
  3: "m3",
  4: "M3",
  5: "P4",
  6: "TT",
  7: "P5",
  8: "m6",
  9: "M6",
  10: "m7",
  11: "M7",
  12: "P8",
};

/** Recompute the interval label for two notes (low, high). Null if not in our table. */
export function intervalLabel(low: Note, high: Note): string | null {
  let diff = noteToSemitone(high) - noteToSemitone(low);
  if (diff <= 0) return null;
  while (diff > 12) diff -= 12;
  return INTERVAL_BY_SEMITONE[diff] ?? null;
}

const ROOT_POSITION_QUALITIES: { label: string; shape: number[] }[] = [
  { label: "Major", shape: [0, 4, 7] },
  { label: "Minor", shape: [0, 3, 7] },
  { label: "Diminished", shape: [0, 3, 6] },
  { label: "Augmented", shape: [0, 4, 8] },
  { label: "Dominant 7", shape: [0, 4, 7, 10] },
  { label: "Major 7", shape: [0, 4, 7, 11] },
  { label: "Minor 7", shape: [0, 3, 7, 10] },
  { label: "Half-diminished 7", shape: [0, 3, 6, 10] },
];

/**
 * Recompute a root-position chord quality from its notes (lowest = root).
 * Returns null if the shape doesn't match a known root-position quality.
 */
export function rootPositionChordQuality(notes: Note[]): string | null {
  if (notes.length < 3) return null;
  const semis = notes.map(noteToSemitone).sort((a, b) => a - b);
  const root = semis[0];
  const shape = semis.map((s) => ((s - root) % 12 + 12) % 12);
  const match = ROOT_POSITION_QUALITIES.find(
    (q) =>
      q.shape.length === shape.length &&
      q.shape.every((v, i) => v === shape[i]),
  );
  return match?.label ?? null;
}
