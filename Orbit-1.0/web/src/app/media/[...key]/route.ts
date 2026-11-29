import { NextResponse } from "next/server";
import { storage } from "@/lib/storage";

export const runtime = "nodejs";

const TYPES: Record<string, string> = { webp: "image/webp", mp4: "video/mp4", webm: "video/webm", pdf: "application/pdf", zip: "application/zip", bin: "application/octet-stream", img: "application/octet-stream" };

// Serves uploaded files from the persistent upload volume (path-traversal safe via the storage layer).
export async function GET(_req: Request, { params }: { params: Promise<{ key: string[] }> }) {
  const { key } = await params;
  const k = key.join("/");
  if (!/^[a-z0-9/_\-.]+$/i.test(k) || k.includes("..")) return new NextResponse("Not found", { status: 404 });
  const ext = k.split(".").pop()!.toLowerCase();
  const type = TYPES[ext];
  if (!type) return new NextResponse("Not found", { status: 404 });
  const buf = await storage.get(k);
  if (!buf) return new NextResponse("Not found", { status: 404 });
  return new NextResponse(new Uint8Array(buf), {
    headers: {
      "Content-Type": type,
      "Content-Length": String(buf.length),
      "Cache-Control": "public, max-age=31536000, immutable",
      "X-Content-Type-Options": "nosniff",
      ...(type === "application/octet-stream" || type === "application/zip" ? { "Content-Disposition": "attachment" } : {}),
    },
  });
}
