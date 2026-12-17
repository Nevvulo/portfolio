import type { NextApiRequest, NextApiResponse } from "next";
import { clientIpFrom } from "@/lib/client-ip";

export default function handler(req: NextApiRequest, res: NextApiResponse) {
  const ip = clientIpFrom((name) => req.headers[name], req.socket.remoteAddress);
  res.status(200).json({ ip });
}
