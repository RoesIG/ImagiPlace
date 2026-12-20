// 0.7 — direct rectangular selection in the 3D viewport, with explicit depth.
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
function rectBounds07(g, x, y) {
  let a = g.axis,
    points = [
      [g.x, g.y],
      [g.x, y],
      [x, g.y],
      [x, y],
    ].map(([x, y]) => plane07(x, y, a, g.plane));
  if (points.some((p) => !p)) return null;
  let lo = [],
    hi = [];
  for (let k = 0; k < 3; k++) {
    if (k === a) {
      lo[k] = 0;
      hi[k] = world.size[k] - 1;
      continue;
    }
    let min = Math.min(...points.map((p) => p[k])),
      max = Math.max(...points.map((p) => p[k]));
    if (max < 0 || min >= world.size[k]) return null;
    lo[k] = Math.max(0, Math.floor(min));
    hi[k] = Math.min(world.size[k] - 1, Math.floor(max));
  }
  lo[1] = Math.max(lo[1], +$("low").value);
  hi[1] = Math.min(hi[1], +$("high").value);
  return lo.some((v, k) => v > hi[k]) ? null : [lo, hi];
}
function endRegion07(cancel = false) {
  if (!regionDrag07) return;
  let g = regionDrag07;
  regionDrag07 = null;
  drag = null;
  box07.hidden = true;
  if (cancel) {
    selection = g.previous;
    first = g.first;
  } else if (!g.valid) {
    selection = g.previous;
    first = g.first;
    notice(
      "No se delimitó una región válida. Prueba la vista Superior o Frontal.",
      true,
    );
  } else {
    first = null;
    notice("Región seleccionada · clic derecho para acciones");
    selectionPanel06();
  }
  redraw = true;
  requestPreview();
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
    e.preventDefault();
    canvas.focus();
    canvas.setPointerCapture(e.pointerId);
    $("orientation").hidden = true;
    let { f } = basis(),
      axis = f.map(Math.abs).indexOf(Math.max(...f.map(Math.abs))),
      hit = pick(e)?.hit,
      plane = hit
        ? hit[axis] + 0.5
        : Math.max(0.5, Math.min(world.size[axis] - 0.5, target[axis]));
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
  screenDown07(e);
};
canvas.onpointermove = (e) => {
  if (!regionDrag07) return screenMove07(e);
  let g = regionDrag07,
    r = canvas.getBoundingClientRect(),
    x = Math.max(r.left, Math.min(r.right, e.clientX)),
    y = Math.max(r.top, Math.min(r.bottom, e.clientY));
  Object.assign(box07.style, {
    left: Math.min(g.x, x) - r.left + "px",
    top: Math.min(g.y, y) - r.top + "px",
    width: Math.abs(x - g.x) + "px",
    height: Math.abs(y - g.y) + "px",
  });
  let b = rectBounds07(g, x, y);
  g.valid = !!b && Math.hypot(x - g.x, y - g.y) >= 6;
  if (g.valid) selection = b;
  else selection = g.previous;
  box07.classList.toggle("invalid", !g.valid);
  redraw = true;
  return;
};
canvas.onpointerup = (e) => {
  if (regionDrag07) {
    canvas.onpointermove(e);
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
    if (regionDrag07) {
      e.stopImmediatePropagation();
      e.preventDefault();
    }
  },
  { capture: true, passive: false },
);
function position07(menu, ev) {
  let r = canvas.getBoundingClientRect();
  menu.style.left =
    Math.max(
      4,
      Math.min(
        r.width - menu.offsetWidth - 5,
        ev ? ev.clientX - r.left - menu.offsetWidth / 2 : 85,
      ),
    ) + "px";
  menu.style.top =
    Math.max(
      4,
      Math.min(
        r.height - menu.offsetHeight - 5,
        ev ? ev.clientY - r.top - menu.offsetHeight / 2 : 20,
      ),
    ) + "px";
}
function regionMenu07(ev) {
  let menu = $("orientation");
  orientationTicket++;
  menu.classList.remove("compact-orient07");
  menu.classList.add("region-menu07");
  menu.replaceChildren();
  let actions = [
    [
      "Borrar",
      "×",
      () =>
        scopeDialog05(
          "erase",
          null,
          selection.map((a) => a.slice()),
        ),
    ],
    [
      "Reemplazar",
      "⇄",
      () =>
        scopeDialog05(
          "replace",
          null,
          selection.map((a) => a.slice()),
        ),
    ],
    ["Materiales", "▦", () => $("materialSel06").click()],
    ["Ajustar", "⌗", () => openMap06()],
    ["Más acciones", "◇", () => $("moreSel06").click()],
    ["Deseleccionar", "⊘", () => $("clearSel06").click()],
  ];
  let grid = document.createElement("div");
  grid.className = "region-wheel07";
  let center = document.createElement("div");
  center.className = "region-center07";
  center.innerHTML =
    "<strong>Región</strong><small>" +
    selection[1].map((v, i) => v - selection[0][i] + 1).join(" × ") +
    "</small>";
  grid.append(center);
  actions.forEach(([name, icon, fn], i) => {
    let b = document.createElement("button");
    b.className = "region-action07" + (i === 0 ? " danger-button" : "");
    b.style.setProperty("--a", `${i * 60 - 90}deg`);
    let symbol = document.createElement("b");
    symbol.textContent = icon;
    let label = document.createElement("span");
    label.textContent = name;
    b.append(symbol, label);
    b.onclick = () => {
      menu.hidden = true;
      if (selection) fn();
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
