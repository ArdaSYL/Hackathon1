import Link from "next/link";
import { Badge, buttonClasses, Card } from "@/components/ui";
import { t } from "@/lib/i18n/tr";

export function ActiveTestCard({ id, title, live }: { id: string; title: string; live: boolean }) {
  return (
    <Card className="flex flex-wrap items-center justify-between gap-4 border-primary/30 bg-primary/5">
      <div>
        <p className="text-xs font-semibold uppercase text-primary">{t.myGroup.activeTest}</p>
        <p className="text-lg font-semibold">{title}</p>
        {live && <Badge tone="danger">{t.assessments.status.live}</Badge>}
      </div>
      <Link href={`/student/assessments/${id}`} className={buttonClasses("primary", "lg")}>
        {t.myGroup.goToTest}
      </Link>
    </Card>
  );
}

export interface MyGroupView {
  groupName: string;
  topicTitle: string;
  teammates: Array<{ id: string; fullName: string }>;
  materialLinks: Array<{ title: string; url: string }>;
}

export function MyGroupCard({ group }: { group: MyGroupView }) {
  return (
    <Card className="flex flex-col gap-3">
      <div>
        <p className="text-xs font-semibold uppercase text-muted">{t.myGroup.title}</p>
        <p className="text-lg font-semibold">
          {group.groupName} · {group.topicTitle}
        </p>
      </div>
      <div>
        <p className="text-sm font-medium">{t.myGroup.teammates}</p>
        <div className="mt-1 flex flex-wrap gap-2">
          {group.teammates.map((m) => (
            <Badge key={m.id} tone="primary">
              {m.fullName}
            </Badge>
          ))}
        </div>
      </div>
      {group.materialLinks.length > 0 && (
        <div>
          <p className="text-sm font-medium">{t.myGroup.materials}</p>
          <ul className="mt-1 list-inside list-disc text-sm">
            {group.materialLinks.map((l) => (
              <li key={l.url}>
                <a href={l.url} target="_blank" rel="noreferrer" className="text-primary underline">
                  {l.title || l.url}
                </a>
              </li>
            ))}
          </ul>
        </div>
      )}
    </Card>
  );
}
