"""Draws images/table/lampa-sus-stinsa.webp, the lamp with its flame out, from
the lit one."""
from PIL import Image, ImageDraw, ImageEnhance, ImageFilter

from pictures import OUT


def main():
    im=Image.open(OUT / 'table' / 'lampa-sus.webp').convert('RGBA'); a=im.getchannel('A'); rgb=im.convert('RGB')
    cx,cy=147,149
    # the flame hides what lies under it: the same ring, from the other side
    turned=rgb.rotate(180,center=(cx,cy),resample=Image.BICUBIC)
    m=Image.new('L',im.size,0); d=ImageDraw.Draw(m)
    d.polygon([(146,70),(160,95),(172,125),(172,176),(122,176),(122,125),(134,95)],fill=255)
    rgb.paste(turned,(0,0),m.filter(ImageFilter.GaussianBlur(3)))
    S=4; W=im.size
    cap=Image.new('RGBA',(W[0]*S,W[1]*S),(0,0,0,0)); d=ImageDraw.Draw(cap)
    def disc(r,c): d.ellipse([(cx-r)*S,(cy-r)*S,(cx+r)*S,(cy+r)*S],fill=c)
    disc(32,(38,26,12,255))
    for r,c in [(31,(150,116,62)),(29,(120,90,46)),(25,(142,108,58)),(23,(112,84,43)),(19,(134,102,54)),(17,(60,42,20))]: disc(r,c+(255,))
    for k in range(40): # fine engraving
        r=18.5+k*0.33; 
        d.arc([(cx-r)*S,(cy-r)*S,(cx+r)*S,(cy+r)*S],k*47%360,k*47%360+130,fill=(70,50,24,90),width=1)
    d.rounded_rectangle([(cx-12)*S,(cy-5)*S,(cx+12)*S,(cy+5)*S],radius=4*S,fill=(24,17,10,255)) # the slot
    d.rounded_rectangle([(cx-10)*S,(cy-3)*S,(cx+10)*S,(cy+3)*S],radius=2*S,fill=(196,180,146,255)) # the wick
    d.rounded_rectangle([(cx-10)*S,(cy-3)*S,(cx+10)*S,(cy-0.5)*S],radius=1*S,fill=(40,30,22,255))
    rgb.paste(cap.resize(W,Image.LANCZOS).convert('RGB'),(0,0),cap.resize(W,Image.LANCZOS).getchannel('A'))
    rgb=ImageEnhance.Color(rgb).enhance(.6); rgb=ImageEnhance.Brightness(rgb).enhance(.55)
    out=rgb.convert('RGBA'); out.putalpha(a); out.save(OUT / 'table' / 'lampa-sus-stinsa.webp',quality=88,method=6)


if __name__ == '__main__':
    main()
