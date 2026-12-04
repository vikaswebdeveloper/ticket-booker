import type { Instrumentation } from "next";

/** Unexpected server errors (a page, action or API crashing) are recorded and emailed to the owner. */
export const onRequestError: Instrumentation.onRequestError = async (err, request, context) => {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  const { reportError } = await import("./lib/errors");
  const digest = typeof err === "object" && err !== null && "digest" in err ? ` (digest ${String((err as { digest: unknown }).digest)})` : "";
  await reportError("server", err, `${request.method} ${request.path} · ${context.routeType} ${context.routePath}${digest}`);
};
