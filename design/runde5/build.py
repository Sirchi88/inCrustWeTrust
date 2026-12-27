# Baut index.html aus src.html, alle Bilder und Schriften stecken in der Datei
import base64, io, os
from PIL import Image
A='../../app/public/'; b=lambda d:base64.b64encode(d).decode(); r=lambda p:open(A+p,'rb').read()
def klein(p,w,f='WEBP'):
    i=Image.open(A+p).convert('RGBA'); i.thumbnail((w,w)); o=io.BytesIO(); i.save(o,f,quality=84); return b(o.getvalue())
v=''.join(f'--{n}:url(data:image/webp;base64,{b(r(f"img/{n}.webp"))});' for n in 'cola spezi spezi2 energy sprudel still'.split())
v+=f'--pizza:url(data:image/webp;base64,{klein("img/p-salami.webp",420)});--logo:url(data:image/png;base64,{klein("img/logo.png",260,"PNG")});'
s=''.join(f'@font-face{{font-family:{n};src:url(data:font/woff2;base64,{b(r(f"schrift/{f}.woff2"))}) format("woff2");font-weight:{g};font-display:swap}}' for n,f,g in(('Anton','anton','400'),('Archivo','archivo','400 700'),('Caveat','caveat','700')))
open('index.html','w').write(open('src.html').read().replace('/*DATEN*/',s+':root{'+v+'}'))
print(os.path.getsize('index.html')//1024,'KB')
