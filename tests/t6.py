import os;WURZEL=os.path.dirname(os.path.dirname(os.path.abspath(__file__)));os.makedirs('/tmp/medien-tests',exist_ok=True);os.chdir('/tmp/medien-tests')
import json,re,subprocess,time,io,wave
from playwright.sync_api import sync_playwright
srv=subprocess.Popen(['python3','-m','http.server','8799','-d',WURZEL],stdout=-3,stderr=-3);time.sleep(1)
buf=io.BytesIO();w=wave.open(buf,'wb');w.setnchannels(1);w.setsampwidth(1);w.setframerate(8000);w.writeframes(b'\x80'*8000*120);w.close();WAV=buf.getvalue()
art=lambda c:f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 9" width="320" height="180"><rect width="16" height="9" fill="{c}"/></svg>'
YT='''window.YT={Player:function(id,o){const P=this;const n=typeof id=='string'?document.getElementById(id):id;const F=document.createElement('iframe');if(typeof id=='string')F.id=id;F.srcdoc='<body style=background:#234>';n.replaceWith(F);P.destroy=()=>F.remove();let l=null;
P.cuePlaylist=x=>{l=x.list=='PLbad'?null:Array.from({length:window.laenge||11},(_,i)=>'vidvidvid'+String(i).padStart(2,'0'));setTimeout(()=>l?o.events.onStateChange?.({data:5}):o.events.onError({data:2}),50)};P.getPlaylist=()=>l;P.loadVideoById=i=>{i=i.videoId?(window.lastStart=i.startSeconds,i.videoId):i;window.lastVid=i;setTimeout(()=>o.events.onStateChange?.({data:1}),30)};P.stopVideo=()=>{};P.getPlayerState=()=>P.st||0;P.playVideo=()=>{P.st=1;o.events.onStateChange?.({data:1})};P.pauseVideo=()=>{P.st=2;o.events.onStateChange?.({data:2})};P.getCurrentTime=()=>window.zeit||1;P.getDuration=()=>1800;P.setPlaybackRate=r=>window.rate=r;P.seekTo=t=>window.zeit=t;const lv=P.loadVideoById;P.loadVideoById=i=>{P.st=1;lv(i)};if(id=='ytBox')window.ende=()=>o.events.onStateChange?.({data:0}),window.err=()=>o.events.onError({data:150});setTimeout(()=>o.events.onReady(),20)}};onYouTubeIframeAPIReady();'''
def route(r):
    u=r.request.url
    if '127.0.0.1' in u:return r.continue_()
    if 'iframe_api' in u:return r.fulfill(body=YT,content_type='text/javascript')
    if 'oembed' in u:return r.fulfill(body=json.dumps(dict(title='Klavierabend' if 'playlist' in u else 'Ein ziemlich langer Videotitel über Neurophysiologie '+u[-2:],author_name='Kanal')),content_type='application/json',headers={'access-control-allow-origin':'*'})
    if 'ytimg' in u:return r.fulfill(body=art('#%02x7a90'%((int((re.search(r'(\d\d)/mq',u) or [0,5])[1])*20))),content_type='image/svg+xml',headers={'access-control-allow-origin':'*'})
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
    b=p.chromium.launch(args=['--autoplay-policy=no-user-gesture-required']);c=b.new_context(viewport=dict(width=390,height=760),device_scale_factor=2,has_touch=True,is_mobile=True);c.route('**/*',route)
    c.add_init_script("localStorage.setItem('musikansicht','liste')");g=c.new_page();g.on('pageerror',lambda e:print('ERR',e));g.on('console',lambda m:m.type=='error' and print('CON',m.text[:200]))
    g.goto('http://127.0.0.1:8799/');g.wait_for_timeout(1500);g.screenshot(path='a0.png')
    def add(t):g.fill('#addI',t);g.click('#addF .main');g.wait_for_timeout(900)
    T=lambda q:g.inner_text(q).replace('\n','|')
    add('https://music.youtube.com/playlist?list=PLmus1&si=x');print(T('#mList')[:120]);g.wait_for_timeout(500)
    g.click('.plw:not(.sp) .pl:visible');g.wait_for_timeout(200);g.click('[data-an]:visible');g.wait_for_timeout(400);g.click('#yMin');print(T('#mmini'),g.evaluate('lastVid'),g.get_attribute('#ytO','href'));g.screenshot(path='c1.png')
    g.evaluate('ende()');g.wait_for_timeout(200);print('auto',g.evaluate('lastVid'));g.click('#uV');g.click('#uV');g.wait_for_timeout(100);print('weiter',g.evaluate('lastVid'));g.click('#uR');g.wait_for_timeout(100);print('zurueck',g.evaluate('lastVid'))
    g.evaluate('err()');g.wait_for_timeout(200);print('fehler->',g.evaluate('lastVid'),T('#toast span')[-40:])
    g.click('#uS');g.wait_for_timeout(100);print(g.inner_text('#uS'));g.click('#uS');g.click('#uZ')
    v=g.evaluate('lastVid');add('https://www.youtube.com/playlist?list=PLvid');g.screenshot(path='c4.png');add('https://www.youtube.com/playlist?list=PLzwei');print('Kacheln',len(g.query_selector_all('#yList .pl')));print('Lied unveraendert',v==g.evaluate('lastVid'),'Schauen',T('#yList')[:40],'Dock',g.is_visible('#mmini'),'Video',g.is_visible('#ytWrap'))
    g.click('[data-t=start]');g.wait_for_timeout(200);g.screenshot(path='c2.png',full_page=True);print(g.evaluate('[document.documentElement.scrollWidth,innerWidth]'))
    add('Medizin');g.click('[data-pod]');g.wait_for_timeout(900);g.click('.fol');g.wait_for_timeout(900);print('Podcast stoppt Musik',g.is_visible('#mmini'),g.is_visible('#mini'));g.screenshot(path='c3.png')
    g.click('[data-h=mus]');g.click('.plw:not(.sp) .pl:visible') if g.query_selector('#mList .pl') else 0;g.click('.lied >> nth=2');g.wait_for_timeout(300);g.click('#yMin');print('Musik stoppt Podcast',g.is_visible('#mini'),g.evaluate('lastVid'))
    g.click('#hMus [data-m]');g.select_option('#qO','sch');g.wait_for_timeout(200);print(T('#toast span'),g.is_visible('#mmini'),g.is_visible('#mLeer'))
    g.click('[data-t=schauen]');g.click('.plw:not(.sp) .pl:visible');g.wait_for_timeout(200);g.screenshot(path='c5.png');g.click('.vid:visible');g.wait_for_timeout(300);print('Video',g.is_visible('#ytDone'),g.inner_text('#ytO'));g.click('[data-t=start]');print('weg',g.is_visible('#ytWrap'))
    g.click('[data-t=liste]');g.wait_for_timeout(200);g.fill('#addI','Dune');g.press('#addI','Enter');g.wait_for_timeout(200);print('Titel',g.input_value('#aT'));g.click('#aC')
    g.reload();g.wait_for_timeout(900);g.click('[data-t=hoeren]');print('gemerkt Musik',g.is_visible('#hMus'))
    b.close()
srv.kill()
