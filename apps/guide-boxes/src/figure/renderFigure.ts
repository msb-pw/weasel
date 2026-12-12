import { createScene, placedPagesOf, type RectPose } from '@weasel-js/core';
import { rendererMeasure, withDiagramRegistry } from '@weasel-js/diagram';
import { addDocumentScene, documentSpecs, exportPageSvg, readDocument } from '@weasel-js/diagram-formats';

/** A figure as an SVG file, and what the reader or the export had to say about it. */
export interface RenderedFigure {
  svg: string;
  warnings: string[];
}

/**
 * Draw `source`, a Mermaid diagram, with weasel's own diagram and plot packages, and write its first page as SVG
 * with its text kept selectable and its faces embedded. `theme` names a shipped diagram theme; unset, the default.
 */
export async function renderFigure(source: string, theme?: string): Promise<RenderedFigure> {
  const read = await readDocument(source, 'figure.mmd');
  const document = theme === undefined ? read.document : { ...read.document, theme };
  const { warnings } = read;
  const out = [...warnings];
  if (document.pages.length > 1) out.push(`the figure has ${document.pages.length} pages; only the first is drawn`);
  const scene = createScene<unknown, string, RectPose>({ systemLayers: [{ id: 'main' }], registry: withDiagramRegistry() });
  scene.untracked(() => addDocumentScene(scene, documentSpecs(document, { measure: rendererMeasure })));
  const page = placedPagesOf(scene)[0];
  if (page === undefined) throw new Error('the figure drew no page');
  const svg = await exportPageSvg(scene, page, {
    text: 'embed',
    onDiagnostic: (d) => out.push(d.message),
  });
  return { svg, warnings: out };
}
