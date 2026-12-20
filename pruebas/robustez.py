"""Pruebas sin red de región múltiple, recuperación, navegación, contexto y permisos."""
from browser import *
import zipfile,tempfile,gzip,struct
root=Path(__file__).resolve().parents[1]
def ok(result,name):
 assert result,name
 print('OK',name,flush=True)

# NBT sintético independiente. Dos regiones no contiguas, ancho negativo, dos paletas y cruce de un long.
def multi():
 def s(x):
  d=x.encode()
  return struct.pack('>H',len(d))+d
 def item(t,n,v):return bytes([t])+s(n)+v
 def scalar(k,i):return item(3,k,struct.pack('>i',i))
 def compound(n,body):return item(10,n,body+b'\0')
 def triple(name,a):return compound(name,b''.join(scalar(k,i) for k,i in zip('xyz',a)))
 def region(n,o,dim,names,data):
  bits=max(2,(len(names)-1).bit_length())
  cells=sum(v<<(k*bits) for k,v in enumerate(data))
  states=b''.join(item(8,"Name",s("minecraft:"+k))+b'\0' for k in names)
  length=(len(data)*bits+63)//64
  longs=b''.join(struct.pack('>Q',(cells>>(64*k))&((1<<64)-1)) for k in range(length))
  return compound(n,triple('Position',o)+triple('Size',dim)+item(9,"BlockStatePalette",struct.pack('>Bi',10,len(names))+states)+item(12,'BlockStates',struct.pack('>i',length)+longs))
 one=region('left',(4,-3,1),(-25,1,1),['air','stone','dirt','cobblestone','quartz_block'],[(j%4)+1 for j in range(25)])
 two=region('right',(5,-2,2),(1,1,1),['air','glass'],[1])
 return gzip.compress(compound('',scalar("MinecraftDataVersion",4567)+compound("Regions",one+two)))
