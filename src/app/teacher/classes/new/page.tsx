import { PageHeader } from "@/components/features/layout/AppShell";
import { t } from "@/lib/i18n/tr";
import { NewClassClient } from "./NewClassClient";

export default function NewClassPage() {
  return (
    <>
      <PageHeader title={t.classes.createTitle} />
      <NewClassClient />
    </>
  );
}
