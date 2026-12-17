import { desc, eq } from "drizzle-orm";
import { canAccessTier } from "../auth-utils";
import { db } from "../index";
import { vaultFiles } from "../schema";

export type VaultFileType = "pdf" | "video" | "document" | "image" | "archive";
export type VaultVisibility = "public" | "members" | "tier1" | "tier2";

/** A vault file as the vault page renders it. */
export interface VaultItem {
  id: number;
  slug: string;
  title: string;
  description: string | null;
  visibility: VaultVisibility;
  fileType: VaultFileType;
  fileUrl: string;
  thumbnailUrl: string | null;
  mimeType: string;
  fileSize: number;
  hasAccess: boolean;
}

export interface VaultPage {
  items: VaultItem[];
  hasMore: boolean;
}

/** The vault files a viewer on `tier` may open, newest first within display order. */
export async function getVaultPage(
  tier: string | null,
  limit: number,
  offset: number,
): Promise<VaultPage> {
  const rows = await db.query.vaultFiles.findMany({
    where: eq(vaultFiles.isArchived, false),
    orderBy: [desc(vaultFiles.displayOrder), desc(vaultFiles.createdAt)],
  });
  const accessible = rows.filter((row) => canAccessTier(tier, row.visibility));

  return {
    items: accessible.slice(offset, offset + limit).map((row) => ({
      id: row.id,
      slug: row.slug,
      title: row.title,
      description: row.description,
      visibility: row.visibility as VaultVisibility,
      fileType: row.fileType as VaultFileType,
      fileUrl: row.fileUrl,
      thumbnailUrl: row.thumbnailUrl,
      mimeType: row.mimeType,
      fileSize: row.fileSize,
      hasAccess: true,
    })),
    hasMore: accessible.length > offset + limit,
  };
}
