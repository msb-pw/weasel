import { cssString, cssUnescape } from '@weasel-js/registry';

export { cssString, cssUnescape };

/**
 * `family` as it must appear in a CSS `font` shorthand or `font-family`.
 *
 * A generic keyword has to stay bare: quoted, `"sans-serif"` names a font
 * called sans-serif, which no machine has, and the browser falls back to its
 * default serif. A single named family is quoted so a name like `Font 3D`
 * still parses. Anything holding a comma, or opening with a quote, is a CSS
 * family list the caller wrote, and passes through as written; a quote inside
 * a name (`Hoefler's Text`) is part of the name and is escaped with it.
 */
export function cssFamilyName(family: string): string {
  if (family.includes(',') || /^\s*["']/.test(family)) return family;
  return isGenericFamily(family) ? family.trim() : cssString(family);
}

/** Whether `family` is a CSS generic keyword (`sans-serif`, `system-ui`, …), which names no font of its own. */
export function isGenericFamily(family: string): boolean {
  return GENERIC_FAMILIES.has(family.trim().toLowerCase());
}

/**
 * The families of the CSS `font-family` list `list`, each as the name it denotes: quotes dropped, escapes resolved,
 * and an unquoted name's runs of whitespace read as one space. A comma inside quotes or brackets splits nothing, and
 * an entry that is a function such as `var()`, which only a browser resolves, comes back as written. Empty entries
 * are dropped.
 */
export function fontFamilies(list: string): string[] {
  const families: string[] = [];
  let depth = 0;
  let quote: string | null = null;
  let start = 0;
  for (let i = 0; i <= list.length; i++) {
    const c = list[i];
    if (quote) {
      if (c === '\\') i++;
      else if (c === quote) quote = null;
    } else if (c === '\\') i++;
    else if (c === '"' || c === "'") quote = c;
    else if (c === '(') depth++;
    else if (c === ')') depth--;
    else if (c === undefined || (c === ',' && depth === 0)) {
      const family = familyOf(list.slice(start, i).trim());
      if (family) families.push(family);
      start = i + 1;
    }
  }
  return families;
}

function familyOf(entry: string): string {
  if (/^[\w-]+\(/.test(entry)) return entry;
  const quoted = /^(["'])([^]*)\1$/.exec(entry);
  return quoted ? cssUnescape(quoted[2]!) : cssUnescape(entry.replace(/\s+/g, ' '));
}

const GENERIC_FAMILIES: ReadonlySet<string> = new Set([
  'serif', 'sans-serif', 'monospace', 'cursive', 'fantasy', 'system-ui',
  'ui-serif', 'ui-sans-serif', 'ui-monospace', 'ui-rounded', 'math', 'emoji', 'fangsong',
]);
