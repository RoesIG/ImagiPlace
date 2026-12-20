"""Playwright against a local, unpacked build. No personal profile or server is used."""
from browser import *
import gzip,zipfile,tempfile
root=Path(__file__).resolve().parents[1]
fixtures=[json.loads(a.read_text(encoding='utf-8')) for a in sorted((root/'pruebas/fixtures').glob('*.json'))]
designs=[json.loads(a.read_text(encoding='utf-8')) for a in sorted((root/'ejemplos').glob('*.json'))]
def require(cond,what):
 if not cond:raise AssertionError(what)
 print('OK',what,flush=True)
def ready(t):
 t.wait_for_function('world&&meshReady07&&!meshRunning07&&$("busy").hidden',timeout=30000)
 t.wait_for_timeout(150)
def point(t,x,y,z):
 return t.evaluate('p=>{const r=canvas.getBoundingClientRect(),[x,y]=projectPoint(p);return [x+r.x,y+r.y]}',[x+.5,y+.5,z+.5])
def openpage(browser,backend):
 t=browser.new_page(viewport=dict(width=1600,height=900),reduced_motion='reduce',offline=True)
 t.set_default_timeout(7500)
 t.on('pageerror',lambda e:(errors.append(str(e)),print('ERROR',e,e.stack[:200],flush=True)))
 t.on('console',lambda msg:print('Console:',msg.text[:160],flush=True) if msg.type=='error' else None)
 t.goto((root/'index.html').as_uri()+('?motor=js' if backend=='js' else ''))
 t.wait_for_function('window.__ready===true',timeout=20000)
 require(t.evaluate('!!Kernel.wasm')==(backend=='wasm') and t.evaluate('gl.getError()===0'),'file:// '+backend+' WebGL 2')
 return t
def collect(t):
 return t.evaluate("""async list=>{
 const result=[];
 for(const d of list){
 const r=await runCompiler100(d,null,null,new AbortController().signal);
 if(!r.worker || r.backend!==View100.name)throw Error("Expected Worker with "+View100.name+", received "+r.backend+" worker="+r.worker);
 const w=r.w, keys=w.palette.map(stateKey);
 result.push([w.total, w.size,[...w.grid].map(i=>keys[i]),w.farm||null])
 }
 return result
 }""",designs+[fixtures[0],fixtures[4]])
