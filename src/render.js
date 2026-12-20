const canvas = $("view"),
  overlay = $("cursor"),
  gl = canvas.getContext("webgl2", { alpha: false, antialias: true });
if (!gl) {
  document.getElementById("assetStatus").textContent = "WebGL 2 no disponible";
  document.getElementById("home").innerHTML =
    '<div class="home-inner"><h2>WebGL 2 no está disponible</h2><p>Activa la aceleración por hardware de tu navegador o abre ImagiPlace en otro navegador.</p></div>';
  throw Error("ImagiPlace requiere WebGL 2");
}
function shader(type, src) {
  let s = gl.createShader(type);
  gl.shaderSource(s, src);
  gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS))
    throw Error(gl.getShaderInfoLog(s));
  return s;
}
// One index buffer per context. All solid and alpha quads share the same diagonal.
let program,
  uni,
  gpuTex,
  quadIndex100,
  indexCapacity100 = 0,
  pendingGPU100 = null;
function indexQuads100(n) {
  if (indexCapacity100 >= n) return;
  const cap = 2 ** Math.ceil(Math.log2(Math.max(256, n)));
  const elements = new Uint32Array(cap * 6);
  for (let i = 0, j = 0; i < cap; i++) {
    let k = i * 4;
    elements[j++] = k;
    elements[j++] = k + 1;
    elements[j++] = k + 2;
    elements[j++] = k;
    elements[j++] = k + 2;
    elements[j++] = k + 3;
  }
  gl.bindVertexArray(null);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, quadIndex100);
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, elements, gl.STATIC_DRAW);
  indexCapacity100 = cap;
}
// A zero-timeout query lets newer input supersede a queued view while the previous frame is on the GPU.
function readyForGPU100() {
  if (!pendingGPU100) return true;
  let result = gl.clientWaitSync(pendingGPU100, 0, 0);
  if (result === gl.TIMEOUT_EXPIRED) return false;
  gl.deleteSync(pendingGPU100);
  pendingGPU100 = null;
  return true;
}
function bindRenderer() {
  pendingGPU100 = null;
  quadIndex100 = gl.createBuffer();
  indexCapacity100 = 0;
  program = gl.createProgram();
  gl.attachShader(
    program,
    shader(
      gl.VERTEX_SHADER,
      `#version 300 es
precision highp float;layout(location=0)in vec3 p;layout(location=1)in vec2 uv;layout(location=2)in vec3 color;layout(location=3)in float alpha;uniform vec3 eye,right,up,forward;uniform vec2 scale;uniform bool ortho;uniform vec2 clipRange;out vec3 vWorld;out vec2 vUV;out vec3 vColor;out float vAlpha;flat out highp int vTag;void main(){vec3 d=p-eye;float z=dot(d,forward);if(ortho)gl_Position=vec4(dot(d,right)*scale.x,dot(d,up)*scale.y,(z-clipRange.x)*2./max(1.,clipRange.y-clipRange.x)-1.,1.);else gl_Position=vec4(dot(d,right)*scale.x,dot(d,up)*scale.y,((clipRange.y+clipRange.x)*z-2.*clipRange.y*clipRange.x)/(clipRange.y-clipRange.x),z);vWorld=p;vUV=uv;vColor=color;vAlpha=alpha;vTag=int(floor(alpha*255.+.5));}`,
    ),
  );
  gl.attachShader(
    program,
    shader(
      gl.FRAGMENT_SHADER,
      `#version 300 es
precision highp float;in vec3 vWorld;in vec2 vUV;in vec3 vColor;in float vAlpha;flat in highp int vTag;uniform sampler2D atlas;uniform bool flatDraw;uniform int renderStyle;uniform vec3 guideAccent,guideSupport;uniform float supportIntensity;uniform float gridWeight;uniform bool showBlockEdges;uniform ivec4 liquidStarts,liquidCounts,liquidTimes;uniform int liquidTick;out vec4 frag;
vec4 tileSample(vec2 p,vec2 base,int level,bool smoothTex){float stepSize=exp2(float(level));ivec2 lo=ivec2(base/stepSize),hi=lo+ivec2(int(32./stepSize)-1);vec2 coord=p/stepSize-.5;ivec2 a=ivec2(floor(coord));if(!smoothTex)return texelFetch(atlas,clamp(ivec2(floor(p/stepSize)),lo,hi),level);vec2 f=fract(coord);return mix(mix(texelFetch(atlas,clamp(a,lo,hi),level),texelFetch(atlas,clamp(a+ivec2(1,0),lo,hi),level),f.x),mix(texelFetch(atlas,clamp(a+ivec2(0,1),lo,hi),level),texelFetch(atlas,clamp(a+ivec2(1,1),lo,hi),level),f.x),f.y);}
vec4 mipSample(vec2 p,vec2 base,float lod){int a=int(floor(lod)),b=min(a+1,5);return mix(tileSample(p,base,a,a>=1),tileSample(p,base,b,b>=1),fract(lod));}
void main(){if(flatDraw){frag=vec4(vColor,vAlpha);return;}vec2 p=vUV*2048.,base=floor(p/32.)*32.;vec2 dx=dFdx(p),dy=dFdy(p);int tileId=int(base.x/32.)+int(base.y/32.)*64;for(int i=0;i<4;i++){if(liquidCounts[i]>1&&tileId==liquidStarts[i]){int nextId=tileId+(liquidTick/max(1,liquidTimes[i]))%liquidCounts[i];vec2 nextBase=vec2(float(nextId%64),float(nextId/64))*32.;p+=nextBase-base;base=nextBase;break;}}bool combined=vTag>=230&&vTag<=235;
if(combined){vec2 st=vTag==230?vec2(vWorld.z,-vWorld.y):vTag==231?vec2(-vWorld.z,-vWorld.y):vTag==232?vec2(vWorld.x,-vWorld.z):vTag==233?vWorld.xz:vTag==234?-vWorld.xy:vec2(vWorld.x,-vWorld.y);p=base+vec2(.5)+31.*fract(st);dx=dFdx(st)*31.;dy=dFdy(st)*31.;}
float lx=length(dx),ly=length(dy),major=max(lx,ly),minor=min(lx,ly);vec2 axis=lx>ly?dx:dy;vec4 t; if(renderStyle==0){t=mipSample(p,base,clamp(log2(max(1.,major)),0.,5.));}else{float lod=clamp(log2(max(1.,max(minor,major*.34)))+.35,0.,5.);if(major>2.*max(1.,minor)){t=(mipSample(p-axis*.33,base,lod)+2.*mipSample(p,base,lod)+mipSample(p+axis*.33,base,lod))*.25;}else{t=mipSample(p,base,clamp(log2(max(1.,major))+.22,0.,5.));}}int tag=vTag;bool marked=tag==245||tag==122||tag==249||tag==124;bool supported=tag==250||tag==125||tag==249||tag==124;float alpha=combined?1.:(marked||supported)?(vAlpha>.8?1.:(supported?.88:.52)):vAlpha;float edge=0.;if(showBlockEdges&&(renderStyle==3||marked)){vec3 n=abs(cross(dFdx(vWorld),dFdy(vWorld)));vec2 q=n.y>=n.x&&n.y>=n.z?vWorld.xz:n.x>=n.z?vWorld.yz:vWorld.xy;vec2 fw=max(fwidth(q),vec2(.00001));vec2 d=min(fract(q),1.-fract(q))/fw;edge=(1.-smoothstep(gridWeight*.35,gridWeight*.9,min(d.x,d.y)))*(1.-smoothstep(.12,.5,max(fw.x,fw.y)));}if(t.a<.06&&edge<.1)discard;if(renderStyle==2)t.rgb=vec3(.84,.85,.83);vec3 rgb=t.rgb*vColor;if(supported){float detail=dot(t.rgb,vec3(.2126,.7152,.0722));rgb=mix(rgb,guideSupport*(.87+.13*detail),supportIntensity);}if(marked&&!supported)rgb=mix(rgb,guideAccent,.23);vec3 border=marked?vec3(1.):supported?mix(guideSupport,vec3(.05),.72):mix(vec3(.08,.11,.12),vec3(.9),step(dot(rgb,vec3(.2126,.7152,.0722)),.30));rgb=mix(rgb,border,edge*(marked?1.:.78));frag=vec4(rgb,max(min(t.a,alpha),edge*(marked?.95:.65)));}`,
    ),
  );
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS))
    throw Error(gl.getProgramInfoLog(program));
  gl.useProgram(program);
  ((uni = Object.fromEntries(
    [
      "eye",
      "right",
      "up",
      "forward",
      "scale",
      "atlas",
      "ortho",
      "flatDraw",
      "clipRange",
      "renderStyle",
      "guideAccent",
      "guideSupport",
      "supportIntensity",
      "gridWeight",
      "showBlockEdges",
      "liquidStarts",
      "liquidCounts",
      "liquidTimes",
      "liquidTick",
    ].map((x) => [x, gl.getUniformLocation(program, x)]),
  )),
    (gpuTex = gl.createTexture()));
  gl.bindTexture(gl.TEXTURE_2D, gpuTex);
  for (let [p, v] of [
    [gl.TEXTURE_MIN_FILTER, gl.NEAREST_MIPMAP_LINEAR],
    [gl.TEXTURE_MAG_FILTER, gl.NEAREST],
    [gl.TEXTURE_MAX_LEVEL, 5],
    [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE],
    [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE],
  ])
    gl.texParameteri(gl.TEXTURE_2D, p, v);
  gl.uniform1i(uni.atlas, 0);
  gl.enable(gl.DEPTH_TEST);
  gl.clearColor(13 / 255, 15 / 255, 14 / 255, 1);
  gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
}
bindRenderer();
canvas.addEventListener("webglcontextlost", (e) => {
  e.preventDefault();
  View100.lost = true;
  display11.losses++;
  meshRunning07 = false;
  meshReady07 = false;
  meshJob05++;
  $("renderInfo").textContent = "Recuperando visor…";
});
canvas.addEventListener("webglcontextrestored", () => {
  try {
    bindRenderer();
    View100.lost = false;
    display11.recoveries++;
    if (typeof resetFarmBuffers11 === "function") {
      farmBuffers11 = null;
      farmCache11 = [];
    }
    uploadedAtlas08 = null;
    gridBuffer08 = previewBuffer = null;
    gridKey08 = previewKey = "";
    chunks = [];
    if (world) {
      uploadAtlas();
      rebuild();
      requestPreview();
    }
    redraw = true;
  } catch (e) {
    notice(e.message, true);
  }
});
function buffer() {
  let vao = gl.createVertexArray(),
    buf = gl.createBuffer();
  gl.bindVertexArray(vao);
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  for (let [i, n, o] of [
    [0, 3, 0],
    [1, 2, 12],
    [2, 3, 20],
    [3, 1, 32],
  ]) {
    gl.enableVertexAttribArray(i);
    gl.vertexAttribPointer(i, n, gl.FLOAT, false, 36, o);
  }
  return { vao, buf, n: 0 };
}
// Compact GPU mesh vertices: xyz float32, uv normalized uint16, rgba normalized uint8.
function compactBuffer05() {
  let vao = gl.createVertexArray(),
    buf = gl.createBuffer();
  gl.bindVertexArray(vao);
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, quadIndex100);
  for (let [i, n, t, norm, o] of [
    [0, 3, gl.FLOAT, false, 0],
    [1, 2, gl.UNSIGNED_SHORT, true, 12],
    [2, 3, gl.UNSIGNED_BYTE, true, 16],
    [3, 1, gl.UNSIGNED_BYTE, true, 19],
  ]) {
    gl.enableVertexAttribArray(i);
    gl.vertexAttribPointer(i, n, t, norm, 20, o);
  }
  return { vao, buf, n: 0 };
}
function packMesh05(a) {
  let n = a.length / 9,
    b = new ArrayBuffer(n * 20),
    f = new Float32Array(b),
    u = new Uint16Array(b),
    c = new Uint8Array(b);
  for (let j = 0, i = 0; j < n; j++, i += 9) {
    let k = j * 5;
    f[k] = a[i];
    f[k + 1] = a[i + 1];
    f[k + 2] = a[i + 2];
    let q = j * 10 + 6;
    u[q] = Math.round(Math.max(0, Math.min(1, a[i + 3])) * 65535);
    u[q + 1] = Math.round(Math.max(0, Math.min(1, a[i + 4])) * 65535);
    let r = j * 20 + 16;
    for (let k = 0; k < 4; k++)
      c[r + k] = Math.round(Math.max(0, Math.min(1, a[i + 5 + k])) * 255);
  }
  return b;
}
let renderStyle094 = 1,
  contemplation094 = false;
