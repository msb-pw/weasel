import { describe, expect, it } from 'vitest';
import { Warnings } from './warnings';

describe('Warnings', () => {
  it('says each sentence once, in the order first met, and names a list\'s items in one', () => {
    const w = new Warnings();
    w.list('Dropped', 'a');
    w.add('One.');
    w.list('Dropped', 'b');
    w.list('Dropped', 'a');
    w.add('One.');
    expect(w.all()).toEqual(['Dropped: a, b.', 'One.']);
  });
});
