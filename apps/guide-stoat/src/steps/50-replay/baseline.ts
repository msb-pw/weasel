import {
  decodeSnapshot, encodeSnapshot, type RectPose, type SavedScene, type Scene, type SceneCanvasApi, type View,
} from '@weasel-js/core';
import { replayRecording, type RecordedEvent, type Recording, type RecordingBaseline, type ReplayOptions } from '@weasel-js/replay';
import type { StoatData } from '../47-diagram/drawBox';
import type { StoatLayer } from '../47-diagram/Stoat';

export type StoatScene = Scene<StoatData, StoatLayer>;
/** How a replay is paced: at the pace it was recorded, or one event a frame. */
export type ReplayMode = NonNullable<ReplayOptions['mode']>;

// --8<-- [start:baseline-of]
/** What a recording starts from: the document, encoded so it survives the recording's JSON, and the camera. */
export function baselineOf(scene: StoatScene, canvas: SceneCanvasApi): RecordingBaseline<View> {
  return { version: 2, scene: encodeSnapshot(scene.toJSON()), view: canvas.getView() };
}
// --8<-- [end:baseline-of]

/** Resolves once the canvas has painted again. */
function nextPaint(canvas: SceneCanvasApi): Promise<void> {
  return new Promise((resolve) => {
    const stop = canvas.subscribeFrame(() => {
      stop();
      resolve();
    });
    canvas.requestRedraw();
  });
}

// --8<-- [start:restore-baseline]
/** Puts a baseline back: the document loaded in place, which clears its history, then the camera. The first event
 *  waits for the paint that shows them. */
export async function restoreBaseline(
  scene: StoatScene,
  canvas: SceneCanvasApi,
  baseline: RecordingBaseline<View>,
): Promise<void> {
  scene.loadState(decodeSnapshot(baseline.scene) as SavedScene<StoatData, StoatLayer, RectPose>);
  canvas.setView(baseline.view);
  await nextPaint(canvas);
}

/** How a replay runs: its pace, what stops it, and what hears each event as it goes. */
export interface PlayBackOptions {
  mode: ReplayMode;
  signal?: AbortSignal;
  onEvent?: (event: RecordedEvent, index: number) => void;
}

/** Replays `recording` at the canvas, over its own baseline. Resolves after the last event, or once `signal` aborts. */
export function playBack(
  recording: Recording<View>,
  scene: StoatScene,
  canvas: SceneCanvasApi,
  opts: PlayBackOptions,
): Promise<void> {
  const element = canvas.element;
  if (!element) return Promise.resolve();
  const baseline = recording.scene;
  return replayRecording(recording, {
    ...opts,
    canvas: element,
    ...(baseline ? { beforeFirstEvent: () => restoreBaseline(scene, canvas, baseline) } : {}),
  });
}
// --8<-- [end:restore-baseline]
