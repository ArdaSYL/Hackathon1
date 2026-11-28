import { AuthCard } from "@/components/features/auth/AuthCard";
import { requireStudentPage } from "@/lib/auth";
import { t } from "@/lib/i18n/tr";
import { JoinClient } from "./JoinClient";

export default async function JoinPage({ searchParams }: PageProps<"/join">) {
  await requireStudentPage();
  const code = (await searchParams).code;
  return (
    <AuthCard title={t.join.title}>
      <JoinClient initialCode={typeof code === "string" ? code : ""} />
    </AuthCard>
  );
}