let captureThumb = false;
let chunks = [],
  yaw = 0.72,
  pitch = -0.42,
  dist = 50,
  target = [0, 0, 0],
  ortho = false,
  quality = 1,
  hover = null,
  drag = null;
const CHUNK = 16;
let uploadedAtlas08 = null,
  uploadedTiles08 = -1;
function uploadAtlas() {
  if (uploadedAtlas08 === atlas && uploadedTiles08 === atlasNext) return;
  uploadedAtlas08 = atlas;
  uploadedTiles08 = atlasNext;
  gl.bindTexture(gl.TEXTURE_2D, gpuTex);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, atlas);
  gl.generateMipmap(gl.TEXTURE_2D);
  let a = [...fluidAtlas09.values()];
  for (let [k, prop] of [
    ["liquidStarts", "start"],
    ["liquidCounts", "count"],
    ["liquidTimes", "time"],
  ])
    gl.uniform4iv(
      uni[k],
      Array.from({ length: 4 }, (_, i) => a[i]?.[prop] || 0),
    );
  redraw = true;
}
async function prepareModels() {
  previewSerial++;
  previewKey = "";
  clearPreview();
  resetAtlas();
  models = [];
  for (let [i, p] of world.palette.entries()) {
    models.push(await buildState(p));
    if (i % 20 === 0) await new Promise((r) => setTimeout(r, 0));
  }
  uploadAtlas();
}
function basis() {
  let f = [
      Math.sin(yaw) * Math.cos(pitch),
      Math.sin(pitch),
      Math.cos(yaw) * Math.cos(pitch),
    ],
    r = norm(cross(f, [0, 1, 0])),
    u = cross(r, f);
  return { f, r, u, e: sub(target, mul(f, dist)) };
}
function resetCamera() {
  let [w, h, d] = world.size;
  target = [w / 2, h / 2, d / 2];
  dist = Math.max(w, h, d) * 1.47;
  yaw = 0.72;
  pitch = -0.42;
  ortho = false;
  redraw = true;
}
function viewPreset(v) {
  ortho = v !== "perspective";
  if (v === "perspective") {
    yaw = 0.72;
    pitch = -0.42;
  } else if (v === "west") {
    yaw = -Math.PI / 2;
    pitch = 0;
  } else if (v === "top") {
    yaw = Math.PI;
    pitch = -Math.PI / 2 + 0.00001;
  } else if (v === "front") {
    yaw = 0;
    pitch = 0;
  } else if (v === "side") {
    yaw = Math.PI / 2;
    pitch = 0;
  } else if (v === "back") {
    yaw = Math.PI;
    pitch = 0;
  } else if (v === "bottom") {
    yaw = 0;
    pitch = Math.PI / 2 - 0.00001;
  }
  redraw = true;
}
function viewScale() {
  let w = canvas.clientWidth || 1,
    h = canvas.clientHeight || 1,
    k = ortho ? 1 / (dist * Math.tan(Math.PI / 6)) : 1 / Math.tan(Math.PI / 6);
  return [(k * h) / w, k];
}
function projectPoint(p) {
  let { e, r, u, f } = basis(),
    d = sub(p, e),
    z = dot(d, f),
    [sx, sy] = viewScale();
  if (z <= 0.01 && !ortho) return null;
  return [
    (((dot(d, r) * sx) / (ortho ? 1 : z) + 1) * canvas.clientWidth) / 2,
    ((1 - (dot(d, u) * sy) / (ortho ? 1 : z)) * canvas.clientHeight) / 2,
  ];
}
function isVisible(id, y) {
  if (
    !id ||
    !models[id]?.faces.length ||
    (mode === "edit" && hidden.has(world.palette[id].Name))
  )
    return false;
  let lo = Number($("low").value),
    hi = Number($("high").value);
  if (mode === "guide") {
    let [lo, hi] = guideLayerRange098(
      layer,
      world.size[1],
      guideSlice098,
      !!guideBuilding09 && guideView09 !== "isolated",
    );
    return y >= lo && y <= hi;
  }
  return y >= lo && y <= hi;
}
function clearChunks() {
  display11.droppedSectors += chunks.length;
  for (let c of chunks)
    for (let b of [c.solid, c.trans]) {
      gl.deleteBuffer(b.buf);
      gl.deleteVertexArray(b.vao);
    }
  chunks = [];
  meshBytes05 = 0;
}
let meshJob05 = 0,
  meshDone05 = Promise.resolve(),
  meshBytes05 = 0;
