// 0.9.7: compare the current layer against the real cell immediately below.
// Display-only classification; never changes palette, world grid, progress or exports.
const guideSupportPrefs097 = {
  enabled: true,
  color: "auto",
  custom: "#ffbd55",
  intensity: 92,
  ...readPref09("imagi.guideSupport097", {}),
};
function guideOccupiedIds097(w) {
  return w.palette.map((p, i) => i !== 0 && !!p && !isAir(p.Name));
}
function guideHasBelow097(w, i, y, occupied = guideOccupiedIds097(w)) {
  return y > 0 && !!occupied[w.grid[i - w.size[0] * w.size[2]]];
}
function guideAlpha097(trans, marked, supported) {
  return supported
    ? (marked ? (trans ? 124 : 249) : trans ? 125 : 250) / 255
    : marked
      ? (trans ? 122 : 245) / 255
      : trans
        ? 0.52
        : 1;
}
function colorRGB097(c) {
  return [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16) / 255);
}
function guideSupportColor097() {
  if (
    guideSupportPrefs097.color === "custom" &&
    /^#[0-9a-f]{6}$/i.test(guideSupportPrefs097.custom)
  )
    return guideSupportPrefs097.custom;
  let a = guideColorRGB096(),
    amber = colorRGB097("#ffbd55");
  return Math.hypot(...a.map((v, i) => v - amber[i])) < 0.55
    ? "#65b6ff"
    : "#ffbd55";
}
function guideSupportRGB097() {
  return colorRGB097(guideSupportColor097());
}
function guideSupportIntensity097() {
  let n = Number(guideSupportPrefs097.intensity);
  return Math.max(0.45, Math.min(1, Number.isFinite(n) ? n / 100 : 0.92));
}
function guideSupportStyle098() {
  return renderStyle094 === 2 || renderStyle094 === 3;
}
function guideSupportActive097() {
  return !!(
    world &&
    mode === "guide" &&
    guideSupportStyle098() &&
    guideSupportPrefs097.enabled
  );
}
// Layer range is independent of render style and target/context selection.
let guideSlice098 = readPref09("imagi.guideSlice098", false) === true;
function guideLayerRange098(y, h, isSlice, fullContext) {
  return isSlice ? [Math.max(0, y - 1), y] : [0, fullContext ? h - 1 : y];
}
function guideSliceGrid098(w, g, y, isolated) {
  if (!isolated || y <= 0) return g;
  let plane = w.size[0] * w.size[2],
    start = y * plane,
    ids = guideOccupiedIds097(w),
    copy = null;
  for (let i = start; i < start + plane; i++) {
    if (ids[g[i]] && !ids[g[i - plane]] && ids[w.grid[i - plane]]) {
      copy ??= g.slice();
      copy[i - plane] = w.grid[i - plane];
    }
  }
  return copy || g;
}
function guideMeshGrid098() {
  if (mode !== "guide" || !guideGrid09) return world.grid;
  if (!guideSlice098) return guideRenderGrid09();
  if (guideView09 !== "isolated") return world.grid;
  return guideSliceGrid098(world, guideGrid09, layer, true);
}
function guidePickId098(i, y, markLayer) {
  if (mode !== "guide" || !guideGrid09) return world.grid[i];
  if (markLayer || guideView09 === "isolated") {
    let id = guideGrid09[i];
    if (!markLayer && guideSlice098 && y === layer - 1 && !id) {
      let above = i + world.size[0] * world.size[2];
      if (guideGrid09[above]) return world.grid[i];
    }
    return id;
  }
  return world.grid[i];
}

const legend097 = document.createElement("div");
legend097.id = "guideSupportLegend097";
legend097.hidden = true;
legend097.innerHTML =
  '<div><span class="swatch097" id="supportedSwatch097"></span><strong id="supportedCount097">0</strong><span>Con bloque debajo</span></div><div><span class="swatch097" id="unsupportedSwatch097"></span><strong id="unsupportedCount097">0</strong><span>Sin bloque debajo</span></div><label class="guideSliceLabel098" for="guideSlice098">Capas visibles <select id="guideSlice098" title="Mostrar solo la capa actual y la inmediatamente inferior"><option value="all">Vista habitual</option><option value="pair">Anterior + actual</option></select></label><button id="supportToggle097" title="Activar o desactivar el color de apoyo" aria-label="Activar o desactivar el color de apoyo">Apoyo ✓</button><small id="supportHint097" role="status"></small>';
