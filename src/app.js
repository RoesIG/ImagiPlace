"use strict";
let materialScope = "layer",
  toastTimer,
  selectedPiece = null,
  generated = null,
  editing = false,
  assetReady = false,
  thumbCache = new Map();
const esc = (s) =>
  String(s ?? "").replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
function notice(s, error = false) {
  $("toast").hidden = false;
  $("toast").textContent = s;
  $("toast").className = error ? "error" : "";
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => ($("toast").hidden = true), 4500);
}
async function busy(text, fn) {
  $("busyText").textContent = text;
  $("busy").hidden = false;
  await new Promise((r) => setTimeout(r, 30));
  try {
    return await fn();
  } catch (e) {
    console.error(e);
    notice(e.message, true);
  } finally {
    $("busy").hidden = true;
  }
}
function dialog(title, html) {
  $("dialogTitle").textContent = title;
  $("dialogBody").innerHTML = html;
  if (!$("dialog").open) $("dialog").showModal();
}
function closeDialog() {
  if ($("dialog").open) $("dialog").close();
}
$("closeDialog").onclick = closeDialog;
const dimsFields = (vals = [32, 32, 32]) =>
  `<div class="cols">${["Ancho X", "Altura Y", "Largo Z"].map((n, i) => `<label class="field">${n}<input type="number" min="1" max="2048" id="dim${i}" value="${vals[i]}"></label>`).join("")}</div>`;
function readDims() {
  return [0, 1, 2].map((i) => Number($("dim" + i).value));
}
function showHome() {
  $("home").hidden = false;
  $("studio").hidden = true;
  $("crumb").textContent = "";
  renderHome();
  clearChunks();
}
async function goHome() {
  if (project) await saveCurrent();
  project = null;
  world = null;
  showHome();
}
$("brand").onclick = $("back").onclick = () =>
  busy("Guardando proyecto…", goHome);
function renderHome() {
  let q = $("projectSearch").value.toLowerCase(),
    p = $("projects");
  p.innerHTML = "";
  let found = projects
    .filter((v) => !v.pieceWorkshop && v.name.toLowerCase().includes(q))
    .sort((a, b) => b.modified - a.modified);
  if (!found.length)
    p.innerHTML =
      '<div class="empty">Todavía no hay construcciones aquí. Crea un proyecto o importa un schematic para comenzar.</div>';
  for (let m of found) {
    let card = document.createElement("article");
    card.className = "project-card";
    card.innerHTML = `<div class="preview">${m.thumb ? `<img src="${esc(m.thumb)}" alt="" style="width:100%;height:112px;object-fit:contain">` : "⬡"}</div><h3>${esc(m.name)}</h3><small>${m.size.join(" × ")} · ${m.variants} versión(es)</small><div class="actions"><button data-open>Editar</button><button data-guide>Paso a paso</button><button data-remove title="Eliminar proyecto">×</button></div>`;
    card.querySelector("[data-open]").onclick = () =>
      busy("Abriendo proyecto…", async () =>
        openProject(await dbGet("project:" + m.id)),
      );
    card.querySelector("[data-guide]").onclick = () =>
      busy("Abriendo planos…", async () =>
        openProject(await dbGet("project:" + m.id), "guide"),
      );
    card.querySelector("[data-remove]").onclick = async () => {
      if (!confirm("¿Eliminar " + m.name + " de este navegador?")) return;
      if (typeof forgetTab === "function") forgetTab(m.id);
      projects = projects.filter((p) => p.id !== m.id);
      await dbSet("projects", projects);
      let t = db.transaction("data", "readwrite");
      t.objectStore("data").delete("project:" + m.id);
      renderHome();
    };
    p.append(card);
  }
  $("pieceCount").textContent = pieces.length + " piezas";
  $("homePieces").innerHTML = pieces.length
    ? pieces
        .map(
          (p) =>
            `<article class="project-card"><h3>${esc(p.name)}</h3><small>${p.size.join(" × ")} · ${p.blocks.length} bloques</small></article>`,
        )
        .join("")
    : '<div class="empty">Selecciona una región en el editor y guárdala como pieza para reutilizarla.</div>';
}
$("projectSearch").oninput = renderHome;
$("newProject").onclick = () => {
  dialog(
    "Nuevo proyecto",
    `<label class="field">Nombre<input id="newName" value="Mi construcción"></label><div class="row">${[8, 16, 32, 64, 128].map((n) => `<button data-size="${n}">${n}³</button>`).join("")}</div>${dimsFields()}<label class="field">Superficie inicial<select id="ground"><option value="grid">Cuadrícula virtual (sin bloques)</option><option value="grass">Plataforma de césped</option></select></label><p>Espacio delimitado. Máximo inicial: 32 millones de celdas.</p><button class="primary" id="createNew">Crear proyecto</button>`,
  );
  document
    .querySelectorAll("[data-size]")
    .forEach(
      (b) =>
        (b.onclick = () =>
          [0, 1, 2].forEach((i) => ($("dim" + i).value = b.dataset.size))),
    );
  $("createNew").onclick = () =>
    busy("Creando proyecto…", async () => {
      let w = makeWorld(readDims()),
        name = $("newName").value.trim() || "Sin título";
      if ($("ground").value === "grass") {
        w.palette.push(defaultState("minecraft:grass_block"));
        w.grid.fill(1, 0, w.size[0] * w.size[2]);
      }
      closeDialog();
      await createProject(name, w);
    });
};
$("importSchematic").onclick = () => $("fileSchem").click();
$("fileSchem").onchange = (e) => {
  let f = e.target.files[0];
  e.target.value = "";
  if (!f) return;
  busy("Leyendo schematic…", async () => {
    let { w, bytes, name } = await importLitematic(f);
    dialog(
      "¿Qué quieres hacer?",
      `<p><strong>${esc(name)}</strong> · ${w.size.join(" × ")} · ${fmt(w.total)} bloques. Se conserva íntegramente el archivo original.</p><div class="row"><button class="primary" id="importEdit">Editar construcción</button><button id="importGuide">Construir paso a paso</button></div>`,
    );
    for (let [id, m] of [
      ["importEdit", "edit"],
      ["importGuide", "guide"],
    ])
      $(id).onclick = () =>
        busy("Preparando modelos 3D…", async () => {
          closeDialog();
          await createProject(name, w, bytes, m);
        });
  });
};
function setMode(m) {
  mode = m;
  $("editMode").classList.toggle("active", m === "edit");
  $("guideMode").classList.toggle("active", m === "guide");
  document
    .querySelectorAll("[data-edit]")
    .forEach((el) => (el.hidden = m !== "edit"));
  if (typeof restorePanelMode === "function") restorePanelMode();
  $("guideControls").hidden = m !== "guide";
  $("planDock").hidden = m !== "guide";
  $("layerHeading").textContent =
    m === "guide" ? "Construcción por capas" : "Visibilidad";
  $("viewHint").textContent =
    m === "guide"
      ? "Clic y arrastrar: girar · Rueda: zoom al cursor · Mayús + arrastrar con rueda: mover rápido · G: enfocar"
      : "Espacio + arrastrar: girar · Rueda pulsada: mover · Mayús: mover rápido · Rueda: zoom al cursor · G: enfocar";
  $("orientation").hidden = true;
  first = null;
  hover = null;
  requestPreview();
  refresh();
  rebuild();
  redraw = true;
}
$("editMode").onclick = () => setMode("edit");
$("guideMode").onclick = () => setMode("guide");
$("save").onclick = () => busy("Guardando…", saveCurrent);
$("undo").onclick = () => undoEdit();
$("redo").onclick = () => undoEdit(true);
$("exportSchem").onclick = () => busy("Exportando schematic…", exportLitematic);
$("viewPreset").onchange = (e) => viewPreset(e.target.value);
$("resetCamera").onclick = () => {
  resetCamera();
  $("viewPreset").value = "perspective";
};
$("quality").onchange = (e) => {
  quality = Number(e.target.value);
  redraw = true;
};
$("gridToggle").onchange = () => (redraw = true);
function refresh() {
  if (!world || !project) return;
  let [w, h, d] = world.size;
  $("projectName").textContent = project.name;
  $("crumb").textContent = "Estudio 3D";
  $("dims").textContent = w + " × " + h + " × " + d;
  $("blockCount").textContent = fmt(world.total) + " bloques";
  $("warnings").textContent =
    (missing.size ? missing.size + " modelos aproximados · " : "") +
    (world.tiles
      ? world.tiles + " datos de bloque conservados en original"
      : "");
  $("warnings").title = [...missing].join(", ");
  $("variant").innerHTML = project.variants
    .map(
      (v, i) =>
        `<option value="${i}" ${i === project.active ? "selected" : ""}>${esc(v.name)}</option>`,
    )
    .join("");
  $("undo").disabled = !history.length;
  $("redo").disabled = !redo.length;
  for (let id of ["low", "high", "layerSlider"]) $(id).max = h - 1;
  $("lowLabel").textContent = $("low").value;
  $("highLabel").textContent = $("high").value;
  layer = Math.max(0, Math.min(h - 1, layer));
  $("layerSlider").value = layer;
  $("layerNumber").textContent = `Capa ${layer + 1} / ${h}`;
  $("completed").checked = project.progress.includes(layer);
  $("progress").max = h;
  $("progress").value = project.progress.length;
  $("progressText").textContent =
    project.progress.length + " de " + h + " capas · Y " + layer;
  $("prevLayer").disabled = layer === 0;
  $("nextLayer").disabled = layer === h - 1;
  renderMaterials();
  renderActive();
}
// reset the cuts at every open, not on every edit
const oldOpen = openProject;
openProject = async function (p, m) {
  selectedMaterials.clear();
  let h = p.variants[p.active].data.size[1];
  $("low").max = $("high").max = h - 1;
  $("low").value = 0;
  $("high").value = h - 1;
  return oldOpen(p, m);
};
$("newVariant").onclick = () => {
  let n = prompt(
    "Nombre de la nueva variante",
    "Variante " + project.variants.length,
  );
  if (!n) return;
  busy("Creando variante…", async () => {
    await saveCurrent();
    project.variants.push({
      name: n,
      data: snapshot(),
      progress: [],
      buildings: structuredClone(
        project.variants[project.active].buildings || [],
      ),
    });
    project.active = project.variants.length - 1;
    project.progress = [];
    history = [];
    redo = [];
    refresh();
    await saveCurrent();
  });
};
$("variant").onchange = (e) => {
  let i = Number(e.target.value);
  busy("Abriendo variante…", async () => {
    await saveCurrent();
    project.active = i;
    await openProject(project, mode);
  });
};
for (let id of ["low", "high"])
  $(id).oninput = () => {
    if (+$("low").value > +$("high").value)
      $(id === "low" ? "high" : "low").value = $(id).value;
    refresh();
    rebuild();
  };
