import { claimAttribute } from '@weasel-js/react';
import type { Claim } from '@weasel-js/registry';

/** The attributes one owner sets on a host others may set too. See {@link claimAttributes}. */
export interface AttributeClaims {
  /** Sets `attributes`, over whoever set them before, and lets go of any name left out since the last write. */
  write(attributes: Record<string, string>): void;
  /** Lets go of every attribute this owner set. */
  release(): void;
}

/**
 * Attributes several owners set on one element, as two `css` bridges on one root do. Each name shows the value of
 * whichever owner wrote it last and is still there, and returns to what the host had before any claim, a value
 * stamped at build time included, once the last owner of it lets go.
 */
export function claimAttributes(host: Element): AttributeClaims {
  const mine = new Map<string, Claim<string>>();
  const write = (attributes: Record<string, string>): void => {
    for (const [name, claim] of mine) {
      if (Object.hasOwn(attributes, name)) continue;
      mine.delete(name);
      claim.release();
    }
    for (const [name, value] of Object.entries(attributes)) {
      const claim = mine.get(name);
      if (claim) {
        claim.set(value);
        claim.raise();
      } else mine.set(name, claimAttribute(host, name, value));
    }
  };
  return { write, release: () => write({}) };
}
