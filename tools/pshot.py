#!/usr/bin/env python3
"""usage: pshot.py out.png W H "JS" [simMs] [html]  — capture à viewport exact (Playwright/Chromium), dpr 2."""
import sys,os,glob
from playwright.sync_api import sync_playwright
out,W,H=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]);js=sys.argv[4] if len(sys.argv)>4 else "TM_SCENARIO('lyon')"
sim=int(sys.argv[5]) if len(sys.argv)>5 else 3000
d=os.path.dirname(os.path.abspath(__file__))+'/..'
page_=sys.argv[6] if len(sys.argv)>6 else 'test.html'
with sync_playwright() as p:
    exe=glob.glob(os.path.expanduser('~/.cache/ms-playwright/chromium-*/chrome-linux*/chrome'))
    kw={'executable_path':exe[0]} if exe else {}
    try: b=p.chromium.launch(args=['--no-sandbox'],**kw)
    except Exception: b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    pg=b.new_page(viewport={'width':W,'height':H},device_scale_factor=2)
    errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.goto('file://'+os.path.abspath(d)+'/out/'+page_)
    pg.wait_for_timeout(300)
    pg.evaluate(js)
    pg.evaluate("()=>{var S=window.__TM_HOOK().S;S.speed=3}")
    pg.wait_for_timeout(max(100,sim//3))
    pg.evaluate("()=>{window.__TM_HOOK().S.speed=0}")
    pg.wait_for_timeout(500)
    pg.screenshot(path=out)
    for e in errs: print('PAGEERROR',e)
    b.close()
print('capture',out)
