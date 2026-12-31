#!/usr/bin/env python3
"""Werkzeug für die täglichen Vorschläge (nur Standardbibliothek).
  python3 vorschlaege/bauen.py stand            Was zuletzt vorkam (nicht wiederholen) und der laufende Klavier-Moment
  python3 vorschlaege/bauen.py feeds [Tage]     Neue Videos der Kanäle aus kanaele.json
  python3 vorschlaege/bauen.py liste ID...      Die 15 obersten Videos öffentlicher Playlists
  python3 vorschlaege/bauen.py fertig DATEI     Entwurf prüfen (YouTube bestätigt jedes Video), dann heute.json und verlauf.json schreiben
"""
import sys,json,re,html,urllib.request,pathlib,datetime,zoneinfo
D=pathlib.Path(__file__).parent;HEUTE=datetime.datetime.now(zoneinfo.ZoneInfo('Europe/Berlin')).date()
UA={'User-Agent':'MedienApp/1.0 (https://github.com/qiyanghh-pixel/medien)'}
hol=lambda u:urllib.request.urlopen(urllib.request.Request(u,headers=UA),timeout=20).read().decode()
def lies(n,leer):
    try:return json.loads((D/n).read_text())
    except FileNotFoundError:return leer
def video(i):
    d=json.loads(hol('https://www.youtube.com/oembed?format=json&url=https://www.youtube.com/watch?v='+i));return f"{d['title']} — {d['author_name']}"
FELD={'songs':(2,('titel','von','grund')),'klassik':(2,('komponist','titel','werk','von','grund')),'videos':(3,('titel','von','grund'))}
def fertig(datei):
    e=json.loads(pathlib.Path(datei).read_text());v=lies('verlauf.json',[]);alt={x['id'] for x in v if x['datum']!=str(HEUTE)};f=[];neu=[];ids=[]
    def text(x,k,n=70):
        t=x.get(k)
        if not isinstance(t,str) or not t.strip() or len(t)>n or re.search(r'[<>]',t):f.append(f'{k} fehlt oder ist zu lang (max. {n}): {t!r}')
    def pruef(x,ort,alt_ok=False):
        i=str(x.get('id',''))
        if not re.fullmatch(r'[\w-]{11}',i):return f.append(f'{ort}: keine Video-ID {i!r}')
        if i in ids:f.append(f'{ort}: {i} doppelt')
        ids.append(i)
        if i in alt and not alt_ok:f.append(f'{ort}: {i} gab es schon')
        try:print(f"  {ort:8} {i}  {x.get('titel') or x.get('von')}  =>  {video(i)}")
        except Exception as x2:f.append(f'{ort}: {i} nicht abspielbar oder nicht einbettbar ({x2})')
    for k,(n,felder) in FELD.items():
        l=e.get(k) or []
        if len(l)!=n:f.append(f'{k}: {len(l)} statt {n}')
        for x in l:
            for y in felder:text(x,y)
            pruef(x,k);neu.append({'datum':str(HEUTE),'art':k,'id':x.get('id'),'titel':f"{x.get('komponist') or x.get('von')}: {x.get('titel')}"})
    m=e.get('klavier') or {}
    for y in('stueck','teil','text'):text(m,y,120)
    if len(m.get('aufnahmen') or [])!=3:f.append('klavier: drei Aufnahmen nötig')
    for x in m.get('aufnahmen') or []:text(x,'von');pruef(x,'klavier',True)
    if f:print('\nNICHT GESPEICHERT:');[print(' -',x) for x in f];sys.exit(1)
    j,w,_=HEUTE.isocalendar();am=lies('heute.json',{}).get('klavier',{})
    m['woche']=f'{j}-W{w:02d}'
    if am.get('stueck')!=m['stueck'] or am.get('teil')!=m['teil']:neu.append({'datum':str(HEUTE),'art':'klavier','id':m['aufnahmen'][0]['id'],'titel':f"{m['stueck']}, {m['teil']}"})
    aus={'datum':str(HEUTE),**{k:[{a:x[a] for a in('id',*FELD[k][1])} for x in e[k]] for k in FELD},'klavier':{a:m[a] for a in('woche','stueck','teil','text')}|{'aufnahmen':[{'id':x['id'],'von':x['von']} for x in m['aufnahmen']]}}
    grenze=str(HEUTE-datetime.timedelta(days=180));v=[x for x in v if x['datum']>=grenze and x['datum']!=str(HEUTE)]+neu
    (D/'heute.json').write_text(json.dumps(aus,ensure_ascii=False,indent=1)+'\n');(D/'verlauf.json').write_text('[\n'+',\n'.join(json.dumps(x,ensure_ascii=False) for x in v)+'\n]\n');print('\nGespeichert für',HEUTE)
def stand():
    j,w,_=HEUTE.isocalendar();h=lies('heute.json',{});k=h.get('klavier',{});print('Heute:',HEUTE,'| Liste vom',h.get('datum'));print('Klavier-Moment:','läuft diese Woche noch, unverändert übernehmen:' if k.get('woche')==f'{j}-W{w:02d}' else 'NEU WÄHLEN, zuletzt:',json.dumps(k,ensure_ascii=False))
    print('Schon vorgekommen:');[print(' ',x['datum'],x['art'],x['id'],x['titel']) for x in lies('verlauf.json',[])]
def feeds(tage=21):
    alt={x['id'] for x in lies('verlauf.json',[])};ab=str(HEUTE-datetime.timedelta(days=int(tage)))
    for n,c in lies('kanaele.json',{}).items():
        try:x=hol('https://www.youtube.com/feeds/videos.xml?channel_id='+c)
        except Exception as e:print(n,'nicht erreichbar',e);continue
        for t in re.findall(r'<entry>(.*?)</entry>',x,re.S):
            g=lambda p:html.unescape(re.search(p,t)[1]);i,ti,d=g(r'<yt:videoId>([^<]*)'),g(r'<title>([^<]*)'),g(r'<published>([^<]{10})')
            if d>=ab and i not in alt and '/shorts/' not in t and '#' not in ti:print(d,i,n,'|',ti)
def liste(*ids):
    for p in ids:
        try:x=hol('https://www.youtube.com/feeds/videos.xml?playlist_id='+p)
        except Exception as e:print(p,'nicht erreichbar',e);continue
        for t in re.findall(r'<entry>(.*?)</entry>',x,re.S):
            g=lambda q:html.unescape(re.search(q,t)[1]);print(g(r'<yt:videoId>([^<]*)'),'|',g(r'<title>([^<]*)'),'|',g(r'<name>([^<]*)'))
if __name__=='__main__':
    a=sys.argv[1:] or ['?'];{'stand':stand,'feeds':feeds,'liste':liste,'fertig':fertig}.get(a[0],lambda *_:print(__doc__))(*a[1:])
