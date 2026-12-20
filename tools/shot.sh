#!/bin/bash
# usage: tools/shot.sh <out.png> <largeur> <hauteur> [js à exécuter après 300 ms, ex: "TM_SCENARIO('paris')"] [secondes simulées x3]
# Produit une capture du jeu (out/test.html) avec Chrome headless. Dossier de travail = dossier du script.
D="$(cd "$(dirname "$0")/.." && pwd)"
OUT="$1";W="${2:-420}";H="${3:-860}";JS="${4:-TM_SCENARIO('lyon')}";SIM="${5:-6000}"
python3 - "$D" "$JS" "$SIM" <<'P'
import sys
d,js,sim=sys.argv[1:4]
t=open(d+'/out/test.html',encoding='utf-8').read()
inj="<script>setTimeout(function(){var h=%s;try{var S=window.__TM_HOOK().S;S.speed=3;setTimeout(function(){S.speed=0},%s)}catch(e){}},300);</script></body>"%(js,sim)
open(d+'/out/_shot.html','w',encoding='utf-8').write(t.replace('</body>',inj))
P
timeout 90 google-chrome --headless=new --no-sandbox --disable-gpu --hide-scrollbars --force-device-scale-factor=2 --window-size=${W},${H} --virtual-time-budget=${VT:-14000} --screenshot="$OUT" "file://$D/out/_shot.html" >/dev/null 2>&1
echo "capture: $OUT"
