// 0.9.3 — unified contextual tools and AI hub. No storage schema changes.
const contextIcons093 = {
  ...icons092,
  visible:
    "M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6",
  region: icons092.select,
  exterior: icons092.generator,
  all: icons092.fill,
  surface: "M3 8l9-5 9 5-9 5-9-5zM3 8v3l9 5 9-5V8",
  edit: "M4 20h4L20 8l-4-4L4 16zM13 7l4 4",
  copy: "M8 8h12v12H8zM16 8V4H4v12h4",
  download: "M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4",
  link: "M10 7H7a5 5 0 0 0 0 10h3m4-10h3a5 5 0 0 1 0 10h-3M8 12h8",
  pin: "M8 3h8m-7 0v7l-4 4v2h14v-2l-4-4V3M12 16v5",
  more: "M5 12h.1m6.9 0h.1m6.9 0h.1",
  guide: "M5 4h14v16H5zM8 8h8M8 12h8M8 16h5",
  back: "M14 5l-7 7 7 7M7 12h13",
  settings: "M4 7h16M4 12h16M4 17h16M8 5v4M16 10v4M10 15v4",
};
function icon093(k) {
  return svg092(contextIcons093[k] || icons092.generator);
}
const opt093 = (label, icon, run, extra = {}) => ({
  label,
  icon,
  run,
  ...extra,
});
let menu093 = null,
  anchor093 = null;
function closeMenu093(restore = false) {
  if (!menu093) return;
  let a = anchor093;
  try {
    if (menu093.matches(":popover-open")) menu093.hidePopover();
  } catch {}
  menu093.remove();
  menu093 = null;
  anchor093 = null;
  if (a) {
    a.setAttribute("aria-expanded", "false");
    if (restore && a.isConnected) a.focus({ preventScroll: true });
  }
}
function showMenu093(
  e,
  anchor,
  title,
  options,
  radial = false,
  selectionMenu = false,
) {
  e?.preventDefault();
  e?.stopPropagation();
  if (menu093 && anchor === anchor093) {
    closeMenu093(true);
    return;
  }
  closeMenu093();
  $("orientation").hidden = true;
  anchor093 = anchor;
  let m = document.createElement("div");
  m.id = "contextMenu093";
  m.className = "context-menu093" + (radial ? " radial093" : "");
  if (selectionMenu) m.classList.add("selection-menu121");
  m.dataset.count = options.length;
  m.setAttribute("role", "menu");
  m.setAttribute("aria-label", title);
  let head = document.createElement("div");
  head.className = "context-title093";
  head.textContent = title;
  m.append(head);
  let grid = document.createElement("div");
  grid.className = "context-grid093";
  m.append(grid);
  for (let o of options) {
    let b = document.createElement("button");
    b.type = "button";
    b.setAttribute("role", "menuitem");
    b.disabled = !!o.disabled;
    b.className =
      (o.active ? "active " : "") + (o.danger ? "danger-button" : "");
    b.innerHTML = icon093(o.icon) + `<span>${esc(o.label)}</span>`;
    if (o.active) b.setAttribute("aria-current", "true");
    b.onclick = () => {
      closeMenu093();
      o.run();
    };
    grid.append(b);
  }
  let foot = document.createElement("small");
  foot.textContent = "Esc · Cerrar";
  m.append(foot);
  let host = $("dialog").open ? $("dialog") : document.body;
  host.append(m);
  menu093 = m;
  anchor.setAttribute("aria-expanded", "true");
  let native = false;
  if (typeof m.showPopover === "function") {
    try {
      m.setAttribute("popover", "manual");
      m.showPopover();
      native = true;
    } catch {
      m.removeAttribute("popover");
    }
  }
  let ar = anchor.getBoundingClientRect(),
    x = e?.clientX || ar.right + 8,
    y = e?.clientY || ar.top;
  if (anchor.closest(".tools")) {
    x = ar.right + 12;
    y = ar.top - 12;
  }
  let mr = { width: m.offsetWidth, height: m.offsetHeight },
    vw = document.documentElement.clientWidth,
    vh = window.innerHeight;
  if (x + mr.width > vw - 8) x = Math.max(8, x - mr.width - 8);
  if (y + mr.height > vh - 8) y = Math.max(8, vh - mr.height - 8);
  x = Math.max(8, Math.min(x, vw - mr.width - 8));
  y = Math.max(8, Math.min(y, vh - mr.height - 8));
  if (!native && host !== document.body) {
    let r = host.getBoundingClientRect();
    x -= r.left;
    y -= r.top;
  }
  m.style.left = x + "px";
  m.style.top = y + "px";
  let first = grid.querySelector("button:not(:disabled)");
  first?.focus({ preventScroll: true });
  m.onkeydown = (ev) => {
    let bs = [...grid.querySelectorAll("button:not(:disabled)")],
      i = bs.indexOf(document.activeElement);
    if (
      [
        "ArrowDown",
        "ArrowRight",
        "ArrowUp",
        "ArrowLeft",
        "Home",
        "End",
      ].includes(ev.key) &&
      bs.length
    ) {
      ev.preventDefault();
      ev.stopPropagation();
      bs[
        ev.key === "Home"
          ? 0
          : ev.key === "End"
            ? bs.length - 1
            : (i +
                (ev.key === "ArrowDown" || ev.key === "ArrowRight" ? 1 : -1) +
                bs.length) %
              bs.length
      ].focus();
    }
  };
}
document.addEventListener(
  "pointerdown",
  (e) => {
    if (
      menu093 &&
      !menu093.contains(e.target) &&
      (!anchor093?.contains(e.target) ||
        (anchor093 === canvas && e.button !== 2))
    )
      closeMenu093();
  },
  true,
);
document.addEventListener(
  "keydown",
  (e) => {
    if (menu093 && e.key === "Escape") {
      e.preventDefault();
      e.stopImmediatePropagation();
      closeMenu093(true);
    }
  },
  true,
);
window.addEventListener("resize", () => closeMenu093());
$("dialog").addEventListener("close", () => closeMenu093());
function bindMenu093(b, title, options, radial = false) {
  b.classList.add("has-options093");
  b.setAttribute("aria-haspopup", "menu");
  b.setAttribute("aria-expanded", "false");
  b.oncontextmenu = (e) =>
    showMenu093(
      e,
      b,
      typeof title === "function" ? title() : title,
      options(),
      radial,
    );
  b.addEventListener("keydown", (e) => {
    if (e.key === "ContextMenu" || (e.shiftKey && e.key === "F10")) {
      showMenu093(
        e,
        b,
        typeof title === "function" ? title() : title,
        options(),
        radial,
      );
    }
  });
}
// Existing buttons stay in the DOM for remapped shortcuts. Group their visible representatives.
const place093 = document.querySelector('.tools [data-tool="place"]'),
  erase093 = document.querySelector('.tools [data-tool="erase"]'),
  select093 = document.querySelector('.tools [data-tool="select"]');
