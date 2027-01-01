import os;WURZEL=os.path.dirname(os.path.dirname(os.path.abspath(__file__)));os.makedirs('/tmp/medien-tests',exist_ok=True);os.chdir('/tmp/medien-tests')
import json,re,subprocess,time,io,wave
from playwright.sync_api import sync_playwright
srv=subprocess.Popen(['python3','-m','http.server','8799','-d',WURZEL],stdout=-3,stderr=-3);time.sleep(1)
buf=io.BytesIO();w=wave.open(buf,'wb');w.setnchannels(1);w.setsampwidth(1);w.setframerate(8000);w.writeframes(b'\x80'*8000*120);w.close();WAV=buf.getvalue()
art=lambda c:f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 9" width="320" height="180"><rect width="16" height="9" fill="{c}"/></svg>'
YT='''window.YT={Player:function(id,o){const P=this;const n=typeof id=='string'?document.getElementById(id):id;const F=document.createElement('iframe');if(typeof id=='string')F.id=id;F.srcdoc='<body style=background:#234>';n.replaceWith(F);P.destroy=()=>F.remove();let l=null;
P.cuePlaylist=x=>{l=x.list=='PLbad'?null:Array.from({length:window.laenge||11},(_,i)=>'vidvidvid'+String(i).padStart(2,'0'));setTimeout(()=>l?o.events.onStateChange?.({data:5}):o.events.onError({data:2}),50)};P.getPlaylist=()=>l;P.loadVideoById=i=>{i=i.videoId?(window.lastStart=i.startSeconds,i.videoId):i;window.lastVid=i;setTimeout(()=>o.events.onStateChange?.({data:1}),30)};P.stopVideo=()=>{};P.getPlayerState=()=>P.st||0;P.playVideo=()=>{P.st=1;o.events.onStateChange?.({data:1})};P.pauseVideo=()=>{P.st=2;o.events.onStateChange?.({data:2})};P.getCurrentTime=()=>window.zeit||1;P.getDuration=()=>1800;P.setPlaybackRate=r=>window.rate=r;P.seekTo=t=>window.zeit=t;const lv=P.loadVideoById;P.loadVideoById=i=>{P.st=1;lv(i)};if(id=='ytBox')window.ende=()=>o.events.onStateChange?.({data:0}),window.err=()=>o.events.onError({data:150});setTimeout(()=>o.events.onReady(),20)}};onYouTubeIframeAPIReady();'''
ruf=[]
def route(r):
    u=r.request.url
    if '127.0.0.1' in u:return r.continue_()
    if 'iframe_api' in u:return r.fulfill(body=YT,content_type='text/javascript')
    if 'oembed' in u:return r.fulfill(body=json.dumps(dict(title='Klavierabend' if 'playlist' in u else 'Ein ziemlich langer Videotitel über Neurophysiologie '+u[-2:],author_name='Kanal')),content_type='application/json',headers={'access-control-allow-origin':'*'})
    if 'ytimg' in u:return r.fulfill(body=art('#%02x7a90'%((int((re.search(r'(\d\d)/mq',u) or [0,5])[1])*20))),content_type='image/svg+xml',headers={'access-control-allow-origin':'*'})
    if 'googleapis' in u:
        if r.request.method=='OPTIONS':return r.fulfill(status=200,headers={'access-control-allow-origin':'*','access-control-allow-headers':'*'})
        k=r.request.headers.get('x-goog-api-key','');ruf.append(u);H={'access-control-allow-origin':'*'}
        if 'falsch' in k:return r.fulfill(status=400,headers=H,content_type='application/json',body='{"error":{"code":400,"message":"API key not valid. Please pass a valid API key.","details":[{"reason":"API_KEY_INVALID"}]}}')
        if 'aus' in k:return r.fulfill(status=403,headers=H,content_type='application/json',body='{"error":{"code":403,"message":"YouTube Data API v3 has not been used in project 1 before or it is disabled.","details":[{"reason":"SERVICE_DISABLED"}]}}')
        return r.fulfill(headers=H,content_type='application/json',body=json.dumps(dict(items=[dict(snippet=dict(publishedAt='2026-10-05T10:00:00Z',description='Worum es geht: <img src=x onerror=alert(1)> & mehr.\n\n0:00 Einleitung\n2:35 Aufbau\n1:02:03 Fazit\n\nSkript: https://www.example.com/a?b=1&c=2.\n#lernen'))])))
    if 'itunes' in u:
        cb=re.search(r'callback=(\w+)',u)[1]
        if '/search' in u:res=[dict(collectionId=77,collectionName='Medizin am Morgen',artistName='Radio Beispiel',artworkUrl100='https://x.test/a.png')]
        else:res=[dict(wrapperType='track',kind='podcast',collectionName='Medizin am Morgen',artistName='Radio Beispiel',artworkUrl600='https://x.test/a.png')]+[dict(wrapperType='podcastEpisode',trackId=900+i,trackName=f'Folge {i}: Wie das Gehirn Rhythmus lernt',releaseDate=f'2026-12-{28-i}T06:00:00Z',trackTimeMillis=2400000,episodeUrl='http://x.test/a.wav') for i in range(7)]
        return r.fulfill(body=f'{cb}({json.dumps(dict(results=res))})',content_type='text/javascript')
    if '.wav' in u:return r.fulfill(body=WAV,content_type='audio/wav',headers={'accept-ranges':'bytes'})
    if 'x.test' in u:return r.fulfill(body=art('#c8283a'),content_type='image/svg+xml',headers={'access-control-allow-origin':'*'})
    if 'fonts' in u:return r.continue_()
    return r.fulfill(body='ok',content_type='text/html')
