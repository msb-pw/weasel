---
'@weasel-js/theme': patch
---

In `themePrefsSchema`, a token that follows one edited as CSS text is edited as text too, so it shows what that one is set to.

No token of the themes shipped here changes its leaf. A number stored for one of yours that does reads as the theme's own value until it is set again.

<!-- entry: fix -->