let meshFailure11 = false,
  meshReady07 = false,
  meshRunning07 = false,
  dirty07 = new Set(),
  sectorCounts07 = new Map(),
  lastMesh07 = { full: true, sectors: 0 };
const sectorKey07 = (x, y, z) => [x, y, z].join(",");
function releaseSector07(c) {
  display11.droppedSectors++;
  for (let b of [c.solid, c.trans]) {
    gl.deleteBuffer(b.buf);
    gl.deleteVertexArray(b.vao);
  }
}
function runMesh07(keys = null) {
  let job = ++meshJob05;
  meshRunning07 = true;
  meshFailure11 = false;
  meshDone05 = buildMeshes05(job, keys)
    .catch((e) => {
      if (job !== meshJob05) return;
      meshFailure11 = true;
      meshReady07 = false;
      console.error(e);
      $("renderInfo").textContent = "Error de malla: " + e.message;
    })
    .finally(() => {
      if (job !== meshJob05) return;
      meshRunning07 = false;
      redraw = true;
      if (dirty07.size && meshReady07) {
        let next = new Set(dirty07);
        dirty07.clear();
        runMesh07(next);
      }
    });
  return meshDone05;
}
const aoNeighbors08 = Array.from({ length: 27 }, (_, i) => [
  (i % 3) - 1,
  (Math.floor(i / 3) % 3) - 1,
  Math.floor(i / 9) - 1,
]);
function dirtyMesh07(edits) {
  if (!world) return;
  for (let [i] of edits) {
    let p = coords(i);
    for (let delta of aoNeighbors08) {
      let q = p.map((v, k) => v + delta[k]);
      if (index(...q) < 0) continue;
      dirty07.add(sectorKey07(...q.map((v) => Math.floor(v / CHUNK) * CHUNK)));
    }
  }
  if (meshRunning07) return;
  if (!meshReady07) {
    rebuild();
    return;
  }
  let keys = new Set(dirty07);
  dirty07.clear();
  if (keys.size) runMesh07(keys);
}
let lastGuide100 = null;
function rebuild() {
  const old = lastGuide100;
  lastGuide100 =
    mode === "guide" && world
      ? {
          grid: world.grid,
          layer,
          sig: [
            guideBuilding09?.id,
            guideView09,
            guideSlice098,
            renderStyle094,
            guideSupportActive097(),
            guideColor096(),
            guideIntensity096(),
          ].join("/"),
        }
      : null;
  if (
    old &&
    lastGuide100 &&
    old.grid === world.grid &&
    old.layer !== layer &&
    old.sig === lastGuide100.sig &&
    meshReady07 &&
    !meshRunning07
  ) {
    // Only bands whose visible neighbours or active-layer highlighting changed need tessellation.
    const keys = new Set(dirty07),
      [w, h, d] = world.size,
      Y = new Set();
    const band = (low, high) => {
      for (
        let y = Math.floor(Math.max(0, low) / CHUNK) * CHUNK;
        y <= Math.min(h - 1, high);
        y += CHUNK
      )
        Y.add(y);
    };
    if (guideSlice098 || (guideBuilding09 && guideView09 !== "isolated")) {
      for (let y of [old.layer, layer]) band(y - 2, y + 1);
    } else band(Math.min(old.layer, layer) - 1, Math.max(old.layer, layer) + 1);
    for (let y of Y)
      for (let x = 0; x < w; x += CHUNK)
        for (let z = 0; z < d; z += CHUNK) keys.add(sectorKey07(x, y, z));
    dirty07.clear();
    return runMesh07(keys);
  }
  meshReady07 = false;
  dirty07.clear();
  return runMesh07();
}
async function buildMeshes05(job, keys = null) {
  if (!world || !models.length) return;
  await new Promise((r) => setTimeout(r, 0));
  if (job !== meshJob05) return;
  if (!keys) {
    clearChunks();
    sectorCounts07.clear();
    meshBytes05 = 0;
  }
  let wld = world,
    [w, h, d] = wld.size,
    grid =
      mode === "edit" && View100.mask?.source === world.grid
        ? View100.mask.grid
        : guideMeshGrid098(),
    plane = w * d,
    visible = 0,
    done = 0,
    total = Math.ceil(w / CHUNK) * Math.ceil(h / CHUNK) * Math.ceil(d / CHUNK),
    max = atlasSize / tile,
    [lo, hi] =
      mode === "guide"
        ? guideLayerRange098(
            layer,
            h,
            guideSlice098,
            !!guideBuilding09 && guideView09 !== "isolated",
          )
        : [+$("low").value, +$("high").value],
    guide = mode === "guide",
    mark = massPreview05,
    opaq = models.map((m) => !!m?.opaque),
    shown = models.map(
      (m, i) =>
        !!m?.faces.length &&
        !(mode === "edit" && hidden.has(wld.palette[i].Name)),
    ),
    budget = 256 * 1024 * 1024;
  let truncated = false,
    last = performance.now(),
    layerAccent096 = guideColorRGB096(),
    layerIntensity096 = guideIntensity096(),
    supportActive097 = guideSupportActive097(),
    occupiedIds097 = supportActive097 ? guideOccupiedIds097(wld) : null;
  const vis = (id, y) => y >= lo && y <= hi && shown[id];
  const occupied = (x, y, z) => {
    if (x < xl || x > xr || z < zl || z > zr || y < lo || y > hi) return 0;
    let id = grid[x + w * z + plane * y];
    return shown[id] && opaq[id] ? 1 : 0;
  };
  const box = View100.bounds(wld, lo, hi),
    [xl, , zl, xr, , zr] = box;
  const plan = Kernel.meshPlan(
    shown,
    (!guide || (!guideSlice098 && !guideBuilding09)) &&
      !mark &&
      renderStyle094 !== 0,
  );
  let locations = [];
  if (keys) {
    locations = [...keys].map((k) => k.split(",").map(Number));
    total = locations.length;
  } else
    for (let cy = Math.floor(hi / CHUNK) * CHUNK; cy + CHUNK > lo; cy -= CHUNK)
      for (let cz = 0; cz < d; cz += CHUNK)
        for (let cx = 0; cx < w; cx += CHUNK) locations.push([cx, cy, cz]);
  outer: for (let [cx, cy, cz] of locations) {
    if (job !== meshJob05 || world !== wld) return;
    let key = sectorKey07(cx, cy, cz),
      sectorVisible = 0,
      solid = [],
      trans = [];
    let fast =
      plan &&
      (!guide || cy + CHUNK <= layer) &&
      cy <= hi &&
      cy + CHUNK > lo &&
      cx <= xr &&
      cz <= zr &&
      cx + 16 > xl &&
      cz + 16 > zl;
    if (fast && blockSelection08()) {
      // Selected chunks keep individualized tints. Other sectors remain merged.
      for (
        let yy = Math.max(cy, lo);
        fast && yy < Math.min(cy + 16, hi + 1);
        yy++
      )
        for (
          let zz = Math.max(cz, zl);
          fast && zz <= Math.min(cz + 15, zr);
          zz++
        )
          for (let xx = Math.max(cx, xl); xx <= Math.min(cx + 15, xr); xx++)
            if (blockSet08.has(xx + zz * w + yy * plane)) {
              fast = false;
              break;
            }
    }
    let hasOther = true;
    if (fast) {
      sectorVisible = Kernel.sector(plan, grid, box, cx, cy, cz, w, d, solid);
      hasOther = sectorVisible !== plan.visible;
      visible += sectorVisible;
    }
    if (hasOther && cy <= hi && cy + CHUNK > lo)
      for (let y = Math.max(cy, lo); y < Math.min(h, cy + CHUNK, hi + 1); y++)
        for (let z = Math.max(cz, zl); z < Math.min(zr + 1, cz + CHUNK); z++)
          for (
            let x = Math.max(cx, xl);
            x < Math.min(xr + 1, cx + CHUNK);
            x++
          ) {
            let i = x + w * z + plane * y,
              id = grid[i];
            if (!shown[id] || (fast && plan.flags[id] === 7)) continue;
            visible++;
            sectorVisible++;
            let m = models[id],
              n0 = x > xl ? grid[i - 1] : 0,
              n1 = x < xr ? grid[i + 1] : 0,
              n2 = y > lo ? grid[i - plane] : 0,
              n3 = y < hi ? grid[i + plane] : 0,
              n4 = z > zl ? grid[i - w] : 0,
              n5 = z < zr ? grid[i + w] : 0;
            if (
              m.opaque &&
              shown[n0] &&
              opaq[n0] &&
              shown[n1] &&
              opaq[n1] &&
              shown[n2] &&
              opaq[n2] &&
              shown[n3] &&
              opaq[n3] &&
              shown[n4] &&
              opaq[n4] &&
              shown[n5] &&
              opaq[n5]
            )
              continue;
            let marked096 =
              guide &&
              typeof guideMarks096 !== "undefined" &&
              (guideMarks096.has(i) ||
                View100.guideBuilt.has(i) ||
                (View100.isGuideTarget(i) &&
                  View100.guideMaterials.has(wld.palette[id].Name))) &&
              y === layer;
            let supported097 =
              supportActive097 &&
              y === layer &&
              (!guideBuilding09 || guideGrid09[i]) &&
              guideHasBelow097(wld, i, y, occupiedIds097);
            let tint = mark && mark.mask[i],
              selected =
                typeof selectedBlock08 !== "undefined" && selectedBlock08(i);
            for (let f of m.faces) {
              if (f.dir) {
                let [a, b, c] = f.dir,
                  ni =
                    a < 0
                      ? n0
                      : a > 0
                        ? n1
                        : b < 0
                          ? n2
                          : b > 0
                            ? n3
                            : c < 0
                              ? n4
                              : n5;
                if (
                  vis(ni, y + b) &&
                  (opaq[ni] ||
                    (m.translucent &&
                      models[ni]?.translucent &&
                      wld.palette[ni]?.Name === wld.palette[id].Name &&
                      m.faces.length === 6 &&
                      models[ni].faces.length === 6 &&
                      !/pane|stairs|slab|door|trapdoor|fence|wall/.test(
                        wld.palette[id].Name,
                      )) ||
                    (m.fluid && models[ni]?.fluid === m.fluid))
                )
                  continue;
              }
              let tx = (f.t % max) * tile,
                ty = Math.floor(f.t / max) * tile,
                out = m.translucent ? trans : solid,
                c = f.c;
              if (renderStyle094 === 2) {
                let gray = (Math.max(...c) + Math.min(...c)) * 0.5;
                c = [gray, gray, gray];
              }
              if (tint) c = [c[0] * 0.3 + 0.7, c[1] * 0.3, c[2] * 0.3];
              else if (selected)
                c = c.map((v, i) => v * 0.45 + accentRGB09[i] * 0.56);
              else if (
                guide &&
                guideBuilding09 &&
                guideView09 === "context" &&
                !guideGrid09[i]
              )
                c = c.map((v) => v * 0.34);
              else if (
                guide &&
                y === layer &&
                (!guideBuilding09 || guideGrid09[i]) &&
                (guideView09 !== "full" ||
                  guideSupportStyle098() ||
                  guideSlice098)
              )
                c = c.map(
                  (v, i) =>
                    v * (1 - layerIntensity096) +
                    layerAccent096[i] * layerIntensity096,
                );
              if (guide && y === layer && View100.isGuideTarget(i)) {
                if (
                  View100.guideMaterials.size &&
                  !View100.guideMaterials.has(wld.palette[id].Name)
                )
                  c = c.map((v) => v * 0.26);
                if (View100.guideBuilt.has(i)) c = c.map((v) => v * 0.42);
              }
              if (guide && guideSlice098 && y === layer - 1)
                c = c.map((v) => v * 0.48);
              for (let k = 0; k < 4; k++) {
                let p = f.ps[k],
                  u = f.uv[k],
                  shade = 1;
                if (m.fluid && p[1] > 0) {
                  let sum = 0,
                    n = 0,
                    full = false;
                  for (let dx of p[0] < 0.5 ? [-1, 0] : [0, 1])
                    for (let dz of p[2] < 0.5 ? [-1, 0] : [0, 1]) {
                      let X = x + dx,
                        Z = z + dz;
                      if (X < 0 || X >= w || Z < 0 || Z >= d) continue;
                      let ii = X + w * Z + plane * y,
                        mm = models[grid[ii]];
                      if (mm?.fluid === m.fluid) {
                        if (
                          y + 1 < h &&
                          models[grid[ii + plane]]?.fluid === m.fluid
                        )
                          full = true;
                        sum += mm.fluidHeight;
                        n++;
                      }
                    }
                  p = [p[0], full ? 1 : n ? sum / n : p[1], p[2]];
                }
                if (m.opaque && f.dir && !tint && !selected) {
                  let [dx, dy, dz] = f.dir,
                    X = x + dx,
                    Y = y + dy,
                    Z = z + dz,
                    ux = p[0] < 0.5 ? -1 : 1,
                    uy = p[1] < 0.5 ? -1 : 1,
                    uz = p[2] < 0.5 ? -1 : 1,
                    s1,
                    s2,
                    corner;
                  if (dx) {
                    s1 = occupied(X, Y + uy, Z);
                    s2 = occupied(X, Y, Z + uz);
                    corner = occupied(X, Y + uy, Z + uz);
                  } else if (dy) {
                    s1 = occupied(X + ux, Y, Z);
                    s2 = occupied(X, Y, Z + uz);
                    corner = occupied(X + ux, Y, Z + uz);
                  } else {
                    s1 = occupied(X + ux, Y, Z);
                    s2 = occupied(X, Y + uy, Z);
                    corner = occupied(X + ux, Y + uy, Z);
                  }
                  shade =
                    1 -
                    (renderStyle094 === 0 ? 0.095 : 0.045) *
                      (s1 && s2 ? 3 : s1 + s2 + corner);
                }
                out.push(
                  x + p[0],
                  y + p[1],
                  z + p[2],
                  (tx + 0.5 + (u[0] / 16) * (tile - 1)) / atlasSize,
                  (ty + 0.5 + (u[1] / 16) * (tile - 1)) / atlasSize,
                  c[0] * shade,
                  c[1] * shade,
                  c[2] * shade,
                  guideAlpha097(m.translucent, marked096, supported097),
                );
              }
            }
          }
    if (keys) {
      let old = chunks.findIndex((c) => c.key === key);
      if (old >= 0) {
        let c = chunks[old];
        releaseSector07(c);
        meshBytes05 -= c.bytes;
        chunks.splice(old, 1);
      }
    }
    sectorCounts07.set(key, sectorVisible);
    if (solid.length || trans.length) {
      let bytes = ((solid.length + trans.length) / 9) * 20;
      if (meshBytes05 + bytes > budget) {
        truncated = true;
        break outer;
      }
      indexQuads100(Math.max(solid.length, trans.length) / 36);
      let ch = {
        key,
        bytes,
        center: [cx + 8, cy + 8, cz + 8],
        solid: compactBuffer05(),
        trans: compactBuffer05(),
      };
      for (let [arr, b] of [
        [solid, ch.solid],
        [trans, ch.trans],
      ]) {
        gl.bindBuffer(gl.ARRAY_BUFFER, b.buf);
        gl.bufferData(gl.ARRAY_BUFFER, packMesh05(arr), gl.STATIC_DRAW);
        b.n = arr.length / 6; // six indices for every four vertices (9 floats per vertex)
      }
      display11.newSectors++;
      chunks.push(ch);
      meshBytes05 += bytes;
    }
    done++;
    if (performance.now() - last > 12) {
      $("renderInfo").textContent =
        "Preparando 3D · " + Math.round((done / total) * 100) + "%";
      await new Promise((r) => setTimeout(r, 0));
      last = performance.now();
    }
  }
  if (job !== meshJob05 || world !== wld) return;
  meshReady07 = !truncated;
  lastMesh07 = { full: !keys, sectors: done };
  Kernel.stats[keys ? "incremental" : "full"] += done;
  visible = [...sectorCounts07.values()].reduce((a, b) => a + b, 0);
  $("renderInfo").textContent = truncated
    ? "Vista parcial (límite 256 MB de malla) · oculta materiales o reduce capas"
    : fmt(visible) + " visibles · " + chunks.length + " sectores";
  redraw = true;
  drawPlan();
}
function drawLines() {
  let w = canvas.clientWidth,
    h = canvas.clientHeight,
    ratio = Math.min(devicePixelRatio, quality);
  if (
    overlay.width !== Math.round(w * ratio) ||
    overlay.height !== Math.round(h * ratio)
  ) {
    overlay.width = Math.round(w * ratio);
    overlay.height = Math.round(h * ratio);
  }
  let c = overlay.getContext("2d");
  c.setTransform(ratio, 0, 0, ratio, 0, 0);
  c.clearRect(0, 0, w, h);
  if (!world || contemplation094) return;
  let [W, H, D] = world.size;
  function line(a, b, color, width = 1) {
    a = projectPoint(a);
    b = projectPoint(b);
    if (!a || !b) return;
    c.strokeStyle = color;
    c.lineWidth = width;
    c.beginPath();
    c.moveTo(...a);
    c.lineTo(...b);
    c.stroke();
  }
  function outline(a, b, col, width = 1.5) {
    for (let i = 0; i < 8; i++)
      for (let j of [1, 2, 4])
        if (!(i & j)) {
          let p = Array.from({ length: 3 }, (_, k) =>
              i & (1 << k) ? b[k] : a[k],
            ),
            q = Array.from({ length: 3 }, (_, k) =>
              (i | j) & (1 << k) ? b[k] : a[k],
            );
          line(p, q, col, width);
        }
  }
  if (mode === "edit" && massPreview05)
    outline(
      massPreview05.bounds[0],
      massPreview05.bounds[1].map((v) => v + 1),
      "#ff6b6b",
    );
  if (mode === "edit" && previewReady)
    for (let p of previewCollision.slice(0, renderStyle094 === 0 ? 200 : 12))
      outline(
        p,
        p.map((v) => v + 1),
        "#eab25a",
      );
  if (
    typeof displayBorder11 === "function" &&
    displayBorder11() &&
    !(
      mode === "edit" &&
      bounds11.show === "selection" &&
      (selection || regionDrag07 || blockSelection08() || tool === "select")
    )
  ) {
    c.save();
    c.globalAlpha = bounds11.opacity / 100;
    if (mode === "guide")
      outline(
        guideBounds09
          ? [guideBounds09[0][0], layer, guideBounds09[0][2]]
          : [0, layer, 0],
        guideBounds09
          ? [guideBounds09[1][0] + 1, layer + 1, guideBounds09[1][2] + 1]
          : [W, layer + 1, D],
        guideColor096(),
        bounds11.width,
      );
    else {
      if (selection || regionDrag07 || blockSelection08()) {
        c.setLineDash([5, 5]);
        c.globalAlpha *= 0.55;
      }
      const a = View100.bounds(world, +$("low").value, +$("high").value);
      outline(
        a.slice(0, 3),
        a.slice(3).map((n) => n + 1),
        appearance09.color,
        bounds11.width,
      );
    }
    c.restore();
  }
  if (mode === "edit" && selection) {
    outline(
      selection[0],
      selection[1].map((v, i) => v + 1),
      appearance09.color,
    );
  }
  if (
    mode === "edit" &&
    hover &&
    (!previewReady || ["select", "erase", "eraseBox"].includes(tool))
  ) {
    let p =
      tool === "place" ||
      tool === "line" ||
      tool === "fill" ||
      tool === "generator" ||
      tool === "piece"
        ? hover.place
        : hover.hit;
    if (p) {
      let a = p,
        b = p;
      if (first && ["line", "fill", "select", "eraseBox"].includes(tool)) {
        a = p.map((v, i) => Math.min(v, first[i]));
        b = p.map((v, i) => Math.max(v, first[i]));
      }
      if (tool === "eraseBox" && !first) {
        let n = Number($("brushSize").value) || 3;
        b = p.map((v) => v + n - 1);
      }
      if (tool === "generator" && generated) {
        b = p.map((v, i) => v + generated.size[i] - 1);
        if (shapePreview121) {
          if (shapePreview121.outside)
            outline(
              a,
              b.map((v) => v + 1),
              "#e97179",
              1.35,
            );
          if (!shapePreview121.valid) return;
          a = a.map((v) => Math.max(v, 0));
          b = b.map((v, i) => Math.min(v, world.size[i] - 1));
        }
      }
      if (tool === "piece" && selectedPiece)
        b = p.map((v, i) => v + selectedPiece.size[i] - 1);
      outline(
        a,
        b.map((v) => v + 1),
        tool.startsWith("erase") ? "#ff7777" : appearance09.color,
      );
    }
  }
}
// Cull whole sectors outside the camera frustum, without touching world data or mesh buffers.
function visibleChunks051(list, e, f, r, u, scale, orth) {
  const [sx, sy] = scale,
    rad = (Math.sqrt(3) * CHUNK) / 2 + 2,
    rx = rad * Math.hypot(1, sx),
    ry = rad * Math.hypot(1, sy),
    out = [];
  for (const c of list) {
    const v = sub(c.center, e),
      z = dot(v, f),
      x = dot(v, r),
      y = dot(v, u);
    if (orth) {
      if (Math.abs(x) > 1 / sx + rad || Math.abs(y) > 1 / sy + rad) continue;
    } else {
      if (
        z < 0.04 - rad ||
        Math.abs(x) * sx - z > rx ||
        Math.abs(y) * sy - z > ry
      )
        continue;
    }
    out.push({ chunk: c, z });
  }
  return out.sort((a, b) => a.z - b.z);
}
let cameraMotionUntil051 = 0,
  adaptive051 = false,
  visibleCount051 = 0;
