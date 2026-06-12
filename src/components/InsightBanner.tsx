"use client";

import { useI18n } from "@/lib/i18n/I18nProvider";

export default function InsightBanner({
  text,
  onDismiss,
}: {
  text: string;
  onDismiss: () => void;
}) {
  const { t } = useI18n();
  return (
    <div
      role="status"
      className="dora-fade-in flex items-start gap-3 rounded-xl border border-primary/30 bg-primary/10 px-4 py-3"
    >
      <span className="mt-0.5 text-primary" aria-hidden>
        ✨
      </span>
      <p className="flex-1 text-sm leading-relaxed text-base-content">{text}</p>
      <button
        type="button"
        className="btn btn-ghost btn-xs whitespace-nowrap"
        onClick={onDismiss}
      >
        {t("insightDismiss")}
      </button>
    </div>
  );
}
