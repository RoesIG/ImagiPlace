"""Capturas reales con diseños incluidos y comprobaciones de geometría sin editar proyectos personales."""
from browser import *
root=Path(__file__).resolve().parents[1]
dest=root/"pruebas"/"capturas"
dest.mkdir(exist_ok=True)
def ready():
 t.wait_for_function('world&&meshReady07&&!meshRunning07&&$("busy").hidden')
def capture(name):
 t.wait_for_timeout(520);t.screenshot(path=dest/(name+'.png'),animations='disabled')
 print(name,'OK',flush=True)
def check_bounds():
 return t.evaluate("""()=>{let r=$('dialog').getBoundingClientRect();const d=$('dialogBody');return [r.x>=-1&&r.y>=-1&&r.right<=innerWidth+1&&r.bottom<=innerHeight+1,d.scrollWidth-d.clientWidth,document.documentElement.scrollWidth-innerWidth]}""")
with sync_playwright() as p:
 b=start(p,os.getenv('MOTOR_NAVEGADOR','c')); t=page(b,root)
 t.wait_for_function("window.__ready");t.set_default_timeout(15000)
 errors=[];t.on("pageerror",lambda e:errors.append(str(e)))
 capture("01-inicio")
 t.click('#importAI');capture("02-basica")
 t.click('[data-tab="advanced"]')
 t.fill('#brief100','Un acueducto con pilares de cuarzo y arcos modulares. Repite cada tramo a intervalos regulares.')
 t.fill('#size100','35 × 11 × 7');t.fill('#palette100','Cuarzo y ladrillos de piedra')
 capture('03-avanzada')
 t.click('#samples100');t.locator('#examples100 button').nth(1).click()
 t.wait_for_selector('#accept100');capture("04-validacion")
 t.click('#accept100');ready()
 t.evaluate('()=>{dist*=.69;redraw=true}');capture("05-editor")
 t.fill('#blockSearch','lever')
 t.locator('.tools [data-tool=select]').click(button="right");capture("06-menu-catalogo")
 t.keyboard.press("Escape");t.fill('#blockSearch','')
 t.click('#guideMode');t.select_option('#renderStyle094','3');t.select_option('#guideSlice098','pair')
 t.evaluate("()=>{pitch=-.83;dist*=.91;changeLayer(8)}");ready()
 capture("07-guia")
 t.click('#settings09');t.click('#perfTab100');capture("08-rendimiento");t.click('#closeDialog')
 t.click('#editMode');ready()
 t.evaluate('()=>{selection=[[0,0,0],[7,10,6]];selectionPanel06();redraw=true}')
 t.click('#aiContext');capture('09-contextual')
 t.click('#scope100');capture('10-permisos');t.click('#closeDialog')
 t.click('#settings09');t.click('[data-mode09="graphite"]');t.click('[data-color09="#6195ea"]')
 capture("11-ajustes");t.click('[data-mode09="light"]');t.click('#closeDialog');capture('12-claro')
 t.click('#settings09');t.click('[data-mode09="dark"]');t.click('#closeDialog')
 t.set_viewport_size(dict(width=1280,height=720));capture('13-compacto')
 t.click('#aiContext');t.click('#paste100');t.fill('#aiText','{"format": "imagiplace-patch"}')
 for w,h in [(1280,720),(1920,1080),(2560,1440)]:
  for zoom in [.8,1,1.25,1.5]:
   t.set_viewport_size(dict(width=round(w/zoom),height=round(h/zoom)))
   t.wait_for_timeout(180)
   print("CSS",w,zoom,check_bounds(),flush=True)
 assert not errors,errors
 b.close()
