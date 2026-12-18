(() => {
  'use strict';
  const productionHosts = ['dominusbooks.com', 'www.dominusbooks.com'];
  if (!productionHosts.includes(location.hostname)) return;
  if (new URLSearchParams(location.search).get('qa') === '1') return;
  if (navigator.doNotTrack === '1' || navigator.globalPrivacyControl === true) return;
  if (window.dominusAnalyticsLoaded) return;
  window.dominusAnalyticsLoaded = true;

  const script = document.createElement('script');
  script.src = 'https://tracker.metricool.com/resources/be.js';
  script.async = true;
  script.onload = () => {
    if (window.beTracker && typeof window.beTracker.t === 'function') {
      window.beTracker.t({ hash: '34e85461985ca391b5fa72323e5fc30b' });
    }
  };
  document.head.appendChild(script);


  // Local signals only. No new endpoint, identifiers or full URLs.
  const language = document.documentElement.lang || 'en';
  const emit = (event, fields = {}) => {
    if (Array.isArray(window.dataLayer)) window.dataLayer.push({event, book_language: language, ...fields});
  };
  const stores = {'play.google.com':'google_books','www.kobo.com':'kobo','www.bol.com':'bol','author.today':'author_today'};
  document.addEventListener('click', e => {
    const link = e.target.closest?.('a[href]');
    if (!link || e.button !== 0) return;
    let u;
    try { u = new URL(link.href); } catch { return; }
    if (u.protocol !== 'https:') return;
    const host = u.hostname;
    const lang = link.closest('[lang]')?.lang || language;
    if (['www.amazon.com','www.amazon.de','www.amazon.fr','www.amazon.it','www.amazon.es'].includes(host)) {
      const asin = u.pathname.split('/')[2];
      if (!u.pathname.startsWith('/dp/') || !/^[A-Z0-9]{10}$/.test(asin || '')) return;
      emit(u.hash === '#ebooksReadSample' ? 'dominus_preview_click' : 'dominus_amazon_click',
        {book_language:lang, retailer:'amazon', amazon_marketplace:host, amazon_asin:asin});
    } else if (stores[host] && (u.pathname.startsWith('/store/books/details') ||
          u.pathname.includes('/ebook/') || u.pathname.includes('/p/') || u.pathname.startsWith('/work/') || (host === 'author.today' && u.pathname.startsWith('/reader/')))) {
      emit(host === 'author.today' ? 'dominus_read_online' : 'dominus_store_click',
        {book_language:lang, retailer:stores[host]});
    }
  });
  const reader = document.querySelector('[data-reading],.preview-sample .chapter-text,#sample .reader,#sample');
  if (!reader || !('IntersectionObserver' in window)) return;
  const first = reader.querySelector('p:not(.dateline):not(.eyebrow)') || reader;
  const last = reader.querySelector('[data-end]') || Array.from(reader.querySelectorAll('p')).pop();
  let started = false;
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      if (entry.target === first && !started) {
        started = true;
        emit('dominus_sample_visible');
        observer.unobserve(first);
      } else if (entry.target === last && started) {
        emit('dominus_sample_end_visible');
        observer.disconnect();
      }
    }
  });
  observer.observe(first);
  if (last && last !== first) observer.observe(last);
})();
