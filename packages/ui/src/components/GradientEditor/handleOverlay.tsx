import { createContext, useContext, useRef, type KeyboardEvent as ReactKeyboardEvent, type PointerEvent as ReactPointerEvent, type ReactElement, type ReactNode } from 'react';
import { useHandleDrag } from '@weasel-js/routing/react';
import { isPrimaryPress } from '@weasel-js/gestures';
import { arrowMove } from '@weasel-js/quantity';
import type { ControlEdits, Edit, EditPart } from '@weasel-js/ui-input';
import { ARROW_KEYSHORTCUTS } from '../../handles';
import type { ControlHold } from '../Disabled/controlHold';
import s from './handleOverlay.module.css';

/** The pieces every paint-geometry overlay draws with — `GradientHandles`
 *  and `MeshHandles` — kept here so the two drag, step and look alike. */

/** A point in the overlay's own pixels. */
export interface OverlayPoint {
  x: number;
  y: number;
}

/** The overlay's hold, which every point it draws answers to. */
const HoldContext = createContext<ControlHold | null>(null);

/** The SVG overlay itself: covers its container, passes pointer input
 *  through everywhere but the handles. Held disabled or read-only, its points move nothing. */
export function HandleOverlay({ width, height, className, hold, children }: {
  width: number;
  height: number;
  className?: string;
  hold: ControlHold;
  children: ReactNode;
}): ReactElement {
  return hold.wrap(
    <svg
      className={[s.overlay, className].filter(Boolean).join(' ')}
      width={width}
      height={height}
      data-held={hold.held}
    >
      <HoldContext.Provider value={hold}>{children}</HoldContext.Provider>
    </svg>,
  );
}

export function Guide(props: { x1: number; y1: number; x2: number; y2: number }): ReactElement {
  return <line className={s.guide} {...props} />;
}

/** A cubic Bézier edge through four overlay-space points. */
export function Edge({ points }: { points: readonly [OverlayPoint, OverlayPoint, OverlayPoint, OverlayPoint] }): ReactElement {
  const [a, b, c, d] = points;
  return <path className={s.edge} d={`M${a.x} ${a.y}C${b.x} ${b.y} ${c.x} ${c.y} ${d.x} ${d.y}`} />;
}

/**
 * One draggable point. Its drag, or an arrow key, is one edit of `part`. `place` turns overlay pixels into the part's
 * value: where the point goes, which trails the pointer by wherever on the handle it was grabbed. An arrow key moves
 * the point one step, or with `axis` one step along it: Up and Right toward `axis`, Down and Left away.
 */
export function DragPoint<V, P>({
  at,
  label,
  radius,
  variant = 'handle',
  axis,
  edits,
  part,
  place,
  onStart,
}: {
  at: OverlayPoint;
  label: string;
  radius: number;
  /** `control` draws the inverted style a secondary point wears. */
  variant?: 'handle' | 'control';
  /** A unit direction in overlay pixels: the point carries one value, which the arrow keys step along it. */
  axis?: OverlayPoint;
  edits: ControlEdits<V>;
  part: EditPart<V, P>;
  /** `from` is the part as the edit found it. */
  place: (p: OverlayPoint, from: P) => P;
  /** A drag of this point began. */
  onStart?: () => void;
}): ReactElement {
  const hold = useContext(HoldContext);
  const refuses = hold?.refuses ?? false;
  const pressed = useRef<Edit<P> | null>(null);
  // Where on the handle the press landed, so the point keeps that offset from the pointer.
  const grab = useRef<OverlayPoint>({ x: 0, y: 0 });
  const placed = (p: OverlayPoint, from: P): P => place({ x: p.x - grab.current.x, y: p.y - grab.current.y }, from);
  const drag = useHandleDrag<SVGCircleElement>({
    onStart: (p) => {
      pressed.current = edits.begin(part);
      grab.current = { x: p.x - at.x, y: p.y - at.y };
      onStart?.();
    },
    onMove: (p) => {
      const edit = pressed.current;
      if (edit?.open) edit.input(placed(p, edit.from));
    },
    onEnd: ({ point, moved }) => {
      const edit = pressed.current;
      if (!edit?.open) return;
      // Placed back from its own pixels, a point that never moved can differ from its value by a rounding error.
      if (moved) edit.commit(placed(point, edit.from));
      else edit.cancel();
    },
    onCancel: () => pressed.current?.cancel(),
  });
  const onPointerDown = (e: ReactPointerEvent<SVGCircleElement>): void => {
    if (!isPrimaryPress(e)) return;
    const taken = edits.active;
    // The drag's preventDefault suppresses the focus a press would give the point, and the arrow keys are on it.
    if (!taken && !hold?.unreachable) e.currentTarget.focus();
    // A held point, or a second finger while one drags, starts no drag, so it takes no Escape from one either.
    if (taken || refuses) e.preventDefault();
    else drag.onPointerDown(e);
  };
  const onKeyDown = (e: ReactKeyboardEvent<SVGCircleElement>): void => {
    const move = arrowMove(e.key, e.shiftKey);
    if (move === null) return;
    e.preventDefault();
    const along = (move.dx - move.dy) * KEY_STEP;
    const next = axis
      ? { x: at.x + axis.x * along, y: at.y + axis.y * along }
      : { x: at.x + move.dx * KEY_STEP, y: at.y + move.dy * KEY_STEP };
    const edit = edits.begin(part);
    edit?.commit(place(next, edit.from));
  };
  return (
    <circle
      className={variant === 'control' ? `${s.handle} ${s.control}` : s.handle}
      cx={at.x}
      cy={at.y}
      r={radius}
      // Not `slider`: the handle carries a 2-D position, not one value, so
      // it has no `aria-valuenow` to honor the role's contract with.
      role="button"
      aria-label={label}
      aria-keyshortcuts={ARROW_KEYSHORTCUTS}
      tabIndex={hold ? hold.tabIndex(0) : 0}
      {...hold?.focus}
      onKeyDown={onKeyDown}
      {...drag}
      onPointerDown={onPointerDown}
    />
  );
}

/** One arrow-key step, in overlay pixels. */
const KEY_STEP = 1;
