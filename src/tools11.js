"use strict";
// Tools shared by the editor, guide and farm planner.
const boundsDefaults11 = { show: "selection", opacity: 78, width: 1.5 };
let bounds11 = { ...boundsDefaults11, ...readPref09("imagi.bounds11", {}) };
function displayBorder11() {
  return (
    bounds11.show === "always" ||
    (bounds11.show === "selection" &&
      !!(
        selection ||
        guideBounds09 ||
        (mode === "edit" &&
          (blockSelection08() ||
            ["select", "eraseBox"].includes(tool) ||
            ($("dialog").open && $("resizeApply09")?.isConnected) ||
            View100.cuts?.grid === world.grid))
      ))
  );
}
function borderSettings11() {
  const body = $("settingsBody09");
  body.innerHTML = `<h3>Delimitador del espacio</h3><p>Controla el marco de la capa y del volumen. La cuadrícula, la selección y los colores de apoyo se conservan.</p>
 <label class="field">Mostrar marco<select id="boxMode11"><option value="always">Siempre</option><option value="selection">Al seleccionar o ajustar límites</option><option value="off">Oculto</option></select></label>
 <div class="cols100"><label class="field">Opacidad <output id="op11"></output><input type="range" id="boxOpacity11" min="0" max="100"></label>
 <label class="field">Grosor <output id="px11"></output><input type="range" id="boxWidth11" min=".5" max="5" step=".5"></label></div>
 <div class="borderDemo11"><svg viewBox="0 0 300 85" width="100%" height="90"><path id="demo11" fill="none" stroke="var(--accent)" d="M26 34 205 8 274 45 96 71Z M26 43 205 17 274 54 96 80Z M26 43V34M205 8V17M274 45V54M96 71V80"/></svg></div>
 <button id="borderReset11">Restaurar valores</button>`;
  $("boxMode11").value = bounds11.show;
  $("boxOpacity11").value = bounds11.opacity;
  $("boxWidth11").value = bounds11.width;
  function update() {
    bounds11 = {
      show: $("boxMode11").value,
      opacity: +$("boxOpacity11").value,
      width: +$("boxWidth11").value,
    };
    $("op11").value = bounds11.opacity + " %";
    $("px11").value = bounds11.width + " px";
    $("demo11").style.opacity =
      bounds11.show === "off" ? 0 : bounds11.opacity / 100;
    $("demo11").style.strokeWidth = bounds11.width;
    writePref09("imagi.bounds11", bounds11);
    redraw = true;
  }
  for (const el of body.querySelectorAll("input,select")) el.oninput = update;
  $("borderReset11").onclick = () => {
    bounds11 = { ...boundsDefaults11 };
    borderSettings11();
  };
  update();
}
function icoBlock11(n) {
  const url = window.IMAGIPLACE_THUMBS095?.icons[n];
  return url
    ? `<img alt="" class="icoBlock11" src="${url}">`
    : '<span class="icoBlock11">◇</span>';
}
function blockName11(n) {
  return esc(label(n));
}
function catalogFields11(m, names) {
  const single = m === "individual",
    host = $("replaceFields05"),
    originals = [...world.counts.keys()].filter((n) => !isAir(n));
  let from = [...names][0] || originals[0] || "minecraft:stone",
    to = "minecraft:stone_bricks",
    side = "to",
    limit = 48;
  host.innerHTML = `<div class="blockPair11"><button id="orig11"></button><span>→</span><button id="dest11"></button></div>
 <input type="hidden" id="replaceFrom05">
 <div class="row"><input id="find11" class="grow" type="search" aria-label="Buscar material" placeholder="Nombre del bloque o ID"><select id="cat11" aria-label="Filtrar catálogo"><option value="all">Todo</option><option value="favorites">★ Favoritos</option><option value="recent">Recientes</option>${categories095
   .filter(([k]) => !["all", "favorites", "recent"].includes(k))
   .map(([k, n]) => `<option value="${k}">${esc(n)}</option>`)
   .join("")}</select></div>
 <div class="picker11" id="picks11"></div>
 <details><summary>ID opcional del destino</summary><input id="replaceTo05" class="wide" autocomplete="off"></details>
 <small id="loss11"></small>`;
  $("orig11").disabled = !single;
  $("replaceTo05").value = to;
  function pair() {
    $("replaceFrom05").value = from;
    let src = single ? [from] : [...names],
      qty = src.reduce((a, v) => a + (world.counts.get(v) || 0), 0);
    $("orig11").classList.toggle("chosen11", side === "from");
    $("dest11").classList.toggle("chosen11", side === "to");
    $("orig11").innerHTML =
      icoBlock11(from) +
      `<span><small>Origen · ${fmt(qty)} en el proyecto</small>${src.length > 1 ? src.length + " materiales" : blockName11(from)}</span>`;
    $("orig11").title = src.map(label).join(", ");
    $("dest11").innerHTML =
      icoBlock11(to) +
      `<span><small>Destino</small>${catalog.has(to) && !isAir(to) ? blockName11(to) : "Elige un bloque"}</span>`;
    $("dest11").title = to;
    $("loss11").textContent =
      single && from === to
        ? "Elige un destino distinto."
        : "Se conservan los estados compatibles. El recuento de la vista previa usa el alcance elegido.";
  }
  function list() {
    const q = $("find11").value,
      cat = $("cat11").value,
      area = $("picks11");
    let a = (side === "from" ? originals : [...catalog.keys()]).filter(
      (n) => !isAir(n) && matches095(n, q),
    );
    if (cat === "favorites") a = a.filter((n) => favorites095.has(n));
    else if (cat === "recent")
      a = [...new Set(recent09.map((v) => v.Name))].filter((n) =>
        a.includes(n),
      );
    else if (cat !== "all") a = a.filter((n) => family095(n) === cat);
    if (cat !== "recent")
      a.sort((x, y) =>
        side === "from"
          ? world.counts.get(y) - world.counts.get(x)
          : label(x).localeCompare(label(y)),
      );
    const saved = limit > 48 ? area.scrollTop : 0;
    area.innerHTML =
      a
        .slice(0, limit)
        .map(
          (n) =>
            `<button type="button" data-n="${esc(n)}" aria-pressed="${n === (side === "from" ? from : to)}" title="${esc(n)}">${icoBlock11(n)}<span>${blockName11(n)}</span>${side === "from" ? "<small>" + fmt(world.counts.get(n)) + "</small>" : ""}</button>`,
        )
        .join("") || "<small>Sin coincidencias</small>";
    if (a.length > limit)
      area.insertAdjacentHTML(
        "beforeend",
        '<button id="more11">Ver más</button>',
      );
    area.scrollTop = saved;
  }
  function tab(v) {
    side = v;
    limit = 48;
    $("find11").value = "";
    $("cat11").value = "all";
    pair();
    list();
    $("find11").focus();
  }
  $("orig11").onclick = () => tab("from");
  $("dest11").onclick = () => tab("to");
  $("find11").oninput = $("cat11").onchange = () => {
    limit = 48;
    list();
  };
  $("picks11").onclick = (e) => {
    if (e.target.id === "more11") {
      limit += 48;
      list();
      return;
    }
    const n = e.target.closest("[data-n]")?.dataset.n;
    if (!n) return;
    if (side === "from") {
      from = n;
      tab("to");
    } else {
      to = n;
      $("replaceTo05").value = to;
      pair();
      for (let b of $("picks11").querySelectorAll("[data-n]"))
        b.setAttribute("aria-pressed", b.dataset.n === to);
    }
  };
  $("replaceTo05").oninput = (e) => {
    to = e.target.value.trim();
    pair();
  };
  $("replaceTo05").onchange = (e) => {
    if (to && !to.includes(":")) to = e.target.value = "minecraft:" + to;
    pair();
    list();
  };
  pair();
  list();
}
function scopeExtras11() {
  const menu = $("scope05");
  menu.add(new Option("Capa Y " + layer, "layer"));
  buildings09().forEach((v, i) =>
    menu.add(new Option("Construcción · " + v.name, "building-" + i)),
  );
}
function scopeBounds11(s) {
  let lo = [0, 0, 0],
    hi = world.size.map((n) => n - 1),
    bounds = [lo, hi];
  if (s === "layer") lo[1] = hi[1] = layer;
  else {
    const b = buildings09()[+s.split("-")[1]];
    if (!b) throw Error("La construcción ha cambiado.");
    const cells = currentBuildingCells09(b);
    if (!cells.length)
      throw Error("Esta construcción ya no tiene bloques coincidentes.");
    bounds.only = new Set(cells.map((c) => c[0]));
    for (let k = 0; k < 3; k++) {
      lo[k] = world.size[k];
      hi[k] = 0;
    }
    for (let c of cells)
      for (let k = 0; k < 3; k++) {
        lo[k] = Math.min(lo[k], c[k + 1]);
        hi[k] = Math.max(hi[k], c[k + 1]);
      }
  }
  return bounds;
}
function stateLoss11(p) {
  const lost = new Set(),
    seen = new Set(),
    w = p.world;
  for (let i = 0; i < p.mask.length; i++)
    if (p.mask[i] && !seen.has(w.grid[i])) {
      const st = w.palette[w.grid[i]],
        target = catalog.get(p.mapping.get(st.Name));
      seen.add(w.grid[i]);
      for (const [k, v] of Object.entries(st.Properties || {}))
        if (!target?.[k]?.includes(v)) lost.add(k);
    }
  return [...lost];
}
// Optional inspection panels share pointer fallback, bounds and persisted geometry
// with 1.0. They never persist visibility across sessions.
function inspector11(id, title, w, h) {
  const el = document.createElement("section");
  el.id = id;
  el.hidden = true;
  el.className = "float-panel inspector11";
  el.innerHTML = `<div class="panel-heading"><span class="grip">⠿</span><strong>${title}</strong><span class="float-buttons"><button aria-label="Cerrar">×</button></span></div><div class="inside11"></div><span class="resize11"></span>`;
  $("floatingPanels").append(el);
  panelMin096[id] = [Math.min(282, w), 240];
  const head = el.firstChild,
    handle = el.lastChild;
  head.onpointerdown = (e) => startPanel096(e, el, head, false);
  handle.onpointerdown = (e) => startPanel096(e, el, handle, true);
  el.addEventListener("pointerdown", () => (el.style.zIndex = ++zPanel));
  el.open11 = () => {
    let pref = getPref(id);
    el.hidden = false;
    Object.assign(el.style, {
      left:
        (pref.x ??
          (mode === "edit"
            ? 100
            : id === "layerPanel11" && !$("farmPanel11")?.hidden
              ? $("farmPanel11").offsetLeft + $("farmPanel11").offsetWidth + 10
              : 18)) + "px",
      top: (pref.y ?? (mode === "guide" ? 85 : 20)) + "px",
      width: (pref.width ?? w) + "px",
      height: (pref.height ?? h) + "px",
      zIndex: ++zPanel,
    });
    clampPanel(el);
  };
  new ResizeObserver(() => {
    if (!el.hidden) clampPanel(el);
  }).observe($("floatingPanels"));
  return el;
}
const layerPanel11 = inspector11(
  "layerPanel11",
  "Materiales de la capa",
  345,
  405,
);
const layerBtn11 = document.createElement("button");
layerBtn11.id = "layerBtn11";
layerBtn11.textContent = "Materiales";
layerBtn11.title = "Consultar los bloques de esta capa";
$("nextLayer").after(layerBtn11);
layerPanel11.querySelector(".inside11").innerHTML =
  `<div class="row"><strong class="count11" id="numLayer11"></strong><small id="posLayer11"></small></div><div class="row"><button id="every11" class="active">Todos</button><button id="left11">Pendientes</button></div>
<input id="layerFind11" type="search" placeholder="Filtrar por material" aria-label="Filtrar materiales de capa">
<div id="layerList11"></div>`;
let remaining11 = false;
function closeLayer11() {
  layerPanel11.hidden = true;
  layerBtn11.classList.remove("active");
  layerBtn11.setAttribute("aria-expanded", "false");
}
layerBtn11.onclick = () => {
  if (!layerPanel11.hidden) return closeLayer11();
  layerPanel11.open11();
  layerBtn11.classList.add("active");
  layerBtn11.setAttribute("aria-expanded", "true");
  renderLayer11();
};
layerPanel11.querySelector("button").onclick = closeLayer11;
$("every11").onclick = () => {
  remaining11 = false;
  renderLayer11();
};
$("left11").onclick = () => {
  remaining11 = true;
  renderLayer11();
};
$("layerFind11").oninput = renderLayer11;
function renderLayer11() {
  if (layerPanel11.hidden) return;
  if (!world || mode !== "guide" || clean || contemplation094)
    return closeLayer11();
  let g = guideGrid09 || world.grid,
    area = world.size[0] * world.size[2],
    lo = area * layer;
  let data = new Map(layerMaterials100({ ...world, grid: g }, layer));
  if (remaining11) {
    if (project.progress.includes(layer)) data.clear();
    else
      for (const i of View100.guideBuilt)
        if (i >= lo && i < lo + area && g[i]) {
          let n = world.palette[g[i]].Name,
            c = data.get(n) || 0;
          if (c <= 1) data.delete(n);
          else data.set(n, c - 1);
        }
  }
  const q = $("layerFind11").value,
    items = [...data]
      .filter(([n]) => matches095(n, q))
      .sort((a, b) => b[1] - a[1]);
  $("numLayer11").textContent = fmt(items.reduce((a, [, n]) => a + n, 0));
  $("posLayer11").textContent =
    "bloques · Y " +
    layer +
    (world.min[1] ? " · mundo " + (world.min[1] + layer) : "");
  $("every11").classList.toggle("active", !remaining11);
  $("left11").classList.toggle("active", remaining11);
  $("layerList11").innerHTML =
    items
      .map(
        ([n, c]) =>
          `<div class="line11">${icoBlock11(n)}<span>${blockName11(n)}<small>${esc(stackLabel100(stackInfo095(n, c)))}</small></span><b>${matNumber095(c)}</b></div>`,
      )
      .join("") ||
    `<small>${q ? "Sin coincidencias" : remaining11 ? "Sin bloques pendientes" : "Esta capa está vacía"}</small>`;
}
