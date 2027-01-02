"""App-Icon: Kinokatze als Pixel Art auf 36 x 36 Punkten. Aufruf: python3 icons/zeichnen.py (braucht Pillow).
Weitere Farben: katzenteile(F=Fell, h1/h2=Kopfhoerer ...), Himmel: 'gelb' oder 'abend'."""
import os
from PIL import Image,ImageDraw
import math
N=36;K='#1b1a24'
H=lambda c:tuple(int(c[i:i+2],16) for i in (1,3,5))+(255,)
class L:
    def __init__(s):s.p={}
    def r(s,x,y,w,h,c):
        for i in range(x,x+w):
            for j in range(y,y+h):s.p[i,j]=c
        return s
    def d(s,c,*P):
        for x,y in P:s.p[x,y]=c
        return s
    def weg(s,*P):
        for q in P:s.p.pop(q,None)
        return s
    def o(s,cx,cy,rx,ry,c):   # Ellipse, Mitte auch auf .5
        for x in range(N):
            for y in range(N):
                if ((x+.5-cx)/rx)**2+((y+.5-cy)/ry)**2<=1:s.p[x,y]=c
        return s
    def art(s,x,y,t,f):       # Zeichnung aus Zeichen
        for j,z in enumerate(t):
            for i,k in enumerate(z):
                if k in f:s.p[x+i,y+j]=f[k]
        return s
    def rand(s,c=K,ecken=False):
        q=dict(s.p);n=[(1,0),(-1,0),(0,1),(0,-1)]+([(1,1),(-1,1),(1,-1),(-1,-1)] if ecken else [])
        for x,y in s.p:
            for a,b in n:
                if (x+a,y+b) not in s.p:q[x+a,y+b]=c
        s.p=q;return s
def bild(*ls):
    im=Image.new('RGBA',(N,N))
    for l in ls:
        for (x,y),c in l.p.items():
            if 0<=x<N and 0<=y<N:im.putpixel((x,y),H(c))
    return im.convert('RGB')
def wolke(l,x,y,w,c='#ffffff'):l.r(x+2,y,w-5,1,c).r(x,y+1,w,2,c)
def funke(l,x,y,c='#ffd64d',m='#fff1a8'):l.r(x-1,y,3,1,c).r(x,y-2,1,5,c).r(x-2,y,5,1,c).d(m,(x,y))

STD=dict(F='#f5a04a',D='#cf7526',ohr='#ff9fb0',M='#fff3df',B='#ff8f7a',auge=K,glanz='#ffffff',nase='#e2384f',mund=K,h1='#2f6fd6',h2='#3b8fe0',hh='#7fb6ff',hl='#9ad6f7',hd='#2a5cb0',t1='#e2384f',t2='#ffffff',rand=K,innen=None)
def himmel(art='abend',w=36,h=36):
    b=L()
    if art=='abend':
        for i,c in enumerate(['#4a4a9c','#6d5fb5','#a873bd','#e08fb0']):b.r(0,i*9,36,9,c)
        b.d('#ffffff',(3,12),(8,2),(33,15),(2,20),(33,25),(28,1));funke(b,4,6)
        m=L().o(31,6,3.2,3.2,'#ffe9a0');[m.p.pop(q,None) for q in list(m.p) if ((q[0]+.5-32.6)/2.7)**2+((q[1]+.5-4.8)/2.7)**2<=1];b.p.update(m.p)
    else:
        b.r(0,0,36,27,'#ffcf1f').r(0,27,36,9,'#f2b00f');wolke(b,0,3,8,'#ffe68a');wolke(b,28,23,9,'#ffe68a');funke(b,31,5,'#ffffff','#ffffff');b.d('#ffffff',(2,14),(33,12))
    return b
def katzenteile(**kw):
    c={**STD,**kw};F=c['F'];R=c['rand']
    h=L().r(11,7,14,2,c['h1']).r(8,8,4,2,c['h1']).r(24,8,4,2,c['h1']).r(6,10,3,5,c['h1']).r(27,10,3,5,c['h1']).rand(R);h.r(12,7,11,1,c['hh'])
    k=L().o(18,18,10.3,7.6,F).r(9,25,18,11,F).r(7,30,22,6,F)
    k.art(8,5,['.aa....','.aaa...','aaaaa..','aaaaaa.','aaaaaaa','aaaaaaa'],{'a':F}).art(21,5,['....aa.','...aaa.','..aaaa','.aaaaaa','aaaaaaa','aaaaaaa'],{'a':F}).r(13,10,10,3,F);k.rand(R)
    g=L().art(9,7,['a...','aa..','aaa.','.aa.'],{'a':c['ohr']}).art(23,7,['...a','..aa','.aaa','.aa.'],{'a':c['ohr']})
    g.r(15,10,1,3,c['D']).r(17,10,2,4,c['D']).r(20,10,1,3,c['D']).o(18,20.8,4.6,3.4,c['M'])
    for x in (12,21):g.r(x,16,3,4,c['auge']).d(c['glanz'],(x,16),(x+1,16),(x,17))
    if c.get('pup'):
        for x in (12,21):g.r(x,16,3,4,c['auge']).r(x+1,17,1,3,K).d('#ffffff',(x,16))
    g.r(17,19,2,1,c['nase']).d(c['mund'],(15,20),(16,21),(17,20),(18,20),(19,21),(20,20)).r(9,20,3,1,c['B']).r(24,20,3,1,c['B'])
    o=L().r(4,14,4,8,c['h2']).r(28,14,4,8,c['h2']).rand(R);o.r(4,15,1,6,c['hl']).r(31,15,1,6,c['hd'])
    p=L()
    for i,x in enumerate(range(12,24)):p.r(x,28,1,8,c['t1'] if (i//2)%2==0 else c['t2'])
    p.o(13.6,27.2,2.2,1.8,'#fff6d6').o(17,26.4,2.4,2,'#fff6d6').o(20.4,26.6,2.3,1.9,'#fff6d6').o(22.6,27.4,1.7,1.5,'#fff6d6').rand(R);p.d('#ffd64d',(13,27),(16,26),(18,25),(21,27),(20,26),(23,27))
    f=L().r(9,31,3,3,F).r(24,31,3,3,F).rand(R)
    if c['innen']:   # dunkles Fell: feine hellere Linien statt schwarzer Kontur an den Pfoten
        f.p={q:(c['innen'] if v==R else v) for q,v in f.p.items()}
    return [h,k,g,o,p,f]
def orange():return bild(himmel('gelb'),*katzenteile(F='#f58a2e',D='#bf5c14'))

if __name__=='__main__':
    R=os.path.dirname(os.path.abspath(__file__));m=orange();m.save(R+'/36.png')
    for n in (180,192,512):(m.resize((180,180),0) if n==180 else m.resize((1080,1080),0).resize((n,n),Image.LANCZOS)).save(f'{R}/{n}.png',optimize=True)