$("showAll").onclick = () => {
  hidden.clear();
  $("low").value = 0;
  $("high").value = world.size[1] - 1;
  refresh();
  rebuild();
};
function changeLayer(n) {
  layer = Math.max(0, Math.min(world.size[1] - 1, n));
  refresh();
  rebuild();
  rememberTab();
}
$("layerSlider").oninput = (e) => changeLayer(Number(e.target.value));
$("prevLayer").onclick = () => changeLayer(layer - 1);
$("nextLayer").onclick = () => changeLayer(layer + 1);
$("completed").onchange = (e) => {
  project.progress = e.target.checked
    ? [...new Set([...project.progress, layer])]
    : project.progress.filter((n) => n !== layer);
  refresh();
  scheduleSave();
};
for (let [id, s] of [
  ["layerMaterials", "layer"],
  ["allMaterials", "all"],
  ["remainingMaterials", "remaining"],
])
  $(id).onclick = () => {
    materialScope = s;
    for (let [b, v] of [
      ["layerMaterials", "layer"],
      ["allMaterials", "all"],
      ["remainingMaterials", "remaining"],
    ])
      $(b).classList.toggle("active", v === s);
    renderMaterials();
  };
async function thumb(name) {
  if (thumbCache.has(name)) return thumbCache.get(name);
  let p = defaultState(name),
    b = await jar.json(path(name, "blockstates", "json")),
    ch = variants(b, p.Properties || {})[0],
    m = ch ? await model(ch.model) : {},
    t = textureRef(
      m.textures?.all ||
        m.textures?.side ||
        m.textures?.particle ||
        Object.values(m.textures || {})[0],
      m.textures || {},
    );
  let n = await jar.get(
    path(t || "minecraft:block/" + short(name), "textures", "png"),
  );
  if (!n && name.endsWith("_banner"))
    n = await jar.get(
      path(
        "minecraft:block/" + short(name).replace(/_(wall_)?banner$/, "_wool"),
        "textures",
        "png",
      ),
    );
  if (!n && name.endsWith("chest"))
    n = await jar.get(
      path(
        "minecraft:entity/chest/" +
          (name.endsWith("ender_chest")
            ? "ender"
            : name.endsWith("trapped_chest")
              ? "trapped"
              : "normal"),
        "textures",
        "png",
      ),
    );
  if (!n && name.endsWith("shulker_box"))
    n = await jar.get(
      path(
        "minecraft:entity/shulker/shulker" +
          (short(name) === "shulker_box"
            ? ""
            : "_" + short(name).replace("_shulker_box", "")),
        "textures",
        "png",
      ),
    );
  let url = n ? URL.createObjectURL(new Blob([n], { type: "image/png" })) : "";
  thumbCache.set(name, url);
  return url;
}
function iconImg(name) {
  let i = document.createElement("img");
  i.alt = "";
  thumb(name).then((u) => {
    if (u) i.src = u;
    else i.style.visibility = "hidden";
  });
  return i;
}
function renderCatalog() {
  let area = $("catalog"),
    q = $("blockSearch").value.toLowerCase().trim().replaceAll(" ", "_");
  area.replaceChildren();
  let a = [...catalog.keys()].filter(
    (n) =>
      !isAir(n) &&
      (!q ||
        short(n).includes(q) ||
        label(n).toLowerCase().includes(q.replaceAll("_", " "))),
  );
  let preferred = [
    "minecraft:quartz_block",
    "minecraft:quartz_bricks",
    "minecraft:quartz_stairs",
    "minecraft:quartz_slab",
    "minecraft:quartz_pillar",
    "minecraft:red_wool",
    "minecraft:stone",
    "minecraft:stone_bricks",
    "minecraft:oak_planks",
    "minecraft:glass",
    "minecraft:chest",
    "minecraft:grass_block",
  ];
  if (!q)
    a = [...new Set([...preferred.filter((n) => catalog.has(n)), ...a.sort()])];
  for (let name of a.slice(0, 180)) {
    let b = document.createElement("button");
    b.className = "block" + (activeBlock?.Name === name ? " active" : "");
    b.title = label(name) + " · " + name;
    b.setAttribute("aria-label", label(name));
    b.append(iconImg(name));
    b.onclick = () => {
      activeBlock = defaultState(name);
      if (tool !== "generator") setTool("place");
      renderActive();
      requestPreview();
      document
        .querySelectorAll(".block")
        .forEach((v) => v.classList.toggle("active", v === b));
    };
    area.append(b);
  }
  $("catalogCount").textContent =
    fmt(a.length) + " resultados · " + Math.min(180, a.length) + " mostrados";
}
$("blockSearch").oninput = renderCatalog;
function renderActive() {
  let e = $("activeBlock");
  e.replaceChildren();
  if (!activeBlock) {
    e.textContent = "Selecciona un material";
    return;
  }
  let b = document.createElement("div");
  b.innerHTML = `<strong>${esc(label(activeBlock.Name))}</strong><small style="display:block">${esc(
    Object.entries(activeBlock.Properties || {})
      .map((a) => a.join(": "))
      .join(" · ") || "Bloque sin orientación",
  )}</small>`;
  e.append(iconImg(activeBlock.Name), b);
}
// Model-based state thumbnails (same geometry and atlas as WebGL).
let orientationTicket = 0;
async function paintStateIcon(cv, st, ticket) {
  let m = await buildState(st);
  if (ticket !== orientationTicket || !cv.isConnected) return;
  let c = cv.getContext("2d"),
    W = cv.width,
    H = cv.height;
  let yaw = 0.72,
    proj = (v) => [
      (v[0] - 0.5) * 24 - (v[2] - 0.5) * 24,
      (v[0] + v[2] - 1) * 12 - (v[1] - 0.5) * 26,
    ];
  let sorted = m.faces
    .slice()
    .sort(
      (a, b) =>
        a.ps.reduce((s, v) => s + v[0] + v[1] * 0.4 + v[2], 0) -
        b.ps.reduce((s, v) => s + v[0] + v[1] * 0.4 + v[2], 0),
    );
  c.clearRect(0, 0, W, H);
  c.imageSmoothingEnabled = false;
  let max = atlasSize / tile;
  for (let f of sorted) {
    let pts = f.ps.map((v) => {
        let p = proj(v);
        return [W / 2 + p[0], H / 2 + p[1]];
      }),
      [a, b, d, e] = pts;
    let area = (b[0] - a[0]) * (d[1] - a[1]) - (b[1] - a[1]) * (d[0] - a[0]);
    if (Math.abs(area) < 0.01) continue;
    c.save();
    c.beginPath();
    for (let [i, p] of pts.entries()) i ? c.lineTo(...p) : c.moveTo(...p);
    c.closePath();
    c.clip();
    c.transform(
      (b[0] - a[0]) / tile,
      (b[1] - a[1]) / tile,
      (e[0] - a[0]) / tile,
      (e[1] - a[1]) / tile,
      a[0],
      a[1],
    );
    c.drawImage(
      atlas,
      (f.t % max) * tile,
      Math.floor(f.t / max) * tile,
      tile,
      tile,
      0,
      0,
      tile,
      tile,
    );
    c.fillStyle = `rgba(0,0,0,${Math.max(0, 1 - f.c.reduce((a, b) => a + b, 0) / 3)})`;
    c.fillRect(0, 0, tile, tile);
    c.restore();
  }
  uploadAtlas();
}
function orientationMenu(ev) {
  if (!activeBlock || mode !== "edit") return;
  let props = catalog.get(activeBlock.Name) || {},
    menu = $("orientation"),
    ticket = ++orientationTicket;
  menu.replaceChildren();
  menu.classList.remove("region-menu07");
  menu.classList.add("compact-orient07");
  let title = document.createElement("strong");
  title.textContent = label(activeBlock.Name);
  menu.append(title);
  let relevant = Object.entries(props).filter(
    ([k, v]) =>
      v.length > 1 &&
      (!connKind(activeBlock.Name) ||
        !["north", "south", "east", "west", "up"].includes(k)),
  );
  if (!relevant.length) {
    menu.hidden = true;
    notice("Este bloque no tiene variantes manuales de orientación");
    return;
  }
  let captions = {
    facing: "Dirección",
    axis: "Eje",
    half: "Mitad",
    shape: "Forma",
    type: "Tipo",
    rotation: "Rotación",
    open: "Abierto",
    hinge: "Bisagra",
    waterlogged: "Con agua",
  };
  let show = {
    north: "Norte",
    south: "Sur",
    east: "Este",
    west: "Oeste",
    up: "Arriba",
    down: "Abajo",
    bottom: "Inferior",
    top: "Superior",
    true: "Sí",
    false: "No",
    x: "Eje X",
    y: "Eje Y",
    z: "Eje Z",
    straight: "Recta",
    inner_left: "Interior izq.",
    inner_right: "Interior der.",
    outer_left: "Exterior izq.",
    outer_right: "Exterior der.",
  };
  let refreshIcons = [];
  for (let [k, vs] of relevant) {
    let h = document.createElement("div");
    h.className = "orient-heading";
    h.textContent = captions[k] || k;
    let row = document.createElement("div");
    row.className =
      "orient-row" + (k === "facing" && vs.length === 4 ? " radial" : "");
    if (row.classList.contains("radial")) {
      let center = document.createElement("canvas");
      center.width = center.height = 64;
      center.className = "orient-center";
      row.append(center);
      refreshIcons.push(() =>
        paintStateIcon(center, structuredClone(activeBlock), ticket),
      );
    }
    for (let v of vs) {
      let b = document.createElement("button"),
        cv = document.createElement("canvas"),
        text = document.createElement("span");
      b.dataset.value = v;
      cv.width = cv.height = 52;
      text.textContent = show[v] || v;
      b.title = k + "=" + v;
      b.classList.toggle("active", activeBlock.Properties?.[k] === v);
      b.append(cv, text);
      refreshIcons.push(() => {
        let s = structuredClone(activeBlock);
        s.Properties = { ...s.Properties, [k]: v };
        paintStateIcon(cv, s, ticket).catch(() => {});
      });
      b.onclick = () => {
        activeBlock.Properties = { ...activeBlock.Properties, [k]: v };
        row
          .querySelectorAll("button")
          .forEach((x) => x.classList.toggle("active", x === b));
        renderActive();
        refreshIcons.forEach((f) => f());
        requestPreview();
      };
      row.append(b);
    }
    if (
      k === "shape" ||
      ["waterlogged", "powered", "open", "hinge"].includes(k)
    ) {
      let details = document.createElement("details");
      details.className = "orient-details07";
      let summary = document.createElement("summary");
      summary.textContent =
        (captions[k] || k) +
        " · " +
        (show[activeBlock.Properties?.[k]] ||
          activeBlock.Properties?.[k] ||
          "");
      row.addEventListener(
        "click",
        () =>
          (summary.textContent =
            (captions[k] || k) +
            " · " +
            (show[activeBlock.Properties?.[k]] ||
              activeBlock.Properties?.[k] ||
              "")),
      );
      details.append(summary, row);
      menu.append(details);
    } else menu.append(h, row);
  }
  let done = document.createElement("button");
  done.textContent = "Cerrar";
  done.className = "wide";
  done.onclick = () => (menu.hidden = true);
  menu.append(done);
  menu.hidden = false;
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
  refreshIcons.forEach((f) => f());
}
$("orientationButton").onclick = () => orientationMenu(null);
document.addEventListener("pointerdown", (e) => {
  if (
    !$("orientation").hidden &&
    !$("orientation").contains(e.target) &&
    e.target !== $("orientationButton") &&
    e.button !== 2
  )
    $("orientation").hidden = true;
});
// Count a layer lazily. A world can be collected once the tab and its pending work are gone.
const layerCounts100 = new WeakMap();
function layerMaterials100(w, y) {
  let layers = layerCounts100.get(w.grid);
  if (!layers) {
    layers = new Map();
    layerCounts100.set(w.grid, layers);
  }
  if (layers.has(y)) return layers.get(y);
  const [W, H, D] = w.size,
    area = W * D,
    result = new Map(),
    counts = Kernel.tally(
      w.grid.subarray(y * area, (y + 1) * area),
      w.palette.length,
    );
  counts.forEach((count, id) => {
    let name = w.palette[id]?.Name;
    if (count && name && !isAir(name))
      result.set(name, (result.get(name) || 0) + count);
  });
  if (layers.size >= 256) layers.delete(layers.keys().next().value);
  layers.set(y, result);
  return result;
}
function materialCounts() {
  if (mode !== "guide" || materialScope === "all") return world.counts;
  if (materialScope === "layer") return layerMaterials100(world, layer);
  const remaining = new Map(world.counts);
  for (const y of new Set(project.progress || [])) {
    if (y < 0 || y >= world.size[1]) continue;
    for (const [id, n] of layerMaterials100(world, y)) {
      let rest = (remaining.get(id) || 0) - n;
      if (rest > 0) remaining.set(id, rest);
      else remaining.delete(id);
    }
  }
  return remaining;
}
let selectedMaterials = new Set();
function renderMaterials() {
  if (!world) return;
  let e = $("materials"),
    q = $("materialSearch").value.toLowerCase(),
    counts = materialCounts();
  e.replaceChildren();
  $("materialCount").textContent = counts.size;
  for (let [n, c] of [...counts].sort((a, b) => b[1] - a[1])) {
    if (!label(n).toLowerCase().includes(q) && !short(n).includes(q)) continue;
    let r = document.createElement("div");
    r.dataset.material = n;
    r.className =
      "mat material-card" +
      (selectedMaterials.has(n) ? " picked" : "") +
      (hidden.has(n) ? " dimmed" : "");
    if (mode === "edit") {
      let cb = document.createElement("input");
      cb.type = "checkbox";
      cb.title = "Seleccionar material";
      cb.checked = selectedMaterials.has(n);
      cb.onchange = () => {
        if (cb.checked) selectedMaterials.add(n);
        else selectedMaterials.delete(n);
        r.classList.toggle("picked", cb.checked);
        updateMatSelected();
      };
      r.append(cb);
    }
    let name = document.createElement("div");
    name.className = "matname";
    name.textContent = label(n);
    let num = document.createElement("div");
    num.className = "num";
    num.innerHTML =
      fmt(c) + `<small>≈ ${Math.floor(c / 64)}×64 + ${c % 64}</small>`;
    r.append(iconImg(n), name, num);
    if (mode === "edit") {
      let eye = document.createElement("button");
      eye.className = "mat-eye";
      eye.title = hidden.has(n) ? "Mostrar" : "Ocultar";
      eye.textContent = hidden.has(n) ? "◌" : "◉";
      eye.onclick = () => {
        if (hidden.has(n)) hidden.delete(n);
        else hidden.add(n);
        renderMaterials();
        rebuild();
      };
      r.append(eye);
      name.onclick = () => r.querySelector("input").click();
    }
    e.append(r);
  }
  updateMatSelected();
}
function updateMatSelected() {
  let total = 0,
    n = 0;
  for (let k of selectedMaterials)
    if (world?.counts.has(k)) {
      n++;
      total += world.counts.get(k);
    }
  $("matSelected").textContent = n + " materiales · " + fmt(total) + " bloques";
  for (let id of ["massDelete", "matHide", "matOnly"]) $(id).disabled = !n;
  $("replace").disabled = !world?.counts.size;
}
$("materialSearch").oninput = renderMaterials;
$("matAll").onclick = () => {
  let q = $("materialSearch").value.toLowerCase();
  for (let n of world.counts.keys())
    if (label(n).toLowerCase().includes(q) || short(n).includes(q))
      selectedMaterials.add(n);
  renderMaterials();
};
$("matNone").onclick = () => {
  selectedMaterials.clear();
  renderMaterials();
};
$("matHide").onclick = () => {
  for (let n of selectedMaterials) hidden.add(n);
  renderMaterials();
  rebuild();
};
$("matOnly").onclick = () => {
  hidden = new Set(
    [...world.counts.keys()].filter((n) => !selectedMaterials.has(n)),
  );
  renderMaterials();
  rebuild();
};
$("matShow").onclick = () => {
  hidden.clear();
  renderMaterials();
  rebuild();
};
function drawPlan() {
  if (!world || mode !== "guide") return;
  let [w, h, d] = world.size,
    cell = Math.max(3, Math.min(32, Math.floor(950 / Math.max(w, d)))),
    p = $("plan");
  p.width = w * cell;
  p.height = d * cell;
  let c = p.getContext("2d");
  c.imageSmoothingEnabled = false;
  c.fillStyle = "#212822";
  c.fillRect(0, 0, p.width, p.height);
  let max = atlasSize / tile;
  for (let z = 0; z < d; z++)
    for (let x = 0; x < w; x++) {
      let g = (typeof guideGrid09 !== "undefined" && guideGrid09) || world.grid,
        id = g[index(x, layer, z)],
        prev =
          layer > 0
            ? guideSlice098
              ? guidePickId098(index(x, layer - 1, z), layer - 1, false)
              : g[index(x, layer - 1, z)]
            : 0;
      if (id && !isAir(world.palette[id].Name)) {
        let f =
          models[id]?.faces.find((f) => f.dir?.[1] === 1) ||
          models[id]?.faces[0];
        if (f) {
          c.drawImage(
            atlas,
            (f.t % max) * tile,
            Math.floor(f.t / max) * tile,
            tile,
            tile,
            x * cell,
            z * cell,
            cell,
            cell,
          );
          c.strokeStyle = "#e8bd6577";
          c.strokeRect(x * cell + 0.5, z * cell + 0.5, cell - 1, cell - 1);
        }
      } else if (prev) {
        c.fillStyle = "#3e4e42";
        c.fillRect(x * cell, z * cell, cell, cell);
      }
      if (cell >= 5) {
        c.strokeStyle = "#0b100c99";
        c.strokeRect(x * cell + 0.5, z * cell + 0.5, cell, cell);
      }
    }
  $("planTitle").textContent = "Y " + layer + " · " + w + " × " + d;
  if (typeof sizePlan === "function") sizePlan();
  p.onmousemove = (e) => {
    let r = p.getBoundingClientRect(),
      x = Math.floor(((e.clientX - r.left) / r.width) * w),
      z = Math.floor(((e.clientY - r.top) / r.height) * d),
      i = index(x, layer, z);
    if (i < 0) return;
    let st =
      world.palette[
        ((typeof guideGrid09 !== "undefined" && guideGrid09) || world.grid)[i]
      ];
    p.title = `X ${x}, Y ${layer}, Z ${z}: ${label(st.Name)} ${Object.entries(
      st.Properties || {},
    )
      .map((a) => a.join("="))
      .join(", ")}`;
    $("coord").textContent = `${x} / ${layer} / ${z} · ${label(st.Name)}`;
  };
}
function setTool(t) {
  tool = t;
  first = null;
  document
    .querySelectorAll("[data-tool]")
    .forEach((b) => b.classList.toggle("active", b.dataset.tool === t));
  let e = $("toolOptions");
  e.innerHTML =
    t === "eraseBox"
      ? '<label class="field">Tamaño del borrador <input id="brushSize" type="number" min="1" max="64" value="3"></label><small>Clic: volumen. Shift + clic: dos esquinas.</small>'
      : t === "select"
        ? "<small>Marca dos bloques para seleccionar una región.</small>"
        : t === "line" || t === "fill"
          ? `<small>Marca dos extremos o indica las dimensiones.</small><button class="wide" id="sizePlacement">Dimensiones exactas</button>`
          : "";
  if ($("sizePlacement")) $("sizePlacement").onclick = () => dimensionDialog(t);
  redraw = true;
  requestPreview();
}
for (let b of document.querySelectorAll("[data-tool]"))
  b.onclick = () => setTool(b.dataset.tool);
