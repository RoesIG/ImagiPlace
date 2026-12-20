// Neighbour state derivation for editor and AI. Imported schematics are not normalized on open.
const horizontal = ["north", "east", "south", "west"];
const connKind = (n) =>
  n.endsWith("_wall")
    ? "wall"
    : n.endsWith("_fence")
      ? "fence"
      : n.endsWith("glass_pane") || n.endsWith("iron_bars")
        ? "pane"
        : null;
function normalizeConnections(w, affected = null, legacy = false) {
  let [W, H, D] = w.size,
    idx = (x, y, z) =>
      x >= 0 && x < W && y >= 0 && y < H && z >= 0 && z < D
        ? x + W * (z + D * y)
        : -1,
    at = (i) => (i < 0 ? AIR : w.palette[w.grid[i]]),
    loc = (i) => [i % W, Math.floor(i / (W * D)), Math.floor(i / W) % D],
    ids = new Map(w.palette.map((p, i) => [stateKey(p), i])),
    changed = new Map(),
    list = () => affected || w.grid.keys();
  function set(i, p) {
    if (typeof protectedIndex05 === "function" && protectedIndex05(w, i))
      return;
    let k = stateKey(p);
    if (!ids.has(k)) {
      if (w.palette.length >= 65535) {
        for (const [pos, old] of changed.values()) w.grid[pos] = old;
        throw Error("Demasiados estados");
      }
      ids.set(k, w.palette.length);
      w.palette.push(p);
    }
    let id = ids.get(k);
    if (w.grid[i] !== id) {
      changed.set(i, [i, changed.get(i)?.[1] ?? w.grid[i], id]);
      w.grid[i] = id;
    }
  }
  function full(n) {
    return (
      !isAir(n) &&
      !/(stairs|slab|_wall|fence|pane|iron_bars|banner|torch|lantern|water|lava|door|button|pressure_plate|carpet|sign|chest|shulker|flower|sapling|vine|grass|leaves|glass|rail|ladder|chain|lever|bed|candle|barrel|grate)/.test(
        n,
      )
    );
  }
  for (let i of list()) {
    if (i < 0) continue;
    let st = at(i),
      n = st.Name,
      k = connKind(n);
    if (!k) continue;
    let [x, y, z] = loc(i),
      p = { ...defaultState(n, legacy).Properties, ...st.Properties };
    for (let d of horizontal) {
      let v = directions[d],
        b = at(idx(x + v[0], y, z + v[2])),
        bn = b.Name,
        bk = connKind(bn),
        connected =
          full(bn) ||
          (k === "pane"
            ? bk === "pane" || bn.endsWith("glass")
            : k === "fence"
              ? (bk === "fence" &&
                  n.includes("nether_brick") === bn.includes("nether_brick")) ||
                bn.endsWith("_fence_gate")
              : bk === "wall" || bn.endsWith("_fence_gate"));
      p[d] = k === "wall" ? (connected ? "low" : "none") : String(connected);
    }
    if (k === "wall") {
      let ns =
          p.north !== "none" &&
          p.south !== "none" &&
          p.east === "none" &&
          p.west === "none",
        ew =
          p.east !== "none" &&
          p.west !== "none" &&
          p.north === "none" &&
          p.south === "none",
        above = at(idx(x, y + 1, z));
      p.up = String(!(ns || ew) || full(above.Name));
      if (full(above.Name))
        for (let d of horizontal) if (p[d] !== "none") p[d] = "tall";
    }
    set(i, { Name: n, Properties: p });
  }
  // pair single chests; also detach invalid pairs when a neighbour is removed.
  const chest = (n) => n.endsWith("chest") && !n.endsWith("ender_chest");
  for (let i of list()) {
    if (i < 0) continue;
    let s = at(i);
    if (!chest(s.Name)) continue;
    let p = { ...defaultState(s.Name, legacy).Properties, ...s.Properties },
      f = horizontal.indexOf(p.facing);
    if (f < 0) continue;
    let a = loc(i),
      right = horizontal[(f + 1) % 4],
      left = horizontal[(f + 3) % 4],
      near = (d) => idx(...add(a, directions[d])),
      ri = near(right),
      li = near(left),
      same = (j) =>
        at(j).Name === s.Name && at(j).Properties?.facing === p.facing;
    let type = p.type || "single";
    if (
      (type === "left" && !(same(ri) && at(ri).Properties?.type === "right")) ||
      (type === "right" && !(same(li) && at(li).Properties?.type === "left"))
    ) {
      p.type = "single";
      set(i, { Name: s.Name, Properties: p });
    }
  }
  for (let i of list()) {
    if (i < 0) continue;
    let s = at(i);
    if (!chest(s.Name)) continue;
    let p = { ...defaultState(s.Name, legacy).Properties, ...s.Properties },
      f = horizontal.indexOf(p.facing);
    if (f < 0 || p.type !== "single") continue;
    let a = loc(i);
    for (let [d, t, ot] of [
      [horizontal[(f + 1) % 4], "left", "right"],
      [horizontal[(f + 3) % 4], "right", "left"],
    ]) {
      let j = idx(...add(a, directions[d])),
        b = at(j);
      if (
        b.Name === s.Name &&
        b.Properties?.facing === p.facing &&
        (!b.Properties?.type || b.Properties.type === "single")
      ) {
        set(i, { Name: s.Name, Properties: { ...p, type: t } });
        set(j, { Name: b.Name, Properties: { ...b.Properties, type: ot } });
        break;
      }
    }
  }
  return [...changed.values()];
}
function affectedNeighbors(edits) {
  let r = new Set();
  for (let [i] of edits) {
    if (i < 0) continue;
    let p = coords(i);
    r.add(i);
    for (let d of Object.values(directions)) {
      let j = index(...add(p, d));
      if (j >= 0) r.add(j);
    }
  }
  return r;
}
