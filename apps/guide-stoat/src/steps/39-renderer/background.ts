import { parseColor, type RenderLayer } from '@weasel-js/core';
import { registerProgram, type ShaderUniform } from '@weasel-js/renderer';

/** The background's dots, in world units: how far apart their centers are, and each one's radius. */
export interface Dots {
  spacing: number;
  radius: number;
}

/** The dots before the slider moves them. */
export const DOTS: Dots = { spacing: 24, radius: 2.5 };

/** The theme's tokens the background is drawn in: the workspace's ground, and dots in a stronger gray. */
export const BACKGROUND_TOKENS = { ground: 'workspace-surface', dot: 'border-strong' } as const;

// --8<-- [start:background-glsl]
// A dot at every multiple of the spacing in the world. The world point is read as the prelude advises for a pattern
// that repeats: the origin wrapped to one period, plus the point measured from it, which keeps its precision far from
// the world's origin. fwidth is how far the distance moves across one pixel, so the edge stays about a pixel either
// side at any zoom.
const BACKGROUND_GLSL = /* glsl */ `#version 300 es
precision highp float;
in vec2 v_worldLocal;
uniform vec2 u_worldOrigin;
uniform vec4 u_ground;
uniform vec4 u_dot;
uniform float u_spacing;
uniform float u_radius;
out vec4 outColor;

void main() {
  vec2 p = mod(u_worldOrigin, u_spacing) + v_worldLocal;
  vec2 cell = p - u_spacing * floor(p / u_spacing + 0.5);
  float d = length(cell);
  float aa = max(fwidth(d), 1e-4);
  float ink = 1.0 - smoothstep(u_radius - aa, u_radius + aa, d);
  outColor = mix(u_ground, u_dot, ink);
}
`;
// --8<-- [end:background-glsl]

// --8<-- [start:background-wgsl]
// The same program for WebGPU, against the kit's prelude: its varyings arrive as in, its uniforms as kit, and the
// program's own are a struct at group 1. WGSL's % keeps the sign of what it divides, so the wrap is written out.
const BACKGROUND_WGSL = /* wgsl */ `
struct Params {
  u_ground: vec4f,
  u_dot: vec4f,
  u_spacing: f32,
  u_radius: f32,
}
@group(1) @binding(0) var<uniform> params: Params;

fn fragment(in: Varyings) -> vec4f {
  let s = params.u_spacing;
  let p = kit.worldOrigin - s * floor(kit.worldOrigin / s) + in.worldLocal;
  let cell = p - s * floor(p / s + 0.5);
  let d = length(cell);
  let aa = max(fwidth(d), 1e-4);
  let ink = 1.0 - smoothstep(params.u_radius - aa, params.u_radius + aa, d);
  return mix(params.u_ground, params.u_dot, ink);
}
`;

/** Registered once, when the module loads, in both languages, so either backend draws it. Only the fragment stage
 *  is given: the kit's vertex stage covers the command's bounds and supplies the world point. */
export const BACKGROUND_PROGRAM = registerProgram(
  'stoat:dots',
  { glsl: { frag: BACKGROUND_GLSL }, wgsl: { frag: BACKGROUND_WGSL } },
  { replace: true },
);
// --8<-- [end:background-wgsl]

// --8<-- [start:premultiplied]
/** A CSS color as the vec4 a shader takes: premultiplied, as every color a program writes must be. */
function premultiplied(color: string): ShaderUniform {
  const [r, g, b, a] = parseColor(color);
  return [r * a, g * a, b * a, a];
}

/** The program's own uniforms. Everything the kit sets, such as the world origin, is left out. */
export function backgroundUniforms(ground: string, dot: string, dots: Dots): Record<string, ShaderUniform> {
  return { u_ground: premultiplied(ground), u_dot: premultiplied(dot), u_spacing: dots.spacing, u_radius: dots.radius };
}

/** A world-space layer holding one shader command that covers the canvas. Its bounds are in screen pixels whatever
 *  the view, and the view reaches the program as the world point under each pixel, so the dots pan and zoom with the
 *  document. The command is built again only when the uniforms or the canvas's size change. */
export function createBackgroundLayer(uniforms: Record<string, ShaderUniform>): RenderLayer<unknown> {
  return {
    id: 'background',
    label: 'Background',
    deps: (_data, _view, dims) => [uniforms, dims.width, dims.height],
    draw: (_data, _view, dims) => [{
      kind: 'shader',
      program: BACKGROUND_PROGRAM,
      bounds: { x: 0, y: 0, width: dims.width, height: dims.height },
      uniforms,
    }],
  };
}
// --8<-- [end:premultiplied]
