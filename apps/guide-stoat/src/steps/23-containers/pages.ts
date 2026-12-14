import { useMemo } from 'react';
import {
  adjacentPage, fitViewToPage, pageInView, placedPagesOf, type PlacedPage, type Scene, type View,
} from '@weasel-js/core';
import type { StoatData } from './drawBox';
import type { StoatLayer } from './Stoat';

type Size = { width: number; height: number };

// --8<-- [start:use-placed-pages]
/** The scene's pages where they sit in the world, read while rendering. `placedPagesOf` answers a new array on each
 *  call, so this hands back the same one until a page is added, removed, moved, resized, or renamed: what is built
 *  from it, the paper layer among them, is rebuilt only then. */
export function usePlacedPages(scene: Scene<StoatData, StoatLayer>): readonly PlacedPage[] {
  const read = JSON.stringify(placedPagesOf(scene));
  return useMemo(() => JSON.parse(read) as PlacedPage[], [read]);
}

/** The page a view shows most of, or the first page when it shows none. `null` in a document with no pages. */
export function shownPage(pages: readonly PlacedPage[], view: View, canvas: Size): PlacedPage | null {
  return pageInView(pages, view, canvas) ?? adjacentPage(pages, null, 1);
}

/** The view that shows `page` whole in a canvas of this size, or `view` itself when there is no page to show. */
export function viewForPage(page: PlacedPage | null, canvas: Size, view: View): View {
  return (page && fitViewToPage(page, canvas, view)) ?? view;
}
// --8<-- [end:use-placed-pages]
