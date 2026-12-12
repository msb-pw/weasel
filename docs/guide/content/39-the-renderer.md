# 39. The renderer

!!! warning "Not written yet"
    This chapter is an outline to fill in: each item below is a part of it, with what that part will cover. The
    [guide's outline](outline.md) places the chapter in the book.

    How draw commands become draw calls, and the renderer's own extension points: shader programs, textures,
    effects, and paint kinds.

    The example: A side example: a shadow effect under the page, and a shader-drawn background.

    Reference: the [ontology](ontology.md), [§4.2](ontology.md#42-the-renderer-renderer) and
    [§4.9](ontology.md#49-images-shaders-and-effects-on-nodes). Also draws on: `docs/traps/rendering.md`,
    `CustomShaderDemo`, `EffectsDemo`, `ColorMatrixDemo`, `PaintKindsDemo`.

- One class, two backends
    - `WeaselRenderer` on WebGL 2 or WebGPU; choosing with the `backend` prop.
- From commands to draw calls
    - Tessellation, batching, and what breaks a batch.
- Text and images in the batch
    - Glyph atlases and textures.
- Groups
    - Transforms, clips, color matrices, and offscreen passes.
- Effects
    - `registerEffect`; a group that names one; blur and vignette.
- Shader programs
    - `registerProgram` in GLSL, WGSL, or both; a shader node with uniforms and textures.
- Paint kinds
    - A paint the renderer draws itself: the mesh gradient.
- Context loss
- Testing a renderer
    - Recorders in place of a GPU.
- The example
    - A page shadow and a shader background, as a side example.
