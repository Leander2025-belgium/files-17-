// Idempotent seed: inserts missing records only — never overwrites data edited in the Admin Center.
// Safe to run on every start/update.
import { PrismaClient } from "@prisma/client";
import { categories, products, compatibility, countries, faqs, articles, legalPages, content } from "./seed-data.mjs";

const db = new PrismaClient();

async function main() {
  let created = { categories: 0, products: 0, countries: 0, content: 0, legal: 0, articles: 0, faqs: 0 };

  for (const c of categories) {
    const exists = await db.category.findUnique({ where: { slug: c.slug } });
    if (exists) continue;
    await db.category.create({
      data: {
        slug: c.slug, name: c.name, tagline: c.tagline, theme: c.theme, sortOrder: c.sortOrder, icon: c.icon ?? null,
        isFuture: !!c.isFuture, showInNav: c.showInNav ?? true, translations: c.translations ?? {},
      },
    });
    created.categories++;
  }

  const newlyCreated = new Set();
  for (const p of products) {
    const exists = await db.product.findUnique({ where: { slug: p.slug } });
    if (exists) continue;
    const cat = await db.category.findUnique({ where: { slug: p.category } });
    const translations = {};
    for (const loc of ["en", "fr", "de"]) {
      translations[loc] = { tagline: p.tr[loc][0], description: p.tr[loc][1], specs: p.specs[loc] };
    }
    await db.product.create({
      data: {
        slug: p.slug, sku: p.sku, name: p.name, tagline: p.tagline, description: p.description,
        categoryId: cat.id, status: p.status ?? "IN_DEVELOPMENT", priceCents: p.priceCents, priceFrom: !!p.priceFrom,
        costCents: 0, stock: 0, specs: p.specs.nl, ports: p.ports ?? [], render: p.render, layout: p.layout ?? "standard",
        featured: !!p.featured, sortOrder: p.sortOrder ?? 0, quoteOnly: !!p.quoteOnly, isConcept: true, translations,
        seoTitle: `${p.name} — Orbit`, seoDescription: p.description.slice(0, 155),
        options: { create: (p.options ?? []).map((o, i) => ({ group: o.group, name: o.name, priceDelta: o.priceDelta ?? 0, costDelta: 0, isDefault: !!o.isDefault, swatch: o.swatch ?? null, sortOrder: i })) },
      },
    });
    newlyCreated.add(p.slug);
    created.products++;
  }

  for (const [slug, list] of Object.entries(compatibility)) {
    if (!newlyCreated.has(slug)) continue;
    const targets = await db.product.findMany({ where: { slug: { in: list } }, select: { id: true } });
    await db.product.update({ where: { slug }, data: { compatibleTo: { connect: targets } } });
  }

  for (const c of countries) {
    const exists = await db.country.findUnique({ where: { code: c.code } });
    if (exists) continue;
    await db.country.create({ data: c });
    created.countries++;
  }

  for (const [key, value] of Object.entries(content)) {
    const exists = await db.contentBlock.findUnique({ where: { key } });
    if (exists) continue;
    await db.contentBlock.create({ data: { key, value } });
    created.content++;
  }

  for (const l of legalPages) {
    const exists = await db.legalPage.findUnique({ where: { slug: l.slug } });
    if (exists) continue;
    await db.legalPage.create({ data: { slug: l.slug, title: l.title, body: l.body, reviewed: false } });
    created.legal++;
  }

  for (const a of articles) {
    const exists = await db.article.findUnique({ where: { slug: a.slug } });
    if (exists) continue;
    await db.article.create({ data: { slug: a.slug, type: a.type, title: a.title, excerpt: a.excerpt, body: a.body, translations: a.tr ?? {} } });
    created.articles++;
  }

  if ((await db.faq.count()) === 0) {
    for (const [i, f] of faqs.entries()) {
      const translations = {};
      for (const loc of ["en", "fr", "de"]) translations[loc] = { question: f.tr[loc][0], answer: f.tr[loc][1] };
      await db.faq.create({ data: { topic: f.topic, question: f.q, answer: f.a, translations, sortOrder: i } });
      created.faqs++;
    }
  }

  console.log(JSON.stringify({ level: "info", msg: "seed.done", created }));
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => db.$disconnect());
