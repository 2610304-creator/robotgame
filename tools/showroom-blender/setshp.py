# replace a JS-built showroom piece in src/09b-cyber-showroom.js by its Blender version: python3 setshp.py "<name>" bNN "<sub>"
import sys,re
p='/home/user/robotgame/src/09b-cyber-showroom.js';s=open(p).read();name,bl,sub=sys.argv[1:4]
i=s.index("SHP.push({name:'%s'"%name);a=s.rfind('\n// ',0,i)+1
j=s.find('\n// ',i);j=j+1
s=s[:a]+"// %s (Blender %s)\nSHP.push({name:'%s',sub:'%s',bl:'%s'});\n"%(name,bl,name,sub,bl)+s[j:]
open(p,'w').write(s)
