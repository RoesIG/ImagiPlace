"""Prueba Granjas con una biblioteca temporal y sin conexión. Ejecutar desde cualquier ruta."""
from browser import *
import tempfile,zipfile,gzip
from jsonschema import Draft202012Validator
root=Path(__file__).resolve().parents[1]
def check(value,name):
 assert value,name
 print("OK",name,flush=True)
def ready():
 t.wait_for_function('world&&meshReady07&&!meshRunning07&&$("busy").hidden&&!editing')
def capture(name):
 t.wait_for_timeout(400)
 t.screenshot(path=root/'pruebas/capturas'/(name+'.png'),animations='disabled')
def run(cond,name):check(ev(cond),name)
with sync_playwright() as p,tempfile.TemporaryDirectory() as d:
 b=start(p,os.getenv('MOTOR_NAVEGADOR','c'));t=page(b,root,(1550,930))
 t.context.set_offline(True);t.wait_for_function('window.__ready')
 t.set_default_timeout(12500)
 ev=t.evaluate;errs=[];t.on("pageerror",lambda e:errs.append(str(e)))
 check(ev("""()=>{
 let runs=[];
 function test(val,n){if(!val)throw Error(n);runs.push(n)}
 function make(rows,opt=true,cap){
 let size=[12,8,1],grid=new Uint16Array(96),palette=[AIR,{Name:"minecraft:stone"}];
 grid.fill(1,0,12);
 for(const [x,y,name,Properties] of rows)grid[x+y*12]=palette.push({Name:"minecraft:"+name,Properties})-1;
 return traceWater11({size,grid,palette},opt,cap)
 }
 const start=[0,1,"water",{level:"0"}],r=make([start]);
 test(r.cells.length===8&&r.cells[7].l===7&&r.cells[7].x===7,"canal plano");
 const fall=make([[0,5,"water"],[0,4,"stone"]]);
 test(fall.cells.some(c=>c.kind==="fall"&&c.y===1)&&fall.cells.some(c=>c.x===8&&c.y===1),"caída y reinicio");
 for(let name of ["stone","oak_sign","oak_trapdoor"])test(make([start,[3,1,name]]).cells.length===3,name);
 const two=[start,[2,1,"water"]];
 test(make(two).cells.some(c=>c.x===1&&c.kind==="renewed")&&!make(two,false).cells.some(c=>c.kind==="renewed"),"renovación");
 test(make([[1,1,"oak_slab",{type:"bottom",waterlogged:"true"}]]).logged===1,"waterlogged");
 for(const [name,sign] of [["magma_block",-1],["soul_sand",1]])test(make([[0,0,name],start,[0,2,"water"],[0,3,"water"]]).cells.filter(c=>c.bubble===sign).length===3,name);
 test(make([start],true,2).truncated,"límite");
 return runs.length===10
 }"""),"10 escenarios de agua y límite")
 ev('''async()=>{let v=farmExamples11()[0];let run=await runCompiler100(v,null,null,new AbortController().signal);
 if(!run.worker||run.w.farm.entities.length!==5||!run.w.counts.has("minecraft:red_bed"))throw Error("hierro");
 for(const patch of [{version:1},{farm:null},{farm:{...v.farm,steps:[4]}},{farm:{...v.farm,entities:[v.farm.entities[0],v.farm.entities[0]]}},...[{pos:[-1,1,1]},{pos:[1,1,NaN]},{pos:[1,0,15]},{yaw:360},{type:"ghast"},{id:"."},{nbt:"no"}].map(p=>({farm:{...v.farm,entities:[{...v.farm.entities[0],...p}]}}))]){
 let fail=false;try{await runCompiler100({...v,...patch},null,null,new AbortController().signal)}catch{fail=true}
 if(!fail)throw Error("se aceptó "+JSON.stringify(patch))
 }
 }''')
 print("OK hierro en Worker y 11 entradas rechazadas")
 t.click('#importAI');t.click('[data-tab=farm]');t.click('#samples100')
 t.locator('#examples100 button').last.click();t.wait_for_selector('#accept100')
 run('!world&&projects.length===0&&document.querySelector(".farmReview11").innerText.includes("cart")','vista previa de referencias sin mutación')
 t.click('#accept100');ready()
 run('world.farm.entities.length===2&&!farmView11.active&&$("layerPanel11").hidden','importación y paneles opcionales')
 ev('()=>{world.min=[-12,-7,-24];dist*=.86;redraw=true;window.blockSig=world.grid.join();window.qty=world.total}')
 t.click('#farmBtn11');capture('14-granjas')
 run('farmBuffers11[0].n>0&&gl.getError()===0&&document.querySelectorAll("[data-ref11] svg").length===11','modelos y miniaturas')
 t.click('[data-farm11=water]')
 run('()=>{startWater11();stopWater11();return !flowJob11&&!flowResult11}',"cancelación en el mismo turno")
 t.click('#waterRun11');t.wait_for_function('!!flowResult11')
 capture('15-agua')
 run('flowResult11.cells.length===19&&world.grid.join()===blockSig&&world.total===qty&&gl.getError()===0','agua derivada sin mutación')
 t.click('[data-farm11=entities]');t.click('[data-ref11=pillager]')
 for i,x in enumerate([7.25,1,1.5,12.5]):t.fill('#coord'+str(i)+'ref11',str(x))
 t.fill('#noteRef11','Marcar amenaza');t.click('#saveRef11')
 run('world.farm.entities.at(-1).yaw===12.5&&history.length===1','colocación decimal y orientación')
 t.click('#turnRef11');t.click('#dupRef11');t.click('#removeRef11')
 run('world.farm.entities.length===3&&world.farm.entities.at(-1).yaw===102.5','giro, duplicado y eliminación')
 t.click('#undo');run('world.farm.entities.length===4','deshacer referencia')
 t.click('#redo');run('world.farm.entities.length===3','rehacer referencia')
 t.select_option('#listRef11','cart');t.fill('#coord0ref11','4.75');t.click('#saveRef11')
 run('world.farm.entities.find(e=>e.id==="cart").pos[0]===4.75&&world.total===qty','mover sin afectar el total')
 t.click('[data-farm11=guide]');t.fill('#conditions11','Comprobar la caída de objetos');t.click('#saveNotes11')
 with t.expect_download() as dx:t.click('#sidecar11')
 aux=Path(d)/'guia.json';dx.value.save_as(aux)
 check(json.loads(aux.read_text())['layers'][0]['worldY']==-6,"guía auxiliar con origen negativo")
 t.click('#guideMode');ev('changeLayer(1)');ready()
 run('!$("refBody11").querySelector("textarea")&&$("refBody11").textContent.includes("Marcar amenaza")&&+$("layerNumber").innerText.split(" ")[1]===1','guía de entidades')
 t.click('#farmBtn11');t.click('#layerBtn11');capture('16-materiales-capa')
 run('+$("numLayer11").textContent=== [...layerMaterials100(world,1).values()].reduce((a,b)=>a+b,0)&&$("posLayer11").textContent.includes("-6")','cantidades sin entidades ni agua derivada')
 t.click('#editMode');ready()
 run('''async()=>{await saveCurrent();const perm=await dbGet("project:"+project.id);let saved=structuredClone(world.farm);await openProject(perm);return JSON.stringify(saved)===JSON.stringify(world.farm)&&JSON.stringify(saved)===JSON.stringify(unserial(serial(world)).farm)&&JSON.stringify(saved)===JSON.stringify(decodeProject06(encodeProject06(project)).variants[0].data.farm)}''','IndexedDB, proyecto y respaldo')
 ready()
 run('''()=>{const piece=extractData091(world,[[3,0,6],[6,3,8]]),q=transformPiece09(piece,1,"x"),e=q.farm.entities[0];
 return piece.farm.entities.length===1&&e.pos.join()==="1.5,1.1,2.25"&&e.yaw===180&&pieceWorld091(q).farm.entities[0].id==="cart"&&pieceData091(pieceWorld091(q)).farm.entities.length===1}''','extraer, reflejar, girar y editar pieza')
 run('''async()=>{const piece=extractData091(world,[[3,0,6],[6,3,8]]),next=placeFarm11(piece,[4,0,0]),id=await stateId(defaultState("minecraft:gold_block"));let before=world.grid.join();
 await groupedFarm11(next,()=>apply09([[index(4,1,0),id]]));let added=world.grid.join()!==before&&world.farm.entities.length===4;
 undoEdit();return added&&world.grid.join()===before&&world.farm.entities.length===3}''','copia agrupada con bloques y deshacer')
 ready()
 ev('()=>{selection=[[3,0,6],[7,4,8]];selectionPanel06()}')
 t.click('#aiContext');t.click('#scope100')
 with t.expect_download() as dx:t.click('#downloadContext09')
 arc=Path(d)/'context.zip';dx.value.save_as(arc)
 with zipfile.ZipFile(arc) as z:
  ctx=json.loads(z.read('contexto.json'))
  check([r["id"] for r in ctx['farm']['entities']]==["cart"] and 'manual_granjas.txt' in z.namelist(),"contexto solo de la selección")
 a=ctx["authorization"]
 doc=dict(format="imagiplace-patch",version=2,name="Corregir vagoneta",size=ctx["size"],contextId=a["contextId"],operations=[],farm=dict(edition="java",version="26.4",entities=[dict(ctx["farm"]["entities"][0],pos=[5.625,1.1,7.5])]))
 Draft202012Validator(json.loads((root/'manuales/schema_v2.json').read_text())).validate(doc)
 check(ev("""async ([doc,a])=>{const src=snapshot(),base=JSON.stringify(src.farm),e=doc.farm.entities[0];
 let n=0;for(let [farm,protect,exact] of [[{...doc.farm,entities:[{...e,pos:[1,1,5]}]}],[{...doc.farm,remove:['ave']}],[{...doc.farm,remove:['inexistente']}],[{...doc.farm,remove:['cart']}],[doc.farm,true],[doc.farm,false,true]]){
 let w=structuredClone(src);if(protect)w.protected=[{lo:[4,1,7],hi:[4,1,7]}];
 try{await runCompiler100({...doc,farm},w,exact?{...a,exactRuns:[[4,1,7,1]]}:a,new AbortController().signal)}catch{n++}
 }
 const mixed={...doc,operations:[{op:"set",block:"minecraft:glass",at:[3,3,7]}]};
 const res=await runCompiler100(mixed,src,a,new AbortController().signal);
 return n===6&&res.changes.length===1&&res.w.farm.entities.find(r=>r.id==="cart").pos[0]===5.625&&base===JSON.stringify(src.farm)
 }""",[doc,a]),"parche mixto, origen, destino, permisos exactos, borrados y protección")
 t.click('#patchImport09');t.fill('#aiText',json.dumps(doc));t.click('#validate100');t.wait_for_selector('#accept100')
 run('document.querySelector(".farmReview11").innerText.includes("5.625")&&project.active===0','previsualización de parche solo de referencias')
 t.check('#destructive100');t.click('#accept100');t.wait_for_function('project.active===1');ready()
 run('world.farm.entities.find(e=>e.id==="cart").pos[0]===5.625&&project.variants[0].data.farm.entities.find(e=>e.id==="cart").pos[0]===4.75&&world.grid.join()===blockSig','variante independiente y original intacto')
 ev('startGuide09(buildings09().at(-1))');ready();t.click('#farmBtn11');t.click('#layerBtn11')
 run('refs11().length===1&&layer===1&&+$("numLayer11").textContent===0','plan exclusivo de referencias sin bloques ficticios')
 t.click('#editMode');ready()
 with t.expect_download() as pack:ev("async()=>{writePref09('imagi.bounds11',{show:'off',opacity:60,width:1.5});await exportBackup06()}")
 bk=Path(d)/"library.imagiplace-backup";pack.value.save_as(bk)
 check(ev("""async arr=>{const f=new File([new Uint8Array(arr)],"Copia.imagiplace-backup"),o=await decodeBackup06(f);
 const n=o.projects.find(p=>p.id===project.id);
 if(!n||n.variants[1].data.farm.entities.length!==3||o.settings11["imagi.bounds11"].show!=="off")return false;
 localStorage.removeItem("imagi.bounds11");applyPrefs11({...o.settings11,"ignored11":"test"});
 return readPref09("imagi.bounds11",{}).opacity===60&&!localStorage.getItem("ignored11")
 }""",list(bk.read_bytes())),"copia comprimida con guía y preferencias admitidas")
 with t.expect_download() as dx:ev('$("exportProject").click()')
 pr=Path(d)/'granja.imagiplace';dx.value.save_as(pr);saved=json.loads(pr.read_text())
 check(len(saved['project']['variants'][1]['data']['farm']['entities'])==3,"archivo .imagiplace con referencias")
 t.once('dialog',lambda e:e.accept())
 with t.expect_download() as dx:ev('async()=>await exportLitematic()')
 schematic=Path(d)/'canal.litematic';dx.value.save_as(schematic)
 check(ev('async data=>{let w=(await importLitematic(new File([new Uint8Array(data)],"canal.litematic"))).w;return !w.farm&&!w.entities&&delta09(world,w).length===0}',list(schematic.read_bytes())),"Litematica solo bloques sin NBT de entidades")
 check(not errs,f"sin errores no controlados {errs}")
 b.close()
