// Generates Orbit's original brand assets as SVG: product renders, logos, app icons.
// Run: node scripts/generate-assets.mjs   (output: public/products/renders, public/logos, public/icons)
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "public");
const W = 1200, H = 900;
const C30 = Math.cos(Math.PI / 6), S30 = 0.5;

const pt = (p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`;
const add = (a, b) => [a[0] + b[0], a[1] + b[1]];

function defs(id, accent = "#2E7BFF") {
  return `
  <defs>
    <linearGradient id="${id}-top" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#F4F5F7"/><stop offset="0.55" stop-color="#C9CDD3"/><stop offset="1" stop-color="#9DA3AC"/>
    </linearGradient>
    <linearGradient id="${id}-topdark" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#4A4F58"/><stop offset="0.6" stop-color="#262930"/><stop offset="1" stop-color="#15171B"/>
    </linearGradient>
    <linearGradient id="${id}-right" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="#3A3E46"/><stop offset="1" stop-color="#1B1D22"/>
    </linearGradient>
    <linearGradient id="${id}-left" x1="1" y1="0" x2="0" y2="0">
      <stop offset="0" stop-color="#8C929B"/><stop offset="1" stop-color="#5D626B"/>
    </linearGradient>
    <linearGradient id="${id}-leftdark" x1="1" y1="0" x2="0" y2="0">
      <stop offset="0" stop-color="#2A2D34"/><stop offset="1" stop-color="#121418"/>
    </linearGradient>
    <linearGradient id="${id}-sheen" x1="0" y1="0" x2="1" y2="0.3">
      <stop offset="0.3" stop-color="#fff" stop-opacity="0"/><stop offset="0.5" stop-color="#fff" stop-opacity="0.55"/><stop offset="0.62" stop-color="#fff" stop-opacity="0"/>
    </linearGradient>
    <linearGradient id="${id}-glow" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="${accent}" stop-opacity="0"/><stop offset="0.5" stop-color="${accent}"/><stop offset="1" stop-color="${accent}" stop-opacity="0"/>
    </linearGradient>
    <radialGradient id="${id}-floor" cx="0.5" cy="0.5" r="0.5">
      <stop offset="0" stop-color="#000" stop-opacity="0.55"/><stop offset="1" stop-color="#000" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="${id}-halo" cx="0.5" cy="0.5" r="0.5">
      <stop offset="0" stop-color="${accent}" stop-opacity="0.35"/><stop offset="1" stop-color="${accent}" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="${id}-screen" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#07152E"/><stop offset="0.5" stop-color="#030812"/><stop offset="1" stop-color="#000"/>
    </linearGradient>
    <linearGradient id="${id}-glare" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#fff" stop-opacity="0.14"/><stop offset="0.35" stop-color="#fff" stop-opacity="0.03"/><stop offset="0.36" stop-color="#fff" stop-opacity="0"/>
    </linearGradient>
    <filter id="${id}-blur" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="18"/></filter>
    <filter id="${id}-soft" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="5"/></filter>
  </defs>`;
}

/** Isometric box. o = back-top corner. Returns svg + key points. */
function box(id, o, w, d, h, opts = {}) {
  const R = [C30 * w, S30 * w];
  const L = [-C30 * d, S30 * d];
  const D = [0, h];
  const p0 = o, p1 = add(o, R), p2 = add(add(o, R), L), p3 = add(o, L);
  const top = opts.dark ? `url(#${id}-topdark)` : `url(#${id}-top)`;
  const left = opts.dark ? `url(#${id}-leftdark)` : `url(#${id}-left)`;
  const right = `url(#${id}-right)`;
  const s = [];
  s.push(`<polygon points="${pt(p3)} ${pt(p2)} ${pt(add(p2, D))} ${pt(add(p3, D))}" fill="${left}"/>`);
  s.push(`<polygon points="${pt(p2)} ${pt(p1)} ${pt(add(p1, D))} ${pt(add(p2, D))}" fill="${right}"/>`);
  s.push(`<polygon points="${pt(p0)} ${pt(p1)} ${pt(p2)} ${pt(p3)}" fill="${top}"/>`);
  s.push(`<polygon points="${pt(p0)} ${pt(p1)} ${pt(p2)} ${pt(p3)}" fill="url(#${id}-sheen)" opacity="${opts.dark ? 0.25 : 0.7}"/>`);
  // Edge highlights (chamfered aluminium)
  s.push(`<polyline points="${pt(p3)} ${pt(p2)} ${pt(p1)}" fill="none" stroke="#fff" stroke-opacity="${opts.dark ? 0.25 : 0.85}" stroke-width="2"/>`);
  s.push(`<line x1="${p2[0]}" y1="${p2[1]}" x2="${p2[0]}" y2="${p2[1] + h}" stroke="#fff" stroke-opacity="0.18" stroke-width="1.5"/>`);
  return { svg: s.join(""), p0, p1, p2, p3, R, L, D };
}

/** Point on the left (front-left) face: u along width-left edge (0..1 from p3 to p2), v down (0..1). */
const onLeft = (b, u, v) => add(add(b.p3, [(b.p2[0] - b.p3[0]) * u, (b.p2[1] - b.p3[1]) * u]), [0, b.D[1] * v]);
const onRight = (b, u, v) => add(add(b.p2, [(b.p1[0] - b.p2[0]) * u, (b.p1[1] - b.p2[1]) * u]), [0, b.D[1] * v]);
const onTop = (b, u, v) => add(add(b.p0, [b.R[0] * u, b.R[1] * u]), [b.L[0] * v, b.L[1] * v]);

function leftFaceLine(b, u0, u1, v, color, width = 4, id) {
  const a = onLeft(b, u0, v), c = onLeft(b, u1, v);
  return `<line x1="${a[0]}" y1="${a[1]}" x2="${c[0]}" y2="${c[1]}" stroke="${color}" stroke-width="${width}" stroke-linecap="round"/>` +
    (id ? `<line x1="${a[0]}" y1="${a[1]}" x2="${c[0]}" y2="${c[1]}" stroke="${color}" stroke-width="${width * 4}" stroke-linecap="round" opacity="0.35" filter="url(#${id}-soft)"/>` : "");
}

/** Orbit ring emblem projected onto the top face. */
function topEmblem(b, u, v, r, color = "#16181C") {
  const c = onTop(b, u, v);
  return `<g transform="translate(${c[0]},${c[1]}) scale(1,0.5) rotate(0)"><ellipse rx="${r}" ry="${r * 0.42}" fill="none" stroke="${color}" stroke-opacity="0.55" stroke-width="3" transform="rotate(-18)"/><circle r="${r * 0.26}" fill="${color}" fill-opacity="0.6"/></g>`;
}

function floor(id, cx, cy, rx) {
  return `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${rx * 0.16}" fill="url(#${id}-floor)" filter="url(#${id}-blur)"/>`;
}

function halo(id, cx, cy, r) {
  return `<circle cx="${cx}" cy="${cy}" r="${r}" fill="url(#${id}-halo)"/>`;
}

function svg(id, body, accent) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="Orbit product render">${defs(id, accent)}${body}</svg>\n`;
}

function ports(b, u0, n, v, kind = "eth") {
  let s = "";
  for (let i = 0; i < n; i++) {
    const u = u0 + i * 0.075;
    const a = onRight(b, u, v), c = onRight(b, u + 0.055, v + (kind === "eth" ? 0.22 : 0.12));
    const pa = onRight(b, u + 0.055, v), pb = onRight(b, u, v + (kind === "eth" ? 0.22 : 0.12));
    s += `<polygon points="${pt(a)} ${pt(pa)} ${pt(c)} ${pt(pb)}" fill="#08090B" stroke="#5A5F68" stroke-width="1"/>`;
  }
  return s;
}

function vents(b, rows, cols, v0, v1, face = "left") {
  let s = "";
  const fn = face === "left" ? onLeft : onRight;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const u = 0.12 + (c / cols) * 0.76, v = v0 + (r / rows) * (v1 - v0);
      const p = fn(b, u, v);
      s += `<circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="2.6" fill="#0A0B0D" opacity="0.75"/>`;
    }
  }
  return s;
}

// ───────── Renders ─────────
const renders = {};

renders["home-mini"] = (() => {
  const id = "hm";
  const b = box(id, [600, 300], 300, 300, 120);
  return svg(id, halo(id, 600, 470, 420) + floor(id, 600, 720, 360) + b.svg + topEmblem(b, 0.5, 0.5, 46) + leftFaceLine(b, 0.2, 0.8, 0.82, "#2E7BFF", 3, id));
})();

renders["home-pro"] = (() => {
  const id = "hp";
  const b = box(id, [640, 270], 380, 330, 140);
  return svg(id, halo(id, 600, 470, 440) + floor(id, 600, 735, 400) + b.svg + topEmblem(b, 0.5, 0.5, 54) + leftFaceLine(b, 0.15, 0.85, 0.82, "#2E7BFF", 3, id) + ports(b, 0.18, 2, 0.35) + ports(b, 0.42, 3, 0.4, "usb"));
})();

renders["home-ultra"] = (() => {
  const id = "hu";
  const b = box(id, [620, 200], 340, 340, 300, { dark: false });
  return svg(id, halo(id, 600, 450, 460) + floor(id, 600, 770, 400) + b.svg + topEmblem(b, 0.5, 0.5, 52) + vents(b, 9, 10, 0.18, 0.72) + leftFaceLine(b, 0.12, 0.88, 0.9, "#2E7BFF", 3, id) + ports(b, 0.2, 2, 0.6) + ports(b, 0.45, 2, 0.62, "usb"));
})();

renders["studio-extreme"] = (() => {
  const id = "st";
  const b = box(id, [687, 120], 200, 400, 410, { dark: true });
  // Glass side panel (right face) with glowing interior
  const g0 = onRight(b, 0.08, 0.06), g1 = onRight(b, 0.92, 0.06), g2 = onRight(b, 0.92, 0.94), g3 = onRight(b, 0.08, 0.94);
  const glass = `<polygon points="${pt(g0)} ${pt(g1)} ${pt(g2)} ${pt(g3)}" fill="#05070B" stroke="#3C414B" stroke-width="1.5"/>`;
  const inner = [0.3, 0.5, 0.7].map((v, i) => {
    const a = onRight(b, 0.2, v), c = onRight(b, 0.8, v);
    return `<line x1="${a[0]}" y1="${a[1]}" x2="${c[0]}" y2="${c[1]}" stroke="#2E7BFF" stroke-width="${i === 1 ? 10 : 4}" stroke-linecap="round" opacity="${i === 1 ? 0.9 : 0.5}" filter="url(#${id}-soft)"/>`;
  }).join("");
  const fan = (() => { const c = onRight(b, 0.5, 0.32); return `<g transform="translate(${c[0]},${c[1]}) skewY(-30)"><circle r="52" fill="none" stroke="#2E7BFF" stroke-opacity="0.8" stroke-width="3"/><circle r="32" fill="none" stroke="#7DB2FF" stroke-opacity="0.35" stroke-width="10"/></g>`; })();
  const glare = `<polygon points="${pt(g0)} ${pt(onRight(b, 0.45, 0.06))} ${pt(onRight(b, 0.08, 0.55))}" fill="#fff" opacity="0.07"/>`;
  const slit = leftFaceLine(b, 0.5, 0.5, 0.08, "#2E7BFF", 4, id);
  const vslit = (() => { const a = onLeft(b, 0.5, 0.1), c = onLeft(b, 0.5, 0.9); return `<line x1="${a[0]}" y1="${a[1]}" x2="${c[0]}" y2="${c[1]}" stroke="#2E7BFF" stroke-width="3"/><line x1="${a[0]}" y1="${a[1]}" x2="${c[0]}" y2="${c[1]}" stroke="#2E7BFF" stroke-width="16" opacity="0.35" filter="url(#${id}-soft)"/>`; })();
  return svg(id, halo(id, 600, 450, 520) + floor(id, 600, 790, 360) + b.svg + glass + inner + fan + glare + slit + vslit + topEmblem(b, 0.5, 0.5, 40, "#9CA2AB"));
})();

renders["ai-mini"] = (() => {
  const id = "am";
  const cx = 600, top = 360, rx = 190, ry = 62, h = 210;
  const body = `
    <path d="M${cx - rx},${top} L${cx - rx},${top + h} A${rx},${ry} 0 0 0 ${cx + rx},${top + h} L${cx + rx},${top} Z" fill="url(#${id}-right)"/>
    <path d="M${cx - rx},${top} L${cx - rx},${top + h} A${rx},${ry} 0 0 0 ${cx},${top + h + ry} L${cx},${top + ry} A${rx},${ry} 0 0 1 ${cx - rx},${top} Z" fill="url(#${id}-left)" opacity="0.55"/>
    ${Array.from({ length: 14 }, (_, i) => `<path d="M${cx - rx + 4},${top + 30 + i * 12} A${rx - 4},${ry - 2} 0 0 0 ${cx + rx - 4},${top + 30 + i * 12}" fill="none" stroke="#0B0C0F" stroke-opacity="0.35" stroke-width="2" stroke-dasharray="2 5"/>`).join("")}
    <ellipse cx="${cx}" cy="${top}" rx="${rx}" ry="${ry}" fill="url(#${id}-top)"/>
    <ellipse cx="${cx}" cy="${top}" rx="${rx}" ry="${ry}" fill="url(#${id}-sheen)" opacity="0.7"/>
    <ellipse cx="${cx}" cy="${top}" rx="${rx - 34}" ry="${ry - 12}" fill="none" stroke="#2E7BFF" stroke-width="5"/>
    <ellipse cx="${cx}" cy="${top}" rx="${rx - 34}" ry="${ry - 12}" fill="none" stroke="#2E7BFF" stroke-width="22" opacity="0.35" filter="url(#${id}-soft)"/>
    ${[0, 90, 180, 270].map((a) => { const r = (a * Math.PI) / 180; return `<circle cx="${cx + Math.cos(r) * (rx - 70)}" cy="${top + Math.sin(r) * (ry - 24)}" r="3" fill="#16181C"/>`; }).join("")}
    <circle cx="${cx}" cy="${top}" r="10" fill="#16181C" opacity="0.6"/>`;
  return svg(id, halo(id, 600, 470, 400) + floor(id, 600, 690, 300) + body);
})();

renders["ai-pro"] = (() => {
  const id = "ap";
  const b = box(id, [640, 180], 140, 380, 420);
  const strip = (() => { const a = onLeft(b, 0.1, 0.5), c = onLeft(b, 0.9, 0.5); return `<line x1="${a[0]}" y1="${a[1]}" x2="${c[0]}" y2="${c[1]}" stroke="#2E7BFF" stroke-width="4"/><line x1="${a[0]}" y1="${a[1]}" x2="${c[0]}" y2="${c[1]}" stroke="#2E7BFF" stroke-width="18" opacity="0.3" filter="url(#${id}-soft)"/>`; })();
  return svg(id, halo(id, 600, 450, 420) + floor(id, 600, 760, 320) + b.svg + strip + vents(b, 6, 6, 0.65, 0.9) + topEmblem(b, 0.5, 0.5, 30));
})();

renders["ai-ultra"] = (() => {
  const id = "au";
  const b = box(id, [687, 120], 200, 400, 410);
  const rings = [0.28, 0.5, 0.72].map((v) => { const c = onLeft(b, 0.5, v); return `<g transform="translate(${c[0]},${c[1]}) skewY(30)"><circle r="46" fill="#1B1D22" stroke="#9CA2AB" stroke-opacity="0.5" stroke-width="2"/><circle r="34" fill="none" stroke="#2E7BFF" stroke-width="3"/><circle r="34" fill="none" stroke="#2E7BFF" stroke-width="12" opacity="0.3" filter="url(#${id}-soft)"/></g>`; }).join("");
  return svg(id, halo(id, 600, 450, 520) + floor(id, 600, 790, 360) + b.svg + rings + ports(b, 0.3, 3, 0.12) + topEmblem(b, 0.5, 0.5, 40));
})();

renders["ai-enterprise"] = (() => {
  const id = "ae";
  let body = halo(id, 600, 450, 540) + floor(id, 600, 770, 440);
  const units = [1, 0];
  units.forEach((u) => {
    const b = box(id, [522, 240 + u * 122], 440, 260, 114, { dark: true });
    body += b.svg;
    for (let i = 0; i < 8; i++) {
      const a = onLeft(b, 0.08 + i * 0.105, 0.18), c = onLeft(b, 0.08 + i * 0.105 + 0.085, 0.82);
      const pa = onLeft(b, 0.08 + i * 0.105 + 0.085, 0.18), pb = onLeft(b, 0.08 + i * 0.105, 0.82);
      body += `<polygon points="${pt(a)} ${pt(pa)} ${pt(c)} ${pt(pb)}" fill="#0C0D10" stroke="#3C414B" stroke-width="1"/>`;
      const led = onLeft(b, 0.08 + i * 0.105 + 0.07, 0.3);
      body += `<circle cx="${led[0]}" cy="${led[1]}" r="3" fill="#2E7BFF"/>`;
    }
    body += leftFaceLine(b, 0.02, 0.98, 0.95, "#2E7BFF", 2, id);
  });
  return svg(id, body);
})();

function wallpaper(id, x, y, w, h) {
  const cx = x + w * 0.62, cy = y + h * 0.58;
  return `
    <rect x="${x}" y="${y}" width="${w}" height="${h}" fill="url(#${id}-screen)"/>
    <g clip-path="url(#${id}-clip)">
      <ellipse cx="${cx}" cy="${cy}" rx="${w * 0.46}" ry="${h * 0.2}" fill="none" stroke="#2E7BFF" stroke-width="${Math.max(2, w / 260)}" transform="rotate(-16 ${cx} ${cy})"/>
      <ellipse cx="${cx}" cy="${cy}" rx="${w * 0.46}" ry="${h * 0.2}" fill="none" stroke="#2E7BFF" stroke-width="${w / 40}" opacity="0.25" filter="url(#${id}-soft)" transform="rotate(-16 ${cx} ${cy})"/>
      <ellipse cx="${cx}" cy="${cy}" rx="${w * 0.3}" ry="${h * 0.12}" fill="none" stroke="#7DB2FF" stroke-opacity="0.4" stroke-width="1.5" transform="rotate(-16 ${cx} ${cy})"/>
      <circle cx="${cx}" cy="${cy}" r="${h * 0.11}" fill="#0B1A33"/>
      <circle cx="${cx}" cy="${cy}" r="${h * 0.11}" fill="none" stroke="#C7CBD1" stroke-opacity="0.35" stroke-width="1.5"/>
      <circle cx="${cx - w * 0.43}" cy="${cy + h * 0.1}" r="${Math.max(3, w / 140)}" fill="#7DB2FF"/>
    </g>
    <rect x="${x}" y="${y}" width="${w}" height="${h}" fill="url(#${id}-glare)"/>`;
}

function monitor(id, { w, h, bezel = 10, frame = "#1B1D22", stand = "slim", curve = 0, silver = false }) {
  const x = (W - w) / 2, y = 400 - h / 2 - 40;
  const clip = `<clipPath id="${id}-clip"><rect x="${x + bezel}" y="${y + bezel}" width="${w - bezel * 2}" height="${h - bezel * 2}"/></clipPath>`;
  let standSvg = "";
  const sx = W / 2;
  if (stand === "slim") {
    standSvg = `<path d="M${sx - 26},${y + h} L${sx - 40},${y + h + 150} L${sx + 40},${y + h + 150} L${sx + 26},${y + h} Z" fill="url(#${id}-left)"/><ellipse cx="${sx}" cy="${y + h + 156}" rx="150" ry="16" fill="url(#${id}-top)"/>`;
  } else if (stand === "arc") {
    standSvg = `<path d="M${sx - 120},${y + h + 160} Q${sx},${y + h - 60} ${sx + 120},${y + h + 160}" fill="none" stroke="url(#${id}-left)" stroke-width="22"/><rect x="${sx - 170}" y="${y + h + 152}" width="340" height="14" rx="7" fill="url(#${id}-top)"/>`;
  }
  let frameSvg;
  if (curve) {
    const c = curve;
    frameSvg = `<path d="M${x},${y + c} Q${W / 2},${y - c} ${x + w},${y + c} L${x + w},${y + h - c} Q${W / 2},${y + h + c * 0.2} ${x},${y + h - c} Z" fill="${frame}" stroke="#5A5F68" stroke-width="2"/>`;
  } else {
    frameSvg = `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${silver ? 14 : 8}" fill="${silver ? `url(#${id}-top)` : frame}" stroke="${silver ? "#fff" : "#3C414B"}" stroke-opacity="0.7" stroke-width="2"/>`;
  }
  const screen = curve
    ? `<clipPath id="${id}-curve"><path d="M${x + bezel},${y + curve + bezel} Q${W / 2},${y - curve + bezel * 2} ${x + w - bezel},${y + curve + bezel} L${x + w - bezel},${y + h - curve - bezel} Q${W / 2},${y + h + curve * 0.2 - bezel * 2} ${x + bezel},${y + h - curve - bezel} Z"/></clipPath><g clip-path="url(#${id}-curve)">${wallpaper(id, x, y, w, h)}</g>`
    : wallpaper(id, x + bezel, y + bezel, w - bezel * 2, h - bezel * 2);
  return `<defs>${clip}</defs>` + halo(id, 600, 420, 520) + floor(id, 600, y + h + 175, w * 0.5) + standSvg + frameSvg + screen;
}

