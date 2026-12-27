# 20 Start-Sounds, selbst berechnet. Je zwei Teile: A = Schriftzug geht auf (ab 0 s), B = Pizza (0 taucht auf, H ditscht auf, J springt hoch, U ist groß)
import sys, re, subprocess; sys.path.insert(0,'../runde7')
import numpy as np, klang as k
from klang import *
k.L=int(R*2.6); H,J,U=.56,.635,1.08
leer=lambda:np.zeros((k.L,2))
def gleit(d,f0,f1,ob=((1,1),),vib=0,form='exp'): # gleitender Ton
    t=t_(d); f=np.geomspace(f0,f1,len(t))*(1+vib*np.sin(2*np.pi*7*t)); p=2*np.pi*np.cumsum(f)/R; return sum(a*np.sin(n*p) for n,a in ob)*np.minimum(1,t/.015)*np.minimum(1,(d-t)/.03)
def boing(f,d=.7,ab=.2,hub=.32,tempo=13): t=t_(d); g=f*(1+hub*np.exp(-t*6)*np.sin(2*np.pi*tempo*t)); p=2*np.pi*np.cumsum(g)/R; return (np.sin(p)+.45*np.sin(2*p)+.25*np.sin(3*p)+.1*np.sin(5*p))*np.exp(-t/ab)*np.minimum(1,t/.003)*np.minimum(1,(d-t)/.05)
def plopp(f0,f1,d=.14,ab=.035): t=t_(d); f=f1+(f0-f1)*np.exp(-t/.02); return np.sin(2*np.pi*np.cumsum(f)/R)*np.exp(-t/ab)*np.minimum(1,t/.002)*np.minimum(1,(d-t)/.02)
def klack(f,d=.09,ab=.014): return svf(rausch(d),np.full(int(d*R),float(f)),5)*np.exp(-t_(d)/ab)*4+ton(f,d,ab*1.3,((1,.8),(2.7,.3)),.001)
def marim(f,ab=.16): return ton(f,.8,ab,((1,1),(3.93,.32),(9.2,.08)),.002)
def glocke(f,d=1.4,ab=.4): return ton(f,d,ab,((1,1),(2.0,.3),(2.76,.4),(5.4,.2),(8.9,.08)),.002)
def snare(g=1,ab=.05): d=.2; return g*(hp(rausch(d),1400)*np.exp(-t_(d)/ab)*.5+bumm(260,185,d,.03))
def becken(ab=.45,d=1.4): return hp(rausch(d),5200)*np.exp(-t_(d)/ab)*np.minimum(1,t_(d)/.002)*np.minimum(1,(d-t_(d))/.2)*.4
def quetsch(fs,d,auf=.03): # Akkordeon
    t=t_(d); s=sum(np.sin(2*np.pi*f*de*n*t+n*f)/n**.9 for f in fs for de in(.996,1,1.004) for n in range(1,12)); return lp(s,2600)*np.minimum(1,t/auf)*np.minimum(1,(d-t)/.07)*(1+.12*np.sin(2*np.pi*6*t))/len(fs)/3
def eck(d,f0,f1,duty=.5): t=t_(d); p=np.cumsum(np.geomspace(f0,f1,len(t)))/R; return lp(np.where(p%1<duty,1.,-1.),7000)*np.minimum(1,(d-t)/.01)*.4
def scratch(d,weg): # Schallplatte vor und zurück
    t=t_(d); v=np.interp(t,np.linspace(0,d,len(weg)),weg); v=lp(v,60); f=np.abs(v)*1500+60; p=np.cumsum(f)/R; s=2*(p%1)-1+.6*rausch(d); return svf(s,f*1.3+250,1.8)*np.minimum(1,np.abs(v)*1.6)*np.minimum(1,(d-t)/.02)
def glitzer(m,t0,t1,n,g,auf=True):
    for i in range(n): x=i/n; f=(2300+(x if auf else 1-x)*4300)*rng.uniform(.9,1.1); zu(m,ton(f,.7,.13,((1,1),(2.4,.2))),t0+(t1-t0)*x,g*rng.uniform(.5,1),rng.uniform(-.8,.8))
