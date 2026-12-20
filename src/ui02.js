// Floating workspace panels. Per-mode preferences are local and do not change project files.
const panelIds = [
  "activePanel",
  "catalogPanel",
  "layerControls",
  "materialsPanel",
  "planPane",
];
let panelPrefs = {};
try {
  panelPrefs = JSON.parse(localStorage.getItem("imagiplace.panels.v2") || "{}");
} catch {}
let clean = false,
  zPanel = 10;
function storePanels() {
  try {
    localStorage.setItem("imagiplace.panels.v2", JSON.stringify(panelPrefs));
  } catch {}
}
function getPref(id) {
  return ((panelPrefs[mode] ??= {})[id] ??= {});
}
function panelDefault(id) {
  let w = $("floatingPanels").clientWidth || innerWidth,
    h = $("floatingPanels").clientHeight || innerHeight;
  if (id === "planPane")
    return {
      x: Math.max(12, w - 322),
      y: Math.max(12, h - 290),
      open: mode === "guide",
      width: 300,
      height: 270,
    };
  if (mode === "guide" && id === "materialsPanel")
    return {
      x: 12,
      y: 12,
      open: true,
      width: 300,
      height: Math.min(340, Math.max(180, h - 24)),
    };
  return {
    x: mode === "guide" && id === "materialsPanel" ? 12 : Math.max(65, w - 322),
    y:
      id === "activePanel"
        ? 12
        : id === "catalogPanel"
          ? 175
          : id === "layerControls"
            ? 12
            : mode === "guide"
              ? 12
              : 12,
    open:
      mode === "edit"
        ? false
        : ["layerControls", "materialsPanel"].includes(id),
  };
}
function clampPanel(el) {
  let p = $("floatingPanels");
  if (el.offsetWidth > p.clientWidth)
    el.style.width = Math.max(1, p.clientWidth - 10) + "px";
  if (el.offsetHeight > p.clientHeight)
    el.style.height = Math.max(1, p.clientHeight - 10) + "px";
  let x = Math.max(
      0,
      Math.min(Math.max(0, p.clientWidth - el.offsetWidth), el.offsetLeft),
    ),
    y = Math.max(
      0,
      Math.min(
        Math.max(0, p.clientHeight - Math.min(el.offsetHeight, p.clientHeight)),
        el.offsetTop,
      ),
    );
  el.style.left = x + "px";
  el.style.top = y + "px";
  return { x, y };
}
function restorePanelMode() {
  if (!document.querySelector(".float-panel")) return;
  $("cleanView").classList.toggle("active", clean);
  document.querySelector(".tools").classList.toggle("clean-tools", clean);
  for (let id of panelIds) {
    let el = $(id),
      p = getPref(id),
      d = panelDefault(id),
      allowed =
        id === "planPane"
          ? mode === "guide"
          : mode === "edit" || !["activePanel", "catalogPanel"].includes(id);
    el.hidden = !allowed || clean || !(p.open ?? d.open);
    el.style.left = (p.x ?? d.x) + "px";
    el.style.top = (p.y ?? d.y) + "px";
    el.style.width = (p.width ?? d.width ?? 300) + "px";
    el.style.height =
      (p.height ?? d.height) ? (p.height ?? d.height) + "px" : "";
    el.classList.toggle("collapsed", !!p.collapsed);
    if (!el.hidden) clampPanel(el);
    let b = document.querySelector(`[data-panel="${id}"]`);
    b.classList.toggle("active", !el.hidden);
  }
}
for (let id of panelIds) {
  let el = $(id);
  el.classList.add("float-panel");
  let head = el.querySelector(".panel-heading"),
    title = document.createElement("span");
  title.className = "grip";
  title.textContent = "⠿";
  head.prepend(title);
  let buttons = document.createElement("span");
  buttons.className = "float-buttons";
  buttons.innerHTML =
    '<button title="Minimizar" aria-label="Minimizar">−</button><button title="Cerrar" aria-label="Cerrar">×</button>';
  head.append(buttons);
  buttons.children[0].onclick = () => {
    let p = getPref(id);
    p.collapsed = !p.collapsed;
    el.classList.toggle("collapsed", p.collapsed);
    Object.assign(p, clampPanel(el));
    storePanels();
  };
  buttons.children[1].onclick = () => {
    getPref(id).open = false;
    restorePanelMode();
    storePanels();
  };
  el.onpointerdown = () => (el.style.zIndex = ++zPanel);
  head.onpointerdown = (e) => {
    if (e.target.closest("button")) return;
    e.preventDefault();
    head.setPointerCapture(e.pointerId);
    let x = e.clientX - el.offsetLeft,
      y = e.clientY - el.offsetTop;
    head.onpointermove = (v) => {
      el.style.left = v.clientX - x + "px";
      el.style.top = v.clientY - y + "px";
      clampPanel(el);
    };
    head.onpointerup = head.onpointercancel = () => {
      head.onpointermove = null;
      Object.assign(getPref(id), clampPanel(el));
      storePanels();
    };
  };
  let handle = document.createElement("div");
  handle.className = "resize-panel";
  el.append(handle);
  handle.onpointerdown = (e) => {
    e.preventDefault();
    handle.setPointerCapture(e.pointerId);
    let x = e.clientX,
      y = e.clientY,
      w = el.offsetWidth,
      h = el.offsetHeight;
    handle.onpointermove = (v) => {
      el.style.width = Math.max(225, Math.min(640, w + v.clientX - x)) + "px";
      el.style.height =
        Math.max(
          110,
          Math.min($("floatingPanels").clientHeight, h + v.clientY - y),
        ) + "px";
      clampPanel(el);
      if (id === "planPane" && typeof sizePlan === "function") sizePlan();
    };
    handle.onpointerup = handle.onpointercancel = () => {
      handle.onpointermove = null;
      Object.assign(getPref(id), {
        width: el.offsetWidth,
        height: el.offsetHeight,
      });
      storePanels();
    };
  };
}
for (let b of document.querySelectorAll("[data-panel]"))
  b.onclick = () => {
    let id = b.dataset.panel,
      p = getPref(id);
    p.open = $(id).hidden;
    clean = false;
    restorePanelMode();
    storePanels();
  };
$("resetPanels").onclick = () => {
  panelPrefs[mode] = {};
  clean = false;
  restorePanelMode();
  storePanels();
};
$("cleanView").onclick = () => {
  clean = !clean;
  $("cleanView").classList.toggle("active", clean);
  restorePanelMode();
  document.querySelector(".tools").classList.toggle("clean-tools", clean);
  redraw = true;
};
window.addEventListener("resize", () => {
  if (!$("studio").hidden) restorePanelMode();
});
// Opening a geometry tool always makes its controls available.
const originalSetTool = setTool;
setTool = function (t) {
  originalSetTool(t);
  if (
    world &&
    mode === "edit" &&
    ["line", "fill", "eraseBox", "select"].includes(t)
  ) {
    getPref("activePanel").open = true;
    getPref("activePanel").collapsed = false;
    restorePanelMode();
  }
};

// Keep overlay origin aligned with wrapping view controls.
const syncOverlay04 = () => {
  let bar = document.querySelector(".viewbar"),
    h = bar.offsetHeight;
  $("floatingPanels").style.top = h + "px";
  document.querySelector(".tools").style.top = h + 10 + "px";
  document.querySelector(".tools").style.maxHeight = `calc(100% - ${h + 20}px)`;
  if (!$("studio").hidden) restorePanelMode();
};
new ResizeObserver(syncOverlay04).observe(document.querySelector(".viewbar"));
