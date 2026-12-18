---
packages: [react]
react: true
---

# 2.7 Shared React pieces

`@weasel-js/react` holds the generic React and browser pieces the weasel packages share. It has no weasel
domain in it: no scene, no canvas, no renderer. It has one entry point, plus `/test-seams` for tests in
other packages. React is an optional peer, and `@msb235/blits` is a peer that the elapsed-time loops count
with.

The paint loop that runs on `useVisibleRaf` is [§4.4](../04-drawing/04-the-paint-loop.md). Kit settings,
which this package also carries, are written up with the other settings in
[§12.3](../12-settings/03-kit-settings.md). The guide meets these pieces in
[Chapter 4](../../04-painting.md).

## Frame loops

```ts
const loop = useVisibleRaf((time, loop) => { draw(time); loop.request(); }, { target: canvasRef });
loop.request();
```

`useVisibleRaf(frame, options?)` is a `requestAnimationFrame` loop that runs only while someone can see it:
never while the document is hidden, and, given a `target`, never while that element is outside the
viewport. It is the one place weasel decides whether a frame may run. Nothing runs until `request()` is
called. A continuous loop calls `loop.request()` from inside its frame; a one-shot loop does not.

| `VisibleRafOptions` | Default | Meaning |
|---|---|---|
| `target` | | A ref, or a function returning an element. Also gates the loop on that element's intersection with the viewport. Resolved every time the gate is consulted, so a ref filled in after mount still starts the observer. |
| `phase` | `'paint'` | `'update'` for a loop that produces what others paint: poses, a camera, a simulation step. Its frame runs ahead of every `'paint'` loop's on the same clock in that animation frame, so what it writes is painted the frame it is written. |
| `onResume` | | Runs once when the loop leaves suspension, before the frame that follows. Where a loop that measures elapsed time drops the interval it spent suspended. |
| `onSuspend` | | Runs once as the loop goes into suspension. |
| `requestFrame`, `cancelFrame` | The window's | The frame clock. Read live, so a test may inject one after mount. |
| `dangerouslyRunWhenHidden` | `false` | Run frames regardless of visibility, for a loop that is not painting for a viewer: an offscreen recording, or an export driving its own frames. |

| `VisibleRaf` member | What it does |
|---|---|
| `request()` | Asks for a frame. Idempotent while one is outstanding. Its identity is stable for the component's lifetime. |
| `cancel()` | Drops the outstanding request, held or scheduled. |
| `isVisible()` | Whether a frame would run right now. |

- **A request made while suspended is held, not dropped**, and re-armed when the surface comes back. A
  loop never needs to poll visibility itself.
- **Without `onResume`, an hour hidden arrives as one hour-long frame.** A loop that measures elapsed time
  rebases its clock there.
- **`dangerouslyRunWhenHidden` is the wrong fix for a loop that stalls after a tab switch.** That is a
  missing `request()`, and the option hides it.
- **A loop portaled into a popout** takes its visibility and its default clock from its target's document.

`useElapsedRaf(frame, options?)` is `useVisibleRaf` whose frame is handed the milliseconds the loop has
run, counted from its first frame and leaving out every stretch it spent suspended. A `cancel()` does not
stop the count; only suspension does. `useElapsed(options?)` is that count as state: the component
re-renders every frame while visible.

## Values across renders

| Hook | What it gives |
|---|---|
| `useLatest(value)` | A ref holding the `value` of the last committed render, for event handlers, frame loops, and other code that runs outside render and must not re-subscribe when the value changes. |
| `useStableByContent(value, same)` | `value`, or the one the last committed render returned when `same` says the two are equal, so a caller rebuilding an equivalent object every render hands its readers one identity. |
| `useLatestOnly()` | A `Latest` (from `@weasel-js/registry`) for one component, dropped when it unmounts: an answer that lands after is no one's. |
| `useClaim(claims, value, { raise }?)` | Nothing. Holds a claim on a slot made by `createClaims` ([§2.3](03-registries.md)) while mounted. A new `value` keeps the component's place among the slot's owners, or with `raise` makes it the newest. `claims` of `null` claims nothing. |
| `useNotified(source)` | Re-renders on each change `source.subscribe` reports, and returns how many there have been. For a `Notifier` read as plain properties, with no snapshot of its own. `null` subscribes to nothing. |

- **`useLatest` writes from `useInsertionEffect`**, so only a render that commits ever lands, and it lands
  before any layout effect in that commit. Writing `ref.current = value` in a render body is not the same:
  React may start a render and throw it away, and the value it computed would stay behind.
- **Do not read `.current` during render** expecting this render's value. Until the commit it holds the
  previous committed one. Render code uses `value` itself.
- **`useStableByContent` compares against the committed value only**, so a render React throws away never
  becomes the one the next render keeps.

## Stylesheets

A component's fixed rules are adopted into the root its element's styles come from, which is its shadow
root or else its document.

| Function | What it does |
|---|---|
| `styleRootOf(el)` | The `StyleRoot` (`Document` or `ShadowRoot`) the element's styles come from. |
| `adoptCss(root, css, styleId?)` | A sheet of its own in `root`: an adopted constructed sheet where the root takes one, else a `<style>`. Returns an `AdoptedCss`: `write(css)` replaces the text and `release()` takes the sheet out. |
| `adoptCssOnce(el, css)` | Holds `css` in the element's root once per root, however many elements ask, and never takes it back out. |

## Refs, attributes, and listeners

