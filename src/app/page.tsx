import Link from "next/link";
import { redirect } from "next/navigation";
import { buttonClasses } from "@/components/ui/Button";
import { getCurrentProfile, homeForRole } from "@/lib/auth";
import { brand } from "@/lib/config/brand";
import { t } from "@/lib/i18n/tr";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const profile = await getCurrentProfile().catch(() => null);
  if (profile) redirect(homeForRole(profile.role));
  return (
    <main className="mx-auto flex min-h-screen max-w-xl flex-col items-center justify-center gap-6 px-6 text-center">
      <h1 className="text-3xl font-semibold text-primary">{brand.name}</h1>
      <p className="text-muted">{brand.tagline}</p>
      <div className="flex gap-3">
        <Link href="/login" className={buttonClasses("primary")}>
          {t.auth.loginButton}
        </Link>
        <Link href="/signup" className={buttonClasses("secondary")}>
          {t.auth.signupButton}
        </Link>
      </div>
    </main>
  );
}
