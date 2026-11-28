import { parseId, route } from "@/lib/api/handler";
import { requireStudent } from "@/lib/auth";
import { getMyGroupForTopic } from "@/lib/server/services/grouping";

export const GET = route<{ id: string }>(async (_req, { id }) => {
  const me = await requireStudent();
  return { group: await getMyGroupForTopic(me.id, parseId(id)) };
});