setTool("place");
function dimensionDialog(t) {
  dialog(
    "Construcción por dimensiones",
    `${dimsFields(t === "line" ? [8, 1, 1] : [8, 1, 8])}<p>Después de confirmar, haz clic en la posición inicial del volumen.</p><button class="primary" id="dimApply">Preparar</button>`,
  );
  $("dimApply").onclick = () => {
    let s = readDims();
    if (
      s.some((v) => !Number.isInteger(v) || v < 1) ||
      s.reduce((a, b) => a * b, 1) > 1000000
    )
      return notice("Dimensiones inválidas", true);
    generated = { shape: "box", size: s, hollow: false };
    setTool("generator");
    closeDialog();
    notice("Haz clic para colocar el volumen");
  };
}
function linePoints(a, b) {
  let steps = Math.max(...a.map((v, i) => Math.abs(v - b[i]))),
    r = [];
  for (let t = 0; t <= steps; t++)
    r.push(
      a.map((v, i) => Math.round(v + (b[i] - v) * (steps ? t / steps : 0))),
    );
  return r;
}
async function editAt(hit) {
  if (!hit || editing) return;
  editing = true;
  try {
    let p = ["place", "line", "fill", "generator", "piece"].includes(tool)
      ? hit.place
      : hit.hit;
    if (!p) return;
    if (tool === "select") {
      if (!first) {
        first = p;
        notice("Marca la segunda esquina");
      } else {
        selection = [
          first.map((v, i) => Math.min(v, p[i])),
          first.map((v, i) => Math.max(v, p[i])),
        ];
        first = null;
        selectionDialog();
      }
      redraw = true;
      return;
    }
    if (tool === "erase") {
      await applyChanges([[index(...p), 0]]);
      return;
    }
    if (tool === "eraseBox") {
      let n = Math.min(64, Math.max(1, Number($("brushSize").value) || 3));
      if (shiftHeld) {
        if (!first) {
          first = p;
          return;
        }
        let indices = boxIndices(first, p);
        first = null;
        await applyChanges(indices.map((i) => [i, 0]));
      } else
        await applyChanges(
          boxIndices(
            p,
            p.map((v) => v + n - 1),
          ).map((i) => [i, 0]),
        );
      return;
    }
    if (tool === "piece") {
      let edits = [];
      for (let [x, y, z, st] of selectedPiece.blocks) {
        let i = index(p[0] + x, p[1] + y, p[2] + z);
        if (i < 0)
          return notice("La pieza no cabe en el espacio delimitado", true);
        edits.push([i, await stateId(st)]);
      }
      await groupedFarm11(placeFarm11(selectedPiece, p), () =>
        applyChanges(edits),
      );
      setTool("place");
      return;
    }
    if (!activeBlock) return notice("Selecciona un bloque", true);
    if (tool === "generator") {
      const indices = [];
      const result = visitShape121(generated, p, (i) => indices.push(i));
      if (!indices.length) {
        notice(
          result.locked
            ? "Solo hay bloques protegidos"
            : "La figura queda fuera del proyecto",
        );
        return false;
      }
      const id = await stateId(structuredClone(activeBlock));
      await applyChanges(indices.map((i) => [i, id]));
      return true;
    }
    let id = await stateId(structuredClone(activeBlock));
    if (tool === "place") {
      await applyChanges([[index(...p), id]]);
      return;
    }
    if (!first) {
      first = p;
      notice("Marca el punto final");
      redraw = true;
      return;
    }
    let a = first;
    first = null;
    let indices =
      tool === "line"
        ? linePoints(a, p).map((q) => index(...q))
        : boxIndices(a, p);
    await applyChanges(indices.map((i) => [i, id]));
  } finally {
    editing = false;
  }
}
let shiftHeld = false;
document.addEventListener("keydown", (e) => {
  shiftHeld = e.shiftKey;
  if (e.key === "Escape") {
    first = null;
    $("orientation").hidden = true;
    redraw = true;
    requestPreview();
  }
  if (
    ["INPUT", "TEXTAREA", "SELECT"].includes(document.activeElement?.tagName) ||
    $("dialog").open ||
    !world
  )
    return;
  if (typeof controls09 !== "undefined") return;
  if (e.key.toLowerCase() === "x" && mode === "edit") setTool("erase");
  if (e.key.toLowerCase() === "f") resetCamera();
  if (e.ctrlKey && e.key.toLowerCase() === "z") {
    e.preventDefault();
    undoEdit(e.shiftKey);
  }
  if (e.ctrlKey && e.key.toLowerCase() === "y") {
    e.preventDefault();
    undoEdit(true);
  }
  if (e.ctrlKey && e.key.toLowerCase() === "s") {
    e.preventDefault();
    saveCurrent();
  }
});
document.addEventListener("keyup", (e) => (shiftHeld = e.shiftKey));
function shapePoints(g, visit) {
  if (
    Kernel.wasm &&
    g.size.every((n) => Number.isInteger(n) && n > 0) &&
    g.size.reduce((a, b) => a * b, 1) <= 1000000
  )
    return Kernel.shapes(g, visit);
  let [w, h, d] = g.size,
    inside = (x, y, z) => {
      if (x < 0 || y < 0 || z < 0 || x >= w || y >= h || z >= d) return false;
      let X = (x - (w - 1) / 2) / (w / 2),
        Z = (z - (d - 1) / 2) / (d / 2),
        Y = (y - (h - 1) / 2) / (h / 2);
      switch (g.shape) {
        case "circle":
        case "cylinder":
          return X * X + Z * Z <= 1;
        case "ring":
          return (
            X * X + Z * Z <= 1 &&
            Math.hypot(X, Z) >=
              Math.max(0, 1 - (g.thickness || 1) / (Math.min(w, d) / 2))
          );
        case "sphere":
          return X * X + Y * Y + Z * Z <= 1;
        case "dome":
          return X * X + (y / h) ** 2 + Z * Z <= 1;
        case "pyramid":
          return Math.max(Math.abs(X), Math.abs(Z)) <= 1 - y / h;
        case "arch":
          return (
            z < d &&
            ((y < h / 2 && Math.abs(X) > 0.65) ||
              (y >= h / 2 &&
                X * X + ((y - h / 2) / (h / 2)) ** 2 <= 1 &&
                X * X + ((y - h / 2) / (h / 2)) ** 2 >= 0.45))
          );
        default:
          return true;
      }
    },
    r = [];
  for (let y = 0; y < h; y++)
    for (let z = 0; z < d; z++)
      for (let x = 0; x < w; x++)
        if (
          inside(x, y, z) &&
          (!g.hollow ||
            (directions &&
              Object.values(directions).some(
                ([a, b, c]) => !inside(x + a, y + b, z + c),
              )))
        ) {
          if (visit) visit(x, y, z);
          else r.push([x, y, z]);
        }
  return r;
}
$("generator").onclick = () => {
  dialog(
    "Generador geométrico",
    `<label class="field">Forma<select id="shape">${[
      ["box", "Rectángulo / cubo"],
      ["circle", "Círculo"],
      ["ring", "Anillo"],
      ["cylinder", "Cilindro"],
      ["sphere", "Esfera"],
      ["dome", "Cúpula"],
      ["pyramid", "Pirámide"],
      ["arch", "Arco"],
    ]
      .map(([a, b]) => `<option value="${a}">${b}</option>`)
      .join(
        "",
      )}</select></label>${dimsFields([9, 5, 9])}<label><input type="checkbox" id="hollow"> Solo superficie (hueca)</label><label class="field">Grosor del anillo<input id="thickness" type="number" value="1" min="1" max="64"></label><button class="primary" id="shapeApply">Preparar forma</button>`,
  );
  $("shape").onchange = () => {
    if (["circle", "ring"].includes($("shape").value)) $("dim1").value = 1;
  };
  $("shapeApply").onclick = () => {
    let s = readDims();
    if (
      s.some((v) => !Number.isInteger(v) || v < 1) ||
      s.reduce((a, b) => a * b, 1) > 1000000
    )
      return notice("Dimensiones inválidas o demasiado grandes", true);
    generated = {
      shape: $("shape").value,
      size: s,
      hollow: $("hollow").checked,
      thickness: Number($("thickness").value),
    };
    setTool("generator");
    closeDialog();
    notice(
      "Coloca la forma con un clic; material activo: " +
        label(activeBlock.Name),
    );
  };
};
function selectionIndices() {
  return selectedCells121();
}
function selectionDialog() {
  let size = selection[1].map((v, i) => v - selection[0][i] + 1);
  dialog(
    "Región seleccionada",
    `<p>${size.join(" × ")} bloques</p><div class="row"><button id="savePiece">Guardar pieza</button><button id="eraseSelection">Borrar región</button><button id="copySelection">Duplicar</button><button id="clearSelection">Deseleccionar</button></div>`,
  );
  let getPiece = () => ({
    farm: extractFarm11(world, selection),
    size,
    blocks: [...selectionIndices()]
      .filter((i) => world.grid[i] && !isAir(world.palette[world.grid[i]].Name))
      .map((i) => [
        ...coords(i).map((v, k) => v - selection[0][k]),
        structuredClone(world.palette[world.grid[i]]),
      ]),
  });
  $("savePiece").onclick = async () => {
    let name = prompt("Nombre de la pieza", "Pieza " + (pieces.length + 1));
    if (!name) return;
    let p = getPiece();
    if (!p.blocks.length) return notice("La región está vacía", true);
    pieces.push({ id: uid(), name, ...p });
    await dbSet("pieces", pieces);
    closeDialog();
    notice("Pieza guardada");
  };
  $("eraseSelection").onclick = async () => {
    if (!confirm("¿Borrar región?")) return;
    await applyChanges([...selectionIndices()].map((i) => [i, 0]));
    selection = null;
    closeDialog();
  };
  $("copySelection").onclick = () => {
    selectedPiece = getPiece();
    setTool("piece");
    closeDialog();
    notice("Haz clic para insertar la copia");
  };
  $("clearSelection").onclick = () => {
    selection = null;
    closeDialog();
    redraw = true;
  };
}
$("piecesBtn").onclick = () => {
  dialog(
    "Biblioteca de piezas",
    pieces.length
      ? `<div class="scroll-list">${pieces.map((p, i) => `<div class="mat"><div class="matname"><strong>${esc(p.name)}</strong><small>${p.size.join(" × ")} · ${p.blocks.length} bloques</small></div><button data-piece="${i}">Insertar</button><button data-delpiece="${i}">×</button></div>`).join("")}</div>`
      : "<p>Selecciona una región para guardar una pieza.</p>",
  );
  document.querySelectorAll("[data-piece]").forEach(
    (b) =>
      (b.onclick = () => {
        selectedPiece = pieces[Number(b.dataset.piece)];
        setTool("piece");
        closeDialog();
        notice("Haz clic para insertar la pieza");
      }),
  );
  document.querySelectorAll("[data-delpiece]").forEach(
    (b) =>
      (b.onclick = async () => {
        if (!confirm("¿Eliminar pieza?")) return;
        pieces.splice(Number(b.dataset.delpiece), 1);
        await dbSet("pieces", pieces);
        $("piecesBtn").click();
      }),
  );
};
$("massDelete").onclick = () => {
  if (mode !== "edit") return;
  let names = new Set(
      [...selectedMaterials].filter((n) => world.counts.has(n)),
    ),
    edits = [];
  const candidates =
    selection || blockSelection08() ? selectionIndices() : world.grid.keys();
  for (let i of candidates)
    if (names.has(world.palette[world.grid[i]].Name)) edits.push([i, 0]);
  if (!edits.length) return notice("Selecciona materiales");
  dialog(
    "Eliminar materiales",
    `<p>Se eliminarán <strong>${fmt(edits.length)} bloques</strong> ${selection ? "de la región seleccionada" : "de la variante activa"}. El original permanece intacto.</p><p>${esc([...names].map(label).join(", "))}</p><button id="confirmDelete" class="danger-button">Eliminar ${fmt(edits.length)} bloques</button>`,
  );
  $("confirmDelete").onclick = () =>
    busy("Eliminando materiales…", async () => {
      closeDialog();
      await applyChanges(edits);
      selectedMaterials.clear();
      renderMaterials();
    });
};
const matOptions = () =>
  [...world.counts.keys()]
    .filter((n) => !selectedMaterials.size || selectedMaterials.has(n))
    .map((n) => `<option value="${esc(n)}">${esc(label(n))}</option>`)
    .join("");
