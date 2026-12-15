const keys = new WeakMap<object, object>();

/**
 * The key `scene`'s layout containers carry as `LayoutContainer.sceneKey`: an
 * opaque object, the same for every container of that scene on every call and
 * shared with no other scene. Whoever hands a strategy a container takes it
 * from here, so a container reached by the layout pass and by a drag over it
 * names one scene.
 */
export function sceneKeyOf(scene: object): object {
  let key = keys.get(scene);
  if (key === undefined) {
    key = Object.freeze({});
    keys.set(scene, key);
  }
  return key;
}
