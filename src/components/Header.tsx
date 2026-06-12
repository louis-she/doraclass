"use client";

import { useI18n } from "@/lib/i18n/I18nProvider";
import { useTheme } from "@/lib/ThemeProvider";
import { useAuth } from "@/lib/AuthProvider";

export default function Header() {
  const { t, locale, toggleLocale } = useI18n();
  const { theme, toggleTheme } = useTheme();
  const { user, configured, signIn, signOut } = useAuth();

  return (
    <header className="sticky top-0 z-20 border-b border-base-300 bg-base-100/80 backdrop-blur">
      <div className="mx-auto flex max-w-3xl items-center justify-between px-4 py-3">
        <div className="flex items-baseline gap-2">
          <span className="text-lg font-bold tracking-tight">{t("appName")}</span>
          <span className="hidden text-xs text-base-content/50 sm:inline">
            {t("tagline")}
          </span>
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={toggleLocale}
            aria-label={t("language")}
          >
            {locale === "en" ? "中文" : "EN"}
          </button>

          <button
            type="button"
            className="btn btn-ghost btn-sm btn-circle"
            onClick={toggleTheme}
            aria-label={t("theme")}
          >
            {theme === "dark" ? <SunIcon /> : <MoonIcon />}
          </button>

          {configured ? (
            user ? (
              <button
                type="button"
                className="btn btn-ghost btn-sm gap-2"
                onClick={() => void signOut()}
              >
                {user.photoURL ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={user.photoURL}
                    alt=""
                    className="h-6 w-6 rounded-full"
                  />
                ) : null}
                <span className="hidden sm:inline">{t("signOut")}</span>
              </button>
            ) : (
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => void signIn()}
              >
                {t("signIn")}
              </button>
            )
          ) : null}
        </div>
      </div>
    </header>
  );
}

function MoonIcon() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="currentColor"
      className="h-5 w-5"
    >
      <path d="M21.75 15.5A9.75 9.75 0 1 1 8.5 2.25a7.5 7.5 0 0 0 13.25 13.25z" />
    </svg>
  );
}

function SunIcon() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="currentColor"
      className="h-5 w-5"
    >
      <path d="M12 4V2m0 20v-2m8-8h2M2 12h2m13.66 5.66 1.41 1.41M4.93 4.93l1.41 1.41m0 11.32-1.41 1.41M19.07 4.93l-1.41 1.41M12 7a5 5 0 1 0 0 10 5 5 0 0 0 0-10z" />
    </svg>
  );
}
