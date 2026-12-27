# bettet Logo und alle Bilder in index.html ein
import base64,json,glob,os
b=lambda f:base64.b64encode(open(f,"rb").read()).decode()
I={}
for f in sorted(glob.glob("../runde3/img/*"))+sorted(glob.glob("img/*")):
    n,e=os.path.splitext(os.path.basename(f))
    if f.endswith("runde3/img/feuer.webp") or n=="garten":continue
    if e==".webm":n+="w"
    I[n]=[{".jpg":"image/jpeg",".mp4":"video/mp4",".webm":"video/webm"}.get(e,"image/webp"),b(f)]
h=open("src.html").read().replace("LOGODATA","data:image/png;base64,"+b("../logo.png")).replace("BILDDATEN",json.dumps(I,separators=(",",":")))
open("index.html","w").write(h);print(len(h)//1024,"KB")
