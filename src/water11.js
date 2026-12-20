"use strict";
// Bounded diagnostic flood. Never writes to the supplied grid or generates exports.
function traceWater11({ size, grid, palette }, convert = true, limit = 18000) {
  const [W, H, D] = size,
    A = W * D,
    dirs = [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ],
    side = ["east", "west", "south", "north"];
  const states = palette.map((s) => {
    const name = s.Name.split(":").pop(),
      props = s.Properties || {},
      logged = String(props.waterlogged) === "true",
      water = name === "water",
      bubble = name === "bubble_column",
      level = Number(props.level || 0),
      trap = name.endsWith("_trapdoor"),
      sign = name.endsWith("_sign"),
      slab = name.endsWith("_slab"),
      source = bubble || logged || (water && !level),
      air = ["air", "cave_air", "void_air"].includes(name);
    const closed = trap && String(props.open) !== "true";
    let wall =
      trap && !closed
        ? { north: "south", south: "north", west: "east", east: "west" }[
            props.facing
          ]
        : null;
    return {
      name,
      props,
      source,
      logged,
      fluid: water || bubble,
      open: air || water,
      wall,
      lower:
        (closed && props.half === "bottom") ||
        (slab && props.type === "bottom"),
      partial: !!(
        logged ||
        trap ||
        sign ||
        slab ||
        (!air &&
          !water &&
          !bubble &&
          /stairs|gate|fence|rail|torch|wall|door|pane|leaves|hopper/.test(
            name,
          ))
      ),
    };
  });
  const at = (x, y, z) =>
    x < 0 || x >= W || z < 0 || z >= D || y < 0 || y >= H
      ? -1
      : x + z * W + y * A;
  const cell = (i) => states[grid[i]],
    info = new Map(),
    queue = [],
    warnings = new Set();
  let work = 0,
    truncated = false,
    edge = false,
    explicit = 0,
    imported = 0,
    logged = 0;
  function put(x, y, z, l, dir, kind) {
    const i = at(x, y, z),
      prior = info.get(i);
    if (i < 0 || (prior && prior.l <= l)) return;
    if (info.size >= limit || queue.length >= limit * 5) {
      truncated = true;
      return;
    }
    let v = { x, y, z, l, dir, kind, i };
    info.set(i, v);
    queue.push(v);
  }
  for (let i = 0; i < grid.length; i++) {
    let st = cell(i);
    if (st.fluid && !st.source) imported++;
    if (!st.source) continue;
    if (st.logged) logged++;
    else explicit++;
    put(
      i % W,
      Math.floor(i / A),
      Math.floor(i / W) % D,
      0,
      -1,
      st.logged ? "logged" : "source",
    );
  }
  if (truncated)
    warnings.add(
      "Demasiadas fuentes en este volumen. Se muestran solo las primeras.",
    );
  if (imported)
    warnings.add(
      "Los flujos guardados se conservan en el plano. El trazado parte de fuentes.",
    );
  const free = (i) => i >= 0 && cell(i).open && !cell(i).source;
  const drop = (x, y, z) =>
    y > 0 && free(at(x, y - 1, z)) && info.get(at(x, y - 1, z))?.l !== 0;
  function slope(x, y, z, prev, dist) {
    if (++work > 550000) {
      truncated = true;
      return 9;
    }
    if (drop(x, y, z)) return dist;
    if (dist >= 4) return 9;
    let best = 9;
    for (let d = 0; d < 4; d++) {
      if ((d ^ 1) === prev) continue;
      const a = x + dirs[d][0],
        b = z + dirs[d][1],
        i = at(a, y, b);
      if (free(i) && !info.has(i))
        best = Math.min(best, slope(a, y, b, d, dist + 1));
    }
    return best;
  }
  for (let q = 0; q < queue.length && !truncated; q++) {
    let v = queue[q],
      { x, y, z, l, i } = v;
    if (info.get(i) !== v) continue;
    const s = cell(i),
      below = at(x, y - 1, z),
      st = below >= 0 ? cell(below) : null;
    if (s.partial || st?.partial)
      warnings.add(
        "Contornos parciales aproximados. Los carteles y las trampillas secos contienen el agua.",
      );
    if (y === 0 && !s.lower) edge = true;
    let falling = !s.lower && drop(x, y, z);
    if (falling) put(x, y - 1, z, 1, 4, "fall");
    if (falling && l > 0) continue;
    let next = v.kind === "fall" ? 1 : l + 1;
    if (next > 7) continue;
    const choices = [];
    for (let d = 0; d < 4; d++) {
      const a = x + dirs[d][0],
        b = z + dirs[d][1],
        j = at(a, y, b);
      if (s.wall === side[d]) continue;
      if (j < 0) {
        edge = true;
        continue;
      }
      if (cell(j).partial)
        warnings.add(
          "Contornos parciales aproximados. Los carteles y las trampillas secos contienen el agua.",
        );
      if (!free(j) || info.get(j)?.l === 0) continue;
      let sources = 0;
      if (convert && l === 0)
        for (const [dx, dz] of dirs)
          if (info.get(at(a + dx, y, b + dz))?.l === 0) sources++;
      const base = at(a, y - 1, b);
      if (
        sources >= 2 &&
        base >= 0 &&
        (info.get(base)?.l === 0 || (!cell(base).open && !cell(base).partial))
      ) {
        put(a, y, b, 0, -1, "renewed");
        continue;
      }
      if (info.get(j)?.l <= next) continue;
      choices.push({ a, b, d, distance: slope(a, y, b, d, 0) });
    }
    let best = Math.min(...choices.map((c) => c.distance));
    for (let c of choices)
      if (c.distance === best) put(c.a, y, c.b, next, c.d, "flow");
  }
  for (const v of [...info.values()].sort((a, b) => a.y - b.y)) {
    if (v.l !== 0 || (!cell(v.i).fluid && v.kind !== "renewed")) continue;
    const below = cell(v.i - A),
      type = below?.name;
    v.bubble =
      type === "magma_block"
        ? -1
        : type === "soul_sand"
          ? 1
          : info.get(v.i - A)?.bubble || 0;
  }
  if (truncated)
    warnings.add(
      "Se alcanzó el límite de cálculo. Trazado parcial. Aísla una zona en una pieza.",
    );
  if (edge)
    warnings.add(
      "El agua puede salir del espacio. No se calcula fuera de los límites.",
    );
  return {
    cells: [...info.values()],
    explicit,
    logged,
    imported,
    truncated,
    warnings: [...warnings],
  };
}
let flowJob11 = null,
  flowResult11 = null,
  flowMessage11 = "",
  flowRevision11 = 0;
