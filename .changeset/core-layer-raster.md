---
'@weasel-js/core': minor
---

A viewport layer or canvas view exports as an image at any pixel ratio, such as twice the screen's, with `renderLayersToPixels`.

`ViewportLayer.content(data, outer, dims)` and `CanvasViewHandle.content(...)` return what the view draws: its source layers, data, inner view, background, and the size of its bounds. `renderLayersToPixels` draws such a stack into a raster at `pixelRatio` output pixels per CSS pixel, default 1, with the layers seeing that ratio as their `dpr`. `planLayerRaster` returns the frame without drawing it, and `layerStackCommands` returns a stack's commands.

```ts
const image = renderLayersToPixels({ ...viewport.content(data, outerView, dims), pixelRatio: 2 });
```

<!-- entry: rank=5 new api -->
