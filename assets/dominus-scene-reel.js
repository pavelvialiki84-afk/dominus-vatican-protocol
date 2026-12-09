(() => {
  'use strict';
  const reel = document.querySelector('[data-story-reel]');
  if (!reel) return;
  const frames = Array.from(reel.querySelectorAll('[data-reel-frame]'));
  const buttons = Array.from(reel.querySelectorAll('[data-reel-select]'));
  const controls = reel.querySelector('[data-reel-controls]');
  const toggle = reel.querySelector('[data-reel-toggle]');
  const status = reel.querySelector('[data-reel-status]');
  if (frames.length < 2 || frames.length !== buttons.length || !controls || !toggle || !status) return;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  let playing = !reduced.matches && 'IntersectionObserver' in window;
  let visible = false;
  let manualPlay = false;
  let active = 0;
  let timer = 0;
  let sequence = 0;

  const syncToggle = () => {
    toggle.textContent = playing ? 'Pause' : 'Play';
    toggle.setAttribute('aria-label', playing ? 'Pause automatic scene changes' : 'Play automatic scene changes');
  };
  const display = (i) => {
    active = i;
    frames.forEach((f, n) => {
      const current = i === n;
      f.classList.toggle('is-active', current);
      f.setAttribute('aria-hidden', String(!current));
      buttons[n].setAttribute('aria-pressed', String(current));
    });
  };
  const schedule = () => {
    window.clearTimeout(timer);
    timer = 0;
    const canMove = playing && !document.hidden && visible;
    reel.classList.toggle('is-moving', canMove && !reduced.matches);
    if (!canMove) return;
    timer = window.setTimeout(() => {
      if (!manualPlay && reel.contains(document.activeElement)) { schedule(); return; }
      request((active + 1) % frames.length, false);
    }, 8500);
  };
  const request = async (i, announce) => {
    const ticket = ++sequence;
    const image = frames[i].querySelector('img');
    try {
      if (image && image.decode) await image.decode();
      if (image && !image.naturalWidth) throw new Error('Image did not load');
    } catch {
      if (ticket === sequence) {
        playing = false;
        syncToggle();
        schedule();
        if (announce) status.textContent = 'This scene is unavailable. The current scene remains on screen.';
      }
      return;
    }
    if (ticket !== sequence || (!announce && (!playing || !visible || document.hidden))) return;
    display(i);
    if (announce) status.textContent = 'Scene ' + (i + 1) + ' of ' + frames.length + ': ' + frames[i].querySelector('h3').textContent;
    schedule();
  };

  reel.classList.add('is-enhanced');
  display(0);
  syncToggle();
  controls.hidden = false;
  buttons.forEach((b, i) => b.addEventListener('click', () => {
    playing = false;
    manualPlay = false;
    syncToggle();
    schedule();
    request(i, true);
  }));
  toggle.addEventListener('click', () => {
    sequence++;
    playing = !playing;
    manualPlay = playing;
    syncToggle();
    schedule();
  });
  const preferenceChanged = (e) => {
    if (!e.matches) return;
    sequence++;
    playing = false;
    manualPlay = false;
    syncToggle();
    schedule();
  };
  if (reduced.addEventListener) reduced.addEventListener('change', preferenceChanged);
  else if (reduced.addListener) reduced.addListener(preferenceChanged);
  document.addEventListener('visibilitychange', schedule);
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting && entry.intersectionRatio >= 0.35;
      schedule();
    }, { threshold: 0.35 });
    observer.observe(reel.querySelector('.story-reel__screen'));
  } else {
    visible = true;
  }
})();
