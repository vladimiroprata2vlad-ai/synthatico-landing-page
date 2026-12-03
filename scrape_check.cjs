const puppeteer = require('puppeteer');

(async () => {
  const browser = await puppeteer.launch({
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  });
  
  const page = await browser.newPage();
  const videoUrls = new Set();
  const seen = new Set();
  
  const existing = new Set([
    'Bad-Drop-In.mp4','Cement-Slide.mp4','Coaster-Drop.mp4','Cop-Slide.mp4',
    'Construction-Blast.mp4','Crash-Lift.mp4','Eat-This.mp4','Gingerbread-Fall.mp4',
    'Ice-Slide.mp4','Miss-A-Sound.mp4','Motor-Tree.mp4','Motorcycle-Crash.mp4',
    'Reverse-Kicker.mp4','Speed-Packing.mp4','Soccer-Stand.mp4','Softball-Scream.mp4',
    'Squat-Fail.mp4','Snake-Bite.mp4','Sweet-Shoes.mp4','Tony-Hawk.mp4',
    'Trail-Flipper.mp4','Wall-Climb.mp4','Warrior-Flip.mp4','Wire-Pop.mp4',
    'Baby-Face.mp4','Bye-Ribs.mp4','Cage-Flip.mp4','Chair-Grind.mp4','Shoe-Laces.mp4'
  ]);
  
  page.on('response', async (response) => {
    const url = response.url();
    if (url.includes('.mp4') && !seen.has(url)) {
      seen.add(url);
      const filename = url.split('/').pop();
      if (!existing.has(filename)) {
        videoUrls.add(url);
        console.log('NOVO:', url);
      }
    }
  });
  
  await page.goto('https://www.meustory.com/ganchos-virais', {
    waitUntil: 'domcontentloaded',
    timeout: 30000
  });
  
  await new Promise(r => setTimeout(r, 20000));
  
  for (let i = 0; i < 40; i++) {
    await page.evaluate(() => window.scrollBy(0, window.innerHeight * 3));
    await new Promise(r => setTimeout(r, 3000));
  }
  
  const pageContent = await page.content();
  const mp4Matches = pageContent.match(/https?:[^"'\s]+\.mp4/g) || [];
  mp4Matches.forEach(url => {
    const clean = url.replace(/\\/g, '');
    const filename = clean.split('/').pop();
    if (!existing.has(filename) && !videoUrls.has(clean)) {
      videoUrls.add(clean);
      console.log('HTML:', clean);
    }
  });
  
  console.log('\n=== RESULTADO ===');
  const sorted = Array.from(videoUrls).sort();
  sorted.forEach(url => console.log(url));
  console.log(`Total novo: ${sorted.length}`);
  
  await browser.close();
  
  if (sorted.length > 0) {
    require('fs').writeFileSync('meustory_check.txt', sorted.join('\n') + '\n');
  } else {
    console.log('✅ Tudo capturado. Nenhum vídeo novo na página.');
  }
})();
