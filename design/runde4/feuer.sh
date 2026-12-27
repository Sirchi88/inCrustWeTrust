#!/bin/sh
# Macht aus dem Flammen-GIF (360x640, 10 Bilder/s) ein weiches Zeitlupen-Video
ffmpeg -v error -y -stream_loop 1 -i ../runde3/original/d38ff657-image.gif -filter_complex "
[0:v]format=yuv420p,crop=360:584:0:0,hqdn3d=6:5:8:8,setpts=1.3*PTS,minterpolate=fps=30:mi_mode=mci:mc_mode=aobmc:me_mode=bidir:vsbmc=1,scale=540:876:flags=lanczos,gblur=.9,curves=all='0/0 .12/0 .45/.42 1/1',eq=saturation=1.35:contrast=1.1,split=3[a][b][c];
[a]trim=0:4,setpts=PTS-STARTPTS,format=gbrp[a1];
[b]trim=1.9:5.9,setpts=PTS-STARTPTS,hflip,scale=700:1136,crop=540:876:80:260,gblur=5,eq=brightness=-.03,format=gbrp[b1];
[c]trim=0:4,setpts=PTS-STARTPTS,gblur=26,eq=saturation=1.4[c1];
[a1][b1]blend=all_mode=screen:all_opacity=.8,format=gbrp[ab];[c1]format=gbrp[c2];[ab][c2]blend=all_mode=screen:all_opacity=.55,format=yuv420p[v]" -map "[v]" -t 4 /tmp/claude-0/s/954398177758/scratchpad/feuer.y4m
S=/tmp/claude-0/s/954398177758/scratchpad
ffmpeg -v error -y -i $S/feuer.y4m -c:v libx264 -profile:v high -crf 24 -preset slow -pix_fmt yuv420p -movflags +faststart -an img/feuer.mp4 &
ffmpeg -v error -y -i $S/feuer.y4m -c:v libvpx-vp9 -crf 36 -b:v 0 -row-mt 1 -cpu-used 4 -an img/feuer.webm & wait
