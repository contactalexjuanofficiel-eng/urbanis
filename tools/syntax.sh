#!/bin/sh
# node --check sur le JS final extrait de out/index.html
cd "$(dirname "$0")/.." && python3 - <<'P'
import re
h=open('out/index.html',encoding='utf-8').read()
open('/tmp/urbanis_final.js','w',encoding='utf-8').write("\n".join(re.findall(r"<script>([\s\S]*?)</script>",h)))
P
node --check /tmp/urbanis_final.js && echo "syntaxe OK"
