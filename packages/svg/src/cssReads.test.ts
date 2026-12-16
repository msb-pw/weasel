import { describe, expect, it } from 'vitest';
import { boundsOfPath } from '@weasel-js/core';
import { parseSvg } from './parse';
import type { SvgNode, SvgPathNode, SvgTextNode } from './types';

const NS = 'xmlns="http://www.w3.org/2000/svg"';
const read = (body: string, root = '') => parseSvg(`<svg ${NS} viewBox="0 0 100 100"${root}>${body}</svg>`);
const only = <N extends SvgNode>(body: string): N => {
  const { nodes, warnings } = read(body);
  expect(warnings).toEqual([]);
  expect(nodes).toHaveLength(1);
  return nodes[0] as N;
};
const boxOf = (body: string) => boundsOfPath(only<SvgPathNode>(body).path);

describe('a shape sized and placed in CSS', () => {
  it('reads geometry from a style attribute and a stylesheet, over the attribute', () => {
    expect(boxOf('<rect width="5" height="10" style="width:20px;x:3px"/>')).toMatchObject({ x: 3, y: 0, width: 20, height: 10 });
    expect(boxOf('<style>circle{r:4px;cx:10px}</style><circle r="1" cy="5"/>')).toMatchObject({ x: 6, y: 1, width: 8, height: 8 });
    expect(boxOf('<path d="M0 0H1V1Z" style="d:path(\'M0 0H6V7Z\')"/>')).toMatchObject({ width: 6, height: 7 });
  });

  it('keeps the attribute under a CSS-wide keyword', () => {
    expect(boxOf('<rect width="5" height="10" style="width:revert"/>')).toMatchObject({ width: 5 });
  });

  it('reads a transform, about its origin, in place of the attribute', () => {
    expect(boxOf('<rect width="5" height="10" transform="translate(50)" style="transform:translate(20px, 1px)"/>')).toMatchObject({ x: 20, y: 1 });
    expect(boxOf('<rect width="10" height="10" style="transform:scale(2);transform-origin:10px 10px"/>')).toMatchObject({ x: -10, y: -10, width: 20 });
    expect(boxOf('<rect width="10" height="10" transform="scale(2)" style="transform-origin:10px 10px"/>')).toMatchObject({ x: -10, y: -10, width: 20 });
    const g = only<Extract<SvgNode, { kind: 'group' }>>('<g style="transform:translateX(7px)"><rect width="5" height="5"/></g>');
    expect(boundsOfPath((g.children[0] as SvgPathNode).path)).toMatchObject({ x: 7 });
  });

  it('says so where the transform is not one it reads', () => {
    expect(read('<rect width="5" height="5" style="transform:perspective(3px)"/>').warnings).toEqual([
      'the CSS transform "perspective(3px)" is not one this reader reads; what it moves is drawn unmoved',
    ]);
  });
});

describe('shorthands and longhands', () => {
  const text = (css: string) => only<SvgTextNode>(`<text y="10" style="${css}">Hi</text>`).style;

  it('reads the font shorthand, which resets what it leaves out', () => {
    expect(text('font:italic bold 12px/1.5 Arial, sans-serif')).toMatchObject({ fontStyle: 'italic', fontWeight: 'bold', fontSize: 12, fontFamily: 'Arial, sans-serif' });
    expect(text('font-weight:bold;font:small-caps 12px Arial')).toMatchObject({ fontWeight: 'normal', fontVariantCaps: 'small-caps' });
  });

  it('reads the marker shorthand', () => {
    const { nodes } = read('<line x2="10" stroke="red" style="marker:url(#arrow)"/>');
    expect((nodes[0] as SvgPathNode).stroke).toMatchObject({ markerStart: 'arrow', markerMid: 'arrow', markerEnd: 'arrow' });
  });

  it('reads font-variant-caps and text-decoration-line', () => {
    expect(text('font-variant-caps:small-caps')).toMatchObject({ fontVariantCaps: 'small-caps' });
    expect(text('text-decoration-line:underline')).toMatchObject({ underline: true });
  });

  it('keeps the spaces white-space keeps, and the tab stops tab-size sets', () => {
    expect(only<SvgTextNode>('<text y="9" style="white-space:pre">a  b </text>').text).toBe('a  b ');
    expect(only<SvgTextNode>('<text y="9" xml:space="preserve" style="white-space:normal">a  b </text>').text).toBe('a b');
    expect(text('tab-size:4')).toMatchObject({ tabSize: 4 });
  });
});

describe('a clip and a path length', () => {
  const CLIP = '<clipPath id="k"><rect width="4" height="4"/></clipPath>';

  it('clips what a symbol and a nested svg draw', () => {
    for (const body of [
      '<symbol id="s" clip-path="url(#k)"><rect width="9" height="9"/></symbol><use href="#s"/>',
      '<svg x="2" clip-path="url(#k)"><rect width="9" height="9"/></svg>',
    ]) expect(only<Extract<SvgNode, { kind: 'group' }>>(CLIP + body).clip, body).toBeDefined();
  });

  it('measures dashes by the length the path states', () => {
    const { stroke } = only<SvgPathNode>('<path d="M0 0H100" pathLength="10" stroke="red" stroke-dasharray="1 2" stroke-dashoffset="3"/>');
    expect(stroke).toMatchObject({ dash: [10, 20], dashOffset: 30 });
  });
});

describe('what an editor keeps in a file and never draws', () => {
  it('passes over its own elements in defs, and a filter nothing uses', () => {
    expect(read('<defs><ink:effect xmlns:ink="urn:ink"/><filter id="f"/><mask id="m"/></defs><rect width="5" height="5"/>').warnings).toEqual([]);
  });

  it('says one thing once, however many elements it is true of', () => {
    expect(read('<rect width="5" height="5" style="filter:url(#f)"/>'.repeat(50)).warnings).toHaveLength(1);
    expect(read('<foreignObject/>'.repeat(50)).warnings).toHaveLength(1);
  });
});