fall=lambda f1=2600,f2=420:wusch(.34,.1,1500,f1,f2,1.7)
hoch=lambda f=5200:wusch(.62,.42,420,f,1500,1.7)
def patsch(m,t,g,pan=0): zu(m,svf(rausch(.16),np.exp(kurve(.16,(0,np.log(2300)),(.05,np.log(700)),(.16,np.log(350)))),.9,'lp')*glatt(.16,.002,.026),t,g*1.5,pan); zu(m,bumm(210,85,.3,.06,.022),t,g,pan); zu(m,hp(lp(rausch(.5),7000),2200)*glatt(.5,.05,.1),t+.015,g*.12,-pan)
S=np.linspace
def v1():
    a,b=leer(),leer(); w=wusch(.75,.28,380,5200,1300); zu(a,w,0,1,S(-.9,.9,len(w)))
    zu(b,fall(),.22,.5); zu(b,bumm(190,95,.3,.06),H,.5); w=hoch(); zu(b,w,J,1,S(-.4,.4,len(w))); zu(b,ton(1318.5,1.2,.3,((1,1),(2,.25))),U,.12); zu(b,ton(1975.5,1.2,.28),U+.07,.09); return raum(a,.25),raum(b,.25)
def v2():
    a,b=leer(),leer(); w=wusch(.6,.24,300,2600,500,1.2); zu(a,w,0,1,S(-.8,.6,len(w))); zu(a,bumm(170,58,.7,.17),.2,.9)
    zu(b,fall(1500,250),.22,.5); zu(b,bumm(200,72,.4,.1),H,.8); zu(b,hoch(2600),J,.9); zu(b,bumm(190,55,.9,.24),U,1.1); return raum(handy(a,.6),.2),raum(handy(b,.6),.2)
def v3():
    a,b=leer(),leer()
    for i in range(3): w=wusch(.2,.09,500+i*200,2200+i*900,900,2); zu(a,w,i*.11,.6+.2*i,(-.8,0,.8)[i])
    zu(b,fall(3200,700),.22,.4); zu(b,plopp(300,170,.2,.05),H,.8)
    for i in range(4): zu(b,wusch(.2,.1,600+i*250,1900+i*1000,900,2),J+i*.1,.5+.17*i,(-.8,.8)[i%2])
    zu(b,hp(rausch(.3),6000)*glatt(.3,.004,.05),U+.02,.35); return raum(a,.15),raum(b,.18)
def v4():
    a,b=leer(),leer()
    for i,x in enumerate([0,.115,.215]): zu(a,wusch(.17,.08,420+i*130,1500+i*420,600+i*150,1.8),x,.7+.13*i,(-.7,.7)[i%2])
    patsch(a,.36,.9); zu(b,fall(1400,380),.22,.35); patsch(b,H,.75)
    for i in range(4): zu(b,wusch(.17,.08,420+i*130,1500+i*420,600+i*150,1.8),J+i*.1,.5+.12*i,(-.7,.7)[i%2])
    patsch(b,U,1); return raum(a,.12,.6),raum(b,.12,.6)
def kling(m,d,g,t,pan,h=1): o=sum(a*np.sin(2*np.pi*f*h*t_(d)+p)*np.exp(-t_(d)/x) for f,a,x,p in [(2140,.6,.5,0),(3370,.9,.42,1),(4715,.8,.34,2),(6260,.6,.26,3),(7930,.4,.2,1)]); zu(m,o*np.minimum(1,t_(d)/.004)*np.minimum(1,(d-t_(d))/.03),t,g,pan)
def v5():
    a,b=leer(),leer(); w=wusch(.4,.28,2200,9000,7000,3.2); zu(a,w,0,1.1,S(-.8,.6,len(w))); kling(a,1.3,.11,.26,.4)
    zu(b,wusch(.3,.12,6000,4200,1800,3),.22,.4); kling(b,.35,.08,H,0,.62); zu(b,klack(900),H,.5); w=wusch(.46,.4,1800,9500,8000,3); zu(b,w,J,1.1,S(.7,-.6,len(w))); kling(b,1.4,.13,U-.03,-.3,1.06); return raum(a,.2,1.2,9000),raum(b,.2,1.2,9000)
def feuer(d,s,hi): f=np.exp(kurve(d,(0,np.log(160)),(s,np.log(hi)),(d,np.log(170)))); fl=lp(rausch(d),24); fl=1+.5*fl/np.abs(fl).max(); return svf(rausch(d),f,.8,'lp')*kurve(d,(0,0),(s,1),(s+.3*(d-s),.45),(d,0))**1.5*fl
def glut(m,t0,t1,n):
    for _ in range(n): x=rng.uniform(t0,t1); zu(m,svf(rausch(.012),np.full(int(.012*R),rng.uniform(1800,6500)),3)*np.exp(-t_(.012)/.002),x,rng.uniform(.3,1),rng.uniform(-.8,.8))
