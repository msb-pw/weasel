import { describe, expect, it } from 'vitest';
import { PATH_C, PATH_L } from '@weasel-js/geom';
import { tessellate } from '@weasel-js/geom/tessellate';
import { expandAnchorColors } from './vertexColors';

describe('expandAnchorColors', () => {
  it('colors a path\'s implicit start, before its first curve, as its first anchor', () => {
    const mesh = tessellate({
      kind: 'polygon', commands: Uint8Array.of(PATH_C, PATH_L), coords: Float32Array.of(0, 50, 50, 50, 50, 0, 100, 0), fillRule: 'nonzero',
    });
    const colors = expandAnchorColors([1, 0, 0, 1, 0, 0, 1, 1], mesh);
    expect(colors.every(Number.isFinite)).toBe(true);
    expect(colors.slice(0, 4)).toEqual(Float32Array.of(1, 0, 0, 1));
  });
});
