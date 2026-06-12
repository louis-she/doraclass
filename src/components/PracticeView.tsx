"use client";

import { useMemo } from "react";
import QuestionCard from "./QuestionCard";
import InsightBanner from "./InsightBanner";
import { useI18n } from "@/lib/i18n/I18nProvider";
import { usePracticeStore } from "@/lib/store";

export default function PracticeView() {
  const { t } = useI18n();
  const questions = usePracticeStore((s) => s.questions);
  const currentIndex = usePracticeStore((s) => s.currentIndex);
  const attempts = usePracticeStore((s) => s.attempts);
  const insight = usePracticeStore((s) => s.insight);
  const insightDismissedNote = usePracticeStore((s) => s.insightDismissedNote);
  const regenerating = usePracticeStore((s) => s.regenerating);
  const submitAnswer = usePracticeStore((s) => s.submitAnswer);
  const next = usePracticeStore((s) => s.next);
  const dismissInsight = usePracticeStore((s) => s.dismissInsight);
  const reset = usePracticeStore((s) => s.reset);

  const stats = useMemo(() => {
    const answered = attempts.length;
    const correct = attempts.filter((a) => a.correct).length;
    const pct = answered ? Math.round((correct / answered) * 100) : 0;
    return { answered, pct };
  }, [attempts]);

  const current = questions[currentIndex];

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-4 px-4 py-5">
      <div className="flex items-center justify-between text-sm">
        <div className="flex items-center gap-3">
          <span className="font-medium">
            {t("progressAnswered", { count: stats.answered })}
          </span>
          {stats.answered > 0 && (
            <span className="text-base-content/50">
              {t("accuracy", { pct: stats.pct })}
            </span>
          )}
        </div>
        <button type="button" className="btn btn-ghost btn-xs" onClick={reset}>
          {t("endSession")}
        </button>
      </div>

      {insight?.show && (
        <InsightBanner text={insight.text} onDismiss={dismissInsight} />
      )}

      {insightDismissedNote && (
        <div className="dora-fade-in alert alert-soft py-2 text-sm">
          {t("insightDismissed")}
        </div>
      )}

      {current ? (
        <QuestionCard
          key={current.id}
          question={current}
          index={currentIndex}
          onAnswered={submitAnswer}
          onNext={next}
        />
      ) : (
        <div className="flex flex-col items-center justify-center gap-3 rounded-xl border border-base-300 bg-base-100 py-16">
          <span className="loading loading-dots loading-lg text-primary" />
          <p className="text-sm text-base-content/60">{t("loadingMore")}</p>
        </div>
      )}

      <div className="flex h-5 items-center justify-center">
        {regenerating && (
          <span className="flex items-center gap-2 text-xs text-base-content/40">
            <span className="loading loading-spinner loading-xs" />
            {t("regenerating")}
          </span>
        )}
      </div>
    </div>
  );
}