| Function | What it does |
|---|---|
| `claimAttribute(el, name, value)` | Sets an attribute that several owners may set on one element, showing the newest claim's value. Returns a `Claim`. Once the last is released, the element has what it had before the first, unless something else has written the attribute since. |
| `assignRef(ref, value)` | Writes a value into a ref of either shape: calls a callback ref, sets an object ref's `current`, and ignores `null` or `undefined`. For a component that keeps the element and also forwards it. |
| `attachRef(ref, value)` | The same, returning what takes the value out again: the cleanup a callback ref returned, else writing `null`. |
| `useListenOn(ref, attach, key = '')` | Runs `attach` on the element `ref` holds after each commit, and its teardown when that element changes, `key` changes, `attach` turns null, or the component unmounts. Listeners so follow a root that is replaced under the same ref object. |
| `useWindowEvent(type, handler, options?)` | Calls `handler` for each event of that type on the window while mounted. The handler is the one from the last committed render, so a new closure never re-subscribes. Options: `capture`, `passive`, and `enabled` (true). |
| `useCanvasFocus(options?)` | Tracks DOM focus on a focusable host. Returns `focused`, `focusProps` to spread on the element (`tabIndex`, `onFocus`, `onBlur`), a stable `getFocused()` for per-frame closures, and `setFocused`. Options: `initial` (false) and `tabIndex` (0). A focus or blur bubbled from a child is ignored. |

## Watching the page

| Function | What it reports |
|---|---|
| `watchResize(targets, onResize, options?)` | Any of one or several elements resizing, and once soon after the watch starts for each target with a nonzero box. |
| `isContainingBlock(element, position)` | Whether the element is what a `fixed` or `absolute` descendant is placed against, by a transform, filter, containment, or the like. |
| `watchElementMove(element, onMove)` | The element's box moving in the viewport for a reason no event reports: a sibling collapsing, or content loading above it. |
| `watchDevicePixelRatio(onChange, view?)` | `devicePixelRatio` changing: the window moved to a display of another density, or the page zoomed. |
| `useNearViewport(ref, margin, initial = true)` | Whether the element lies within `margin` (a CSS `rootMargin`) of its document's viewport. It follows the element both ways. |
| `matchesMedia(query, fallback = false)`, `watchMedia(query, onChange)`, `useMediaQuery(query, options?)` | Whether a media query matches, now, on change, and as a hook. `useMediaQuery` takes `fallback` (false) and `follow` (true). |
| `systemColorScheme()`, `watchColorScheme(fn)`, `useSystemColorScheme(follow = true)` | The `ColorScheme` (`'light'` or `'dark'`) the system asks for. |
| `prefersReducedMotion()`, `usePrefersReducedMotion()` | Whether the reader has asked for less motion. |

Each `watch…` function returns the function that stops it.

- **`watchResize` gives no first report for a target that measures zero**: one not rendered, or a
  non-replaced inline element such as a bare `<span>`. Nothing runs where `ResizeObserver` is absent. A
  caller that needs a first reading in those cases takes it itself.
- **`watchElementMove` has no position observer to use.** It frames the element's current box with an
  `IntersectionObserver` whose root margin is that box exactly, and rebuilds the frame after each move. A
  scroll or a resize of the element may also call `onMove`.
- **`useNearViewport` is decided by where the element is**, not by whether any of it shows. `initial` is
  the answer before the browser has given one, and what a server render answers.
- **`DEFAULT_COLOR_SCHEME` is `'dark'`**: the scheme where nothing says which, and the mode weasel's tokens
  paint at `:root`.
- **Where there is no `matchMedia`** (a server render, jsdom), the media functions answer their fallback
  and the watchers do nothing.

## Small pieces

| Export | What it does |
|---|---|
| `copyText(text)` | Writes text to the system clipboard and resolves whether it took it. A page without a secure context, or a refused write, resolves false; it never throws or rejects. |
| `cssPx(value)` | The number a CSS value starts with, read as px; `0` where it starts with none. The unit is not checked. |
| `pageLocalStorage()` | The page's `localStorage`, or `undefined` where there is none or the browser refuses it. |
| `isDev`, `createLatest`, `sameList` | Re-exported from `@weasel-js/registry` ([§2.3](03-registries.md)). |

## Kit settings

The package also holds the kit's settings: behavior a user sets once for every component. `KitSettings`
is an interface each package augments with its own area, `KitSettingsProvider` sets values for everything
inside it, and `useKitSetting(path)` reads one leaf by dotted path, answering `undefined` where no provider
sets it. Nothing here holds a default: a reader falls back to its own constant. The stores and the rest are
[§12.3](../12-settings/03-kit-settings.md).

## Read from

`packages/react/src/index.ts`, `test-seams.ts`, and the exported signatures and doc comments of
`useVisibleRaf.ts`, `visibleRafTarget.ts`, `scheduledFrame.ts`, `useElapsed.ts`, `useLatest.ts`,
`useLatestOnly.ts`, `useClaim.ts`, `claimAttribute.ts`, `useStableByContent.ts`, `useNotified.ts`, `adoptCss.ts`, `assignRef.ts`,
`useListenOn.ts`, `useWindowEvent.ts`, `useCanvasFocus.ts`, `useNearViewport.ts`, `containingBlock.ts`, `watchElementMove.ts`,
`watchResize.ts`, `watchDevicePixelRatio.ts`, `media.ts`, `colorScheme.ts`, `reducedMotion.ts`,
`copyText.ts`, `cssPx.ts`, `pageStorage.ts`, `kitSettings.ts`, and `useKitSetting.ts`; and the package's
`package.json` for its peers (2026-12-12).

Not yet covered here, and still to be read from the source: the helpers under `src/testing/`
(`renderSettled`, `leakProbe`, and the rest), which no entry point of the package exports.
