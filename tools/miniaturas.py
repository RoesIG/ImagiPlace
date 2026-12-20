"""Audit loaded block geometry. Optional regeneration into a separate output file for visual review."""
import sys
from pathlib import Path
import json
import argparse
root=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(root/'pruebas'))
from browser import start, page, sync_playwright
cli=argparse.ArgumentParser()
cli.add_argument("--salida",type=Path,help="Crea una copia de las miniaturas para revisar. Conserva iconos especiales cuando el modelo es aproximado.")
opt=cli.parse_args()
with sync_playwright() as pw:
    b=start(pw)
    t=page(b,root)
    t.wait_for_function("window.__ready")
    data=t.evaluate("""async render=>{
      const pack=window.IMAGIPLACE_THUMBS095,issues={},icons={},log={},missing=[];
      const entries=[...catalog.keys()].filter(n=>!isAir(n)).sort();
      const cv=document.createElement("canvas");
      cv.width=cv.height=96;
      for(const key of entries){
        let backup=pack.icons[key],why=pack.issues[key];
        if(render&&backup)icons[key]=backup;
        if(/:(barrier|structure_void|light)$/.test(key))why="Símbolo de inventario en el visor";
        const state=thumbnailState095(key);
        if(/_(head|skull|golem_statue)$/.test(key)&&state.Properties?.facing)state.Properties.facing="south";
        try{
          let m=await buildState(state);
          if(!m.faces.length)why="Sin geometría";
          else if(m.faces.some(f=>!f.t))why="Textura ausente";
          else if(m.fallback)why=why||"Modelo aproximado";
          if(render && !backup && m.faces.length && m.faces.every(f=>f.t)){
            paintModel095(cv,m);
            icons[key]=cv.toDataURL("image/png")
          }
        }catch(e){why=e.message}
        const url=icons[key]||backup;
        if(!url)missing.push(key);
        else {
          try {
            if(!url.startsWith("data:image/png;base64,"))throw Error("Formato");
            const img=new Image();img.src=url;await img.decode();
            const ctx=cv.getContext("2d");ctx.clearRect(0,0,96,96);ctx.drawImage(img,0,0,96,96);
            if(!ctx.getImageData(0,0,96,96).data.some((v,i)=>i%4===3&&v>0))throw Error("Vacía");
          }catch{missing.push(key)}
        }
        if(why){
          log[key]=why;
          issues[key]=why;
          if(render&&backup)icons[key]=backup
        }
      }
      return {pack:{icons,issues},report:{modelos:entries.length,observaciones:log,iconosAusentes:missing}}
    }""",bool(opt.salida))
    b.close()
report=data["report"]
print(json.dumps(report,ensure_ascii=False,indent=2))
if opt.salida:
    with opt.salida.open("x",encoding="utf-8") as out:
        out.write("window.IMAGIPLACE_THUMBS095="+json.dumps(data['pack'],ensure_ascii=False,separators=(',',':'))+";\n")
if report["iconosAusentes"]:
    raise SystemExit("Faltan miniaturas")
