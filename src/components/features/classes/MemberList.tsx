"use client";

import { Button, EmptyState, Table, TBody, TD, TH, THead, TR } from "@/components/ui";
import { t } from "@/lib/i18n/tr";

export interface MemberItem {
  id: string;
  fullName: string;
  joinedAt: string;
}

export function MemberList({
  members,
  onRemove,
  pendingId,
}: {
  members: MemberItem[];
  onRemove: (m: MemberItem) => void;
  pendingId?: string | null;
}) {
  if (!members.length) return <EmptyState title={t.classes.emptyMembers} />;
  return (
    <Table>
      <THead>
        <tr>
          <TH>{t.leaderboard.student}</TH>
          <TH className="w-32" />
        </tr>
      </THead>
      <TBody>
        {members.map((m) => (
          <TR key={m.id}>
            <TD>{m.fullName}</TD>
            <TD className="text-right">
              <Button
                variant="ghost"
                size="sm"
                loading={pendingId === m.id}
                onClick={() => onRemove(m)}
              >
                {t.classes.removeMember}
              </Button>
            </TD>
          </TR>
        ))}
      </TBody>
    </Table>
  );
}
