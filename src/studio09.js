// 0.9: appearance, configurable commands and independent construction plans.
const themes09 = {
  Esmeralda: "#22c55e",
  Turquesa: "#20bfa9",
  Zafiro: "#6195ea",
  Amatista: "#a78bfa",
  Ámbar: "#d5a45a",
  Carmesí: "#e05b68",
  Rosado: "#e58db9",
  Monocromo: "#d4d4d8",
};
function readPref09(k, f) {
  try {
    return JSON.parse(localStorage.getItem(k)) ?? f;
  } catch {
    return f;
  }
}
function writePref09(k, v) {
  try {
    localStorage.setItem(k, JSON.stringify(v));
  } catch {
    notice("No se pudieron guardar los ajustes", true);
  }
}
let appearance09 = readPref09("imagi.appearance09", {
    mode: "dark",
    color: themes09.Turquesa,
  }),
  accentRGB09 = [0.13, 0.75, 0.66];
function applyAppearance09() {
  let c = /^#[0-9a-f]{6}$/i.test(appearance09.color)
    ? appearance09.color
    : themes09.Turquesa;
  accentRGB09 = [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16) / 255);
  let root = document.documentElement;
  root.dataset.appearance = ["dark", "graphite", "light"].includes(
    appearance09.mode,
  )
    ? appearance09.mode
    : "dark";
  root.style.setProperty("--accent", c);
  root.style.setProperty(
    "--accent-ink",
    accentRGB09.reduce((n, v, i) => n + v * [0.2126, 0.7152, 0.0722][i], 0) >
      0.49
      ? "#101418"
      : "#ffffff",
  );
  root.style.setProperty("--focus", c);
  let b =
    root.dataset.appearance === "light"
      ? [0.81, 0.83, 0.85]
      : root.dataset.appearance === "graphite"
        ? [0.15, 0.17, 0.18]
        : [0.045, 0.05, 0.06];
  gl.clearColor(...b, 1);
  if (world) {
    if (blockSelection08()) dirtySelection08(blockSet08);
    redraw = true;
  }
  writePref09("imagi.appearance09", appearance09);
}
const commands09 = {
  place: ["Bloque", "KeyB"],
  erase: ["Borrador", "KeyX"],
  eraseBox: ["Borrar área", ""],
  line: ["Línea", ""],
  fill: ["Relleno / volumen", ""],
  select: ["Selección", ""],
  visible: ["Seleccionar visibles", ""],
  region: ["Seleccionar región", ""],
  exterior: ["Seleccionar exterior", ""],
  all: ["Seleccionar todos", ""],
  generator: ["Figuras", ""],
  piecesBtn: ["Piezas", ""],
  mapSelect06: ["Mapa de selección", ""],
  architect09: ["Transformaciones", ""],
  buildings09: ["Construcciones", ""],
  validate: ["Validar", ""],
  aiContext: ["Diseño IA", ""],
  catalogPanel: ["Catálogo", ""],
  materialsPanel: ["Materiales", ""],
  layerControls: ["Capas", ""],
  activePanel: ["Bloque activo", ""],
  guideMode: ["Paso a paso", ""],
  editMode: ["Editar", ""],
  focus: ["Enfocar bloque", "KeyG"],
  overview: ["Centrar mundo", "KeyF"],
  orbit: ["Girar cámara (mantener tecla)", "Space"],
  undo: ["Deshacer", "Ctrl+KeyZ"],
  redo: ["Rehacer", "Ctrl+KeyY"],
  save: ["Guardar", "Ctrl+KeyS"],
  pick: ["Cuentagotas", "Mouse1"],
  inspect: ["Inspector de bloque", "KeyI"],
  orientation: ["Orientación", ""],
  cleanView: ["Vista limpia", ""],
  settings09: ["Ajustes", ""],
};
let controls09 = {
  ...Object.fromEntries(Object.entries(commands09).map(([k, v]) => [k, v[1]])),
  ...readPref09("imagi.controls09", {}),
};
let captureKey09 = null,
  orbitCode09 = null;
