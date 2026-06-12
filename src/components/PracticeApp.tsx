"use client";

import Header from "./Header";
import InputLanding from "./InputLanding";
import PracticeView from "./PracticeView";
import { useI18n } from "@/lib/i18n/I18nProvider";
import { usePracticeStore } from "@/lib/store";

export default function PracticeApp() {
  const { t } = useI18n();
  const status = usePracticeStore((s) => s.status);
  const error = usePracticeStore((s) => s.error);
  const retry = usePracticeStore((s) => s.retry);
  const reset = usePracticeStore((s) => s.reset);

  return (
    <div className="flex min-h-dvh flex-col">
      <Header />
      <main className="flex flex-1 flex-col">
        {status === "error" ? (
          <div className="mx-auto flex w-full max-w-2xl flex-1 flex-col items-center justify-center gap-4 px-4 text-center">
            <p className="text-base-content/70">{error ?? t("errorGenerate")}</p>
            <div className="flex gap-2">
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => void retry()}
              >
                {t("retry")}
              </button>
              <button type="button" className="btn btn-ghost" onClick={reset}>
                {t("newSession")}
              </button>
            </div>
          </div>
        ) : status === "active" ? (
          <PracticeView />
        ) : (
          <InputLanding />
        )}
      </main>
    </div>
  );
}
