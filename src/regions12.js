"use strict";
// The work box is never inserted into the grid. A corner refers to a cell, not a vertex.
let regionJob12 = null;
const markersPanel12 = inspector11(
  "markersPanel12",
  "Marcadores A y B",
  326,
  576,
);
const boxHost12 = markersPanel12.querySelector(".inside11");
function markerBounds12([a, b]) {
  return [Math.min, Math.max].map((fn) => a.pos.map((x, i) => fn(x, b.pos[i])));
}
const isMarker12 = () => regionJob12?.type === "markers";
function rememberSelection12() {
  return {
    kind: modeSelect08.value,
    region: structuredClone(selection),
    exact: blockSelection08() ? new Set(blockSet08) : null,
    first: structuredClone(first),
    tool,
  };
}
function restoreSelection12(s) {
  if (modeSelect08.value !== s.kind) {
    modeSelect08.value = s.kind;
    modeSelect08.onchange();
  }
  if (tool !== s.tool) setTool(s.tool);
  if (s.exact) setBlocks08(s.exact);
  else {
    clearBlocks08();
    selection = s.region;
    selectionPanel06();
  }
  first = s.first;
  redraw = true;
}
function point12(p) {
  return { pos: p.slice(), base: p.slice() };
}
function regionStart12(type, finish) {
  if (
    !active100() ||
    mode !== "edit" ||
    selectBusy08 ||
    stroke08 ||
    massPreview05 ||
    recordingBuilding09 ||
    editing ||
    regionJob12
  ) {
    notice("Termina la operación actual para delimitar una región.", true);
    return;
  }
  closeDialog();
  closeMenu093();
  $("orientation").hidden = true;
  const job = (regionJob12 = {
    type,
    finish,
    world,
    prev: rememberSelection12(),
    armed: farmView11.armed,
  });
  farmView11.armed = null;
  if (farmView11.active) syncFarm11();
  hover = null;
  clearPreview();
  markersPanel12.querySelector("strong").textContent =
    type === "markers" ? "Marcadores A y B" : "Seleccionar para IA";
  markersPanel12.querySelector("button").onclick = () => endRegion12(false);
  markersPanel12.open11();
  document.body.classList.add("working12");
  canvas.focus({ preventScroll: true });
  return job;
}
function endRegion12(confirm, action) {
  const j = regionJob12;
  if (!j) return;
  if (j.type === "current") {
    if (confirm && (regionDrag07 || selectDrag08 || selectBusy08))
      return notice("Espera a que termine la selección.");
    if (!confirm) {
      endRegion07(true);
      cancelSelect08();
    }
  }
  if (
    confirm &&
    j.type === "markers" &&
    (!j.points[1] || !j.points[0] || !markerInputs12())
  )
    return;
  if (confirm && j.type === "current" && !selection && !blockSelection08())
    return notice("Selecciona primero una región o bloques.", true);
  markersPanel12.hidden = true;
  boxHost12.replaceChildren();
  regionJob12 = null;
  syncCursor12();
  delete document.body.dataset.marker;
  document.body.classList.remove("working12");
  if (world !== j.world) return;
  if (j.type === "current") {
    if (!confirm) restoreSelection12(j.prev);
    else if (tool !== j.prev.tool) {
      const cur = rememberSelection12();
      cur.tool = j.prev.tool;
      restoreSelection12(cur);
    }
  }
  farmView11.armed = j.armed;
  if (farmView11.active) syncFarm11();
  if (confirm && j.type === "markers" && !j.finish) {
    setSelection093("region");
    clearBlocks08();
    selection = markerBounds12(j.points);
    first = null;
    regionCountKey08 = "";
    selectionPanel06();
    materialRange100();
  }
  redraw = true;
  requestPreview();
  if (j.finish) j.finish(confirm ? j.points : null);
  else if (confirm && action === "replace")
    scopeDialog05("replace", null, selection);
  else if (confirm && action === "export") exportRegion12();
  else if (confirm && action === "ai") {
    const d = draft12();
    d.points = structuredClone(j.points);
    d.scope = "markers";
    d.photo = false;
    d.allow = false;
    hub100();
  }
}
function startCurrent12(finish) {
  const j = regionStart12("current", finish);
  if (!j) return;
  setTool("select");
  boxHost12.innerHTML = `<p>Arrastra en el visor. Cambia el modo para seleccionar una región o una máscara de bloques.</p><label class="field">Modo<select id="method12">${Object.entries(
    selectionNames093,
  )
    .map(([k, n]) => `<option value="${k}">${n}</option>`)
    .join(
      "",
    )}</select></label><p id="live12"></p><div class="bar12"><button id="cancelZone12">Cancelar</button><button id="returnZone12" class="primary">Usar selección</button></div>`;
  $("method12").value = modeSelect08.value;
  $("method12").onchange = (e) => setSelection093(e.target.value);
  $("returnZone12").onclick = () => endRegion12(true);
  $("cancelZone12").onclick = () => endRegion12(false);
  selectionPanel06();
}
const priorSelection12 = selectionPanel06;
selectionPanel06 = function () {
  priorSelection12();
  if ($("live12"))
    $("live12").textContent = status08.hidden
      ? "Sin selección"
      : status08.textContent;
};
function startMarkers12(points = null, finish = null, margin = 0) {
  const j = regionStart12("markers", finish);
  if (!j) return;
  Object.assign(j, {
    points: points ? structuredClone(points) : [null, null],
    active: points ? 1 : 0,
    preview: true,
    margin,
    global: false,
  });
  document.body.dataset.marker = "on";
  boxHost12.innerHTML = `<small id="hintMarks12"></small>
 <div id="ab12" class="bar12">${["A", "B"].map((n, i) => `<button data-idx="${i}"><b>${n}</b><span id="point${i}x12"></span></button>`).join("")}</div>
 <div class="bar12" id="markFrame12"><b>Posición</b><button id="viaFields12">Escribir</button><select id="coordSpace12" aria-label="Coordenadas"><option value="local">Local</option><option value="world">Mundo</option></select></div>
 <section id="markerFields12">${[1, 0, 2].map((i) => `<div class="axis12"><label for="axis${i}x12">${["X", "Altura Y", "Z"][i]}</label><button aria-label="Bajar ${"XYZ"[i]}" data-step="-1" data-axis="${i}">−</button><input id="axis${i}x12" type="number" step="1" required><button aria-label="Subir ${"XYZ"[i]}" data-step="1" data-axis="${i}">+</button></div>`).join("")}</section>
 <div class="bar12"><button id="resetPoint12">Volver a superficie</button><button id="repoint12">Recolocar</button></div>
 <label><input type="checkbox" id="previewBox12" checked> Vista previa del volumen</label>
 <div id="measureBox12" aria-live="polite"></div>
 ${finish ? "" : '<div class="bar12" id="afterMarks12"><select id="regionUse12" aria-label="Acción al confirmar"><option value="">Dejar seleccionada</option><option value="ai">Preparar IA</option><option value="replace">Reemplazar materiales</option><option value="export">Exportar .litematic</option></select></div>'}
 <div class="bar12"><button id="cancelZone12">Cancelar</button><button class="primary" id="confirmZone12">${finish ? "Usar región" : "Confirmar"}</button></div>`;
  for (const b of boxHost12.querySelectorAll("[data-idx]"))
    b.onclick = () => {
      j.active = +b.dataset.idx;
      updateMarkers12();
    };
  $("viaFields12").onclick = () => {
    if (!j.points[j.active])
      j.points[j.active] = point12(
        j.points[1 - j.active]?.pos || world.size.map((n) => Math.floor(n / 2)),
      );
    updateMarkers12();
    $("axis1x12").focus();
    $("axis1x12").select();
  };
  $("coordSpace12").onchange = (e) => {
    j.global = e.target.value === "world";
    updateMarkers12();
  };
  $("resetPoint12").onclick = () => {
    const m = j.points[j.active];
    if (m) m.pos = m.base.slice();
    updateMarkers12();
  };
  $("repoint12").onclick = () => {
    canvas.focus();
    $("hintMarks12").textContent =
      "Haz clic en la nueva superficie de " + "AB"[j.active] + ".";
  };
  $("previewBox12").onchange = (e) => {
    j.preview = e.target.checked;
    drawLines();
  };
  $("confirmZone12").onclick = () => endRegion12(true, $("regionUse12")?.value);
  $("cancelZone12").onclick = () => endRegion12(false);
  for (const b of boxHost12.querySelectorAll("[data-step]"))
    b.onclick = () => {
      const i = +b.dataset.axis,
        p = j.points[j.active];
      if (!p) return;
      p.pos[i] = Math.min(
        world.size[i] - 1,
        Math.max(0, p.pos[i] + Number(b.dataset.step)),
      );
      updateMarkers12();
    };
  for (let i = 0; i < 3; i++) {
    const input = $("axis" + i + "x12");
    input.oninput = () => {
      const m = j.points[j.active];
      if (!m) return;
      if (input.validity.valid)
        m.pos[i] = input.valueAsNumber - (j.global ? world.min[i] : 0);
      updateMarkers12(true);
    };
  }
  updateMarkers12();
}
function markerInputs12() {
  return [...boxHost12.querySelectorAll("input[type=number]")].every(
    (el) => el.validity.valid,
  );
}
// A thin selection in a tall island must not scan all X/Z columns in each Y slice.
function boxCount12(w, [lo, hi]) {
  const [W, , D] = w.size,
    flags = w.palette.map((s) => Number(!isAir(s.Name)));
  let count = 0;
  for (let y = lo[1]; y <= hi[1]; y++)
    for (let z = lo[2]; z <= hi[2]; z++) {
      const offset = W * (z + D * y);
      for (let i = offset + lo[0], end = offset + hi[0]; i <= end; i++)
        count += flags[w.grid[i]];
    }
  return count;
}
function scheduleBox12(j) {
  if (j.drawing) return;
  j.drawing = true;
  requestAnimationFrame(() => {
    j.drawing = false;
    if (regionJob12 === j) drawLines();
  });
}
function updateMarkers12(typing = false) {
  const j = regionJob12,
    p = j.points[j.active],
    base = j.global ? world.min : [0, 0, 0];
  for (let i = 0; i < 2; i++) {
    const el = $("point" + i + "x12"),
      active = j.active === i;
    el.textContent = j.points[i]
      ? add(j.points[i].pos, base).join(" · ")
      : "Sin colocar";
    el.parentNode.classList.toggle("active", active);
    el.parentNode.setAttribute("aria-pressed", active);
  }
  $("hintMarks12").textContent =
    `Pulsa una superficie para ${p ? "recolocar" : "fijar"} ${"AB"[j.active]}. Puedes ajustar la altura en el aire.`;
  for (let i = 0; i < 3; i++) {
    const input = $("axis" + i + "x12");
    input.disabled = !p;
    input.min = base[i];
    input.max = base[i] + world.size[i] - 1;
    if (!typing) input.value = p ? p.pos[i] + base[i] : "";
  }
  for (const b of boxHost12.querySelectorAll("[data-step],#resetPoint12"))
    b.disabled = !p;
  const both = j.points.every(Boolean),
    valid = markerInputs12();
  $("confirmZone12").disabled = !both || !valid;
  let stat = $("measureBox12");
  if (!valid)
    stat.textContent = "Usa una coordenada entera dentro del proyecto.";
  else if (!both)
    stat.textContent = "Marca las dos esquinas para medir el espacio.";
  else {
    const b = markerBounds12(j.points),
      n = volume12(b),
      dims = dim12(b);
    stat.innerHTML = `<b>${dims.join(" × ")} · Y ${b[0][1] + base[1]} – ${b[1][1] + base[1]}</b><span>${fmt(n)} celdas${n <= 300000 ? " · " + fmt(boxCount12(world, b)) + " bloques" : ""}</span>${j.margin ? "<small>Gris · entorno de consulta</small>" : ""}`;
  }
  scheduleBox12(j);
  syncCursor12();
}
function putPoint12(hit) {
  const j = regionJob12;
  if (!hit || !hit.every((n, k) => n >= 0 && n < world.size[k]))
    return notice("Elige un bloque o la base del espacio.", true);
  j.points[j.active] = point12(hit);
  if (!j.points[1 - j.active]) j.active = 1 - j.active;
  updateMarkers12();
}
const lines12 = drawLines;
drawLines = function () {
  lines12();
  if (!isMarker12() || !world || regionJob12.world !== world) return;
  const c = overlay.getContext("2d"),
    j = regionJob12,
    accent = appearance09.color;
  c.save();
  c.setTransform(
    overlay.width / canvas.clientWidth,
    0,
    0,
    overlay.height / canvas.clientHeight,
    0,
    0,
  );
  function path(pts, color, w, fill = false) {
    if (pts.some((p) => !p)) return;
    c.beginPath();
    c.moveTo(...pts[0]);
    for (let p of pts.slice(1)) c.lineTo(...p);
    if (fill) {
      c.fillStyle = color;
      c.fill();
      return;
    }
    c.lineWidth = w + 1.6;
    c.strokeStyle = "#071112ac";
    c.stroke();
    c.lineWidth = w;
    c.strokeStyle = color;
    c.stroke();
  }
  function box(bounds, context = false) {
    const [a, h] = bounds,
      b = h.map((v) => v + 1);
    const pt = Array.from({ length: 8 }, (_, i) =>
      projectPoint(a.map((v, k) => (i & (1 << k) ? b[k] : v))),
    );
    if (!context)
      for (const f of [
        [0, 1, 5, 4],
        [2, 3, 7, 6],
        [0, 1, 3, 2],
        [4, 5, 7, 6],
        [0, 2, 6, 4],
        [1, 3, 7, 5],
      ])
        path(
          f.map((i) => pt[i]),
          accent + "10",
          0,
          true,
        );
    c.setLineDash(context ? [5, 5] : []);
    for (let i = 0; i < 8; i++)
      for (let n of [1, 2, 4])
        if (!(i & n))
          path(
            [pt[i], pt[i + n]],
            context ? "#b4c2cc" : accent,
            context ? 1 : 1.8,
          );
    c.setLineDash([]);
  }
  if (j.points.every(Boolean) && j.preview) {
    const b = markerBounds12(j.points);
    if (j.margin)
      box(scopeData09("environment", { bounds: b }, j.margin), true);
    box(b);
  }
  for (const i of [1 - j.active, j.active]) {
    const m = j.points[i];
    if (!m) continue;
    const proj = (p) => projectPoint(p.map((v) => v + 0.5)),
      p = proj(m.pos);
    if (!p) continue;
    const color = i ? "#f4b95e" : accent;
    const orig = proj(m.base);
    if (orig && m.pos.join() !== m.base.join()) {
      c.setLineDash([4, 3]);
      path([orig, p], color, 1.3);
      c.setLineDash([]);
      c.fillStyle = color;
      c.beginPath();
      c.arc(...orig, 4, 0, 7);
      c.fill();
    }
    if (
      j.points[0] &&
      j.points[1] &&
      j.points[0].pos.join() === j.points[1].pos.join()
    )
      p[0] += i ? 12 : -12;
    c.beginPath();
    c.arc(...p, i === j.active ? 12 : 10, 0, Math.PI * 2);
    c.strokeStyle = i === j.active ? "white" : "#111617";
    c.lineWidth = 2;
    c.fillStyle = color;
    c.fill();
    c.stroke();
    c.font = "bold 12px system-ui";
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.lineWidth = 2;
    c.strokeStyle = "#081417";
    c.strokeText("AB"[i], ...p);
    c.fillStyle = "#fff";
    c.fillText("AB"[i], ...p);
  }
  c.restore();
};

