import { useEffect, useState } from 'react';
import type { HistoryStep, Scene } from '@weasel-js/core';
import type { BoxesData } from './drawBox';
import type { BoxesLayer } from './Boxes';

/** What a history step did, as "undo: Recolor". */
const describe = (step: HistoryStep) => `${step.kind}: ${step.entries.map((e) => e.label).join(', ')}`;

/** The scene's undo history as a list: applied entries, then redoable ones. Clicking an entry steps to just after it. */
export function HistoryPanel({ scene }: { scene: Scene<BoxesData, BoxesLayer> }) {
  const [last, setLast] = useState('none');
  // `subscribe` says that something changed; `observe` says what.
  useEffect(() => scene.history.observe((step) => setLast(describe(step))), [scene]);
  const entries = scene.historyEntries();
  const index = scene.historyIndex();
  const rows = [{ id: 'start', label: 'Start of history' }, ...entries];
  return (
    <div className="boxes-history">
      <ol aria-label="History">
        {rows.map((entry, i) => (
          <li key={entry.id} data-redo={i > index || undefined}>
            <button type="button" aria-current={i === index ? 'step' : undefined} onClick={() => scene.jumpToHistoryIndex(i)}>
              {entry.label}
            </button>
          </li>
        ))}
      </ol>
      <output aria-label="Last step">Last step: {last}</output>
    </div>
  );
}
