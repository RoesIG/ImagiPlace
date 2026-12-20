"""Contadores de dibujo en reposo. python pruebas/reposo.py ARCHIVO.litematic [segundos]"""
from browser import *
root=Path(__file__).resolve().parents[1]
duration=int(sys.argv[2]) if len(sys.argv)>2 else 60
with sync_playwright() as pw:
 b=start(pw,os.getenv("MOTOR_NAVEGADOR","c"))
 t=page(b,root,(1280,720))
 t.wait_for_function("window.__ready===true")
 t.evaluate('setPerf100("light")')
 def measure(mode):
  t.wait_for_timeout(2300)
  a=t.evaluate('Kernel.stats.frames')
  t.wait_for_timeout(duration*1000)
  print(mode,duration,'s',t.evaluate('Kernel.stats.frames')-a,'fotogramas nuevos',flush=True)
 measure('Biblioteca')
 t.set_input_files('#fileSchem',str(Path(sys.argv[1]).resolve()))
 t.click('#importEdit',timeout=50000)
 wait='world&&meshReady07&&!meshRunning07&&$("busy").hidden'
 t.wait_for_function(wait,timeout=150000,polling=150)
 print(t.evaluate('()=>[world.size,world.total,meshBytes05,gl.getError()]'),flush=True)
 measure('Editor')
 t.evaluate('''()=>{guideSlice098=true;$("guideSlice098").value="pair";setMode("guide");changeLayer(20)}''')
 t.wait_for_function(wait,timeout=100000)
 measure('Guía')
 print(t.evaluate('()=>[Kernel.stats,gl.getError()]'))
 b.close()
