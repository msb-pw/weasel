import { describe, it, expect } from 'vitest';
import { isToolEligible } from './eligibility';
import { createModeRegistry } from './registry';
import { DEFAULT_MODES } from './presets/default';

const reg = createModeRegistry({ modes: DEFAULT_MODES, initial: 'normal' });

describe('isToolEligible', () => {
  it('returns true in normal for a selection tool', () => {
    expect(isToolEligible(reg, { id: 't', capabilities: ['node.select'] })).toBe(true);
  });

  it('returns true for navigation tools in any mode (implicit tag)', () => {
    const r2 = createModeRegistry({ modes: DEFAULT_MODES, initial: 'path-edit' });
    expect(isToolEligible(r2, { id: 'hand', capabilities: ['view.navigate'] })).toBe(true);
    expect(isToolEligible(r2, { id: 'zoom', capabilities: ['view.navigate'] })).toBe(true);
  });

  it('returns false in path-edit for selection tools', () => {
    const r2 = createModeRegistry({ modes: DEFAULT_MODES, initial: 'path-edit' });
    expect(isToolEligible(r2, { id: 'sel', capabilities: ['node.select'] })).toBe(false);
  });

  it('an untagged tool is eligible in every mode', () => {
    const r2 = createModeRegistry({ modes: DEFAULT_MODES, initial: 'path-edit' });
    expect(isToolEligible(r2, { id: 'mystery' })).toBe(true);
    expect(isToolEligible(r2, { id: 'mystery', capabilities: [] })).toBe(true);
  });
});