function markedPart12() {
  const exact = blockSelection08(),
    b = exact ? selectionBounds08() : selection;
  if (!b) throw Error("Selecciona bloques o una región para exportar.");
  const [lo, hi] = b,
    [W, H, D] = world.size,
    size = dim12(b),
    [w, h, d] = size;
  const grid = new Uint16Array(w * h * d);
  if (exact) {
    for (let i of blockSet08) {
      const [x, y, z] = coords(i);
      grid[x - lo[0] + w * (z - lo[2] + d * (y - lo[1]))] = world.grid[i];
    }
  } else {
    for (let y = 0; y < h; y++)
      for (let z = 0; z < d; z++) {
        const start = lo[0] + W * (z + lo[2] + D * (y + lo[1]));
        grid.set(world.grid.subarray(start, start + w), w * (z + d * y));
      }
  }
  const counts = Kernel.tally(grid, world.palette.length);
  const total = world.palette.reduce(
    (n, p, i) => n + (isAir(p.Name) ? 0 : counts[i]),
    0,
  );
  return {
    ...world,
    size,
    grid,
    min: add(world.min, lo),
    total,
    farm: extractFarm11(world, b, exact ? blockSet08 : null),
  };
}
function exportRegion12() {
  if (mode !== "edit") return notice("Entra en Diseño para exportar una zona.");
  if (!selection && !blockSelection08())
    return startMarkers12(null, (pts) => {
      if (!pts) return;
      clearBlocks08();
      selection = markerBounds12(pts);
      selectionPanel06();
      redraw = true;
      exportRegion12();
    });
  return busy("Exportando selección…", async () => {
    const part = markedPart12();
    await exportLitematic(part, {
      name: project.name + " · Selección",
      active: 1,
    });
  });
}
function markerAction12() {
  startMarkers12(selection?.map(point12) || null);
}
const addExport12 = document.createElement("button");
addExport12.id = "exportRegion12";
addExport12.textContent = "Exportar selección .litematic";
addExport12.onclick = exportRegion12;
$("exportOptions092").append(addExport12);
const quickMarker12 = document.createElement("button");
quickMarker12.id = "quickMarker12";
quickMarker12.hidden = true;
quickMarker12.onclick = markerAction12;
quickMarker12.innerHTML = icon093("pin");
quickMarker12.dataset.name = "Marcar";
quickMarker12.title = "Marcadores A y B";
quickMarker12.setAttribute("aria-label", quickMarker12.title);
select093.after(quickMarker12);
const selectTool12 = setTool;
setTool = function (t) {
  selectTool12(t);
  quickMarker12.hidden = t !== "select";
  if (t === "select" && !$("markers12")) {
    const btn = document.createElement("button");
    btn.id = "markers12";
    btn.textContent = "Marcadores A y B";
    btn.className = "wide";
    btn.onclick = markerAction12;
    $("toolOptions").append(btn);
  }
};
const oldScopeDialog12 = scopeDialog05;
scopeDialog05 = function (kind, ...args) {
  oldScopeDialog12(kind, ...args);
  const sel = $("scope05");
  if (!sel || sel.disabled || mode !== "edit") return;
  const btn = document.createElement("button");
  btn.id = "scopePoints12";
  btn.textContent = "Delimitar con marcadores";
  sel.closest("label").after(btn);
  btn.onclick = () => {
    const orig = [...$("dialogBody").childNodes],
      title = $("dialogTitle").textContent;
    startMarkers12(selection?.map(point12) || null, (pts) => {
      dialog(title, "");
      $("dialogBody").replaceChildren(...orig);
      if (!pts) return;
      const b = markerBounds12(pts);
      sel.value = "coords";
      sel.onchange();
      for (let i = 0; i < 3; i++)
        for (let j = 0; j < 2; j++)
          $("scopeCoord05" + "ab"[j] + i).value = b[j][i];
    });
  };
};
window.addEventListener(
  "pointerdown",
  (e) => {
    const j = regionJob12;
    if (!j) return;
    if (markersPanel12.contains(e.target)) return;
    if (e.target === canvas) {
      if (e.button === 1 || spaceHeld) return;
      if (j.type === "current" && e.button === 0) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      if (e.button === 0 && j.type === "markers") {
        canvas.focus();
        const hit = pick(e);
        putPoint12(hit?.hit || hit?.place);
      }
    } else if (!e.target.closest("#cameraCube092")) {
      e.preventDefault();
      e.stopImmediatePropagation();
    }
  },
  true,
);
window.addEventListener(
  "click",
  (e) => {
    if (
      regionJob12 &&
      !markersPanel12.contains(e.target) &&
      !e.target.closest("#cameraCube092")
    ) {
      e.preventDefault();
      e.stopImmediatePropagation();
    }
  },
  true,
);
window.addEventListener(
  "contextmenu",
  (e) => {
    if (regionJob12 && e.target === canvas) {
      e.preventDefault();
      e.stopImmediatePropagation();
    }
  },
  true,
);
window.addEventListener(
  "keydown",
  (e) => {
    if (!regionJob12) return;
    if (e.key === "Escape") {
      e.preventDefault();
      e.stopImmediatePropagation();
      endRegion12(false);
      return;
    }
    if (markersPanel12.contains(e.target)) {
      e.stopImmediatePropagation();
      return;
    }
    if (
      ["Control", "Shift", "Alt"].includes(e.key) ||
      [controls09.orbit, controls09.overview, controls09.focus].includes(
        binding09(e),
      )
    )
      return;
    e.stopImmediatePropagation();
    e.preventDefault();
  },
  true,
);
const move12 = canvas.onpointermove;
canvas.onpointermove = function (e) {
  if (isMarker12() && !drag) return;
  move12?.call(this, e);
};
