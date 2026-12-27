# Sechs Start-Sounds, komplett selbst berechnet (keine fremden Aufnahmen). Logo bei 0 s, Schriftzug ab 1,16 s
import numpy as np, subprocess, sys, re
from scipy.signal import fftconvolve, butter, sosfilt
from scipy.io import wavfile
R=44100; L=int(R*3.4); W=1.16; rng=np.random.default_rng(7)
def leer(): return np.zeros((L,2))
def zu(m,s,t,g=1,pan=0):
    i=int(t*R); s=np.asarray(s)
    if s.ndim==1:
        p=np.clip(np.broadcast_to(pan,s.shape),-1,1); s=np.stack([s*np.cos((p+1)*np.pi/4),s*np.sin((p+1)*np.pi/4)],1)*1.2
    n=min(len(s),L-i); m[i:i+n]+=s[:n]*g
def t_(d): return np.arange(int(d*R))/R
def kurve(d,*p): t=t_(d); return np.interp(t,[x for x,_ in p],[y for _,y in p])
def glatt(d,auf,ab): # weich an, exponentiell aus
    t=t_(d); return np.minimum(1,t/auf)**2*np.exp(-np.maximum(0,t-auf)/ab)*np.minimum(1,(d-t)/.02)
def svf(x,f,q,art='bp'): # Filter mit wandernder Frequenz
    o=np.empty_like(x); a=b=0.; k=1/q; G=np.tan(np.pi*np.minimum(f,18000)/R)
    for i in range(len(x)):
        g=G[i]; v3=x[i]-b; a1=1/(1+g*(g+k)); v1=a1*a+g*a1*v3; v2=b+g*a1*a+g*g*a1*v3; a=2*v1-a; b=2*v2-b; o[i]=v1*k if art=='bp' else v2 if art=='lp' else x[i]-k*v1-v2
    return o
def rausch(d): return rng.standard_normal(int(d*R))
def lp(x,f): return sosfilt(butter(2,f,fs=R,output='sos'),x,axis=0)
def hp(x,f): return sosfilt(butter(2,f,'high',fs=R,output='sos'),x,axis=0)
def raum(m,g,dauer=1.2,hell=5000):
    n=int(dauer*R); t=np.arange(n)/R; h=rng.standard_normal((n,2))*np.exp(-t*6.9/dauer)[:,None]; h[:int(.012*R)]=0; h=hp(lp(h,hell),220); h/=np.sqrt((h**2).sum(0)); return m+g*np.stack([fftconvolve(m[:,c],h[:,c])[:L] for c in(0,1)],1)
def ton(f,d,ab,ob=((1,1),),auf=.003): t=t_(d); return sum(a*np.sin(2*np.pi*f*n*t)*np.exp(-t*(.6+.4*n)/ab) for n,a in ob)*np.minimum(1,t/auf)*np.minimum(1,(d-t)/.03)
def bumm(f0,f1,d,ab,gleit=.04): t=t_(d); f=f1+(f0-f1)*np.exp(-t/gleit); return np.sin(2*np.pi*np.cumsum(f)/R)*np.exp(-t/ab)*np.minimum(1,t/.002)*np.minimum(1,(d-t)/.03)
def wusch(d,spitze,f0,f1,f2,q=1.6): # Luftzug: Tonhöhe und Lautstärke steigen zur Spitze und fallen ab
    f=np.exp(kurve(d,(0,np.log(f0)),(spitze,np.log(f1)),(d,np.log(f2)))); e=kurve(d,(0,0),(spitze,1),(d,0)); e=np.where(t_(d)<spitze,e**2.2,e**2.6); r=rausch(d); return (svf(r,f,q)+.45*svf(r,f*2.1,q*1.3))*e
def zupf(f,d,hell=.5,daempf=.996): # gezupfte Saite (Karplus-Strong)
    n=int(R/f); b=lp(rng.uniform(-1,1,n*3),1500+9000*hell)[n:2*n]; b-=b.mean(); m=int(d*R); o=np.empty(m); b=list(b); i=0
    for k in range(m): v=b[i]; j=(i+1)%n; o[k]=v; b[i]=daempf*(.5*v+.5*b[j]); i=j
    return o/np.abs(o).max()*np.exp(-t_(d)/.42)*np.minimum(1,(d-t_(d))/.3)[:m]

