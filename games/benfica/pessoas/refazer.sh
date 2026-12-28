#!/bin/sh
# Refaz as pessoas do jogo: refazer.sh <makehuman/data> <data com roupa, cabelo e pele> <pasta de trabalho> <node_modules com meshoptimizer>
set -e; cd "$(dirname "$0")"; P=../../../public/benfica
[ -n "$SO_EXPORTA" ] || python3 1-corpos.py "$1" "$2" "$3"; MESHOPT="$4" node 2-exportar.mjs "$3" "$P"
python3 - "$3" "$P" <<'P'
import sys, json; from PIL import Image
for n in json.load(open('pessoas.json')):
    Image.open(f'{sys.argv[1]}/{n}.png').save(f'{sys.argv[2]}/p_{n}.webp', quality=82, alpha_quality=80, method=6, exact=True); Image.open(f'{sys.argv[1]}/{n}n.png').save(f'{sys.argv[2]}/p_{n}n.webp', quality=78, method=6)
P
