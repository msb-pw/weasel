/**
 * Holds a codec's tables to what it does: each field, or key, is set alone on a minimal item, and the output must
 * change, warn, or stay as it was, as its rule says. Each function returns its faults, a sentence each.
 */
import { deepEqual } from '../deepEqual';
import type { Coverage, FieldRule, KeyRule, Vocabulary } from '../coverage';

/** Values to set one field to. */
export interface Sample<V, T> {
  /** Values that each differ from leaving the field unset. */
  readonly changes: readonly V[];
  /** Values that mean what leaving the field unset does. */
  readonly same?: readonly V[];
  /** What else the item needs for the field to count, such as the header row that `collapsed` folds to. */
  readonly given?: Partial<T>;
}

/** A {@link Sample} for every field of `T`. */
export type Samples<T extends object> = { readonly [K in keyof T]-?: Sample<Exclude<T[K], undefined>, T> };

/** What a codec gave for one item: what came out, and its warnings. */
export interface Swept {
  readonly out: unknown;
  readonly warnings: readonly string[];
}

/** Every member of a string union, checked to leave none out and name no other. */
export const membersOf = <U extends string>(members: Readonly<Record<U, true>>): U[] => Object.keys(members) as U[];

const show = (value: unknown): string => JSON.stringify(value) ?? String(value);

interface Probe {
  name: string;
  rule: { lost?: (value: unknown) => string | undefined } | 'kept' | 'warned' | 'read' | 'inert';
  sample: Sample<unknown, object>;
  run(value?: { set: unknown }): Swept;
}

function probe({ name, rule, sample, run }: Probe): string[] {
  const faults: string[] = [];
  const base = run();
  const outputs = (s: Swept) => !deepEqual(s.out, base.out, { undefinedAsAbsent: true });
  const warns = (s: Swept) => !deepEqual(s.warnings, base.warnings);
  let written = 0;
  let said = 0;
  if (sample.changes.length === 0) faults.push(`${name}: no value to try.`);
  for (const value of sample.changes) {
    const swept = run({ set: value });
    const at = `${name} = ${show(value)}`;
    if (rule === 'kept' || rule === 'warned' || rule === 'read') {
      if (outputs(swept)) written++;
      else if (!warns(swept)) faults.push(`${at} is lost without a word.`);
    } else if (rule === 'inert') {
      if (outputs(swept) || warns(swept)) faults.push(`${at} is declared inert, and changed the ${outputs(swept) ? 'output' : 'warnings'}.`);
    } else {
      const sentence = rule.lost!(value);
      if (sentence !== undefined) said++;
      if (sentence !== undefined && !swept.warnings.includes(sentence)) faults.push(`${at} is declared lost, and nothing said so.`);
      if (sentence === undefined && warns(swept)) faults.push(`${at} is excused, and warned.`);
    }
  }
  if (rule === 'kept' && written === 0 && sample.changes.length > 0) faults.push(`${name} is declared kept, and no value changed the output.`);
  if (typeof rule === 'object' && said === 0 && sample.changes.length > 0) faults.push(`${name} is declared lost, and every value tried is excused.`);
  for (const value of sample.same ?? []) {
    const swept = run({ set: value });
    if (outputs(swept) || warns(swept)) faults.push(`${name} = ${show(value)} means unset, and changed the ${outputs(swept) ? 'output' : 'warnings'}.`);
  }
  return faults;
}

/** The faults of `table`, each field's samples set alone on `base` and given to `write`. */
export function sweepCoverage<T extends object>(o: {
  base: T; table: Coverage<T>; samples: Samples<T>; write(item: T): Swept;
}): readonly string[] {
  return (Object.keys(o.table) as (keyof T & string)[]).flatMap((field) => {
    const rule = o.table[field] as FieldRule<unknown, T>;
    const sample = o.samples[field] as Sample<unknown, T>;
    const item = { ...o.base, ...sample.given };
    return probe({
      name: field,
      rule: typeof rule === 'string' ? rule : 'inert' in rule ? 'inert' : {
        lost: (value) => {
          if (rule.unless?.(value, { ...item, [field]: value }) === true) return undefined;
          return typeof rule.lost === 'string' ? rule.lost : rule.lost(value);
        },
      },
      sample: sample as Sample<unknown, object>,
      run: (value) => o.write(value === undefined ? item : { ...item, [field]: value.set }),
    });
  });
}

/** {@link sweepCoverage} for a codec that writes asynchronously: each item is written, then all of them are held to their rules. */
export async function sweepCoverageAsync<T extends object>(o: {
  base: T; table: Coverage<T>; samples: Samples<T>; write(item: T): Promise<Swept>;
}): Promise<readonly string[]> {
  const writes: Promise<Swept>[] = [];
  sweepCoverage({ ...o, write: (item) => (writes.push(o.write(item)), { out: null, warnings: [] }) });
  const written = await Promise.all(writes);
  let next = 0;
  return sweepCoverage({ ...o, write: () => written[next++]! });
}

/** A {@link Sample} of values for every key `R` names, `given` the other keys it needs beside it. */
export type KeySamples<R> = { readonly [K in keyof R]: Sample<string, Readonly<Record<string, string>>> };

/**
 * The faults of `vocabulary`: each key's samples set alone on `base` and given to `read`, and then a key it does not
 * name, which must be named in a warning. A `'read'` key may change the output or only warn, as a turn that a diagram
 * cannot draw does.
 */
export function sweepVocabulary<R extends Readonly<Record<string, KeyRule>>>(o: {
  vocabulary: Vocabulary<R>; samples: KeySamples<R>; base?: Readonly<Record<string, string>>; read(pairs: Readonly<Record<string, string>>): Swept;
}): readonly string[] {
  const { rules, unset } = o.vocabulary;
  const faults = (Object.keys(rules) as (keyof R & string)[]).flatMap((key) => {
    const rule: KeyRule = rules[key]!;
    const sample = o.samples[key];
    const pairs: Readonly<Record<string, string>> = { ...o.base, ...(sample.given as Readonly<Record<string, string>> | undefined) };
    return probe({
      name: key,
      rule: rule === 'read' ? 'read' : 'inert' in rule ? 'inert' : {
        lost: (value) => (unset?.(value as string) === true || rule.unless?.(value as string, (k) => (k === key ? value as string : pairs[k])) === true ? undefined : rule.lost),
      },
      sample: sample as Sample<unknown, object>,
      run: (value) => o.read(value === undefined ? pairs : { ...pairs, [key]: value.set as string }),
    });
  });
  const stray = 'sweep_stray_key';
  if (!o.read({ ...o.base, [stray]: 'x' }).warnings.some((w) => w.includes(stray))) faults.push('A key the vocabulary does not name is dropped without a word.');
  return faults;
}