for (let k of ["line", "fill", "eraseBox"])
  document
    .querySelector(`.tools [data-tool="${k}"]`)
    .classList.add("grouped-hidden093");
$("mapSelect06").classList.add("grouped-hidden093");
$("selectMode08").classList.add("grouped-hidden093");
$("correctAI092").classList.add("grouped-hidden093");
let lastPlace093 = "place",
  lastErase093 = "erase",
  lastSelection093 = modeSelect08.value;
const selectionNames093 = {
  visible: "Visibles",
  region: "Región",
  exterior: "Exterior",
  all: "Todos",
};
function setSelection093(k) {
  if (mode !== "edit") return;
  if (modeSelect08.value !== k) {
    modeSelect08.value = k;
    modeSelect08.onchange();
  }
  setTool("select");
}
function surface093() {
  dimensionDialog("fill");
  $("dialogTitle").textContent = "Construir superficie";
  $("dialogBody").querySelector("p").textContent =
    "Define una superficie de un bloque de grosor (al menos un eje debe medir 1). Después elige su origen en el visor.";
  let original = $("dimApply").onclick;
  $("dimApply").onclick = () => {
    if (!readDims().includes(1))
      return notice("Una superficie necesita un eje de grosor 1", true);
    original();
  };
}
const syncTool093 = () => {
  place093.classList.toggle("active", ["place", "line", "fill"].includes(tool));
  erase093.classList.toggle("active", ["erase", "eraseBox"].includes(tool));
  select093.classList.toggle("active", tool === "select");
  for (let [b, k, n] of [
    [
      place093,
      lastPlace093,
      { place: "Bloque", line: "Línea", fill: "Volumen / relleno" }[
        lastPlace093
      ],
    ],
    [
      erase093,
      lastErase093,
      lastErase093 === "erase" ? "Borrador" : "Borrar área",
    ],
    [
      select093,
      modeSelect08.value,
      "Selección · " + selectionNames093[modeSelect08.value],
    ],
  ]) {
    let svg = b.querySelector("svg");
    if (svg) svg.outerHTML = icon093(k);
    let shortcut = controls09[k] || "";
    b.dataset.tip092 =
      n +
      (shortcut ? " · " + niceKey09(shortcut) : "") +
      " · Clic derecho: opciones";
    b.setAttribute("aria-label", n);
    b.title = b.dataset.tip092;
  }
  if (tool === "select")
    $("toolHint092").textContent =
      "Selección · " + selectionNames093[modeSelect08.value];
};
const setTool093base = setTool;
setTool = function (t) {
  if (["place", "line", "fill"].includes(t)) lastPlace093 = t;
  if (["erase", "eraseBox"].includes(t)) lastErase093 = t;
  setTool093base(t);
  if (t === "select") {
    $("toolOptions").querySelector("small").textContent =
      modeSelect08.value === "region"
        ? "Arrastra entre dos celdas. Usa A y B para ajustar la altura. Clic derecho para acciones."
        : "Arrastra para seleccionar. Clic derecho en Selección para cambiar el modo. Mayús suma y Ctrl + Mayús resta.";
    lastSelection093 = modeSelect08.value;
  }
  syncTool093();
};
place093.onclick = () => setTool(lastPlace093);
erase093.onclick = () => setTool(lastErase093);
select093.onclick = () => setSelection093(lastSelection093);
bindMenu093(
  place093,
  "Construcción",
  () => [
    opt093("Bloque", "place", () => setTool("place"), {
      active: tool === "place",
    }),
    opt093("Línea", "line", () => setTool("line"), { active: tool === "line" }),
    opt093("Superficie", "surface", surface093),
    opt093("Volumen", "fill", () => setTool("fill"), {
      active: tool === "fill",
    }),
  ],
  true,
);
bindMenu093(
  erase093,
  "Borrador",
  () => [
    opt093("Individual", "erase", () => setTool("erase"), {
      active: tool === "erase",
    }),
    opt093("Por área", "eraseBox", () => setTool("eraseBox"), {
      active: tool === "eraseBox",
    }),
  ],
  true,
);
bindMenu093(
  select093,
  "Selección",
  () => [
    ...Object.entries(selectionNames093).map(([k, n]) =>
      opt093(n, k, () => setSelection093(k), {
        active: modeSelect08.value === k,
      }),
    ),
    opt093("Marcadores A y B", "pin", () => markerAction12()),
    opt093("Desde mapa", "mapSelect06", openMap06),
  ],
  true,
);
const changeSelect093 = modeSelect08.onchange;
modeSelect08.onchange = function (...a) {
  changeSelect093.apply(this, a);
  lastSelection093 = this.value;
  syncTool093();
};
const gen093 = $("generator").onclick;
bindMenu093($("generator"), "Figuras", () =>
  [
    ["box", "Cubo"],
    ["circle", "Círculo"],
    ["ring", "Anillo"],
    ["cylinder", "Cilindro"],
    ["sphere", "Esfera"],
    ["dome", "Cúpula"],
    ["pyramid", "Pirámide"],
    ["arch", "Arco"],
  ].map(([k, n]) =>
    opt093(n, k === "box" ? "generator" : "surface", () => {
      gen093();
      $("dialogBody").querySelector(`[data-shape09="${k}"]`)?.click();
    }),
  ),
);
function archSection093(id) {
  $("architect09").click();
  let el = $(id);
  if (el) {
    el.scrollIntoView({ block: "center" });
    el.focus({ preventScroll: true });
  }
}
function archAction093(id) {
  $("architect09").click();
  $(id)?.click();
}
bindMenu093($("architect09"), "Transformar", () => [
  opt093("Simetría", "exterior", () => archSection093("mirror090")),
  opt093("Repetición lineal", "line", () => archSection093("repeat09")),
  opt093(
    "Repetición circular",
    "generator",
    () => archAction093("circular09"),
    { disabled: !selection && !blockSelection08() },
  ),
  opt093("Girar selección", "move", () => archAction093("rotatePiece09"), {
    disabled: !selection && !blockSelection08(),
  }),
  opt093("Reflejar X", "surface", () => archAction093("mirrorX09"), {
    disabled: !selection && !blockSelection08(),
  }),
  opt093("Reflejar Z", "surface", () => archAction093("mirrorZ09"), {
    disabled: !selection && !blockSelection08(),
  }),
  opt093("Ampliar espacio", "all", () => expandPanel12()),
  opt093("Dimensiones", "settings", resizeDialog09),
  opt093("Comparar variantes", "guide", compareDialog09),
]);
const piecesOptions093 = () => [
  opt093("Biblioteca de piezas", "piecesBtn", () => $("piecesBtn").click()),
  opt093(
    "Extraer selección",
    "select",
    () => {
      $("piecesBtn").click();
      let b = $("dialogBody").querySelector('button[id*="extract" i]');
      if (b && !b.disabled) b.click();
    },
    { disabled: !selection && !blockSelection08() },
  ),
];
bindMenu093($("piecesBtn"), "Piezas", piecesOptions093);
// Keep familiar right-click on the canvas unchanged. Context menus above are tool-specific.
const tip093base = keyTooltips09;
keyTooltips09 = function () {
  tip093base();
  syncTool093();
  for (let b of document.querySelectorAll(".tools .has-options093"))
    if (![place093, erase093, select093].includes(b)) {
      b.dataset.tip092 =
        (b.title || b.getAttribute("aria-label") || "Opciones").replace(
          / · Clic derecho: opciones/g,
          "",
        ) + " · Clic derecho: opciones";
    }
};
// Project cards use a single visible overflow affordance in addition to context click.
async function exportCard093(m) {
  let p = await dbGet("project:" + m.id);
  if (!p) throw Error("Proyecto no encontrado");
  let payload = {
    ...p,
    original: p.original ? Array.from(p.original) : null,
    variants: p.variants.map((v) => ({ ...v, data: serial(v.data) })),
  };
  downloadBlob(
    p.name + ".imagiplace",
    JSON.stringify({
      format: "imagiplace-project",
      version: 1,
      project: payload,
    }),
    "application/json",
  );
}
async function duplicateCard093(m) {
  let p = await dbGet("project:" + m.id);
  if (!p) throw Error("Proyecto no encontrado");
  p = structuredClone(p);
  p.id = uid();
  p.name += " · copia";
  p.modified = Date.now();
  delete p.pieceWorkshop;
  for (let v of p.variants) {
    delete v.aiAuthorization;
    v.linkId091 = uid();
  }
  await dbSet("project:" + p.id, p);
  projects.push({
    id: p.id,
    name: p.name,
    modified: p.modified,
    size: p.variants[p.active].data.size.slice(),
    variants: p.variants.length,
    thumb: p.thumb,
  });
  await dbSet("projects", projects);
  renderHome();
  notice("Proyecto duplicado");
}
function overflow093(card, title, options, existing = null) {
  card.classList.add("card-context093");
  let b = existing || document.createElement("button");
  if (!existing) {
    b.type = "button";
    b.className = "card-more093";
    b.textContent = "⋯";
    b.title = "Más acciones";
    card.querySelector(".actions")?.append(b);
  } else b.classList.add("card-more093");
  b.setAttribute("aria-label", "Más acciones · " + title);
  bindMenu093(b, title, options);
  b.onclick = (e) => showMenu093(e, b, title, options());
  card.oncontextmenu = (e) => {
    if (e.target.closest("input,textarea")) return;
    showMenu093(e, b, title, options());
  };
}
const renderHome093base = renderHome;
renderHome = function () {
  renderHome093base();
  let list = projects
    .filter(
      (v) =>
        !v.pieceWorkshop &&
        v.name.toLowerCase().includes($("projectSearch").value.toLowerCase()),
    )
    .sort((a, b) => b.modified - a.modified);
  for (let [i, card] of [
    ...$("projects").querySelectorAll(".project-card"),
  ].entries()) {
    let m = list[i];
    if (!m) continue;
    let open = card.querySelector("[data-open]"),
      guide = card.querySelector("[data-guide]"),
      del = card.querySelector("[data-remove]"),
      rename = [...card.querySelectorAll(".actions button")].find(
        (b) => b.title === "Renombrar proyecto",
      );
    for (let b of [del, rename]) b?.classList.add("grouped-hidden093");
    overflow093(card, m.name, () => [
      opt093("Editar", "edit", () => open.click()),
      opt093("Paso a paso", "guide", () => guide.click()),
      opt093("Renombrar", "edit", () => rename?.click()),
      opt093("Duplicar", "copy", () =>
        busy("Duplicando proyecto…", () => duplicateCard093(m)),
      ),
      opt093("Exportar proyecto", "download", () =>
        busy("Exportando proyecto…", () => exportCard093(m)),
      ),
      opt093("Eliminar", "erase", () => del.click(), { danger: true }),
    ]);
  }
};
$("projectSearch").oninput = renderHome;
const workshopCard093base = workshopCard091;
workshopCard091 = function (p, inside) {
  let card = workshopCard093base(p, inside),
    edit = card.querySelector("[data-editpiece]"),
    insert = card.querySelector("[data-insertpiece]"),
    links = card.querySelector("[data-linkpiece]"),
    more = card.querySelector("[data-pieceopts]");
  links.classList.add("grouped-hidden093");
  overflow093(
    card,
    p.name,
    () => [
      opt093("Editar", "edit", () => edit.click()),
      ...(inside ? [opt093("Insertar", "place", () => insert.click())] : []),
      opt093("Vínculos", "link", () => links.click()),
      ...[
        ["Renombrar", "edit", "renamePiece091"],
        ["Duplicar", "copy", "duplicatePiece091"],
        ["Exportar .litematic", "download", "exportPiece091"],
        ["Eliminar", "erase", "deletePiece091"],
      ].map(([n, k, id]) =>
        opt093(
          n,
          k,
          () => {
            pieceOptions091(p);
            $(id).click();
          },
          { danger: id === "deletePiece091" },
        ),
      ),
    ],
    more,
  );
  return card;
};
// Pins are only a separate optional UI preference, never part of the project or backup schema.
let pins093 = readPref09("imagi.pins093", []);
if (!Array.isArray(pins093)) pins093 = [];
renderHotbar09 = function () {
  if (!assetReady) return;
  let e = $("hotbar09");
  e.replaceChildren();
  let visible = [
    ...pins093,
    ...recent09.filter(
      (s) => !pins093.some((p) => stateKey(p) === stateKey(s)),
    ),
  ].slice(0, 9);
  for (let s of visible) {
    let k = stateKey(s),
      isPinned = pins093.some((p) => stateKey(p) === k),
      b = document.createElement("button");
    b.title = label(s.Name) + (isPinned ? " · Fijado" : "");
    b.classList.toggle("active", !!activeBlock && stateKey(activeBlock) === k);
    b.classList.toggle("pinned093", isPinned);
    b.append(iconImg(s.Name));
    b.onclick = () => {
      activeBlock = structuredClone(s);
      if (tool !== "generator") setTool("place");
      renderActive();
      requestPreview();
    };
    bindMenu093(
      b,
      () => label(s.Name),
      () => [
        opt093("Usar bloque", "place", () => b.click()),
        opt093("Orientación", "settings", () => {
          b.click();
          orientationMenu();
        }),
        opt093(isPinned ? "Desfijar" : "Fijar", "pin", () => {
          if (!isPinned && pins093.length >= 8)
            return notice("Puedes fijar hasta ocho materiales", true);
          pins093 = isPinned
            ? pins093.filter((p) => stateKey(p) !== k)
            : [...pins093, structuredClone(s)];
          writePref09("imagi.pins093", pins093);
          renderHotbar09();
        }),
        opt093("Retirar de la barra", "erase", () => {
          pins093 = pins093.filter((p) => stateKey(p) !== k);
          recent09 = recent09.filter((p) => stateKey(p) !== k);
          writePref09("imagi.pins093", pins093);
          writePref09("imagi.recent09", recent09);
          renderHotbar09();
        }),
      ],
    );
    e.append(b);
  }
  let add = document.createElement("button");
  add.textContent = "＋";
  add.title = "Abrir catálogo";
  add.onclick = () =>
    document.querySelector('[data-panel="catalogPanel"]').click();
  e.append(add);
};
// All AI entry points open one hub. Existing validators and protected patch flow are reused.
function aiBack093() {
  let b = document.createElement("button");
  b.className = "ai-back093";
  b.type = "button";
  b.innerHTML = icon093("back") + " Volver a IA";
  b.onclick = () => aiHub093();
  $("dialogBody").prepend(b);
}
function aiHub093() {
  closeMenu093();
  let inside = !!world && !!project && !$("studio").hidden,
    canCorrect =
      inside &&
      !project.original &&
      !world.protected?.length &&
      !buildings09().length &&
      !recordingBuilding09;
  dialog(
    "Inteligencia artificial",
    `<div class="ai-hub093"><section class="ai-import093"><div class="ai-import-head093">${icon093("download")}<div><h3>Importar diseño</h3><p>Archivo JSON o código de tu IA.</p></div></div><div class="ai-import-actions093"><button id="aiOpen093" class="primary">${icon093("download")} Abrir archivo</button><button id="aiPaste093">${icon093("copy")} Pegar JSON</button></div><div id="aiInput093" hidden><label class="field" for="aiText">JSON del diseño</label><textarea id="aiText" spellcheck="false" placeholder="Pega el JSON completo…"></textarea>${inside ? `<label class="field">Destino<select id="aiTarget093"><option value="auto">Detectar automáticamente</option><option value="new">Proyecto nuevo</option><option value="correction" ${canCorrect ? "" : "disabled"}>Nueva variante del proyecto actual</option><option value="patch">Modificar zona autorizada</option></select></label>` : ""}<div id="aiError" class="ai-error" role="alert" hidden></div><div class="row ai-submit093"><button class="primary" id="aiValidate093">Validar e importar</button></div></div></section><section class="ai-section093"><div class="ai-section-head093">${icon093("generator")}<div><h3>Diseño básico</h3><p>Crear construcciones desde cero.</p></div></div><div class="row"><button id="basicCopy093">${icon093("copy")} Copiar instrucciones</button><button id="basicManual093">${icon093("guide")} Manual básico</button></div><details><summary>Ver instrucciones básicas</summary><pre id="basicPreview093"></pre></details></section><section class="ai-section093"><div class="ai-section-head093">${icon093("exterior")}<div><h3>Diseño avanzado</h3><p>Analizar y modificar construcciones existentes.</p></div></div><div class="row"><button id="advancedCopy093">${icon093("copy")} Copiar instrucciones</button><button id="advancedManual093">${icon093("guide")} Manual avanzado</button></div><details><summary>Ver instrucciones avanzadas</summary><pre id="advancedPreview093"></pre></details>${inside ? `<div class="row ai-context-actions093"><button id="exportContext093">${icon093("download")} Exportar contexto</button><button id="patchShortcut093">Importar modificación</button>${canCorrect ? '<button id="correctShortcut093">Corregir diseño</button>' : ""}</div><small>Proyecto: ${esc(project.name)} · ${esc(project.variants[project.active].name)}</small>` : "<small>Abre un proyecto o pieza para exportar su contexto o corregirla.</small>"}</section></div>`,
  );
  $("basicPreview093").textContent = AI_DOC;
  $("advancedPreview093").textContent = ADVANCED09;
  function reveal(focus = true) {
    $("aiInput093").hidden = false;
    if (focus) $("aiText").focus();
  }
  $("aiText").oninput = () => {
    $("aiError").hidden = true;
  };
  $("aiOpen093").onclick = () => {
    reveal(false);
    $("fileAI").click();
  };
  $("aiPaste093").onclick = () => reveal();
  $("basicCopy093").onclick = async () =>
    notice(
      (await copyText(AI_DOC))
        ? "Instrucciones básicas copiadas"
        : "Selecciona las instrucciones y pulsa Ctrl+C",
    );
  $("advancedCopy093").onclick = async () =>
    notice(
      (await copyText(ADVANCED09))
        ? "Instrucciones avanzadas copiadas"
        : "Selecciona las instrucciones y pulsa Ctrl+C",
    );
  $("basicManual093").onclick = () =>
    downloadBlob(
      "ImagiPlace_manual_basico.txt",
      AI_DOC +
        "\nCATÁLOGO (estados detectados en recursos, no exhaustivos):\n" +
        [...catalog].map(([n, p]) => n + " " + JSON.stringify(p)).join("\n"),
      "text/plain",
    );
  $("advancedManual093").onclick = () =>
    downloadBlob(
      "ImagiPlace_manual_avanzado.txt",
      ADVANCED09 + "\n" + AI_DOC,
      "text/plain",
    );
  $("aiValidate093").onclick = () => {
    let raw = $("aiText").value,
      doc;
    try {
      doc = parseAIDesign(raw);
      if (!["imagiplace-design", "imagiplace-patch"].includes(doc?.format))
        throw Error(
          "Se esperaba imagiplace-design o imagiplace-patch. El contexto exportado no es un diseño.",
        );
      let dest = $("aiTarget093")?.value || "auto";
      if (dest === "auto") {
        if (doc.format === "imagiplace-patch") dest = "patch";
        else if (canCorrect) dest = "correction";
        else if (inside)
          throw Error(
            "Este mundo necesita un parche. Si quieres un diseño independiente, elige Proyecto nuevo.",
          );
        else dest = "new";
      }
      if (dest === "patch" && (!inside || doc.format !== "imagiplace-patch"))
        throw Error(
          "Abre el proyecto correspondiente y utiliza un imagiplace-patch.",
        );
      if (
        dest === "correction" &&
        (!canCorrect || doc.format !== "imagiplace-design")
      )
        throw Error("Este proyecto necesita un parche o un diseño nuevo.");
      if (dest === "new" && doc.format !== "imagiplace-design")
        throw Error("Un parche necesita su proyecto original.");
      if (dest === "correction") fullCorrection092();
      else aiImportDialog(dest === "patch");
      $("aiText").value = raw;
      aiBack093();
      $("aiApply").click();
    } catch (e) {
      if ($("aiError")) aiError(e);
      else notice(e.message, true);
    }
  };
  if (inside) {
    $("exportContext093").onclick = () => {
      aiContextDialog09();
      aiBack093();
    };
    $("patchShortcut093").onclick = () => {
      aiImportDialog(true);
      aiBack093();
    };
    if (canCorrect)
      $("correctShortcut093").onclick = () => {
        fullCorrection092();
        aiBack093();
      };
  }
}
$("fileAI").onchange = async (e) => {
  let f = e.target.files[0],
    field = $("aiText");
  e.target.value = "";
  if (!f || !field) return;
  try {
    let raw = await f.text();
    if (field !== $("aiText") || !$("dialog").open) return;
    field.value = raw;
    field.dispatchEvent(new Event("input"));
    if ($("aiError")) $("aiError").hidden = true;
    field.focus();
  } catch (err) {
    notice("No se pudo leer el archivo: " + err.message, true);
  }
};
$("importAI").onclick = aiHub093;
$("learnAI").onclick = aiHub093;
$("aiContext").onclick = aiHub093;
$("correctAI092").onclick = aiHub093;
$("aiContext").dataset.tip092 = "Inteligencia artificial";
$("aiContext").setAttribute("aria-label", "Inteligencia artificial");
bindMenu093($("aiContext"), "Inteligencia artificial", () => [
  opt093("Marcadores para IA", "pin", () => {
    const d = draft12();
    startMarkers12(
      d.points,
      (pts) => {
        if (!pts) return;
        d.points = pts;
        d.photo = false;
        d.allow = false;
        d.scope = "markers";
        hub100();
      },
      d.around ? d.margin : 0,
    );
  }),
  opt093("Preparar encargo", "download", () => hub100()),
  opt093("Contexto técnico", "settings", () => {
    aiContextDialog09();
    aiBack093();
  }),
  opt093("Importar modificación", "edit", () => {
    aiImportDialog(true);
  }),
]);
// Reuse the same contextual convention on the home import tile, preserving project-file import.
bindMenu093($("importSchematic"), "Importar", () => [
  opt093("Schematic", "download", () => $("fileSchem").click()),
  opt093("Proyecto ImagiPlace", "generator", () => $("importProject").click()),
]);
$("importProject").classList.add("grouped-hidden093");
$("importSchematic").querySelector("strong").textContent = "Importar";
$("importSchematic").onclick = (e) =>
  showMenu093(e, $("importSchematic"), "Importar", [
    opt093("Schematic", "download", () => $("fileSchem").click()),
    opt093("Proyecto ImagiPlace", "generator", () =>
      $("importProject").click(),
    ),
  ]);
// Prevent focus outlines from visually colliding with action rows on all legacy dialogs.
const dialog093base = dialog;
dialog = function (title, html) {
  closeMenu093();
  dialog093base(title, html);
  $("dialog").scrollTop = 0;
};
keyTooltips09();
renderHotbar09();
if (assetReady) renderHome();
