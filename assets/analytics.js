(() => {
  'use strict';
  const productionHosts = ['dominusbooks.com', 'www.dominusbooks.com'];
  if (!productionHosts.includes(location.hostname)) return;
  const qaMode = new URLSearchParams(location.search).get('qa') === '1';
  if (navigator.doNotTrack === '1' || navigator.globalPrivacyControl === true) return;
  if (window.dominusAnalyticsLoaded) return;
  window.dominusAnalyticsLoaded = true;

  // Metricool disabled pending separate consent and privacy review.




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
    const query = new URLSearchParams(location.search);
    const campaign = {
      campaign_source: query.get('utm_source') || undefined,
      campaign_medium: query.get('utm_medium') || undefined,
      campaign_name: query.get('utm_campaign') || undefined,
      campaign_id: query.get('utm_id') || undefined,
      campaign_term: query.get('utm_term') || undefined,
      campaign_content: query.get('utm_content') || undefined
    };
    gtag('config',measurementId,{
      allow_google_signals:false,
      allow_ad_personalization_signals:false,
      send_page_view:!qaMode,
      ...(qaMode ? {debug_mode:true} : {}),
      ...campaign
    });
    const tag=document.createElement('script');
    tag.async=true;tag.src='https://www.googletagmanager.com/gtag/js?id='+measurementId;
    document.head.appendChild(tag);
    if (qaMode) {
      gtag('event','dominus_qa_test',{
        qa_mode:true,
        page_location:location.origin+location.pathname,
        page_title:document.title,
        utm_source:query.get('utm_source') || '(not set)',
        utm_medium:query.get('utm_medium') || '(not set)',
        utm_campaign:query.get('utm_campaign') || '(not set)',
        utm_id:query.get('utm_id') || '(not set)',
        utm_term:query.get('utm_term') || '(not set)',
        utm_content:query.get('utm_content') || '(not set)'
      });
    }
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
  const privacyLabels={en:'Privacy details',de:'Datenschutz',fr:'Confidentialité',it:'Privacy',es:'Privacidad',nl:'Privacy',pl:'Prywatność',pt:'Privacidade',ru:'Конфиденциальность'};
  const locale=(document.documentElement.lang||'en').split('-')[0];
  const settings=document.createElement('button');settings.type='button';settings.textContent=labels[0];
  settings.className='dominus-ga-settings';settings.setAttribute('aria-controls','dominus-ga-panel');
  const panel=document.createElement('section');panel.id='dominus-ga-panel';panel.hidden=true;
  panel.setAttribute('aria-label',labels[0]);
  const content=document.createElement('div');content.className='dominus-ga-content';
  const description=document.createElement('p');description.textContent=labels[1];
  const privacy=document.createElement('a');privacy.href='analytics-privacy.html#optional-ga4';privacy.textContent=privacyLabels[locale]||privacyLabels.en;
  const actions=document.createElement('div');actions.className='dominus-ga-actions';
  const allow=document.createElement('button'),deny=document.createElement('button');
  allow.type=deny.type='button';allow.textContent=labels[2];deny.textContent=labels[3];
  actions.append(allow,deny);content.append(description,privacy,actions);panel.append(content);
  const css=document.createElement('style');css.textContent=`
    #dominus-ga-panel[hidden]{display:none!important}
    #dominus-ga-panel{box-sizing:border-box;position:relative;z-index:1;margin:0;padding:14px 0;background:#17191d;color:#e0d4ba;border-block:1px solid #796342;font:14px/1.5 system-ui,sans-serif;max-width:100%}
    #dominus-ga-panel .dominus-ga-content{box-sizing:border-box;width:min(92%,1200px);margin:auto;display:grid;grid-template-columns:minmax(0,1fr) auto auto;align-items:center;gap:14px}
    #dominus-ga-panel p{font:inherit;color:inherit;margin:0;min-width:0;overflow-wrap:anywhere}
    #dominus-ga-panel a{font:inherit;color:#e0d4ba;text-decoration:underline;text-underline-offset:3px;white-space:normal;overflow-wrap:anywhere}
    #dominus-ga-panel .dominus-ga-actions{display:flex;flex-wrap:wrap;gap:8px;min-width:0;max-width:100%}
    #dominus-ga-panel button,.dominus-ga-settings{box-sizing:border-box;border:1px solid #b99a58;border-radius:4px;background:#23252a;color:#f4ead4;font:600 14px/1.4 system-ui,sans-serif;min-height:44px;padding:8px 14px;cursor:pointer;text-transform:none;letter-spacing:normal;white-space:normal}
    #dominus-ga-panel button{flex:1 0 auto;min-width:84px;max-width:100%;height:auto;overflow-wrap:normal;word-break:normal}
    #dominus-ga-panel button:hover,.dominus-ga-settings:hover{background:#38332a}
    #dominus-ga-panel button:focus-visible,#dominus-ga-panel a:focus-visible,.dominus-ga-settings:focus-visible{outline:2px solid #ffe4ab;outline-offset:3px}
    .dominus-ga-settings{margin:8px 4%}
    body:has(> #dominus-ga-panel:not([hidden])) > header{position:relative}
    @media(max-width:760px){#dominus-ga-panel .dominus-ga-content{grid-template-columns:minmax(0,1fr) auto;gap:10px}#dominus-ga-panel .dominus-ga-actions{grid-column:1/-1}#dominus-ga-panel button{flex:1 1 0;min-width:0}}
    @media(max-width:390px){#dominus-ga-panel .dominus-ga-content{grid-template-columns:minmax(0,1fr)}#dominus-ga-panel button{min-width:0}}
  `;document.head.appendChild(css);
  const footer=document.querySelector('footer')||document.body;
  const main=document.querySelector('main');
  footer.append(settings,panel);
  function showPanel(show){panel.hidden=!show;settings.setAttribute('aria-expanded',String(show));}
  settings.addEventListener('click',()=>{
    const initial=panel.parentNode!==footer;
    if(initial)footer.append(panel);
    showPanel(initial||panel.hidden);
  });
  showPanel(false);
  if(!['yes','no'].includes(consent)){
    consent='';
    if(main)main.before(panel);
    showPanel(true);
  }
  function choose(value){
    consent=value;try{localStorage.setItem(consentKey,value);}catch{}
    const openedAtFooter=panel.parentNode===footer;
    showPanel(false);footer.append(panel);
    if(openedAtFooter)settings.focus({preventScroll:true});
    if(value==='yes'){if(gaLoaded){window['ga-disable-'+measurementId]=false;gtag('consent','update',{analytics_storage:'granted'});}else enableGA();}
    else if(gaLoaded){window['ga-disable-'+measurementId]=true;gtag('consent','update',{analytics_storage:'denied'});for(const cookie of document.cookie.split(';')){const name=cookie.split('=')[0].trim();if(/^_ga(?:_|$)/.test(name)){for(const domain of ['', ';domain='+location.hostname,';domain=.dominusbooks.com'])document.cookie=name+'=;Max-Age=0;path=/'+domain;}}}
    syncReadingObserver();
  }
  allow.addEventListener('click',()=>choose('yes'));deny.addEventListener('click',()=>choose('no'));
  if(consent==='yes')enableGA();
  // Send custom funnel events only after consent.
  const language = document.documentElement.lang || 'en';
  const emit = (event, fields = {}) => {
    if (!qaMode && consent === 'yes' && gaLoaded) gtag('event', event, {book_language: language, ...fields});
  };
  const stores = {'bol.com':'bol','kobo.com':'kobo','play.google.com':'google_books','www.kobo.com':'kobo','www.bol.com':'bol','author.today':'author_today'};
  document.addEventListener('click', e => {
    const link = e.target.closest?.('a[href]');
    if (!link || e.button !== 0) return;
    let u;
    try { u = new URL(link.href); } catch { return; }
    if (u.protocol !== 'https:') return;
    const host = u.hostname;
    const lang = link.closest('[lang]')?.lang || language;
    if (/^(?:www\.)?amazon\.(?:com|de|fr|it|es|nl|pl|co\.uk|ca|com\.br|com\.au|co\.jp|in|com\.mx)$/.test(host)) {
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
