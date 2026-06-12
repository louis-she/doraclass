import {
  intervalLabel,
  isValidNote,
  rootPositionChordQuality,
  sortNotesAscending,
} from "./music";
import type {
  GenerateResponse,
  Insight,
  Question,
  QuestionType,
} from "./types";

const TYPES: QuestionType[] = [
  "interval_identification",
  "chord_identification",
  "chord_progression",
];

function asStringArray(v: unknown): string[] | null {
  if (!Array.isArray(v)) return null;
  if (!v.every((x) => typeof x === "string")) return null;
  return v as string[];
}

function validateQuestion(raw: unknown, index: number): Question | null {
  if (!raw || typeof raw !== "object") return null;
  const q = raw as Record<string, unknown>;
  const type = q.type as QuestionType;
  if (!TYPES.includes(type)) return null;

  const options = asStringArray(q.options);
  if (!options || options.length < 2) return null;

  const data = q.data as Record<string, unknown> | undefined;
  if (!data) return null;
  const clef = data.clef === "bass" ? "bass" : "treble";
  const id =
    typeof q.id === "string" && q.id.trim() ? q.id.trim() : `q-${index}-${Date.now()}`;

  if (type === "interval_identification") {
    const notes = asStringArray(data.notes);
    if (!notes || notes.length !== 2 || !notes.every(isValidNote)) return null;
    let answer = typeof q.answer === "string" ? q.answer : null;
    if (!answer || !options.includes(answer)) return null;
    const sorted = sortNotesAscending(notes) as [string, string];
    // Trust math over the model: correct the label if we can compute it.
    const computed = intervalLabel(sorted[0], sorted[1]);
    if (computed && options.includes(computed)) answer = computed;
    return {
      id,
      type,
      data: { clef, notes: sorted },
      options,
      answer,
    };
  }

  if (type === "chord_identification") {
    const notes = asStringArray(data.notes);
    if (!notes || notes.length < 3 || notes.length > 4 || !notes.every(isValidNote))
      return null;
    let answer = typeof q.answer === "string" ? q.answer : null;
    if (!answer || !options.includes(answer)) return null;
    const askInversion = Boolean(data.askInversion);
    const sortedNotes = sortNotesAscending(notes);
    // For root-position quality questions, recompute and correct the label.
    if (!askInversion) {
      const computed = rootPositionChordQuality(sortedNotes);
      if (computed && options.includes(computed)) answer = computed;
    }
    return {
      id,
      type,
      data: {
        clef,
        notes: sortedNotes,
        askInversion,
      },
      options,
      answer,
    };
  }

  // chord_progression
  const chordsRaw = data.chords;
  if (!Array.isArray(chordsRaw) || chordsRaw.length < 2 || chordsRaw.length > 4)
    return null;
  const chords: string[][] = [];
  for (const c of chordsRaw) {
    const notes = asStringArray(c);
    if (!notes || notes.length < 2 || !notes.every(isValidNote)) return null;
    chords.push(sortNotesAscending(notes));
  }
  const answer = asStringArray(q.answer);
  if (
    !answer ||
    answer.length !== chords.length ||
    !answer.every((a) => options.includes(a))
  )
    return null;
  const key = typeof data.key === "string" ? data.key : "C major";
  return {
    id,
    type,
    data: { clef, key, chords },
    options,
    answer,
  };
}

function validateInsight(raw: unknown): Insight {
  if (!raw || typeof raw !== "object") return { show: false, text: "" };
  const i = raw as Record<string, unknown>;
  const text = typeof i.text === "string" ? i.text : "";
  const show = Boolean(i.show) && text.trim().length > 0;
  return { show, text };
}

/** Parse + sanitize the raw model JSON into a safe GenerateResponse. */
export function parseGenerateResponse(rawJson: unknown): GenerateResponse {
  const obj = (rawJson ?? {}) as Record<string, unknown>;
  const rawQuestions = Array.isArray(obj.questions) ? obj.questions : [];
  const questions: Question[] = [];
  const seen = new Set<string>();
  rawQuestions.forEach((rq, idx) => {
    const q = validateQuestion(rq, idx);
    if (!q) return;
    let id = q.id;
    while (seen.has(id)) id = `${id}-${idx}`;
    seen.add(id);
    questions.push({ ...q, id } as Question);
  });
  return { questions, insight: validateInsight(obj.insight) };
}