function binding09(e) {
  return (
    (e.ctrlKey ? "Ctrl+" : "") +
    (e.shiftKey ? "Shift+" : "") +
    (e.altKey ? "Alt+" : "") +
    (e.metaKey ? "Meta+" : "") +
    e.code
  );
}
function niceKey09(k) {
  return k
    ? k
        .replace(/Key([A-Z])/g, "$1")
        .replace(/Digit([0-9])/g, "$1")
        .replace("Space", "Espacio")
        .replace("Mouse1", "Clic central")
        .replace("Mouse0", "Clic izquierdo")
        .replace("Mouse2", "Clic derecho")
    : "Sin asignar";
}
function keyTooltips09() {
  for (let [k, [name]] of Object.entries(commands09)) {
    let el = document.querySelector('[data-tool="' + k + '"]') || $(k);
    if (el)
      el.title = name + (controls09[k] ? " · " + niceKey09(controls09[k]) : "");
  }
}
function assign09(k, v) {
  if (
    v &&
    Object.keys(controls09).some((a) => a !== k && controls09[a] === v)
  ) {
    notice(
      "Atajo ocupado por " +
        commands09[
          Object.keys(controls09).find((a) => a !== k && controls09[a] === v)
        ]?.[0],
      true,
    );
    return false;
  }
  if (k === "orbit" && v.includes("+")) {
    notice("La rotación necesita una sola tecla", true);
    return false;
  }
  controls09[k] = v;
  writePref09("imagi.controls09", controls09);
  keyTooltips09();
  return true;
}
function doCommand09(k) {
  if (!world && !["settings09"].includes(k)) return;
  if (["place", "erase", "eraseBox", "line", "fill", "select"].includes(k)) {
    if (mode === "edit") setTool(k);
    return;
  }
  if (["visible", "region", "exterior", "all"].includes(k)) {
    if (mode === "edit") {
      modeSelect08.value = k;
      modeSelect08.onchange();
      setTool("select");
    }
    return;
  }
  if (k === "focus") return focusHovered051();
  if (k === "overview") return resetCamera();
  if (k === "pick") return pickBlock09(hover);
  if (k === "inspect") return inspect09();
  if (k === "orientation") return orientationMenu();
  let el = document.querySelector('[data-panel="' + k + '"]') || $(k);
  if (el && !el.disabled) el.click();
}
function settingsDialog09(tab = "appearance") {
  captureKey09 = null;
  dialog(
    "Ajustes",
    `<div class="row settings-tabs09"><button id="appearanceTab09" class="${tab === "appearance" ? "active" : ""}">Apariencia</button><button id="controlTab09" class="${tab === "controls" ? "active" : ""}">Controles</button></div><div id="settingsBody09"></div>`,
  );
  $("appearanceTab09").onclick = () => settingsDialog09("appearance");
  $("controlTab09").onclick = () => settingsDialog09("controls");
  let e = $("settingsBody09");
  if (tab === "appearance") {
    e.innerHTML = `<h3>Modo de interfaz</h3><div class="row">${[
      ["dark", "Oscuro"],
      ["graphite", "Grafito"],
      ["light", "Claro"],
    ]
      .map(
        ([k, n]) =>
          `<button data-mode09="${k}" class="${appearance09.mode === k ? "active" : ""}">${n}</button>`,
      )
      .join(
        "",
      )}</div><h3>Color de identidad</h3><div class="theme-grid09">${Object.entries(
      themes09,
    )
      .map(
        ([n, c]) =>
          `<button data-color09="${c}" class="${appearance09.color === c ? "active" : ""}"><i style="background:${c}"></i>${n}</button>`,
      )
      .join(
        "",
      )}</div><label class="field">Personalizado <input type="hidden" data-color12 id="customColor09" value="${appearance09.color}"></label><button id="resetTheme09">Restablecer apariencia</button>`;
    e.querySelectorAll("[data-mode09]").forEach(
      (b) =>
        (b.onclick = () => {
          appearance09.mode = b.dataset.mode09;
          applyAppearance09();
          settingsDialog09();
        }),
    );
    e.querySelectorAll("[data-color09]").forEach(
      (b) =>
        (b.onclick = () => {
          appearance09.color = b.dataset.color09;
          applyAppearance09();
          settingsDialog09();
        }),
    );
    $("customColor09").oninput = (ev) => {
      appearance09.color = ev.target.value;
      applyAppearance09();
    };
    $("resetTheme09").onclick = () => {
      appearance09 = { mode: "dark", color: themes09.Turquesa };
      applyAppearance09();
      settingsDialog09();
    };
  } else {
    e.innerHTML = `<p>Pulsa un atajo para cambiarlo. Esc cancela; Retroceso elimina. Los gestos de arrastre de ratón conservan sus funciones para evitar conflictos.</p><div class="keys09">${Object.entries(
      commands09,
    )
      .map(
        ([k, [n]]) =>
          `<div><span>${esc(n)}</span><button data-key09="${k}">${esc(niceKey09(controls09[k]))}</button><button data-reset09="${k}" title="Restablecer">↶</button></div>`,
      )
      .join("")}</div><button id="resetKeys09">Restablecer todos</button>`;
    e.querySelectorAll("[data-key09]").forEach(
      (b) =>
        (b.onclick = () => {
          captureKey09 = b.dataset.key09;
          b.textContent = "Pulsa una tecla…";
          b.focus();
        }),
    );
    e.querySelectorAll("[data-reset09]").forEach(
      (b) =>
        (b.onclick = () => {
          let k = b.dataset.reset09;
          if (assign09(k, commands09[k][1])) settingsDialog09("controls");
        }),
    );
    $("resetKeys09").onclick = () => {
      controls09 = Object.fromEntries(
        Object.entries(commands09).map(([k, v]) => [k, v[1]]),
      );
      writePref09("imagi.controls09", controls09);
      keyTooltips09();
      settingsDialog09("controls");
    };
  }
}
$("settings09").onclick = () => settingsDialog09();
$("dialog").addEventListener("close", () => (captureKey09 = null));
document.addEventListener(
  "keydown",
  (e) => {
    if (captureKey09) {
      e.preventDefault();
      e.stopImmediatePropagation();
      let k = captureKey09;
      if (["Control", "Shift", "Alt", "Meta"].includes(e.key)) return;
      captureKey09 = null;
      if (e.key !== "Escape")
        assign09(k, e.key === "Backspace" ? "" : binding09(e));
      settingsDialog09("controls");
      return;
    }
    if (keyboardField() || !world || $("studio").hidden) return;
    let b = binding09(e),
      k = Object.keys(controls09).find((k) => controls09[k] === b);
    if (!k) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    if (k === "orbit") {
      spaceHeld = true;
      orbitCode09 = e.code;
      return;
    }
    if (!e.repeat) doCommand09(k);
  },
  true,
);
document.addEventListener(
  "keyup",
  (e) => {
    if (e.code === orbitCode09) {
      spaceHeld = false;
      orbitCode09 = null;
    }
  },
  true,
);
let middle09 = null;
const down09 = canvas.onpointerdown,
  move09 = canvas.onpointermove,
  up09 = canvas.onpointerup,
  cancel09 = canvas.onpointercancel;
canvas.onpointerdown = (e) => {
  if (e.button === 1 && world) {
    middle09 = { x: e.clientX, y: e.clientY, moved: false };
    e.preventDefault();
  }
  down09(e);
};
canvas.onpointermove = (e) => {
  if (middle09 && !middle09.moved) {
    if (Math.hypot(e.clientX - middle09.x, e.clientY - middle09.y) <= 5) return;
    middle09.moved = true;
  }
  move09(e);
  if (world && mode === "edit" && hover?.hit) {
    let i = index(...hover.hit),
      s = world.palette[world.grid[i]];
    if (s)
      $("coord").textContent = hover.hit.join(" / ") + " · " + label(s.Name);
  }
};
canvas.onpointerup = (e) => {
  let m = middle09;
  middle09 = null;
  up09(e);
  if (
    e.button === 1 &&
    m &&
    !m.moved &&
    Math.hypot(e.clientX - m.x, e.clientY - m.y) <= 5 &&
    mode === "edit" &&
    controls09.pick === "Mouse1"
  )
    pickBlock09(pick(e));
};
canvas.onpointercancel = (e) => {
  middle09 = null;
  cancel09(e);
};
window.addEventListener("blur", () => {
  middle09 = null;
  spaceHeld = false;
  orbitCode09 = null;
});
let recent09 = readPref09("imagi.recent09", []);
function pickBlock09(hit) {
  if (!hit?.hit || mode !== "edit") return;
  let s = world.palette[world.grid[index(...hit.hit)]];
  if (!s || isAir(s.Name)) return;
  activeBlock = structuredClone(s);
  if (["erase", "eraseBox", "piece"].includes(tool)) setTool("place");
  renderActive();
  requestPreview();
  notice("Copiado: " + label(s.Name));
}
function inspect09() {
  let p = hover?.hit;
  if (!p) return notice("Apunta a un bloque");
  let st = world.palette[world.grid[index(...p)]];
  dialog(
    "Inspector de bloque",
    `<h3>${esc(label(st.Name))}</h3><p>${esc(st.Name)} · X ${p[0]}, Y ${p[1]}, Z ${p[2]}</p><pre>${esc(JSON.stringify(st.Properties || {}, null, 2))}</pre>`,
  );
}
const renderActive09 = renderActive;
renderActive = function () {
  renderActive09();
  if (activeBlock) {
    let k = stateKey(activeBlock);
    if (recent09[0] && stateKey(recent09[0]) === k) {
      if (!$("hotbar09").children.length) renderHotbar09();
      return;
    }
    recent09 = [
      structuredClone(activeBlock),
      ...recent09.filter((s) => stateKey(s) !== k),
    ].slice(0, 9);
    writePref09("imagi.recent09", recent09);
    renderHotbar09();
  }
};
function renderHotbar09() {
  if (!assetReady) return;
  let e = $("hotbar09");
  e.replaceChildren();
  for (let s of recent09) {
    let b = document.createElement("button");
    b.title = label(s.Name);
    b.classList.toggle(
      "active",
      !!activeBlock && stateKey(s) === stateKey(activeBlock),
    );
    b.append(iconImg(s.Name));
    b.onclick = () => {
      activeBlock = structuredClone(s);
      if (["erase", "eraseBox", "piece"].includes(tool)) setTool("place");
      renderActive();
      requestPreview();
    };
    e.append(b);
  }
  let add = document.createElement("button");
  add.textContent = "＋";
  add.title = "Abrir catálogo";
  add.onclick = () =>
    document.querySelector('[data-panel="catalogPanel"]').click();
  e.append(add);
}
// Project identity unchanged. Buildings store sparse coordinate deltas, not duplicate worlds.
let guideView09 = "isolated",
  guideBuilding09 = null,
  guideGrid09 = null,
  guideLayers09 = [],
  guideBounds09 = null,
  recordingBuilding09 = null,
  baseProgress09 = null;
