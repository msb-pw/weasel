import { prefJudge, prefReader, prefStatusAt } from '@weasel-js/prefs';
import { usePref, usePrefToggle, usePrefsState } from '@weasel-js/prefs/react';
import { BOXES_PREFS, type BoxesPrefs } from './prefs';

/** A number input over the major-line count. A value typed past the leaf's range is stored as typed and read back
 *  held to it, so the field shows the value the grid uses. */
function AccentField({ prefs }: { prefs: BoxesPrefs }) {
  const [every, setEvery] = usePref(prefs, 'grid.accentEvery');
  const { min, max, step } = BOXES_PREFS.children.grid.children.accentEvery;
  return (
    <label className="boxes-color">
      Major line every
      <input
        type="number" min={min} max={max} step={step} value={every}
        onChange={(e) => { if (e.target.value !== '') setEvery(Number(e.target.value)); }}
      />
    </label>
  );
}

/** A checkbox over a boolean leaf, disabled while a condition in the schema disables the leaf. The status reads
 *  every value, since a condition may name any leaf. */
function PrefCheckbox({ prefs, path, label }: { prefs: BoxesPrefs; path: 'snap.on' | 'snap.toBoxes'; label: string }) {
  const { isSelected, onChange } = usePrefToggle(prefs, path);
  const { values } = usePrefsState(prefs);
  const status = prefStatusAt(BOXES_PREFS, path, prefJudge(BOXES_PREFS, prefReader(BOXES_PREFS, values)));
  return (
    <label className="boxes-color">
      <input type="checkbox" checked={isSelected} disabled={!status.enabled} onChange={(e) => onChange(e.target.checked)} />
      {label}
    </label>
  );
}

/** A color input over a color leaf. */
function ColorField({ prefs, path, label }: { prefs: BoxesPrefs; path: 'newBox.fill' | 'newBox.stroke'; label: string }) {
  const [color, setColor] = usePref(prefs, path);
  return (
    <label className="boxes-color">
      {label}
      <input type="color" value={color} onChange={(e) => setColor(e.target.value)} />
    </label>
  );
}

/** Boxes' preferences, each control reading and writing one leaf of the store. Chapter 21 draws the same schema as a
 *  form, with none of this written by hand. */
export function PrefsBar({ prefs }: { prefs: BoxesPrefs }) {
  return (
    <div className="boxes-toolbar" role="group" aria-label="Preferences">
      <AccentField prefs={prefs} />
      <PrefCheckbox prefs={prefs} path="snap.on" label="Snap" />
      <PrefCheckbox prefs={prefs} path="snap.toBoxes" label="To other boxes" />
      <ColorField prefs={prefs} path="newBox.fill" label="New box fill" />
      <ColorField prefs={prefs} path="newBox.stroke" label="New box stroke" />
      <button type="button" onClick={() => prefs.reset()}>Reset preferences</button>
    </div>
  );
}
