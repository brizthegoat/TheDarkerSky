#!/bin/sh
# Makes a voice sound like it comes over a good radio: tools/radio.sh in.mp3 out.mp3
ffmpeg -v error -y -i "$1" -f lavfi -i "anoisesrc=color=pink:amplitude=0.05:duration=30" -filter_complex "[0:a]adelay=350|350,apad=pad_dur=0.35,highpass=f=280,highpass=f=280,lowpass=f=4200,equalizer=f=1700:t=q:w=1.1:g=5,acompressor=threshold=0.09:ratio=5:attack=4:release=90:makeup=3,asoftclip=type=tanh:threshold=0.75,volume=0.9[v];[1:a]highpass=f=700,lowpass=f=5200,volume=0.35[n];[v][n]amix=inputs=2:duration=first:normalize=0,afade=t=in:d=0.03,alimiter=limit=0.9" -b:a 128k "$2"
