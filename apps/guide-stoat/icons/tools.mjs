// Stoat's own tools. Geometry sits on the pixel centers of a glyph drawn at 16px, which are odd multiples of 0.625
// on the 20-unit frame, so every straight run is one crisp row or column of pixels there.
export const TOOLS = {
  // A box as Stoat draws one: a rounded outline with its label's line across the middle. Columns 1 to 14 and rows
  // 2 to 12, the label on row 7 from column 4 to column 11, and corners of two pixels.
  box: `
    <g stroke-linecap="butt" stroke-linejoin="miter">
      <rect x="1.875" y="3.125" width="16.25" height="12.5" rx="2.5"/>
      <line x1="5.625" y1="9.375" x2="14.375" y2="9.375" stroke-linecap="round"/>
    </g>`,
};
