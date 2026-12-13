import type { ComponentType } from 'react';
import { Boxes as Scene } from './02-scene/Boxes';
import { Boxes as View } from './03-view/Boxes';

/** Each chapter's step of Boxes, in book order. Every step is the whole app as that chapter leaves it. */
export const STEPS: readonly { chapter: number; title: string; App: ComponentType }[] = [
  { chapter: 2, title: 'A scene and a canvas', App: Scene },
  { chapter: 3, title: 'Where things are', App: View },
];
