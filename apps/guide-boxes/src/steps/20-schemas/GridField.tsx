import { useState } from 'react';
import { CSS_LENGTH_UNITS, qty, unit } from '@weasel-js/quantity';

/** How the spacing shows, `20px`, and how typed text reads: a number of pixels, or a length in any CSS unit typed
 *  with its unit, `0.25in` or `5mm`, converted to pixels by how many pixels each unit holds. A world unit is a
 *  pixel at 100%, so the pixels are world units. */
const SPACING_DISPLAY = unit('px', { places: 1, accepts: CSS_LENGTH_UNITS });

/** The grid's spacing as text. What is typed is written on Enter or on leaving the field; text that does not read
 *  as a length is dropped. */
export function GridField({ spacing, onSpacing }: { spacing: number; onSpacing: (next: number) => void }) {
  const [draft, setDraft] = useState<string | null>(null);
  const shown = qty(spacing, SPACING_DISPLAY);
  const commit = () => {
    if (draft === null) return;
    const typed = shown.parse(draft);
    if (typed > 0 && typed !== spacing) onSpacing(typed);
    setDraft(null);
  };
  return (
    <label className="boxes-color">
      Grid
      <input
        type="text" size={7} value={draft ?? shown.text}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={commit}
        onKeyDown={(e) => { if (e.key === 'Enter') commit(); }}
      />
    </label>
  );
}
