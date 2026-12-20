"use strict";
const workspace100 = document.querySelector(".workspace"),
  rail100 = workspace100.querySelector(".tools");
const labels100 = {
  place: "Bloque",
  line: "Línea",
  fill: "Relleno",
  erase: "Borrar",
  eraseBox: "Borrar área",
  select: "Selección",
  generator: "Formas",
  piecesBtn: "Piezas",
  architect09: "Transformar",
  validate: "Validar",
  aiContext: "IA",
};
function labelTools100() {
  for (let b of rail100.querySelectorAll("button")) {
    let k = b.dataset.tool || b.id;
    if (k === "place") k = lastPlace093;
    if (k === "erase") k = lastErase093;
    if (labels100[k]) b.dataset.name = labels100[k];
  }
}
labelTools100();
const tool100 = setTool;
setTool = function (...args) {
  tool100(...args);
  labelTools100();
};
$("crumb").hidden = true;
$("settings09").textContent = "Ajustes";
for (const [i, k] of ["newProject", "importSchematic", "importAI"].entries()) {
  let btn = $(k),
    tile = btn.querySelector("span");
  if (!tile) continue;
  tile.innerHTML = svg092(
    [
      "M12 4V20 M4 12H20",
      "M12 3V15 M7 10L12 15L17 10 M4 15V20H20V15",
      "M10 4L12.5 10.5L19 13L12.5 15.5L10 22L7.5 15.5L1 13L7.5 10.5Z M19 2V8 M16 5H22",
    ][i],
  );
}
// Default docking is only applied when no panel position was saved.
const panel100 = panelDefault;
panelDefault = function (id) {
  const d = panel100(id),
    w = $("floatingPanels").clientWidth || innerWidth,
    h = $("floatingPanels").clientHeight || innerHeight;
  const side = Math.min(406, Math.max(310, Math.round(w * 0.252))),
    pair = h >= (mode === "guide" ? 678 : 660) && w > 1020;
  const height = pair
    ? Math.max(mode === "guide" ? 350 : 304, Math.floor((h - 30) * 0.51))
    : Math.min(h - 20, mode === "guide" ? 428 : 520);
  if (id === "planPane")
    return {
      ...d,
      x: 10,
      y: Math.max(10, h - 302),
      open: false,
      width: 300,
      height: 290,
    };
  if (id === "catalogPanel" || (id === "layerControls" && mode === "guide")) {
    return {
      open: w > 940 || mode === "guide",
      x: w - side - 10,
      y: 10,
      width: side,
      height,
    };
  }
  if (id === "materialsPanel")
    return {
      open: pair,
      width: side,
      x: w - side - 10,
      y: pair ? height + 20 : 10,
      height: pair ? h - height - 30 : Math.min(h - 20, 525),
    };
  return {
    ...d,
    x: 96,
    y: 10,
    width: 322,
    height: id === "layerControls" ? 365 : 350,
    open: false,
  };
};
function dock100() {
  if (
    typeof closeLayer11 === "function" &&
    (mode !== "guide" || clean || contemplation094)
  )
    closeLayer11();
  if (
    typeof toggleFarm11 === "function" &&
    farmView11.active &&
    (clean || contemplation094)
  )
    toggleFarm11(false);
  const space = $("floatingPanels"),
    w = space.clientWidth;
  let reserve = 0;
  if (w > 900 && !clean && !contemplation094)
    for (let id of panelIds) {
      const el = $(id);
      if (
        !el.hidden &&
        el.offsetLeft > w * 0.53 &&
        Math.abs(w - el.offsetLeft - el.offsetWidth) < 22
      )
        reserve = Math.max(reserve, w - el.offsetLeft);
    }
  workspace100.style.setProperty(
    "--dock100",
    reserve ? reserve + 9 + "px" : "10px",
  );
  workspace100.style.setProperty(
    "--rail100",
    mode === "edit" && !clean && !contemplation094 && w > 830 ? "98px" : "0px",
  );
}
const panelRestore100 = restorePanelMode;
restorePanelMode = function () {
  panelRestore100();
  dock100();
};
window.addEventListener("pointerup", () => {
  if (active100()) dock100();
});
new ResizeObserver(() => {
  if (active100()) dock100();
}).observe($("floatingPanels"));
const compass100 = document.createElement("div");
compass100.id = "compass100";
const cardinals100 = [
  ["N", "Norte · −Z", "back"],
  ["E", "Este · +X", "side"],
  ["S", "Sur · +Z", "front"],
  ["O", "Oeste · −X", "west"],
];
$("viewPreset").add(new Option("Oeste", "west"));
for (let [txt, name, id] of cardinals100) {
  const btn = document.createElement("button");
  btn.textContent = txt;
  btn.title = "Mirar al " + name;
  btn.setAttribute("aria-label", btn.title);
  const opt = [...$("viewPreset").options].find((o) => o.value === id);
  opt.textContent = "Hacia " + name.split(" ")[0].toLowerCase();
  btn.onclick = () => {
    $("viewPreset").value = id;
    viewPreset(id);
    rememberCamera051();
  };
  compass100.append(btn);
}
$("cameraCube092").after(compass100);
compass100.append($("cameraCube092"));
function compassUpdate() {
  const a = yaw + Math.PI;
  for (let i = 0; i < 4; i++) {
    let t = a + (i * Math.PI) / 2,
      b = compass100.children[i];
    b.dataset.position = i;
    b.style.setProperty("--x100", Math.round(31 * Math.sin(t)) + "px");
    b.style.setProperty("--y100", Math.round(-31 * Math.cos(t)) + "px");
  }
}
compassUpdate();
const cutsUI100 = document.createElement("div");
cutsUI100.id = "cuts100";
cutsUI100.innerHTML = `<div class="cols100">${["x0", "x1", "z0", "z1"].map((k) => "<label>" + k[0].toUpperCase() + (k[1] === "0" ? " mín." : " máx.") + '<input type="number" id="clip' + k + '" min="0"></label>').join("")}</div><button class="wide">Aplicar cortes</button>`;
$("showAll").before(cutsUI100);
function syncCuts100() {
  if (!world) return;
  for (let k of ["x0", "x1", "z0", "z1"]) {
    const high = world.size[k[0] === "x" ? 0 : 2] - 1,
      el = $("clip" + k);
    el.max = high;
    el.value =
      View100.cuts?.grid === world.grid
        ? View100.cuts[k]
        : k[1] === "0"
          ? 0
          : high;
  }
}
cutsUI100.querySelector("button").onclick = () => {
  const c = { grid: world.grid };
  for (let k of ["x0", "x1", "z0", "z1"]) {
    let el = $("clip" + k);
    if (!el.value || !el.checkValidity())
      return notice("Revisa los límites del corte", true);
    c[k] = +el.value;
  }
  if (c.x0 > c.x1 || c.z0 > c.z1)
    return notice("El mínimo debe ser menor o igual al máximo", true);
  View100.cuts = c;
  rebuild();
  redraw = true;
};
$("showAll").addEventListener("click", () => {
  View100.cuts = null;
  syncCuts100();
  rebuild();
});
const originalOpen100 = openProject;
openProject = async function (...args) {
  View100.cuts = null;
  await originalOpen100(...args);
  syncCuts100();
  dock100();
};
// Local, opt-in measurements. Exclude file paths, project names and geometry.
const meter100 = {
  active: false,
  report: null,
  start(seconds = 60) {
    if (this.active || !active100()) return;
    this.active = true;
    this.samples = [];
    this.last = null;
    this.startTime = performance.now();
    this.duration = seconds * 1000;
    this.profile = View100.profile;
    this.base = { ...Kernel.stats };
    this.before11 = { ...display11 };
    this.peak = 0;
    this.timeout = setTimeout(() => this.stop("completa"), this.duration);
    closeDialog();
    notice(
      "Medición de " +
        seconds +
        " s en curso. Puedes mover la cámara o dejar el visor quieto.",
    );
  },
  frame() {
    if (!this.active) return;
    const now = performance.now();
    if (this.last !== null) this.samples.push(now - this.last);
    this.last = now;
    this.peak = Math.max(this.peak, meshBytes05 + indexCapacity100 * 24);
  },
  stop(reason) {
    if (!this.active) return;
    this.active = false;
    clearTimeout(this.timeout);
    const dt = performance.now() - this.startTime,
      a = this.samples.sort((x, y) => x - y),
      frames = Kernel.stats.frames - this.base.frames;
    const percentile = (q) =>
      a.length ? +a[Math.ceil(a.length * q) - 1].toFixed(2) : null;
    this.report = {
      version: "1.2.1",
      visor: Object.fromEntries(
        Object.entries(display11).map(([k, n]) => [
          k,
          n - (this.before11[k] || 0),
        ]),
      ),
      navegador: navigator.userAgent,
      modo: mode,
      sectoresActivos: chunks.length,
      tamano: world?.size,
      estado: reason,
      motor: View100.name,
      perfil: this.profile,
      segundos: +(dt / 1000).toFixed(2),
      lienzo: [canvas.width, canvas.height],
      fotogramas: frames,
      promedioFPS: +((frames * 1000) / dt).toFixed(2),
      intervaloMs: {
        p50: percentile(0.5),
        p95: percentile(0.95),
        p99: percentile(0.99),
      },
      llamadasMallas: Kernel.stats.calls - this.base.calls,
      sectoresParciales: Kernel.stats.incremental - this.base.incremental,
      sectoresCompletos: Kernel.stats.full - this.base.full,
      bytesMallasMax: Math.max(this.peak, meshBytes05 + indexCapacity100 * 24),
      nota: "Los intervalos incluyen pausas entre dibujos. La memoria corresponde a vértices e índices. El navegador no mide la carga total de la GPU.",
    };
    notice(
      "Medición finalizada · " +
        frames +
        " fotogramas. Informe disponible en Ajustes → Rendimiento.",
    );
    this.sync();
  },
  sync() {
    if (!$("measure100")) return;
    $("measure100").textContent = this.active
      ? "Detener medición"
      : "Medir 60 segundos";
    $("measure100").disabled = !active100() && !this.active;
    $("report100").hidden = !this.report;
    $("measureHint100").textContent = this.report
      ? "Última medición · " +
        this.report.fotogramas +
        " fotogramas en " +
        this.report.segundos +
        " s · " +
        this.report.promedioFPS +
        " FPS de media."
      : active100()
        ? "El contador mide los dibujos del visor, incluidas las pausas. Usa una sesión para reposo y otra para navegar."
        : "Abre un proyecto para medirlo.";
  },
};
document.addEventListener("visibilitychange", () => {
  if (document.hidden) meter100.stop("interrumpida al ocultar la pestaña");
});
canvas.addEventListener("webglcontextlost", () =>
  meter100.stop("pérdida de WebGL"),
);