def handy(m,g): # Handy-Lautsprecher können keinen Bass: Obertöne dazu, damit das Bumm auch dort ankommt
    b=lp(m,130); k=np.abs(b).max(); return m+g*k*hp(lp(np.tanh(b/k*5),1600),190)

def swish():
    m=leer(); a=wusch(.62,.2,500,3200,900); zu(m,a,0,.8,np.linspace(-.7,.5,len(a))); b=wusch(.8,.33,380,5200,1300); zu(m,b,W-.05,1.15,np.linspace(-.95,.95,len(b)))
    zu(m,bumm(150,62,.5,.12),W+.27,.34); zu(m,ton(1318.5,1.2,.32,((1,1),(2,.25),(3,.08))),W+.3,.1,.2); zu(m,ton(1975.5,1.2,.28,((1,1),(2,.2))),W+.37,.075,-.2); return raum(m,.28)
def messer():
    m=leer()
    def kling(d,g,t,pan,h=1):
        o=sum(a*np.sin(2*np.pi*f*h*t_(d)+p)*np.exp(-t_(d)/x) for f,a,x,p in [(2140,.6,.5,0),(3370,.9,.42,1),(4715,.8,.34,2),(6260,.6,.26,3),(7930,.4,.2,1),(9480,.25,.13,2)]); zu(m,o*np.minimum(1,t_(d)/.004)*np.minimum(1,(d-t_(d))/.03),t,g,pan)
    s=wusch(.3,.2,2600,7600,6000,3); zu(m,s,0,.75,-.4); kling(1.1,.07,.17,-.3)
    s=wusch(.46,.34,2200,9500,7000,3.2); zit=1+.35*np.sin(2*np.pi*61*t_(.46)); zu(m,s*zit,W-.02,1.25,np.linspace(-.8,.7,len(s))); kling(1.8,.13,W+.3,.45,1.06); zu(m,hp(rausch(.02),3000)*np.exp(-t_(.02)/.004),W+.3,.3,.4); return raum(m,.22,1.4,9000)
def flamme():
    m=leer(); r=lp(rausch(1.1),900); e=glatt(1.1,.05,.22); zu(m,svf(rausch(1.1),np.exp(kurve(1.1,(0,np.log(180)),(.09,np.log(900)),(1.1,np.log(140)))),.8,'lp')*e,0,.95); zu(m,bumm(95,42,.8,.2,.07),.02,.75)
    d=1.7; f=np.exp(kurve(d,(0,np.log(160)),(.3,np.log(2300)),(.7,np.log(700)),(d,np.log(180)))); fl=lp(rausch(d),24); fl=1+.5*fl/np.abs(fl).max(); e=kurve(d,(0,0),(.28,1),(.6,.5),(d,0))**1.5
    for p in(-.5,.5): zu(m,svf(rausch(d),f,.8,'lp')*e*fl,W-.03,.85,p)
    zu(m,bumm(105,45,.9,.26,.09),W+.2,.85)
    for _ in range(34): # Glut knistert
        x=.25+rng.random()**1.2*2.6; k=.012; zu(m,svf(rausch(k),np.full(int(k*R),rng.uniform(1800,6500)),3)*np.exp(-t_(k)/.002),x,rng.uniform(.25,1.1)*max(.15,1-x/3.2),rng.uniform(-.8,.8))
    return raum(handy(m,.4),.14,.8,3500)
def tadumm():
    m=leer()
    def schlag(t,g,f): zu(m,bumm(f*2.6,f,1.1,.3,.028),t,g); zu(m,lp(rausch(.05),1700)*np.exp(-t_(.05)/.011),t,g*.75); zu(m,bumm(f*5,f*3,.2,.05),t,g*.3)
    schlag(0,.55,58); schlag(.2,.95,49); schlag(W+.02,.6,58); schlag(W+.24,1.1,49)
    d=1.9; t=t_(d); f=np.exp(kurve(d,(0,np.log(260)),(.16,np.log(2700)),(d,np.log(300))))
    for fq,g,p in[(98,.5,0),(146.83,.42,-.5),(196,.4,.5),(246.94,.34,-.3),(293.66,.26,.3)]:
        s=sum(np.sin(2*np.pi*fq*de*n*t+n*de*9)/n for de in(.9975,1.0025) for n in range(1,15)); zu(m,svf(s,f,.8,'lp')*glatt(d,.07,.5),W+.24,g*.62,p)
    return raum(handy(m,1.1),.3,1.8,4200)
