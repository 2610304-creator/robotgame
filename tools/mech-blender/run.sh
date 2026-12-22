#!/bin/bash
# rebuild all groups in parallel, then pack
cd "$(dirname "$0")"; rm -f out/*.npz
for g in "s_hips s_waist s_chest s_sh m_waist" "s_el s_th s_collar s_neck m_sh m_hips" "s_kn s_ft s_hb s_ho s_hf" "m_el m_th m_kn"; do (timeout 118 python3 build_mech.py $g 2>&1 | grep -E "tris|Error|error|line") & done; wait
python3 pack.py && node pack.mjs
