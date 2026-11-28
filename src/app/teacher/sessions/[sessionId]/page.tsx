import Link from "next/link";
import { PageHeader } from "@/components/features/layout/AppShell";
import { requireTeacherPage } from "@/lib/auth";
import { getServerEnv } from "@/lib/config/env";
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
          <Link
            href={`/teacher/topics/${detail.topic.id}?tab=sessions`}
            className="hover:underline"
          >
            {detail.topic.title}
          </Link>
        }
      />
      <SessionContainer initial={detail} mockStt={env.MOCK_STT} maxAudioMb={env.MAX_AUDIO_MB} />
    </>
  );
}
