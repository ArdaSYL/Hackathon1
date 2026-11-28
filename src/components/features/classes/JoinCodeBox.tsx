"use client";

import { Button, Card } from "@/components/ui";
import { t } from "@/lib/i18n/tr";

export function JoinCodeBox({
  code,
  inviteUrl,
  onCopy,
}: {
  code: string;
  inviteUrl: string;
  onCopy: (text: string) => void;
}) {
  return (
    <Card className="flex flex-wrap items-center gap-6">
      <div>
        <p className="text-xs uppercase text-muted">{t.classes.joinCode}</p>
        <p className="tabular text-3xl font-semibold tracking-widest text-primary">{code}</p>
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-xs uppercase text-muted">{t.classes.inviteLink}</p>
        <p className="truncate text-sm">{inviteUrl}</p>
      </div>
      <div className="flex gap-2">
        <Button variant="secondary" size="sm" onClick={() => onCopy(code)}>
          {t.common.copy}: {t.classes.joinCode}
        </Button>
        <Button variant="secondary" size="sm" onClick={() => onCopy(inviteUrl)}>
          {t.common.copy}: {t.classes.inviteLink}
        </Button>
      </div>
    </Card>
  );
}
