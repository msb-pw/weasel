import { describe, it, expect } from 'vitest';
import { renderHook } from '@testing-library/react';
import { useHandTool } from '@weasel-js/core';
import * as editing from '../index';
import { useSelectTool } from './select/useSelectTool';

const builtins = { ...editing, useHandTool, useSelectTool };

// Hooks here are pure factories at top level — we instantiate each by
// calling its hook in a renderHook environment with a minimal set of
// required args, and read .capabilities off the returned Tool.
//
// Where a hook takes required options, we pass the smallest set that
// satisfies the type — the test only checks the tag string. If a hook's
// signature changes later, this test will fail at the renderHook call
// site and the engineer updates the option literal.

describe('built-in tool capabilities', () => {
  const cases: Array<[string, () => { eligibility?: { capabilities?: readonly string[] } } | null, readonly string[]]> = [
    ['hand', () => builtins.useHandTool({}), ['view.navigate']],
    ['select', () => builtins.useSelectTool({} as never, {} as never), ['node.select']],
    ['lasso', () => builtins.useLassoTool(), ['node.select']],
    ['rect', () => builtins.useRectTool(), ['shape.create']],
    ['ellipse', () => builtins.useEllipseTool(), ['shape.create']],
    ['line', () => builtins.useLineTool(), ['shape.create']],
    ['star', () => builtins.useStarTool({} as never), ['shape.create']],
    ['polygon', () => builtins.usePolygonTool({} as never), ['shape.create']],
    ['eyedropper', () => builtins.useEyedropperTool({} as never), ['color.sample']],
  ];

  for (const [name, hook, expected] of cases) {
    it(`${name} declares capabilities: [${expected.join(', ')}]`, () => {
      const { result } = renderHook(hook);
      const tool = (result.current && typeof result.current === 'object' && 'tool' in result.current)
        ? (result.current as { tool: { eligibility?: { capabilities?: readonly string[] } } }).tool
        : (result.current as { eligibility?: { capabilities?: readonly string[] } } | null);
      expect(tool?.eligibility?.capabilities).toEqual(expected);
    });
  }
});
