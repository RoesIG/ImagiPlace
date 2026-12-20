// Drag between two cells in project coordinates. Air between the endpoints is included.
const box07 = document.createElement("div");
box07.id = "dragBox07";
box07.hidden = true;
canvas.parentElement.append(box07);
let regionDrag07 = null;
const screenDown07 = canvas.onpointerdown,
  screenMove07 = canvas.onpointermove,
  screenUp07 = canvas.onpointerup,
  screenCancel07 = canvas.onpointercancel;
function ray07(x, y) {
  let rect = canvas.getBoundingClientRect(),
    nx = ((x - rect.left) / rect.width) * 2 - 1,
    ny = 1 - ((y - rect.top) / rect.height) * 2,
    { e, f, r, u } = basis(),
    [sx, sy] = viewScale();
  return {
    o: ortho ? add(e, add(mul(r, nx / sx), mul(u, ny / sy))) : e,
    d: ortho ? f : add(f, add(mul(r, nx / sx), mul(u, ny / sy))),
  };
}
function plane07(x, y, a, v) {
  let { o, d } = ray07(x, y);
  if (Math.abs(d[a]) < 1e-7) return null;
  let t = (v - o[a]) / d[a];
  return t < 0 ? null : add(o, mul(d, t));
}
function regionCell07(x, y) {
  const lo = +$("low").value,
    hi = +$("high").value;
  const hit = pick({ clientX: x, clientY: y }, null, false, false)?.hit;
  if (hit) return hit;
  // Empty space uses the visible floor. A ray parallel to the floor can
  // still point at an air cell on the front face of a side elevation.
  const { d } = ray07(x, y);
  let axis = 1,
    plane = lo;
  if (Math.abs(d[axis]) < 1e-7) {
    const b = View100.bounds(world, lo, hi);
    axis = Math.abs(d[0]) > Math.abs(d[2]) ? 0 : 2;
    plane = d[axis] > 0 ? b[axis] + 0.5 : b[axis + 3] + 0.5;
  }
  const p = plane07(x, y, axis, plane)?.map(Math.floor);
  if (!p) return null;
  if (axis === 1) p[1] = lo;
  return index(...p) >= 0 && p[1] >= lo && p[1] <= hi && View100.inside(p)
    ? p
    : null;
}
function rectBounds07(g, x, y) {
  const b = g.start && regionCell07(x, y);
  if (!b) return null;
  return [
    g.start.map((v, k) => Math.min(v, b[k])),
    g.start.map((v, k) => Math.max(v, b[k])),
  ];
}
function endRegion07(cancel = false) {
  const g = regionDrag07;
  if (!g) return;
  regionDrag07 = null;
  drag = null;
  box07.hidden = true;
  const same = g.grid === world?.grid;
  if (cancel && same) {
    selection = g.previous;
    first = g.first;
  } else if (!g.valid || !same) {
    selection = null;
    first = null;
    if (!cancel)
      notice(
        "Marca ambos extremos dentro del proyecto. Usa A y B para elegir altura.",
        true,
      );
  } else {
    first = null;
    notice("Región seleccionada · clic derecho para acciones");
  }
  regionCountKey08 = "";
  if (same && mode === "edit") drawLines();
  else selectionPanel06();
}
function startRegion07(e) {
  e.preventDefault();
  canvas.focus();
  canvas.setPointerCapture(e.pointerId);
  $("orientation").hidden = true;
  const x = e.clientX,
    y = e.clientY,
    start = regionCell07(x, y);
  regionDrag07 = {
    start,
    grid: world.grid,
    previous: selection,
    first,
    valid: !!start,
  };
  selection = start ? [start.slice(), start.slice()] : null;
  drag = { region: true };
  hover = null;
  first = null;
  previewSerial++;
  if (previewReady || shapePreview121) clearPreview();
  box07.hidden = true;
  drawLines();
}
canvas.onpointerdown = (e) => {
  if (
    e.button === 0 &&
    e.ctrlKey &&
    world &&
    mode === "edit" &&
    !massPreview05 &&
    !spaceHeld
  ) {
    startRegion07(e);
    return;
  }
  screenDown07(e);
};
function updateRegion07(e) {
  let g = regionDrag07,
    r = canvas.getBoundingClientRect(),
    x = Math.max(r.left, Math.min(r.right, e.clientX)),
    y = Math.max(r.top, Math.min(r.bottom, e.clientY));
  let b = rectBounds07(g, x, y);
  // The screen-aligned rectangle is misleading at oblique angles.
  // The 3D outline alone follows the two voxel endpoints.
  g.valid = !!b;
  selection = b;
}
canvas.onpointermove = (e) => {
  if (!regionDrag07) return screenMove07(e);
  updateRegion07(e);
  // The outline is on an independent canvas. Leave the 3D buffers alone.
  const g = regionDrag07;
  if (g.drawing) return;
  g.drawing = true;
  requestAnimationFrame(() => {
    g.drawing = false;
    if (regionDrag07 === g && world?.grid === g.grid) drawLines();
  });
};
canvas.onpointerup = (e) => {
  if (regionDrag07) {
    updateRegion07(e);
    endRegion07();
    return;
  }
  screenUp07(e);
};
canvas.onpointercancel = (e) => {
  if (regionDrag07) endRegion07(true);
  else screenCancel07(e);
};
window.addEventListener("blur", () => endRegion07(true));
canvas.addEventListener(
  "wheel",
  (e) => {
    if (menu093) return;
    if (regionDrag07) {
      e.stopImmediatePropagation();
      e.preventDefault();
    }
  },
  { capture: true, passive: false },
);
// Iterate only the selected rows. Never allocate a list of all cells of a box.
function* selectedCells121() {
  if (blockSelection08()) {
    yield* blockSet08;
    return;
  }
  if (!selection) return;
  const [a, b] = selection,
    [W, , D] = world.size;
  for (let y = a[1]; y <= b[1]; y++)
    for (let z = a[2]; z <= b[2]; z++) {
      const row = W * (z + D * y);
      for (let i = row + a[0]; i <= row + b[0]; i++)
        if (world.grid[i] && !isAir(world.palette[world.grid[i]].Name)) yield i;
    }
}
function regionMenu07(ev) {
  if (selection) selectionMenu121(ev, false);
}
canvas.oncontextmenu = (e) => {
  e.preventDefault();
  if (mode !== "edit" || massPreview05 || regionDrag07) return;
  if (selection) regionMenu07(e);
  else orientationMenu(e);
};
// Esc first closes the menu; another Esc clears the current selection.
document.addEventListener(
  "keydown",
  (e) => {
    if (e.key !== "Escape" || $("dialog").open || !world || $("studio").hidden)
      return;
    if (menu093) return;
    if (regionDrag07) {
      endRegion07(true);
      e.stopImmediatePropagation();
      return;
    }
    if (!$("orientation").hidden) {
      $("orientation").hidden = true;
      e.stopImmediatePropagation();
      return;
    }
    if (selection && !massPreview05) {
      selection = null;
      first = null;
      selectionPanel06();
      redraw = true;
      e.stopImmediatePropagation();
    }
  },
  true,
);
let originalMode07 = setMode;
setMode = function (m) {
  endRegion07(true);
  if (anchor093 === canvas) closeMenu093();
  originalMode07(m);
  if (m === "edit")
    $("viewHint").textContent =
      "Ctrl + arrastrar: seleccionar · Clic derecho: acciones / orientación · Espacio + arrastrar: girar · Rueda: zoom";
};
// Make the direct orientation control independent of a region selection.
$("orientationButton").onclick = () => orientationMenu(null);

