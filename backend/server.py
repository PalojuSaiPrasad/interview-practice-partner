import http.server
import socketserver
import json
import os
import urllib.request
import urllib.error

PORT = 8087

# Calculate paths
# __file__ is d:/interview_practice_partner/backend/server.py
BACKEND_DIR = os.path.dirname(os.path.abspath(__file__))
PROJECT_ROOT = os.path.dirname(BACKEND_DIR)
FRONTEND_DIR = os.path.join(PROJECT_ROOT, 'frontend')
HISTORY_FILE = os.path.join(BACKEND_DIR, 'interview_history.json')

print(f"Backend Directory: {BACKEND_DIR}")
print(f"Frontend Directory: {FRONTEND_DIR}")
print(f"History File: {HISTORY_FILE}")

# Change working directory to frontend so SimpleHTTPRequestHandler serves from there
if os.path.exists(FRONTEND_DIR):
    os.chdir(FRONTEND_DIR)
    print(f"Changed working directory to: {os.getcwd()}")
else:
    print(f"ERROR: Frontend directory not found at {FRONTEND_DIR}")

class InterviewBackendHandler(http.server.SimpleHTTPRequestHandler):
    def do_GET(self):
        # API: Get History
        if self.path == '/api/history':
            self.send_response(200)
            self.send_header('Content-type', 'application/json')
            self.send_header('Access-Control-Allow-Origin', '*')
            self.end_headers()
            
            if os.path.exists(HISTORY_FILE):
                with open(HISTORY_FILE, 'r') as f:
                    self.wfile.write(f.read().encode())
            else:
                self.wfile.write(b'[]')
            return
            
        return super().do_GET()
    
    def do_OPTIONS(self):
        # Handle CORS preflight requests
        self.send_response(200)
        self.send_header('Access-Control-Allow-Origin', '*')
        self.send_header('Access-Control-Allow-Methods', 'GET, POST, OPTIONS')
        self.send_header('Access-Control-Allow-Headers', 'Content-Type')
        self.end_headers()

    def do_POST(self):
        # API: Save History
        if self.path == '/api/history':
            try:
                content_length = int(self.headers.get('Content-Length', 0))
                post_data = self.rfile.read(content_length)
                
                new_entry = json.loads(post_data.decode('utf-8'))
                
                history = []
                if os.path.exists(HISTORY_FILE):
                    with open(HISTORY_FILE, 'r') as f:
                        try:
                            history = json.load(f)
                        except json.JSONDecodeError:
                            history = []
                
                history.insert(0, new_entry)
                
                with open(HISTORY_FILE, 'w') as f:
                    json.dump(history, f, indent=2)
                
                self.send_response(200)
                self.send_header('Content-type', 'application/json')
                self.send_header('Access-Control-Allow-Origin', '*')
                self.end_headers()
                self.wfile.write(json.dumps({"status": "success"}).encode())
                
            except Exception as e:
                self.send_response(500)
                self.send_header('Content-type', 'application/json')
                self.send_header('Access-Control-Allow-Origin', '*')
                self.end_headers()
                self.wfile.write(json.dumps({"error": {"message": str(e)}}).encode())
            return

        # API: Chat Completion (Proxy to OpenAI)
        if self.path == '/api/chat':
            try:
                content_length = int(self.headers.get('Content-Length', 0))
                if content_length == 0:
                    self.send_response(400)
                    self.send_header('Content-type', 'application/json')
                    self.end_headers()
                    self.wfile.write(b'{"error": {"message": "Empty request body"}}')
                    return
                    
                post_data = self.rfile.read(content_length)
                data = json.loads(post_data.decode('utf-8'))
                messages = data.get('messages')
                api_key = data.get('apiKey')
                
                if not api_key or api_key.strip() == '':
                    self.send_response(400)
                    self.send_header('Content-type', 'application/json')
                    self.end_headers()
                    self.wfile.write(b'{"error": {"message": "API Key required"}}')
                    return
                
                if not messages:
                    self.send_response(400)
                    self.send_header('Content-type', 'application/json')
                    self.end_headers()
                    self.wfile.write(b'{"error": {"message": "Messages array required"}}')
                    return

                # Call OpenAI API using standard library
                req = urllib.request.Request(
                    'https://api.openai.com/v1/chat/completions',
                    data=json.dumps({
                        "model": "gpt-3.5-turbo",
                        "messages": messages,
                        "temperature": 0.7
                    }).encode('utf-8'),
                    headers={
                        "Content-Type": "application/json",
                        "Authorization": f"Bearer {api_key}"
                    },
                    method='POST'
                )

                try:
                    with urllib.request.urlopen(req, timeout=30) as response:
                        result = response.read()
                        self.send_response(200)
                        self.send_header('Content-type', 'application/json')
                        self.send_header('Access-Control-Allow-Origin', '*')
                        self.end_headers()
                        self.wfile.write(result)
                except urllib.error.HTTPError as e:
                    error_body = e.read().decode('utf-8')
                    try:
                        error_data = json.loads(error_body)
                        error_message = error_data.get('error', {}).get('message', 'Unknown API error')
                    except:
                        error_message = error_body or f"HTTP {e.code}: {e.reason}"
                    
                    self.send_response(e.code)
                    self.send_header('Content-type', 'application/json')
                    self.send_header('Access-Control-Allow-Origin', '*')
                    self.end_headers()
                    self.wfile.write(json.dumps({
                        "error": {"message": error_message}
                    }).encode('utf-8'))
                except urllib.error.URLError as e:
                    self.send_response(503)
                    self.send_header('Content-type', 'application/json')
                    self.send_header('Access-Control-Allow-Origin', '*')
                    self.end_headers()
                    self.wfile.write(json.dumps({
                        "error": {"message": f"Network error: {str(e)}"}
                    }).encode('utf-8'))

            except json.JSONDecodeError as e:
                self.send_response(400)
                self.send_header('Content-type', 'application/json')
                self.end_headers()
                self.wfile.write(json.dumps({
                    "error": {"message": "Invalid JSON in request body"}
                }).encode('utf-8'))
            except Exception as e:
                self.send_response(500)
                self.send_header('Content-type', 'application/json')
                self.end_headers()
                self.wfile.write(json.dumps({
                    "error": {"message": f"Server error: {str(e)}"}
                }).encode('utf-8'))
            return

        self.send_response(404)
        self.end_headers()

print(f"Starting Backend Server on port {PORT}...")
print(f"Open http://localhost:{PORT} in your browser")

with socketserver.TCPServer(("", PORT), InterviewBackendHandler) as httpd:
    try:
        httpd.serve_forever()
    except KeyboardInterrupt:
        print("\nServer stopped.")
