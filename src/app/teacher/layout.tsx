import { signOut } from "@/app/(auth)/actions";
import { TeacherShell } from "@/components/features/layout/AppShell";
import { requireTeacherPage } from "@/lib/auth";
import { t } from "@/lib/i18n/tr";

export default async function TeacherLayout({ children }: LayoutProps<"/teacher">) {
  const me = await requireTeacherPage();
  return (
    <TeacherShell
      userName={me.full_name}
      signOutAction={signOut}
      nav={[
        { href: "/teacher", label: t.nav.home },
        { href: "/teacher/classes", label: t.nav.classes },
        { href: "/teacher/evaluations", label: t.nav.evaluations },
        { href: "/teacher/leaderboards", label: t.nav.leaderboard },
      ]}
    >
      {children}
    </TeacherShell>
  );
}
