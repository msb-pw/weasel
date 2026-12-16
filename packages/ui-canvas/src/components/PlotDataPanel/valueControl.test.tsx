import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { PropertyControl } from '@weasel-js/ui/components/Properties';
import type { PlotValue } from '@weasel-js/plot';
import { valueControl, type ValueSpec } from './valueControl';

function show(spec: ValueSpec) {
  const set = vi.fn<(value: PlotValue) => void>();
  render(<PropertyControl {...valueControl(spec, 'Fill', set)} />);
  return set;
}

describe('valueControl', () => {
  it('clears an optional color through the swatch\'s clear button', () => {
    const set = show({ type: { kind: 'color' }, value: '#ff0000', optional: true });
    fireEvent.click(screen.getByRole('button', { name: 'Clear Fill' }));
    expect(set).toHaveBeenCalledWith(undefined);
  });

  it('offers no clear button for a required color', () => {
    show({ type: { kind: 'color' }, value: '#ff0000' });
    expect(screen.queryByRole('button', { name: 'Clear Fill' })).toBeNull();
  });

  it('cycles an optional boolean through on, off and unset, unset drawn as the mixed mark', () => {
    const unset = show({ type: { kind: 'boolean' }, value: undefined, optional: true });
    const box = screen.getByRole('checkbox', { name: 'Fill' }) as HTMLInputElement;
    expect(box.indeterminate).toBe(true);
    fireEvent.click(box);
    expect(unset).toHaveBeenLastCalledWith(true);
  });

  it('turns an optional boolean that is off back to unset', () => {
    const set = show({ type: { kind: 'boolean' }, value: false, optional: true });
    fireEvent.click(screen.getByRole('checkbox', { name: 'Fill' }));
    expect(set).toHaveBeenLastCalledWith(undefined);
  });

  it('turns an optional boolean that is on off', () => {
    const set = show({ type: { kind: 'boolean' }, value: true, optional: true });
    fireEvent.click(screen.getByRole('checkbox', { name: 'Fill' }));
    expect(set).toHaveBeenLastCalledWith(false);
  });

  it('toggles a required boolean between on and off only', () => {
    const set = show({ type: { kind: 'boolean' }, value: false });
    fireEvent.click(screen.getByRole('checkbox', { name: 'Fill' }));
    expect(set).toHaveBeenLastCalledWith(true);
  });
});