renders["display-one"] = svg("d1", monitor("d1", { w: 720, h: 420, bezel: 12 }));
renders["display-pro"] = svg("d2", monitor("d2", { w: 800, h: 460, bezel: 8, stand: "arc" }));
renders["display-ultra"] = svg("d3", monitor("d3", { w: 1080, h: 330, bezel: 10, curve: 26 }));
renders["studio-display-x"] = svg("d4", monitor("d4", { w: 820, h: 470, bezel: 16, silver: true }));

renders["orbit-os"] = (() => {
  const id = "os";
  const x = 150, y = 120, w = 900, h = 560;
  let ui = `<defs><clipPath id="${id}-clip"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="22"/></clipPath></defs>`;
  ui += halo(id, 600, 420, 560) + floor(id, 600, 760, 480);
  ui += `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="22" fill="#0E0F12" stroke="#3C414B" stroke-width="2"/>`;
  ui += `<g clip-path="url(#${id}-clip)">${wallpaper(id, x, y, w, h)}`;
  ui += `<rect x="${x}" y="${y}" width="${w}" height="44" fill="#0E0F12" fill-opacity="0.75"/>`;
  [0, 1, 2].forEach((i) => (ui += `<circle cx="${x + 24 + i * 18}" cy="${y + 22}" r="5" fill="#3C414B"/>`));
  const tiles = [[0, 0, 2, 1], [2, 0, 1, 1], [0, 1, 1, 1], [1, 1, 1, 1], [2, 1, 1, 1]];
  tiles.forEach(([cx, cy, cw, ch], i) => {
    const tx = x + 40 + cx * 190, ty = y + 80 + cy * 170;
    ui += `<rect x="${tx}" y="${ty}" width="${cw * 190 - 16}" height="${ch * 170 - 16}" rx="16" fill="#16181C" fill-opacity="0.78" stroke="#fff" stroke-opacity="0.08"/>`;
    if (i === 0) {
      ui += `<polyline points="${Array.from({ length: 18 }, (_, k) => `${tx + 20 + k * 19},${ty + 110 - Math.abs(Math.sin(k * 0.7)) * 50 - k * 1.5}`).join(" ")}" fill="none" stroke="#2E7BFF" stroke-width="3"/>`;
      ui += `<rect x="${tx + 20}" y="${ty + 20}" width="90" height="10" rx="5" fill="#C7CBD1" opacity="0.6"/>`;
    } else {
      ui += `<circle cx="${tx + 87}" cy="${ty + 70}" r="40" fill="none" stroke="#2E3240" stroke-width="10"/><circle cx="${tx + 87}" cy="${ty + 70}" r="40" fill="none" stroke="#2E7BFF" stroke-width="10" stroke-dasharray="${60 + i * 30} 400" transform="rotate(-90 ${tx + 87} ${ty + 70})"/>`;
      ui += `<rect x="${tx + 40}" y="${ty + 126}" width="94" height="8" rx="4" fill="#C7CBD1" opacity="0.5"/>`;
    }
  });
  ui += `<rect x="${x + 640}" y="${y + 80}" width="220" height="440" rx="16" fill="#16181C" fill-opacity="0.85" stroke="#fff" stroke-opacity="0.08"/>`;
  [0, 1, 2, 3].forEach((i) => (ui += `<rect x="${x + 660}" y="${y + 110 + i * 64}" width="${i % 2 ? 140 : 180}" height="40" rx="12" fill="${i % 2 ? "#2E7BFF" : "#22252B"}" opacity="${i % 2 ? 0.9 : 1}"/>`));
  ui += `</g>`;
  return svg(id, ui);
})();

