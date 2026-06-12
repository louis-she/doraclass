// Lightweight Tone.js wrapper. Tone is loaded lazily on first playback so the
// landing page stays light and audio only initializes after a user gesture
// (required by browser autoplay policies).
import type { Note } from "./types";

type ToneModule = typeof import("tone");

let tonePromise: Promise<ToneModule> | null = null;
let synth: import("tone").PolySynth | null = null;
let started = false;

async function getTone(): Promise<ToneModule> {
  if (!tonePromise) tonePromise = import("tone");
  return tonePromise;
}

async function ensureSynth() {
  const Tone = await getTone();
  if (!started) {
    await Tone.start();
    started = true;
  }
  if (!synth) {
    synth = new Tone.PolySynth(Tone.Synth, {
      oscillator: { type: "triangle" },
      envelope: { attack: 0.01, decay: 0.2, sustain: 0.5, release: 0.8 },
    }).toDestination();
    synth.volume.value = -6;
  }
  return { Tone, synth };
}

/** Play notes one after another (used for intervals and arpeggiated chords). */
export async function playSequence(notes: Note[], noteSeconds = 0.7) {
  if (!notes.length) return;
  const { Tone, synth } = await ensureSynth();
  const now = Tone.now();
  notes.forEach((n, i) => {
    synth.triggerAttackRelease(n, noteSeconds * 0.95, now + i * noteSeconds);
  });
}

/** Play all notes simultaneously (used for block chords / progressions). */
export async function playChord(notes: Note[], seconds = 1.4) {
  if (!notes.length) return;
  const { Tone, synth } = await ensureSynth();
  synth.triggerAttackRelease(notes, seconds, Tone.now());
}

/** Play a series of block chords in sequence. */
export async function playChordSequence(chords: Note[][], chordSeconds = 1.1) {
  if (!chords.length) return;
  const { Tone, synth } = await ensureSynth();
  const now = Tone.now();
  chords.forEach((chord, i) => {
    synth.triggerAttackRelease(chord, chordSeconds * 0.95, now + i * chordSeconds);
  });
}
