#!/usr/bin/env bash
# Refaz public/benfica/dados a partir dos dados abertos. Uso: refazer.sh [pasta de trabalho]
# Precisa de: pip install pyarrow requests numpy scipy shapely mapbox_earcut pillow
# SAIDA=<pasta> escreve noutro sítio, sem tocar nos dados do jogo.
set -euo pipefail
aqui=$(cd "$(dirname "$0")" && pwd); t=${1:-$(mktemp -d)}; mkdir -p "$t/geo" "$t/dem"; cd "$t"
[ -f geo/building.parquet ] || python3 "$aqui/0-descarregar.py"
for x in 15544 15545 15546 15547 15548; do for y in 12551 12552 12553; do
  [ -s dem/$x-$y.png ] || curl -sSf -o dem/$x-$y.png "https://s3.amazonaws.com/elevation-tiles-prod/terrarium/15/$x/$y.png"
done; done
for p in 1-estradas 2-terreno 3-exportar; do python3 "$aqui/$p.py"; done
echo "Feito em $t"
