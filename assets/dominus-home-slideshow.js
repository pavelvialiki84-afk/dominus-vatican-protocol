/* DOMINUS homepage: progressively load and crossfade existing visual assets. */
(() => {
  const button = document.getElementById('background-motion');
  const hero = button?.closest('.premium-hero');
  const backdrop = hero?.querySelector('.cinematic-backdrop');
  if (!backdrop) return;
  const scenes = [...backdrop.querySelectorAll('span')];
  if (scenes.length < 2) return;

  const HOLD_MS = 5200;
  const FADE_MS = 1250;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const connection = navigator.connection;
  let playing = !connection?.saveData;
  let inView = hero.getBoundingClientRect().bottom > 0 &&
    hero.getBoundingClientRect().top < window.innerHeight;
  let current = 0;
  let incoming = null;
  let timer = 0;
  let fadeTimer = 0;
  let generation = 0;
  const downloads = new WeakMap();

  scenes[0].classList.add('is-current');
  backdrop.classList.add('slideshow-ready');

  const canRun = () => playing && !reduced.matches && inView && !document.hidden;

  function prepareScene(scene) {
    if (!scene.dataset.scene || scene.style.getPropertyValue('--scene-image')) {
      return Promise.resolve(true);
    }
    if (downloads.has(scene)) return downloads.get(scene);

    const image = new Image();
    image.decoding = 'async';
    image.fetchPriority = 'low';
    const loading = new Promise((resolve) => {
      image.onload = async () => {
        try {
          if (image.decode) await image.decode();
        } catch { /* a loaded image can still be displayed */ }
        scene.style.setProperty('--scene-image', 'url("' + image.src + '")');
        resolve(true);
      };
      image.onerror = () => resolve(false);
      image.src = new URL(scene.dataset.scene, document.baseURI).href;
    }).then((ok) => {
      if (!ok) downloads.delete(scene);
      return ok;
    });
    downloads.set(scene, loading);
    return loading;
  }

  function settle() {
    clearTimeout(fadeTimer);
    fadeTimer = 0;
    if (incoming === null) return;
    scenes[current].classList.remove('is-current');
    scenes[incoming].classList.add('is-current');
    scenes[incoming].classList.remove('is-incoming');
    current = incoming;
    incoming = null;
  }

  function resetToFirst() {
    scenes[current].classList.remove('is-current');
    current = 0;
    scenes[0].classList.add('is-current');
  }

  function stop() {
    clearTimeout(timer);
    timer = 0;
    generation++;
    settle();
  }

  function schedule() {
    stop();
    if (!canRun()) return;
    const token = generation;
    timer = window.setTimeout(() => advance(token), HOLD_MS);
  }

  async function advance(token) {
    if (token !== generation || !canRun()) return;
    for (let offset = 1; offset < scenes.length; offset++) {
      const next = (current + offset) % scenes.length;
      const ready = await prepareScene(scenes[next]);
      if (token !== generation || !canRun()) return;
      if (!ready) continue;
      incoming = next;
      // The old frame remains opaque until the new, decoded frame is settled.
      scenes[next].classList.add('is-incoming');
      fadeTimer = window.setTimeout(() => {
        settle();
        schedule();
      }, FADE_MS + 80);
      return;
    }
    schedule();
  }

  function sync() {
    button.hidden = reduced.matches;
    button.textContent = playing ? 'Pause slideshow' : 'Play slideshow';
    stop();
    if (reduced.matches) resetToFirst();
    if (canRun()) schedule();
  }

  button.addEventListener('click', () => {
    playing = !playing;
    sync();
  });
  reduced.addEventListener('change', sync);
  document.addEventListener('visibilitychange', sync);
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => {
      if (inView === entry.isIntersecting) return;
      inView = entry.isIntersecting;
      sync();
    }, { threshold: 0.05 }).observe(hero);
  }
  sync();
})();
