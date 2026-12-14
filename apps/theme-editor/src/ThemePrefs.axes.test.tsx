import './labTestSetup';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { createMemoryAdapter } from '@weasel-js/storage';
import { themeAxisPath } from '@weasel-js/theme/prefs';
import { afterEach, describe, expect, it } from 'vitest';
import { ThemePrefs } from './ThemePrefs';

afterEach(cleanup);

const pinButton = (row: string) => screen.queryByRole('button', { name: `Pin ${row}` });
const resetButton = (name: string) => screen.queryByRole('button', { name: `Reset ${name}` });

describe('the theme editor axes', () => {
  it("offers no Auto on the theme editor's axes, which declare none, and repairs a stored mark for one", () => {
    const axis = themeAxisPath('mode');
    const storage = createMemoryAdapter(new Map([[`theme-prefs.${axis}`, { $at: 0, $auto: true }]]));
    render(<ThemePrefs storage={storage} />);
    fireEvent.click(within(screen.getByRole('navigation')).getByText('Axes'));
    expect(screen.getByText('Mode')).toBeInTheDocument();
    expect(pinButton('Mode')).toBeNull();
    expect(resetButton('Mode')).toBeNull();
  });
});
