import '@weasel-js/theme/tokens.css';
import { StrictMode, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { STEPS } from './steps';
import './page.css';

/** The step a `?chapter=N` query names, or the latest. */
function initialIndex(): number {
  const n = Number(new URLSearchParams(location.search).get('chapter'));
  const i = STEPS.findIndex((s) => s.chapter === n);
  return i >= 0 ? i : STEPS.length - 1;
}

function StepPicker() {
  const [index, setIndex] = useState(initialIndex);
  const { App } = STEPS[index];
  return (
    <div className="boxes-app">
      <label className="boxes-steps">
        Chapter
        <select value={index} onChange={(e) => setIndex(Number(e.target.value))}>
          {STEPS.map((s, i) => <option key={s.chapter} value={i}>{s.chapter}. {s.title}</option>)}
        </select>
      </label>
      <div className="boxes-step"><App key={index} /></div>
    </div>
  );
}

const container = document.getElementById('root');
if (!container) throw new Error('Missing #root element');

// Reuse the root across HMR re-evaluations; a second createRoot on one node warns.
type ContainerWithRoot = HTMLElement & { __reactRoot?: ReturnType<typeof createRoot> };
const slot = container as ContainerWithRoot;
slot.__reactRoot ??= createRoot(slot);
slot.__reactRoot.render(<StrictMode><StepPicker /></StrictMode>);
