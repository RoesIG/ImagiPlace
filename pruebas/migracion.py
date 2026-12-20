"""Run with a path to an ORIGINAL private 1.0 ZIP. Operates only on disposable profiles."""
from browser import *
import zipfile,tempfile
root=Path(__file__).resolve().parents[1]
def expected(value,key):
 assert value,key
 print('OK',key,flush=True)
with sync_playwright() as pw,tempfile.TemporaryDirectory() as tmp:
 d=Path(tmp);old=d/'old'
 with zipfile.ZipFile(sys.argv[1]) as z:z.extractall(old)
 html=next(old.rglob('index.html'))
 b=start(pw)
 t=page(b,html.parent)
 t.wait_for_function("window.__ready")
 obj=json.loads(next((root/'pruebas/fixtures').glob('01*')).read_text(encoding='utf-8'))
 t.evaluate('async d=>await createProject("Origen",compileAIDesign(d))',obj)
 with t.expect_download() as event:t.evaluate('async()=>await exportLitematic()')
 f=d/'origen.litematic';event.value.save_as(f)
 t.evaluate("""async bytes=>{
 const orig=new Uint8Array(bytes),w=(await importLitematic(new File([orig],"origen.litematic"))).w;
 await createProject("Prueba migración",w,orig);
 const before=snapshot();
 await applyChanges([[index(5,2,4),await stateId(defaultState("minecraft:quartz_block"))]]);
 project.progress=[0];world.protected=[{lo:[1,0,1],hi:[1,1,1]}];
 addBuilding09({id:uid(),name:"Ensayo",changes:delta09(before,world),progress:[2]});
 await saveCurrent();
 setBlocks08(new Set([index(5,2,4)]));extractDialog091()
 }""",list(f.read_bytes()))
 t.check("#extractLink091");t.click("#extractSave091")
 t.wait_for_function("pieces.length===1&&!$('dialog').open&&$('busy').hidden")
 t.click('#back');t.wait_for_selector('#backup06');t.click('#backup06')
 with t.expect_download() as event:t.click('#makeBackup06')
 backup=d/'test.imagiplace-backup';event.value.save_as(backup)
 t.close()
 t=page(b,root);t.wait_for_function("window.__ready")
 ev=t.evaluate
 print('legacy file bytes',backup.stat().st_size)
 ev('async()=>await createProject("Intacto",makeWorld([4,4,4]))')
 expected(ev("""async bytes=>{
 window.originalId=project.id;
 window.restoreFile=new File([new Uint8Array(bytes)],"lib.imagiplace-backup");
 let data=await decodeBackup06(restoreFile);window.expectedData=encodeProject06(data.projects[1]);
 await goHome();await mergeBackup06(data);await mergeBackup06(await decodeBackup06(restoreFile));
 return projects.length===5&&new Set(projects.map(x=>x.id)).size===5&&pieces.length===2&&pieces[0].id!==pieces[1].id&&(await dbGet("project:"+originalId)).name==="Intacto"
 }""",list(backup.read_bytes())),'two additive restores without replacement')
 expected(ev("""async()=>{
 let a=await dbGet("project:"+pieces[0].links[0].projectId);
 let b=await dbGet("project:"+pieces[1].links[0].projectId);
 window.pid=a.id;
 return !!a&&!!b&&a.id!==b.id&&a.id!==expectedData.id&&a.variants.length===2&&
 a.variants[1].linkId091===pieces[0].links[0].variantId&&a.variants[1].buildings[0].progress[0]===2&&
 a.variants[1].progress[0]===0&&a.variants[1].data.protected.length===1&&
 JSON.stringify(encodeProject06(a).variants)===JSON.stringify(expectedData.variants)&&encodeProject06(a).original===expectedData.original
 }"""),'original bytes, grids, progress, links, protections, records, IDs')
 expected(ev("""async()=>{
 let failed=false,put=IDBObjectStore.prototype.put;IDBObjectStore.prototype.put=function(val,k){
 if(k==="pieces")throw Error("injected");return put.call(this,val,k)};
 try{await mergeBackup06(await decodeBackup06(restoreFile))}catch{failed=true}finally{IDBObjectStore.prototype.put=put}
 return failed&&(await dbGet("projects")).length===5&&(await dbGet("pieces")).length===2
 }"""),'atomic rollback on injected interruption')
 ev('async()=>await switchTab(pid)')
 with t.expect_download() as event:ev('async()=>{let q=await dbGet("project:"+pid);q.active=0;await exportLitematic(q.variants[0].data,q)}')
 duplicate=d/'return.litematic';event.value.save_as(duplicate)
 expected(f.read_bytes()==duplicate.read_bytes(),'unchanged Litematic original = same bytes')
 expected(ev("""async()=>{
 const p=pieces[0],link=p.links[0],before=fingerprint100(world);
 await openWorkshop091(p);
 await applyChanges([[0,await stateId(defaultState("minecraft:glass"))]]);
 await publishPiece091();
 const source=await dbGet('project:'+pid),base=source.variants[source.active].data;
 const plan=planLink091(base,p,link);
 const untouched=fingerprint100(base)===before&&p.revision===2&&plan.changes.length===1;
 base.grid[plan.changes[0].i]=0;
 return untouched&&planLink091(base,p,link).conflicts.length===1
 }"""),'workshop publication leaves origin intact and detects conflict')
 b.close()
