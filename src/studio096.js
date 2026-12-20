// 0.9.6 — input does not depend on animations; persistent preferences only.
let motion096 = readPref09("imagi.motion096", "auto");
if (!["auto", "full", "light", "off"].includes(motion096)) motion096 = "auto";
function motionOff096() {
  return (
    motion096 === "off" ||
    (motion096 === "auto" &&
      matchMedia("(prefers-reduced-motion: reduce)").matches)
  );
}
function applyMotion096() {
  document.documentElement.dataset.motion096 = motion096;
  writePref09("imagi.motion096", motion096);
}
applyMotion096();
let guidePrefs096 = {
  theme: true,
  color: "#20bfa9",
  intensity: 65,
  edge: 1.6,
  ...readPref09("imagi.guide096", {}),
};
function guideColor096() {
  let c = guidePrefs096.theme ? appearance09.color : guidePrefs096.color;
  return /^#[0-9a-f]{6}$/i.test(c) ? c : "#20bfa9";
}
function guideColorRGB096() {
  let c = guideColor096();
  return [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16) / 255);
}
function guideIntensity096() {
  return Math.max(
    0.15,
    Math.min(0.85, Number(guidePrefs096.intensity) / 100 || 0.65),
  );
}
function saveGuide096() {
  writePref09("imagi.guide096", guidePrefs096);
  redraw = true;
  if (world && mode === "guide") rebuild();
}
const settings096base = settingsDialog09;
settingsDialog09 = function (tab = "appearance") {
  settings096base(tab);
  if (tab !== "appearance") return;
  let body = $("settingsBody09");
  if (!body) return;
  let el = document.createElement("section");
  el.className = "settings-extra096";
  el.innerHTML = `<h3>Animaciones de interfaz</h3><label class="field"><select id="motion096">${[
    ["auto", "Según el sistema"],
    ["full", "Completas"],
    ["light", "Reducidas"],
    ["off", "Desactivadas"],
  ]
    .map(
      ([k, n]) =>
        `<option value="${k}" ${motion096 === k ? "selected" : ""}>${n}</option>`,
    )
    .join(
      "",
    )}</select></label><small>Los paneles y herramientas funcionan sin animaciones.</small><h3>Paso a paso y contornos</h3><label><input id="guideTheme096" type="checkbox" ${guidePrefs096.theme ? "checked" : ""}> Usar color de ImagiPlace</label><label class="field">Color personalizado <input type="hidden" data-color12 id="guideColor096" value="${guideColor096()}"></label><label class="field">Intensidad de capa <span id="guideIntensityLabel096">${guidePrefs096.intensity}%</span><input id="guideIntensity096" type="range" min="15" max="85" value="${guidePrefs096.intensity}"></label><label class="field">Grosor de contornos <input id="guideEdge096" type="range" min="1" max="3" step=".2" value="${guidePrefs096.edge}"></label>`;
  body.append(el);
  $("motion096").onchange = (e) => {
    motion096 = e.target.value;
    applyMotion096();
  };
  $("guideTheme096").onchange = (e) => {
    guidePrefs096.theme = e.target.checked;
    $("guideColor096").disabled = e.target.checked;
    $("guideColor096").value = guideColor096();
    saveGuide096();
  };
  $("guideColor096").disabled = guidePrefs096.theme;
  $("guideColor096").onchange = (e) => {
    guidePrefs096.color = e.target.value;
    saveGuide096();
  };
  $("guideIntensity096").oninput = (e) => {
    $("guideIntensityLabel096").textContent = e.target.value + "%";
  };
  $("guideIntensity096").onchange = (e) => {
    guidePrefs096.intensity = +e.target.value;
    saveGuide096();
  };
  $("guideEdge096").oninput = (e) => {
    guidePrefs096.edge = +e.target.value;
    writePref09("imagi.guide096", guidePrefs096);
    redraw = true;
  };
};
const appearance096base = applyAppearance09;
applyAppearance09 = function () {
  appearance096base();
  if (world && mode === "guide") rebuild();
};
// Drag using window events, even when capture is unavailable or animations are disabled.
const panelMin096 = {
  activePanel: [245, 160],
  catalogPanel: [270, 280],
  materialsPanel: [280, 300],
  layerControls: [245, 205],
  planPane: [230, 190],
};
function panelLimits096(el) {
  let p = $("floatingPanels"),
    [w, h] = panelMin096[el.id] || [225, 150];
  return [
    Math.min(w, Math.max(1, p.clientWidth - 10)),
    Math.min(h, Math.max(1, p.clientHeight - 10)),
    Math.max(1, p.clientWidth - 10),
    Math.max(1, p.clientHeight - 10),
  ];
}
clampPanel = function (el) {
  let p = $("floatingPanels"),
    [minW, minH, maxW, maxH] = panelLimits096(el);
  if (!p.clientWidth || !p.clientHeight)
    return { x: el.offsetLeft, y: el.offsetTop };
  el.style.minWidth = minW + "px";
  el.style.minHeight = el.classList.contains("collapsed") ? "0" : minH + "px";
  if (el.offsetWidth > maxW) el.style.width = maxW + "px";
  if (!el.classList.contains("collapsed") && el.offsetHeight > maxH)
    el.style.height = maxH + "px";
  let x = Math.max(0, Math.min(p.clientWidth - el.offsetWidth, el.offsetLeft)),
    y = Math.max(0, Math.min(p.clientHeight - el.offsetHeight, el.offsetTop));
  el.style.left = x + "px";
  el.style.top = y + "px";
  return { x, y };
};
let panelGesture096 = null;
function startPanel096(e, el, handle, resize) {
  if (
    e.button !== 0 ||
    (!resize && e.target.closest("button,input,select,a")) ||
    (el.classList.contains("collapsed") && resize)
  )
    return;
  e.preventDefault();
  e.stopPropagation();
  if (panelGesture096) panelGesture096.finish();
  let id = el.id,
    p = $("floatingPanels"),
    x = e.clientX,
    y = e.clientY,
    left = el.offsetLeft,
    top = el.offsetTop,
    w = el.offsetWidth,
    h = el.offsetHeight,
    owner = mode,
    ptr = e.pointerId;
  el.style.zIndex = ++zPanel;
  el.classList.add("moving096");
  try {
    handle.setPointerCapture(ptr);
  } catch {}
  let done = false;
  function move(v) {
    if (done || v.pointerId !== ptr) return;
    if (v.buttons === 0) {
      finish();
      return;
    }
    v.preventDefault();
    let dx = v.clientX - x,
      dy = v.clientY - y;
    if (resize) {
      let [mw, mh, xw, xh] = panelLimits096(el);
      el.style.width = Math.max(mw, Math.min(xw, w + dx)) + "px";
      el.style.height = Math.max(mh, Math.min(xh, h + dy)) + "px";
    } else {
      el.style.left = left + dx + "px";
      el.style.top = top + dy + "px";
    }
    clampPanel(el);
    if (resize && id === "planPane") sizePlan();
  }
  function end(v) {
    if (v.pointerId === ptr) finish();
  }
  function finish() {
    if (done) return;
    done = true;
    window.removeEventListener("pointermove", move, true);
    window.removeEventListener("pointerup", end, true);
    window.removeEventListener("pointercancel", end, true);
    window.removeEventListener("blur", finish);
    el.classList.remove("moving096");
    if (mode === owner) {
      let pref = getPref(id);
      Object.assign(pref, clampPanel(el));
      if (resize)
        Object.assign(pref, { width: el.offsetWidth, height: el.offsetHeight });
      storePanels();
    }
    try {
      if (handle.hasPointerCapture(ptr)) handle.releasePointerCapture(ptr);
    } catch {}
    panelGesture096 = null;
  }
  panelGesture096 = { finish };
  window.addEventListener("pointermove", move, {
    capture: true,
    passive: false,
  });
  window.addEventListener("pointerup", end, true);
  window.addEventListener("pointercancel", end, true);
  window.addEventListener("blur", finish);
}
for (let id of panelIds) {
  let el = $(id),
    head = el.querySelector(".panel-heading"),
    handle = el.querySelector(".resize-panel");
  head.onpointerdown = (e) => startPanel096(e, el, head, false);
  handle.onpointerdown = (e) => startPanel096(e, el, handle, true);
  head.oncontextmenu = (e) =>
    showMenu093(e, head, "Panel", [
      opt093("Centrar", "move", () => {
        let p = $("floatingPanels");
        el.style.left =
          Math.max(0, (p.clientWidth - el.offsetWidth) / 2) + "px";
        el.style.top =
          Math.max(0, (p.clientHeight - el.offsetHeight) / 2) + "px";
        Object.assign(getPref(id), clampPanel(el));
        storePanels();
      }),
      opt093("Restaurar tamaño y posición", "reset", () => {
        let p = getPref(id),
          d = panelDefault(id);
        Object.assign(p, {
          x: d.x,
          y: d.y,
          width: d.width,
          height: d.height,
          collapsed: false,
          open: true,
        });
        restorePanelMode();
        storePanels();
      }),
    ]);
}
// Materials — keep the original scope/preview/protection actions, surface them below the scrollable ledger.
const matBar096 = document.createElement("div");
matBar096.id = "matBar096";
matBar096.hidden = true;
matBar096.setAttribute("data-edit", "");
matBar096.innerHTML =
  '<div class="mat-selected096"><strong id="matCount096"></strong><small id="matBlocks096"></small><button id="matClear096" title="Limpiar selección">×</button></div><div class="mat-tools096"><button id="matHide096">Ocultar</button><button id="matOnly096">Aislar</button><button id="matReplace096">Reemplazar</button><button id="matDelete096" class="danger-button">Eliminar</button></div>';
