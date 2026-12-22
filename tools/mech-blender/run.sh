#!/bin/bash
# rebuild all groups in parallel, then pack
cd "$(dirname "$0")"; rm -f out/*.npz
for g in "c_hips c_waist c_chest c_sh c_ft s_hb s_ho s_hf m_waist" "c_el c_th c_collar c_neck c_hb c_ho c_hf m_sh m_hips" "s_hips s_waist s_chest s_sh s_ft s_kn m_hb m_ho m_hf" "s_el s_th s_collar s_neck c_kn m_el m_th m_kn"; do (timeout 580 python3 build_mech.py $g 2>&1 | grep -E "tris|Error|error|line") & done; wait
python3 pack.py && node pack.mjs
