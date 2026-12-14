import { prefJudge, prefReader, prefStatusAt } from '@weasel-js/prefs';
import { usePref, usePrefToggle, usePrefsState } from '@weasel-js/prefs/react';
import { Bar } from '@weasel-js/ui/components/Bar';
import { Button } from '@weasel-js/ui/components/Button';
import { Checkbox } from '@weasel-js/ui/components/Checkbox';
import { ColorField } from '@weasel-js/ui/components/ColorField';
import { Field } from '@weasel-js/ui/components/Field';
import { NumberField } from '@weasel-js/ui/components/NumberField';
import { STOAT_PREFS, type StoatPrefs } from './prefs';

// --8<-- [start:accent-field]
/** The kit's number field over the major-line count. Its label, range, and step are the leaf's, so the schema says
 *  each once. The field holds what is typed to the range before it writes. */
function AccentField({ prefs }: { prefs: StoatPrefs }) {
  const [every, setEvery] = usePref(prefs, 'grid.accentEvery');
  const { name, min, max, step } = STOAT_PREFS.children.grid.children.accentEvery;
  return (
    <NumberField
      label={name} orientation="row" width="fit"
      minValue={min} maxValue={max} step={step} value={every}
      // An emptied field reports no number: the leaf keeps its value.
      onChange={(next) => { if (!Number.isNaN(next)) setEvery(next); }}
    />
  );
}
// --8<-- [end:accent-field]

// --8<-- [start:pref-checkbox]
/** The kit's checkbox over a boolean leaf, disabled while a condition in the schema disables the leaf. The status
 *  reads every value, since a condition may name any leaf. */
function PrefCheckbox({ prefs, path, label }: { prefs: StoatPrefs; path: 'snap.on' | 'snap.toBoxes'; label: string }) {
  const toggle = usePrefToggle(prefs, path);
  const { values } = usePrefsState(prefs);
  const status = prefStatusAt(STOAT_PREFS, path, prefJudge(STOAT_PREFS, prefReader(STOAT_PREFS, values)));
  return <Checkbox {...toggle} disabled={!status.enabled}>{label}</Checkbox>;
}
// --8<-- [end:pref-checkbox]

/** The kit's color field over a color leaf. A color field names itself, so the field around it is a group that
 *  shows the label. */
function PrefColor({ prefs, path, label }: { prefs: StoatPrefs; path: 'newBox.fill' | 'newBox.stroke'; label: string }) {
  const [color, setColor] = usePref(prefs, path);
  return (
    <Field orientation="row" label={label} group>
      <ColorField aria-label={label} value={color} onChange={setColor} />
    </Field>
  );
}

/** Stoat's preferences, each control reading and writing one leaf of the store. Chapter 21 draws the same schema as a
 *  form, with none of this written by hand. */
export function PrefsBar({ prefs }: { prefs: StoatPrefs }) {
  return (
    <Bar label="Preferences" wrap>
      <AccentField prefs={prefs} />
      <PrefCheckbox prefs={prefs} path="snap.on" label="Snap" />
      <PrefCheckbox prefs={prefs} path="snap.toBoxes" label="To other boxes" />
      <PrefColor prefs={prefs} path="newBox.fill" label="New box fill" />
      <PrefColor prefs={prefs} path="newBox.stroke" label="New box stroke" />
      <Button onClick={() => prefs.reset()}>Reset preferences</Button>
    </Bar>
  );
}
