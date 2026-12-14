import { useCallback, useRef, useState } from 'react';

/** One sound the example booked, as the log shows it. Times are the engine's, in ms. */
export interface Booking {
  id: string;
  /** What was booked: `Click`, or the note a pattern step plays. */
  sound: string;
  /** The pattern step, counted from 0, or `null` for a click. */
  step: number | null;
  /** When it sounds, on the audio clock. */
  when: number;
  /** How far ahead of the audio clock it was booked. */
  ahead: number;
}

/** A booking before the log gives it an id. */
export type NewBooking = Omit<Booking, 'id'>;

/** How many bookings the log keeps. An older one drops off the bottom. */
const LOG_LIMIT = 6;

/** The log of what the example booked, newest first, with the call that adds to it and the one that empties it. */
export function useBookings() {
  const [rows, setRows] = useState<readonly Booking[]>([]);
  const next = useRef(0);
  const record = useCallback((booking: NewBooking) => {
    const id = String(next.current++);
    setRows((kept) => [{ ...booking, id }, ...kept].slice(0, LOG_LIMIT));
  }, []);
  const clear = useCallback(() => setRows([]), []);
  return { rows, record, clear };
}
