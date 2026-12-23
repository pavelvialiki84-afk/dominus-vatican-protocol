/* Native details menus retain their normal keyboard behaviour. Close on link
   selection, when another menu opens, Escape, or pointer outside. */
(() => {
  'use strict';
  const header = document.querySelector('.premium-header');
  if (!header) return;
  const menus = Array.from(header.querySelectorAll('details.premium-dropdown'));
  const close = (menu) => { if (menu.open) menu.open = false; };
  menus.forEach(menu => {
    menu.addEventListener('toggle', () => {
      if (menu.open) menus.forEach(other => { if (other !== menu) close(other); });
    });
    menu.addEventListener('click', event => {
      if (event.target.closest('a[href]')) close(menu);
    });
  });
  document.addEventListener('pointerdown', event => {
    menus.forEach(menu => { if (!menu.contains(event.target)) close(menu); });
  });
  document.addEventListener('keydown', event => {
    if (event.key !== 'Escape') return;
    const open = menus.find(menu => menu.open);
    if (open) { close(open); open.querySelector('summary')?.focus(); }
  });
})();
