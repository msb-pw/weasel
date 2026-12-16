import { useState, type CSSProperties } from 'react';
import { useAnimator } from '@weasel-js/animator/react';
import type { SpringPresetName } from '@weasel-js/geom';
import { IconRegistryProvider } from '@weasel-js/icons/react';
import { ThemeProvider } from '@weasel-js/theme/react';
import { Bar } from '@weasel-js/ui/components/Bar';
import { Button } from '@weasel-js/ui/components/Button';
import { Field } from '@weasel-js/ui/components/Field';
import { ResizeHandle } from '@weasel-js/ui/components/ResizeHandle';
import { SegmentedBar } from '@weasel-js/ui/components/Segmented';
import { SidebarPanel } from '@weasel-js/ui/components/SidebarPanel';
import { Slider } from '@weasel-js/ui/components/Slider';
import { StatRow } from '@weasel-js/ui/components/StatRow';
import { ICONS } from '../36-large/icons';
import { stoatTheme } from '../36-large/theme';
import { usePanel } from './panel';
import { useReadout } from './readout';
import './Motion.css';

/** The zoom the readout opens at, and the range its slider covers, in percent. */
const ZOOM = { start: 100, min: 25, max: 400 };
/** The panel's width before its seam is dragged, and how far the seam may go, in CSS pixels. */
const PANEL = { value: 260, min: 220, max: 360 };
/** The spring tunings the panel offers, geom's `SPRING_PRESETS`. */
const PRESETS: { value: SpringPresetName; label: string }[] = [
  { value: 'gentle', label: 'Gentle' },
  { value: 'wobbly', label: 'Wobbly' },
  { value: 'stiff', label: 'Stiff' },
  { value: 'slow', label: 'Slow' },
];
/** The animator's time scale with "Slow motion" on. */
const SLOW = 0.25;

const percent = (v: number): string => `${Math.round(v)}%`;

/** Stoat's theme, followed in the system's color mode, over the kit's glyphs and Stoat's own. */
export function Motion() {
  return (
    <IconRegistryProvider icons={ICONS}>
      <ThemeProvider theme={stoatTheme} selection={{ mode: 'auto' }} className="motion">
        <MotionApp />
      </ThemeProvider>
    </IconRegistryProvider>
  );
}

// --8<-- [start:motion-app]
function MotionApp() {
  // One animator and one frame loop for everything that moves here.
  const animator = useAnimator();
  const [preset, setPreset] = useState<SpringPresetName>('gentle');
  const [slow, setSlow] = useState(false);
  const [width, setWidth] = useState(PANEL.value);
  const panel = usePanel(animator);
  const zoom = useReadout(animator, ZOOM.start, preset);
  const slowMotion = () => {
    animator.setTimeScale(slow ? 1 : SLOW);
    setSlow(!slow);
  };
  // --8<-- [end:motion-app]
  // --8<-- [start:motion-bars]
  return (
    <>
      <Bar label="Zoom" wrap>
        <Field orientation="row" label="Zoom">
          <Slider
            className="motion-slider"
            min={ZOOM.min} max={ZOOM.max} step={1}
            thumbs={[{ value: zoom.committed, valueText: `${Math.round(zoom.committed)} percent` }]}
            onInput={([thumb]) => zoom.set(thumb.value)}
          />
        </Field>
        <Button onClick={zoom.stop}>Stop</Button>
        <Bar.Spacer />
        <Button pressed={panel.open} onClick={panel.toggle}>Motion</Button>
      </Bar>
      <div className="motion-body" style={{ '--motion-panel-width': `${width}px` } as CSSProperties}>
        <div className="motion-main">
          {/* What the value is committed to first, and what is on screen, which changes every frame, last. */}
          <StatRow
            className="motion-readout"
            aria-label="Readout"
            stats={[
              { label: 'Committed', value: percent(zoom.committed) },
              { label: 'Shown', value: percent(zoom.shown) },
            ]}
          />
        </div>
        {panel.open && (
          <ResizeHandle {...PANEL} value={width} invert onInput={setWidth} onChange={setWidth} aria-label="Resize panel" />
        )}
        {/* Out of the tab order and the pointer's reach once it is told to shut, while it is still easing shut. */}
        <aside ref={panel.ref} className="motion-drawer" aria-label="Motion" inert={!panel.open}>
          <SidebarPanel className="motion-panel" bodyClassName="motion-settings" title="Motion">
            <Field label="Spring">
              <SegmentedBar
                size="sm"
                items={PRESETS}
                value={preset}
                onChange={(next) => {
                  if (next) setPreset(next);
                }}
              />
            </Field>
            <Button pressed={slow} onClick={slowMotion}>Slow motion</Button>
          </SidebarPanel>
        </aside>
      </div>
    </>
  );
}
// --8<-- [end:motion-bars]