def v6():
    a,b=leer(),leer(); zu(a,feuer(1.1,.2,1900),0,1,-.3); zu(a,feuer(1.1,.2,1900),0,1,.3); glut(a,.3,1.3,12)
    zu(b,feuer(.4,.12,700),.2,.4); zu(b,bumm(170,80,.35,.08),H,.8); zu(b,feuer(1.3,.4,3000),J,1.3,-.3); zu(b,feuer(1.3,.4,3000),J,1.3,.3); zu(b,bumm(120,50,.8,.2,.08),J+.3,.8); glut(b,.9,2.2,20); return raum(handy(a,.4),.12,.8),raum(handy(b,.4),.12,.8)
def v7():
    a,b=leer(),leer()
    for i in range(9): zu(a,klack(2600+(i%2)*500,.05,.006),i*.045,.35,.2) # Küchenuhr läuft
    zu(a,klack(1300),.42,.7); zu(b,klack(1900),.05,.35); zu(b,klack(1500),.28,.35); zu(b,klack(700,.12,.03),H,.9)
    for i in range(8): zu(b,klack(2600+i*160,.05,.006),J+i*.05,.25+.03*i)
    zu(b,glocke(2093,1.5,.5),U,.5,.1); return raum(a,.12,.6),raum(b,.2,1.1,8000)
def rasch(d,s): return svf(rausch(d),kurve(d,(0,700),(s,2600),(d,1100)),1)*kurve(d,(0,0),(s,1),(d,0))*(.55+.45*np.abs(lp(rausch(d),50))/.05).clip(0,1.6)
def v8():
    a,b=leer(),leer(); zu(a,rasch(.32,.2),0,.8,-.3); zu(a,klack(520,.12,.03),.3,1); zu(a,bumm(210,120,.2,.04),.3,.8) # Schachtel geht auf
    zu(b,rasch(.28,.1),.22,.3); zu(b,klack(380,.14,.035),H,1); zu(b,bumm(180,95,.25,.05),H,.8); zu(b,rasch(.42,.34),J,.8,.3); zu(b,klack(600,.12,.03),U-.02,1.1); zu(b,bumm(230,110,.25,.05),U-.02,1); return raum(a,.12,.5),raum(b,.12,.5)
def v9():
    a,b=leer(),leer(); zu(a,plopp(260,1150,.12,.03),.02,1); zu(a,bumm(240,150,.1,.03),.02,.5); zu(a,hp(rausch(1.1),5000)*glatt(1.1,.12,.3)*(1+.5*np.sin(2*np.pi*31*t_(1.1))),.06,.13)
    zu(b,gleit(.3,900,420,((1,1),)),.24,.12); zu(b,ton(1760,.4,.07,((1,1),(2.3,.5))),H,.4); zu(b,plopp(200,700,.12,.03),H,.6)
    for i in range(9): zu(b,plopp(380+i*130,620+i*190,.08,.02),J+i*.048,.4,rng.uniform(-.6,.6))
    zu(b,plopp(260,1500,.14,.035),U,1.1); zu(b,hp(rausch(1.2),5000)*glatt(1.2,.05,.35),U,.15); return raum(a,.18,.8,8000),raum(b,.18,.8,8000)
def v10():
    a,b=leer(),leer(); zu(a,plopp(280,900,.14,.035),.02,1); zu(b,plopp(700,1200,.09,.02),.02,.4); zu(b,gleit(.3,950,380),.24,.16); zu(b,boing(210,.5,.13),H,.7); zu(b,gleit(.42,300,1150),J,.28); zu(b,plopp(420,1350,.16,.045),U,1.1); return raum(a,.14,.6),raum(b,.14,.6)
def v11():
    a,b=leer(),leer(); zu(a,gleit(.42,480,1500,((1,1),(2,.18)),.015),0,.6); zu(b,gleit(.33,1500,430,((1,1),(2,.18)),.015),.22,.45); zu(b,boing(165,.8,.2),H,.75); zu(b,gleit(.4,420,1700,((1,1),(2,.18)),.015),J+.05,.5)
    zu(b,plopp(500,1500,.15,.04),U+.02,.8); return raum(a,.15,.7),raum(b,.15,.7)
def v12():
    a,b=leer(),leer(); zu(a,boing(300,.6,.16,.2,17),0,.7,-.2); zu(a,boing(400,.6,.16,.2,17),.13,.6,.2); zu(b,boing(140,.9,.24,.4,11),H,.9); zu(b,gleit(.4,260,900,((1,1),(2,.3)),.05),J+.02,.25); zu(b,boing(420,.8,.22,.22,16),U,.8); return raum(a,.12,.6),raum(b,.12,.6)
