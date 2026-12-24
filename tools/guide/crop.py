# 사진첩과 사이드 그림에서 쓸 부분만 오린다
from PIL import Image
def c(a,b,y0,y1):
    i=Image.open(f'f/{a}.png');s=i.width/(358 if a=='c_side' else 390);i.crop((0,int(y0*s),i.width,min(i.height,int(y1*s)))).save(f'f/{b}.png')
c('n_album','n_album2',100,500);c('n_see','n_see2',140,540);c('c_side','c_side2',338,564)
