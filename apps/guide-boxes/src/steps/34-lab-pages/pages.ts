import { type LabPage, useCurrentPage } from '@weasel-js/labkit';

/** The lab's pages: hash routes on the one document the guide embeds. Every page's `<Lab>` takes this list, and
 *  its title becomes a menu of them. */
export const PAGES = [
  { value: 'route', label: 'Routing lab', href: '#/' },
  { value: 'scene', label: 'Routing in a scene', href: '#/scene' },
] as const satisfies readonly (LabPage & { value: string })[];

export type Page = (typeof PAGES)[number]['value'];

/** The pages as `<Lab pages>` takes them. */
export const LAB_PAGES: readonly LabPage[] = PAGES.map(({ href, label }) => ({ href, label }));

/** The page the hash names, kept up to date: a link in the title's menu changes only the hash, so the document
 *  does not reload, and the step has to show the page itself. */
export function useOpenPage(): Page {
  return PAGES[Math.max(useCurrentPage(LAB_PAGES), 0)].value;
}
