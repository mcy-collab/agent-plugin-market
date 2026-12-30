"""Local-only, credential-free public reader. No background installation or URL logs."""
from __future__ import annotations
import argparse
import http.server
import json
import re
import secrets
import socket
import subprocess
import sys
import threading
import time
import webbrowser
from pathlib import Path
from urllib.parse import urlsplit, parse_qsl

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / 'reader' / 'source'))
import safe_http, douyin, xiaohongshu, wechat

PAGES = {
    '/': 'reader/index.html', '/social.js': 'social.js',
    '/social-ui.js': 'social-ui.js', '/reader-ui.js': 'reader/page.js',
    '/style.css': 'style.css', '/social.css': 'social.css', '/reader.css': 'reader/page.css'
}
TYPES = {'.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript'}
CSP = ("default-src 'none'; script-src 'self'; style-src 'self'; connect-src 'self'; "
       "frame-ancestors 'none'; base-uri 'none'; form-action 'none'; object-src 'none'")
LIMIT = 16000

def validate(site, url):
    if type(site) is not int or site not in (0, 1, 2) or not isinstance(url, str) or len(url) > 4096:
        raise ValueError
    if not re.fullmatch(r'https://[a-z0-9.]+/[!-~]+', url) or '\\' in url or '#' in url:
        raise ValueError
    u = urlsplit(url)
    for key, _ in parse_qsl(u.query, keep_blank_values=True, max_num_fields=64):
        if key.lower() in {'cookie','password','access_token','auth','authorization','session','sessionid','jwt','key','pass_ticket','uin'}:
            raise ValueError
    if site == 0:
        safe_http.validate(url, 'note')
    elif site == 1:
        safe_http.validate(url, 'article')
        if not (re.fullmatch(r'/s/[a-zA-Z0-9_-]+/?', u.path)
                or u.path == '/s' and {'__biz','mid'} <= dict(parse_qsl(u.query)).keys()):
            raise ValueError
    else:
        douyin.target(url)

def error(message):
    return {'ok': False, 'message': message}

def fetch(site, url):
    validate(site,url)
    if site == 0:
        note = xiaohongshu.tool_fetch_note({'url': url, 'images': 0, 'comments': 0})
        if note.get('error_code'):
            return error(note['text'])
        block, _, text = note['text'].partition('\n\n')
        lines = block.splitlines()
        title = lines[0].removeprefix('标题：')
        author = lines[1].removeprefix('作者：') if len(lines)>1 else ''
        if text.startswith('（正文为空）'):
            text = ''
        return {'ok':True, 'source':'公开笔记', 'title':title if title!='（无）' else '',
                'author':author,'text':text,'truncated':len(text)>=16000,
                'limitations':'只读取笔记文字，不抓取评论与配图。'}
    if site == 1:
        result = json.loads(wechat.tool_fetch_wechat({'url':url,'max_chars':30000}))
        if not result.get('ok'):
            return error(result.get('error','公众号没有返回正文。'))
        return {'ok':True,'source':'公开文章','title':result['title'],'author':result.get('author',''),
                'published':result.get('published_at',''),'text':result['content'],
                'truncated':result.get('truncated',False)}
    result = douyin.read_share(url)
    if not result.get('ok'):
        return error(result.get('message','未获取到公开内容。'))
    return {'ok':True,'source':'抖音公开网页','title':result.get('title',''),
            'author':result.get('author',''),'published':result.get('published_at',''),
            'text':result.get('caption',''),'truncated':len(result.get('caption',''))>=3000,
            'limitations':'仅含网页标题与公开文案，未读取视频画面、音轨、私密数据或评论。'}

def bounded(site,url):
    """Enforce a hard deadline across the HTTPS request and every redirect."""
    try:
        child = subprocess.run([sys.executable,'-ISB',str(Path(__file__).resolve()),'--worker'],
                               input=json.dumps([site,url]).encode(), stdout=subprocess.PIPE,
                               stderr=subprocess.DEVNULL, timeout=25, check=True)
        if len(child.stdout)>300000:
            return error('页面可见内容过大，请粘贴正文。')
        return json.loads(child.stdout)
    except subprocess.TimeoutExpired:
        return error('公开网页读取超时。可稍后重试或粘贴正文。')
    except Exception:
        return error('本机未能读取此页，请粘贴公开正文。')

