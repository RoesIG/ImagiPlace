// 0.9.2 — UI layer; keeps the existing database and all project formats.
const icons092 = {
  place: "M12 4v16M4 12h16",
  line: "M5 19 19 5M5 16v3h3M16 5h3v3",
  fill: "M4 4h16v16H4zM4 12h16M12 4v16",
  erase: "m4 15 10-10 6 6-9 9H9zM10 9l7 7M12 20h9",
  eraseBox: "M4 4h16v16H4zM7 7l10 10M17 7 7 17",
  select: "M4 8V4h4m8 0h4v4m0 8v4h-4m-8 0H4v-4M8 8h8v8H8z",
  mapSelect06: "M3 5l6-2 6 2 6-2v16l-6 2-6-2-6 2zM9 3v16m6-14v16",
  generator: "m12 3 9 5v9l-9 5-9-5V8zm-9 5 9 5 9-5m-9 5v9",
  piecesBtn: "M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z",
  architect09:
    "M12 2v20M2 12h20M9 5l3-3 3 3M9 19l3 3 3-3M5 9l-3 3 3 3M19 9l3 3-3 3",
  validate: "M5 12l4 4L19 6",
  aiContext: "M12 2l2.5 7.5L22 12l-7.5 2.5L12 22l-2.5-7.5L2 12l7.5-2.5z",
};
function svg092(d) {
  return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
}
const cube092 = svg092(icons092.generator);
document.querySelector(".brand .logo").innerHTML =
  '<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256" viewBox="0 0 256 256" role="img" aria-labelledby="title">\n  <title id="title">ImagiPlace — Cubo interior</title>\n  \n  <defs>\n    <linearGradient id="imagi-edge" x1="0" y1="0" x2="1" y2="1">\n      <stop offset="0" stop-color="#000" stop-opacity=".48"/>\n      <stop offset="1" stop-color="#fff" stop-opacity=".18"/>\n    </linearGradient>\n  </defs>\n  <path fill="var(--accent)" d="M28 78 128 30 228 78 228 178 128 226 28 178Z"/>\n  <path fill="#000" opacity=".47" d="M34 82 128 37 128 128 34 174Z"/>\n  <path fill="#000" opacity=".12" d="M128 37 222 82 222 174 128 128Z"/>\n  <path fill="#000" opacity=".65" d="M34 174 128 128 222 174 128 219Z"/>\n  <path d="M28 78 128 30 228 78 228 178 128 226 28 178Z" fill="none" stroke="url(#imagi-edge)" stroke-width="4" stroke-linejoin="round"/>\n  <g stroke="var(--text)" fill="none" stroke-width="9" stroke-linecap="square" stroke-linejoin="miter">\n    <path d="M14 47V14H47 M209 14H242V47 M242 209V242H209 M47 242H14V209"/>\n  </g>\n</svg>\n';
// Keep span labels (used by shortcut tooltips), replace only the old glyph.
for (const b of document.querySelectorAll(".tools button")) {
  let k = b.dataset.tool || b.id,
    n = b.querySelector("span")?.textContent || b.title;
  if (!icons092[k]) continue;
  for (let node of [...b.childNodes]) if (node.nodeType === 3) node.remove();
  b.insertAdjacentHTML("afterbegin", svg092(icons092[k]));
  b.dataset.tip092 = n;
  b.setAttribute("aria-label", n);
}
let library092 = "projects",
  listView092 = false;
