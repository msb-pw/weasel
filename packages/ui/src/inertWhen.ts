/** A ref setting `inert` on the node while `off`: React 18 drops `inert` as a prop, and ui supports React 18. */
export const inertWhen = (off: boolean) => (el: HTMLElement | null): void => {
  el?.toggleAttribute('inert', off);
};
