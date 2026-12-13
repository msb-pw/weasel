import { useEffect, useState } from 'react';
import type { HistoryStep, Scene } from '@weasel-js/core';
import { usePref } from '@weasel-js/prefs/react';
import { FloatingPanel } from '@weasel-js/ui/components/FloatingPanel';
import { HistoryList } from '@weasel-js/ui/components/HistoryList';
import { SidebarPanel } from '@weasel-js/ui/components/SidebarPanel';
import type { BoxesData } from './drawBox';
import type { BoxesLayer } from './Boxes';
import type { BoxesPrefs } from './prefs';

type BoxesScene = Scene<BoxesData, BoxesLayer>;

/** What a history step did, as "undo: Recolor". */
const describe = (step: HistoryStep) => `${step.kind}: ${step.entries.map((e) => e.label).join(', ')}`;

/** The scene's undo history, as the kit's history list: applied entries, then redoable ones. Picking an entry steps
 *  to just after it. */
export function HistoryPanel({ scene }: { scene: BoxesScene }) {
  const [last, setLast] = useState('none');
  // `subscribe` says that something changed; `observe` says what.
  useEffect(() => scene.history.observe((step) => setLast(describe(step))), [scene]);
  // The state before the first entry has no entry of its own, so the list gets a row for it.
  const entries = [
    { id: 'start', label: 'Start of history' },
    ...scene.historyEntries().map((entry) => ({ id: String(entry.id), label: entry.label })),
  ];
  return (
    <>
      <HistoryList entries={entries} current={scene.historyIndex()} onJump={(index) => scene.jumpToHistoryIndex(index)} />
      <output className="boxes-last-step" aria-label="Last step">Last step: {last}</output>
    </>
  );
}

/** The history, floating over the box it is rendered in. The kit's panel has no title bar: a press anywhere on it
 *  that is not on a control drags it, so the list is marked `data-no-drag` and the title is what is left to hold.
 *  The panel keeps nothing, so where a drag leaves it is written to the preferences, which hand it back. */
export function FloatingHistory({ scene, prefs }: { scene: BoxesScene; prefs: BoxesPrefs }) {
  const [place, setPlace] = usePref(prefs, 'shell.history');
  return (
    <FloatingPanel className="boxes-float" value={place} onChange={setPlace}>
      <SidebarPanel title="History" bodyClassName="boxes-float-body">
        <div className="boxes-float-list" data-no-drag="">
          <HistoryPanel scene={scene} />
        </div>
      </SidebarPanel>
    </FloatingPanel>
  );
}