function buildings09() {
  return project?.variants?.[project.active]?.buildings || [];
}
function addBuilding09(b) {
  let v = project.variants[project.active];
  (v.buildings ??= []).push(b);
  return b;
}
function delta09(before, after) {
  if (before.size.join() !== after.size.join())
    throw Error("El tamaño cambió durante la construcción");
  let out = [],
    [W, H, D] = before.size;
  Kernel.compare(before, after, (i) => {
    out.push([
      i % W,
      Math.floor(i / (W * D)),
      Math.floor(i / W) % D,
      structuredClone(before.palette[before.grid[i]]),
      structuredClone(after.palette[after.grid[i]]),
    ]);
  });
  return out;
}
function currentBuildingCells09(b) {
  let out = [];
  for (let [x, y, z, a, s] of b.changes) {
    let i = index(x, y, z);
    if (
      i >= 0 &&
      !isAir(s.Name) &&
      stateKey(world.palette[world.grid[i]]) === stateKey(s)
    )
      out.push([i, x, y, z, world.grid[i]]);
  }
  return out;
}
function makeGuide09(b) {
  guideGrid09 = new Uint16Array(world.grid.length);
  let ys = new Set();
  for (let [i, x, y, z, id] of currentBuildingCells09(b)) {
    guideGrid09[i] = id;
    ys.add(y);
  }
  for (const e of world.farm?.entities || [])
    if (b.farmIds?.includes(e.id)) ys.add(Math.floor(e.pos[1]));
  guideLayers09 = [...ys].sort((a, b) => a - b);
  return guideLayers09.length > 0;
}
function updateGuideMenu09() {
  let el = $("guideTarget09");
  el.hidden = mode !== "guide";
  el.innerHTML =
    '<option value="">Proyecto completo</option>' +
    buildings09()
      .map((b) => `<option value="${esc(b.id)}">${esc(b.name)}</option>`)
      .join("");
  el.value = guideBuilding09?.id || "";
  $("guideView09").hidden = mode !== "guide" || !guideBuilding09;
  $("guideView09").value = guideView09;
}
function resetGuide09() {
  if (guideBuilding09 && project && baseProgress09)
    project.progress = baseProgress09;
  guideView09 = "isolated";
  guideBuilding09 = null;
  guideGrid09 = null;
  guideLayers09 = [];
  guideBounds09 = null;
  baseProgress09 = null;
}
function startGuide09(b) {
  if (recordingBuilding09)
    return notice("Finaliza la construcción primero", true);
  if (mode !== "guide") setMode("guide");
  resetGuide09();
  if (!b) {
    refresh();
    rebuild();
    return;
  }
  if (!makeGuide09(b)) {
    guideGrid09 = null;
    return notice("No quedan bloques coincidentes de esta construcción", true);
  }
  baseProgress09 = project.progress;
  guideBuilding09 = b;
  project.progress = b.progress ??= [];
  layer = guideLayers09[0];
  let cells = currentBuildingCells09(b),
    lo = world.size.slice(),
    hi = [0, 0, 0];
  for (const e of world.farm?.entities || [])
    if (b.farmIds?.includes(e.id)) cells.push([-1, ...e.pos.map(Math.floor)]);
  for (let [, x, y, z] of cells)
    for (let k = 0; k < 3; k++) {
      let n = [x, y, z][k];
      lo[k] = Math.min(lo[k], n);
      hi[k] = Math.max(hi[k], n);
    }
  guideBounds09 = [lo, hi];
  target = lo.map((v, i) => (v + hi[i] + 1) / 2);
  dist = Math.max(5, ...hi.map((v, i) => v - lo[i] + 1)) * 1.8;
  refresh();
  rebuild();
  updateGuideMenu09();
}
function guideRenderGrid09() {
  if (!guideBuilding09 || mode !== "guide" || guideView09 === "full")
    return world.grid;
  if (guideView09 === "isolated") return guideGrid09;
  let g = world.grid.slice();
  for (let [x, y, z, a, n] of guideBuilding09.changes) {
    let i = index(x, y, z);
    if (i >= 0 && guideGrid09[i] && y > layer) g[i] = 0;
  }
  return g;
}
$("guideView09").onchange = (e) => {
  guideView09 = e.target.value;
  rebuild();
};
$("guideTarget09").onchange = (e) =>
  startGuide09(buildings09().find((b) => b.id === e.target.value));
const setMode09 = setMode;
setMode = function (m) {
  if (recordingBuilding09 && m !== "edit") {
    notice("Finaliza la grabación de la construcción primero", true);
    return;
  }
  resetGuide09();
  setMode09(m);
  updateGuideMenu09();
};
const open09 = openProject;
openProject = async function (...args) {
  if (recordingBuilding09) await finishRecording09();
  resetGuide09();
  let v = await open09(...args);
  updateGuideMenu09();
  return v;
};
const variantChange09 = $("variant").onchange,
  newVariant09 = $("newVariant").onclick;