function markCameraMotion051() {
  cameraMotionUntil051 = performance.now() + 180;
  redraw = true;
}
// A camera-only move does not need to clone and rewrite millions of blocks in IndexedDB.
function rememberCamera051() {
  if (project && world && typeof rememberTab === "function") {
    project.camera = { yaw, pitch, dist, target: [...target] };
    rememberTab();
  }
}
function zoomCamera051(ev) {
  const rect = canvas.getBoundingClientRect();
  if (!rect.width || !rect.height) return;
  const nx = ((ev.clientX - rect.left) / rect.width) * 2 - 1,
    ny = 1 - ((ev.clientY - rect.top) / rect.height) * 2,
    { e, f, r, u } = basis(),
    [sx, sy] = viewScale(),
    delta =
      ev.deltaY *
      (ev.deltaMode === 1 ? 16 : ev.deltaMode === 2 ? rect.height : 1),
    factor = Math.exp(Math.max(-0.65, Math.min(0.65, delta * 0.0015))),
    maxD = Math.max(4000, Math.max(...world.size) * 4);
  if (ortho) {
    const next = Math.max(0.5, Math.min(maxD, dist * factor)),
      k = 1 - next / dist;
    target = add(target, add(mul(r, (nx / sx) * k), mul(u, (ny / sy) * k)));
    dist = next;
  } else {
    const h = pick(ev)?.hit;
    let depth = h
      ? dot(
          sub(
            h.map((v) => v + 0.5),
            e,
          ),
          f,
        )
      : dist;
    if (!Number.isFinite(depth) || depth < 0.5) depth = dist;
    depth = Math.max(0.5, Math.min(maxD, depth));
    const next = Math.max(0.5, Math.min(maxD, depth * factor)),
      travel = depth - next;
    const ray = add(f, add(mul(r, nx / sx), mul(u, ny / sy)));
    const eye = add(e, mul(ray, travel));
    target = add(eye, mul(f, next));
    dist = next;
  }
  hover = null;
  requestPreview();
  markCameraMotion051();
  rememberCamera051();
}
// Focusing on a hovered block is optional; F and Centrar still restore the overview.
function focusHovered051() {
  if (!hover?.hit && !hover?.place) return false;
  const p = (hover.hit || hover.place).map((v) => v + 0.5);
  target = p;
  dist = Math.max(3, Math.min(dist, 18));
  redraw = true;
  rememberCamera051();
  return true;
}
const display11 = {
  resizes: 0,
  gpuWaits: 0,
  meshWaits: 0,
  losses: 0,
  recoveries: 0,
  withoutVisibleSectors: 0,
  newSectors: 0,
  droppedSectors: 0,
  emptyFrames: 0,
  fpsWaits: 0,
};
let lastFluidTick09 = -1;
function frame() {
  if (document.hidden || View100.lost || !world || $("studio").hidden) return;
  let now = performance.now();
  let tick = Math.floor(now / 150);
  if (
    world &&
    View100.fluids &&
    fluidAtlas09.size &&
    tick !== lastFluidTick09 &&
    !$("studio").hidden &&
    ["minecraft:water", "minecraft:lava", "minecraft:bubble_column"].some(
      (n) => world.counts?.has(n) && !hidden.has(n),
    )
  ) {
    lastFluidTick09 = tick;
    redraw = true;
  }
  let moving =
      !!(drag && (drag.rotate || drag.pan)) ||
      performance.now() < cameraMotionUntil051,
    adaptive = !!(world && world.grid.length > 2000000 && moving);
  if (adaptive !== adaptive051) {
    adaptive051 = adaptive;
    redraw = true;
  }
  let ratio = Math.min(
      devicePixelRatio,
      quality,
      View100.scale,
      Math.sqrt(
        3800000 / Math.max(1, canvas.clientWidth * canvas.clientHeight),
      ),
      adaptive ? (renderStyle094 === 0 ? 0.75 : 0.9) : Infinity,
    ),
    w = Math.max(1, Math.round(canvas.clientWidth * ratio)),
    h = Math.max(1, Math.round(canvas.clientHeight * ratio));
  // A width/height assignment discards the canvas, even if the GPU or FPS
  // gate subsequently defers the frame. Do not resize until ready to submit.
  const resize = canvas.width !== w || canvas.height !== h;
  if (meshFailure11) return;
  if (meshRunning07) {
    display11.meshWaits++;
    return;
  } // completion wakes us
  if (resize) needsDraw = true;
  if (redraw && world && !$("studio").hidden) {
    if (now - View100.last < 1000 / View100.fps - 0.8) {
      display11.fpsWaits++;
      wakeFrame();
      return;
    }
    if (!readyForGPU100()) {
      display11.gpuWaits++;
      wakeFrame();
      return;
    }
    if (resize) {
      if (canvas.width !== w) canvas.width = w;
      if (canvas.height !== h) canvas.height = h;
      display11.resizes++;
    }
    View100.last = now;
    Kernel.stats.frames++;
    redraw = false;
    if (typeof compassUpdate === "function") compassUpdate();
    let { f, r, u, e } = basis();
    gl.viewport(0, 0, w, h);
    let bg =
      renderStyle094 === 2
        ? [0.2, 0.225, 0.235]
        : renderStyle094 === 0
          ? [0.055, 0.065, 0.07]
          : [0.075, 0.09, 0.1];
    gl.clearColor(...bg, 1);
    gl.uniform1i(uni.flatDraw, 0);
    gl.uniform1i(uni.renderStyle, renderStyle094);
    gl.uniform3fv(uni.guideAccent, guideColorRGB096());
    gl.uniform3fv(uni.guideSupport, guideSupportRGB097());
    gl.uniform1f(uni.supportIntensity, guideSupportIntensity097());
    gl.uniform1f(uni.gridWeight, guidePrefs096.edge);
    gl.uniform1i(uni.showBlockEdges, contemplation094 ? 0 : 1);
    let [W, H, D] = world.size,
      range = [0, 0];
    for (let k = 0; k < 3; k++) {
      let a = -e[k] * f[k],
        b = ([W, H, D][k] - e[k]) * f[k];
      range[0] += Math.min(a, b);
      range[1] += Math.max(a, b);
    }
    let near = ortho ? range[0] - 4 : Math.max(0.04, range[0] * 0.75),
      far = Math.max(near + 10, range[1] + 16);
    gl.uniform2f(uni.clipRange, near, far);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.uniform3fv(uni.eye, e);
    gl.uniform3fv(uni.right, r);
    gl.uniform3fv(uni.up, u);
    gl.uniform3fv(uni.forward, f);
    let sc = viewScale(),
      visible = visibleChunks051(chunks, e, f, r, u, sc, ortho);
    visibleCount051 = visible.length;
    if (!visible.length) {
      display11.withoutVisibleSectors++;
      if (!chunks.length) display11.emptyFrames++;
    }
    Kernel.stats.calls += visible.reduce(
      (n, c) => n + !!c.chunk.solid.n + !!c.chunk.trans.n,
      0,
    );
    gl.uniform2fv(uni.scale, sc);
    gl.uniform1i(uni.ortho, ortho ? 1 : 0);
    gl.uniform1i(uni.liquidTick, Math.floor(performance.now() / 50));
    gl.disable(gl.BLEND);
    gl.depthMask(true);
    for (let { chunk: c } of visible) {
      if (!c.solid.n) continue;
      gl.bindVertexArray(c.solid.vao);
      gl.drawElements(gl.TRIANGLES, c.solid.n, gl.UNSIGNED_INT, 0);
    }
    gl.enable(gl.BLEND);
    gl.depthMask(false);
    for (let { chunk: c } of visible
      .filter((v) => v.chunk.trans.n)
      .sort((a, b) => b.z - a.z)) {
      gl.bindVertexArray(c.trans.vao);
      gl.drawElements(gl.TRIANGLES, c.trans.n, gl.UNSIGNED_INT, 0);
    }
    if (!contemplation094) {
      gl.uniform1i(uni.showBlockEdges, 0);
      drawPreview();
      drawGrid08();
    }
    gl.depthMask(true);
    if (typeof drawFarm11 === "function") drawFarm11();
    drawLines();
    meter100.frame();
    if (View100.profile === "light" || meshBytes05 > 24 * 1024 * 1024)
      pendingGPU100 = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    if (typeof captureView09 === "function") captureView09();
    if (
      project &&
      world &&
      mode === "edit" &&
      meshReady07 &&
      !meshRunning07 &&
      (!project.thumb || captureThumb)
    ) {
      let tc = document.createElement("canvas");
      tc.width = 560;
      tc.height = 350;
      let ctx = tc.getContext("2d");
      ctx.fillStyle = "#0d0f0e";
      ctx.fillRect(0, 0, 560, 350);
      let factor = Math.min(560 / w, 350 / h),
        tw = w * factor,
        th = h * factor;
      ctx.drawImage(canvas, (560 - tw) / 2, (350 - th) / 2, tw, th);
      project.thumb = tc.toDataURL("image/png");
      captureThumb = false;
    }
  }
  if (moving) wakeFrame();
  else if (View100.fluids && fluidAtlas09.size)
    frameTimer = setTimeout(wakeFrame, 150);
}
let frameID = 0,
  frameTimer = 0,
  needsDraw = true;
