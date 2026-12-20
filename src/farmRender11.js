"use strict";
// Small original block diagrams. The palette and the 3D view share this geometry.
function model11(type) {
  const [name, w, h] = types11()[type],
    list = [];
  const box = (x, y, z, X, Y, Z, c) =>
    list.push([[x * w, y * h, z * w], [X * w, Y * h, Z * w], c]);
  const eyes = (y, z, ds = 0.18) => {
    for (let x of [-ds, ds])
      box(x - 0.058, y, z, x + 0.058, y + 0.054, z + 0.023, 0x1a2331);
  };
  if (type.includes("minecart")) {
    box(-0.48, 0.1, -0.47, 0.48, 0.33, 0.47, 0x75818d);
    for (const s of [-1, 1]) {
      let a = s * 0.43;
      box(-0.5, 0.3, a - 0.055, 0.5, 0.82, a + 0.055, 0xb2bfcd);
      box(a - 0.055, 0.3, -0.38, a + 0.055, 0.82, 0.38, 0x9cabbc);
      for (let x of [-0.28, 0.28])
        box(x - 0.11, 0, a - 0.05, x + 0.11, 0.21, a + 0.05, 0x434953);
    }
    if (type === "hopper_minecart") {
      box(-0.3, 0.35, -0.3, 0.3, 0.88, 0.3, 0x485467);
      box(-0.4, 0.8, -0.4, 0.4, 1, 0.4, 0x343d4e);
    }
  } else if (["cow", "pig", "chicken", "sheep"].includes(type)) {
    const c = {
        cow: 0x725146,
        pig: 0xf0989e,
        sheep: 0xe3dfd7,
        chicken: 0xfaf7e4,
      }[type],
      bird = type === "chicken";
    for (const x of [-0.24, 0.24])
      for (const z of bird ? [0] : [-0.29, 0.15])
        box(
          x - 0.09,
          0,
          z - 0.09,
          x + 0.09,
          0.38,
          z + 0.09,
          bird ? 0xf1ad49 : 0x604c47,
        );
    box(-0.39, 0.29, -0.49, 0.39, 0.78, 0.28, c);
    if (type === "cow") box(-0.395, 0.51, -0.31, 0.395, 0.79, -0.08, 0xeee3cb);
    box(-0.32, 0.54, 0.12, 0.32, 1, 0.43, type === "sheep" ? 0xab8b76 : c);
    eyes(0.78, 0.43);
    box(-0.16, 0.6, 0.42, 0.16, 0.74, 0.5, bird ? 0xf7b648 : 0xd9928d);
    if (bird) box(-0.1, 0.45, 0.39, 0.1, 0.6, 0.48, 0xe14540);
  } else {
    const [skin, coat, legs] = {
      villager: [0xd59b77, 0x996444, 0x56382c],
      pillager: [0x9ca699, 0x7a3441, 0x443f4c],
      zombie: [0x76ad70, 0x36a9a6, 0x505892],
      iron_golem: [0xc9c6b9, 0xebe5d5, 0x9f9b8e],
      afk: [0x6affdd, 0x247d78, 0x39c9af],
    }[type];
    for (const x of [-0.19, 0.19]) {
      box(x - 0.155, 0, -0.19, x + 0.155, 0.43, 0.19, legs);
      box(x - 0.155, 0, -0.2, x + 0.155, 0.077, 0.21, 0x38373b);
    }
    box(-0.34, 0.34, -0.23, 0.34, 0.72, 0.23, coat);
    box(-0.34, 0.408, -0.24, 0.34, 0.465, 0.24, legs);
    for (const x of [-0.412, 0.412])
      box(x - 0.083, 0.39, -0.16, x + 0.083, 0.7, 0.18, coat);
    box(-0.328, 0.72, -0.29, 0.328, 1, 0.295, skin);
    if (type !== "zombie" && type !== "afk")
      box(-0.082, 0.727, 0.29, 0.082, 0.84, 0.44, 0x946451);
    if (type === "zombie")
      for (const x of [-0.409, 0.409])
        box(x - 0.086, 0.595, 0, x + 0.086, 0.696, 0.5, skin);
    if (type === "villager") box(-0.42, 0.48, 0.22, 0.42, 0.6, 0.405, 0x74462f);
    if (type === "pillager") box(-0.45, 0.46, 0.23, 0.45, 0.52, 0.36, 0xc58a4b);
    if (type === "iron_golem")
      box(-0.265, 0.39, 0.235, -0.15, 0.715, 0.26, 0x80a157);
    if (type === "afk") box(-0.345, 0.77, 0.24, 0.345, 0.91, 0.33, 0x162d41);
    else eyes(0.831, 0.295, 0.17);
  }
  return list;
}
function tone11(c, k) {
  return [
    ((c >> 16) / 255) * k,
    (((c >> 8) & 255) / 255) * k,
    ((c & 255) / 255) * k,
  ];
}
const diagrams11 = new Map();
function thumb11(type) {
  if (diagrams11.has(type)) return diagrams11.get(type);
  const data = model11(type),
    pt = ([x, y, z]) => [(x - 0.6 * z) * 53, (-y + 0.27 * x + 0.39 * z) * 53],
    faces = [];
  for (let [a, b, c] of data)
    for (let f of ["south", "east", "up"]) {
      const path = points(f, a, b),
        rgb = tone11(c, { south: 0.89, east: 0.67, up: 1 }[f]).map((n) =>
          Math.round(n * 255),
        );
      faces.push({
        p: path.map(pt),
        z: path.reduce((s, [x, y, z]) => s + 0.6 * x + 0.5 * y + z, 0),
        rgb,
      });
    }
  const ps = faces.flatMap((f) => f.p),
    xs = ps.map((p) => p[0]),
    ys = ps.map((p) => p[1]);
  let svg = `<svg aria-hidden="true" viewBox="${Math.min(...xs) - 5} ${Math.min(...ys) - 5} ${Math.max(...xs) - Math.min(...xs) + 10} ${Math.max(...ys) - Math.min(...ys) + 10}">${faces
    .sort((a, b) => a.z - b.z)
    .map((f) => `<polygon fill="rgb(${f.rgb})" points="${f.p.join(" ")}"/>`)
    .join("")}</svg>`;
  diagrams11.set(type, svg);
  return svg;
}
let farmBuffers11 = null,
  farmCache11 = [];
