import { AuthCard } from "@/components/features/auth/AuthCard";
import { t } from "@/lib/i18n/tr";

/** Shown when Supabase env vars are missing (docs/SETUP.md). */
export default function SetupRequiredPage() {
  return (
    <AuthCard title={t.common.genericError}>
      <p className="text-sm">{t.auth.notConfigured}</p>
      <p className="mt-3 text-xs text-muted">
        NEXT_PUBLIC_SUPABASE_URL · NEXT_PUBLIC_SUPABASE_ANON_KEY · SUPABASE_SERVICE_ROLE_KEY
      </p>
    </AuthCard>
  );
}
