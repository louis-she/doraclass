"use client";

import { useState } from "react";
import { useI18n } from "@/lib/i18n/I18nProvider";
import { useAuth } from "@/lib/AuthProvider";
import { usePracticeStore } from "@/lib/store";

export default function InputLanding() {
  const { t, locale } = useI18n();
  const { user } = useAuth();
  const start = usePracticeStore((s) => s.start);
  const status = usePracticeStore((s) => s.status);
  const [value, setValue] = useState("");

  const loading = status === "loading";

  const submit = (text: string) => {
    const prompt = text.trim();
    if (!prompt || loading) return;
    void start({ prompt, locale, uid: user?.uid ?? null });
  };

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-1 flex-col justify-center px-4 py-10">
      <div className="mb-8 text-center">
        <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
          {t("appName")}
        </h1>
        <p className="mt-2 text-base-content/60">{t("tagline")}</p>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          submit(value);
        }}
        className="space-y-3"
      >
        <textarea
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder={t("inputPlaceholder")}
          rows={3}
          autoFocus
          className="textarea textarea-bordered w-full resize-none text-base focus:textarea-primary"
          onKeyDown={(e) => {
            if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
              e.preventDefault();
              submit(value);
            }
          }}
        />
        <div className="flex items-center justify-between gap-3">
          <span className="text-xs text-base-content/50">{t("inputHint")}</span>
          <button
            type="submit"
            className="btn btn-primary gap-2"
            disabled={!value.trim() || loading}
          >
            {loading && <span className="loading loading-spinner loading-sm" />}
            {loading ? t("starting") : t("start")}
          </button>
        </div>
      </form>

      <div className="mt-8">
        <p className="mb-2 text-xs font-medium uppercase tracking-wide text-base-content/40">
          {t("suggestionsTitle")}
        </p>
        <div className="flex flex-wrap gap-2">
          <Suggestions onPick={(s) => submit(s)} disabled={loading} />
        </div>
      </div>
    </div>
  );
}

function Suggestions({
  onPick,
  disabled,
}: {
  onPick: (s: string) => void;
  disabled: boolean;
}) {
  const { raw } = useI18n();
  return (
    <>
      {raw.suggestions.map((s) => (
        <button
          key={s}
          type="button"
          disabled={disabled}
          onClick={() => onPick(s)}
          className="btn btn-outline btn-sm normal-case"
        >
          {s}
        </button>
      ))}
    </>
  );
}
