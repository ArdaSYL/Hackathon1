import { parseJson, route } from "@/lib/api/handler";
import { requireStudent } from "@/lib/auth";
import { joinClassSchema } from "@/lib/schemas/forms";
import { joinClassByCode, toStudentClassView } from "@/lib/server/services/classes";

/** joinClass({code}) (SPEC §11) — exposed as a route so the client can show inline errors. */
export const POST = route(async (req) => {
  const me = await requireStudent();
  const { code } = await parseJson(req, joinClassSchema);
  return { class: toStudentClassView(await joinClassByCode(me.id, code)) };
});
