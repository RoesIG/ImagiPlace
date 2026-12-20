// 0.9.4 — persistent geometry tools, universal contextual navigation, render styles.
const shapes094 = {
  box: "Cubo",
  circle: "Círculo",
  ring: "Anillo",
  cylinder: "Cilindro",
  sphere: "Esfera",
  dome: "Cúpula",
  pyramid: "Pirámide",
  arch: "Arco",
};
const defaultShape094 = (k) => ({
  shape: k,
  size: [9, ["circle", "ring"].includes(k) ? 1 : 7, 9],
  hollow: false,
  thickness: 1,
  axis: "y",
});
let shapeMemory094 = readPref09("imagi.shapes094", {}) || {},
  lastShape094 = readPref09("imagi.lastShape094", "circle"),
  shapeExpanded094 = true;
if (!Object.hasOwn(shapes094, lastShape094)) lastShape094 = "circle";
const baseShapePoints094 = shapePoints;
function shapeConfig121(g) {
  if (!g.localSize) return g;
  const cfg = { ...g, size: g.localSize, localSize: null };
  return cfg.shape === "circle" && cfg.hollow
    ? { ...cfg, shape: "ring", hollow: false, thickness: 1 }
    : cfg;
}
shapePoints = function (g) {
  if (!g?.localSize) return baseShapePoints094(g);
  let cfg = shapeConfig121(g);
  let pts = baseShapePoints094(cfg);
  return g.axis === "x"
    ? pts.map(([x, y, z]) => [y, x, z])
    : g.axis === "z"
      ? pts.map(([x, y, z]) => [x, z, y])
      : pts;
};
// Evaluate the original solid/shell before clipping. The large-shape cache is
// a single byte per local cell (up to 1 MB), never a list of exterior triples.
let stencil121 = null;
const detailedShape121 = 15000;
function shapeStencil121(g) {
  const key = JSON.stringify([
    g.shape,
    g.size,
    g.localSize,
    g.axis,
    g.hollow,
    g.thickness,
    !!Kernel.wasm,
  ]);
  if (stencil121?.key === key) return stencil121;
  const [w, h, d] = g.size,
    volume = w * h * d;
  if (!validShape094(g)) throw Error("Dimensiones de figura inválidas");
  if (volume <= detailedShape121) {
    const points = shapePoints(g);
    return (stencil121 = { key, points, total: points.length });
  }
  const mask = new Uint8Array(volume);
  let total = 0;
  baseShapePoints094(shapeConfig121(g), (x, y, z) => {
    if (g.localSize && g.axis === "x") [x, y] = [y, x];
    else if (g.localSize && g.axis === "z") [y, z] = [z, y];
    mask[x + w * (z + d * y)] = 1;
    total++;
  });
  return (stencil121 = { key, mask, total });
}
function visitShape121(g, p, visit, exterior) {
  const [W, H, D] = world.size,
    [x0, y0, z0] = p,
    [w, h, d] = g.size;
  const si = shapeStencil121(g);
  const report = {
    valid: 0,
    outside: si.total,
    locked: 0,
    replacing: 0,
    large: !!si.mask,
  };
  const addCell = (x, y, z) => {
    const i = x + W * (z + D * y);
    report.outside--;
    if (protectedIndex05(world, i)) {
      report.locked++;
      return;
    }
    report.valid++;
    if (world.grid[i] && !isAir(world.palette[world.grid[i]].Name))
      report.replacing++;
    visit?.(i, x, y, z);
  };
  if (si.points) {
    for (const [a, b, c] of si.points) {
      const x = x0 + a,
        y = y0 + b,
        z = z0 + c;
      if (x < 0 || x >= W || y < 0 || y >= H || z < 0 || z >= D)
        exterior?.(x, y, z);
      else addCell(x, y, z);
    }
  } else {
    const l = Math.max(0, -x0),
      r = Math.min(w, W - x0),
      f = Math.max(0, -z0),
      b = Math.min(d, D - z0),
      u = Math.max(0, -y0),
      v = Math.min(h, H - y0);
    if (l >= r || f >= b || u >= v) return report;
    for (let y = u; y < v; y++)
      for (let z = f; z < b; z++) {
        const base = w * (z + d * y);
        for (let x = l; x < r; x++)
          if (si.mask[base + x]) addCell(x + x0, y + y0, z + z0);
      }
  }
  return report;
}
function validShape094(g) {
  return (
    !!g &&
    Array.isArray(g.size) &&
    g.size.length === 3 &&
    g.size.every((v) => Number.isInteger(v) && v > 0) &&
    g.size.reduce((a, b) => a * b, 1) <= 1000000 &&
    Object.hasOwn(shapes094, g.shape)
  );
}
function shapeConfig094(k) {
  let g = shapeMemory094[k];
  return validShape094(g) ? structuredClone(g) : defaultShape094(k);
}
function orientedShape094(g) {
  let size = g.size.slice(),
    axis = g.axis || "y";
  return {
    ...g,
    localSize: size,
    size:
      axis === "x"
        ? [size[1], size[0], size[2]]
        : axis === "z"
          ? [size[0], size[2], size[1]]
          : size,
  };
}
function rememberShape094(g) {
  shapeMemory094[g.shape] = {
    ...g,
    size: (g.localSize || g.size).slice(),
    localSize: undefined,
  };
  lastShape094 = g.shape;
  writePref09("imagi.shapes094", shapeMemory094);
  writePref09("imagi.lastShape094", lastShape094);
}
function chooseShape094(k, expand = true) {
  if (mode !== "edit" || !world || massPreview05) return;
  generated = orientedShape094(shapeConfig094(k));
  rememberShape094(generated);
  shapeExpanded094 = expand;
  setTool("generator");
  requestPreview();
  redraw = true;
}
function shapeHud094() {
  let el = $("shapeHud094");
  el.hidden =
    !world ||
    mode !== "edit" ||
    tool !== "generator" ||
    !generated ||
    contemplation094;
  if (el.hidden) return;
  let g = generated,
    s = g.localSize || g.size;
  el.innerHTML = `<div class="shape-head094"><button id="shapeChoose094" title="Cambiar figura">${icon093("generator")}<strong>${esc(shapes094[g.shape] || "Figura")}</strong> <span>⌄</span></button><small id="shapeSize094">${g.size.join(" × ")}</small><button id="shapeExpand094" title="${shapeExpanded094 ? "Plegar" : "Configurar"}">${shapeExpanded094 ? "−" : "+"}</button></div><div class="shape-edit094" ${shapeExpanded094 ? "" : "hidden"}><canvas id="shapeThumb094" width="140" height="108"></canvas><div class="shape-fields094"><div class="shape-dims094">${s.map((n, i) => `<label>${["Ancho", "Alto", "Fondo"][i]}<input type="number" min="1" max="1000000" value="${n}" data-dim094="${i}" ${i === 1 && ["circle", "ring"].includes(g.shape) ? "disabled" : ""}></label>`).join("")}</div><div class="shape-options094"><label><input id="shapeHollow094" type="checkbox" ${g.hollow ? "checked" : ""} ${g.shape === "ring" ? "disabled" : ""}> ${g.shape === "circle" ? "Contorno" : "Hueca"}</label>${g.shape === "ring" ? `<label>Grosor <input id="shapeThickness094" type="number" min="1" max="64" value="${g.thickness || 1}"></label>` : ""}<label>Plano <select id="shapeAxis094">${[
    ["y", "XZ"],
    ["x", "YZ"],
    ["z", "XY"],
  ]
    .map(
      ([k, n]) =>
        `<option value="${k}" ${g.axis === k ? "selected" : ""}>${n}</option>`,
    )
    .join(
      "",
    )}</select></label></div><small id="shapeInfo094">Clic o arrastra para colocar · permanece activa</small></div></div>`;
  el.querySelector("#shapeChoose094").onclick = (e) =>
    openShapeMenu094(e, el.querySelector("#shapeChoose094"));
  el.querySelector("#shapeExpand094").onclick = () => {
    shapeExpanded094 = !shapeExpanded094;
    shapeHud094();
  };
  function update() {
    let q = [...el.querySelectorAll("[data-dim094]")].map((b) => +b.value),
      k = generated.shape;
    if (["circle", "ring"].includes(k)) q[1] = 1;
    let cfg = {
      shape: k,
      size: q,
      hollow: $("shapeHollow094").checked,
      thickness: +($("shapeThickness094")?.value || 1),
      axis: $("shapeAxis094").value,
    };
    if (
      !validShape094(cfg) ||
      !Number.isInteger(cfg.thickness) ||
      cfg.thickness < 1 ||
      cfg.thickness > 64
    ) {
      $("shapeInfo094").textContent =
        "Dimensiones inválidas; se conserva la última forma válida";
      return;
    }
    generated = orientedShape094(cfg);
    rememberShape094(generated);
    $("shapeSize094").textContent = generated.size.join(" × ");
    $("shapeInfo094").textContent =
      "Clic o arrastra para colocar · permanece activa";
    drawThumb();
    previewKey = "";
    requestPreview();
    redraw = true;
  }
  function drawThumb() {
    let q = generated.localSize || generated.size,
      ratio = Math.min(1, 15 / Math.max(...q));
    let v = q.map((n) => Math.max(1, Math.round(n * ratio))),
      g = orientedShape094({
        ...generated,
        size: v,
        thickness: Math.max(1, Math.round((generated.thickness || 1) * ratio)),
      });
    drawShape09($("shapeThumb094"), g);
  }
  el.querySelectorAll("input,select").forEach((b) =>
    b.addEventListener("input", update),
  );
  drawThumb();
}
function shapeOptions094() {
  return Object.entries(shapes094).map(([k, n]) =>
    opt093(n, k === "box" ? "generator" : "surface", () => chooseShape094(k), {
      active: tool === "generator" && generated?.shape === k,
    }),
  );
}
function openShapeMenu094(e, a) {
  showMenu093(e, a, "Figuras", shapeOptions094());
  let m = menu093;
  if (!m) return;
  m.classList.add("shape-menu094");
  [...m.querySelectorAll(".context-grid093 button")].forEach((b, i) => {
    let k = Object.keys(shapes094)[i],
      cv = document.createElement("canvas");
    cv.width = 110;
    cv.height = 82;
    drawShape09(cv, defaultShape094(k));
    b.querySelector("svg")?.remove();
    b.prepend(cv);
  });
  let r = m.getBoundingClientRect();
  m.style.left = Math.max(8, Math.min(r.left, innerWidth - r.width - 8)) + "px";
  m.style.top = Math.max(8, Math.min(r.top, innerHeight - r.height - 8)) + "px";
}
const setTool094base = setTool;
setTool = function (t) {
  if (t === "generator" && !generated)
    generated = orientedShape094(shapeConfig094(lastShape094));
  setTool094base(t);
  $("generator").classList.toggle("active", t === "generator");
  if (t === "generator" && generated) {
    $("toolHint092").textContent = shapes094[generated.shape] + " · Figura";
    rememberShape094(generated);
  }
  shapeHud094();
};
$("generator").onclick = () => {
  if (mode !== "edit") return;
  if (tool === "generator") {
    shapeExpanded094 = !shapeExpanded094;
    shapeHud094();
  } else chooseShape094(lastShape094);
};
$("generator").oncontextmenu = (e) => openShapeMenu094(e, $("generator"));
$("generator").addEventListener(
  "keydown",
  (e) => {
    if (e.key === "ContextMenu" || (e.shiftKey && e.key === "F10")) {
      e.stopImmediatePropagation();
      openShapeMenu094(e, $("generator"));
    }
  },
  true,
);
// Generic menu uses existing handlers, so protected-region, AI and piece safeguards remain intact.
const menuGroups094 = [
  ["Construcción", "place", place093],
  ["Borrador", "erase", erase093],
  ["Selección", "select", select093],
  ["Figuras", "generator", $("generator")],
  ["Transformar", "architect09", $("architect09")],
  ["Piezas", "piecesBtn", $("piecesBtn")],
  ["Materiales", "fill", $("hotbar09")],
  ["Utilidades", "settings", null],
];
function virtualPointer094(x, y) {
  return { clientX: x, clientY: y, preventDefault() {}, stopPropagation() {} };
}
function openUniversal094(e = null) {
  if (
    !world ||
    mode !== "edit" ||
    $("studio").hidden ||
    $("dialog").open ||
    massPreview05 ||
    selectBusy08 ||
    stroke08 ||
    drag ||
    contemplation094
  )
    return;
  let rect = canvas.getBoundingClientRect(),
    x = e?.clientX ?? rect.left + rect.width / 2,
    y = e?.clientY ?? rect.top + rect.height / 2,
    pt = virtualPointer094(x, y);
  let opts = menuGroups094.map(([n, k, b], i) =>
    opt093(n, k, () => {
      if (i === 3) return openShapeMenu094(pt, canvas);
      if (i === 6)
        return showMenu093(pt, canvas, "Materiales", [
          opt093("Catálogo", "fill", () => doCommand09("catalogPanel")),
          opt093("Cuentagotas", "visible", () => pickBlock09(pick(pt))),
          opt093("Materiales", "all", () => doCommand09("materialsPanel")),
          opt093("Reemplazar", "surface", () => $("replace").click()),
        ]);
      if (i === 7)
        return showMenu093(pt, canvas, "Utilidades", [
          opt093("Inspector", "visible", () => {
            hover = pick(pt);
            inspect09();
          }),
          opt093("Validar", "validate", () => $("validate").click()),
          opt093("Inteligencia artificial", "aiContext", () =>
            $("aiContext").click(),
          ),
          opt093("Construcciones", "piecesBtn", () => $("buildings09").click()),
          opt093("Ajustes", "settings", () => $("settings09").click()),
          opt093("Contemplar", "visible", () => setContemplation094(true)),
        ]);
      if (b) {
        // Reuse its menu at the cursor, then reposition away from the toolbar.
        b.oncontextmenu(pt);
        if (menu093) {
          let m = menu093,
            r = m.getBoundingClientRect();
          m.style.left =
            Math.max(8, Math.min(x - r.width / 2, innerWidth - r.width - 8)) +
            "px";
          m.style.top =
            Math.max(
              8,
              Math.min(y - r.height / 2, innerHeight - r.height - 8),
            ) + "px";
        }
      }
    }),
  );
  showMenu093(pt, canvas, "Herramientas", opts, true);
  if (menu093) {
    menu093.classList.add("universal094");
    let r = menu093.getBoundingClientRect();
    menu093.style.left =
      Math.max(8, Math.min(x - r.width / 2, innerWidth - r.width - 8)) + "px";
    menu093.style.top =
      Math.max(8, Math.min(y - r.height / 2, innerHeight - r.height - 8)) +
      "px";
  }
}
commands09.universal094 = ["Menú universal de herramientas", "Ctrl+Mouse2"];
commands09.contemplate094 = ["Modo contemplación", "KeyH"];
controls09.universal094 ??= "Ctrl+Mouse2";
controls09.contemplate094 ??= "KeyH";
const cmd094 = doCommand09;
doCommand09 = function (k) {
  if (k === "universal094") return openUniversal094();
  if (k === "contemplate094") return setContemplation094(!contemplation094);
  return cmd094(k);
};
function mouseBinding094(e) {
  return (
    (e.ctrlKey ? "Ctrl+" : "") +
    (e.shiftKey ? "Shift+" : "") +
    (e.altKey ? "Alt+" : "") +
    (e.metaKey ? "Meta+" : "") +
    "Mouse" +
    e.button
  );
}
// Capture a right-click combination in the shortcut settings, without hijacking normal clicks.
$("dialog").addEventListener(
  "contextmenu",
  (e) => {
    if (captureKey09 !== "universal094") return;
    e.preventDefault();
    e.stopPropagation();
    let v = mouseBinding094(e);
    if (
      v === "Mouse2" ||
      (e.shiftKey && !e.ctrlKey && !e.altKey && !e.metaKey)
    ) {
      notice(
        "Usa un modificador que no interfiera con el clic derecho normal",
        true,
      );
      return;
    }
    captureKey09 = null;
    assign09("universal094", v);
    settingsDialog09("controls");
  },
  true,
);
const context094base = canvas.oncontextmenu;
canvas.oncontextmenu = (e) => {
  if (contemplation094) {
    e.preventDefault();
    return;
  }
  if (mode === "edit" && mouseBinding094(e) === controls09.universal094) {
    e.preventDefault();
    openUniversal094(e);
    return;
  }
  if (
    tool === "generator" &&
    mode === "edit" &&
    !selection &&
    !blockSelection08() &&
    !massPreview05 &&
    !e.ctrlKey
  ) {
    e.preventDefault();
    shapeExpanded094 = true;
    shapeHud094();
    return;
  }
  context094base(e);
};
// Rendering preferences are global; nothing is written to a project or schematic.
const renderSelect094 = $("renderStyle094");
let savedRender094 = Number(readPref09("imagi.render094", 1));
renderStyle094 = [0, 1, 2, 3].includes(savedRender094) ? savedRender094 : 1;
renderSelect094.value = String(renderStyle094);
renderSelect094.onchange = () => {
  renderStyle094 = +renderSelect094.value;
  writePref09("imagi.render094", renderStyle094);
  $("studio").dataset.render094 = renderStyle094;
  redraw = true;
  if (world) rebuild();
};
$("studio").dataset.render094 = renderStyle094;
const exit094 = document.createElement("button");
exit094.id = "exitContemplate094";
exit094.textContent = "Salir · Esc";
exit094.hidden = true;
$("viewport").append(exit094);
exit094.onclick = () => setContemplation094(false);
function setContemplation094(v) {
  if (!world || $("studio").hidden) return;
  if (v && shapeAnchor094) releaseShape094();
  contemplation094 = !!v;
  document.body.classList.toggle("contemplation094", v);
  exit094.hidden = !v;
  closeMenu093();
  $("orientation").hidden = true;
  hover = null;
  clearPreview();
  shapeHud094();
  redraw = true;
  canvas.focus({ preventScroll: true });
}
$("contemplate094").onclick = () => setContemplation094(true);
const down094 = canvas.onpointerdown;
canvas.onpointerdown = (e) => {
  if (contemplation094) {
    if (e.button === 0) {
      e.preventDefault();
      canvas.setPointerCapture(e.pointerId);
      drag = {
        x: e.clientX,
        y: e.clientY,
        ox: e.clientX,
        oy: e.clientY,
        b: 0,
        rotate: true,
        pan: false,
      };
      return;
    }
    if (e.button === 2) {
      e.preventDefault();
      return;
    }
  }
  down094(e);
};
const pick094 = pickBlock09;
pickBlock09 = function (...args) {
  if (!contemplation094) return pick094(...args);
};
const edit094 = editAt;
editAt = async function (...args) {
  if (!contemplation094) return edit094(...args);
};
document.addEventListener(
  "keydown",
  (e) => {
    if (contemplation094 && e.key === "Escape") {
      e.preventDefault();
      e.stopImmediatePropagation();
      setContemplation094(false);
    }
  },
  true,
);
const mode094 = setMode;
setMode = function (m) {
  if (contemplation094) setContemplation094(false);
  mode094(m);
  if (m === "edit")
    $("viewHint").textContent =
      "Ctrl + clic derecho: herramientas · Espacio + arrastrar: girar · Ctrl + arrastrar: seleccionar";
  shapeHud094();
};
const home094 = showHome;
showHome = function () {
  if (contemplation094) setContemplation094(false);
  home094();
  shapeHud094();
};
$("viewHint").textContent =
  "Ctrl + clic derecho: herramientas · Espacio + arrastrar: girar";
