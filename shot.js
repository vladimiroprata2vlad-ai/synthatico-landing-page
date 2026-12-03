const { chromium } = require("playwright");
(async () => {
  const b = await chromium.launch({ args: ["--no-sandbox", "--disable-setuid-sandbox", "--disable-gpu"] });
  const p = await b.newPage();
  await p.setViewport({ width: 1400, height: 900 });
  await p.goto("http://127.0.0.1:4963/index.html.html#contato", { waitUntil: "networkidle", timeout: 20000 });
  await p.screenshot({ path: "contact-full.png", fullPage: true });
  await b.close();
})().catch(e => { console.error(e); process.exit(1); });
