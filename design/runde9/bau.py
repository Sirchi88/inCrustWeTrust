import base64,json,subprocess,sys
I,P=sys.argv[1],'../../app/public/'; b=lambda f:base64.b64encode(open(f,'rb').read()).decode(); B=[]
for i in range(1,21): subprocess.run(['convert',f'{I}/i{i}.png','-filter','Lanczos','-resize','420x420','-quality','86',f'{I}/i{i}.webp'],check=True); B.append('data:image/webp;base64,'+b(f'{I}/i{i}.webp'))
c=''.join(f"@font-face{{font-family:{n};src:url(data:font/woff2;base64,{b(P+'schrift/'+f)}) format('woff2');font-weight:{w}}}\n" for n,f,w in [('Anton','anton.woff2','400'),('Archivo','archivo.woff2','100 900')])
h=open('src.html').read().replace('/*DATEN*/',c).replace('/*BILDER*/',json.dumps(B)); open('index.html','w').write(h); print(len(h)//1024,'KB')
