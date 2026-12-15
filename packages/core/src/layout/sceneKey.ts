import { createPart } from '@weasel-js/registry';

/**
 * The key `scene`'s layout containers carry as `LayoutContainer.sceneKey`: an
 * opaque object, the same for every container of that scene on every call and
 * shared with no other scene. Whoever hands a strategy a container takes it
 * from here, so a container reached by the layout pass and by a drag over it
 * names one scene.
 */
export const sceneKeyOf: (scene: object) => object = createPart((_scene: object): object => Object.freeze({}));
