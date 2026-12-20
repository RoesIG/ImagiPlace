"""Carga un .litematic en un perfil temporal. Modifica solo la copia en memoria."""
from browser import *
root=Path(__file__).resolve().parents[1]
with sync_playwright() as p:
 b=start(p,os.getenv("MOTOR_NAVEGADOR","c"));t=page(b,root,(1280,720))
 t.wait_for_function("window.__ready")
 t.evaluate('setPerf100("light")')
 t.set_input_files('#fileSchem',str(Path(sys.argv[1]).resolve()))
 t.click('#importEdit',timeout=80000)
 t.wait_for_function('world&&meshReady07&&!meshRunning07&&$("busy").hidden',timeout=160000)
 t.wait_for_timeout(1500)
 t.evaluate("""()=>{window.pct100=function(g){let a=g.slice().sort((a,b)=>a-b);return {n:a.length,ms:[.5,.95,.99].map(q=>+a[Math.ceil(a.length*q)-1]?.toFixed(1))}}}""")
 def sample(label,expr):
  result=t.evaluate(expr)
  print(label,json.dumps(result,ensure_ascii=False),flush=True)
  assert result.get("error",0)==0
 sample("camara", """async()=>{
 const times=[],start=performance.now(),base=Kernel.stats.frames,c=Kernel.stats.calls,orig=[yaw,pitch,dist,target.slice()],full=Kernel.stats.full;
 let last=start,frames=base;
 await new Promise(resolve=>{
 const step=()=>{
 let now=performance.now(),s=(now-start)/1000;
 if(Kernel.stats.frames>frames){if(frames>base)times.push(now-last);frames=Kernel.stats.frames;last=now}
 if(s>=60){[yaw,pitch,dist,target]=orig;redraw=true;resolve();return}
 yaw=orig[0]+s*.105;dist=orig[2]*(.8+.2*Math.cos(s*.55));target[0]=orig[3][0]+Math.sin(s*.8)*world.size[0]*.085;markCameraMotion051();
 requestAnimationFrame(step)
 };requestAnimationFrame(step)});
 return {...pct100(times),duracion:Math.round(last-start),fps:+((frames-base)*1000/(last-start)).toFixed(2),draws:Kernel.stats.calls-c,completos:Kernel.stats.full-full,error:gl.getError()}
 }""")
 sample("edicion","""async()=>{
 let times=[],sectors=[],grid=world.grid,[w,h,d]=world.size,full=Kernel.stats.full,place=world.palette.findIndex(p=>!isAir(p.Name)&&p.Name==='minecraft:stone');
 if(place<0)place=grid.find(v=>v>0);
 const i=Math.floor(d/2)*w+Math.floor(w/2)+w*d*(h-1),before=grid[i],beforeTotal=world.total;
 for(let k=0;k<50;k++){let start=performance.now();
 await applyChanges([[i,k%2?before:before?0:place]]);await meshDone05;
 times.push(performance.now()-start);sectors.push(lastMesh07.sectors)}
 if(beforeTotal!==world.total||grid[i]!==before||Kernel.stats.full!==full)throw Error("Ediciones no locales o recuento distinto");
 let saved=[];for(let k=0;k<3;k++){let start=performance.now();await saveCurrent();saved.push(Math.round(performance.now()-start))}
 return {...pct100(times),sectores:Math.max(...sectors),completos:Kernel.stats.full-full,guardar:saved,error:gl.getError()}
 }""")
 sample("capas","""async()=>{
 guideSlice098=true;$("guideSlice098").value="pair";setMode("guide");changeLayer(14);await meshDone05;
 let times=[],s=[],full=Kernel.stats.full;
 for(let k=15;k<35;k++){let start=performance.now();changeLayer(k);await meshDone05;times.push(performance.now()-start);s.push(lastMesh07.sectors)}
 return {...pct100(times),completos:Kernel.stats.full-full,min:Math.min(...s),max:Math.max(...s),error:gl.getError()}
 }""")
 b.close()
