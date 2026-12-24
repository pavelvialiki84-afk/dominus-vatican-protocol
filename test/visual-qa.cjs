(async()=>{const { chromium } = require('playwright');
const pages = ['index.html','dominus-band1-de.html','dominus-volume1-fr.html'];
const widths = [320,375,430,768,1024,1440];
const base='http://127.0.0.1:8765/';
const browser=await chromium.launch({headless:true,args:['--no-sandbox']});
let failures=0;
for(const filename of pages){
  for(const width of widths){
    const page=await browser.newPage({viewport:{width,height:900},deviceScaleFactor:1,reducedMotion:'reduce'});
    const bad=[];
    if(filename==='index.html')await page.addInitScript(()=>{
      const Original=window.Audio;
      window.Audio=function(...args){
        const audio=new Original(...args);
        (window.__testAudioElements ||= []).push(audio);
        audio.play=async()=>{};
        return audio;
      };
    });
    const response=await page.goto(base+filename,{waitUntil:'domcontentloaded',timeout:15000});
    if(!response||response.status()!==200)bad.push('HTTP status is not 200');
    const result=await page.evaluate(async()=>{
      await Promise.all(Array.from(document.querySelectorAll('.gallery img,.world-feature-card img,.story-reel__frame img,.cast-film img,.dossier-portrait img,.book-cover-image')).map(async img=>{img.loading='eager';try{await img.decode();}catch(_e){}}));
      const box=el=>{const b=el.getBoundingClientRect();return {x:b.x,y:b.y,width:b.width,height:b.height,right:b.right,bottom:b.bottom}};
      const select=s=>Array.from(document.querySelectorAll(s)).map(box);
      const images=Array.from(document.querySelectorAll('.gallery img,.story-reel__frame img,.cast-film img,.dossier-portrait img,.book-cover-image'));
      return {viewport:innerWidth,documentWidth:document.documentElement.scrollWidth,gallery:select('.gallery > .visual'),cast:select('.cast-film > figure'),dossiers:select('#characters .character-grid > article'),brokenImages:images.filter(i=>!i.complete||i.naturalWidth===0).map(i=>i.getAttribute('src')),imageSizes:images.map(i=>({src:i.getAttribute('src'),width:i.naturalWidth,height:i.naturalHeight})),bookCover:select('.book-cover-image'),portraitSources:Array.from(document.querySelectorAll('.cast-film img,.dossier-portrait img')).map(i=>i.getAttribute('src')),sceneSources:Array.from(document.querySelectorAll('.gallery > .visual.illustrated img,.world-feature-card img,.story-reel__frame img')).map(i=>i.getAttribute('src')),allBuy:Array.from(document.querySelectorAll('a[href*="amazon."]')).map(a=>a.getAttribute('href')),heroBuy:Array.from(document.querySelectorAll('.premium-hero .hero-actions a')).map(a=>a.getAttribute('href')),printBuy:Array.from(document.querySelectorAll('#edition .market a')).map(a=>a.getAttribute('href')),mobileBuy:document.querySelector('.mobile-buy-link')?.getAttribute('href'),navLanguages:Array.from(document.querySelectorAll('nav.lang a')).map(a=>a.getAttribute('href')),navVisible:Array.from(document.querySelectorAll('nav.toplinks a')).every(a=>getComputedStyle(a).display!=='none'&&a.getBoundingClientRect().height>0),email:!!document.querySelector('a[href="mailto:contact@dominusbooks.com"]'),canonical:document.querySelector('link[rel="canonical"]')?.href,styles: getComputedStyle(document.querySelector('.gallery')).gridTemplateColumns};
    });
    if(result.documentWidth>width+3)bad.push('Horizontal overflow '+result.documentWidth);
    const expectedGalleryCount=filename==='index.html'?3:6;
    if(result.gallery.length!==expectedGalleryCount)bad.push('Expected '+expectedGalleryCount+' gallery items, got '+result.gallery.length);
    const expectedDossierCount=3;
    if(result.cast.length!==0||result.dossiers.length!==expectedDossierCount)bad.push('Unexpected cast strip or dossier count (expected '+expectedDossierCount+', cast '+result.cast.length+', dossier '+result.dossiers.length+')');
    for(const [selector,rects] of [['gallery',result.gallery],['cast',result.cast],['dossiers',result.dossiers]]){
      for(let i=0;i<rects.length;i++){
        let a=rects[i];if(a.width<35||a.height<35)bad.push(selector+' card too small '+i);
        if(a.x< -2||a.right>width+3)bad.push(selector+' item outside screen '+i);
        for(let j=i+1;j<rects.length;j++){
          let b=rects[j],dx=Math.min(a.right,b.right)-Math.max(a.x,b.x),dy=Math.min(a.bottom,b.bottom)-Math.max(a.y,b.y);
          if(dx>2&&dy>2)bad.push(selector+' overlapping cards '+i+'-'+j);
        }
      }
    }
    if(result.heroBuy.length<2)bad.push('Hero missing sample/purchase actions');
    if(filename==='index.html'&&(!result.heroBuy.includes('editions.html#language-editions')||!result.heroBuy.includes('editions.html#free-reading')))bad.push('Home hero sample/catalogue route missing');
    const expectedLanguages=['./','dominus-band1-de.html','dominus-volume1-fr.html','dominus-volume1-it.html','dominus-volumen1-es.html','dominus-kniga1-ru.html','dominus-deel1-nl.html'];
    expectedLanguages.push('dominus-tom1-pl.html','dominus-volume1-pt-br.html');
    if(result.navLanguages.length!==expectedLanguages.length || expectedLanguages.some(h=>!result.navLanguages.includes(h)))bad.push('Language navigation mismatch: '+result.navLanguages.join(','));
    if(!result.canonical?.startsWith('https://dominusbooks.com/'))bad.push('Wrong canonical domain');
    const languageMenu=page.locator('.premium-languages summary');
    if(!await languageMenu.isVisible())bad.push('Language navigation control is hidden');
    else{await languageMenu.click();const choices=await page.locator('nav.lang a').evaluateAll(as=>as.map(a=>{const r=a.getBoundingClientRect();return {width:r.width,height:r.height,left:r.left,right:r.right};}));if(choices.some(r=>r.width<44||r.height<43.5||r.left< -1||r.right>width+1))bad.push('Language navigation has unusable tap targets');await languageMenu.click();}
    if(!result.navVisible)bad.push('Section navigation is hidden');
    if(!result.email)bad.push('Contact email link missing');
    if(filename==='index.html' && !result.allBuy.some(h=>h.includes('amazon.com/dp/B0HM4CLBZ2')))bad.push('English Kindle direct CTA missing from page');
    if(filename==='dominus-band1-de.html' && (!result.heroBuy.includes('#sample')||!result.heroBuy.includes('#edition')||!result.printBuy.some(h=>h.includes('amazon.de/dp/B0HRM5NLBY'))))bad.push('German sample-to-Kindle purchase route missing');
    if(filename==='dominus-band1-de.html' && !result.printBuy?.some(h=>h.includes('amazon.de/dp/B0HRQMHRW4')))bad.push('Published German paperback link missing');
    if(filename==='dominus-band1-de.html' && !result.printBuy?.some(h=>h.includes('amazon.de/dp/B0HRQT4453')))bad.push('Published German hardcover link missing');
    if(filename==='dominus-volume1-fr.html' && (!result.heroBuy.includes('#sample')||!result.heroBuy.includes('#edition')||!result.printBuy.some(h=>h.includes('amazon.fr/dp/B0HRS1TDS6'))))bad.push('French sample-to-Kindle purchase route missing');
    if(filename==='dominus-volume1-fr.html' && !result.printBuy.some(h=>h.includes('amazon.fr/dp/B0HRSBN5VV')))bad.push('Confirmed French paperback direct CTA missing');
    if(width<=680 && !result.mobileBuy)bad.push('Mobile purchase CTA missing');
    const expectedPortraits=['portrait-salvatore-realistic.webp','portrait-rafael-realistic.webp','portrait-luiza-realistic.webp'];
    const actualPortraits=result.portraitSources.map(u=>new URL(u,base).pathname.split('/').pop());
    if(JSON.stringify(actualPortraits)!==JSON.stringify(expectedPortraits))bad.push('Character portrait mismatch: '+actualPortraits.join(','));
    const expectedScenes=['scene-corridor-noir.webp','scene-archive-noir.webp','scene-ai-noir.webp'];
    const actualScenes=result.sceneSources.map(u=>u?.split('/').pop());
    if(JSON.stringify(actualScenes)!==JSON.stringify(expectedScenes))bad.push('Wrong illustrated scene sources: '+actualScenes.join(','));
    if(result.brokenImages.length)bad.push('Missing artwork: '+result.brokenImages.join(','));
    if(filename!=='index.html' && (result.bookCover.length!==1 || Math.abs(result.bookCover[0].width/result.bookCover[0].height-0.625)>.04))bad.push('Book cover is broken, cropped, or missing');
    if(filename==='index.html'){
      const audioBefore=await page.evaluate(()=>window.__testAudioElements?.map(a=>a.getAttribute('src')));
      if(!audioBefore?.length||audioBefore.some(Boolean))bad.push('Soundtrack source assigned before user action');
      const audioControl=page.locator('[data-site-audio]').first();
      await audioControl.click();
      const audioAfter=await page.evaluate(()=>window.__testAudioElements?.map(a=>a.getAttribute('src')));
      if(!audioAfter?.some(src=>src?.endsWith('574154.mp3'))||await audioControl.getAttribute('aria-pressed')!=='true')bad.push('Soundtrack source/pressed state missing after user action');
      const reel=page.locator('#story-scenes');
      const screen=await reel.locator('.story-reel__screen').boundingBox();
      if(!screen||screen.x<0||screen.x+screen.width>width+1||screen.height<300)bad.push('Story reel does not fit its viewport');
      const selected=reel.locator('[data-reel-select]');
      const play=await reel.getByRole('button',{name:'Play automatic scene changes'}).count();
      if(await selected.count()!==3||play!==1)bad.push('Story reel controls missing, or autoplay active in reduced motion');
      else{
        for(let n=0;n<3;n++){
          const control=selected.nth(n), controlBox=await control.boundingBox();
          if(!controlBox||controlBox.height<44||controlBox.width<44)bad.push('Story reel tap target below 44px');
          await control.focus();
          await page.keyboard.press('Enter');
          await page.waitForFunction(i=>document.querySelectorAll('[data-reel-select]')[i].getAttribute('aria-pressed')==='true',n,{timeout:5000});
          const frame=reel.locator('.story-reel__frame.is-active');
          if(await frame.count()!==1 || await frame.getAttribute('aria-hidden')!=='false')bad.push('Story reel selected scene not exposed');
          const animation=await frame.evaluate(e=>[getComputedStyle(e).transitionDuration,getComputedStyle(e.querySelector('img')).animationName]);
          if(animation[0]!=='0s'||animation[1]!=='none')bad.push('Story reel ignores reduced-motion preference');
        }
        const read=reel.getByRole('link',{name:'Read the free excerpt'});
        if(await read.getAttribute('href')!=='schism-reader-pilot.html#sample')bad.push('Story reel link to opening excerpt missing');
      }
    }
    if(width===375||width===1440)await page.screenshot({path:'test/screenshots/'+filename.replace('.html','')+'-'+width+'.png',fullPage:true,timeout:20000});
    console.log(JSON.stringify({page:filename,width,status:bad.length?'FAIL':'PASS',columns:result.styles,galleryCount:result.gallery.length,documentWidth:result.documentWidth,brokenImages:result.brokenImages,issues:bad}));
    failures+=bad.length;
    await page.close();
  }
}
for(const width of widths){
  const page=await browser.newPage({viewport:{width,height:900}});
  try {
    const assert=require('node:assert/strict');
    await page.goto(base+'read.html');
    assert.equal(await page.locator('article[lang]').count(),9);
    await page.locator('article[lang="en"] a[href="schism-reader-pilot.html#sample"]').click({timeout:5000});
    await page.waitForURL('**/schism-reader-pilot.html#sample');
    assert.equal(await page.locator('.reader p').count(),154);
    assert.ok((await page.locator('.reader').innerText()).includes('November 11, 2035'));
    assert.equal(await page.locator('#stores a').count(),2);
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
    assert.ok(await page.locator('img.cover').evaluate(i=>i.complete && i.naturalWidth>0));
    console.log('PASS English excerpt '+width);
  } catch(e){failures++;console.error('Excerpt',width,e.message)} finally {await page.close()}
}
// Check the Italian and Spanish reader journeys in the same visual QA run.
for(const market of [
  {lang:'it',book:'dominus-volume1-it.html',story:'the-lost-protocol-it.html',kindle:'https://www.amazon.it/dp/B0HRS5T51P',paper:'https://www.amazon.it/dp/B0HRSB5M9G',end:'.story-cover',storyBuy:false},
  {lang:'es',book:'dominus-volumen1-es.html',story:'the-lost-protocol-es.html',kindle:'https://www.amazon.es/dp/B0HRSHCBF1',paper:'https://www.amazon.es/dp/B0HRSQV4M6',end:'#cisma',storyBuy:true},
]){
  for(const width of widths){
    const page=await browser.newPage({viewport:{width,height:900},reducedMotion:'reduce'});
    try{
      const assert=(ok,message)=>{if(!ok)throw new Error(message);};
      const checkPage=async()=>{
        assert(await page.locator('html').getAttribute('lang')===market.lang,'incorrect document language');
        assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+3),'horizontal overflow');
      };
      const visibleOffer=async(scope,href)=>{
        const link=scope.locator('a[href="'+href+'"]');
        assert(await link.count()===1&&await link.isVisible(),'missing visible offer '+href);
        const box=await link.boundingBox();
        assert(box&&box.width>0&&box.x>=-2&&box.x+box.width<=width+3,'offer extends beyond viewport '+href);
      };
      const entry=await page.goto(base+market.story,{waitUntil:'domcontentloaded'});
      assert(entry?.status()===200,'story did not load');
      await checkPage();
      const ending=page.locator(market.end).last();
      if(market.storyBuy){
        await visibleOffer(ending,market.kindle);
        await visibleOffer(ending,market.paper);
      }
      const editions=ending.locator('a[href="'+market.book+'#edizioni"]');
      await editions.click({timeout:5000});
      assert(page.url()===base+market.book+'#edizioni','story did not open local editions');
      await checkPage();
      await visibleOffer(page.locator('#edizioni'),market.kindle);
      await visibleOffer(page.locator('#edizioni'),market.paper);
      const cover=page.locator('.local-cover');
      assert(await cover.count()===1&&await cover.evaluate(async img=>{try{img.loading='eager';await img.decode();return img.naturalWidth>0;}catch{return false;}}),'missing edition cover');
      if(width<=680)await visibleOffer(page.locator('.mobile-buy'),market.kindle);
      console.log(JSON.stringify({market:market.lang,width,status:'PASS',check:'story-to-editions'}));
    }catch(error){
      failures++;
      console.error(JSON.stringify({market:market.lang,width,status:'FAIL',check:'story-to-editions',issue:error.message}));
    }finally{await page.close();}
  }
}
try { await require('./launch-language-qa.cjs')(browser, base); }
catch(error) { console.error('Prelaunch route check failed:',error); failures++; }
for(const [file,count,store] of [
 ['dominus-band1-de.html',156,'www.amazon.de'],['dominus-volume1-fr.html',164,'www.amazon.fr'],
 ['dominus-volume1-it.html',158,'www.amazon.it'],['dominus-volumen1-es.html',158,'www.amazon.es'],
 ['dominus-deel1-nl.html',155,'www.bol.com']
]){
 const page=await browser.newPage({reducedMotion:'reduce'});
 try{
  await page.route('https://**/*',route=>route.abort());
  await page.goto(base+file+'#sample',{waitUntil:'domcontentloaded'});
  const section=page.locator('#sample');
  if(await section.locator('[data-reading] p').count()!==count)throw Error('excerpt length');
  if(!await section.locator('a[href^="https://'+store+'/"]').first().isVisible())throw Error('store button');
  for(const width of widths){
   await page.setViewportSize({width,height:900});
   if(!await section.evaluate(el=>el.scrollWidth<=innerWidth+3 && el.querySelector('article').scrollWidth<=el.querySelector('article').clientWidth+3))throw Error('reader overflow '+width);
  }
  console.log('PASS translated excerpt',file);
 }catch(e){failures++;console.error(file,e.message)}finally{await page.close()}
}
await browser.close();
if(failures){console.error('Responsive gallery audit failed, issues: '+failures);process.exit(1);}
console.log('PASS: original layout and reader journeys plus PL/PT-BR routes.');
// Run the current nine-language premium and consent regressions on the same runner.
const {execFileSync}=require('node:child_process');
for(const script of ['premium-experience-qa.cjs','reading-consent-qa.cjs'])execFileSync(process.execPath,[require('node:path').join(__dirname,script)],{stdio:'inherit',timeout:12*60*1000});
})().catch(e=>{console.error(e);process.exit(1)});

