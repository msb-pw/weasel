import { createClaims, type Claims } from '@weasel-js/registry';
import { render } from '@testing-library/react';
import { StrictMode, type ReactNode } from 'react';
import { describe, expect, it } from 'vitest';
import { useClaim } from './useClaim';

function Owner({ claims, value, raise }: { claims: Claims<string> | null; value: string; raise?: boolean }): ReactNode {
  useClaim(claims, value, { raise });
  return null;
}

describe('useClaim', () => {
  for (const strict of [false, true]) {
    const wrap = (node: ReactNode) => (strict ? <StrictMode>{node}</StrictMode> : node);
    const mode = strict ? 'under StrictMode' : 'outside StrictMode';

    it(`keeps the newer owner shown when the older one changes its value, ${mode}`, () => {
      const claims = createClaims<string>();
      const tree = (a: string, both = true) => wrap(<><Owner claims={claims} value={a} />{both ? <Owner claims={claims} value="b" /> : null}</>);
      const view = render(tree('a'));
      expect(claims.all()).toEqual(['a', 'b']);
      view.rerender(tree('a2'));
      expect(claims.all()).toEqual(['a2', 'b']);
      view.rerender(tree('a2', false));
      expect(claims.all()).toEqual(['a2']);
      view.unmount();
      expect(claims.all()).toEqual([]);
    });

    it(`makes an owner the newest when it changes its value with \`raise\`, ${mode}`, () => {
      const claims = createClaims<string>();
      const tree = (a: string) => wrap(<><Owner claims={claims} value={a} raise /><Owner claims={claims} value="b" raise /></>);
      const view = render(tree('a'));
      expect(claims.all()).toEqual(['a', 'b']);
      view.rerender(tree('a2'));
      expect(claims.all()).toEqual(['b', 'a2']);
      view.rerender(tree('a2'));
      expect(claims.all()).toEqual(['b', 'a2']);
    });
  }

  it('moves its claim to new claims, with the value of that render', () => {
    const one = createClaims<string>();
    const two = createClaims<string>();
    const view = render(<Owner claims={one} value="a" />);
    view.rerender(<Owner claims={two} value="b" />);
    expect(one.all()).toEqual([]);
    expect(two.all()).toEqual(['b']);
    view.rerender(<Owner claims={null} value="c" />);
    expect(two.all()).toEqual([]);
  });
});
