// 0.8: transient exact selection, no change to project storage.
let blockSet08 = new Set(),
  selectionWorld08 = null,
  selectionGrid08 = null,
  regionCountKey08 = "",
  regionCount08 = 0,
  exactMask08 = null,
  selectDrag08 = null,
  selectBusy08 = false,
  stroke08 = null,
  recording08 = null;
const modeSelect08 = $("selectMode08"),
  status08 = $("selectionStatus08");
function selectedBlock08(i) {
  return (
    selectionWorld08 === world &&
    selectionGrid08 === world?.grid &&
    !selection &&
    blockSet08.has(i)
  );
}
function blockSelection08() {
  return (
    selectionWorld08 === world &&
    selectionGrid08 === world?.grid &&
    !selection &&
    blockSet08.size > 0
  );
}
function dirtySelection08(indices) {
  if (!world) return;
  for (let i of indices) {
    let p = coords(i);
    dirty07.add(sectorKey07(...p.map((v) => Math.floor(v / CHUNK) * CHUNK)));
  }
  if (!meshRunning07) {
    if (!meshReady07) rebuild();
    else if (dirty07.size) {
      let next = new Set(dirty07);
      dirty07.clear();
      runMesh07(next);
    }
  }
}
function clearBlocks08(repaint = true) {
  let old = blockSet08,
    valid = selectionWorld08 === world && selectionGrid08 === world?.grid;
  blockSet08 = new Set();
  selectionWorld08 = null;
  selectionGrid08 = null;
  if (repaint && valid && old.size) dirtySelection08(old);
  redraw = true;
}
function setBlocks08(next) {
  let old = blockSelection08() ? blockSet08 : new Set(),
    changed = new Set();
  for (let i of old) if (!next.has(i)) changed.add(i);
  for (let i of next) if (!old.has(i)) changed.add(i);
  selection = null;
  first = null;
  blockSet08 = next;
  selectionWorld08 = world;
  selectionGrid08 = world.grid;
  if (changed.size) dirtySelection08(changed);
  selectionPanel06();
  redraw = true;
}
selectionPanel06 = function () {
  selPanel06.hidden = true;
  if (
    selectionWorld08 &&
    (!world || selectionWorld08 !== world || selectionGrid08 !== world.grid)
  )
    clearBlocks08(false);
  if (selection && blockSet08.size) clearBlocks08();
  status08.hidden =
    !world ||
    mode !== "edit" ||
    $("studio").hidden ||
    !!massPreview05 ||
    (!selection && !blockSelection08());
  if (status08.hidden) return;
  if (blockSelection08()) {
    status08.textContent = fmt(blockSet08.size) + " bloques seleccionados";
    return;
  }
  let [a, b] = selection,
    key = [
      project.id,
      project.active,
      ...a,
      ...b,
      world.total,
      history.length,
      redo.length,
    ].join(":");
  if (key !== regionCountKey08 && !regionDrag07) {
    regionCountKey08 = key;
    regionCount08 = Kernel.countRegion(world, a, b);
  }
  status08.textContent =
    b.map((v, i) => v - a[i] + 1).join(" × ") +
    (regionDrag07
      ? ""
      : " · " +
        fmt(regionCount08) +
        " bloques / " +
        fmt(b.reduce((n, v, k) => n * (v - a[k] + 1), 1)) +
        " celdas");
};
selectionDialog = function () {
  selectionPanel06();
  notice("Región seleccionada · clic derecho para acciones");
};
const priorClear08 = $("clearSel06").onclick;
$("clearSel06").onclick = () => {
  clearBlocks08();
  priorClear08();
};
const priorTool08 = setTool;
setTool = function (t) {
  finishStroke08();
  priorTool08(t);
  if (t === "select") {
    $("toolOptions").innerHTML =
      '<small>Arrastra para seleccionar. Cambia el modo arriba. Mayús suma; Ctrl + Mayús resta.</small><button class="wide" id="mapTool08">Región desde el mapa</button>';
    $("mapTool08").onclick = openMap06;
  }
};
modeSelect08.onchange = () => {
  clearBlocks08();
  selection = null;
  first = null;
  regionCountKey08 = "";
  selectionPanel06();
  redraw = true;
};
const priorMode08 = setMode;
setMode = function (m) {
  finishStroke08();
  clearBlocks08(false);
  selection = null;
  priorMode08(m);
  if (m === "edit")
    $("viewHint").textContent =
      "Ctrl + arrastrar: seleccionar · Clic derecho: acciones · Espacio + arrastrar: girar · Clic sostenido: construir / borrar";
  selectionPanel06();
};
const priorOpen08 = openProject;
openProject = async function (...args) {
  await finishStroke08();
  clearBlocks08(false);
  regionCountKey08 = "";
  return priorOpen08(...args);
};
function selectionBounds08(set = blockSet08) {
  let lo = world.size.slice(),
    hi = [-1, -1, -1];
  for (let i of set) {
    let p = coords(i);
    for (let k = 0; k < 3; k++) {
      lo[k] = Math.min(lo[k], p[k]);
      hi[k] = Math.max(hi[k], p[k]);
    }
  }
  return [lo, hi];
}
// Exterior means air connected to the outer boundary, not sealed interior cavities.
async function outsideAir08(w) {
  let [W, H, D] = w.size,
    plane = W * D,
    g = w.grid,
    air = w.palette.map((s) => isAir(s.Name)),
    seen = new Uint8Array(g.length),
    queue = new Uint32Array(g.length),
    head = 0,
    tail = 0;
  let push = (i) => {
    if (!seen[i] && air[g[i]]) {
      seen[i] = 1;
      queue[tail++] = i;
    }
  };
  for (let y = 0; y < H; y++)
    for (let z = 0; z < D; z++) {
      let i = plane * y + W * z;
      push(i);
      push(i + W - 1);
    }
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      push(plane * y + x);
      push(plane * y + W * (D - 1) + x);
    }
  for (let z = 0; z < D; z++)
    for (let x = 0; x < W; x++) {
      push(W * z + x);
      push(plane * (H - 1) + W * z + x);
    }
  while (head < tail) {
    let i = queue[head++],
      x = i % W,
      y = Math.floor(i / plane),
      z = Math.floor(i / W) % D;
    if (x > 0) push(i - 1);
    if (x < W - 1) push(i + 1);
    if (z > 0) push(i - W);
    if (z < D - 1) push(i + W);
    if (y > 0) push(i - plane);
    if (y < H - 1) push(i + plane);
    if (head % 262144 === 0) {
      await nextTick05();
      if (world !== w) throw Error("El proyecto cambió");
    }
  }
  return seen;
}
// Fast voxel ray traversal with camera and visibility cached for the entire gesture.
function rayPicker08() {
  let { e, f, r, u } = basis(),
    [sx, sy] = viewScale(),
    rect = canvas.getBoundingClientRect(),
    [W, H, D] = world.size,
    g = View100.mask?.grid || world.grid,
    plane = W * D,
    loY = +$("low").value,
    hiY = +$("high").value,
    shown = models.map(
      (m, i) => !!m?.faces.length && !hidden.has(world.palette[i].Name),
    );
  return (px, py) => {
    let nx = (((px - rect.left) / rect.width) * 2 - 1) / sx,
      ny = (1 - ((py - rect.top) / rect.height) * 2) / sy,
      ox = e[0],
      oy = e[1],
      oz = e[2],
      dx = f[0],
      dy = f[1],
      dz = f[2];
    if (ortho) {
      ox += r[0] * nx + u[0] * ny;
      oy += r[1] * nx + u[1] * ny;
      oz += r[2] * nx + u[2] * ny;
    } else {
      dx += r[0] * nx + u[0] * ny;
      dy += r[1] * nx + u[1] * ny;
      dz += r[2] * nx + u[2] * ny;
    }
    let from = 0,
      to = 1e7;
    for (let [o, d, mn, mx] of [
      [ox, dx, 0, W],
      [oy, dy, loY, hiY + 1],
      [oz, dz, 0, D],
    ]) {
      if (Math.abs(d) < 1e-10) {
        if (o < mn || o >= mx) return -1;
        continue;
      }
      let a = (mn - o) / d,
        b = (mx - o) / d;
      from = Math.max(from, Math.min(a, b));
      to = Math.min(to, Math.max(a, b));
    }
    if (to < from) return -1;
    let x = Math.floor(ox + dx * (from + 1e-6)),
      y = Math.floor(oy + dy * (from + 1e-6)),
      z = Math.floor(oz + dz * (from + 1e-6)),
      ix = Math.sign(dx),
      iy = Math.sign(dy),
      iz = Math.sign(dz),
      tx = dx ? ((ix > 0 ? x + 1 : x) - ox) / dx : Infinity,
      ty = dy ? ((iy > 0 ? y + 1 : y) - oy) / dy : Infinity,
      tz = dz ? ((iz > 0 ? z + 1 : z) - oz) / dz : Infinity,
      ax = dx ? Math.abs(1 / dx) : Infinity,
      ay = dy ? Math.abs(1 / dy) : Infinity,
      az = dz ? Math.abs(1 / dz) : Infinity;
    while (x >= 0 && x < W && y >= loY && y <= hiY && z >= 0 && z < D) {
      let i = x + W * z + plane * y;
      if (shown[g[i]] && View100.inside([x, y, z])) return i;
      if (tx <= ty && tx <= tz) {
        if (tx > to) break;
        x += ix;
        tx += ax;
      } else if (ty <= tz) {
        if (ty > to) break;
        y += iy;
        ty += ay;
      } else {
        if (tz > to) break;
        z += iz;
        tz += az;
      }
    }
    return -1;
  };
}
async function collectBlocks08(g) {
  let w = world,
    rect = canvas.getBoundingClientRect(),
    l = Math.max(rect.left, Math.min(g.x, g.endX)),
    r = Math.min(rect.right, Math.max(g.x, g.endX)),
    t = Math.max(rect.top, Math.min(g.y, g.endY)),
    b = Math.min(rect.bottom, Math.max(g.y, g.endY)),
    out = new Set();
  if (Math.hypot(r - l, b - t) < 5) {
    let i = rayPicker08()(g.endX, g.endY);
    if (i >= 0) out.add(i);
    return out;
  }
  if (g.kind === "visible") {
    let pickRay = rayPicker08(),
      step = Math.max(1, Math.ceil(Math.sqrt(((r - l) * (b - t)) / 300000))),
      tick = performance.now();
    for (let y = t + 0.5; y <= Math.max(t + 0.5, b); y += step) {
      for (let x = l + 0.5; x <= Math.max(l + 0.5, r); x += step) {
        let i = pickRay(x, y);
        if (i >= 0) out.add(i);
      }
      if (performance.now() - tick > 24) {
        await nextTick05();
        tick = performance.now();
        if (world !== w) throw Error("El proyecto cambió");
      }
    }
    return out;
  }
  let air = g.kind === "exterior" ? await outsideAir08(w) : null,
    [W, H, D] = w.size,
    plane = W * D,
    { e, f, r: vr, u } = basis(),
    [sx, sy] = viewScale(),
    lo = +$("low").value,
    hi = +$("high").value,
    shown = models.map(
      (m, i) => !!m?.faces.length && !hidden.has(w.palette[i].Name),
    ),
    tick = performance.now();
  for (let y = lo; y <= hi; y++) {
    for (let z = 0; z < D; z++)
      for (let x = 0; x < W; x++) {
        let i = x + W * z + plane * y;
        if (
          (View100.mask && !View100.mask.grid[i]) ||
          !shown[w.grid[i]] ||
          !View100.inside([x, y, z])
        )
          continue;
        if (
          air &&
          !(
            x === 0 ||
            x === W - 1 ||
            z === 0 ||
            z === D - 1 ||
            y === 0 ||
            y === H - 1 ||
            air[i - 1] ||
            air[i + 1] ||
            air[i - W] ||
            air[i + W] ||
            air[i - plane] ||
            air[i + plane]
          )
        )
          continue;
        let X = x + 0.5 - e[0],
          Y = y + 0.5 - e[1],
          Z = z + 0.5 - e[2],
          depth = X * f[0] + Y * f[1] + Z * f[2];
        if (!ortho && depth <= 0.04) continue;
        let q = ortho ? 1 : depth,
          px =
            rect.left +
            ((1 + ((X * vr[0] + Y * vr[1] + Z * vr[2]) * sx) / q) *
              rect.width) /
              2,
          py =
            rect.top +
            ((1 - ((X * u[0] + Y * u[1] + Z * u[2]) * sy) / q) * rect.height) /
              2;
        if (px >= l && px <= r && py >= t && py <= b) out.add(i);
      }
    if (performance.now() - tick > 24) {
      await nextTick05();
      tick = performance.now();
      if (world !== w) throw Error("El proyecto cambió");
    }
  }
  return out;
}
function moveSelect08(e) {
  let g = selectDrag08;
  if (!g) return;
  let r = canvas.getBoundingClientRect();
  g.endX = Math.max(r.left, Math.min(r.right, e.clientX));
  g.endY = Math.max(r.top, Math.min(r.bottom, e.clientY));
  Object.assign(box07.style, {
    left: Math.min(g.x, g.endX) - r.left + "px",
    top: Math.min(g.y, g.endY) - r.top + "px",
    width: Math.abs(g.x - g.endX) + "px",
    height: Math.abs(g.y - g.endY) + "px",
  });
  box07.classList.remove("invalid");
}
function cancelSelect08() {
  if (!selectDrag08) return;
  selectDrag08 = null;
  drag = null;
  box07.hidden = true;
  redraw = true;
}
async function finishSelect08(e) {
  let g = selectDrag08;
  if (!g) return;
  moveSelect08(e);
  cancelSelect08();
  selectBusy08 = true;
  let w = world,
    grid = w.grid,
    prior = blockSelection08() ? new Set(blockSet08) : new Set(),
    indicator = $("selectionWork095"),
    timer = setTimeout(() => {
      if (indicator) {
        indicator.hidden = false;
        indicator.textContent = "Seleccionando bloques…";
      }
    }, 180);
  try {
    const currentPicker = regionJob12;
    let next = await collectBlocks08(g);
    if (currentPicker !== regionJob12) return;
    if (world !== w || w.grid !== grid) return;
    if (g.action === "add") {
      for (let i of next) prior.add(i);
      next = prior;
    } else if (g.action === "remove") {
      for (let i of next) prior.delete(i);
      next = prior;
    }
    setBlocks08(next);
    notice(
      fmt(next.size) + " bloques seleccionados · clic derecho para acciones",
    );
  } catch (err) {
    console.error(err);
    notice(err.message, true);
  } finally {
    clearTimeout(timer);
    if (indicator) indicator.hidden = true;
    selectBusy08 = false;
    requestPreview();
  }
}
// Exact mass review: never modify the volume between selected blocks.
const priorScope08 = scopeDialog05;
scopeDialog05 = function (kind, provided = null, forced = null) {
  if (!blockSelection08()) return priorScope08(kind, provided, forced);
  let bounds = selectionBounds08();
  priorScope08(kind, provided, bounds);
  let el = $("scope05");
  if (!el) return;
  el.disabled = true;
  el.querySelector('option[value="coords"]').textContent =
    fmt(blockSet08.size) + " bloques seleccionados";
  $("coords05").hidden = true;
  let note = document.createElement("p");
  note.textContent =
    "Solo se modificarán los bloques seleccionados, no el volumen entre ellos.";
  $("previewScope05").before(note);
};
const priorCompute08 = computeMask05;
computeMask05 = async function (w, bounds, mapping) {
  exactMask08 = blockSelection08() ? new Set(blockSet08) : null;
  try {
    return await priorCompute08(w, bounds, mapping);
  } finally {
    exactMask08 = null;
  }
};
const priorCommit08 = commitMass05;
commitMass05 = async function (p) {
  clearBlocks08(false);
  return priorCommit08(p);
};
function exactPiece08(copy) {
  let [a, b] = selectionBounds08(),
    p = { size: b.map((v, i) => v - a[i] + 1), blocks: [] };
  for (let i of blockSet08) {
    let st = world.palette[world.grid[i]];
    if (st && !isAir(st.Name))
      p.blocks.push([
        ...coords(i).map((v, k) => v - a[k]),
        structuredClone(st),
      ]);
  }
  p.farm = extractFarm11(world, [a, b], blockSet08);
  if (!p.blocks.length && !p.farm?.entities.length)
    return notice("Selección vacía");
  if (copy) {
    selectedPiece = p;
    clearBlocks08();
    setTool("piece");
    notice("Haz clic para insertar la copia");
  } else {
    let name = prompt("Nombre de la pieza", "Pieza " + (pieces.length + 1));
    if (!name) return;
    pieces.push({ id: uid(), name, ...p });
    dbSet("pieces", pieces)
      .then(() => notice("Pieza guardada"))
      .catch((e) => notice(e.message, true));
  }
}
function blockMenu08(ev) {
  let menu = $("orientation");
  orientationTicket++;
  menu.classList.remove("compact-orient07");
  menu.classList.add("region-menu07");
  menu.replaceChildren();
  let actions = [
    ["Borrar", "×", () => scopeDialog05("erase")],
    ["Reemplazar", "⇄", () => scopeDialog05("replace")],
    [
      "Materiales",
      "▦",
      () => {
        selectedMaterials = new Set(
          [...blockSet08].map((i) => world.palette[world.grid[i]].Name),
        );
        $("materialSel06").click();
        renderMaterials();
        notice(
          "Materiales de la selección · acciones limitadas a los bloques seleccionados",
        );
      },
    ],
    ["Duplicar", "⧉", () => exactPiece08(true)],
    ["Guardar pieza", "◇", () => exactPiece08(false)],
    ["Deseleccionar", "⊘", () => clearBlocks08()],
  ];
  let grid = document.createElement("div");
  grid.className = "region-wheel07";
  let center = document.createElement("div");
  center.className = "region-center07";
  center.innerHTML =
    "<strong>Bloques</strong><small>" + fmt(blockSet08.size) + "</small>";
  grid.append(center);
  actions.forEach(([name, icon, fn], i) => {
    let b = document.createElement("button");
    b.className = "region-action07" + (i === 0 ? " danger-button" : "");
    b.style.setProperty("--a", `${i * 60 - 90}deg`);
    let sym = document.createElement("b");
    sym.textContent = icon;
    let text = document.createElement("span");
    text.textContent = name;
    b.append(sym, text);
    b.onclick = () => {
      menu.hidden = true;
      if (blockSelection08()) fn();
    };
    grid.append(b);
  });
  menu.append(grid);
  let small = document.createElement("small");
  small.textContent = "Clic fuera o Esc para cerrar";
  menu.append(small);
  menu.hidden = false;
  position07(menu, ev);
}
// Continuous stroke: input is sampled on movement, never on a stationary timer.
function recordStroke08(edits) {
  let s = recording08;
  if (!s || s.world !== world) return false;
  for (let [i, a, b] of edits) {
    if (s.history.has(i)) s.history.get(i)[2] = b;
    else s.history.set(i, [i, a, b]);
  }
  return true;
}
function enqueueStroke08(s, e) {
  if (!s || s.closed || s.world !== world || e.ctrlKey || spaceHeld) return;
  let x = e.clientX,
    y = e.clientY,
    old = s.last,
    steps = old
      ? Math.min(
          120,
          Math.max(1, Math.ceil(Math.hypot(x - old[0], y - old[1]) / 3)),
        )
      : 1;
  if (old && Math.hypot(x - old[0], y - old[1]) < 1) return;
  if (s.tool === "generator")
    steps = Math.min(
      steps,
      Math.max(1, Math.floor(100000 / Math.max(1, s.points.length))),
    );
  let r = canvas.getBoundingClientRect();
  for (let j = 1; j <= steps; j++) {
    let px = old ? old[0] + ((x - old[0]) * j) / steps : x,
      py = old ? old[1] + ((y - old[1]) * j) / steps : y;
    if (px < r.left || px >= r.right || py < r.top || py >= r.bottom) continue;
    let hit = pick({ clientX: px, clientY: py }, s.history),
      p = ["place", "generator"].includes(s.tool) ? hit?.place : hit?.hit;
    if (!p) continue;
    let i = index(...p);
    if (i < 0 || s.visited.has(i)) continue;
    s.visited.add(i);
    if (s.tool === "generator") {
      if (!s.points.length) continue;
      let cells = s.points.map((q) => index(...add(p, q)));
      if (cells.some((i) => i < 0)) continue;
      for (let q of cells) s.pending.add(q);
    } else if (s.tool === "eraseBox") {
      for (let q of boxIndices(
        p,
        p.map((v) => v + s.n - 1),
      ))
        s.pending.add(q);
    } else s.pending.add(i);
  }
  s.last = [x, y];
  pumpStroke08(s);
}
function pumpStroke08(s) {
  if (s.running || !s.pending.size) return;
  s.running = true;
  s.promise = (async () => {
    editing = true;
    try {
      while (s.pending.size && s.world === world) {
        let next = [...s.pending];
        s.pending.clear();
        if (["place", "generator"].includes(s.tool) && s.id === null)
          s.id = await stateId(s.block);
        if (s.world !== world) break;
        recording08 = s;
        await applyChanges(
          next.map((i) => [
            i,
            ["place", "generator"].includes(s.tool) ? s.id : 0,
          ]),
        );
        recording08 = null;
      }
    } catch (e) {
      notice(e.message, true);
      s.pending.clear();
    } finally {
      recording08 = null;
      editing = false;
      s.running = false;
      requestPreview();
      if (s.pending.size && s.world === world) pumpStroke08(s);
    }
  })();
}
function finishStroke08() {
  let s = stroke08;
  if (!s) return Promise.resolve();
  if (s.finish) return s.finish;
  s.closed = true;
  drag = null;
  return (s.finish = (async () => {
    while (s.running) await s.promise;
    if (s.world === world && s.history.size) {
      let edits = [...s.history.values()].filter((e) => e[1] !== e[2]);
      if (edits.length) {
        history.push(edits);
        trimHistory05();
        redo = [];
        $("undo").disabled = false;
        $("redo").disabled = true;
        scheduleSave();
      }
    }
    if (stroke08 === s) stroke08 = null;
    redraw = true;
  })());
}
const priorUndo08 = undoEdit;
undoEdit = function (reverse = false) {
  if (stroke08) {
    finishStroke08().then(() => priorUndo08(reverse));
    return;
  }
  priorUndo08(reverse);
  regionCountKey08 = "";
  selectionPanel06();
};
const down08 = canvas.onpointerdown,
  move08 = canvas.onpointermove,
  up08 = canvas.onpointerup,
  cancel08 = canvas.onpointercancel,
  context08 = canvas.oncontextmenu;
