---
'@weasel-js/kernel3d': patch
---

A translucent 3D line no longer darkens where its shaft runs under its head, at a sharp turn, or where it crosses itself.

The line pass covers each translucent line once through the stencil's lowest bit, which it expects clear and leaves clear, where the framebuffer has a stencil buffer (`getContext('webgl2', { stencil: true })`).

<!-- entry: fix visual -->