function wakeFrame() {
  if (frameID || document.hidden || View100.lost) return;
  clearTimeout(frameTimer);
  frameID = requestAnimationFrame(() => {
    frameID = 0;
    frame();
  });
}
Object.defineProperty(window, "redraw", {
  configurable: true,
  get: () => needsDraw,
  set: (v) => {
    needsDraw = v;
    if (v) wakeFrame();
  },
});
new ResizeObserver(() => (redraw = true)).observe(canvas);
document.addEventListener("visibilitychange", () => {
  if (!document.hidden) {
    View100.last = 0;
    redraw = true;
  } else {
    clearTimeout(frameTimer);
    cancelAnimationFrame(frameID);
    frameID = 0;
  }
});
wakeFrame();
function pick(
  ev,
  original = null,
  markLayer = false,
  allowOverhang = tool === "generator" &&
    mode === "edit" &&
    !markLayer &&
    !ev.ctrlKey &&
    !regionJob12 &&
    !farmView11.armed,
) {
  if (!world) return null;
  let rect = canvas.getBoundingClientRect(),
    nx = ((ev.clientX - rect.left) / rect.width) * 2 - 1,
    ny = 1 - ((ev.clientY - rect.top) / rect.height) * 2,
    { e, f, r, u } = basis(),
    [sx, sy] = viewScale(),
    o = ortho ? add(e, add(mul(r, nx / sx), mul(u, ny / sy))) : e,
    d = ortho ? f : norm(add(f, add(mul(r, nx / sx), mul(u, ny / sy))));
  // Only the shape tool may start off-grid. Keep the original minimum corner.
  const floorOutside = () => {
    if (!allowOverhang || !generated || Math.abs(d[1]) < 1e-8) return null;
    const t = -o[1] / d[1];
    if (t < 0) return null;
    const q = add(o, mul(d, t)).map(Math.floor);
    q[1] = 0;
    return q.every((v, k) => v < world.size[k] && v + generated.size[k] > 0)
      ? { hit: null, place: q }
      : null;
  };
  let lo = 0,
    entry = -1,
    hi = 1e5;
  for (let k = 0; k < 3; k++) {
    if (Math.abs(d[k]) < 1e-8) {
      if (o[k] < 0 || o[k] >= world.size[k]) return floorOutside();
      continue;
    }
    let a = -o[k] / d[k],
      b = (world.size[k] - o[k]) / d[k];
    if (Math.min(a, b) > lo) {
      lo = Math.min(a, b);
      entry = k;
    }
    hi = Math.min(hi, Math.max(a, b));
  }
  if (hi < lo) return floorOutside();
  let p = add(o, mul(d, lo + 0.00001)).map(Math.floor),
    prev = null,
    t = lo;
  for (
    let n = 0;
    n < world.size.reduce((a, b) => a + b, 0) + 5 && t <= hi;
    n++
  ) {
    let i = index(...p);
    if (i < 0) break;
    if (
      (!markLayer || p[1] === layer) &&
      View100.inside(p) &&
      (mode !== "edit" || !View100.mask || View100.mask.grid[i]) &&
      isVisible(
        original?.get(i)?.[1] ?? guidePickId098(i, p[1], markLayer),
        p[1],
      )
    ) {
      if (!prev && allowOverhang && entry >= 0) {
        prev = p.slice();
        prev[entry] -= Math.sign(d[entry]);
      }
      return { hit: p.slice(), place: prev };
    }
    prev = p.slice();
    let times = p.map((v, k) =>
      Math.abs(d[k]) < 1e-9 ? Infinity : ((d[k] > 0 ? v + 1 : v) - o[k]) / d[k],
    );
    let k = times.indexOf(Math.min(...times));
    t = times[k];
    p[k] += Math.sign(d[k]);
  }
  let t0 = -o[1] / d[1];
  if (t0 >= 0) {
    let q = add(o, mul(d, t0)).map(Math.floor);
    q[1] = 0;
    if (index(...q) >= 0) return { hit: null, place: q };
  }
  return floorOutside();
}
let spaceHeld = false;
function keyboardField() {
  return (
    ["INPUT", "TEXTAREA", "SELECT"].includes(document.activeElement?.tagName) ||
    $("dialog").open
  );
}
document.addEventListener("keydown", (e) => {
  if (typeof controls09 !== "undefined") return;
  if (
    e.code === "KeyG" &&
    !e.ctrlKey &&
    !e.altKey &&
    !e.metaKey &&
    !keyboardField() &&
    world &&
    !$("studio").hidden
  ) {
    if (focusHovered051()) e.preventDefault();
  }
  if (e.code === "Space" && !keyboardField() && world && !$("studio").hidden) {
    e.preventDefault();
    spaceHeld = true;
  }
});
document.addEventListener("keyup", (e) => {
  if (typeof controls09 === "undefined" && e.code === "Space")
    spaceHeld = false;
});
window.addEventListener("blur", () => {
  spaceHeld = false;
  drag = null;
  hover = null;
  requestPreview();
});
canvas.oncontextmenu = (e) => {
  e.preventDefault();
  if (mode === "edit") orientationMenu(e);
};
canvas.onpointerdown = (e) => {
  if (e.button === 2 && mode === "edit") return;
  canvas.focus();
  canvas.setPointerCapture(e.pointerId);
  drag = {
    x: e.clientX,
    y: e.clientY,
    ox: e.clientX,
    oy: e.clientY,
    b: e.button,
    rotate: e.button === 0 && (mode === "guide" || spaceHeld),
    pan: e.button === 1 || (mode === "guide" && e.button === 2),
  };
  if (drag.rotate || drag.pan) {
    hover = null;
    requestPreview();
  }
};
canvas.onpointermove = (e) => {
  if (drag && (drag.pan || drag.rotate)) {
    let dx = e.clientX - drag.x,
      dy = e.clientY - drag.y;
    if (drag.rotate) {
      yaw -= dx * 0.006;
      pitch = Math.max(-1.56, Math.min(1.56, pitch - dy * 0.006));
      ortho = false;
      $("viewPreset").value = "perspective";
    } else {
      let { r, u } = basis(),
        scale =
          (2 * dist * Math.tan(Math.PI / 6)) / Math.max(1, canvas.clientHeight),
        speed = e.shiftKey ? 8 : 1;
      target = add(
        target,
        add(mul(r, -dx * scale * speed), mul(u, dy * scale * speed)),
      );
    }
    drag.x = e.clientX;
    drag.y = e.clientY;
    markCameraMotion051();
    return;
  }
  hover = pick(e);
  $("coord").textContent =
    hover?.hit?.join(" / ") || hover?.place?.join(" / ") || "—";
  requestPreview();
  redraw = true;
};
canvas.onpointerup = (e) => {
  let camera = drag && (drag.rotate || drag.pan),
    click =
      drag &&
      drag.b === 0 &&
      !drag.rotate &&
      !drag.pan &&
      Math.hypot(e.clientX - drag.ox, e.clientY - drag.oy) < 6;
  drag = null;
  if (camera) {
    markCameraMotion051();
    rememberCamera051();
  } else if (click && mode === "edit" && !massPreview05)
    editAt(pick(e))
      .catch((e) => notice(e.message, true))
      .finally(requestPreview);
};
canvas.onpointerleave = () => {
  if (!drag) {
    hover = null;
    requestPreview();
  }
};
canvas.onpointercancel = () => {
  drag = null;
  hover = null;
  requestPreview();
};
canvas.addEventListener(
  "wheel",
  (e) => {
    e.preventDefault();
    if (world) zoomCamera051(e);
  },
  { passive: false },
);
// Ghost mesh uses the same line/shape functions and real block models as the committed operation.
let previewCollision = [],
  previewBuffer = null,
  previewReady = false,
  previewKey = "",
  previewPending = false,
  previewSerial = 0;
