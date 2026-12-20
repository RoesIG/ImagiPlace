"""Build private runtime asset pack from a locally supplied Minecraft client JAR."""
import sys, zipfile, json, pathlib, io, base64
root=pathlib.Path(__file__).resolve().parents[1]
if len(sys.argv)!=2: raise SystemExit('Uso: python tools/prepare_assets.py <minecraft.jar>')
buf=io.BytesIO()
with zipfile.ZipFile(sys.argv[1]) as src, zipfile.ZipFile(buf,'w',zipfile.ZIP_DEFLATED,compresslevel=6) as out:
    prefixes=('assets/minecraft/blockstates/','assets/minecraft/models/block/','assets/minecraft/textures/block/','assets/minecraft/textures/entity/banner/banner_base.png','assets/minecraft/textures/entity/chest/','assets/minecraft/textures/entity/shulker/','assets/minecraft/textures/colormap/')
    sprites="entity/creeper/creeper entity/zombie/zombie entity/skeleton/skeleton entity/skeleton/wither_skeleton entity/player/wide/steve entity/piglin/piglin entity/enderdragon/dragon entity/conduit/base entity/decorated_pot/decorated_pot_side environment/end_sky item/light_15 item/barrier item/structure_void".split()
    sprites.extend("entity/copper_golem/copper_golem"+stage for stage in ("","_oxidized","_exposed","_weathered"))
    sprites.append("entity/copper_golem/copper_golem_eyes")
    extra={"assets/minecraft/textures/"+file+".png" for file in sprites}
    if extra-set(src.namelist()): raise SystemExit("Faltan texturas de la versión de referencia: "+str(extra-set(src.namelist())))
    names=[n for n in src.namelist() if not n.endswith('/') and (n in extra or n.startswith(prefixes) or n in ('version.json','assets/minecraft/lang/en_us.json','assets/minecraft/lang/es_es.json'))]
    for n in names: out.writestr(n,src.read(n))
    print('Recursos preparados:',len(names),json.loads(src.read('version.json'))['name'])

(root/"assets"/"pack.js").write_text("window.IMAGIPLACE_ASSET_PACK=\""+base64.b64encode(buf.getvalue()).decode()+"\";\n")
