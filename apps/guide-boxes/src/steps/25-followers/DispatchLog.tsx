import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { useDepRegistry, type DispatchRecord, type PlacedBy, type TraceLogEntry, type WalkStep } from '@weasel-js/core';

/** How many records the log keeps. An older one drops off the bottom. */
const LOG_LIMIT = 5;

const noSubscribe = () => () => {};

/** The input a record describes, as a short line: its kind, its key, and the modifiers held. */
function inputOf({ input }: DispatchRecord): string {
  const mods = (['shift', 'alt', 'ctrl', 'meta'] as const).filter((m) => input.modifiers[m]).map((m) => ` +${m}`);
  return `${input.eventKind}${input.key ? ` ${input.key}` : ''}${mods.join('')}`;
}

/** Why a candidate sits below the one above it. */
function placedOf(placed: PlacedBy): string {
  return placed.step === 'specificity' ? `specificity (${placed.part})` : placed.step;
}

/** What the walk did with a candidate. */
function walkOf(walk: WalkStep): string {
  return walk.kind === 'declined' ? `declined: ${walk.reason}` : walk.kind;
}

const isDispatch = (entry: TraceLogEntry): entry is DispatchRecord => entry.kind === 'dispatch';

/** Every input the canvas's dispatcher resolved, newest first: each binding that matched it, in rank order, with
 *  why it ranked there and what the walk did with it. */
export function DispatchLog() {
  const deps = useDepRegistry();
  // The canvas publishes its trace as a dep once its dispatcher mounts; the root registry answers from the canvas.
  const trace = useSyncExternalStore(deps.subscribe ?? noSubscribe, () => deps.get('dispatchTrace') ?? null);
  const [records, setRecords] = useState<readonly { key: number; record: DispatchRecord }[]>([]);
  const nextKey = useRef(0);
  useEffect(() => {
    if (!trace) return;
    // A dev build records anyway; watching makes the trace record in any build.
    const release = trace.watch();
    let cursor = trace.since(0).cursor;
    const stop = trace.subscribe(() => {
      const read = trace.since(cursor);
      cursor = read.cursor;
      // An input no binding matched, such as the press under a click, has nothing to show.
      const fresh = read.entries.filter(isDispatch).filter((r) => r.matched.length > 0).reverse()
        .map((record) => ({ key: nextKey.current++, record }));
      if (fresh.length > 0) setRecords((rows) => [...fresh, ...rows].slice(0, LOG_LIMIT));
    });
    return () => {
      stop();
      release();
    };
  }, [trace]);
  return (
    <ol className="boxes-dispatches" aria-label="Dispatches">
      {records.map(({ key, record: r }) => (
        <li key={key}>
          <p>
            <code>{inputOf(r)}</code> ran <code>{r.fired ?? 'nothing'}</code>: {r.outcome}
          </p>
          <table>
            <thead>
              <tr><th>Action</th><th>Route</th><th>Tier</th><th>Specificity</th><th>Placed by</th><th>Walk</th></tr>
            </thead>
            <tbody>
              {r.ranked.map(({ candidate, placedBy, walk }, i) => (
                <tr key={i}>
                  <td><code>{candidate.actionId}</code></td>
                  <td><code>{candidate.routes.join(', ')}</code></td>
                  <td>{candidate.scope}</td>
                  <td className="boxes-number">{candidate.specificity.join(' ')}</td>
                  <td>{placedOf(placedBy)}</td>
                  <td>{walkOf(walk)}</td>
                </tr>
              ))}
              {r.dropped.map(({ candidate, filter }, i) => (
                <tr key={`dropped-${i}`} data-dropped="">
                  <td><code>{candidate.actionId}</code></td>
                  <td><code>{candidate.routes.join(', ')}</code></td>
                  <td>{candidate.scope}</td>
                  <td className="boxes-number">{candidate.specificity.join(' ')}</td>
                  <td>dropped</td>
                  <td>{filter}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </li>
      ))}
    </ol>
  );
}
