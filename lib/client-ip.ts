/**
 * Client IP as seen by the reverse proxy in front of the app (Traefik in prod).
 *
 * Never trust an IP the browser sends in a body, and never take the left-most
 * X-Forwarded-For entry: the client writes that one. X-Real-IP and the right-most
 * X-Forwarded-For entry are set by the proxy itself.
 */
export function clientIpFrom(
  header: (name: string) => string | string[] | null | undefined,
  socketAddress?: string | null,
): string {
  const first = (value: string | string[] | null | undefined) =>
    (Array.isArray(value) ? value[0] : value)?.trim() || undefined;

  const realIp = first(header("x-real-ip"));
  if (realIp) return realIp;

  const forwarded = first(header("x-forwarded-for"));
  const lastHop = forwarded?.split(",").at(-1)?.trim();
  if (lastHop) return lastHop;

  return socketAddress || "unknown";
}

/** Client IP inside a server action or route handler (App Router request scope). */
export async function requestIp(): Promise<string> {
  const { headers } = await import("next/headers");
  const list = await headers();
  return clientIpFrom((name) => list.get(name));
}
