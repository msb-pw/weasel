type Sized = Partial<
  Record<
    | 'videoWidth'
    | 'videoHeight'
    | 'naturalWidth'
    | 'naturalHeight'
    | 'displayWidth'
    | 'displayHeight',
    number
  >
> & { width?: unknown; height?: unknown };

/** A length an image source states, as a number: an `<svg:image>` states an animated length. */
const lengthOf = (v: unknown): number =>
  typeof v === 'number' ? v : ((v as { baseVal?: { value?: number } } | null)?.baseVal?.value ?? 0);

/** The size `drawImage` reads `image` at: a video's or image's intrinsic size, which its `width` and `height`
 *  (attributes, or zero) need not be. */
export function imageSizeOf(image: CanvasImageSource): { width: number; height: number } {
  const i = image as Sized;
  if (typeof i.videoWidth === 'number') return { width: i.videoWidth, height: i.videoHeight ?? 0 };
  if (typeof i.naturalWidth === 'number')
    return { width: i.naturalWidth, height: i.naturalHeight ?? 0 };
  if (typeof i.displayWidth === 'number')
    return { width: i.displayWidth, height: i.displayHeight ?? 0 };
  return { width: lengthOf(i.width), height: lengthOf(i.height) };
}