const originalSettings100 = settingsDialog09;
function setPerf100(profile) {
  let cfg = { light: [30, 0.85], balanced: [60, 1], quality: [60, 1.5] }[
    profile
  ] || [60, 1];
  Object.assign(View100, {
    profile,
    fps: cfg[0],
    scale: cfg[1],
    fluids: false,
  });
  persistPerf100();
}
function persistPerf100() {
  const { profile, fps, scale, fluids } = View100;
  writePref09("imagiplace.performance", { profile, fps, scale, fluids });
  quality = scale;
  $("quality").value = String(scale);
  redraw = true;
}
if (
  ![30, 45, 60, 90].includes(View100.fps) ||
  ![0.85, 1, 1.5].includes(View100.scale)
)
  setPerf100("balanced");
quality = View100.scale;
$("quality").value = String(quality);
$("quality").onchange = (e) => {
  View100.scale = +e.target.value;
  persistPerf100();
};
settingsDialog09 = function (tab = "appearance") {
  originalSettings100(
    ["performance", "visor"].includes(tab) ? "appearance" : tab,
  );
  const wrap = $("dialogBody").querySelector(".settings-tabs09");
  if (!wrap) return;
  const b = document.createElement("button");
  b.textContent = "Rendimiento";
  b.id = "perfTab100";
  wrap.append(b);
  b.onclick = () => settingsDialog09("performance");
  const box = document.createElement("button");
  box.textContent = "Visor 3D";
  box.id = "visor11";
  box.onclick = () => settingsDialog09("visor");
  wrap.append(box);
  if (tab === "visor") {
    for (const btn of wrap.querySelectorAll("button"))
      btn.classList.toggle("active", btn === box);
    borderSettings11();
    return;
  }
  if (tab !== "performance") return;
  for (let btn of wrap.querySelectorAll("button"))
    btn.classList.toggle("active", b === btn);
  $("settingsBody09").innerHTML =
    `<section id="performance100"><h3>Motor · ${View100.name}</h3><p>${esc(Kernel.error || "Cálculo local y renderizado WebGL 2 bajo demanda.")}</p><div class="row">${[
      ["light", "Ligero"],
      ["balanced", "Equilibrado"],
      ["quality", "Calidad"],
    ]
      .map(
        ([k, v]) =>
          '<button data-performance="' +
          k +
          '" class="' +
          (k === View100.profile ? "active" : "") +
          '">' +
          v +
          "</button>",
      )
      .join("")}</div>
 <p>Ligero limita el visor a 30 FPS y reduce la resolución para construir con Minecraft abierto. En reposo se detiene el dibujo cuando los fluidos están quietos.</p>
 <div class="cols100"><label class="field">Tope de FPS<select id="fps100">${[30, 45, 60, 90].map((n) => "<option>" + n + "</option>").join("")}</select></label><label class="field">Resolución<select id="scale100"><option value="0.85">Ligera</option><option value="1">Normal</option><option value="1.5">Alta</option></select></label></div>
 <label><input id="fluids100" type="checkbox"> Animar agua y lava</label>
 <h3>Diagnóstico de esta sesión</h3><p id="info100"></p><button id="read100">Actualizar medición</button><p>La memoria indicada corresponde a vértices e índices de las mallas. El uso total de GPU depende del equipo.</p><div class="row"><button id="measure100"></button><button id="report100">Guardar informe JSON</button></div><p id="measureHint100"></p></section>`;
  for (let el of wrap.parentElement.querySelectorAll("[data-performance]"))
    el.onclick = () => {
      setPerf100(el.dataset.performance);
      settingsDialog09("performance");
    };
  $("fps100").value = View100.fps;
  $("scale100").value = View100.scale;
  $("fluids100").checked = View100.fluids;
  for (let id of ["fps100", "scale100", "fluids100"])
    $(id).onchange = () => {
      Object.assign(View100, {
        fps: +$("fps100").value,
        scale: +$("scale100").value,
        fluids: $("fluids100").checked,
      });
      persistPerf100();
    };
  $("read100").onclick = () => {
    $("info100").textContent = [
      chunks.length + " sectores",
      ((meshBytes05 + indexCapacity100 * 24) / 1e6).toFixed(2) +
        " MB de mallas",
      fmt(Kernel.stats.frames) + " fotogramas",
      fmt(Kernel.stats.mesh) + " sectores enviados a Rust",
      fmt(Kernel.stats.incremental) + " sectores actualizados por separado",
    ].join(" · ");
  };
  $("measure100").onclick = () =>
    meter100.active ? meter100.stop("detenida") : meter100.start();
  $("report100").onclick = () =>
    downloadBlob(
      "ImagiPlace-rendimiento.json",
      JSON.stringify(meter100.report, null, 2),
      "application/json",
    );
  meter100.sync();
  $("read100").click();
};
$("settings09").onclick = () => settingsDialog09();
$("layerSlider").insertAdjacentHTML(
  "afterend",
  '<div class="totals100"><div><strong id="total100">0</strong>Bloques de la capa</div><div><strong id="highlight100">0</strong>Resaltados por material</div></div>',
);
$("guideMarks096").insertAdjacentHTML(
  "afterend",
  '<div class="row done100"><button id="done100">Marcar construidos</button><button id="resetDone100">Restablecer</button><small id="doneCount100"></small></div>',
);
function guideOwner100() {
  return guideBuilding09 || project?.variants[project.active];
}
function reloadDone100() {
  View100.guideBuilt.clear();
  if (!world || mode !== "guide") return;
  let owner = guideOwner100(),
    p = owner?.done100 ?? {},
    [w, h, d] = world.size;
  if (
    !Array.isArray(owner?.size100) ||
    owner.size100.join() !== world.size.join()
  )
    return;
  for (let [key, st] of Object.entries(p)) {
    let i = +key;
    if (
      i >= 0 &&
      i < world.grid.length &&
      View100.isGuideTarget(i) &&
      world.grid[i] &&
      stateKey(world.palette[world.grid[i]]) === st
    )
      View100.guideBuilt.add(i);
  }
}
function layerTotals100() {
  if (mode !== "guide" || !world) return;
  const plane = world.size[0] * world.size[2],
    grid = guideGrid09 || world.grid;
  let built = 0,
    highlight = 0;
  if (View100.guideBuilt.size || View100.guideMaterials.size)
    for (let i = layer * plane; i < (layer + 1) * plane; i++) {
      if (grid[i] && View100.guideMaterials.has(world.palette[grid[i]].Name))
        highlight++;
      if (View100.guideBuilt.has(i)) built++;
    }
  $("highlight100").textContent = fmt(highlight);
  $("doneCount100").textContent = fmt(built) + " construidos por bloque";
  $("resetDone100").disabled = !built;
  $("layerNumber").title = $("layerNumber").textContent;
  $("layerNumber").textContent = "Y " + layer;
  $("layerHeading").textContent = "Paso a paso";
  if (typeof renderLayer11 === "function") renderLayer11();
  if (
    typeof syncFarm11 === "function" &&
    farmView11.active &&
    farmView11.tab !== "water"
  )
    syncFarm11();
}
function progress100(remove) {
  const owner = guideOwner100(),
    ids = new Set(guideMarks096);
  if (remove) {
    ids.clear();
    for (let i of View100.guideBuilt) if (coords(i)[1] === layer) ids.add(i);
    if (
      !confirm(
        "¿Quitar el progreso individual de esta capa? Se conserva el progreso por capas.",
      )
    )
      return;
  }
  if (owner.size100?.join() !== world.size.join()) owner.done100 = {};
  owner.size100 = world.size.slice();
  owner.done100 ??= {};
  for (let i of ids) {
    if (remove) delete owner.done100[i];
    else owner.done100[i] = stateKey(world.palette[world.grid[i]]);
  }
  reloadDone100();
  if (!remove) clearMarks096();
  else dirtySelection08(ids);
  renderMaterials();
  layerTotals100();
  drawPlan();
  scheduleSave();
}
$("done100").onclick = () => progress100(false);
$("resetDone100").onclick = () => progress100(true);
const materialBase100 = materialCounts;
materialCounts = function () {
  if (
    mode === "edit" &&
    showPicked100.checked &&
    (selection || blockSelection08())
  )
    return selectionCounts100();
  let counts = materialBase100();
  if (mode === "guide" && materialScope === "remaining") {
    for (let i of View100.guideBuilt) {
      if (!world.grid[i] || project.progress.includes(coords(i)[1])) continue;
      let n = world.palette[world.grid[i]].Name;
      if ((counts.get(n) || 0) <= 1) counts.delete(n);
      else counts.set(n, counts.get(n) - 1);
    }
  }
  return counts;
};
const renderMaterialsBase100 = renderMaterials;
renderMaterials = function () {
  if (world && guideKey096() !== guideMarkKey096) syncGuideMarks096();
  materialRange100();
  renderMaterialsBase100();
  if (!world || mode !== "guide") return;
  for (let row of $("materials").querySelectorAll("[data-material]")) {
    const id = row.dataset.material,
      marks = View100.guideMaterials,
      selected = marks.has(id);
    row.classList.toggle("picked", selected);
    row.tabIndex = 0;
    row.setAttribute("role", "checkbox");
    row.setAttribute("aria-checked", String(selected));
    row.title = "Resaltar en la capa · Ctrl para combinar";
    row.onclick = (e) => {
      if (!e.ctrlKey && !e.shiftKey) marks.clear();
      if (selected) marks.delete(id);
      else marks.add(id);
      renderMaterials();
      layerTotals100();
      drawPlan();
      redraw = true;
      if (meshReady07 && !meshRunning07) {
        const keys = new Set(),
          [w, h, d] = world.size;
        for (let x = 0; x < w; x += CHUNK)
          for (let z = 0; z < d; z += CHUNK)
            keys.add(sectorKey07(x, Math.floor(layer / CHUNK) * CHUNK, z));
        runMesh07(keys);
      } else rebuild();
    };
    row.onkeydown = (e) => {
      if (["Enter", " "].includes(e.key)) {
        e.preventDefault();
        row.click();
      }
    };
  }
  layerTotals100();
};
const prevRefresh100 = refresh;
refresh = function () {
  prevRefresh100();
  if (world && mode === "guide") layerTotals100();
};
const drawPlanBase100 = drawPlan;
drawPlan = function () {
  drawPlanBase100();
  if (!world || mode !== "guide") return;
  let cv = $("plan"),
    cell = cv.width / world.size[0],
    ctx = cv.getContext("2d"),
    grid = guideGrid09 || world.grid;
  if (!View100.guideMaterials.size && !View100.guideBuilt.size) return;
  ctx.save();
  const plane = world.size[0] * world.size[2];
  for (let i = plane * layer; i < plane * (layer + 1); i++) {
    if (!grid[i]) continue;
    const dim =
      View100.guideMaterials.size &&
      !View100.guideMaterials.has(world.palette[grid[i]].Name);
    if (!dim && !View100.guideBuilt.has(i)) continue;
    const [x, y, z] = coords(i);
    ctx.fillStyle = dim ? "#020609aa" : "#0008";
    ctx.fillRect(x * cell, z * cell, cell, cell);
    if (cell >= 11 && View100.guideBuilt.has(i)) {
      ctx.fillStyle = "#fff";
      ctx.font = cell * 0.7 + "px sans-serif";
      ctx.fillText("✓", x * cell + 0.12 * cell, (z + 0.78) * cell);
    }
  }
  ctx.restore();
};

