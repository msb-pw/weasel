import { createClockRegistry } from '@weasel-js/clock';
import { renderToString } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { LabStoreProvider } from '../state/context';
import { createLabStore } from '../state/store';
import { useTileInScope } from '../surface/useSurfaceTile';
import { type LabCommands, LabCommandsContext } from './LabContext';
import { LabZoom } from './LabZoom';
import { usePresentationMessages } from './presentationMessages';

// Each throws "Missing getServerSnapshot" from react-dom/server without one.
describe('labkit store reads on a server', () => {
  it('renders <LabZoom> with no camera', () => {
    const commands = { focusedTrialId: 't1' } as unknown as LabCommands;
    const html = renderToString(
      <LabStoreProvider store={createLabStore()}>
        <LabCommandsContext.Provider value={commands}>
          <LabZoom />
        </LabCommandsContext.Provider>
      </LabStoreProvider>,
    );
    expect(html).toContain('Zoom');
  });

  it('renders a presentation with no clock registered', () => {
    const clocks = createClockRegistry(null);
    function Presented() {
      usePresentationMessages(true, null, clocks, 't1', true, {});
      return <output>presented</output>;
    }
    expect(renderToString(<Presented />)).toContain('presented');
  });

  it('renders a tile as in scope', () => {
    function Tile() {
      return <output>{useTileInScope('a') ? 'in' : 'out'}</output>;
    }
    expect(renderToString(<Tile />)).toContain('in');
  });
});
