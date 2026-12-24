const assert = require('node:assert/strict');
module.exports = async function checkLaunchRoutes(b, base) {
 const origin=new URL(base).origin;
 const languages=[
  ['pl','dominus-tom1-pl.html','Schizma','Polskie wydanie ukazało się w Google Play Books.','edition-pl','https://play.google.com/store/books/details?id=klg8EgAAQBAJ&gl=PL&hl=pl'],
  ['pt-BR','dominus-volume1-pt-br.html','Cisma','Disponível no Google Play Books no Brasil.','edition-pt-br','https://play.google.com/store/books/details?id=A34-EgAAQBAJ&gl=BR&hl=pt-BR'],
 ];
 let n=0;
 const catalog=await b.newPage();
 await catalog.goto(origin+'/editions.html#free-reading');
 const readerLinks=["schism-reader-pilot.html#sample","dominus-band1-de.html#sample","dominus-volume1-fr.html#sample","dominus-volume1-it.html#sample","dominus-volumen1-es.html#sample","https://author.today/reader/656684/6287019","dominus-deel1-nl.html#sample","dominus-tom1-pl.html#rozdzial-1","dominus-volume1-pt-br.html#capitulo-1"];
 assert.deepEqual(await catalog.locator('#free-reading a').evaluateAll(a=>a.map(x=>x.getAttribute('href'))),readerLinks);
 for (const [file, link] of [['dominus-volume1-it.html',readerLinks[3]],['dominus-volumen1-es.html',readerLinks[4]]]) {
  const page=await catalog.goto(origin+'/'+file);
  assert.equal(page.status(),200);
  assert.equal(link,file+'#sample');
  assert.equal(await catalog.locator('.premium-hero .hero-actions a[href="#sample"]').count(),1);
  assert.equal(await catalog.locator('#sample [data-reading]').count(),1);
 }
 await catalog.close();
 for(const width of [320,375,430,768,1024,1440]) {
  const page=await b.newPage({viewport:{width,height:900},reducedMotion:'reduce'});
  for(const [lang,filename,title,status,editionId,retailer] of languages) {
    for(const entry of ['/#coming-soon','/editions.html#'+editionId]) {
      const response=await page.goto(origin+entry);
      // A same-document fragment navigation legitimately has no HTTP response.
      if(response) assert.equal(response.status(),200);
      assert.equal(page.url(),origin+entry);
      const entrySection=page.locator(entry.slice(entry.indexOf('#')));
      await entrySection.locator('a[href="'+filename+'"]').click();
      await page.waitForURL(origin+'/'+filename);
      assert.equal(await page.locator('html').getAttribute('lang'),lang);
      assert.equal(await page.getByRole('heading',{level:1}).textContent(), title);
      assert.ok((await page.locator('.preview-status').textContent()).startsWith(status));
      assert.equal(await page.locator('link[rel=canonical]').getAttribute('href'),'https://dominusbooks.com/'+filename);
      const clubCard = 'assets/schizma-karta-klubu-ksiazki-pl.pdf';
      const allowedDownloads = lang === 'pl' ? [clubCard] : [];
      const downloads = await page.locator('a[download]').evaluateAll(links => links.map(link => link.getAttribute('href')));
      assert.deepEqual(downloads, allowedDownloads, filename+' downloadable resources');
      const linkedFiles = await page.locator('a[href]').evaluateAll(links => links.map(link => link.getAttribute('href')));
      const manuscripts = linkedFiles.filter(href => !allowedDownloads.includes(href) && /\.(?:pdf|epub|mobi|azw3?|docx?|zip)(?:[?#]|$)/i.test(href));
      assert.deepEqual(manuscripts, [], filename+' links to gated book files');
      const retailers = linkedFiles.filter(href => {
        const url = new URL(href, origin);
        return /(?:^|\.)(?:amazon\.[a-z.]+|amzn\.to|kobo\.com|empik\.com|bol\.com)$/.test(url.hostname)
          || (url.hostname === 'play.google.com' && url.pathname.startsWith('/store/books'))
          || url.hostname === 'books.apple.com';
      });
      assert.deepEqual([...new Set(retailers)], [retailer], filename+' retailer and market');
      const buyLink = page.locator('.preview-actions a[href^="https://play.google.com/store/books/"]');
      assert.equal(await buyLink.getAttribute('href'), retailer);
      const sampleId = lang === 'pl' ? 'rozdzial-1' : 'capitulo-1';
      await page.locator('.preview-actions a[href="#'+sampleId+'"]').click();
      await page.waitForURL(origin+'/'+filename+'#'+sampleId);
      assert.ok(await page.locator('#'+sampleId).isVisible(), filename+' chapter sample');
      if (allowedDownloads.length) {
        const pdf = await page.request.get(new URL(clubCard, page.url()).href);
        assert.equal(pdf.status(), 200);
        assert.ok(/^application\/pdf(?:;|$)/i.test(pdf.headers()['content-type'] || ''));
        assert.equal((await pdf.body()).subarray(0, 5).toString('ascii'), '%PDF-');
      }
      assert.ok(await page.locator('img').evaluate(async img=>{await img.decode(); return img.naturalWidth>0}));
      await page.locator('.premium-languages summary').click();
      const geometry = await page.evaluate(() => ({
        width: innerWidth, scroll: document.documentElement.scrollWidth,
        nav: [...document.querySelectorAll('.premium-languages a[lang]')].map(a => {
          const r = a.getBoundingClientRect();
          return {lang: a.lang, left: r.left, right: r.right, width: r.width, height: r.height};
        })
      }));
      assert.ok(geometry.scroll <= geometry.width,
        filename+' horizontal overflow at '+width+'px (document '+geometry.scroll+'px)');
      assert.ok(geometry.nav.length >= 2, filename+' missing language navigation');
      for (const link of geometry.nav) {
        assert.ok(link.left >= -1 && link.right <= geometry.width + 1 &&
          link.width >= 43.5 && link.height >= 43.5,
          filename+' language link '+link.lang+' does not fit at '+width+'px: '+JSON.stringify(link));
      }
      assert.equal(await page.locator('.premium-languages a[aria-current=page]').getAttribute('lang'),lang);
      await page.locator('.premium-languages summary').press('Escape');
      assert.equal(await page.locator('.premium-languages').getAttribute('open'),null);
      await page.locator('.preview-actions a[href^="editions.html"]').click();
      await page.waitForURL(origin+'/editions.html#language-editions');
      assert.ok(await page.locator('#language-editions').count());
      n++;
    }
    await page.goto(origin+'/'+filename);
    await page.keyboard.press('Tab');
    assert.equal(await page.locator(':focus').getAttribute('href'),'#preview-main');
    const other=languages.find(l=>l[0]!==lang);
    await page.locator('.premium-languages summary').click();
    await page.locator('.premium-languages a[lang="'+other[0]+'"]').click();
    await page.waitForURL(origin+'/'+other[1]);
  }
  await page.close();
 }
 console.log(n+' route passes across 6 viewports, plus 12 keyboard/switch checks.');
};