def v13():
    a,b=leer(),leer()
    for i,f in enumerate([523,659,784,1047]): zu(a,eck(.07,f,f,.25),i*.06,.6)
    zu(a,eck(.2,1319,1319,.25)*np.exp(-t_(.2)/.08),.24,.6); zu(b,eck(.32,1100,240),.23,.4); zu(b,eck(.07,190,110),H,.8); zu(b,rausch(.05)*np.exp(-t_(.05)/.012),H,.35); zu(b,eck(.4,260,1300,.25),J+.02,.5)
    for i,f in enumerate([784,988,1175]): zu(b,eck(.055 if i<2 else .45,f*2,f*2,.25)*(1 if i<2 else np.exp(-t_(.45)/.15)),U+i*.055,.55)
    return a,b
def tremolo(m,f,t,n,g): 
    for i in range(n): zu(m,zupf(f,.5,.75)+.8*zupf(f*1.0035,.5,.75),t+i*.062,g*(.5+.5*i/n),.25)
def akk(m,fs,t,g,d=1.4,dt=.026):
    for i,f in enumerate(fs): zu(m,zupf(f,d,.75)+.8*zupf(f*1.0035,d,.75),t+i*dt,g,-.5+i/len(fs))
def v14():
    a,b=leer(),leer(); tremolo(a,1174.7,0,5,.3); akk(a,[293.7,370,440,587.3,740],.32,.3); 
    for i,f in enumerate([1174.7,987.8,880,740]): zu(b,zupf(f,.4,.7),.24+i*.07,.35,.3-.2*i)
    zu(b,zupf(196,.6,.4),H,.7); zu(b,klack(500),H,.4)
    for i,f in enumerate([392,493.9,587.3,784,987.8,1174.7]): zu(b,zupf(f,.6,.75),J+.02+i*.065,.36,-.5+.2*i)
    akk(b,[196,392,493.9,587.3,784],U,.36,1.5); return raum(a,.22),raum(b,.24)
def v15():
    a,b=leer(),leer()
    for i,f in enumerate([523.3,659.3,784,1046.5]): zu(a,marim(f),i*.075,.6+.1*i,-.5+.33*i)
    for i,f in enumerate([1046.5,784,659.3,523.3]): zu(b,marim(f,.09),.24+i*.07,.35,.5-.33*i)
    zu(b,marim(261.6,.2),H,1)
    for i,f in enumerate([523.3,659.3,784,1046.5,1318.5]): zu(b,marim(f),J+.03+i*.08,.5+.07*i,-.5+.25*i)
    for f in [1046.5,1318.5,1568]: zu(b,marim(f,.35),U,.45)
    return raum(a,.2,1,6500),raum(b,.22,1.1,6500)
def v16():
    a,b=leer(),leer(); zu(a,quetsch([392,493.9,587.3],.17),0,.5); zu(a,quetsch([523.3,659.3,784],.5),.21,.6); zu(b,quetsch([784],.1),.24,.25); zu(b,quetsch([659.3],.1),.34,.25); zu(b,quetsch([587.3],.1),.44,.25); zu(b,quetsch([130.8,196],.13,.01),H,.8); zu(b,bumm(150,90,.25,.06),H,.5)
    zu(b,quetsch([392,493.9,587.3],.13),J+.08,.45); zu(b,quetsch([392,493.9,587.3],.13),J+.25,.5); zu(b,quetsch([261.6,523.3,659.3,784,1046.5],.85,.02),U,.9); zu(b,bumm(150,65,.4,.1),U,.6); return raum(a,.16,.9),raum(b,.16,.9)
def v17():
    a,b=leer(),leer(); n=18
    for i in range(n): zu(a,snare(.15+.6*i/n,.03),i*.027,1,.1)
    zu(a,snare(1.2,.07),.5,1); zu(a,bumm(170,60,.4,.1),.5,.8); zu(b,snare(.5,.03),.25,1,.4); zu(b,snare(.5,.03),.4,1,.2); zu(b,bumm(160,62,.4,.1),H,1)
    for i in range(16): zu(b,snare(.1+.5*i/16,.03),J+i*.027,1,-.1)
    zu(b,bumm(180,58,.6,.15),U,1.1); zu(b,snare(1,.07),U,1); zu(b,becken(),U,1.1,.2); return raum(handy(a,.5),.13,.7),raum(handy(b,.5),.15,.9,8000)