// Optional on-canvas sizing: freeze a valid ghost origin, drag its X/Y/Z handles, confirm or release.
let shapeAnchor094 = null,
  lastShapeHit094 = null,
  shapeHandleDrag094 = null;
const handles094 = document.createElement("div");
handles094.id = "shapeHandles094";
handles094.hidden = true;
canvas.parentElement.append(handles094);
for (let i = 0; i < 3; i++) {
  let b = document.createElement("button");
  b.className = "shape-handle094";
  b.dataset.axis = i;
  b.title = ["Ancho X", "Altura Y", "Fondo Z"][i];
  b.textContent = ["X", "Y", "Z"][i];
  handles094.append(b);
  b.onpointerdown = (e) => {
    if (e.button !== 0 || !shapeAnchor094 || !generated) return;
    e.preventDefault();
    e.stopPropagation();
    let p = shapeAnchor094.slice(),
      q = p.slice();
    for (let j = 0; j < 3; j++)
      if (j !== i)
        ((p[j] += generated.size[j] / 2), (q[j] += generated.size[j] / 2));
    p[i] += generated.size[i];
    q[i] += generated.size[i] + 1;
    let a = projectPoint(p),
      c = projectPoint(q);
    if (!a || !c) return;
    let v = [c[0] - a[0], c[1] - a[1]],
      n = v[0] ** 2 + v[1] ** 2;
    if (n < 0.3) return;
    let axis = generated.axis || "y",
      localIndex =
        axis === "x" ? [1, 0, 2][i] : axis === "z" ? [0, 2, 1][i] : i;
    if (localIndex === 1 && ["circle", "ring"].includes(generated.shape))
      return;
    shapeHandleDrag094 = {
      x: e.clientX,
      y: e.clientY,
      dim: localIndex,
      v,
      n,
      start: (generated.localSize || generated.size).slice(),
    };
    b.setPointerCapture(e.pointerId);
  };
  b.onpointermove = (e) => {
    let d = shapeHandleDrag094;
    if (!d || !b.hasPointerCapture(e.pointerId)) return;
    let s = d.start.slice();
    s[d.dim] = Math.max(
      1,
      Math.round(
        d.start[d.dim] +
          ((e.clientX - d.x) * d.v[0] + (e.clientY - d.y) * d.v[1]) / d.n,
      ),
    );
    if (s.reduce((a, b) => a * b, 1) > 1000000) return;
    let el = $("shapeHud094").querySelector(`[data-dim094="${d.dim}"]`);
    if (el && +el.value !== s[d.dim]) {
      el.value = s[d.dim];
      el.dispatchEvent(new Event("input", { bubbles: true }));
    }
    drawShapeHandles094();
  };
  b.onpointerup = b.onpointercancel = () => {
    shapeHandleDrag094 = null;
  };
}
function drawShapeHandles094() {
  let show =
    !!shapeAnchor094 &&
    tool === "generator" &&
    mode === "edit" &&
    !contemplation094 &&
    !$("studio").hidden;
  handles094.hidden = !show;
  if (!show) return;
  for (let b of handles094.children) {
    let i = +b.dataset.axis,
      p = shapeAnchor094.map(
        (n, j) => n + (i === j ? generated.size[j] : generated.size[j] / 2),
      );
    let pos = projectPoint(p),
      axis = generated.axis || "y",
      li = axis === "x" ? [1, 0, 2][i] : axis === "z" ? [0, 2, 1][i] : i;
    b.hidden =
      !pos ||
      pos[0] < 12 ||
      pos[1] < 12 ||
      pos[0] > canvas.clientWidth - 12 ||
      pos[1] > canvas.clientHeight - 12 ||
      (li === 1 && ["circle", "ring"].includes(generated.shape));
    if (!b.hidden) {
      b.style.left = pos[0] + "px";
      b.style.top = pos[1] + "px";
    }
  }
}
function releaseShape094() {
  shapeAnchor094 = null;
  shapeHandleDrag094 = null;
  handles094.hidden = true;
  hover = null;
  requestPreview();
  redraw = true;
}
function lockShape094() {
  if (!lastShapeHit094 || lastShapeHit094.world !== world)
    return notice("Apunta primero al lugar donde quieres colocar la figura");
  shapeAnchor094 = lastShapeHit094.place.slice();
  hover = { place: shapeAnchor094.slice(), hit: null };
  shapeExpanded094 = true;
  shapeHud094();
  requestPreview();
  redraw = true;
}
const hud094base = shapeHud094;
shapeHud094 = function () {
  hud094base();
  let hud = $("shapeHud094");
  if (hud.hidden) return;
  // A rebuilt HUD must also display the current clipping counts.
  if (shapePreview121) showShapeCount121(shapePreview121);
  let row = document.createElement("div");
  row.className = "shape-lock094";
  if (shapeAnchor094) {
    row.innerHTML =
      '<small>Ajusta los tiradores X/Y/Z en el visor.</small><button id="shapeRelease094">Soltar</button><button id="shapeConfirm094" class="primary">Colocar</button>';
    hud.append(row);
    $("shapeRelease094").onclick = () => {
      releaseShape094();
      shapeHud094();
    };
    $("shapeConfirm094").onclick = async () => {
      if (editing) return;
      let anchor = shapeAnchor094?.slice();
      if (!anchor) return;
      try {
        if (!(await edit094({ place: anchor }))) return;
        releaseShape094();
        shapeHud094();
      } catch (e) {
        notice(e.message, true);
      }
    };
  } else {
    row.innerHTML =
      '<button id="shapeLock094">' +
      icon093("architect09") +
      " Ajustar en 3D</button>";
    hud.append(row);
    $("shapeLock094").onclick = lockShape094;
  }
  row.hidden = !shapeExpanded094;
};
const toolShape094 = setTool;
setTool = function (t) {
  if (shapeAnchor094) releaseShape094();
  toolShape094(t);
};
const moveShape094 = canvas.onpointermove;
canvas.onpointermove = (e) => {
  if (shapeAnchor094 && tool === "generator" && !drag) {
    hover = { place: shapeAnchor094.slice(), hit: null };
    redraw = true;
    return;
  }
  moveShape094(e);
  if (tool === "generator" && hover?.place)
    lastShapeHit094 = { world, place: hover.place.slice() };
};
const leaveShape094 = canvas.onpointerleave;
canvas.onpointerleave = (e) => {
  if (!shapeAnchor094) leaveShape094(e);
};
const downShape094 = canvas.onpointerdown;
canvas.onpointerdown = (e) => {
  if (shapeAnchor094 && e.button === 0 && !spaceHeld && !e.ctrlKey) {
    e.preventDefault();
    return;
  }
  downShape094(e);
};
const upShape094 = canvas.onpointerup;
canvas.onpointerup = (e) => {
  upShape094(e);
  if (shapeAnchor094) {
    hover = { place: shapeAnchor094.slice(), hit: null };
    requestPreview();
    redraw = true;
  }
};
const drawLines094 = drawLines;
drawLines = function () {
  drawLines094();
  drawShapeHandles094();
};
const modeShape094 = setMode;
setMode = function (m) {
  if (shapeAnchor094) releaseShape094();
  lastShapeHit094 = null;
  modeShape094(m);
};
const homeShape094 = showHome;
showHome = function () {
  if (shapeAnchor094) releaseShape094();
  lastShapeHit094 = null;
  homeShape094();
};
document.addEventListener(
  "keydown",
  (e) => {
    if (e.key === "Escape" && shapeAnchor094 && !$("dialog").open) {
      releaseShape094();
      shapeHud094();
      e.preventDefault();
      e.stopImmediatePropagation();
    }
  },
  true,
);
