import "server-only";
import { NextResponse } from "next/server";
import { z } from "zod";
import { ApiError } from "./errors";

export type RouteCtx<P> = { params: Promise<P> };

/** Wraps a route handler: maps ApiError/ZodError to `{ error: { code, message } }`. */
export function route<P = Record<string, string>>(
  fn: (req: Request, params: P) => Promise<unknown>,
) {
  return async (req: Request, ctx: RouteCtx<P>) => {
    try {
      const params = ctx?.params ? await ctx.params : ({} as P);
      const result = await fn(req, params);
      if (result instanceof Response) return result;
      return NextResponse.json(result ?? { ok: true });
    } catch (e) {
      return errorResponse(e);
    }
  };
}

export function errorResponse(e: unknown) {
  if (e instanceof ApiError) {
    return NextResponse.json({ error: { code: e.code, message: e.message } }, { status: e.status });
  }
  if (e instanceof z.ZodError) {
    const err = new ApiError("invalid_input");
    return NextResponse.json(
      {
        error: {
          code: err.code,
          message: err.message,
          details: e.issues.map((i) => i.path.join(".")),
        },
      },
      { status: 400 },
    );
  }
  if (
    e instanceof Error &&
    /Supabase yapılandırılmamış|SUPABASE_SERVICE_ROLE_KEY/.test(e.message)
  ) {
    const err = new ApiError("not_configured");
    return NextResponse.json({ error: { code: err.code, message: err.message } }, { status: 503 });
  }
  console.error(e);
  const err = new ApiError("internal");
  return NextResponse.json({ error: { code: err.code, message: err.message } }, { status: 500 });
}

export async function parseJson<T extends z.ZodType>(req: Request, schema: T): Promise<z.infer<T>> {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    throw new ApiError("invalid_input");
  }
  return schema.parse(body);
}

export const uuid = z.string().uuid();
export function parseId(value: string | undefined): string {
  const r = uuid.safeParse(value);
  if (!r.success) throw new ApiError("not_found");
  return r.data;
}
