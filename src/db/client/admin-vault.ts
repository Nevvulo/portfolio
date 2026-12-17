/**
 * Client-safe wrappers for admin vault actions.
 * Calls /api/admin/vault-actions — safe for Pages Router.
 */

import type { vaultFiles } from "@/src/db/schema";

/** Vault file row as returned over JSON (dates are serialized to strings). */
type VaultFileJson = Omit<typeof vaultFiles.$inferSelect, "createdAt"> & { createdAt: string };
type OkResult = { ok: true };

async function rpc<T>(action: string, params?: Record<string, unknown>): Promise<T> {
  const res = await fetch("/api/admin/vault-actions", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ action, ...params }),
  });
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error(data.error || `Vault action failed: ${action}`);
  }
  return res.json();
}

export function listVaultFiles(opts: { includeArchived: boolean }) {
  return rpc<VaultFileJson[]>("listVaultFiles", opts);
}
export function getVaultFile(fileId: number) {
  return rpc<VaultFileJson | null>("getVaultFile", { fileId });
}
export function createVaultFile(data: Record<string, unknown>) {
  return rpc<VaultFileJson>("createVaultFile", data);
}
export function updateVaultFile(fileId: number, data: Record<string, unknown>) {
  return rpc<OkResult>("updateVaultFile", { fileId, ...data });
}
export function archiveVaultFile(fileId: number) {
  return rpc<OkResult>("archiveVaultFile", { fileId });
}
export function unarchiveVaultFile(fileId: number) {
  return rpc<OkResult>("unarchiveVaultFile", { fileId });
}
export function deleteVaultFile(fileId: number) {
  return rpc<OkResult>("deleteVaultFile", { fileId });
}
