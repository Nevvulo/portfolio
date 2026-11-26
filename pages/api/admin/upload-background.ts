import type { NextApiRequest, NextApiResponse } from "next";
import { uploadFile } from "@/src/lib/storage";
import { getCurrentUserApi } from "@/src/db/api-auth";

export const config = {
  api: {
    bodyParser: false,
  },
};

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  // Sign-up is open to anyone, so uploads are limited to staff and the creator.
  const authUser = await getCurrentUserApi(req);
  if (!authUser) {
    return res.status(401).json({ error: "Unauthorized" });
  }
  if (!authUser.isCreator && (authUser.role ?? 0) < 1) {
    return res.status(403).json({ error: "Forbidden" });
  }

  const filename = req.headers["x-filename"] as string;
  if (!filename) {
    return res.status(400).json({ error: "Missing x-filename header" });
  }

  const contentType = req.headers["content-type"] ?? "image/png";
  const allowedTypes = ["image/png", "image/jpeg", "image/webp"];
  if (!allowedTypes.includes(contentType)) {
    return res.status(400).json({ error: "Invalid file type. Must be PNG, JPEG, or WebP." });
  }

  try {
    const blob = await uploadFile(`backgrounds/${filename}`, req, contentType);

    return res.status(200).json({ url: blob.url });
  } catch (error) {
    console.error("Upload failed:", error);
    return res.status(500).json({ error: "Upload failed" });
  }
}
