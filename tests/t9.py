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
    g.click('[data-t=hoeren]');g.click('[data-h=pod]');print(g.get_attribute('#addI','placeholder'))
    def hier(t):g.fill('#addI',t);g.click('#addF .main');g.wait_for_timeout(1300)
    hier('https://www.youtube.com/playlist?list=PLpod1');print('Podcasts:',T('#pList')[:110],'| Musik leer:',g.evaluate("mList.innerText==''"),'| aktiv',g.is_visible('#hPod'))
    g.click('[data-h=mus]');hier('https://music.youtube.com/playlist?list=PLmus1');print('Musik:',T('#mList')[:50]);hier('Drake');print(T('#toast span'))
    g.click('[data-h=pod]');hier('https://music.youtube.com/playlist?list=PLmus1');print(T('#toast span'),'|',len(g.query_selector_all('#pList .block')),g.evaluate("mList.innerText==''"))
    g.click('.fol >> nth=1');g.wait_for_timeout(300);print(T('#mmini'),g.evaluate('[lastVid,lastStart]'));g.screenshot(path='f1.png')
    g.evaluate('zeit=600');g.click('#uV');print('spring',g.evaluate('zeit'));g.click('#uZ');print(T('#uZ'),g.evaluate('rate'));g.click('#uS');g.wait_for_timeout(200);print(T('.fol >> nth=1'));g.click('#ytX');g.evaluate('zeit=1')
    g.click('[data-t=start]');print('weiter',T('#sHeld'));g.click('#sHeld');g.wait_for_timeout(300);print('ab',g.evaluate('[lastVid,lastStart]'));g.evaluate('ende()');g.wait_for_timeout(200);g.click('#ytX');g.click('[data-t=hoeren]');print('Ende',T('.fol >> nth=1'))
    g.click('#pList [data-m]');g.wait_for_timeout(200);print(T('#qA'),g.input_value('#qO'));g.screenshot(path='f2.png');g.select_option('#qO','sch');g.wait_for_timeout(200);print(T('#toast span'));g.click('[data-t=schauen]');print(T('#yList'))
    g.evaluate("Store.get('quellen').then(q=>{q.forEach(x=>x.stand=1);return Store.set('quellen',q)})");g.wait_for_timeout(200)
    g.add_init_script('window.laenge=14');g.reload();g.wait_for_timeout(3500);print('auto',T('#toast span'));g.click('[data-t=schauen]');print(T('#yList'));print(g.evaluate('[document.documentElement.scrollWidth,innerWidth]'))
    add('https://www.youtube.com/playlist?list=PLvon');print('Start->Schauen',len(g.query_selector_all('#yList .pl')))
    b.close()
srv.kill()
