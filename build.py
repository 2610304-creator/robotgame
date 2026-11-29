#!/usr/bin/env python3
"""Joins src/* (in file-name order) into ruin-city.html, the single file that is played and published.
Usage: python3 build.py            # rebuild ruin-city.html
       python3 build.py --check    # exit 1 if ruin-city.html is not what src/ builds"""
import os, sys
D = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'src')
out = ''.join(open(os.path.join(D, f), encoding='utf-8').read() for f in sorted(os.listdir(D)))
T = os.path.join(os.path.dirname(D), 'ruin-city.html')
if '--check' in sys.argv:
    sys.exit(0 if open(T, encoding='utf-8').read() == out else 1)
open(T, 'w', encoding='utf-8').write(out)
print('built', T, len(out), 'bytes from', len(os.listdir(D)), 'files')
