// Real Chromium, real repository HTML, all outside requests blocked.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const root=path.resolve(__dirname,'..');
const pages=[
 ['index.html','en','The second click'],
 ['schism-reader-pilot.html','en','The second click'],
 ['dominus-band1-de.html','de','Das zweite Klicken'],
 ['dominus-volume1-fr.html','fr','Le second déclic'],
 ['dominus-volume1-it.html','it','Il secondo scatto'],
 ['dominus-volumen1-es.html','es','El segundo chasquido'],
 ['dominus-deel1-nl.html','nl','De tweede klik'],
 ['dominus-tom1-pl.html','pl','Drugie kliknięcie'],
 ['dominus-volume1-pt-br.html','pt-BR','O segundo clique']
];
const labels={en:['Analytics settings','Allow','Decline'],de:['Analyse-Einstellungen','Erlauben','Ablehnen'],fr:['Paramètres statistiques','Autoriser','Refuser'],it:['Impostazioni statistiche','Consenti','Rifiuta'],es:['Ajustes de analítica','Permitir','Rechazar'],nl:['Analyse-instellingen','Toestaan','Weigeren'],pl:['Ustawienia analityki','Zezwól','Odrzuć'],'pt-BR':['Configurações de análise','Permitir','Recusar']};
const reading=page=>page.evaluate(()=>Array.from(window.dataLayer||[]).filter(e=>e[0]==='event'&&String(e[1]).startsWith('dominus_sample_')).map(e=>[e[1],e[2].book_language]));
const scroll=async(page,key)=>{await page.evaluate(key=>window[key].scrollIntoView({block:'center',behavior:'instant'}),key);await page.waitForTimeout(300)};
const click=(page,label)=>page.getByRole('button',{name:label,exact:true}).click();
async function setup(context,file,opening){
 const page=await context.newPage();
 await page.goto('https://dominusbooks.com/'+file,{waitUntil:'domcontentloaded'});
 await page.evaluate(()=>localStorage.removeItem('dominus_ga4_consent_v1'));
 await page.reload({waitUntil:'domcontentloaded'});
 const first=await page.evaluate(()=>{
  const reader=document.querySelector('[data-reading]')||document.querySelector('.preview-sample .chapter-text')||document.querySelector('#sample .reader');
  const p=Array.from(reader.querySelectorAll('p:not(.dateline):not(.eyebrow):not(.fine):not(.log)'));
  window.qaFirst=p[0];window.qaLast=reader.querySelector('[data-end]')||p.at(-1);
  return window.qaFirst.textContent.trim();
 });
 assert(first.startsWith(opening),file+' wrong prose start: '+first.slice(0,100));
 assert(await page.evaluate(()=>window.dominusAnalyticsLoaded),file+' analytics script absent');
 return page;
}
(async()=>{
 const browser=await chromium.launch({headless:true});
 try {
 for(const width of [390,1280]){
  const context=await browser.newContext({viewport:{width,height:844},serviceWorkers:'block'});
  await context.route('**/*',async route=>{
   const url=new URL(route.request().url());
   if(url.hostname!=='dominusbooks.com')return route.abort();
   const target=path.resolve(root,'.'+decodeURIComponent(url.pathname));
   if(!target.startsWith(root+path.sep)||!fs.existsSync(target)||!fs.statSync(target).isFile())return route.abort();
   return route.fulfill({path:target});
  });
  for(const [file,lang,opening] of pages){
   const page=await setup(context,file,opening);
   const [settings,allow,deny]=labels[lang];
   // An undecided visitor sees a non-blocking, equally styled choice before main.
   const initial=await page.evaluate(()=>{
    const panel=document.querySelector('#dominus-ga-panel'), main=document.querySelector('main');
    const buttons=Array.from(panel.querySelectorAll('button'));
    const styles=buttons.map(b=>{const r=b.getBoundingClientRect(),s=getComputedStyle(b);return {height:r.height,width:r.width,background:s.backgroundColor,color:s.color,border:s.borderColor}});
    const visible=!panel.hidden, shownWidth=document.documentElement.scrollWidth, rect=panel.getBoundingClientRect();
    const gaTag=!!document.querySelector('script[src*="googletagmanager.com/gtag/js"]');
    panel.hidden=true;const originalWidth=document.documentElement.scrollWidth;panel.hidden=!visible;
    return {visible,beforeMain:main&&panel.nextElementSibling===main,styles,shownWidth,originalWidth,viewport:innerWidth,overflow:shownWidth>Math.max(innerWidth+3,originalWidth+3)||rect.left<0||rect.right>innerWidth+3,gaTag};
   });
   assert(initial.visible&&initial.beforeMain&&!initial.overflow&&!initial.gaTag,file+' consent placement or pre-consent tag '+JSON.stringify(initial));
   assert.equal(initial.styles.length,2);
   assert(initial.styles.every(b=>b.height>=44&&b.width>=44),file+' consent hit area');
   for(const key of ['background','color','border'])assert.equal(initial.styles[0][key],initial.styles[1][key],file+' visual preference');

   await scroll(page,'qaFirst');await scroll(page,'qaLast');
   assert.deepEqual(await reading(page),[]);
   // A real retailer href must not emit anything before consent. Use a blocked navigation.
   const retail=await page.locator('a[href*="amazon."],a[href*="play.google.com/store/books"],a[href*="bol.com/"][href*="/p/"]').first().getAttribute('href');
   const retailerEvent=()=>page.evaluate(()=>Array.from(window.dataLayer||[]).filter(e=>e[0]==='event'&&['dominus_amazon_click','dominus_store_click','dominus_preview_click'].includes(e[1])));
   const clickRetail=()=>page.evaluate(href=>{const a=Array.from(document.querySelectorAll('a[href]')).find(el=>el.getAttribute('href')===href);a.addEventListener('click',e=>e.preventDefault(),{once:true});a.click();},retail);
   await clickRetail();assert.equal((await retailerEvent()).length,0);
   // Denial then allow, while no reading has been measured.
   await click(page,deny);
   assert(await page.locator('#dominus-ga-panel').isHidden());
   assert.equal(await page.locator('script[src*="googletagmanager.com/gtag/js"]').count(),0);
   await scroll(page,'qaFirst');assert.deepEqual(await reading(page),[]);
   await click(page,settings);await click(page,allow);
   await clickRetail();assert.equal((await retailerEvent()).length,1,file+' retailer event after consent');
   await scroll(page,'qaFirst');
   await page.waitForFunction(()=>Array.from(window.dataLayer||[]).some(e=>e[0]==='event'&&e[1]==='dominus_sample_visible'));
   await scroll(page,'qaLast');
   await page.waitForFunction(()=>Array.from(window.dataLayer||[]).some(e=>e[0]==='event'&&e[1]==='dominus_sample_end_visible'));
   await scroll(page,'qaFirst');await scroll(page,'qaLast');
   assert.deepEqual(await reading(page),[['dominus_sample_visible',lang],['dominus_sample_end_visible',lang]]);
   // Revoke and re-enable on the same page: no duplicate events.
   await click(page,settings);await click(page,deny);await clickRetail();assert.equal((await retailerEvent()).length,1,file+' retailer event after revocation');await scroll(page,'qaFirst');
   await click(page,settings);await click(page,allow);await scroll(page,'qaLast');
   assert.equal((await reading(page)).length,2);
   // Remember a declined choice after navigation; offer settings for later changes.
   await click(page,settings);await click(page,deny);
   await page.reload({waitUntil:'domcontentloaded'});
   assert(await page.locator('#dominus-ga-panel').isHidden());
   assert.equal(await page.locator('script[src*="googletagmanager.com/gtag/js"]').count(),0);
   assert(await page.getByRole('button',{name:settings,exact:true}).isVisible());
   console.log('PASS',width,file,lang);
   await page.close();
  }
  // The Russian edition links to an external reading platform; test its localized choice separately.
  const ru=await context.newPage();
  await ru.goto('https://dominusbooks.com/dominus-kniga1-ru.html',{waitUntil:'domcontentloaded'});
  await ru.evaluate(()=>localStorage.removeItem('dominus_ga4_consent_v1'));
  await ru.reload({waitUntil:'domcontentloaded'});
  assert(await ru.getByRole('button',{name:'Разрешить',exact:true}).isVisible());
  assert(await ru.getByRole('button',{name:'Отклонить',exact:true}).isVisible());
  await click(ru,'Отклонить');
  assert.equal(await ru.locator('script[src*="googletagmanager.com/gtag/js"]').count(),0);
  assert(await ru.getByRole('button',{name:'Настройки аналитики',exact:true}).isVisible());
  await ru.close();

  // QA mode must load GA4 only after consent, send one marked debug event,
  // retain UTM values, and suppress normal page_view/funnel events.
  const qa=await context.newPage();
  await qa.goto('https://dominusbooks.com/?qa=1&utm_source=jarvis&utm_medium=qa&utm_campaign=ga4_validation',{waitUntil:'domcontentloaded'});
  await qa.evaluate(()=>localStorage.removeItem('dominus_ga4_consent_v1'));
  await qa.reload({waitUntil:'domcontentloaded'});
  assert(await qa.locator('#dominus-ga-panel').isVisible(),'QA mode must still present consent');
  assert.equal(await qa.locator('script[src*="googletagmanager.com/gtag/js"]').count(),0,'QA must not load GA4 before consent');
  await click(qa,'Allow');
  await qa.waitForFunction(()=>Array.from(window.dataLayer||[]).some(e=>e[0]==='event'&&e[1]==='dominus_qa_test'));
  const qaState=await qa.evaluate(()=>{
    const entries=Array.from(window.dataLayer||[]);
    const config=entries.find(e=>e[0]==='config'&&e[1]==='G-21H8XM80CX');
    const event=entries.find(e=>e[0]==='event'&&e[1]==='dominus_qa_test');
    return {config:config&&config[2],event:event&&event[2],events:entries.filter(e=>e[0]==='event').map(e=>e[1])};
  });
  assert.equal(qaState.config.send_page_view,false,'QA must suppress normal page_view');
  assert.equal(qaState.config.debug_mode,true,'QA must enable GA4 DebugView');
  assert.equal(qaState.event.qa_mode,true);
  assert.equal(qaState.event.utm_source,'jarvis');
  assert.equal(qaState.event.utm_medium,'qa');
  assert.equal(qaState.event.utm_campaign,'ga4_validation');
  assert.deepEqual(qaState.events,['dominus_qa_test'],'QA must suppress normal funnel events');
  assert.equal(await qa.locator('script[src*="googletagmanager.com/gtag/js"]').count(),1,'GA4 tag must load after consent');
  console.log('PASS',width,'isolated GA4 QA mode');
  await qa.close();
  await context.close();
 }
 } finally {await browser.close()}
})().catch(error=>{console.error(error);process.exit(1)});
