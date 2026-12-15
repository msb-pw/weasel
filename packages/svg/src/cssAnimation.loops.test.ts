import { describe, expect, it } from 'vitest';
import { bindClip, createHostedAnimator, createTarget, type Clip, type ClipTrack } from '@weasel-js/animator';
import { parseSvg } from './index';

const doc = (css: string, body: string) => `<svg xmlns="http://www.w3.org/2000/svg"><style>${css}</style>${body}</svg>`;

/** `#r`'s opacity as the clip plays it at each of `times`, `own` what it shows unanimated; every other element's
 *  tracks bound to a target of their own. */
function opacityAt(clip: Clip, times: number[], own = 1): number[] {
  let committed = own;
  const target = createTarget<number>({ get: () => committed, set: (v) => { committed = v; } });
  const elsewhere = createTarget<number>({ get: () => 1, set: () => {} });
  let clock = 0;
  const hosted = createHostedAnimator({ now: () => clock, requestFrame: () => {} });
  const timeline = hosted.animator.timeline({ ...bindClip(clip, { target: (name) => (name.startsWith('r.') ? target : elsewhere) }), autoplay: false });
  try {
    return times.map((t) => {
      timeline.seek(t);
      hosted.tick(clock += 16);
      return target.read();
    });
  } finally {
    hosted.dispose();
  }
}

/** How many keys `tracks` hold, nested timelines' included. */
const keyCount = (tracks: readonly ClipTrack[]): number => tracks.reduce((n, t) =>
  n + (t.kind === 'sampled' ? t.keys.length : t.kind === 'timeline' ? keyCount(t.timeline.tracks) : 0), 0);

const FADE = '@keyframes f { from { opacity: 0 } to { opacity: 1 } } ';
const RECT = '<rect id="r" width="10" height="10" opacity="0.5"/>';
const OTHER = '<rect id="s" width="10" height="10"/>';

describe('a CSS animation running forever on a period of its own', () => {
  it('loops in a nested timeline beside one on another period', () => {
    const parsed = parseSvg(doc(`${FADE}#r { animation: f 1s linear infinite } #s { animation: f 700ms linear infinite }`, RECT + OTHER));
    expect(parsed.warnings).toEqual([]);
    expect(parsed.clip?.duration).toBeNull();
    expect(parsed.clip?.tracks[0]).toMatchObject({ kind: 'timeline', at: 0, loop: true, timeline: { duration: 1000 } });
    const got = opacityAt(parsed.clip!, [250, 1250, 2500, 9750], 0.5);
    [0.25, 0.25, 0.5, 0.75].forEach((v, i) => expect(got[i]).toBeCloseTo(v, 6));
  });

  it('shows the element\'s own value through its delay, or its first where it fills backwards', () => {
    const none = parseSvg(doc(`${FADE}#r { animation: f 1s linear 500ms infinite }`, RECT));
    const back = parseSvg(doc(`${FADE}#r { animation: f 1s linear 500ms infinite both }`, RECT));
    const times = [250, 750, 2750];
    [0.5, 0.25, 0.25].forEach((v, i) => expect(opacityAt(none.clip!, times, 0.5)[i]).toBeCloseTo(v, 6));
    [0, 0.25, 0.25].forEach((v, i) => expect(opacityAt(back.clip!, times, 0.5)[i]).toBeCloseTo(v, 6));
  });
});

describe('a CSS animation with a finite iteration count', () => {
  it('loops its periods in a nested timeline rather than laying each out', () => {
    const parsed = parseSvg(doc(`${FADE}#r { animation: f 100ms linear 200ms 50.5 alternate }`, RECT));
    expect(parsed.warnings).toEqual([]);
    expect(keyCount(parsed.clip!.tracks)).toBeLessThan(20);
    // Forward on even passes, backward on odd, the last cut halfway; then the element's own value.
    const times = [100, 230, 1230, 1330, 5170, 5230, 5250, 6000];
    const want = [0.5, 0.3, 0.3, 0.7, 0.3, 0.3, 0.5, 0.5];
    const got = opacityAt(parsed.clip!, times, 0.5);
    want.forEach((v, i) => expect(got[i], `t=${times[i]}`).toBeCloseTo(v, 6));
  });

  it('holds its first value through its delay and its last after, where it fills both ways', () => {
    const parsed = parseSvg(doc(`${FADE}#r { animation: f 100ms linear 200ms 40 both }`, RECT));
    const got = opacityAt(parsed.clip!, [100, 250, 4130, 4300], 0.5);
    [0, 0.5, 0.3, 1].forEach((v, i) => expect(got[i]).toBeCloseTo(v, 6));
  });

  it('starts a negative delay partway into its run', () => {
    const parsed = parseSvg(doc(`${FADE}#r { animation: f 100ms linear -250ms 30 }`, RECT));
    expect(keyCount(parsed.clip!.tracks)).toBeLessThan(20);
    const got = opacityAt(parsed.clip!, [0, 20, 2700, 2749, 2800], 0.5);
    [0.5, 0.7, 0.5, 0.99, 0.5].forEach((v, i) => expect(got[i]).toBeCloseTo(v, 6));
  });
});
