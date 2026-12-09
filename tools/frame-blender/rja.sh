#!/bin/bash
# ./rj.sh WHAT 'target' 'views' out.jpg
cd "$(dirname "$0")"
WHAT=$1 ../bvenv/bin/python render_a.py -- "$2" "$3" 2>&1 | grep -iE "error|trace|exception" -A6 | head -30
python3 mont.py && cp all.jpg $4
