import Link from "next/link";
import { EmptyState, buttonClasses } from "@/components/ui";
import { t } from "@/lib/i18n/tr";

export default function NotFound() {
  return (
    <main className="mx-auto max-w-xl px-4 py-16">
      <EmptyState
        title={t.common.notFound}
        action={
          <Link href="/" className={buttonClasses("secondary")}>
            {t.nav.home}
          </Link>
        }
      />
    </main>
  );
}
