import { useLayoutEffect, useState, type RefObject } from 'react';

/**
 * `ref`'s element as of the last commit, null before the first. Effects keyed on it follow a new element rendered
 * under the same ref, or one mounted later behind it, which effects keyed on the ref object itself never see. A new
 * element costs one extra render, before paint.
 */
export function useCommittedElement<T extends Element>(ref: RefObject<T | null>): T | null {
  const [el, setEl] = useState<T | null>(null);
  // eslint-disable-next-line react-hooks/exhaustive-deps -- no dep says the element changed; the setter keeps an unchanged one.
  useLayoutEffect(() => {
    if (ref.current !== el) setEl(ref.current);
  });
  return el;
}