def validations(t):
 result=t.evaluate("""async ([sample,patch,bad,wrong,cat])=>{
 const failures=[],passed=[];
 function check(b,k){if(!b)failures.push(k);else passed.push(k)}
 async function invalid(key,fn,re){try{await fn();failures.push(key+" not rejected")}catch(e){check(re.test(e.message),key+" · "+e.message.slice(0,100))}}
 const compile=(d,w=null,a=null)=>runCompiler100(d,w,a,new AbortController().signal);
 for(let v of ['{}{}','{','// x\\n{}','{"x":...}','<script>bad</script>'])await invalid("parse",()=>parseAIDesign(v),/JSON/);
 check(parseAIDesign('\\ufeff```json\\n{"version":1}\\n```').version===1,"fence");
 await invalid("state",()=>compile(wrong),/facing.*not_a_direction.*north/);
 await invalid("version",()=>compile({...sample,version:100}),/versión/);
 await invalid("extra",()=>compile({...sample,script:1}),/script/);
 await invalid("unknown",()=>compile({...sample,operations:[{op:"set",at:[1,0,0],block:"minecraft:missing_test"}]}),/desconocido/);
 await invalid("size",()=>compile({...sample,size:[12000001,1,1]}),/Volumen/);
 await invalid("overflow",()=>compile({...sample,size:[2**40,2**40,1]}),/size/);
 await invalid("50k",()=>normalizeDesign100({...sample,operations:Array(50001).fill(sample.operations[0])}),/50000/);
 await invalid("cycle",()=>compile({...modular100,components:[{id:"xx",size:[1,1,1],operations:[{op:"use",component:"xx",at:[0,0,0]}]}],operations:[{op:"use",component:"xx",at:[0,0,0]}]}),/Ciclo/);
 const w=(await compile(sample)).w,before=fingerprint100(w),a={project:"p",variant:0,size:w.size,bounds:[[1,1,1],[3,1,1]],exactRuns:[[1,1,1,1],[3,1,1,1]],revision:before,contextId:"test"};
 let d=await compile(patch,w,a);
 check(d.changes.length===1&&changeType100(d.changes[0])===1,"one replacement");
 await invalid("exact",()=>compile(bad,w,a),/autorizado/);
 await invalid("protected",()=>compile(bad,{...w,protected:[{lo:[2,1,1],hi:[2,1,1]}]},{...a,exactRuns:null}),/protegida/);
 await invalid("wrong size",()=>compile({...patch,size:[7,5,6]},w,a),/Dimensiones/);
 await invalid("wrong type",()=>compile(sample,w,a),/Formato/);
 await invalid("revision",()=>validateScope100({...a,revision:"prior"},patch,w,"p",0),/desactualizado/);
 await invalid("context",()=>validateScope100(a,{...patch,contextId:"other"},w,"p",0),/contextId/);
 await invalid("project",()=>validateScope100(a,patch,w,"p2",0),/proyecto/);
 const fence="minecraft:oak_fence",base=(await compile({...sample,operations:[{op:"set",block:fence,at:[2,1,1]}]})).w;
 await invalid("derived",()=>compile({...patch,operations:[{op:"set",block:fence,at:[1,1,1]}]},base,a),/derivado/);
 let signal=new AbortController(),pending=runCompiler100(modular100,null,null,signal.signal);signal.abort();await invalid("cancel",()=>pending,/cancelada/);
 check(fingerprint100(w)===before,"immutable");
 let leafy=await compile({...sample,operations:[{op:"set",at:[0,1,0],block:"minecraft:spruce_leaves",properties:{distance:"7",persistent:"true"}}]});
 let state=leafy.w.palette[leafy.w.grid[leafy.w.size[0]*leafy.w.size[2]]];
 check(state.Properties.persistent==="true"&&state.Properties.distance==="7","hojas");
 let bed=await compile({...sample,operations:[{op:"set",at:[0,1,0],block:"minecraft:red_bed",properties:{facing:"north",part:"foot"}}]});
 check(bed.diagnosis.out.some(x=>x.includes("cama")),"cama sin pareja");
 check(Kernel.countRegion(w,[1,1,1],[3,1,1])===3,"region count");
 const dirs=["minecraft:oak_stairs","minecraft:oak_door","minecraft:chest","minecraft:rail","minecraft:oak_log","minecraft:red_bed","minecraft:oak_sign","minecraft:stone_brick_wall"];
 for(let id of dirs){
 let st=defaultState(id);if(id.endsWith('stairs'))st.Properties.shape='inner_left';
 let p={size:[3,1,6],blocks:[[1,0,4,st]]},r=p;
 for(let i=0;i<4;i++)r=transformPiece09(r,1,null);
 check(stateKey(st)===stateKey(r.blocks[0][3])&&r.blocks[0][2]===4,"rotation "+id);
 for(let f of ["x","z"]){let m=transformPiece09(transformPiece09(p,0,f),0,f);
 check(stateKey(st)===stateKey(m.blocks[0][3])&&m.blocks[0][0]===1&&m.blocks[0][2]===4,"reflection "+id)}
 }
 check(stackInfo095("minecraft:stone",130).full===2&&stackInfo095("minecraft:stone",130).rem===2&&stackSize095("minecraft:white_banner")===16&&stackSize095("minecraft:red_bed")===1&&stackSize095("minecraft:water")===0,"stacks");
 let big=makeWorld([400,200,400]);big.grid[0]=1;big.grid[31999999]=1;check(Kernel.tally(big.grid,2)[1]===2,"32M");
 if(Kernel.wasm){
 let filled=await compile({...sample,size:[200,300,200],operations:Array.from({length:6},(_,n)=>({op:"fill",from:[0,50*n,0],to:[199,50*n+49,199],block:"minecraft:stone"}))});
 check(filled.w.total===12000000,"12M dense")
 }
 return [failures,passed.length]
 }""",fixtures)
 require(not result[0],str(result[1])+' assertions parser, transactions, transformations, limits '+repr(result[0]))
