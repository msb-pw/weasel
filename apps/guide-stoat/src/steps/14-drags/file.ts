import { decodeSceneDocument, encodeSceneDocument, restorePairedHistory, type RectPose, type Scene } from '@weasel-js/core';
import { downloadBlob, pickFile } from '@weasel-js/storage';
import type { StoatData } from './drawBox';
import type { StoatLayer } from './Stoat';

type StoatScene = Scene<StoatData, StoatLayer>;

/** The name a saved file is offered under. */
const FILE_NAME = 'stoat.json';

/** Writes the scene and its undo history to one JSON file, and offers it as a download. */
export function saveToFile(scene: StoatScene): void {
  const text = JSON.stringify(encodeSceneDocument(scene));
  downloadBlob(new Blob([text], { type: 'application/json' }), FILE_NAME);
}

/** Asks for a file, loads it into the scene in place, then puts back the history saved with it. Answers what
 *  happened, for the status line. */
export async function openFromFile(scene: StoatScene): Promise<string> {
  const file = await pickFile('.json,application/json');
  if (!file) return 'Nothing opened';
  try {
    const saved = decodeSceneDocument<StoatData, StoatLayer, RectPose>(JSON.parse(await file.text()));
    scene.loadState(saved.scene);
    const history = restorePairedHistory(scene, saved.history);
    return `Opened ${file.name}, history ${history.status}`;
  } catch (error) {
    return `Could not open ${file.name}: ${error instanceof Error ? error.message : String(error)}`;
  }
}
