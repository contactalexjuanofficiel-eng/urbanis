#!/usr/bin/env python3
"""usage: shots.py W H prefix  — série de captures (Playwright) d'un parcours : accueil, ville, contrats, construction, véhicules, finances, objectifs, menu."""
import sys,os,glob,json
from playwright.sync_api import sync_playwright
W,H,pre=int(sys.argv[1]),int(sys.argv[2]),sys.argv[3]
only=sys.argv[4].split(',') if len(sys.argv)>4 else None
d=os.path.dirname(os.path.abspath(__file__))+'/..'
os.makedirs('/tmp/shots',exist_ok=True)
STEPS=json.load(open(d+'/tools/shots_steps.json'))
with sync_playwright() as p:
    exe=glob.glob(os.path.expanduser('~/.cache/ms-playwright/chromium-*/chrome-linux*/chrome'))
    kw={'executable_path':exe[0]} if exe else {}
    try: b=p.chromium.launch(args=['--no-sandbox'],**kw)
    except Exception: b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    ctx=b.new_context(viewport={'width':W,'height':H},device_scale_factor=1,locale='fr-FR')
    pg=ctx.new_page()
    errs=[];pg.on('pageerror',lambda e:errs.append(str(e)));pg.on('console',lambda m:errs.append('console:'+m.text) if m.type=='error' else None)
    pg.goto('file://'+os.path.abspath(d)+'/out/test.html');pg.wait_for_timeout(500)
    for name,js,wait in STEPS:
        try: r=pg.evaluate(js)
        except Exception as e: print('ERR',name,str(e)[:200]);r=None
        pg.wait_for_timeout(wait)
        if only is None or name in only:
            pg.screenshot(path='/tmp/shots/%s_%s.png'%(pre,name))
        if r is not None and r!='':print(name,'->',str(r)[:200])
    for e in errs[:10]: print('PAGEERROR',e)
    b.close()
