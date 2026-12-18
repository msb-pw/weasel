/**
 * What a file format's codec carries and what it drops, declared so neither can be forgotten. A writer's source is a
 * closed type, so its {@link Coverage} has a rule for every field or fails to typecheck. A reader's source is a bag of
 * names, so {@link bagOf} lets it read only the keys its {@link Vocabulary} declares, and reports every other one.
 */
import { getOwn, hasOwnKey } from './getOwn';
import { createPart } from './part';
import type { Warnings } from './warnings';

/** What a codec does with one field of `T`, which holds a `V`. */
export type FieldRule<V, T> =
  /** Written, or written as near as the format comes, with a warning the codec gives itself. */
  | 'kept'
  /** Never written, or written through what it stands for: the codec warns of each loss itself, since telling one takes
   *  more than the field's own value. */
  | 'warned'
  /** Carries nothing in this format; the string says why. */
  | { readonly inert: string }
  | {
    /** The sentence reported. */
    readonly lost: string | ((value: V) => string);
    /** True where `value` says nothing, so nothing was lost: a default, an empty list. */
    readonly unless?: (value: V, item: T) => boolean;
  };

/** A rule for every field of `T`. A field `T` gains, or loses, fails to typecheck. */
export type Coverage<T extends object> = { readonly [K in keyof T]-?: FieldRule<Exclude<T[K], undefined>, T> };

/** One table per member of a union told apart by `kind`, whose own field needs no rule. A new kind fails to typecheck. */
export type CoverageByKind<U extends { kind: string }> = { readonly [K in U['kind']]: Coverage<Omit<Extract<U, { kind: K }>, 'kind'>> };

/** What a family of formats shares: rules for some fields, none of them `'kept'`. Check one with `satisfies`, so a table
 *  that spreads it is still missing the fields it leaves out. */
export type SharedLosses<T extends object> = { readonly [K in keyof T]?: Exclude<FieldRule<Exclude<T[K], undefined>, T>, 'kept'> };

/** A field an item sets that its format drops, and the sentence saying so. */
export interface Loss {
  readonly field: string;
  readonly lost: string;
}

interface LostRule {
  readonly field: string;
  readonly lost: string | ((value: unknown) => string);
  readonly unless: ((value: unknown, item: object) => boolean) | undefined;
}

/** A table's `lost` rules, so an item costs one property read for each. */
const lostRulesOf = createPart((table: object): readonly LostRule[] =>
  Object.entries(table as Record<string, string | Partial<LostRule>>)
    .flatMap(([field, rule]) => (typeof rule === 'object' && rule.lost !== undefined ? [{ field, lost: rule.lost, unless: rule.unless }] : [])));

const NONE: readonly Loss[] = Object.freeze([]);

/** Every `lost` field `item` sets, less those its rule's `unless` excuses. */
export function lossesOf<T extends object>(table: Coverage<T>, item: T): readonly Loss[] {
  const rules = lostRulesOf(table);
  let losses: Loss[] | undefined;
  for (let i = 0; i < rules.length; i++) {
    const { field, lost, unless } = rules[i]!;
    const value: unknown = item[field as keyof T];
    if (value === undefined || (unless !== undefined && unless(value, item))) continue;
    (losses ??= []).push({ field, lost: typeof lost === 'string' ? lost : lost(value) });
  }
  return losses ?? NONE;
}

/** A function giving `report` the sentence for each `lost` field an item sets, as {@link lossesOf} finds them, for many items of
 *  one table: a sentence that is always the same is given once, and its field not looked at again. */
export function lossReporter<T extends object>(table: Coverage<T>, report: (lost: string) => void): (item: T) => void {
  let pending = lostRulesOf(table);
  return (item) => {
    let said: Set<LostRule['lost']> | undefined;
    for (let i = 0; i < pending.length; i++) {
      const { field, lost, unless } = pending[i]!;
      const value: unknown = item[field as keyof T];
      if (value === undefined || (unless !== undefined && unless(value, item)) || said?.has(lost) === true) continue;
      if (typeof lost === 'string') (said ??= new Set()).add(lost);
      report(typeof lost === 'string' ? lost : lost(value));
    }
    if (said !== undefined) pending = pending.filter(({ lost }) => !said.has(lost));
  };
}

