// 0.6: exact top-down region selection, independent of camera, no edits before mass review.
let map06 = null;
function selectionPanel06() {
  const el = $("selection06");
  if (!el) return;
  el.hidden =
    !world ||
    mode !== "edit" ||
    !selection ||
    clean ||
    $("studio").hidden ||
    !!massPreview05;
  if (el.hidden) return;
  let [a, b] = selection;
  el.querySelector("strong").textContent = "Región seleccionada";
  el.querySelector(".sel-info06").textContent =
    `X ${a[0]}–${b[0]} · Y ${a[1]}–${b[1]} · Z ${a[2]}–${b[2]} · ${b.map((v, i) => v - a[i] + 1).join(" × ")}`;
}
const selPanel06 = document.createElement("section");
selPanel06.id = "selection06";
selPanel06.hidden = true;
selPanel06.innerHTML =
  '<strong>Región seleccionada</strong><small class="sel-info06"></small><div class="row"><button id="adjustSel06">Ajustar área</button><button id="focusSel06">Enfocar</button><button id="clearSel06">Deseleccionar</button></div><div class="row"><button id="deleteSel06" class="danger-button">Borrar región</button><button id="materialSel06">Filtrar materiales</button><button id="moreSel06">Más acciones</button></div>';
$("viewport").append(selPanel06);
$("adjustSel06").onclick = () => openMap06();
$("focusSel06").onclick = () => {
  if (!selection) return;
  target = selection[0].map((v, i) => (v + selection[1][i] + 1) / 2);
  dist = Math.max(
    4,
    Math.hypot(...selection[1].map((v, i) => v - selection[0][i] + 1)) * 1.05,
  );
  redraw = true;
  rememberCamera051();
};
$("clearSel06").onclick = () => {
  selection = null;
  first = null;
  selectionPanel06();
  redraw = true;
};
$("deleteSel06").onclick = () => {
  if (selection)
    scopeDialog05(
      "erase",
      null,
      selection.map((a) => a.slice()),
    );
};
$("materialSel06").onclick = () => {
  clean = false;
  getPref("materialsPanel").open = true;
  restorePanelMode();
  storePanels();
  $("materialsPanel").style.zIndex = ++zPanel;
  notice(
    "Marca materiales y pulsa Eliminar o Reemplazar. Alcance: Región seleccionada.",
  );
};
const oldSelection06 = selectionDialog;
selectionDialog = function () {
  selectionPanel06();
  notice("Región seleccionada. Usa el panel para revisar o editar.");
};
$("moreSel06").onclick = () => {
  if (selection) oldSelection06();
};
const oldDrawLines06 = drawLines;
drawLines = function () {
  oldDrawLines06();
  selectionPanel06();
};
function readMapBounds06() {
  const vals = ["x0", "y0", "z0", "x1", "y1", "z1"].map((k) => {
    let v = $("map06" + k).value;
    return v.trim() === "" ? NaN : Number(v);
  });
  return validBounds05(vals.slice(0, 3), vals.slice(3));
}
function mapFields06(bounds) {
  let [a, b] = bounds;
  return ["X", "Y", "Z"]
    .map(
      (k, i) =>
        `<label>Desde ${k}<input id="map06${k.toLowerCase()}0" type="number" min="0" max="${world.size[i] - 1}" value="${a[i]}"></label><label>Hasta ${k}<input id="map06${k.toLowerCase()}1" type="number" min="0" max="${world.size[i] - 1}" value="${b[i]}"></label>`,
    )
    .join("");
}
function paintMapSelection06() {
  if (!map06 || !$("mapOverlay06")) return;
  let c = $("mapOverlay06"),
    ctx = c.getContext("2d"),
    [W, , D] = world.size;
  ctx.clearRect(0, 0, c.width, c.height);
  $("mapApply06").disabled = !map06.selected;
  if (!map06.selected) {
    $("mapSummary06").textContent =
      "Arrastra sobre el mapa o ajusta X/Z para seleccionar una zona.";
    return;
  }
  try {
    let [a, b] = readMapBounds06(),
      x = (a[0] / W) * c.width,
      z = (a[2] / D) * c.height,
      w = ((b[0] - a[0] + 1) / W) * c.width,
      h = ((b[2] - a[2] + 1) / D) * c.height;
    ctx.fillStyle =
      (typeof appearance09 !== "undefined" ? appearance09.color : "#23dc6e") +
      "38";
    ctx.fillRect(x, z, w, h);
    ctx.strokeStyle =
      typeof appearance09 !== "undefined" ? appearance09.color : "#48ff94";
    ctx.lineWidth = Math.max(1, 2 / map06.zoom);
    ctx.strokeRect(x, z, w, h);
    $("mapSummary06").textContent =
      `${b.map((v, i) => v - a[i] + 1).join(" × ")} celdas · Y ${a[1]}–${b[1]} · límites incluidos`;
    $("mapError06").textContent = "";
  } catch (e) {
    $("mapError06").textContent = e.message;
    $("mapApply06").disabled = true;
  }
}
function setMapZoom06(v) {
  if (!map06) return;
  map06.zoom = Math.max(1, Math.min(12, v));
  let stage = $("mapStage06"),
    scroll = $("mapScroll06"),
    [W, , D] = world.size,
    fit = Math.min(
      Math.max(100, scroll.clientWidth - 6) / W,
      Math.max(100, scroll.clientHeight - 6) / D,
    ),
    w = Math.max(1, W * fit * map06.zoom),
    h = Math.max(1, D * fit * map06.zoom);
  stage.style.width = w + "px";
  stage.style.height = h + "px";
  $("mapZoom06").textContent = Math.round(map06.zoom * 100) + "%";
  paintMapSelection06();
}
function mapColors06() {
  let a = atlas.getContext("2d"),
    n = atlasSize / tile,
    cache = new Map();
  return world.palette.map((st, id) => {
    if (isAir(st.Name)) return null;
    if (/:(water|bubble_column)$/.test(st.Name)) return [53, 100, 159];
    if (st.Name === "minecraft:grass_block") return [94, 135, 61];
    if (/_leaves$/.test(st.Name)) return [67, 112, 52];
    let f =
      models[id]?.faces.find((f) => f.dir?.[1] === 1) || models[id]?.faces[0];
    if (!f) return [120, 120, 120];
    if (cache.has(f.t)) return cache.get(f.t);
    let im = a.getImageData(
        (f.t % n) * tile,
        Math.floor(f.t / n) * tile,
        tile,
        tile,
      ).data,
      r = 0,
      g = 0,
      b = 0,
      q = 0;
    for (let k = 0; k < im.length; k += 4)
      if (im[k + 3] > 40) {
        r += im[k];
        g += im[k + 1];
        b += im[k + 2];
        q++;
      }
    let col = q ? [r / q, g / q, b / q] : [100, 100, 100];
    cache.set(f.t, col);
    return col;
  });
}
function renderMap06(lo = 0, hi = world.size[1] - 1) {
  let [W, H, D] = world.size,
    c = $("mapBase06"),
    o = $("mapOverlay06"),
    scale = Math.min(1, 1600 / Math.max(W, D));
  c.width = o.width = Math.max(1, Math.round(W * scale));
  c.height = o.height = Math.max(1, Math.round(D * scale));
  let ctx = c.getContext("2d"),
    im = ctx.createImageData(c.width, c.height),
    p = im.data,
    cols = mapColors06(),
    plane = W * D;
  for (let j = 0; j < c.height; j++) {
    let z = Math.min(D - 1, Math.floor(((j + 0.5) * D) / c.height));
    for (let i = 0; i < c.width; i++) {
      let x = Math.min(W - 1, Math.floor(((i + 0.5) * W) / c.width)),
        col = null,
        y = hi;
      for (; y >= lo; y--) {
        let id = world.grid[x + W * z + plane * y];
        if (cols[id]) {
          col = cols[id];
          break;
        }
      }
      let k = (i + j * c.width) * 4;
      if (col) {
        let shade = 0.82 + (0.18 * (y - lo)) / Math.max(1, hi - lo);
        p[k] = col[0] * shade;
        p[k + 1] = col[1] * shade;
        p[k + 2] = col[2] * shade;
      } else {
        p[k] = 22;
        p[k + 1] = 26;
        p[k + 2] = 24;
      }
      p[k + 3] = 255;
    }
  }
  ctx.putImageData(im, 0, 0);
  $("mapHeight06").textContent =
    `Mapa de superficie · Y ${lo}–${hi} · X → / Z ↓`;
  paintMapSelection06();
}
function openMap06() {
  if (!world || mode !== "edit" || massPreview05) return;
  let initial = selection
    ? selection.map((a) => a.slice())
    : [[0, 0, 0], world.size.map((v) => v - 1)];
  map06 = { zoom: 1, drag: null, selected: !!selection };
  dialog(
    "Seleccionar región desde arriba",
    `<p>Arrastra un rectángulo sobre el mapa. La selección abarca todas las alturas por defecto; puedes ajustar Y sin mover la cámara. No se elimina nada aquí.</p><div class="map-controls06"><button id="mapMinus06">−</button><button id="mapFit06">Ajustar</button><button id="mapPlus06">＋</button><small id="mapZoom06">100%</small><button id="mapAll06">Todo X/Z</button><button id="mapFull06">Altura completa</button><button id="mapVisible06">Altura visible</button><button id="mapCut06">Ver mapa del rango Y</button></div><small id="mapHeight06"></small><div id="mapScroll06"><div id="mapStage06"><canvas id="mapBase06"></canvas><canvas id="mapOverlay06" aria-label="Arrastra para delimitar una región"></canvas></div></div><div class="scope-grid05 map-fields06">${mapFields06(initial)}</div><small id="mapSummary06"></small><div id="mapError06" class="warning"></div><div class="row"><button id="mapCancel06">Cancelar</button><button id="mapApply06" class="primary">Seleccionar región</button></div>`,
  );
  $("dialog").classList.add("map-dialog06");
  let canvas = $("mapOverlay06"),
    scroll = $("mapScroll06");
  const pos = (e) => {
    let r = canvas.getBoundingClientRect();
    return [
      Math.max(
        0,
        Math.min(
          world.size[0] - 1,
          Math.floor(((e.clientX - r.left) / r.width) * world.size[0]),
        ),
      ),
      Math.max(
        0,
        Math.min(
          world.size[2] - 1,
          Math.floor(((e.clientY - r.top) / r.height) * world.size[2]),
        ),
      ),
    ];
  };
  const update = (a, b) => {
    map06.selected = true;
    for (let [j, k] of [
      [0, "x"],
      [1, "z"],
    ]) {
      $("map06" + k + "0").value = Math.min(a[j], b[j]);
      $("map06" + k + "1").value = Math.max(a[j], b[j]);
    }
    paintMapSelection06();
  };
  canvas.onpointerdown = (e) => {
    if (e.button !== 0) return;
    e.preventDefault();
    canvas.setPointerCapture(e.pointerId);
    map06.drag = pos(e);
    update(map06.drag, map06.drag);
  };
  canvas.onpointermove = (e) => {
    if (map06?.drag) update(map06.drag, pos(e));
  };
  canvas.onpointerup = (e) => {
    if (map06?.drag) update(map06.drag, pos(e));
    map06.drag = null;
  };
  canvas.onpointercancel = () => {
    map06.drag = null;
  };
  for (let k of ["x0", "x1", "y0", "y1", "z0", "z1"])
    $("map06" + k).oninput = () => {
      if (k[0] !== "y") map06.selected = true;
      paintMapSelection06();
    };
  $("mapAll06").onclick = () =>
    update([0, 0], [world.size[0] - 1, world.size[2] - 1]);
  $("mapMinus06").onclick = () => setMapZoom06(map06.zoom / 1.4);
  $("mapPlus06").onclick = () => setMapZoom06(map06.zoom * 1.4);
  $("mapFit06").onclick = () => {
    setMapZoom06(1);
    scroll.scrollTop = scroll.scrollLeft = 0;
  };
  $("mapFull06").onclick = () => {
    $("map06y0").value = 0;
    $("map06y1").value = world.size[1] - 1;
    paintMapSelection06();
  };
  $("mapVisible06").onclick = () => {
    $("map06y0").value = $("low").value;
    $("map06y1").value = $("high").value;
    paintMapSelection06();
  };
  $("mapCut06").onclick = () => {
    try {
      let [a, b] = readMapBounds06();
      renderMap06(a[1], b[1]);
    } catch (e) {
      $("mapError06").textContent = e.message;
    }
  };
  $("mapCancel06").onclick = closeDialog;
  $("mapApply06").onclick = () => {
    try {
      if (!map06.selected) return;
      selection = readMapBounds06();
      first = null;
      setTool("select");
      closeDialog();
      selectionPanel06();
      redraw = true;
      notice("Región seleccionada. Revisa antes de borrar.");
    } catch (e) {
      $("mapError06").textContent = e.message;
    }
  };
  renderMap06();
  setMapZoom06(1);
}
$("mapSelect06").onclick = openMap06;
$("dialog").addEventListener("close", () => {
  $("dialog").classList.remove("map-dialog06");
  map06 = null;
});
const oldTool06 = setTool;
setTool = function (t) {
  oldTool06(t);
  if (t === "select") {
    let b = document.createElement("button");
    b.className = "wide";
    b.textContent = "Seleccionar desde arriba";
    b.onclick = openMap06;
    $("toolOptions").append(b);
  }
  selectionPanel06();
};
const oldStart06 = startPreview05;
startPreview05 = function (p) {
  oldStart06(p);
  selectionPanel06();
  let s = $("massPreview05").querySelector("small");
  s.textContent = `X ${p.bounds[0][0]}–${p.bounds[1][0]} · Y ${p.bounds[0][1]}–${p.bounds[1][1]} · Z ${p.bounds[0][2]}–${p.bounds[1][2]} · ${fmt(p.skipped)} protegidos excluidos`;
};
