import { createContext, useCallback, useEffect, useState, useSyncExternalStore } from 'react';
import { createAudioEngine, type AudioEngine } from '@weasel-js/audio';
import type { NewBooking } from './bookings';

/** The example's buses, in order: clicks on `ui`, the lab's notes on `music`. */
const BUSES = ['ui', 'music'];
/** How long a change of volume takes to reach the buses, in ms, so a slider's drag does not crackle. */
const VOLUME_RAMP_MS = 50;

/** What the canvas's click and the lab's pattern share: the engine, while sound is on, and the log. */
export interface SoundTools {
  engine: AudioEngine | null;
  record: (booking: NewBooking) => void;
}

/** Hands the engine and the log to the lab's trial, which the lab renders far below the component that holds them. */
export const SoundContext = createContext<SoundTools>({ engine: null, record: () => {} });

/** Sets every bus's fader to `volume`, stepped or over `rampMs`. */
function setVolume(engine: AudioEngine, volume: number, rampMs?: number): void {
  for (const bus of engine.busNames()) engine.bus(bus).setGain(volume, rampMs);
}

const noSubscribe = () => () => {};

/**
 * The example's audio engine: none until `toggle` is called from a press, which makes one, and gone again on the
 * next press. Answers the engine, its context's state (`null` while there is none), and the toggle.
 */
export function useSoundEngine(volume: number) {
  const [engine, setEngine] = useState<AudioEngine | null>(null);
  // Disposing stops every voice and the scheduler, ends the timer worker, and closes the context the engine made.
  useEffect(() => (engine ? () => engine.dispose() : undefined), [engine]);
  useEffect(() => {
    if (engine) setVolume(engine, volume, VOLUME_RAMP_MS);
  }, [engine, volume]);
  const subscribe = useCallback((changed: () => void) => {
    if (!engine) return noSubscribe();
    engine.context.addEventListener('statechange', changed);
    return () => engine.context.removeEventListener('statechange', changed);
  }, [engine]);
  const state = useSyncExternalStore(subscribe, () => engine?.state() ?? null);
  // --8<-- [start:toggle-engine]
  const toggle = () => {
    if (engine) {
      setEngine(null);
      return;
    }
    // Made inside the press, so the browser lets its context run; `unlock` resumes it if it opened suspended.
    const made = createAudioEngine({ buses: BUSES });
    setVolume(made, volume);
    void made.unlock();
    setEngine(made);
  };
  // --8<-- [end:toggle-engine]
  return { engine, state, toggle };
}
