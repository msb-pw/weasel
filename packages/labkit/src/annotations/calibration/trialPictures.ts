import { createHolds } from '@weasel-js/registry';
import { createRef, type RefObject, useEffect } from 'react';

type PictureRef = RefObject<HTMLDivElement | null>;

/** Each trial's picture element, held while the trial is mounted (`useTrialPicture`) and released once it goes. */
export function trialPictures() {
  const pictures = new Map<string, PictureRef>();
  /** The trials mounted `useTrialPicture`s hold. */
  const live = createHolds<string>();
  const pictureFor = (trial: string): PictureRef => {
    let ref = pictures.get(trial);
    if (!ref) {
      ref = createRef<HTMLDivElement>();
      pictures.set(trial, ref);
    }
    return ref;
  };
  // A render React abandons, or a lookup after a trial closes, leaves an entry no effect will remove: every mount and
  // unmount drops what no live trial holds. A trial that commits sets its own ref again in its effect.
  const sweep = () => {
    for (const trial of [...pictures.keys()]) if (!live.has(trial)) pictures.delete(trial);
  };
  /** Holds `trial`'s picture as `ref` until the returned release is called. */
  const hold = (trial: string, ref: PictureRef): (() => void) => {
    const release = live.hold(trial);
    pictures.set(trial, ref);
    sweep();
    return () => {
      release();
      sweep();
    };
  };
  return { pictures, pictureFor, hold };
}

export type TrialPictures = ReturnType<typeof trialPictures>;

/** `trial`'s picture, held in `p` for as long as the calling component is mounted. */
export function useTrialPicture(p: TrialPictures, trial: string): PictureRef {
  const ref = p.pictureFor(trial);
  useEffect(() => p.hold(trial, ref), [p, trial, ref]);
  return ref;
}