$("variant").onchange = async (e) => {
  if (recordingBuilding09) {
    let n = e.target.value;
    await finishRecording09();
    e.target.value = n;
  }
  variantChange09(e);
};
$("newVariant").onclick = async () => {
  if (recordingBuilding09) await finishRecording09();
  if (guideBuilding09) setMode("edit");
  newVariant09();
};
const home09 = goHome;
goHome = async function () {
  if (recordingBuilding09) await finishRecording09();
  resetGuide09();
  return home09();
};
$("brand").onclick = $("back").onclick = () =>
  busy("Guardando proyecto…", goHome);
const refresh09 = refresh;
refresh = function () {
  refresh09();
  if (!world || !project) return;
  updateGuideMenu09();
  if (mode === "guide" && guideBuilding09) {
    let i = guideLayers09.indexOf(layer),
      done = guideLayers09.filter((y) => project.progress.includes(y)).length;
    $("layerNumber").textContent =
      `Capa ${i + 1} / ${guideLayers09.length} · Y ${layer}`;
    $("progress").max = guideLayers09.length;
    $("progress").value = done;
    $("progressText").textContent =
      done + " de " + guideLayers09.length + " capas";
    $("layerSlider").min = 0;
    $("layerSlider").max = guideLayers09.length - 1;
    $("layerSlider").value = i;
    $("prevLayer").disabled = i <= 0;
    $("nextLayer").disabled = i >= guideLayers09.length - 1;
    $("blockCount").textContent =
      fmt(currentBuildingCells09(guideBuilding09).length) +
      " bloques · " +
      guideBuilding09.name;
  } else $("layerSlider").min = 0;
};
const counts09 = materialCounts;
materialCounts = function () {
  if (!guideBuilding09 || mode !== "guide") return counts09();
  let out = new Map();
  for (let [i, x, y, z, id] of currentBuildingCells09(guideBuilding09)) {
    if (
      (materialScope === "layer" && y !== layer) ||
      (materialScope === "remaining" && project.progress.includes(y))
    )
      continue;
    let n = world.palette[id].Name;
    out.set(n, (out.get(n) || 0) + 1);
  }
  return out;
};
const prevLayer09 = $("prevLayer").onclick,
  nextLayer09 = $("nextLayer").onclick,
  slider09 = $("layerSlider").oninput,
  completed09 = $("completed").onchange;
function changeGuideLayer09(i) {
  layer = guideLayers09[Math.max(0, Math.min(guideLayers09.length - 1, i))];
  refresh();
  rebuild();
  rememberTab();
}
$("prevLayer").onclick = () =>
  guideBuilding09
    ? changeGuideLayer09(guideLayers09.indexOf(layer) - 1)
    : prevLayer09();
$("nextLayer").onclick = () =>
  guideBuilding09
    ? changeGuideLayer09(guideLayers09.indexOf(layer) + 1)
    : nextLayer09();
$("layerSlider").oninput = (e) =>
  guideBuilding09 ? changeGuideLayer09(+e.target.value) : slider09(e);
