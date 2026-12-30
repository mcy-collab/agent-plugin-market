"""Synthetic public pages only. No actual network request to a social platform."""
import http.client
import json
import sys
import threading
import unittest
from pathlib import Path
from unittest.mock import patch

sys.path.insert(0,str(Path(__file__).resolve().parent))
import service
import douyin, xiaohongshu, wechat

URLS=['https://www.xiaohongshu.com/explore/abc123','https://mp.weixin.qq.com/s/demo','https://www.douyin.com/video/1234567890']
def fixture(site,url):
    if site==0:
        data={'noteData':{'data':{'noteData':{'title':'薄荷观察','desc':'叶子长出 3 片。你喜欢薄荷吗？收藏这份笔记。','user':{'nickname':'示例'}}}}}
        page='<script>window.__INITIAL_STATE__='+json.dumps(data)+'</script>'
        with patch.object(xiaohongshu,'request',return_value=(200,page.encode(),None)):
            return service.fetch(site,url)
    if site==1:
        page='<h1 id="activity-name">周末活动</h1><div id="js_content"><p>报名 12 人。</p><p>活动安排在周六。</p><script>hidden</script></div>'
        with patch.object(wechat,'_wechat_fetch',return_value=(200,page,None)):
            return service.fetch(site,url)
    page='<html><title>雨后倒影 - 抖音</title><meta property="og:description" content="机位放低，寻找倒影。#街拍"></html>'
    real=douyin.read_share
    with patch.object(douyin,'read_share',side_effect=lambda link:real(link,lambda u:(200,page,None))):
        return service.fetch(site,url)

class Cases(unittest.TestCase):
    def test_real_parsers(self):
        for i,expected in enumerate(['叶子长出','报名 12','机位放低']):
            result=fixture(i,URLS[i])
            self.assertTrue(result['ok'])
            self.assertIn(expected,result['text'])
            self.assertNotIn('hidden',result['text'])
    def test_denial_is_final(self):
        with patch.object(xiaohongshu,'request',return_value=(403,None,None)) as a:
            self.assertFalse(service.fetch(0,URLS[0])['ok']);a.assert_called_once()
        with patch.object(wechat,'_wechat_fetch',return_value=(302,None,'/mp/verify')) as b:
            self.assertFalse(service.fetch(1,URLS[1])['ok']);b.assert_called_once()
        r=douyin.read_share(URLS[2],lambda u:(200,'<title>安全验证</title>',None))
        self.assertFalse(r['ok'])
    def test_no_wrong_platform_or_credentials(self):
        for site,url in enumerate(URLS):
            for bad in [URLS[(site+1)%3],url+'#a',url+'?access_token=not-a-key',url.replace('https:','http:'),url.replace('://','://user@')]:
                with self.assertRaises(ValueError):service.validate(site,bad)
    def test_gateway_from_client(self):
        received=[]
        def read(site,url):
            received.append(site)
            return fixture(site,url)
        with service.Local(read) as srv:
            th=threading.Thread(target=srv.serve_forever,daemon=True)
            th.start()
            try:
                def request(headers=None,body=None,path='/read'):
                    h={'Origin':'http://'+srv.hostport,'X-Reader-Session':srv.token,'Content-Type':'application/json',**(headers or {})}
                    con=http.client.HTTPConnection(*srv.server_address,timeout=3)
                    try:
                        con.request('POST',path,json.dumps(body or {'site':0,'url':URLS[0]}),h)
                        res=con.getresponse();res.read();return res.status
                    finally:
                        con.close()
                for headers in [{'Origin':'https://example.org'},{'Host':'example.org'},{'X-Reader-Session':'wrong'},{'Content-Type':'text/plain'}]:
                    self.assertEqual(request(headers),403)
                self.assertEqual(request(path='/elsewhere'),403)
                self.assertEqual(request(body={'site':1,'url':URLS[0]}),400)
                self.assertEqual(request(body={'site':0,'url':URLS[0],'extra':'x'}),400)
                self.assertEqual(received,[])
                for i,url in enumerate(URLS):self.assertEqual(request(body={'site':i,'url':url}),200)
                self.assertEqual(received,[0,1,2])
            finally:
                srv.shutdown();th.join()
if __name__=='__main__':
    if '--synthetic' in sys.argv:
        with service.Local(fixture) as server:
            print('http://'+server.hostport+'/#'+server.token,flush=True)
            server.serve_forever()
    else:
        unittest.main(verbosity=2)
