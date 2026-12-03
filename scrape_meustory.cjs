const puppeteer = require('puppeteer');

(async () => {
  const browser = await puppeteer.launch({
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  });
  
  const page = await browser.newPage();
  
  const videoUrls = new Set();
  
  page.on('response', async (response) => {
    const url = response.url();
    if (url.includes('.mp4') || url.includes('.webm') || url.includes('.mov')) {
      videoUrls.add(url);
      console.log('VIDEO:', url);
    }
  });
  
  await page.goto('https://www.meustory.com/ganchos-virais', {
    waitUntil: 'networkidle2',
    timeout: 60000
  });
  
  await new Promise(r => setTimeout(r, 5000));
  
  for (let i = 0; i < 5; i++) {
    await page.evaluate(() => {
      window.scrollBy(0, window.innerHeight);
    });
    await new Promise(r => setTimeout(r, 2000));
  }
  
  const pageContent = await page.content();
  const mp4Matches = pageContent.match(/https?:[^"'\s]+\.mp4/g) || [];
  mp4Matches.forEach(url => videoUrls.add(url));
  
  console.log('\n=== ALL VIDEO URLs ===');
  const sorted = Array.from(videoUrls).sort();
  sorted.forEach(url => console.log(url));
  console.log(`\nTotal: ${sorted.length} videos`);
  
  await browser.close();
  
  const fs = require('fs');
  fs.writeFileSync('meustory_urls.txt', sorted.join('\n') + '\n');
  console.log('Saved to meustory_urls.txt');
})();
