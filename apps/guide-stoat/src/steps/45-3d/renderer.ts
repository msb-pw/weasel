import { polygonFromPoints, type DrawCommand, type RenderLayer } from '@weasel-js/core';
import { lerp } from '@weasel-js/geom';
import { distance2, dot, normalize, sub, transformPoint, transformPoint4, type Mat4, type Vec3 } from '@weasel-js/geom/3d';
import { cameraEye, cameraViewProjection, ndcToScreen, poseMatrix, worldPoseOf, type Camera3d } from '@weasel-js/kernel3d';
import { byteHex, solid } from '@weasel-js/paint';
import type { RoomData, RoomScene } from './roomScene';

type Size = { width: number; height: number };
type Clip = readonly [number, number, number, number];

/** Where the light comes from: above, and from the room's front right. */
const LIGHT = normalize({ x: 0.4, y: 0.8, z: 0.45 });

/** Corner `i` of the unit cube: bit 0 is x, bit 1 is y, bit 2 is z. */
const CORNERS: readonly Vec3[] = Array.from({ length: 8 }, (_, i) => ({
  x: i & 1 ? 0.5 : -0.5, y: i & 2 ? 0.5 : -0.5, z: i & 4 ? 0.5 : -0.5,
}));
/** Its six faces, each as four corners in order around it. */
const FACES = [[0, 2, 6, 4], [1, 3, 7, 5], [0, 1, 5, 4], [2, 3, 7, 6], [0, 1, 3, 2], [4, 5, 7, 6]] as const;

/** A color as `#rrggbb`, each channel scaled by `k`. */
const hex = (rgb: RoomData['rgb'], k: number) => `#${rgb.map((c) => byteHex(c * k)).join('')}`;

/** The color a face facing `outward` is filled with: its node's color, darker the further it turns from the light. */
export function faceColor(rgb: RoomData['rgb'], outward: Vec3): string {
  const lit = Math.max(0, dot(normalize(outward), LIGHT));
  return hex(rgb, 0.45 + 0.6 * lit);
}

/** How far a clip-space point is in front of GL's near plane, `z = -w`: the camera draws where this is not negative. */
const ahead = (p: Clip) => p[2] + p[3];

/**
 * A face's corners on screen, cut where they cross the near plane, so a face the camera stands inside of keeps the
 * part in front of it. `null` when too little of it is in front to draw.
 */
function faceOnScreen(viewProjection: Mat4, corners: readonly Vec3[], size: Size): { x: number; y: number }[] | null {
  const clip = corners.map((c) => transformPoint4(viewProjection, c));
  const kept: Clip[] = [];
  clip.forEach((a, i) => {
    const b = clip[(i + 1) % clip.length]!;
    if (ahead(a) >= 0) kept.push(a);
    if ((ahead(a) >= 0) !== (ahead(b) >= 0)) {
      const t = ahead(a) / (ahead(a) - ahead(b));
      kept.push([lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t), lerp(a[3], b[3], t)]);
    }
  });
  if (kept.length < 3) return null;
  return kept.map((p) => ndcToScreen({ x: p[0] / p[3], y: p[1] / p[3] }, { x: 0, y: 0, ...size }));
}

/** One node's visible faces as draw commands: each face turned toward the eye, lit, and outlined. */
function solidCommands(
  matrix: Mat4, center: Vec3, data: RoomData, eye: Vec3, viewProjection: Mat4, size: Size,
): DrawCommand[] {
  const world = CORNERS.map((c) => transformPoint(matrix, c));
  return FACES.flatMap((face): DrawCommand[] => {
    const corners = face.map((i) => world[i]!);
    const middle = corners.reduce((s, c) => ({ x: s.x + c.x / 4, y: s.y + c.y / 4, z: s.z + c.z / 4 }), { x: 0, y: 0, z: 0 });
    const outward = sub(middle, center);
    // A face turned away from the eye is hidden behind its own node.
    if (dot(outward, sub(eye, middle)) <= 0) return [];
    const points = faceOnScreen(viewProjection, corners, size);
    if (!points) return [];
    return [{
      kind: 'path',
      path: polygonFromPoints(points),
      fill: { paint: solid(faceColor(data.rgb, outward)) },
      stroke: { paint: { color: hex(data.rgb, 0.4) }, width: { px: 1 } },
    }];
  });
}

// --8<-- [start:create-room-layer]
/**
 * The room's renderer, as the layer the canvas paints in the scene's place. Each node's world pose comes from the
 * scene, a move's preview included; its box goes through the camera onto the screen; and the canvas's own renderer
 * paints the result. The floor is painted first, then the boxes from the furthest to the nearest, which is enough
 * depth order for boxes that do not cross.
 */
export function createRoomLayer(scene: RoomScene, camera: Camera3d): RenderLayer<unknown> {
  return {
    id: 'room',
    label: 'Room',
    space: 'screen',
    draw: (_data, _view, size) => {
      const viewProjection = cameraViewProjection(camera, size.width / size.height);
      const eye = cameraEye(camera);
      const solids = scene.renderOrderNodes().flatMap((node) => {
        const pose = worldPoseOf(scene, node.id);
        return pose ? [{ pose, data: node.data }] : [];
      });
      const depth = (s: (typeof solids)[number]) => (s.data.role === 'floor' ? Infinity : distance2(s.pose.position, eye));
      solids.sort((a, b) => depth(b) - depth(a));
      return solids.flatMap(({ pose, data }) =>
        solidCommands(poseMatrix(pose), pose.position, data, eye, viewProjection, size));
    },
  };
}
// --8<-- [end:create-room-layer]
