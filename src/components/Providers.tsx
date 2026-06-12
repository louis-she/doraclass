"use client";

import { useEffect, useState } from "react";
import { I18nProvider } from "@/lib/i18n/I18nProvider";
import { ThemeProvider } from "@/lib/ThemeProvider";
import { AuthProvider } from "@/lib/AuthProvider";

/**
 * Theme and locale are resolved on the client (localStorage / system prefs),
 * so we render a neutral shell until mounted. This keeps SSR output and the
 * first client render identical, avoiding hydration mismatches, and also
 * prevents a flash of the wrong language.
 */
function MountGate({ children }: { children: React.ReactNode }) {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  if (!mounted) {
    return (
      <div className="flex min-h-dvh items-center justify-center">
        <span className="loading loading-spinner loading-lg text-primary" />
      </div>
    );
  }
  return <>{children}</>;
}

export default function Providers({ children }: { children: React.ReactNode }) {
  return (
    <ThemeProvider>
      <I18nProvider>
        <AuthProvider>
          <MountGate>{children}</MountGate>
        </AuthProvider>
      </I18nProvider>
    </ThemeProvider>
  );
}