with sync_playwright() as p:
    b=p.chromium.launch(args=['--autoplay-policy=no-user-gesture-required']);c=b.new_context(viewport=dict(width=440,height=956),device_scale_factor=2,has_touch=True,is_mobile=True);c.route('**/*',route)
    g=c.new_page();g.on('pageerror',lambda e:print('ERR',e));g.on('console',lambda m:m.type=='error' and print('CON',m.text[:200]))
    g.goto('http://127.0.0.1:8799/');g.wait_for_timeout(1500);g.screenshot(path='a0.png')
    def add(t):g.fill('#addI',t);g.click('#addF .main');g.wait_for_timeout(900)
    T=lambda q:g.inner_text(q).replace('\n','|')
    ob=lambda:g.evaluate("document.documentElement.style.setProperty('--oben','56px')")
    add('https://www.youtube.com/playlist?list=PLeins');g.wait_for_timeout(600);g.click('.plw:not(.sp) .pl:visible');g.click('#yList [data-v=vidvidvid01]');g.wait_for_timeout(500);ob();g.screenshot(path='d1.png')
    g.click('#yBe summary');g.wait_for_timeout(200);print(T('#yBt'),'Rufe',len(ruf));g.click('[data-key]');g.wait_for_timeout(200);g.screenshot(path='d2.png')
    def k(v):g.fill('#kE',v);g.click('#kF .main');g.wait_for_timeout(300);return T('#kM') if g.is_visible('#key') else 'zu'
    print(k('kurz'),'|',k('falsch_1234567890123456'),'|',k('aus_12345678901234567890'),'|',k('guter_12345678901234ABCD'));print(T('#yBt'));print(g.inner_html('.txt')[:700])
    g.evaluate('document.querySelectorAll("[popover]:popover-open").forEach(x=>x.hidePopover())');g.screenshot(path='d3.png');g.click('.zeit >> nth=2');print('Sprung',g.evaluate('zeit'))
    n=len(ruf);g.click('#yWei');g.wait_for_timeout(400);print('naechstes offen',g.evaluate('yBe.open'),len(ruf)-n);g.click('#ytDone');g.wait_for_timeout(200);print('kein Zusatzruf',len(ruf)-n)
    print('Sicherung ohne Schluessel',g.evaluate("Store.backup().then(t=>!t.includes('guter_'))"));g.reload();g.wait_for_timeout(700);g.click('[data-mo=dunkel]');g.click('[data-t=schauen]');g.click('.plw:not(.sp) .pl:visible');g.click('#yList [data-v=vidvidvid04]');g.wait_for_timeout(500);ob();g.screenshot(path='d4.png');print(T('#yBt')[:40]);g.click('#ytX');g.click('[data-t=start]');g.click('#schl');print(g.get_attribute('#kE','placeholder'));g.click('#kL');g.wait_for_timeout(200);print('weg',g.evaluate("Store.get('schluessel')")=='',g.evaluate('[document.documentElement.scrollWidth,innerWidth]'))
    b.close()
srv.kill()
