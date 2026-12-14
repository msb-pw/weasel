import '@weasel-js/theme/tokens.css';
import { cleanup, fireEvent, render, within } from '@testing-library/react';
import { afterEach, beforeAll, expect, it } from 'vitest';
import { page } from 'vitest/browser';
import { Motion } from './Motion';

beforeAll(async () => {
  await page.viewport(1200, 900);
});
afterEach(cleanup);

/** The example, with its toolbar, its drawer, and readers for what each shows. Every control is found afresh on
 *  each use, scoped to the toolbar or the drawer that holds it. */
function mount() {
  const app = render(<Motion />);
  const bar = app.getByRole('toolbar', { name: 'Zoom' });
  const drawer = app.getByRole('complementary', { name: 'Motion' });
  const readout = app.getByRole('group', { name: 'Readout' });
  return {
    drawer,
    /** The drawer's width, and the panel's inside it, which is the drawer's when it stands open. */
    drawerWidth: () => drawer.getBoundingClientRect().width,
    panelWidth: () => drawer.firstElementChild!.getBoundingClientRect().width,
    /** A figure of the readout, in percent as it is drawn. */
    figure: (label: 'Committed' | 'Shown') => parseFloat(within(readout).getByText(label).nextElementSibling!.textContent!),
    /** Moves the slider's thumb to one end, as the Home and End keys do. */
    slideTo: (key: 'Home' | 'End') => fireEvent.keyDown(within(bar).getByRole('slider', { name: 'Zoom' }), { key }),
    toggle: () => fireEvent.click(within(bar).getByRole('button', { name: 'Motion' })),
    stop: () => fireEvent.click(within(bar).getByRole('button', { name: 'Stop' })),
    slowMotion: () => fireEvent.click(within(drawer).getByRole('button', { name: 'Slow motion' })),
  };
}

/** Opens the panel and turns on slow motion, so a test can act while a spring is part way. */
async function slowed(app: ReturnType<typeof mount>) {
  app.toggle();
  await expect.poll(() => app.panelWidth() - app.drawerWidth()).toBeLessThan(0.5);
  app.slowMotion();
}

it('eases the panel open from the toggle, and shut again from a second', async () => {
  const app = mount();
  expect(app.drawerWidth()).toBe(0);
  app.toggle();
  await expect.poll(() => app.panelWidth() - app.drawerWidth()).toBeLessThan(0.5);
  expect(app.drawer.inert).toBe(false);
  app.toggle();
  await expect.poll(app.drawerWidth).toBe(0);
  expect(app.drawer.inert).toBe(true);
});

it('commits the value the slider sets at once, and springs the shown value onto it', async () => {
  const app = mount();
  app.slideTo('End');
  await expect.poll(() => app.figure('Committed')).toBe(400);
  // Three readings in a row at 400, so a spring passing through it on an overshoot does not count as settled.
  const shown: number[] = [];
  await expect.poll(() => {
    shown.push(app.figure('Shown'));
    return shown.slice(-3);
  }, { timeout: 5000 }).toEqual([400, 400, 400]);
});

it('carries the shown value on from where it stands when the value changes mid-flight', async () => {
  const app = mount();
  await slowed(app);
  app.slideTo('End');
  let before = 0;
  await expect.poll(() => {
    before = app.figure('Shown');
    return before;
  }).toBeGreaterThanOrEqual(200);
  app.slideTo('Home');
  const after: number[] = [];
  await expect.poll(() => {
    after.push(app.figure('Shown'));
    return after[after.length - 1];
  }, { timeout: 15000 }).toBe(25);
  // The first value drawn after the change is higher still: the new spring took over the old one's upward speed,
  // rather than starting again from 100 or jumping toward 25.
  const first = after.find((v) => v !== before);
  expect(first).toBeGreaterThan(before);
});

it('stops the shown value where it stands, and commits it there', async () => {
  const app = mount();
  await slowed(app);
  app.slideTo('End');
  let before = 0;
  await expect.poll(() => {
    before = app.figure('Shown');
    return before;
  }).toBeGreaterThanOrEqual(200);
  app.stop();
  // Shutting the panel runs on the same animator, so once it is shut, frames have gone by since the stop.
  app.toggle();
  await expect.poll(app.drawerWidth, { timeout: 5000 }).toBe(0);
  const stopped = app.figure('Shown');
  expect(stopped).toBeLessThan(before + 20);
  expect(stopped).toBeGreaterThan(before - 20);
  expect(app.figure('Committed')).toBe(stopped);
});