function resetFarmBuffers11() {
  if (farmBuffers11 && !gl.isContextLost())
    for (const b of farmBuffers11) {
      gl.deleteBuffer(b.buf);
      gl.deleteVertexArray(b.vao);
    }
  farmBuffers11 = null;
  farmCache11 = [];
}
function refs11() {
  return (world?.farm?.entities || []).filter(
    (e) =>
      mode !== "guide" ||
      !guideBuilding09 ||
      guideBuilding09.farmIds?.includes(e.id),
  );
}
function visibleRef11(e) {
  const y = Math.floor(e.pos[1]);
  return mode === "guide"
    ? y === layer
    : View100.inside(e.pos.map(Math.floor)) &&
        y >= +$("low").value &&
        y <= +$("high").value;
}
function drawFarm11() {
  const v = farmView11;
  if (!v.active || contemplation094 || clean || !world) return;
  const sig = [
    world.farm,
    world.grid,
    View100.cuts,
    mode,
    layer,
    guideBuilding09,
    $("low").value,
    $("high").value,
    v.selected,
    v.models,
    v.hit,
    v.water,
    v.arrows,
    flowResult11,
  ];
  if (!farmBuffers11 || sig.some((k, i) => k !== farmCache11[i])) {
    const tris = [],
      lines = [],
      wet = [];
    function face(arr, ps, color, alpha = 1) {
      for (const i of [0, 1, 2, 0, 2, 3])
        arr.push(...ps[i], 0, 0, ...color, alpha);
    }
    function ln(a, b, color) {
      lines.push(...a, 0, 0, ...color, 1, ...b, 0, 0, ...color, 1);
    }
    if (v.models)
      for (const e of refs11().filter(visibleRef11)) {
        const [x, y, z] = e.pos,
          [, w, h] = types11()[e.type],
          r = (e.yaw * Math.PI) / 180,
          co = Math.cos(r),
          si = Math.sin(r);
        const turn = ([u, t, j]) => [
          x + u * co - j * si,
          y + t,
          z + u * si + j * co,
        ];
        for (const [a, b, c] of model11(e.type))
          for (const f of dirs)
            face(
              tris,
              points(f, a, b).map(turn),
              tone11(
                c,
                {
                  up: 1,
                  down: 0.53,
                  east: 0.83,
                  west: 0.77,
                  south: 0.94,
                  north: 0.85,
                }[f],
              ),
            );
        const selected = e.id === v.selected,
          color = selected ? [0.42, 1, 0.73] : [0.95, 0.79, 0.27];
        if (v.hit || selected) {
          const a = [x - w / 2, y + 0.014, z - w / 2],
            b = [x + w / 2, y + h + 0.01, z + w / 2],
            bottom = points("down", a, b).reverse(),
            top = points("up", a, b);
          for (let i = 0; i < 4; i++) {
            ln(top[i], bottom[i], color);
            ln(top[i], top[(i + 1) % 4], color);
            ln(bottom[i], bottom[(i + 1) % 4], color);
          }
        }
        const tip = turn([0, 0.03, w * 0.8]);
        for (let m of [-1, 1])
          ln(turn([w * 0.19 * m, 0.03, w * 0.5]), tip, color);
      }
    if (v.water && flowResult11) {
      const all = flowResult11.cells.filter((p) =>
        mode === "guide"
          ? p.y === layer
          : View100.inside([p.x, p.y, p.z]) &&
            p.y >= +$("low").value &&
            p.y <= +$("high").value,
      );
      const wetIds = new Set(all.map((p) => p.i));
      for (const { x, y, z, l, kind, dir, bubble } of all) {
        const src = l === 0,
          fall = kind === "fall",
          Y = y + (fall ? 1 : src ? 0.926 : (8 - l) / 9),
          a = [x, y, z],
          b = [x + 1, Y, z + 1],
          col = bubble
            ? bubble > 0
              ? [0.38, 1, 0.79]
              : [1, 0.51, 0.24]
            : src
              ? kind === "renewed"
                ? [0.54, 0.5, 1]
                : [0.12, 0.97, 0.84]
              : [0.12, 0.59, 1];
        face(wet, points("up", a, b), col, src ? 0.74 : 0.62);
        if (!src || kind === "renewed")
          for (const f of ["north", "south", "east", "west"]) {
            const [dx, , dz] = directions[f];
            if (!wetIds.has(index(x + dx, y, z + dz)))
              face(wet, points(f, a, b), col, 0.42);
          }
        if (!v.arrows) continue;
        const white = [0.93, 1, 1];
        if (dir >= 0 && dir < 4) {
          const [u, t] = [
              [1, 0],
              [-1, 0],
              [0, 1],
              [0, -1],
            ][dir],
            p = (a, b) => [
              x + 0.5 + u * a + t * b,
              Y + 0.022,
              z + 0.5 + t * a - u * b,
            ];
          ln(p(-0.24, 0), p(0.24, 0), white);
          for (let m of [-1, 1]) ln(p(0.24, 0), p(0.05, 0.15 * m), white);
        } else if (bubble || fall) {
          const d = bubble || -1;
          for (let m of [-1, 1])
            ln(
              [x + 0.5 + m * 0.22, y + 0.62 - d * 0.12, z + 0.5],
              [x + 0.5, y + 0.62 + d * 0.18, z + 0.5],
              white,
            );
        } else if (src)
          for (const m of [-1, 1])
            ln(
              [x + 0.3, Y + 0.017, z + 0.5 + m * 0.2],
              [x + 0.7, Y + 0.017, z + 0.5 - m * 0.2],
              white,
            );
      }
    }
    farmBuffers11 ??= [buffer(), buffer(), buffer()];
    [tris, wet, lines].forEach((vertices, i) => {
      const b = farmBuffers11[i];
      gl.bindVertexArray(b.vao);
      gl.bindBuffer(gl.ARRAY_BUFFER, b.buf);
      gl.bufferData(
        gl.ARRAY_BUFFER,
        new Float32Array(vertices),
        gl.STATIC_DRAW,
      );
      b.n = vertices.length / 9;
    });
    farmCache11 = sig;
  }
  gl.uniform1i(uni.flatDraw, 1);
  for (const [i, b] of farmBuffers11.entries())
    if (b.n) {
      gl.depthMask(i === 0);
      gl.bindVertexArray(b.vao);
      gl.drawArrays(i === 2 ? gl.LINES : gl.TRIANGLES, 0, b.n);
    }
  gl.depthMask(true);
  gl.uniform1i(uni.flatDraw, 0);
}
