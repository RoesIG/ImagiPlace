// One active world / WebGL context. Inactive tabs retain view state, not meshes.
let tabSession = { order: [], states: {} },
  tabRuntime = new Map();
try {
  let saved = JSON.parse(localStorage.getItem("imagiplace.tabs.v1") || "null");
  if (Array.isArray(saved?.order) && saved.states) tabSession = saved;
} catch {}
function persistTabs() {
  try {
    localStorage.setItem("imagiplace.tabs.v1", JSON.stringify(tabSession));
  } catch {}
}
function rememberTab() {
  if (!project || !world) return;
  let id = project.id;
  tabSession.states[id] = {
    name: project.name,
    mode,
    layer,
    ortho,
    yaw,
    pitch,
    dist,
    target: [...target],
    view: $("viewPreset").value,
    low: +$("low").value,
    high: +$("high").value,
    hidden: [...hidden],
    materialScope,
    activeBlock: structuredClone(activeBlock),
    tool: ["place", "line", "fill", "erase", "eraseBox", "select"].includes(
      tool,
    )
      ? tool
      : "place",
    variant: project.active,
    planScale: typeof planScale === "number" ? planScale : 1,
    planScroll:
      typeof planScroll !== "undefined"
        ? [planScroll.scrollLeft, planScroll.scrollTop]
        : [0, 0],
  };
  tabRuntime.set(id, { history, redo });
  persistTabs();
}
function forgetTab(id) {
  tabSession.order = tabSession.order.filter((v) => v !== id);
  delete tabSession.states[id];
  tabRuntime.delete(id);
  persistTabs();
  renderTabs();
}
function renderTabs() {
  let n = $("projectTabs");
  n.replaceChildren();
  for (let id of tabSession.order) {
    let state = tabSession.states[id];
    if (!state) continue;
    let box = document.createElement("div");
    box.className =
      "project-tab" +
      (project?.id === id && !$("studio").hidden ? " selected" : "");
    box.draggable = true;
    let open = document.createElement("button");
    open.textContent = state.name;
    open.title = state.name;
    open.onclick = () => activateTab(id);
    let close = document.createElement("button");
    close.className = "tab-close";
    close.textContent = "×";
    close.title = "Cerrar pestaña (no elimina el proyecto)";
    close.onclick = () =>
      busy("Cerrando pestaña…", async () => {
        if (project?.id === id) {
          await saveCurrent();
          let i = tabSession.order.indexOf(id);
          forgetTab(id);
          let next = tabSession.order[Math.min(i, tabSession.order.length - 1)];
          project = null;
          world = null;
          showHome();
          if (next) await switchTab(next);
        } else forgetTab(id);
      });
    box.ondragstart = (e) => e.dataTransfer.setData("text/plain", id);
    box.ondragover = (e) => e.preventDefault();
    box.ondrop = (e) => {
      e.preventDefault();
      let from = e.dataTransfer.getData("text/plain");
      if (from === id || !tabSession.order.includes(from)) return;
      let order = tabSession.order.filter((v) => v !== from);
      order.splice(order.indexOf(id), 0, from);
      tabSession.order = order;
      persistTabs();
      renderTabs();
    };
    box.append(open, close);
    n.append(box);
  }
  let plus = document.createElement("button");
  plus.textContent = "＋";
  plus.className = "tab-add";
  plus.title = "Abrir otro proyecto desde la biblioteca";
  plus.onclick = () => busy("Guardando proyecto…", goHome);
  n.append(plus);
  let active = n.querySelector(".selected");
  if (active) {
    let a = active.getBoundingClientRect(),
      b = n.getBoundingClientRect();
    if (a.left < b.left) n.scrollLeft -= b.left - a.left;
    else if (a.right > b.right) n.scrollLeft += a.right - b.right;
  }
}
async function switchTab(id) {
  if (project?.id === id && !$("studio").hidden) return;
  let p = await dbGet("project:" + id);
  if (!p) {
    forgetTab(id);
    notice("El proyecto ya no existe", true);
    return;
  }
  await openProject(p, tabSession.states[id]?.mode || "edit", true);
}
function activateTab(id) {
  return busy("Abriendo proyecto…", () => switchTab(id));
}
const baseOpen03 = openProject;
openProject = async function (p, m, restore = false) {
  if (!p) throw Error("Proyecto no encontrado");
  let switching = project?.id !== p.id,
    prior = tabSession.states[p.id],
    runtime = tabRuntime.get(p.id);
  if (project && switching) {
    rememberTab();
    await saveCurrent();
  }
  if (switching) {
    planScale = 1;
    planScroll.scrollLeft = planScroll.scrollTop = 0;
    generated = null;
    selectedPiece = null;
    selection = null;
    hover = null;
    drag = null;
    clearChunks();
    clearPreview();
    captureThumb = false;
  }
  await baseOpen03(p, m || "edit");
  if (!tabSession.order.includes(p.id)) tabSession.order.push(p.id);
  if (switching && prior && prior.variant === project.active) {
    if (restore && prior.mode !== mode) setMode(prior.mode);
    layer = Math.max(0, Math.min(world.size[1] - 1, prior.layer || 0));
    yaw = prior.yaw;
    pitch = prior.pitch;
    dist = prior.dist;
    target = [...prior.target];
    ortho = !!prior.ortho;
    $("viewPreset").value = prior.view || "perspective";
    $("low").value = Math.min(world.size[1] - 1, prior.low ?? 0);
    $("high").value = Math.min(
      world.size[1] - 1,
      prior.high ?? world.size[1] - 1,
    );
    hidden = new Set(prior.hidden || []);
    materialScope = prior.materialScope || "layer";
    for (let [b, v] of [
      ["layerMaterials", "layer"],
      ["allMaterials", "all"],
      ["remainingMaterials", "remaining"],
    ])
      $(b).classList.toggle("active", materialScope === v);
    if (prior.activeBlock) activeBlock = prior.activeBlock;
    planScale = Math.max(0.5, Math.min(16, prior.planScale || 1));
    setTool(prior.tool || "place");
    if (runtime) {
      history = runtime.history;
      redo = runtime.redo;
    }
    refresh();
    renderCatalog();
    rebuild();
    sizePlan();
    if (prior.planScroll) {
      planScroll.scrollLeft = prior.planScroll[0];
      planScroll.scrollTop = prior.planScroll[1];
    }
    redraw = true;
    await saveCurrent();
  }
  rememberTab();
  renderTabs();
};
const baseHome03 = goHome;
goHome = async function () {
  rememberTab();
  await baseHome03();
  renderTabs();
};
$("brand").onclick = $("back").onclick = () =>
  busy("Guardando proyecto…", goHome);
