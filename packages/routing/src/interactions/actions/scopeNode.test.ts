import { describe, expect, it } from 'vitest';
import { ScopeNode } from './scopeNode';

class Node extends ScopeNode<Node> {}

describe('ScopeNode.leaf', () => {
  it('passes over a yoke holding only an empty yoke, to the canvas mounted before it', () => {
    const root = new Node(null, true);
    const canvas = new Node(root, false);
    canvas.mount();
    const yoke = new Node(root, true);
    yoke.mount();
    new Node(yoke, true).mount();
    expect(root.leaf()).toBe(canvas);
  });
});