def v18():
    a,b=leer(),leer(); d=1.2; t=t_(d); f=np.exp(kurve(d,(0,np.log(260)),(.12,np.log(2500)),(d,np.log(300))))
    def ch(m,fs,t0,g):
        for i,q in enumerate(fs): s=sum(np.sin(2*np.pi*q*de*n*t+n*de*9)/n for de in(.9975,1.0025) for n in range(1,14)); zu(m,svf(s,f,.8,'lp')*glatt(d,.05,.35),t0,g,(-.5,.5,0,.3)[i%4])
    zu(a,bumm(150,52,.9,.25,.03),.03,1.1); ch(a,[110,220,329.6],.03,.22); w=rausch(.32)*S(0,1,int(.32*R))**2; zu(b,lp(hp(w,500),3500),.23,.25); zu(b,bumm(140,60,.5,.13,.03),H,.8); r=rausch(.42)*S(0,1,int(.42*R))**2; zu(b,svf(r,np.geomspace(500,6000,len(r)),1.2),J+.02,.6)
    zu(b,bumm(160,49,1.3,.35,.03),U,1.3); ch(b,[146.8,220,293.7,370,440],U,.24); return raum(handy(a,.9),.25,1.5),raum(handy(b,.9),.28,1.6)
def v19():
    a,b=leer(),leer(); zu(a,scratch(.5,[0,1,.1,-1.2,0,1.6,.2,0]),0,1.1); zu(b,scratch(.32,[0,.4,-1.4,-.7,0]),.22,.7); zu(b,bumm(170,58,.4,.11),H,1.1); zu(b,scratch(.44,[0,1,-.7,.3,1.2,2]),J,1); zu(b,bumm(170,55,.5,.14),U,1.1); zu(b,snare(1,.08),U,.9); zu(b,becken(.12,.5),U,.5); return raum(handy(a,.4),.08,.5),raum(handy(b,.6),.1,.6)
def v20():
    a,b=leer(),leer(); glitzer(a,0,.45,13,.3); w=wusch(.6,.3,900,6500,3000,1.2); zu(a,w,0,.25)
    glitzer(b,.24,.52,7,.18,False); zu(b,glocke(784,.6,.14),H,.7); glitzer(b,J,U,14,.3); zu(b,hoch(7000),J,.3)
    for i,f in enumerate([1046.5,1318.5,1568,2093]): zu(b,glocke(f,1.5,.45),U+i*.03,.2,-.4+.27*i)
    return raum(a,.4,1.6,9000),raum(b,.4,1.6,9000)
def laut(x):
    f=lambda y:(wavfile.write(A0+'/_.wav',R,(np.clip(y,-1,1)*32767).astype(np.int16)),float(re.findall(r'I:\s+(-?[\d.]+) LUFS',subprocess.run(['ffmpeg','-hide_banner','-i',A0+'/_.wav','-af','ebur128','-f','null','-'],capture_output=True,text=True).stderr)[-1]))[1]
    return (f(x)+f(hp(x,350)))/2
if __name__=='__main__':
    A0=sys.argv[1]; aus=int(.3*R); weich=lambda m:np.where(np.abs(m)>.6,np.sign(m)*(.6+.3*np.tanh((np.abs(m)-.6)/.3)),m)
    for i in range(1,21):
        k.rng=globals()['rng']=np.random.default_rng(i); c=[hp(x,32) for x in globals()[f'v{i}']()]
        for x in c: x[-aus:]*=np.linspace(1,0,aus)[:,None]
        s=max(np.abs(x).max() for x in c); c=[x/s for x in c]
        for _ in range(3): g=np.zeros((int(5.2*R),2)); g[int(.1*R):int(.1*R)+k.L]+=c[0]; g[int(1.4*R):int(1.4*R)+k.L]+=c[1]; q=10**((-16.5-laut(g))/20); c=[weich(x*q) for x in c]
        for n,x in zip('ab',c):
            e=np.nonzero(np.abs(x).max(1)>.0015)[0][-1]+1; x=x[:e]; x[-1000:]*=np.linspace(1,0,1000)[:,None]; w=f'{A0}/{i}{n}.wav'; wavfile.write(w,R,(x*32767).astype(np.int16)); subprocess.run(['ffmpeg','-v','error','-y','-i',w,'-c:a','libmp3lame','-b:a','128k',w[:-3]+'mp3'],check=True)
        en=lambda x:' '.join('%3d'%(1000*np.sqrt((x[int(t*R):int((t+.15)*R)]**2).mean()) if len(x)>t*R+9 else 0) for t in np.arange(0,1.8,.15)); print('%2d'%i,'Spitzen %.2f %.2f'%tuple(np.abs(x).max() for x in c),'| A',en(c[0]),'| B',en(c[1]),flush=True)
