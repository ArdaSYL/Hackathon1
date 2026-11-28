import Link from "next/link";
import { PageHeader } from "@/components/features/layout/AppShell";
import { buttonClasses, Card, EmptyState } from "@/components/ui";
import { requireStudentPage } from "@/lib/auth";
import { t } from "@/lib/i18n/tr";
import { listStudentClasses } from "@/lib/server/services/classes";

export default async function StudentHome() {
  const me = await requireStudentPage();
  const classes = await listStudentClasses(me.id);
  const joinBtn = (
    <Link href="/join" className={buttonClasses("primary")}>
      {t.nav.joinClass}
    </Link>
  );
  return (
    <>
      <PageHeader title={t.classes.title} actions={joinBtn} />
      {classes.length === 0 ? (
        <EmptyState title={t.classes.emptyStudent} action={joinBtn} />
      ) : (
        <div className="flex flex-col gap-4">
          {classes.map((c) => (
            <Card key={c.id}>
              <h2 className="text-lg font-semibold">
                {t.classes.label(c.grade, c.section, c.name)}
              </h2>
              <p className="text-sm text-muted">{c.term}</p>
            </Card>
          ))}
        </div>
      )}
    </>
  );
}
