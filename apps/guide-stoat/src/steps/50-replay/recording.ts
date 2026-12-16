import { defineAction, type SceneCanvasApi, type View } from '@weasel-js/core';
import { createEmitter } from '@weasel-js/registry';
import { createInputRecorder, type Recording } from '@weasel-js/replay';
import { baselineOf, playBack, type ReplayMode, type StoatScene } from './baseline';

/** What the example is doing with input: nothing, recording it, or replaying it. */
export type Phase = 'idle' | 'recording' | 'playing';

/** What the readout and the buttons show. */
export interface RecorderState {
  phase: Phase;
  /** How many events the recording in flight holds so far, else the last one; 0 before the first. */
  events: number;
  /** How many of them the replay in flight, or the last one, has dispatched. */
  replayed: number;
}

/** One recording at a time, kept in memory, and its replay. A small store: `state` and `subscribe` are the pair
 *  `useSyncExternalStore` reads. */
export interface Recorder {
  state(): RecorderState;
  subscribe(listener: () => void): () => void;
  /** Starts a recording, or stops the one in flight and keeps it. */
  record(): void;
  /** Replays the last recording over its baseline, or stops the replay in flight. */
  replay(mode: ReplayMode): void;
  /** Drops a recording in flight and stops a replay. */
  dispose(): void;
}

/** A recorder for `scene` as `canvas` shows it. The canvas is read when it is needed, since it mounts later. */
export function createRecorder(scene: StoatScene, canvas: () => SceneCanvasApi | null): Recorder {
  const element = () => canvas()?.element ?? null;
  // Heard on the canvas alone, so a press on the toolbar, Stop among them, is never part of a recording.
  const input = createInputRecorder<View>({ canvas: element, surface: element });
  let tape: Recording<View> | null = null;
  let replay: AbortController | null = null;
  let state: RecorderState = { phase: 'idle', events: 0, replayed: 0 };
  const changed = createEmitter();
  const set = (next: Partial<RecorderState>) => {
    state = { ...state, ...next };
    changed.emit();
  };
  // --8<-- [start:live-count]
  // Told of each event it keeps, so the readout counts while a recording runs.
  input.subscribe(() => {
    if (input.isRecording()) set({ events: input.eventCount() });
  });
  // --8<-- [end:live-count]
  return {
    state: () => state,
    subscribe(listener) {
      return changed.subscribe(listener);
    },
    // --8<-- [start:record]
    record() {
      if (replay) return;
      if (input.isRecording()) {
        tape = input.stop();
        set({ phase: 'idle', events: tape.events.length, replayed: 0 });
        return;
      }
      const api = canvas();
      if (!api) return;
      // Every move a drag makes, where the default keeps one each 16 ms: a short session replays as it was made.
      input.start({ snapshotScene: () => baselineOf(scene, api), throttleMs: 0 });
      set({ phase: 'recording', replayed: 0 });
    },
    // --8<-- [end:record]
    replay(mode) {
      if (replay) {
        replay.abort();
        return;
      }
      const api = canvas();
      if (!tape || !api || input.isRecording()) return;
      const controller = new AbortController();
      replay = controller;
      set({ phase: 'playing', replayed: 0 });
      const onEvent = (_event: unknown, index: number) => set({ replayed: index + 1 });
      void playBack(tape, scene, api, { mode, signal: controller.signal, onEvent }).finally(() => {
        replay = null;
        set({ phase: 'idle' });
      });
    },
    dispose() {
      if (input.isRecording()) input.stop();
      replay?.abort();
    },
  };
}

// --8<-- [start:recording-actions]
/** Record and Replay as actions, so a button, a key, or a menu row runs the same command. Neither has a glyph, so a
 *  button shows its label. */
export function recordingActions(recorder: Recorder, mode: ReplayMode) {
  const phase = () => recorder.state().phase;
  return {
    record: defineAction({
      id: 'stoat.record',
      label: 'Record',
      description: 'Record the input the canvas hears; pressed while recording, stop.',
      enabled: () => phase() !== 'playing' || 'A replay is playing',
      active: () => phase() === 'recording',
      invoker: { timing: 'immediate', run: () => recorder.record() },
    }),
    replay: defineAction({
      id: 'stoat.replay',
      label: 'Replay',
      description: 'Replay the last recording from where it began; pressed while replaying, stop.',
      enabled: () => phase() === 'playing' || (phase() === 'idle' && recorder.state().events > 0) || 'Nothing to replay',
      active: () => phase() === 'playing',
      invoker: { timing: 'immediate', run: () => recorder.replay(mode) },
    }),
  };
}
// --8<-- [end:recording-actions]
