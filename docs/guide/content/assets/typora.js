// The dev server's "open in Typora" button (hooks/typora.py); a built site has no button.
document.addEventListener('click', (event) => {
  const button = event.target instanceof Element && event.target.closest('.guide-typora');
  if (button) fetch(`/__typora?src=${encodeURIComponent(button.dataset.src)}`, { method: 'POST' });
});
