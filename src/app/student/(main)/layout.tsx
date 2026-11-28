import { signOut } from "@/app/(auth)/actions";
import { StudentShell } from "@/components/features/layout/AppShell";
import { requireStudentPage } from "@/lib/auth";
import { t } from "@/lib/i18n/tr";

export default async function StudentLayout({ children }: { children: React.ReactNode }) {
  const me = await requireStudentPage();
  return (
    <StudentShell
      userName={me.full_name}
      signOutAction={signOut}
      nav={[
        { href: "/student", label: t.nav.classes },
        { href: "/join", label: t.nav.joinClass },
      ]}
    >
      {children}
    </StudentShell>
  );
}
