import sys
from PIL import Image
D='/tmp/claude-0/-home-user-robotgame/79f67a2b-8943-5103-bb7e-5a869ee2afeb/scratchpad/fr/'
n=int(sys.argv[1]) if len(sys.argv)>1 else 4
ims=[Image.open(D+'v%d.png'%i).convert('RGB') for i in range(n)];w,h=ims[0].size
W=Image.new('RGB',(w*2,h*((n+1)//2)))
for i,im in enumerate(ims):W.paste(im,((i%2)*w,(i//2)*h))
W.save(D+'all.jpg')
