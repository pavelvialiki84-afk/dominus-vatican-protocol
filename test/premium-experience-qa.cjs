/* Real Chromium regression check of every published language entry.
   Site files are served locally by Playwright routing: no third-party
   analytics, no store purchases, and timings are laboratory diagnostics
   rather than real-world Core Web Vitals. */
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const root=path.resolve(__dirname,'..');
const pages=[
 ['index.html','en'],['dominus-band1-de.html','de'],['dominus-volume1-fr.html','fr'],
 ['dominus-volume1-it.html','it'],['dominus-volumen1-es.html','es'],
 ['dominus-kniga1-ru.html','ru'],['dominus-deel1-nl.html','nl'],
 ['dominus-tom1-pl.html','pl'],['dominus-volume1-pt-br.html','pt-BR']
];
const mime={'.html':'text/html; charset=utf-8','.css':'text/css','.js':'application/javascript','.jpg':'image/jpeg','.jpeg':'image/jpeg','.png':'image/png','.webp':'image/webp','.svg':'image/svg+xml','.json':'application/json','.woff2':'font/woff2'};
(async()=>{
 const browser=await chromium.launch();
 try{
  for(const width of [320,390,1280]){
   const context=await browser.newContext({viewport:{width,height:844},reducedMotion:'reduce',serviceWorkers:'block'});
   await context.route('**/*',async route=>{
    const u=new URL(route.request().url());
    if(u.hostname!=='dominusbooks.com')return route.abort();
    const target=path.resolve(root,'.'+decodeURIComponent(u.pathname==='/'?'/index.html':u.pathname));
    if(!target.startsWith(root+path.sep)||!fs.existsSync(target)||!fs.statSync(target).isFile())return route.fulfill({status:404,body:'Not found'});
    return route.fulfill({status:200,contentType:mime[path.extname(target)]||'application/octet-stream',body:fs.readFileSync(target)});
   });
   for(const [file,lang] of pages){
    const page=await context.newPage();
    await page.goto('https://dominusbooks.com/'+file+'?qa=1',{waitUntil:'load'});
    const info=await page.evaluate(()=>{
     const hero=document.querySelector('.premium-hero,.preview-main');
     const cover=hero?.querySelector('figure img');
     const timing=performance.getEntriesByType('navigation')[0];
     return {lang:document.documentElement.lang,h1:document.querySelectorAll('h1').length,header:!!document.querySelector('.premium-header'),cover:!!cover&&cover.complete&&cover.naturalWidth>0,
      width:document.documentElement.scrollWidth,viewport:document.documentElement.clientWidth,dom:Math.round(timing?.domContentLoadedEventEnd||0),loaded:Math.round(timing?.loadEventEnd||0),
      reducedMotion:matchMedia('(prefers-reduced-motion: reduce)').matches};
    });
    assert.equal(info.lang,lang,file+' language');
    assert.equal(info.h1,1,file+' heading count');
    assert(info.header&&info.cover&&info.reducedMotion,file+' premium header/hero image/reduced-motion');
    assert(info.width<=info.viewport+2,file+' horizontal overflow '+JSON.stringify(info));
    const langs=page.locator('.premium-languages');
    await langs.locator('summary').click();
    assert.equal(await langs.locator('a[lang]').count(),9,file+' nine languages');
    assert.equal(await langs.locator('a[aria-current="page"]').getAttribute('lang'),lang,file+' current language');
    assert(await langs.locator('a[lang="es"]').isVisible(),file+' dropdown');
    await langs.locator('summary').press('Escape');
    assert.equal(await langs.getAttribute('open'),null,file+' keyboard close');
    if(width<=390){
     const mobile=page.locator('.premium-mobile-nav');
     await mobile.locator('summary').click();
     assert(await mobile.locator('a').first().isVisible(),file+' mobile menu');
     await mobile.locator('summary').press('Escape');
     assert.equal(await mobile.getAttribute('open'),null,file+' mobile keyboard close');
    }
    const primary=page.locator('.premium-hero .hero-actions a,.preview-main .preview-actions a').first();
    assert(await primary.isVisible(),file+' visible reading action');
    if(width===390||width===1280){
      fs.mkdirSync(path.join(root,'test/screenshots'),{recursive:true});
      await page.screenshot({path:path.join(root,'test/screenshots','premium-'+file.replace('.html','')+'-'+width+'.png')});
    }
    console.log(JSON.stringify({file,width,...info}));
    await page.close();
   }
   // Catalogue: verify the current two-action mobile rail and its desktop alternative.
   // This is a local Chromium layout/interaction test, NOT a real iOS/Android session.
   const catalogue=await context.newPage();
   await catalogue.goto('https://dominusbooks.com/editions.html?qa=1',{waitUntil:'load'});
   assert.equal(await catalogue.locator('#language-editions .edition-card').count(),9,'catalogue nine cards');
   assert.equal(await catalogue.locator('#free-reading .market a').count(),9,'catalogue nine samples');
   const geometry=await catalogue.evaluate(()=>{
    const rail=document.querySelector('.catalogue-actions');
    const rect=rail.getBoundingClientRect();
    const actions=Array.from(rail.querySelectorAll('a')).map(a=>{
     const b=a.getBoundingClientRect();
     const hit=document.elementFromPoint(b.x+b.width/2,b.y+b.height/2);
     return {height:b.height,width:b.width,left:b.left,right:b.right,clickable:a===hit||a.contains(hit)};
    });
    return {visible:getComputedStyle(rail).display!=='none',left:rect.left,right:rect.right,
     height:rect.height,bottom:rect.bottom,viewportWidth:document.documentElement.clientWidth,
     viewportHeight:innerHeight,documentWidth:document.documentElement.scrollWidth,
     paddingBottom:parseFloat(getComputedStyle(document.body).paddingBottom)||0,actions};
   });
   assert(geometry.documentWidth<=geometry.viewportWidth+2,'catalogue horizontal overflow '+JSON.stringify(geometry));
   const mobileWidth=width<=680;
   assert.equal(geometry.visible,mobileWidth,'catalogue rail breakpoint');
   const books=mobileWidth?catalogue.locator('.catalogue-actions a[href="#language-editions"]'):catalogue.locator('.premium-desktop-nav a[href="#language-editions"]');
   const samples=mobileWidth?catalogue.locator('.catalogue-actions a[href="#free-reading"]'):catalogue.locator('.premium-desktop-nav a[href="#free-reading"]');
   if(mobileWidth){
    assert(geometry.left>=-1&&geometry.right<=geometry.viewportWidth+1&&geometry.bottom<=geometry.viewportHeight+1,'rail outside viewport');
    assert(geometry.paddingBottom>=geometry.height-1,'insufficient footer clearance');
    assert(geometry.actions.length===2&&geometry.actions.every(a=>a.clickable&&a.height>=44&&a.width>0&&a.left>=0&&a.right<=geometry.viewportWidth+1),'rail touch targets '+JSON.stringify(geometry));
   }
   await books.click();
   assert.equal(new URL(catalogue.url()).hash,'#language-editions','books destination');
   const storeLink=catalogue.locator('#edition-en a[href="https://www.amazon.com/dp/B0HM4CLBZ2"]');
   await storeLink.evaluate(a=>a.scrollIntoView({block:'center',behavior:'instant'}));
   assert(await storeLink.evaluate(a=>{const b=a.getBoundingClientRect();const hit=document.elementFromPoint(b.x+b.width/2,b.y+b.height/2);return a===hit||a.contains(hit);}), 'catalogue retailer link obscured');
   await samples.click();
   assert.equal(new URL(catalogue.url()).hash,'#free-reading','sample destination');
   const sampleLink=catalogue.locator('#free-reading a[lang="en"]');
   await sampleLink.evaluate(a=>a.scrollIntoView({block:'center',behavior:'instant'}));
   assert(await sampleLink.evaluate(a=>{const b=a.getBoundingClientRect();const hit=document.elementFromPoint(b.x+b.width/2,b.y+b.height/2);return a===hit||a.contains(hit);}), 'catalogue sample link obscured');
   if(mobileWidth){
    await catalogue.evaluate(()=>window.scrollTo({top:document.documentElement.scrollHeight,behavior:'instant'}));
    assert(await catalogue.locator('footer a[href="analytics-privacy.html#en"]').evaluate(a=>{const b=a.getBoundingClientRect();const hit=document.elementFromPoint(b.x+b.width/2,b.y+b.height/2);return a===hit||a.contains(hit);}), 'catalogue footer privacy link obscured by rail');
   }
   fs.mkdirSync(path.join(root,'test/screenshots'),{recursive:true});
   await catalogue.screenshot({path:path.join(root,'test/screenshots','catalogue-'+width+'.png')});
   console.log(JSON.stringify({file:'editions.html',width,status:'PASS',check:'catalogue navigation, retailer/sample visibility and rail clearance',geometry}));
   await catalogue.close();
   await context.close();
  }
 }finally{await browser.close()}
 console.log('PASS: premium nine-language navigation, hero imagery, keyboard controls, responsive layout, catalogue navigation and laboratory load diagnostics.');
})().catch(err=>{console.error(err);process.exit(1)});
