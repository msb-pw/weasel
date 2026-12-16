import { useMemo, useSyncExternalStore } from 'react';
import type { Scene } from '../scene/types';
import type { AnyScene } from '../scene/anyScene';
import { placedPagesOf } from './pageNodes';
import type { PlacedPage } from './pages';

/** A reader of `scene`'s placed pages that answers the array it last read, by identity, until a scene
 *  edit changes how they read. */
function placedReader(scene: AnyScene): () => readonly PlacedPage[] {
  let version = scene.getVersion();
  let placed: readonly PlacedPage[] = placedPagesOf(scene);
  return () => {
    const now = scene.getVersion();
    if (now !== version) {
      version = now;
      const next = placedPagesOf(scene);
      if (!samePlaced(placed, next)) placed = next;
    }
    return placed;
  };
}

function samePlaced(a: readonly PlacedPage[], b: readonly PlacedPage[]): boolean {
  return a.length === b.length && a.every((p, i) => {
    const q = b[i]!;
    return p.id === q.id && p.x === q.x && p.y === q.y && p.width === q.width && p.height === q.height
      && p.index === q.index && p.name === q.name && p.meta === q.meta;
  });
}

/** The scene's pages where they sit in the world (`placedPagesOf`), re-rendering the host only when one is
 *  added, removed, moved, resized or renamed, and answering the same array until then, so what is built
 *  from it is rebuilt only then. */
export function usePlacedPages<TData, TLayer extends string, TPose>(scene: Scene<TData, TLayer, TPose>): readonly PlacedPage[] {
  const s = scene as unknown as AnyScene;
  const read = useMemo(() => placedReader(s), [s]);
  return useSyncExternalStore(s.subscribe, read, read);
}
