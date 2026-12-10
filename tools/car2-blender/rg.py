import os,sys
D=os.path.dirname(os.path.abspath(__file__))
ARGV=sys.argv[sys.argv.index('--')+1:]
exec(open(os.path.join(D,'run_g.py')).read())
exec(open(os.path.join(D,'render_scene.py')).read())
