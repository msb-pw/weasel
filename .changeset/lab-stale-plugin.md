---
'@weasel-js/labkit': minor
---

A lab keeps running through an edit Vite can't hot-swap, and offers the reload in a toast, with `labStale()` from `@weasel-js/labkit/vite`.

```ts
// vite.config.ts
import { labStale } from '@weasel-js/labkit/vite';

export default defineConfig({ plugins: [react(), labStale()] });
```

Styles and components still update in place. A page with no lab on it, a lab held `still`, an edit to an HTML page, and a restart of the dev server reload as before.

<!-- entry: rank=10 new api -->
