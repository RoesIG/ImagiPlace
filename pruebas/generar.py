"""Rebuild manuals, schema and validated examples from the live offline registry."""
from browser import *
from jsonschema import Draft202012Validator
root=Path(__file__).resolve().parents[1]
def write(name,data):
 (root/name).write_text(data if isinstance(data,str) else json.dumps(data,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
with sync_playwright() as p:
 b=start(p);t=page(b,root);t.wait_for_function('window.__ready')
 for lang,n in [('basic','basico'),('advanced','avanzado'),('patch','parches'),('farm','granjas')]:
  write('manuales/'+n+'.txt',t.evaluate('manual100("'+lang+'")'))
 schemas={}
 for v in [1,2]:
  s=t.evaluate('schema100('+str(v)+')')
  Draft202012Validator.check_schema(s)
  schemas[v]=Draft202012Validator(s)
  write('manuales/schema_v'+str(v)+'.json',s)
 catalog=t.evaluate('registry100()')
 write('manuales/catalogo.json',catalog)
 for name,d in zip(['puerta','acueducto','cupula','abeto','escalera'],t.evaluate('library100.slice(0,5)')):
  write('ejemplos/'+name+'.json',d)
 for name,d in zip(['granja_hierro','canal'],t.evaluate('farmExamples11()')):
  write('ejemplos/'+name+'.json',d)
 info={}
 for f in sorted((root/'ejemplos').glob('*.json')):
  d=json.loads(f.read_text(encoding='utf-8'))
  schemas[d['version']].validate(d)
  info[f.name]=t.evaluate('''async d=>{let r=await runCompiler100(d,null,null,new AbortController().signal);return {size:r.w.size,total:r.w.total,ops:r.review.ops,materiales:Object.fromEntries(r.w.counts),avisos:r.diagnosis.out}}''',d)
  print(f.name,info[f.name]['total'])
 write('manuales/resultados.json',info)
 models=t.evaluate('''async()=>{let audit={catalogo:catalog.size,miniaturas:Object.values(IMAGIPLACE_THUMBS095.icons).filter(Boolean).length,incidencias:IMAGIPLACE_THUMBS095.issues,modelos:{}};
 for(let n of ["stone","stone_brick_stairs","quartz_slab","lever","red_bed","oak_door","white_banner","stone_brick_wall","oak_fence","glass","chest","water","lava","redstone_wire","spruce_leaves","oak_log","oak_button","rail","oak_sign","redstone_lamp"]){
 let id="minecraft:"+n,s=thumbnailState095(id),m=await buildState(s);
 audit.modelos[n]={caras:m.faces.length,reserva:!!m.fallback,textura_ausente:m.faces.filter(f=>!f.t).length,miniatura:!!IMAGIPLACE_THUMBS095.icons[id],propiedades:s.Properties};
 }return audit}''')
 write('pruebas/catalogo.json',models)
 print(models['catalogo'],models['miniaturas'],[k for k,v in models['modelos'].items() if v['reserva'] or v['textura_ausente'] or not v['miniatura']])
 b.close()
