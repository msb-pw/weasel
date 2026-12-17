---
'@weasel-js/core': minor
---

Detached and worker-painted views hold each node's level of detail through a zoom parked on a threshold.

`<SceneViewCanvas>` takes `lod` (`{ collapseBelowPx }`), worker-painted or not, and a page-painted one takes a `lodState` to write its record into, for a pick over that view to read. A worker tells the page which nodes it drew collapsed, through `workerRef.current.lodSkips()`, and `<SceneCanvas worker>` picks by that.

```tsx
const [lodState] = useState(createLodState);
<SceneViewCanvas scene={scene} view={view} lod={{ collapseBelowPx: 24 }} lodState={lodState} />
```

<!-- entry: new api behavior -->
