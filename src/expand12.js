// Expansion uses local cells, while stored links and their baselines use world coordinates.
const linkedWrite12 = new WeakMap();
function planExpand12(w, low, high) {
  if (
    [low, high].some(
      (a) =>
        !Array.isArray(a) ||
        a.length !== 3 ||
        a.some((n) => !Number.isSafeInteger(n) || n < 0),
    )
  )
    throw Error("Usa enteros de cero en adelante.");
  const shift = low.slice(),
    size = add(add(w.size, low), high),
    min = w.min.map((v, i) => v - low[i]),
    max = add(min, size).map((x) => x - 1),
    cells = size.reduce((a, b) => a * b);
  if (!Number.isSafeInteger(cells) || cells > MAX_CELLS)
    throw Error("Supera el límite de 32 millones de celdas por proyecto.");
  if (
    [...min, ...max].some(
      (x) => !Number.isSafeInteger(x) || x < -2147483648 || x > 2147483647,
    )
  )
    throw Error("El origen o el extremo quedan fuera del rango de Litematica.");
  return { size, min, max, shift, cells };
}
function expandedLinks12(owner, old, v) {
  if (!old.linkId091) return;
  let changed = false;
  const copy = pieces.map((p) => {
    const links = p.links?.filter(
      (l) => l.projectId === owner.id && l.variantId === old.linkId091,
    );
    if (!links?.length) return p;
    changed = true;
    return {
      ...p,
      links: [
        ...p.links,
        ...links.map((l) => ({
          ...structuredClone(l),
          id: uid(),
          variantId: v.linkId091,
          variantName: v.name,
        })),
      ],
    };
  });
  if (changed) return copy;
}
let expanding12 = false;
async function expand12(low, high) {
  if (expanding12 || mode !== "edit" || recordingBuilding09 || regionJob12)
    throw Error("Termina la operación activa antes de ampliar el espacio.");
  const owner = project,
    source = world,
    idx = owner.active,
    old = owner.variants[idx],
    { size, min, shift, cells } = planExpand12(source, low, high);
  if (cells === world.grid.length) throw Error("Añade al menos una celda.");
  expanding12 = true;
  const sel = rememberSelection12(),
    oldLayer = layer,
    prevHistory = history,
    prevRedo = redo;
  try {
    await saveCurrent();
    const [W, H, D] = source.size,
      [w, h, d] = size,
      [sx, sy, sz] = shift;
    const grid = new Uint16Array(cells),
      pos = (p) => add(p, shift),
      mapIndex = (i) =>
        (i % W) +
        sx +
        w * ((Math.floor(i / W) % D) + sz + d * (Math.floor(i / (W * D)) + sy));
    // Copy contiguous rows. Yield without committing any part of the new variant.
    let start = performance.now();
    for (let row = 0; row < H * D; row++) {
      const off = row * W;
      grid.set(source.grid.subarray(off, off + W), mapIndex(off));
      if ((row & 4095) === 4095 && performance.now() - start > 14) {
        await nextTick05();
        start = performance.now();
      }
    }
    const data = {
      ...old.data,
      size,
      min,
      grid,
      protected: (source.protected || []).map((r) => ({
        ...r,
        lo: pos(r.lo),
        hi: pos(r.hi),
      })),
    };
    if (source.farm) {
      const f = structuredClone(source.farm);
      for (const ref of f.entities) ref.pos = pos(ref.pos);
      data.farm = validateFarm11(f, size);
    }
    const v = {
      ...old,
      data,
      name: "Ampliación " + owner.variants.length + " · " + size.join(" × "),
      linkId091: uid(),
      buildings: structuredClone(old.buildings || []),
    };
    delete v.aiAuthorization;
    for (const rec of [v, ...v.buildings]) {
      if (rec.progress) rec.progress = rec.progress.map((y) => y + sy);
      if (rec.changes)
        rec.changes = rec.changes.map(([x, y, z, ...s]) => [
          x + sx,
          y + sy,
          z + sz,
          ...s,
        ]);
      if (rec.done100) {
        const done = {};
        for (const [i, s] of Object.entries(rec.done100))
          done[mapIndex(+i)] = s;
        rec.done100 = done;
        rec.size100 = size.slice();
      }
    }
    const staged = {
        ...owner,
        active: owner.variants.length,
        variants: [...owner.variants, v],
        camera: { ...owner.camera, target: pos(owner.camera.target) },
      },
      links = expandedLinks12(owner, old, v);
    if (project !== owner || world !== source || project.active !== idx)
      throw Error("Cambió el proyecto. Revisa las dimensiones.");
    if (links) linkedWrite12.set(staged, links);
    try {
      await openProject(staged, "edit");
    } catch (err) {
      linkedWrite12.delete(staged);
      if (project !== owner) {
        try {
          await openProject(owner, "edit");
        } catch {
          notice("No se pudo guardar. Exporta una copia de seguridad.", true);
        }
        history = prevHistory;
        redo = prevRedo;
        layer = oldLayer;
        restoreSelection12(sel);
      }
      throw err;
    }
    layer = oldLayer + sy;
    restoreSelection12({
      ...sel,
      region: sel.region?.map(pos) || null,
      exact: sel.exact ? new Set(Array.from(sel.exact, mapIndex)) : null,
      first: sel.first ? pos(sel.first) : null,
    });
    rememberTab();
    refresh();
    redraw = true;
    return v;
  } finally {
    expanding12 = false;
  }
}
function previewSpace12(w, plan) {
  const [x, y, z] = plan.size,
    k = Math.min(282 / (x + z), 148 / (y + (x + z) * 0.38));
  function box(lo, size, color, alpha) {
    const a = (n) => {
      const [X, Y, Z] = lo.map((c, i) => c + ((n >> i) & 1) * size[i]);
      return [
        160 + k * (X - Z - (x - z) / 2),
        88 + k * ((X + Z - (x + z) / 2) * 0.38 - Y + y / 2),
      ].join(",");
    };
    return `<g stroke="${color}" fill="${color}" fill-opacity="${alpha}" stroke-linejoin="round"><path d="M${a(1)}L${a(0)}L${a(4)}M${a(0)}L${a(2)}" stroke-dasharray="3 4" fill="none"/>${[
      [2, 3, 7, 6],
      [1, 5, 7, 3],
      [4, 6, 7, 5],
    ]
      .map((face) => `<polygon points="${face.map(a).join(" ")}"/>`)
      .join("")}</g>`;
  }
  return `<svg viewBox="0 0 320 176" width="100%" role="img" aria-label="En gris, el espacio actual. En color, la ampliación.">${box(plan.shift, w.size, "currentColor", 0.09)}${box([0, 0, 0], plan.size, "var(--accent)", 0.12)}</svg>`;
}
function expandPanel12() {
  if (mode !== "edit" || !project || !world) return;
  const w = world,
    idx = project.active;
  dialog(
    "Ampliar espacio",
    `<section id="expandPanel12"><div class="bar12"><strong>${esc(project.variants[idx].name)}</strong><small>${w.size.join(" × ")} · ${fmt(w.grid.length)} celdas</small></div><div class="space12"><div id="sides12">${["Oeste −X", "Este +X", "Abajo −Y", "Arriba +Y", "Norte −Z", "Sur +Z"].map((s, i) => `<label class="field">${s}<input type="number" min="0" max="32000000" value="0" step="1" id="side12${i}"></label>`).join("")}</div><div><div id="volume12"></div><small>Actual · <b>Con ampliación</b></small></div></div><div class="area12" id="offset12" aria-live="polite"></div><p>Se creará una variante independiente con tus construcciones, vínculos y progreso. Para volver, elige la variante anterior. Prepara un contexto nuevo antes de aplicar parches.</p><div class="bar12"><button id="cancelExpand12">Cancelar</button><button id="applyExpand12" class="primary">Crear variante ampliada</button></div></section>`,
  );
  const btn = $("applyExpand12"),
    report = $("offset12"),
    pic = $("volume12"),
    get = (i) => $("side12" + i).valueAsNumber;
  function update() {
    btn.disabled = true;
    try {
      const low = [0, 2, 4].map(get),
        high = [1, 3, 5].map(get),
        p = planExpand12(w, low, high);
      pic.innerHTML = previewSpace12(w, p);
      report.innerHTML = `<strong>${p.size.join(" × ")} · ${fmt(p.cells)} / 32.000.000 celdas</strong><small>Origen [${w.min}] → [${p.min}]</small><small>Límites de mundo [${p.min}] → [${p.max}]</small>`;
      btn.disabled = p.cells === w.grid.length;
      return [low, high];
    } catch (e) {
      report.textContent = e.message;
      pic.replaceChildren();
    }
  }
  $("sides12").oninput = update;
  update();
  $("cancelExpand12").onclick = closeDialog;
  btn.onclick = () => {
    const pair = update();
    if (btn.disabled) return;
    closeDialog();
    if (world !== w || project.active !== idx)
      return notice("Vuelve a revisar las dimensiones.", true);
    busy("Trasladando coordenadas…", async () => {
      await expand12(...pair);
      notice("Variante ampliada. Se conservan las coordenadas de mundo.");
    });
  };
}
const baseTransform12 = $("architect09").onclick;
$("architect09").onclick = function (...args) {
  baseTransform12.apply(this, args);
  if (!$("resizeWorkspace09")) return;
  $("resizeWorkspace09").insertAdjacentHTML(
    "beforebegin",
    '<button id="expand12" class="primary">Ampliar espacio</button>',
  );
  $("expand12").onclick = expandPanel12;
};
bindMenu093($("newVariant"), "Variante", () => [
  opt093("Ampliar espacio", "all", expandPanel12),
  opt093("Duplicar variante", "newVariant", () => $("newVariant").click()),
]);