def teig():
    m=leer()
    def patsch(t,g,pan=0): # Teig klatscht auf den Tisch, Mehl staubt
        zu(m,svf(rausch(.16),np.exp(kurve(.16,(0,np.log(2300)),(.05,np.log(700)),(.16,np.log(350)))),.9,'lp')*glatt(.16,.002,.026),t,g*1.5,pan); zu(m,bumm(210,78,.35,.07,.022),t,g*1.05,pan); zu(m,hp(lp(rausch(.5),7000),2200)*glatt(.5,.05,.1),t+.015,g*.1,-pan)
    patsch(.02,.95); patsch(.3,.45,.25)
    for i,x in enumerate([0,.115,.215,.3]): # Teig wirbelt durch die Luft und landet
        s=wusch(.17,.08,420+i*130,1500+i*420,600+i*150,1.8); zu(m,s,W-.02+x,.62+.13*i,(-.7,.7)[i%2])
    patsch(W+.52,1.15); return raum(handy(m,.25),.13,.6,4500)
def mandoline():
    m=leer(); G=dict(d4=293.66,g4=392,h4=493.88,d5=587.33,fis5=739.99,g5=783.99,h5=987.77,d6=1174.66)
    def zz(n,t,g,pan=0,d=1.5): f=G[n]; zu(m,zupf(f,d,.75)+.8*zupf(f*1.0035,d,.75),t,g,pan)
    for i,(n,g) in enumerate([('d5',.34),('g5',.36),('h5',.42)]): zz(n,.02+i*.085,g,-.35+.35*i,1.2)
    for i in range(6): zz('d6',W+i*.062,.13+.035*i,.25,.5) # Tremolo
    for i,n in enumerate(['g4','h4','d5','g5','h5']): zz(n,W+.4+i*.026,.34,-.5+.25*i,1.75)
    zu(m,zupf(98,1.6,.3),W+.4,.42); zu(m,ton(2349.3,1.5,.5,((1,1),(2.76,.35),(5.4,.12))),W+.43,.1,.4); return raum(m,.26,1.3,6500)
N=[swish,messer,flamme,tadumm,teig,mandoline]
if __name__=='__main__':
    a=sys.argv[1]
    for i,f in enumerate(N):
        m=hp(f(),32); m[-int(.25*R):]*=np.linspace(1,0,int(.25*R))[:,None]; m/=np.abs(m).max(); w=f'{a}/k{i+1}.wav'
        laut=lambda x: (wavfile.write(w,R,(x*32767).astype(np.int16)),float(re.findall(r'I:\s+(-?[\d.]+) LUFS',subprocess.run(['ffmpeg','-hide_banner','-i',w,'-af','ebur128','-f','null','-'],capture_output=True,text=True).stderr)[-1]))[1]
        voll=lambda x: (laut(x)+laut(hp(x,350)))/2 # halb Kopfhörer, halb Handy-Lautsprecher
        for _ in range(3): # alle sechs gleich laut, Spitzen weich begrenzt
            m*=10**((-15.5-voll(np.clip(m,-1,1)))/20); m=np.where(np.abs(m)>.6,np.sign(m)*(.6+.32*np.tanh((np.abs(m)-.6)/.32)),m)
        wavfile.write(w,R,(m*32767).astype(np.int16)); subprocess.run(['ffmpeg','-v','error','-y','-i',w,'-c:a','libmp3lame','-b:a','192k',f'{a}/k{i+1}.mp3'],check=True)
        en=[np.sqrt((m[int(x*R):int((x+.2)*R)]**2).mean()) for x in np.arange(0,3.3,.2)]; print(i+1,f.__name__,'Spitze %.2f'%np.abs(m).max(),' '.join('%3d'%(v*1000) for v in en))