const woodFamilies = [
  "oak",
  "spruce",
  "birch",
  "jungle",
  "acacia",
  "dark_oak",
  "mangrove",
  "cherry",
  "pale_oak",
  "bamboo",
  "crimson",
  "warped",
];
const stoneFamilies = {
  stone: ["stone", "stone_stairs", "stone_slab"],
  stone_bricks: [
    "stone_bricks",
    "stone_brick_stairs",
    "stone_brick_slab",
    "stone_brick_wall",
    "chiseled_stone_bricks",
    "cracked_stone_bricks",
    "mossy_stone_bricks",
  ],
  cobblestone: [
    "cobblestone",
    "cobblestone_stairs",
    "cobblestone_slab",
    "cobblestone_wall",
    null,
    null,
    "mossy_cobblestone",
  ],
  deepslate_bricks: [
    "deepslate_bricks",
    "deepslate_brick_stairs",
    "deepslate_brick_slab",
    "deepslate_brick_wall",
    null,
    "cracked_deepslate_bricks",
  ],
  blackstone: [
    "blackstone",
    "blackstone_stairs",
    "blackstone_slab",
    "blackstone_wall",
  ],
  polished_blackstone_bricks: [
    "polished_blackstone_bricks",
    "polished_blackstone_brick_stairs",
    "polished_blackstone_brick_slab",
    "polished_blackstone_brick_wall",
    null,
    "cracked_polished_blackstone_bricks",
  ],
  quartz: [
    "quartz_block",
    "quartz_stairs",
    "quartz_slab",
    null,
    "chiseled_quartz_block",
  ],
  sandstone: [
    "sandstone",
    "sandstone_stairs",
    "sandstone_slab",
    "sandstone_wall",
    "chiseled_sandstone",
  ],
  red_sandstone: [
    "red_sandstone",
    "red_sandstone_stairs",
    "red_sandstone_slab",
    "red_sandstone_wall",
    "chiseled_red_sandstone",
  ],
  bricks: ["bricks", "brick_stairs", "brick_slab", "brick_wall"],
};
const woodSuffixes = [
  "planks",
  "stairs",
  "slab",
  "fence",
  "fence_gate",
  "door",
  "trapdoor",
  "button",
  "pressure_plate",
  "sign",
  "wall_sign",
  "hanging_sign",
  "wall_hanging_sign",
  "log",
  "wood",
  "stem",
  "hyphae",
  "leaves",
  "sapling",
];
function familyReplacement(n, from, to) {
  let k = short(n);
  if (woodFamilies.includes(from) && woodFamilies.includes(to)) {
    for (let prefix of ["", "stripped_"])
      for (let suffix of woodSuffixes) {
        if (k === prefix + from + "_" + suffix) {
          let alt = "minecraft:" + prefix + to + "_" + suffix;
          return catalog.has(alt) ? alt : null;
        }
      }
    return undefined;
  }
  let f = stoneFamilies[from],
    t = stoneFamilies[to];
  if (!f || !t) return undefined;
  let i = f.indexOf(k);
  return i < 0
    ? undefined
    : t[i] && catalog.has("minecraft:" + t[i])
      ? "minecraft:" + t[i]
      : null;
}
// The shared replacement dialog is registered in large05.js.
$("validate").onclick = () => {
  let unknown = new Set(),
    gravity = 0,
    doors = 0;
  for (let i = 0; i < world.grid.length; i++) {
    let st = world.palette[world.grid[i]],
      n = st.Name;
    if (isAir(n)) continue;
    if (!catalog.has(n)) unknown.add(n);
    let [x, y, z] = coords(i);
    if (
      /:(sand|red_sand|gravel|anvil|chipped_anvil|damaged_anvil)$|_concrete_powder$/.test(
        n,
      ) &&
      (y === 0 || isAir(world.palette[world.grid[index(x, y - 1, z)]].Name))
    )
      gravity++;
    if (n.endsWith("_door") && !n.endsWith("trapdoor")) {
      let t = index(x, y + (st.Properties?.half === "upper" ? -1 : 1), z);
      if (t < 0 || world.palette[world.grid[t]].Name !== n) doors++;
    }
  }
  dialog(
    "Validación básica",
    `<p>Comprobaciones preliminares. No simula física ni verifica todos los soportes.</p><div class="mat">Bloques desconocidos <strong class="num">${unknown.size}</strong></div><div class="mat">Bloques con gravedad sin apoyo <strong class="num">${gravity}</strong></div><div class="mat">Partes de puertas incompletas <strong class="num">${doors}</strong></div><div class="mat">Modelos aproximados <strong class="num">${missing.size}</strong></div><p class="warning">${esc([...unknown, ...missing].join(", "))}</p>`,
  );
};
$("exportProject").onclick = () =>
  busy("Exportando proyecto…", async () => {
    await saveCurrent();
    let p = {
      ...project,
      original: project.original ? Array.from(project.original) : null,
      variants: project.variants.map((v) => ({ ...v, data: serial(v.data) })),
    };
    downloadBlob(
      project.name + ".imagiplace",
      JSON.stringify({ format: "imagiplace-project", version: 1, project: p }),
      "application/json",
    );
  });
