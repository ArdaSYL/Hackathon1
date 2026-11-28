"use client";

import { Button, ErrorState } from "@/components/ui";
import { t } from "@/lib/i18n/tr";

/** Global error boundary: readable Turkish message + retry (SPEC §12). */
export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const notConfigured = /Supabase yapılandırılmamış|SUPABASE_SERVICE_ROLE_KEY/.test(error.message);
  return (
    <main className="mx-auto max-w-xl px-4 py-16">
      <ErrorState
        message={notConfigured ? t.auth.notConfigured : t.common.genericError}
        retry={
          <Button variant="secondary" onClick={reset}>
            {t.common.retry}
          </Button>
        }
      />
    </main>
  );
}
