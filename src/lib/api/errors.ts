import { t } from "@/lib/i18n/tr";

export type ApiErrorCode =
  | "unauthorized"
  | "forbidden"
  | "not_found"
  | "invalid_input"
  | "conflict"
  | "not_configured"
  | "provider_error"
  | "internal";

const STATUS: Record<ApiErrorCode, number> = {
  unauthorized: 401,
  forbidden: 403,
  not_found: 404,
  invalid_input: 400,
  conflict: 409,
  not_configured: 503,
  provider_error: 502,
  internal: 500,
};

/** Error with a Turkish, user-facing message (docs/SPEC.md §11). */
export class ApiError extends Error {
  constructor(
    readonly code: ApiErrorCode,
    message?: string,
  ) {
    super(message ?? defaultMessage(code));
    this.name = "ApiError";
  }
  get status() {
    return STATUS[this.code];
  }
}

function defaultMessage(code: ApiErrorCode): string {
  switch (code) {
    case "unauthorized":
      return t.common.unauthorized;
    case "forbidden":
      return t.common.forbidden;
    case "not_found":
      return t.common.notFound;
    case "invalid_input":
      return t.common.invalidInput;
    case "not_configured":
      return t.auth.notConfigured;
    default:
      return t.common.genericError;
  }
}

export const notFound = (msg?: string) => new ApiError("not_found", msg);
export const forbidden = (msg?: string) => new ApiError("forbidden", msg);
export const conflict = (msg: string) => new ApiError("conflict", msg);
export const invalid = (msg?: string) => new ApiError("invalid_input", msg);
