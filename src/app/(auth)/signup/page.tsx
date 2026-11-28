import Link from "next/link";
import { AuthCard } from "@/components/features/auth/AuthCard";
import { t } from "@/lib/i18n/tr";
import { SignupForm } from "../AuthForms";

export default async function SignupPage({ searchParams }: PageProps<"/signup">) {
  const sp = await searchParams;
  const next = typeof sp.next === "string" ? sp.next : undefined;
  return (
    <AuthCard
      title={t.auth.signupTitle}
      footer={
        <>
          {t.auth.haveAccount}{" "}
          <Link className="text-primary underline" href="/login">
            {t.auth.loginTitle}
          </Link>
        </>
      }
    >
      <SignupForm next={next} />
    </AuthCard>
  );
}
