"use client";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { api } from "@/lib/client";

type SpecGroup = { group: string; items: { label: string; value: string }[] };
type Loc = "en" | "fr" | "de";
export type ProductData = {
  id?: string; slug: string; sku: string; name: string; tagline: string | null; description: string | null; categoryId: string; status: string;
  priceCents: number; priceFrom: boolean; costCents: number; compareAtCents: number | null; stock: number; lowStockAlert: number; specs: SpecGroup[];
  ports: string[]; dimensions: string | null; weight: string | null; warranty: string | null; layout: string; render: string | null; featured: boolean; sortOrder: number;
  seoTitle: string | null; seoDescription: string | null; isConcept: boolean; quoteOnly: boolean; translations: Partial<Record<Loc, { tagline?: string; description?: string; specs?: SpecGroup[] }>>;
};
export type OptionRow = { id?: string; group: string; name: string; description: string | null; priceDelta: number; costDelta: number; isDefault: boolean; available: boolean; swatch: string | null };
export type MediaRow = { id: string; type: string; url: string; alt: string | null };

const STATUSES: [string, string][] = [["IN_DEVELOPMENT", "In ontwikkeling"], ["COMING_SOON", "Binnenkort beschikbaar"], ["WAITLIST", "Beschikbaar voor interesselijst"], ["PREORDER", "Pre-order (bestelbaar)"], ["IN_STOCK", "Op voorraad (bestelbaar)"], ["SOLD_OUT", "Tijdelijk uitverkocht"], ["DISCONTINUED", "Niet meer beschikbaar"], ["ON_REQUEST", "Alleen op aanvraag"]];
const GROUPS = ["PROCESSOR", "MEMORY", "STORAGE", "GRAPHICS", "NETWORK", "COLOR", "ACCESSORY", "WARRANTY"];
const GROUP_NL: Record<string, string> = { PROCESSOR: "Processor", MEMORY: "RAM", STORAGE: "SSD-opslag", GRAPHICS: "Videokaart", NETWORK: "Netwerk", COLOR: "Kleur", ACCESSORY: "Accessoire", WARRANTY: "Garantieservice" };
const RENDERS = ["home-mini", "home-pro", "home-ultra", "studio-extreme", "ai-mini", "ai-pro", "ai-ultra", "ai-enterprise", "display-one", "display-pro", "display-ultra", "studio-display-x", "generic"];

