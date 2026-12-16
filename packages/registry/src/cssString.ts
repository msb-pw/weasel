/**
 * `text` as a CSS string token, which reads back as `text`. Not `JSON.stringify`: CSS reads a backslash before a
 * letter that is not a hex digit as the letter alone, so JSON's `\n` and `\u0001` come back as `n` and `u0001`.
 * A line break must be escaped, and is written as its code point.
 */
export function cssString(text: string): string {
  return `"${text.replace(/[\\"\n\r\f]/g, (c) => (c === '\\' || c === '"' ? `\\${c}` : `\\${c.charCodeAt(0).toString(16)} `))}"`;
}

/** `text` with its CSS escapes resolved: `\X` to `X`, and `\` with up to six hex digits (and one trailing space)
 *  to that code point. */
export function cssUnescape(text: string): string {
  return text.replace(/\\(?:([0-9a-fA-F]{1,6})\s?|([^]))/g, (_, hex: string | undefined, ch: string | undefined) => {
    if (hex === undefined) return ch!;
    const cp = parseInt(hex, 16);
    return cp === 0 || cp > 0x10ffff || (cp >= 0xd800 && cp <= 0xdfff) ? '�' : String.fromCodePoint(cp);
  });
}
