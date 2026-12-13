import { modeLabel, type ModeDefinition } from '@weasel-js/modes';
import { Bar } from '@weasel-js/ui/components/Bar';

interface ModeReadoutProps {
  /** The mode the machine is in. */
  mode: ModeDefinition;
  /** How many connectors the scene holds. */
  connectors: number;
}

/** The status strip: the mode the machine is in, the connectors in the scene, and the tags the mode allows, which
 *  come last because their length changes with the mode. */
export function ModeReadout({ mode, connectors }: ModeReadoutProps) {
  return (
    <Bar framed="status" wrap>
      <Bar.Readout>Mode: <output aria-label="Mode">{modeLabel(mode)}</output></Bar.Readout>
      <Bar.Readout>Connectors: <output aria-label="Connectors">{connectors}</output></Bar.Readout>
      <Bar.Readout>Allows: <output aria-label="Allows">{mode.allows.join(', ')}</output></Bar.Readout>
    </Bar>
  );
}
