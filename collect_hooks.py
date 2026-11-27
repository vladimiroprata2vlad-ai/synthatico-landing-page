import time
import re
from urllib.parse import urljoin, urlparse
from playwright.sync_api import sync_playwright
import urllib.request

SITEMAP = "https://viralhooks.org/sitemap.xml"
OUT = "hooks_urls.txt"

# Get hook listing pages from sitemap
xml = urllib.request.urlopen(SITEMAP).read().decode()
locs = re.findall(r'<loc>(.*?)</loc>', xml)
pages = [u for u in locs if '/hooks/' in u]

urls = set()

with sync_playwright() as p:
    browser = p.chromium.launch(channel="chrome", headless=True)
    for i, page_url in enumerate(pages, 1):
        try:
            page = browser.new_page()
            page.goto(page_url, wait_until="domcontentloaded", timeout=60000)
            time.sleep(3)
            # scroll to load
            for _ in range(8):
                page.mouse.wheel(0, 3000)
                time.sleep(1)
            # collect
            for v in page.query_selector_all("video"):
                src = v.get_attribute("src")
                if src:
                    urls.add(urljoin(page_url, src))
                for s in v.query_selector_all("source"):
                    ss = s.get_attribute("src")
                    if ss:
                        urls.add(urljoin(page_url, ss))
            html = page.content()
            for m in re.findall(r'https?://[^"\']+?\.(?:mp4|webm|mov|m3u8)(?:\?[^\"]*)?', html):
                urls.add(m)
            # absolutize relative
            urls = {urljoin(page_url, u) for u in urls}
            page.close()
            print(f"[{i}/{len(pages)}] {page_url} -> total {len(urls)}")
        except Exception as e:
            print(f"[{i}/{len(pages)}] ERRO {page_url}: {e}")
    browser.close()

with open(OUT, "w", encoding="utf-8") as f:
    for u in sorted(urls):
        f.write(u + "\n")

print(f"TOTAL: {len(urls)} URLs salvas em {OUT}")
PY