with sync_playwright() as pw,tempfile.TemporaryDirectory() as folder:
 b=start(pw,os.getenv('MOTOR_NAVEGADOR','c'));d=Path(folder)
 t=b.new_page(viewport=dict(width=1600,height=900),offline=True,reduced_motion='reduce')
 errors=[];t.on("pageerror",lambda e:errors.append(str(e)));t.set_default_timeout(12000)
 url=(root/'index.html').as_uri()
 t.goto(url);t.wait_for_function("window.__ready")
 ev=t.evaluate
 def ready():t.wait_for_function('world&&meshReady07&&!meshRunning07&&$("busy").hidden')
 r=ev("""async arr=>{
 const {w}=await importLitematic(new File([new Uint8Array(arr)],"test.litematic"));
 await createProject("Múltiple",w);
 return [w.size,w.min,w.total,[0,3,21,22,24,w.grid.length-1].map(i=>w.palette[w.grid[i]].Name.slice(10))]
 }""",list(multi()))
 ok(r==[[26,2,2],[-20,-3,1],26,['stone','quartz_block','dirt','cobblestone','stone','glass']], 'NBT negativo, multirregión y cruce de 64 bits '+str(r))
 ready()
 with t.expect_download() as event:ev("async()=>await exportLitematic()")
 out=d/'dos.litematic';event.value.save_as(out)
 ok(ev('''async data=>{let {w}=await importLitematic(new File([new Uint8Array(data)],"test.litematic"));return w.min.join()===world.min.join()&&!delta09(w,world).length}''',list(out.read_bytes())),'roundtrip multirregión a una región')
 t.once("dialog",lambda e:e.accept("Nombre actualizado"))
 t.dblclick("#projectName");t.wait_for_function('project.name==="Nombre actualizado"')
 ok(ev('async()=>(await dbGet("project:"+project.id)).name===project.name'),'renombrado persistido')
 t.click('#aiContext');t.click('#scope100')
 ok(ev('!$("terrainAI09").checked&&!$("imagesAI09").checked&&!$("camera100").checked'),'resumen mínimo predeterminado')
 with t.expect_download() as event:t.click("#downloadContext09")
 f=d/'resumen.json';event.value.save_as(f)
 ctx=json.loads(f.read_bytes())
 ok(ctx['authorization']['readOnly'] and not ctx['runs'] and not ctx['palette'] and ctx['terrain'] is None,'sin geometría, alturas ni permiso')
 t.click('#closeDialog');t.click('#aiContext');t.click('#scope100')
 t.click('[data-scope092=full]')
 ok(t.is_visible('#consent100') and not t.is_checked('#consent100'),'consentimiento explícito de proyecto completo')
 t.check('#consent100');t.once('dialog',lambda e:e.accept())
 with t.expect_download() as event:t.click("#downloadContext09")
 event.value.save_as(f);ctx=json.loads(f.read_bytes())
 ok(ctx['geometryComplete'] and sum(x[3] for x in ctx['runs'])==26 and not ctx['authorization']['readOnly'],'proyecto completo autorizado')
 t.click('#closeDialog')
 t.click('#settings09');t.click('#languageTab095')
 t.click('[data-lang095=es_es]')
 t.wait_for_function('$("languageStatus095").textContent.includes("No se pudo descargar")')
 ok(ev('resourceLang095==="en_us"'),'fallo de descarga sin conexión conserva el idioma anterior')
 vocab=ev('Object.fromEntries(Object.entries(english095).filter(([k])=>k.startsWith("block.minecraft.")).slice(0,110))')
 for code,label in [('es_es','Piedra'),('custom','Roca de prueba')]:
  vocab['block.minecraft.stone']=label
  t.set_input_files('#importLangFile095',dict(name=code+'.json',mimeType="application/json",buffer=json.dumps(vocab).encode()))
  t.wait_for_function('text=>label("minecraft:stone")===text',arg=label)
  ok(ev('matches095("minecraft:stone","stone")'),'importación de '+code+' y búsqueda por inglés')
 t.click('#closeDialog')
 ev("""async ()=>{let prev=window.Worker;window.Worker=undefined;
 try{window.compat=await runCompiler100(gate100,null,null,new AbortController().signal)}
 finally{window.Worker=prev}}""")
 ok(ev('compat.w.total>0&&compat.worker===false'),'compilador local si Worker está bloqueado')
 t.focus('.tools [data-tool=select]');t.keyboard.press('Shift+F10')
 t.wait_for_selector('#contextMenu093');t.keyboard.press("Escape")
 ok(ev("!menu093"),'menú con teclado')
 ev('''()=>{HTMLElement.prototype.setPointerCapture=function(){throw Error("sin captura")}}''')
 resize=t.locator('#catalogPanel .resize-panel').bounding_box()
 x,y=resize['x']+5,resize['y']+5
 first=t.locator('#catalogPanel').bounding_box()
 t.mouse.move(x,y);t.mouse.down();t.mouse.move(x-100,y-65,steps=4);t.mouse.up()
 after=t.locator('#catalogPanel').bounding_box()
 ok(230<after['width']<first['width'],'tamaño mínimo sin captura')
 t.click("#catalogPanel .float-buttons button:first-child")
 ok(ev('$("catalogPanel").classList.contains("collapsed")'),'minimizar')
 t.click("#catalogPanel .float-buttons button:first-child")
 ev('''()=>{setPerf100("light");meter100.start(.55);redraw=true}''');t.wait_for_function("!!meter100.report")
 ok(ev('meter100.report.fotogramas>0&&meter100.report.bytesMallasMax>0'),'informe local')
 stats=ev("""async()=>{
 const ids=[project.id],sizes=[],sign=fingerprint100(world);
 for(let k of [2,3]){let w=makeWorld([k+10,10,12]);w.palette.push(defaultState('minecraft:stone'));w.grid.fill(1);await createProject("Tab "+k,w);ids.push(project.id);await meshDone05}
 for(let i=0;i<10;i++){await switchTab(ids[0]);await meshDone05;
  if(fingerprint100(world)!==sign)throw Error("Pérdida al volver");
  sizes.push([chunks.length,meshBytes05,indexCapacity100]);await switchTab(ids[1+i%2]);await meshDone05}
 return sizes}""")
 ok(len(set(map(tuple,stats)))==1,'10 retornos entre tres proyectos con sectores y bytes estables '+str(stats[0]))
 before=ev('[fingerprint100(world),project.id]')
 with t.expect_download() as event:ev('()=>{$("exportProject").click()}')
 copy=d/'test.imagiplace';event.value.save_as(copy)
 ev("async()=>{await saveCurrent();await goHome()}")
 t.set_input_files('#fileProject',copy);ready()
 ok(ev("fingerprint100(world)")==before[0] and ev("project.id")!=before[1],"proyecto .imagiplace en copia independiente")
 ev("async()=>{await saveCurrent();await goHome()}")
 t.add_init_script('''const nativeContext=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(k,...args){return k==="webgl2"?null:nativeContext.call(this,k,...args)}''')
 t.reload();t.wait_for_function('!$("recover100")?.disabled&&!!$("recover100")')
 with t.expect_download() as event:t.click('#recover100')
 f=d/'restore.gz';event.value.save_as(f)
 saved=json.loads(gzip.decompress(f.read_bytes()))
 ok(len(saved['projects'])==4,'copia de la biblioteca al bloquear WebGL')
 ok(not errors,'sin excepciones '+repr(errors))
 b.close()