/** What a reader does with one key of a file. */
export type KeyRule =
  | 'read'
  /** Draws nothing and says nothing a reader needs; the string says why. */
  | { readonly inert: string }
  | {
    /** The sentence reported. */
    readonly lost: string;
    /** True where `value` says nothing, given what the file sets beside it: `get` answers any key, declared or not. */
    readonly unless?: (value: string, get: (key: string) => string | undefined) => boolean;
  };

/** The keys a reader knows, as {@link vocabulary} makes them. */
export interface Vocabulary<R extends Readonly<Record<string, KeyRule>>> {
  readonly rules: R;
  /** The keys `rules` reads or calls inert, which {@link bagOf} passes over. */
  readonly silent: ReadonlySet<string>;
  /** Whether `value` sets nothing under any key, as an empty one does in DOT, so dropping it goes unreported. */
  readonly unset?: (value: string) => boolean;
  /** Whether a key `rules` does not name is another program's, so dropping it goes unreported. */
  readonly skip?: (key: string) => boolean;
}

/** A {@link Vocabulary} of `rules`, its keys kept as literals. */
export function vocabulary<const R extends Readonly<Record<string, KeyRule>>>(rules: R, opts: Pick<Vocabulary<R>, 'unset' | 'skip'> = {}): Vocabulary<R> {
  const silent = new Set(Object.keys(rules).filter((key) => rules[key] === 'read' || 'inert' in (rules[key] as object)));
  return { rules, silent, ...opts };
}

/** The keys `R` declares `'read'`. */
export type ReadKey<R> = { [K in keyof R & string]: R[K] extends 'read' ? K : never }[keyof R & string];

/** A bag readable by the keys `K` alone. One of more keys serves where fewer are asked for. */
export interface KeyedBag<K extends string, V> {
  readonly get: (key: K) => V | undefined;
  readonly has: (key: K) => boolean;
}

/** A file's pairs, readable only by the keys `R` declares `'read'`. */
export type Bag<R, V> = KeyedBag<ReadKey<R>, V>;

/**
 * `pairs` as a bag a reader can read only by its declared keys. Reports to `warnings` each `lost` key set, and lists
 * after `unknown` each key `vocabulary` does not name. `text` is a value as its rules read it. A map is read in place.
 */
export function bagOf<R extends Readonly<Record<string, KeyRule>>, V>(
  { rules, silent, unset, skip }: Vocabulary<R>, pairs: Iterable<readonly [string, V]>, text: (value: V) => string, warnings: Warnings, unknown: string,
): Bag<R, V> {
  const map = pairs instanceof Map ? (pairs as Map<string, V>) : new Map(pairs);
  let get: ((key: string) => string | undefined) | undefined;
  for (const [key, held] of map) {
    if (silent.has(key)) continue;
    const value = text(held);
    if (unset?.(value) === true) continue;
    const rule = getOwn(rules, key);
    if (rule === undefined) {
      if (skip?.(key) !== true) warnings.list(unknown, key);
    } else if (typeof rule === 'object' && 'lost' in rule) {
      get ??= (k) => {
        const beside = map.get(k);
        return beside === undefined ? undefined : text(beside);
      };
      if (rule.unless?.(value, get) !== true) warnings.add(rule.lost);
    }
  }
  return map;
}

/** Whether `vocabulary` declares `key` `'read'`. */
export function readsKey<R extends Readonly<Record<string, KeyRule>>>({ rules }: Vocabulary<R>, key: string): key is ReadKey<R> {
  return hasOwnKey(rules, key) && getOwn(rules, key) === 'read';
}
