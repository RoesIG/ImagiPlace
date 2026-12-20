"""Build the same code for static offline use. Requires Rust with wasm32-unknown-unknown."""
from pathlib import Path
import base64,subprocess,os
root=Path(__file__).resolve().parents[1]
os.chdir(root/'engine')
def run(*args):subprocess.run(args,check=True)
run('cargo','test','--locked','--offline')
run('cargo','build','--target','wasm32-unknown-unknown','--release','--locked','--offline')
wasm=Path(os.getenv('CARGO_TARGET_DIR','target'))/'wasm32-unknown-unknown/release/imagiplace.wasm'
(root/'assets/imagiplace.wasm').write_bytes(wasm.read_bytes())
(root/'assets/engine.js').write_text('const IMAGI_BINARY="'+base64.b64encode(wasm.read_bytes()).decode()+'";\n')
print('WASM',wasm.stat().st_size,'bytes')
