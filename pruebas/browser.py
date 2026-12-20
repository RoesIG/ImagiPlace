from playwright.sync_api import sync_playwright
from pathlib import Path
import sys,time,os,json
def start(p,engine='c'):
 if os.getenv("GRAFICOS")=="nativos":
  if engine=='f':return p.firefox.launch(headless=False)
  return p.chromium.launch(headless=False,executable_path=os.environ.get('CHROMIUM'))
 if engine=='f':return p.firefox.launch(headless=not bool(os.getenv('DISPLAY')),firefox_user_prefs={'webgl.force-enabled':True,'webgl.disabled':False,'webgl.enable-webgl2':True,'gfx.webrender.all':True})
 return p.chromium.launch(executable_path=os.environ.get('CHROMIUM'),args=['--no-sandbox','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader','--disable-dev-shm-usage'])
def page(b,where='app',size=(1600,900)):
 t=b.new_page(viewport={'width':size[0],'height':size[1]})
 t.on('pageerror',lambda e:print('PAGEERROR',e,e.stack[:350],flush=True))
 t.on('console',lambda m:print(m.type,m.text[:200],flush=True) if m.type=='error' else None)
 t.goto((Path(where).resolve()/'index.html').as_uri()); t.wait_for_timeout(950)
 return t
if __name__=='__main__':
 with sync_playwright() as p:
  b=start(p,sys.argv[1]); print('Browser',b.version)
  for path in sys.argv[2:]:
   t=page(b,path); print(path,t.evaluate("()=>[document.body.innerText.slice(0,500),!!document.createElement('canvas').getContext('webgl2'),typeof gl,typeof db,typeof catalog]")); t.screenshot(path=path+'-home.png');t.close()
  b.close()
