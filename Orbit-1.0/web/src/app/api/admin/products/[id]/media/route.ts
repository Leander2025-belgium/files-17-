import { z } from "zod";
import { route, ApiError } from "@/lib/api";
import { db } from "@/lib/db";
import { processUpload, storage, UploadError } from "@/lib/storage";
import { audit } from "@/lib/audit";

export const runtime = "nodejs";

// Upload one or more images/videos (multipart field "files"). Files are validated by magic bytes and re-encoded.
export const POST = route({ permission: "products.manage", rate: { limit: 60, windowMs: 60_000 } }, async ({ req, user, params }) => {
  const product = await db.product.findUnique({ where: { id: params.id }, include: { media: true } });
  if (!product) throw new ApiError(404, "NOT_FOUND");
  const ct = req.headers.get("content-type") || "";
  if (ct.includes("application/json")) {
    // Add an embedded video (YouTube/Vimeo URL)
    const body = z.object({ url: z.string().url().max(500).refine((u) => /^https:\/\/(www\.)?(youtube\.com|youtu\.be|vimeo\.com)\//.test(u), "Alleen YouTube- of Vimeo-links") , alt: z.string().max(200).optional() }).parse(await req.json());
    const m = await db.productMedia.create({ data: { productId: product.id, type: "EMBED", url: body.url, alt: body.alt, sortOrder: product.media.length } });
    return { ok: true, media: [m] };
  }
  const form = await req.formData();
  const files = form.getAll("files").filter((f): f is File => f instanceof File).slice(0, 20);
  if (!files.length) throw new ApiError(400, "NO_FILES");
  const created = [];
  let order = product.media.length;
  for (const file of files) {
    try {
      const out = await processUpload(Buffer.from(await file.arrayBuffer()), "products");
      await db.upload.create({ data: { key: out.key, mime: out.mime, size: out.size, width: out.width, height: out.height, original: file.name.slice(0, 200), createdBy: user!.id } });
      created.push(await db.productMedia.create({ data: { productId: product.id, type: out.type, url: out.url, width: out.width, height: out.height, alt: product.name, sortOrder: order++ } }));
    } catch (e) {
      if (e instanceof UploadError) throw new ApiError(400, e.message, { file: file.name.slice(0, 100) });
      throw e;
    }
  }
  await audit("admin.product.media_upload", { userId: user!.id, entity: "Product", entityId: product.id, details: { count: created.length } });
  return { ok: true, media: created };
});

export const PATCH = route({ permission: "products.manage", body: z.object({ order: z.array(z.string().max(40)).max(200).optional(), alt: z.object({ id: z.string().max(40), alt: z.string().max(200) }).optional() }) }, async ({ body, params }) => {
  if (body.order) await db.$transaction(body.order.map((id, i) => db.productMedia.updateMany({ where: { id, productId: params.id }, data: { sortOrder: i } })));
  if (body.alt) await db.productMedia.updateMany({ where: { id: body.alt.id, productId: params.id }, data: { alt: body.alt.alt } });
  return { ok: true };
});

export const DELETE = route({ permission: "products.manage", body: z.object({ id: z.string().max(40) }) }, async ({ user, body, params }) => {
  const m = await db.productMedia.findFirst({ where: { id: body.id, productId: params.id } });
  if (!m) throw new ApiError(404, "NOT_FOUND");
  await db.productMedia.delete({ where: { id: m.id } });
  if (m.url.startsWith("/media/")) {
    const key = m.url.slice("/media/".length);
    const stillUsed = await db.productMedia.count({ where: { url: m.url } });
    if (!stillUsed) {
      await storage.delete(key).catch(() => {});
      await db.upload.deleteMany({ where: { key } });
    }
  }
  await audit("admin.product.media_delete", { userId: user!.id, entity: "Product", entityId: params.id });
  return { ok: true };
});
