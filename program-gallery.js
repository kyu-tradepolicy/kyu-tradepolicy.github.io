'use strict';

(() => {
  const viewer = document.getElementById('program-viewer');
  if (!viewer?.showModal) return;

  let links = [];
  const photo = viewer.querySelector('.viewer-photo');
  const caption = viewer.querySelector('.viewer-caption');
  const count = viewer.querySelector('.viewer-count');
  const prev = viewer.querySelector('.viewer-prev');
  const next = viewer.querySelector('.viewer-next');
  let current = 0;

  function show(index) {
    current = (index + links.length) % links.length;
    const link = links[current];
    photo.src = link.href;
    photo.alt = link.querySelector('img').alt;
    caption.textContent = link.title;
    count.textContent = links.length > 1 ? (current + 1) + ' / ' + links.length : '';
  }

  document.querySelectorAll('[data-gallery]').forEach(group => {
    const items = [...group.querySelectorAll('a[title]')];
    items.forEach((link, index) => {
      link.setAttribute('aria-haspopup', 'dialog');
      link.addEventListener('click', event => {
        if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        links = items;
        viewer.setAttribute('aria-label', group.dataset.gallery);
        prev.hidden = next.hidden = count.hidden = links.length === 1;
        show(index);
        viewer.showModal();
      });
    });
  });

  prev.onclick = () => show(current - 1);
  next.onclick = () => show(current + 1);
  viewer.querySelector('.viewer-close').onclick = () => viewer.close();
  viewer.addEventListener('click', event => {
    if (event.target === viewer) viewer.close();
  });
  viewer.addEventListener('keydown', event => {
    if (event.key === 'ArrowLeft') show(current - 1);
    if (event.key === 'ArrowRight') show(current + 1);
  });

  let start;
  photo.addEventListener('touchstart', event => {
    start = event.touches.length === 1 ? event.touches[0] : null;
  }, {passive: true});
  photo.addEventListener('touchend', event => {
    if (!start) return;
    const end = event.changedTouches[0];
    const dx = end.clientX - start.clientX;
    const dy = end.clientY - start.clientY;
    start = null;
    if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy)) {
      show(current + (dx < 0 ? 1 : -1));
    }
  });
})();
