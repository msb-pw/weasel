import '@weasel-js/labkit/styles.css';
import './RoutingLab.css';
import type { IconTable } from '@weasel-js/icons';
import { IconRegistryProvider } from '@weasel-js/icons/react';
import { Lab } from '@weasel-js/labkit';
import { kitIcons } from '@weasel-js/ui-canvas/kit-icons';
import { routeInstrument } from './routeInstrument';
import { sceneInstrument } from './sceneInstrument';

/** labkit draws its chrome with core's, editing's, and ui's glyphs, and mounts no registry of its own. */
const ICONS: readonly IconTable[] = [...kitIcons];
/** Hoisted: a lab treats an instrument list that is a new array as new instruments. */
const INSTRUMENTS = [routeInstrument, sceneInstrument];
/** Where the lab keeps its trials, named for this step so no other lab on the page reads them. */
export const STORAGE_KEY = 'stoat.lab.33';

/** A lab of two instruments over one routing function. It opens on a trial of the first. */
export function RoutingLab() {
  return (
    <div className="routing-lab">
      <IconRegistryProvider icons={ICONS}>
        <Lab
          title="Routing lab"
          instruments={INSTRUMENTS}
          opening={['route']}
          storageKey={STORAGE_KEY}
          // The guide's page is dark, and `auto` would follow the reader's system instead.
          mode="dark"
          // An embed has no room for the loupe's lens, which is then never loaded, or for the devtools panel.
          loupe={false}
          devtools={false}
        />
      </IconRegistryProvider>
    </div>
  );
}
