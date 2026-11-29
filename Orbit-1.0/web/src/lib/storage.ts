import "server-only";
import { promises as fs } from "node:fs";
import path from "node:path";
import { randomBytes } from "node:crypto";
import sharp from "sharp";
import { env } from "./env";

/** Storage abstraction — LocalStorage today; an S3-compatible provider can implement the same interface later. */
export interface StorageProvider {
  put(key: string, data: Buffer): Promise<void>;
  get(key: string): Promise<Buffer | null>;
  delete(key: string): Promise<void>;
  publicUrl(key: string): string;
}

class LocalStorage implements StorageProvider {
  constructor(private root: string) {}
  private resolve(key: string) {
    const p = path.resolve(this.root, key);
    if (!p.startsWith(path.resolve(this.root) + path.sep)) throw new Error("Invalid storage key");
    return p;
  }
  async put(key: string, data: Buffer) {
    const p = this.resolve(key);
    await fs.mkdir(path.dirname(p), { recursive: true });
    await fs.writeFile(p, data, { mode: 0o640 });
  }
  async get(key: string) {
    try {
      return await fs.readFile(this.resolve(key));
    } catch {
      return null;
    }
  }
  async delete(key: string) {
    await fs.rm(this.resolve(key), { force: true });
  }
  publicUrl(key: string) {
    return `/media/${key}`;
  }
}

export const storage: StorageProvider = new LocalStorage(env.uploadDir);

export const MAX_IMAGE_BYTES = 15 * 1024 * 1024;
export const MAX_VIDEO_BYTES = 150 * 1024 * 1024;

export function sniff(buf: Buffer): "jpeg" | "png" | "webp" | "gif" | "avif" | "mp4" | "webm" | null {
  if (buf.length < 12) return null;
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return "jpeg";
  if (buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return "png";
  if (buf.subarray(0, 4).toString("ascii") === "RIFF" && buf.subarray(8, 12).toString("ascii") === "WEBP") return "webp";
  if (buf.subarray(0, 4).toString("ascii") === "GIF8") return "gif";
  if (buf.subarray(4, 8).toString("ascii") === "ftyp") {
    const brand = buf.subarray(8, 12).toString("ascii");
    if (brand.startsWith("avi")) return "avif";
    return "mp4";
  }
  if (buf[0] === 0x1a && buf[1] === 0x45 && buf[2] === 0xdf && buf[3] === 0xa3) return "webm";
  return null;
}

export class UploadError extends Error {}

/**
 * Validates by magic bytes (never trusts the filename or Content-Type) and re-encodes images with sharp.
 * Re-encoding strips metadata (EXIF/GPS) and neutralises polyglot payloads. SVG uploads are rejected.
 */
export async function processUpload(buf: Buffer, folder = "products") {
  const kind = sniff(buf);
  if (!kind) throw new UploadError("UNSUPPORTED_TYPE");
  const d = new Date();
  const base = `${folder}/${d.getUTCFullYear()}/${String(d.getUTCMonth() + 1).padStart(2, "0")}/${randomBytes(12).toString("hex")}`;
  if (kind === "mp4" || kind === "webm") {
    if (buf.length > MAX_VIDEO_BYTES) throw new UploadError("TOO_LARGE");
    const key = `${base}.${kind}`;
    await storage.put(key, buf);
    return { key, url: storage.publicUrl(key), mime: `video/${kind}`, type: "VIDEO" as const, size: buf.length, width: null, height: null };
  }
  if (buf.length > MAX_IMAGE_BYTES) throw new UploadError("TOO_LARGE");
  const img = sharp(buf, { limitInputPixels: 80_000_000, animated: false }).rotate();
  const out = await img.resize({ width: 2400, height: 2400, fit: "inside", withoutEnlargement: true }).webp({ quality: 86 }).toBuffer({ resolveWithObject: true });
  const key = `${base}.webp`;
  await storage.put(key, out.data);
  return { key, url: storage.publicUrl(key), mime: "image/webp", type: "IMAGE" as const, size: out.data.length, width: out.info.width, height: out.info.height };
}
