#!/usr/bin/env bash
# Refaz public/nortada/mapa.js a partir dos dados abertos. Uso: refazer.sh [pasta de trabalho]
# Precisa de: pip install pyarrow requests numpy shapely pillow
set -euo pipefail
aqui=$(cd "$(dirname "$0")" && pwd); t=${1:-$(mktemp -d)}; mkdir -p "$t/geo" "$t/dem"; cd "$t"
sed 's/^W,S,E,N=.*/W,S,E,N=-9.3350,38.6800,-9.2950,38.7100/' "$aqui/../../benfica/mapa/0-descarregar.py" > descarregar.py
[ -f geo/land_use.parquet ] || python3 descarregar.py transportation/type=segment buildings/type=building base/type=land_use
for x in 15536 15537 15538; do for y in 12557 12558 12559 12560; do
  [ -s dem/$x-$y.png ] || curl -sSf -m 30 -o dem/$x-$y.png "https://s3.amazonaws.com/elevation-tiles-prod/terrarium/15/$x/$y.png" &
done; done; wait
python3 "$aqui/exportar.py" "$aqui/../../../public/nortada/mapa.js"
