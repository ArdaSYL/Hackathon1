import { parseJson, route } from "@/lib/api/handler";
import { requireTeacher } from "@/lib/auth";
import { classCreateSchema } from "@/lib/schemas/forms";
import { createClass, listTeacherClasses } from "@/lib/server/services/classes";

export const GET = route(async () => {
  const me = await requireTeacher();
  return { classes: await listTeacherClasses(me.id) };
});

export const POST = route(async (req) => {
  const me = await requireTeacher();
  const input = await parseJson(req, classCreateSchema);
  return { class: await createClass(me.id, input) };
});
