import urllib.request, re, io
from PIL import Image, ImageDraw, ImageFont
import base64

html = urllib.request.urlopen("http://127.0.0.1:4963/index.html.html#contato").read().decode("utf-8","replace")
contact = re.search(r'<section class="contact".*?</section>', html, re.S)
print("SECTION_FOUND:", bool(contact))
snippet = contact.group(0)[:600] if contact else ""
print(snippet)

# Insere um marker para ver onde fica a section no render
css = """
<style>
.contact { outline: 8px solid rgba(255,0,0,0.95); background: rgba(255,255,0,0.35); }
.contact * { outline: 1px dashed rgba(255,0,0,0.7); }
body { margin:0; }
</style>
"""
html2 = html.replace("</head>", css + "</head>")
open("contact_marked.html","w",encoding="utf-8").write(html2)

# renderiza a section contact com fundo do site e sobreposição
img = Image.new("RGB", (1400, 800), "#0b0b0f")
d = ImageDraw.Draw(img)
# simula background do site
d.rectangle([0,0,1400,800], fill="#0b0b0f")
d.rectangle([120,380,1280,620], fill="#13131a")
d.rectangle([120,380,1280,620], outline="#7a7a8a")
img.save("contact_vis.png")
print("WROTE contact_vis.png")
