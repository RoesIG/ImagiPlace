// 0.5: large schematics, scoped material operations and non-destructive cleanup.
let massPreview05 = null;
const nextTick05 = () => new Promise((r) => setTimeout(r, 0));
const progress05 = (text, n) => {
  $("busyText").textContent =
    text + (n == null ? "" : " · " + Math.round(n * 100) + "%");
};
const baseImport05 = importLitematic;
importLitematic = async function (file) {
  let bytes = new Uint8Array(await file.arrayBuffer()),
    raw = bytes;
  progress05("Descomprimiendo schematic");
  if (raw[0] === 31 && raw[1] === 139) raw = await inflate(raw, "gzip");
  progress05("Leyendo NBT y bloques", 0);
  let out;
  if (typeof Worker !== "undefined") {
    let code = `const isAir=${isAir.toString()};${nbt.toString()};${parseSchem.toString()};onmessage=e=>{try{let root=nbt(new Uint8Array(e.data));let w=parseSchem(root,p=>postMessage({p}));postMessage({w,name:root.Metadata?.Name},[w.grid.buffer])}catch(e){postMessage({error:e.message})}}`;
    let url = URL.createObjectURL(
        new Blob([code], { type: "text/javascript" }),
      ),
      worker;
    try {
      out = await new Promise((resolve, reject) => {
        worker = new Worker(url);
        const button = $("stopJob100");
        if (button) {
          button.hidden = false;
          button.onclick = () => {
            worker?.terminate();
            reject(Error("Importación cancelada. El proyecto sigue intacto."));
          };
        }
        worker.onmessage = (e) => {
          let d = e.data;
          if (d.error) reject(Error(d.error));
          else if (d.w) resolve(d);
          else progress05("Leyendo bloques", d.p);
        };
        worker.onerror = (e) =>
          reject(
            Error(
              "No se pudo iniciar el lector en segundo plano: " + e.message,
            ),
          );
        worker.postMessage(raw.buffer);
      });
    } catch (e) {
      if (!/lector en segundo plano|Worker|SecurityError/i.test(e.message))
        throw e;
      progress05("Leyendo bloques (modo compatible)");
      await nextTick05();
      let root = nbt(raw);
      out = { w: parseSchem(root), name: root.Metadata?.Name };
    } finally {
      if ($("stopJob100")) {
        $("stopJob100").hidden = true;
        $("stopJob100").onclick = null;
      }
      worker?.terminate();
      URL.revokeObjectURL(url);
    }
  } else {
    let root = nbt(raw);
    out = { w: parseSchem(root), name: root.Metadata?.Name };
  }
  progress05("Lectura terminada", 1);
  return {
    w: out.w,
    bytes,
    name: out.name || file.name.replace(/\.litematic$/i, ""),
  };
};
function protectedIndex05(w, i) {
  let list = w.protected;
  if (!list?.length || i < 0) return false;
  let [W, H, D] = w.size,
    x = i % W,
    y = Math.floor(i / (W * D)),
    z = Math.floor(i / W) % D;
  return list.some(
    (r) =>
      x >= r.lo[0] &&
      x <= r.hi[0] &&
      y >= r.lo[1] &&
      y <= r.hi[1] &&
      z >= r.lo[2] &&
      z <= r.hi[2],
  );
}
function protectionMask05(w) {
  let out = null;
  if (w.protected?.length) {
    out = new Uint8Array(w.grid.length);
    let [W, H, D] = w.size;
    for (let r of w.protected)
      for (let y = r.lo[1]; y <= r.hi[1]; y++)
        for (let z = r.lo[2]; z <= r.hi[2]; z++) {
          let i = W * (z + D * y);
          out.fill(1, i + r.lo[0], i + r.hi[0] + 1);
        }
  }
  return out;
}
function ensureEditable05() {
  if (project.original && project.active === 0) {
    project.variants.push({
      name: "Edición " + project.variants.length,
      data: snapshot(),
      progress: [...project.progress],
    });
    project.active = project.variants.length - 1;
  }
}
function state05() {
  return {
    farm: structuredClone(world.farm),
    grid: world.grid,
    size: world.size.slice(),
    min: world.min.slice(),
    protected: structuredClone(world.protected || []),
    progress: [...project.progress],
  };
}
function trimHistory05() {
  let bytes = (e) =>
    e?.bulk
      ? e.before.grid.byteLength + e.after.grid.byteLength
      : e.length * 48;
  while (
    history.length > 50 ||
    (history.length > 1 &&
      history.reduce((s, e) => s + bytes(e), 0) > 160 * 1024 * 1024)
  )
    history.shift();
}
function applySnapshot05(s) {
  world.farm = structuredClone(s.farm);
  world.grid = s.grid.slice();
  world.size = s.size.slice();
  world.min = s.min.slice();
  world.protected = structuredClone(s.protected || []);
  project.progress = [...s.progress];
  selection = null;
  first = null;
  layer = Math.min(layer, world.size[1] - 1);
  for (let id of ["low", "high", "layerSlider"]) $(id).max = world.size[1] - 1;
  $("low").value = 0;
  $("high").value = world.size[1] - 1;
  refresh();
  rebuild();
  scheduleSave();
}
function recordBulk05(before, after, resize = false) {
  history.push({ bulk: true, before, after, resize });
  trimHistory05();
  redo = [];
  recount();
  refresh();
  rebuild();
  scheduleSave();
  captureThumb = true;
}
const baseUndo05 = undoEdit;
undoEdit = function (reverse = false) {
  if (!world) return;
  if (massPreview05) cancelPreview05();
  let src = reverse ? redo : history,
    dst = reverse ? history : redo,
    e = src[src.length - 1];
  if (!e?.bulk) return baseUndo05(reverse);
  src.pop();
  let s = reverse ? e.after : e.before;
  if (e.resize) {
    applySnapshot05(s);
    resetCamera();
  } else {
    world.grid = s.grid.slice();
    project.progress = [...s.progress];
  }
  dst.push(e);
  recount();
  refresh();
  rebuild();
  scheduleSave();
};
// Filter individual placement and deletion. For large region erase, avoid per-cell history and neighbour sets.
const baseApply05 = applyChanges;
applyChanges = async function (changes, restrictToEdits = false) {
  if (massPreview05)
    return notice("Aplica o cancela la vista previa primero", true);
  let locked = 0;
  if (world.protected?.length)
    changes = changes.filter(([i]) => {
      if (protectedIndex05(world, i)) {
        locked++;
        return false;
      }
      return true;
    });
  if (changes.length) await baseApply05(changes, restrictToEdits);
  if (locked) notice(fmt(locked) + " bloques protegidos, sin modificar");
};
const baseSelection05 = selectionDialog;
selectionDialog = function () {
  baseSelection05();
  let b = document.createElement("button");
  b.textContent = "Proteger región";
  b.onclick = () => {
    let name = prompt("Nombre de la región", "Región protegida");
    if (name === null) return;
    ensureEditable05();
    world.protected.push({
      name: name.trim() || "Región protegida",
      lo: [...selection[0]],
      hi: [...selection[1]],
    });
    scheduleSave();
    refresh();
    closeDialog();
    notice("Región protegida");
  };
  $("dialogBody").append(b);
  $("eraseSelection").onclick = () => {
    let bounds = selection.map((v) => [...v]);
    closeDialog();
    scopeDialog05("erase", null, bounds);
  };
};
function validBounds05(a, b) {
  if (
    !a.every((v, i) => Number.isInteger(v) && v >= 0 && v < world.size[i]) ||
    !b.every((v, i) => Number.isInteger(v) && v >= 0 && v < world.size[i])
  )
    throw Error("Coordenadas fuera del proyecto");
  return [
    a.map((v, i) => Math.min(v, b[i])),
    a.map((v, i) => Math.max(v, b[i])),
  ];
}
function boundsFields05(prefix, bounds) {
  return `<div class="scope-grid05">${["X", "Y", "Z"].map((n, i) => `<label>Desde ${n}<input type="number" min="0" max="${world.size[i] - 1}" id="${prefix}a${i}" value="${bounds[0][i]}"></label><label>Hasta ${n}<input type="number" min="0" max="${world.size[i] - 1}" id="${prefix}b${i}" value="${bounds[1][i]}"></label>`).join("")}</div>`;
}
function readBounds05(prefix) {
  return validBounds05(
    [0, 1, 2].map((i) => Number($(prefix + "a" + i).value)),
    [0, 1, 2].map((i) => Number($(prefix + "b" + i).value)),
  );
}
function regionsDialog05() {
  if (massPreview05) cancelPreview05();
  let full = [[0, 0, 0], world.size.map((v) => v - 1)];
  dialog(
    "Regiones y protección",
    `<p>Coordenadas locales del schematic (Y 0 = base). Selecciona dos esquinas en 3D o introduce sus coordenadas.</p>${boundsFields05("region05", selection || full)}<div class="row"><button id="selectRegion05">Seleccionar región</button><button id="protectRegion05" class="primary">Proteger región</button><button id="clearRegion05">Quitar selección</button></div><h3>Regiones protegidas · ${world.protected?.length || 0}</h3><div class="scroll-list">${(world.protected || []).map((r, i) => `<div class="mat"><div class="matname"><strong>${esc(r.name)}</strong><small>${r.lo.join(", ")} → ${r.hi.join(", ")}</small></div><button data-region05="${i}">Ver</button><button data-unprotect05="${i}">Quitar protección</button></div>`).join("") || "<p>Sin regiones protegidas.</p>"}</div>`,
  );
  $("selectRegion05").onclick = () => {
    try {
      selection = readBounds05("region05");
      closeDialog();
      redraw = true;
      notice("Región seleccionada");
    } catch (e) {
      notice(e.message, true);
    }
  };
  $("protectRegion05").onclick = () => {
    try {
      let [lo, hi] = readBounds05("region05"),
        name = prompt("Nombre", "Región protegida");
      if (name === null) return;
      ensureEditable05();
      world.protected.push({ name: name.trim() || "Región protegida", lo, hi });
      refresh();
      scheduleSave();
      regionsDialog05();
    } catch (e) {
      notice(e.message, true);
    }
  };
  $("clearRegion05").onclick = () => {
    selection = null;
    closeDialog();
    redraw = true;
  };
  document.querySelectorAll("[data-region05]").forEach(
    (b) =>
      (b.onclick = () => {
        let r = world.protected[+b.dataset.region05];
        selection = [r.lo.slice(), r.hi.slice()];
        target = r.lo.map((v, i) => (v + r.hi[i] + 1) / 2);
        closeDialog();
        redraw = true;
      }),
  );
  document.querySelectorAll("[data-unprotect05]").forEach(
    (b) =>
      (b.onclick = () => {
        if (!confirm("¿Quitar protección de esta región? No borra bloques."))
          return;
        ensureEditable05();
        world.protected.splice(+b.dataset.unprotect05, 1);
        scheduleSave();
        refresh();
        regionsDialog05();
      }),
  );
}
function rangeFields05() {
  let h = world.size[1] - 1;
  return `<label class="field">Alcance<select id="scope05"><option value="all">Todo el proyecto</option><option value="height">Rango de altura (Y)</option><option value="region" ${!selection ? "disabled" : ""}>Región seleccionada</option><option value="both" ${!selection ? "disabled" : ""}>Región + rango de altura</option><option value="coords">Coordenadas exactas (X, Y, Z)</option></select></label><div id="height05" hidden><div class="row"><button id="rangeBelow05">Hasta la capa…</button><button id="rangeAbove05">Desde la capa…</button><button id="rangeVisible05">Corte visible</button></div><div class="scope-grid05"><label>Desde Y (incluida)<input type="number" min="0" max="${h}" value="0" id="fromY05"></label><label>Hasta Y (incluida)<input type="number" min="0" max="${h}" value="${h}" id="toY05"></label></div><small>Y local: 0 a ${h}. Para conservar hasta Y 58, elimina desde Y 59.</small></div><div id="coords05" hidden>${boundsFields05("scopeCoord05", selection || [[0, 0, 0], world.size.map((v) => v - 1)])}</div>`;
}
function bindRange05(force) {
  let s = $("scope05");
  s.value = force ? "coords" : selection ? "region" : "all";
  let change = () => {
    $("height05").hidden = !["height", "both"].includes(s.value);
    $("coords05").hidden = s.value !== "coords";
  };
  s.onchange = change;
  change();
  $("rangeBelow05").onclick = () => {
    $("fromY05").value = 0;
    $("toY05").focus();
    $("toY05").select();
  };
  $("rangeAbove05").onclick = () => {
    $("toY05").value = world.size[1] - 1;
    $("fromY05").focus();
    $("fromY05").select();
  };
  $("rangeVisible05").onclick = () => {
    $("fromY05").value = $("low").value;
    $("toY05").value = $("high").value;
  };
}
function readScope05() {
  let s = $("scope05").value,
    a = [0, 0, 0],
    b = world.size.map((v) => v - 1);
  const locked = $("scope05").region121;
  if (
    locked &&
    (locked.grid !== world.grid ||
      locked.region !== selection ||
      !["region", "both"].includes(s))
  )
    throw Error("La región ha cambiado. Vuelve a seleccionarla.");
  if (s === "layer" || s.startsWith("building-")) return scopeBounds11(s);
  if (s === "coords") return readBounds05("scopeCoord05");
  if (["region", "both"].includes(s)) {
    if (!selection) throw Error("Selecciona una región");
    [a, b] = selection.map((v) => v.slice());
  }
  if (["height", "both"].includes(s)) {
    let l = +$("fromY05").value,
      h = +$("toY05").value;
    if (
      !Number.isInteger(l) ||
      !Number.isInteger(h) ||
      l < 0 ||
      h >= world.size[1] ||
      l > h
    )
      throw Error("Rango Y inválido");
    a[1] = Math.max(a[1], l);
    b[1] = Math.min(b[1], h);
    if (a[1] > b[1]) throw Error("El rango no coincide con la región");
  }
  return [a, b];
}
async function computeMask05(w, bounds, mapping) {
  let [a, b] = bounds,
    [W, H, D] = w.size,
    mask = new Uint8Array(w.grid.length),
    locked = protectionMask05(w),
    ids = w.palette.map(
      (p) =>
        !isAir(p.Name) &&
        (mapping === null ||
          (mapping.has(p.Name) && mapping.get(p.Name) !== p.Name)),
    ),
    count = 0,
    skipped = 0,
    tally = new Map(),
    ys = new Set(),
    byId = new Uint32Array(w.palette.length);
  let tick = performance.now();
  for (let y = a[1]; y <= b[1]; y++) {
    for (let z = a[2]; z <= b[2]; z++) {
      let base = W * (z + D * y);
      for (let x = a[0]; x <= b[0]; x++) {
        let i = base + x,
          id = w.grid[i];
        if (
          !ids[id] ||
          (bounds.only && !bounds.only.has(i)) ||
          (typeof exactMask08 !== "undefined" &&
            exactMask08 &&
            !exactMask08.has(i))
        )
          continue;
        if (locked?.[i]) {
          skipped++;
          continue;
        }
        mask[i] = 1;
        count++;
        byId[id]++;
        ys.add(y);
      }
    }
    if (performance.now() - tick > 30) {
      progress05("Analizando alcance", (y - a[1] + 1) / (b[1] - a[1] + 1));
      await nextTick05();
      tick = performance.now();
    }
  }
  for (let i = 0; i < byId.length; i++)
    if (byId[i]) {
      let n = w.palette[i].Name;
      tally.set(n, (tally.get(n) || 0) + byId[i]);
    }
  return {
    mask,
    count,
    skipped,
    tally,
    ys,
    bounds,
    mapping,
    world: w,
    variant: project?.active,
  };
}
function scopeDialog05(kind, provided = null, forced = null) {
  if (massPreview05) cancelPreview05();
  if (mode !== "edit") return;
  if (kind === "delete" && !selectedMaterials.size)
    return notice("Selecciona materiales");
  let replace = kind === "replace",
    names = new Set([...selectedMaterials].filter((n) => world.counts.has(n)));
  dialog(
    kind === "erase"
      ? "Eliminar región"
      : replace
        ? "Reemplazar materiales"
        : "Eliminar materiales",
    `${kind === "delete" ? `<p>${esc([...names].map(label).join(", "))}</p>` : kind === "erase" ? "<p>Elimina todos los bloques no protegidos de la región.</p>" : `<label class="field">Modo<select id="replaceMode05"><option value="individual">Material individual</option><option value="selected" ${names.size ? "" : "disabled"}>Materiales seleccionados</option><option value="wood">Familia de madera</option><option value="stone">Familia de piedra</option></select></label><div id="replaceFields05"></div>`}${rangeFields05()}<p>Las regiones protegidas se excluyen. Los límites se incluyen. El original se conserva.</p><div id="scopeError05" class="warning"></div><button class="primary" id="previewScope05">Revisar en 3D</button>`,
  );
  scopeExtras11();
  bindRange05(forced);
  if (forced) {
    for (let i = 0; i < 3; i++) {
      $("scopeCoord05a" + i).value = forced[0][i];
      $("scopeCoord05b" + i).value = forced[1][i];
    }
  }
  if (replace) {
    let fields = () => {
      let m = $("replaceMode05").value,
        opts = m === "wood" ? woodFamilies : Object.keys(stoneFamilies);
      if (m === "individual" || m === "selected")
        return catalogFields11(m, names);
      $("replaceFields05").innerHTML =
        `<div class="row"><label class="field">Familia original<select id="replaceFrom05">${opts.map((n) => `<option>${n}</option>`).join("")}</select></label><label class="field">Familia nueva<select id="replaceTo05">${opts.map((n, i) => `<option ${i === 1 ? "selected" : ""}>${n}</option>`).join("")}</select></label></div><small>Los bloques sin equivalente se conservan.</small>`;
    };
    $("replaceMode05").onchange = fields;
    fields();
  }
  $("previewScope05").onclick = async () => {
    try {
      let bounds = readScope05(),
        mapping = kind === "erase" ? null : new Map(),
        skippedNames = [];
      if (kind === "delete")
        for (let n of names) mapping.set(n, "minecraft:air");
      if (replace) {
        let m = $("replaceMode05").value,
          from = $("replaceFrom05")?.value,
          to = $("replaceTo05").value.trim();
        if (["individual", "selected"].includes(m) && isAir(to))
          throw Error("Usa Eliminar para quitar bloques.");
        if (m === "selected") {
          if (!catalog.has(to)) throw Error("El material nuevo no existe");
          for (let n of names) mapping.set(n, to);
        } else if (m === "individual") {
          if (!catalog.has(to)) throw Error("El material nuevo no existe");
          mapping.set(from, to);
        } else
          for (let n of world.counts.keys()) {
            let r = familyReplacement(n, from, to);
            if (r === null) skippedNames.push(n);
            else if (r !== undefined) mapping.set(n, r);
          }
      }
      closeDialog();
      await busy("Analizando alcance…", async () => {
        let p = await computeMask05(world, bounds, mapping);
        p.skippedNames = skippedNames;
        p.kind = kind;
        if (!p.count) {
          notice(
            "No hay bloques modificables en el alcance" +
              (p.skipped ? " · " + fmt(p.skipped) + " protegidos" : ""),
          );
          return;
        }
        if (replace) p.loss11 = stateLoss11(p);
        startPreview05(p);
      });
    } catch (e) {
      if ($("scopeError05")) $("scopeError05").textContent = e.message;
      else notice(e.message, true);
    }
  };
}
function startPreview05(p) {
  massPreview05 = p;
  hover = null;
  first = null;
  clearPreview();
  $("massPreview05").hidden = false;
  $("massPreview05").innerHTML =
    `<strong>${p.kind === "replace" ? "Reemplazo" : "Eliminación"} · ${fmt(p.count)} bloques</strong><small>Y ${p.bounds[0][1]} – ${p.bounds[1][1]} · ${fmt(p.skipped)} protegidos excluidos</small><div class="scroll-list">${[...p.tally].map(([n, q]) => `<div class="mat"><span>${esc(label(n))}${p.kind === "replace" ? " → " + esc(label(p.mapping.get(n))) : ""}</span><strong>${fmt(q)}</strong></div>`).join("")}</div>${p.skippedNames?.length ? `<small>Sin equivalente: ${esc(p.skippedNames.map(label).join(", "))}</small>` : ""}<small>Rojo: caras visibles afectadas. Los bloques internos también cuentan. Puedes mover la cámara y ajustar cortes.</small><div class="row"><button id="cancelMass05">Cancelar</button><button class="${p.kind === "replace" ? "primary" : "danger-button"}" id="confirmMass05">${p.kind === "replace" ? "Reemplazar" : "Eliminar"} ${fmt(p.count)}</button></div>`;
  if (p.loss11?.length) {
    $("confirmMass05").disabled = true;
    $("cancelMass05").parentElement.insertAdjacentHTML(
      "beforebegin",
      `<label class="checkLoss11"><input type="checkbox" id="agreeLoss11"> Aceptar el cambio de propiedades incompatibles · ${esc(p.loss11.join(", "))}. Los estados nuevos usarán los valores predeterminados.</label>`,
    );
    $("agreeLoss11").onchange = (e) =>
      ($("confirmMass05").disabled = !e.target.checked);
  }
  $("cancelMass05").onclick = cancelPreview05;
  $("confirmMass05").onclick = () =>
    busy("Aplicando cambios…", () => commitMass05(p));
  rebuild();
}
function cancelPreview05() {
  massPreview05 = null;
  $("massPreview05").hidden = true;
  if (world) rebuild();
}
async function commitMass05(p) {
  if (
    p !== massPreview05 ||
    p.world !== world ||
    p.variant !== project.active
  ) {
    cancelPreview05();
    throw Error("El proyecto cambió. Repite la revisión.");
  }
  massPreview05 = null;
  $("massPreview05").hidden = true;
  ensureEditable05();
  let before = state05(),
    next = world.grid.slice(),
    ids = new Uint16Array(world.palette.length);
  if (p.kind === "replace") {
    for (let i = 0; i < ids.length; i++) {
      let s = world.palette[i],
        n = p.mapping.get(s.Name);
      if (!n || n === s.Name) {
        ids[i] = i;
        continue;
      }
      let st = defaultState(n);
      for (let [k, v] of Object.entries(s.Properties || {}))
        if (catalog.get(n)?.[k]?.includes(v)) (st.Properties ??= {})[k] = v;
      ids[i] = await stateId(st);
    }
  }
  let tick = performance.now();
  for (let i = 0; i < next.length; i++) {
    if (p.mask[i]) next[i] = p.kind === "replace" ? ids[next[i]] : 0;
    if (i % 262144 === 0 && performance.now() - tick > 25) {
      progress05("Modificando bloques", i / next.length);
      await nextTick05();
      tick = performance.now();
    }
  }
  // Recompute only neighbouring connective states, not millions of removed terrain blocks.
  let temp = { ...world, grid: next },
    [W, H, D] = world.size,
    plane = W * D,
    connect = temp.palette.map(
      (s) => !!connKind(s.Name) || s.Name.endsWith("chest"),
    ),
    affected = new Set();
  for (let i = 0; i < next.length; i++) {
    if (!connect[next[i]]) continue;
    let x = i % W,
      y = Math.floor(i / plane),
      z = Math.floor(i / W) % D;
    if (
      p.mask[i] ||
      (x > 0 && p.mask[i - 1]) ||
      (x < W - 1 && p.mask[i + 1]) ||
      (y > 0 && p.mask[i - plane]) ||
      (y < H - 1 && p.mask[i + plane]) ||
      (z > 0 && p.mask[i - W]) ||
      (z < D - 1 && p.mask[i + W])
    )
      affected.add(i);
  }
  let extra = normalizeConnections(temp, affected);
  for (let [i, old] of extra) {
    if (!p.mask[i]) next[i] = old;
    else p.ys.add(Math.floor(i / plane));
  }
  world.grid = next;
  while (models.length < world.palette.length)
    models.push(await buildState(world.palette[models.length]));
  uploadAtlas();
  project.progress = project.progress.filter((y) => !p.ys.has(y));
  recordBulk05(before, { ...state05(), grid: next.slice() }); // keep both undo snapshots immutable
  selectedMaterials.clear();
  renderMaterials();
  await saveCurrent();
  notice(fmt(p.count) + " bloques modificados · Ctrl+Z para deshacer");
}
function cropDialog05() {
  if (
    typeof buildings09 === "function" &&
    (buildings09().length || recordingBuilding09)
  )
    return notice(
      "Integra o desvincula las construcciones antes de recortar el espacio.",
      true,
    );
  if (massPreview05) cancelPreview05();
  dialog(
    "Recortar espacio vacío",
    `<p>Ajusta el volumen al contenido no vacío y a las regiones protegidas, sin eliminar ningún bloque. Las coordenadas locales se desplazarán; el original queda intacto. Se reinicia el progreso por capas.</p><button id="crop05" class="primary">Calcular y recortar</button>`,
  );
  $("crop05").onclick = () =>
    busy("Recortando espacio vacío…", async () => {
      closeDialog();
      let [W, H, D] = world.size,
        lo = [W, H, D],
        hi = [-1, -1, -1],
        air = world.palette.map((s) => isAir(s.Name));
      for (let i = 0; i < world.grid.length; i++) {
        if (air[world.grid[i]]) continue;
        let a = coords(i);
        for (let k = 0; k < 3; k++) {
          lo[k] = Math.min(lo[k], a[k]);
          hi[k] = Math.max(hi[k], a[k]);
        }
      }
      for (let r of world.protected || [])
        for (let k = 0; k < 3; k++) {
          lo[k] = Math.min(lo[k], r.lo[k]);
          hi[k] = Math.max(hi[k], r.hi[k]);
        }
      for (const e of world.farm?.entities || [])
        e.pos.forEach((v, i) => {
          lo[i] = Math.min(lo[i], Math.floor(v));
          hi[i] = Math.max(hi[i], Math.floor(v));
        });
      if (hi.some((v, i) => v < lo[i]))
        return notice("La construcción está vacía");
      let size = hi.map((v, i) => v - lo[i] + 1);
      if (size.join() === world.size.join())
        return notice("No hay márgenes vacíos para recortar");
      if (
        !confirm(
          "Nuevo tamaño: " +
            size.join(" × ") +
            "; no se eliminarán bloques. ¿Aplicar?",
        )
      )
        return;
      ensureEditable05();
      let before = state05(),
        g = new Uint16Array(size.reduce((a, b) => a * b, 1));
      for (let y = 0; y < size[1]; y++)
        for (let z = 0; z < size[2]; z++) {
          let i = index(lo[0], lo[1] + y, lo[2] + z);
          g.set(
            world.grid.subarray(i, i + size[0]),
            size[0] * (z + size[2] * y),
          );
        }
      let after = {
        farm: world.farm
          ? {
              ...world.farm,
              entities: world.farm.entities.map((e) => ({
                ...e,
                pos: e.pos.map((v, k) => v - lo[k]),
              })),
            }
          : undefined,
        grid: g,
        size,
        min: world.min.map((v, i) => v + lo[i]),
        protected: world.protected.map((r) => ({
          name: r.name,
          lo: r.lo.map((v, i) => v - lo[i]),
          hi: r.hi.map((v, i) => v - lo[i]),
        })),
        progress: [],
      };
      applySnapshot05(after);
      recordBulk05(before, after, true);
      resetCamera();
      await saveCurrent();
      notice("Espacio recortado a " + size.join(" × "));
    });
}
$("massDelete").onclick = () => scopeDialog05("delete");
$("replace").onclick = () => scopeDialog05("replace");
let toolbar05 = document.createElement("div");
toolbar05.className = "material-actions";
toolbar05.innerHTML =
  '<button id="regions05">Regiones / proteger</button><button id="cropSpace05">Recortar vacío</button>';
$("materialActions").append(toolbar05);
$("regions05").onclick = regionsDialog05;
$("cropSpace05").onclick = cropDialog05;
let p05 = document.createElement("section");
p05.id = "massPreview05";
p05.hidden = true;
$("viewport").append(p05);
// Keep previews from crossing projects, modes or variants.
const oldOpen05 = openProject;
openProject = async function (...a) {
  if (massPreview05) cancelPreview05();
  return oldOpen05(...a);
};
const oldMode05 = setMode;
setMode = function (m) {
  if (massPreview05) cancelPreview05();
  return oldMode05(m);
};
const oldHome05 = goHome;
goHome = async function () {
  if (massPreview05) cancelPreview05();
  return oldHome05();
};
$("brand").onclick = $("back").onclick = () =>
  busy("Guardando proyecto…", goHome);
let prevVariant05 = $("newVariant").onclick;
$("newVariant").onclick = () => {
  if (massPreview05) cancelPreview05();
  prevVariant05();
};
window.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && massPreview05) cancelPreview05();
});
