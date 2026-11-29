import Link from "next/link";
import { PageHeader } from "@/components/features/layout/AppShell";
import { Badge } from "@/components/ui";
import { requireTeacherPage } from "@/lib/auth";
import { getServerEnv } from "@/lib/config/env";
import { t } from "@/lib/i18n/tr";
import { getSessionDetail } from "@/lib/server/services/sessions";
import { SessionContainer } from "./SessionContainer";

export default async function SessionPage({ params }: PageProps<"/teacher/sessions/[sessionId]">) {
  const me = await requireTeacherPage();
  const { sessionId } = await params;
  const detail = await getSessionDetail(me.id, sessionId);
  const env = getServerEnv();
  return (
    <>
      <PageHeader
        title={detail.session.title}
        description={
          <span className="flex flex-col gap-1">
            <Link
              href={`/teacher/topics/${detail.topic.id}?tab=sessions`}
              className="hover:underline"
            >
              {detail.topic.title}
            </Link>
            <span>
              {detail.group.meetingAt
                ? t.meetings.at(t.common.dateTime(detail.group.meetingAt))
                : t.meetings.notSet}
            </span>
          </span>
        }
        actions={
          <div className="flex flex-wrap gap-1">
            {detail.members.map((m) => (
              <Badge key={m.id} tone="primary">
                {m.fullName}
              </Badge>
            ))}
          </div>
        }
      />
      <SessionContainer
        initial={{ session: detail.session, recording: detail.recording }}
        mockStt={env.MOCK_STT}
        maxAudioMb={env.MAX_AUDIO_MB}
      />
    </>
  );
}
