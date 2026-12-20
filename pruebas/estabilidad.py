"""Ensamblar las dos entregas en rutas distintas. Usar con un perfil de prueba."""
from browser import *
import argparse
parser=argparse.ArgumentParser()
parser.add_argument("root",type=Path)
parser.add_argument("isla",type=Path)
parser.add_argument("--perfil",default="light")
parser.add_argument("--segundos",type=int,default=60)
parser.add_argument("--veces",type=int,default=3)
parser.add_argument("--foto",type=Path)
parser.add_argument("--js",action="store_true")
parser.add_argument("--capas",action="store_true",help="Elegir el par de capas más poblado y registrar fases")
opt=parser.parse_args()
def log(x):print(json.dumps(x,ensure_ascii=False),flush=True)
hooks="""()=>{
const old=frame, clear=gl.clear.bind(gl),mk=gl.createBuffer.bind(gl),del=gl.deleteBuffer.bind(gl);
window.meas={lost:0,restored:0,creados:0,liberados:0,vacios:0,resizeSinDibujo:0,cambioTam:0,raf:0,borrados:0,gl:0,frames:0,mallas:0,completos:0,parciales:0};
let a=meas;
canvas.addEventListener('webglcontextlost',()=>a.lost++);canvas.addEventListener('webglcontextrestored',()=>a.restored++);
gl.clear=(...x)=>{a.borrados++;clear(...x)};
gl.createBuffer=()=>{a.creados++;return mk()};gl.deleteBuffer=x=>{a.liberados++;del(x)};
frame=()=>{let w=canvas.width,h=canvas.height,f=Kernel.stats.frames,k=Kernel.stats.calls,cl=a.borrados;
 a.raf++;old();
 if(w!==canvas.width||h!==canvas.height){a.cambioTam++;if(f===Kernel.stats.frames)a.resizeSinDibujo++}
 if(cl!==a.borrados&&k===Kernel.stats.calls)a.vacios++;
};
window.report=()=>({...meas,gl:gl.getError(),frames:Kernel.stats.frames,mallas:Kernel.stats.calls,completos:Kernel.stats.full,parciales:Kernel.stats.incremental,bytes:meshBytes05+indexCapacity100*24,sectores:chunks.length})
}"""
with sync_playwright() as p:
 b=start(p,os.getenv("MOTOR_NAVEGADOR","c"))
 t=b.new_page(viewport={"width":1280,"height":720},offline=True)
 t.on("pageerror",lambda e:log({"excepcion":str(e)}))
 t.goto((opt.root.resolve()/"index.html").as_uri()+("?motor=js" if opt.js else ""))
 t.wait_for_function("window.__ready",timeout=23000)
 ev=t.evaluate
 ev(hooks)
 ev("v=>setPerf100(v)",opt.perfil)
 if opt.isla.suffix==".json":
  ev("async d=>await createProject('Ensayo',compileAIDesign(d))",json.loads(opt.isla.read_text()))
 else:
  t.set_input_files("#fileSchem",str(opt.isla.resolve()))
  t.click("#importEdit",timeout=90000)
 def settle():
  t.wait_for_function('world&&meshReady07&&!meshRunning07&&$("busy").hidden',timeout=200000)
  t.wait_for_function('!redraw&&readyForGPU100()',timeout=200000)
  t.wait_for_timeout(350)
 settle()
 log(ev("""()=>({escena:world.size,total:world.total,perfil:View100.profile,motor:View100.name,...report()})"""))
 # Reproducir en el navegador un cambio de resolución mientras el limitador todavía retiene el dibujo.
 log(ev("""()=>{window.old100=View100.fps; View100.last=performance.now()+1800;canvas.style.setProperty("width",(canvas.clientWidth-4)+"px","important");markCameraMotion051();frame();return {prueba:"espera forzada",...report()}}"""))
 if opt.foto:t.locator('#view').screenshot(path=opt.foto,timeout=90000)
 ev('()=>{canvas.style.removeProperty("width");View100.last=0;cameraMotionUntil051=0;redraw=true}')
 settle()
 for run in range(opt.veces):
  bef=ev("report()")
  t.wait_for_timeout(opt.segundos*1000)
  aft=ev("report()")
  log(dict(ronda=run+1,reposo=opt.segundos,delta={k:aft[k]-v for k,v in bef.items()}))
  log(ev("""async ([sec,ronda])=>{
    let st=report(),begin=performance.now(),last=begin,time=[],cnt=st.frames,original=[yaw,dist,target.slice()];
    await new Promise(resolve=>{const step=()=>{
      let now=performance.now(),s=(now-begin)/1000;
      if(Kernel.stats.frames!==cnt){time.push(now-last);last=now;cnt=Kernel.stats.frames}
      if(s>=sec){resolve();return}
      yaw=original[0]+s*.105;dist=original[1]*(.8+.2*Math.cos(s*.55));target[0]=original[2][0]+Math.sin(s*.8)*world.size[0]*.085;markCameraMotion051(); requestAnimationFrame(step)
    };requestAnimationFrame(step)});
    let ms=Math.round(performance.now()-begin),end=report();[yaw,dist,target]=original;cameraMotionUntil051=0;redraw=true;
    time.sort((a,b)=>a-b);
    return {ronda,movimientoMs:ms,fps:+(1000*(end.frames-st.frames)/ms).toFixed(2),p50p95p99:[.5,.95,.99].map(q=>Math.round(time[Math.max(0,Math.ceil(q*time.length)-1)]||0)),delta:Object.fromEntries(Object.keys(end).map(k=>[k,end[k]-st[k]]))}
 }""",[opt.segundos,run+1]))
  settle()
 def stage(name):
  if opt.capas:
   log(ev("""nombre=>({nombre,y:mode==='guide'?layer:null,bloquesEnVista:mode==='guide'?[layer-1,layer].map(y=>y<0?0:[...layerMaterials100(world,y).values()].reduce((a,b)=>a+b,0)):world.total,...report()})""",name))
 stage("antes de resize")
 t.set_viewport_size({"width":1350,"height":764});settle()
 stage("resize")
 ev("""()=>{$("catalogPanel").classList.toggle("collapsed");redraw=true}""");settle()
 stage("panel")
 ev("""async()=>{const i=world.grid.findIndex(x=>x!==0);if(i>=0){await applyChanges([[i,0]]);await meshDone05;undoEdit()}}""");settle()
 stage("edición y deshacer")
 if opt.capas:
  log(ev("""()=>{const n=world.size[0]*world.size[2]; const sizes=Array.from({length:world.size[1]},(_,y)=>world.grid.subarray(y*n,y*n+n).reduce((a,i)=>a+!!i,0));window.richY=sizes.indexOf(Math.max(...sizes));return {rango:[18,19,20].map(y=>sizes[y]),capaMasPoblada:richY,cuenta:sizes[richY]}}"""))
 ev("""()=>{guideSlice098=true;$("guideSlice098").value="pair";setMode("guide");changeLayer(window.richY??Math.min(20,world.size[1]-1))}""");settle()
 stage("capas")
 ev("changeLayer(Math.max(0,layer-1))");settle()
 stage("capas anteriores")
 other=b.new_page();other.bring_to_front();t.wait_for_timeout(350);other.close();t.bring_to_front();settle()
 stage("regreso")
 log(ev("()=>({fin:true,total:world.total,...report()})"))
 b.close()
