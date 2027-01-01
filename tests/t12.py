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
    c.add_init_script("localStorage.setItem('musikansicht','liste')");g=c.new_page();g.on('pageerror',lambda e:print('ERR',e));g.on('console',lambda m:m.type=='error' and print('CON',m.text[:200]))
    g.goto('http://127.0.0.1:8799/');g.wait_for_timeout(1500);g.screenshot(path='a0.png')
    def add(t):g.fill('#addI',t);g.click('#addF .main');g.wait_for_timeout(900)
    T=lambda q:g.inner_text(q).replace('\n','|')
    ob=lambda:g.evaluate("document.documentElement.style.setProperty('--oben','56px')")
    ops=json.load(open(WURZEL+'/tests/beispiel.json'));g.evaluate("t=>Store.restore(t)",json.dumps(dict(app='medien',version=1,liste={o['path'][6:]:o['data'] for o in ops})));g.reload();g.wait_for_timeout(900)
    weg=lambda:g.evaluate('document.querySelectorAll("[popover]:popover-open").forEach(x=>x.hidePopover())')
    def bild(n):ob();weg();g.wait_for_timeout(200);g.screenshot(path=n)
    add('https://www.youtube.com/playlist?list=PLvid');g.click('[data-t=hoeren]');g.click('[data-h=mus]');add('https://www.youtube.com/playlist?list=PLmus');g.click('[data-h=pod]');add('https://www.youtube.com/playlist?list=PLpod');add('Medizin');g.click('[data-pod]');g.wait_for_timeout(900)
    st=lambda:g.evaluate("[tab_(),document.body.className,ytWrap.className,!ytWrap.hidden,!mmini.hidden,!mini.hidden].join(' / ')")
    g.evaluate("self.tab_=()=>['start','liste','schauen','hoeren'].find(t=>!document.getElementById('t-'+t).hidden)")
    g.click('[data-t=start]');g.evaluate("document.querySelector('.pk.disc').scrollIntoView()");g.click('.pk.disc');g.wait_for_timeout(500);print('Top Pick:',st());print(T('.vb'),'|',T('#yInfo')[:160]);print(g.get_attribute('#ytO','href'),g.get_attribute('#ytDone','aria-pressed'),g.is_visible('#t-hoeren h1'));bild('m1.png')
    a=g.evaluate('lastVid');first=g.get_attribute('.nx','data-s');g.click('#yWei');g.wait_for_timeout(200);print('naechstes = erstes der Liste',g.evaluate('lastVid')==first);g.click('#ytDone');print('Mix aus',g.get_attribute('#ytDone','aria-pressed'),T('#yPos'));g.click('.nx >> nth=2');g.wait_for_timeout(200);print('Liste',g.evaluate('lastVid'),T('#yPos'));g.evaluate('ende()');g.wait_for_timeout(200);print('auto',g.evaluate('lastVid'),T('#yPos'),len(g.query_selector_all('.nx')))
    g.click('#yMin');print('klein',st(),T('.vb'),g.is_visible('#t-hoeren h1'));bild('m2.png');g.click('[data-t=liste]');print('Sammlung',st());bild('m3.png');g.click('#uV');g.wait_for_timeout(200);print(g.evaluate('lastVid'));g.click('#uS');g.click('#yAuf');print('gross',st());g.click('#ytX');print('zu',st())
    g.click('[data-t=start]');g.click('[data-an]:visible');g.wait_for_timeout(300);print('Musikreihe',st());g.click('#ytX');print('zurueck',st())
    g.click('[data-t=hoeren]');g.click('.plw:not(.sp) .pl:visible');bild('m4.png');g.click('.lied >> nth=4');g.wait_for_timeout(300);print('Lied',st(),g.evaluate('lastVid'),T('#yPos'));g.click('[data-t=hoeren]');print('Tab nochmal',st());g.click('[data-t=schauen]');g.click('.plw:not(.sp) .pl:visible');g.click('.vid:visible');g.wait_for_timeout(300);print('Video',st(),T('#yL'),g.get_attribute('#ytDone','class'));g.click('#ytX')
    g.click('[data-t=hoeren]');g.click('[data-h=pod]');g.click('[data-f="yt:vidvidvid01"]');g.wait_for_timeout(300);print('Podcast',st(),T('.vk2'),T('#mmini'));bild('m5.png');g.evaluate('zeit=100');g.click('#ytDone');print(g.get_attribute('#ytDone','aria-pressed'));g.wait_for_timeout(5400);print('bleibt',g.get_attribute('#ytDone','aria-pressed'));g.click('#yWei');g.wait_for_timeout(200);print(g.evaluate('lastVid'),T('#yPos'));g.click('#ytX');print(T('[data-f="yt:vidvidvid01"]'))
    g.click('[data-t=start]');g.evaluate("[...document.querySelectorAll('#sTopl .quad')][0]?.click()");g.wait_for_timeout(300);print('Hoeren-Pick',st());print(g.evaluate('[document.documentElement.scrollWidth,innerWidth]'))
    b.close()
srv.kill()
