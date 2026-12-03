import urllib.request, re, base64, io

html = urllib.request.urlopen("http://127.0.0.1:4963/index.html.html#contato").read().decode("utf-8", "replace")

contact = re.search(r'<section class="contact".*?</section>', html, re.S)
print("FOUND_SECTION:", bool(contact))
print(contact.group(0)[:400] if contact else "NO_SECTION")

# Insere marker CSS para destacar a seccao de contacto no screenshot remoto
css = """
<style>
.contact { outline: 6px solid rgba(255,0,0,0.9); background: rgba(255,255,0,0.25); }
.contact * { outline: 1px dashed rgba(255,0,0,0.6); }
</style>
"""
html2 = html.replace("</head>", css + "</head>")
open("contact_marked.html", "w", encoding="utf-8").write(html2)
print("WROTE contact_marked.html")
