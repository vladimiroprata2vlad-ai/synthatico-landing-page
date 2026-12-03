const puppeteer = require('puppeteer');

(async () => {
  const browser = await puppeteer.launch({
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  });
  
  const page = await browser.newPage();
  
  const videoUrls = new Set();
  const seen = new Set();
  
  page.on('response', async (response) => {
    const url = response.url();
    if ((url.includes('.mp4') || url.includes('.webm') || url.includes('.mov')) && !seen.has(url)) {
      seen.add(url);
      videoUrls.add(url);
      const size = response.headers()['content-length'] || '?';
      console.log(`VIDEO: ${url} (${size})`);
    }
  });
  
  await page.goto('https://www.meustory.com/ganchos-virais', {
    waitUntil: 'domcontentloaded',
    timeout: 30000
  });
  
  await new Promise(r => setTimeout(r, 10000));
  
  // Scroll heavily to load everything
  for (let i = 0; i < 12; i++) {
    await page.evaluate(() => {
      window.scrollBy(0, window.innerHeight * 2);
    });
    await new Promise(r => setTimeout(r, 2000));
  }
  
  // Extract from page content too
  const pageContent = await page.content();
  const mp4Matches = pageContent.match(/https?:[^"'\s]+\.mp4/g) || [];
  mp4Matches.forEach(url => {
    const clean = url.replace(/\\/g, '');
    if (!videoUrls.has(clean)) {
      videoUrls.add(clean);
      console.log(`HTML-EXTRACT: ${clean}`);
    }
  });
  
  console.log('\n=== ALL VIDEO URLs ===');
  const sorted = Array.from(videoUrls).sort();
  sorted.forEach(url => console.log(url));
  console.log(`\nTotal: ${sorted.length} videos`);
  
  await browser.close();
  
  const fs = require('fs');
  fs.writeFileSync('meustory_urls2.txt', sorted.join('\n') + '\n');
  console.log('Saved to meustory_urls2.txt');
})();
