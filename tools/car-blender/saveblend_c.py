import os,sys
D=os.path.dirname(os.path.abspath(__file__))
exec(open(os.path.join(D,'build_car.py')).read())
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(D,'robot-car.blend'),compress=True)
