/* DOMINUS: opt-in analytics. Staging draft; privacy notice and browser tests required before merge. */
(() => {
  'use strict';
  if (!['dominusbooks.com','www.dominusbooks.com'].includes(location.hostname)) return;
  if (window.dominusAnalyticsLoaded) return;
  window.dominusAnalyticsLoaded = true;
  const id = 'G-21H8XM80CX', key = 'dominus.analytics.consent.v1';
  const blocked = navigator.doNotTrack === '1' || navigator.globalPrivacyControl === true;
  const lang = (document.documentElement.lang || 'en').split('-')[0];
  const labels = {
    en:['Optional analytics: allow Google Analytics and Metricool to measure visits and bookstore clicks?','Allow','Decline','Analytics settings','Privacy information'],
    de:['Optionale Statistik: Google Analytics und Metricool zur Messung von Besuchen und Buchshop-Klicks erlauben?','Erlauben','Ablehnen','Statistik-Einstellungen','Datenschutz'],
    fr:['Statistiques facultatives : autoriser Google Analytics et Metricool à mesurer les visites et les clics vers les librairies ?','Accepter','Refuser','Paramètres statistiques','Confidentialité'],
    it:['Statistiche facoltative: consentire a Google Analytics e Metricool di misurare visite e clic verso le librerie?','Accetta','Rifiuta','Impostazioni statistiche','Privacy'],
    es:['Estadísticas opcionales: ¿permitir a Google Analytics y Metricool medir visitas y clics hacia librerías?','Aceptar','Rechazar','Ajustes de estadísticas','Privacidad'],
    ru:['Необязательная аналитика: разрешить Google Analytics и Metricool измерять посещения и переходы в книжные магазины?','Разрешить','Отклонить','Настройки аналитики','Конфиденциальность'],
    pl:['Opcjonalna analityka: zezwolić Google Analytics i Metricool na pomiar wizyt i kliknięć do księgarni?','Zezwól','Odrzuć','Ustawienia analityki','Prywatność'],
    nl:['Optionele statistieken: Google Analytics en Metricool toestaan bezoeken en boekwinkelkliks te meten?','Toestaan','Weigeren','Statistiekinstellingen','Privacy'],
    pt:['Estatísticas opcionais: permitir que Google Analytics e Metricool meçam visitas e cliques para livrarias?','Aceitar','Recusar','Configurações de estatísticas','Privacidade']
  };
  const t = labels[lang] || labels.en;
  let choice = null, started = false;
  try { choice = localStorage.getItem(key); } catch {}
  window['ga-disable-' + id] = true;
  function start() {
    if (blocked || choice !== 'yes' || started) return;
    started = true;
    window['ga-disable-' + id] = false;
    window.dataLayer = window.dataLayer || [];
    window.gtag = function(){ window.dataLayer.push(arguments); };
    window.gtag('consent','default',{analytics_storage:'granted',ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied'});
    window.gtag('js',new Date());
    window.gtag('config',id,{allow_google_signals:false,allow_ad_personalization_signals:false});
    const ga = document.createElement('script');
    ga.async = true; ga.src = 'https://www.googletagmanager.com/gtag/js?id=' + id;
    document.head.appendChild(ga);
    const metric = document.createElement('script');
    metric.async = true; metric.src = 'https://tracker.metricool.com/resources/be.js';
    metric.onload = () => { if (choice === 'yes' && window.beTracker?.t) window.beTracker.t({hash:'34e85461985ca391b5fa72323e5fc30b'}); };
    document.head.appendChild(metric);
  }
  function choose(value) {
    choice = value;
    try { localStorage.setItem(key,value); } catch {}
    panel.hidden = true;
    if (value === 'yes') start();
    else {
      window['ga-disable-' + id] = true;
      if (started) {
        window.gtag?.('consent','update',{analytics_storage:'denied'});
        for (const entry of document.cookie.split(';')) {
          const name = entry.split('=')[0].trim();
          if (!/^_ga(?:_|$)/.test(name)) continue;
          for (const domain of ['', ';domain=' + location.hostname, ';domain=.dominusbooks.com']) document.cookie = name + '=;Max-Age=0;path=/' + domain;
        }
        location.reload();
      }
    }
  }
  if (blocked) return;
  const panel = document.createElement('section');
  panel.setAttribute('aria-label',t[3]);
  panel.style.cssText = 'position:fixed;bottom:0;left:0;right:0;z-index:9999;background:#101114;color:#fff;padding:16px;border-top:1px solid #b99a58;font:16px/1.5 system-ui';
  const p = document.createElement('p'); p.textContent = t[0]; panel.append(p);
  for (const [label,value] of [[t[1],'yes'],[t[2],'no']]) {
    const b = document.createElement('button'); b.type='button'; b.textContent=label;
    b.style.cssText='padding:10px 16px;margin:4px;background:#fff;color:#111;border:1px solid #777;cursor:pointer';
    b.onclick=()=>choose(value); panel.append(b);
  }
  const link=document.createElement('a'); link.href='/analytics-privacy.html#'+lang; link.textContent=t[4]; link.style.color='#fff'; panel.append(link);
  const settings=document.createElement('button'); settings.type='button'; settings.textContent=t[3]; settings.onclick=()=>{panel.hidden=false;panel.querySelector('button').focus();};
  (document.querySelector('footer') || document.body).append(settings);
  document.body.append(panel); panel.hidden=choice==='yes'||choice==='no';
  start();
  document.addEventListener('click',event=>{
    if (choice!=='yes'||!started) return;
    const a=event.target.closest?.('a[href]'); if(!a)return;
    let u; try{u=new URL(a.href);}catch{return;}
    const h=u.hostname.toLowerCase();
    let store='';
    if (/^(www\.)?amazon\.(com|de|fr|it|es|nl|pl|co\.uk|com\.br|ca|com\.au|co\.jp)$/.test(h)) store='amazon';
    else if (/^(www\.)?kobo\.com$/.test(h)) store='kobo';
    else if(h==='play.google.com'&&u.pathname.startsWith('/store/books')) store='google_play_books';
    else if(h==='books.apple.com') store='apple_books';
    else if(h==='author.today') store='author_today';
    if(store) window.gtag('event','dominus_store_click',{store,book_language:lang,store_host:h});
  });
})();