// Optional filters collapse into the heading to reserve space for counts and scrollable rows.
const filter100 = document.createElement("details");
filter100.className = "filter100";
filter100.innerHTML = "<summary>Filtrar y exportar</summary>";
$("materialControls095").after(filter100);
filter100.append($("materialSearch"), $("materialSort095").parentElement);
// This display filter shares the exact selection already used for edit preflight.
const materialSelection100 = document.createElement("label");
materialSelection100.innerHTML =
  '<input type="checkbox" id="selectedOnly100"> Solo la selección del visor';
filter100.prepend(materialSelection100);
const showPicked100 = $("selectedOnly100");
const filterSummary100 = filter100.querySelector("summary");
showPicked100.onchange = () => {
  selectedMaterials.clear();
  renderMaterials();
};
const panelSelection100 = selectionPanel06;
let materialTick100 = 0;
selectionPanel06 = function () {
  panelSelection100();
  if (!showPicked100.checked) materialRange100();
  if (showPicked100.checked && !regionDrag07 && !materialTick100) {
    materialTick100 = requestAnimationFrame(() => {
      materialTick100 = 0;
      if (world) renderMaterials();
    });
  }
};
function selectionCounts100() {
  const totals = new Uint32Array(world.palette.length),
    result = new Map();
  if (blockSelection08()) {
    for (let i of blockSet08) totals[world.grid[i]]++;
  } else if (selection) {
    let [a, b] = selection,
      [W, , D] = world.size;
    for (let y = a[1]; y <= b[1]; y++)
      for (let z = a[2]; z <= b[2]; z++) {
        let start = W * (z + D * y);
        for (let i = start + a[0], end = start + b[0]; i <= end; i++)
          totals[world.grid[i]]++;
      }
  }
  for (let i = 0; i < totals.length; i++) {
    let name = world.palette[i].Name;
    if (totals[i] && !isAir(name))
      result.set(name, (result.get(name) || 0) + totals[i]);
  }
  return result;
}
function materialRange100() {
  const has = mode === "edit" && world && (selection || blockSelection08());
  materialSelection100.hidden = mode !== "edit";
  showPicked100.disabled = !has;
  if (!has && showPicked100.checked) {
    showPicked100.checked = false;
    selectedMaterials.clear();
  }
  filterSummary100.textContent = showPicked100.checked
    ? "Selección · filtrar y exportar"
    : "Filtrar y exportar";
}

