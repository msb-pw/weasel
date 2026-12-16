---
'@weasel-js/hud': patch
---

The arrow keys move a HUD menu text row's caret across the screen in right-to-left and mixed text, as macOS's do.

ArrowLeft and ArrowRight cross the character drawn beside the caret, so in Hebrew or Arabic ArrowLeft moves on through the text, and where the direction changes the caret is drawn on the side it arrived at. With Shift the caret moves and the anchor stays; without it a selection collapses to its end drawn further that way. Option and Cmd (Ctrl elsewhere, and Apple's Ctrl+Left and Ctrl+Right) step a word or to the line's end by the paragraph's direction, so in a right-to-left paragraph Cmd+Left goes to the text's end. Home, End, Ctrl+A, Ctrl+E, Ctrl+B, Ctrl+F, Backspace, and Delete keep to the text's order.

<!-- entry: fix behavior -->
