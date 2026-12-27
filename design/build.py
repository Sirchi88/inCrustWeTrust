# Bettet logo.png in die Quelldateien ein (src*.html -> index*.html)
import base64
u="data:image/png;base64,"+base64.b64encode(open("logo.png","rb").read()).decode()
for a,b in (("src.html","index.html"),("src-runde2.html","index-runde2.html")):
    h=open(a).read()
    h=h.replace("-webkit-mask:url(LOGO)","-webkit-mask:var(--lg)").replace("mask:url(LOGO)","mask:var(--lg)").replace(":root{",":root{--lg:url("+u+");",1)
    open(b,"w").write(h)