$("completed").onchange = (e) => {
  completed09(e);
  if (guideBuilding09) guideBuilding09.progress = [...project.progress];
};
async function finishRecording09() {
  let r = recordingBuilding09;
  if (!r) return;
  await finishStroke08();
  if (
    r.project !== project.id ||
    (r.variant !== project.active && r.original !== true)
  ) {
    recordingBuilding09 = null;
    return notice("La variante cambió; no se registró la construcción", true);
  }
  let changes = delta09(r.before, world);
  recordingBuilding09 = null;
  const farmIds = farmDelta11(r.before.farm, world.farm).flatMap(([, b]) =>
    b ? [b.id] : [],
  );
  if (changes.length || farmIds.length) {
    addBuilding09({ id: uid(), name: r.name, changes, progress: [], farmIds });
    await saveCurrent();
    notice("Construcción registrada: " + fmt(changes.length) + " cambios");
  } else notice("No hay cambios para registrar");
  $("buildings09").classList.remove("active");
}
async function exportBuilding09(b) {
  let cells = currentBuildingCells09(b);
  if (!cells.length) throw Error("No hay bloques que exportar");
  let lo = world.size.slice(),
    hi = [0, 0, 0];
  for (let [, x, y, z] of cells)
    for (let k = 0; k < 3; k++) {
      let n = [x, y, z][k];
      lo[k] = Math.min(lo[k], n);
      hi[k] = Math.max(hi[k], n);
    }
  let w = makeWorld(hi.map((n, i) => n - lo[i] + 1)),
    map = new Map();
  w.min = world.min.map((v, i) => v + lo[i]);
  for (let [, x, y, z, id] of cells) {
    if (!map.has(id)) {
      map.set(id, w.palette.length);
      w.palette.push(structuredClone(world.palette[id]));
    }
    w.grid[x - lo[0] + w.size[0] * (z - lo[2] + w.size[2] * (y - lo[1]))] =
      map.get(id);
  }
  w.total = cells.length;
  if (
    b.farmIds?.length &&
    !confirm(
      "La exportación .litematic solo incluye bloques. Descarga también la guía desde Granjas. ¿Continuar?",
    )
  )
    return;
  await exportLitematic(w, { name: b.name, active: 1, original: null });
  notice(
    "Origen local de la pieza: " +
      lo.join(", ") +
      " · las eliminaciones no se exportan como bloques",
  );
}
function buildingsDialog09() {
  if (!world) return;
  let list = buildings09();
  dialog(
    "Construcciones",
    `<p>El mundo base permanece completo. Cada construcción tiene su propio plano, materiales y progreso.</p><div class="row"><button id="record09" class="primary">${recordingBuilding09 ? "Finalizar construcción" : "＋ Registrar nueva construcción"}</button><button id="fromSelection09" ${selection || blockSelection08() ? "" : "disabled"}>Desde selección</button></div><div class="building-list09">${list.map((b, i) => `<article><div><strong>${esc(b.name)}</strong><small>${fmt(b.changes.length)} cambios · ${b.progress?.length || 0} capas completadas</small></div><div class="row"><button data-guide09="${i}">Paso a paso</button><button data-export09="${i}">.litematic</button><button data-rename09="${i}">✎</button><button data-forget09="${i}" title="Desvincular sin eliminar bloques">×</button></div></article>`).join("") || "<p>Todavía no hay construcciones independientes.</p>"}</div>`,
  );
  $("record09").onclick = () =>
    busy("Preparando construcción…", async () => {
      if (recordingBuilding09) {
        await finishRecording09();
        buildingsDialog09();
        return;
      }
      if (mode !== "edit") return notice("Entra primero en edición");
      let name = prompt("Nombre de la construcción", "Nueva construcción");
      if (!name?.trim()) return;
      recordingBuilding09 = {
        name: name.trim(),
        before: snapshot(),
        project: project.id,
        variant: project.active,
        original: !!project.original && project.active === 0,
      };
      $("buildings09").classList.add("active");
      closeDialog();
      notice("Grabando cambios · vuelve a Construcciones para finalizar");
    });
  $("fromSelection09").onclick = () =>
    busy("Registrando selección…", async () => {
      let name = prompt("Nombre de la construcción", "Construcción");
      if (!name?.trim()) return;
      let cells = blockSelection08()
          ? [...blockSet08]
          : boxIndices(...selection),
        changes = [];
      for (let i of cells) {
        let st = world.palette[world.grid[i]];
        if (!isAir(st.Name))
          changes.push([...coords(i), AIR, structuredClone(st)]);
      }
      if (!changes.length) return notice("Selección vacía");
      addBuilding09({
        id: uid(),
        name: name.trim(),
        changes,
        progress: [],
        reference: true,
      });
      await saveCurrent();
      buildingsDialog09();
    });
  for (let [attr, fn] of [
    [
      "guide",
      (b) => {
        closeDialog();
        startGuide09(b);
      },
    ],
    [
      "export",
      (b) => busy("Exportando construcción…", () => exportBuilding09(b)),
    ],
    [
      "rename",
      async (b) => {
        let n = prompt("Nombre", b.name);
        if (n?.trim()) {
          b.name = n.trim();
          await saveCurrent();
          buildingsDialog09();
        }
      },
    ],
    [
      "forget",
      async (b) => {
        if (!confirm("¿Desvincular el plano sin borrar bloques?")) return;
        if (guideBuilding09 === b) resetGuide09();
        let a = buildings09();
        a.splice(a.indexOf(b), 1);
        await saveCurrent();
        refresh();
        rebuild();
        buildingsDialog09();
      },
    ],
  ])
    document
      .querySelectorAll("[data-" + attr + "09]")
      .forEach((el) => (el.onclick = () => fn(list[+el.dataset[attr + "09"]])));
}
$("buildings09").onclick = buildingsDialog09;
// Name changes keep the persistent project id and all variants.
async function renameProject09(p) {
  let n = prompt("Nombre del proyecto", p.name);
  if (!n?.trim()) return;
  p.name = n.trim();
  if (project?.id === p.id) {
    project.name = p.name;
    await saveCurrent();
    refresh();
    renderTabs();
  } else {
    await dbSet("project:" + p.id, p);
    let m = projects.find((x) => x.id === p.id);
    if (m) m.name = p.name;
    await dbSet("projects", projects);
    renderHome();
  }
}
$("projectName").title = "Doble clic para renombrar";
$("projectName").ondblclick = () => renameProject09(project);
$("variant").ondblclick = async () => {
  let v = project.variants[project.active],
    n = prompt("Nombre de la variante", v.name);
  if (n?.trim()) {
    v.name = n.trim();
    await saveCurrent();
    refresh();
  }
};
const homeRender09 = renderHome;
renderHome = function () {
  homeRender09();
  for (let el of $("projects").querySelectorAll(".project-card")) {
    let b = document.createElement("button");
    b.textContent = "✎";
    b.title = "Renombrar proyecto";
    let list = projects
        .filter(
          (v) =>
            !v.pieceWorkshop &&
            v.name
              .toLowerCase()
              .includes($("projectSearch").value.toLowerCase()),
        )
        .sort((a, b) => b.modified - a.modified),
      i = [...$("projects").querySelectorAll(".project-card")].indexOf(el);
    b.onclick = async () =>
      renameProject09(await dbGet("project:" + list[i].id));
    el.querySelector(".actions").prepend(b);
  }
};
$("projectSearch").oninput = renderHome;
// Geometry previews use exactly the same voxel generator as placement.
const generator09 = $("generator").onclick;
function drawShape09(cv, g) {
  let c = cv.getContext("2d"),
    W = cv.width,
    H = cv.height;
  c.clearRect(0, 0, W, H);
  let points = shapePoints(g),
    s =
      Math.min(
        W / (g.size[0] + g.size[2] + 2),
        H / (g.size[1] + (g.size[0] + g.size[2]) * 0.5 + 2),
      ) * 0.85;
  let pos = (p) => [
    W / 2 + (p[0] - p[2] - (g.size[0] - g.size[2]) / 2) * s,
    H * 0.72 +
      (p[0] + p[2] - (g.size[0] + g.size[2] - 2) / 2) * s * 0.5 -
      p[1] * s,
  ];
  let filled = new Set(points.map((p) => p.join(",")));
  let path = (a, color) => {
    c.beginPath();
    for (let j = 0; j < a.length; j++)
      j ? c.lineTo(...a[j]) : c.moveTo(...a[j]);
    c.closePath();
    c.fillStyle = color;
    c.fill();
    c.strokeStyle = "#11182055";
    c.lineWidth = 0.6;
    c.stroke();
  };
  for (let p of points.sort(
    (a, b) => a[0] + a[2] + a[1] * 2 - b[0] - b[2] - b[1] * 2,
  )) {
    let [x, y] = pos(p);
    if (!filled.has([p[0], p[1] + 1, p[2]].join(",")))
      path(
        [
          [x, y],
          [x + s, y - s / 2],
          [x + 2 * s, y],
          [x + s, y + s / 2],
        ],
        "#c6d3d5",
      );
    if (!filled.has([p[0], p[1], p[2] + 1].join(",")))
      path(
        [
          [x, y],
          [x + s, y + s / 2],
          [x + s, y + 1.5 * s],
          [x, y + s],
        ],
        "#73878d",
      );
    if (!filled.has([p[0] + 1, p[1], p[2]].join(",")))
      path(
        [
          [x + s, y + s / 2],
          [x + 2 * s, y],
          [x + 2 * s, y + s],
          [x + s, y + 1.5 * s],
        ],
        "#9aadb2",
      );
  }
  return points.length;
}
$("generator").onclick = () => {
  generator09();
  let select = $("shape"),
    wrap = document.createElement("div");
  wrap.className = "shape-grid09";
  let options = [...select.options];
  select.parentElement.before(wrap);
  select.parentElement.hidden = true;
  for (let o of options) {
    let b = document.createElement("button"),
      cv = document.createElement("canvas");
    cv.width = 140;
    cv.height = 110;
    drawShape09(cv, {
      shape: o.value,
      size: [9, ["circle", "ring"].includes(o.value) ? 1 : 7, 9],
      hollow: false,
      thickness: 1,
    });
    b.append(cv, document.createTextNode(o.textContent));
    b.dataset.shape09 = o.value;
    b.onclick = () => {
      select.value = o.value;
      select.onchange();
      update();
    };
    wrap.append(b);
  }
  let preview = document.createElement("canvas");
  preview.width = 350;
  preview.height = 180;
  preview.className = "shape-preview09";
  let info = document.createElement("small");
  $("shapeApply").before(preview, info);
  function update() {
    wrap
      .querySelectorAll("button")
      .forEach((b) =>
        b.classList.toggle("active", b.dataset.shape09 === select.value),
      );
    let s = readDims();
    if (
      s.some((n) => !Number.isInteger(n) || n < 1) ||
      s.reduce((a, b) => a * b, 1) > 1000000
    ) {
      info.textContent = "Dimensiones inválidas";
      return;
    }
    let ratio = Math.min(1, 25 / Math.max(...s)),
      v = s.map((n) => Math.max(1, Math.round(n * ratio))),
      g = {
        shape: select.value,
        size: v,
        hollow: $("hollow").checked,
        thickness: Math.max(1, Math.round(+$("thickness").value * ratio)),
      };
    drawShape09(preview, g);
    info.textContent =
      (ratio < 1 ? "Vista reducida · " : "") +
      s.join(" × ") +
      " · " +
      (ratio === 1
        ? fmt(shapePoints(g).length) + " bloques"
        : "previsualización proporcional");
  }
  for (let id of ["dim0", "dim1", "dim2", "hollow", "thickness"])
    $(id).addEventListener("input", update);
  update();
};
// Symmetry and repetition applied to the placement transaction; protection is still enforced by the base editor.
let transform09 = {
  axes: [false, false, false],
  center: [0, 0, 0],
  count: 1,
  step: [0, 0, 0],
};
const apply09 = applyChanges;
applyChanges = async function (changes) {
  if (
    (mode === "edit" && transform09.axes.some(Boolean)) ||
    (mode === "edit" && transform09.count > 1)
  ) {
    let out = new Map(changes),
      symCache = new Map();
    for (let [i, id] of changes) {
      if (i < 0) continue;
      let points = [{ p: coords(i), id }];
      for (let k = 0; k < 3; k++)
        if (transform09.axes[k])
          points.push(
            ...(await Promise.all(
              points.map(async ({ p, id }) => {
                const q = p.map((n, j) =>
                  j === k ? 2 * transform09.center[k] - n : n,
                );
                const st = world.palette[id];
                if (!st || !id) return { p: q, id };
                let result =
                  k === 1
                    ? mirrorVertical100(st)
                    : transformState09(st, 0, k === 0 ? "x" : "z");
                let key = stateKey(result);
                if (!symCache.has(key)) symCache.set(key, stateId(result));
                return { p: q, id: await symCache.get(key) };
              }),
            )),
          );
      for (let { p, id: outId } of points)
        for (let n = 0; n < transform09.count; n++) {
          const q = p.map((v, k) => v + n * transform09.step[k]),
            j = index(...q);
          if (
            j >= 0 &&
            !out.has(j) &&
            (transform09.overwrite || !world.grid[j] || world.grid[j] === outId)
          )
            out.set(j, outId);
        }
    }
    changes = [...out];
  }
  return apply09(changes);
};
$("architect09").onclick = () => {
  dialog(
    "Transformaciones",
    `<p>Simetría y repetición de posiciones durante la edición. Se reflejan las orientaciones compatibles. Las regiones protegidas se conservan.</p><h3>Simetría</h3>${["X", "Y", "Z"].map((s, i) => `<div class="row"><label><input type="checkbox" id="mirror09${i}" ${transform09.axes[i] ? "checked" : ""}> Eje ${s}</label><input type="number" step="0.5" id="center09${i}" value="${transform09.axes[i] ? transform09.center[i] : Math.floor(world.size[i] / 2)}"></div>`).join("")}<h3>Repetición lineal</h3><label class="field">Cantidad (incluye original)<input id="repeat09" type="number" min="1" max="32" value="${transform09.count}"></label><div class="cols">${["X", "Y", "Z"].map((s, i) => `<label class="field">Δ ${s}<input type="number" id="step09${i}" value="${transform09.step[i]}"></label>`).join("")}</div><label><input type="checkbox" id="overwrite100" ${transform09.overwrite ? "checked" : ""}> Permitir que las copias sustituyan bloques existentes</label><div class="row"><button id="transformOff09">Desactivar</button><button id="transformApply09" class="primary">Aplicar</button></div>`,
  );
  $("transformOff09").onclick = () => {
    transform09 = {
      axes: [false, false, false],
      center: [0, 0, 0],
      count: 1,
      step: [0, 0, 0],
    };
    $("architect09").classList.remove("active");
    closeDialog();
  };
  $("transformApply09").onclick = () => {
    let center = [0, 1, 2].map((i) => +$("center09" + i).value),
      step = [0, 1, 2].map((i) => +$("step09" + i).value);
    if (
      center.some((n) => !Number.isFinite(n) || !Number.isInteger(n * 2)) ||
      step.some((n) => !Number.isInteger(n))
    )
      return notice("Coordenadas inválidas", true);
    transform09 = {
      axes: [0, 1, 2].map((i) => $("mirror09" + i).checked),
      overwrite: $("overwrite100").checked,
      center,
      step,
      count: Math.max(1, Math.min(32, Math.floor(+$("repeat09").value || 1))),
    };
    $("architect09").classList.toggle(
      "active",
      transform09.axes.some(Boolean) || transform09.count > 1,
    );
    closeDialog();
  };
};
applyAppearance09();
keyTooltips09();
renderHotbar09();
// Architecture helpers. Coordinates stay local and block orientation is transformed for cardinal states.
function mirrorVertical100(st) {
  let s = structuredClone(st),
    p = s.Properties;
  if (p) {
    let swap = {
      top: "bottom",
      bottom: "top",
      upper: "lower",
      lower: "upper",
      up: "down",
      down: "up",
      floor: "ceiling",
      ceiling: "floor",
    };
    for (let k of ["facing", "half", "type", "face", "vertical_direction"])
      if (Object.hasOwn(swap, p[k])) p[k] = swap[p[k]];
    if ("up" in p && "down" in p) [p.up, p.down] = [p.down, p.up];
  }
  return s;
}
function transformState09(st, turn = 0, mirror = null) {
  let s = structuredClone(st),
    p = s.Properties;
  if (!p) return s;
  let card = ["north", "east", "south", "west"],
    map = (d) => {
      if (!card.includes(d)) return d;
      let n = card.indexOf(d);
      if (mirror === "x") n = (4 - n) % 4;
      if (mirror === "z") n = (6 - n) % 4;
      return card[(n + turn + 4) % 4];
    };
  if (p.facing) p.facing = map(p.facing);
  if (st.Name.endsWith("rail") && p.shape) {
    if (p.shape.startsWith("ascending_"))
      p.shape = "ascending_" + map(p.shape.slice(10));
    else {
      let pair = p.shape.split("_").map(map);
      let opt = [
        "north_south",
        "east_west",
        "north_east",
        "north_west",
        "south_east",
        "south_west",
      ];
      p.shape =
        opt.find((k) => pair.every((d) => k.split("_").includes(d))) || p.shape;
    }
  }
  let copy = { ...p };
  for (let k of card) if (k in copy) p[map(k)] = copy[k];
  if (turn % 2 && ["x", "z"].includes(p.axis))
    p.axis = p.axis === "x" ? "z" : "x";
  if (p.rotation !== undefined) {
    let r = +p.rotation;
    if (mirror === "x") r = (16 - r) % 16;
    if (mirror === "z") r = (8 - r + 16) % 16;
    p.rotation = String((r + turn * 4 + 16) % 16);
  }
  if (mirror && p.shape?.endsWith("_left"))
    p.shape = p.shape.replace("_left", "_right");
  else if (mirror && p.shape?.endsWith("_right"))
    p.shape = p.shape.replace("_right", "_left");
  if (mirror && ["left", "right"].includes(p.hinge))
    p.hinge = p.hinge === "left" ? "right" : "left";
  if (mirror && s.Name.endsWith("chest") && ["left", "right"].includes(p.type))
    p.type = p.type === "left" ? "right" : "left";
  return s;
}
function pieceFromSelection09() {
  if (!selection && !blockSelection08()) return null;
  let [lo, hi] = selection || selectionBounds08(),
    blocks = [];
  for (let i of blockSelection08() ? blockSet08 : boxIndices(...selection)) {
    let st = world.palette[world.grid[i]];
    if (!isAir(st.Name))
      blocks.push([...coords(i).map((v, k) => v - lo[k]), structuredClone(st)]);
  }
  return {
    size: hi.map((v, k) => v - lo[k] + 1),
    blocks,
    farm: extractFarm11(
      world,
      [lo, hi],
      blockSelection08() ? blockSet08 : null,
    ),
  };
}
function transformBlocks11(piece, turn, mirror) {
  if (Kernel.wasm) return Kernel.transform(piece, turn, mirror);
  let [W, H, D] = piece.size;
  let blocks = piece.blocks.map(([x, y, z, s]) => {
    if (mirror === "x") x = W - 1 - x;
    if (mirror === "z") z = D - 1 - z;
    let q =
      turn === 1
        ? [D - 1 - z, y, x]
        : turn === 2
          ? [W - 1 - x, y, D - 1 - z]
          : turn === 3
            ? [z, y, W - 1 - x]
            : [x, y, z];
    return [...q, transformState09(s, turn, mirror)];
  });
  return { size: turn % 2 ? [D, H, W] : [W, H, D], blocks };
}
function resizeDialog09() {
  if (recordingBuilding09 || massPreview05)
    return notice(
      "Termina el registro o la vista previa antes de cambiar dimensiones",
      true,
    );
  const owner = project,
    old = owner.variants[owner.active],
    key = world.grid;
  dialog(
    "Dimensiones del proyecto",
    `<p>La esquina mínima se mantiene en [${world.min.join(", ")}]. Crearemos una variante independiente. El original y sus vínculos siguen disponibles.</p>${dimsFields(world.size)}
 <div class="row"><button id="resizeApply09" class="primary">Revisar dimensiones</button></div><p id="resizeMsg100" role="status"></p><label id="resizeWarn100" hidden><input type="checkbox"> Acepto dejar fuera los bloques indicados en la nueva variante</label><div class="row"><button class="primary" id="resizeCommit100" hidden>Crear variante</button></div>`,
  );
  const review = $("resizeApply09"),
    message = $("resizeMsg100"),
    warning = $("resizeWarn100"),
    ok = $("resizeCommit100");
  function clear() {
    ok.hidden = warning.hidden = true;
    warning.firstChild.checked = false;
    message.textContent = "";
    ok.onclick = null;
  }
  for (let i = 0; i < 3; i++) $("dim" + i).oninput = clear;
  review.onclick = async () => {
    clear();
    review.disabled = true;
    let size = readDims(),
      [W, H, D] = world.size,
      [nw, nh, nd] = size;
    const same = () =>
      review.isConnected &&
      size.join() === readDims().join() &&
      world?.grid === key &&
      project === owner &&
      owner.variants[owner.active] === old;
    try {
      if (
        !size.every((n) => Number.isSafeInteger(n) && n > 0) ||
        nw * nh * nd > MAX_CELLS
      )
        throw Error(
          "Usa dimensiones enteras positivas con un máximo de 32 millones de celdas.",
        );
      if (size.join() === world.size.join())
        throw Error("Las dimensiones ya coinciden.");
      const outside = (p) => p.some((v, k) => v >= size[k]);
      if (world.farm?.entities.some((e) => outside(e.pos)))
        throw Error(
          "El recorte afectaría a referencias de Granjas. Muévelas primero.",
        );
      if (world.protected?.some((r) => outside(r.hi)))
        throw Error(
          "El recorte alcanzaría una zona protegida. Conserva esa región.",
        );
      if (
        buildings09().some((b) => b.changes.some((c) => outside(c.slice(0, 3))))
      )
        throw Error(
          "El recorte afectaría al registro de una construcción. Amplía los límites.",
        );
      let air = world.palette.map((s) => isAir(s.Name)),
        removed = 0,
        first,
        last = performance.now();
      if (nw < W || nh < H || nd < D)
        for (let y = 0; y < H; y++)
          for (let z = 0; z < D; z++) {
            let base = W * (z + D * y);
            for (let x = y < nh && z < nd ? nw : 0; x < W; x++)
              if (!air[key[base + x]]) {
                removed++;
                first ??= [x, y, z];
              }
            if (performance.now() - last > 18) {
              message.textContent = "Revisando el recorte…";
              await nextTick05();
              if (!same()) return;
              last = performance.now();
            }
          }
      if (!same()) return;
      const signature = fingerprint100(world);
      message.textContent =
        fmt(nw * nh * nd) +
        " celdas · " +
        fmt(world.total - removed) +
        " bloques conservados · " +
        fmt(removed) +
        " fuera del límite" +
        (first ? " · Primer recorte en [" + first.join(", ") + "]" : "");
      warning.hidden = !removed;
      ok.hidden = false;
      ok.onclick = async () => {
        if (removed && !warning.firstChild.checked) {
          warning.firstChild.focus();
          return;
        }
        if (!same() || signature !== fingerprint100(world)) {
          clear();
          message.textContent = "Vuelve a revisar el proyecto.";
          return;
        }
        ok.disabled = true;
        await busy("Creando variante…", async () => {
          try {
            await saveCurrent();
            const grid = new Uint16Array(nw * nh * nd);
            for (let y = 0; y < Math.min(H, nh); y++)
              for (let z = 0; z < Math.min(D, nd); z++) {
                let a = W * (z + D * y);
                grid.set(
                  key.subarray(a, a + Math.min(W, nw)),
                  nw * (z + nd * y),
                );
              }
            const v = {
              ...old,
              name: "Dimensiones " + size.join(" × "),
              data: { ...old.data, grid, size },
              progress: (old.progress || []).filter((y) => y < nh),
              buildings: structuredClone(old.buildings || []),
            };
            delete v.aiAuthorization;
            delete v.linkId091;
            for (let rec of [v, ...v.buildings])
              if (rec.done100) {
                let done = {};
                for (let [i, state] of Object.entries(rec.done100)) {
                  let [x, y, z] = coords(+i);
                  if (!outside([x, y, z])) done[x + nw * (z + nd * y)] = state;
                }
                rec.done100 = done;
                rec.size100 = size.slice();
              }
            closeDialog();
            await openProject({
              ...owner,
              variants: [...owner.variants, v],
              active: owner.variants.length,
              camera: null,
            });
            notice(
              "Variante creada. El proyecto anterior sigue en la lista de variantes.",
            );
          } catch (e) {
            ok.disabled = false;
            if (project !== owner) await openProject(owner);
            throw e;
          }
        });
      };
    } catch (e) {
      message.textContent = e.message;
    } finally {
      review.disabled = false;
    }
  };
}
function compareDialog09() {
  if (project.variants.length < 2) return notice("Crea al menos dos variantes");
  dialog(
    "Comparar variantes",
    `<label class="field">Comparar con<select id="compareVariant09">${project.variants.map((v, i) => (i === project.active ? "" : `<option value="${i}">${esc(v.name)}</option>`)).join("")}</select></label><div id="comparison09"></div><canvas id="compareCanvas09" width="420" height="260"></canvas>`,
  );
  function draw() {
    let v = project.variants[+$("compareVariant09").value].data;
    if (v.size.join() !== world.size.join()) {
      $("comparison09").textContent =
        "Las dimensiones difieren. Compara dos variantes del mismo tamaño.";
      return;
    }
    let diff = delta09(v, world);
    $("compareCanvas09").hidden = true;
    preview100($("comparison09"), world, diff);
  }
  $("compareVariant09").onchange = draw;
  draw();
}
const basicArchitect09 = $("architect09").onclick;
$("architect09").onclick = () => {
  if (mode !== "edit") return;
  basicArchitect09();
  let el = document.createElement("div");
  el.innerHTML = `<h3>Piezas y espacio</h3><div class="row"><button id="rotatePiece09">Girar selección 90°</button><button id="mirrorX09">Reflejar X</button><button id="mirrorZ09">Reflejar Z</button></div><div class="row"><button id="resizeWorkspace09">Dimensiones</button><button id="compare09">Comparar variantes</button><button id="circular09">Repetición circular</button></div>`;
  $("dialogBody").append(el);
  for (let [id, t, m] of [
    ["rotatePiece09", 1, null],
    ["mirrorX09", 0, "x"],
    ["mirrorZ09", 0, "z"],
  ])
    $(id).onclick = () => {
      let piece = pieceFromSelection09();
      if (!piece?.blocks.length)
        return notice("Selecciona una construcción primero");
      selectedPiece = transformPiece09(piece, t, m);
      clearBlocks08();
      selection = null;
      setTool("piece");
      closeDialog();
      notice("Coloca la copia transformada con un clic");
    };
  $("resizeWorkspace09").onclick = resizeDialog09;
  $("compare09").onclick = compareDialog09;
  $("circular09").onclick = () => {
    let piece = pieceFromSelection09();
    if (!piece?.blocks.length)
      return notice("Selecciona una construcción primero");
    let bounds = selection || selectionBounds08(),
      x0 = (bounds[0][0] + bounds[1][0]) / 2,
      z0 = (bounds[0][2] + bounds[1][2]) / 2;
    dialog(
      "Repetición circular",
      `<p>Distribuye copias alrededor de un centro. Las copias rotan al cuarto de vuelta más próximo para conservar bloques válidos.</p><div class="cols"><label class="field">Centro X<input id="circleX09" type="number" step=".5" value="${x0}"></label><label class="field">Centro Z<input id="circleZ09" type="number" step=".5" value="${z0}"></label><label class="field">Copias (sin original)<input id="circleN09" type="number" min="1" max="31" value="3"></label></div><button id="circleApply09" class="primary">Revisar copias</button>`,
    );
    $("circleApply09").onclick = () =>
      busy("Preparando copias…", async () => {
        let X = +$("circleX09").value,
          Z = +$("circleZ09").value,
          N = Math.floor(+$("circleN09").value);
        if (
          !Number.isFinite(X) ||
          !Number.isFinite(Z) ||
          N < 1 ||
          N > 31 ||
          piece.blocks.length * N > 1000000
        )
          throw Error("Parámetros inválidos o demasiados bloques");
        if (X === x0 && Z === z0)
          throw Error("El centro debe estar separado del centro de la pieza");
        let combinedFarm = world.farm;
        let changes = new Map(),
          collision = 0,
          overlap = 0;
        for (let k = 1; k <= N; k++) {
          let angle = (2 * Math.PI * k) / (N + 1),
            turn = (Math.round(angle / (Math.PI / 2)) + 4) % 4,
            p = transformPiece09(piece, turn, null),
            cx = Math.round(
              X +
                (x0 - X) * Math.cos(angle) -
                (z0 - Z) * Math.sin(angle) -
                (p.size[0] - 1) / 2,
            ),
            cz = Math.round(
              Z +
                (x0 - X) * Math.sin(angle) +
                (z0 - Z) * Math.cos(angle) -
                (p.size[2] - 1) / 2,
            );
          combinedFarm = placeFarm11(
            p,
            [cx, bounds[0][1], cz],
            false,
            combinedFarm,
          );
          for (let [x, y, z, st] of p.blocks) {
            let i = index(cx + x, bounds[0][1] + y, cz + z);
            if (i < 0 || protectedIndex05(world, i))
              throw Error(
                "Una copia sale del espacio o toca una región protegida",
              );
            if (changes.has(i)) overlap++;
            if (!isAir(world.palette[world.grid[i]].Name)) collision++;
            changes.set(i, st);
          }
        }
        if (
          !confirm(
            fmt(changes.size) +
              " posiciones · " +
              collision +
              " sobre bloques existentes · " +
              overlap +
              " solapamientos entre copias. ¿Aplicar?",
          )
        )
          return;
        let ids = new Map(),
          edits = [];
        for (let [i, st] of changes) {
          let k = stateKey(st);
          if (!ids.has(k)) ids.set(k, await stateId(st));
          edits.push([i, ids.get(k)]);
        }
        closeDialog();
        await groupedFarm11(combinedFarm, () => apply09(edits));
        notice("Repetición circular aplicada");
      });
  };
};
