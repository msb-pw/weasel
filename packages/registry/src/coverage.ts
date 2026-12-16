/**
 * What a file format's codec carries and what it drops, declared so neither can be forgotten. A writer's source is a
 * closed type, so its {@link Coverage} has a rule for every field or fails to typecheck. A reader's source is a bag of
 * names, so {@link bagOf} lets it read only the keys its {@link Vocabulary} declares, and reports every other one.
 */
import { getOwn, hasOwnKey } from './getOwn';
import type { Warnings } from './warnings';

/** What a codec does with one field of `T`, which holds a `V`. */
export type FieldRule<V, T> =
  /** Written, or written as near as the format comes, with a warning the codec gives itself. */
  | 'kept'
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

type LostRule = { readonly lost: string | ((value: unknown) => string); readonly unless?: (value: unknown, item: object) => boolean };

/** Each table's `lost` rules, so an item costs one property read for each. */
const lostRules = new WeakMap<object, readonly (readonly [string, LostRule])[]>();

/** Every `lost` field `item` sets, less those its rule's `unless` excuses. */
export function lossesOf<T extends object>(table: Coverage<T>, item: T): Loss[] {
  let rules = lostRules.get(table);
  if (rules === undefined) {
    rules = (Object.entries(table) as [string, unknown][]).filter((e): e is [string, LostRule] => typeof e[1] === 'object' && 'lost' in e[1]!);
    lostRules.set(table, rules);
  }
  const losses: Loss[] = [];
  for (const [field, { lost, unless }] of rules) {
    const value = (item as Record<string, unknown>)[field];
    if (value === undefined || unless?.(value, item) === true) continue;
    losses.push({ field, lost: typeof lost === 'string' ? lost : lost(value) });
  }
  return losses;
}

/** What a reader does with one key of a file. */
export type KeyRule =
  | 'read'
  /** Draws nothing and says nothing a reader needs; the string says why. */
  | { readonly inert: string }
  | {
    /** The sentence reported. */
    readonly lost: string;
    /** True where `value` says nothing. */
    readonly unless?: (value: string) => boolean;
  };

/** The keys a reader knows. */
export interface Vocabulary<R extends Readonly<Record<string, KeyRule>>> {
  readonly rules: R;
  /** Whether `value` sets nothing under any key, as an empty one does in DOT, so dropping it goes unreported. */
  readonly unset?: (value: string) => boolean;
}

/** A {@link Vocabulary} of `rules`, its keys kept as literals. */
export function vocabulary<const R extends Readonly<Record<string, KeyRule>>>(rules: R, opts: Omit<Vocabulary<R>, 'rules'> = {}): Vocabulary<R> {
  return { rules, ...opts };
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
  { rules, unset }: Vocabulary<R>, pairs: Iterable<readonly [string, V]>, text: (value: V) => string, warnings: Warnings, unknown: string,
): Bag<R, V> {
  const map = pairs instanceof Map ? (pairs as Map<string, V>) : new Map(pairs);
  for (const [key, value] of map) {
    const rule = getOwn(rules, key);
    if (rule === 'read' || (rule !== undefined && 'inert' in rule) || unset?.(text(value)) === true) continue;
    if (rule === undefined) warnings.list(unknown, key);
    else if (rule.unless?.(text(value)) !== true) warnings.add(rule.lost);
  }
  return map;
}

/** Whether `vocabulary` declares `key` `'read'`. */
export function readsKey<R extends Readonly<Record<string, KeyRule>>>({ rules }: Vocabulary<R>, key: string): key is ReadKey<R> {
  return hasOwnKey(rules, key) && getOwn(rules, key) === 'read';
}
