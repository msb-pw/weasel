import { decodeSceneDocument, encodeSceneDocument, restorePairedHistory, type RectPose, type Scene } from '@weasel-js/core';
import { downloadBlob, pickFile } from '@weasel-js/storage';
import type { BoxesData } from './drawBox';
import type { BoxesLayer } from './Boxes';

type BoxesScene = Scene<BoxesData, BoxesLayer>;

/** The name a saved file is offered under. */
const FILE_NAME = 'boxes.json';

/** Writes the scene and its undo history to one JSON file, and offers it as a download. */
export function saveToFile(scene: BoxesScene): void {
  const text = JSON.stringify(encodeSceneDocument(scene));
  downloadBlob(new Blob([text], { type: 'application/json' }), FILE_NAME);
}

/** What an Open did: whether the scene now holds the file's document, and a line for the status bar. */
export interface Opened {
  loaded: boolean;
  status: string;
}

/** Asks for a file, loads it into the scene in place, then puts back the history saved with it. Answers what
 *  happened. */
export async function openFromFile(scene: BoxesScene): Promise<Opened> {
  const file = await pickFile('.json,application/json');
  if (!file) return { loaded: false, status: 'Nothing opened' };
  try {
    const saved = decodeSceneDocument<BoxesData, BoxesLayer, RectPose>(JSON.parse(await file.text()));
    scene.loadState(saved.scene);
    const history = restorePairedHistory(scene, saved.history);
    return { loaded: true, status: `Opened ${file.name}, history ${history.status}` };
  } catch (error) {
    const why = error instanceof Error ? error.message : String(error);
    return { loaded: false, status: `Could not open ${file.name}: ${why}` };
  }
}