// Keep material cards stable while single-block edits change only their counters.
function refreshEdit07(edits) {
  if (mode !== "edit" || String(project.active) !== $("variant").value) {
    refresh();
    return;
  }
  let names = new Set();
  for (let [, a, b] of edits) {
    names.add(world.palette[a]?.Name);
    names.add(world.palette[b]?.Name);
  }
  let rows = new Map(
      [...$("materials").querySelectorAll("[data-material]")].map((el) => [
        el.dataset.material,
        el,
      ]),
    ),
    q = $("materialSearch").value.toLowerCase(),
    need = false;
  for (let n of names) {
    if (
      !n ||
      isAir(n) ||
      (!label(n).toLowerCase().includes(q) && !short(n).includes(q))
    )
      continue;
    let row = rows.get(n),
      c = world.counts.get(n) || 0;
    if ((!row && c) || (row && !c)) {
      need = true;
      break;
    }
    if (row) {
      row.querySelector(".num").innerHTML =
        fmt(c) + `<small>≈ ${Math.floor(c / 64)}×64 + ${c % 64}</small>`;
    }
  }
  $("blockCount").textContent = fmt(world.total) + " bloques";
  $("materialCount").textContent = world.counts.size;
  $("undo").disabled = !history.length;
  $("redo").disabled = !redo.length;
  if (need) renderMaterials();
  else updateMatSelected();
}
