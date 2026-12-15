import { describe, it, expect } from 'vitest';
import { tilePreviewSvg } from './tileSvg';

describe('tilePreviewSvg', () => {
  it('sizes the preview to its tile', () => {
    expect(tilePreviewSvg({ kind: 'dots', color: '#000', size: 6 })).toContain('width="6" height="6" viewBox="0 0 6 6"');
  });

  it('draws an empty preview for a size holding no whole pixel, as the renderer draws no tile', () => {
    for (const size of [-4, 0, 0.4, Infinity, -Infinity, NaN]) {
      const svg = tilePreviewSvg({ kind: 'hatch', color: '#000', size }, '#fff');
      expect(svg).toBe('<svg xmlns="http://www.w3.org/2000/svg" width="0" height="0"></svg>');
    }
  });
});
