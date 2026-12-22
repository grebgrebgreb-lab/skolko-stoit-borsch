"""Раздаёт только папку web/: без листинга каталогов, со сжатием gzip."""
import gzip, http.server, os, sys, mimetypes, functools
ROOT = os.path.realpath(sys.argv[1]); PORT = int(sys.argv[2])
mimetypes.add_type('application/octet-stream', '.bin'); mimetypes.add_type('font/woff2', '.woff2')
COMPRESS = ('.js', '.css', '.html', '.json', '.bin', '.svg')

@functools.lru_cache(maxsize=512)
def load(path, mtime, gz):
    data = open(path, 'rb').read()
    return gzip.compress(data, 6) if gz else data

class H(http.server.BaseHTTPRequestHandler):
    def do_HEAD(self): self.serve(head=True)
    def do_GET(self): self.serve()
    def serve(self, head=False):
        rel = self.path.split('?', 1)[0].split('#', 1)[0]
        rel = '/index.html' if rel == '/' else rel
        from urllib.parse import unquote
        path = os.path.realpath(os.path.join(ROOT, unquote(rel).lstrip('/')))
        if not path.startswith(ROOT + os.sep) or not os.path.isfile(path) or '/.' in rel:
            self.send_error(404); return
        gz = path.endswith(COMPRESS) and 'gzip' in self.headers.get('Accept-Encoding', '')
        body = load(path, os.path.getmtime(path), gz)
        self.send_response(200)
        self.send_header('Content-Type', mimetypes.guess_type(path)[0] or 'application/octet-stream')
        if gz: self.send_header('Content-Encoding', 'gzip')
        self.send_header('Vary', 'Accept-Encoding')
        self.send_header('Cache-Control', 'no-cache' if path.endswith(('.html', '.js', '.css', '.json')) else 'public, max-age=3600')
        self.send_header('Content-Length', str(len(body)))
        self.end_headers()
        if not head: self.wfile.write(body)
    def log_message(self, *a): pass

http.server.ThreadingHTTPServer(('0.0.0.0', PORT), H).serve_forever()
