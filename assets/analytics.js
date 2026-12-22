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



  // Basic consent mode: no Google requests before affirmative consent.
  const measurementId = 'G-21H8XM80CX';
  const consentKey = 'dominus_ga4_consent_v1';
  let consent = '';
  try { consent = localStorage.getItem(consentKey) || ''; } catch {}
  let gaLoaded = false;
  const gtag = function(){ window.dataLayer.push(arguments); };
  function enableGA(){
    if (gaLoaded) return;
    gaLoaded = true;
    window['ga-disable-'+measurementId] = false;
    window.dataLayer = window.dataLayer || [];
    gtag('consent','default',{analytics_storage:'granted',ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied'});
    gtag('js',new Date());
    gtag('config',measurementId,{allow_google_signals:false,allow_ad_personalization_signals:false});
    const tag=document.createElement('script');
    tag.async=true;tag.src='https://www.googletagmanager.com/gtag/js?id='+measurementId;
    document.head.appendChild(tag);
  }
  const translations={
    en:['Analytics settings','Allow optional Google Analytics to measure reading and store clicks?','Allow','Decline'],
    de:['Analyse-Einstellungen','Optionale Google-Analyse für Leseproben und Händlerklicks erlauben?','Erlauben','Ablehnen'],
    fr:['Paramètres statistiques','Autoriser Google Analytics pour les extraits et les clics vers les librairies ?','Autoriser','Refuser'],
    it:['Impostazioni statistiche','Consentire Google Analytics per estratti e clic verso le librerie?','Consenti','Rifiuta'],
    es:['Ajustes de analítica','¿Permitir Google Analytics para muestras y clics a librerías?','Permitir','Rechazar'],
    nl:['Analyse-instellingen','Google Analytics toestaan voor fragmenten en winkelklikken?','Toestaan','Weigeren'],
    pl:['Ustawienia analityki','Zezwolić na Google Analytics dla fragmentów i kliknięć do księgarni?','Zezwól','Odrzuć'],
    pt:['Configurações de análise','Permitir Google Analytics para trechos e cliques nas lojas?','Permitir','Recusar'],
    ru:['Настройки аналитики','Разрешить Google Analytics для статистики чтения и переходов в магазины?','Разрешить','Отклонить']
  };
  const labels=translations[(document.documentElement.lang||'en').split('-')[0]]||translations.en;
  const settings=document.createElement('button');settings.type='button';settings.textContent=labels[0];
  const panel=document.createElement('div');panel.hidden=true;
  const description=document.createElement('p');description.textContent=labels[1];
  const privacy=document.createElement('a');privacy.href='analytics-privacy.html#optional-ga4';privacy.textContent='Google Analytics — Privacy';
  const allow=document.createElement('button'),deny=document.createElement('button');
  allow.type=deny.type='button';allow.textContent=labels[2];deny.textContent=labels[3];
  panel.append(description,privacy,document.createTextNode(' '),allow,document.createTextNode(' '),deny);
  const footer=document.querySelector('footer')||document.body;
  footer.append(settings,panel);
  settings.addEventListener('click',()=>{panel.hidden=!panel.hidden;});
  function choose(value){
    consent=value;try{localStorage.setItem(consentKey,value);}catch{}
    panel.hidden=true;
    if(value==='yes'){if(gaLoaded){window['ga-disable-'+measurementId]=false;gtag('consent','update',{analytics_storage:'granted'});}else enableGA();}
    else if(gaLoaded){window['ga-disable-'+measurementId]=true;gtag('consent','update',{analytics_storage:'denied'});for(const cookie of document.cookie.split(';')){const name=cookie.split('=')[0].trim();if(/^_ga(?:_|$)/.test(name)){for(const domain of ['', ';domain='+location.hostname,';domain=.dominusbooks.com'])document.cookie=name+'=;Max-Age=0;path=/'+domain;}}}
    syncReadingObserver();
  }
  allow.addEventListener('click',()=>choose('yes'));deny.addEventListener('click',()=>choose('no'));
  if(consent==='yes')enableGA();else if(!consent)panel.hidden=false;
  // Send custom funnel events only after consent.
  const language = document.documentElement.lang || 'en';
  const emit = (event, fields = {}) => {
    if (consent === 'yes' && gaLoaded) gtag('event', event, {book_language: language, ...fields});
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
  // Prefer the actual prose container, not the surrounding sample heading.
  const reader = document.querySelector('[data-reading]') ||
    document.querySelector('.preview-sample .chapter-text') ||
    document.querySelector('#sample .reader');
  const paragraphs = reader ? Array.from(reader.querySelectorAll('p:not(.dateline):not(.eyebrow):not(.fine):not(.log)')) : [];
  const first = paragraphs[0];
  const last = reader && (reader.querySelector('[data-end]') || paragraphs[paragraphs.length - 1]);
  let started = false, ended = false, observer = null;
  function syncReadingObserver(){
    if (observer) { observer.disconnect(); observer = null; }
    if (consent !== 'yes' || !gaLoaded || !first || ended || !('IntersectionObserver' in window)) return;
    const current = new IntersectionObserver(entries => {
      if (observer !== current || consent !== 'yes' || !gaLoaded) return;
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        if (entry.target === first && !started) {
          started = true;
          emit('dominus_sample_visible');
          current.unobserve(first);
          if (last && last !== first) current.observe(last);
        } else if (entry.target === last && started && !ended && last !== first) {
          ended = true;
          emit('dominus_sample_end_visible');
          current.disconnect();
          observer = null;
          break;
        }
      }
    });
    observer = current;
    if (!started) current.observe(first);
    else if (last && last !== first) current.observe(last);
  }
  syncReadingObserver();
})();
