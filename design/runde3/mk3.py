# baut index.html (Logo eingebettet, Bilder liegen in img/)
import base64
u="data:image/png;base64,"+base64.b64encode(open("../logo.png","rb").read()).decode()
open("index.html","w").write(open("src.html").read().replace("LOGODATA",u))
