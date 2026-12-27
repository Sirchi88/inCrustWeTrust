import base64,re,sys,io
from PIL import Image
K,P=sys.argv[1],'../../app/public/'; b=lambda f:base64.b64encode(open(f,'rb').read()).decode()
im=Image.open(P+'img/p-salami.webp'); im.thumbnail((520,520)); o=io.BytesIO(); im.save(o,'WEBP',quality=82)
c=''.join(f"@font-face{{font-family:{n};src:url(data:font/woff2;base64,{b(P+'schrift/'+f)}) format('woff2');font-weight:{w}}}\n" for n,f,w in [('Anton','anton.woff2','400'),('Archivo','archivo.woff2','100 900')])+f":root{{color-scheme:light;--logo:url(data:image/png;base64,{b(P+'img/logo.png')})}}\n"
h=open('src.html').read().replace('/*DATEN*/',c).replace('/*PIZZA*/','data:image/webp;base64,'+base64.b64encode(o.getvalue()).decode()).replace('/*KLANG*/',str([[b(f'{K}/{i}{n}.mp3') for n in 'ab'] for i in range(1,21)]))
open('index.html','w').write(h); print(len(h)//1024,'KB')
