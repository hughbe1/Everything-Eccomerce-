// Minimal GitHub-flavoured markdown table reader. No dependencies.

export type MdTable = {
  /** Nearest heading above the table ("" if none). */
  heading: string;
  headers: string[];
  rows: { cells: string[]; line: number }[];
  line: number;
};

/** Splits a table row on unescaped pipes that are not inside `code`. */
export function splitRow(line: string): string[] {
  let s = line.trim();
  if (s.startsWith("|")) s = s.slice(1);
  if (s.endsWith("|") && !s.endsWith("\\|")) s = s.slice(0, -1);
  const cells: string[] = [];
  let cur = "";
  let inCode = false;
  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    if (ch === "\\" && s[i + 1] === "|") {
      cur += "|";
      i++;
    } else if (ch === "`") {
      inCode = !inCode;
      cur += ch;
    } else if (ch === "|" && !inCode) {
      cells.push(cur.trim());
      cur = "";
    } else {
      cur += ch;
    }
  }
  cells.push(cur.trim());
  return cells;
}

const SEPARATOR = /^\s*\|?\s*:?-{3,}:?\s*(\|\s*:?-{3,}:?\s*)*\|?\s*$/;

export function parseTables(markdown: string): MdTable[] {
  const lines = markdown.split(/\r?\n/);
  const tables: MdTable[] = [];
  let heading = "";
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const h = /^#{1,6}\s+(.*)$/.exec(line);
    if (h) {
      heading = h[1].trim();
      continue;
    }
    if (line.trim().startsWith("|") && i + 1 < lines.length && SEPARATOR.test(lines[i + 1])) {
      const table: MdTable = { heading, headers: splitRow(line), rows: [], line: i + 1 };
      i += 2;
      while (i < lines.length && lines[i].trim().startsWith("|")) {
        table.rows.push({ cells: splitRow(lines[i]), line: i + 1 });
        i++;
      }
      i--;
      tables.push(table);
    }
  }
  return tables;
}

/** Strips markdown emphasis, code ticks and links, and squashes whitespace. */
export function plain(text: string): string {
  return text
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/\*\*|__|`/g, "")
    .replace(/(^|\s)[*_]([^*_]+)[*_](?=\s|$|[.,;:])/g, "$1$2")
    .replace(/\s+/g, " ")
    .trim();
}

/** Row as an object keyed by header; extra/missing cells are tolerated. */
export function rowObject(headers: string[], cells: string[]): Record<string, string> {
  const o: Record<string, string> = {};
  headers.forEach((h, i) => (o[plain(h)] = cells[i] ?? ""));
  return o;
}

/** A cell that only holds a placeholder ("—", "-", "", "TBD"). */
export function isPlaceholder(cell: string | undefined): boolean {
  const p = plain(cell ?? "");
  return p === "" || /^[—–-]+$/.test(p) || /^tbd$/i.test(p);
}

export function firstDate(text: string): string | null {
  const m = /\b(20\d{2}-\d{2}-\d{2})\b/.exec(text);
  return m ? m[1] : null;
}

/** "9,015" -> 9015, "161.0K" -> 161000, "$5.22M" -> 5220000. */
export function parseNumber(text: string): number | null {
  const m = /(-?[\d,]*\.?\d+)\s*([KkMm])?\b/.exec(text.replace(/[£$€~]/g, ""));
  if (!m) return null;
  const n = Number(m[1].replace(/,/g, ""));
  if (!Number.isFinite(n)) return null;
  const mult = m[2] ? (m[2].toLowerCase() === "k" ? 1_000 : 1_000_000) : 1;
  return Math.round(n * mult * 1e6) / 1e6;
}

/** "£21.0–27.0" or "£24.1–30.1 (41–51%)" -> [21, 27]. Single value -> [v, v]. */
export function parseRange(text: string): [number, number] | null {
  const t = plain(text).replace(/\(.*?\)/g, "");
  const m = /£?\s*(-?[\d,]*\.?\d+)\s*(?:[–-]\s*£?\s*(-?[\d,]*\.?\d+))?/.exec(t);
  if (!m) return null;
  const a = Number(m[1].replace(/,/g, ""));
  const b = m[2] !== undefined ? Number(m[2].replace(/,/g, "")) : a;
  if (!Number.isFinite(a) || !Number.isFinite(b)) return null;
  return [Math.min(a, b), Math.max(a, b)];
}

export function slug(text: string): string {
  return plain(text)
    .replace(/[/+&]/g, " ")
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^\w\s-]/g, "")
    .trim()
    .replace(/[\s_-]+/g, "_")
    .replace(/^_|_$/g, "");
}
