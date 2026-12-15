import '@weasel-js/labkit/styles.css';
import { Lab } from '@weasel-js/labkit';
import { patternInstrument } from './patternInstrument';

/** Hoisted: a lab treats an instrument list that is a new array as new instruments. */
const INSTRUMENTS = [patternInstrument];
/** Where the lab keeps its trials, named for this step so no other lab on the page reads them. */
export const STORAGE_KEY = 'stoat.lab.44';

/** The pattern lab: one trial of the pattern instrument, without the lab's header, since it shares the example's
 *  frame with the canvas. Dark, as the book's labs are, since the book's page is. */
// --8<-- [start:pattern-lab]
export function PatternLab() {
  return (
    <div className="sound-lab">
      <Lab
        instruments={INSTRUMENTS}
        storageKey={STORAGE_KEY}
        header={false}
        mode="dark"
        loupe={false}
        devtools={false}
      />
    </div>
  );
}
// --8<-- [end:pattern-lab]
