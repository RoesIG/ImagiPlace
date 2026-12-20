"""Selectores, alcance, capa, persistencia y eventos sobre el lienzo."""
from browser import *
import tempfile
root=Path(__file__).resolve().parents[1]
def ok(c,label):
 if isinstance(c,str):c=ev(c)
 assert c,label
 print('OK',label,flush=True)
def settle():
 t.wait_for_function('world&&meshReady07&&!meshRunning07&&$("busy").hidden&&!editing')
def screenshot(n):
 t.wait_for_timeout(500)
 t.screenshot(path=root/'pruebas/capturas'/(n+'.png'))
def click(s):t.click('#'+s)
def drag(s,x,y,dx,dy):
 box=t.locator(s).bounding_box()
 t.mouse.move(box['x']+x,box['y']+y)
 t.mouse.down();t.mouse.move(box['x']+x+dx,box['y']+y+dy,steps=8);t.mouse.up()
def pos(p):
 return ev('p=>{const r=canvas.getBoundingClientRect(),[x,y]=projectPoint(p);return [x+r.x,y+r.y]}',p)
with sync_playwright() as p:
 b=start(p,os.getenv("MOTOR_NAVEGADOR","c"));t=page(b,root,(1600,960))
 t.wait_for_function('window.__ready');ev=t.evaluate;errs=[];t.on('pageerror',lambda e:errs.append(str(e)))
 t.context.set_offline(True);t.set_default_timeout(9000)
 ev("""async()=>{
 const d={format:"imagiplace-design",version:2,name:"Prueba por capas",size:[14,8,9],operations:[
 {op:"fill",block:"minecraft:stone",from:[0,0,0],to:[13,0,8]},
 {op:"fill",block:"minecraft:oak_stairs",from:[1,1,1],to:[11,1,1],properties:{facing:"west",half:"top",shape:"straight",waterlogged:"false"}},
 {op:"set",block:"minecraft:oak_stairs",at:[3,2,1]},
 {op:"set",block:"minecraft:red_bed",at:[1,1,4],properties:{part:"head",facing:"west"}},
 {op:"set",block:"minecraft:red_bed",at:[2,1,4],properties:{part:"foot",facing:"west"}}]};
 const w=compileAIDesign(d);w.min=[-6,-20,4];await createProject(d.name,w);
 let changes=[1,3,5].map(x=>[x,1,1,AIR,world.palette[world.grid[index(x,1,1)]]]);
 addBuilding09({id:uid(),name:"Escalones",changes,progress:[]});
 world.protected=[{lo:[3,1,1],hi:[3,1,1]}];window.originalHash=fingerprint100(world);
 storeLanguage095("es_es",{...english095,"block.minecraft.oak_stairs":"Escaleras de roble","block.minecraft.spruce_stairs":"Escaleras de abeto","block.minecraft.stone":"Piedra"});setLanguage095("es_es");
 }""")
 settle();click('settings09');click('visor11')
 t.select_option('#boxMode11','always')
 ev('()=>{let a=$("boxWidth11");a.value=3;a.dispatchEvent(new Event("input"));$("boxOpacity11").value=62;$("boxOpacity11").dispatchEvent(new Event("input"))}')
 ok('displayBorder11()&&bounds11.width===3&&bounds11.opacity===62','visor y grosor')
 screenshot("17-delimitador")
 click('borderReset11');t.select_option('#boxMode11','off');click('closeDialog')
 ok('!displayBorder11()&&bounds11.width===1.5&&index(-1,0,0)===-1&&fingerprint100(world)===originalHash','restaurar y ocultar respeta mundo y límites')
 ev("scopeDialog05('replace')");click('orig11');t.fill('#find11','roble')
 t.locator('[data-n="minecraft:oak_stairs"]').click();t.fill('#find11','escaleras de abeto')
 ok('document.querySelectorAll("#picks11 [data-n]").length===1&&$("orig11").innerText.includes("12")','nombre localizado, origen y cantidad')
 t.fill('#find11','minecraft:spruce_stairs');t.locator('[data-n="minecraft:spruce_stairs"]').click()
 t.select_option('#scope05','building-0');screenshot('18-catalogo')
 click('previewScope05');t.wait_for_selector('#confirmMass05')
 ok('massPreview05.count===2&&massPreview05.skipped===1&&!$("agreeLoss11")&&fingerprint100(world)===originalHash','vista previa de construcción exacta con huecos y protección')
 click('confirmMass05');t.wait_for_function('!massPreview05&&$("busy").hidden');settle()
 ok("""()=>{for(let x=1;x<=11;x++){let s=world.palette[world.grid[index(x,1,1)]];
 if(s.Name!==(x===1||x===5?"minecraft:spruce_stairs":"minecraft:oak_stairs")||s.Properties.facing!=="west"||s.Properties.half!=="top"||s.Properties.shape!=="straight")return false}
 return history.length===1&&world.palette[world.grid[index(3,2,1)]].Name==="minecraft:oak_stairs"}""",'estados conservados y alcance sin desbordes')
 click('undo');settle();ok('fingerprint100(world)===originalHash','deshacer agrupado')
 ev('()=>{selectedMaterials.add("minecraft:oak_stairs");layer=1;scopeDialog05("replace")}')
 t.select_option('#replaceMode05','selected');t.select_option('#scope05','layer');click('previewScope05')
 t.wait_for_selector('#agreeLoss11')
 ok('$("confirmMass05").disabled&&massPreview05.count===10&&massPreview05.loss11.includes("half")','pérdida de estado requiere aceptación y rango de una capa')
 t.check('#agreeLoss11');ok('!$("confirmMass05").disabled','consentimiento');click('cancelMass05');settle()
 ok('fingerprint100(world)===originalHash','cancelación sin cambios')
 click('guideMode');t.select_option('#guideSlice098','pair');ev("changeLayer(1)");settle()
 ok('layerPanel11.hidden','cerrado inicialmente')
 click('layerBtn11')
 ok('+$("numLayer11").textContent===13&&$("layerList11").innerText.includes("No apilable")&&$("posLayer11").innerText.includes("-19")','apilado, no apilable, mundo negativo y sin capa de apoyo')
 click('left11');ev('()=>{guideMarks096.add(index(1,1,1));progress100(false)}')
 ok('+$("numLayer11").textContent===12&&View100.guideBuilt.size===1','pendiente por marca')
 ev('()=>{project.progress.push(1);refresh()}')
 ok('+$("numLayer11").textContent===0&&View100.guideBuilt.size===1','pendiente por capa completada')
 click('every11');ok('+$("numLayer11").textContent===13&&project.progress.includes(1)','consulta sin alterar marcas')
 click('nextLayer');settle();ok('!layerPanel11.hidden&&+$("numLayer11").textContent===1','avance mantiene panel y recuenta')
 click('nextLayer');settle();ok('+$("numLayer11").textContent===0','capa vacía')
 ev("startGuide09(buildings09()[0])");settle()
 ok('+$("numLayer11").textContent===3&&layer===1','registro aislado')
 ev("startGuide09(null);changeLayer(0)");settle()
 ok('+$("numLayer11").textContent===126&&$("layerList11").innerText.includes("1 stack + 62 sueltos")','plan completo y resto')
 drag('#layerPanel11 .panel-heading',80,18,60,15)
 drag('#layerPanel11 .resize11',10,10,30,30)
 ok('getPref("layerPanel11").width>345&&getPref("layerPanel11").x>18','arrastre y tamaño persistentes')
 click('layerBtn11');ok('layerPanel11.hidden','interruptor cierra')
 click('layerBtn11')
 ok('layerPanel11.offsetWidth===getPref("layerPanel11").width','recupera dimensiones')
 t.click('#layerPanel11 .panel-heading button')
 for width in [1280,1366,1600,1920]:
  t.set_viewport_size({'width':width,'height':max(720,int(width*.5625))});t.wait_for_timeout(140)
  ok('()=>{let e=$("layerBtn11"),p=e.parentElement;return p.scrollWidth<=p.clientWidth+2&&e.scrollWidth<=e.offsetWidth+2&&e.getBoundingClientRect().right<innerWidth}',f'botón de capa en {width}')
 click('editMode');settle()
 ev('()=>{viewPreset("top");dist=15;redraw=true}')
 click('farmBtn11');t.click('[data-ref11=zombie]');click('arm11')
 point=pos([6.5,1,5.5]);t.mouse.click(*point)
 ok('world.farm?.entities.length===1&&world.total===140','colocar en 3D sin editar bloques')
 ev("()=>{farmView11.selected=null;syncFarm11()}")
 click('pick11');point=pos(ev('add(world.farm.entities[0].pos,[0,.96,0])'));t.mouse.click(*point)
 ok('farmView11.selected===world.farm.entities[0].id','selección en 3D')
 click('arm11')
 t.mouse.click(*pos([8.5,1,5.5]))
 ok('world.farm.entities[0].pos[0]===8.5&&world.total===140','mover sobre el visor')
 t.click('[data-farm11=water]');click('waterRun11');t.wait_for_function('!!flowResult11')
 ev('async()=>await applyChanges([[index(1,0,1),0]])');settle()
 ok('!flowResult11&&flowMessage11.includes("cambió")','invalidación del agua tras editar')
 ev('async()=>{await saveCurrent();window.keep=project.id}')
 pid=ev("keep");t.reload();t.wait_for_function('window.__ready')
 ev("async id=>await switchTab(id)",pid);settle()
 ok('world.farm.entities.length===1&&!farmView11.active&&layerPanel11.hidden&&bounds11.show==="off"&&panelPrefs.guide.layerPanel11.width>345','persistencia y visibilidad tras recarga')
 ok(not errs,f"sin excepciones {errs}")
 b.close()
