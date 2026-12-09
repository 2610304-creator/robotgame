import os,sys
D=os.path.dirname(os.path.abspath(__file__))
sys.argv=[sys.argv[0]]
os.environ.pop('WHAT',None)
exec(open(os.path.join(D,'render_a.py')).read().split("a=sys.argv")[0])
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(D,'robot-armor.blend'),compress=True)
