/** Counterexamples `sceneDocument.pbt.test.ts` shrank to, kept as plain examples. */
import { describe, expect, it } from 'vitest';
import { HistoryRestoreError } from '@weasel-js/history';
import { mutate } from '@weasel-js/registry/testing/hostile.fixture';
import { createScene, loadScene } from '../scene';
import { decodeSceneDocument, encodeSceneDocument, restorePairedHistory } from './sceneDocument';

type Pose = { x: number; y: number; width: number; height: number };

describe('the scene document, shrunk', () => {
  it('refuses a paired history whose add or removal lost the nodes it names, and best-effort steps past it', () => {
    const scene = createScene<Record<string, unknown>, 'main', Pose>({ systemLayers: [{ id: 'main' }] });
    const a = scene.add({ kind: 'mark', layer: 'main', pose: { x: 0, y: 0, width: 1, height: 1 }, data: {} });
    scene.remove(a);
    const valid = JSON.parse(JSON.stringify(encodeSceneDocument(scene))) as unknown;
    const op = (entry: number, half: string) => ['history', 'history', 'undoStack', entry, half, 0];
    for (const path of [[...op(0, 'baseOps'), 'args'], [...op(1, 'forwardOps'), 'args', 'nodes'], [...op(1, 'baseOps'), 'args', 'nodes', 0, 'id']]) {
      const doc = decodeSceneDocument<Record<string, unknown>, string, Pose>(mutate(valid, path, { op: 'drop' }));
      expect(() => restorePairedHistory(loadScene(doc.scene), doc.history), path.join('.')).toThrow(HistoryRestoreError);
      const loaded = loadScene(doc.scene);
      expect(restorePairedHistory(loaded, doc.history, { recovery: 'best-effort' }))
        .toMatchObject({ status: 'restored', report: { restored: true, unresolved: [{ reason: 'malformed' }] } });
      while (loaded.canUndo()) loaded.undo();
      while (loaded.canRedo()) loaded.redo();
    }
  });
});