$("materials").after(matBar096);
let lastMat096 = null;
function materialScope096(kind, height = false) {
  scopeDialog05(kind);
  if (kind === "replace" && $("replaceMode05") && selectedMaterials.size) {
    $("replaceMode05").value = "selected";
    $("replaceMode05").onchange();
  }
  if (height && $("scope05") && !$("scope05").disabled) {
    $("scope05").value = selection ? "both" : "height";
    $("scope05").onchange();
  }
}
$("matClear096").onclick = () => $("matNone").click();
$("matHide096").onclick = () => $("matHide").click();
$("matOnly096").onclick = () => $("matOnly").click();
$("matReplace096").onclick = () => materialScope096("replace");
$("matDelete096").onclick = () => materialScope096("delete");
const updateMat096base = updateMatSelected;
updateMatSelected = function () {
  updateMat096base();
  let counts =
    mode === "edit" &&
    world &&
    selectedMaterials.size &&
    $("selectedOnly100")?.checked
      ? materialCounts()
      : world?.counts;
  let a = [...selectedMaterials].filter((n) => counts?.has(n));
  matBar096.hidden = mode !== "edit" || !a.length;
  $("matCount096").textContent =
    a.length +
    " " +
    (a.length === 1 ? "material seleccionado" : "materiales seleccionados");
  $("matBlocks096").textContent =
    matNumber095(a.reduce((s, n) => s + counts.get(n), 0)) + " bloques";
};
const renderMat096base = renderMaterials;
renderMaterials = function () {
  renderMat096base();
  if (!world || mode !== "edit") return;
  let rows = [...$("materials").querySelectorAll(".mat-ledger095")];
  for (let r of rows) {
    let n = r.dataset.material,
      cb = r.querySelector("input[type=checkbox]");
    if (!cb) continue;
    r.tabIndex = 0;
    r.setAttribute("role", "checkbox");
    r.setAttribute("aria-checked", String(selectedMaterials.has(n)));
    r.setAttribute("aria-label", label(n));
    let name = r.querySelector(".mat-info095>strong");
    if (name) name.onclick = null;
    cb.tabIndex = -1;
    cb.hidden = true;
    let indicator = document.createElement("span");
    indicator.className = "mat-check096";
    indicator.textContent = selectedMaterials.has(n) ? "✓" : "○";
    r.querySelector(".mat-quick095").prepend(indicator);
    function select(e) {
      if (e?.shiftKey && lastMat096) {
        let a = rows.findIndex((v) => v.dataset.material === lastMat096),
          b = rows.indexOf(r);
        if (a >= 0)
          for (let j = Math.min(a, b); j <= Math.max(a, b); j++)
            selectedMaterials.add(rows[j].dataset.material);
        else selectedMaterials.add(n);
      } else if (selectedMaterials.has(n)) selectedMaterials.delete(n);
      else selectedMaterials.add(n);
      lastMat096 = n;
      for (let row of rows) {
        let on = selectedMaterials.has(row.dataset.material);
        row.classList.toggle("picked", on);
        row.setAttribute("aria-checked", String(on));
        row.querySelector(".mat-check096").textContent = on ? "✓" : "○";
        row.querySelector("input").checked = on;
      }
      updateMatSelected();
    }
    r.onclick = (e) => {
      if (!e.target.closest("button,input")) select(e);
    };
    r.onkeydown = (e) => {
      if ((e.key === " " || e.key === "Enter") && e.target === r) {
        e.preventDefault();
        select(e);
      }
    };
    r.oncontextmenu = (e) => {
      if (!selectedMaterials.has(n)) {
        selectedMaterials.add(n);
        for (let row of rows) {
          let on = selectedMaterials.has(row.dataset.material);
          row.classList.toggle("picked", on);
          row.setAttribute("aria-checked", String(on));
          row.querySelector(".mat-check096").textContent = on ? "✓" : "○";
        }
        updateMatSelected();
      }
      showMenu093(e, r, label(n), [
        opt093("Ocultar / mostrar", "eye", () => {
          if (hidden.has(n)) hidden.delete(n);
          else hidden.add(n);
          renderMaterials();
          rebuild();
        }),
        opt093("Aislar selección", "exterior", () => $("matOnly").click()),
        opt093("Reemplazar", "edit", () => materialScope096("replace")),
        opt093(
          "Eliminar por capas",
          "erase",
          () => materialScope096("delete", true),
          { danger: true },
        ),
        opt093("Eliminar…", "erase", () => materialScope096("delete"), {
          danger: true,
        }),
      ]);
    };
  }
};
// Language: only English and Español are built-in choices; custom JSON installs locally.
languageDialog095 = function () {
  let e = $("settingsBody09");
  e.innerHTML = `<div class="language095"><h3>Idioma de Minecraft</h3><p>Los nombres cambian; los identificadores y archivos permanecen iguales.</p><div class="language-list095">${Object.entries(
    languageNames095,
  )
    .map(
      ([k, n]) =>
        `<button data-lang095="${esc(k)}" class="${resourceLang095 === k ? "active" : ""}"><strong>${esc(n)}</strong><small>${languages095[k] ? "Disponible sin conexión" : "Descargable"}</small></button>`,
    )
    .join(
      "",
    )}</div><div id="languageStatus095" role="status"></div><details><summary>Importar otro idioma (.json)</summary><label class="field">Nombre visible (opcional)<input id="customLangName096" placeholder="Idioma personalizado"></label><label><input type="checkbox" id="importSpanish096"> Instalar como Español</label><input id="importLangFile095" type="file" accept=".json,application/json"></details><a href="https://mcasset.cloud/26.4/assets/minecraft/lang" target="_blank" rel="noopener noreferrer">Archivos de idioma de Minecraft 26.4</a><div class="language-preview095"><strong>${esc(label("minecraft:lever"))}</strong><small>${esc(label("minecraft:quartz_block"))} · ${esc(label("minecraft:dark_oak_planks"))}</small></div></div>`;
  e.querySelectorAll("[data-lang095]").forEach(
    (b) =>
      (b.onclick = async () => {
        let k = b.dataset.lang095;
        if (setLanguage095(k)) {
          languageDialog095();
          return;
        }
        let status = $("languageStatus095");
        if (k !== "es_es") {
          status.textContent = "Importa el archivo de idioma nuevamente.";
          return;
        }
        status.textContent = "Descargando Español…";
        b.disabled = true;
        try {
          let res = await fetch(
            "https://raw.githubusercontent.com/InventivetalentDev/minecraft-assets/26.4/assets/minecraft/lang/es_es.json",
            { signal: AbortSignal.timeout(15000) },
          );
          if (!res.ok) throw Error("HTTP " + res.status);
          storeLanguage095(k, await res.json());
          if (status.isConnected) languageDialog095();
        } catch (err) {
          if (status.isConnected)
            status.textContent =
              "No se pudo descargar. Importa es_es.json y marca «Instalar como Español».";
        } finally {
          b.disabled = false;
        }
      }),
  );
  $("importLangFile095").onchange = async (ev) => {
    let f = ev.target.files[0];
    if (!f) return;
    let status = $("languageStatus095");
    try {
      if (f.size > 4000000) throw Error("Archivo demasiado grande");
      let data = JSON.parse(await f.text()),
        spanish =
          $("importSpanish096").checked || /^es_es\.json$/i.test(f.name),
        name =
          $("customLangName096").value.trim() ||
          f.name.replace(/\.json$/i, "") ||
          "Idioma personalizado",
        key = spanish ? "es_es" : "custom_" + uid();
      storeLanguage095(key, data);
      if (!spanish) {
        languageNames095[key] = name.slice(0, 60);
        writePref09(
          "imagi.customLang096",
          Object.fromEntries(
            Object.entries(languageNames095).filter(([k]) =>
              k.startsWith("custom_"),
            ),
          ),
        );
      }
      languageDialog095();
      notice("Idioma guardado");
    } catch (e) {
      status.textContent = e.message;
    }
  };
};
// Guide marks only reference current layer; no history, block data or export mutation.
let guideMarks096 = new Set(),
  guideMarkKey096 = null,
  markGesture096 = null,
  markTimer096 = 0,
  dirtyMarks096 = new Set();
