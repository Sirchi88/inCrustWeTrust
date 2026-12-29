# Schneidet die Gemini-Bilder aus original/ frei und legt sie in ../public/img ab.
# Aufruf im Ordner werkzeug: python3 -I bilder.py
import numpy as np
from PIL import Image,ImageFilter
from scipy import ndimage as nd
Z="../public/img/";rng=np.random.default_rng(3)
img=lambda x:Image.fromarray(np.clip(x,0,255).astype("uint8"),"RGBA")
def key(f,pink=False):
    a=np.asarray(Image.open("original/"+f).convert("RGB")).astype(float)
    if pink:m=a[...,1];s=(np.minimum(a[...,0],a[...,2])-m)/(np.minimum(a[...,0],a[...,2])+25)
    else:m=a[...,:2].max(-1);s=(a[...,2]-m)/(a[...,2]+25)
    al=np.clip((.42-s)/.26,0,1);lab,n=nd.label(al>.3);sz=nd.sum(al>.3,lab,range(1,n+1))
    keep=np.isin(lab,[i+1 for i,z in enumerate(sz) if z>600]);al*=nd.binary_dilation(keep,iterations=2)
    al=nd.gaussian_filter(nd.minimum_filter(al,3),.6)
    if pink:
        x=np.maximum(0,np.minimum(a[...,0],a[...,2])-m);a[...,0]-=x;a[...,2]-=x
    else:a[...,2]=np.minimum(a[...,2],m)
    return np.dstack([a,al*255]),keep
def shadow(im,p=14):
    o=Image.new("RGBA",(im.width+2*p,im.height+2*p));sh=Image.new("RGBA",o.size,(40,8,0,0));al=Image.new("L",o.size)
    al.paste(im.getchannel("A").point(lambda v:int(v*.62)),(p,p+3));sh.putalpha(al.filter(ImageFilter.GaussianBlur(5)));sh.alpha_composite(im,(p,p));return sh
def baked(im,k):
    x=np.asarray(im).astype(float).copy();r=x[...,:3];ed=np.exp(-nd.distance_transform_edt(x[...,3]>128)/9)[...,None]
    if k=="gorgonzola":
        r=np.dstack([nd.gaussian_filter(r[...,i],1.6) for i in range(3)])+[6,0,-18];n=nd.gaussian_filter(rng.normal(size=r.shape[:2]),5);n/=n.std();s=np.clip((n-.9)*.6,0,1)[...,None]*.5;r=r*(1-s)+np.array([172,104,44])*s;r=r*(1-ed*.2)
    elif k=="spinat":r=r*[.82,.78,.66]*(1-ed*.3)
    elif k=="knoblauch":r=r*[.98,.88,.68]*(1-ed*[.25,.45,.6])
    x[...,:3]=r;return img(x)
def raster(f,ks,back=None,pink=False,size=190):
    x,keep=key(f,pink);bx=key(back)[0] if back else None
    lab,n=nd.label(nd.binary_closing(keep,iterations=6));o=sorted(nd.find_objects(lab),key=lambda s:-(s[0].stop-s[0].start)*(s[1].stop-s[1].start))[:12]
    o.sort(key=lambda s:s[0].start+s[0].stop)
    for r,k in enumerate(ks):
        for c,s in enumerate(sorted(o[r*4:r*4+4],key=lambda s:s[1].start)):
            q=np.s_[s[0].start-3:s[0].stop+3,s[1].start-3:s[1].stop+3];im=img(x[q]);im.thumbnail((size,size),Image.LANCZOS);shadow(im).save(f"{Z}{k}{c}.webp",quality=84)
            if back:b=img(bx[q]);b.thumbnail((size,size),Image.LANCZOS)
            else:b=baked(im,k) if k in("gorgonzola","spinat","knoblauch") else im
            shadow(b).save(f"{Z}{k}{c}b.webp",quality=84)
        print(k,im.size)
raster("scharf-paprika-peperoni.jpg",["scharf","paprika","peperoni"],"scharf-paprika-peperoni-gebacken.jpg")
raster("spinat-knoblauch-gorgonzola.jpg",["spinat","knoblauch","gorgonzola"],pink=True)
raster("sossen.jpg",["knobioel","chilioel","pesto"])
# Pizzaschieber: oberes Blech exakt mittig im Quadrat, Stiel laeuft unten raus
x,k=key("schieber.jpg");s=nd.find_objects(nd.binary_dilation(k,iterations=2).astype(int))[0];im=img(x[s[0].start:s[0].stop,s[1].start:s[1].stop]);print("schieber",im.size);im.save(Z+"schieber.webp",quality=86)
# Flaschen: Umriss Zeile fuer Zeile fuellen, klares Glas durchscheinend machen
K=[(128,32),(133,35),(168,35),(170,31),(200,33),(222,36),(242,41)]
FORM={"cola":K,"spezi":K,"spezi2":[(128,31),(133,34),(168,34),(170,30),(200,31),(236,34)],"energy":[(225,32),(230,35),(264,35),(266,32),(290,37),(316,43)],
 "schorle":[(114,28),(122,35),(134,36),(136,35),(158,35),(162,32),(200,35),(236,40)]}
