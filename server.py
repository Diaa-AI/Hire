#!/usr/bin/env python3
"""Tiny local server: serves the app and stores all data in data/db.json.

Run:  python3 server.py        (then open http://localhost:8000)
Optional port:  python3 server.py 9000
"""
import json, os, sys, tempfile, threading
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer

ROOT = os.path.dirname(os.path.abspath(__file__))
DB_FILE = os.path.join(ROOT, 'data', 'db.json')
LOCK = threading.Lock()


class Handler(SimpleHTTPRequestHandler):
    def __init__(self, *a, **kw):
        super().__init__(*a, directory=ROOT, **kw)

    def end_headers(self):
        self.send_header('Cache-Control', 'no-store')
        super().end_headers()

    def _json(self, code, obj):
        body = json.dumps(obj).encode()
        self.send_response(code)
        self.send_header('Content-Type', 'application/json')
        self.send_header('Content-Length', str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        if self.path.split('?')[0] == '/api/db':
            with LOCK:
                if not os.path.exists(DB_FILE):
                    return self._json(404, {'error': 'no data yet'})
                with open(DB_FILE, 'rb') as f:
                    raw = f.read()
            self.send_response(200)
            self.send_header('Content-Type', 'application/json')
            self.send_header('Content-Length', str(len(raw)))
            self.end_headers()
            self.wfile.write(raw)
            return
        if self.path.startswith('/data/'):
            return self._json(403, {'error': 'use /api/db'})
        super().do_GET()

    def do_PUT(self):
        if self.path.split('?')[0] != '/api/db':
            return self._json(404, {'error': 'not found'})
        try:
            n = int(self.headers.get('Content-Length', 0))
            data = json.loads(self.rfile.read(n))
            assert isinstance(data, dict) and 'candidates' in data and 'jobs' in data
        except Exception:
            return self._json(400, {'error': 'invalid data'})
        with LOCK:
            os.makedirs(os.path.dirname(DB_FILE), exist_ok=True)
            fd, tmp = tempfile.mkstemp(dir=os.path.dirname(DB_FILE), suffix='.tmp')
            with os.fdopen(fd, 'w', encoding='utf-8') as f:
                json.dump(data, f, indent=2, ensure_ascii=False)
            os.replace(tmp, DB_FILE)  # atomic: the file is never half-written
        self._json(200, {'ok': True})

    def log_message(self, fmt, *args):
        if '/api/' not in (args[0] if args else ''):
            super().log_message(fmt, *args)


if __name__ == '__main__':
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 8000
    srv = ThreadingHTTPServer(('127.0.0.1', port), Handler)
    print('TalentBridge HR running at http://localhost:%d  (data saved in data/db.json)' % port)
    try:
        srv.serve_forever()
    except KeyboardInterrupt:
        print('\nStopped.')
