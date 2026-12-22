#!/usr/bin/env python3
"""Vérifie qu'aucune chaîne française visible ne reste hors dictionnaire (src/i18n.js) : affiche les littéraux de game.js sans clé."""
import re,json,sys,os
d=os.path.dirname(os.path.abspath(__file__))+'/..'
js=open(d+'/src/i18n.js',encoding='utf-8').read()
D=json.loads(js[js.index('window.TM_I18N=')+15:js.rindex(';')])['en']
src=open(d+'/src/game.js',encoding='utf-8').read().split('\n')
bad=0
IGN={'Français','English','Español','Deutsch','EUR','Urbanis',' · Urbanis','INPUT','BUTTON','Tab','Escape','Spacebar','DOMContentLoaded','night+cars','AbortError','LMMJVSD'}
for i,l in enumerate(src,1):
    if l.strip().startswith('//'):continue
    for m in re.finditer(r"'((?:[^'\\\n]|\\.)*)'",l):
        t=m.group(1).replace("\\u2019","’").replace("\\'","'")
        if not re.search(r"[A-Za-zÀ-ÿ]{3}",t) or t in D or t in IGN or t.startswith('system-ui'):continue
        if re.search(r"[<>#.\\/=\[\]_()]|rgb|px|var\(|translate|^[a-z0-9 \-:,]+$|^[a-z]+[A-Z]",t) and not re.search(r"[À-ÿ]| [a-zà-ÿ]+ [a-zà-ÿ]+ ",t):continue
        if re.match(r"^[A-Za-z]+( [a-z]+)*$",t) and t[0].islower():continue
        print(i,repr(t));bad+=1
data=open(d+'/src/data.js',encoding='utf-8').read()
for z in re.findall(r"\{id:'z\d',name:'([^']*)'",data)+re.findall(r"sub:'((?:[^'\\]|\\.)*)'",data):
    z=z.replace("\\u2019","’")
    if z not in D:print('data.js',repr(z));bad+=1
print('non traduites :',bad)
