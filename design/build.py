# Bettet logo.png in src.html ein -> index.html
import base64
u="data:image/png;base64,"+base64.b64encode(open("logo.png","rb").read()).decode()
h=open("src.html").read()
h=h.replace("-webkit-mask:url(LOGO)","-webkit-mask:var(--lg)").replace("mask:url(LOGO)","mask:var(--lg)").replace(":root{",":root{--lg:url("+u+");",1)
open("index.html","w").write(h)