const oldContemplate100 = setContemplation094;
setContemplation094 = function (v) {
  oldContemplate100(v);
  dock100();
};
const oldHome100 = showHome;
showHome = function () {
  closeLayer11();
  meter100.stop("salida a la biblioteca");
  cancel100();
  View100.cuts = null;
  lastGuide100 = null;
  View100.guideBuilt.clear();
  View100.guideMaterials.clear();
  oldHome100();
};

// An isolation is a visibility mask and never a smaller project.
const isolationButton100 = document.createElement("button");
isolationButton100.id = "unmask100";
isolationButton100.hidden = true;
isolationButton100.textContent = "Salir del aislamiento";
$("resetCamera").after(isolationButton100);
function isolate100() {
  let selected = blockSelection08() ? new Set(blockSet08) : null;
  if (!selected && !selection) return;
  const grid = new Uint16Array(world.grid.length);
  if (selected) for (let i of selected) grid[i] = world.grid[i];
  else {
    const [a, b] = selection;
    for (let y = a[1]; y <= b[1]; y++)
      for (let z = a[2]; z <= b[2]; z++) {
        let start = index(a[0], y, z);
        grid.set(world.grid.subarray(start, start + b[0] - a[0] + 1), start);
      }
  }
  View100.mask = { source: world.grid, grid };
  isolationButton100.hidden = false;
  rebuild();
}
function exitIsolation100() {
  if (!View100.mask) return;
  View100.mask = null;
  isolationButton100.hidden = true;
  if (world) rebuild();
}
isolationButton100.onclick = exitIsolation100;
const changed100 = changed;
changed = function (...args) {
  exitIsolation100();
  changed100(...args);
};
const mode100 = setMode;
setMode = function (...args) {
  exitIsolation100();
  mode100(...args);
};
function moveSelection100() {
  const piece = pieceFromSelection09();
  if (!piece?.blocks.length)
    return notice("Selecciona los bloques que quieres mover", true);
  const origin = (selection || selectionBounds08())[0].slice(),
    grid = world.grid,
    key = fingerprint100(world);
  dialog(
    "Mover o copiar selección",
    `<p>${fmt(piece.blocks.length)} bloques · El ancla es la esquina mínima de la caja transformada.</p>
 <div class="cols">${origin.map((n, i) => '<label class="field">Destino ' + "XYZ"[i] + '<input id="anchor100' + i + '" type="number" value="' + n + '"></label>').join("")}</div>
 <div class="row"><select id="action100"><option value="copy">Copiar</option><option value="move">Mover</option></select><select id="turn100">${[0, 1, 2, 3].map((i) => '<option value="' + i + '">' + i * 90 + "°</option>").join("")}</select><select id="mirror100"><option value="">Sin reflejo</option><option value="x">Reflejar X</option><option value="z">Reflejar Z</option></select><button id="planMove100">Revisar</button></div>
 <div id="planResult100"></div><div id="planView100"></div><label id="acceptReplace100" hidden><input type="checkbox"> Permitir reemplazar en el destino</label><button class="primary" id="place100" hidden>Confirmar cambios</button>`,
  );
  const view = $("planView100"),
    result = $("planResult100"),
    accept = $("place100"),
    warning = $("acceptReplace100");
  function reset() {
    accept.hidden = warning.hidden = true;
    warning.firstChild.checked = false;
    view.replaceChildren();
    result.textContent = "";
  }
  for (let el of $("dialogBody").querySelectorAll(
    'input[type="number"],select',
  ))
    el.oninput = reset;
  $("planMove100").onclick = () => {
    reset();
    const dest = origin.map((_, i) => $("anchor100" + i).valueAsNumber);
    if (!dest.every(Number.isSafeInteger)) {
      result.textContent = "El destino requiere tres coordenadas enteras.";
      return;
    }
    const target = transformPiece09(
        piece,
        +$("turn100").value,
        $("mirror100").value || null,
      ),
      map = new Map(),
      source = new Set(),
      move = $("action100").value === "move";
    if (move)
      for (let [x, y, z] of piece.blocks) {
        let i = index(...add([x, y, z], origin));
        map.set(i, AIR);
        source.add(i);
      }
    let outside = 0,
      protectedN = 0,
      collision = 0;
    for (let [x, y, z, st] of target.blocks) {
      let i = index(...add([x, y, z], dest));
      if (i < 0) {
        outside++;
        continue;
      }
      if (
        !source.has(i) &&
        world.grid[i] &&
        !sameState091(world.palette[world.grid[i]], st)
      )
        collision++;
      map.set(i, st);
    }
    const changes = [];
    for (let [i, st] of map) {
      let prev = world.palette[grid[i]];
      if (sameState091(st, prev)) continue;
      if (protectedIndex05(world, i)) protectedN++;
      changes.push([...coords(i), prev, st]);
    }
    result.textContent =
      fmt(changes.length) +
      " cambios · " +
      fmt(outside) +
      " fuera del espacio · " +
      fmt(protectedN) +
      " protegidos · " +
      fmt(collision) +
      " colisiones";
    preview100(view, world, changes);
    let newFarm;
    try {
      newFarm = placeFarm11(target, dest, move);
    } catch (e) {
      result.textContent = e.message;
      return;
    }
    if (target.farm)
      result.textContent +=
        " · " + target.farm.entities.length + " referencias";
    if (outside || protectedN || (!changes.length && newFarm === world.farm))
      return;
    warning.hidden = !collision;
    accept.hidden = false;
    accept.onclick = async () => {
      if (collision && !warning.firstChild.checked) {
        result.textContent = "Confirma el reemplazo para continuar.";
        return;
      }
      if (world.grid !== grid || fingerprint100(world) !== key) {
        result.textContent = "El proyecto cambió. Vuelve a seleccionar.";
        return;
      }
      closeDialog();
      await busy("Aplicando cambios…", async () => {
        const ids = new Map(),
          edits = [];
        for (let [x, y, z, , s] of changes) {
          let k = stateKey(s);
          if (!ids.has(k)) ids.set(k, await stateId(s));
          edits.push([index(x, y, z), ids.get(k)]);
        }
        clearBlocks08();
        selection = null;
        await groupedFarm11(newFarm, () => apply09(edits, true));
        selectionPanel06();
      });
    };
  };
}
const transformMenu100 = $("architect09").onclick;
$("architect09").onclick = () => {
  transformMenu100();
  if (!$("rotatePiece09")) return;
  let b = document.createElement("button");
  b.textContent = "Mover o copiar…";
  b.id = "move100";
  b.disabled = !selection && !blockSelection08();
  b.onclick = moveSelection100;
  $("rotatePiece09").before(b);
};
// Keep the same two-column menu used by the other tools. The old radial
// wheel relied on a transform that the global button style resets.
function selectionMenu121(e, exact) {
  if (!world || mode !== "edit" || massPreview05 || regionJob12) return;
  const grid = world.grid,
    mask = exact ? blockSet08 : null,
    region = selection;
  if (exact ? !blockSelection08() : !region) return;
  selectionPanel06();
  const count = exact ? mask.size : regionCount08;
  const size = exact ? null : dim12(region);
  const title = exact
    ? fmt(count) + " bloques seleccionados"
    : "Región · " +
      size.join(" × ") +
      " · " +
      (count ? fmt(count) + " bloques" : "Solo aire");
  const active = () =>
    mode === "edit" &&
    grid === world?.grid &&
    !massPreview05 &&
    (exact ? blockSelection08() && mask === blockSet08 : region === selection);
  const hasRefs =
    !count &&
    !exact &&
    world.farm?.entities?.some((ref) =>
      inBounds09(ref.pos.map(Math.floor), region),
    );
  const opt = (label, icon, run, disabled = false, danger = false) =>
    opt093(
      label,
      icon,
      () => {
        if (active()) run();
        else notice("Cambió la selección. Vuelve a marcar la zona.", true);
      },
      { disabled, danger },
    );
  const scope = (kind) => {
    if (exact) return scopeDialog05(kind);
    // A shortcut on the selection can narrow the Y range, never widen it.
    scopeDialog05(kind);
    const sel = $("scope05");
    if (!sel) return;
    $("scopePoints12")?.remove();
    sel.region121 = { grid, region };
    for (const o of sel.options)
      o.disabled = !["region", "both"].includes(o.value);
    sel.value = "region";
    sel.onchange();
    $("fromY05").value = region[0][1];
    $("toY05").value = region[1][1];
  };
  const list = [
    opt("Mover o copiar…", "move", moveSelection100, !count),
    opt("Extraer pieza", "piecesBtn", extractDialog091, !count && !hasRefs),
    opt(
      "Registrar construcción",
      "buildings09",
      () => {
        $("buildings09").click();
        $("fromSelection09")?.click();
      },
      !count || !!recordingBuilding09,
    ),
    opt(
      "Paso a paso",
      "guide",
      () => busy("Preparando plano…", guideSelection092),
      !count || !!recordingBuilding09,
    ),
    opt("Reemplazar", "fill", () => scope("replace"), !count),
    opt("Borrar", "erase", () => scope("erase"), !count, true),
    opt(
      "Materiales",
      "place",
      () => {
        selectedMaterials = new Set(selectionCounts100().keys());
        getPref("materialsPanel").open = true;
        restorePanelMode();
        showPicked100.checked = true;
        renderMaterials();
      },
      !count,
    ),
    opt("Exportar selección", "download", exportRegion12),
    opt("Contexto IA", "aiContext", () => {
      draft12().scope = "selected";
      hub100();
    }),
    opt("Aislar", "exterior", isolate100, !count),
    opt(
      "Duplicar",
      "copy",
      () => {
        if (exact) return exactPiece08(true);
        selectedPiece = pieceFromSelection09();
        $("clearSel06").click();
        setTool("piece");
        notice("Haz clic para insertar la copia");
      },
      !count,
    ),
    opt("Transformar", "architect09", () => $("architect09").click(), !count),
  ];
  if (!exact)
    list.push(
      opt("Ajustar A y B", "pin", markerAction12),
      opt("Ajustar en mapa", "mapSelect06", openMap06),
      opt("Proteger región", "region", regionsDialog05),
    );
  list.push(opt("Deseleccionar", "select", () => $("clearSel06").click()));
  showMenu093(e, canvas, title, list, false, true);
}
const buildingMenu100 = $("buildings09").onclick;
$("buildings09").onclick = function (...args) {
  buildingMenu100.apply(this, args);
  for (let b of document.querySelectorAll("[data-guide09]")) {
    let item = buildings09()[+b.dataset.guide09];
    if (!item) continue;
    let diff = document.createElement("button");
    diff.textContent = "Revisar";
    diff.onclick = () => {
      let count = item.changes.filter(
        ([x, y, z, a, n]) => !sameState091(stateAt091(world, [x, y, z]), n),
      ).length;
      dialog(
        item.name,
        "<p>" +
          fmt(count) +
          ' posiciones difieren del registro actual.</p><section id="delta100"></section><button id="fix100">Preparar corrección con IA</button>',
      );
      preview100($("delta100"), world, item.changes);
      $("fix100").disabled = mode !== "edit" || !!recordingBuilding09;
      $("fix100").onclick = () => {
        let ids = item.changes
          .map(([x, y, z]) => index(x, y, z))
          .filter((i) => i >= 0);
        if (!ids.length && !item.farmIds?.length)
          return notice("Este registro no tiene posiciones editables.", true);
        prepareBuilding12(item, ids);
      };
    };
    b.after(diff);
  }
};

startStudio100();