$("importProject").onclick = () => $("fileProject").click();
$("fileProject").onchange = (e) => {
  let f = e.target.files[0];
  e.target.value = "";
  if (!f) return;
  busy("Importando proyecto…", async () => {
    let data = JSON.parse(await f.text());
    if (data.format !== "imagiplace-project" || data.version !== 1)
      throw Error("Formato de proyecto incorrecto");
    let p = data.project;
    if (!p.variants?.length) throw Error("No hay variantes");
    p.id = uid();
    delete p.pieceWorkshop;
    p.original = p.original ? Uint8Array.from(p.original) : null;
    p.variants = p.variants.map((v) => {
      const { aiAuthorization, ...copy } = v;
      return { ...copy, data: unserial(v.data) };
    });
    if (!Number.isInteger(p.active) || !p.variants[p.active])
      throw Error("Variante no válida");
    await openProject(p);
  });
};
$("fileAI").onchange = async (e) => {
  let f = e.target.files[0];
  e.target.value = "";
  if (f && $("aiText")) $("aiText").value = await f.text();
};
$("aiContext").onclick = () => {
  dialog(
    "Compartir con IA",
    `<p>Exporta las coordenadas, estados y dimensiones del proyecto. Adjunta el archivo a tu IA y solicita una modificación compatible. El resultado se importará como variante.</p><div class="row"><button class="primary" id="contextDownload">Descargar contexto</button><button id="patchImport">Importar modificación</button></div>`,
  );
  $("contextDownload").onclick = () => {
    let runs = [],
      [w, h, d] = world.size;
    for (let y = 0; y < h; y++)
      for (let z = 0; z < d; z++)
        for (let x = 0; x < w;) {
          let id = world.grid[index(x, y, z)],
            start = x++;
          while (x < w && world.grid[index(x, y, z)] === id) x++;
          if (id) runs.push([start, y, z, x - start, id]);
        }
    downloadBlob(
      project.name + "_IA.json",
      JSON.stringify({
        format: "imagiplace-context",
        version: 1,
        size: world.size,
        palette: world.palette,
        runs,
        encoding: "[x,y,z,length,paletteIndex]; contiguous along +X",
        selection,
        protected: world.protected || [],
        request: AI_DOC,
      }),
      "application/json",
    );
  };
  $("patchImport").onclick = () => aiImportDialog(true);
};
$("help").onclick = () =>
  dialog(
    "Ayuda · ImagiPlace 1.2.1",
    `<h3>Encargos para IA</h3><p>Desde Inicio, elige Básica, Avanzada o Granjas para crear un diseño. Dentro del editor, IA conserva el proyecto y la variante. Indica si quieres añadir, modificar o reparar. Elige la zona, describe la tarea y pulsa Preparar encargo para IA. Adjunta el ZIP a tu asistente externo. Pega su parche en el mismo proyecto, revisa las diferencias y confirma la variante nueva.</p>
    <h3>Espacio y selección</h3><p>Haz clic derecho en Selección y elige Marcadores A y B. Marca dos superficies y ajusta la altura de cada una. Puedes escribir coordenadas en el aire o cambiar a coordenadas de mundo. Esc cancela. Para añadir espacio, abre Transformar → Ampliar espacio y crea una variante. Los encargos de otra variante requieren un contexto nuevo.</p>
    <h3>Apariencia</h3><p>En Ajustes → Apariencia puedes cambiar el tamaño de los cursores o desactivarlos. Abre una muestra de color para editar HEX, RGB, matiz y luminosidad. Aplica para conservar los favoritos. Esc descarta la edición.</p>
    <h3>Visor y materiales</h3><p>En Ajustes → Visor 3D puedes ocultar el delimitador. Para cambiar un material, usa la imagen del origen y la del destino y revisa el alcance. En Paso a paso abre Materiales junto a la flecha de avance para consultar los pendientes de la capa.</p>
    <h3>Granjas</h3><p>Activa Granjas junto a Diseño. Usa Entidades para colocar referencias estáticas y Agua para calcular recorridos. En Guía puedes anotar pasos y descargar las posiciones. Guarda el .imagiplace para seguir editando. El .litematic generado solo lleva la construcción. Prueba los dos ejemplos en Inteligencia artificial → Granjas.</p>
    <h3>Controles</h3><p>Ctrl + clic derecho abre el menú universal. Las figuras permanecen activas después de cada colocación: clic derecho abre su configuración y Ajustar en 3D fija el origen y permite arrastrar los ejes. H entra o sale de Contemplación; Esc sale. Natural, Técnico y Arquitectura están en la barra del visor.</p><p>Clic izquierdo coloca. Ctrl + arrastrar selecciona; elige Visibles, Exterior, Todos o Región con clic derecho sobre Selección. El pequeño triángulo de una herramienta indica que tiene opciones adicionales; Mayús + F10 también abre el menú. En la herramienta Selección, Mayús añade; Ctrl + Mayús retira. Mantén clic y arrastra para construir o borrar. La caja abarca la profundidad del eje de proyección y respeta los cortes de altura visibles. Clic derecho abre las acciones de la región seleccionada o la orientación del bloque si no hay selección. Esc cierra el menú; vuelve a pulsar Esc para deseleccionar. Espacio + clic izquierdo gira, rueda pulsada desplaza, rueda acerca y aleja hacia el cursor. Mayús + rueda pulsada y arrastrar desplaza 8 veces más rápido. G enfoca el bloque bajo el cursor; F restaura la vista general. X activa el borrador individual. Desde mapa, en el menú de Selección, permite seleccionar desde arriba y ajustar altura; después elige borrar región o filtrar materiales. Ctrl+Z deshace, Ctrl+Y rehace, Ctrl+S guarda.</p><p>Importa .litematic íntegro o crea un proyecto delimitado. En Paso a paso, elige la capa, consulta los materiales y márcala como hecha.</p><p>Al cargar un .litematic en Litematica, ajusta su posición desde Schematic Placements antes de construir. ImagiPlace exporta las coordenadas locales; no elige dónde se sitúa en tu mundo.</p><p>Limitaciones actuales: entidades de bloque aproximadas, propiedades inferidas de modelos, exportación modificada sin datos internos de entidades, máximo 32 millones de celdas. El archivo original se preserva.</p>`,
  );
for (let id of [
  "newProject",
  "importSchematic",
  "importAI",
  "importProject",
  "learnAI",
])
  $(id).disabled = true;
async function startStudio100() {
  try {
    await initDB();
    renderHome();
    await bootAssets();
    const count = [...catalog.keys()].filter((name) => !isAir(name)).length;
    assetReady = true;
    for (let id of [
      "newProject",
      "importSchematic",
      "importAI",
      "importProject",
      "learnAI",
    ])
      $(id).disabled = false;
    $("assetStatus").textContent =
      `Minecraft ${jarVersion.name} · ${fmt(count)} bloques`;
    activeBlock = defaultState("minecraft:quartz_block");
    renderCatalog();
    renderActive();
    window.__ready = true;
  } catch (e) {
    console.error(e);
    $("assetStatus").textContent = "Error de inicio";
    notice(
      "No se pudo iniciar: " +
        e.message +
        ". Extrae la carpeta completa y permite el almacenamiento local.",
      true,
    );
  }
}
