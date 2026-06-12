"use client";

import { useCallback, useEffect, useState } from "react";
import Staff from "./Staff";
import { useI18n } from "@/lib/i18n/I18nProvider";
import { playChordSequence, playSequence } from "@/lib/audio";
import { isAnswerCorrect } from "@/lib/api";
import type { Question } from "@/lib/types";

interface QuestionCardProps {
  question: Question;
  index: number; // 0-based position in the queue, for display
  onAnswered: (answer: string | string[]) => void;
  onNext: () => void;
}

export default function QuestionCard({
  question,
  index,
  onAnswered,
  onNext,
}: QuestionCardProps) {
  const { t } = useI18n();
  const [single, setSingle] = useState<string | null>(null);
  const [slots, setSlots] = useState<(string | null)[]>(
    question.type === "chord_progression"
      ? question.data.chords.map(() => null)
      : [],
  );
  const [submitted, setSubmitted] = useState(false);
  const [playing, setPlaying] = useState(false);

  const play = useCallback(async () => {
    setPlaying(true);
    try {
      if (question.type === "interval_identification") {
        await playSequence(question.data.notes);
      } else if (question.type === "chord_identification") {
        await playSequence(question.data.notes, 0.55);
      } else {
        await playChordSequence(question.data.chords);
      }
    } finally {
      // Re-enable shortly after; playback is fire-and-forget scheduled.
      setTimeout(() => setPlaying(false), 400);
    }
  }, [question]);

  // Auto-play once when a new question appears (audio is already unlocked by
  // the "Start" gesture). Keyed by question id via the parent's <key>.
  useEffect(() => {
    const id = setTimeout(() => void play(), 250);
    return () => clearTimeout(id);
  }, [play]);

  const userAnswer: string | string[] =
    question.type === "chord_progression"
      ? (slots.map((s) => s ?? "") as string[])
      : single ?? "";

  const ready =
    question.type === "chord_progression"
      ? slots.every((s) => s !== null)
      : single !== null;

  const correct = submitted ? isAnswerCorrect(question, userAnswer) : false;

  const handleSubmit = () => {
    if (!ready || submitted) return;
    setSubmitted(true);
    onAnswered(userAnswer);
  };

  const staffGroups =
    question.type === "chord_progression"
      ? question.data.chords.map((c) => [c[0]])
      : [[question.data.notes[0]]];

  const clef = question.data.clef;

  const typeLabel =
    question.type === "interval_identification"
      ? t("interval")
      : question.type === "chord_identification"
        ? t("chord")
        : t("progression");

  return (
    <div className="dora-fade-in card bg-base-100 border border-base-300 shadow-sm">
      <div className="card-body gap-4 p-4 sm:p-6">
        <div className="flex items-center justify-between">
          <span className="badge badge-soft badge-primary">{typeLabel}</span>
          <span className="text-sm text-base-content/60">
            {t("questionOf", { n: index + 1 })}
          </span>
        </div>

        <div className="rounded-xl bg-base-200/60 p-3">
          <Staff groups={staffGroups} clef={clef} />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            className="btn btn-primary btn-sm sm:btn-md gap-2"
            onClick={() => void play()}
            disabled={playing}
          >
            <PlayIcon />
            {t("replay")}
          </button>
          <span className="text-xs text-base-content/50">{t("audioHint")}</span>
        </div>

        {question.type === "chord_progression" ? (
          <ProgressionAnswer
            question={question}
            slots={slots}
            setSlots={setSlots}
            submitted={submitted}
          />
        ) : (
          <SingleAnswer
            question={question}
            selected={single}
            setSelected={setSingle}
            submitted={submitted}
          />
        )}

        {submitted ? (
          <Feedback correct={correct} question={question} onNext={onNext} />
        ) : (
          <button
            type="button"
            className="btn btn-neutral w-full sm:w-auto sm:self-end"
            disabled={!ready}
            onClick={handleSubmit}
          >
            {t("submit")}
          </button>
        )}
      </div>
    </div>
  );
}

function SingleAnswer({
  question,
  selected,
  setSelected,
  submitted,
}: {
  question: Question;
  selected: string | null;
  setSelected: (v: string) => void;
  submitted: boolean;
}) {
  const { t } = useI18n();
  const answer = question.answer as string;
  return (
    <div className="space-y-2">
      <p className="text-sm font-medium text-base-content/70">
        {t("selectAnswer")}
      </p>
      <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
        {question.options.map((opt) => {
          const isSel = selected === opt;
          const isAns = opt === answer;
          let cls = "btn btn-sm sm:btn-md ";
          if (submitted) {
            if (isAns) cls += "btn-success";
            else if (isSel) cls += "btn-error";
            else cls += "btn-ghost opacity-60";
          } else {
            cls += isSel ? "btn-primary" : "btn-outline";
          }
          return (
            <button
              key={opt}
              type="button"
              className={cls}
              disabled={submitted}
              onClick={() => setSelected(opt)}
            >
              {opt}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function ProgressionAnswer({
  question,
  slots,
  setSlots,
  submitted,
}: {
  question: Extract<Question, { type: "chord_progression" }>;
  slots: (string | null)[];
  setSlots: (s: (string | null)[]) => void;
  submitted: boolean;
}) {
  const { t } = useI18n();
  const answer = question.answer as string[];
  return (
    <div className="space-y-3">
      <p className="text-sm font-medium text-base-content/70">
        {t("selectForEach")}
      </p>
      {question.data.chords.map((_, slotIdx) => {
        const sel = slots[slotIdx];
        const correctOpt = answer[slotIdx];
        return (
          <div key={slotIdx} className="space-y-1">
            <span className="text-xs text-base-content/50">
              {t("chordSlot", { n: slotIdx + 1 })}
            </span>
            <div className="flex flex-wrap gap-2">
              {question.options.map((opt) => {
                const isSel = sel === opt;
                let cls = "btn btn-xs sm:btn-sm ";
                if (submitted) {
                  if (opt === correctOpt) cls += "btn-success";
                  else if (isSel) cls += "btn-error";
                  else cls += "btn-ghost opacity-60";
                } else {
                  cls += isSel ? "btn-primary" : "btn-outline";
                }
                return (
                  <button
                    key={opt}
                    type="button"
                    className={cls}
                    disabled={submitted}
                    onClick={() => {
                      const copy = [...slots];
                      copy[slotIdx] = opt;
                      setSlots(copy);
                    }}
                  >
                    {opt}
                  </button>
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  );
}

function Feedback({
  correct,
  question,
  onNext,
}: {
  correct: boolean;
  question: Question;
  onNext: () => void;
}) {
  const { t } = useI18n();
  const answerText = Array.isArray(question.answer)
    ? question.answer.join(" – ")
    : question.answer;
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <div
        className={`flex items-center gap-2 font-semibold ${
          correct ? "text-success" : "text-error"
        }`}
      >
        <span>{correct ? "✓" : "✗"}</span>
        <span>{correct ? t("correct") : t("incorrect")}</span>
        {!correct && (
          <span className="font-normal text-base-content/60">
            {t("correctAnswerWas")} {answerText}
          </span>
        )}
      </div>
      <button
        type="button"
        className="btn btn-primary w-full sm:w-auto"
        onClick={onNext}
        autoFocus
      >
        {t("next")} →
      </button>
    </div>
  );
}

function PlayIcon() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="currentColor"
      className="h-4 w-4"
    >
      <path d="M8 5v14l11-7z" />
    </svg>
  );
}
