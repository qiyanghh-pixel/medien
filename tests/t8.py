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
    ops=json.load(open(WURZEL+'/tests/beispiel.json'));g.evaluate("t=>Store.restore(t)",json.dumps(dict(app='medien',version=1,liste={o['path'][6:]:o['data'] for o in ops})));g.reload();g.wait_for_timeout(900)
    g.screenshot(path='e0.png')
    add('https://www.youtube.com/playlist?list=PLeins');g.wait_for_timeout(700);add('https://music.youtube.com/playlist?list=PLmus');g.click('[data-h=pod]');add('Medizin');g.click('[data-pod]');g.wait_for_timeout(900)
    g.click('[data-t=start]');g.evaluate("document.querySelector('#toast').hidden=true;document.documentElement.style.setProperty('--oben','59px')");g.wait_for_timeout(300);g.screenshot(path='e1.png',full_page=True)
    T=lambda:[x.inner_text().split('\n')[:2] for x in g.query_selector_all('.pk')]
    print(T());one=T();g.click('#sNeu');g.wait_for_timeout(100);print(T());g.reload();g.wait_for_timeout(900);print('bleibt',T()!=one)
    g.evaluate("document.querySelector('#sTopl').scrollTo(560,0)");g.wait_for_timeout(700);g.screenshot(path='e2.png')
    g.evaluate("document.querySelector('.pk.quad').click()");g.wait_for_timeout(1500);print('Podcast',g.is_visible('#mini'));g.evaluate("document.querySelector('#mV').click()");g.wait_for_timeout(500);g.click('#mX');g.click('[data-t=start]');g.wait_for_timeout(200);print('weiter',g.inner_text('#sHeld').replace('\n','|'));g.screenshot(path='e3.png',full_page=True)
    g.evaluate("document.querySelector('.pk.disc').click()");g.wait_for_timeout(400);print('Musik',g.is_visible('#yInfo'));g.click('#ytX');g.click('[data-t=start]')
    g.evaluate("document.querySelector('.pk.breit').click()");g.wait_for_timeout(400);print('Video',g.is_visible('#ytDone'));g.click('[data-t=start]')
    g.evaluate("document.querySelector('.pk.poster').click()");g.wait_for_timeout(300);print('Titel',g.inner_text('#fT'));print(g.evaluate('[document.documentElement.scrollWidth,innerWidth]'))
    b.close()
srv.kill()
