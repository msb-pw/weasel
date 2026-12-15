import { openPointerSession } from '@weasel-js/core';
import { as2DView, DEFAULT_VIEW, labWorldToScreen, type RenderContext } from '@weasel-js/labkit';
import { useEffect, type CSSProperties, type KeyboardEvent, type PointerEvent } from 'react';
import type { RoutingConfig } from './config';
import type { RouteState } from './layers';
import { route } from './route';

type Ctx = RenderContext<RouteState, RoutingConfig>;
type Which = keyof RouteState;

const NAMES: Record<Which, string> = { from: 'Move the first box', to: 'Move the second box' };
/** How far an arrow key moves a box, in world units. */
const NUDGE = 10;
const ARROWS: Record<string, [number, number]> = {
  ArrowLeft: [-NUDGE, 0], ArrowRight: [NUDGE, 0], ArrowUp: [0, -NUDGE], ArrowDown: [0, NUDGE],
};

/** `state` with one box moved by `dx`, `dy`. */
function moved(state: RouteState, which: Which, dx: number, dy: number): RouteState {
  const box = state[which];
  return { ...state, [which]: { ...box, x: box.x + dx, y: box.y + dy } };
}

/** A handle over one box: a drag moves the box as one undo step, and so does each arrow key. A press on a control
 *  is one the trial's camera leaves alone, so the camera still pans from anywhere else. */
function BoxHandle({ ctx, which }: { ctx: Ctx; which: Which }) {
  const view = as2DView(ctx.trial.view) ?? DEFAULT_VIEW;
  const box = ctx.state[which];
  const at = labWorldToScreen(box, view);
  const place = {
    '--routing-x': `${at.x}px`, '--routing-y': `${at.y}px`,
    '--routing-w': `${box.width * view.zoom}px`, '--routing-h': `${box.height * view.zoom}px`,
  } as CSSProperties;

  // --8<-- [start:handle-drag]
  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    e.preventDefault();
    const began = ctx.state;
    const press = { x: e.clientX, y: e.clientY };
    const to = (ev: globalThis.PointerEvent) =>
      moved(began, which, (ev.clientX - press.x) / view.zoom, (ev.clientY - press.y) / view.zoom);
    let dragged = false;
    openPointerSession(e.currentTarget, e, {
      // Each move is a draft; the release settles them into one step.
      onMove: (ev) => {
        dragged = true;
        ctx.draftState(to(ev));
      },
      onEnd: (ev) => {
        if (dragged) ctx.setState(to(ev));
      },
      // Settled where it began, which records no step at all.
      onCancel: () => {
        if (dragged) ctx.setState(began);
      },
    });
  };
  // --8<-- [end:handle-drag]

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const step = Object.hasOwn(ARROWS, e.key) ? ARROWS[e.key] : undefined;
    if (!step) return;
    e.preventDefault();
    ctx.setState(moved(ctx.state, which, step[0], step[1]));
  };

  return (
    <div
      role="button"
      tabIndex={0}
      aria-label={NAMES[which]}
      className="routing-handle"
      style={place}
      onPointerDown={onPointerDown}
      onKeyDown={onKeyDown}
    />
  );
}

// --8<-- [start:box-handles]
/** The route instrument's overlay: a handle over each box, and the auto levers' values reported to the panel. */
export function BoxHandles({ ctx }: { ctx: Ctx }) {
  const { side, stub } = route(ctx.state.from, ctx.state.to, ctx.config);
  const { reportAuto } = ctx;
  useEffect(() => {
    reportAuto('side', side);
    reportAuto('stub', stub);
  }, [reportAuto, side, stub]);
  return (
    <>
      <BoxHandle ctx={ctx} which="from" />
      <BoxHandle ctx={ctx} which="to" />
    </>
  );
}
// --8<-- [end:box-handles]