let shapePreview121 = null;
function showShapeCount121(info) {
  const label = $("shapeInfo094");
  if (label && (info.outside || info.locked || info.large)) {
    label.dataset.clip = "true";
    label.textContent = fmt(info.valid) + " dentro";
    if (info.outside)
      label.insertAdjacentHTML(
        "beforeend",
        '<span class="discard121"> · ' + fmt(info.outside) + " fuera</span>",
      );
    if (info.locked) label.append(" · " + fmt(info.locked) + " protegidos");
  }
}

function clearPreview() {
  if (shapePreview121 && $("shapeInfo094")?.dataset.clip) {
    const label = $("shapeInfo094");
    label.textContent = "Clic o arrastra para colocar · permanece activa";
    delete label.dataset.clip;
  }
  shapePreview121 = null;
  previewCollision = [];
  if ($("previewStatus")) $("previewStatus").textContent = "";
  previewReady = false;
  if (previewBuffer) previewBuffer.n = 0;
  redraw = true;
}
function requestPreview() {
  previewSerial++;
  if (previewPending) return;
  previewPending = true;
  requestAnimationFrame(async () => {
    previewPending = false;
    let serial = previewSerial;
    try {
      await updatePreview(serial);
    } catch (e) {
      clearPreview();
      console.warn("preview", e.message);
    }
  });
}
async function updatePreview(serial) {
  if (
    !world ||
    mode !== "edit" ||
    !hover ||
    drag?.rotate ||
    drag?.pan ||
    drag?.region ||
    !["place", "line", "fill", "generator", "piece"].includes(tool) ||
    !activeBlock
  ) {
    previewKey = "";
    clearPreview();
    return;
  }
  let p = hover.place;
  if (!p) {
    clearPreview();
    previewKey = "";
    return;
  }
  let key = JSON.stringify([
    project.id,
    project.active,
    tool,
    p,
    first,
    stateKey(activeBlock),
    generated,
    selectedPiece?.id,
    world.total,
    history.length,
    redo.length,
  ]);
  if (key === previewKey && previewReady) return;
  previewKey = key;
  clearPreview();
  let list = [],
    outsideShape = [];
  let st = structuredClone(activeBlock),
    w = world;
  if (tool === "piece" && selectedPiece) {
    if (selectedPiece.blocks.length > 15000) {
      $("previewStatus").textContent = "Pieza grande: vista de límites";
      return;
    }
    list = selectedPiece.blocks.map(([x, y, z, s]) => [
      [p[0] + x, p[1] + y, p[2] + z],
      s,
    ]);
  } else {
    let pts = [p];
    if (tool === "line" && first) pts = linePoints(first, p);
    if (tool === "fill" && first) {
      let lo = first.map((v, i) => Math.min(v, p[i])),
        hi = first.map((v, i) => Math.max(v, p[i])),
        n = hi.reduce((a, v, i) => a * (v - lo[i] + 1), 1);
      if (n > 15000) {
        $("previewStatus").textContent = "Volumen grande: vista de límites";
        return;
      }
      pts = boxIndices(lo, hi).map(coords);
    }
    if (tool === "generator" && generated) {
      pts = [];
      const large =
        generated.size.reduce((a, b) => a * b, 1) > detailedShape121;
      const info = visitShape121(
        generated,
        p,
        large ? null : (_, x, y, z) => pts.push([x, y, z]),
        (x, y, z) => outsideShape.push([x, y, z]),
      );
      shapePreview121 = { ...info, p };
      const summary =
        fmt(info.valid) +
        " dentro" +
        (info.outside ? " · " + fmt(info.outside) + " fuera" : "") +
        (info.locked ? " · " + fmt(info.locked) + " protegidos" : "");
      showShapeCount121(info);
      if (large) {
        $("previewStatus").textContent =
          summary +
          " · Vista de límites" +
          (info.replacing ? " · " + fmt(info.replacing) + " reemplazos" : "");
        redraw = true;
        return;
      }
    }
    list = pts.map((q) => [q, st]);
  }
  if (
    list.some(([, s]) => connKind(s.Name) || s.Name.endsWith("chest")) &&
    list.length <= 15000
  ) {
    let temp = {
        size: w.size,
        grid: w.grid.slice(),
        palette: w.palette.slice(),
        protected: w.protected,
      },
      ids = new Map(temp.palette.map((s, i) => [stateKey(s), i])),
      affected = new Set();
    for (let [q, s] of list) {
      let i = index(...q);
      if (i < 0) continue;
      let k = stateKey(s);
      if (!ids.has(k)) {
        ids.set(k, temp.palette.length);
        temp.palette.push(s);
      }
      temp.grid[i] = ids.get(k);
      affected.add(i);
      for (let d of Object.values(directions)) {
        let j = index(...add(q, d));
        if (j >= 0) affected.add(j);
      }
    }
    normalizeConnections(temp, affected);
    list = list.map(([q, s]) => {
      let i = index(...q);
      return [q, i >= 0 ? temp.palette[temp.grid[i]] : s];
    });
  }
  let used = new Map(),
    arr = [],
    max = atlasSize / tile,
    collisions = 0,
    outside = 0,
    modelFor = async (s) => {
      let k = stateKey(s);
      if (used.has(k)) return used.get(k);
      let id = w.palette.findIndex((q) => stateKey(q) === k),
        m = id < 0 ? await buildState(s) : models[id];
      used.set(k, m);
      return m;
    };
  let previewStates = new Map(list.map(([q, s]) => [q.join(","), s]));
  for (let [q, s] of list) {
    let i = index(...q);
    if (i < 0) {
      outside++;
      continue;
    }
    let m = await modelFor(s);
    if (!m || serial !== previewSerial || world !== w) {
      return;
    }
    let replaced = w.grid[i] && !isAir(w.palette[w.grid[i]].Name);
    if (replaced) {
      collisions++;
      if (previewCollision.length < 200) previewCollision.push(q);
    }
    for (let f of m.faces) {
      if (m.opaque && f.dir) {
        let ns = previewStates.get(add(q, f.dir).join(","));
        if (ns && index(...add(q, f.dir)) >= 0 && (await modelFor(ns))?.opaque)
          continue;
      }
      let tx = (f.t % max) * tile,
        ty = Math.floor(f.t / max) * tile;
      for (let k of [0, 1, 2, 0, 2, 3]) {
        let v = f.ps[k],
          u = f.uv[k],
          c = f.c.map(
            (n, i) =>
              n * 0.72 +
              (replaced ? [0.28, 0.13, 0.02] : [0.03, 0.25, 0.16])[i],
          );
        arr.push(
          q[0] + v[0],
          q[1] + v[1],
          q[2] + v[2],
          (tx + 0.5 + (u[0] / 16) * (tile - 1)) / atlasSize,
          (ty + 0.5 + (u[1] / 16) * (tile - 1)) / atlasSize,
          ...c,
          0.58,
        );
      }
    }
  }
  // Rejected cells are translucent red ghosts, excluded from collisions,
  // neighbor normalization, the placement mask and all project data.
  if (outsideShape.length) {
    const m = await modelFor(st);
    if (serial !== previewSerial || world !== w || !m) return;
    const dropped = new Set(outsideShape.map((q) => q.join(",")));
    for (const q of outsideShape)
      for (const f of m.faces) {
        if (m.opaque && f.dir && dropped.has(add(q, f.dir).join(","))) continue;
        const tx = (f.t % max) * tile,
          ty = Math.floor(f.t / max) * tile;
        for (const k of [0, 1, 2, 0, 2, 3]) {
          const v = f.ps[k],
            u = f.uv[k];
          arr.push(
            q[0] + v[0],
            q[1] + v[1],
            q[2] + v[2],
            (tx + 0.5 + (u[0] / 16) * (tile - 1)) / atlasSize,
            (ty + 0.5 + (u[1] / 16) * (tile - 1)) / atlasSize,
            1.35,
            0.19,
            0.23,
            0.28,
          );
        }
      }
    outside = outsideShape.length;
  }
  if (serial !== previewSerial || world !== w) return;
  uploadAtlas();
  previewBuffer ??= buffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, previewBuffer.buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(arr), gl.DYNAMIC_DRAW);
  previewBuffer.n = arr.length / 9;
  previewReady = !!arr.length;
  $("previewStatus").textContent =
    fmt(list.length) +
    " en vista previa" +
    (collisions ? " · " + collisions + " reemplazos" : "") +
    (outside ? " · " + outside + " fuera de límites" : "") +
    (shapePreview121?.locked
      ? " · " + shapePreview121.locked + " protegidos"
      : "");
  redraw = true;
}
function drawPreview() {
  if (mode === "edit" && hover && previewReady && previewBuffer?.n) {
    gl.enable(gl.BLEND);
    gl.depthMask(false);
    gl.bindVertexArray(previewBuffer.vao);
    gl.drawArrays(gl.TRIANGLES, 0, previewBuffer.n);
  }
}

