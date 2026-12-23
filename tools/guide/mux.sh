D=71.05
ffmpeg -v error -y -framerate 60 -i ${1:-v60}/%05d.jpg -i bgm2.wav -t $D -af "afade=t=out:st=69.2:d=1.8" -c:v libx264 -preset medium -crf 18 -pix_fmt yuv420p -color_range tv -colorspace bt709 -color_primaries bt709 -color_trc bt709 -vf "scale=1080:1920:in_range=pc:out_range=tv:out_color_matrix=bt709" -c:a aac -b:a 192k -movflags +faststart ${2:-guide}.mp4
