// Tiny, safe Markdown renderer for CMS content (legal pages, articles).
// All input is HTML-escaped FIRST, so editors cannot inject scripts (XSS-safe by construction).

export function escapeHtml(s: string) {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}

function inline(s: string) {
  let out = escapeHtml(s);
  out = out.replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>");
  out = out.replace(/(^|[^*])\*(?!\s)(.+?)\*/g, "$1<em>$2</em>");
  out = out.replace(/`([^`]+)`/g, "<code>$1</code>");
  // Placeholder markers for data the owner still has to fill in: [[IN TE VULLEN: ...]]
  out = out.replace(/\[\[(.+?)\]\]/g, '<mark class="legal-missing">$1</mark>');
  out = out.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_m, text: string, href: string) => {
    const ok = /^(https?:\/\/|\/|mailto:|#)/i.test(href) && !/^\/\//.test(href);
    if (!ok) return text;
    const ext = /^https?:\/\//i.test(href);
    return `<a href="${href}"${ext ? ' rel="noopener noreferrer" target="_blank"' : ""}>${text}</a>`;
  });
  return out;
}

export function renderMarkdown(src: string): string {
  const lines = src.replace(/\r\n/g, "\n").split("\n");
  const html: string[] = [];
  let list: "ul" | "ol" | null = null;
  let para: string[] = [];
  const flushPara = () => {
    if (para.length) html.push(`<p>${inline(para.join(" "))}</p>`);
    para = [];
  };
  const closeList = () => {
    if (list) html.push(`</${list}>`);
    list = null;
  };
  for (const raw of lines) {
    const line = raw.trimEnd();
    const h = /^(#{1,4})\s+(.*)$/.exec(line);
    const ul = /^\s*[-*]\s+(.*)$/.exec(line);
    const ol = /^\s*\d+[.)]\s+(.*)$/.exec(line);
    if (!line.trim()) {
      flushPara();
      closeList();
    } else if (h) {
      flushPara();
      closeList();
      const level = Math.min(4, h[1].length + 1);
      html.push(`<h${level}>${inline(h[2])}</h${level}>`);
    } else if (ul || ol) {
      flushPara();
      const kind = ul ? "ul" : "ol";
      if (list !== kind) {
        closeList();
        html.push(`<${kind}>`);
        list = kind;
      }
      html.push(`<li>${inline((ul ?? ol)![1])}</li>`);
    } else if (/^---+$/.test(line.trim())) {
      flushPara();
      closeList();
      html.push("<hr />");
    } else {
      closeList();
      para.push(line.trim());
    }
  }
  flushPara();
  closeList();
  return html.join("\n");
}

/** Replace {{business.field}} placeholders; empty fields become a highlighted "missing" marker. */
export function fillPlaceholders(src: string, data: Record<string, string>, missingLabel: string) {
  return src.replace(/\{\{\s*business\.(\w+)\s*\}\}/g, (_m, k: string) => {
    const v = data[k];
    return v && v.trim() ? v.replace(/[[\]]/g, "") : `[[${missingLabel}: ${k}]]`;
  });
}
