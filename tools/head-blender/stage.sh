#!/bin/bash
# render one build stage: ./stage.sh N  -> stage_N.jpg (front, 3/4, side, back 3/4)
cd "$(dirname "$0")"
STAGE=$1 ../bvenv/bin/python render.py -- '[[0,0.4,2.2],[1.5,0.55,1.5],[2.2,0.42,-0.05],[-1.2,1.3,-1.5]]' 2>&1 | grep -iE "error|trace|exception" -A4 | head -20
python3 mont.py && cp all.jpg stage_$1.jpg
