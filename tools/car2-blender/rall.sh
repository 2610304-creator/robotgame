#!/bin/bash
# preview every grunt car: front 3/4 + rear 3/4 -> rgall.jpg
BPY=${BPY:-python3}   # a Python with the bpy module (e.g. a venv with "pip install bpy")
cd "$(dirname "$0")"
for g in ${CARS:-g1 g2 g3 g4 g5}; do
  ONLY=$g RX=700 RY=440 timeout 600 $BPY rg.py -- x '[[5.2,2.0,6.2,0,.6,.1],[-4.8,2.3,-5.8,0,.6,0]]' r_$g 2>&1 | grep -i error
done
python3 - <<P
from PIL import Image
import os
cs=os.environ.get('CARS','g1 g2 g3 g4 g5').split()
ims=[[Image.open('r_%s%d.png'%(g,i)).convert('RGB') for i in range(2)] for g in cs]
w,h=ims[0][0].size; o=Image.new('RGB',(w*2,h*len(cs)))
for r,row in enumerate(ims):
  for i,im in enumerate(row): o.paste(im,(i*w,r*h))
o.save('rgall.jpg',quality=85)
P
