import "server-only";
import { z } from "zod";
import { db } from "../db";
import type { Permission } from "../rbac";

// Registry of admin-editable entities. Every writable field is explicitly allow-listed and validated (no mass assignment).
// Used by /api/admin/entities/[entity] and /api/admin/entities/[entity]/[id].

const trans = (fields: string[]) =>
  z.partialRecord(z.enum(["en", "fr", "de"]), z.object(Object.fromEntries(fields.map((f) => [f, z.string().max(50_000).optional()]))).partial()).default({});

const optStr = (max = 500) => z.string().max(max).optional().nullable().transform((v) => (v === "" || v == null ? null : v));
const date = z.union([z.string().max(40), z.null()]).optional().transform((v) => (v ? new Date(v) : null));

type Delegate = {
  create(args: { data: Record<string, unknown> }): Promise<{ [k: string]: unknown }>;
  update(args: { where: Record<string, unknown>; data: Record<string, unknown> }): Promise<{ [k: string]: unknown }>;
  delete(args: { where: Record<string, unknown> }): Promise<unknown>;
};

export type EntityDef = {
  delegate: () => Delegate;
  permission: Permission;
  idField?: string;
  schema: z.ZodObject<z.ZodRawShape>;
  canDelete?: boolean;
  canCreate?: boolean;
  transform?: (data: Record<string, unknown>) => Record<string, unknown>;
};

const slug = z.string().min(1).max(100).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Gebruik kleine letters, cijfers en koppeltekens");

export const ENTITIES: Record<string, EntityDef> = {
  categories: {
    delegate: () => db.category as unknown as Delegate,
    permission: "products.manage",
    canDelete: true,
    schema: z.object({
      slug, name: z.string().min(1).max(120), tagline: optStr(300), description: optStr(2000), theme: z.string().max(40).default("default"),
      sortOrder: z.coerce.number().int().default(0), isFuture: z.boolean().default(false), visible: z.boolean().default(true), showInNav: z.boolean().default(true),
      icon: optStr(40), translations: trans(["name", "tagline", "description"]),
    }),
  },
  discounts: {
    delegate: () => db.discountCode as unknown as Delegate,
    permission: "pricing.manage",
    canDelete: true,
    schema: z.object({
      code: z.string().min(2).max(40).transform((v) => v.toUpperCase().replace(/\s/g, "")), description: optStr(300), type: z.enum(["PERCENT", "FIXED"]),
      value: z.coerce.number().int().min(0).max(10_000_000), minOrderCents: z.coerce.number().int().min(0).default(0), maxUses: z.coerce.number().int().min(1).optional().nullable(),
      validFrom: date, validUntil: date, active: z.boolean().default(true), productId: optStr(40),
    }),
  },
  serials: {
    delegate: () => db.serialNumber as unknown as Delegate,
    permission: "products.manage",
    canDelete: true,
    schema: z.object({
      serial: z.string().min(4).max(60).transform((v) => v.toUpperCase().trim()), productId: z.string().max(40), status: z.enum(["AVAILABLE", "SOLD", "RMA", "RETIRED"]).default("AVAILABLE"),
      warrantyUntil: date, notes: optStr(1000),
    }),
  },
  faqs: {
    delegate: () => db.faq as unknown as Delegate,
    permission: "content.manage",
    canDelete: true,
    schema: z.object({
      question: z.string().min(1).max(500), answer: z.string().min(1).max(5000), topic: z.string().max(40).default("general"), productId: optStr(40),
      sortOrder: z.coerce.number().int().default(0), published: z.boolean().default(true), translations: trans(["question", "answer"]),
    }),
  },
  articles: {
    delegate: () => db.article as unknown as Delegate,
    permission: "content.manage",
    canDelete: true,
    schema: z.object({
      slug, type: z.enum(["KB", "MANUAL", "INSTALL", "NEWS", "ANNOUNCEMENT"]), title: z.string().min(1).max(200), excerpt: optStr(500), body: z.string().max(100_000),
      productSlug: optStr(100), published: z.boolean().default(true), publishedAt: date.transform((v) => v ?? new Date()), translations: trans(["title", "excerpt", "body"]),
    }),
  },
  downloads: {
    delegate: () => db.download as unknown as Delegate,
    permission: "content.manage",
    canDelete: true,
    schema: z.object({
      title: z.string().min(1).max(200), type: z.enum(["SOFTWARE", "FIRMWARE", "MANUAL", "DRIVER"]), version: optStr(40),
      url: z.string().max(500).refine((v) => /^(https:\/\/|\/media\/)/.test(v), "Gebruik een https-link of een geüpload bestand (/media/...)"),
      checksum: optStr(128), notes: optStr(2000), productId: optStr(40), published: z.boolean().default(true),
    }),
  },
  incidents: {
    delegate: () => db.incident as unknown as Delegate,
    permission: "support.manage",
    canDelete: true,
    schema: z.object({ title: z.string().min(1).max(200), body: z.string().max(5000), severity: z.enum(["MINOR", "MAJOR", "MAINTENANCE"]), component: z.string().max(60).default("website"), resolvedAt: date }),
  },
  countries: {
    delegate: () => db.country as unknown as Delegate,
    permission: "settings.manage",
    idField: "code",
    canDelete: false,
    schema: z.object({
      code: z.string().regex(/^[A-Z]{2}$/), name: z.string().min(1).max(80), vatRate: z.coerce.number().min(0).max(50), currency: z.string().regex(/^[A-Z]{3}$/).default("EUR"),
      shippingCents: z.coerce.number().int().min(0), freeShippingFromCents: z.coerce.number().int().min(0).optional().nullable(), enabled: z.boolean().default(true), sortOrder: z.coerce.number().int().default(0),
    }),
  },
  legal: {
    delegate: () => db.legalPage as unknown as Delegate,
    permission: "content.manage",
    idField: "slug",
    canDelete: false,
    schema: z.object({ slug, title: z.string().min(1).max(200), body: z.string().max(200_000), reviewed: z.boolean().default(false), translations: trans(["title", "body"]) }),
  },
  emailTemplates: {
    delegate: () => db.emailTemplate as unknown as Delegate,
    permission: "content.manage",
    idField: "key",
    canDelete: true,
    schema: z.object({ key: z.string().regex(/^[a-zA-Z]+$/).max(60), subject: z.string().min(1).max(300), body: z.string().max(20_000), translations: trans(["subject", "body"]) }),
  },
  quotes: {
    delegate: () => db.quoteRequest as unknown as Delegate,
    permission: "orders.manage",
    canCreate: false,
    schema: z.object({ status: z.enum(["NEW", "IN_REVIEW", "QUOTED", "ACCEPTED", "DECLINED", "CLOSED"]), quotedCents: z.coerce.number().int().min(0).optional().nullable(), adminNote: optStr(5000), validUntil: date }),
  },
  returns: {
    delegate: () => db.returnRequest as unknown as Delegate,
    permission: "orders.manage",
    canCreate: false,
    schema: z.object({ status: z.enum(["REQUESTED", "APPROVED", "RECEIVED", "REFUNDED", "REJECTED"]), adminNote: optStr(5000) }),
  },
  contact: {
    delegate: () => db.contactMessage as unknown as Delegate,
    permission: "support.manage",
    canCreate: false,
    canDelete: true,
    schema: z.object({ handled: z.boolean() }),
  },
};
