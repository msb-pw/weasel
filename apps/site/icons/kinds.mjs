import { chevron } from '../../../packages/icons/scripts/lib/base.mjs';

// One badge per changeset entry tag (`TAGS` in apps/shared/releases.ts): the Releases filter's
// kind-of-change chips.
export const KINDS = {
  // A link pulled apart.
  breaking: `<g transform="rotate(-45 10 10)"><path d="M7.25 6.75H6.25a3.25 3.25 0 0 0 0 6.5h1M12.75 6.75H13.75a3.25 3.25 0 0 1 0 6.5h-1"/><path d="M10 3v1.625M10 7.125v1.625M10 11.25v1.625M10 15.375v1.625" stroke-width="1.25"/></g>`,

  // Left to gather dust: a corner cobweb.
  deprecates: `<path d="M3.125 3.125h13.75M3.125 3.125l9.725 9.725M3.125 3.125v13.75"/><path d="M8.125 3.125Q6.1125 4.3625 6.6625 6.6625Q4.3625 6.1125 3.125 8.125M12.5 3.125Q8.725 5.45 9.75 9.75Q5.45 8.725 3.125 12.5M16.875 3.125Q11.3375 6.525 12.85 12.85Q6.525 11.3375 3.125 16.875" stroke-width="1.25"/>`,

  api: `<path d="M7.5 3.5c-2 0-2.5 0.75-2.5 2.25v2.25c0 1.125-0.75 2-1.75 2 1 0 1.75 0.875 1.75 2v2.25c0 1.5 0.5 2.25 2.5 2.25M12.5 3.5c2 0 2.5 0.75 2.5 2.25v2.25c0 1.125 0.75 2 1.75 2-1 0-1.75 0.875-1.75 2v2.25c0 1.5-0.5 2.25-2.5 2.25"/>`,

  // A sparkle.
  new: `<path d="M10 3c0.5 4.5 2.5 6.5 7 7-4.5 0.5-6.5 2.5-7 7-0.5-4.5-2.5-6.5-7-7 4.5-0.5 6.5-2.5 7-7z"/>`,

  // A path that turns where it used to run straight.
  behavior: `
    <path d="M10.5 5.25h6.25" stroke-width="1.25" stroke-dasharray="1.75 1.75"/>
    <path d="M3.25 5.25h4.25a3 3 0 0 1 3 3v8"/><path d="${chevron([10.5, 16.5], [0, 1], 3, 45)}"/>`,

  // A table: rows of saved fields.
  data: `<rect x="3.25" y="3.75" width="13.5" height="12.5" rx="1.25"/><path d="M3.25 8h13.5M3.25 12.25h13.5M8.25 3.75v12.5" stroke-width="1.25"/>`,

  // A picture: frame, hills, sun.
  visual: `<rect x="3.25" y="4.5" width="13.5" height="11" rx="1.25"/><path d="M3.25 13.75l4.25-4.5 3.75 4 2-2 3.5 3.25"/><path d="M13 7.5h0" stroke-width="2.5"/>`,

  // A gauge, needle up toward fast.
  // The needle's tip stops a clear gap inside the dial: the dial's inner edge (r 6.75 − 0.75), less a 1.5 gap
  // and the needle's round cap, leaves the tip at r 3.75.
  perf: `<path d="M3.25 14.5a6.75 6.75 0 0 1 13.5 0"/><path d="M10 14.5 12.15 11.425"/><circle cx="10" cy="14.5" r="1.625" fill="currentColor" stroke="none"/>`,

  // A sticking plaster across the corner: its strip, the pad spanning its width, and the vent holes either side.
  fix: `<g transform="rotate(-45 10 10)">
    <rect x="1.75" y="7" width="16.5" height="6" rx="3" stroke-width="1.25"/>
    <rect x="7" y="7" width="6" height="6" rx="0.625" stroke-width="1"/>
    <path d="M3.75 10h0M5.375 8.625h0M5.375 11.375h0M16.25 10h0M14.625 8.625h0M14.625 11.375h0" stroke-width="1"/></g>`,

  // The works: a cog.
  internal: `<path d="M11.1 5.9 10.9 4.325 9.1 4.325 8.9 5.9 7 7 5.5375 6.3875 4.6375 7.9375 5.9 8.9 5.9 11.1 4.6375 12.0625 5.5375 13.6125 7 13 8.9 14.1 9.1 15.675 10.9 15.675 11.1 14.1 13 13 14.4625 13.6125 15.3625 12.0625 14.1 11.1 14.1 8.9 15.3625 7.9375 14.4625 6.3875 13 7Z" stroke-width="1.25"/><circle cx="10" cy="10" r="1.75" stroke-width="1.25"/>`,
};
