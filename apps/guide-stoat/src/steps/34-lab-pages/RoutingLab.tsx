import '@weasel-js/labkit/styles.css';
import './RoutingLab.css';
import type { IconTable } from '@weasel-js/icons';
import { IconRegistryProvider } from '@weasel-js/icons/react';
import { Lab } from '@weasel-js/labkit';
import { LOUPE_LITE } from '@weasel-js/labkit/loupe/lite';
import { kitIcons } from '@weasel-js/ui-canvas/kit-icons';
import { LAB_PAGES, PAGES, useOpenPage } from './pages';
import { routeInstrument } from './routeInstrument';
import { sceneInstrument } from './sceneInstrument';

/** labkit draws its chrome with core's, editing's, and ui's glyphs, and mounts no registry of its own. */
const ICONS: readonly IconTable[] = [...kitIcons];
/** Hoisted: a lab treats an instrument list that is a new array as new instruments. Each page lists its own. */
const ROUTE_INSTRUMENTS = [routeInstrument];
const SCENE_INSTRUMENTS = [sceneInstrument];
/** Where the pages keep their trials, each under its own key below this one, named for this step so no other lab
 *  on the page reads them. */
export const STORAGE_KEY = 'stoat.lab.34';
// --8<-- [start:suppress-fps]
/** A frame-rate meter measures the lab, not the route; the status strip reads the route's length instead. */
const SUPPRESS = ['fps'];
// --8<-- [end:suppress-fps]

/** The route instrument's page: marks on its picture, the lite loupe, and the presented figure. */
function RouteLab() {
  return (
    <Lab
      title={PAGES[0].label}
      pages={LAB_PAGES}
      instruments={ROUTE_INSTRUMENTS}
      storageKey={`${STORAGE_KEY}.route`}
      // The guide's page is dark, and `auto` would follow the reader's system instead.
      mode="dark"
      // --8<-- [start:loupe-lite]
      // One hover lens and the eyedropper, without loading the full loupe.
      loupe={LOUPE_LITE}
      // --8<-- [end:loupe-lite]
      suppress={SUPPRESS}
      devtools={false}
    />
  );
}

/** The scene instrument's page. */
function SceneLab() {
  return (
    <Lab
      title={PAGES[1].label}
      pages={LAB_PAGES}
      instruments={SCENE_INSTRUMENTS}
      storageKey={`${STORAGE_KEY}.scene`}
      mode="dark"
      loupe={false}
      devtools={false}
    />
  );
}

/** A lab of two pages over one routing function, a page per instrument. The hash names the page. */
export function RoutingLab() {
  const page = useOpenPage();
  return (
    <div className="routing-lab">
      <IconRegistryProvider icons={ICONS}>{page === 'scene' ? <SceneLab /> : <RouteLab />}</IconRegistryProvider>
    </div>
  );
}
