import os,sys
D=os.path.dirname(os.path.abspath(__file__))
sys.argv=[sys.argv[0]]
exec(open(os.path.join(D,'render.py')).read().split("a=sys.argv")[0])
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(D,'robot-frame.blend'),compress=True)