$("viewPreset").closest(".viewbar").after(legend097);
$("guideSlice098").value = guideSlice098 ? "pair" : "all";
$("guideSlice098").onchange = (e) => {
  guideSlice098 = e.target.value === "pair";
  writePref09("imagi.guideSlice098", guideSlice098);
  updateSupportLegend097();
  if (world && mode === "guide") {
    rebuild();
    drawPlan();
  }
};
function updateSupportLegend097() {
  let visible = !!(world && mode === "guide");
  legend097.hidden = !visible;
  if (!visible) return;
  let [w, h, d] = world.size,
    plane = w * d,
    grid = guideBuilding09 && guideGrid09 ? guideGrid09 : world.grid,
    ids = guideOccupiedIds097(world),
    yes = 0,
    no = 0;
  [yes, no] = Kernel.supports(world, grid, layer, ids);
  $("supportedCount097").textContent = fmt(yes);
  if ($("total100")) $("total100").textContent = fmt(yes + no);
  $("unsupportedCount097").textContent = fmt(no);
  let active = guideSupportActive097();
  $("supportedSwatch097").style.background = active
    ? guideSupportColor097()
    : guideColor096();
  $("unsupportedSwatch097").style.background = guideColor096();
  $("supportToggle097").textContent = !guideSupportStyle098()
    ? "Activar Construcción"
    : active
      ? "Apoyo ✓"
      : "Activar apoyo";
  $("supportToggle097").setAttribute("aria-pressed", String(active));
  legend097.dataset.enabled = String(active);
  $("supportHint097").textContent = !guideSupportStyle098()
    ? "Selecciona Construcción o Arquitectura para ver los colores."
    : !active
      ? "Resaltado desactivado."
      : yes === 0
        ? "No hay bloques directamente debajo en esta capa."
        : !guideSlice098 && guideBuilding09 && guideView09 === "full"
          ? "Vista completa: las capas superiores pueden tapar el resaltado."
          : "Color de contraste: bloque justo debajo.";
  if (guideSlice098)
    $("supportHint097").textContent +=
      layer === 0
        ? " · Solo Y 0 (no hay capa inferior)."
        : ` · Y ${layer - 1} (referencia) + Y ${layer} (actual).`;
}
function saveSupport097(remesh = false) {
  writePref09("imagi.guideSupport097", guideSupportPrefs097);
  updateSupportLegend097();
  redraw = true;
  if (remesh && world && mode === "guide") rebuild();
  else if (guideSupportActive097()) drawPlan();
}
$("supportToggle097").onclick = () => {
  if (!guideSupportStyle098()) {
    guideSupportPrefs097.enabled = true;
    writePref09("imagi.guideSupport097", guideSupportPrefs097);
    $("renderStyle094").value = "3";
    $("renderStyle094").onchange();
    return;
  }
  guideSupportPrefs097.enabled = !guideSupportPrefs097.enabled;
  saveSupport097(true);
};
const refresh097base = refresh;
refresh = function () {
  refresh097base();
  updateSupportLegend097();
};
const rebuild097base = rebuild;
rebuild = function () {
  updateSupportLegend097();
  return rebuild097base();
};
const settings097base = settingsDialog09;
settingsDialog09 = function (tab = "appearance") {
  settings097base(tab);
  if (tab !== "appearance") return;
  let body = $("settingsBody09");
  if (!body) return;
  let el = document.createElement("section");
  el.className = "settings-extra096";
  el.innerHTML = `<h3>Referencia de apoyo · Construcción y Arquitectura</h3><label><input type="checkbox" id="supportEnabled097" ${guideSupportPrefs097.enabled ? "checked" : ""}> Resaltar bloques con otro bloque debajo</label><label class="field">Color de apoyo <select id="supportColorMode097"><option value="auto" ${guideSupportPrefs097.color !== "custom" ? "selected" : ""}>Contraste automático</option><option value="custom" ${guideSupportPrefs097.color === "custom" ? "selected" : ""}>Personalizado</option></select></label><label class="field">Color personalizado <input id="supportCustom097" type="hidden" data-color12 value="${guideSupportColor097()}"></label><label class="field">Intensidad del apoyo <span id="supportIntensityText097">${Math.round(guideSupportIntensity097() * 100)}%</span><input id="supportIntensity097" type="range" min="45" max="100" value="${Math.round(guideSupportIntensity097() * 100)}"></label><small>Solo afecta a la capa actual. Comprueba la celda inferior del proyecto, incluso al aislar una construcción. No es una simulación de soporte físico.</small>`;
  body.append(el);
  $("supportEnabled097").onchange = (e) => {
    guideSupportPrefs097.enabled = e.target.checked;
    saveSupport097(true);
  };
  $("supportCustom097").disabled = guideSupportPrefs097.color !== "custom";
  $("supportColorMode097").onchange = (e) => {
    guideSupportPrefs097.color = e.target.value;
    $("supportCustom097").disabled = e.target.value !== "custom";
    $("supportCustom097").value = guideSupportColor097();
    saveSupport097();
  };
  $("supportCustom097").onchange = (e) => {
    guideSupportPrefs097.custom = e.target.value;
    saveSupport097();
  };
  $("supportIntensity097").oninput = (e) => {
    $("supportIntensityText097").textContent = e.target.value + "%";
    guideSupportPrefs097.intensity = +e.target.value;
    redraw = true;
  };
  $("supportIntensity097").onchange = () => saveSupport097();
};
// Keep the plan and its manual marks consistent with the 3D view.
const plan097base = drawPlan;
drawPlan = function () {
  plan097base();
  if (!guideSupportActive097()) return;
  let cv = $("plan"),
    ctx = cv.getContext("2d"),
    [w, h, d] = world.size,
    cell = cv.width / w,
    plane = w * d,
    grid = guideBuilding09 && guideGrid09 ? guideGrid09 : world.grid,
    ids = guideOccupiedIds097(world);
  ctx.save();
  ctx.fillStyle = guideSupportColor097();
  ctx.globalAlpha = guideSupportIntensity097() * 0.8;
  for (let z = 0; z < d; z++)
    for (let x = 0; x < w; x++) {
      let i = layer * plane + z * w + x;
      if (ids[grid[i]] && guideHasBelow097(world, i, layer, ids))
        ctx.fillRect(
          x * cell + 1,
          z * cell + 1,
          Math.max(1, cell - 2),
          Math.max(1, cell - 2),
        );
    }
  ctx.globalAlpha = 1;
  ctx.strokeStyle = guideColor096();
  ctx.lineWidth = Math.max(1, Math.min(3, cell * 0.16));
  for (let i of guideMarks096) {
    let [x, y, z] = coords(i);
    if (y === layer)
      ctx.strokeRect(
        x * cell + 1,
        z * cell + 1,
        Math.max(1, cell - 2),
        Math.max(1, cell - 2),
      );
  }
  ctx.restore();
};
