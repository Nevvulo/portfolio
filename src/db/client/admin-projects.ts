/**
 * Client-safe wrappers for admin project actions.
 * Calls /api/admin/projects-actions — safe for Pages Router.
 */

import type { projects, roles, technologies } from "@/src/db/schema";

type OkResponse = { ok: true };

async function rpc<T>(action: string, params?: Record<string, unknown>): Promise<T> {
  const res = await fetch("/api/admin/projects-actions", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ action, ...params }),
  });
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error(data.error || `Projects action failed: ${action}`);
  }
  return res.json();
}

// NOTE: typed with Date fields (not Jsonified) because pages/admin/projects types its rows
// from the server action's return type; timestamps actually arrive as ISO strings.
export function listProjects() {
  return rpc<Array<typeof projects.$inferSelect>>("listProjects");
}
export function listTechnologies() {
  return rpc<Array<typeof technologies.$inferSelect>>("listTechnologies");
}
export function listRoles() {
  return rpc<Array<typeof roles.$inferSelect>>("listRoles");
}
export function updateProject(id: number, data: Record<string, unknown>) {
  return rpc<OkResponse>("updateProject", { id, data });
}
export function deleteProject(id: number) {
  return rpc<OkResponse>("deleteProject", { id });
}
export function toggleProjectStatus(id: number) {
  return rpc<OkResponse>("toggleProjectStatus", { id });
}
export function seedTechnologies(items: Array<{ key: string; label: string; color: string }>) {
  return rpc<OkResponse>("seedTechnologies", { items });
}
export function seedRoles(
  items: Array<{ key: string; label: string; description: string; color: string }>,
) {
  return rpc<OkResponse>("seedRoles", { items });
}
export function seedProjects(items: Array<Record<string, unknown>>) {
  return rpc<OkResponse>("seedProjects", { items });
}
