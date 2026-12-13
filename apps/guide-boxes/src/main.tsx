import '@weasel-js/theme/tokens.css';
import '@weasel-js/theme/fonts.css';
import { StrictMode, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { registerDefaultFont } from '@shared/defaultFont';
import { Select } from '@weasel-js/ui/components/Select';
import { STEPS } from './steps';
import './page.css';

/** The step a `?chapter=N` query names, or the latest step of Boxes itself. */
function initialIndex(): number {
  const n = Number(new URLSearchParams(location.search).get('chapter'));
  const i = STEPS.findIndex((s) => s.chapter === n);
  return i >= 0 ? i : STEPS.map((s) => !s.side).lastIndexOf(true);
}

/** `?embed` drops the picker: the guide's chapters show one step in a frame. */
const EMBEDDED = new URLSearchParams(location.search).has('embed');

function StepPicker() {
  const [index, setIndex] = useState(initialIndex);
  const { App } = STEPS[index];
  if (EMBEDDED) return <div className="boxes-app"><div className="boxes-step"><App /></div></div>;
  return (
    <div className="boxes-app">
      <div className="boxes-steps">
        <Select
          label="Chapter"
          options={STEPS.map((s, i) => ({ value: i, label: `${s.chapter}. ${s.title}` }))}
          selectedKey={index}
          onSelectionChange={setIndex}
        />
      </div>
      <div className="boxes-step"><App key={index} /></div>
    </div>
  );
}

registerDefaultFont('Boxes');

const container = document.getElementById('root');
if (!container) throw new Error('Missing #root element');

// Reuse the root across HMR re-evaluations; a second createRoot on one node warns.
type ContainerWithRoot = HTMLElement & { __reactRoot?: ReturnType<typeof createRoot> };
const slot = container as ContainerWithRoot;
slot.__reactRoot ??= createRoot(slot);
slot.__reactRoot.render(<StrictMode><StepPicker /></StrictMode>);
