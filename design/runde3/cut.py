# Schneidet die Gemini-Bilder aus (blauer Hintergrund -> transparent) und legt sie in img/ ab
import sys,numpy as np
from PIL import Image,ImageFilter,ImageSequence
from scipy import ndimage as nd
U="original/"
rng=np.random.default_rng(3)
def key(f):
    a=np.asarray(Image.open(U+f).convert("RGB")).astype(float);m=a[...,:2].max(-1);s=(a[...,2]-m)/(a[...,2]+25)
    al=np.clip((.42-s)/.26,0,1)
    lab,n=nd.label(al>.3);sz=nd.sum(al>.3,lab,range(1,n+1));keep=np.isin(lab,[i+1 for i,z in enumerate(sz) if z>600]);al*=nd.binary_dilation(keep,iterations=2)
    al=nd.gaussian_filter(nd.minimum_filter(al,3),.6);a[...,2]=np.minimum(a[...,2],m*1.0)
    return np.dstack([a,al*255]),keep
def img(x):return Image.fromarray(np.clip(x,0,255).astype("uint8"),"RGBA")
def shadow(im,p=14):
    o=Image.new("RGBA",(im.width+2*p,im.height+2*p));sh=Image.new("RGBA",o.size,(40,8,0,0));al=Image.new("L",o.size);al.paste(im.getchannel("A").point(lambda v:int(v*.62)),(p,p+3));sh.putalpha(al.filter(ImageFilter.GaussianBlur(5)));sh.alpha_composite(im,(p,p));return sh
def baked(im,k):
    x=np.asarray(im).astype(float).copy();rgb=x[...,:3];h,w=x.shape[:2];noise=nd.gaussian_filter(rng.normal(size=(h,w)),5);noise/=noise.std();ed=nd.distance_transform_edt(x[...,3]>128);edge=np.exp(-ed/9)
    if k=="kaese":
        soft=np.dstack([nd.gaussian_filter(rgb[...,i],2.2) for i in range(3)]);rgb=soft*.97+[8,2,-16];sp=np.clip((noise-.7)*.6,0,1)[...,None]*.6;rgb=rgb*(1-sp)+np.array([168,98,38])*sp;rgb=rgb*(1-edge[...,None]*.16)
    elif k in("basilikum","rucola"):rgb=rgb*[.86,.8,.66]*(1-edge[...,None]*.25)
    else:rgb=rgb*[.98,.87,.74]*(1-edge[...,None]*.38)
    x[...,:3]=rgb;return img(x)
for f,ks in(("b53c6327-image.jpg",["kaese","salami","schinken"]),("536c88f6-image.jpg",["pilze","oliven","zwiebeln"]),("85fc61ea-image.jpg",["basilikum","rucola","parmesan"])):
    x,keep=key(f);H,W=keep.shape
    lab,n=nd.label(nd.binary_closing(keep,iterations=3));obs=sorted(nd.find_objects(lab),key=lambda s:-(s[0].stop-s[0].start)*(s[1].stop-s[1].start))[:12]
    obs.sort(key=lambda s:s[0].start+s[0].stop)
    for r,k in enumerate(ks):
        for c,s in enumerate(sorted(obs[r*4:r*4+4],key=lambda s:s[1].start)):
            y0,y1,x0,x1=s[0].start-3,s[0].stop+3,s[1].start-3,s[1].stop+3;im=img(x[y0:y1,x0:x1]);im.thumbnail((190,190),Image.LANCZOS)
            shadow(im).save(f"img/{k}{c}.webp",quality=84);shadow(baked(im,k)).save(f"img/{k}{c}b.webp",quality=84)
        print(k,im.size)
a,ka=key("dc3be610-image.jpg");b,kb=key("54468fb0-image.jpg");u=nd.find_objects((ka|kb).astype(int))[0];cy=(u[0].start+u[0].stop)//2;cx=(u[1].start+u[1].stop)//2;R=max(u[0].stop-u[0].start,u[1].stop-u[1].start)//2+4
for n,x in(("teig",a),("teigb",b)):img(x[cy-R:cy+R,cx-R:cx+R]).resize((800,800),Image.LANCZOS).save(f"img/{n}.webp",quality=86)
o=Image.open(U+"ac7e2513-image.jpg").convert("RGB");print("ofen",o.size);o.resize((900,round(900*o.height/o.width)),Image.LANCZOS).save("img/ofen.jpg",quality=84)
g=o.crop((0,int(o.height*.13),o.width,int(o.height*.5))).resize((300,220)).filter(ImageFilter.GaussianBlur(7));g.save("img/garten.jpg",quality=80)
fr=[];g=Image.open(U+"d38ff657-image.gif");print("gif",g.size,g.n_frames,g.info.get("duration"))
st=max(1,g.n_frames//40)
for i,q in enumerate(ImageSequence.Iterator(g)):
    if i%st:continue
    z=np.asarray(q.convert("RGB")).astype(float);al=np.clip((z.max(-1)-26)/115,0,1);z=np.where(al[...,None]>.01,z/np.maximum(z.max(-1,keepdims=True)/255,.12),0);fr.append(img(np.dstack([z,al*255])))
fr[0].save("img/feuer.webp",save_all=True,append_images=fr[1:],duration=max(30,(g.info.get("duration")or 40)*st),loop=0,quality=60,method=4)
