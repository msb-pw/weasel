---
'@weasel-js/svg': patch
---

The CSS and SMIL writers skip, with a warning, a `d` track on a path they cannot write as one `<path>` of its own geometry. That is a path drawn as an outline or as several elements, or one whose stroke trim is cut into its geometry, where the animated `d` reached only part of what draws it.

<!-- entry: fix data -->
