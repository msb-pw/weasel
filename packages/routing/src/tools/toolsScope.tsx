import { createContext, useContext, useState, useSyncExternalStore, type ReactNode } from 'react';
import { useClaim } from '@weasel-js/react';
import { createClaims, type Claims } from '@weasel-js/registry';
import type { ToolsApi } from './useTools';

/** Where a canvas publishes its tools, for a palette or a bar inside it or beside it. The canvas that joined
 *  last holds it, as the actions registry of a shared scope follows the canvas that joined it last; when that one
 *  unmounts, the slot goes back to the newest publisher still mounted. */
const ToolsSlotContext = createContext<Claims<ToolsApi> | null>(null);

/** Mounts a slot for canvas tools, always (`isolate`) or only where none is in scope. */
export function ToolsScope({ children, isolate = false }: { children: ReactNode; isolate?: boolean }) {
  const outer = useContext(ToolsSlotContext);
  const [own] = useState(() => createClaims<ToolsApi>());
  // One element type whichever slot it hands down, so a change of `isolate` or of the scope above keeps `children` mounted.
  return <ToolsSlotContext.Provider value={outer && !isolate ? outer : own}>{children}</ToolsSlotContext.Provider>;
}

/** Publishes a canvas's tools into the slot in scope while the canvas is mounted. */
export function usePublishTools(tools: ToolsApi): void {
  useClaim(useContext(ToolsSlotContext), tools);
}

const NO_SUBSCRIBE = () => () => {};
const NONE = () => undefined;

/**
 * The tools of the canvas this sits in, or beside under a shared `WeaselProvider`: the `ToolsApi` its
 * `onToolsCreated` hands over, kept current as the active tool changes. `null` while no canvas in scope has
 * mounted. Where several canvases share a scope, it is the tools of the newest one to mount still mounted.
 */
export function useScopedTools(): ToolsApi | null {
  const slot = useContext(ToolsSlotContext);
  const current = slot?.current ?? NONE;
  return useSyncExternalStore(slot?.subscribe ?? NO_SUBSCRIBE, current, current) ?? null;
}
