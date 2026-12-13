import ports from './dev-ports.json' with { type: 'json' };

const forward = (port: number) => ({ target: `http://localhost:${port}`, changeOrigin: true, ws: true });

/**
 * The site dev server's forwards to the apps the deployed site holds under its own path. Each of these
 * apps' dev base is that path, so the path goes through unchanged; forge's dev base is `/`, so the
 * site links to its port instead (`FORGE_LAB`).
 */
export const SITE_PROXY = {
  '/weasel/draw': forward(ports.draw),
  '/weasel/chart': forward(ports.chart),
  // The guide's dev server serves from its root, so the site's path for it comes off.
  '/weasel/guide': { ...forward(ports.guide), rewrite: (path: string) => path.replace(/^\/weasel\/guide/, '') },
};
