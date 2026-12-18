import { RuleTester } from 'eslint';
import tsParser from '@typescript-eslint/parser';
import { afterAll, describe, it } from 'vitest';
import rule from './release-own-hold.mjs';

RuleTester.afterAll = afterAll;
RuleTester.describe = describe;
RuleTester.it = it;
RuleTester.itOnly = it.only;

const tester = new RuleTester({
  languageOptions: { parser: tsParser, ecmaVersion: 2023, sourceType: 'module', parserOptions: { ecmaFeatures: { jsx: true } } },
});

const byValue = [{ messageId: 'byValue' as const }];

tester.run('release-own-hold', rule, {
  valid: [
    'function add(x) { return holds.hold(x); }',
    // A token of the call's own, kept as the value or in place of it.
    'function add(k, v) { const mine = { v }; m.set(k, mine); return () => { if (m.get(k) !== mine) return; m.delete(k); }; }',
    'function add(x) { const mine = { x }; s.add(mine); return () => { s.delete(mine); }; }',
    // Comparing the registered value is not caught: it takes a reader to tell one from a token.
    'function add(k, send) { m.set(k, send); return () => { if (m.get(k) === send) m.delete(k); }; }',
    'function add(k, v) { m.set(k, v); return () => { if (m.get(k)?.off !== off) return; m.delete(k); }; }',
    // Put and taken in different collections, or never released.
    'function add(x) { a.add(x); return () => { b.delete(x); }; }',
    'function add(x) { s.add(x); return () => x; }',
    // The release is not what is returned.
    'function load(x) { s.add(x); run().then(() => { s.delete(x); }); return x; }',
    // A ref callback, which keeps and lets go in the returned function.
    'const refOf = (id) => (el) => { if (el) m.set(id, el); else m.delete(id); };',
    // Put and taken within the returned function's own run.
    'function add(x) { return () => { s.add(x); s.delete(x); }; }',
    // A list filtered by a token of the call's own, by a key of the value, or by another argument.
    'function add(x) { const mine = { x }; list = [...list, mine]; return () => { list = list.filter((e) => e !== mine); }; }',
    'function add(x) { list = [...list, x]; return () => { list = list.filter((e) => e.id !== x.id); }; }',
    'function add(x, y) { list = [...list, x]; return () => { list = list.filter((e) => e !== y); }; }',
    'function add(x) { list = [...list, x]; return () => { if (last !== mine) return; list = list.filter((e) => e !== x); }; }',
    // Filtered without being written back, or written to another list.
    'function add(x) { list = [...list, x]; return () => list.filter((e) => e !== x); }',
    'function add(x) { list = [...list, x]; return () => { rest = list.filter((e) => e !== x); }; }',
    // A list that is the argument alone, not one it joined.
    'function only(x) { list = [x]; return () => { list = list.filter((e) => e !== x); }; }',
  ],
  invalid: [
    { code: 'function add(x) { s.add(x); return () => { s.delete(x); }; }', errors: byValue },
    { code: 'const add = (x: X) => { s.add(x); return () => s.delete(x); };', errors: byValue },
    { code: 'const o = { add(x) { this.s.add(x); return () => { this.s.delete(x); }; } };', errors: byValue },
    { code: 'function add(k, v) { m.set(k, v); return () => { m.delete(k); }; }', errors: byValue },
    { code: 'function add(x = y) { s!.add(x); return () => { s?.delete(x); }; }', errors: byValue },
    { code: 'function add(x) { s.add(x); const off = () => { s.delete(x); }; return off; }', errors: byValue },
    { code: 'function add(x) { s.add(x); function off() { s.delete(x); } return off; }', errors: byValue },
    { code: 'function add(x) { s.add(x); return () => { if (s.delete(x)) changed(); }; }', errors: byValue },
    // A hand-written count.
    {
      code: 'function hold(k) { m.set(k, (m.get(k) ?? 0) + 1); return () => { const n = m.get(k) - 1; if (n > 0) m.set(k, n); else m.delete(k); }; }',
      errors: byValue,
    },
    { code: 'function hold(k) { let h = m.get(k); if (!h) m.set(k, (h = { n: 0 })); h.n++; return () => { if (--h.n === 0) m.delete(k); }; }', errors: byValue },
    // A comparison with the value itself, or with a literal, guards nothing.
    { code: 'function add(x) { s.add(x); return () => { if (last === x) last = null; s.delete(x); }; }', errors: byValue },
    { code: 'function add(x) { s.add(x); return () => { s.delete(x); if (s.size === 0) stop(); }; }', errors: byValue },
    // A list rebuilt without the value.
    { code: 'function add(x) { list = [...list, x]; return () => { list = list.filter((e) => e !== x); }; }', errors: byValue },
    { code: 'function add(x) { list = [x, ...list]; return () => { list = list.filter((e) => x != e); }; }', errors: byValue },
    { code: 'function add(x) { list.push(x); return () => { list = list.filter((e) => e !== x); }; }', errors: byValue },
    {
      code: 'const add = useCallback((x) => { live.current = [...live.current, x]; return () => { live.current = live.current.filter((e) => e !== x); }; }, []);',
      errors: byValue,
    },
    { code: 'function add(x) { setList((l) => [...l, x]); return () => setList((l) => l.filter((e) => e !== x)); }', errors: byValue },
    {
      code: 'function add(x) { list = [...list, x]; return () => { list = list.filter((e) => e !== x); setAny(list.length > 0); }; }',
      errors: byValue,
    },
  ],
});
