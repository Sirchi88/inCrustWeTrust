# scharfe Salami (roetlicher) aus den vorhandenen Salamibildern
from PIL import Image,ImageEnhance
for i in range(4):
    m=Image.open(f"../runde3/img/salami{i}b.webp").convert("RGBA");a=m.getchannel("A");r,g,b=m.convert("RGB").split()
    m=Image.merge("RGB",(r.point(lambda v:min(255,int(v*1.22))),g.point(lambda v:int(v*.82)),b.point(lambda v:int(v*.6))));m=ImageEnhance.Contrast(m).enhance(1.15);m.putalpha(a);m.save(f"/tmp/claude-0/s/954398177758/scratchpad/scharf{i}.webp",quality=90)
