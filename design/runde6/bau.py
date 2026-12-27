import base64,io,json,os,sys
from PIL import Image
H=os.path.dirname(os.path.abspath(__file__));P=H+'/../../app/public/';b=lambda d,m:f'data:{m};base64,'+base64.b64encode(d).decode()
def bild(f,g,q=82):
    i=Image.open(f);i.thumbnail((g,g*3));o=io.BytesIO();i.save(o,'WEBP',quality=q);return b(o.getvalue(),'image/webp')
I=P+'img/';B=dict(grund=bild(sys.argv[1],780,86),logo=b(open(I+'logo.png','rb').read(),'image/png'),salami=bild(I+'p-salami.webp',760),diavolo=bild(I+'p-diavolo.webp',520),schinken=bild(I+'p-schinken.webp',520),mozzarella=bild(I+'p-mozzarella.webp',520),klein=bild(I+'p-salami.webp',150),teig=bild(I+'teig.webp',700),blatt=bild(I+'basilikum0.webp',300),salami0=bild(I+'salami0.webp',160),kaese0=bild(I+'kaese0.webp',160),basilikum0=bild(I+'basilikum0.webp',160))
s=''.join(f"@font-face{{font-family:{n};src:url({b(open(P+'schrift/'+f,'rb').read(),'font/woff2')});font-weight:{w}}}" for n,f,w in(('Anton','anton.woff2','400'),('Archivo','archivo.woff2','400 700')))
h=open(H+'/src.html').read().replace('/*DATEN*/',s).replace('/*BILDER*/{}',json.dumps(B));open(H+'/index.html','w').write(h);print(len(h)//1024,'KB')
