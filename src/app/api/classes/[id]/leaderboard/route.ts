import { ApiError } from "@/lib/api/errors";
import { parseId, route } from "@/lib/api/handler";
import { getCurrentProfile } from "@/lib/auth";
import { getLeaderboard } from "@/lib/server/services/leaderboard";

export const GET = route<{ id: string }>(async (_req, { id }) => {
  const me = await getCurrentProfile();
  if (!me) throw new ApiError("unauthorized");
  return await getLeaderboard(me, parseId(id));
});
