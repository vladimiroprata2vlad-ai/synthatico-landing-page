import http.server, threading, time, os

os.chdir(os.path.dirname(os.path.abspath(__file__)))
srv = http.server.HTTPServer(("127.0.0.1", 0), http.server.SimpleHTTPRequestHandler)
port = srv.server_address[1]
with open("port.txt", "w", encoding="utf-8") as f:
    f.write(str(port))
t = threading.Thread(target=srv.serve_forever, daemon=True)
t.start()
time.sleep(99999)