const eur = (c: number | null | undefined) => (c == null ? "" : (c / 100).toFixed(2).replace(".", ","));
const nl = (c: number) => (c / 100).toLocaleString("nl-BE", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const cents = (v: string) => (v.trim() === "" ? null : Math.round(parseFloat(v.replace(",", ".")) * 100));
const specsToText = (s: SpecGroup[] = []) => s.flatMap((g) => g.items.map((i) => `${g.group} | ${i.label} | ${i.value}`)).join("\n");
function textToSpecs(t: string): SpecGroup[] {
  const out: SpecGroup[] = [];
  for (const line of t.split("\n")) {
    const parts = line.split("|").map((x) => x.trim());
    if (parts.length < 3 || !parts[1]) continue;
    let g = out.find((x) => x.group === parts[0]);
    if (!g) out.push((g = { group: parts[0], items: [] }));
    g.items.push({ label: parts[1], value: parts.slice(2).join(" | ") });
  }
  return out;
}

export function ProductEditor({ product, categories, options: initialOptions, media: initialMedia, allProducts, compatible, canPrice, baseVat }: {
  product: ProductData; categories: { id: string; name: string }[]; options: OptionRow[]; media: MediaRow[]; allProducts: { id: string; name: string }[]; compatible: string[]; canPrice: boolean; baseVat: number;
}) {
  const router = useRouter();
  const isNew = !product.id;
  const [tab, setTab] = useState(isNew ? "general" : "general");
  const [p, setP] = useState<ProductData>(product);
  const [money, setMoney] = useState({ price: eur(product.priceCents), cost: eur(product.costCents), compare: eur(product.compareAtCents) });
  const [specText, setSpecText] = useState<Record<string, string>>({ nl: specsToText(product.specs), en: specsToText(product.translations.en?.specs), fr: specsToText(product.translations.fr?.specs), de: specsToText(product.translations.de?.specs) });
  const [specLoc, setSpecLoc] = useState("nl");
  const [textLoc, setTextLoc] = useState<Loc>("en");
  const [options, setOptions] = useState<OptionRow[]>(initialOptions);
  const [media, setMedia] = useState<MediaRow[]>(initialMedia);
  const [compat, setCompat] = useState<string[]>(compatible);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [drag, setDrag] = useState<number | null>(null);
  const [videoUrl, setVideoUrl] = useState("");
  const fileInput = useRef<HTMLInputElement>(null);

  const priceC = cents(money.price) ?? 0;
  const costC = cents(money.cost) ?? 0;
  const net = Math.round(priceC / (1 + baseVat / 100));
  const margin = net > 0 && costC > 0 ? Math.round(((net - costC) / net) * 1000) / 10 : null;

  const err = (e: string) => ({ DUPLICATE: "Slug of SKU bestaat al.", PRICING_FORBIDDEN: "Je rol mag geen prijzen wijzigen.", HAS_ORDERS: "Dit product heeft bestellingen en kan niet verwijderd worden. Zet de status op 'Niet meer beschikbaar'.", UNSUPPORTED_TYPE: "Bestandstype niet ondersteund (gebruik JPG, PNG, WebP, GIF, AVIF, MP4 of WebM).", TOO_LARGE: "Bestand is te groot." })[e] ?? `Fout: ${e}`;

  const saveProduct = async () => {
    setBusy(true);
    setMsg(null);
    const translations = { ...p.translations };
    for (const l of ["en", "fr", "de"] as Loc[]) translations[l] = { ...(translations[l] ?? {}), specs: textToSpecs(specText[l] ?? "") };
    const body = { ...p, priceCents: priceC, costCents: costC, compareAtCents: cents(money.compare), specs: textToSpecs(specText.nl), translations };
    delete (body as { id?: string }).id;
    const r = await api<{ id: string; notified?: number }>(isNew ? "/api/admin/products" : `/api/admin/products/${p.id}`, body, isNew ? "POST" : "PATCH");
    setBusy(false);
    if (!r.ok) return setMsg({ ok: false, text: r.fields?.length ? r.fields.map((f) => `${f.path}: ${f.message}`).join(" · ") : err(r.error) });
    if (isNew) router.push(`/admin/products/${r.data.id}`);
    setMsg({ ok: true, text: `Opgeslagen.${r.data.notified ? ` ${r.data.notified} wachtlijst-inschrijvingen verwittigd.` : ""}` });
    router.refresh();
  };

  const saveOptions = async () => {
    setBusy(true);
    const r = await api(`/api/admin/products/${p.id}/options`, { options });
    setBusy(false);
    setMsg(r.ok ? { ok: true, text: "Configuratieopties opgeslagen." } : { ok: false, text: r.fields?.map((f) => `${f.path}: ${f.message}`).join(" · ") || err(r.error) });
    if (r.ok) router.refresh();
  };

  const upload = useCallback(async (files: File[]) => {
    if (!p.id || !files.length) return;
    setBusy(true);
    setMsg(null);
    const fd = new FormData();
    files.forEach((f) => fd.append("files", f, f.name || "geplakt.png"));
    const res = await fetch(`/api/admin/products/${p.id}/media`, { method: "POST", body: fd });
    const data = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) return setMsg({ ok: false, text: err(data.error) });
    setMedia((m) => [...m, ...data.media]);
    setMsg({ ok: true, text: `${data.media.length} bestand(en) geüpload.` });
  }, [p.id]);

  // Paste images directly (Ctrl/Cmd+V) while the media tab is open.
  useEffect(() => {
    if (tab !== "media") return;
    const onPaste = (e: ClipboardEvent) => {
      const files = Array.from(e.clipboardData?.files ?? []).filter((f) => f.type.startsWith("image/") || f.type.startsWith("video/"));
      if (files.length) {
        e.preventDefault();
        upload(files);
      }
    };
    window.addEventListener("paste", onPaste);
    return () => window.removeEventListener("paste", onPaste);
  }, [tab, upload]);

  const persistOrder = async (list: MediaRow[]) => {
    setMedia(list);
    await api(`/api/admin/products/${p.id}/media`, { order: list.map((m) => m.id) }, "PATCH");
  };
  const move = (i: number, d: number) => {
    const j = i + d;
    if (j < 0 || j >= media.length) return;
    const list = [...media];
    [list[i], list[j]] = [list[j], list[i]];
    persistOrder(list);
  };

  const tabs = [["general", "Algemeen"], ["texts", "Teksten en vertalingen"], ["specs", "Specificaties"], ...(isNew ? [] : [["options", "Configurator"], ["media", "Media"], ["relations", "Relaties"]]), ["seo", "SEO"]];
  const input = (k: keyof ProductData, label: string, type = "text", help?: string) => (
    <div>
      <label className="label" htmlFor={`pe-${k}`}>{label}</label>
      <input id={`pe-${k}`} type={type} className="field" value={String(p[k] ?? "")} onChange={(e) => setP({ ...p, [k]: type === "number" ? Number(e.target.value) : e.target.value })} />
      {help && <p className="mt-1 text-xs text-muted">{help}</p>}
    </div>
  );
  const check = (k: keyof ProductData, label: string) => (
    <label className="flex items-center gap-3 text-sm"><input type="checkbox" checked={!!p[k]} onChange={(e) => setP({ ...p, [k]: e.target.checked })} className="h-4 w-4 accent-electric" />{label}</label>
  );
  const saveBar = (onSave: () => void, label = "Opslaan") => (
    <div className="sticky bottom-0 mt-8 flex flex-wrap items-center gap-3 border-t border-line bg-bg/90 py-4 backdrop-blur">
      <button type="button" className="btn-primary" onClick={onSave} disabled={busy}>{label}</button>
      {msg && <p className={`text-sm ${msg.ok ? "text-emerald-500" : "text-red-500"}`} role={msg.ok ? "status" : "alert"}>{msg.text}</p>}
    </div>
  );

  return (
    <div>
      <div className="no-scrollbar mb-6 flex gap-1 overflow-x-auto border-b border-line" role="tablist">
        {tabs.map(([k, l]) => <button key={k} type="button" role="tab" aria-selected={tab === k} onClick={() => { setTab(k); setMsg(null); }} className={`shrink-0 border-b-2 px-4 py-2.5 text-sm ${tab === k ? "border-electric text-fg" : "border-transparent text-muted hover:text-fg"}`}>{l}</button>)}
      </div>

      {tab === "general" && (
        <div>
          <div className="grid gap-5 md:grid-cols-2">
            {input("name", "Productnaam")}
            {input("sku", "SKU", "text", "Hoofdletters, cijfers en koppeltekens")}
            {input("slug", "URL-slug", "text", "Bijvoorbeeld orbit-home-pro")}
            <div><label className="label" htmlFor="pe-cat">Categorie</label><select id="pe-cat" className="field" value={p.categoryId} onChange={(e) => setP({ ...p, categoryId: e.target.value })}>{categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></div>
            <div className="md:col-span-2">
              <label className="label" htmlFor="pe-status">Productstatus</label>
              <select id="pe-status" className="field" value={p.status} onChange={(e) => setP({ ...p, status: e.target.value })}>{STATUSES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
              <p className="mt-1 text-xs text-muted">Alleen ‘Pre-order’ en ‘Op voorraad’ (met voorraad &gt; 0) tonen een bestelknop. Bij een wijziging naar Pre-order, Op voorraad of Binnenkort beschikbaar krijgt de wachtlijst automatisch een e-mail.</p>
            </div>
          </div>
          <fieldset className="mt-8 grid gap-5 rounded-2xl border border-line p-5 md:grid-cols-3" disabled={!canPrice}>
            <legend className="px-1 text-sm font-medium">Prijzen {canPrice ? "" : "(alleen lezen voor jouw rol)"}</legend>
            <div><label className="label" htmlFor="pe-price">Verkoopprijs incl. {baseVat}% btw (€)</label><input id="pe-price" inputMode="decimal" className="field" value={money.price} onChange={(e) => setMoney({ ...money, price: e.target.value })} /><p className="mt-1 text-xs text-muted">Excl. btw: € {nl(net)}</p></div>
            <div><label className="label" htmlFor="pe-cost">Kostprijs excl. btw (€)</label><input id="pe-cost" inputMode="decimal" className="field" value={money.cost} onChange={(e) => setMoney({ ...money, cost: e.target.value })} /><p className="mt-1 text-xs text-muted">Brutowinst: {costC ? `€ ${nl(net - costC)}` : "—"}</p></div>
            <div><p className="label">Brutowinstmarge</p><p className={`type-wide text-2xl ${margin != null && margin < 15 ? "text-amber-500" : ""}`}>{margin == null ? "—" : `${String(margin).replace(".", ",")}%`}</p><p className="mt-1 text-xs text-muted">Automatisch berekend op de prijs excl. btw.</p></div>
            <div><label className="label" htmlFor="pe-compare">Oude prijs incl. btw (€, optioneel)</label><input id="pe-compare" inputMode="decimal" className="field" value={money.compare} onChange={(e) => setMoney({ ...money, compare: e.target.value })} /></div>
            <div className="flex items-end">{check("priceFrom", "Toon als ‘vanaf’-prijs")}</div>
          </fieldset>
          <div className="mt-8 grid gap-5 md:grid-cols-3">
            {input("stock", "Voorraad", "number")}
            {input("lowStockAlert", "Waarschuwing bij voorraad ≤", "number")}
            {input("sortOrder", "Sorteervolgorde", "number")}
            <div><label className="label" htmlFor="pe-layout">Presentatie</label><select id="pe-layout" className="field" value={p.layout} onChange={(e) => setP({ ...p, layout: e.target.value })}><option value="standard">Standaard</option><option value="cinematic">Cinematografisch (donker)</option><option value="enterprise">Enterprise (offerteconfigurator)</option></select></div>
            <div><label className="label" htmlFor="pe-render">Ingebouwde render</label><select id="pe-render" className="field" value={p.render ?? ""} onChange={(e) => setP({ ...p, render: e.target.value || null })}><option value="">—</option>{RENDERS.map((r) => <option key={r} value={r}>{r}</option>)}</select><p className="mt-1 text-xs text-muted">Wordt gebruikt zolang er geen eigen foto is geüpload.</p></div>
            <div className="space-y-3 pt-6">{check("featured", "Uitgelicht op homepage")}{check("isConcept", "Productconcept (indicatieve prijs)")}{check("quoteOnly", "Alleen via offerte")}</div>
            {input("dimensions", "Afmetingen")}
            {input("weight", "Gewicht")}
            <div><label className="label" htmlFor="pe-ports">Aansluitingen (komma-gescheiden)</label><input id="pe-ports" className="field" value={p.ports.join(", ")} onChange={(e) => setP({ ...p, ports: e.target.value.split(",").map((x) => x.trim()).filter(Boolean) })} /></div>
            <div className="md:col-span-3"><label className="label" htmlFor="pe-warranty">Garantie-informatie (optioneel)</label><textarea id="pe-warranty" rows={2} className="field" value={p.warranty ?? ""} onChange={(e) => setP({ ...p, warranty: e.target.value || null })} /></div>
          </div>
          {saveBar(saveProduct, isNew ? "Product aanmaken" : "Opslaan")}
        </div>
      )}

      {tab === "texts" && (
        <div className="grid gap-6">
          <div className="grid gap-5">
            <p className="text-sm font-medium">Nederlands (standaard)</p>
            <div><label className="label" htmlFor="pe-tag">Slogan</label><input id="pe-tag" className="field" value={p.tagline ?? ""} onChange={(e) => setP({ ...p, tagline: e.target.value })} /></div>
            <div><label className="label" htmlFor="pe-desc">Beschrijving</label><textarea id="pe-desc" rows={4} className="field" value={p.description ?? ""} onChange={(e) => setP({ ...p, description: e.target.value })} /></div>
          </div>
          <fieldset className="rounded-2xl border border-line p-5">
            <legend className="px-1 text-sm font-medium">Vertalingen</legend>
            <div className="mb-4 flex gap-1">{(["en", "fr", "de"] as Loc[]).map((l) => <button key={l} type="button" onClick={() => setTextLoc(l)} className={`rounded-full px-3 py-1 text-xs uppercase ${textLoc === l ? "bg-electric-600 text-white" : "bg-raised"}`}>{l}</button>)}</div>
            <div className="grid gap-4">
              <div><label className="label" htmlFor="pe-ttag">Slogan ({textLoc.toUpperCase()})</label><input id="pe-ttag" className="field" value={p.translations[textLoc]?.tagline ?? ""} onChange={(e) => setP({ ...p, translations: { ...p.translations, [textLoc]: { ...(p.translations[textLoc] ?? {}), tagline: e.target.value } } })} /></div>
              <div><label className="label" htmlFor="pe-tdesc">Beschrijving ({textLoc.toUpperCase()})</label><textarea id="pe-tdesc" rows={4} className="field" value={p.translations[textLoc]?.description ?? ""} onChange={(e) => setP({ ...p, translations: { ...p.translations, [textLoc]: { ...(p.translations[textLoc] ?? {}), description: e.target.value } } })} /></div>
            </div>
          </fieldset>
          {saveBar(saveProduct)}
        </div>
      )}

      {tab === "specs" && (
        <div>
          <p className="mb-3 text-sm text-muted">Eén specificatie per regel: <code>Groep | Label | Waarde</code>. Groepen worden automatisch samengevoegd. Vertalingen zijn optioneel; leeg = Nederlands.</p>
          <div className="mb-3 flex gap-1">{["nl", "en", "fr", "de"].map((l) => <button key={l} type="button" onClick={() => setSpecLoc(l)} className={`rounded-full px-3 py-1 text-xs uppercase ${specLoc === l ? "bg-electric-600 text-white" : "bg-raised"}`}>{l}</button>)}</div>
          <label htmlFor="pe-specs" className="sr-only">Specificaties</label>
          <textarea id="pe-specs" rows={16} className="field font-mono text-sm" value={specText[specLoc] ?? ""} onChange={(e) => setSpecText({ ...specText, [specLoc]: e.target.value })} />
          <p className="mt-2 text-xs text-muted">{textToSpecs(specText[specLoc] ?? "").reduce((s, g) => s + g.items.length, 0)} specificaties in {textToSpecs(specText[specLoc] ?? "").length} groepen.</p>
          {saveBar(saveProduct)}
        </div>
      )}

      {tab === "options" && (
        <div>
          <p className="mb-4 text-sm text-muted">Meerprijzen zijn inclusief {baseVat}% btw. Per groep kiest de klant één optie (accessoires: meerdere). Markeer per groep de standaardkeuze.</p>
          <div className="overflow-x-auto rounded-2xl border border-line">
            <table className="w-full min-w-[900px] text-sm">
              <thead className="bg-surface text-xs text-muted"><tr><th className="px-3 py-2 text-left">Groep</th><th className="px-3 py-2 text-left">Naam</th><th className="px-3 py-2 text-left">Meerprijs €</th><th className="px-3 py-2 text-left">Meerkost €</th><th className="px-3 py-2">Standaard</th><th className="px-3 py-2">Beschikbaar</th><th className="px-3 py-2 text-left">Kleur</th><th /></tr></thead>
              <tbody className="divide-y divide-line">
                {options.map((o, i) => {
                  const upd = (patch: Partial<OptionRow>) => setOptions(options.map((x, j) => (j === i ? { ...x, ...patch } : x)));
                  return (
                    <tr key={o.id ?? `new-${i}`}>
                      <td className="px-3 py-2"><select aria-label="Groep" className="field !py-1.5" value={o.group} onChange={(e) => upd({ group: e.target.value })}>{GROUPS.map((g) => <option key={g} value={g}>{GROUP_NL[g]}</option>)}</select></td>
                      <td className="px-3 py-2"><input aria-label="Naam" className="field !py-1.5" value={o.name} onChange={(e) => upd({ name: e.target.value })} /></td>
                      <td className="px-3 py-2"><input aria-label="Meerprijs" disabled={!canPrice} className="field !py-1.5 w-28" defaultValue={eur(o.priceDelta)} onBlur={(e) => upd({ priceDelta: cents(e.target.value) ?? 0 })} /></td>
                      <td className="px-3 py-2"><input aria-label="Meerkost" disabled={!canPrice} className="field !py-1.5 w-28" defaultValue={eur(o.costDelta)} onBlur={(e) => upd({ costDelta: cents(e.target.value) ?? 0 })} /></td>
                      <td className="px-3 py-2 text-center"><input aria-label="Standaard" type="checkbox" className="h-4 w-4 accent-electric" checked={o.isDefault} onChange={(e) => setOptions(options.map((x, j) => (j === i ? { ...x, isDefault: e.target.checked } : x.group === o.group && e.target.checked && o.group !== "ACCESSORY" ? { ...x, isDefault: false } : x)))} /></td>
                      <td className="px-3 py-2 text-center"><input aria-label="Beschikbaar" type="checkbox" className="h-4 w-4 accent-electric" checked={o.available} onChange={(e) => upd({ available: e.target.checked })} /></td>
                      <td className="px-3 py-2">{o.group === "COLOR" && <input aria-label="Kleurcode" type="color" value={o.swatch ?? "#888888"} onChange={(e) => upd({ swatch: e.target.value })} className="h-8 w-10 rounded" />}</td>
                      <td className="px-3 py-2 text-right whitespace-nowrap">
                        <button type="button" className="px-1 text-muted hover:text-fg" aria-label="Omhoog" onClick={() => i > 0 && setOptions(options.map((x, j) => (j === i - 1 ? options[i] : j === i ? options[i - 1] : x)))}>↑</button>
                        <button type="button" className="px-1 text-muted hover:text-fg" aria-label="Omlaag" onClick={() => i < options.length - 1 && setOptions(options.map((x, j) => (j === i + 1 ? options[i] : j === i ? options[i + 1] : x)))}>↓</button>
                        <button type="button" className="ml-2 text-red-500" onClick={() => setOptions(options.filter((_, j) => j !== i))}>Verwijderen</button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            {!options.length && <p className="p-6 text-center text-sm text-muted">Nog geen configuratieopties.</p>}
          </div>
          <button type="button" className="btn-secondary btn-sm mt-4" onClick={() => setOptions([...options, { group: "MEMORY", name: "", description: null, priceDelta: 0, costDelta: 0, isDefault: false, available: true, swatch: null }])}>Optie toevoegen</button>
          {saveBar(saveOptions, "Configuratie opslaan")}
        </div>
      )}

      {tab === "media" && (
        <div>
          <div
            className="grid place-items-center rounded-2xl border-2 border-dashed border-line p-10 text-center"
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => { e.preventDefault(); if (drag === null) upload(Array.from(e.dataTransfer.files)); }}
          >
            <p className="font-medium">Sleep afbeeldingen of video's hierheen</p>
            <p className="mt-1 text-sm text-muted">of plak een afbeelding met Ctrl/Cmd + V. JPG, PNG, WebP, GIF, AVIF (max. 15 MB) of MP4/WebM (max. 150 MB). Afbeeldingen worden automatisch geoptimaliseerd en ontdaan van metadata.</p>
            <button type="button" className="btn-secondary btn-sm mt-4" onClick={() => fileInput.current?.click()} disabled={busy}>Bestanden kiezen</button>
            <input ref={fileInput} type="file" multiple accept="image/*,video/mp4,video/webm" className="hidden" onChange={(e) => { upload(Array.from(e.target.files ?? [])); e.target.value = ""; }} />
          </div>
          <form className="mt-4 flex flex-wrap gap-2" onSubmit={async (e) => { e.preventDefault(); const r = await api<{ media: MediaRow[] }>(`/api/admin/products/${p.id}/media`, { url: videoUrl }); if (r.ok) { setMedia([...media, ...r.data.media]); setVideoUrl(""); } else setMsg({ ok: false, text: r.fields?.[0]?.message ?? err(r.error) }); }}>
            <label htmlFor="pe-video" className="sr-only">Video-URL</label>
            <input id="pe-video" className="field min-w-0 flex-1 !py-2" placeholder="YouTube- of Vimeo-link toevoegen" value={videoUrl} onChange={(e) => setVideoUrl(e.target.value)} />
            <button className="btn-secondary btn-sm">Video toevoegen</button>
          </form>
          {busy && <p className="mt-3 text-sm text-muted" role="status">Bezig met uploaden…</p>}
          {msg && <p className={`mt-3 text-sm ${msg.ok ? "text-emerald-500" : "text-red-500"}`} role={msg.ok ? "status" : "alert"}>{msg.text}</p>}
          <p className="mt-6 text-sm text-muted">Sleep om te herschikken. De eerste afbeelding is de hoofdafbeelding.</p>
          <ul className="mt-3 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {media.map((m, i) => (
              <li key={m.id} draggable onDragStart={() => setDrag(i)} onDragEnd={() => setDrag(null)} onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => { e.preventDefault(); e.stopPropagation(); if (drag === null || drag === i) return; const list = [...media]; const [it] = list.splice(drag, 1); list.splice(i, 0, it); setDrag(null); persistOrder(list); }}
                className={`panel cursor-move overflow-hidden ${drag === i ? "opacity-50" : ""}`}>
                <div className="relative aspect-[4/3] bg-raised">
                  {m.type === "IMAGE" ? <Image src={m.url} alt={m.alt ?? ""} fill sizes="240px" className="object-contain" /> : m.type === "VIDEO" ? <video src={m.url} className="h-full w-full object-cover" muted /> : <p className="grid h-full place-items-center p-3 text-center text-xs text-muted">Video: {m.url}</p>}
                  {i === 0 && <span className="absolute left-2 top-2 rounded-full bg-electric-600 px-2 py-0.5 text-[11px] text-white">Hoofdafbeelding</span>}
                </div>
                <div className="space-y-2 p-3">
                  <input aria-label="Alternatieve tekst" className="field !py-1.5 text-xs" defaultValue={m.alt ?? ""} placeholder="Alternatieve tekst" onBlur={(e) => api(`/api/admin/products/${p.id}/media`, { alt: { id: m.id, alt: e.target.value } }, "PATCH")} />
                  <div className="flex justify-between text-xs">
                    <span><button type="button" onClick={() => move(i, -1)} aria-label="Naar links" className="px-1">←</button><button type="button" onClick={() => move(i, 1)} aria-label="Naar rechts" className="px-1">→</button></span>
                    <button type="button" className="text-red-500" onClick={async () => { if (!confirm("Media verwijderen?")) return; const r = await api(`/api/admin/products/${p.id}/media`, { id: m.id }, "DELETE"); if (r.ok) setMedia(media.filter((x) => x.id !== m.id)); }}>Verwijderen</button>
                  </div>
                </div>
              </li>
            ))}
          </ul>
          {!media.length && <p className="mt-4 text-sm text-muted">Nog geen eigen media. De ingebouwde Orbit-render wordt getoond.</p>}
        </div>
      )}

      {tab === "relations" && (
        <div>
          <p className="mb-4 text-sm text-muted">Compatibele producten worden op de productpagina getoond.</p>
          <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {allProducts.filter((x) => x.id !== p.id).map((x) => (
              <li key={x.id}><label className="flex items-center gap-3 text-sm"><input type="checkbox" className="h-4 w-4 accent-electric" checked={compat.includes(x.id)} onChange={(e) => setCompat(e.target.checked ? [...compat, x.id] : compat.filter((c) => c !== x.id))} />{x.name}</label></li>
            ))}
          </ul>
          {saveBar(async () => { setBusy(true); const r = await api(`/api/admin/products/${p.id}/compat`, { ids: compat }, "PUT"); setBusy(false); setMsg(r.ok ? { ok: true, text: "Opgeslagen." } : { ok: false, text: err(r.error) }); })}
        </div>
      )}

      {tab === "seo" && (
        <div className="grid gap-5">
          <div><label className="label" htmlFor="pe-seot">SEO-titel</label><input id="pe-seot" className="field" maxLength={200} value={p.seoTitle ?? ""} onChange={(e) => setP({ ...p, seoTitle: e.target.value })} /><p className="mt-1 text-xs text-muted">{(p.seoTitle ?? "").length}/60 aanbevolen</p></div>
          <div><label className="label" htmlFor="pe-seod">SEO-beschrijving</label><textarea id="pe-seod" rows={3} maxLength={320} className="field" value={p.seoDescription ?? ""} onChange={(e) => setP({ ...p, seoDescription: e.target.value })} /><p className="mt-1 text-xs text-muted">{(p.seoDescription ?? "").length}/155 aanbevolen</p></div>
          <p className="text-xs text-muted">Product structured data (schema.org) wordt alleen uitgezonden wanneer het product bestelbaar is.</p>
          {saveBar(saveProduct)}
        </div>
      )}
    </div>
  );
}
