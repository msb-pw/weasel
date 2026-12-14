import { DataGrid, type DataGridColumn } from '@weasel-js/ui/components/DataGrid';
import type { Booking } from './bookings';

const ms = (value: number) => value.toFixed(1);

/** The log's columns. None sorts: the rows' order is the order the sounds were booked in, newest first. */
const COLUMNS: readonly DataGridColumn<Booking>[] = [
  { id: 'sound', header: 'Sound', sortable: false },
  { id: 'step', header: 'Step', sortable: false, numeric: true, render: (b) => (b.step === null ? '' : b.step + 1) },
  { id: 'when', header: 'At (ms)', sortable: false, numeric: true, render: (b) => ms(b.when) },
  { id: 'ahead', header: 'Ahead (ms)', sortable: false, numeric: true, render: (b) => ms(b.ahead) },
];

/** Every sound the example booked, newest first: what, when it sounds on the audio clock, and how far ahead of the
 *  clock it was booked. */
export function BookingLog({ rows }: { rows: readonly Booking[] }) {
  return (
    <section className="sound-log" aria-label="Booked">
      <DataGrid rows={rows} columns={COLUMNS} empty="Nothing booked yet" />
    </section>
  );
}
