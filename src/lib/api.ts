import type { Attempt, GenerateResponse, Question } from "./types";
import type { Locale } from "./i18n/dictionaries";

export async function callGenerate(params: {
  prompt: string;
  adaptiveFocus: boolean;
  history: Attempt[];
  locale: Locale;
  signal?: AbortSignal;
}): Promise<GenerateResponse> {
  const res = await fetch("/api/generate", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      prompt: params.prompt,
      adaptiveFocus: params.adaptiveFocus,
      history: params.history,
      locale: params.locale,
    }),
    signal: params.signal,
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body?.error || `Request failed (${res.status})`);
  }
  return (await res.json()) as GenerateResponse;
}

/** Stable, human-readable description of a question for history + UI. */
export function summarizeQuestion(q: Question): string {
  switch (q.type) {
    case "interval_identification":
      return `${q.data.notes[0]} → ${q.data.notes[1]}`;
    case "chord_identification":
      return q.data.notes.join(" ");
    case "chord_progression":
      return `${q.data.key}: ${q.data.chords.length} chords`;
  }
}

export function isAnswerCorrect(
  q: Question,
  userAnswer: string | string[],
): boolean {
  if (Array.isArray(q.answer)) {
    if (!Array.isArray(userAnswer)) return false;
    if (userAnswer.length !== q.answer.length) return false;
    return q.answer.every((a, i) => a === userAnswer[i]);
  }
  return userAnswer === q.answer;
}
