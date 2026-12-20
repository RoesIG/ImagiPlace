"""Captura privada de un schematic propio en editor y guía. No la incluye el empaquetador."""
from browser import *
import argparse

cli=argparse.ArgumentParser()
cli.add_argument("archivo", type=Path)
cli.add_argument("directorio", type=Path)
args=cli.parse_args()
root=Path(__file__).resolve().parents[1]
dest=args.directorio.resolve()
if dest==root or root in dest.parents:
    raise SystemExit("Elige para tus capturas privadas una carpeta fuera de ImagiPlace.")
dest.mkdir(parents=True,exist_ok=True)
def capture(name):
    t.wait_for_function('world&&meshReady07&&!meshRunning07&&$("busy").hidden',timeout=150000)
    t.wait_for_timeout(800)
    state=t.evaluate("""async()=>{
        const gpu=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0);gl.flush();
        while(gl.clientWaitSync(gpu,0,0)===gl.TIMEOUT_EXPIRED)await new Promise(f=>setTimeout(f,50));
        gl.deleteSync(gpu);return [world.size,world.total,View100.name,chunks.length,gl.getError()]
    }""")
    path=dest/(name+".png")
    if path.exists():raise SystemExit(f"Ya existe {path.name}")
    t.screenshot(path=path,timeout=90000)
    print(name,state,flush=True)
    assert state[-1]==0

with sync_playwright() as pw:
    b=start(pw,os.getenv("MOTOR_NAVEGADOR","c"))
    t=page(b,root,(1600,900))
    t.wait_for_function("window.__ready")
    t.evaluate('setPerf100("light")')
    t.set_input_files("#fileSchem", str(args.archivo.resolve()))
    t.click("#importEdit",timeout=120000)
    capture('editor')
    t.click("#guideMode")
    t.select_option("#renderStyle094","3")
    t.select_option("#guideSlice098","pair")
    t.evaluate('changeLayer(Math.min(20,world.size[1]-1))')
    capture('guia')
    b.close()