try {
  listView092 = localStorage.getItem("imagiplace.library092") === "list";
} catch {}
function animateEl092(el, cls = "screen-enter092") {
  el.classList.remove(cls);
  void el.offsetWidth;
  el.classList.add(cls);
}
function showLibrary092(tab) {
  library092 = tab;
  let p = tab === "projects";
  $("projectsHome092").hidden = !p;
  $("piecesHome092").hidden = p;
  for (let [id, on] of [
    ["projectsTab092", p],
    ["piecesTab092", !p],
  ]) {
    $(id).classList.toggle("active", on);
    $(id).setAttribute("aria-pressed", String(on));
  }
  animateEl092($(p ? "projectsHome092" : "piecesHome092"), "tab-enter092");
}
$("projectsTab092").onclick = () => showLibrary092("projects");
$("piecesTab092").onclick = () => showLibrary092("pieces");
function layout092() {
  $("projects").classList.toggle("list092", listView092);
  $("layout092").textContent = listView092 ? "☷" : "▦";
  $("layout092").title = listView092 ? "Vista de galería" : "Vista de lista";
}
$("layout092").onclick = () => {
  listView092 = !listView092;
  try {
    localStorage.setItem(
      "imagiplace.library092",
      listView092 ? "list" : "grid",
    );
  } catch {}
  layout092();
};
function filterPieces092() {
  let q = $("pieceSearch092").value.toLowerCase();
  for (let c of $("homePieces").querySelectorAll(".piece-card091"))
    c.hidden = !c.querySelector("h3").textContent.toLowerCase().includes(q);
}
$("pieceSearch092").oninput = filterPieces092;
const renderHome092base = renderHome;
renderHome = function () {
  renderHome092base();
  layout092();
  filterPieces092();
  let m = projects
      .filter((p) => !p.pieceWorkshop)
      .sort((a, b) => b.modified - a.modified)[0],
    f = $("featured092");
  f.hidden = !m;
  if (m) {
    f.innerHTML = `${m.thumb ? `<img class="featured-art092" src="${esc(m.thumb)}" alt="Vista del proyecto">` : `<div class="featured-art092 featured-placeholder092">${cube092}</div>`}<div class="featured-text092"><small>Último proyecto</small><h1>${esc(m.name)}</h1><small>${m.size.join(" × ")} · ${m.variants} variante(s)</small><div class="actions"><button id="featuredOpen092" class="primary">Abrir proyecto →</button></div></div>`;
    $("featuredOpen092").onclick = () =>
      busy("Abriendo proyecto…", async () =>
        openProject(await dbGet("project:" + m.id)),
      );
  }
  for (let c of document.querySelectorAll(
    "#projects .project-card,#homePieces .project-card",
  )) {
    let b =
      c.querySelector("[data-open]") ||
      [...c.querySelectorAll(".actions button")].find((b) =>
        /editar|taller|abrir/i.test(b.textContent),
      );
    if (b) {
      let preview = c.querySelector(".preview");
      preview.onclick = () => b.click();
      preview.setAttribute("role", "button");
      preview.tabIndex = 0;
      preview.onkeydown = (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          b.click();
        }
      };
    }
  }
};
$("projectSearch").oninput = renderHome;
const open092base = openProject;
openProject = async function (...args) {
  let wasHome = $("studio").hidden;
  await open092base(...args);
  if (wasHome) animateEl092($("studio"));
  if (mode === "edit") {
    captureThumb = true;
    redraw = true;
  }
};
const home092base = showHome;
showHome = function () {
  home092base();
  animateEl092($("home"));
};
const setTool092base = setTool;
setTool = function (t) {
  setTool092base(t);
  let b = document.querySelector(`.tools button[data-tool="${t}"]`);
  $("toolHint092").textContent =
    b?.dataset.tip092 ||
    { piece: "Colocar pieza", generator: "Figura geométrica" }[t] ||
    "Construcción";
};
$("toolHint092").textContent = "Bloque";
$("toolHint092").onclick = () => {
  getPref("activePanel").open = $("activePanel").hidden;
  restorePanelMode();
  storePanels();
};
$("cameraCube092").innerHTML = cube092;
$("cameraCube092").onclick = () => {
  let order = ["perspective", "top", "front", "side", "back", "bottom"],
    el = $("viewPreset");
  el.value = order[(order.indexOf(el.value) + 1) % order.length];
  el.dispatchEvent(new Event("change"));
};
$("exportMenu092").onclick = () => {
  $("exportOptions092").hidden = !$("exportOptions092").hidden;
};
document.addEventListener("pointerdown", (e) => {
  if (!e.target.closest("#exportMenu092,#exportOptions092"))
    $("exportOptions092").hidden = true;
});
$("exportOptions092").addEventListener("click", () => {
  $("exportOptions092").hidden = true;
});
const default092base = panelDefault;
panelDefault = function (id) {
  let d = default092base(id);
  if (mode === "guide") {
    let w = $("floatingPanels").clientWidth,
      h = $("floatingPanels").clientHeight;
    if (id === "layerControls")
      return {
        ...d,
        x: Math.max(0, (w - 340) / 2),
        y: Math.max(0, h - 256),
        width: 340,
        height: 232,
        open: true,
      };
    if (["materialsPanel", "planPane"].includes(id))
      return { ...d, open: false };
  }
  return d;
};
$("layerControls").classList.add("guide-dock092");
const mode092base = setMode;
setMode = function (m) {
  mode092base(m);
  if (mode === m) {
    $("studio").dataset.mode092 = m;
    animateEl092($("viewHint"), "tab-enter092");
    if (m === "guide" && !clean && getPref("layerControls").open !== false)
      restorePanelMode();
  }
};
// Camera easing only for deliberate focus, never for pointer drags or huge scenes.
let cameraAnimation092 = 0;
function cancelCamera092() {
  if (cameraAnimation092) cancelAnimationFrame(cameraAnimation092);
  cameraAnimation092 = 0;
}
canvas.addEventListener("pointerdown", cancelCamera092, true);
canvas.addEventListener("wheel", cancelCamera092, true);
function cameraEase092(from, to, w) {
  if (
    !w ||
    w.grid.length > 2000000 ||
    (typeof motionOff096 === "function"
      ? motionOff096()
      : matchMedia("(prefers-reduced-motion: reduce)").matches)
  )
    return;
  cancelCamera092();
  let start = performance.now();
  target = from.target.slice();
  dist = from.dist;
  function tick(now) {
    if (world !== w || drag || $("studio").hidden) {
      cancelCamera092();
      return;
    }
    let t = Math.min(
        1,
        (now - start) /
          (typeof motion096 !== "undefined" && motion096 === "light"
            ? 130
            : 320),
      ),
      k = 1 - (1 - t) ** 3;
    target = from.target.map((v, i) => v + (to.target[i] - v) * k);
    dist = from.dist + (to.dist - from.dist) * k;
    redraw = true;
    if (t < 1) cameraAnimation092 = requestAnimationFrame(tick);
    else {
      cameraAnimation092 = 0;
      rememberCamera051();
    }
  }
  cameraAnimation092 = requestAnimationFrame(tick);
}
const focus092base = focusHovered051;
focusHovered051 = function () {
  let from = { target: target.slice(), dist },
    ok = focus092base();
  if (ok) cameraEase092(from, { target: target.slice(), dist }, world);
  return ok;
};
const guide092base = startGuide09;
startGuide09 = function (b) {
  let from = { target: target.slice(), dist };
  guide092base(b);
  if (b && guideBuilding09 === b)
    cameraEase092(from, { target: target.slice(), dist }, world);
};
// Selection -> independent construction, no block changes, original coordinates retained.
async function guideSelection092() {
  if (!world || mode !== "edit" || (!selection && !blockSelection08()))
    return notice("Selecciona una construcción primero");
  if (recordingBuilding09) return notice("Finaliza el registro en curso", true);
  let name = prompt("Nombre del plano", "Construcción");
  if (!name?.trim()) return;
  let cells = blockSelection08() ? [...blockSet08] : boxIndices(...selection),
    changes = [];
  for (let i of cells) {
    let st = world.palette[world.grid[i]];
    if (st && !isAir(st.Name))
      changes.push([...coords(i), AIR, structuredClone(st)]);
  }
  if (!changes.length) return notice("Selección vacía");
  let b = addBuilding09({
    id: uid(),
    name: name.trim(),
    changes,
    progress: [],
    reference: true,
  });
  await saveCurrent();
  $("clearSel06").click();
  startGuide09(b);
}
function radialGuide092() {
  let grid = $("orientation").querySelector(".region-wheel07");
  if (!grid) return;
  let old = grid.querySelector(".region-center07");
  if (!old) return;
  old.setAttribute("role", "button");
  old.tabIndex = 0;
  old.title = "Paso a paso de la selección";
  old.classList.add("guide-center092");
  old.insertAdjacentHTML(
    "beforeend",
    '<small class="guide-label092">▷ Paso a paso</small>',
  );
  let go = () => {
    $("orientation").hidden = true;
    busy("Preparando plano…", guideSelection092);
  };
  old.onclick = go;
  old.onkeydown = (e) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      go();
    }
  };
}
const region092base = regionMenu07;
regionMenu07 = function (e) {
  region092base(e);
  radialGuide092();
};
const block092base = blockMenu08;
blockMenu08 = function (e) {
  block092base(e);
  radialGuide092();
};
// Full corrected AI design: explicit target, new revision within the same project.
// Existing schematic terrain, protections and building references are never discarded silently.
function correctionDialog092() {
  if (!world || !project) return;
  dialog(
    "Corregir con IA",
    `<div class="ai-card"><h3>Modificar lo existente</h3><p>Exporta contexto o importa un parche que respete la zona autorizada.</p><div class="row"><button id="contextCorrect092">Exportar contexto</button><button id="patchCorrect092">Importar modificación</button></div></div><div class="ai-card"><h3>Importar diseño corregido</h3><p>Usa un imagiplace-design completo. La versión anterior se mantiene en este mismo proyecto.</p><button id="fullCorrect092" ${project.original || world.protected?.length || buildings09().length ? "disabled" : ""}>Cargar JSON corregido</button>${project.original || world.protected?.length || buildings09().length ? "<small>Para mundos importados, protecciones o construcciones registradas, utiliza un parche.</small>" : ""}</div>`,
  );
  $("contextCorrect092").onclick = aiContextDialog09;
  $("patchCorrect092").onclick = () => aiImportDialog(true);
  $("fullCorrect092").onclick = fullCorrection092;
}
function fullCorrection092() {
  let pid = project.id,
    vid = project.active,
    base = world;
  basicImport09(false);
  $("dialogTitle").textContent = "Corregir diseño en este proyecto";
  $("aiApply").textContent = "Revisar diseño";
  $("aiApply").onclick = () => {
    let doc, w;
    try {
      doc = parseAIDesign($("aiText").value);
      w = compileAIDesign(doc);
    } catch (e) {
      aiError(e);
      return;
    }
    dialog(
      "Confirmar corrección",
      `<p>${esc(project.name)} · ${world.size.join(" × ")} → ${w.size.join(" × ")}</p><p>Se guardará una nueva variante en el mismo proyecto. El diseño anterior no se elimina. Las piezas vinculadas no se actualizan automáticamente.</p><div class="row"><button id="cancelCorrect092">Cancelar</button><button id="applyCorrect092" class="primary">Guardar corrección</button></div>`,
    );
    $("cancelCorrect092").onclick = closeDialog;
    $("applyCorrect092").onclick = () =>
      busy("Guardando corrección…", async () => {
        if (
          project?.id !== pid ||
          project.active !== vid ||
          world !== base ||
          project.original ||
          world.protected?.length ||
          buildings09().length ||
          recordingBuilding09
        )
          throw Error("El proyecto cambió o requiere un parche");
        if (project.pieceWorkshop) {
          w.min = world.min.slice();
        }
        await saveCurrent();
        project.variants.push({
          name: String(doc.name || "Corrección IA"),
          data: w,
          progress: [],
        });
        project.active = project.variants.length - 1;
        closeDialog();
        await openProject(project);
        notice("Corrección guardada en el mismo proyecto");
      });
  };
}
const aiContext092base = $("aiContext").onclick;
$("aiContext").onclick = () => {
  aiContext092base();
  let b = document.createElement("button");
  b.textContent = "Corregir diseño existente";
  b.onclick = correctionDialog092;
  $("dialogBody").append(b);
};
// New tool is also configurable in the current controls registry.
let correctionBtn092 = document.createElement("button");
correctionBtn092.id = "correctAI092";
correctionBtn092.textContent = "Corregir IA";
correctionBtn092.dataset.edit = "";
correctionBtn092.onclick = correctionDialog092;
$("aiContext").insertAdjacentElement("afterend", correctionBtn092);
correctionBtn092.innerHTML = svg092(
  "M20 11a8 8 0 1 0-2 6M20 4v7h-7M12 8v5l3 2",
);
correctionBtn092.dataset.tip092 = "Corregir con IA";
correctionBtn092.setAttribute("aria-label", "Corregir con IA");
commands09.correctAI092 = ["Corregir con IA", ""];
controls09.correctAI092 ??= "";
// Visual controls reuse the actual exporter and placement validation; no second state.
const aiDialog092base = aiContextDialog09;
aiContextDialog09 = function () {
  aiDialog092base();
  let select = $("scopeAI09");
  if (!select) return;
  let grid = document.createElement("div");
  grid.className = "scope-grid092";
  let descriptions = [
    "Sin geometría por defecto",
    "Solo la zona seleccionada",
    "Zona editable y contexto",
    "Geometría completa",
  ];
  let paths = [
    "M3 4h18v16H3zM3 12h18M12 4v16",
    "M5 8V5h3m8 0h3v3m0 8v3h-3m-8 0H5v-3M9 9h6v6H9z",
    "M3 3h18v18H3zM8 8h8v8H8z",
    "M3 3h18v18H3zM3 9h18M3 15h18M9 3v18M15 3v18",
  ];
  for (let [i, o] of [...select.options].entries()) {
    let b = document.createElement("button");
    b.type = "button";
    b.disabled = o.disabled;
    b.dataset.scope092 = o.value;
    b.innerHTML =
      svg092(paths[i]) +
      `<strong>${esc(o.textContent)}</strong><small>${descriptions[i]}</small>`;
    b.onclick = () => {
      select.value = o.value;
      select.onchange?.();
      sync();
    };
    grid.append(b);
  }
  function sync() {
    for (let b of grid.children) {
      let on = b.dataset.scope092 === select.value;
      b.classList.toggle("active", on);
      b.setAttribute("aria-pressed", String(on));
    }
    $("marginAI09").disabled = select.value !== "environment";
  }
  select.closest("label").after(grid);
  select.closest("label").hidden = true;
  sync();
};
$("aiContext").onclick = () => {
  aiContextDialog09();
  let b = document.createElement("button");
  b.textContent = "Corregir diseño existente";
  b.onclick = correctionDialog092;
  $("dialogBody").append(b);
};
const placement092base = placementDialog091;
placementDialog091 = function (anchor) {
  placement092base(anchor);
  if (!$("pasteInfo091") || !insertion091) return;
  let source = pieceBy091(insertion091.source),
    preview = document.createElement("canvas");
  preview.width = 180;
  preview.height = 128;
  preview.className = "paste-preview092";
  preview.setAttribute(
    "aria-label",
    "Previsualización de la pieza transformada",
  );
  $("pasteInfo091").before(preview);
  function paint() {
    let ctx = preview.getContext("2d");
    ctx.clearRect(0, 0, 180, 128);
    if (insertion091 && source)
      thumb091(
        preview,
        transformPiece09(source, insertion091.turn, insertion091.mirror),
      );
  }
  paint();
  for (let id of ["rotPaste091", "flipPaste091"])
    $(id).addEventListener("click", paint);
};
// Use the configured shortcut in hover labels (also after remapping).
const tooltip092base = keyTooltips09;
keyTooltips09 = function () {
  tooltip092base();
  for (let b of document.querySelectorAll(".tools button[data-tip092]")) {
    if (b.title) b.dataset.tip092 = b.title;
  }
};
keyTooltips09();
