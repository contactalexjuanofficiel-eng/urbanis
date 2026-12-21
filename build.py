#!/usr/bin/env python3
"""Assemble out/index.html (version finale) et out/test.html (avec hook + scénario de test)."""
import os,sys
d=os.path.dirname(os.path.abspath(__file__))
src=os.path.join(d,'src');out=os.path.join(d,'out');os.makedirs(out,exist_ok=True)
r=lambda n:open(os.path.join(src,n),encoding='utf-8').read()
head,data,game,tail,scen=r('head.html'),r('data.js'),r('game.js'),r('tail.html'),r('scenario.js')
i18n=r('i18n.js')
geo=r('geo.js') if os.path.exists(os.path.join(src,'geo.js')) else ''
MARK='window.__TM_HOOK'
i=game.index(MARK)
final=game[:i]+'})();\n'
open(os.path.join(out,'index.html'),'w',encoding='utf-8').write(head+'<script>\n'+i18n+data+geo+'</script>\n<script>\n'+final+'</script>'+tail)
open(os.path.join(out,'test.html'),'w',encoding='utf-8').write(head+'<script>\n'+i18n+data+geo+'</script>\n<script>\n'+game+'\n'+scen+'</script>'+tail)
print('ok',len(final),'octets de jeu')
