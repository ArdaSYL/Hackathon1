import Link from "next/link";
import { Card } from "@/components/ui";
import { t } from "@/lib/i18n/tr";

export function ClassCard({
  href,
  title,
  subtitle,
  meta,
}: {
  href: string;
  title: string;
  subtitle?: string;
  meta?: string;
}) {
  return (
    <Card className="flex flex-col gap-2">
      <h3 className="font-semibold">{title}</h3>
      {subtitle && <p className="text-sm text-muted">{subtitle}</p>}
      {meta && <p className="text-sm">{meta}</p>}
      <Link href={href} className="mt-2 text-sm font-medium text-primary hover:underline">
        {t.classes.goToClass} →
      </Link>
    </Card>
  );
}
