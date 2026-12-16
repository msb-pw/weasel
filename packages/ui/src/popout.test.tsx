import { afterEach, describe, expect, it, vi } from 'vitest';
import { useState } from 'react';
import { pref } from '@weasel-js/prefs';
import { act, cleanup, fireEvent, render, within } from '@testing-library/react';
import type { MenuHost } from '@weasel-js/routing';
import { ActionsProvider, useAction, useMenuHost, useMenus } from '@weasel-js/routing/react';
import { ContextMenuHost } from './components/Menu';
import { UnitField } from './components/NumberField';
import { Tree } from './components/Tree';
import { renderWithIcons } from './testing/withIcons';
import { useRemovedRowFocus } from './useRemovedRowFocus';
import { useRovingTabIndex } from './useRovingTabIndex';

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  document.body.replaceChildren();
});

/** A container in a same-origin popout, with the opener's focus on a button of its own. */
function popout(): { container: HTMLElement; doc: Document; view: Window; opener: HTMLElement } {
  const opener = document.body.appendChild(document.createElement('button'));
  const frame = document.body.appendChild(document.createElement('iframe'));
  const doc = frame.contentDocument!;
  const container = doc.body.appendChild(doc.createElement('div'));
  opener.focus();
  return { container, doc, view: frame.contentWindow!, opener };
}

/** A container in an open shadow root. */
function shadow(): { container: HTMLElement; root: ShadowRoot } {
  const root = document.body.appendChild(document.createElement('div')).attachShadow({ mode: 'open' });
  return { container: root.appendChild(document.createElement('div')), root };
}

function Rows({ ids }: { ids: readonly string[] }) {
  const { rowRef } = useRemovedRowFocus<HTMLLIElement>(ids.map((id) => ({ id })), (id, els) => els.get(id)?.focus());
  return <ul>{ids.map((id) => <li key={id} ref={rowRef(id)} tabIndex={-1}>{id}</li>)}</ul>;
}

describe('a removed row hands its focus on', () => {
  it('in a popout', () => {
    const { container, doc } = popout();
    const { rerender } = render(<Rows ids={['a', 'b']} />, { container });
    act(() => { within(container).getByText('a').focus(); });
    rerender(<Rows ids={['b']} />);
    expect(doc.activeElement).toBe(within(container).getByText('b'));
  });

  it('in a shadow root', () => {
    const { container, root } = shadow();
    const { rerender } = render(<Rows ids={['a', 'b']} />, { container });
    act(() => { within(container).getByText('a').focus(); });
    rerender(<Rows ids={['b']} />);
    expect(root.activeElement?.textContent).toBe('b');
  });
});

it('a roving tab stop follows focus already inside a shadow root when its items are drawn', () => {
  const { container, root } = shadow();
  function Bar({ on }: { on: boolean }) {
    const { rootRef } = useRovingTabIndex({ tabStopIndex: 0 });
    return <div ref={rootRef}>{['a', 'b'].map((id) => <button key={id} type="button" data-on={on}>{id}</button>)}</div>;
  }
  const { rerender } = render(<Bar on={false} />, { container });
  act(() => { within(container).getByText('b').focus(); });
  rerender(<Bar on />);
  expect(root.activeElement?.textContent).toBe('b');
  expect((root.activeElement as HTMLElement).tabIndex).toBe(0);
});

it('a tree drag in a popout follows Alt pressed there', () => {
  const { container, doc, view } = popout();
  renderWithIcons(
    <Tree aria-label="T" nodes={[{ id: 'a', label: 'Ay' }, { id: 'b', label: 'Bee' }]} onMove={() => {}} onCopy={() => {}} />,
    { container },
  );
  const tree = within(container).getByRole('tree');
  const row = within(container).getByRole('treeitem', { name: 'Bee' }).firstElementChild!;
  fireEvent.pointerDown(row, { pointerId: 1, button: 0, clientX: 5, clientY: 5 });
  fireEvent.pointerMove(doc, { pointerId: 1, clientX: 5, clientY: 60 });
  fireEvent.keyDown(view, { key: 'Alt', altKey: true });
  expect(tree).toHaveAttribute('data-drag-effect', 'copy');
  fireEvent.keyUp(view, { key: 'Alt' });
  expect(tree).not.toHaveAttribute('data-drag-effect');
  fireEvent.pointerUp(doc, { pointerId: 1, clientX: 5, clientY: 60 });
});

it('a held stepper in a popout stops when the popout loses focus', () => {
  vi.useFakeTimers();
  const { container, view } = popout();
  const onInput = vi.fn();
  function Host() {
    const [value, setValue] = useState(1);
    return <UnitField aria-label="Size" steppers value={value} onChange={setValue} onInput={onInput} />;
  }
  renderWithIcons(<Host />, { container });
  fireEvent.pointerDown(container.querySelector('button')!, { pointerId: 1, button: 0 });
  act(() => { vi.advanceTimersByTime(1000); });
  const steps = onInput.mock.calls.length;
  expect(steps).toBeGreaterThan(1);
  fireEvent.blur(view);
  act(() => { vi.advanceTimersByTime(1000); });
  expect(onInput).toHaveBeenCalledTimes(steps);
});

describe('a context menu gives focus back', () => {
  const cut = { id: 'cut', label: 'Cut', invoker: { timing: 'immediate' as const, run: () => {} } };
  const MENUS = [{ id: 'm', menu: pref.group('', { cut: pref.action('cut') }) }];
  let host: MenuHost | null = null;
  function Setup() {
    useAction(cut);
    useMenus(MENUS);
    host = useMenuHost();
    return <><button type="button">trigger</button><ContextMenuHost /></>;
  }
  const openAndClose = (container: HTMLElement) => {
    render(<ActionsProvider><Setup /></ActionsProvider>, { container });
    const trigger = within(container).getByText('trigger');
    act(() => { trigger.focus(); });
    act(() => { host!.open({ menu: 'm', client: { x: 0, y: 0 }, source: 'keyboard' }); });
    act(() => { host!.close(); });
    return trigger;
  };

  it('in a popout, and not to the opener', () => {
    const { container, doc, opener } = popout();
    const focus = vi.spyOn(opener, 'focus');
    const trigger = openAndClose(container);
    expect(doc.activeElement).toBe(trigger);
    expect(focus).not.toHaveBeenCalled();
  });

  it('in a shadow root, to the element inside it', () => {
    const { container, root } = shadow();
    expect(openAndClose(container)).toBe(root.activeElement);
  });

  it('and is drawn in the popout', () => {
    const { container, doc } = popout();
    render(<ActionsProvider><Setup /></ActionsProvider>, { container });
    act(() => { host!.open({ menu: 'm', client: { x: 0, y: 0 }, source: 'keyboard' }); });
    expect(doc.querySelector('[role="menu"]')).not.toBeNull();
    expect(document.querySelector('[role="menu"]')).toBeNull();
  });
});
