import Link from "next/link";
import { AuthCard } from "@/components/features/auth/AuthCard";
import { t } from "@/lib/i18n/tr";
import { LoginForm } from "../AuthForms";

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const sp = await searchParams;
  const next = typeof sp.next === "string" ? sp.next : undefined;
  return (
    <AuthCard
      title={t.auth.loginTitle}
      footer={
        <>
          {t.auth.noAccount}{" "}
          <Link
            className="text-primary underline"
            href={next ? `/signup?next=${encodeURIComponent(next)}` : "/signup"}
          >
            {t.auth.signupTitle}
          </Link>
        </>
      }
    >
      <LoginForm next={next} />
    </AuthCard>
  );
}