function stopWater11() {
  if (!flowJob11) return;
  flowJob11.worker.terminate();
  URL.revokeObjectURL(flowJob11.url);
  flowJob11 = null;
  flowMessage11 = "Cálculo cancelado.";
  syncWater11();
}
function staleWater11() {
  ++flowRevision11;
  if (!flowResult11 && !flowJob11) return;
  stopWater11();
  flowResult11 = null;
  flowMessage11 = "La geometría cambió. Vuelve a calcular.";
  syncWater11();
  redraw = true;
}
function startWater11() {
  stopWater11();
  const base = world,
    g = world.grid,
    rev = flowRevision11,
    convert = $("renew11").checked;
  let url = URL.createObjectURL(
    new Blob(
      [
        "onmessage=({data})=>{try{postMessage((" +
          traceWater11.toString() +
          ")(data.w,data.convert))}catch(e){postMessage({error:e.message})}}",
      ],
      { type: "text/javascript" },
    ),
  );
  try {
    const worker = new Worker(url);
    flowJob11 = { worker, url };
    flowResult11 = null;
    flowMessage11 = "Buscando fuentes y caídas…";
    syncWater11();
    redraw = true;
    const finish = (data) => {
      if (flowJob11?.worker !== worker) return;
      stopWater11();
      if (world !== base || world.grid !== g || rev !== flowRevision11) return;
      if (data.error) flowMessage11 = data.error;
      else {
        flowResult11 = data;
        flowMessage11 = "";
        farmView11.water = true;
        $("waterShow11").checked = true;
      }
      syncWater11();
      redraw = true;
    };
    worker.onmessage = (e) => finish(e.data);
    worker.onerror = () =>
      finish({
        error: "El navegador no pudo iniciar el proceso local de cálculo.",
      });
    worker.postMessage({
      w: { size: world.size, grid: g, palette: world.palette },
      convert,
    });
  } catch (e) {
    stopWater11();
    URL.revokeObjectURL(url);
    flowMessage11 = e.message;
    syncWater11();
  }
}
function syncWater11() {
  if (!$("waterInfo11")) return;
  $("waterRun11").disabled = !!flowJob11;
  $("waterStop11").hidden = !flowJob11;
  const r = flowResult11;
  $("waterInfo11").textContent = flowMessage11;
  if (!r) return;
  const n = (k) => r.cells.filter((v) => v.kind === k).length;
  $("waterInfo11").innerHTML =
    `<div class="waterTotals11"><span><b>${fmt(r.explicit)}</b>fuentes</span><span><b>${fmt(n("flow") + n("fall"))}</b>flujo</span><span><b>${fmt(n("fall"))}</b>caídas</span></div>
 <p>${r.logged} con agua · ${n("renewed")} fuentes derivadas · ${r.cells.filter((c) => c.bubble).length} de burbujas</p>${r.warnings.map((m) => "<p>" + esc(m) + "</p>").join("")}`;
}