canvas.onpointerdown = (e) => {
  if (selectBusy08 || stroke08?.closed) return;
  if (
    e.button === 0 &&
    world &&
    mode === "edit" &&
    !massPreview05 &&
    !spaceHeld
  ) {
    let selecting = e.ctrlKey || tool === "select";
    if (selecting && modeSelect08.value !== "region") {
      e.preventDefault();
      canvas.focus();
      canvas.setPointerCapture(e.pointerId);
      $("orientation").hidden = true;
      selectDrag08 = {
        x: e.clientX,
        y: e.clientY,
        endX: e.clientX,
        endY: e.clientY,
        kind: modeSelect08.value,
        action:
          e.ctrlKey && e.shiftKey ? "remove" : e.shiftKey ? "add" : "replace",
      };
      drag = { region: true };
      hover = null;
      clearPreview();
      box07.hidden = false;
      moveSelect08(e);
      return;
    }
    if (selecting && modeSelect08.value === "region") {
      clearBlocks08();
      if (!e.ctrlKey && tool === "select") {
        let { f } = basis(),
          axis = f.map(Math.abs).indexOf(Math.max(...f.map(Math.abs))),
          hit = pick(e)?.hit,
          plane = hit
            ? hit[axis] + 0.5
            : Math.max(0.5, Math.min(world.size[axis] - 0.5, target[axis]));
        e.preventDefault();
        canvas.focus();
        canvas.setPointerCapture(e.pointerId);
        $("orientation").hidden = true;
        regionDrag07 = {
          x: e.clientX,
          y: e.clientY,
          axis,
          plane,
          previous: selection?.map((p) => p.slice()) || null,
          first,
          valid: false,
        };
        drag = { region: true };
        hover = null;
        first = null;
        clearPreview();
        box07.hidden = false;
        box07.style.width = "0px";
        box07.style.height = "0px";
        return;
      }
      return down08(e);
    }
    if (
      ["place", "erase", "eraseBox", "generator"].includes(tool) &&
      !(tool === "eraseBox" && e.shiftKey) &&
      !editing
    ) {
      if (["place", "generator"].includes(tool) && !activeBlock)
        return notice("Selecciona un bloque", true);
      e.preventDefault();
      canvas.focus();
      canvas.setPointerCapture(e.pointerId);
      $("orientation").hidden = true;
      clearBlocks08();
      selection = null;
      selectionPanel06();
      stroke08 = {
        world,
        tool,
        block: ["place", "generator"].includes(tool)
          ? structuredClone(activeBlock)
          : null,
        points: tool === "generator" && generated ? shapePoints(generated) : [],
        id: null,
        n:
          tool === "eraseBox"
            ? Math.min(64, Math.max(1, +$("brushSize").value || 3))
            : 1,
        visited: new Set(),
        pending: new Set(),
        history: new Map(),
        last: null,
        running: false,
        closed: false,
      };
      drag = { stroke: true };
      enqueueStroke08(stroke08, e);
      return;
    }
  }
  down08(e);
};
canvas.onpointermove = (e) => {
  if (selectDrag08) {
    moveSelect08(e);
    return;
  }
  if (stroke08) {
    if (!stroke08.closed) {
      if (e.ctrlKey || spaceHeld) {
        stroke08.last = null;
        return;
      }
      enqueueStroke08(stroke08, e);
      hover = pick(e);
      $("coord").textContent =
        hover?.hit?.join(" / ") || hover?.place?.join(" / ") || "—";
      redraw = true;
    }
    return;
  }
  move08(e);
};
canvas.onpointerup = (e) => {
  if (selectDrag08) {
    finishSelect08(e);
    return;
  }
  if (stroke08) {
    if (!stroke08.closed) enqueueStroke08(stroke08, e);
    finishStroke08();
    return;
  }
  up08(e);
};
canvas.onpointercancel = (e) => {
  if (selectDrag08) cancelSelect08();
  else if (stroke08) finishStroke08();
  else cancel08(e);
};
canvas.oncontextmenu = (e) => {
  if (selectBusy08 || stroke08) {
    e.preventDefault();
    return;
  }
  if (blockSelection08() && mode === "edit" && !massPreview05) {
    e.preventDefault();
    blockMenu08(e);
  } else context08(e);
};
window.addEventListener("blur", () => {
  cancelSelect08();
  finishStroke08();
});
document.addEventListener(
  "keydown",
  (e) => {
    if (e.key === "Escape" && selectDrag08) {
      cancelSelect08();
      e.stopImmediatePropagation();
      return;
    }
    if (
      e.key === "Escape" &&
      blockSelection08() &&
      !$("dialog").open &&
      $("orientation").hidden &&
      !massPreview05
    ) {
      clearBlocks08();
      e.stopImmediatePropagation();
    }
  },
  true,
);

// Do not save a half-applied stroke or leave it open when capture is lost.
const saveBase08 = saveCurrent;
saveCurrent = async function () {
  if (stroke08) await finishStroke08();
  return saveBase08();
};
canvas.addEventListener("lostpointercapture", () => {
  if (selectDrag08) cancelSelect08();
  if (stroke08 && !stroke08.closed) finishStroke08();
});