MITTE={"cola":178.5,"spezi":377.5,"spezi2":573,"energy":768.5,"sprudel":967,"still":1165.5,"helles":284.5,"alkfrei":543.5,"schorle":800,"rotwein":1058.5}
ALT={}
def flaschen(f,ns,boden):
    a=np.asarray(Image.open("original/"+f).convert("RGB")).astype(float);H=a.shape[0];ys=np.arange(H)
    bg=nd.gaussian_filter1d(np.median(np.concatenate([a[:,:60],a[:,-60:]],1),1),9,axis=0)[:,None,:]
    for nme in ns:
        c=MITTE[nme];x0=int(c)-90;p=a[:,x0:x0+180];b=np.broadcast_to(bg,p.shape);xs=np.arange(180)+x0+.5
        if nme in("sprudel","still"):half=ALT["cola"]*1.012
        else:
            e=np.abs(p-b).max(-1)>30;e=nd.binary_opening(e,iterations=1);ok=e.any(1)
            half=np.where(ok,np.minimum(c-xs[e.argmax(1)],xs[179-e[:,::-1].argmax(1)]-c),0)+.5;half=nd.median_filter(half,9)
            if nme in FORM:
                fy,fh=zip(*FORM[nme]);z=fy[-1];half=np.where(ys<z+4,np.interp(ys,fy,fh,left=0),half);half[z+4:]=np.maximum.accumulate(half[z+4:z+60]).tolist()+half[z+60:].tolist()
            half[boden+1:]=0;ref=np.median(half[boden-60:boden-30]);u=np.clip((ys-(boden-14))/14,0,1);half=np.where((ys>boden-30)&(ys<=boden),ref*(1-.16*u**3),half)
            half[:np.argmax(ok)]=0;half=np.where(half>0,nd.gaussian_filter1d(half,.8),0)
        ALT[nme]=half;m=np.clip(half[:,None]-np.abs(xs[None]-c)+.2,0,1)*(half[:,None]>0);top=np.argmax(half>0)
        lum=p.mean(-1);bl=b.mean(-1);chroma=p.max(-1)-p.min(-1)
        klar=np.clip((26-chroma)/10,0,1)*np.clip((lum-120)/40,0,1);klar[:top+(41 if nme!="schorle" else 22)]=0;klar=nd.gaussian_filter(klar,.7)
        if nme in("rotwein","helles","alkfrei"):klar[:]=0
        t=lum/bl;dark=np.clip(1-t,0,1);hell=np.clip((lum-bl)/(255-bl),0,1);rand=np.clip(1-(half[:,None]-np.abs(xs[None]-c))/5,0,1)*.22
        ga=np.clip(.2+dark*1.15+hell*.75+rand,0,1);q=np.clip((dark*1.15+rand)/ga,0,1)[...,None];gl=np.array([62,88,82.])*q+255*(1-q)
        al=(1-klar)+klar*ga;rgb=(p*(1-klar)[...,None]+gl*(klar*ga)[...,None])/np.maximum(al,.01)[...,None]
        im=img(np.dstack([rgb,al*m*255]));im=im.crop(im.getbbox());print(nme,im.size);im.thumbnail((400,520),Image.LANCZOS);im.save(f"{Z}{nme}.webp",quality=86)
flaschen("getraenke1.jpg",["cola","spezi","spezi2","energy","sprudel","still"],657)
flaschen("getraenke2.jpg",["helles","alkfrei","schorle","rotwein"],682)
# Tomaten: weisser Hintergrund, der graue Schatten hat kaum Farbe und faellt dadurch weg
def tomaten():
    a=np.asarray(Image.open("original/tomaten.jpg").convert("RGB")).astype(float);ch=nd.gaussian_filter(a.max(-1)-a.min(-1),.7);al=np.clip((ch-34)/34,0,1)
    lab,n=nd.label(al>.4);sz=nd.sum(al>.4,lab,range(1,n+1));k=nd.binary_fill_holes(nd.binary_closing(lab==1+int(np.argmax(sz)),iterations=3));innen=nd.binary_erosion(k,iterations=3)
    al=np.where(innen,1,al*nd.binary_dilation(k,iterations=2));w=np.maximum(al,.05)[...,None];rgb=(a-245*(1-w))/w;im=img(np.dstack([rgb,al*255]));im=im.crop(im.getbbox());im.thumbnail((420,420),Image.LANCZOS);im.save(Z+"tomaten.webp",quality=88);print("tomaten",im.size)
