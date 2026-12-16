import type { ReactElement } from 'react';
import type { EditPart } from '@weasel-js/ui-input';
import { useControlEdits } from '../../useControlEdits';
import type { MeshGradientPaint } from '@weasel-js/renderer/mesh';
import { asPaint } from '@weasel-js/paint-kinds';
import { ColorField } from '../ColorField';
import { holdScope, useControlAccess, type HoldProps } from '../Disabled';
import { heldState } from '../Disabled/controlHold';
import { SegmentedBar, type SegmentedBarItem } from '../Segmented';
import { paintPreviewCss, type ColorSpace, type Paint } from '@weasel-js/paint';
import s from './MeshEditor.module.css';

const SPACES: readonly SegmentedBarItem<ColorSpace>[] = [
  { value: 'rgb', label: 'sRGB' },
  { value: 'oklab', label: 'OKLab' },
  { value: 'oklch', label: 'OKLCh' },
];

const SPACE: EditPart<MeshGradientPaint, ColorSpace> = {
  read: (mesh) => mesh.interpolate ?? 'rgb',
  write: (mesh, interpolate) => ({ ...mesh, interpolate }),
};

/** One corner's color, as an edit's part: gone once `mesh` changes how many patches it has. */
function cornerPart(mesh: MeshGradientPaint, patchIndex: number, corner: number): EditPart<MeshGradientPaint, string> {
  const count = mesh.patches.length;
  return {
    read: (now) => (now.patches.length === count ? now.patches[patchIndex]?.colors[corner] : undefined),
    write: (now, color) => ({
      ...now,
      patches: now.patches.map((patch, i) => {
        if (i !== patchIndex) return patch;
        const [a, b, c, d] = patch.colors;
        const colors: [string, string, string, string] = [a, b, c, d];
        colors[corner] = color;
        return { ...patch, colors };
      }),
    }),
  };
}

/** Props for {@link MeshEditor}. `onInput` fires throughout a gesture and
 *  `onChange` once at its end. Disabled or read-only, every corner field and the space switch are held. */
export interface MeshEditorProps extends HoldProps {
  value: MeshGradientPaint;
  /** Emitted as a `Paint`, which is what every paint control passes
   *  around — `Paint`'s discriminant stays closed over the built-in
   *  members, so a registered kind's own shape only travels through it. */
  onInput?: (next: Paint) => void;
  onChange: (next: Paint) => void;
  /** A corner's edit ended with nothing to keep, after `onInput` got its starting paint back. */
  onCancel?: () => void;
  /** Show the sRGB / OKLab / OKLCh switch. Default true. */
  spaceSwitch?: boolean;
  className?: string;
}

/**
 * Editor for a mesh gradient's colors.
 *
 * Geometry is absent for the same reason it is absent from `GradientEditor`:
 * a patch's twelve control points are a thing to drag on the artwork
 * (`MeshHandles`), not a column of numbers in a panel. What is left is what a panel is good at — the
 * color at each corner, and the space the four of them blend through.
 *
 * Corners are numbered in the patch's own walk order, which is the order the
 * paint stores them in, so a corner's number is stable while it is dragged.
 */
export function MeshEditor(props: MeshEditorProps): ReactElement {
  const { spaceSwitch = true, className } = props;
  const { onInput, onChange } = props;
  const access = useControlAccess(props);
  // A commit-only caller sees the corner's draft in its patch's swatch too.
  const { shown: value, edits } = useControlEdits<MeshGradientPaint>(props.value, {
    onInput: onInput && ((next) => onInput(asPaint(next))),
    onChange: (next) => onChange(asPaint(next)),
    onCancel: props.onCancel,
  }, { refuses: access.state !== 'enabled' });
  const space = value.interpolate ?? 'rgb';

  return (
    <div className={[s.root, className].filter(Boolean).join(' ')} data-held={heldState(access)}>
      {holdScope(
        props,
        <>
          {value.patches.map((patch, patchIndex) => (
            // A patch has no id; its position in the list is its identity, the way
            // a gradient stop's is.
            <div key={patchIndex} className={s.patch}>
              <span
                className={s.preview}
                aria-hidden="true"
                style={{ background: previewOf(value, patchIndex) }}
              />
              <div className={s.corners}>
                {patch.colors.map((color, corner) => {
                  const edit = edits.nested(`${patchIndex}.${corner}`, () => edits.begin(cornerPart(value, patchIndex, corner)));
                  return <ColorField
                    key={corner}
                    value={color}
                    alpha
                    aria-label={`Patch ${patchIndex + 1} corner ${corner + 1}`}
                    className={s.corner}
                    onInput={edit.onInput}
                    onChange={edit.onChange}
                    onCancel={edit.onCancel}
                  />;
                })}
              </div>
            </div>
          ))}

          {spaceSwitch && (
            <SegmentedBar<ColorSpace>
              items={SPACES}
              value={space}
              size="sm"
              aria-label="Blend space"
              onChange={(next) => next && edits.step(next, SPACE)}
            />
          )}
        </>,
      )}
    </div>
  );
}

/** One patch as a swatch: the paint with the other patches taken out, so a
 *  multi-patch mesh shows which row belongs to which part of it. */
function previewOf(value: MeshGradientPaint, patchIndex: number): string | undefined {
  return paintPreviewCss(
    { ...value, patches: [value.patches[patchIndex]] } as unknown as Paint,
  );
}
