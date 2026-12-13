#!/usr/bin/env node
/** Draws the guide's status page from the ontology, the outline, and the pages (`scripts/lib/guide-status.mjs`). */
import { readFileSync, writeFileSync } from 'node:fs';
import { relative } from 'node:path';
import { cli } from './lib/help.mjs';
import { STATUS_PAGE, statusPage } from './lib/guide-status.mjs';

const { values } = cli(import.meta.url, {
  summary: "Holds the guide's status page to the ontology, the outline, and the reference pages.",
  options: {
    write: { type: 'boolean', description: 'redraw the page instead of checking it' },
  },
});

const PAGE = relative(process.cwd(), STATUS_PAGE);
const drawn = statusPage();
let old = '';
try {
  old = readFileSync(STATUS_PAGE, 'utf8');
} catch {}
if (values.write) {
  if (drawn !== old) writeFileSync(STATUS_PAGE, drawn);
  console.log(`[guide-status] ${PAGE} ${drawn === old ? 'already current' : 'redrawn'}.`);
} else if (drawn !== old) {
  console.error(`[guide-status] ${PAGE} is stale; run \`npm run guide:status -- --write\`.`);
  process.exit(1);
} else {
  console.log('[guide-status] OK.');
}