// Depth-tested adaptive floor grid, cached while its scale stays the same.
let gridBuffer08 = null,
  gridKey08 = "";
function drawGrid08() {
  if (
    !world ||
    mode !== "edit" ||
    !$("gridToggle").checked ||
    renderStyle094 === 2
  )
    return;
  let [W, H, D] = world.size,
    ppu =
      canvas.clientHeight / (2 * Math.max(0.5, dist) * Math.tan(Math.PI / 6)),
    step = Math.max(
      1,
      2 ** Math.ceil(Math.log2(16 / Math.max(0.001, ppu))),
      2 ** Math.ceil(Math.log2(Math.max(W, D) / 220)),
    ),
    opacity =
      renderStyle094 === 0
        ? 0.3
        : Math.min(0.14, Math.max(0, (ppu - 3) / 16) * 0.14),
    fade = Math.round(opacity * 20) / 20,
    key = [W, D, step, fade].join(":");
  if (!fade) return;
  gridBuffer08 ??= buffer();
  if (key !== gridKey08) {
    gridKey08 = key;
    let a = [],
      push = (x, z) => a.push(x, -0.003, z, 0, 0, 0.48, 0.54, 0.54, fade);
    for (let x = 0; x <= W; x += step) {
      push(x, 0);
      push(x, D);
    }
    for (let z = 0; z <= D; z += step) {
      push(0, z);
      push(W, z);
    }
    gl.bindBuffer(gl.ARRAY_BUFFER, gridBuffer08.buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(a), gl.STATIC_DRAW);
    gridBuffer08.n = a.length / 9;
  }
  gl.uniform1i(uni.flatDraw, 1);
  gl.enable(gl.BLEND);
  gl.depthMask(false);
  gl.bindVertexArray(gridBuffer08.vao);
  gl.drawArrays(gl.LINES, 0, gridBuffer08.n);
  gl.uniform1i(uni.flatDraw, 0);
}
