/** Many changes announced as one. See {@link createChangeBatch}. */
export interface ChangeBatch {
  /** Something changed: announced now, or once the outermost `batch` running ends. */
  changed(): void;
  /** Run `fn`, announcing whatever it changed once when it returns or throws, or not at all if it changed
   *  nothing. Nests; the outermost call announces. Returns what `fn` does. */
  batch<T>(fn: () => T): T;
}

/** The batching half of a store that notifies through `announce`: call `changed` where it would have. */
export function createChangeBatch(announce: () => void): ChangeBatch {
  let depth = 0;
  let pending = false;
  return {
    changed() {
      if (depth > 0) pending = true;
      else announce();
    },
    batch(fn) {
      depth++;
      try {
        return fn();
      } finally {
        if (--depth === 0 && pending) {
          pending = false;
          announce();
        }
      }
    },
  };
}
