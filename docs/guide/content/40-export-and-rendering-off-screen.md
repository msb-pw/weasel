# 40. Export, print, and rendering off screen

!!! warning "Not written yet"
    This chapter is an outline to fill in: each item below is a part of it, with what that part will cover. The
    [guide's outline](outline.md) places the chapter in the book.

    A document leaves as SVG, PDF, or pixels through one registry of formats; the same renderer runs with no canvas
    and from Node.

    The example: Boxes exports its pages as SVG, PNG, and PDF.

    Reference: the [ontology](ontology.md), [§4.10](ontology.md#410-rendering-off-screen),
    [§9.2](ontology.md#92-export-export), [§9.3](ontology.md#93-svg-svg), [§9.4](ontology.md#94-pdf-pdf),
    [§9.5](ontology.md#95-raster), and [§9.6](ontology.md#96-print-and-one-bit-output-dither-p-touch). Also draws
    on: `ExportDemo`, `SvgDemo`, `PdfDemo`, `RenderToPixelsDemo`, `DitherDemo`.

- Regions
    - What is exported: a page, a selection, a rect. A region is of the document, never of a camera.
- The format registry
    - `exportPages` and `exportRegions`; PNG built in; SVG and PDF registered by their packages.
    - Diagnostics: what was skipped.
- SVG
    - Out and back in; what round-trips; custom painters.
- PDF
    - Vector paths, embedded fonts, selectable text; known approximations.
- Pixels
    - `renderSceneToPixels`: a region or a camera, with no canvas on the page.
    - Painters must be registered by the caller.
- From Node
    - `headless`: the same renderer in a headless browser.
- One-bit output
    - Dithering for a printer's dot grid, and previewing it live.
- The example
    - An Export menu with three formats.
