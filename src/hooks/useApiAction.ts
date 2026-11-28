"use client";

import { useRouter } from "next/navigation";
import { useCallback, useState } from "react";
import { useToast } from "@/components/ui/Toast";
import { t } from "@/lib/i18n/tr";

/** Runs a mutation, shows errors as toast + state, and refreshes server components. */
export function useApiAction() {
  const router = useRouter();
  const toast = useToast();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const run = useCallback(
    async <T>(
      fn: () => Promise<T>,
      opts: { success?: string; refresh?: boolean } = {},
    ): Promise<T | null> => {
      setPending(true);
      setError(null);
      try {
        const result = await fn();
        if (opts.success) toast(opts.success, "success");
        if (opts.refresh !== false) router.refresh();
        return result;
      } catch (e) {
        const msg = e instanceof Error ? e.message : t.common.genericError;
        setError(msg);
        toast(msg, "error");
        return null;
      } finally {
        setPending(false);
      }
    },
    [router, toast],
  );
  return { run, pending, error };
}