tomaten()
# Thunfisch: vier Haeufchen im Raster 2 mal 2
def thunfisch():
    x,keep=key("thunfisch.jpg");lab,n=nd.label(nd.binary_closing(keep,iterations=6));o=sorted(nd.find_objects(lab),key=lambda s:-(s[0].stop-s[0].start)*(s[1].stop-s[1].start))[:4];o.sort(key=lambda s:(s[0].start>400,s[1].start))
    for c,s in enumerate(o):
        im=img(x[s[0].start-3:s[0].stop+3,s[1].start-3:s[1].stop+3]);im.thumbnail((190,190),Image.LANCZOS);shadow(im).save(f"{Z}thunfisch{c}.webp",quality=84)
        b=np.asarray(im).astype(float).copy();ed=np.exp(-nd.distance_transform_edt(b[...,3]>128)/8)[...,None];b[...,:3]=b[...,:3]*[.95,.86,.74]*(1-ed*[.2,.3,.38]);shadow(img(b)).save(f"{Z}thunfisch{c}b.webp",quality=84);print("thunfisch",im.size)
thunfisch()
x,k=key("tiramisu.jpg");im=img(x);im=im.crop(im.getbbox());im.thumbnail((760,760),Image.LANCZOS);im.save(Z+"tiramisu.webp",quality=88);print("tiramisu",im.size)
# Fior di Latte im Julienne-Schnitt: roh und gebacken liegen an derselben Stelle, darum derselbe Ausschnitt
def fior():
    x,k=key("fior-julienne.jpg");y,kb=key("fior-julienne-gebacken.jpg")
    # Der duenn geschmolzene Rand spiegelt den blauen Grund grau: dort scheint stattdessen die Sosse durch
    g=y[...,:3];kalt=np.clip((26-(g[...,0]-g[...,2]))/20,0,1)*np.clip((205-g.mean(-1))/50,0,1);kalt=nd.gaussian_filter(kalt,.8)[...,None];hell=g.mean(-1,keepdims=True)/190;y[...,:3]=g*(1-kalt)+np.array([238,186,140])*np.clip(hell,.55,1.05)*kalt
    # Weiter schmelzen: Stifte verbiegen sich, Kanten verlaufen, der Rand sinkt weich in die Sosse. Glanz und Roeststellen bleiben vom Foto
    r2=np.random.default_rng(5);H,W=y.shape[:2];wel=lambda r,a:(lambda n:n/n.std()*a)(nd.gaussian_filter(r2.normal(size=(H,W)),r));dy,dx=wel(20,7)+wel(8,2),wel(20,7)+wel(8,2);yy,xx=np.mgrid[0:H,0:W]
    al=y[...,3]/255;vor=y[...,:3]*al[...,None];vor=np.dstack([nd.map_coordinates(vor[...,i],[yy+dy,xx+dx],order=1) for i in range(3)]);al=nd.map_coordinates(al,[yy+dy,xx+dx],order=1)
    w=lambda r:np.dstack([nd.gaussian_filter(vor[...,i],r) for i in range(3)])/np.maximum(nd.gaussian_filter(al,r),.02)[...,None]
    fein=w(.8);weich=w(8);m=weich*.45+w(2.5)*.2+fein*.35;roest=np.clip((fein[...,0]-fein[...,2]-75)/50,0,1)[...,None];m=m*(1-roest)+fein*roest;m=(m-200)*.92+212+np.array([5,1,-3])
    zu=nd.binary_closing(np.pad(al>.4,20),iterations=8)[20:-20,20:-20].astype(float);neu=np.clip((nd.gaussian_filter(zu,4)+wel(4,.05)-.4)/.3,0,1);rand=np.exp(-nd.distance_transform_edt(neu>.5)/5)[...,None];m=m*(1-rand*.35)+np.array([226,150,96])*rand*.35
    y=np.dstack([np.clip(m,0,255),neu*245]);kb=neu>.3
    lab,n=nd.label(nd.binary_closing(np.pad(kb|k,9),iterations=8)[9:-9,9:-9]);o=sorted(nd.find_objects(lab),key=lambda s:-(s[0].stop-s[0].start)*(s[1].stop-s[1].start))[:4];o.sort(key=lambda s:(s[0].start>400,s[1].start))
    for c,s in enumerate(o):
        q=np.s_[s[0].start-3:s[0].stop+3,s[1].start-3:s[1].stop+3]
        for a,e in((x,""),(y,"b")):im=img(a[q]);im.thumbnail((240,240),Image.LANCZOS);shadow(im,16).save(f"{Z}kaese{c}{e}.webp",quality=86)
        print("fior",im.size)
fior()
