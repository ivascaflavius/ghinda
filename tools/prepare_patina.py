"""Makes the wear that lies over the cards: hands, stains, bent corners. Six
kinds, so no two cards in a hand are alike. The game shows them faintly on worn
cards and fully on old ones (.age in style.css).

    python3 tools/prepare_patina.py      (needs pillow, opencv-python, numpy)
"""
from pathlib import Path

import cv2
import numpy as np
from PIL import Image, ImageDraw

OUT = Path(__file__).resolve().parent.parent / 'images'
W, H = 320, 520
KINDS = 6
WORN = .56  # the same as in style.css

def noise(r,s,k=1):
    n=cv2.GaussianBlur(r.normal(0,1,(H,W)).astype(np.float32),(0,0),s); return n/np.abs(n).max()
def make(seed,strength):
    r=np.random.default_rng(seed); yy,xx=np.mgrid[:H,:W].astype(np.float32)
    edge=np.minimum.reduce([xx,yy,W-1-xx,H-1-yy])+noise(r,9)*7
    corner=np.minimum.reduce([np.hypot(xx-a,yy-b) for a in(0,W) for b in(0,H)])+noise(r,8)*12
    dark=.34*np.exp(-np.maximum(edge,0)/9)+.30*np.exp(-np.maximum(corner,0)/26)     # hands
    dark+=.10*np.clip(noise(r,40)+.15,0,1)+.05*np.clip(noise(r,3),0,1)       # stains and grain
    for _ in range(r.integers(1,3)):                       # a ring or a drop
        x,y,q=r.uniform(.1,.9)*W,r.uniform(.1,.9)*H,r.uniform(8,20); d=np.hypot(xx-x,yy-y)+noise(r,5)*4
        dark+=.13*np.exp(-((d-q)/2.2)**2)+.05*(d<q)
    dark*=strength; dark+=.05*strength  # yellowed all over
    a=np.clip(dark,0,.8); col=np.dstack([np.full((H,W),v,np.float32) for v in(104,64,22)])
    # creases: bent corners, one soft fold; a light broken line with a shadow beside it
    light=np.zeros((H,W),np.float32); shade=np.zeros((H,W),np.float32)
    def crease(p,q,wd,al):
        nonlocal light,shade
        n=14; t=np.linspace(0,1,n); pts=np.stack([p[0]+(q[0]-p[0])*t+r.normal(0,1.3,n),p[1]+(q[1]-p[1])*t+r.normal(0,1.3,n)],1)
        L=np.zeros((H,W),np.uint8); cv2.polylines(L,[np.int32(pts*8)],False,255,wd,cv2.LINE_AA,3)
        l=L/255*(np.clip(.65+noise(r,4)*1.1,0,1)); light=np.maximum(light,l*al)
        S=cv2.GaussianBlur(np.roll(L,(2,2),(0,1)),(0,0),2.2)/255; shade=np.maximum(shade,S*al*.75)
    cs=[(0,0,1,1),(W,0,-1,1),(0,H,1,-1),(W,H,-1,-1)]; r.shuffle(cs)
    for k,(x,y,dx,dy) in enumerate(cs[:r.integers(1,3)]):
        u,v=r.uniform(38,70),r.uniform(45,85); crease((x+dx*u,y),(x,y+dy*v),2,.75*strength)
        m=((xx-x)*dx/u+(yy-y)*dy/v)<1; shade+= .10*strength*m
    if r.random()<.75:
        y=r.uniform(.28,.72)*H; crease((0,y),(W,y+r.uniform(-45,45)),1,.42*strength)
    a2=1-(1-a)*(1-np.clip(shade,0,.6)); al=1-(1-a2)*(1-light)
    rgb=np.where(light[...,None]>.02,col*(1-light[...,None])+np.array([250,240,214])*light[...,None],col)
    # worn edge: tiny pale nicks
    return np.dstack([rgb[...,::-1],al*255]).astype(np.uint8)


def main():
    made = [Image.fromarray(cv2.cvtColor(make(11 + i, 1.9), cv2.COLOR_BGRA2RGBA)) for i in range(KINDS)]
    for i, one in enumerate(made):
        one.save(OUT / 'cards' / f'patina-{i}.webp', quality=55, alpha_quality=70, method=6)
    # The corner of one card, three times, to choose from in the settings.
    card = Image.open(OUT / 'cards' / 'rosu-as.webp').convert('RGBA')
    ground = Image.open(OUT / 'table-tall.webp').convert('RGBA').crop((200, 300, 500, 480))
    for name, much in (('noi', 0), ('purtate', WORN), ('vechi', 1)):
        over = made[0].copy()
        over.putalpha(over.getchannel('A').point(lambda a: round(a * much)))
        worn = Image.alpha_composite(card, over)
        shape = Image.new('L', card.size)
        ImageDraw.Draw(shape).rounded_rectangle((0, 0, W - 1, H - 1), 19, fill=255)
        one = ground.copy()
        one.paste(worn, (22, 18), shape)
        one.convert('RGB').save(OUT / 'setari' / f'carti-{name}.webp', quality=84, method=6)


if __name__ == '__main__':
    main()