renders["generic"] = (() => {
  const id = "gn";
  const b = box(id, [600, 280], 300, 300, 160);
  return svg(id, halo(id, 600, 470, 400) + floor(id, 600, 730, 340) + b.svg + topEmblem(b, 0.5, 0.5, 46));
})();

// ───────── Logos ─────────
function logoMark(stroke = "#2E7BFF", core = "currentColor") {
  return `<ellipse cx="32" cy="32" rx="27" ry="11" fill="none" stroke="${stroke}" stroke-width="4.5" transform="rotate(-24 32 32)"/><circle cx="32" cy="32" r="9" fill="${core}"/><circle cx="54.5" cy="22" r="3.6" fill="${stroke}"/>`;
}
const logos = {
  "orbit-mark.svg": `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="64" height="64">${logoMark("#2E7BFF", "#16181C")}</svg>\n`,
  "orbit-mark-light.svg": `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="64" height="64">${logoMark("#5596FF", "#F2F3F5")}</svg>\n`,
  "orbit-logo.svg": `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 64" width="240" height="64">${logoMark("#2E7BFF", "#16181C")}<text x="74" y="43" font-family="Archivo, Helvetica, Arial, sans-serif" font-size="34" font-weight="700" font-stretch="125%" letter-spacing="-0.5" fill="#16181C">Orbit</text></svg>\n`,
  "orbit-logo-light.svg": `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 64" width="240" height="64">${logoMark("#5596FF", "#F2F3F5")}<text x="74" y="43" font-family="Archivo, Helvetica, Arial, sans-serif" font-size="34" font-weight="700" font-stretch="125%" letter-spacing="-0.5" fill="#F2F3F5">Orbit</text></svg>\n`,
};
const favicon = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="14" fill="#000"/>${logoMark("#2E7BFF", "#E3E5E9")}</svg>\n`;

// ───────── App icons (Orbit OS + Intelligence) ─────────
// Shared language: graphite squircle, faint orbit arc, a single glyph in silver with an electric-blue accent.
const glyphs = {
  drive: `<path d="M20 40 L32 20 L44 40 Z" fill="none" stroke="#E3E5E9" stroke-width="3.5" stroke-linejoin="round"/><line x1="24" y1="40" x2="40" y2="40" stroke="#2E7BFF" stroke-width="3.5" stroke-linecap="round"/>`,
  photos: `<circle cx="32" cy="32" r="11" fill="none" stroke="#E3E5E9" stroke-width="3.5"/><circle cx="32" cy="32" r="4" fill="#2E7BFF"/><path d="M22 22 L26 26 M42 22 L38 26 M22 42 L26 38 M42 42 L38 38" stroke="#E3E5E9" stroke-width="3" stroke-linecap="round"/>`,
  intelligence: `<circle cx="32" cy="32" r="6" fill="#2E7BFF"/><ellipse cx="32" cy="32" rx="15" ry="6" fill="none" stroke="#E3E5E9" stroke-width="3" transform="rotate(30 32 32)"/><ellipse cx="32" cy="32" rx="15" ry="6" fill="none" stroke="#E3E5E9" stroke-width="3" transform="rotate(-30 32 32)"/>`,
  protect: `<path d="M32 18 L44 23 V32 C44 39 39 44 32 47 C25 44 20 39 20 32 V23 Z" fill="none" stroke="#E3E5E9" stroke-width="3.5" stroke-linejoin="round"/><path d="M27 32 L31 36 L38 28" fill="none" stroke="#2E7BFF" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/>`,
  home: `<path d="M19 33 L32 21 L45 33" fill="none" stroke="#E3E5E9" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/><path d="M23 31 V44 H41 V31" fill="none" stroke="#E3E5E9" stroke-width="3.5" stroke-linejoin="round"/><circle cx="32" cy="37" r="3.5" fill="#2E7BFF"/>`,
  media: `<rect x="18" y="22" width="28" height="20" rx="4" fill="none" stroke="#E3E5E9" stroke-width="3.5"/><path d="M29 27 L37 32 L29 37 Z" fill="#2E7BFF"/>`,
  connect: `<circle cx="22" cy="32" r="5" fill="none" stroke="#E3E5E9" stroke-width="3.5"/><circle cx="42" cy="22" r="5" fill="none" stroke="#E3E5E9" stroke-width="3.5"/><circle cx="42" cy="42" r="5" fill="#2E7BFF"/><path d="M27 30 L37 24 M27 34 L37 40" stroke="#E3E5E9" stroke-width="3"/>`,
  store: `<path d="M20 26 H44 L42 44 H22 Z" fill="none" stroke="#E3E5E9" stroke-width="3.5" stroke-linejoin="round"/><path d="M26 26 C26 18 38 18 38 26" fill="none" stroke="#2E7BFF" stroke-width="3.5"/>`,
  backup: `<path d="M22 34 A10 10 0 1 1 32 44" fill="none" stroke="#E3E5E9" stroke-width="3.5" stroke-linecap="round"/><path d="M18 30 L22 35 L27 31" fill="none" stroke="#2E7BFF" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/>`,
  control: `<line x1="20" y1="24" x2="44" y2="24" stroke="#E3E5E9" stroke-width="3.5" stroke-linecap="round"/><line x1="20" y1="40" x2="44" y2="40" stroke="#E3E5E9" stroke-width="3.5" stroke-linecap="round"/><circle cx="28" cy="24" r="4.5" fill="#2E7BFF"/><circle cx="37" cy="40" r="4.5" fill="#2E7BFF"/>`,
  virtual: `<rect x="18" y="18" width="18" height="18" rx="3" fill="none" stroke="#E3E5E9" stroke-width="3.5"/><rect x="28" y="28" width="18" height="18" rx="3" fill="none" stroke="#2E7BFF" stroke-width="3.5"/>`,
  developer: `<path d="M25 24 L17 32 L25 40 M39 24 L47 32 L39 40" fill="none" stroke="#E3E5E9" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/><line x1="35" y1="21" x2="29" y2="43" stroke="#2E7BFF" stroke-width="3.5" stroke-linecap="round"/>`,
  chat: `<path d="M18 22 H46 V38 H30 L22 44 V38 H18 Z" fill="none" stroke="#E3E5E9" stroke-width="3.5" stroke-linejoin="round"/><circle cx="26" cy="30" r="2.4" fill="#2E7BFF"/><circle cx="32" cy="30" r="2.4" fill="#2E7BFF"/><circle cx="38" cy="30" r="2.4" fill="#2E7BFF"/>`,
  code: `<path d="M25 24 L17 32 L25 40 M39 24 L47 32 L39 40" fill="none" stroke="#2E7BFF" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/><circle cx="32" cy="32" r="3" fill="#E3E5E9"/>`,
  create: `<path d="M20 44 L36 28 L40 32 L24 48 Z" fill="none" stroke="#E3E5E9" stroke-width="3" stroke-linejoin="round" transform="translate(0 -4)"/><path d="M40 16 L42 22 L48 24 L42 26 L40 32 L38 26 L32 24 L38 22 Z" fill="#2E7BFF"/>`,
  voice: `<rect x="27" y="17" width="10" height="20" rx="5" fill="none" stroke="#E3E5E9" stroke-width="3.5"/><path d="M21 31 C21 44 43 44 43 31" fill="none" stroke="#2E7BFF" stroke-width="3.5" stroke-linecap="round"/><line x1="32" y1="42" x2="32" y2="47" stroke="#E3E5E9" stroke-width="3.5" stroke-linecap="round"/>`,
  search: `<circle cx="29" cy="29" r="10" fill="none" stroke="#E3E5E9" stroke-width="3.5"/><line x1="36.5" y1="36.5" x2="45" y2="45" stroke="#2E7BFF" stroke-width="4" stroke-linecap="round"/>`,
  memory: `<path d="M24 20 C17 20 17 30 21 32 C16 35 19 44 26 43 C28 47 36 47 38 43 C45 44 48 35 43 32 C47 30 47 20 40 20 C38 16 26 16 24 20 Z" fill="none" stroke="#E3E5E9" stroke-width="3" stroke-linejoin="round"/><circle cx="32" cy="32" r="4" fill="#2E7BFF"/>`,
  agent: `<circle cx="32" cy="26" r="7" fill="none" stroke="#E3E5E9" stroke-width="3.5"/><path d="M20 46 C20 37 44 37 44 46" fill="none" stroke="#E3E5E9" stroke-width="3.5" stroke-linecap="round"/><circle cx="44" cy="20" r="4" fill="#2E7BFF"/>`,
  docs: `<path d="M22 17 H36 L43 24 V47 H22 Z" fill="none" stroke="#E3E5E9" stroke-width="3.5" stroke-linejoin="round"/><line x1="27" y1="32" x2="38" y2="32" stroke="#2E7BFF" stroke-width="3" stroke-linecap="round"/><line x1="27" y1="39" x2="35" y2="39" stroke="#2E7BFF" stroke-width="3" stroke-linecap="round"/>`,
};
function appIcon(key) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="128" height="128"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#2E323A"/><stop offset="1" stop-color="#0E0F12"/></linearGradient></defs><rect width="64" height="64" rx="15" fill="url(#g)"/><rect x="0.75" y="0.75" width="62.5" height="62.5" rx="14.5" fill="none" stroke="#fff" stroke-opacity="0.12" stroke-width="1.5"/><ellipse cx="32" cy="32" rx="28" ry="10" fill="none" stroke="#2E7BFF" stroke-opacity="0.18" stroke-width="1.5" transform="rotate(-24 32 32)"/>${glyphs[key]}</svg>\n`;
}

function out(dir, name, content) {
  mkdirSync(path.join(root, dir), { recursive: true });
  writeFileSync(path.join(root, dir, name), content);
}

for (const [k, v] of Object.entries(renders)) out("products/renders", `${k}.svg`, v);
for (const [k, v] of Object.entries(logos)) out("logos", k, v);
out("logos", "favicon.svg", favicon);
out("", "favicon.svg", favicon);
for (const k of Object.keys(glyphs)) out("icons/apps", `${k}.svg`, appIcon(k));
console.log(`Generated ${Object.keys(renders).length} renders, ${Object.keys(logos).length + 1} logos, ${Object.keys(glyphs).length} app icons.`);
export { glyphs };
