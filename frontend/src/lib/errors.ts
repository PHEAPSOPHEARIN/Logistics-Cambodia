import { isAxiosError } from "axios";

export interface ApiError {
  message: string;
  fields: Record<string, string>;
}

/** Turns any failed call into a message plus the per-field messages of a 422. */
export function toApiError(error: unknown): ApiError {
  const body = isAxiosError(error) ? error.response?.data : undefined;
  const fields = Object.fromEntries(
    Object.entries((body?.errors ?? {}) as Record<string, string[]>).map(([name, messages]) => [name, messages[0]]),
  );
  const message =
    typeof body?.message === "string" && error && isAxiosError(error) && (error.response?.status ?? 500) < 500
      ? body.message
      : "Something went wrong. Check that the API server is running.";
  return { message, fields };
}
