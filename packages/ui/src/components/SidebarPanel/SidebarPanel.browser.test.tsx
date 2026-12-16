import '@weasel-js/theme/tokens.css';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { createHostedAnimator } from '@weasel-js/animator';
import { afterEach, describe, expect, it } from 'vitest';
import { SidebarPanel, type FoldMove } from '@weasel-js/ui/components/SidebarPanel';

// Where the header's controls sit is layout, which jsdom does not do.

afterEach(cleanup);

describe('SidebarPanel header', () => {
  it('packs its controls at the trailing edge when it has no title', () => {
    render(
      <div style={{ width: 300 }}>
        <SidebarPanel actions={<button type="button">act</button>} onHide={() => {}}>body</SidebarPanel>
      </div>,
    );
    const act = screen.getByRole('button', { name: 'act' }).getBoundingClientRect();
    const hide = screen.getByRole('button', { name: 'Hide panel' }).getBoundingClientRect();
    const row = screen.getByRole('button', { name: 'act' }).parentElement!.parentElement!.getBoundingClientRect();
    expect(act.left).toBeGreaterThan(row.left + row.width / 2);
    expect(hide.left - act.right).toBeLessThan(24);
  });
});

describe('an eased fold', () => {
  /** An animator whose frames the test runs, and a fold of 100 ms on it. */
  function frames() {
    let now = 0;
    const host = createHostedAnimator({ now: () => now, requestFrame: () => {} });
    return {
      ease: (fold: FoldMove) => { host.animator.tween({ ...fold, ms: 100, easing: 'linear' }); },
      step: (ms: number) => act(async () => { now += ms; host.tick(now); }),
    };
  }
  const height = (el: Element) => el.getBoundingClientRect().height;

  it('runs the panel between its open and folded heights, its body cut and not squeezed', async () => {
    const { ease, step } = frames();
    const { container } = render(
      <SidebarPanel title="Layers" defaultCollapsed={false} easeFold={ease} bodyClassName="padded">
        <style>{'.padded { padding: 20px 0; }'}</style>
        <div style={{ height: 100 }}>body</div>
      </SidebarPanel>,
    );
    const panel = container.firstElementChild!;
    const body = panel.querySelector('.padded')!;
    const open = height(panel);
    fireEvent.click(screen.getByRole('button'));
    expect(height(panel)).toBeCloseTo(open, 0);
    await step(0);
    await step(50);
    const half = height(panel);
    expect(height(body)).toBe(140);
    await step(49.9);
    const nearly = height(panel);
    await step(1);
    const folded = height(panel);
    expect(half).toBeCloseTo((open + folded) / 2, 0);
    expect(nearly).toBeCloseTo(folded, 0);
    fireEvent.click(screen.getByRole('button'));
    expect(height(panel)).toBeCloseTo(folded, 0);
    await step(0);
    await step(100);
    expect(height(panel)).toBeCloseTo(open, 0);
  });

  it('runs a filling panel between its share of the column and its header', async () => {
    const { ease, step } = frames();
    render(
      <div style={{ display: 'flex', flexDirection: 'column', height: 400, width: 200 }}>
        <SidebarPanel className="a" title="A" fill defaultCollapsed={false} easeFold={ease}><div style={{ height: 900 }}>a</div></SidebarPanel>
        <SidebarPanel className="b" title="B" fill><div style={{ height: 10 }}>b</div></SidebarPanel>
      </div>,
    );
    const [a, b] = [document.querySelector('.a')!, document.querySelector('.b')!];
    expect(height(a)).toBeCloseTo(200, 0);
    fireEvent.click(screen.getByRole('button'));
    expect(height(a)).toBeCloseTo(200, 0);
    await step(0);
    await step(50);
    const half = height(a);
    expect(height(a) + height(b)).toBeCloseTo(400, 0);
    await step(49.9);
    const nearly = height(a);
    await step(1);
    const folded = height(a);
    expect(half).toBeGreaterThan(folded + 20);
    expect(half).toBeLessThan(180);
    expect(nearly).toBeCloseTo(folded, 0);
  });
});
