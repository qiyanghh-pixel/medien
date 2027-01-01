import os;WURZEL=os.path.dirname(os.path.dirname(os.path.abspath(__file__)));os.makedirs('/tmp/medien-tests',exist_ok=True);os.chdir('/tmp/medien-tests')
import json,re,subprocess,time,io,wave
from playwright.sync_api import sync_playwright
srv=subprocess.Popen(['python3','-m','http.server','8816','-d',WURZEL],stdout=-3,stderr=-3);time.sleep(1)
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
    if 'ytimg' in u and re.search('[A-Za-z]{4}',u.split('/vi/')[1][:11]) and 'vidvid' not in u:
        try:
            import urllib.request as U;return r.fulfill(body=U.urlopen(u,timeout=10).read(),content_type='image/jpeg',headers={'access-control-allow-origin':'*'})
        except Exception:pass
    if 'ytimg' in u:return r.fulfill(body=art('#%02x7a90'%((int((re.search(r'(\d\d)/mq',u) or [0,5])[1])*20))),content_type='image/svg+xml',headers={'access-control-allow-origin':'*'})
    if 'googleapis' in u:
        if r.request.method=='OPTIONS':return r.fulfill(status=200,headers={'access-control-allow-origin':'*','access-control-allow-headers':'*'})
        k=r.request.headers.get('x-goog-api-key','');ruf.append(u);H={'access-control-allow-origin':'*'}
        if 'falsch' in k:return r.fulfill(status=400,headers=H,content_type='application/json',body='{"error":{"code":400,"message":"API key not valid. Please pass a valid API key.","details":[{"reason":"API_KEY_INVALID"}]}}')
        if 'aus' in k:return r.fulfill(status=403,headers=H,content_type='application/json',body='{"error":{"code":403,"message":"YouTube Data API v3 has not been used in project 1 before or it is disabled.","details":[{"reason":"SERVICE_DISABLED"}]}}')
        import datetime as dt
        now=dt.datetime.now(dt.timezone.utc)
        if '/playlistItems' in u:
            ch=re.search('playlistId=UU(\\w+)',u)[1]
            if ch=='leer':return r.fulfill(status=404,headers=H,content_type='application/json',body='{"error":{"code":404,"errors":[{"reason":"playlistNotFound"}]}}')
            return r.fulfill(headers=H,content_type='application/json',body=json.dumps(dict(items=[dict(snippet=dict(title=f'Neues Video {i} von {ch}',videoOwnerChannelTitle='Kanal '+ch),contentDetails=dict(videoId=(ch+'neu%02dxxxxxxx'%i)[:11],videoPublishedAt=(now-dt.timedelta(days=i*6,hours=1)).isoformat())) for i in range(4)])))
        if 'contentDetails' in u:return r.fulfill(headers=H,content_type='application/json',body=json.dumps(dict(items=[dict(id=i,snippet=dict(liveBroadcastContent='none'),contentDetails=dict(duration='PT45S' if 'neu01' in i else 'PT12M3S')) for i in re.search('id=([^&]+)',u)[1].split(',')])))
        if 'channelId' in u:return r.fulfill(headers=H,content_type='application/json',body=json.dumps(dict(items=[dict(id=i,snippet=dict(channelId='UC'+('abc' if int(i[-1])%3 else 'leer'))) for i in re.search('id=([^&]+)',u)[1].split(',')])))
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
    g.goto('http://127.0.0.1:8816/');g.wait_for_timeout(1500);g.screenshot(path='a0.png')
    def add(t):g.fill('#addI',t);g.click('#addF .main');g.wait_for_timeout(900)
    T=lambda q:g.inner_text(q).replace('\n','|')
    ob=lambda:g.evaluate("document.documentElement.style.setProperty('--oben','56px')")
    weg=lambda:g.evaluate('document.querySelectorAll("[popover]:popover-open").forEach(x=>x.hidePopover())')
    def bild(n):ob();weg();g.wait_for_timeout(350);g.screenshot(path=n)
    Q=lambda:g.evaluate("Store.get('quellen').then(q=>(q||[]).map(x=>x.ref+':'+x.videos.map(v=>v.id+(v.gehoert?'*':'')).join(',')).join(' | '))")
    ALL="Promise.all(['liste','quellen','stand','gesehen'].map(k=>Store.get(k))).then(a=>JSON.stringify(a))"
    def hinundher(was):
        g.evaluate("navigator.clipboard.writeText=t=>{window.kopie=t;return Promise.resolve()}")
        vor=g.evaluate(ALL);g.click('[data-t=start]');g.click('#sich');g.wait_for_timeout(200);g.click('#bK');g.wait_for_timeout(200);t=g.evaluate('kopie')
        c2=b.new_context(viewport=dict(width=440,height=956));c2.route('**/*',route);h=c2.new_page();h.goto(g.url);h.wait_for_timeout(1200)
        h.click('#sich');h.fill('#bT',t);h.click('#bR');h.wait_for_timeout(1500);nach=h.evaluate(ALL)
        A,B=json.loads(vor),json.loads(nach);print(was,[(x or {})==(y or {}) or (x or [])==(y or []) for x,y in zip(A,B)],len(t),'Schluessel drin:','geheim' in t,'| neu:',h.evaluate("Store.get('schluessel')"));h.screenshot(path='sicherung.png');c2.close()
    g.evaluate("Store.set('schluessel','geheim123')")
    hinundher('ohne Sammlung')
    g.evaluate("""Promise.all([Store.set('liste',{a:{titel:'Dune',art:'Film',jahr:'2021',pos:1}}),Store.set('gesehen',{vidvidvid01:1}),Store.set('stand',{x:{t:12}}),Store.set('quellen',[{id:'ytspaeter',art:'yt',ref:'spaeter',titel:'Später hören',musik:true,podcast:false,videos:[{id:'vidvidvid02',titel:'Äöü „x“ 被遺忘',kanal:'K',grund:'G'},{id:'vidvidvid03',titel:'Alt',kanal:'K',gehoert:5}]}])])""");g.reload();g.wait_for_timeout(1200)
    hinundher('voll')
    b.close()
srv.kill()
