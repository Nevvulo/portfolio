/**
 * Client-safe wrappers for admin software actions.
 * Calls /api/admin/software-actions — safe for Pages Router.
 */

// biome-ignore lint/suspicious/noExplicitAny: callers consume these RPC results untyped; typing them via the server action return types needs matching changes in the consuming pages
async function rpc<T = any>(action: string, params?: Record<string, unknown>): Promise<T> {
  const res = await fetch("/api/admin/software-actions", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ action, ...params }),
  });
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error(data.error || `Software action failed: ${action}`);
  }
  return res.json();
}

export function listAllSoftware() {
  return rpc("listAllSoftware");
}
export function createSoftware(data: Record<string, unknown>) {
  return rpc("createSoftware", { data });
}
export function updateSoftware(id: number, data: Record<string, unknown>) {
  return rpc("updateSoftware", { id, data });
}
export function removeSoftware(id: number) {
  return rpc("removeSoftware", { id });
}
