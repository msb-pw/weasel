/**
 * One leaf element read: text, an image, or a shape lowered to a path. A shape's transforms are
 * collapsed into its geometry, except for a turn of its own, kept as its `rotation`, and a skew or
 * uneven scale its stroke is drawn under, kept as its `frame`.
 */
import { boundsOfPath, transformPath } from '@weasel-js/core';
import type { Matrix, SvgNode, SvgPathNode } from './types';
import { multiply, parseTransform, decomposeRotation, rebaseTransform, rotatesOnly, rotationComponent, isIdentity } from './transform';
import { fontSizeOf } from './fontSize';
import { isNonUniform, paintThroughMatrix, strokeThroughMatrix } from './paintThroughMatrix';
import type { GradientTable } from './readGradients';
import { deriveStyle, ownValue, styleValue, type StyleContext } from './cascade';
import { SUPPORTED_LEAF_TAGS, lowerLeaf, shapeGeometry, storable, writtenBoxOf } from './lowerLeaf';
import { readPaint, readStroke, isNonScalingStroke } from './readPaint';
import { hasPrivateMarkers, withOutlinedStroke } from './strokeOutlineSvg';
import { parseImageElement } from './readImage';
import { parseTextElement } from './readText';
import { inheritsFrom, leafBakeOf, type GroupPaintFrom } from './groupPaint';
import { isTransformAnimated, noteShape, noteTransform, unbakedOf } from './smilShapes';
import { collectElementMeta } from './readMeta';
import { needsFrame } from './framedPath';

const quiet = (): void => {};

export function parseLeaf(
  el: Element, tag: string, ctm: Matrix, style: StyleContext, from: GroupPaintFrom, gradients: GradientTable,
  onWarn: (m: string) => void, uriToPrefix: Map<string, string>,
): SvgNode | SvgNode[] | null {
  if (tag === 'text') {
    const textNode = parseTextElement(el, ctm, style, gradients, onWarn);
    if (textNode && !Array.isArray(textNode) && textNode.kind === 'text') {
      const meta = collectElementMeta(el, uriToPrefix, onWarn);
      if (meta) textNode.meta = meta;
      // A text's own transform scales its stroke; its paints stay in its own box.
      Object.assign(textNode, inheritsFrom(el, from, deriveStyle(style, el), { own: parseTransform(el.getAttribute('transform')) }));
    }
    return textNode;
  }
  if (tag === 'image') {
    const imageNode = parseImageElement(el, ctm, onWarn, fontSizeOf(deriveStyle(style, el)));
    if (imageNode) {
      const meta = collectElementMeta(el, uriToPrefix, onWarn);
      if (meta) imageNode.meta = meta;
    }
    return imageNode;
  }
  if (!SUPPORTED_LEAF_TAGS.has(tag)) {
    onWarn(`unsupported element: <${el.tagName}>`);
    return null;
  }
  return parseShape(el, tag, ctm, style, from, gradients, onWarn, uriToPrefix);
}

