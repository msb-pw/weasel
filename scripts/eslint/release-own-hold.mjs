/**
 * Reports a function that keeps one of its own parameters in a collection and returns a release that takes it out by
 * value: deleting it from a set or a map, or filtering it out of a list, held in a variable or in React state. Two
 * owners registering one value then share one entry, and the first to leave removes it for both.
 *
 * A release that checks what it removes passes: one comparing something other than the parameter or a literal, as
 * `if (held.get(id) !== mine) return` does. A count compared with a literal (`n > 0`) does not, since `createHolds`
 * is that count. It cannot tell a token from a value, so a release comparing the registered value also passes.
 */

const isFunction = (node) =>
  node.type === 'ArrowFunctionExpression' || node.type === 'FunctionExpression' || node.type === 'FunctionDeclaration';

/** Visit every node under `node`, going into nested functions only with `deep`. */
function walk(node, deep, visit) {
  for (const key of Object.keys(node)) {
    if (key === 'parent') continue;
    const child = node[key];
    for (const c of Array.isArray(child) ? child : [child]) {
      if (!c || typeof c.type !== 'string') continue;
      visit(c);
      if (deep || !isFunction(c)) walk(c, deep, visit);
    }
  }
}

const WRAPPERS = new Set(['ChainExpression', 'TSNonNullExpression', 'TSAsExpression', 'TSSatisfiesExpression']);

const unwrap = (node) => {
  let at = node;
  while (at && WRAPPERS.has(at.type)) at = at.expression;
  return at;
};

const paramNames = (fn) => new Set(fn.params.flatMap((p) => {
  const at = p.type === 'AssignmentPattern' ? p.left : p;
  return at.type === 'Identifier' ? [at.name] : [];
}));

/** `c.method(p, …)` as the collection's text and the name it is given, or null. */
function callOn(node, method, text) {
  if (node.type !== 'CallExpression') return null;
  const callee = unwrap(node.callee);
  if (callee.type !== 'MemberExpression' || callee.computed || !method.test(callee.property.name)) return null;
  const arg = unwrap(node.arguments[0]);
  return arg?.type === 'Identifier' ? { collection: text(unwrap(callee.object)), name: arg.name } : null;
}

const isNamed = (node, name) => node?.type === 'Identifier' && node.name === name;

/** What a write gives a list: `list = next`, or a state setter's `setList((prev) => next)`. Null for any other node. */
function listWrite(node, text) {
  if (node.type === 'AssignmentExpression' && node.operator === '=') return { collection: text(unwrap(node.left)), next: unwrap(node.right) };
  if (node.type !== 'CallExpression' || node.arguments.length !== 1 || node.callee.type !== 'Identifier') return null;
  const update = unwrap(node.arguments[0]);
  if (!isFunction(update) || update.body.type === 'BlockStatement') return null;
  return { collection: node.callee.name, next: unwrap(update.body) };
}

/** `node` putting a name in a collection: added, set, pushed, or written into a list rebuilt around it. */
function putsOf(node, text) {
  const call = callOn(node, /^(add|set|push|unshift)$/, text);
  if (call) return [call];
  const write = listWrite(node, text);
  if (write?.next.type !== 'ArrayExpression' || !write.next.elements.some((e) => e?.type === 'SpreadElement')) return [];
  return write.next.elements.flatMap((e) => {
    const at = e && unwrap(e);
    return at?.type === 'Identifier' ? [{ collection: write.collection, name: at.name }] : [];
  });
}

/** `node` taking a name out of a collection by value: deleted, or a list written without whatever equals it. */
function takeOf(node, text) {
  const call = callOn(node, /^delete$/, text);
  if (call) return call;
  const write = listWrite(node, text);
  const callee = write?.next.type === 'CallExpression' ? unwrap(write.next.callee) : null;
  if (callee?.type !== 'MemberExpression' || callee.computed || callee.property.name !== 'filter') return null;
  const keep = unwrap(write.next.arguments[0]);
  if (!keep || !isFunction(keep) || keep.params[0]?.type !== 'Identifier') return null;
  const test = unwrap(keep.body);
  if (test.type !== 'BinaryExpression' || !/^!==?$/.test(test.operator)) return null;
  const sides = [unwrap(test.left), unwrap(test.right)];
  const at = sides.findIndex((side) => isNamed(side, keep.params[0].name));
  const other = sides[1 - at];
  return at >= 0 && other.type === 'Identifier' ? { collection: write.collection, name: other.name } : null;
}

const isLiteral = (node) => node.type === 'Literal' || node.type === 'UnaryExpression' || (node.type === 'Identifier' && node.name === 'undefined');

/** Whether the release compares something that could be a token of its own. */
function compares(release, name) {
  let found = false;
  walk(release, true, (node) => {
    if (node.type !== 'BinaryExpression' || !/^[!=]==?$/.test(node.operator)) return;
    const sides = [unwrap(node.left), unwrap(node.right)];
    if (!sides.some((side) => isLiteral(side) || isNamed(side, name))) found = true;
  });
  return found;
}

/** The functions `fn` returns: written in place, or named and declared in its body. */
function releasesOf(fn) {
  const named = new Map();
  const returned = fn.body.type === 'BlockStatement' ? [] : [unwrap(fn.body)];
  walk(fn.body, false, (node) => {
    if (node.type === 'FunctionDeclaration' && node.id) named.set(node.id.name, node);
    else if (node.type === 'VariableDeclarator' && node.id.type === 'Identifier' && node.init && isFunction(unwrap(node.init))) {
      named.set(node.id.name, unwrap(node.init));
    } else if (node.type === 'ReturnStatement' && node.argument) returned.push(unwrap(node.argument));
  });
  return returned.flatMap((node) => {
    if (isFunction(node)) return [node];
    const at = node.type === 'Identifier' ? named.get(node.name) : undefined;
    return at ? [at] : [];
  });
}

export default {
  meta: {
    type: 'problem',
    docs: { description: 'Disallow a release that removes by value what its function registered.' },
    schema: [],
    messages: {
      byValue:
        "This release takes '{{name}}' out of {{collection}} by value, so two owners registering it share one entry and the first to leave removes it for both. " +
        'Hold it through createHolds (@weasel-js/registry), keep the owners in createClaims, or compare a token made by this call.',
    },
  },
  create(context) {
    const text = (node) => context.sourceCode.getText(node);
    const check = (fn) => {
      const params = paramNames(fn);
      if (params.size === 0) return;
      // A curried function's own body is its inner function, which keeps nothing until it runs.
      if (isFunction(fn.body)) return;
      const puts = new Set();
      walk(fn.body, false, (node) => {
        for (const put of putsOf(node, text)) if (params.has(put.name)) puts.add(`${put.collection}\n${put.name}`);
      });
      if (puts.size === 0) return;
      for (const release of new Set(releasesOf(fn))) {
        const seen = new Set();
        walk(release, true, (node) => {
          const take = takeOf(node, text);
          if (!take) return;
          const key = `${take.collection}\n${take.name}`;
          if (!puts.has(key) || seen.has(key) || compares(release, take.name)) return;
          seen.add(key);
          context.report({ node, messageId: 'byValue', data: take });
        });
      }
    };
    return { ArrowFunctionExpression: check, FunctionExpression: check, FunctionDeclaration: check };
  },
};
