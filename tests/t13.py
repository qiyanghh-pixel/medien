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
    if 'oembed' in u:return r.fulfill(body=json.dumps(dict(title=('Abendmusik' if 'PLzwei' in u else 'Klavierabend') if 'playlist' in u else 'Ein ziemlich langer Videotitel über Neurophysiologie '+u[-2:],author_name='Kanal')),content_type='application/json',headers={'access-control-allow-origin':'*'})
    if 'hq720' in u and '03/' in u:return r.fulfill(status=404,body=art('#999').replace('320','120').replace('180','90'),content_type='image/svg+xml',headers={'access-control-allow-origin':'*'})
    if 'ytimg' in u:return r.fulfill(body=art('#%02x7a90'%((int((re.search(r'(\d\d)/\w\w',u) or [0,5])[1])*20))),content_type='image/svg+xml',headers={'access-control-allow-origin':'*'})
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
    c.add_init_script("Object.defineProperty(navigator,'standalone',{value:true});Object.defineProperty(screen,'height',{value:956})");g=c.new_page();g.on('pageerror',lambda e:print('ERR',e));g.on('console',lambda m:m.type=='error' and print('CON',m.text[:200]))
    g.goto('http://127.0.0.1:8799/');g.wait_for_timeout(1500);g.screenshot(path='a0.png')
    def add(t):g.fill('#addI',t);g.click('#addF .main');g.wait_for_timeout(900)
    T=lambda q:g.inner_text(q).replace('\n','|')
    ob=lambda:g.evaluate("document.documentElement.style.setProperty('--oben','56px')")
    ops=json.load(open(WURZEL+'/tests/beispiel.json'));g.evaluate("t=>Store.restore(t)",json.dumps(dict(app='medien',version=1,liste={o['path'][6:]:o['data'] for o in ops})));g.reload();g.wait_for_timeout(900)
    ob=0;weg=lambda:g.evaluate('document.querySelectorAll("[popover]:popover-open").forEach(x=>x.hidePopover())')
    def bild(n):weg();g.wait_for_timeout(200);g.screenshot(path=n)
    print('oben',g.evaluate("[getComputedStyle(kante).height,document.elementFromPoint(220,4).id,document.body.firstElementChild.id]"))
    g.click('[data-t=hoeren]');g.click('[data-h=mus]');bild('n0.png');add('https://www.youtube.com/playlist?list=PLmus');g.wait_for_timeout(500)
    print(T('#mTabs'),'|',T('#mCap'));bild('n1.png');g.evaluate('mFlow.scrollTo(3*mFlow.firstElementChild.getBoundingClientRect().width,0)');g.wait_for_timeout(700);print('gewischt',T('#mTi'),[x[:12] for x in g.evaluate("[...mFlow.querySelectorAll('button>img')].slice(2,5).map(i=>i.src)")]);bild('n2.png')
    g.mouse.click(428,400);g.wait_for_timeout(900);print('Nachbar',T('#mTi'));g.mouse.click(220,400);g.wait_for_timeout(400);print('spielt',g.evaluate('[lastVid,document.body.className]'),T('#yPos'));bild('n3.png')
    g.click('#yMin');g.wait_for_timeout(300);print('klein',T('#mTi'),g.text_content('#mWo'),g.evaluate('Math.round(mFlow.scrollLeft)'));bild('n4.png');g.click('#mZu');g.wait_for_timeout(300);print('Zufall',g.get_attribute('#ytDone','aria-pressed'),g.evaluate('lastVid'));g.click('#ytX');g.wait_for_timeout(200);print(g.text_content('#mWo'))
    g.click('[data-t=start]');g.click('[data-t=hoeren]');g.wait_for_timeout(300);print('Stelle bleibt',T('#mTi'),g.evaluate('Math.round(mFlow.scrollLeft)'))
    add('https://www.youtube.com/playlist?list=PLzwei');g.wait_for_timeout(500);print('zwei',T('#mTabs'));g.click('#mTabs button >> nth=1');g.wait_for_timeout(300);print(g.text_content('#mWo'));g.click('[data-ma=liste]');print('Liste',len(g.query_selector_all('#mList .pl')),g.is_visible('#mCov'));bild('n5.png')
    g.click('[data-ma=cover]');g.click('[data-t=start]');g.click('[data-mo=dunkel]');g.click('[data-t=hoeren]');bild('n6.png');g.reload();g.wait_for_timeout(700);g.click('[data-t=hoeren]');print('gemerkt',g.is_visible('#mCov'),g.evaluate('[document.documentElement.scrollWidth,innerWidth]'));g.click('[data-t=liste]');g.click('#vC');g.wait_for_timeout(300);bild('n7.png')
    print('Kipp',g.evaluate("[...flow.querySelectorAll('.an button')].slice(0,5).map(b=>getComputedStyle(b).transform.slice(0,60))"),g.evaluate("flow.querySelectorAll('.an').length+'/'+flow.children.length"))
    g.evaluate("flow.scrollTo(12*flow.firstElementChild.getBoundingClientRect().width,0)");g.wait_for_timeout(1500);print('Bilder',g.evaluate("[...flow.querySelectorAll('button>img')].map(i=>i.src.slice(0,5)+i.naturalWidth).join(' ')"),T('#cT'),g.evaluate("flow.querySelectorAll('.an').length"));bild('n8.png')
    g.evaluate("flow.style.scrollSnapType='none';flow.scrollBy(82,0)");g.wait_for_timeout(300);bild('n9.png')
    b.close()
srv.kill()