const markBar096 = document.createElement("div");
markBar096.id = "guideMarks096";
markBar096.innerHTML =
  '<strong id="guideMarkCount096">0 remarcados</strong><small>Ctrl + clic o arrastra para marcar</small><button id="guideClear096">Limpiar marcas</button>';
$("guideControls").append(markBar096);
function guideKey096() {
  return mode === "guide" && world
    ? `${project?.id}:${project?.active}:${guideBuilding09?.id || ""}:${layer}`
    : null;
}
function syncGuideMarks096() {
  let key = guideKey096();
  if (key !== guideMarkKey096) {
    guideMarkKey096 = key;
    guideMarks096.clear();
    View100.guideMaterials.clear();
    if (typeof reloadDone100 === "function") reloadDone100();
    dirtyMarks096.clear();
    markGesture096 = null;
  }
  updateGuideCount096();
}
function updateGuideCount096() {
  $("guideMarkCount096").textContent = fmt(guideMarks096.size) + " remarcados";
  $("guideClear096").disabled = !guideMarks096.size;
  if ($("done100")) $("done100").disabled = !guideMarks096.size;
}
function flushMarks096() {
  markTimer096 = 0;
  if (world && mode === "guide" && dirtyMarks096.size)
    dirtySelection08(dirtyMarks096);
  dirtyMarks096.clear();
  redraw = true;
}
function markDirty096(i) {
  dirtyMarks096.add(i);
  if (!markTimer096) markTimer096 = setTimeout(flushMarks096, 35);
  updateGuideCount096();
}
function clearMarks096() {
  for (let i of guideMarks096) dirtyMarks096.add(i);
  guideMarks096.clear();
  updateGuideCount096();
  flushMarks096();
}
$("guideClear096").onclick = clearMarks096;
const refresh096base = refresh;
refresh = function () {
  refresh096base();
  syncGuideMarks096();
};
const markDown096 = canvas.onpointerdown,
  markMove096 = canvas.onpointermove,
  markUp096 = canvas.onpointerup,
  markCancel096 = canvas.onpointercancel,
  markContext096 = canvas.oncontextmenu;