class Reader(http.server.BaseHTTPRequestHandler):
    def log_message(self,*args):
        pass
    def setup(self):
        super().setup()
        self.connection.settimeout(8)

    def reply(self,status,data,mime='application/json'):
        if not isinstance(data,bytes):
            data=json.dumps(data,ensure_ascii=True).encode()
        self.send_response(status)
        for k,v in [('Content-Type',mime+'; charset=utf-8'),('Content-Length',str(len(data))),
                    ('Cache-Control','no-store'),('Content-Security-Policy',CSP),
                    ('X-Content-Type-Options','nosniff'),('Referrer-Policy','no-referrer'),
                    ('Cross-Origin-Resource-Policy','same-origin'),('X-Frame-Options','DENY')]:
            self.send_header(k,v)
        self.end_headers()
        self.wfile.write(data)
    def accept_host(self):
        return self.headers.get_all('Host')==[self.server.hostport]

    def do_GET(self):
        if not self.accept_host() or self.path not in PAGES:
            return self.reply(404,{})
        p=ROOT/PAGES[self.path]
        self.reply(200,p.read_bytes(),TYPES[p.suffix])

    def do_POST(self):
        server=self.server
        if (not self.accept_host() or self.path!='/read' or
                self.headers.get_all('Origin')!=['http://'+server.hostport] or
                self.headers.get_all('Content-Type')!=['application/json'] or
                self.headers.get('Transfer-Encoding') or
                not secrets.compare_digest(self.headers.get('X-Reader-Session','').encode(),server.token.encode())):
            return self.reply(403,error('本页授权失效，请重新打开启动器。'))
        try:
            size=int(self.headers['Content-Length'])
            if not 0<size<=LIMIT or len(self.headers.get_all('Content-Length'))!=1:
                raise ValueError
            obj=json.loads(self.rfile.read(size))
            if type(obj) is not dict or set(obj)!={'site','url'}:
                raise ValueError
            site,url=obj['site'],obj['url']
            validate(site,url)
        except (ValueError,TypeError,KeyError,RecursionError):
            return self.reply(400,error('请检查平台和分享链接。'))
        if not server.busy.acquire(False):
            return self.reply(429,error('上一条还在读取，请稍后再试。'))
        try:
            server.last=time.monotonic()
            self.reply(200,server.read_public(site,url))
        finally:
            server.busy.release()

class Local(http.server.ThreadingHTTPServer):
    daemon_threads=True
    allow_reuse_address=False
    def handle_error(self,*args):
        pass
    def __init__(self,read_public=bounded):
        super().__init__(('127.0.0.1',0),Reader)
        self.hostport='%s:%s'%self.server_address
        self.token=secrets.token_urlsafe(32)
        self.busy=threading.Lock()
        self.last=time.monotonic()
        self.read_public=read_public
        self.timeout=1

def main():
    parser=argparse.ArgumentParser()
    parser.add_argument('--worker',action='store_true',help=argparse.SUPPRESS)
    parser.add_argument('--no-open',action='store_true')
    args=parser.parse_args()
    if args.worker:
        try:
            output=fetch(*json.loads(sys.stdin.buffer.read(LIMIT+1)))
        except Exception:
            output=error('此页无法读取，请检查网络或粘贴正文。')
        print(json.dumps(output,ensure_ascii=True))
        return
    with Local() as server:
        url='http://'+server.hostport+'/#'+server.token
        print('仅供本机使用，请勿分享以下临时地址。关闭终端或按 Ctrl+C 退出。空闲 30 分钟自动退出。',flush=True)
        print(url,flush=True)
        if not args.no_open:
            webbrowser.open(url)
        try:
            while time.monotonic()-server.last<1800:
                server.handle_request()
        except KeyboardInterrupt:
            pass

if __name__=='__main__':
    main()
