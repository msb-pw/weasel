import { DataGrid } from '@weasel-js/ui/components/DataGrid';
import s from '../RegistryInspector.module.css';
import type { SlotEntry, ToolEntry } from '../registryEntries';
import { toolNameColumn } from './GestureDetail';

const SLOT_NOTES: Record<SlotEntry['id'], string> = {
  registry: 'Active / hotkey routing slot.',
  ambient: 'Always-on slot (wheel-zoom, press feedback).',
  contribution: 'What the presets bring beside the tools (move / resize / rotate).',
};

export function SlotDetail({
  entry, tools,
}: { entry: SlotEntry; tools: readonly ToolEntry[] }) {
  const here = tools.filter((t) => t.slot === entry.id);
  return (
    <div>
      <h2 className={s.detailHeading}>{entry.label}</h2>
      <p className={s.empty}>
        {SLOT_NOTES[entry.id]}
      </p>
      <h3 className={s.subHeading}>Tools mounted in this slot</h3>
      <DataGrid
        rows={here.map((t) => ({ id: t.id, tool: t }))}
        columns={[toolNameColumn()]}
        empty="No tools mounted in this slot."
      />
    </div>
  );
}
