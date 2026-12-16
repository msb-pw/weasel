import { describe, expect, it } from 'vitest';
import { screen } from '@testing-library/react';
import { renderWithIcons } from '../../testing/withIcons';
import { Timeline, type TimelineProps } from './Timeline';

const draw = (props: Partial<TimelineProps>) => renderWithIcons(
  <>
    <h2 id="heading">Walk</h2>
    <Timeline tracks={[]} duration={1000} playhead={0} onSeek={() => {}} onChange={() => {}} {...props} />
  </>,
);

describe('a timeline\'s name', () => {
  it.each<[string, Partial<TimelineProps>]>([
    ['Timeline', {}],
    ['Blink', { label: <b>Blink</b> }],
    ['Fade', { 'aria-label': 'Fade' }],
    ['Fade', { 'aria-label': 'Fade', label: 'Blink' }],
    ['Walk', { 'aria-labelledby': 'heading', label: 'Blink' }],
  ])('is %s', (name, props) => {
    draw(props);
    expect(screen.getByRole('group', { name })).toBe(screen.getByTestId('timeline-root'));
  });
});
