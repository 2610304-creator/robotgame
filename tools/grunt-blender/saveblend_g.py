import os,sys
D=os.path.dirname(os.path.abspath(__file__))
exec(open(os.path.join(D,'build_grunt.py')).read())
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(D,'robot-grunt.blend'),compress=True)
