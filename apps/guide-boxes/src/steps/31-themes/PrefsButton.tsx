import { useState } from 'react';
import { usePrefsState } from '@weasel-js/prefs/react';
import { Button } from '@weasel-js/ui/components/Button';
import { PrefsDialog } from '@weasel-js/ui/components/Prefs';
import type { BoxesPrefs } from './prefs';

/** A button opening Boxes' preferences as a dialog. The form is drawn from the schema the store holds, reads the
 *  store's values, and writes each change to it as it is made: there is no OK or Cancel. */
export function PrefsButton({ prefs }: { prefs: BoxesPrefs }) {
  const [open, setOpen] = useState(false);
  // Every prop the form needs from a store, under the form's own prop names.
  const { form } = usePrefsState(prefs);
  // A reset cannot be undone, so its button is graded. Each component decides what it draws from the hint: a ghost
  // button stays quiet until pointed at, then shows the theme's danger color.
  const reset = <Button variant="ghost" grade="danger" onClick={() => prefs.reset()}>Reset preferences</Button>;
  return (
    <>
      <Button onClick={() => setOpen(true)}>Preferences</Button>
      <PrefsDialog
        {...form}
        open={open}
        onOpenChange={setOpen}
        layout="list"
        filterable
        footer={reset}
      />
    </>
  );
}
