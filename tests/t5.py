import os;WURZEL=os.path.dirname(os.path.dirname(os.path.abspath(__file__)));os.makedirs('/tmp/medien-tests',exist_ok=True);os.chdir('/tmp/medien-tests')
import json,re,subprocess,time,io,wave
from playwright.sync_api import sync_playwright
srv=subprocess.Popen(['python3','-m','http.server','8799','-d',WURZEL],stdout=-3,stderr=-3);time.sleep(1)
buf=io.BytesIO();w=wave.open(buf,'wb');w.setnchannels(1);w.setsampwidth(1);w.setframerate(8000);w.writeframes(b'\x80'*8000*120);w.close();WAV=buf.getvalue()
art=lambda c:f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 9" width="320" height="180"><rect width="16" height="9" fill="{c}"/></svg>'
YT='''window.YT={Player:function(id,o){const P=this;document.getElementById(id).outerHTML='<iframe id="ytBox" srcdoc="<body style=background:#234>"></iframe>';let l=null;
P.cuePlaylist=x=>{l=x.list=='PLbad'?null:Array.from({length:11},(_,i)=>'vidvidvid'+String(i).padStart(2,'0'));setTimeout(()=>l?o.events.onStateChange({data:5}):o.events.onError({data:2}),50)};P.getPlaylist=()=>l;P.loadVideoById=i=>{window.lastVid=i;setTimeout(()=>o.events.onStateChange({data:1}),30)};P.stopVideo=P.pauseVideo=()=>{};window.ende=()=>o.events.onStateChange({data:0});setTimeout(()=>o.events.onReady(),20)}};onYouTubeIframeAPIReady();'''
def route(r):
    u=r.request.url
    if '127.0.0.1' in u:return r.continue_()
    if 'iframe_api' in u:return r.fulfill(body=YT,content_type='text/javascript')
    if 'oembed' in u:return r.fulfill(body=json.dumps(dict(title='Ein ziemlich langer Videotitel über Neurophysiologie '+u[-2:],author_name='Kanal')),content_type='application/json',headers={'access-control-allow-origin':'*'})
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
    g=c.new_page();g.on('pageerror',lambda e:print('ERR',e));g.on('console',lambda m:m.type=='error' and print('CON',m.text[:200]))
    ext=set();g.on('request',lambda r:'127.0.0.1' not in r.url and not r.url.startswith('data') and ext.add(r.url.split('/')[2]))
    g.goto('http://127.0.0.1:8799/');g.wait_for_timeout(1200);g.screenshot(path='b0.png');print('leer, fremde Server:',ext)
    ops=json.load(open(WURZEL+'/tests/beispiel.json'));imp=json.dumps(dict(app='medien',version=1,liste={o['path'][6:]:o['data'] for o in ops}))
    g.click('#impo');g.fill('#bT',imp);g.click('#bR');g.wait_for_timeout(1500);print('importiert',g.evaluate('Object.keys(Store.list()).length'))
    def add(t):g.click('[data-t=start]');g.fill('#addI',t);g.click('#addF .main');g.wait_for_timeout(900)
    add('https://www.youtube.com/playlist?list=PLabc123')
    def lauf(id,link=''):
        g.evaluate(f"oeffneTitel('{id}')");g.click('#run');g.wait_for_timeout(150)
        if link:g.fill('#lk',link);g.press('#lk','Tab');g.wait_for_timeout(200)
    lauf('beispiel-27');g.click('#close');lauf('beispiel-6');g.fill('#runI','42');g.press('#runI','Tab');g.wait_for_timeout(200);g.click('#close')
    lauf('beispiel-17','netflix.com/title/123');g.click('#runP');g.click('#runP');g.wait_for_timeout(200);g.screenshot(path='b1.png');print(g.get_attribute('#lG','href'),g.input_value('#runI'));g.click('#close')
    lauf('beispiel-10');g.fill('#runI','9');g.press('#runI','Tab');g.wait_for_timeout(200);print('Deckel',g.input_value('#runI'));g.click('#close')
    g.click('[data-t=start]');g.wait_for_timeout(200);print(g.inner_text('#sW').replace('\n','|'));print(g.inner_text('#sB').replace('\n','|'))
    g.click('[data-plus]');g.wait_for_timeout(200);g.click('[data-fin]');g.wait_for_timeout(200);print(g.inner_text('#toast span'));g.screenshot(path='b2.png',full_page=True);g.click('#toast button');g.wait_for_timeout(200);print(g.inner_text('#sW').replace('\n','|')[:90])
    g.click('[data-t=liste]');g.select_option('#stat','laeuft');g.wait_for_timeout(300);print('laeuft',len(g.query_selector_all('.r')));g.screenshot(path='b3.png');print(g.evaluate('[document.documentElement.scrollWidth,innerWidth]'))
    g.evaluate("oeffneTitel('beispiel-17')");g.fill('#lk','javascript:alert(1)');g.press('#lk','Tab');g.wait_for_timeout(200);print(g.inner_text('#toast span'),g.get_attribute('#lG','href'))
    b.close()
srv.kill()
