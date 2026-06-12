import { QUESTIONS_PER_BATCH } from "./constants";
import type { Attempt, GenerateRequest } from "./types";

const SCHEMA_DOC = `
You generate ear-training exercises. Return ONE JSON object (no markdown, no prose) with this exact shape:

{
  "questions": [ Question, ... ],   // exactly ${QUESTIONS_PER_BATCH} items
  "insight": { "show": boolean, "text": string }
}

A Question is one of three types. ALL notes use scientific pitch notation playable by Tone.js,
e.g. "C4", "F#3", "Bb4", "G5". Accidentals are "#" or "b". Keep ranges singable: C3–C6.

1) Interval identification — listen to two notes (low then high) and name the interval:
{
  "id": "string-unique",
  "type": "interval_identification",
  "data": { "clef": "treble" | "bass", "notes": ["<low>", "<high>"] },
  "options": ["m2","M2","m3","M3","P4","TT","P5","m6","M6","m7","M7","P8"],
  "answer": "<one option>"
}
Use these interval labels exactly: m2 M2 m3 M3 P4 TT(tritone) P5 m6 M6 m7 M7 P8.
"notes[0]" MUST be lower in pitch than "notes[1]". The label MUST match the real interval.

2) Chord identification — listen to a chord played low to high and name its quality (and inversion if asked):
{
  "id": "string-unique",
  "type": "chord_identification",
  "data": { "clef": "treble" | "bass", "notes": ["<low>", ...higher], "askInversion": boolean },
  "options": [...],
  "answer": "<one option>"
}
- "notes" are the chord tones sorted low to high (3 or 4 notes).
- If askInversion is false, options are qualities exactly from:
  "Major","Minor","Diminished","Augmented","Dominant 7","Major 7","Minor 7","Half-diminished 7".
- If askInversion is true, options combine quality + inversion like "Major (root)","Major (1st inv)","Minor (2nd inv)".
  Inversion is determined by which chord tone is in the bass (lowest note).

3) Chord progression — listen to a sequence of block chords in a key and label each with a roman numeral:
{
  "id": "string-unique",
  "type": "chord_progression",
  "data": { "clef": "treble" | "bass", "key": "C major", "chords": [["<low>",...],["..."], ...] },
  "options": ["I","ii","iii","IV","V","vi","vii°"],
  "answer": ["I","IV","V","I"]   // one roman numeral per chord, same length as data.chords
}
- 2 to 4 chords. Diatonic to the stated key. Roman numeral case reflects quality (uppercase major, lowercase minor, vii°).
- "answer" length MUST equal "data.chords" length and each entry MUST be in "options".

GLOBAL RULES:
- Every "answer" value (or array entry) MUST appear in that question's "options".
- Make the set musically varied unless the user asks for something specific.
- Honor the user's request: if they ask for chords, return mostly chord questions; intervals -> intervals; progressions -> progressions; "random"/"mix" -> a balanced blend.
- "id" must be unique across the batch.
`;

function summarizeHistory(history: Attempt[]): string {
  if (!history.length) return "No prior attempts yet (this is the first batch).";
  const lines = history.map(
    (a) =>
      `- ${a.type} | ${a.questionSummary} | answered: ${JSON.stringify(
        a.userAnswer,
      )} | correct: ${a.correct}`,
  );
  return lines.join("\n");
}

export function buildSystemPrompt(): string {
  return `You are DoraEar, an AI music ear-training coach. ${SCHEMA_DOC}

The "insight" object controls an optional banner shown above the questions:
- "show": whether to display a short coaching note to the user.
- "text": the note itself, written in the user's language. Keep it to one warm, specific sentence,
  e.g. naming a weakness like "C major triad" and saying you'll add more practice of that kind.
Only set "show": true when the recent history reveals a clear, specific weakness worth calling out.
Otherwise set "show": false and "text": "".`;
}

export function buildUserPrompt(req: GenerateRequest): string {
  const lang = req.locale === "zh" ? "Chinese (Simplified)" : "English";
  const adaptiveBlock = req.adaptiveFocus
    ? `ADAPTIVE FOCUS IS ON. Analyze the recent attempts below. If a specific weakness is clear
(e.g. a recurring wrong answer for a particular interval or chord quality), deliberately include
MORE questions targeting that weakness, and set "insight.show" to true with a helpful note.`
    : `ADAPTIVE FOCUS IS OFF. The user has opted out of targeted reinforcement for this session.
DO NOT bias question selection toward recent mistakes. Generate a normal, balanced set that simply
fulfills the original request. You MUST set "insight.show" to false and "insight.text" to "".`;

  return `User's original request: "${req.prompt}"

Write the "insight.text" (if any) in ${lang}.

${adaptiveBlock}

Recent attempt history (most recent last):
${summarizeHistory(req.history)}

Now produce exactly ${QUESTIONS_PER_BATCH} questions as the JSON object described. Output JSON only.`;
}