function markAt096(e) {
  let h = pick(e, null, true)?.hit;
  if (!h || h[1] !== layer) return;
  let i = index(...h);
  if (i < 0 || markGesture096.visited.has(i)) return;
  markGesture096.visited.add(i);
  if (markGesture096.add === null) markGesture096.add = !guideMarks096.has(i);
  if (markGesture096.add) guideMarks096.add(i);
  else guideMarks096.delete(i);
  markDirty096(i);
}
canvas.onpointerdown = (e) => {
  if (
    mode === "guide" &&
    world &&
    !contemplation094 &&
    e.ctrlKey &&
    e.button === 0
  ) {
    e.preventDefault();
    e.stopPropagation();
    canvas.focus();
    try {
      canvas.setPointerCapture(e.pointerId);
    } catch {}
    drag = null;
    syncGuideMarks096();
    markGesture096 = {
      visited: new Set(),
      add: null,
      last: [e.clientX, e.clientY],
    };
    markAt096(e);
    return;
  }
  markDown096(e);
};
canvas.onpointermove = (e) => {
  if (markGesture096) {
    let [x, y] = markGesture096.last,
      n = Math.min(
        100,
        Math.max(1, Math.ceil(Math.hypot(e.clientX - x, e.clientY - y) / 4)),
      );
    for (let j = 1; j <= n; j++)
      markAt096({
        clientX: x + ((e.clientX - x) * j) / n,
        clientY: y + ((e.clientY - y) * j) / n,
      });
    markGesture096.last = [e.clientX, e.clientY];
    return;
  }
  markMove096(e);
};
canvas.onpointerup = (e) => {
  if (markGesture096) {
    markAt096(e);
    markGesture096 = null;
    flushMarks096();
    return;
  }
  markUp096(e);
};
canvas.onpointercancel = (e) => {
  if (markGesture096) {
    markGesture096 = null;
    flushMarks096();
    return;
  }
  markCancel096(e);
};
canvas.addEventListener("lostpointercapture", () => {
  if (markGesture096) {
    markGesture096 = null;
    flushMarks096();
  }
});
canvas.oncontextmenu = (e) => {
  if (mode === "guide" && world && !contemplation094) {
    e.preventDefault();
    if (drag?.pan) return;
    showMenu093(e, canvas, "Remarcación", [
      opt093("Limpiar marcas", "erase", clearMarks096),
      opt093(
        renderStyle094 === 3 ? "Modo natural" : "Modo construcción",
        "generator",
        () => {
          renderSelect094.value = renderStyle094 === 3 ? "1" : "3";
          renderSelect094.onchange();
        },
      ),
      opt093("Configurar resaltado", "edit", () =>
        settingsDialog09("appearance"),
      ),
    ]);
    return;
  }
  markContext096(e);
};
const guideRebuild096 = rebuild;
rebuild = function () {
  syncGuideMarks096();
  return guideRebuild096();
};
const home096 = showHome;
showHome = function () {
  guideMarks096.clear();
  guideMarkKey096 = null;
  markGesture096 = null;
  home096();
};
// Basic design review: warnings are advisory, never modify blocks or reject an artistic choice.
function diagnose096(doc, w, changes = null) {
  let [W, H, D] = w.size,
    plane = W * D,
    out = [],
    count = 0,
    unsupported = 0,
    incomplete = 0,
    beds = 0,
    water = 0,
    passage = 0,
    stairs = 0,
    examples = [];
  const at = (x, y, z) =>
      x < 0 || x >= W || y < 0 || y >= H || z < 0 || z >= D
        ? null
        : w.palette[w.grid[x + W * z + plane * y]],
    solid = (s) => s && !isAir(s.Name),
    dirs = { north: [0, -1], south: [0, 1], east: [1, 0], west: [-1, 0] };
  const positions = changes
    ? changes.map(([x, y, z]) => x + W * z + plane * y)
    : w.grid.keys();
  for (const i of positions) {
    let st = w.palette[w.grid[i]];
    if (!solid(st)) continue;
    count++;
    let n = short(st.Name),
      p = st.Properties || {},
      x = i % W,
      y = Math.floor(i / plane),
      z = Math.floor(i / W) % D,
      below = at(x, y - 1, z),
      above = at(x, y + 1, z),
      bad = "";
    if (n.endsWith("_door") && !n.endsWith("trapdoor")) {
      let mate = p.half === "upper" ? below : above;
      if (
        mate?.Name !== st.Name ||
        mate.Properties?.half === (p.half || "lower") ||
        mate.Properties?.facing !== p.facing ||
        mate.Properties?.hinge !== p.hinge
      ) {
        incomplete++;
        bad = "Puerta sin mitad compatible";
      } else if (p.half === "lower" && dirs[p.facing]) {
        const [dx, dz] = dirs[p.facing];
        if (
          [1, -1].some((d) =>
            [0, 1].every((dy) => solid(at(x + d * dx, y + dy, z + d * dz))),
          )
        ) {
          passage++;
          bad = "Revisa el paso delante y detrás de la puerta";
        }
      }
    } else if (n.endsWith("_bed")) {
      const [dx, dz] = dirs[p.facing] || [0, 0],
        m = p.part === "head" ? -1 : 1,
        mate = at(x + dx * m, y, z + dz * m);
      if (
        !mate ||
        mate.Name !== st.Name ||
        mate.Properties?.facing !== p.facing ||
        mate.Properties?.part !== (m === 1 ? "head" : "foot")
      ) {
        beds++;
        bad = "Cama sin cabecera o pie compatible";
      }
    } else if (
      (n === "water" || n === "lava") &&
      (!p.level || p.level === "0") &&
      y > 0 &&
      !solid(below)
    ) {
      water++;
      bad = "Fuente de fluido sobre aire. Comprueba la caída";
    } else if (
      n.endsWith("_wall_banner") ||
      n.endsWith("wall_torch") ||
      n.endsWith("_wall_sign")
    ) {
      let d = dirs[p.facing];
      if (d && !solid(at(x - d[0], y, z - d[1]))) {
        unsupported++;
        bad = "Decoración sin apoyo detrás";
      }
    } else if (
      /(?:^|_)lantern$/.test(n) &&
      !n.includes("sea_") &&
      !solid(p.hanging === "true" ? above : below)
    ) {
      unsupported++;
      bad = "Farol sin apoyo";
    } else if (
      /(?:^|_)(sand|gravel|concrete_powder)$/.test(n) &&
      y > 0 &&
      !solid(below)
    ) {
      unsupported++;
      bad = "Bloque que cae sin apoyo";
    } else if (
      y > 0 &&
      /^(?:.*_)?(?:stone|bricks|planks|quartz_block|terracotta|concrete)$/.test(
        n,
      ) &&
      !solid(below) &&
      !solid(above) &&
      !Object.values(dirs).some(([dx, dz]) => solid(at(x + dx, y, z + dz)))
    ) {
      unsupported++;
      bad = "Bloque aislado sin vecinos";
    } else if (
      n.endsWith("_stairs") &&
      p.shape &&
      p.shape !== "straight" &&
      !Object.values(dirs).some(([dx, dz]) =>
        at(x + dx, y, z + dz)?.Name?.endsWith("_stairs"),
      )
    ) {
      stairs++;
      bad = "Escalera con forma de esquina sin escalera vecina";
    }
    if (bad && examples.length < 25)
      examples.push(`${bad} · ${st.Name} [${x},${y},${z}]`);
  }
  if (!count && !changes) out.push("El diseño final no contiene bloques.");
  if (beds) out.push(beds + " mitades de cama sin pareja compatible.");
  if (water) out.push(water + " fuentes de agua o lava con aire debajo.");
  if (passage) out.push(passage + " entradas posiblemente bloqueadas.");
  if (incomplete)
    out.push(`${incomplete} mitades de puerta posiblemente incompatibles.`);
  if (unsupported)
    out.push(`${unsupported} bloques con posible falta de soporte.`);
  if (stairs) out.push(`${stairs} escaleras de esquina sin vecino compatible.`);
  if (!out.length)
    out.push("No se detectaron problemas en las comprobaciones disponibles.");
  return { count, out, examples };
}
function aiReview096() {
  let raw = $("aiText")?.value || "",
    area = $("aiReview096");
  if (!area) return;
  area.hidden = false;
  area.replaceChildren();
  let add = (tag, text) => {
    let e = document.createElement(tag);
    e.textContent = text;
    area.append(e);
  };
  try {
    let doc = parseAIDesign(raw);
    if (doc.format !== "imagiplace-design")
      throw Error(
        "Para parches, usa Validar e importar: conserva la autorización y la revisión existente.",
      );
    let trace = {},
      w = compileAIDesign(doc, null, trace),
      result = diagnose096(doc, w);
    if (trace.overwritten) {
      result.out.push(
        `${trace.overwritten} colocaciones sobrescribieron escaleras u ornamentos; revisa si fue intencional.`,
      );
      result.examples.push(...trace.samples);
    }
    add(
      "strong",
      fmt(result.count) +
        " bloques · " +
        doc.operations.length +
        " operaciones",
    );
    for (let x of result.out) add("p", x);
    for (let x of result.examples) add("small", x);
    add(
      "small",
      "Advertencias heurísticas; no comprueban toda la física, estética ni orientación espacial.",
    );
    let b = document.createElement("button");
    b.textContent = "Copiar diagnóstico para mi IA";
    b.onclick = async () =>
      notice(
        (await copyText(
          "Revisa el diseño de ImagiPlace sin cambiar su objetivo. " +
            result.out.join("\n") +
            "\n" +
            result.examples.join("\n") +
            "\nDevuelve el JSON completo corregido.",
        ))
          ? "Diagnóstico copiado"
          : "Copia manualmente las advertencias",
      );
    area.append(b);
  } catch (e) {
    add("p", e.message);
    let b = document.createElement("button");
    b.textContent = "Copiar error para mi IA";
    b.onclick = () =>
      copyText(
        "Corrige el JSON de ImagiPlace: " +
          e.message +
          " Devuelve el archivo completo.",
      );
    area.append(b);
  }
}
const aiHub096base = aiHub093;
aiHub093 = function () {
  aiHub096base();
  let base = $("basicPreview093"),
    section = base?.closest("section");
  if (!section) return;
  section.querySelector("h3").textContent = "Crear desde cero";
  section.querySelector("p").textContent =
    "Instrucciones completas de construcción, coordenadas, estados y arquitectura.";
  $("basicManual093").textContent = "Manual de construcción + catálogo";
  let refs = document.createElement("section");
  refs.className = "ai-section093 ai-reference096";
  refs.innerHTML =
    '<h3>Biblioteca de referencia</h3><p>Diseños editables con técnicas de construcción. Descarga un JSON para adjuntarlo a tu IA o revísalo antes de importar.</p><div id="examples096"></div><button id="allExamples096">Descargar manual con ejemplos</button>';
  section.after(refs);
  for (let [i, d] of examples096.entries()) {
    let row = document.createElement("div");
    row.className = "example096";
    row.innerHTML = `<div><strong>${esc(d.name)}</strong><small>${d.size.join(" × ")} · ${d.operations.length} operaciones</small></div><button data-download>JSON</button><button data-review>Revisar</button>`;
    row.querySelector("[data-download]").onclick = () =>
      downloadBlob(
        "ImagiPlace_ejemplo_" + (i + 1) + ".json",
        JSON.stringify(d, null, 2),
        "application/json",
      );
    row.querySelector("[data-review]").onclick = () => {
      $("aiInput093").hidden = false;
      $("aiText").value = JSON.stringify(d, null, 2);
      if ($("aiTarget093")) $("aiTarget093").value = "new";
      aiReview096();
      $("aiInput093").scrollIntoView({ block: "nearest" });
    };
    $("examples096").append(row);
  }
  $("allExamples096").onclick = () =>
    downloadBlob(
      "ImagiPlace_manual_construccion_096.txt",
      AI_DOC +
        "\nEJEMPLOS COMPLETOS\n" +
        examples096.map((d) => JSON.stringify(d, null, 2)).join("\n\n") +
        "\nCATÁLOGO\n" +
        [...catalog].map(([n, p]) => n + " " + JSON.stringify(p)).join("\n"),
      "text/plain",
    );
  let b = document.createElement("button");
  b.textContent = "Diagnosticar diseño";
  b.onclick = aiReview096;
  $("aiValidate093").before(b);
  let area = document.createElement("div");
  area.className = "ai-review096";
  area.id = "aiReview096";
  area.hidden = true;
  $("aiError").after(area);
  $("aiText").addEventListener("input", () => (area.hidden = true));
};
for (let id of ["importAI", "learnAI", "aiContext", "correctAI092"])
  $(id).onclick = () => aiHub093();
$("settings09").onclick = () => settingsDialog09();

const drawPlan096base = drawPlan;
drawPlan = function () {
  drawPlan096base();
  if (!world || mode !== "guide" || !guideMarks096.size) return;
  let cv = $("plan"),
    c = cv.getContext("2d"),
    cell = cv.width / world.size[0];
  c.strokeStyle = guideColor096();
  c.lineWidth = Math.max(1, Math.min(3, cell * 0.16));
  for (let i of guideMarks096) {
    let [x, y, z] = coords(i);
    if (y === layer)
      c.strokeRect(
        x * cell + 1,
        z * cell + 1,
        Math.max(1, cell - 2),
        Math.max(1, cell - 2),
      );
  }
};
