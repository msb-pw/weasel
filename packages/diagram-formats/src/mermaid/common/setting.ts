/** The one setting of a Mermaid kind that its chart holds: `config: <section>: <key>` in front matter, or the same in an `init` directive. */
import { getOwn } from '@weasel-js/registry';
import { frontTitle } from './header';
import { titleLines, type MermaidSource } from './lines';

/** A directive's settings as JSON, Mermaid's single-quoted strings read as double-quoted ones, or null when it does not parse. */
function directiveJson(text: string): unknown {
  try {
    const quoted = text.replace(/"(?:[^"\\]|\\.)*"|'((?:[^'\\]|\\.)*)'/g, (whole, single?: string) =>
      (single !== undefined ? JSON.stringify(single.replace(/\\'/g, "'")) : whole));
    return JSON.parse(`{${quoted.replace(/^\s*(init|initialize)\s*:/, '"$1":')}}`);
  } catch {
    return null;
  }
}

/** Whether `json` sets nothing but `key` of `section`. */
function setsOnly(json: unknown, section: string, key: string): boolean {
  const only = (o: unknown, name: string): unknown =>
    typeof o === 'object' && o !== null && Object.keys(o).length === 1 ? getOwn(o as Record<string, unknown>, name) : undefined;
  const init = only(json, 'init') ?? only(json, 'initialize');
  return ['string', 'number'].includes(typeof only(only(init, section), key));
}

/** What `src` sets `key` of `section` to, as `parse` reads its text, a directive's over the front matter's; and `src` less the settings
 *  that set nothing else, so that only what is dropped is warned of. One `parse` answers `undefined` for is dropped. */
export function settingOf<V>(src: MermaidSource, section: string, key: string, parse: (text: string) => V | undefined): { value?: V; rest: MermaidSource } {
  let value: V | undefined;
  let { frontConfig, directives } = src;
  if (frontConfig !== undefined) {
    const t = new RegExp(`^\\s*${key}:[ \\t]*(.*)$`, 'm').exec(frontConfig)?.[1];
    if (t !== undefined) value = parse(frontTitle(t));
    const own = new RegExp(`^\\s*(?:config|${section}):\\s*$|^\\s*${key}:`);
    if ((t === undefined || value !== undefined) && frontConfig.split('\n').every((l) => own.test(l))) frontConfig = undefined;
  }
  const inDirective = new RegExp(`['"]?${key}['"]?\\s*:\\s*(?:"([^"]*)"|'([^']*)'|([^\\s,}]+))`);
  for (const text of src.directiveTexts) {
    const m = inDirective.exec(text);
    const given = m === null ? undefined : parse(m[1] ?? m[2] ?? m[3]!);
    if (given === undefined) continue;
    value = given;
    if (setsOnly(directiveJson(text), section, key)) directives--;
  }
  const { frontConfig: _f, ...base } = src;
  return { ...(value !== undefined ? { value } : {}), rest: { ...base, ...(frontConfig !== undefined ? { frontConfig } : {}), directives } };
}

/** One block of front matter setting `key` of `section` to `value`, under `title` where there is one. */
export function settingLines(title: string | undefined, section: string, key: string, value: string | number): string[] {
  const config = ['config:', `  ${section}:`, `    ${key}: ${JSON.stringify(value)}`];
  const named = titleLines(title);
  return named.length === 0 ? ['---', ...config, '---'] : [...named.slice(0, -1), ...config, '---'];
}