def studio(t,directory):
 ev=t.evaluate
 t.click('#importAI');t.click('#paste100');t.fill('#aiText',json.dumps(fixtures[0]));t.click('#validate100')
 t.wait_for_selector('#accept100');require(ev('projects.length===0&&!world'),'preview no orphan')
 t.click('#accept100');ready(t)
 require(ev('world.total===7&&projects.length===1'),'commit design')
 ev('window.savedHash=fingerprint100(world)')
 t.click('#guideMode');t.select_option('#renderStyle094','3');t.select_option('#guideSlice098','pair');ready(t)
 require(ev('+$("supportedCount097").textContent===0'),'Y0')
 t.click('#nextLayer');ready(t)
 require(ev('''()=>[+$("supportedCount097").textContent,+$("unsupportedCount097").textContent,+$("total100").textContent,[...sectorCounts07.values()].reduce((a,b)=>a+b,0)]''')==[2,2,4,6],'Y1 + pair')
 t.select_option('#renderStyle094','2');t.select_option('#viewPreset','top');ready(t)
 require(ev('guideSupportActive097()&&Math.abs(yaw-Math.PI)<.0001&&+$("supportedCount097").textContent===2'),'architecture + north')
 t.keyboard.down('Control')
 for x in [1,3,1]:t.mouse.click(*point(t,x,1,1));t.wait_for_timeout(100)
 t.keyboard.up('Control')
 require(ev('guideMarks096.size===1&&guideMarks096.has(index(3,1,1))'),'Ctrl+click guide add/remove')
 t.click('#done100');ready(t)
 require(ev('View100.guideBuilt.size===1&&!guideMarks096.size&&!project.progress.length'),'individual progress')
 t.click('#remainingMaterials');require(ev('[...materialCounts().values()].reduce((a,b)=>a+b,0)===6'),'pending exact')
 t.click('#layerMaterials');t.locator('#materials .mat-ledger095').first.click();ready(t)
 require(ev('View100.guideMaterials.size===1&&+$("highlight100").textContent>0&&savedHash===fingerprint100(world)'),'material highlight only')
 t.click('#editMode');ready(t)
 t.keyboard.down("Control");t.mouse.click(*point(t,1,1,1));t.keyboard.up("Control");t.wait_for_timeout(240)
 require(ev('blockSelection08()&&blockSet08.size===1&&savedHash===fingerprint100(world)'),'Ctrl+click edit')
 t.mouse.click(*point(t,1,1,1),button="right");t.wait_for_selector('#contextMenu093')
 t.locator('#contextMenu093 button').filter(has_text='Deseleccionar').click()
 require(ev('!blockSelection08()'),'right menu executes')
 t.keyboard.down('Control');t.mouse.click(*point(t,1,1,1),button='right');t.keyboard.up('Control')
 t.wait_for_selector('#contextMenu093');t.keyboard.press('Escape')
 require(ev('!menu093&&savedHash===fingerprint100(world)'),'universal menu + Escape')
 ev('setBlocks08(new Set([index(1,1,1),index(3,1,1)]))')
 t.click('#aiContext');t.click('#scope100')
 with t.expect_download() as grab:t.click('#downloadContext09')
 f=directory/'context.zip';grab.value.save_as(f)
 with zipfile.ZipFile(f) as z:
  ctx=json.loads(z.read('contexto.json'))
  require(len(ctx['authorization']['exactRuns'])==2 and 'vista_actual.png' not in z.namelist() and 'catalogo.json' in z.namelist(),'context zip and exact selection')
 t.click('#patchImport09')
 t.fill('#aiText',json.dumps(dict(fixtures[2],contextId=ctx['authorization']['contextId'])))
 t.click('#validate100');t.wait_for_selector('#issues100')
 require('autorizado' in t.inner_text('#issues100') and ev('savedHash===fingerprint100(world)'),'out of scope UI')
 t.fill('#aiText',json.dumps(dict(fixtures[1],version=2,contextId=ctx['authorization']['contextId'])))
 t.click('#validate100');t.wait_for_selector('#accept100');require(ev('project.variants.length===1&&savedHash===fingerprint100(world)'),'patch preview immutable')
 t.check('#destructive100');t.click('#accept100');t.wait_for_function('project.active===1');ready(t)
 require(ev('project.variants.length===2&&buildings09()[0].changes.length===1&&fingerprint100(project.variants[0].data)===savedHash'),'patch variant + record')
 ev('startGuide09(buildings09()[0])');ready(t)
 require(ev('''+$("total100").textContent===1&&+$("supportedCount097").textContent===1'''),'isolated construction with actual support')
 # La guía debe separar el diseño completo del registro exportable.
 with t.expect_download() as grab:ev("async()=>await exportLitematic()")
 f=directory/'guia.litematic';grab.value.save_as(f)
 result=ev('''async arr=>{let {w}=await importLitematic(new File([new Uint8Array(arr)],"guia.litematic"));return [w.total,delta09(world,w).length]}''',list(f.read_bytes()))
 require(result==[7,0],'guide export is independent of support tint and isolated view')
 with t.expect_download() as grab:ev("async()=>await exportBuilding09(buildings09()[0])")
 f=directory/'registro.litematic';grab.value.save_as(f)
 result=ev('''async arr=>{let {w}=await importLitematic(new File([new Uint8Array(arr)],"registro.litematic"));return [w.min,w.size,w.total,w.palette[w.grid[0]].Name]}''',list(f.read_bytes()))
 require(result==[[1,1,1],[1,1,1],1,'minecraft:quartz_block'],'isolated building export and local offset')
 require(ev('delta09(project.variants[0].data,world).length===1'),'compare variants excludes unchanged base')
 # Disparar Cancelar inmediatamente después de que el Worker real reciba el mensaje.
 result=ev('''async arr=>{
 const post=Worker.prototype.postMessage, before=fingerprint100(world);
 let aborted=false;
 Worker.prototype.postMessage=function(...args){
   post.apply(this,args);if(!$("stopJob100").hidden)$("stopJob100").click()
 };
 try{await importLitematic(new File([new Uint8Array(arr)],"cancelar.litematic"))}
 catch(e){aborted=e.message.includes("cancelada")}
 finally{Worker.prototype.postMessage=post}
 return aborted&&before===fingerprint100(world)&&$("stopJob100").hidden
 }''',list(f.read_bytes()))
 require(result,'cancel NBT import in Worker, existing project preserved')
 t.click('#editMode');ready(t)
 ev('''async()=>{world.min=[-23,-8,11];await saveCurrent()}''')
 with t.expect_download() as grab:t.click('#exportMenu092');t.click('#exportSchem')
 f=directory/'fixture.litematic';grab.value.save_as(f)
 result=ev('''async arr=>{let {w}=await importLitematic(new File([new Uint8Array(arr)],"roundtrip.litematic"));return [w.min,delta09(world,w).length]}''',list(f.read_bytes()))
 require(result==[[-23,-8,11],0],f"round trip NBT {result}")
 ev('''async()=>{window.key100=project.id;window.signature=fingerprint100(world);await createProject("Otro",makeWorld([48,8,48]));await switchTab(key100)}''');ready(t)
 require(ev('project.id===key100&&signature===fingerprint100(world)'),'tab switch')
 ev('''async()=>{let before=await dbGet("project:"+project.id),put=IDBObjectStore.prototype.put;let thrown=false;IDBObjectStore.prototype.put=function(v,k){if(k==="projects")throw Error("quota injected");return put.call(this,v,k)};
 const old=project.name;project.name="interrupted";try{await saveCurrent()}catch{thrown=true}finally{IDBObjectStore.prototype.put=put;project.name=old}
 let persisted=await dbGet("project:"+project.id);window.rolled=thrown&&persisted.name===before.name&&saveFailed100;await saveCurrent()}''')
 require(ev('rolled&&!saveFailed100'),'injected IDB interruption rolls back')
 old=ev('[project.id,signature]')
 t.reload();t.wait_for_function('window.__ready');ev('async id=>await switchTab(id)',old[0]);ready(t)
 require(ev('fingerprint100(world)')==old[1] and ev('project.variants[0].done100!=null'),'reload + retained progress')
 ev('''()=>{window.loss=gl.getExtension("WEBGL_lose_context");if(loss)loss.loseContext()}''')
 if ev('!!loss'):
  t.wait_for_function('View100.lost');t.wait_for_timeout(250);ev('loss.restoreContext()')
  t.wait_for_function('!View100.lost');ready(t)
  require(ev('gl.getError()===0&&chunks.length>0') and ev('fingerprint100(world)')==old[1],'WebGL loss and restore')
with sync_playwright() as p,tempfile.TemporaryDirectory() as folder:
 errors=[]
 b=start(p,os.getenv('MOTOR_NAVEGADOR','c'))
 print("Browser",b.version)
 t=openpage(b,'wasm');r=collect(t)
 validations(t)
 studio(t,Path(folder))
 t.close()
 t=openpage(b,'js');r2=collect(t);require(r==r2,'canonical cell parity '+str(len(r)))
 validations(t)
 require(not errors,'no unhandled errors '+str(errors))
 b.close()