const baseMode03 = setMode;
setMode = function (m) {
  baseMode03(m);
  if (project) {
    rememberTab();
    renderTabs();
  }
};
window.addEventListener("pagehide", rememberTab);
window.addEventListener("blur", rememberTab);
renderTabs();
// A small top-down plan with fit, zoom, scroll/pan and linked 3D focus.
let planScale = 1,
  planDrag = null;
const planScroll = $("planScroll"),
  planStage = $("planStage"),
  planCanvas = $("plan");
function sizePlan() {
  if (!world || mode !== "guide" || $("planPane").hidden) return;
  let aw = Math.max(30, planScroll.clientWidth - 12),
    ah = Math.max(30, planScroll.clientHeight - 12),
    fit = Math.min(aw / planCanvas.width, ah / planCanvas.height),
    w = Math.max(1, planCanvas.width * fit * planScale),
    h = Math.max(1, planCanvas.height * fit * planScale);
  planCanvas.style.width = w + "px";
  planCanvas.style.height = h + "px";
  planStage.style.width = Math.max(w + 12, planScroll.clientWidth) + "px";
  planStage.style.height = Math.max(h + 12, planScroll.clientHeight) + "px";
  $("planZoom").textContent = Math.round(planScale * 100) + "%";
}
function zoomPlan(
  f,
  x = planScroll.clientWidth / 2,
  y = planScroll.clientHeight / 2,
) {
  let oldW = planStage.offsetWidth || 1,
    oldH = planStage.offsetHeight || 1,
    px = (planScroll.scrollLeft + x) / oldW,
    py = (planScroll.scrollTop + y) / oldH;
  planScale = Math.max(0.5, Math.min(16, planScale * f));
  sizePlan();
  planScroll.scrollLeft = px * planStage.offsetWidth - x;
  planScroll.scrollTop = py * planStage.offsetHeight - y;
}
$("planMinus").onclick = () => zoomPlan(1 / 1.25);
$("planPlus").onclick = () => zoomPlan(1.25);
$("planFit").onclick = () => {
  planScale = 1;
  sizePlan();
  planScroll.scrollLeft = planScroll.scrollTop = 0;
};
planScroll.addEventListener(
  "wheel",
  (e) => {
    e.preventDefault();
    let r = planScroll.getBoundingClientRect();
    zoomPlan(
      e.deltaY < 0 ? 1.15 : 1 / 1.15,
      e.clientX - r.left,
      e.clientY - r.top,
    );
  },
  { passive: false },
);
planScroll.addEventListener("pointerdown", (e) => {
  if (e.button !== 0) return;
  planDrag = {
    x: e.clientX,
    y: e.clientY,
    sx: planScroll.scrollLeft,
    sy: planScroll.scrollTop,
    moved: false,
  };
  planScroll.setPointerCapture(e.pointerId);
});
planScroll.addEventListener("pointermove", (e) => {
  if (!planDrag) return;
  let dx = e.clientX - planDrag.x,
    dy = e.clientY - planDrag.y;
  if (Math.hypot(dx, dy) > 4) planDrag.moved = true;
  if (planDrag.moved) {
    planScroll.scrollLeft = planDrag.sx - dx;
    planScroll.scrollTop = planDrag.sy - dy;
  }
});
planScroll.addEventListener("pointerup", (e) => {
  if (planDrag && !planDrag.moved && world) {
    let r = planCanvas.getBoundingClientRect(),
      x = Math.floor(((e.clientX - r.left) / r.width) * world.size[0]),
      z = Math.floor(((e.clientY - r.top) / r.height) * world.size[2]);
    if (index(x, layer, z) >= 0) {
      target = [x + 0.5, layer + 0.5, z + 0.5];
      redraw = true;
      rememberTab();
    }
  }
  planDrag = null;
});
planScroll.addEventListener("pointercancel", () => (planDrag = null));
planScroll.addEventListener("keydown", (e) => {
  if (e.key === "+" || e.key === "=") {
    e.preventDefault();
    zoomPlan(1.25);
  } else if (e.key === "-") {
    e.preventDefault();
    zoomPlan(1 / 1.25);
  } else if (e.key === "0") {
    e.preventDefault();
    $("planFit").click();
  }
});
new ResizeObserver(sizePlan).observe(planScroll);
