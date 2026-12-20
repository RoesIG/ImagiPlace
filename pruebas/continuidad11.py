"""Comprueba el cambio de versión conservando la URL en una carpeta temporal."""
from browser import *
import tempfile,zipfile,shutil,gzip
root=Path(__file__).resolve().parents[1]
def ok(value,label):
 assert value,label
 print("OK",label,flush=True)
def boot():
 t.wait_for_function('window.__ready',timeout=25000)
def ready():
 t.wait_for_function('world&&meshReady07&&!meshRunning07&&!redraw&&$("busy").hidden')
with sync_playwright() as p,tempfile.TemporaryDirectory() as tmp:
 dest=Path(tmp)/"prueba"
 with zipfile.ZipFile(sys.argv[1]) as archive:archive.extractall(dest)
 b=start(p);t=page(b,dest);boot();ev=t.evaluate
 t.context.set_offline(True);errs=[];t.on("pageerror",lambda e:errs.append(str(e)))
 old=ev("""async()=>{const w=compileAIDesign(library100[0]);await createProject("Continuidad",w);
 let v=project.variants[0];v.size100=[...world.size];v.done100={};
 const i=world.grid.findIndex(id=>id!==0);v.done100[i]=stateKey(world.palette[world.grid[i]]);
 project.progress=[0]; v.buildings=[{name:"Registro",id:"r",changes:[[...coords(i),AIR,world.palette[world.grid[i]]]],progress:[2]}];
 project.variants.push({...structuredClone(v),name:"Duplicado"});
 await saveCurrent();setPerf100("light");writePref09("imagi.appearance09",{color:"#6195ea",mode:"graphite"});
 writePref09("imagi.guideSlice098",true);writePref09("imagi.controls09",{undo:"Ctrl+KeyZ",redo:"Ctrl+KeyY",focus:"KeyJ"});
 writePref09("imagi.favorites095",["minecraft:glass"]);
 writePref09("imagiplace.panels.v2",{edit:{catalogPanel:{x:93,y:96,width:360,height:440,open:true}}});
 return [project.id,fingerprint100(world),v.done100]}""")
 t.goto('about:blank')
 for item in ['src','assets']:shutil.copytree(root/item,dest/item,dirs_exist_ok=True)
 for item in ['index.html','style.css','polish.css']:shutil.copy2(root/item,dest/item)
 t.goto((dest/'index.html').as_uri());boot()
 ok(ev('document.title.includes("1.1")&&projects.length===1&&View100.profile==="light"&&guideSlice098&&appearance09.color==="#6195ea"&&controls09.focus==="KeyJ"&&favorites095.has("minecraft:glass")&&panelPrefs.edit.catalogPanel.x===93'),'misma URL conserva preferencias, controles, favoritos y paneles')
 ev("async id=>await switchTab(id)",old[0]);ready()
 ok(ev("""([id,h,done])=>project.id===id&&project.variants.length===2&&fingerprint100(world)===h&&project.progress.includes(0)&&JSON.stringify(project.variants[0].done100)===JSON.stringify(done)&&buildings09()[0].progress[0]===2""",old),"misma URL conserva huella, registro, variantes y marcas 1.0")
 t.goto((dest/'index.html').as_uri()+'?motor=js');boot()
 ev('async()=>{const w=compileAIDesign(farmExamples11()[0]);await createProject("Prueba de hierro",w);toggleFarm11(true);$("hit11").click();}')
 ready()
 ok(ev("""()=>{const types=world.counts,n=s=>types.get("minecraft:"+s),occupied=(x,y,z)=>world.grid[index(x,y,z)]>0;
 return !Kernel.wasm&&n("red_bed")===6&&n("campfire")===18&&n("hopper")===21&&n("oak_wall_sign")===18&&n("water")===9&&world.farm.entities.length===5&&
 world.farm.entities.filter(r=>r.type==="villager").length===3&&world.farm.entities.some(r=>r.type==="zombie")&&
 !occupied(7,7,10)&&!occupied(7,7,11)&&occupied(7,7,12)&&transformPiece09(extractData091(world,fullBounds09(world)),1,null).farm.entities.length===5}"""),"hierro, zanja doble y giro con motor JS")
 t.click('[data-farm11=water]');t.click('#waterRun11');t.wait_for_function('flowResult11!==null');ready()
 ok(ev('flowResult11.explicit===9&&flowResult11.cells.some(c=>c.z===10)&&!flowResult11.truncated&&gl.getError()===0'),"agua hasta la zanja y visor técnico sin WASM")
 t.screenshot(path=root/'pruebas/capturas/19-hierro.png')
 ev('window.testLoss11=gl.getExtension("WEBGL_lose_context");window.h11=fingerprint100(world);testLoss11?.loseContext()')
 if ev("!!testLoss11"):
  t.wait_for_function("View100.lost");t.wait_for_timeout(280);ev("testLoss11.restoreContext()")
  t.wait_for_function("!View100.lost&&meshReady07&&farmBuffers11?.[0]?.n>0");ready()
  ok(ev("display11.losses===1&&display11.recoveries===1&&gl.getError()===0&&h11===fingerprint100(world)&&farmBuffers11[1].n>0"),"recuperación de contexto con referencias y agua")
 else:print("SKIP WEBGL_lose_context")
 ok(not errs,"sin excepciones "+str(errs))
 b.close()
