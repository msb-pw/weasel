import { createClock } from '@weasel-js/clock';
import { expect, it } from 'vitest';
import { runs, runTo } from './runTo';
import { transportHoldOf } from './transportHold';

it('leaves the speed its transports resume at as it was', () => {
  const handle = createClock({ duration: 1000, seekable: false, step: 16, speed: 2 });
  if (!runs(handle)) throw new Error('expected a clock that runs');
  const hold = transportHoldOf(handle.clock);
  runTo(handle, 500);
  expect(handle.clock.elapsed).toBe(500);
  expect(hold.get().speed).toBe(2);
  hold.set({ speed: 3, backward: false }, true);
  runTo(handle, 900);
  expect(handle.clock.elapsed).toBe(900);
  expect(hold.get().speed).toBe(3);
});