function parseShape(
  el: Element, tag: string, ctm: Matrix, style: StyleContext, from: GroupPaintFrom, gradients: GradientTable,
  onWarn: (m: string) => void, uriToPrefix: Map<string, string>,
): SvgPathNode | null {
  const localTransform = parseTransform(el.getAttribute('transform'), onWarn);
  // First, lower the leaf into its UNROTATED form (using just the inherited
  // CTM). Then try to extract the LEAF's local transform as a pure rotation
  // about the leaf's AABB center. When that succeeds, store the angle on
  // node.rotation. When it fails AND the leaf transform is non-identity,
  // fall back to baking the full composed matrix into geometry (legacy
  // behavior) and warn if a rotation is present that we are about to lose.
  const leafStyle = deriveStyle(style, el);
  let path = lowerLeaf(el, tag, ctm, onWarn, fontSizeOf(leafStyle));
  if (!path) return null;
  let rotation: number | undefined;
  let baked = ctm;
  // `fill-rule` defaults to `nonzero`; only stamp when explicitly `evenodd`
  // and the lowered geometry is a PolygonPath (RectPath has no fillRule slot).
  const evenodd = styleValue(leafStyle, 'fill-rule') === 'evenodd';
  noteTransform(el, ctm, localTransform, evenodd && path.kind === 'polygon' ? { ...path, fillRule: 'evenodd' } : path);
  const ownStroke = withOutlinedStroke(el, readStroke(leafStyle, gradients, onWarn, isNonScalingStroke(el), hasPrivateMarkers(el)));
  if (!isIdentity(localTransform)) {
    // `path` is already through `ctm`, so the element's own transform has to
    // be too before it is compared against these bounds.
    const worldLocal = rebaseTransform(ctm, localTransform);
    const bounds = boundsOfPath(path);
    const cx = bounds.x + bounds.width / 2;
    const cy = bounds.y + bounds.height / 2;
    const turn = worldLocal && decomposeRotation(worldLocal, cx, cy, undefined, Math.hypot(bounds.width, bounds.height) / 2);
    const angle = turn != null && rotatesOnly(worldLocal!, turn, bounds) ? turn : null;
    if (!worldLocal) {
      onWarn('leaf transform sits under a singular parent transform; dropped');
    } else if (angle != null && !isTransformAnimated(el) && !needsFrame(ownStroke, multiply(ctm, localTransform))) {
      rotation = angle;
    } else {
      // Bake the matrix in — match legacy behavior.
      const moved = storable(transformPath(path, worldLocal), tag, onWarn);
      if (!moved) return null;
      path = moved;
      baked = multiply(ctm, localTransform);
      const rotComp = rotationComponent(worldLocal);
      if (Math.abs(rotComp) > 1e-4 && !isTransformAnimated(el)) {
        onWarn(`leaf transform has a rotational component that can't be cleanly stored as rotation; baked into geometry (may not round-trip identically)`);
      }
    }
  }
  const box = () => writtenBoxOf(el, tag, fontSizeOf(leafStyle));
  const fill = paintThroughMatrix(readPaint(leafStyle, 'fill', gradients, onWarn), baked, onWarn, box);
  const stroke = ownStroke && strokeThroughMatrix(ownStroke, baked, onWarn, box);
  const unbaked = unbakedOf(el, (m) => lowerLeaf(el, tag, m, quiet, fontSizeOf(leafStyle)), evenodd);
  // SVG strokes the shape before the transforms, which stretch the stroke with it: the frame keeps them.
  const frame = !unbaked && needsFrame(stroke, baked) ? baked : undefined;
  if (!frame && stroke && typeof stroke.width === 'number' && isNonUniform(baked)) {
    onWarn(`<${tag}> stroke sits under a skew or non-uniform scale; its width takes the uniform part only`);
  }
  const opacity = ownValue(el, 'opacity');
  if (evenodd && path.kind === 'polygon') path = { ...path, fillRule: 'evenodd' };
  noteShape(el, tag, () => shapeGeometry(el, tag, quiet, fontSizeOf(leafStyle)), baked, evenodd, frame !== undefined);
  const node: SvgPathNode = { kind: 'path', path, fill, ...(stroke ? { stroke } : {}), ...(unbaked ? { unbaked } : {}), ...(frame ? { frame } : {}) };
  if (opacity != null) node.opacity = opacity;
  if (rotation != null) node.rotation = rotation;
  Object.assign(node, inheritsFrom(el, from, leafStyle, baked === ctm ? undefined : leafBakeOf(localTransform, fill, stroke)));
  // Lines are stroke-only by SVG convention; force fill=none if neither the
  // line nor an ancestor group specifies a fill.
  if (tag === 'line' && (leafStyle['fill'] ?? null) == null) {
    node.fill = { kind: 'none' };
  }
  const meta = collectElementMeta(el, uriToPrefix, onWarn);
  if (meta) node.meta = meta;
  return node;
}
