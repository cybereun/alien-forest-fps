"""Loopback-only launcher for the offline Three.js game. No external services."""
import http.server, pathlib, os, json
ROOT=pathlib.Path(__file__).resolve().parent.parent
PORT=int(os.environ.get('XENO_PORT','8788'))
class GameServer(http.server.SimpleHTTPRequestHandler):
    extensions_map={**http.server.SimpleHTTPRequestHandler.extensions_map,'.glb':'model/gltf-binary','.js':'text/javascript; charset=utf-8','.mp3':'audio/mpeg','.wav':'audio/wav','.ogg':'audio/ogg'}
    def __init__(self,*a,**kw):super().__init__(*a,directory=str(ROOT),**kw)
    def do_GET(self):
        if self.path=='/__xeno_health':
            data=json.dumps({'game':'xeno-forest-vanguard','version':'0.1.0','root':str(ROOT)}).encode()
            self.send_response(200);self.send_header('Content-Type','application/json');self.send_header('Content-Length',str(len(data)));self.end_headers();self.wfile.write(data)
        else:super().do_GET()
    def end_headers(self):
        self.send_header('Cache-Control','no-cache');self.send_header('X-Content-Type-Options','nosniff');super().end_headers()
    def log_message(self,*args):pass
if __name__=='__main__':
    http.server.ThreadingHTTPServer(('127.0.0.1',PORT),GameServer).serve_forever()
