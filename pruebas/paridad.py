"""Paridad del mundo con la copia histórica, capturas con el mismo encuadre y diseños locales opcionales."""
from browser import *
import tempfile,zipfile
root=Path(__file__).resolve().parents[1]
dest=root/'pruebas/capturas';dest.mkdir(exist_ok=True)
with sync_playwright() as pw,tempfile.TemporaryDirectory() as tmp:
 old=Path(tmp)/'old'
 with zipfile.ZipFile(sys.argv[1]) as z:z.extractall(old)
 html=next(old.rglob('index.html'))
 b=start(pw);diffs=[]
 both=[]
 for build,folder in [('100',html.parent),('110',root)]:
  t=page(b,folder,(1440,900));t.wait_for_function('window.__ready')
  t.evaluate("""()=>{window.canonical=async w=>{
   const hash=async buf=>Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",buf))).map(x=>x.toString(16).padStart(2,"0")).join("");
   const names=w.palette.map(stateKey),used=new Set(w.grid),keys=[...new Set([...used].map(id=>names[id]))].sort();
   const remap=names.map(s=>keys.indexOf(s)),data=w.grid.map(id=>remap[id]);
   return {size:w.size,min:w.min,grid:await hash(data),states:await hash(new TextEncoder().encode(JSON.stringify(keys)))}
  }}""")
  sig={}
  for f in sorted((root/'ejemplos').glob('*.json')):
   doc=json.loads(f.read_text(encoding="utf8"))
   if 'farm' in doc:continue
   sig[f.stem]=t.evaluate('async d=>canonical(compileAIDesign(d))',doc)
  for i,path in enumerate(sys.argv[2:]):
   t.evaluate("""()=>{let f=document.createElement("input");f.id="probe100";f.type="file";document.body.append(f)}""")
   t.set_input_files('#probe100',str(Path(path).resolve()))
   sig["NBT"+str(i)]=t.evaluate("""async()=>{let f=$("probe100");const {w}=await importLitematic(f.files[0]);f.remove();return canonical(w)}""")
  both.append(sig)
  doc=json.loads((root/'ejemplos/arquitectura_096_1.json').read_text(encoding='utf8'))
  t.evaluate('async d=>{await createProject("Prueba visual",compileAIDesign(d));setContemplation094(true);canvas.parentElement.style.borderWidth="0"}',doc)
  t.wait_for_function('meshReady07&&!meshRunning07')
  t.wait_for_timeout(350)
  for name,distance in [('cerca',24),('lejos',51)]:
   info=t.evaluate("""d=>{yaw=-.43;pitch=-.22;dist=d;ortho=false;target=[12.5,8,4.5];redraw=true;return [canvas.clientWidth,canvas.clientHeight,world.total]}""",distance)
   t.wait_for_timeout(680);t.locator('#view').screenshot(path=dest/('vista-'+build+'-'+name+'.png'))
   print(build,name,info,flush=True)
  t.close()
 b.close()
 for k,v in both[0].items():
  other=both[1][k]
  print(k,v['size'],'origen',v['min'],'OK' if v==other else 'DIFERENCIA', [p for p in v if v[p]!=other[p]],flush=True)
  if v!=other:diffs.append(k)
 if diffs:raise SystemExit('Revisar '+', '.join(diffs))
