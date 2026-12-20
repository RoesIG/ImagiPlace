"""Real import + geometry. Run from the distribution root with optional paths to private .litematic files.
python pruebas/medir.py /path/to/file.litematic --app . --runs 3 --browser c
"""
from browser import *
import argparse
a=argparse.ArgumentParser()
a.add_argument("paths",nargs="+",type=Path)
a.add_argument("--app",nargs="+",default=["."])
a.add_argument("--runs",type=int,default=3)
a.add_argument("--browser",default="c")
a.add_argument("--idle",type=int,default=0)
args=a.parse_args()
with sync_playwright() as p:
 for run in range(args.runs):
  for path in args.paths:
   for folder in args.app:
    b=start(p,args.browser)
    t=page(b,folder,(1280,720))
    try:
     t.wait_for_function('assetReady && !!gl',timeout=20000)
     t.set_input_files("#fileSchem",str(path))
     t.wait_for_selector('#importEdit',timeout=45000)
     t.evaluate("""()=>{window.begin=performance.now();window.ndraw=0;for(let k of ["drawArrays","drawElements"]){const draw=gl[k].bind(gl);gl[k]=(...a)=>{ndraw++;return draw(...a)}};$("importEdit").click()}""")
     t.wait_for_function('world&&meshReady07&&!meshRunning07&&$("busy").hidden',polling=100,timeout=130000)
     out=t.evaluate("""()=>{const ext=gl.getExtension('WEBGL_debug_renderer_info');return {ms:Math.round(performance.now()-begin),dims:world.size,origin:world.min,blocks:world.total,palette:world.palette.length,sectors:chunks.length,bytes:meshBytes05,indices:typeof indexCapacity100==='number'?indexCapacity100*24:0,triangles:chunks.reduce((n,c)=>n+(c.solid.n+c.trans.n)/3,0),error:gl.getError(),renderer:ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):'',rust:typeof Kernel==='object'&&!!Kernel.wasm}}""")
     print(json.dumps(dict(run=run+1,browser=b.version,**out)),flush=True)
     if args.idle:
      t.wait_for_timeout(4000);n=t.evaluate('ndraw');t.wait_for_timeout(args.idle*1000)
      print('idle draws',args.idle,t.evaluate('ndraw')-n,flush=True)
    finally:b.close()
